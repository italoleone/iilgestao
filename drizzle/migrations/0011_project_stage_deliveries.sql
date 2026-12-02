CREATE TABLE public.project_deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
 stage_name text NOT NULL CHECK (stage_name IN ('Estudo Preliminar','Anteprojeto','Pré-executivo','Executivo','Liberação para Obra','Revisão')),
 revision text NOT NULL CHECK (revision ~ '^R[0-9]{2,}$'),
 sent_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
 sent_by uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id),
 sheets text,
 notes text,
 task_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (project_id, stage_name, revision)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_deliveries TO authenticated;
GRANT ALL ON public.project_deliveries TO service_role;
ALTER TABLE public.project_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Envios: leitura" ON public.project_deliveries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Envios: registrar" ON public.project_deliveries FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin_geral')) OR (select public.has_role((select auth.uid()), 'admin')) OR project_id IN (SELECT id FROM public.projects WHERE responsible = (select auth.uid())));
CREATE POLICY "Envios: editar" ON public.project_deliveries FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin_geral')) OR (select public.has_role((select auth.uid()), 'admin')) OR project_id IN (SELECT id FROM public.projects WHERE responsible = (select auth.uid()))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin_geral')) OR (select public.has_role((select auth.uid()), 'admin')) OR project_id IN (SELECT id FROM public.projects WHERE responsible = (select auth.uid())));
CREATE POLICY "Envios: excluir" ON public.project_deliveries FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin_geral')) OR (select public.has_role((select auth.uid()), 'admin')) OR project_id IN (SELECT id FROM public.projects WHERE responsible = (select auth.uid())));
CREATE POLICY "Somente usuarios ativos" ON public.project_deliveries AS RESTRICTIVE FOR ALL TO authenticated USING ((select public.is_active_user())) WITH CHECK ((select public.is_active_user()));
CREATE INDEX project_deliveries_project_stage_date_idx ON public.project_deliveries (project_id, stage_name, sent_date DESC);
CREATE INDEX project_deliveries_sent_by_idx ON public.project_deliveries (sent_by);
CREATE OR REPLACE FUNCTION public.fn_project_delivery_snapshot() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $fn$
BEGIN
 IF TG_OP = 'INSERT' THEN
   IF current_user = 'authenticated' THEN NEW.sent_by := auth.uid(); END IF;
   SELECT coalesce(array_agg(id ORDER BY id), '{}'::uuid[]) INTO NEW.task_ids FROM public.tasks WHERE project_id = NEW.project_id AND stage_name = NEW.stage_name AND status IN ('aprovada','concluida','enviado_cliente');
 ELSE
   IF NEW.project_id IS DISTINCT FROM OLD.project_id OR NEW.stage_name IS DISTINCT FROM OLD.stage_name OR NEW.sent_by IS DISTINCT FROM OLD.sent_by OR NEW.task_ids IS DISTINCT FROM OLD.task_ids OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
     RAISE EXCEPTION 'O projeto, a etapa, o autor e as tarefas do envio não podem ser alterados';
   END IF;
 END IF;
 RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION public.fn_project_delivery_snapshot() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_project_delivery_snapshot() TO authenticated, service_role;
CREATE TRIGGER trg_project_delivery_snapshot BEFORE INSERT OR UPDATE ON public.project_deliveries FOR EACH ROW EXECUTE FUNCTION public.fn_project_delivery_snapshot();
CREATE TRIGGER trg_audit AFTER INSERT OR UPDATE OR DELETE ON public.project_deliveries FOR EACH ROW EXECUTE FUNCTION public.fn_audit();