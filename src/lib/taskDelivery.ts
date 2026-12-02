export function canSendTaskToClient(role: string | undefined, userId: string | undefined, coordinatorId: string | null | undefined): boolean {
  return !!userId && (role === "admin_geral" || role === "admin" || (!!coordinatorId && userId === coordinatorId));
}
export function isAwaitingClientDelivery(status: string): boolean {
  return status === "aprovada";
}