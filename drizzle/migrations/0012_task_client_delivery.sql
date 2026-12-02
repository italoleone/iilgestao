ALTER TABLE public.tasks ADD COLUMN sent_to_client_at timestamptz, ADD COLUMN sent_to_client_by uuid REFERENCES public.profiles(id), ADD COLUMN sent_revision text;
CREATE INDEX tasks_sent_to_client_by_idx ON public.tasks(sent_to_client_by);
COMMENT ON TABLE public.project_deliveries IS 'DEPRECATED: client delivery is recorded per task in tasks.sent_to_client_at, sent_to_client_by and sent_revision. Not used by the application.';
CREATE OR REPLACE FUNCTION public.fn_tasks_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $function$
DECLARE uid uuid; is_admin boolean; is_plan boolean; is_proj_coord boolean; is_resp boolean;
BEGIN
 IF current_user <> 'authenticated' THEN RETURN NEW; END IF;
 uid := auth.uid();
 is_admin := public.has_role(uid,'admin_geral') OR public.has_role(uid,'admin');
 is_plan := public.has_role(uid,'planejamento');
 is_proj_coord := EXISTS (SELECT 1 FROM public.projects WHERE id=OLD.project_id AND responsible=uid);
 is_resp := COALESCE(OLD.responsible=uid,false);
 IF NEW.sent_to_client_at IS DISTINCT FROM OLD.sent_to_client_at OR NEW.sent_to_client_by IS DISTINCT FROM OLD.sent_to_client_by THEN
  RAISE EXCEPTION 'A data e o autor do envio são preenchidos pelo sistema';
 END IF;
 IF NEW.sent_revision IS DISTINCT FROM OLD.sent_revision AND NOT (is_admin OR is_proj_coord) THEN
  RAISE EXCEPTION 'Somente o coordenador do projeto ou um administrador pode informar a revisão do envio';
 END IF;
 IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='enviado_cliente' THEN
  IF OLD.status <> 'aprovada' OR NOT (is_admin OR is_proj_coord) THEN
   RAISE EXCEPTION 'Somente o coordenador do projeto ou um administrador pode enviar uma tarefa aprovada ao cliente';
  END IF;
  IF (to_jsonb(NEW)-'status'-'sent_revision'-'updated_at') IS DISTINCT FROM (to_jsonb(OLD)-'status'-'sent_revision'-'updated_at') THEN
   RAISE EXCEPTION 'O envio só pode alterar o status e a revisão';
  END IF;
  RETURN NEW;
 END IF;
 IF NEW.status IS DISTINCT FROM OLD.status AND OLD.status='aprovada' AND NEW.status='concluida' AND NOT (is_admin OR is_proj_coord) THEN
  RAISE EXCEPTION 'A tarefa do projetista termina na aprovação';
 END IF;
 IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('aprovada','reprovada') AND NOT (is_admin OR is_proj_coord) THEN
  RAISE EXCEPTION 'Somente o coordenador do projeto ou um administrador pode aprovar ou reprovar esta tarefa';
 END IF;
 IF is_proj_coord AND OLD.status='aguardando_validacao' AND NEW.status IN ('aprovada','reprovada') AND (to_jsonb(NEW)-'status'-'rejection_reason'-'updated_at')=(to_jsonb(OLD)-'status'-'rejection_reason'-'updated_at') THEN RETURN NEW; END IF;
 IF is_admin OR is_plan THEN RETURN NEW; END IF;
 IF public.has_role(uid,'coordenador') AND is_proj_coord THEN
  IF NEW.hours_worked IS DISTINCT FROM OLD.hours_worked THEN RAISE EXCEPTION 'Sem permissão para alterar esta tarefa'; END IF;
  IF NEW.project_id IS DISTINCT FROM OLD.project_id AND NOT EXISTS (SELECT 1 FROM public.projects WHERE id=NEW.project_id AND responsible=uid) THEN RAISE EXCEPTION 'Sem permissão para alterar esta tarefa'; END IF;
  RETURN NEW;
 END IF;
 IF is_resp THEN
  IF (to_jsonb(NEW)-'status'-'updated_at') IS DISTINCT FROM (to_jsonb(OLD)-'status'-'updated_at') THEN RAISE EXCEPTION 'Alteração não permitida para esta tarefa'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
   IF NOT COALESCE((OLD.status='nao_iniciada' AND NEW.status='em_andamento') OR (OLD.status='pausada' AND NEW.status='em_andamento') OR (OLD.status='reprovada' AND NEW.status='em_andamento') OR (OLD.status='em_andamento' AND NEW.status='pausada') OR (OLD.status='pausada' AND NEW.status='aguardando_validacao'),false) THEN RAISE EXCEPTION 'Alteração não permitida para esta tarefa'; END IF;
  END IF;
  RETURN NEW;
 END IF;
 RAISE EXCEPTION 'Sem permissão para alterar esta tarefa';
END $function$;
CREATE OR REPLACE FUNCTION public.fn_tasks_client_delivery_stamp() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $function$
BEGIN
 IF TG_OP='INSERT' THEN
  IF current_user='authenticated' AND NEW.status='enviado_cliente' THEN RAISE EXCEPTION 'O envio exige uma tarefa previamente aprovada'; END IF;
  IF current_user='authenticated' THEN NEW.sent_to_client_at:=NULL; NEW.sent_to_client_by:=NULL; END IF;
 ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='enviado_cliente' THEN
  NEW.sent_to_client_at:=now(); NEW.sent_to_client_by:=auth.uid();
 END IF;
 RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.fn_tasks_client_delivery_stamp() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fn_tasks_client_delivery_stamp() TO authenticated,service_role;
CREATE TRIGGER trg_tasks_z_client_delivery_stamp BEFORE INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.fn_tasks_client_delivery_stamp();
ALTER POLICY "Authenticated can update tasks" ON public.tasks USING ((responsible=(select auth.uid())) OR (select public.has_role((select auth.uid()),'admin_geral')) OR (select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'planejamento')) OR (select public.has_role((select auth.uid()),'coordenador')) OR project_id IN (SELECT id FROM public.projects WHERE responsible=(select auth.uid()))) WITH CHECK ((responsible=(select auth.uid())) OR (select public.has_role((select auth.uid()),'admin_geral')) OR (select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'planejamento')) OR (select public.has_role((select auth.uid()),'coordenador')) OR project_id IN (SELECT id FROM public.projects WHERE responsible=(select auth.uid())));
CREATE OR REPLACE FUNCTION public.fn_send_tasks_to_client(_task_ids uuid[],_revision text DEFAULT NULL) RETURNS integer LANGUAGE plpgsql SET search_path=public AS $function$
DECLARE expected integer; affected integer;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active_user() THEN RAISE EXCEPTION 'É necessário um cadastro ativo'; END IF;
 SELECT count(DISTINCT id) INTO expected FROM unnest(_task_ids) id;
 IF expected=0 THEN RAISE EXCEPTION 'Selecione pelo menos uma tarefa'; END IF;
 UPDATE public.tasks SET status='enviado_cliente',sent_revision=nullif(trim(_revision),'') WHERE id=ANY(_task_ids) AND status='aprovada';
 GET DIAGNOSTICS affected=ROW_COUNT;
 IF affected<>expected THEN RAISE EXCEPTION 'As tarefas selecionadas mudaram ou não podem ser enviadas'; END IF;
 RETURN affected;
END $function$;
REVOKE ALL ON FUNCTION public.fn_send_tasks_to_client(uuid[],text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.fn_send_tasks_to_client(uuid[],text) TO authenticated,service_role;