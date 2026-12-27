import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, logOutUser, signInWithGoogle } from '../lib/firebase.ts';
import type { UserProfile } from '../types/index.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function ensureUserDocs(user: User): Promise<{ profile: UserProfile | null; isAdmin: boolean }> {
  const isOwnerEmailAdmin = user.email === ADMIN_EMAIL && user.emailVerified;
  let hasAdminDoc = false;

  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    hasAdminDoc = adminSnap.exists();
  } catch {
    hasAdminDoc = false;
  }

  let profile: UserProfile | null = null;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists() && user.emailVerified) {
      const displayName = (user.displayName || user.email?.split('@')[0] || 'Client JUMO').slice(0, 120);
      const photoUrl = user.photoURL && user.photoURL.length <= 500 ? user.photoURL : undefined;
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        role: 'customer',
        accountStatus: 'active',
        preferredLanguage: 'fr',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(
        doc(db, 'users', user.uid, 'private', 'info'),
        {
          uid: user.uid,
          email: user.email || '',
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      const created = await getDoc(userRef);
      profile = created.exists() ? (created.data() as UserProfile) : null;
    } else if (snap.exists()) {
      profile = snap.data() as UserProfile;
    }
  } catch (err) {
    console.error('Failed to sync user profile:', err);
  }

  return {
    profile,
    isAdmin: Boolean(isOwnerEmailAdmin || hasAdminDoc || profile?.role === 'admin'),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const res = await ensureUserDocs(user);
        setProfile(res.profile);
        setIsAdmin(res.isAdmin);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const res = await ensureUserDocs(auth.currentUser);
    setProfile(res.profile);
    setIsAdmin(res.isAdmin);
  };

  const signIn = async () => {
    await signInWithGoogle();
  };

  const signOut = async () => {
    await logOutUser();
  };

  return (
    <AuthContext.Provider value={{ firebaseUser, profile, authReady, isAdmin, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
