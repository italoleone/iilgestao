import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useListFilters, useReturnToList } from "@/hooks/useListFilters";
import { filterStorageKey } from "@/lib/listFilters";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ profile: { id: "daniel" } }) }));

function List() {
  const { filters, setFilters, listState } = useListFilters({ busca: "", status: "all", aba: "todas" });
  const navigate = useNavigate();
  const location = useLocation();
  return <main><input aria-label="Busca" value={filters.busca} onChange={e => setFilters(p => ({ ...p, busca: e.target.value }))} />
    <output>{location.pathname + location.search}</output>
    <button onClick={() => { setFilters(p => ({ ...p, aba: "aguardando_envio" })); setFilters(p => ({ ...p, status: "aprovada" })); }}>Aba</button>
    <button onClick={() => navigate("/tarefas/t1", { state: listState })}>Abrir</button></main>;
}
function Detail() {
  const back = useReturnToList("/tarefas");
  return <button onClick={back}>Voltar</button>;
}
function App() { return <BrowserRouter><Routes><Route path="/tarefas" element={<List />} /><Route path="/tarefas/:id" element={<Detail />} /></Routes></BrowserRouter>; }

describe("Navegação com filtros na URL", () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear();
    window.history.replaceState({ idx: 0 }, "", "/tarefas");
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  it("busca usa replace e voltar do detalhe mantém filtros sem empilhar teclas", async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("Busca"), { target: { value: "Daniel" } });
    expect(window.history.state.idx).toBe(0);
    fireEvent.click(screen.getByText("Aba"));
    expect(new URLSearchParams(window.location.search).get("status")).toBe("aprovada");
    expect(new URLSearchParams(window.location.search).get("aba")).toBe("aguardando_envio");
    fireEvent.click(screen.getByText("Abrir"));
    expect(window.history.state.idx).toBe(1);
    fireEvent.click(screen.getByText("Voltar"));
    await waitFor(() => expect(screen.getByLabelText("Busca")).toHaveValue("Daniel"));
    expect(new URLSearchParams(window.location.search).get("aba")).toBe("aguardando_envio");
    expect(window.history.state.idx).toBe(0);
  });
  it("link direto retorna à lista em vez de sair do app", async () => {
    window.history.replaceState({ idx: 0 }, "", "/tarefas/t1");
    render(<App />);
    fireEvent.click(screen.getByText("Voltar"));
    await waitFor(() => expect(window.location.pathname).toBe("/tarefas"));
  });
  it("carregamento lembra filtros, mas URL parcial não herda filtros antigos", () => {
    localStorage.setItem(filterStorageKey("daniel", "/tarefas"), JSON.stringify({ busca: "memória", status: "pausada" }));
    render(<App />);
    expect(screen.getByLabelText("Busca")).toHaveValue("memória");
    cleanup();
    window.history.replaceState({ idx: 0 }, "", "/tarefas?busca=URL");
    render(<App />);
    expect(screen.getByLabelText("Busca")).toHaveValue("URL");
    expect(new URLSearchParams(window.location.search).get("status")).toBeNull();
  });
  it("salva rolagem por URL e restaura ao voltar do detalhe", async () => {
    let y = 0;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
    vi.mocked(window.scrollTo).mockImplementation((_, top) => { y = Number(top); });
    render(<App />);
    y = 640;
    fireEvent.scroll(window);
    const url = window.location.pathname + window.location.search;
    expect(JSON.parse(sessionStorage.getItem(`${filterStorageKey("daniel", "/tarefas")}:scroll:${url}`) || "{}").window).toBe(640);
    fireEvent.click(screen.getByText("Abrir"));
    y = 0;
    fireEvent.click(screen.getByText("Voltar"));
    await waitFor(() => expect(y).toBe(640));
  });
});