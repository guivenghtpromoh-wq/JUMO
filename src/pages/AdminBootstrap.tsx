import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.ts';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../lib/supabaseConfig.ts';
import { useAuth } from '../hooks/useAuth.tsx';
import { JumoLogo } from '../icons/JumoLogo.tsx';
import { Button, Input } from '../components/ui/Primitives.tsx';

type Step = 'register' | 'login' | 'enroll' | 'challenge' | 'complete';

export const AdminBootstrap: React.FC<{ navigate: (to: string, replace?: boolean) => void }> = ({ navigate }) => {
  const { refreshAssurance } = useAuth();
  const [step, setStep] = useState<Step>('register');
  const [activationToken, setActivationToken] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [code, setCode] = useState('');
  const [factorId, setFactorId] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('activation') || '';
    setActivationToken(token);
    if (!token) setStep('login');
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
    const enrollment = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `JUMO Authenticator ${Date.now()}` });
    if (enrollment.error) throw enrollment.error;
    setFactorId(enrollment.data.id);
    setQrCode(enrollment.data.totp.qr_code);
    setSecret(enrollment.data.totp.secret);
    setStep('enroll');
  };

  const register = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!activationToken) { setError('Lien d’activation absent ou invalide.'); return; }
    if (password.length < 12) { setError('Le mot de passe doit contenir au moins 12 caractères.'); return; }
    if (password !== confirmation) { setError('Les deux mots de passe ne correspondent pas.'); return; }
    setLoading(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/jumo-admin-bootstrap`, {
        method: 'POST',
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ activationToken, fullName, username, birthDate, email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.success) throw new Error(data?.error || 'Création du compte impossible.');
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      await beginAuthenticator();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible de créer le compte administrateur.');
    } finally { setLoading(false); }
  };

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw signInError;
      await beginAuthenticator();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Connexion impossible.');
    } finally { setLoading(false); }
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!/^\\d{6}$/.test(code)) { setError('Saisis le code à 6 chiffres.'); return; }
    setLoading(true);
    try {
      let activeChallengeId = challengeId;
      if (step === 'enroll') {
        const challenge = await supabase.auth.mfa.challenge({ factorId });
        if (challenge.error) throw challenge.error;
        activeChallengeId = challenge.data.id;
      }
      const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: activeChallengeId, code });
      if (verifyError) throw verifyError;
      const level = await refreshAssurance();
      if (level !== 'aal2') throw new Error('La vérification renforcée n’a pas été confirmée.');
      setStep('complete');
      navigate('/admin', true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Code invalide. Réessaie.');
    } finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen bg-[#101214] text-[#F5F5F5] flex items-center justify-center p-5">
      <section className="w-full max-w-md rounded-xl border border-[#343A40] bg-[#202429] p-6 sm:p-8">
        <JumoLogo variant="horizontal" tone="dark-bg" height={28} className="mx-auto mb-7" />
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF3D] text-center">Sécurité administrateur</p>
        <h1 className="mt-3 text-2xl font-bold text-center">{step === 'register' ? 'Créer le compte administrateur' : step === 'login' ? 'Connexion administrateur' : step === 'enroll' ? 'Configurer Google Authenticator' : step === 'complete' ? 'Configuration terminée' : 'Vérification en deux étapes'}</h1>
        <p className="mt-3 text-sm leading-6 text-[#A5ABB0] text-center">{step === 'register' ? 'Renseigne tes informations pour activer le compte. Aucun e-mail de confirmation ne sera envoyé.' : step === 'login' ? 'Connecte-toi avec tes identifiants administrateur.' : step === 'enroll' ? 'Scanne le QR code ou saisis la clé secrète dans Google Authenticator, puis entre le code généré.' : 'Saisis le code à 6 chiffres de Google Authenticator.'}</p>

        {step === 'register' && <form onSubmit={register} className="mt-7 space-y-3">
          <Input label="Nom complet" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
          <Input label="Pseudo" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          <Input label="Date de naissance" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required />
          <Input label="Adresse e-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          <Input label="Mot de passe (12 caractères minimum)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
          <Input label="Confirmer le mot de passe" type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" required />
          <Button type="submit" className="w-full" loading={loading}>Créer le compte et configurer l’authentification</Button>
        </form>}

        {step === 'login' && <form onSubmit={signIn} className="mt-7 space-y-4">
          <Input label="Adresse e-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          <Input label="Mot de passe" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          <Button type="submit" className="w-full" loading={loading}>Continuer</Button>
        </form>}

        {(step === 'enroll' || step === 'challenge') && <form onSubmit={verify} className="mt-7 space-y-4">
          {step === 'enroll' && <div className="flex flex-col items-center gap-4 rounded-lg border border-[#343A40] bg-[#101214] p-4">
            <div className="w-full">
              <p className="text-sm font-semibold text-[#C8FF3D]">Configurer Google Authenticator</p>
              <p className="mt-2 text-sm leading-6 text-[#A5ABB0]">Scanne ce QR code avec Google Authenticator. Si le scan ne fonctionne pas, utilise la clé secrète ci-dessous.</p>
              {qrCode && <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCode)}`} alt="QR code de configuration Google Authenticator" className="mx-auto mt-4 h-52 w-52 rounded-md bg-white p-2" />}
              <p className="mt-4 text-xs font-semibold text-[#C8FF3D]">Clé secrète de secours</p>
              <p className="mt-1 break-all select-all rounded-md bg-[#202429] p-3 text-sm tracking-wider text-white">{secret}</p>
              <p className="mt-2 text-[11px] text-[#818A91]">Ne partage jamais cette clé. Elle ne sera plus affichée après cette étape.</p>
            </div>
          </div>}
          <Input label="Code Google Authenticator" type="text" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\\D/g, '').slice(0, 6))} placeholder="000000" autoComplete="one-time-code" required />
          <Button type="submit" className="w-full" loading={loading}>Vérifier et accéder à JUMO</Button>
        </form>}

        {error && <p role="alert" className="mt-4 rounded-md border border-[#E35D5B]/40 bg-[#E35D5B]/10 p-3 text-sm text-[#F5B7B5]">{error}</p>}
        <button type="button" onClick={() => step === 'register' || step === 'login' ? navigate('/') : void supabase.auth.signOut().then(() => navigate('/admin/bootstrap'))} className="mt-5 min-h-11 w-full text-sm text-[#A5ABB0] hover:text-white">{step === 'register' || step === 'login' ? 'Retour à la boutique' : 'Annuler et se déconnecter'}</button>
      </section>
    </main>
  );
};
