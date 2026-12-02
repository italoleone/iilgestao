export type FilterValues = Record<string, string | boolean>;
export interface FilterStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }

export function filterStorageKey(userId: string, pathname: string) {
  return `leone:list-filters:${userId}:${pathname}`;
}

export function readRememberedFilters(storage: FilterStorage, key: string): FilterValues {
  try {
    const value = JSON.parse(storage.getItem(key) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

export function rememberFilters(storage: FilterStorage, key: string, filters: FilterValues) {
  try { storage.setItem(key, JSON.stringify(filters)); } catch { /* Storage may be unavailable. */ }
}

/** Any recognized URL filter makes the whole URL authoritative, including omitted defaults. */
export function resolveListFilters<T extends FilterValues>(params: URLSearchParams, defaults: T, remembered: FilterValues = {}): T {
  const fromUrl = Object.keys(defaults).some(key => params.has(key));
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => {
    const value = fromUrl ? params.get(key) : remembered[key];
    if (typeof fallback === "boolean") return [key, value == null ? fallback : value === true || value === "1"];
    return [key, typeof value === "string" ? value : fallback];
  })) as T;
}

export function writeListFilters<T extends FilterValues>(params: URLSearchParams, values: T) {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(values)) next.set(key, typeof value === "boolean" ? value ? "1" : "0" : value);
  return next;
}

export function listReturnUrl(state: unknown): string | null {
  if (!state || typeof state !== "object" || !("listReturn" in state)) return null;
  const origin = state.listReturn;
  if (!origin || typeof origin !== "object" || !("url" in origin) || typeof origin.url !== "string") return null;
  return /^\/(tarefas|projetos|demandas|recebimentos|painel-cobrancas)(\?|$)/.test(origin.url) || /^\/projetos\/[a-zA-Z0-9-]+(\?|$)/.test(origin.url) ? origin.url : null;
}