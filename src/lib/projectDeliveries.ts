import { isTaskFinished } from "./taskStatus";

export type DeliveryTask = { id: string; status: string; stageName: string };
export type StageDelivery = { stage_name: string; revision: string; sent_date: string };

/** Read-time calculation preserves the existing projects.stages JSON and task history. */
export function stageStatus(tasks: { status: string }[], hasDelivery: boolean): "pendente" | "em_andamento" | "concluido" {
  if (hasDelivery) return "concluido";
  return tasks.some(t => t.status !== "nao_iniciada") ? "em_andamento" : "pendente";
}
export function isStageReady(tasks: { status: string }[], hasDelivery: boolean): boolean {
  return !hasDelivery && tasks.length > 0 && tasks.every(t => isTaskFinished(t.status));
}
export function nextRevision(revisions: string[]): string {
  const numbers = revisions.filter(r => /^R\d+$/.test(r)).map(r => Number(r.slice(1)));
  return `R${String(numbers.length ? Math.max(...numbers) + 1 : 0).padStart(2, "0")}`;
}
export function canConcludeProject(tasks: DeliveryTask[], deliveries: StageDelivery[]): boolean {
  if (!tasks.length) return false;
  if (!deliveries.length) return tasks.every(t => isTaskFinished(t.status));
  const sent = new Set(deliveries.map(d => d.stage_name));
  return tasks.every(t => sent.has(t.stageName));
}
export function canManageDelivery(role: string | undefined, userId: string | undefined, coordinatorId: string): boolean {
  return !!userId && (role === "admin_geral" || role === "admin" || userId === coordinatorId);
}