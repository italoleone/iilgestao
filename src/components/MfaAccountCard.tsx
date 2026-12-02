import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { MfaEnroll } from "@/components/MfaGate";

/** Minha conta: ver e trocar o app autenticador. */
export function MfaAccountCard() {
  const [factor, setFactor] = useState<{ id: string; created_at: string } | null>(null);
  const [replacing, setReplacing] = useState(false);

  const load = async () => {
    const { data } = await supabase.auth.mfa.listFactors();
    const f = data?.totp?.[0];
    setFactor(f ? { id: f.id, created_at: f.created_at } : null);
  };
  useEffect(() => { load(); }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Verificação em duas etapas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {factor ? (
          <p className="text-sm text-muted-foreground">
            Ativa. App autenticador cadastrado em {new Date(factor.created_at).toLocaleDateString("pt-BR")}.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum app autenticador cadastrado.</p>
        )}
        {replacing ? (
          <div className="space-y-2">
            <p className="text-sm">Cadastre o novo celular/app. O anterior deixa de funcionar quando você confirmar.</p>
            <MfaEnroll replaceFactorId={factor?.id} onDone={() => { setReplacing(false); toast.success("App autenticador trocado."); load(); }} />
            <Button variant="ghost" className="w-full" onClick={() => setReplacing(false)}>Cancelar</Button>
          </div>
        ) : (
          <Button variant="outline" onClick={() => setReplacing(true)}>Trocar app autenticador</Button>
        )}
      </CardContent>
    </Card>
  );
}
