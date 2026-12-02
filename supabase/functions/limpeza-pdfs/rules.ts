export const RETENTION_DAYS = 20;
export const CLEANUP_BUCKETS = ["task-files", "task-attachments"] as const;

export type Candidate = { bucket_id: string; name: string; size: number };

/** Só PDFs de conferência dos buckets de tarefa; modelos de proposta e áudios nunca entram. */
export function eligible(c: Candidate): boolean {
  return (CLEANUP_BUCKETS as readonly string[]).includes(c.bucket_id) && /\.pdf$/i.test(c.name);
}

export function summarize(list: Candidate[]) {
  const byBucket: Record<string, { files: number; bytes: number; mb: number }> = {};
  let bytes = 0;
  for (const c of list) {
    const b = (byBucket[c.bucket_id] ??= { files: 0, bytes: 0, mb: 0 });
    b.files++; b.bytes += Number(c.size) || 0; bytes += Number(c.size) || 0;
  }
  for (const b of Object.values(byBucket)) b.mb = Math.round((b.bytes / 1048576) * 100) / 100;
  return { files: list.length, bytes, byBucket };
}

export function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}
