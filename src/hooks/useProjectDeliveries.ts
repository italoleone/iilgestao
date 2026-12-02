import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/fetchAll";
import { useAuth } from "@/contexts/AuthContext";
import type { Tables } from "@/integrations/supabase/types";

export type ProjectDelivery = Tables<"project_deliveries">;
export function useProjectDeliveries() {
  const { profile } = useAuth();
  const client = useQueryClient();
  const key = ["project-deliveries", profile?.id];
  const query = useQuery({
    queryKey: key,
    enabled: !!profile,
    queryFn: () => fetchAllRows<ProjectDelivery>(() => supabase.from("project_deliveries").select("*").order("created_at", { ascending: false })),
    staleTime: 15_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void client.invalidateQueries({ queryKey: ["project-deliveries"] }); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [client]);
  return { deliveries: query.data ?? [], loading: query.isLoading, error: query.error, refetch: () => client.invalidateQueries({ queryKey: ["project-deliveries"] }) };
}