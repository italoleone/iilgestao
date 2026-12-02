// Prazo de validação do coordenador: 1 dia útil (seg–sex) após entrar em validação.
// O prazo é gravado pelo banco (tasks.validation_due_date); aqui só se lê e se compara.
export function todaySP(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}
function utc(day: string) { return new Date(`${day}T00:00:00Z`); }
/** Weekdays after `due` up to and including `today`. */
export function businessDaysAfter(due: string, today: string): number {
  let n = 0; const c = utc(due); const end = utc(today);
  while (c < end) { c.setUTCDate(c.getUTCDate() + 1); const w = c.getUTCDay(); if (w !== 0 && w !== 6) n++; }
  return n;
}
type V = { status: string; validation_due_date?: string | null };
/** Late only after the due day: on the due day itself it is not late. */
export function isValidationLate(t: V, today = todaySP()): boolean {
  return t.status === "aguardando_validacao" && !!t.validation_due_date && t.validation_due_date < today;
}
export function validationBadge(t: V, today = todaySP()): { late: boolean; label: string } | null {
  if (t.status !== "aguardando_validacao" || !t.validation_due_date) return null;
  if (isValidationLate(t, today)) {
    const x = businessDaysAfter(t.validation_due_date, today);
    return { late: true, label: `Validação atrasada · ${x} ${x === 1 ? "dia útil" : "dias úteis"}` };
  }
  const [, m, d] = t.validation_due_date.split("-");
  return { late: false, label: `Validar até ${d}/${m}` };
}
