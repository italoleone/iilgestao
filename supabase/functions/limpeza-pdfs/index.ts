import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { requireActiveUser } from "../_shared/auth.ts";
import { chunk, eligible, RETENTION_DAYS, summarize, type Candidate } from "./rules.ts";

const Body = z.object({ token: z.string().min(1).max(2048).optional() }).strict();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function sameToken(a: string, b: string) {
  const d = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([d(a), d(b)]);
  let m = 0; for (let i = 0; i < x.length; i++) m |= x[i] ^ y[i]; return m === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "Requisição inválida." }, 400); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return json({ error: "Requisição inválida." }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  let triggeredBy = "agendador";
  if (parsed.data.token) {
    const { data: secret } = await db.from("agent_secrets").select("cron_token").eq("id", 1).maybeSingle();
    if (!secret?.cron_token || !(await sameToken(parsed.data.token, secret.cron_token))) return json({ error: "Não autenticado." }, 401);
  } else {
    const auth = await requireActiveUser(req, corsHeaders);
    if (!auth.ok) return auth.response;
    if (auth.role !== "admin_geral") return json({ error: "Acesso negado" }, 403);
    if (auth.aal !== "aal2") return json({ error: "Confirme a verificação em duas etapas para continuar." }, 403);
    triggeredBy = "diretor";
  }

  try {
    const { data: settings } = await db.from("agent_settings").select("pdf_cleanup_enabled").eq("id", 1).maybeSingle();
    const enabled = settings?.pdf_cleanup_enabled === true;
    const { data: rows, error } = await db.rpc("fn_pdf_cleanup_candidates", { _days: RETENTION_DAYS });
    if (error) throw error;
    const candidates = ((rows ?? []) as Candidate[]).filter(eligible);
    const summary = summarize(candidates);
    let removed: Candidate[] = [];
    let rowsDeleted = 0;

    if (enabled) {
      for (const bucket of Object.keys(summary.byBucket)) {
        const list = candidates.filter((c) => c.bucket_id === bucket);
        for (const part of chunk(list, 100)) {
          const { data: gone, error: rmErr } = await db.storage.from(bucket).remove(part.map((c) => c.name));
          if (rmErr) { console.error("remove", bucket, rmErr); continue; }
          const names = new Set((gone ?? []).map((o: { name: string }) => o.name));
          const ok = part.filter((c) => names.has(c.name));
          removed = removed.concat(ok);
          if (!ok.length) continue;
          const paths = ok.map((c) => c.name);
          const { data: atts } = await db.from("task_attachments").select("id, task_id, file_path, file_name").in("file_path", paths);
          const byPath = new Map((atts ?? []).map((a) => [a.file_path, a]));
          await db.from("removed_task_files").insert(ok.map((c) => {
            const a = byPath.get(c.name);
            const guess = /^([0-9a-f-]{36})\//i.exec(c.name)?.[1] ?? null;
            return { task_id: a?.task_id ?? guess, bucket, file_path: c.name, file_name: a?.file_name ?? c.name.split("/").pop() };
          }));
          if (atts?.length) {
            const { error: delErr } = await db.from("task_attachments").delete().in("id", atts.map((a) => a.id));
            if (delErr) console.error("delete attachments", delErr); else rowsDeleted += atts.length;
          }
        }
      }
    }

    const final = enabled ? summarize(removed) : summary;
    await db.from("pdf_cleanup_runs").insert({
      enabled, triggered_by: triggeredBy, files_count: final.files, total_bytes: final.bytes,
      by_bucket: final.byBucket, rows_deleted: rowsDeleted,
    });
    return json({ modo: enabled ? "apagou" : "somente_contagem", arquivos: final.files, mb: Math.round(final.bytes / 10485.76) / 100, por_bucket: final.byBucket, linhas_removidas: rowsDeleted });
  } catch (e) {
    console.error("limpeza-pdfs", e);
    await db.from("pdf_cleanup_runs").insert({ enabled: false, triggered_by: triggeredBy, error: "falha na execução" });
    return json({ error: "Não foi possível executar a limpeza de PDFs." }, 500);
  }
});
