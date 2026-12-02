import { useCallback, useEffect, useMemo, useRef, type SetStateAction } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { filterStorageKey, listReturnUrl, readRememberedFilters, rememberFilters, resolveListFilters, writeListFilters, type FilterValues } from "@/lib/listFilters";

export function useListFilters<T extends FilterValues>(defaults: T, ready = true) {
  const { profile } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const defaultsJson = JSON.stringify(defaults);
  const storageKey = profile?.id ? filterStorageKey(profile.id, location.pathname) : null;
  const filters = useMemo(() => {
    let remembered: FilterValues = {};
    try { if (storageKey) remembered = readRememberedFilters(localStorage, storageKey); } catch { /* unavailable */ }
    return resolveListFilters(params, defaults, remembered);
  }, [location.search, storageKey, defaultsJson]);
  const current = useRef({ filters, params });
  current.current = { filters, params };

  const setFilters = useCallback((value: SetStateAction<T>) => {
    const next = typeof value === "function" ? value(current.current.filters) : value;
    const nextParams = writeListFilters(current.current.params, next);
    current.current = { filters: next, params: nextParams };
    setParams(nextParams, { replace: true, state: location.state });
  }, [setParams, location.state]);

  useEffect(() => {
    if (!storageKey) return;
    try { rememberFilters(localStorage, storageKey, filters); } catch { /* unavailable */ }
    if (!Object.keys(defaults).some(key => params.has(key))) {
      setParams(writeListFilters(params, filters), { replace: true, state: location.state });
    }
  }, [storageKey, location.search, defaultsJson, filters, setParams]);

  useListScroll(storageKey, location.pathname + location.search, ready);
  return { filters, setFilters, listState: { listReturn: { url: location.pathname + location.search } } };
}

/** Wait for asynchronously loaded rows before restoring, and never overwrite an unrestored position. */
function useListScroll(userKey: string | null, url: string, ready: boolean) {
  useEffect(() => {
    if (!userKey || !ready) return;
    const key = `${userKey}:scroll:${url}`;
    const main = document.querySelector("main");
    let saved: { window: number; main: number } | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(key) || "null"); } catch { /* unavailable */ }
    let restored = !saved;
    let frame = 0;
    const started = performance.now();
    const restore = () => {
      if (!saved) return;
      window.scrollTo(0, saved.window);
      if (main) main.scrollTop = saved.main;
      if ((Math.abs(window.scrollY - saved.window) < 2 && Math.abs((main?.scrollTop || 0) - saved.main) < 2) || performance.now() - started > 3000) restored = true;
      else frame = requestAnimationFrame(restore);
    };
    if (saved) frame = requestAnimationFrame(restore);
    const save = () => {
      if (!restored) return;
      try { sessionStorage.setItem(key, JSON.stringify({ window: window.scrollY, main: main?.scrollTop || 0 })); } catch { /* unavailable */ }
    };
    window.addEventListener("scroll", save, { passive: true });
    main?.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", save);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", save);
      main?.removeEventListener("scroll", save);
      window.removeEventListener("pagehide", save);
    };
  }, [userKey, url, ready]);
}

export function useReturnToList(fallback: "/tarefas" | "/projetos") {
  const location = useLocation();
  const navigate = useNavigate();
  return useCallback(() => {
    const origin = listReturnUrl(location.state);
    if (origin && typeof window.history.state?.idx === "number" && window.history.state.idx > 0) navigate(-1);
    else navigate(origin || fallback);
  }, [location.state, navigate, fallback]);
}