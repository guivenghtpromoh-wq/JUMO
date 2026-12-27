import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type { UserProfile } from '../types/index.ts';
import { supabase } from '../lib/supabase.ts';

const ADMIN_EMAIL = 'guivenghtpromo@gmail.com';
const isAdminUser = (user: User | null) =>
  !!user && (user.email?.toLowerCase() === ADMIN_EMAIL || user.app_metadata?.role === 'admin');

interface AuthContextValue {
  supabaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  aalLevel: 'aal1' | 'aal2' | null;
  refreshAssurance: () => Promise<'aal1' | 'aal2' | null>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);

function toProfile(user: User | null): UserProfile | null {
  if (!user) return null;
  return {
    uid: user.id,
    displayName: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Administrateur',
    photoUrl: user.user_metadata?.avatar_url,
    role: isAdminUser(user) ? 'admin' : 'customer',
    accountStatus: 'active',
    preferredLanguage: 'fr',
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [aalLevel, setAalLevel] = useState<'aal1' | 'aal2' | null>(null);
  const isAdmin = isAdminUser(supabaseUser);

  const refreshAssurance = useCallback(async () => {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw error;
    const level = data.currentLevel === 'aal2' ? 'aal2' : data.currentLevel === 'aal1' ? 'aal1' : null;
    setAalLevel(level);
    return level;
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    setSupabaseUser(data.user);
    setProfile(toProfile(data.user));
    await refreshAssurance().catch(() => setAalLevel(null));
  }, [refreshAssurance]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const user = data.session?.user ?? null;
      setSupabaseUser(user);
      setProfile(toProfile(user));
      if (user) await refreshAssurance().catch(() => setAalLevel(null));
      if (active) setAuthReady(true);
    }).catch(() => { if (active) setAuthReady(true); });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user ?? null;
      setSupabaseUser(user);
      setProfile(toProfile(user));
      if (!user) setAalLevel(null);
      else window.setTimeout(() => {
        if (active) void refreshAssurance().catch(() => setAalLevel(null));
      }, 0);
      setAuthReady(true);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [refreshAssurance]);

  const signIn = async () => { throw new Error('Utilisez la connexion par mot de passe et code Google Authenticator.'); };
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return <AuthContext.Provider value={{ supabaseUser, profile, authReady, isAdmin, aalLevel, refreshAssurance, signIn, signOut, refreshProfile }}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
