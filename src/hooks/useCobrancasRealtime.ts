import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Refreshes the collections panel queries on agent_followups / chat_messages changes; reconnects when the channel drops. */
export function useCobrancasRealtime(enabled: boolean) {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (disposed) return;
        void client.invalidateQueries({ queryKey: ["painel-cobrancas"] });
        void client.invalidateQueries({ queryKey: ["painel-conversa"] });
        void client.invalidateQueries({ queryKey: ["painel-cobrancas-badge"] });
      }, 300);
    };
    const connect = () => {
      let wasConnected = false;
      const current = supabase.channel(`painel-cobrancas-${Math.random().toString(36).slice(2)}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "agent_followups" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, refresh)
        .subscribe(status => {
          if (disposed) return;
          if (status === "SUBSCRIBED") { if (wasConnected) refresh(); wasConnected = true; }
          else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            clearTimeout(reconnect);
            reconnect = setTimeout(() => { if (!disposed) { void supabase.removeChannel(current); refresh(); connect(); } }, 5000);
          }
        });
      channel = current;
    };
    connect();
    const visibility = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", visibility);
    return () => { disposed = true; clearTimeout(timer); clearTimeout(reconnect); document.removeEventListener("visibilitychange", visibility); if (channel) void supabase.removeChannel(channel); };
  }, [enabled, client]);
}
