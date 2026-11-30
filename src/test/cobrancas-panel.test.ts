// @vitest-environment node
import { describe, it, expect } from "vitest";
import { matchesBucket, panelCounters, sortPanel } from "@/lib/cobrancasPanel";
import { canAccessCobrancasPanel, pendingPlanningApproval, senderLabel } from "@/lib/assistant";

const f = (status: string, extra: Record<string, unknown> = {}) => ({ status, decision: null, reason_category: null, reminders: 0, old_end_date: "2026-11-01", ...extra });
describe("Painel de cobranças", () => {
  it("conta por situação, lembretes e desfecho das finalizadas", () => {
    const c = panelCounters([f("aguardando_resposta", { reminders: 1 }), f("resposta_recebida"), f("aguardando_aprovacao"), f("aguardando_coordenador"), f("aguardando_planejamento"),
      f("resolvido", { decision: "aprovado" }), f("resolvido", { decision: "recusado" }), f("resolvido", { reason_category: "ja_entregue" }), f("sem_resposta"), f("cancelado")]);
    expect(c).toMatchObject({ enviadas: 10, projetista: 2, projetista_lembrete: 1, coordenador: 2, planejamento: 1, finalizadas: 3, aprovada: 1, recusada: 1, ja_entregue: 1, sem_resposta: 1, canceladas: 1 });
  });
  it("esconde canceladas por padrão", () => {
    expect(matchesBucket(f("cancelado"), null)).toBe(false);
    expect(matchesBucket(f("cancelado"), "canceladas")).toBe(true);
  });
  it("ordena primeiro as do planejamento, depois as mais atrasadas", () => {
    const rows = sortPanel([f("aguardando_resposta", { old_end_date: "2026-10-01" }), f("aguardando_planejamento", { old_end_date: "2026-11-20" }), f("sem_resposta", { old_end_date: "2026-09-01" })]);
    expect(rows.map(r => r.old_end_date)).toEqual(["2026-11-20", "2026-09-01", "2026-10-01"]);
  });
  it("acesso: só Diretor ou o responsável pelo planejamento", () => {
    expect(canAccessCobrancasPanel("admin_geral", "x", "y")).toBe(true);
    expect(canAccessCobrancasPanel("planejamento", "y", "y")).toBe(true);
    expect(canAccessCobrancasPanel("planejamento", "x", "y")).toBe(false);
    expect(canAccessCobrancasPanel("admin", "x", null)).toBe(false);
  });
  it("mensagens com cobrança saem em nome do Planejamento", () => {
    expect(senderLabel({ sender: "agente", followup_id: "f" }, "Rebeca Martins")).toBe("Planejamento · Rebeca Martins");
    expect(senderLabel({ sender: "agente", followup_id: null }, "Rebeca Martins")).toBe("Assistente Leone");
  });
  it("acha a aprovação pendente da etapa do planejamento do próprio usuário", () => {
    const base = { kind: "aprovacao", action_taken: null, created_at: "2026-11-30T10:00:00Z" };
    const msgs = [
      { ...base, id: "coord", user_id: "u", actions: [{ id: "aprovar", label: "A", stage: "coordenador" }] },
      { ...base, id: "outro", user_id: "v", actions: [{ id: "aprovar", label: "A", stage: "planejamento" }] },
      { ...base, id: "feita", user_id: "u", action_taken: "aprovar", actions: [{ id: "aprovar", label: "A", stage: "planejamento" }] },
      { ...base, id: "ok", user_id: "u", actions: [{ id: "aprovar", label: "A", stage: "planejamento" }] },
    ];
    expect(pendingPlanningApproval(msgs, "u")?.id).toBe("ok");
  });
});
