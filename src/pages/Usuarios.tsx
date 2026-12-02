import { PROFILE_COLUMNS } from "@/lib/mfa";
import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Check, X, UserCog, Shield, DollarSign, UserX } from "lucide-react";
import { toast } from "sonner";
import { useAuth, type AppRole } from "@/contexts/AuthContext";

const ROLE_DISPLAY: Record<string, string> = {
  admin_geral: "Diretor",
  admin: "Gerente",
  coordenador: "Coordenador",
  planejamento: "Planejamento",
  projetista: "Projetista",
};

const DISCIPLINE_DISPLAY: Record<string, string> = {
  estrutural: "Estrutural",
  hidraulica: "Hidráulica",
  eletrica: "Elétrica",
};

interface UserRow {
  id: string;
  name: string;
  email: string;
  discipline: string | null;
  status: string;
  role?: string;
  cost_per_hour?: number | null;
}

export default function Usuarios() {
  const { canAccessFinanceiro, profile: authProfile } = useAuth();
  const [pendingUsers, setPendingUsers] = useState<UserRow[]>([]);
  const [activeUsers, setActiveUsers] = useState<UserRow[]>([]);
  const [inactiveUsers, setInactiveUsers] = useState<UserRow[]>([]);
  const [confirmAction, setConfirmAction] = useState<{ user: UserRow; action: "deactivate" | "reactivate" } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [approveDialog, setApproveDialog] = useState<UserRow | null>(null);
  const [selectedRole, setSelectedRole] = useState<AppRole | "">("");
  const [editRoleDialog, setEditRoleDialog] = useState<UserRow | null>(null);
  const [editRole, setEditRole] = useState<AppRole | "">("");
  const [editingCostId, setEditingCostId] = useState<string | null>(null);
  const [editCostValue, setEditCostValue] = useState("");

  const fetchUsers = async () => {
    setLoading(true);
    const { data: profiles } = await supabase.from("profiles").select(PROFILE_COLUMNS);
    const { data: roles } = await supabase.from("user_roles").select("*");
    const costMap = new Map<string, number>();
    if (canAccessFinanceiro) {
      const { data: costs } = await supabase.from("profile_costs").select("user_id, cost_per_hour");
      (costs || []).forEach((c: any) => costMap.set(c.user_id, Number(c.cost_per_hour) || 0));
    }

    if (profiles) {
      const roleMap = new Map(roles?.map((r) => [r.user_id, r.role]) || []);

      const pending = profiles
        .filter((p) => (p as any).status === "pending")
        .map((p) => ({ ...p, status: "pending" } as UserRow));

      const active = profiles
        .filter((p) => (p as any).status === "active")
        .map((p) => ({
          ...p,
          status: "active",
          role: roleMap.get(p.id) || undefined,
          cost_per_hour: costMap.get(p.id) ?? null,
        } as UserRow));

      const inactive = profiles
        .filter((p) => (p as any).status === "inactive")
        .map((p) => ({
          ...p,
          status: "inactive",
          role: roleMap.get(p.id) || undefined,
        } as UserRow));

      setInactiveUsers(inactive);
      setPendingUsers(pending);
      setActiveUsers(active);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authProfile) return;
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authProfile?.id, canAccessFinanceiro]);

  const handleApprove = async () => {
    if (!approveDialog || !selectedRole) {
      toast.error("Selecione a função do usuário.");
      return;
    }

    const { error: clearRoleError } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", approveDialog.id);

    if (clearRoleError) {
      toast.error("Erro ao limpar função anterior: " + clearRoleError.message);
      return;
    }

    const { error: roleError } = await supabase.from("user_roles").insert({
      user_id: approveDialog.id,
      role: selectedRole as AppRole,
    });

    if (roleError) {
      toast.error("Erro ao definir função: " + roleError.message);
      return;
    }

    const { data: updatedProfile, error: profileError } = await supabase
      .from("profiles")
      .update({ status: "active" } as any)
      .eq("id", approveDialog.id)
      .select("id")
      .maybeSingle();

    if (profileError || !updatedProfile) {
      toast.error(profileError?.message || "Não foi possível ativar o usuário.");
      return;
    }

    toast.success(`${approveDialog.name} aprovado como ${ROLE_DISPLAY[selectedRole]}`);
    setApproveDialog(null);
    setSelectedRole("");
    await fetchUsers();
  };

  const callSetStatus = async (userId: string, action: "deactivate" | "reactivate" | "reject") => {
    const { data, error } = await supabase.functions.invoke("admin-set-user-status", {
      body: { user_id: userId, action },
    });
    if (error) {
      let msg = error.message;
      try {
        const ctx = await (error as any).context?.json?.();
        if (ctx?.error) msg = ctx.error;
      } catch { /* ignore */ }
      return msg;
    }
    if ((data as any)?.error) return (data as any).error as string;
    return null;
  };

  const handleReject = async (user: UserRow) => {
    const err = await callSetStatus(user.id, "reject");
    if (err) {
      toast.error("Erro ao rejeitar: " + err);
      return;
    }

    toast.success(`Cadastro de ${user.name} rejeitado.`);
    fetchUsers();
  };

  const handleChangeRole = async () => {
    if (!editRoleDialog || !editRole) return;

    const { error } = await supabase
      .from("user_roles")
      .update({ role: editRole as AppRole })
      .eq("user_id", editRoleDialog.id);

    if (error) {
      toast.error("Erro ao alterar função: " + error.message);
      return;
    }

    toast.success(`Função de ${editRoleDialog.name} alterada para ${ROLE_DISPLAY[editRole]}`);
    setEditRoleDialog(null);
    setEditRole("");
    fetchUsers();
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { user, action } = confirmAction;
    setActionBusy(true);
    const err = await callSetStatus(user.id, action);
    setActionBusy(false);
    if (err) {
      toast.error((action === "deactivate" ? "Erro ao desativar: " : "Erro ao reativar: ") + err);
      return;
    }
    toast.success(action === "deactivate" ? `${user.name} desativado.` : `${user.name} reativado.`);
    setConfirmAction(null);
    fetchUsers();
  };

  const handleSaveCost = async (userId: string) => {
    const value = parseFloat(editCostValue.replace(",", "."));
    if (isNaN(value) || value < 0) {
      toast.error("Informe um valor válido.");
      return;
    }

    const { error } = await supabase
      .from("profile_costs")
      .upsert({ user_id: userId, cost_per_hour: value, updated_at: new Date().toISOString() }, { onConflict: "user_id" });

    if (error) {
      toast.error("Erro ao salvar valor hora: " + error.message);
      return;
    }

    toast.success("Valor hora atualizado!");
    setEditingCostId(null);
    setEditCostValue("");
    fetchUsers();
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="animate-reveal-up" style={{ animationFillMode: "backwards" }}>
          <h1 className="text-2xl font-bold">Gestão de Usuários</h1>
          <p className="text-muted-foreground mt-1">Aprovar cadastros e gerenciar permissões</p>
        </div>

        {/* Pending Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-accent" />
              Pendentes de Aprovação
              {pendingUsers.length > 0 && (
                <Badge className="bg-accent text-accent-foreground ml-2">{pendingUsers.length}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Carregando...</p>
            ) : pendingUsers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum cadastro pendente.</p>
            ) : (
              <div className="space-y-3">
                {pendingUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                    <div>
                      <p className="font-medium">{user.name}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                      {user.discipline && (
                        <Badge variant="outline" className="mt-1 text-xs">
                          {DISCIPLINE_DISPLAY[user.discipline] || user.discipline}
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="gap-1 bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => { setApproveDialog(user); setSelectedRole(""); }}>
                        <Check className="h-3.5 w-3.5" /> Aprovar
                      </Button>
                      <Button size="sm" variant="destructive" className="gap-1" onClick={() => handleReject(user)}>
                        <X className="h-3.5 w-3.5" /> Rejeitar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserCog className="h-5 w-5 text-accent" />
              Usuários Ativos ({activeUsers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Carregando...</p>
            ) : activeUsers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum usuário ativo.</p>
            ) : (
              <div className="space-y-3">
                {activeUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center text-sm font-semibold text-primary-foreground shrink-0">
                        {user.name?.split(" ").map((n) => n[0]).join("").slice(0, 2) || "?"}
                      </div>
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-sm text-muted-foreground">{user.email}</span>
                          {user.discipline && (
                            <Badge variant="outline" className="text-xs">
                              {DISCIPLINE_DISPLAY[user.discipline] || user.discipline}
                            </Badge>
                          )}
                          {user.role && (
                            <Badge className="text-xs bg-primary/10 text-primary border-0">
                              {ROLE_DISPLAY[user.role] || user.role}
                            </Badge>
                          )}
                          {/* Cost per hour - visible only for Diretor/Gerente */}
                          {canAccessFinanceiro && (
                            <div className="flex items-center gap-1">
                              {editingCostId === user.id ? (
                                <div className="flex items-center gap-1">
                                  <DollarSign className="h-3 w-3 text-muted-foreground" />
                                  <Input
                                    type="text"
                                    value={editCostValue}
                                    onChange={(e) => setEditCostValue(e.target.value)}
                                    placeholder="0,00"
                                    className="h-7 w-24 text-xs"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") handleSaveCost(user.id);
                                      if (e.key === "Escape") setEditingCostId(null);
                                    }}
                                    autoFocus
                                  />
                                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => handleSaveCost(user.id)}>
                                    <Check className="h-3 w-3" />
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditingCostId(null)}>
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="text-xs cursor-pointer hover:bg-muted gap-1"
                                  onClick={() => {
                                    setEditingCostId(user.id);
                                    setEditCostValue(user.cost_per_hour ? String(user.cost_per_hour).replace(".", ",") : "");
                                  }}
                                >
                                  <DollarSign className="h-3 w-3" />
                                  R$ {user.cost_per_hour ? Number(user.cost_per_hour).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}/h
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => { setEditRoleDialog(user); setEditRole((user.role as AppRole) || ""); }}>
                        <UserCog className="h-3.5 w-3.5" /> Alterar função
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirmAction({ user, action: "deactivate" })}>
                        Desativar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Inactive Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserX className="h-5 w-5 text-muted-foreground" />
              Usuários Inativos ({inactiveUsers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Carregando...</p>
            ) : inactiveUsers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum usuário inativo.</p>
            ) : (
              <div className="space-y-3">
                {inactiveUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                    <div>
                      <p className="font-medium">{user.name}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-sm text-muted-foreground">{user.email}</span>
                        {user.role && (
                          <Badge variant="outline" className="text-xs">
                            {ROLE_DISPLAY[user.role] || user.role}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setConfirmAction({ user, action: "reactivate" })}>
                      Reativar
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={!!confirmAction} onOpenChange={(open) => !open && !actionBusy && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction?.action === "deactivate" ? `Desativar ${confirmAction?.user.name}?` : `Reativar ${confirmAction?.user.name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction?.action === "deactivate"
                ? "A pessoa perde o acesso imediatamente e o timer ativo é encerrado."
                : "A pessoa volta a ter acesso ao sistema com a função atual."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionBusy}
              onClick={(e) => { e.preventDefault(); handleConfirmAction(); }}
              className={confirmAction?.action === "deactivate" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            >
              {actionBusy ? "Aguarde..." : confirmAction?.action === "deactivate" ? "Desativar" : "Reativar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Approve Dialog */}
      <Dialog open={!!approveDialog} onOpenChange={(open) => !open && setApproveDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aprovar Usuário</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Selecione a função para <strong>{approveDialog?.name}</strong>:
          </p>
          <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as AppRole)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a função" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin_geral">Diretor</SelectItem>
              <SelectItem value="admin">Gerente</SelectItem>
              <SelectItem value="coordenador">Coordenador</SelectItem>
              <SelectItem value="planejamento">Planejamento</SelectItem>
              <SelectItem value="projetista">Projetista</SelectItem>
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(null)}>Cancelar</Button>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={handleApprove} disabled={!selectedRole}>
              Confirmar Aprovação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Role Dialog */}
      <Dialog open={!!editRoleDialog} onOpenChange={(open) => !open && setEditRoleDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar Função</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Alterar função de <strong>{editRoleDialog?.name}</strong>:
          </p>
          <Select value={editRole} onValueChange={(v) => setEditRole(v as AppRole)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a função" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin_geral">Diretor</SelectItem>
              <SelectItem value="admin">Gerente</SelectItem>
              <SelectItem value="coordenador">Coordenador</SelectItem>
              <SelectItem value="planejamento">Planejamento</SelectItem>
              <SelectItem value="projetista">Projetista</SelectItem>
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRoleDialog(null)}>Cancelar</Button>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={handleChangeRole} disabled={!editRole}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
