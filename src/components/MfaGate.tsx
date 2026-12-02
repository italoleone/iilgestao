import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { ShieldCheck, Loader2 } from "lucide-react";
import { clearUnverifiedFactors } from "@/lib/mfa";

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <InputOTP maxLength={6} value={value} onChange={onChange} inputMode="numeric" autoFocus aria-label="Código de 6 dígitos">
      <InputOTPGroup>
        {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
      </InputOTPGroup>
    </InputOTP>
  );
}

/** Cadastro do app autenticador (QR code + primeiro código). Usado na tela obrigatória e em Minha conta. */
export function MfaEnroll({ onDone, replaceFactorId }: { onDone: () => void; replaceFactorId?: string }) {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await clearUnverifiedFactors();
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Leone ${Date.now()}` });
      if (cancelled) return;
      if (error || !data) { setError("Não foi possível iniciar o cadastro. Recarregue a página e tente de novo."); return; }
      setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret);
    })();
    return () => { cancelled = true; };
  }, []);

  const confirm = async () => {
    if (!factorId || code.length !== 6) return;
    setBusy(true); setError(null);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) { setBusy(false); setError("Código incorreto ou vencido. Confira o app e digite o código atual."); setCode(""); return; }
    if (replaceFactorId) await supabase.auth.mfa.unenroll({ factorId: replaceFactorId });
    setBusy(false);
    onDone();
  };

  return (
    <div className="space-y-4">
      <ol className="list-decimal pl-5 space-y-1 text-sm text-muted-foreground">
        <li>Instale no celular um app autenticador, como <strong>Google Authenticator</strong> ou <strong>Microsoft Authenticator</strong>.</li>
        <li>No app, toque em <strong>“+”</strong> e escolha <strong>ler código QR</strong>.</li>
        <li>Aponte a câmera para o código abaixo.</li>
        <li>Digite aqui o número de 6 dígitos que aparece no app.</li>
      </ol>
      <div className="flex justify-center min-h-[180px] items-center">
        {qr ? <img src={qr} alt="Código QR para o app autenticador" className="h-44 w-44 bg-white p-2 rounded" /> : <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
      </div>
      {secret && (
        <p className="text-xs text-center text-muted-foreground break-all">
          Não consegue ler? Digite esta chave no app: <span className="font-mono">{secret}</span>
        </p>
      )}
      <div className="flex justify-center"><CodeInput value={code} onChange={setCode} /></div>
      {error && <p className="text-sm text-destructive text-center">{error}</p>}
      <Button className="w-full" onClick={confirm} disabled={busy || code.length !== 6 || !factorId}>
        {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Confirmar
      </Button>
    </div>
  );
}

function MfaVerify({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (code.length !== 6) return;
    setBusy(true); setError(null);
    const { data } = await supabase.auth.mfa.listFactors();
    const factor = data?.totp?.[0];
    if (!factor) { setBusy(false); setError("Nenhum app autenticador cadastrado."); return; }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    setBusy(false);
    if (error) { setError("Código incorreto ou vencido. Digite o código atual do app."); setCode(""); return; }
    onDone();
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Abra o app autenticador no celular e digite o código de 6 dígitos da Leone.</p>
      <div className="flex justify-center"><CodeInput value={code} onChange={setCode} /></div>
      {error && <p className="text-sm text-destructive text-center">{error}</p>}
      <Button className="w-full" onClick={confirm} disabled={busy || code.length !== 6}>
        {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Entrar
      </Button>
    </div>
  );
}

/** Tela obrigatória para Diretor e Gerente antes de usar o sistema. */
export function MfaGate() {
  const { mfaStatus, refreshMfa, signOut } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck className="h-5 w-5" />
            {mfaStatus === "enroll" ? "Ative a verificação em duas etapas" : "Verificação em duas etapas"}
          </CardTitle>
          {mfaStatus === "enroll" && (
            <p className="text-sm text-muted-foreground">
              Para proteger os dados financeiros, Diretor e Gerente precisam confirmar cada acesso com um código do celular, além da senha.
            </p>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {mfaStatus === "enroll" ? <MfaEnroll onDone={refreshMfa} /> : <MfaVerify onDone={refreshMfa} />}
          <Button variant="ghost" className="w-full" onClick={signOut}>Sair</Button>
        </CardContent>
      </Card>
    </div>
  );
}
