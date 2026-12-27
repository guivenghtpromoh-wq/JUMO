import React, { useState } from 'react';
import { supabase } from '../lib/supabase.ts';
import { JumoLogo } from '../icons/JumoLogo.tsx';
import { Button, Input } from '../components/ui/Primitives.tsx';

const ADMIN_EMAIL = 'guivenghtpromo@gmail.com';

export const AdminBootstrap: React.FC<{ navigate: (to: string, replace?: boolean) => void }> = ({ navigate }) => {
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
      setError('Cette création de compte est réservée à l’adresse administrateur autorisée.');
      return;
    }
    if (password.length < 12) {
      setError('Choisis un mot de passe d’au moins 12 caractères.');
      return;
    }
    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: ADMIN_EMAIL,
        password,
        options: {
          data: { full_name: 'Administrateur JUMO' },
          emailRedirectTo: 'https://jumo-vitrine.pages.dev/admin',
        },
      });
      if (signUpError) throw signUpError;
      if (data.session) {
        navigate('/admin', true);
        return;
      }
      setMessage('Compte créé. Vérifie ta boîte de réception et confirme ton adresse e-mail avant de te connecter. Si aucun e-mail n’arrive, configure le SMTP personnalisé dans Supabase.');
      setPassword('');
      setConfirmation('');
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'La création du compte a échoué.';
      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#101214] text-[#F5F5F5] flex items-center justify-center p-5">
      <section className="w-full max-w-md rounded-xl border border-[#343A40] bg-[#202429] p-6 sm:p-8">
        <JumoLogo variant="horizontal" tone="dark-bg" height={28} className="mx-auto mb-7" />
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF3D] text-center">Configuration initiale</p>
        <h1 className="mt-3 text-2xl font-bold text-center">Créer le compte administrateur</h1>
        <p className="mt-3 text-sm leading-6 text-[#A5ABB0] text-center">
          Cette page est réservée à l’adresse administrateur principale de JUMO.
        </p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <Input label="Adresse e-mail administrateur" type="email" value={email} readOnly autoComplete="username" />
          <Input label="Mot de passe" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} autoComplete="new-password" required />
          <Input label="Confirmer le mot de passe" type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength={12} autoComplete="new-password" required />
          {error && <p role="alert" className="rounded-md border border-[#E35D5B]/40 bg-[#E35D5B]/10 p-3 text-sm text-[#F5B7B5]">{error}</p>}
          {message && <p role="status" className="rounded-md border border-[#38B879]/40 bg-[#38B879]/10 p-3 text-sm text-[#D7F5E5]">{message}</p>}
          <Button type="submit" className="w-full" loading={loading}>Créer mon compte administrateur</Button>
        </form>
        <button type="button" onClick={() => navigate('/admin/login')} className="mt-5 min-h-11 w-full text-sm text-[#A5ABB0] hover:text-white">Retour à la connexion</button>
      </section>
    </main>
  );
};
