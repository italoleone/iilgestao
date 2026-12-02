// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isTaskFinished } from "@/lib/taskStatus";
import { canSendTaskToClient, isAwaitingClientDelivery } from "@/lib/taskDelivery";
describe("Envio por tarefa", () => {
  it.each(["aprovada", "concluida", "enviado_cliente"])("%s é finalizada para atraso e cobrança", status => expect(isTaskFinished(status)).toBe(true));
  it.each(["nao_iniciada", "em_andamento", "pausada", "aguardando_validacao", "reprovada"])("%s não é finalizada", status => expect(isTaskFinished(status)).toBe(false));
  it("somente aprovada aguarda envio; concluida é apenas histórica", () => {
    expect(isAwaitingClientDelivery("aprovada")).toBe(true);
    for (const s of ["concluida", "enviado_cliente", "aguardando_validacao", "pausada"]) expect(isAwaitingClientDelivery(s)).toBe(false);
  });
  it("coordenador do projeto e Diretor/Gerente podem enviar; os demais não", () => {
    expect(canSendTaskToClient("coordenador", "coord", "coord")).toBe(true);
    expect(canSendTaskToClient("coordenador", "outro", "coord")).toBe(false);
    expect(canSendTaskToClient("projetista", "resp", "coord")).toBe(false);
    expect(canSendTaskToClient("planejamento", "plan", "coord")).toBe(false);
    expect(canSendTaskToClient("admin", "ger", "coord")).toBe(true);
    expect(canSendTaskToClient("admin_geral", "dir", "coord")).toBe(true);
    expect(canSendTaskToClient(undefined, undefined, undefined)).toBe(false);
  });
});