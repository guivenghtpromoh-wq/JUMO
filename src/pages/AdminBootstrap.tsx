import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../lib/supabase.ts';
import { useAuth } from '../hooks/useAuth.tsx';
import { JumoLogo } from '../icons/JumoLogo.tsx';
import { Button, Input } from '../components/ui/Primitives.tsx';

const ADMIN_EMAIL = 'guivenghtpromo@gmail.com';

type Step = 'password' | 'enroll-start' | 'enroll' | 'challenge' | 'set-password' | 'complete';

export const AdminBootstrap: React.FC<{ navigate: (to: string, replace?: boolean) => void }> = ({ navigate }) => {
  const { refreshAssurance } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [code, setCode] = useState('');
  const [factorId, setFactorId] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [step, setStep] = useState<Step>('password');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mustSetPassword, setMustSetPassword] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user?.email?.toLowerCase() === ADMIN_EMAIL) { setMustSetPassword(true); setStep('enroll-start'); }
    });
    return () => { active = false; };
  }, []);

  const beginAuthenticator = async () => {
    const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
    if (factorsError) throw factorsError;
    const verified = factors.totp.find((factor) => factor.status === 'verified');
    if (verified) {
      const challenge = await supabase.auth.mfa.challenge({ factorId: verified.id });
      if (challenge.error) throw challenge.error;
      setFactorId(verified.id);
      setChallengeId(challenge.data.id);
      setStep('challenge');
      return;
    }
    for (const pending of factors.totp) {
      const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId: pending.id });
      if (removeError) throw removeError;
    }
    const enrollment = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Google Authenticator - JUMO' });
    if (enrollment.error) throw enrollment.error;
    setFactorId(enrollment.data.id);
    setQrCode(enrollment.data.totp.qr_code);
    setSecret(enrollment.data.totp.secret);
    setStep('enroll');
  };

  const setInitialPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (password.length < 12) { setError('Choisis un mot de passe d’au moins 12 caractères.'); return; }
    if (password !== confirmation) { setError('Les deux mots de passe ne correspondent pas.'); return; }
    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setStep('complete');
      navigate('/admin', true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible de définir le mot de passe.');
    } finally { setLoading(false); }
  };

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password });
      if (signInError) throw signInError;
      setMustSetPassword(false);
      await beginAuthenticator();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Connexion impossible.');
    } finally {
      setLoading(false);
    }
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Saisis le code à 6 chiffres affiché dans Google Authenticator.');
      return;
    }
    setLoading(true);
    try {
      let activeChallengeId = challengeId;
      if (step === 'enroll') {
        const challenge = await supabase.auth.mfa.challenge({ factorId });
        if (challenge.error) throw challenge.error;
        activeChallengeId = challenge.data.id;
        setChallengeId(activeChallengeId);
      }
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: activeChallengeId,
        code: code.trim(),
      });
      if (verifyError) throw verifyError;
      await refreshAssurance();
      if (mustSetPassword) setStep('set-password');
      else { setStep('complete'); navigate('/admin', true); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Code invalide. Réessaie.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#101214] text-[#F5F5F5] flex items-center justify-center p-5">
      <section className="w-full max-w-md rounded-xl border border-[#343A40] bg-[#202429] p-6 sm:p-8">
        <JumoLogo variant="horizontal" tone="dark-bg" height={28} className="mx-auto mb-7" />
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF3D] text-center">Sécurité administrateur</p>
        <h1 className="mt-3 text-2xl font-bold text-center">
          {step === 'password' ? 'Connexion administrateur' : step === 'enroll-start' || step === 'enroll' ? 'Configurer Google Authenticator' : step === 'set-password' ? 'Définir ton mot de passe' : 'Vérification en deux étapes'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#A5ABB0] text-center">
          {step === 'password'
            ? 'Connecte-toi avec ton mot de passe administrateur.'
            : step === 'enroll-start' || step === 'enroll'
              ? 'Scanne ce QR code avec Google Authenticator, puis saisis le code généré.'
              : step === 'set-password'
                ? 'Google Authenticator est maintenant vérifié. Définis ton mot de passe pour les prochaines connexions.'
                : 'Ouvre Google Authenticator et saisis le code à 6 chiffres pour continuer.'}
        </p>

        {step === 'enroll-start' && (
          <div className="mt-7 space-y-4">
            <Button type="button" className="w-full" loading={loading} onClick={() => { setLoading(true); setError(''); void beginAuthenticator().catch((cause) => setError(cause instanceof Error ? cause.message : 'Impossible de démarrer Google Authenticator.')).finally(() => setLoading(false)); }}>Afficher le QR code Google Authenticator</Button>
          </div>
        )}

        {step === 'set-password' && (
          <form onSubmit={setInitialPassword} className="mt-7 space-y-4">
            <Input label="Nouveau mot de passe" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} autoComplete="new-password" required />
            <Input label="Confirmer le mot de passe" type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength={12} autoComplete="new-password" required />
            <Button type="submit" className="w-full" loading={loading}>Enregistrer le mot de passe et terminer</Button>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={signIn} className="mt-7 space-y-4">
            <Input label="Mot de passe" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
            <Button type="submit" className="w-full" loading={loading}>Continuer</Button>
          </form>
        )}

        {(step === 'enroll' || step === 'challenge') && (
          <form onSubmit={verify} className="mt-7 space-y-4">
            {step === 'enroll' && (
              <div className="flex flex-col items-center gap-4 rounded-lg border border-[#343A40] bg-[#101214] p-4">
                <QRCodeSVG value={qrCode} size={208} bgColor="#FFFFFF" fgColor="#111111" level="M" />
                <div className="w-full">
                  <p className="text-xs font-semibold text-[#C8FF3D]">Clé de configuration manuelle</p>
                  <p className="mt-1 break-all select-all text-xs text-[#A5ABB0]">{secret}</p>
                  <p className="mt-2 text-[11px] text-[#818A91]">Garde cette clé secrète. Ne la partage avec personne.</p>
                </div>
              </div>
            )}
            <Input label="Code Google Authenticator" type="text" inputMode="numeric" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" autoComplete="one-time-code" required />
            <Button type="submit" className="w-full" loading={loading}>Vérifier et accéder à JUMO</Button>
          </form>
        )}

        {error && <p role="alert" className="mt-4 rounded-md border border-[#E35D5B]/40 bg-[#E35D5B]/10 p-3 text-sm text-[#F5B7B5]">{error}</p>}
        <button type="button" onClick={() => step === 'password' ? navigate('/') : void supabase.auth.signOut().then(() => navigate('/admin/login'))} className="mt-5 min-h-11 w-full text-sm text-[#A5ABB0] hover:text-white">
          {step === 'password' ? 'Retour à la boutique' : 'Annuler et se déconnecter'}
        </button>
      </section>
    </main>
  );
};
