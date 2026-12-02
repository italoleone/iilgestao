/** Approved tasks finish the designer's work; legacy states remain historical. */
export const TASK_FINISHED_STATUSES = ["aprovada", "concluida", "enviado_cliente"] as const;
export function isTaskFinished(status: string | null | undefined): boolean {
  return TASK_FINISHED_STATUSES.some(value => value === status);
}