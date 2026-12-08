import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
} from 'firebase/auth';
import { auth, subscribeAuth, registerWithEmail, loginWithEmail, logout } from '../services/firebase';
import { api, ApiError } from '../services/api';
import { disconnectSocket } from '../services/socket';
import { User } from '../types';

interface AuthCtx {
  user: User | null;
  /** Signed in to Firebase but the email address is not verified yet. */
  needsVerification: boolean;
  pendingEmail: string | null;
  loading: boolean;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  /** Returns true when the user can go into the app, false when they must verify first. */
  login: (email: string, password: string) => Promise<boolean>;
  resendVerification: () => Promise<void>;
  /** Re-checks Firebase; returns true once the email is verified. */
  checkVerified: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  /** Removes an unverified account (wrong email) so the user can sign up again. */
  discardUnverified: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({} as AuthCtx);

/**
 * Loads the backend user. If the Firebase account exists but the backend row is
 * missing (sign-up was interrupted), it finishes the sign-up.
 */
async function loadBackendUser(fbUser: FirebaseUser, fullName?: string): Promise<User> {
  try {
    return await api.getMe();
  } catch (e) {
    if (e instanceof ApiError && e.code === 'NOT_REGISTERED') {
      const name = fullName || fbUser.displayName || fbUser.email?.split('@')[0] || 'New user';
      await api.register(await fbUser.getIdToken(), name);
      return await api.getMe();
    }
    throw e;
  }
}

/**
 * Sends the verification email through our server (Brevo). Falls back to
 * Firebase's own email when Brevo isn't set up, the server is down, or the
 * server couldn't send it (a server-side error, status 500 and up).
 */
async function sendVerificationEmail(fbUser: FirebaseUser) {
  try {
    await api.sendVerification(await fbUser.getIdToken());
  } catch (e) {
    if (e instanceof ApiError && (e.code === 'EMAIL_NOT_CONFIGURED' || e.status === 0 || e.status >= 500)) {
      await sendEmailVerification(fbUser);
      return;
    }
    throw e;
  }
}

async function reauthenticate(password: string) {
  const fbUser = auth.currentUser;
  if (!fbUser?.email) throw new Error('You are not signed in.');
  await reauthenticateWithCredential(fbUser, EmailAuthProvider.credential(fbUser.email, password));
  return fbUser;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const busy = useRef(false); // register()/login() set state themselves

  /** Decides what a signed-in Firebase user may see. */
  const applyFirebaseUser = async (fbUser: FirebaseUser | null, fullName?: string) => {
    if (!fbUser) {
      setUser(null); setNeedsVerification(false); setPendingEmail(null);
      return false;
    }
    if (!fbUser.emailVerified) {
      setUser(null); setNeedsVerification(true); setPendingEmail(fbUser.email);
      return false;
    }
    setNeedsVerification(false); setPendingEmail(null);
    setUser(await loadBackendUser(fbUser, fullName));
    return true;
  };

  useEffect(() => {
    const unsubscribe = subscribeAuth(async (fbUser) => {
      if (busy.current) return;
      try {
        await applyFirebaseUser(fbUser);
      } catch (e) {
        console.warn('Could not load profile', e);
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const register = async (email: string, password: string, fullName: string) => {
    busy.current = true;
    try {
      const cred = await registerWithEmail(email, password);
      await updateProfile(cred.user, { displayName: fullName }).catch(() => {});
      // Save the profile now if we can (so the email can greet them by name).
      // If the server is unreachable it is created on the first verified login.
      await api.register(await cred.user.getIdToken(), fullName).catch((e) =>
        console.warn('Profile will be created after verification', e));
      // A failed email must not block sign-up: the verify screen can resend.
      await sendVerificationEmail(cred.user).catch((e) => console.warn('Verification email not sent yet', e));
      await applyFirebaseUser(cred.user, fullName);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    busy.current = true;
    try {
      const cred = await loginWithEmail(email, password);
      return await applyFirebaseUser(cred.user);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) throw new Error('You are not signed in.');
    await sendVerificationEmail(auth.currentUser);
  };

  const checkVerified = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) return false;
    await fbUser.reload();
    if (!fbUser.emailVerified) return false;
    await fbUser.getIdToken(true); // new token now says email_verified: true
    return applyFirebaseUser(fbUser);
  };

  // Always succeeds from the user's point of view, so nobody can use this
  // screen to find out which emails have accounts.
  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (e: any) {
      if (e?.code === 'auth/user-not-found') return;
      throw e;
    }
  };

  const changePassword = async (current: string, next: string) => {
    const fbUser = await reauthenticate(current);
    await updatePassword(fbUser, next);
  };

  const deleteAccount = async (password: string) => {
    const fbUser = await reauthenticate(password);
    await fbUser.getIdToken(true); // fresh login time, required by the server
    await api.deleteMe();
    disconnectSocket();
    await logout().catch(() => {});
    setUser(null); setNeedsVerification(false); setPendingEmail(null);
  };

  const discardUnverified = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) return;
    await api.discardUnverified(await fbUser.getIdToken());
    await logout().catch(() => {});
    setUser(null); setNeedsVerification(false); setPendingEmail(null);
  };

  const signOut = async () => {
    disconnectSocket();
    await logout();
    setUser(null); setNeedsVerification(false); setPendingEmail(null);
  };

  const refresh = async () => setUser(await api.getMe());

  return (
    <Ctx.Provider value={{
      user, needsVerification, pendingEmail, loading, register, login, resendVerification,
      checkVerified, resetPassword, changePassword, deleteAccount, discardUnverified, signOut, refresh,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
