import { describe, expect, it } from "vitest";
import { canExecuteOwnTask, isCoordinatorTaskVisible } from "@/lib/taskExecution";

describe("Execução de tarefas próprias", () => {
  const daniel = "51cb4143-0e74-4135-939e-5e6926edecd6";
  const lucas = "9d0acd3d-c19c-4463-b868-c4e50d44685b";
  it.each(["nao_iniciada", "pausada", "reprovada", "em_andamento"])("responsável pode executar %s independentemente do papel", status => {
    expect(canExecuteOwnTask({ responsible: daniel, status }, daniel)).toBe(true);
    expect(canExecuteOwnTask({ responsible: daniel, status }, lucas)).toBe(false);
  });
  it.each(["aguardando_validacao", "aprovada", "concluida", "enviado_cliente"])("execução própria não permite %s", status => {
    expect(canExecuteOwnTask({ responsible: daniel, status }, daniel)).toBe(false);
  });
  it("Daniel e Lucas veem suas tarefas em projetos de outros coordenadores", () => {
    for (const user of [daniel, lucas]) {
      expect(isCoordinatorTaskVisible({ responsible: user, project_id: "outro" }, user, new Set(["proprio"]))).toBe(true);
    }
  });
  it("continua mostrando tarefas de outros responsáveis em projetos que coordena", () => {
    expect(isCoordinatorTaskVisible({ responsible: lucas, project_id: "proprio" }, daniel, new Set(["proprio"]))).toBe(true);
  });
  it("não mostra tarefas de terceiros em projetos de outros coordenadores", () => {
    expect(isCoordinatorTaskVisible({ responsible: lucas, project_id: "outro" }, daniel, new Set(["proprio"]))).toBe(false);
  });
  it("sem perfil ou tarefa não libera execução", () => {
    expect(canExecuteOwnTask({ responsible: daniel, status: "nao_iniciada" }, undefined)).toBe(false);
    expect(canExecuteOwnTask(null, daniel)).toBe(false);
  });
});