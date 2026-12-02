import { useEffect, useMemo, useState } from "react";
import { useListFilters } from "@/hooks/useListFilters";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProjectCombobox } from "@/components/ProjectCombobox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { fetchAllRows } from "@/lib/fetchAll";
import { supabase } from "@/integrations/supabase/client";
import { DemandConversation } from "@/components/DemandConversation";
import { filterRequestScope, requestsForMe } from "@/lib/demandRequests";
import { useToast } from "@/hooks/use-toast";
import { Plus, ClipboardCheck, Pencil, User, UserCheck, Hash, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import {
  DEMAND_TYPES,
  DEMAND_TYPE_LABELS,
  DEMAND_TYPE_COLORS,
  type DemandType,
} from "@/types/demands";

interface ProjectOption {
  id: string;
  name: string;
  status?: string;
}

interface UserOption {
  id: string;
  name: string;
}

interface Demand {
  id: string;
  project_id: string;
  demand_type: DemandType;
  description: string;
  created_by: string;
  is_done: boolean;
  done_at: string | null;
  created_at: string;
  priority: number | null;
  assigned_to: string | null;
  kanban_assignee_nome: string | null;
  kanban_assignee_id: string | null;
  assigned_profile?: { name: string } | null;
  coordenador_id: string | null;
  coordenador_profile?: { name: string } | null;
  source?: string;
  source_message_id?: string | null;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR");
}

interface DemandFormDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  projects: ProjectOption[];
  users: UserOption[];
  coordenadores: UserOption[];
  demand?: Demand | null;
  onSaved: () => void;
}

