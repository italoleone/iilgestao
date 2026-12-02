import { Fragment, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useListFilters } from "@/hooks/useListFilters";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { MessageBody, callChatAssistant } from "@/components/assistant/AssistantChat";
import { useAuth } from "@/contexts/AuthContext";
import { usePlanningApprover } from "@/hooks/usePlanningApprover";
import { useCobrancasRealtime } from "@/hooks/useCobrancasRealtime";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/fetchAll";
import { canAccessCobrancasPanel, dateBR, timestampBR, followupStage, pendingPlanningApproval, senderLabel, type ChatMessage, type Followup } from "@/lib/assistant";
import { REASON_LABELS, finalOutcome, lateDays, matchesBucket, panelCounters, sortPanel, type PanelBucket } from "@/lib/cobrancasPanel";
import { cn } from "@/lib/utils";

type Row = Followup & {
  projetista: { name: string } | null; coordenador: { name: string } | null;
  tarefa: { name: string; project_id: string; projeto: { id: string; name: string } | null } | null;
  coord_aprovador: { name: string } | null; plan_aprovador: { name: string } | null;
};
const PERIODS: Record<string, { label: string; days: number | null }> = { "7": { label: "Últimos 7 dias", days: 7 }, "30": { label: "Últimos 30 dias", days: 30 }, "90": { label: "Últimos 90 dias", days: 90 }, todos: { label: "Todo o período", days: null } };
const ALL = "todos";
function todaySP() { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()); }
function shiftDate(day: string, delta: number) { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + delta); return d.toISOString().slice(0, 10); }

