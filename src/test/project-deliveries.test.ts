// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isTaskFinished } from "@/lib/taskStatus";
import { stageStatus, isStageReady, nextRevision, canConcludeProject, canManageDelivery } from "@/lib/projectDeliveries";

const task = (stageName: string, status: string) => ({ id: `${stageName}-${status}`, stageName, status });
describe("Entrega por etapa", () => {
  it.each(["aprovada", "concluida", "enviado_cliente"])("%s é tarefa finalizada", status => expect(isTaskFinished(status)).toBe(true));
  it.each(["nao_iniciada", "em_andamento", "pausada", "aguardando_validacao", "reprovada"])("%s não é tarefa finalizada", status => expect(isTaskFinished(status)).toBe(false));
  it("etapa vazia ou nenhuma tarefa iniciada fica pendente", () => {
    expect(stageStatus([], false)).toBe("pendente");
    expect(stageStatus([task("Executivo", "nao_iniciada")], false)).toBe("pendente");
  });
  it("alguma tarefa iniciada deixa etapa em andamento, inclusive aprovada sem envio", () => {
    expect(stageStatus([task("Executivo", "nao_iniciada"), task("Executivo", "pausada")], false)).toBe("em_andamento");
    expect(stageStatus([task("Executivo", "aprovada")], false)).toBe("em_andamento");
  });
  it("envio registrado conclui a etapa mesmo com tarefas não aprovadas", () => {
    expect(stageStatus([task("Executivo", "nao_iniciada")], true)).toBe("concluido");
  });
  it("pronta para enviar exige tarefas e todas finalizadas, sem envio anterior", () => {
    expect(isStageReady([], false)).toBe(false);
    expect(isStageReady([task("Executivo", "aprovada"), task("Executivo", "concluida"), task("Executivo", "enviado_cliente")], false)).toBe(true);
    expect(isStageReady([task("Executivo", "aguardando_validacao")], false)).toBe(false);
    expect(isStageReady([task("Executivo", "aprovada")], true)).toBe(false);
  });
  it("revisões começam R00 e avançam pelo maior número, não pela quantidade", () => {
    expect(nextRevision([])).toBe("R00");
    expect(nextRevision(["R00"])).toBe("R01");
    expect(nextRevision(["R02", "R00"])).toBe("R03");
    expect(nextRevision(["R99"])).toBe("R100");
  });
  it("projetos antigos sem envios podem concluir quando todas as tarefas finalizam", () => {
    expect(canConcludeProject([], [])).toBe(false);
    expect(canConcludeProject([task("Executivo", "aprovada"), task("Revisão", "enviado_cliente")], [])).toBe(true);
    expect(canConcludeProject([task("Executivo", "aguardando_validacao")], [])).toBe(false);
  });
  it("com envios exige envio de todas as etapas com tarefas, ignorando etapas vazias", () => {
    const tasks = [task("Executivo", "aprovada"), task("Revisão", "aprovada")];
    const sent = { stage_name: "Executivo", revision: "R00", sent_date: "2026-12-02" };
    expect(canConcludeProject(tasks, [sent])).toBe(false);
    expect(canConcludeProject(tasks, [sent, { ...sent, stage_name: "Revisão" }])).toBe(true);
    expect(canConcludeProject([task("Executivo", "pausada")], [sent])).toBe(true);
  });
  it("envios pertencem ao coordenador do projeto ou Diretor/Gerente", () => {
    expect(canManageDelivery("coordenador", "coord", "coord")).toBe(true);
    expect(canManageDelivery("coordenador", "outro", "coord")).toBe(false);
    expect(canManageDelivery("projetista", "proj", "coord")).toBe(false);
    expect(canManageDelivery("planejamento", "plan", "coord")).toBe(false);
    expect(canManageDelivery("admin", "ger", "coord")).toBe(true);
    expect(canManageDelivery("admin_geral", "dir", "coord")).toBe(true);
  });
});