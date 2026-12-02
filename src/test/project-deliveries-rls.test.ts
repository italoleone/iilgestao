// @vitest-environment node
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Executes the exact production migration in isolated PostgreSQL, never writes production rows.
describe("Envios — RLS, snapshot e auditoria em PostgreSQL isolado", () => {
  const db = new PGlite();
  const P = "10000000-0000-4000-8000-000000000001";
  const coord = "20000000-0000-4000-8000-000000000001";
  const other = "20000000-0000-4000-8000-000000000002";
  const designer = "20000000-0000-4000-8000-000000000003";
  const manager = "20000000-0000-4000-8000-000000000004";
  const director = "20000000-0000-4000-8000-000000000005";
  const pending = "20000000-0000-4000-8000-000000000006";
  const taskId = "30000000-0000-4000-8000-000000000001";
  const baseline = "40000000-0000-4000-8000-000000000001";
  const as = async (uid: string, sql: string) => {
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"${uid}","role":"authenticated","aal":"aal1"}',false);`);
    try { return await db.query(sql); } finally { await db.exec("RESET ROLE"); }
  };
  beforeAll(async () => {
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
      CREATE TYPE public.app_role AS ENUM ('admin_geral','admin','planejamento','coordenador','projetista');
      CREATE TABLE public.profiles(id uuid PRIMARY KEY, status text);
      CREATE TABLE public.user_roles(user_id uuid, role public.app_role);
      CREATE FUNCTION public.has_role(_u uuid, _r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_u AND role=_r) $$;
      CREATE FUNCTION public.is_active_user() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM profiles WHERE id=auth.uid() AND status='active') $$;
      CREATE TABLE public.projects(id uuid PRIMARY KEY, responsible uuid);
      CREATE TABLE public.tasks(id uuid PRIMARY KEY, project_id uuid, stage_name text, status text);
      CREATE TABLE public.audit_events(id uuid, action text);
      CREATE FUNCTION public.fn_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO audit_events VALUES(coalesce(NEW.id,OLD.id),TG_OP); RETURN NULL; END $$;
      GRANT USAGE ON SCHEMA public, auth TO authenticated;
      GRANT SELECT ON public.projects, public.tasks TO authenticated;
      INSERT INTO profiles VALUES ('${coord}','active'),('${other}','active'),('${designer}','active'),('${manager}','active'),('${director}','active'),('${pending}','pending');
      INSERT INTO user_roles VALUES ('${coord}','coordenador'),('${other}','coordenador'),('${designer}','projetista'),('${manager}','admin'),('${director}','admin_geral'),('${pending}','admin');
      INSERT INTO projects VALUES ('${P}','${coord}');
      INSERT INTO tasks VALUES ('${taskId}','${P}','Executivo','aprovada'),('30000000-0000-4000-8000-000000000002','${P}','Executivo','pausada');
    `);
    await db.exec(readFileSync("drizzle/migrations/0011_project_stage_deliveries.sql", "utf8").replace(/--> statement-breakpoint/g, ""));
    await db.exec(`INSERT INTO project_deliveries(id,project_id,stage_name,revision,sent_by) VALUES ('${baseline}','${P}','Executivo','R00','${coord}')`);
  });
  afterAll(async () => { await db.close(); });
  it.each([["coordenador", coord], ["Gerente", manager], ["Diretor", director]])("%s registra, edita e exclui; DO com RAISE desfaz tudo", async (_, uid) => {
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"${uid}","role":"authenticated","aal":"aal2"}',false);`);
    try {
      await expect(db.exec(`DO $$ DECLARE d uuid; ids uuid[]; actor uuid; n integer; BEGIN
        INSERT INTO project_deliveries(project_id,stage_name,revision,sent_by,task_ids) VALUES ('${P}','Executivo','R01','${other}','{}') RETURNING id,task_ids,sent_by INTO d,ids,actor;
        IF ids <> ARRAY['${taskId}'::uuid] OR actor <> '${uid}'::uuid THEN RAISE EXCEPTION 'snapshot/autor incorreto'; END IF;
        UPDATE project_deliveries SET notes='revisado' WHERE id=d;
        GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'edição falhou'; END IF;
        DELETE FROM project_deliveries WHERE id=d;
        GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'exclusão falhou'; END IF;
        RAISE EXCEPTION 'ROLLBACK_TEST_OK'; END $$;`)).rejects.toThrow("ROLLBACK_TEST_OK");
    } finally { await db.exec("RESET ROLE"); }
    expect((await db.query("SELECT count(*)::int n FROM project_deliveries")).rows).toEqual([{ n: 1 }]);
    expect((await db.query("SELECT count(*)::int n FROM audit_events")).rows).toEqual([{ n: 1 }]);
  });
  it.each([["outro coordenador", other], ["projetista", designer]])("%s lê mas não registra, edita nem exclui", async (_, uid) => {
    expect((await as(uid, "SELECT id FROM project_deliveries")).rows).toHaveLength(1);
    await expect(as(uid, `INSERT INTO project_deliveries(project_id,stage_name,revision,sent_by) VALUES ('${P}','Executivo','R01','${uid}')`)).rejects.toThrow(/row-level security/);
    expect((await as(uid, "UPDATE project_deliveries SET notes='indevido' RETURNING id")).rows).toHaveLength(0);
    expect((await as(uid, "DELETE FROM project_deliveries RETURNING id")).rows).toHaveLength(0);
  });
  it("anon não tem privilégio de leitura", async () => {
    await db.exec("SET ROLE anon");
    try { await expect(db.query("SELECT * FROM project_deliveries")).rejects.toThrow(/permission denied/); }
    finally { await db.exec("RESET ROLE"); }
  });
  it("pendente não lê nem grava", async () => {
    expect((await as(pending, "SELECT id FROM project_deliveries")).rows).toHaveLength(0);
    await expect(as(pending, `INSERT INTO project_deliveries(project_id,stage_name,revision,sent_by) VALUES ('${P}','Executivo','R01','${pending}')`)).rejects.toThrow(/row-level security/);
  });
  it("snapshot histórico não pode ser reescrito", async () => {
    await expect(as(coord, `UPDATE project_deliveries SET task_ids='{}' WHERE id='${baseline}'`)).rejects.toThrow("não podem ser alterados");
  });
});