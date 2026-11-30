import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Planning approver configured for the collection agent (id + name), readable by any signed-in user. */
export function usePlanningApprover(enabled = true) {
  return useQuery({
    queryKey: ["planning-approver"], enabled, staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data: id, error } = await supabase.rpc("agent_planning_approver");
      if (error) throw error;
      if (!id) return { id: null as string | null, name: null as string | null };
      const { data } = await supabase.from("profiles").select("name").eq("id", id).maybeSingle();
      return { id: id as string, name: data?.name ?? null };
    },
  });
}