function statusBadge(f: Followup) {
  const label = f.status === "resolvido" ? (finalOutcome(f) === "ja_entregue" ? "Já entregue" : finalOutcome(f) === "recusada" ? "Recusada" : "Aprovada") : f.status === "sem_resposta" ? "Sem resposta" : f.status === "cancelado" ? "Cancelada" : followupStage(f);
  const tone = f.status === "aguardando_planejamento" ? "bg-accent text-accent-foreground"
    : f.status === "resolvido" ? (finalOutcome(f) === "recusada" ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-foreground")
    : f.status === "sem_resposta" ? "bg-destructive/15 text-destructive" : f.status === "cancelado" ? "bg-muted text-muted-foreground" : "bg-secondary text-secondary-foreground";
  return <Badge variant="outline" className={cn("whitespace-nowrap border-transparent", tone)}>{label}{f.decision === "simulado" ? " (simulado)" : ""}</Badge>;
}

export default function PainelCobrancas() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const planner = usePlanningApprover(!!profile?.id);
  const allowed = !!profile && canAccessCobrancasPanel(profile.role, profile.id, planner.data?.id);
  const [params, setParams] = useSearchParams();
  const { filters, setFilters, listState } = useListFilters({ periodo: "30", situacao: "", projetista: ALL, coordenador: ALL, projeto: ALL, testes: false as boolean });
  const period = filters.periodo;
  const bucket = (filters.situacao || null) as PanelBucket | null;
  const projetista = filters.projetista;
  const coordenador = filters.coordenador;
  const projeto = filters.projeto;
  const showTests = filters.testes;
  const selected = params.get("cobranca");
  const set = (key: string, value: string | null) => {
    if (key === "cobranca") {
      setParams(p => { const n = new URLSearchParams(p); if (value) n.set(key, value); else n.delete(key); return n; }, { replace: true });
    } else setFilters(p => ({ ...p, [key]: key === "testes" ? value === "1" : value === null || (key === "situacao" && value === ALL) ? key === "periodo" ? "30" : "" : value }));
  };
  const [deciding, setDeciding] = useState<string | null>(null);
  useCobrancasRealtime(allowed);

  const days = PERIODS[period]?.days ?? 30;
  const followups = useQuery({
    queryKey: ["painel-cobrancas", period, showTests], enabled: allowed, refetchInterval: 60000, refetchOnWindowFocus: true,
    queryFn: () => fetchAllRows<Row>(() => {
      let q = supabase.from("agent_followups")
        .select("*,projetista:profiles!agent_followups_projetista_id_fkey(name),coordenador:profiles!agent_followups_coordenador_id_fkey(name),tarefa:tasks!agent_followups_task_id_fkey(name,project_id,projeto:projects(id,name)),coord_aprovador:profiles!agent_followups_coordinator_decided_by_fkey(name),plan_aprovador:profiles!agent_followups_planning_decided_by_fkey(name)");
      if (!showTests) q = q.eq("is_test", false);
      if (days !== null) q = q.gte("asked_at", `${shiftDate(todaySP(), -days)}T03:00:00Z`);
      return q;
    }),
  });
  const rows = followups.data ?? [];
  const options = useMemo(() => {
    const uniq = (pairs: [string | null | undefined, string | null | undefined][]) => [...new Map(pairs.filter(([id, n]) => id && n) as [string, string][]).entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
    return { projetistas: uniq(rows.map(r => [r.projetista_id, r.projetista?.name])), coordenadores: uniq(rows.map(r => [r.coordenador_id, r.coordenador?.name])), projetos: uniq(rows.map(r => [r.tarefa?.projeto?.id, r.tarefa?.projeto?.name])) };
  }, [rows]);
  const filtered = rows.filter(r => (projetista === ALL || r.projetista_id === projetista) && (coordenador === ALL || r.coordenador_id === coordenador) && (projeto === ALL || r.tarefa?.projeto?.id === projeto));
  const counters = panelCounters(filtered);
  const shown = sortPanel(filtered.filter(r => matchesBucket(r, bucket)));
  const today = todaySP();
  const current = rows.find(r => r.id === selected) ?? null;

  const conversation = useQuery({
    queryKey: ["painel-conversa", selected], enabled: allowed && !!selected,
    queryFn: () => fetchAllRows<ChatMessage>(() => supabase.from("chat_messages").select("*").eq("followup_id", selected!), 1000, "created_at"),
  });
  const messages = (conversation.data ?? []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const pending = current?.status === "aguardando_planejamento" && profile?.id && profile.id === planner.data?.id ? pendingPlanningApproval(messages, profile.id) : null;

  const decide = async (choice: "aprovar" | "recusar") => {
    if (!pending) return;
    setDeciding(choice);
    try { await callChatAssistant({ action: "decide", message_id: pending.id, choice }); toast.success(choice === "aprovar" ? "Nova data aprovada." : "Nova data recusada."); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível registrar a decisão."); }
    finally {
      await Promise.all([client.invalidateQueries({ queryKey: ["painel-cobrancas"] }), client.invalidateQueries({ queryKey: ["painel-conversa"] }), client.invalidateQueries({ queryKey: ["painel-cobrancas-badge"] }), client.invalidateQueries({ queryKey: ["assistant-chat"] })]);
      setDeciding(null);
    }
  };

  if (!profile || planner.isPending) return null;
  if (!allowed) return <AppLayout><p className="text-sm text-muted-foreground">Acesso restrito ao Diretor e ao responsável pelo planejamento.</p></AppLayout>;

  const cards: { key: PanelBucket; label: string; count: number; hint?: string; highlight?: boolean }[] = [
    { key: "enviadas", label: "Enviadas", count: counters.enviadas },
    { key: "projetista", label: "Aguardando projetista", count: counters.projetista, hint: `${counters.projetista_lembrete} com lembrete` },
    { key: "coordenador", label: "Com o coordenador", count: counters.coordenador },
    { key: "planejamento", label: "Aguardando você / planejamento", count: counters.planejamento, highlight: true },
    { key: "finalizadas", label: "Finalizadas", count: counters.finalizadas, hint: `${counters.aprovada} aprovadas · ${counters.recusada} recusadas · ${counters.ja_entregue} já entregues` },
    { key: "sem_resposta", label: "Sem resposta após lembretes", count: counters.sem_resposta },
    { key: "canceladas", label: "Canceladas", count: counters.canceladas },
  ];
  const timeline = current ? [
    { label: "Cobrada", at: current.asked_at },
    ...messages.filter(m => m.kind === "lembrete").map((m, i) => ({ label: `Lembrete ${i + 1}`, at: m.created_at })),
    ...(current.replied_at ? [{ label: "Projetista respondeu", at: current.replied_at }] : []),
    ...(current.coordinator_decided_at ? [{ label: `Coordenador ${current.coordinator_decision === "recusado" ? "recusou" : current.coordinator_decision === "simulado" ? "aprovou (simulado)" : "aprovou"}${current.coord_aprovador ? ` — ${current.coord_aprovador.name}` : ""}`, at: current.coordinator_decided_at }] : []),
    ...(current.planning_decided_at ? [{ label: `Planejamento ${current.planning_decision === "recusado" ? "recusou" : current.planning_decision === "simulado" ? "aprovou (simulado)" : "aprovou"}${current.plan_aprovador ? ` — ${current.plan_aprovador.name}` : ""}`, at: current.planning_decided_at }] : []),
  ].sort((a, b) => a.at.localeCompare(b.at)) : [];

  return <AppLayout><div className="space-y-6">
    <header><h1 className="flex items-center gap-2 text-2xl font-bold tracking-normal"><ClipboardCheck className="h-6 w-6" /> Painel de cobranças</h1><p className="mt-1 text-sm text-muted-foreground">Acompanhamento das cobranças de tarefas atrasadas, em tempo real.</p></header>

    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
      {cards.map(c => <button key={c.key} type="button" onClick={() => set("situacao", bucket === c.key ? null : c.key)} aria-pressed={bucket === c.key}
        className={cn("rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/50", c.highlight && "border-accent bg-accent/15", bucket === c.key && "ring-2 ring-primary")}>
        <p className="text-xs text-muted-foreground">{c.label}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{c.count}</p>
        {c.hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{c.hint}</p>}
      </button>)}
    </div>

    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1"><Label className="text-xs">Período</Label><Select value={period} onValueChange={v => set("periodo", v === "30" ? null : v)}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(PERIODS).map(([k, p]) => <SelectItem key={k} value={k}>{p.label}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-1"><Label className="text-xs">Situação</Label><Select value={bucket ?? ALL} onValueChange={v => set("situacao", v)}><SelectTrigger className="w-52"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={ALL}>Todas (sem canceladas)</SelectItem>{cards.map(c => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}</SelectContent></Select></div>
      {([["projetista", "Projetista", projetista, options.projetistas], ["coordenador", "Coordenador", coordenador, options.coordenadores], ["projeto", "Projeto", projeto, options.projetos]] as const).map(([key, label, value, list]) =>
        <div key={key} className="space-y-1"><Label className="text-xs">{label}</Label><Select value={value} onValueChange={v => set(key, v)}><SelectTrigger className="w-52"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={ALL}>Todos</SelectItem>{list.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent></Select></div>)}
      <div className="flex items-center gap-2 pb-2"><Switch id="mostrar-testes" checked={showTests} onCheckedChange={v => set("testes", v ? "1" : null)} /><Label htmlFor="mostrar-testes" className="text-sm">Mostrar testes</Label></div>
    </div>

    <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>{["Projetista", "Tarefa", "Projeto", "Coordenador", "Entrega original", "Dias de atraso", "Cobrada em", "Lembretes", "Respondeu em", "Motivo", "Nova data", "Situação"].map(h => <TableHead key={h} className="whitespace-nowrap">{h}</TableHead>)}</TableRow></TableHeader><TableBody>
      {followups.error ? <TableRow><TableCell colSpan={12} className="text-destructive">Não foi possível carregar as cobranças.</TableCell></TableRow>
        : followups.isPending ? <TableRow><TableCell colSpan={12} className="text-muted-foreground">Carregando cobranças…</TableCell></TableRow>
        : !shown.length ? <TableRow><TableCell colSpan={12} className="py-8 text-center text-muted-foreground">Nenhuma cobrança encontrada.</TableCell></TableRow>
        : shown.map(f => <TableRow key={f.id} className={cn("cursor-pointer", f.status === "aguardando_planejamento" && "bg-accent/10")} onClick={() => set("cobranca", f.id)}>
          <TableCell className="min-w-36">{f.projetista?.name ?? "—"}{f.is_test && <Badge variant="outline" className="ml-1 text-[10px]">teste</Badge>}</TableCell>
          <TableCell className="min-w-44 max-w-64 break-words">{f.tarefa?.name ?? "—"}</TableCell>
          <TableCell className="min-w-44 max-w-64 break-words">{f.tarefa?.projeto?.name ?? "—"}</TableCell>
          <TableCell className="min-w-32">{f.coordenador?.name ?? "—"}</TableCell>
          <TableCell className="whitespace-nowrap">{dateBR(f.old_end_date)}</TableCell>
          <TableCell className="text-center tabular-nums">{lateDays(f.old_end_date, today)}</TableCell>
          <TableCell className="whitespace-nowrap text-xs">{timestampBR(f.asked_at)}</TableCell>
          <TableCell className="text-center tabular-nums">{f.reminders}</TableCell>
          <TableCell className="whitespace-nowrap text-xs">{f.replied_at ? timestampBR(f.replied_at) : "—"}</TableCell>
          <TableCell className="min-w-48 max-w-80 break-words text-xs">{f.reason_category ? <span className="font-medium">{REASON_LABELS[f.reason_category] ?? f.reason_category}</span> : null}{f.reason_summary ? <span className="block text-muted-foreground">{f.reason_summary}</span> : !f.reason_category && "—"}</TableCell>
          <TableCell className="whitespace-nowrap">{dateBR(f.proposed_end_date)}</TableCell>
          <TableCell>{statusBadge(f)}</TableCell>
        </TableRow>)}
    </TableBody></Table></div>

    <ValidationFollowups enabled={allowed} days={days} showTests={showTests} onProject={id => navigate(`/projetos/${id}`, { state: listState })} />

    <Sheet open={!!selected} onOpenChange={o => { if (!o) set("cobranca", null); }}>
      <SheetContent className="flex w-full flex-col overflow-y-auto sm:max-w-lg" aria-describedby={undefined}>
        <SheetHeader className="pr-6"><SheetTitle>Cobrança</SheetTitle>
          {current && <div className="space-y-1 text-sm"><p className="break-words font-medium">{current.tarefa?.name ?? "—"}</p><p className="break-words text-muted-foreground">{current.tarefa?.projeto?.name ?? "—"} · {current.projetista?.name ?? "—"}</p><div className="flex flex-wrap items-center gap-2">{statusBadge(current)}<Button asChild variant="link" size="sm" className="h-auto px-0 text-xs"><Link to={`/tarefas/${current.task_id}`} state={listState}>Abrir tarefa <ExternalLink className="h-3 w-3" /></Link></Button></div></div>}
        </SheetHeader>
        {!current ? <p className="text-sm text-muted-foreground">Cobrança não encontrada nos filtros atuais.</p> : <>
          {pending && <div className="space-y-2 rounded-lg border border-accent bg-accent/15 p-3">
            <p className="text-sm font-medium">Nova data proposta: {dateBR(current.proposed_end_date)} (antes {dateBR(current.old_end_date)})</p>
            <div className="flex gap-2"><Button size="sm" disabled={!!deciding} onClick={() => void decide("aprovar")}>{deciding === "aprovar" && <Loader2 className="animate-spin" />}Aprovar nova data</Button><Button size="sm" variant="outline" disabled={!!deciding} onClick={() => void decide("recusar")}>{deciding === "recusar" && <Loader2 className="animate-spin" />}Recusar</Button></div>
          </div>}
          <section><h3 className="mb-2 text-sm font-semibold">Linha do tempo</h3><ol className="space-y-1.5 border-l pl-4 text-sm">{timeline.map((t, i) => <li key={i} className="relative"><span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent" /><span className="font-medium">{t.label}</span> <span className="text-xs text-muted-foreground">{timestampBR(t.at)}</span></li>)}</ol></section>
          <section className="min-h-0"><h3 className="mb-2 text-sm font-semibold">Conversa</h3>
            {conversation.isPending ? <p className="text-sm text-muted-foreground">Carregando conversa…</p> : !messages.length ? <p className="text-sm text-muted-foreground">Nenhuma mensagem.</p> :
              <div className="space-y-3">{messages.map(m => <div key={m.id} className={cn("rounded-lg px-3 py-2", m.sender === "usuario" ? "ml-8 bg-primary text-primary-foreground" : "mr-8 border bg-muted")}>
                <p className={cn("mb-1 text-[11px] font-semibold", m.sender === "usuario" ? "text-primary-foreground/80" : "text-muted-foreground")}>{m.sender === "usuario" ? current.projetista?.name ?? "Projetista" : senderLabel(m, planner.data?.name)}</p>
                <MessageBody body={m.body} onProject={id => navigate(`/projetos/${id}`, { state: listState })} />
                {m.action_taken && <p className="mt-1 text-xs font-medium">{m.action_taken === "aprovar" ? "Aprovado" : "Recusado"}</p>}
                <time dateTime={m.created_at} className={cn("mt-1 block text-right text-[10px]", m.sender === "usuario" ? "text-primary-foreground/70" : "text-muted-foreground")}>{timestampBR(m.created_at)}</time>
              </div>)}</div>}
          </section>
        </>}
      </SheetContent>
    </Sheet>
  </div></AppLayout>;
}

type ValidationItem = { task_id: string; task_name: string; project_id: string; project_name: string; projetista: string; sent_at: string | null; due: string; late_days: number; coordinator_id: string | null };
type ValidationRow = { id: string; recipient_id: string; missing_coordinator: boolean; is_test: boolean; run_date: string; tasks: ValidationItem[]; body: string; sent: boolean; created_at: string; destinatario: { name: string } | null };

/** Cobranças de validação atrasada (coordenador): tipo separado das cobranças de prazo. */
function ValidationFollowups({ enabled, days, showTests, onProject }: { enabled: boolean; days: number | null; showTests: boolean; onProject: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const rows = useQuery({
    queryKey: ["painel-validacoes", days, showTests], enabled, refetchInterval: 60000, refetchOnWindowFocus: true,
    queryFn: () => fetchAllRows<ValidationRow>(() => {
      let q = supabase.from("agent_validation_followups").select("*,destinatario:profiles!agent_validation_followups_recipient_id_fkey(name)").order("run_date", { ascending: false });
      if (!showTests) q = q.eq("is_test", false);
      if (days !== null) q = q.gte("run_date", shiftDate(todaySP(), -days));
      return q as never;
    }),
  });
  const ids = [...new Set((rows.data ?? []).flatMap(r => r.tasks.map(t => t.task_id)))];
  const pending = useQuery({
    queryKey: ["painel-validacoes-pendentes", ids.join(",")], enabled: enabled && ids.length > 0, refetchInterval: 60000,
    queryFn: async () => {
      const still = new Set<string>();
      for (let i = 0; i < ids.length; i += 100) {
        const { data, error } = await supabase.from("tasks").select("id").eq("status", "aguardando_validacao").in("id", ids.slice(i, i + 100));
        if (error) throw error; (data ?? []).forEach(r => still.add(r.id));
      }
      return still;
    },
  });
  const list = rows.data ?? [];
  return <section className="space-y-2">
    <h2 className="text-lg font-semibold">Validação atrasada</h2>
    <p className="text-sm text-muted-foreground">Cobranças aos coordenadores por tarefas aguardando validação além do prazo de 1 dia útil. Somem quando a tarefa é aprovada ou reprovada.</p>
    <div className="overflow-x-auto rounded-lg border bg-card"><Table><TableHeader><TableRow>{["Data", "Destinatário", "Tarefas", "Pendentes agora", "Envio"].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>
      {rows.error ? <TableRow><TableCell colSpan={5} className="text-destructive">Não foi possível carregar as cobranças de validação.</TableCell></TableRow>
        : rows.isPending ? <TableRow><TableCell colSpan={5} className="text-muted-foreground">Carregando…</TableCell></TableRow>
        : !list.length ? <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">Nenhuma cobrança de validação.</TableCell></TableRow>
        : list.map(r => {
          const still = r.tasks.filter(t => pending.data?.has(t.task_id)).length;
          return <Fragment key={r.id}>
            <TableRow className="cursor-pointer" onClick={() => setOpen(open === r.id ? null : r.id)}>
              <TableCell className="whitespace-nowrap">{dateBR(r.run_date)}</TableCell>
              <TableCell>{r.destinatario?.name ?? "—"}{r.missing_coordinator && <Badge variant="outline" className="ml-1 text-[10px]">projeto sem coordenador</Badge>}{r.is_test && <Badge variant="outline" className="ml-1 text-[10px]">teste</Badge>}</TableCell>
              <TableCell className="tabular-nums">{r.tasks.length}</TableCell>
              <TableCell className="tabular-nums">{pending.isPending ? "…" : still}</TableCell>
              <TableCell>{r.sent ? <Badge variant="outline">Enviada</Badge> : <Badge variant="outline" className="bg-muted">Prévia (teste)</Badge>}</TableCell>
            </TableRow>
            {open === r.id && <TableRow><TableCell colSpan={5} className="bg-muted/40"><MessageBody body={r.body} onProject={onProject} /></TableCell></TableRow>}
          </Fragment>;
        })}
    </TableBody></Table></div>
  </section>;
}
