// @vitest-environment node
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// The exact applied migration runs in isolated PostgreSQL. Every workflow uses DO + RAISE rollback.
describe("Envio por tarefa — guard, RLS, marcação e lote", () => {
  const db = new PGlite();
  const project = "10000000-0000-4000-8000-000000000001";
  const coord = "20000000-0000-4000-8000-000000000001";
  const other = "20000000-0000-4000-8000-000000000002";
  const designer = "20000000-0000-4000-8000-000000000003";
  const manager = "20000000-0000-4000-8000-000000000004";
  const director = "20000000-0000-4000-8000-000000000005";
  const planning = "20000000-0000-4000-8000-000000000006";
  const pending = "20000000-0000-4000-8000-000000000007";
  const task1 = "30000000-0000-4000-8000-000000000001";
  const task2 = "30000000-0000-4000-8000-000000000002";
  const legacy = "30000000-0000-4000-8000-000000000003";
  const flow = "30000000-0000-4000-8000-000000000004";
  const rollback = async (uid: string, body: string) => {
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"${uid}","role":"authenticated","aal":"aal2"}',false);`);
    try { await expect(db.exec(`DO $$ ${body} RAISE EXCEPTION 'ROLLBACK_TEST_OK'; END $$;`)).rejects.toThrow("ROLLBACK_TEST_OK"); }
    finally { await db.exec("RESET ROLE"); }
    expect((await db.query("SELECT count(*)::int n FROM tasks WHERE sent_to_client_at IS NOT NULL OR sent_to_client_by IS NOT NULL")).rows).toEqual([{ n: 0 }]);
  };
  beforeAll(async () => {
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
      CREATE TYPE public.app_role AS ENUM ('admin_geral','admin','planejamento','coordenador','projetista');
      CREATE TABLE public.profiles(id uuid PRIMARY KEY,status text);
      CREATE TABLE public.user_roles(user_id uuid,role public.app_role);
      CREATE FUNCTION public.has_role(_u uuid,_r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role=_r) $$;
      CREATE FUNCTION public.is_active_user() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM profiles WHERE id=auth.uid() AND status='active') $$;
      CREATE TABLE public.projects(id uuid PRIMARY KEY,responsible uuid);
      CREATE TABLE public.project_deliveries(id uuid);
      CREATE TABLE public.tasks(id uuid PRIMARY KEY,project_id uuid,responsible uuid,status text,hours_worked numeric DEFAULT 0,updated_at timestamptz DEFAULT now(),status_changed_at timestamptz, rejection_reason text);
      GRANT USAGE ON SCHEMA public,auth TO authenticated;
      GRANT SELECT ON projects TO authenticated;
      GRANT SELECT,INSERT,UPDATE ON tasks TO authenticated;
      GRANT ALL ON tasks TO service_role;
      ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
      CREATE POLICY "Authenticated can update tasks" ON tasks FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
      CREATE POLICY read_tasks ON tasks FOR SELECT TO authenticated USING (true);
      CREATE POLICY insert_tasks ON tasks FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(),'admin'));
      CREATE POLICY "Somente usuarios ativos" ON tasks AS RESTRICTIVE FOR ALL TO authenticated USING ((select is_active_user())) WITH CHECK ((select is_active_user()));
      INSERT INTO profiles VALUES ('${coord}','active'),('${other}','active'),('${designer}','active'),('${manager}','active'),('${director}','active'),('${planning}','active'),('${pending}','pending');
      INSERT INTO user_roles VALUES ('${coord}','coordenador'),('${other}','coordenador'),('${designer}','projetista'),('${manager}','admin'),('${director}','admin_geral'),('${planning}','planejamento'),('${pending}','admin');
      INSERT INTO projects VALUES ('${project}','${coord}');
    `);
    await db.exec(readFileSync("drizzle/migrations/0008_prazo_validacao_tarefas.sql", "utf8").split("CREATE TABLE public.agent_validation_followups")[0]);
    await db.exec(readFileSync("drizzle/migrations/0012_task_client_delivery.sql", "utf8").replace(/--> statement-breakpoint/g, ""));
    await db.exec(`
      CREATE TRIGGER trg_tasks_guard BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION fn_tasks_guard();
      CREATE FUNCTION fn_tasks_status_changed() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF TG_OP='INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN NEW.status_changed_at:=now(); END IF; RETURN NEW; END $$;
      CREATE TRIGGER trg_tasks_status_changed BEFORE INSERT OR UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION fn_tasks_status_changed();
      INSERT INTO tasks(id,project_id,responsible,status) VALUES ('${task1}','${project}','${designer}','aprovada'),('${task2}','${project}','${designer}','aprovada'),('${legacy}','${project}','${designer}','concluida'),('${flow}','${project}','${designer}','nao_iniciada');
    `);
  });
  afterAll(async () => { await db.close(); });
  it.each([["coordenador do projeto", coord], ["Gerente", manager], ["Diretor", director]])("%s envia direto de aprovada e banco grava quem/quando", async (_, uid) => {
    await rollback(uid, `DECLARE t tasks; BEGIN UPDATE tasks SET status='enviado_cliente',sent_revision='R00' WHERE id='${task1}'; SELECT * INTO t FROM tasks WHERE id='${task1}'; IF t.status<>'enviado_cliente' OR t.sent_to_client_by IS DISTINCT FROM '${uid}'::uuid OR t.sent_to_client_at IS DISTINCT FROM now() OR t.sent_revision IS DISTINCT FROM 'R00' THEN RAISE EXCEPTION 'marcação incorreta'; END IF;`);
  });
  it.each([["outro coordenador", other], ["projetista", designer], ["planejamento", planning]])("%s não envia tarefa aprovada", async (_, uid) => {
    await rollback(uid, `DECLARE blocked boolean:=false; BEGIN BEGIN UPDATE tasks SET status='enviado_cliente' WHERE id='${task1}'; EXCEPTION WHEN raise_exception THEN blocked:=true; END; IF NOT blocked THEN RAISE EXCEPTION 'envio indevido'; END IF;`);
  });
  it.each([["aprovada → concluida", task1, "concluida"], ["concluida → enviado_cliente", legacy, "enviado_cliente"]])("projetista não executa a transição antiga %s", async (_, id, status) => {
    await rollback(designer, `DECLARE blocked boolean:=false; BEGIN BEGIN UPDATE tasks SET status='${status}' WHERE id='${id}'; EXCEPTION WHEN raise_exception THEN blocked:=true; END; IF NOT blocked THEN RAISE EXCEPTION 'transição antiga permitida'; END IF;`);
  });
  it("lote grava mesma data/hora, autor e revisão para todas", async () => {
    await rollback(coord, `DECLARE n integer; BEGIN n:=fn_send_tasks_to_client(ARRAY['${task1}'::uuid,'${task2}'::uuid],'R01'); IF n<>2 OR (SELECT count(DISTINCT sent_to_client_at) FROM tasks WHERE status='enviado_cliente')<>1 OR (SELECT count(*) FROM tasks WHERE sent_revision='R01' AND sent_to_client_by='${coord}')<>2 THEN RAISE EXCEPTION 'lote inconsistente'; END IF;`);
  });
  it("lote com uma tarefa fora de aprovação é integralmente desfeito", async () => {
    await rollback(coord, `DECLARE blocked boolean:=false; BEGIN BEGIN PERFORM fn_send_tasks_to_client(ARRAY['${task1}'::uuid,'${legacy}'::uuid],NULL); EXCEPTION WHEN raise_exception THEN blocked:=true; END; IF NOT blocked OR EXISTS(SELECT 1 FROM tasks WHERE id='${task1}' AND status<>'aprovada') THEN RAISE EXCEPTION 'lote parcial'; END IF;`);
  });
  it("ninguém forja data/autor do envio", async () => {
    await rollback(director, `DECLARE blocked boolean:=false; BEGIN BEGIN UPDATE tasks SET status='enviado_cliente',sent_to_client_at='2000-01-01',sent_to_client_by='${other}' WHERE id='${task1}'; EXCEPTION WHEN raise_exception THEN blocked:=true; END; IF NOT blocked THEN RAISE EXCEPTION 'metadados forjados'; END IF;`);
  });
  it("sem revisão é permitido e repetir o envio não muda o registro", async () => {
    await rollback(coord, `DECLARE t tasks; n integer; blocked boolean:=false; BEGIN n:=fn_send_tasks_to_client(ARRAY['${task1}'::uuid],NULL); SELECT * INTO t FROM tasks WHERE id='${task1}'; IF n<>1 OR t.sent_revision IS NOT NULL THEN RAISE EXCEPTION 'revisão deveria ser opcional'; END IF; BEGIN PERFORM fn_send_tasks_to_client(ARRAY['${task1}'::uuid],'R01'); EXCEPTION WHEN raise_exception THEN blocked:=true; END; IF NOT blocked OR (SELECT sent_revision FROM tasks WHERE id='${task1}') IS NOT NULL THEN RAISE EXCEPTION 'envio duplicado'; END IF;`);
  });
  it("fluxo iniciar, pausar, validar sem PDF e aprovar continua funcionando", async () => {
    await rollback(designer, `DECLARE t tasks; BEGIN UPDATE tasks SET status='em_andamento' WHERE id='${flow}'; UPDATE tasks SET status='pausada' WHERE id='${flow}'; UPDATE tasks SET status='aguardando_validacao' WHERE id='${flow}'; SELECT * INTO t FROM tasks WHERE id='${flow}'; IF t.validation_due_date IS NULL OR t.status<>'aguardando_validacao' THEN RAISE EXCEPTION 'validação falhou'; END IF; PERFORM set_config('request.jwt.claims','{"sub":"${coord}","role":"authenticated","aal":"aal1"}',true); UPDATE tasks SET status='aprovada',rejection_reason=NULL WHERE id='${flow}'; SELECT * INTO t FROM tasks WHERE id='${flow}'; IF t.validation_due_date IS NOT NULL OR t.status<>'aprovada' THEN RAISE EXCEPTION 'aprovação falhou'; END IF;`);
  });
  it("pendente não lê e não executa envio", async () => {
    await rollback(pending, `DECLARE blocked boolean:=false; BEGIN IF EXISTS(SELECT 1 FROM tasks) THEN RAISE EXCEPTION 'pendente leu'; END IF; BEGIN PERFORM fn_send_tasks_to_client(ARRAY['${task1}'::uuid],NULL); EXCEPTION WHEN raise_exception THEN blocked:=true; END; IF NOT blocked THEN RAISE EXCEPTION 'pendente enviou'; END IF;`);
  });
  it("anon não pode executar a função", async () => {
    await db.exec("SET ROLE anon");
    try { await expect(db.exec(`SELECT fn_send_tasks_to_client(ARRAY['${task1}'::uuid],NULL)`)).rejects.toThrow(/permission denied/); }
    finally { await db.exec("RESET ROLE"); }
  });
});