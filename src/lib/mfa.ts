import { supabase } from "@/integrations/supabase/client";

/** Papéis que precisam da verificação em duas etapas (app autenticador). */
export const MFA_ROLES = ["admin_geral", "admin"] as const;

export type MfaStatus = "not_required" | "checking" | "enroll" | "verify" | "ok";

export function requiresMfa(role: string | null | undefined): boolean {
  return !!role && (MFA_ROLES as readonly string[]).includes(role);
}

/** Decide a tela a partir do nível atual da sessão e dos fatores verificados. */
export function mfaStatusFor(role: string | null | undefined, currentLevel: string | null, verifiedTotp: number): MfaStatus {
  if (!requiresMfa(role)) return "not_required";
  if (currentLevel === "aal2") return "ok";
  return verifiedTotp > 0 ? "verify" : "enroll";
}

/** Colunas de profiles liberadas para leitura (cost_per_hour é legado e não é legível). */
export const PROFILE_COLUMNS = "id, name, email, discipline, monthly_capacity_hours, avatar_url, created_at, status, is_coordenador";

export async function loadMfaStatus(role: string | null | undefined): Promise<MfaStatus> {
  if (!requiresMfa(role)) return "not_required";
  const [{ data: aal }, { data: factors }] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);
  return mfaStatusFor(role, aal?.currentLevel ?? null, factors?.totp?.length ?? 0);
}

/** Remove cadastros iniciados e não concluídos, para não acumular fatores pendentes. */
export async function clearUnverifiedFactors() {
  const { data } = await supabase.auth.mfa.listFactors();
  const pending = (data?.all ?? []).filter((f) => f.status !== "verified");
  for (const f of pending) await supabase.auth.mfa.unenroll({ factorId: f.id });
}
