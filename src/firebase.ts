import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface AdminAuthorizationStatus {
  authorized: boolean;
  canEvolveGodOfGuardians: boolean;
  canUseAdminSandbox: boolean;
  email: string | null;
  emailVerified: boolean;
  reason?: string;
}

export async function signInWithGoogleAccount(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

/**
 * Checks server-side whether the signed-in Firebase user is authorized
 * as administrator to evolve Sky into God of Guardians and access the Admin QA Sandbox.
 */
export async function checkServerAdminStatus(user: User | null): Promise<AdminAuthorizationStatus> {
  if (!user) {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: null,
      emailVerified: false,
    };
  }

  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/admin/status', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    const data = (await res.json()) as Partial<AdminAuthorizationStatus>;
    return {
      authorized: Boolean(res.ok && data.authorized),
      canEvolveGodOfGuardians: Boolean(res.ok && data.canEvolveGodOfGuardians),
      canUseAdminSandbox: Boolean(res.ok && (data.canUseAdminSandbox ?? data.authorized)),
      email: typeof data.email === 'string' ? data.email : user.email || null,
      emailVerified: Boolean(data.emailVerified),
      reason: typeof data.reason === 'string' ? data.reason : undefined,
    };
  } catch {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: user.email || null,
      emailVerified: Boolean(user.emailVerified),
      reason: 'Falha ao consultar autorização administrativa no servidor.',
    };
  }
}

/**
 * Authorizes an active Sky -> God of Guardians evolution directly against the backend endpoint.
 */
export async function requestGodEvolutionAuthorization(
  user: User | null
): Promise<AdminAuthorizationStatus> {
  if (!user) {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: null,
      emailVerified: false,
      reason: 'Faça login com a conta administrativa autorizada primeiro.',
    };
  }

  try {
    const idToken = await user.getIdToken(true);
    const res = await fetch('/api/admin/authorize-evolution', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ targetClass: 'god_of_guardians' }),
    });
    const data = (await res.json()) as Partial<AdminAuthorizationStatus>;
    return {
      authorized: Boolean(res.ok && data.authorized),
      canEvolveGodOfGuardians: Boolean(res.ok && data.canEvolveGodOfGuardians),
      canUseAdminSandbox: Boolean(res.ok && (data.canUseAdminSandbox ?? data.authorized)),
      email: typeof data.email === 'string' ? data.email : user.email || null,
      emailVerified: Boolean(data.emailVerified),
      reason: typeof data.reason === 'string' ? data.reason : undefined,
    };
  } catch {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: user.email || null,
      emailVerified: Boolean(user.emailVerified),
      reason: 'Erro de comunicação ao verificar autorização administrativa.',
    };
  }
}

/**
 * Verifies with the backend before opening or executing Admin QA Sandbox capabilities.
 */
export async function requestAdminSandboxAuthorization(
  user: User | null
): Promise<AdminAuthorizationStatus> {
  if (!user) {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: null,
      emailVerified: false,
      reason: 'Faça login com a conta administrativa autorizada primeiro.',
    };
  }

  try {
    const idToken = await user.getIdToken(true);
    const res = await fetch('/api/admin/authorize-sandbox', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ scope: 'admin_sandbox' }),
    });
    const data = (await res.json()) as Partial<AdminAuthorizationStatus>;
    return {
      authorized: Boolean(res.ok && data.authorized),
      canEvolveGodOfGuardians: Boolean(res.ok && data.canEvolveGodOfGuardians),
      canUseAdminSandbox: Boolean(res.ok && data.canUseAdminSandbox),
      email: typeof data.email === 'string' ? data.email : user.email || null,
      emailVerified: Boolean(data.emailVerified),
      reason: typeof data.reason === 'string' ? data.reason : undefined,
    };
  } catch {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: user.email || null,
      emailVerified: Boolean(user.emailVerified),
      reason: 'Erro de comunicação ao verificar acesso ao Console Administrativo.',
    };
  }
}

/**
 * Persists PII-free progression summary to /users/{uid} under hardened Firestore rules.
 */
export async function syncUserProgress(
  user: User,
  metrics: { bestWave: number; totalKills: number; achievementsUnlocked: number }
): Promise<void> {
  if (!user.emailVerified) return;
  const docPath = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        bestWave: Math.max(0, Math.min(10000, Math.floor(metrics.bestWave))),
        totalKills: Math.max(0, Math.min(100000000, Math.floor(metrics.totalKills))),
        achievementsUnlocked: Math.max(0, Math.min(100, Math.floor(metrics.achievementsUnlocked))),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}
