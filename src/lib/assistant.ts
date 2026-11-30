import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

export type ChatMessage = Database["public"]["Tables"]["chat_messages"]["Row"];
export type Followup = Database["public"]["Tables"]["agent_followups"]["Row"];
export type AgentSettings = Database["public"]["Tables"]["agent_settings"]["Row"];
export const FOLLOWUP_LABELS: Record<string, string> = {
  aguardando_resposta: "Aguardando resposta", resposta_recebida: "Resposta recebida",
  aguardando_aprovacao: "Aguardando coordenador", aguardando_coordenador: "Aguardando coordenador", aguardando_planejamento: "Aguardando planejamento", resolvido: "Resolvida",
  sem_resposta: "Sem resposta", cancelado: "Cancelada",
};
export const DECISION_LABELS: Record<string, string> = {
  auto: "Automática", aprovado: "Aprovada", recusado: "Recusada", simulado: "Simulada",
};
export function followupStage(f: Pick<Followup, "status" | "decision">) {
  if (["aguardando_resposta", "resposta_recebida"].includes(f.status)) return "Aguardando projetista";
  if (f.status === "aguardando_aprovacao" || f.status === "aguardando_coordenador") return "Aguardando coordenador";
  if (f.status === "aguardando_planejamento") return "Aguardando planejamento";
  if (f.decision === "recusado") return "Recusado";
  if (f.decision && ["aprovado", "simulado", "auto"].includes(f.decision)) return "Aprovado";
  return FOLLOWUP_LABELS[f.status] ?? f.status;
}
export function dateBR(value: string | null) { return value ? value.split("-").reverse().join("/") : "—"; }
export function timestampBR(value: string) {
  const parts = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(value));
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${get("day")}/${get("month")} ${get("hour")}:${get("minute")}`;
}
export type MessageActionId = "aprovar" | "recusar" | "concluir_pedido" | "responder_pedido";
export function messageActions(actions: Json): { id: MessageActionId; label: string }[] {
  if (!Array.isArray(actions)) return [];
  return actions.flatMap(a => {
    if (!a || typeof a !== "object" || Array.isArray(a) || (a.id !== "aprovar" && a.id !== "recusar" && a.id !== "concluir_pedido" && a.id !== "responder_pedido") || typeof a.label !== "string") return [];
    return [{ id: a.id, label: a.label }];
  });
}
export function canSeeDelayReasons(role: string, userId: string, taskResponsible: string | null, projectResponsible: string | null) {
  return ["admin_geral", "admin", "planejamento"].includes(role) || userId === taskResponsible || userId === projectResponsible;
}
export function canAccessAgents(role: string) { return role === "admin_geral"; }
export function canAccessCobrancasPanel(role: string, userId: string | undefined, plannerId: string | null | undefined) {
  return role === "admin_geral" || (!!userId && userId === plannerId);
}
/** Agent messages tied to a collection are shown as sent by the planning approver. */
export function senderLabel(m: Pick<ChatMessage, "sender" | "followup_id">, plannerName: string | null | undefined) {
  return m.sender === "agente" && m.followup_id ? `Planejamento · ${plannerName ?? "Planejamento"}` : "Assistente Leone";
}
/** The pending final-stage approval message (planning) a user can still decide. */
export function pendingPlanningApproval(messages: Pick<ChatMessage, "id" | "user_id" | "kind" | "action_taken" | "actions" | "created_at">[], userId: string) {
  return messages.filter(m => m.user_id === userId && m.kind === "aprovacao" && !m.action_taken && Array.isArray(m.actions)
    && m.actions.some(a => !!a && typeof a === "object" && !Array.isArray(a) && a.stage === "planejamento"))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
}
export function needsActivationConfirmation(previous: string, next: string) { return previous !== "ativo" && next === "ativo"; }
export function validateAgentSettings(settings: AgentSettings): string | null {
  if (!["teste", "ativo", "desligado"].includes(settings.mode)) return "Selecione um modo válido.";
  if (settings.mode === "teste" && !settings.test_recipient_id) return "Selecione o destinatário do teste.";
  if (!settings.planning_approver_id) return "Selecione o responsável pelo planejamento.";
  if (!settings.run_weekdays.length || settings.run_weekdays.some(d => !Number.isInteger(d) || d < 0 || d > 6)) return "Selecione pelo menos um dia da semana.";
  if (!Number.isInteger(settings.run_hour) || settings.run_hour < 0 || settings.run_hour > 23) return "A hora deve estar entre 0 e 23.";
  if (!Number.isInteger(settings.auto_limit_business_days) || settings.auto_limit_business_days < 0) return "Informe um limite válido de dias úteis.";
  if (!Number.isInteger(settings.max_reminders) || settings.max_reminders < 0) return "Informe um número válido de lembretes.";
  return null;
}
export async function callAssistant(body: { action: "reply" } | { action: "run"; force: true } | { action: "decide"; message_id: string; choice: "aprovar" | "recusar" }) {
  const { data, error } = await supabase.functions.invoke("agent-cobranca", { body });
  if (error) {
    const response = "context" in error ? error.context : null;
    let message = error.message;
    if (response instanceof Response) {
      const payload = await response.json().catch(() => null);
      message = payload?.error ?? payload?.message ?? message;
    }
    throw Object.assign(new Error(message), { status: response instanceof Response ? response.status : undefined });
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
export async function callChatPedido(body: { action: "pedido"; body: string } | { action: "concluir_pedido" | "ja_feito"; message_id: string } | { action: "responder_pedido"; demand_id: string; texto: string }) {
  const { data, error } = await supabase.functions.invoke("chat-pedido", { body });
  if (error) {
    const response = "context" in error ? error.context : null;
    let message = error.message;
    if (response instanceof Response) { const payload = await response.json().catch(() => null); message = payload?.error ?? message; }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data as { success: boolean; error?: string };
}
