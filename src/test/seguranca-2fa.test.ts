import { describe, expect, it } from "vitest";
import { vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { mfaStatusFor, requiresMfa } from "@/lib/mfa";
import { eligible, summarize } from "../../supabase/functions/limpeza-pdfs/rules";

describe("verificação em duas etapas", () => {
  it("é obrigatória só para Diretor e Gerente", () => {
    expect(requiresMfa("admin_geral")).toBe(true);
    expect(requiresMfa("admin")).toBe(true);
    for (const r of ["planejamento", "coordenador", "projetista"]) expect(requiresMfa(r)).toBe(false);
  });
  it("sem app cadastrado pede cadastro; com app pede código; aal2 libera", () => {
    expect(mfaStatusFor("admin", "aal1", 0)).toBe("enroll");
    expect(mfaStatusFor("admin", "aal1", 1)).toBe("verify");
    expect(mfaStatusFor("admin_geral", "aal2", 1)).toBe("ok");
    expect(mfaStatusFor("projetista", "aal1", 0)).toBe("not_required");
  });
});

describe("limpeza de PDFs", () => {
  it("só PDFs dos buckets de tarefa; modelos de proposta e áudios ficam", () => {
    expect(eligible({ bucket_id: "task-files", name: "a/review.pdf", size: 1 })).toBe(true);
    expect(eligible({ bucket_id: "task-attachments", name: "x.PDF", size: 1 })).toBe(true);
    expect(eligible({ bucket_id: "task-attachments", name: "x.dwg", size: 1 })).toBe(false);
    expect(eligible({ bucket_id: "proposal-templates", name: "modelo.pdf", size: 1 })).toBe(false);
    expect(eligible({ bucket_id: "meeting-audio", name: "a.pdf", size: 1 })).toBe(false);
  });
  it("soma arquivos e MB por bucket", () => {
    const s = summarize([
      { bucket_id: "task-files", name: "a.pdf", size: 1048576 },
      { bucket_id: "task-files", name: "b.pdf", size: 1048576 },
      { bucket_id: "task-attachments", name: "c.pdf", size: 524288 },
    ]);
    expect(s.files).toBe(3);
    expect(s.byBucket["task-files"]).toMatchObject({ files: 2, mb: 2 });
    expect(s.byBucket["task-attachments"]).toMatchObject({ files: 1, mb: 0.5 });
  });
});
