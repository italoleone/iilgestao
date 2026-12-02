import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Pencil, Send, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useProjectDeliveries, type ProjectDelivery } from "@/hooks/useProjectDeliveries";
import { canManageDelivery, isStageReady, nextRevision } from "@/lib/projectDeliveries";
import { isTaskFinished } from "@/lib/taskStatus";
import { todaySP } from "@/lib/validationDue";
import { formatDateBR } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Props = { projectId: string; coordinatorId: string; stageName: string; tasks: { status: string }[]; names: Map<string, string> };

export function StageDeliveryBadge({ tasks, deliveries }: { tasks: { status: string }[]; deliveries: ProjectDelivery[] }) {
  const last = [...deliveries].sort((a, b) => Number(b.revision.slice(1)) - Number(a.revision.slice(1)))[0];
  return <Badge variant="secondary" className={last || isStageReady(tasks, false) ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}>
    {last ? `Enviada ${last.revision} em ${formatDateBR(last.sent_date)}` : isStageReady(tasks, false) ? "Pronta para enviar" : "Em andamento"}
  </Badge>;
}

export function ProjectStageDelivery({ projectId, coordinatorId, stageName, tasks, names }: Props) {
  const { profile } = useAuth();
  const { deliveries, refetch, error, loading } = useProjectDeliveries();
  const rows = deliveries.filter(d => d.project_id === projectId && d.stage_name === stageName)
    .sort((a, b) => Number(b.revision.slice(1)) - Number(a.revision.slice(1)));
  const canManage = canManageDelivery(profile?.role, profile?.id, coordinatorId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectDelivery | null>(null);
  const [deleting, setDeleting] = useState<ProjectDelivery | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ revision: "R00", sent_date: todaySP(), sheets: "", notes: "" });
  const remaining = tasks.filter(t => !isTaskFinished(t.status)).length;

  const edit = (row: ProjectDelivery | null) => {
    setEditing(row);
    setForm({ revision: row?.revision ?? nextRevision(rows.map(d => d.revision)), sent_date: row?.sent_date ?? todaySP(), sheets: row?.sheets ?? "", notes: row?.notes ?? "" });
    setOpen(true);
  };
  const save = async () => {
    if (!profile || !canManage) return;
    const revision = form.revision.trim().toUpperCase();
    if (!/^R\d{2,}$/.test(revision) || !form.sent_date) { toast.error("Informe a revisão (R00, R01…) e a data do envio."); return; }
    setSaving(true);
    const values = { revision, sent_date: form.sent_date, sheets: form.sheets.trim() || null, notes: form.notes.trim() || null };
    const result = editing
      ? await supabase.from("project_deliveries").update(values).eq("id", editing.id).select("id")
      : await supabase.from("project_deliveries").insert({ ...values, project_id: projectId, stage_name: stageName, sent_by: profile.id }).select("id");
    setSaving(false);
    if (result.error || !result.data?.length) { toast.error(result.error?.code === "23505" ? "Esta revisão já foi registrada para a etapa." : "Não foi possível salvar o envio."); return; }
    await refetch();
    setOpen(false);
    toast.success(editing ? "Envio atualizado." : "Envio ao cliente registrado.");
  };
  const remove = async () => {
    if (!deleting || !canManage) return;
    setSaving(true);
    const result = await supabase.from("project_deliveries").delete().eq("id", deleting.id).select("id");
    setSaving(false);
    if (result.error || !result.data?.length) { toast.error("Não foi possível excluir o envio."); return; }
    await refetch(); setDeleting(null); toast.success("Registro de envio excluído.");
  };

  return <div className="space-y-3 mb-4 border-b pb-4">
    {error && <p className="text-sm text-destructive">Não foi possível carregar os envios.</p>}
    {canManage && <Button size="sm" variant="outline" className="gap-2" onClick={() => edit(null)} disabled={!!error || loading}><Send className="h-4 w-4" />Registrar envio ao cliente</Button>}
    {rows.length > 0 && <div className="space-y-2"><p className="text-xs font-medium text-muted-foreground">Histórico de envios</p>{rows.map(row => <div key={row.id} className="flex items-start gap-3 text-sm">
      <div className="flex-1 min-w-0"><p className="font-medium">{row.revision} · {formatDateBR(row.sent_date)} · {names.get(row.sent_by) || "Usuário"}</p>
        <p className="text-xs text-muted-foreground">{row.task_ids.length} tarefas finalizadas no envio</p>
        {row.sheets && <p className="whitespace-pre-wrap break-words">Pranchas: {row.sheets}</p>}{row.notes && <p className="whitespace-pre-wrap break-words text-muted-foreground">{row.notes}</p>}
      </div>
      {canManage && <div className="flex shrink-0"><Button size="icon" variant="ghost" aria-label={`Editar envio ${row.revision}`} title="Editar envio" onClick={() => edit(row)}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label={`Excluir envio ${row.revision}`} title="Excluir envio" onClick={() => setDeleting(row)}><Trash2 className="h-4 w-4" /></Button></div>}
    </div>)}</div>}
    <Dialog open={open} onOpenChange={value => { if (!saving) setOpen(value); }}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{editing ? "Editar envio ao cliente" : "Registrar envio ao cliente"}</DialogTitle></DialogHeader>
      <p className="text-sm font-medium">{stageName}</p>
      {!editing && remaining > 0 && <p className="text-sm text-warning">{remaining} {remaining === 1 ? "tarefa ainda não aprovada" : "tarefas ainda não aprovadas"}. O envio pode ser registrado mesmo assim.</p>}
      <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="delivery-revision">Revisão</Label><Input id="delivery-revision" value={form.revision} onChange={e => setForm({ ...form, revision: e.target.value })} /></div><div className="space-y-2"><Label htmlFor="delivery-date">Data do envio</Label><Input id="delivery-date" type="date" value={form.sent_date} onChange={e => setForm({ ...form, sent_date: e.target.value })} /></div></div>
      <div className="space-y-2"><Label htmlFor="delivery-sheets">Pranchas / arquivos (opcional)</Label><Textarea id="delivery-sheets" value={form.sheets} onChange={e => setForm({ ...form, sheets: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="delivery-notes">Observação (opcional)</Label><Textarea id="delivery-notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
      <DialogFooter><Button variant="outline" disabled={saving} onClick={() => setOpen(false)}>Cancelar</Button><Button disabled={saving} onClick={() => void save()}>{saving ? "Salvando…" : "Salvar envio"}</Button></DialogFooter>
    </DialogContent></Dialog>
    <AlertDialog open={!!deleting} onOpenChange={value => { if (!value && !saving) setDeleting(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir registro de envio?</AlertDialogTitle><AlertDialogDescription>Excluir a revisão {deleting?.revision} desta etapa? As tarefas e os arquivos não serão alterados.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={saving} onClick={e => { e.preventDefault(); void remove(); }}>Excluir registro</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}