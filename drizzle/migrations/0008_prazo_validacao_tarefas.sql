ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS validation_due_date date;

CREATE OR REPLACE FUNCTION public.fn_next_business_day(_d date)
RETURNS date LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE extract(isodow FROM _d)::int WHEN 5 THEN _d + 3 WHEN 6 THEN _d + 3 WHEN 7 THEN _d + 2 ELSE _d + 1 END
$$;

-- Named to sort after trg_tasks_guard, so the guard compares only user-made changes.
CREATE OR REPLACE FUNCTION public.fn_tasks_validation_due()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'aguardando_validacao' THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
      NEW.validation_due_date := public.fn_next_business_day((now() AT TIME ZONE 'America/Sao_Paulo')::date);
    END IF;
  ELSE
    NEW.validation_due_date := NULL;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_tasks_validation_due BEFORE INSERT OR UPDATE ON public.tasks
FOR EACH ROW EXECUTE FUNCTION public.fn_tasks_validation_due();

UPDATE public.tasks
SET validation_due_date = public.fn_next_business_day(COALESCE((status_changed_at AT TIME ZONE 'America/Sao_Paulo')::date, (now() AT TIME ZONE 'America/Sao_Paulo')::date))
WHERE status = 'aguardando_validacao';

CREATE INDEX IF NOT EXISTS idx_tasks_validation_due ON public.tasks (validation_due_date) WHERE status = 'aguardando_validacao';

CREATE TABLE public.agent_validation_followups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id),
  coordinator_id uuid REFERENCES public.profiles(id),
  missing_coordinator boolean NOT NULL DEFAULT false,
  is_test boolean NOT NULL DEFAULT false,
  run_date date NOT NULL,
  tasks jsonb NOT NULL DEFAULT '[]'::jsonb,
  body text NOT NULL,
  sent boolean NOT NULL DEFAULT false,
  message_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (recipient_id, run_date, is_test)
);
GRANT SELECT ON public.agent_validation_followups TO authenticated;
GRANT ALL ON public.agent_validation_followups TO service_role;
ALTER TABLE public.agent_validation_followups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ve cobrancas de validacao" ON public.agent_validation_followups FOR SELECT TO authenticated
USING (
  recipient_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin_geral'))
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR (select public.has_role((select auth.uid()), 'planejamento'))
  OR (select public.agent_planning_approver()) = (select auth.uid())
);
CREATE INDEX idx_avf_run_date ON public.agent_validation_followups (run_date DESC);
CREATE INDEX idx_avf_coordinator ON public.agent_validation_followups (coordinator_id);
CREATE TRIGGER trg_audit AFTER INSERT OR UPDATE OR DELETE ON public.agent_validation_followups
FOR EACH ROW EXECUTE FUNCTION public.fn_audit();