/** Execution belongs to the task assignee, regardless of their access role. */
export function canExecuteOwnTask(task: { responsible?: string | null; status?: string } | null | undefined, userId: string | undefined): boolean {
  return !!userId && task?.responsible === userId &&
    ["nao_iniciada", "pausada", "reprovada", "em_andamento"].includes(task.status || "");
}

export function isCoordinatorTaskVisible(task: { responsible?: string | null; project_id: string }, userId: string, coordinatedProjectIds: ReadonlySet<string>): boolean {
  return task.responsible === userId || coordinatedProjectIds.has(task.project_id);
}