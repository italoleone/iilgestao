import { createClient } from "npm:@supabase/supabase-js@2";

export type AuthOk = { ok: true; userId: string; role: string | null; aal: string | null; admin: any };

/** Lê o nível de garantia (aal1/aal2) do token já validado pelo Auth. */
export function tokenAal(authHeader: string | null): string | null {
  try {
    const part = (authHeader ?? "").replace(/^Bearer\s+/i, "").split(".")[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    return JSON.parse(atob(b64))?.aal ?? null;
  } catch {
    return null;
  }
}
export type AuthFail = { ok: false; response: Response };

/**
 * Verifica que o chamador está autenticado e com status "active".
 * Retorna o client service role para uso posterior.
 */
export async function requireActiveUser(
  req: Request,
  corsHeaders: Record<string, string>,
): Promise<AuthOk | AuthFail> {
  const json = (status: number, error: string) => ({
    ok: false as const,
    response: new Response(JSON.stringify({ error }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }),
  });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return json(401, "Não autenticado");

  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) return json(401, "Não autenticado");

  const userId = userData.user.id;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const [{ data: profile }, { data: roleRow }] = await Promise.all([
    admin.from("profiles").select("status").eq("id", userId).maybeSingle(),
    admin.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
  ]);

  if (!profile || (profile as any).status !== "active") return json(403, "Acesso negado");

  return { ok: true, userId, role: (roleRow as any)?.role ?? null, aal: tokenAal(authHeader), admin };
}

export function forbidden(corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: "Acesso negado" }), {
    status: 403,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** Diretor/Gerente precisam ter confirmado o código do app autenticador nesta sessão. */
export function needsAal2(corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: "Confirme a verificação em duas etapas para continuar." }), {
    status: 403,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
