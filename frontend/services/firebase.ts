import { initializeApp, getApps } from 'firebase/app';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FirebaseAuth from 'firebase/auth';
import {
  Auth,
  getAuth,
  initializeAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyDAaDsP_jqxxDAFwplJFEoJ-OZkjj9xDCQ",
  authDomain: "skillupchatapp.firebaseapp.com",
  projectId: "skillupchatapp",
  storageBucket: "skillupchatapp.firebasestorage.app",
  messagingSenderId: "265163601236",
  appId: "1:265163601236:web:66c68f11e1160a176284c1",
  measurementId: "G-XMQ4E4X9DX"
};
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// On a phone, keep the login in AsyncStorage so users stay signed in after
// closing the app. (getReactNativePersistence only exists in the React Native
// build of firebase/auth, so it is looked up at runtime.)
function createAuth(): Auth {
  if (Platform.OS === 'web') return getAuth(app);
  try {
    const getRNPersistence = (FirebaseAuth as any).getReactNativePersistence;
    return initializeAuth(app, { persistence: getRNPersistence(AsyncStorage) });
  } catch {
    return getAuth(app); // already initialised (fast refresh)
  }
}
export const auth = createAuth();

// For local testing only: EXPO_PUBLIC_AUTH_EMULATOR=http://127.0.0.1:9099
// sends logins to the Firebase emulator instead of the real project.
const emulator = process.env.EXPO_PUBLIC_AUTH_EMULATOR;
if (emulator) {
  try { connectAuthEmulator(auth, emulator, { disableWarnings: true }); } catch { /* already connected */ }
}

export const registerWithEmail = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);

export const loginWithEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const logout = () => signOut(auth);

export const subscribeAuth = (cb: (u: FirebaseUser | null) => void) =>
  onAuthStateChanged(auth, cb);

export const getIdToken = async (): Promise<string | null> => {
  // After a page refresh or opening a link, wait until the saved login is restored.
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken(); // refreshes automatically when it is about to expire
};

export const friendlyAuthError = (e: any): string => {
  switch (e?.code) {
    case 'auth/invalid-email': return 'That email address is not valid.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Wrong email or password.';
    case 'auth/email-already-in-use': return 'This email already has an account. Log in instead.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements': return 'That password is too weak. Follow the password rules.';
    case 'auth/requires-recent-login': return 'For your safety, log out and log in again, then retry.';
    case 'auth/missing-password': return 'Enter your password.';
    case 'auth/too-many-requests': return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/network-request-failed': return 'No internet connection.';
    case 'auth/user-disabled': return 'This account has been disabled.';
    default: return e?.message ?? 'Something went wrong.';
  }
};