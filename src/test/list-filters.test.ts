import { describe, expect, it } from "vitest";
import { filterStorageKey, listReturnUrl, readRememberedFilters, rememberFilters, resolveListFilters, writeListFilters } from "@/lib/listFilters";

describe("Filtros persistentes das listas", () => {
  const defaults = { busca: "", projeto: "all", etapa: "all", usuario: "all", status: "all", aba: "todas" };
  it("preserva todos os seis filtros de tarefas, inclusive acentos", () => {
    const filters = { busca: "Revisão & estrutura", projeto: "p1", etapa: "Pré-executivo", usuario: "u1", status: "pausada", aba: "aguardando_envio" };
    expect(resolveListFilters(new URLSearchParams(writeListFilters(new URLSearchParams(), filters).toString()), defaults)).toEqual(filters);
  });
  it("URL tem prioridade integral sobre últimos filtros", () => {
    expect(resolveListFilters(new URLSearchParams("busca=Daniel"), defaults, { projeto: "antigo", status: "aprovada" })).toEqual({ ...defaults, busca: "Daniel" });
  });
  it("sem filtros na URL lembra os últimos daquela página", () => {
    expect(resolveListFilters(new URLSearchParams(), defaults, { busca: "Lucas", status: "aprovada" })).toEqual({ ...defaults, busca: "Lucas", status: "aprovada" });
  });
  it("limpar filtros explicitamente não ressuscita os últimos", () => {
    expect(resolveListFilters(writeListFilters(new URLSearchParams(), defaults), defaults, { busca: "antiga" })).toEqual(defaults);
  });
  it("preserva abas e opções booleanas de Recebimentos e cobranças", () => {
    const d = { aba: "lancamentos", review: false, sem_venda: false, testes: false };
    const values = { aba: "saldos", review: true, sem_venda: true, testes: false };
    expect(resolveListFilters(writeListFilters(new URLSearchParams(), values), d)).toEqual(values);
  });
  it("preserva parâmetros extras, como cobrança selecionada", () => {
    expect(writeListFilters(new URLSearchParams("cobranca=c1"), { periodo: "90" }).get("cobranca")).toBe("c1");
  });
  it("separa os filtros por pessoa e página", () => {
    expect(filterStorageKey("daniel", "/tarefas")).not.toBe(filterStorageKey("lucas", "/tarefas"));
    expect(filterStorageKey("daniel", "/tarefas")).not.toBe(filterStorageKey("daniel", "/projetos"));
  });
  it("localStorage indisponível ou inválido não impede navegação", () => {
    const unavailable = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(readRememberedFilters(unavailable, "key")).toEqual({});
    expect(() => rememberFilters(unavailable, "key", defaults)).not.toThrow();
    expect(readRememberedFilters({ ...unavailable, getItem: () => "{broken" }, "key")).toEqual({});
  });
  it("retorno direto não inventa origem nem aceita endereço externo", () => {
    expect(listReturnUrl(null)).toBeNull();
    expect(listReturnUrl({ listReturn: { url: "https://outside.example" } })).toBeNull();
    expect(listReturnUrl({ listReturn: { url: "/tarefas?status=pausada" } })).toBe("/tarefas?status=pausada");
    expect(listReturnUrl({ listReturn: { url: "/recebimentos?aba=saldos" } })).toBe("/recebimentos?aba=saldos");
    expect(listReturnUrl({ listReturn: { url: "/projetos/p1" } })).toBe("/projetos/p1");
  });
});