export type PanelBucket = "enviadas" | "projetista" | "coordenador" | "planejamento" | "finalizadas" | "sem_resposta" | "canceladas";
export const BUCKET_STATUSES: Record<Exclude<PanelBucket, "enviadas">, string[]> = {
  projetista: ["aguardando_resposta", "resposta_recebida"],
  coordenador: ["aguardando_coordenador", "aguardando_aprovacao"],
  planejamento: ["aguardando_planejamento"],
  finalizadas: ["resolvido"],
  sem_resposta: ["sem_resposta"],
  canceladas: ["cancelado"],
};
export const REASON_LABELS: Record<string, string> = {
  falta_informacao_cliente: "Falta de informação do cliente", aguardando_arquitetura_ou_complementares: "Aguardando arquitetura/complementares",
  outras_prioridades_sobrecarga: "Outras prioridades/sobrecarga", revisao_retrabalho: "Revisão/retrabalho", problema_tecnico: "Problema técnico",
  ausencia: "Ausência", ja_entregue: "Já entregue", outro: "Outro",
};
type F = { status: string; decision: string | null; reason_category: string | null; reminders: number; old_end_date: string | null };
export function bucketOf(status: string): Exclude<PanelBucket, "enviadas"> | null {
  for (const [k, list] of Object.entries(BUCKET_STATUSES)) if (list.includes(status)) return k as Exclude<PanelBucket, "enviadas">;
  return null;
}
export function finalOutcome(f: Pick<F, "decision" | "reason_category">): "aprovada" | "recusada" | "ja_entregue" {
  if (f.reason_category === "ja_entregue") return "ja_entregue";
  return f.decision === "recusado" ? "recusada" : "aprovada";
}
export function matchesBucket(f: Pick<F, "status">, bucket: PanelBucket | null) {
  if (!bucket) return f.status !== "cancelado"; // cancelled are hidden by default
  if (bucket === "enviadas") return true;
  return BUCKET_STATUSES[bucket].includes(f.status);
}
export function panelCounters(rows: F[]) {
  const c = { enviadas: rows.length, projetista: 0, projetista_lembrete: 0, coordenador: 0, planejamento: 0, finalizadas: 0, aprovada: 0, recusada: 0, ja_entregue: 0, sem_resposta: 0, canceladas: 0 };
  for (const f of rows) {
    const b = bucketOf(f.status); if (!b) continue;
    c[b]++;
    if (b === "projetista" && f.reminders > 0) c.projetista_lembrete++;
    if (b === "finalizadas") c[finalOutcome(f)]++;
  }
  return c;
}
export function lateDays(oldEnd: string | null, today: string) {
  if (!oldEnd) return 0;
  const [a, b] = [oldEnd, today].map(d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)));
  return Math.max(0, Math.round((b - a) / 86400000));
}
/** Planning-dependent first, then the most overdue (oldest original due date). */
export function sortPanel<T extends Pick<F, "status" | "old_end_date">>(rows: T[]) {
  return [...rows].sort((a, b) => Number(b.status === "aguardando_planejamento") - Number(a.status === "aguardando_planejamento")
    || (a.old_end_date ?? "9999").localeCompare(b.old_end_date ?? "9999"));
}
