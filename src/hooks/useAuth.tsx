import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type { UserProfile } from '../types/index.ts';
import { supabase } from '../lib/supabase.ts';

const ADMIN_EMAIL = 'guivenghtpromo@gmail.com';

interface AuthContextValue {
  supabaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const isAdmin = supabaseUser?.email?.toLowerCase() === ADMIN_EMAIL;

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    setSupabaseUser(user);
    setProfile(user ? {
      uid: user.id,
      displayName: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Administrateur',
      photoUrl: user.user_metadata?.avatar_url,
      role: user.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
      accountStatus: 'active',
      preferredLanguage: 'fr',
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    } : null);
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user ?? null;
      setSupabaseUser(user);
      setProfile(user ? {
        uid: user.id,
        displayName: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Administrateur',
        photoUrl: user.user_metadata?.avatar_url,
        role: user.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
        accountStatus: 'active',
        preferredLanguage: 'fr',
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      } : null);
      setAuthReady(true);
    }).catch(() => { if (active) setAuthReady(true); });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user ?? null;
      setSupabaseUser(user);
      setProfile(user ? {
        uid: user.id,
        displayName: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Administrateur',
        photoUrl: user.user_metadata?.avatar_url,
        role: user.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
        accountStatus: 'active',
        preferredLanguage: 'fr',
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      } : null);
      setAuthReady(true);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const signIn = async () => {
    const email = window.prompt('Adresse e-mail administrateur');
    if (!email) return;
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
      throw new Error('Cette adresse ne possède pas les droits administrateur.');
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: ADMIN_EMAIL,
      options: { emailRedirectTo: `${window.location.origin}/admin`, shouldCreateUser: true },
    });
    if (error) throw error;
    window.alert('Un lien de connexion sécurisé a été envoyé à votre adresse e-mail.');
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ supabaseUser, profile, authReady, isAdmin, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
