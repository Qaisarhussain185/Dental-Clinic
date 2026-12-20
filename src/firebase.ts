import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  inMemoryPersistence,
  setPersistence,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export const ADMIN_EMAIL = 'hussain.bravo@gmail.com';

export interface FormattedAuthError {
  code: string;
  message: string;
}

export function formatFirebaseAuthError(error: unknown): FormattedAuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error.code
      : error instanceof Error && error.name === 'AbortError'
        ? 'AbortError'
        : 'unknown';

  const rawMessage = error instanceof Error ? error.message : String(error);
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: 'Google sign-in popup was closed before completing. Click Sign In again and select your account.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'A previous sign-in window was cancelled. Please wait a second and click Sign In once.',
      };
    case 'AbortError':
      return {
        code,
        message: 'Google sign-in was interrupted before completing. Please try again.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Your browser blocked the Google sign-in popup. Allow popups for this site or open the Staff Portal in a new tab and try again.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `Domain "${currentHost}" is not authorized for Google sign-in in Firebase Authentication. Open the official preview URL or add "${currentHost}" under Firebase Console → Authentication → Settings → Authorized domains.`,
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message: 'Google sign-in is not enabled in Firebase Authentication. Enable Google under Firebase Console → Authentication → Sign-in method.',
      };
    case 'auth/configuration-not-found':
      return {
        code,
        message: 'Firebase Authentication is not configured for this project yet.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Network error while reaching Google sign-in. Check your connection or disable strict blockers for firebaseapp.com and accounts.google.com.',
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        message: 'Browser storage is blocked in this tab. Enable cookies/storage for this site or open the Staff Portal in a standard browser tab.',
      };
    case 'auth/internal-error':
      return {
        code,
        message: 'Google sign-in hit an internal browser error. Open the Staff Portal in a new tab, ensure popups and third-party cookies are allowed for accounts.google.com, and try again.',
      };
    case 'auth/user-disabled':
      return {
        code,
        message: 'This Google account is disabled in Firebase Authentication.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message: 'An account already exists with this email using a different sign-in provider.',
      };
    case 'auth/invalid-api-key':
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      return {
        code,
        message: 'Firebase API key configuration is invalid or restricted for this domain.',
      };
    default:
      if (rawMessage.includes('popup-closed-by-user')) {
        return {
          code: 'auth/popup-closed-by-user',
          message: 'Google sign-in popup was closed before completing. Please try again.',
        };
      }
      if (rawMessage.includes('popup-blocked')) {
        return {
          code: 'auth/popup-blocked',
          message: 'Your browser blocked the Google sign-in popup. Allow popups for this site or open the Staff Portal in a new tab.',
        };
      }
      return {
        code,
        message: rawMessage || 'Could not complete Google sign-in. Please try again.',
      };
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
      return false;
    }
    return true;
  }
}

export async function signInStaffWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    return result.user;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
        ? error.code
        : '';

    // Restricted iframes or strict privacy modes can reject IndexedDB/localStorage persistence.
    if (code === 'auth/web-storage-unsupported' || code === 'auth/operation-not-supported-in-this-environment') {
      await setPersistence(auth, inMemoryPersistence);
      const retryResult = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      return retryResult.user;
    }

    throw error;
  }
}

export async function signOutStaff(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}
