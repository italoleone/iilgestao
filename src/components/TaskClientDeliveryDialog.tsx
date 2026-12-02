import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { todaySP } from "@/lib/validationDue";
import { formatDateBR } from "@/lib/utils";
import { toast } from "sonner";

export function TaskClientDeliveryDialog({ open, onOpenChange, taskIds, onSent }: { open: boolean; onOpenChange: (open: boolean) => void; taskIds: string[]; onSent: () => void | Promise<void> }) {
  const [revision, setRevision] = useState("");
  const [saving, setSaving] = useState(false);
  const send = async () => {
    if (!taskIds.length || saving) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc("fn_send_tasks_to_client", { _task_ids: taskIds, _revision: revision.trim() || undefined });
      if (error || data !== new Set(taskIds).size) {
        toast.error("Não foi possível registrar o envio. Atualize a lista e confira as tarefas selecionadas.");
        return;
      }
      await onSent();
      onOpenChange(false);
      setRevision("");
      toast.success(`${data} ${data === 1 ? "tarefa marcada como enviada" : "tarefas marcadas como enviadas"} ao cliente.`);
    } catch { toast.error("Não foi possível registrar o envio. Tente novamente."); }
    finally { setSaving(false); }
  };
  return <Dialog open={open} onOpenChange={value => { if (!saving) onOpenChange(value); }}><DialogContent>
    <DialogHeader><DialogTitle>Marcar como enviada ao cliente</DialogTitle><DialogDescription>{taskIds.length} {taskIds.length === 1 ? "tarefa aprovada" : "tarefas aprovadas"} · Data do registro: {formatDateBR(todaySP())}</DialogDescription></DialogHeader>
    <div className="space-y-2"><Label htmlFor="task-sent-revision">Revisão (opcional)</Label><Input id="task-sent-revision" placeholder="R00" value={revision} onChange={e => setRevision(e.target.value)} /></div>
    <DialogFooter><Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancelar</Button><Button disabled={saving || !taskIds.length} onClick={() => void send()}>{saving ? "Registrando…" : "Confirmar envio"}</Button></DialogFooter>
  </DialogContent></Dialog>;
}