CREATE OR REPLACE FUNCTION public.agent_planning_approver()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT planning_approver_id FROM public.agent_settings WHERE id = 1
$$;
REVOKE EXECUTE ON FUNCTION public.agent_planning_approver() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.agent_planning_approver() TO authenticated, service_role;

CREATE POLICY "Planejamento le todas as cobrancas" ON public.agent_followups
  FOR SELECT TO authenticated
  USING ((SELECT public.agent_planning_approver()) = (SELECT auth.uid()));

CREATE POLICY "Planejamento le conversas de cobranca" ON public.chat_messages
  FOR SELECT TO authenticated
  USING (followup_id IS NOT NULL AND (SELECT public.agent_planning_approver()) = (SELECT auth.uid()));

ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_followups;