function DemandFormDialog({ open, onOpenChange, projects, users, coordenadores, demand, onSaved }: DemandFormDialogProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const isEdit = !!demand;

  const [demandType, setDemandType] = useState<DemandType | "">("");
  const [projectId, setProjectId] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<string>("");
  const [assignedTo, setAssignedTo] = useState<string>("none");
  const [coordenadorId, setCoordenadorId] = useState<string>("none");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setDemandType(demand?.demand_type ?? "");
      setProjectId(demand?.project_id ?? "");
      setDescription(demand?.description ?? "");
      setPriority(demand?.priority != null ? String(demand.priority) : "");
      setAssignedTo(demand?.assigned_to ?? "none");
      setCoordenadorId(demand?.coordenador_id ?? "none");
    }
  }, [open, demand]);

  const handleSubmit = async () => {
    if (!profile || !demandType || !projectId || !description.trim()) return;
    setSubmitting(true);
    const priorityValue = priority.trim() === "" ? null : Math.max(1, parseInt(priority, 10));
    const assignedValue = assignedTo === "none" ? null : assignedTo;
    const coordenadorValue = coordenadorId === "none" ? null : coordenadorId;
    let error;
    if (isEdit && demand) {
      ({ error } = await supabase
        .from("demands")
        .update({
          demand_type: demandType,
          project_id: projectId,
          description: description.trim(),
          priority: priorityValue,
          assigned_to: assignedValue,
          coordenador_id: coordenadorValue,
        })
        .eq("id", demand.id)
        .select("id")
        .then((res) => (!res.error && (!res.data || res.data.length === 0)
          ? { ...res, error: { message: "Sem permissão para alterar esta demanda" } as any }
          : res)));
    } else {
      ({ error } = await supabase.from("demands").insert({
        demand_type: demandType,
        project_id: projectId,
        description: description.trim(),
        created_by: profile.id,
        priority: priorityValue,
        assigned_to: assignedValue,
        coordenador_id: coordenadorValue,
      }));
    }
    setSubmitting(false);
    if (error) {
      toast({
        title: isEdit ? "Erro ao salvar demanda" : "Erro ao criar demanda",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    toast({ title: isEdit ? "Demanda atualizada" : "Demanda criada com sucesso" });
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar Demanda" : "Nova Demanda"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Tipo de Demanda</Label>
            <Select value={demandType} onValueChange={(v) => setDemandType(v as DemandType)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecionar tipo..." />
              </SelectTrigger>
              <SelectContent>
                {DEMAND_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    <div className="flex items-center gap-2">
                      <span className={cn("h-2 w-2 rounded-full", DEMAND_TYPE_COLORS[t].dot)} />
                      {DEMAND_TYPE_LABELS[t]}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Projeto</Label>
            <ProjectCombobox
              projects={projects.filter((p) => p.status !== "concluido")}
              value={projectId}
              onValueChange={setProjectId}
              placeholder="Selecionar projeto..."
            />
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea
              placeholder="Ex: Fazer furação do tipo X"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
          </div>
          <div className="space-y-2">
            <Label>Prioridade</Label>
            <Input
              type="number"
              min={1}
              placeholder="Ex: 1"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Responsável</Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger>
                <SelectValue placeholder="Selecionar responsável..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem responsável</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Coordenador</Label>
            <Select value={coordenadorId} onValueChange={setCoordenadorId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecionar coordenador..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem coordenador</SelectItem>
                {coordenadores.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={handleSubmit}
            disabled={!demandType || !projectId || !description.trim() || submitting}
          >
            {submitting ? "Salvando..." : isEdit ? "Salvar Alterações" : "Criar Demanda"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface PriorityCellProps {
  demand: Demand;
  canEdit: boolean;
  onUpdate: (id: string, priority: number | null) => Promise<void>;
}

function PriorityCell({ demand, canEdit, onUpdate }: PriorityCellProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState<string>(demand.priority != null ? String(demand.priority) : "");

  useEffect(() => {
    setValue(demand.priority != null ? String(demand.priority) : "");
  }, [demand.priority]);

  const commit = async () => {
    setEditing(false);
    const trimmed = value.trim();
    const parsed = trimmed === "" ? null : parseInt(trimmed, 10);
    if (parsed !== null && (!Number.isFinite(parsed) || parsed < 1)) {
      setValue(demand.priority != null ? String(demand.priority) : "");
      return;
    }
    if (parsed === demand.priority) return;
    await onUpdate(demand.id, parsed);
  };

  if (editing && canEdit) {
    return (
      <input
        type="number"
        min={1}
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setValue(demand.priority != null ? String(demand.priority) : "");
            setEditing(false);
          }
        }}
        className="w-16 text-xs border-b border-input bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    );
  }

  if (demand.priority == null) return null;

  const badge = (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border bg-primary/10 text-primary border-primary/20">
      <Hash size={10} /> {demand.priority}
    </span>
  );

  if (!canEdit) return badge;

  return (
    <button type="button" onClick={() => setEditing(true)} className="focus:outline-none">
      {badge}
    </button>
  );
}

export default function Demandas() {
  const { profile, isDiretorOrGerente, isPlanejamento, isCoordenador } = useAuth();
  const { toast } = useToast();

  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [coordenadores, setCoordenadores] = useState<UserOption[]>([]);
  const [demands, setDemands] = useState<Demand[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editDemand, setEditDemand] = useState<Demand | null>(null);
  const { filters, setFilters } = useListFilters({ tipo: "all" as "all" | DemandType, projeto: "all", usuario: "all", visao: "list" as "list" | "kanban", escopo: "all" as "all" | "assigned" | "created" }, !loading);
  const { tipo: filter, projeto: projectFilter, usuario: userFilter, visao: viewMode, escopo: scope } = filters;
  const setFilter = (tipo: "all" | DemandType) => setFilters(p => ({ ...p, tipo }));
  const setProjectFilter = (projeto: string) => setFilters(p => ({ ...p, projeto }));
  const setUserFilter = (usuario: string) => setFilters(p => ({ ...p, usuario }));
  const setViewMode = (visao: "list" | "kanban") => setFilters(p => ({ ...p, visao }));
  const setScope = (escopo: "all" | "assigned" | "created") => setFilters(p => ({ ...p, escopo }));
  const [deleteTarget, setDeleteTarget] = useState<Demand | null>(null);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const canUseKanban = isCoordenador || isDiretorOrGerente || isPlanejamento;

  const canManageDemand = (d: Demand) =>
    !!profile && (isDiretorOrGerente || isPlanejamento || d.created_by === profile.id || d.coordenador_id === profile.id);
  const canToggleDemand = (d: Demand) =>
    !!profile && (canManageDemand(d) || d.assigned_to === profile.id);
  const NO_PERM = "Sem permissão para alterar esta demanda";
  const [myTeam, setMyTeam] = useState<UserOption[]>([]);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [newMemberId, setNewMemberId] = useState<string>("");
  const [memberPickerOpen, setMemberPickerOpen] = useState(false);
  const [activeUsers, setActiveUsers] = useState<UserOption[]>([]);

  const seesAll = true;

  const fetchAll = async () => {
    if (!profile) return;
    const demandsQuery = () => {
      const q = supabase
        .from("demands")
        .select("*, assigned_profile:profiles!assigned_to(name), coordenador_profile:profiles!coordenador_id(name)")
        .order("created_at", { ascending: false });
      return seesAll ? q : q.eq("created_by", profile.id);
    };
    const [projectsRes, usersRes, demandsRes, rolesRes, commentsRes] = await Promise.all([
      fetchAllRows<any>(() => supabase.from("projects").select("id, name, status").order("name")).then((data) => ({ data, error: null as any }), (error) => ({ data: null as any, error })),
      supabase.from("profiles").select("id, name").order("name"),
      fetchAllRows<any>(demandsQuery).then((data) => ({ data, error: null as any }), (error) => ({ data: null as any, error })),
      supabase.from("profiles").select("id, name").eq("is_coordenador", true).order("name"),
      fetchAllRows<{ id: string; demand_id: string }>(() => supabase.from("demand_comments").select("id,demand_id")).catch(() => null),
    ]);
    if (projectsRes.data) setProjects(projectsRes.data as ProjectOption[]);
    if (usersRes.data) {
      setUsers(usersRes.data as UserOption[]);
    }
    setCoordenadores((rolesRes.data ?? []) as UserOption[]);

    if (demandsRes.data) setDemands(demandsRes.data as unknown as Demand[]);
    if (commentsRes) {
      const counts: Record<string, number> = {};
      for (const c of commentsRes) counts[c.demand_id] = (counts[c.demand_id] ?? 0) + 1;
      setCommentCounts(counts);
    }
    setLoading(false);
  };

  const fetchMyTeam = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from("coordenador_projetistas")
      .select("projetista_id, projetista:profiles!projetista_id(name)")
      .eq("coordenador_id", profile.id);
    const mapped = ((data ?? []) as any[])
      .filter((r) => r.projetista_id)
      .map((r) => ({ id: r.projetista_id as string, name: (r.projetista?.name ?? "") as string }))
      .sort((a, b) => a.name.localeCompare(b.name));
    setMyTeam(mapped);
  };

  useEffect(() => {
    if (!addMemberOpen) return;
    supabase.from("profiles").select("id, name").eq("status", "active").order("name").then(({ data }) => {
      setActiveUsers((data ?? []) as UserOption[]);
    });
  }, [addMemberOpen]);

  useEffect(() => {
    fetchAll();
    if (canUseKanban) fetchMyTeam();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, seesAll, canUseKanban]);

  useEffect(() => {
    if (!profile?.id) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (!disposed) void fetchAll(); }, 300);
    };
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    const channel = supabase.channel(`demands-${profile.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "demands" }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "demands" }, refresh)
      .subscribe(status => { if (status === "SUBSCRIBED") refresh(); });
    const polling = setInterval(visible, 60000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => {
      disposed = true; clearTimeout(timer); clearInterval(polling);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visible);
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const projectName = (id: string) => projects.find((p) => p.id === id)?.name || "Projeto";
  const personName = (id: string) => users.find(u => u.id === id)?.name || "Pessoa";
  const myRequests = useMemo(() => requestsForMe(demands, profile?.id), [demands, profile?.id]);
  const conversation = (demand: Demand) => <DemandConversation demand={demand} count={commentCounts[demand.id] ?? 0} projectName={projectName(demand.project_id)} personName={personName} onChanged={() => void fetchAll()} />;

  const sortDemands = (list: Demand[]) => {
    return [...list].sort((a, b) => {
      if (a.is_done !== b.is_done) return a.is_done ? 1 : -1;
      const ap = a.priority ?? Number.POSITIVE_INFINITY;
      const bp = b.priority ?? Number.POSITIVE_INFINITY;
      if (ap !== bp) return ap - bp;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  };

  const filteredDemands = useMemo(() => {
    let base = filter === "all" ? demands : demands.filter((d) => d.demand_type === filter);
    if (projectFilter !== "all") base = base.filter((d) => d.project_id === projectFilter);
    if (userFilter !== "all") base = base.filter((d) => d.assigned_to === userFilter);
    base = filterRequestScope(base, scope, profile?.id);
    return sortDemands(base);
  }, [demands, filter, projectFilter, userFilter, scope, profile?.id]);

  const pendingCount = useMemo(() => demands.filter((d) => !d.is_done).length, [demands]);

  const handleToggle = async (demand: Demand, checked: boolean) => {
    if (!profile) return;
    const previous = demands;
    setDemands(
      demands.map((d) =>
        d.id === demand.id
          ? { ...d, is_done: checked, done_at: checked ? new Date().toISOString() : null }
          : d,
      ),
    );
    const { error } = await supabase
      .from("demands")
      .update({ is_done: checked, done_at: checked ? new Date().toISOString() : null })
      .eq("id", demand.id)
      .select("id")
      .then((res) => (!res.error && (!res.data || res.data.length === 0) ? { ...res, error: { message: NO_PERM } as any } : res));
    if (error) {
      setDemands(previous);
      toast({
        title: NO_PERM,
        description: error.message === NO_PERM ? undefined : error.message,
        variant: "destructive",
      });
    }
    if (!error) void fetchAll();
  };

  const handleUpdatePriority = async (id: string, priority: number | null) => {
    const previous = demands;
    setDemands(demands.map((d) => (d.id === id ? { ...d, priority } : d)));
    const { error } = await supabase.from("demands").update({ priority }).eq("id", id).select("id")
      .then((res) => (!res.error && (!res.data || res.data.length === 0) ? { ...res, error: { message: NO_PERM } as any } : res));
    if (error) {
      setDemands(previous);
      toast({
        title: NO_PERM,
        description: error.message === NO_PERM ? undefined : error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (demand: Demand) => {
    const previous = demands;
    setDemands(demands.filter((d) => d.id !== demand.id));
    const { error } = await supabase.from("demands").delete().eq("id", demand.id).select("id")
      .then((res) => (!res.error && (!res.data || res.data.length === 0) ? { ...res, error: { message: NO_PERM } as any } : res));
    if (error) {
      setDemands(previous);
      toast({
        title: NO_PERM,
        description: error.message === NO_PERM ? undefined : error.message,
        variant: "destructive",
      });
      return;
    }
    toast({ title: "Demanda excluída" });
  };

  const kanbanDemands = useMemo(() => {
    if (!profile) return [];
    let base = demands.filter((d) => d.coordenador_id === profile.id);
    if (filter !== "all") base = base.filter((d) => d.demand_type === filter);
    if (projectFilter !== "all") base = base.filter((d) => d.project_id === projectFilter);
    return sortDemands(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demands, filter, projectFilter, profile?.id]);

  const handleAddMember = async () => {
    const pid = newMemberId;
    if (!profile || !pid) return;
    const { error } = await supabase
      .from("coordenador_projetistas")
      .insert({ coordenador_id: profile.id, projetista_id: pid } as any);
    if (error) {
      toast({
        title: "Não foi possível adicionar o projetista",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    setAddMemberOpen(false);
    setNewMemberId("");
    await fetchMyTeam();
  };

  const handleRemoveMember = async (pid: string) => {
    if (!profile) return;
    const { error } = await supabase
      .from("coordenador_projetistas")
      .delete()
      .eq("coordenador_id", profile.id)
      .eq("projetista_id", pid);
    if (error) {
      toast({
        title: "Não foi possível remover o projetista",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    await supabase
      .from("demands")
      .update({ kanban_assignee_id: null, kanban_assignee_nome: null })
      .eq("kanban_assignee_id", pid)
      .eq("coordenador_id", profile.id);
    await Promise.all([fetchMyTeam(), fetchAll()]);
  };

  const handleDropAssign = async (demandId: string, assignedTo: string | null) => {
    if (!demandId) return;
    const previous = demands;
    const target = demands.find((d) => d.id === demandId);
    if (!target || (target.kanban_assignee_id ?? null) === assignedTo) return;
    if (!canManageDemand(target)) {
      toast({ title: NO_PERM, variant: "destructive" });
      return;
    }
    setDemands(
      demands.map((d) =>
        d.id === demandId ? { ...d, kanban_assignee_id: assignedTo } : d,
      ),
    );
    const { error } = await supabase
      .from("demands")
      .update(assignedTo ? { kanban_assignee_id: assignedTo } : { kanban_assignee_id: null, kanban_assignee_nome: null })
      .eq("id", demandId)
      .select("id")
      .then((res) => (!res.error && (!res.data || res.data.length === 0) ? { ...res, error: { message: NO_PERM } as any } : res));
    if (error) {
      setDemands(previous);
      toast({
        title: NO_PERM,
        description: error.message === NO_PERM ? undefined : error.message,
        variant: "destructive",
      });
    }
  };

  const renderKanbanCard = (demand: Demand, personal = false) => {
    const c = DEMAND_TYPE_COLORS[demand.demand_type];
    return (
      <div
        key={demand.id}
        draggable={!personal && canManageDemand(demand)}
        onDragStart={(e) => { if (canManageDemand(demand)) e.dataTransfer.setData("demandId", demand.id); else e.preventDefault(); }}
        className={cn("rounded-lg border bg-card p-3 shadow-sm", canManageDemand(demand) && "cursor-grab active:cursor-grabbing")}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border",
              c.badge,
            )}
          >
            {DEMAND_TYPE_LABELS[demand.demand_type]}
          </span>
          {demand.source === "chat" && <span className="ml-1 inline-flex items-center rounded-full border border-accent/40 bg-accent/20 px-2 py-0.5 text-[10px] font-semibold">via chat</span>}
          {demand.priority != null ? (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold border bg-primary/10 text-primary border-primary/20">
              <Hash size={10} /> {demand.priority}
            </span>
          ) : null}
        </div>
        <p
          className={cn(
            "mt-2 text-sm",
            demand.is_done ? "line-through text-muted-foreground/60" : "font-medium",
          )}
        >
          {demand.description}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{projectName(demand.project_id)}</p>
        <p className="mt-1 text-xs text-muted-foreground">Pedido por {personName(demand.created_by)}</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {conversation(demand)}
          {personal && <Button size="sm" variant="outline" onClick={() => void handleToggle(demand, true)}>Concluído</Button>}
        </div>
      </div>
    );
  };

  const kanbanColumns: { id: string | null; name: string }[] = [
    { id: null, name: "Sem atribuição" },
    ...myTeam.map((m) => ({ id: m.id as string | null, name: m.name })),
  ];


  return (
    <AppLayout>
      <div className={cn("mx-auto space-y-6", viewMode === "kanban" ? "max-w-full" : "max-w-3xl")}>
        <div
          className="animate-reveal-up flex flex-wrap items-start justify-between gap-4"
          style={{ animationFillMode: "backwards" }}
        >
          <div>
            <h1 className="text-2xl font-bold">Demandas</h1>
            <p className="text-muted-foreground mt-1">
              {pendingCount} {pendingCount === 1 ? "demanda pendente" : "demandas pendentes"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canUseKanban && (
              <Button
                variant="outline"
                onClick={() => setViewMode(viewMode === "list" ? "kanban" : "list")}
              >
                {viewMode === "list" ? "Minhas Demandas" : "Ver Lista"}
              </Button>
            )}
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Demanda
            </Button>
          </div>
        </div>

        {myRequests.length > 0 && <section aria-label="Pedidos para mim" className="space-y-3">
          <h2 className="text-lg font-semibold">Pedidos para mim <span className="text-sm text-muted-foreground">({myRequests.length})</span></h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{myRequests.map(d => renderKanbanCard(d, true))}</div>
        </section>}

        {viewMode === "list" && <div className="flex flex-wrap gap-2" aria-label="Filtrar demandas">
          {([{ id: "all", label: "Todas" }, { id: "assigned", label: "Para mim" }, { id: "created", label: "Criadas por mim" }] as const).map(s => <Button key={s.id} size="sm" variant={scope === s.id ? "default" : "outline"} aria-pressed={scope === s.id} onClick={() => setScope(s.id)}>{s.label}</Button>)}
        </div>}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter("all")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium border transition-colors",
              filter === "all"
                ? "bg-foreground text-background border-foreground"
                : "bg-muted text-muted-foreground border-transparent hover:bg-muted/70",
            )}
          >
            Todos
          </button>
          {DEMAND_TYPES.map((t) => {
            const c = DEMAND_TYPE_COLORS[t];
            const active = filter === t;
            return (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium border transition-colors flex items-center gap-1.5",
                  active ? c.badge : "bg-muted text-muted-foreground border-transparent hover:bg-muted/70",
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", c.dot)} />
                {DEMAND_TYPE_LABELS[t]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 max-w-sm">
            <ProjectCombobox
              projects={[{ id: "all", name: "Todos os projetos" }, ...projects]}
              value={projectFilter}
              onValueChange={setProjectFilter}
              placeholder="Filtrar por projeto..."
            />
          </div>
          {projectFilter !== "all" && (
            <button
              onClick={() => setProjectFilter("all")}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Limpar
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 max-w-sm">
            <ProjectCombobox
              projects={[{ id: "all", name: "Todos os usuários" }, ...users]}
              value={userFilter}
              onValueChange={setUserFilter}
              placeholder="Filtrar por responsável..."
            />
          </div>
          {userFilter !== "all" && (
            <button
              onClick={() => setUserFilter("all")}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Limpar
            </button>
          )}
        </div>

        {viewMode === "kanban" && canUseKanban ? (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setAddMemberOpen(true)}>
                <Plus className="h-4 w-4 mr-1.5" />
                Adicionar projetista
              </Button>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {kanbanColumns.map((col) => {
                const items = kanbanDemands.filter((d) => (d.kanban_assignee_id ?? null) === col.id);
                return (
                  <div
                    key={col.id ?? "unassigned"}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const demandId = e.dataTransfer.getData("demandId");
                      handleDropAssign(demandId, col.id);
                    }}
                    className="w-72 shrink-0 rounded-xl border bg-muted/40 p-3 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{col.name}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-muted-foreground">{items.length}</span>
                        {col.id ? (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(col.id as string)}
                            className="text-xs text-muted-foreground hover:text-destructive px-1"
                            title="Remover da equipe"
                          >
                            ×
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <div className="space-y-2 min-h-[80px]">
                      {items.map((d) => renderKanbanCard(d))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
        <div className="space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : filteredDemands.length === 0 ? (
            <Card className="shadow-sm">
              <CardContent className="py-10 flex flex-col items-center text-center gap-2">
                <ClipboardCheck className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Nenhuma demanda registrada.</p>
              </CardContent>
            </Card>
          ) : (
            filteredDemands.map((demand, i) => {
              const canEdit = canManageDemand(demand);
              const canToggle = canToggleDemand(demand);
              const c = DEMAND_TYPE_COLORS[demand.demand_type];
              const assignedName = demand.assigned_profile?.name;
              return (
                <Card
                  key={demand.id}
                  className="shadow-sm animate-reveal-up"
                  style={{ animationDelay: `${(i + 1) * 40}ms`, animationFillMode: "backwards" }}
                >
                  <CardContent className="relative flex items-start gap-3 py-4 pt-12 sm:pt-4">
                    <div className="pt-1">
                      <Checkbox
                        checked={demand.is_done}
                        disabled={!canToggle}
                        onCheckedChange={(v) => handleToggle(demand, Boolean(v))}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border",
                          c.badge,
                        )}
                      >
                        {DEMAND_TYPE_LABELS[demand.demand_type]}
                      </span>
                      {demand.source === "chat" && <span className="ml-1 inline-flex items-center rounded-full border border-accent/40 bg-accent/20 px-2 py-0.5 text-[10px] font-semibold">via chat</span>}
                      <p
                        className={cn(
                          "mt-1.5 text-sm",
                          demand.is_done
                            ? "line-through text-muted-foreground/60"
                            : "font-medium",
                        )}
                      >
                        {demand.description}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {projectName(demand.project_id)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">Pedido por {personName(demand.created_by)}</p>
                      {conversation(demand)}
                      <div className="mt-2 flex items-center justify-between min-h-[20px]">
                        <PriorityCell
                          demand={demand}
                          canEdit={!!canEdit}
                          onUpdate={handleUpdatePriority}
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          {assignedName ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <User size={12} /> {assignedName}
                            </span>
                          ) : null}
                          {demand.coordenador_profile?.name ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              <UserCheck size={12} /> {demand.coordenador_profile.name}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="absolute right-4 top-3 flex items-center gap-2 shrink-0 sm:static">
                      <span className="text-xs text-muted-foreground">
                        {formatDate(demand.created_at)}
                      </span>
                      {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => setEditDemand(demand)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      )}
                      {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(demand)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
        )}

        <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar projetista à equipe</DialogTitle>
            </DialogHeader>
            <div className="py-2 space-y-2">
              <Label>Projetista</Label>
              <Popover open={memberPickerOpen} onOpenChange={setMemberPickerOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                    {activeUsers.find((u) => u.id === newMemberId)?.name ?? "Selecionar usuário..."}
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-[--radix-popover-trigger-width]" align="start">
                  <Command>
                    <CommandInput placeholder="Buscar usuário..." />
                    <CommandList>
                      <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                      <CommandGroup>
                        {activeUsers
                          .filter((u) => !myTeam.some((m) => m.id === u.id))
                          .map((u) => (
                            <CommandItem
                              key={u.id}
                              value={`${u.name} ${u.id}`}
                              onSelect={() => { setNewMemberId(u.id); setMemberPickerOpen(false); }}
                            >
                              <Check className={cn("mr-2 h-4 w-4", newMemberId === u.id ? "opacity-100" : "opacity-0")} />
                              {u.name}
                            </CommandItem>
                          ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <DialogFooter>
              <Button onClick={handleAddMember} disabled={!newMemberId}>
                Adicionar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DemandFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          projects={projects}
          users={users}
          coordenadores={coordenadores}
          onSaved={fetchAll}
        />
        <DemandFormDialog
          open={!!editDemand}
          onOpenChange={(o) => !o && setEditDemand(null)}
          projects={projects}
          users={users}
          coordenadores={coordenadores}
          demand={editDemand}
          onSaved={fetchAll}
        />

        <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir demanda?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita. A demanda será removida permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteTarget) handleDelete(deleteTarget);
                  setDeleteTarget(null);
                }}
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
