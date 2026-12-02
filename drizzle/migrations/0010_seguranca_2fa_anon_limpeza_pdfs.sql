CREATE OR REPLACE FUNCTION public.is_aal2()
RETURNS boolean LANGUAGE sql STABLE SET search_path = public
AS $$ SELECT coalesce((SELECT auth.jwt()->>'aal'), '') = 'aal2' $$;

CREATE OR REPLACE FUNCTION public.is_fin_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_aal2() AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin_geral','admin'))
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL OR _user_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin_geral','admin'))
    THEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
    ELSE false END
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.user_roles
  WHERE user_id = _user_id
    AND (auth.uid() IS NULL OR _user_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role IN ('admin_geral','admin')))
  LIMIT 1
$$;

-- Financeiro + histórico: Diretor/Gerente com 2FA
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['project_financials','project_receipts','receivables','payables','project_billing_schedule',
    'proposal_billing_schedule','commercial_proposals','bonus_salary','bonus_config','profile_costs','audit_log'] LOOP
    EXECUTE format('CREATE POLICY "Financeiro exige Diretor/Gerente com 2FA" ON public.%I AS RESTRICTIVE FOR ALL TO public USING ((SELECT public.is_fin_admin())) WITH CHECK ((SELECT public.is_fin_admin()))', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "Bonus roles can view config" ON public.bonus_config;

-- profiles.cost_per_hour (legado) deixa de ser legível
REVOKE SELECT ON public.profiles FROM authenticated;
GRANT SELECT (id, name, email, discipline, monthly_capacity_hours, avatar_url, created_at, status, is_coordenador) ON public.profiles TO authenticated;
COMMENT ON COLUMN public.profiles.cost_per_hour IS 'DEPRECATED: replaced by profile_costs.cost_per_hour';

-- Novas estruturas da limpeza de PDFs
ALTER TABLE public.agent_settings ADD COLUMN pdf_cleanup_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE public.pdf_cleanup_runs (
  id bigserial PRIMARY KEY,
  run_at timestamptz NOT NULL DEFAULT now(),
  enabled boolean NOT NULL,
  triggered_by text NOT NULL DEFAULT 'agendador',
  files_count integer NOT NULL DEFAULT 0,
  total_bytes bigint NOT NULL DEFAULT 0,
  by_bucket jsonb NOT NULL DEFAULT '{}'::jsonb,
  rows_deleted integer NOT NULL DEFAULT 0,
  error text
);
CREATE INDEX idx_pdf_cleanup_runs_run_at ON public.pdf_cleanup_runs (run_at DESC);
GRANT SELECT ON public.pdf_cleanup_runs TO authenticated;
GRANT ALL ON public.pdf_cleanup_runs TO service_role;
GRANT USAGE ON SEQUENCE public.pdf_cleanup_runs_id_seq TO service_role;
ALTER TABLE public.pdf_cleanup_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Diretor e Gerente leem limpeza" ON public.pdf_cleanup_runs FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin_geral')) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.removed_task_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid,
  bucket text NOT NULL,
  file_path text NOT NULL,
  file_name text,
  removed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_removed_task_files_task ON public.removed_task_files (task_id, removed_at DESC);
GRANT SELECT ON public.removed_task_files TO authenticated;
GRANT ALL ON public.removed_task_files TO service_role;
ALTER TABLE public.removed_task_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuarios ativos veem PDFs removidos" ON public.removed_task_files FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.fn_pdf_cleanup_candidates(_days integer DEFAULT 20)
RETURNS TABLE (bucket_id text, name text, size bigint, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, storage
AS $$
  SELECT o.bucket_id, o.name, coalesce((o.metadata->>'size')::bigint, 0), o.created_at
  FROM storage.objects o
  WHERE o.bucket_id IN ('task-files','task-attachments')
    AND o.name ILIKE '%.pdf'
    AND greatest(o.created_at, coalesce(o.updated_at, o.created_at)) < now() - make_interval(days => _days)
  ORDER BY o.created_at
$$;

CREATE OR REPLACE FUNCTION public.fn_limpeza_pdfs_tick()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://mkcxztsooporzynbxlwn.supabase.co/functions/v1/limpeza-pdfs',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('token', (SELECT cron_token FROM public.agent_secrets WHERE id = 1)),
    timeout_milliseconds := 120000
  );
END $$;

-- Somente usuarios ativos em todas as tabelas (menos profiles/user_roles, que já leem a própria linha)
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity
      AND c.relname NOT IN ('profiles','user_roles','agent_secrets')
      AND NOT EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=c.relname
        AND p.permissive='RESTRICTIVE' AND p.qual LIKE '%is_active_user%')
  LOOP
    EXECUTE format('CREATE POLICY "Somente usuarios ativos" ON public.%I AS RESTRICTIVE FOR ALL TO public USING ((SELECT public.is_active_user())) WITH CHECK ((SELECT public.is_active_user()))', r.relname);
  END LOOP;
END $$;

-- Sem acesso para visitantes (anon)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT p.oid::regprocedure AS sig, has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_ok
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prokind = 'f'
  LOOP
    IF r.auth_ok THEN EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', r.sig); END IF;
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', r.sig);
  END LOOP;
END $$;

REVOKE EXECUTE ON FUNCTION public.fn_resolve_profile(text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_pdf_cleanup_candidates(integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_limpeza_pdfs_tick() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_agent_cobranca_tick() FROM authenticated;