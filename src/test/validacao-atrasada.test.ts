// @vitest-environment node
import { describe, it, expect } from "vitest";
import { nextBusinessDay, isValidationLate, validationLateDays, groupValidations, selectOldestPerPerson } from "../../supabase/functions/agent-cobranca/rules";
import { validationBadge, isValidationLate as uiLate } from "@/lib/validationDue";

describe("Validação atrasada — prazo de 1 dia útil", () => {
  it("próximo dia útil: segunda→terça, sexta→segunda, sábado→terça, domingo→terça", () => {
    expect(nextBusinessDay("2026-11-30")).toBe("2026-12-01");
    expect(nextBusinessDay("2026-12-04")).toBe("2026-12-07");
    expect(nextBusinessDay("2026-12-05")).toBe("2026-12-08");
    expect(nextBusinessDay("2026-12-06")).toBe("2026-12-08");
  });
  it("no dia do prazo não é atraso; no dia seguinte é", () => {
    expect(isValidationLate("2026-12-01", "2026-12-01")).toBe(false);
    expect(isValidationLate("2026-12-01", "2026-12-02")).toBe(true);
    expect(uiLate({ status: "aguardando_validacao", validation_due_date: "2026-12-01" }, "2026-12-01")).toBe(false);
    expect(validationBadge({ status: "aguardando_validacao", validation_due_date: "2026-12-01" }, "2026-12-01")?.label).toBe("Validar até 01/12");
  });
  it("dias úteis de atraso ignoram fim de semana", () => {
    expect(validationLateDays("2026-12-04", "2026-12-07")).toBe(1);
    expect(validationBadge({ status: "aguardando_validacao", validation_due_date: "2026-12-04" }, "2026-12-08")?.label).toBe("Validação atrasada · 2 dias úteis");
  });
  it("agrupa por coordenador e projeto sem coordenador vai para o planejamento", () => {
    const g = groupValidations([
      { task_id: "t1", coordinator_id: "c1" }, { task_id: "t2", coordinator_id: "c1" },
      { task_id: "t3", coordinator_id: "c2" }, { task_id: "t4", coordinator_id: null },
    ], "plan");
    expect(g.map(x => [x.recipient_id, x.items.length, x.missing_coordinator])).toEqual([["c1", 2, false], ["c2", 1, false], ["plan", 1, true]]);
  });
  it("planejamento que também coordena recebe uma única mensagem", () => {
    const g = groupValidations([{ task_id: "a", coordinator_id: "plan" }, { task_id: "b", coordinator_id: null }], "plan");
    expect(g).toHaveLength(1);
    expect(g[0].missing_coordinator).toBe(true);
  });
  it("projetista não é cobrado por tarefa em validação", () => {
    const sel = selectOldestPerPerson([{ id: "x", responsible: "p1", end_date: "2026-11-01", status: "aguardando_validacao" }], new Set(), "2026-12-02", 50);
    expect(sel).toHaveLength(0);
  });
});
