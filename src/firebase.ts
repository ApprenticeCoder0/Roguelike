import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteField,
  doc,
  getCountFromServer,
  getDoc,
  getDocFromCache,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  getFirestore,
  initializeFirestore,
  limit,
  memoryLocalCache,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
  type CollectionReference,
  type Firestore,
  type Query,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  EMPTY_RACE_PROGRESS,
  getUnlockedClassIds,
  getUnlockedRaceIds,
  isAdminOnlyClass,
  isProgressionLockedClass,
  isSuperiorRace,
  type RaceProgressSnapshot,
} from './game/raceProgression';
import type { ClassId, SubjectId } from './game/types';
import {
  mergeUserPreferences,
  readStoredUserPreferences,
  sanitizeUserPreferences,
  type UserAccountPreferences,
} from './game/uiSettings';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  clampProgressionToFirestoreBounds,
  computeProgressionEvaluation,
  derivePublicTagClient,
  evaluateClientAdminStatus,
  formatFirestoreDateIso,
  isDuplicateRunSubmission,
  mergeProcessedRunIds,
  mergeProgressionMetricsSafe,
  mergeRunOutcomeMetrics,
  parseUserAchievementsDoc,
  parseUserDungeonSaveDoc,
  resolveDungeonClearsAdd,
  sanitizeDisplayNameClient,
  sanitizeFeaturedRunPayload,
  sanitizeUserAchievementsPayload,
  sanitizeUserDungeonSavePayload,
  validateClientMatchPlausibility,
  validatePlayerDisplayNameInput,
  type FeaturedCategoryKeyClient,
} from './game/firestoreHelpers';
import {
  ACHIEVEMENT_METRIC_KEYS,
  mergeAchievementsStates,
  type PersistentAchievementsState,
  type ProgressionAchievementBackfill,
} from './game/achievements';
import {
  createEmptyDungeonSave,
  mergeDungeonSaves,
} from './game/dungeon/save';
import type { DungeonPermanentSave } from './game/dungeon/types';

// Silence transient WebChannelConnection RPC 'Listen' stream reconnect warnings in preview/iframe proxies
// while keeping error-level diagnostics enabled.
setLogLevel('error');

const app = initializeApp(firebaseConfig);

const globalForFirestore = globalThis as typeof globalThis & {
  __abyssFirestoreDb?: Firestore;
};

function createFirestoreInstance(): Firestore {
  if (globalForFirestore.__abyssFirestoreDb) {
    return globalForFirestore.__abyssFirestoreDb;
  }
  if (typeof window === 'undefined') {
    const serverDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    globalForFirestore.__abyssFirestoreDb = serverDb;
    return serverDb;
  }
  let created: Firestore;
  try {
    created = initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
        localCache: memoryLocalCache(),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    created = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  globalForFirestore.__abyssFirestoreDb = created;
  return created;
}

export const db = createFirestoreInstance();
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

function isTransientOfflineFirestoreError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  const code = (error as { code?: string })?.code;
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('could not reach cloud firestore backend')
  );
}

async function getDocResilient(docRef: ReturnType<typeof doc>) {
  try {
    return await getDoc(docRef);
  } catch (err) {
    if (isTransientOfflineFirestoreError(err)) {
      return getDocFromCache(docRef).catch(() => null);
    }
    throw err;
  }
}

async function getDocServerFirst(docRef: ReturnType<typeof doc>) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return getDocFromCache(docRef).catch(() => null);
  }
  try {
    return await getDocFromServer(docRef);
  } catch (err) {
    if (isTransientOfflineFirestoreError(err)) {
      return getDocFromCache(docRef).catch(() => null);
    }
    throw err;
  }
}

async function getDocsServerFirst(q: Query | CollectionReference) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return getDocs(q);
  }
  try {
    return await getDocsFromServer(q);
  } catch (err) {
    if (isTransientOfflineFirestoreError(err)) {
      return getDocs(q);
    }
    throw err;
  }
}

function isRetryableConflictError(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  return code === 'permission-denied' || code === 'failed-precondition' || code === 'aborted';
}

const userWriteQueueByUid = new Map<string, Promise<unknown>>();
const progWriteQueueByUid = new Map<string, Promise<unknown>>();
const achWriteQueueByUid = new Map<string, Promise<unknown>>();
const dungeonWriteQueueByUid = new Map<string, Promise<unknown>>();
const rankingWriteQueueByUid = new Map<string, Promise<unknown>>();
const hydrateInFlightByUid = new Map<string, Promise<FullAccountSyncResult>>();

function runSerializedByUid<T>(
  queueMap: Map<string, Promise<unknown>>,
  uid: string,
  fn: () => Promise<T>
): Promise<T> {
  const prev = queueMap.get(uid) || Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  const tracked = next.catch(() => undefined).finally(() => {
    if (queueMap.get(uid) === tracked) {
      queueMap.delete(uid);
    }
  });
  queueMap.set(uid, tracked);
  return next;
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
  if (isTransientOfflineFirestoreError(error)) {
    console.warn('Firestore Offline Notice: ', JSON.stringify(errInfo));
  } else {
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  }
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (isTransientOfflineFirestoreError(error)) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (retryErr) {
        if (isTransientOfflineFirestoreError(retryErr)) {
          console.warn('Firestore connection unavailable (operating with local fallback).');
        }
      }
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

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

let backendJsonApiAvailable: boolean | null = null;

async function fetchJsonApiIfAvailable<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<{ available: boolean; ok: boolean; status: number; data: T | null }> {
  if (backendJsonApiAvailable === false) {
    return { available: false, ok: false, status: 0, data: null };
  }
  try {
    const res = await fetch(input, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json') || res.status === 404) {
      backendJsonApiAvailable = false;
      return { available: false, ok: false, status: res.status, data: null };
    }
    backendJsonApiAvailable = true;
    const data = (await res.json()) as T;
    return { available: true, ok: res.ok, status: res.status, data };
  } catch {
    return { available: false, ok: false, status: 0, data: null };
  }
}

async function checkFirestoreAdminDoc(uid: string): Promise<boolean> {
  try {
    const snap = await getDocFromServer(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    try {
      const snap = await getDoc(doc(db, 'admins', uid));
      return snap.exists();
    } catch {
      return false;
    }
  }
}

/**
 * Checks runtime whether the signed-in Firebase user is authorized
 * as administrator to evolve Sky into God of Guardians and access the Admin QA Sandbox.
 * Uses backend /api/admin/status when available (local/Node server) and falls back
 * seamlessly to verified Firebase Auth claims + Firestore /admins/{uid} on static hosts (Netlify).
 */
export async function checkServerAdminStatus(
  user: User | null,
  forceRefreshToken: boolean = false
): Promise<AdminAuthorizationStatus> {
  if (!user || user.isAnonymous) {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: null,
      emailVerified: false,
    };
  }

  let emailVerified = Boolean(user.emailVerified);
  let email = user.email || null;
  if (forceRefreshToken && !user.isAnonymous) {
    try {
      const tokenResult = await user.getIdTokenResult(true);
      emailVerified = Boolean(tokenResult.claims.email_verified ?? user.emailVerified);
      if (typeof tokenResult.claims.email === 'string') {
        email = tokenResult.claims.email;
      }
    } catch {
      // Continue with cached user properties if offline
    }
  }

  // Try optional backend verification if server.ts is hosting /api/*
  try {
    let idToken = await user.getIdToken(false);
    let apiRes = await fetchJsonApiIfAvailable<Partial<AdminAuthorizationStatus>>(
      '/api/admin/status',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      }
    );
    if (apiRes.available && apiRes.status === 401 && !user.isAnonymous) {
      try {
        idToken = await user.getIdToken(true);
        apiRes = await fetchJsonApiIfAvailable<Partial<AdminAuthorizationStatus>>(
          '/api/admin/status',
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${idToken}`,
            },
          }
        );
      } catch {
        // Ignore refresh error and fall back cleanly below
      }
    }
    if (apiRes.available && apiRes.data && (apiRes.ok || apiRes.status === 403)) {
      const resolvedEmail = typeof apiRes.data.email === 'string' ? apiRes.data.email : email;
      const resolvedVerified = Boolean(apiRes.data.emailVerified ?? emailVerified);
      const isBootstrapAdmin =
        !user.isAnonymous &&
        resolvedVerified &&
        typeof resolvedEmail === 'string' &&
        resolvedEmail.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
      if (apiRes.ok && apiRes.data.authorized) {
        return {
          authorized: true,
          canEvolveGodOfGuardians: Boolean(apiRes.data.canEvolveGodOfGuardians ?? true),
          canUseAdminSandbox: Boolean(apiRes.data.canUseAdminSandbox ?? true),
          email: resolvedEmail,
          emailVerified: resolvedVerified,
          reason: typeof apiRes.data.reason === 'string' ? apiRes.data.reason : undefined,
        };
      }
      if (!isBootstrapAdmin) {
        return {
          authorized: false,
          canEvolveGodOfGuardians: false,
          canUseAdminSandbox: false,
          email: resolvedEmail,
          emailVerified: resolvedVerified,
          reason: typeof apiRes.data.reason === 'string' ? apiRes.data.reason : undefined,
        };
      }
    }
  } catch {
    // Fall through to Firestore check
  }

  // Static/Netlify path: verify directly against Firebase Auth claims + immutable Firestore /admins/{uid}
  const hasAdminDoc = !user.isAnonymous && emailVerified ? await checkFirestoreAdminDoc(user.uid) : false;
  return evaluateClientAdminStatus({
    email,
    emailVerified,
    isAnonymous: user.isAnonymous,
    hasAdminDoc,
  });
}

/**
 * Authorizes an active Sky -> God of Guardians evolution against backend or verified Firestore admin check.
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
    const apiRes = await fetchJsonApiIfAvailable<Partial<AdminAuthorizationStatus>>(
      '/api/admin/authorize-evolution',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ targetClass: 'god_of_guardians' }),
      }
    );
    if (apiRes.available && apiRes.data) {
      return {
        authorized: Boolean(apiRes.ok && apiRes.data.authorized),
        canEvolveGodOfGuardians: Boolean(apiRes.ok && apiRes.data.canEvolveGodOfGuardians),
        canUseAdminSandbox: Boolean(
          apiRes.ok && (apiRes.data.canUseAdminSandbox ?? apiRes.data.authorized)
        ),
        email: typeof apiRes.data.email === 'string' ? apiRes.data.email : user.email || null,
        emailVerified: Boolean(apiRes.data.emailVerified),
        reason: typeof apiRes.data.reason === 'string' ? apiRes.data.reason : undefined,
      };
    }
  } catch {
    // Fall through to Firestore verification
  }

  return checkServerAdminStatus(user, true);
}

/**
 * Verifies live before opening or executing Admin QA Sandbox capabilities.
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
    const apiRes = await fetchJsonApiIfAvailable<Partial<AdminAuthorizationStatus>>(
      '/api/admin/authorize-sandbox',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ scope: 'admin_sandbox' }),
      }
    );
    if (apiRes.available && apiRes.data) {
      return {
        authorized: Boolean(apiRes.ok && apiRes.data.authorized),
        canEvolveGodOfGuardians: Boolean(apiRes.ok && apiRes.data.canEvolveGodOfGuardians),
        canUseAdminSandbox: Boolean(apiRes.ok && apiRes.data.canUseAdminSandbox),
        email: typeof apiRes.data.email === 'string' ? apiRes.data.email : user.email || null,
        emailVerified: Boolean(apiRes.data.emailVerified),
        reason: typeof apiRes.data.reason === 'string' ? apiRes.data.reason : undefined,
      };
    }
  } catch {
    // Fall through to Firestore verification
  }

  return checkServerAdminStatus(user, true);
}

export async function authorizeMatchStart(
  user: User | null,
  params: {
    subjectId: SubjectId;
    classId: ClassId;
    mode?: 'infinite' | 'dungeon';
  }
): Promise<{ ok: boolean; isAdmin: boolean; reason?: string }> {
  const adminStatus = user ? await checkServerAdminStatus(user, false) : null;
  const isAdmin = Boolean(adminStatus?.authorized);

  if (isAdminOnlyClass(params.classId) && !isAdmin) {
    return {
      ok: false,
      isAdmin: false,
      reason: 'Classe exclusiva administrativa não autorizada.',
    };
  }

  if (isAdmin) {
    return { ok: true, isAdmin: true };
  }

  if (
    user &&
    !user.isAnonymous &&
    user.emailVerified &&
    (isSuperiorRace(params.subjectId) || isProgressionLockedClass(params.classId))
  ) {
    const [progSnap, achSnap] = await Promise.all([
      getDocResilient(doc(db, 'progression', user.uid)).catch(() => null),
      getDocResilient(doc(db, 'userAchievements', user.uid)).catch(() => null),
    ]);
    // If offline and uncached, avoid falsely revoking locally unlocked picks during start
    if (progSnap && progSnap.exists()) {
      const metrics = clampProgressionToFirestoreBounds(
        progSnap.data() as Partial<RaceProgressSnapshot>
      );
      const achIds = achSnap?.exists()
        ? parseUserAchievementsDoc(achSnap.data())?.unlockedIds || []
        : [];
      if (!getUnlockedRaceIds(metrics, false, achIds).includes(params.subjectId)) {
        return {
          ok: false,
          isAdmin: false,
          reason: 'Raça ainda não desbloqueada na sua conta.',
        };
      }
      if (!getUnlockedClassIds(metrics, false, achIds).includes(params.classId)) {
        return {
          ok: false,
          isAdmin: false,
          reason: 'Classe ainda não desbloqueada na sua conta.',
        };
      }
    }
  }

  return { ok: true, isAdmin: false };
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
  const docRef = doc(db, 'users', user.uid);
  const clamped = {
    bestWave: Math.max(0, Math.min(10000, Math.floor(metrics.bestWave))),
    totalKills: Math.max(0, Math.min(100000000, Math.floor(metrics.totalKills))),
    achievementsUnlocked: Math.max(0, Math.min(100, Math.floor(metrics.achievementsUnlocked))),
  };
  return runSerializedByUid(userWriteQueueByUid, user.uid, async () => {
    try {
      const existingSnap = await getDocServerFirst(docRef);
      if (!existingSnap) return;
      if (existingSnap.exists()) {
        const prev = existingSnap.data();
        const nextBestWave = Math.max(Number(prev.bestWave || 0), clamped.bestWave);
        const nextTotalKills = Math.max(Number(prev.totalKills || 0), clamped.totalKills);
        const nextAch = Math.max(
          Number(prev.achievementsUnlocked || 0),
          clamped.achievementsUnlocked
        );
        if (
          nextBestWave === Number(prev.bestWave || 0) &&
          nextTotalKills === Number(prev.totalKills || 0) &&
          nextAch === Number(prev.achievementsUnlocked || 0)
        ) {
          return;
        }
        await updateDoc(docRef, {
          bestWave: nextBestWave,
          totalKills: nextTotalKills,
          achievementsUnlocked: nextAch,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(docRef, {
          uid: user.uid,
          ...clamped,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      if (isTransientOfflineFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  });
}

export interface PlayerDisplayNameProfile {
  displayName: string;
  tag: string;
  isCustom: boolean;
}

export async function fetchMyPlayerName(
  user: User | null
): Promise<PlayerDisplayNameProfile | null> {
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  const uid = user.uid;
  const pendingRanking = rankingWriteQueueByUid.get(uid);
  if (pendingRanking) {
    await pendingRanking.catch(() => undefined);
  }
  const fallbackTag = await derivePublicTagClient(uid);
  const [userSnap, boardSnap] = await Promise.all([
    getDocResilient(doc(db, 'users', uid)).catch(() => null),
    getDocResilient(doc(db, 'leaderboard', uid)).catch(() => null),
  ]);

  const rawCustom = userSnap?.exists() ? userSnap.data()?.playerName : undefined;
  const customCheck =
    typeof rawCustom === 'string' ? validatePlayerDisplayNameInput(rawCustom) : { ok: false, normalized: '' };
  const boardTag =
    boardSnap?.exists() && typeof boardSnap.data()?.tag === 'string' && boardSnap.data()?.tag.length >= 2
      ? (boardSnap.data()?.tag as string)
      : fallbackTag;
  const boardName = boardSnap?.exists() ? boardSnap.data()?.displayName : undefined;

  if (customCheck.ok) {
    return {
      displayName: customCheck.normalized,
      tag: boardTag,
      isCustom: true,
    };
  }

  return {
    displayName: sanitizeDisplayNameClient(boardName ?? user.displayName),
    tag: boardTag,
    isCustom: false,
  };
}

export async function updateMyPlayerName(
  user: User | null,
  rawName: string
): Promise<{ ok: boolean; displayName?: string; tag?: string; reason?: string }> {
  if (!user || user.isAnonymous || !user.emailVerified) {
    return { ok: false, reason: 'Entre com uma conta Google verificada para escolher seu Nome de Jogador.' };
  }

  const check = validatePlayerDisplayNameInput(rawName);
  if (!check.ok) {
    return { ok: false, reason: check.reason || 'Nome de Jogador inválido.' };
  }

  const cleanName = check.normalized;
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const boardRef = doc(db, 'leaderboard', uid);
  const fallbackTag = await derivePublicTagClient(uid);

  try {
    await runSerializedByUid(userWriteQueueByUid, uid, async () => {
      const snap = await getDocServerFirst(userRef);
      if (snap && snap.exists()) {
        await updateDoc(userRef, {
          playerName: cleanName,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(userRef, {
          uid,
          bestWave: 0,
          totalKills: 0,
          achievementsUnlocked: 0,
          playerName: cleanName,
          updatedAt: serverTimestamp(),
        });
      }
    });

    const finalTag = await runSerializedByUid(rankingWriteQueueByUid, uid, async () => {
      const boardSnap = await getDocServerFirst(boardRef).catch(() => null);
      if (boardSnap && boardSnap.exists()) {
        const data = boardSnap.data();
        const existingTag =
          typeof data.tag === 'string' && data.tag.length >= 2 ? data.tag : fallbackTag;
        await updateDoc(boardRef, {
          displayName: cleanName,
          updatedAt: serverTimestamp(),
        });
        return existingTag;
      }
      return fallbackTag;
    });

    return { ok: true, displayName: cleanName, tag: finalTag };
  } catch (error) {
    if (isTransientOfflineFirestoreError(error)) {
      return { ok: false, reason: 'Sem conexão com o servidor. Tente novamente em instantes.' };
    }
    try {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    } catch {
      return { ok: false, reason: 'Não foi possível salvar o Nome de Jogador agora.' };
    }
  }
}

export async function syncMyUserPreferences(
  user: User | null,
  localPrefs: UserAccountPreferences,
  fallbackMetrics?: { bestWave: number; totalKills: number; achievementsUnlocked: number }
): Promise<UserAccountPreferences> {
  const cleanLocal = sanitizeUserPreferences(localPrefs);
  if (!user || user.isAnonymous || !user.emailVerified) {
    return cleanLocal;
  }

  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  return runSerializedByUid(userWriteQueueByUid, uid, async () => {
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const snap = await getDocServerFirst(userRef);
        if (!snap) return cleanLocal;
        const remoteRaw = snap.exists() ? (snap.data()?.preferences as Partial<UserAccountPreferences> | undefined) : undefined;
        const remotePrefs = remoteRaw ? sanitizeUserPreferences(remoteRaw) : null;
        const merged = mergeUserPreferences(cleanLocal, remotePrefs);
        const needWrite =
          !remotePrefs ||
          merged.updatedAtMs > remotePrefs.updatedAtMs ||
          merged.tutorialCompleted !== remotePrefs.tutorialCompleted;

        if (!needWrite && snap.exists()) {
          return merged;
        }

        const payloadPrefs = sanitizeUserPreferences({
          ...merged,
          updatedAtMs: Math.max(merged.updatedAtMs, Date.now()),
        });

        try {
          if (snap.exists()) {
            await updateDoc(userRef, {
              preferences: payloadPrefs,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(userRef, {
              uid,
              bestWave: Math.max(0, Math.min(10000, Math.floor(fallbackMetrics?.bestWave || 0))),
              totalKills: Math.max(0, Math.min(100000000, Math.floor(fallbackMetrics?.totalKills || 0))),
              achievementsUnlocked: Math.max(0, Math.min(100, Math.floor(fallbackMetrics?.achievementsUnlocked || 0))),
              preferences: payloadPrefs,
              updatedAt: serverTimestamp(),
            });
          }
          return payloadPrefs;
        } catch (writeErr) {
          if (attempt === 0 && isRetryableConflictError(writeErr)) {
            continue;
          }
          throw writeErr;
        }
      }
      return cleanLocal;
    } catch (error) {
      if (isTransientOfflineFirestoreError(error)) return cleanLocal;
      try {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      } catch {
        return cleanLocal;
      }
    }
  });
}

export interface ServerStatusDto {
  updating: boolean;
  message: string;
  updatedAt: string;
  updatedBy: string | null;
}

export type RankingSortField = 'monstersSlain' | 'totalDamageDealt' | 'bestWave';

export interface RankingEntryDto {
  rank: number;
  tag: string;
  displayName: string;
  monstersSlain: number;
  totalDamageDealt: number;
  bestWave: number;
  matchesCount: number;
  updatedAt: string;
  hasMatchDetails?: boolean;
  isSelf?: boolean;
}

export interface FeaturedMatchSpellDto {
  id: string;
  level: number;
  infusions?: string[];
  totalDamageDealt?: number;
}

export interface FeaturedMatchItemDto {
  id: string;
  namePt: string;
  level: number;
  rarity: string;
  kind?: string;
}

export interface FeaturedMatchPassiveDto {
  id: string;
  level: number;
}

export interface FeaturedMatchSnapshotDto {
  mode: 'infinite' | 'dungeon';
  characterClass: string;
  subject: string;
  waveReached: number;
  durationSeconds: number;
  monstersSlain: number;
  totalDamageDealt: number;
  avgDps: number;
  bossesSlain: number;
  highestHit: number;
  levelReached: number;
  chestsOpened: number;
  deathWavesSurvived: number;
  gameSpeed?: 1 | 2 | 3;
  activeSpells: FeaturedMatchSpellDto[];
  fusedSpells: string[];
  items: FeaturedMatchItemDto[];
  activePassives: FeaturedMatchPassiveDto[];
  activeSkill?: {
    id: string;
    namePt: string;
    cooldown: number;
  };
  recordedAt: string;
}

export type FeaturedRunCategoryKey = RankingSortField | 'latest';

export interface PublicPlayerMatchProfileDto {
  tag: string;
  displayName: string;
  rank: number;
  totalPlayers: number;
  sortBy: RankingSortField;
  isSelf?: boolean;
  entry: RankingEntryDto;
  featuredMatch: FeaturedMatchSnapshotDto | null;
  availableCategories: {
    key: FeaturedRunCategoryKey;
    match: FeaturedMatchSnapshotDto;
  }[];
}

export interface ServerProgressionDto {
  authenticated: boolean;
  eligible?: boolean;
  isAdmin?: boolean;
  metrics: RaceProgressSnapshot;
  unlockedRaces: SubjectId[];
  unlockedClasses?: ClassId[];
  newlyUnlocked?: SubjectId[];
  newlyUnlockedClasses?: ClassId[];
}

export interface RankingSessionDto {
  runId: string;
  issuedAt: number;
  signature: string;
}

const processedClientRunIds = new Set<string>();

export async function fetchServerStatus(): Promise<ServerStatusDto> {
  const defaultStatus: ServerStatusDto = {
    updating: false,
    message: 'Servidor operacional.',
    updatedAt: new Date().toISOString(),
    updatedBy: null,
  };
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'status'));
    if (snap.exists()) {
      const data = snap.data();
      return {
        updating: Boolean(data.updating),
        message: typeof data.message === 'string' && data.message ? data.message : defaultStatus.message,
        updatedAt: formatFirestoreDateIso(data.updatedAt),
        updatedBy: null,
      };
    }
    return defaultStatus;
  } catch {
    return defaultStatus;
  }
}

export async function setAdminServerStatus(
  user: User | null,
  updating: boolean,
  message?: string
): Promise<{ ok: boolean; status?: ServerStatusDto; reason?: string }> {
  if (!user) {
    return { ok: false, reason: 'Autenticação administrativa necessária.' };
  }
  const adminStatus = await checkServerAdminStatus(user, true);
  if (!adminStatus.authorized) {
    return {
      ok: false,
      reason: adminStatus.reason || 'Apenas administradores autorizados podem alterar o status.',
    };
  }

  const nextMessage = (
    message?.trim() ||
    (updating ? 'Servidor em atualização no momento.' : 'Servidor operacional.')
  ).slice(0, 160);

  const statusRef = doc(db, 'appConfig', 'status');
  try {
    const existingSnap = await getDoc(statusRef);
    if (existingSnap.exists()) {
      await updateDoc(statusRef, {
        updating: Boolean(updating),
        message: nextMessage,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(statusRef, {
        updating: Boolean(updating),
        message: nextMessage,
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ok: true,
      status: {
        updating: Boolean(updating),
        message: nextMessage,
        updatedAt: new Date().toISOString(),
        updatedBy: null,
      },
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, 'appConfig/status');
    } catch {
      return { ok: false, reason: 'Permissão negada ou falha ao gravar status no Firestore.' };
    }
  }
}

export async function createRankingSession(
  user: User | null
): Promise<RankingSessionDto | null> {
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  const randomPart =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return {
    runId: `run_${randomPart}`,
    issuedAt: Date.now(),
    signature: 'firestore_direct',
  };
}

export interface SubmitRankingRunPayload {
  runId: string;
  sessionToken: string;
  issuedAt: number;
  monstersSlain: number;
  totalDamageDealt: number;
  bestWave: number;
  durationSeconds: number;
  mode?: 'infinite' | 'dungeon';
  dungeonVictory?: boolean;
  matchDetails?: {
    characterClass: string;
    subject: string;
    bossesSlain?: number;
    highestHit?: number;
    levelReached?: number;
    chestsOpened?: number;
    deathWavesSurvived?: number;
    gameSpeed?: 1 | 2 | 3;
    achievementsUnlocked?: number;
    activeSpells?: FeaturedMatchSpellDto[];
    fusedSpells?: string[];
    items?: FeaturedMatchItemDto[];
    activePassives?: FeaturedMatchPassiveDto[];
    activeSkill?: {
      id: string;
      namePt: string;
      cooldown: number;
    };
  };
}

interface PendingRankingQueueEntry {
  payload: SubmitRankingRunPayload;
  queuedAt: number;
}

const PENDING_RANKING_KEY_PREFIX = 'abyss_pending_ranking_runs_v1_';
const pendingFlushInFlight = new Map<string, Promise<{ flushed: number; remaining: number }>>();

function readPendingRankingQueue(uid: string): PendingRankingQueueEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${PENDING_RANKING_KEY_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingRankingQueueEntry =>
        Boolean(item && typeof item === 'object' && item.payload && typeof item.payload.runId === 'string')
    );
  } catch {
    return [];
  }
}

function writePendingRankingQueue(uid: string, entries: PendingRankingQueueEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (entries.length === 0) {
      window.localStorage.removeItem(`${PENDING_RANKING_KEY_PREFIX}${uid}`);
    } else {
      window.localStorage.setItem(`${PENDING_RANKING_KEY_PREFIX}${uid}`, JSON.stringify(entries.slice(-20)));
    }
  } catch {
    // Ignore localStorage quota issues
  }
}

function enqueuePendingRankingRun(uid: string, payload: SubmitRankingRunPayload): void {
  const queue = readPendingRankingQueue(uid);
  if (queue.some((entry) => entry.payload.runId === payload.runId)) return;
  queue.push({ payload, queuedAt: Date.now() });
  writePendingRankingQueue(uid, queue);
}

function removePendingRankingRun(uid: string, runId: string): void {
  const queue = readPendingRankingQueue(uid);
  const next = queue.filter((entry) => entry.payload.runId !== runId);
  if (next.length !== queue.length) {
    writePendingRankingQueue(uid, next);
  }
}

export async function flushPendingRankingRuns(
  user: User | null
): Promise<{ flushed: number; remaining: number }> {
  if (!user || user.isAnonymous || !user.emailVerified) {
    return { flushed: 0, remaining: 0 };
  }
  const uid = user.uid;
  const existing = pendingFlushInFlight.get(uid);
  if (existing) return existing;

  const task = (async () => {
    const queue = readPendingRankingQueue(uid);
    if (queue.length === 0) return { flushed: 0, remaining: 0 };

    let flushed = 0;
    for (const item of queue) {
      const res = await submitRankingRun(user, item.payload, { fromQueue: true });
      if (res.offlineQueued) {
        break;
      }
      removePendingRankingRun(uid, item.payload.runId);
      if (res.ok) flushed += 1;
    }
    return { flushed, remaining: readPendingRankingQueue(uid).length };
  })().finally(() => {
    pendingFlushInFlight.delete(uid);
  });

  pendingFlushInFlight.set(uid, task);
  return task;
}

export async function submitRankingRun(
  user: User | null,
  payload: SubmitRankingRunPayload,
  options?: { fromQueue?: boolean }
): Promise<{
  ok: boolean;
  offlineQueued?: boolean;
  entry?: RankingEntryDto;
  rank?: number;
  progression?: ServerProgressionDto;
  reason?: string;
}> {
  if (!user || user.isAnonymous || !user.emailVerified) {
    return { ok: false, reason: 'Conta registrada e verificada necessária.' };
  }

  if (processedClientRunIds.has(payload.runId)) {
    removePendingRankingRun(user.uid, payload.runId);
    return { ok: false, reason: 'Partida já registrada anteriormente.' };
  }

  const plausibility = validateClientMatchPlausibility(payload);
  if (!plausibility.ok) {
    return { ok: false, reason: plausibility.reason || 'Partida rejeitada pela validação.' };
  }

  const uid = user.uid;
  const boardRef = doc(db, 'leaderboard', uid);
  const derivedTag = await derivePublicTagClient(uid);
  const userSnap = await getDocResilient(doc(db, 'users', uid)).catch(() => null);
  const rawStoredPlayerName = userSnap?.exists() ? userSnap.data()?.playerName : undefined;
  const customPlayerNameCheck =
    typeof rawStoredPlayerName === 'string'
      ? validatePlayerDisplayNameInput(rawStoredPlayerName)
      : { ok: false, normalized: '' };
  const fallbackName = sanitizeDisplayNameClient(user.displayName);

  const runKills = Math.max(0, Math.min(1_000_000, Math.floor(payload.monstersSlain)));
  const runDamage = Math.max(0, Math.min(50_000_000_000, Math.floor(payload.totalDamageDealt)));
  const runWave = Math.max(1, Math.min(1000, Math.floor(payload.bestWave)));
  const runDuration = Math.max(1, Math.min(864_000, Math.floor(payload.durationSeconds)));

  return runSerializedByUid(rankingWriteQueueByUid, uid, async () => {
    if (processedClientRunIds.has(payload.runId)) {
      removePendingRankingRun(uid, payload.runId);
      return { ok: false, reason: 'Partida já registrada anteriormente.' };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      enqueuePendingRankingRun(uid, payload);
      return {
        ok: false,
        offlineQueued: true,
        reason: 'Sem conexão com o servidor. Partida salva localmente e será enviada ao Ranking.',
      };
    }

    let savedEntry: RankingEntryDto | null = null;
    let duplicateDetected = false;
    const processedRunRef = doc(db, 'leaderboard', uid, 'processedRuns', payload.runId);
    try {
      await runTransaction(db, async (tx) => {
        const [existingSnap, processedSnap] = await Promise.all([
          tx.get(boardRef),
          tx.get(processedRunRef),
        ]);
        const existingData = existingSnap.exists() ? existingSnap.data() : null;
        if (isDuplicateRunSubmission(existingData?.processedRunIds, payload.runId, processedSnap.exists())) {
          duplicateDetected = true;
          return;
        }

        const existingBoardNameCheck =
          existingData && typeof existingData.displayName === 'string'
            ? validatePlayerDisplayNameInput(existingData.displayName)
            : { ok: false, normalized: '' };
        const cleanName = customPlayerNameCheck.ok
          ? customPlayerNameCheck.normalized
          : existingBoardNameCheck.ok
          ? existingBoardNameCheck.normalized
          : fallbackName;

        const nextProcessedIds = mergeProcessedRunIds(existingData?.processedRunIds, payload.runId, 50);

        if (existingSnap.exists() && existingData) {
          const nextMonstersSlain = Math.min(
            100_000_000,
            Math.max(0, Number(existingData.monstersSlain || 0)) + runKills
          );
          const nextTotalDamage = Math.min(
            100_000_000_000,
            Math.max(0, Number(existingData.totalDamageDealt || 0)) + runDamage
          );
          const nextBestWave = Math.min(1000, Math.max(1, Number(existingData.bestWave || 1), runWave));
          const nextMatches = Math.min(
            1_000_000,
            Math.max(1, Number(existingData.matchesCount || 0) + 1)
          );
          const existingTag =
            typeof existingData.tag === 'string' && existingData.tag.length >= 2 ? existingData.tag : derivedTag;

          tx.update(boardRef, {
            displayName: cleanName,
            monstersSlain: nextMonstersSlain,
            totalDamageDealt: nextTotalDamage,
            bestWave: nextBestWave,
            matchesCount: nextMatches,
            hasMatchDetails: true,
            processedRunIds: nextProcessedIds,
            updatedAt: serverTimestamp(),
          });

          savedEntry = {
            rank: 0,
            tag: existingTag,
            displayName: cleanName,
            monstersSlain: nextMonstersSlain,
            totalDamageDealt: nextTotalDamage,
            bestWave: nextBestWave,
            matchesCount: nextMatches,
            updatedAt: new Date().toISOString(),
            hasMatchDetails: true,
            isSelf: true,
          };
        } else {
          tx.set(boardRef, {
            uid,
            tag: derivedTag,
            displayName: cleanName,
            monstersSlain: runKills,
            totalDamageDealt: runDamage,
            bestWave: runWave,
            matchesCount: 1,
            hasMatchDetails: true,
            processedRunIds: nextProcessedIds,
            updatedAt: serverTimestamp(),
          });

          savedEntry = {
            rank: 0,
            tag: derivedTag,
            displayName: cleanName,
            monstersSlain: runKills,
            totalDamageDealt: runDamage,
            bestWave: runWave,
            matchesCount: 1,
            updatedAt: new Date().toISOString(),
            hasMatchDetails: true,
            isSelf: true,
          };
        }

        tx.set(processedRunRef, {
          uid,
          runId: payload.runId,
          recordedAt: serverTimestamp(),
        });
      });

      processedClientRunIds.add(payload.runId);
      removePendingRankingRun(uid, payload.runId);
      if (processedClientRunIds.size > 50) {
        const first = processedClientRunIds.values().next().value;
        if (first) processedClientRunIds.delete(first);
      }

      if (duplicateDetected) {
        return { ok: false, reason: 'Partida já registrada anteriormente.' };
      }
    } catch (error) {
      if (isTransientOfflineFirestoreError(error)) {
        enqueuePendingRankingRun(uid, payload);
        return {
          ok: false,
          offlineQueued: true,
          reason: 'Conexão instável. Partida salva na fila local para reenvio automático.',
        };
      }
      try {
        handleFirestoreError(error, OperationType.WRITE, `leaderboard/${uid}`);
      } catch {
        return { ok: false, reason: 'Falha ao salvar pontuação no Firestore.' };
      }
    }

    if (!savedEntry) {
      return { ok: false, reason: 'Falha ao salvar pontuação no Firestore.' };
    }

    // Persist Featured Match snapshots under /leaderboard/{uid}/runs/{category}
    try {
      const runsColRef = collection(db, 'leaderboard', uid, 'runs');
      const existingRunsSnap = await getDocsServerFirst(runsColRef);
      const existingByCat = new Map<string, Record<string, unknown>>();
      existingRunsSnap.forEach((docItem) => {
        existingByCat.set(docItem.id, docItem.data());
      });

      const categoriesToWrite: FeaturedCategoryKeyClient[] = ['latest'];
      const prevBestWaveRun = existingByCat.get('bestWave');
      if (
        !prevBestWaveRun ||
        runWave > Number(prevBestWaveRun.waveReached || 0) ||
        (runWave === Number(prevBestWaveRun.waveReached || 0) &&
          runDamage >= Number(prevBestWaveRun.totalDamageDealt || 0))
      ) {
        categoriesToWrite.push('bestWave');
      }

      const prevBestDamageRun = existingByCat.get('totalDamageDealt');
      if (!prevBestDamageRun || runDamage >= Number(prevBestDamageRun.totalDamageDealt || 0)) {
        categoriesToWrite.push('totalDamageDealt');
      }

      const prevBestKillsRun = existingByCat.get('monstersSlain');
      if (!prevBestKillsRun || runKills >= Number(prevBestKillsRun.monstersSlain || 0)) {
        categoriesToWrite.push('monstersSlain');
      }

      await Promise.all(
        categoriesToWrite.map(async (cat) => {
          const sanitized = sanitizeFeaturedRunPayload(uid, cat, payload);
          const runRef = doc(db, 'leaderboard', uid, 'runs', cat);
          const existingRun = existingByCat.get(cat);
          if (existingRun) {
            const { uid: _omitUid, category: _omitCat, ...updatable } = sanitized;
            await updateDoc(runRef, {
              ...updatable,
              ...(sanitized.activeSkill
                ? {}
                : existingRun.activeSkill !== undefined
                ? { activeSkill: deleteField() }
                : {}),
              recordedAt: serverTimestamp(),
            });
          } else {
            await setDoc(runRef, {
              ...sanitized,
              recordedAt: serverTimestamp(),
            });
          }
        })
      );
    } catch (error) {
      if (!isTransientOfflineFirestoreError(error)) {
        try {
          handleFirestoreError(error, OperationType.WRITE, `leaderboard/${uid}/runs`);
        } catch {
          // Non-fatal if subcollection build snapshot fails after main leaderboard update
        }
      }
    }

    // Update monotonic account race & class progression in Firestore (serialized per UID)
    const d = payload.matchDetails;
    let progression: ServerProgressionDto | null = null;
    try {
      progression = await runSerializedByUid(progWriteQueueByUid, uid, async () => {
        const progRef = doc(db, 'progression', uid);
        const achRef = doc(db, 'userAchievements', uid);
        const [progSnap, achSnap, adminStatus] = await Promise.all([
          getDocServerFirst(progRef),
          getDocServerFirst(achRef).catch(() => null),
          checkServerAdminStatus(user, false),
        ]);
        const isAdmin = adminStatus.authorized;
        if (!progSnap) return null;

        const prevMetrics = progSnap.exists()
          ? clampProgressionToFirestoreBounds(progSnap.data() as Partial<RaceProgressSnapshot>)
          : { ...EMPTY_RACE_PROGRESS };
        const nextMetrics = mergeRunOutcomeMetrics(prevMetrics, {
          waveReached: runWave,
          monstersSlainAdd: runKills,
          bossesSlainAdd: Math.max(0, Math.floor(d?.bossesSlain || 0)),
          durationSeconds: runDuration,
          fusionsForgedAdd: Array.isArray(d?.fusedSpells) ? d.fusedSpells.length : 0,
          chestsOpenedAdd: Math.max(0, Math.floor(d?.chestsOpened || 0)),
          deathWavesSurvivedAdd: Math.max(0, Math.floor(d?.deathWavesSurvived || 0)),
          dungeonClearsAdd: resolveDungeonClearsAdd(payload.mode, payload.dungeonVictory),
          achievementsUnlocked: d?.achievementsUnlocked,
        });
        if (progSnap.exists()) {
          await updateDoc(progRef, {
            ...nextMetrics,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(progRef, {
            uid,
            ...nextMetrics,
            updatedAt: serverTimestamp(),
          });
        }
        const unlockedAchIds = achSnap?.exists()
          ? parseUserAchievementsDoc(achSnap.data())?.unlockedIds || []
          : [];
        const evaluated = computeProgressionEvaluation(
          prevMetrics,
          nextMetrics,
          isAdmin,
          unlockedAchIds,
          unlockedAchIds
        );
        return {
          authenticated: true,
          eligible: true,
          isAdmin,
          metrics: evaluated.metrics,
          unlockedRaces: evaluated.unlockedRaces,
          unlockedClasses: evaluated.unlockedClasses,
          newlyUnlocked: evaluated.newlyUnlocked,
          newlyUnlockedClasses: evaluated.newlyUnlockedClasses,
        };
      });
    } catch (error) {
      if (!isTransientOfflineFirestoreError(error)) {
        try {
          handleFirestoreError(error, OperationType.WRITE, `progression/${uid}`);
        } catch {
          progression = null;
        }
      }
    }

    if (!options?.fromQueue) {
      void flushPendingRankingRuns(user).catch(() => undefined);
    }

    return {
      ok: true,
      entry: savedEntry,
      progression: progression || undefined,
    };
  });
}

function parseSafeFirestoreNumber(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/\s+/g, '');
    if (cleaned.length > 0 && /^-?\d+(?:\.\d+)?$/.test(cleaned)) {
      const n = Number(cleaned);
      if (Number.isFinite(n)) return n;
    }
  }
  return fallback;
}

function docToRankingEntry(
  docId: string,
  data: Record<string, unknown>,
  rank: number,
  callerUid?: string
): RankingEntryDto {
  return {
    rank,
    tag: typeof data.tag === 'string' ? data.tag : '#0000',
    displayName: sanitizeDisplayNameClient(data.displayName),
    monstersSlain: Math.max(0, Math.floor(parseSafeFirestoreNumber(data.monstersSlain, 0))),
    totalDamageDealt: Math.max(0, Math.floor(parseSafeFirestoreNumber(data.totalDamageDealt, 0))),
    bestWave: Math.max(1, Math.floor(parseSafeFirestoreNumber(data.bestWave, 1))),
    matchesCount: Math.max(1, Math.floor(parseSafeFirestoreNumber(data.matchesCount, 1))),
    updatedAt: formatFirestoreDateIso(data.updatedAt),
    hasMatchDetails: Boolean(data.hasMatchDetails),
    isSelf: Boolean(callerUid && docId === callerUid),
  };
}

export async function fetchGlobalLeaderboard(
  user: User | null,
  sortBy: RankingSortField = 'monstersSlain'
): Promise<{
  entries: RankingEntryDto[];
  totalPlayers: number;
  me: {
    eligible: boolean;
    reason?: string;
    rank: number | null;
    entry: RankingEntryDto | null;
  } | null;
  fromCache?: boolean;
  error?: string;
}> {
  const callerUid = user?.uid;
  try {
    if (callerUid) {
      const pendingWrite = rankingWriteQueueByUid.get(callerUid);
      if (pendingWrite) {
        await pendingWrite.catch(() => undefined);
      }
    }
    const boardCol = collection(db, 'leaderboard');
    const q = query(boardCol, orderBy(sortBy, 'desc'), limit(50));
    const [snap, countSnap] = await Promise.all([
      getDocsServerFirst(q),
      getCountFromServer(boardCol).catch(() => null),
    ]);

    const fromCache = Boolean(snap.metadata?.fromCache);
    let entries: RankingEntryDto[] = snap.docs.map((docSnap, idx) =>
      docToRankingEntry(docSnap.id, docSnap.data(), idx + 1, callerUid)
    );
    const totalPlayers = Math.max(
      entries.length,
      countSnap ? Number(countSnap.data().count || 0) : 0
    );

    // Defensive recovery: if server count reports more docs than orderBy returned (e.g. missing/mismatched
    // field type or transient cache discrepancy), read up to 50 docs without orderBy and sort client-side.
    if (entries.length < Math.min(totalPlayers, 50)) {
      const unorderedSnap = await getDocsServerFirst(query(boardCol, limit(50))).catch(() => null);
      if (unorderedSnap && unorderedSnap.docs.length > entries.length) {
        const merged = unorderedSnap.docs.map((docSnap) =>
          docToRankingEntry(docSnap.id, docSnap.data(), 0, callerUid)
        );
        merged.sort(
          (a, b) =>
            b[sortBy] - a[sortBy] ||
            b.bestWave - a.bestWave ||
            b.monstersSlain - a.monstersSlain
        );
        entries = merged.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
      }
    }

    let me: {
      eligible: boolean;
      reason?: string;
      rank: number | null;
      entry: RankingEntryDto | null;
    } | null = null;

    if (user) {
      if (user.isAnonymous) {
        me = {
          eligible: false,
          reason: 'Contas de convidado ou anônimas não participam do Ranking Global.',
          rank: null,
          entry: null,
        };
      } else if (!user.emailVerified) {
        me = {
          eligible: false,
          reason: 'Apenas contas registradas e verificadas com Google participam do Ranking Global.',
          rank: null,
          entry: null,
        };
      } else {
        const inTop = entries.find((e) => e.isSelf);
        if (inTop) {
          me = { eligible: true, rank: inTop.rank, entry: inTop };
        } else {
          const myDoc = await getDocServerFirst(doc(db, 'leaderboard', user.uid));
          if (myDoc && myDoc.exists()) {
            const myEntry = docToRankingEntry(myDoc.id, myDoc.data(), 0, callerUid);
            const myVal = myEntry[sortBy];
            const aheadCountSnap = await getCountFromServer(
              query(boardCol, where(sortBy, '>', myVal))
            ).catch(() => null);
            const computedRank = aheadCountSnap ? Number(aheadCountSnap.data().count || 0) + 1 : null;
            me = {
              eligible: true,
              rank: computedRank,
              entry: { ...myEntry, rank: computedRank || 0 },
            };
          } else {
            me = { eligible: true, rank: null, entry: null };
          }
        }
      }
    }

    return { entries, totalPlayers, me, fromCache };
  } catch (error) {
    const code = (error as { code?: string })?.code;
    const rawMsg = error instanceof Error ? error.message : String(error);
    const shortMsg =
      rawMsg.length > 140 ? `${rawMsg.slice(0, 140)}…` : rawMsg;
    const readableError = code
      ? `Erro ao consultar o Firestore (${code}): ${shortMsg}`
      : `Erro ao consultar o Firestore: ${shortMsg}`;
    try {
      handleFirestoreError(error, OperationType.LIST, 'leaderboard');
    } catch {
      return { entries: [], totalPlayers: 0, me: null, error: readableError };
    }
  }
}

function docToFeaturedMatchSnapshot(data: Record<string, unknown>): FeaturedMatchSnapshotDto {
  return {
    mode: data.mode === 'dungeon' ? 'dungeon' : 'infinite',
    characterClass: typeof data.characterClass === 'string' ? data.characterClass : 'wizard',
    subject: typeof data.subject === 'string' ? data.subject : 'human',
    waveReached: Math.max(1, parseSafeFirestoreNumber(data.waveReached, 1)),
    durationSeconds: Math.max(1, parseSafeFirestoreNumber(data.durationSeconds, 1)),
    monstersSlain: Math.max(0, parseSafeFirestoreNumber(data.monstersSlain, 0)),
    totalDamageDealt: Math.max(0, parseSafeFirestoreNumber(data.totalDamageDealt, 0)),
    avgDps: Math.max(0, parseSafeFirestoreNumber(data.avgDps, 0)),
    bossesSlain: Math.max(0, parseSafeFirestoreNumber(data.bossesSlain, 0)),
    highestHit: Math.max(0, parseSafeFirestoreNumber(data.highestHit, 0)),
    levelReached: Math.max(1, parseSafeFirestoreNumber(data.levelReached, 1)),
    chestsOpened: Math.max(0, parseSafeFirestoreNumber(data.chestsOpened, 0)),
    deathWavesSurvived: Math.max(0, parseSafeFirestoreNumber(data.deathWavesSurvived, 0)),
    ...(data.gameSpeed === 1 || data.gameSpeed === 2 || data.gameSpeed === 3
      ? { gameSpeed: data.gameSpeed }
      : {}),
    activeSpells: Array.isArray(data.activeSpells)
      ? data.activeSpells
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .map((s) => ({
            id: typeof s.id === 'string' ? s.id : 'energy_bolt',
            level: Math.max(1, Math.floor(parseSafeFirestoreNumber(s.level, 1))),
            ...(Array.isArray(s.infusions)
              ? { infusions: s.infusions.filter((inf): inf is string => typeof inf === 'string') }
              : {}),
            ...(s.totalDamageDealt !== undefined
              ? { totalDamageDealt: Math.max(0, Math.floor(parseSafeFirestoreNumber(s.totalDamageDealt, 0))) }
              : {}),
          }))
      : [],
    fusedSpells: Array.isArray(data.fusedSpells) ? (data.fusedSpells as string[]) : [],
    items: Array.isArray(data.items) ? (data.items as FeaturedMatchItemDto[]) : [],
    activePassives: Array.isArray(data.activePassives)
      ? (data.activePassives as FeaturedMatchPassiveDto[])
      : [],
    activeSkill:
      data.activeSkill && typeof data.activeSkill === 'object'
        ? (data.activeSkill as { id: string; namePt: string; cooldown: number })
        : undefined,
    recordedAt: formatFirestoreDateIso(data.recordedAt),
  };
}

export async function fetchPlayerMatchDetails(
  tag: string,
  sortBy: RankingSortField,
  user: User | null,
  directUid?: string
): Promise<PublicPlayerMatchProfileDto | null> {
  const rawClean = tag.replace(/^#/, '').trim().toUpperCase();
  const formattedTag = rawClean ? `#${rawClean}` : '';
  if (!formattedTag && !directUid) return null;

  try {
    const boardCol = collection(db, 'leaderboard');
    const [playerSnap, countSnap] = await Promise.all([
      formattedTag
        ? getDocsServerFirst(query(boardCol, where('tag', '==', formattedTag), limit(1)))
        : Promise.resolve(null),
      getCountFromServer(boardCol).catch(() => null),
    ]);

    let playerDoc: { id: string; data: () => Record<string, unknown> } | null =
      playerSnap && !playerSnap.empty ? playerSnap.docs[0] : null;
    if (!playerDoc && directUid) {
      const directSnap = await getDocServerFirst(doc(db, 'leaderboard', directUid));
      if (directSnap && directSnap.exists()) {
        playerDoc = { id: directSnap.id, data: () => directSnap.data() };
      }
    }

    if (!playerDoc) return null;
    const playerData = playerDoc.data();
    const totalPlayers = Math.max(1, countSnap ? Number(countSnap.data().count || 1) : 1);

    const sortVal = parseSafeFirestoreNumber(playerData[sortBy], 0);
    const aheadSnap = await getCountFromServer(
      query(boardCol, where(sortBy, '>', sortVal))
    ).catch(() => null);
    const rank = aheadSnap ? Number(aheadSnap.data().count || 0) + 1 : 1;

    const entry = docToRankingEntry(playerDoc.id, playerData, rank, user?.uid);
    const runsSnap = await getDocsServerFirst(collection(db, 'leaderboard', playerDoc.id, 'runs'));

    const order: FeaturedRunCategoryKey[] = ['bestWave', 'totalDamageDealt', 'monstersSlain', 'latest'];
    const byKey = new Map<FeaturedRunCategoryKey, FeaturedMatchSnapshotDto>();
    runsSnap.forEach((runDoc) => {
      const key = runDoc.id as FeaturedRunCategoryKey;
      if (order.includes(key)) {
        byKey.set(key, docToFeaturedMatchSnapshot(runDoc.data()));
      }
    });

    const availableCategories: {
      key: FeaturedRunCategoryKey;
      match: FeaturedMatchSnapshotDto;
    }[] = [];
    for (const k of order) {
      const m = byKey.get(k);
      if (m) availableCategories.push({ key: k, match: m });
    }

    const featuredMatch =
      byKey.get(sortBy) || byKey.get('latest') || availableCategories[0]?.match || null;

    return {
      tag: entry.tag,
      displayName: entry.displayName,
      rank,
      totalPlayers,
      sortBy,
      isSelf: entry.isSelf,
      entry,
      featuredMatch,
      availableCategories,
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, `leaderboard/tag:${formattedTag}`);
    } catch {
      return null;
    }
  }
}

export async function fetchMyRaceProgression(
  user: User | null
): Promise<ServerProgressionDto | null> {
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  const docPath = `progression/${user.uid}`;
  const progRef = doc(db, 'progression', user.uid);
  const achRef = doc(db, 'userAchievements', user.uid);
  try {
    const [progSnap, achSnap, adminStatus] = await Promise.all([
      getDocResilient(progRef),
      getDocResilient(achRef).catch(() => null),
      checkServerAdminStatus(user, false),
    ]);
    if (!progSnap) return null;
    const isAdmin = adminStatus.authorized;
    const metrics = progSnap.exists()
      ? clampProgressionToFirestoreBounds(progSnap.data() as Partial<RaceProgressSnapshot>)
      : { ...EMPTY_RACE_PROGRESS };
    const unlockedAchIds = achSnap?.exists()
      ? parseUserAchievementsDoc(achSnap.data())?.unlockedIds || []
      : [];

    return {
      authenticated: true,
      eligible: true,
      isAdmin,
      metrics,
      unlockedRaces: getUnlockedRaceIds(metrics, isAdmin, unlockedAchIds),
      unlockedClasses: getUnlockedClassIds(metrics, isAdmin, unlockedAchIds),
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, docPath);
    } catch {
      return null;
    }
  }
}

export async function syncMyRaceProgression(
  user: User | null,
  incomingMetrics: Partial<RaceProgressSnapshot>
): Promise<ServerProgressionDto | null> {
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  const docPath = `progression/${user.uid}`;
  const progRef = doc(db, 'progression', user.uid);
  const achRef = doc(db, 'userAchievements', user.uid);

  return runSerializedByUid(progWriteQueueByUid, user.uid, async () => {
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const [progSnap, achSnap, adminStatus] = await Promise.all([
          getDocServerFirst(progRef),
          getDocServerFirst(achRef).catch(() => null),
          checkServerAdminStatus(user, false),
        ]);
        if (!progSnap) return null;
        const isAdmin = adminStatus.authorized;

        const prevMetrics = progSnap.exists()
          ? clampProgressionToFirestoreBounds(progSnap.data() as Partial<RaceProgressSnapshot>)
          : { ...EMPTY_RACE_PROGRESS };

        const nextMetrics = mergeProgressionMetricsSafe(prevMetrics, incomingMetrics);

        try {
          // Note: never persist isAdmin or admin unlocks into Firestore!
          if (progSnap.exists()) {
            const changed = (Object.keys(nextMetrics) as Array<keyof RaceProgressSnapshot>).some(
              (k) => nextMetrics[k] > prevMetrics[k]
            );
            if (changed) {
              await updateDoc(progRef, {
                ...nextMetrics,
                updatedAt: serverTimestamp(),
              });
            }
          } else {
            await setDoc(progRef, {
              uid: user.uid,
              ...nextMetrics,
              updatedAt: serverTimestamp(),
            });
          }

          const unlockedAchIds = achSnap?.exists()
            ? parseUserAchievementsDoc(achSnap.data())?.unlockedIds || []
            : [];
          const evaluated = computeProgressionEvaluation(
            prevMetrics,
            nextMetrics,
            isAdmin,
            unlockedAchIds,
            unlockedAchIds
          );
          return {
            authenticated: true,
            eligible: true,
            isAdmin,
            metrics: evaluated.metrics,
            unlockedRaces: evaluated.unlockedRaces,
            unlockedClasses: evaluated.unlockedClasses,
            newlyUnlocked: evaluated.newlyUnlocked,
            newlyUnlockedClasses: evaluated.newlyUnlockedClasses,
          };
        } catch (writeErr) {
          if (attempt === 0 && isRetryableConflictError(writeErr)) {
            continue;
          }
          throw writeErr;
        }
      }
      return null;
    } catch (error) {
      if (isTransientOfflineFirestoreError(error)) return null;
      try {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      } catch {
        return null;
      }
    }
  });
}

function hasAchievementsDirtyDiff(
  merged: PersistentAchievementsState,
  remote: PersistentAchievementsState | null
): boolean {
  if (!remote) {
    return true;
  }
  if (merged.unlockedIds.length > remote.unlockedIds.length) return true;
  return ACHIEVEMENT_METRIC_KEYS.some((key) => (merged.metrics[key] || 0) > (remote.metrics[key] || 0));
}

function hasDungeonDirtyDiff(
  merged: DungeonPermanentSave,
  remote: DungeonPermanentSave | null
): boolean {
  if (!remote) {
    return (
      merged.expeditionsAttempted > 0 ||
      merged.expeditionsCompleted > 0 ||
      merged.bestSoloScore > 0 ||
      merged.bestCoopScore > 0 ||
      merged.regionsCleared.length > 0 ||
      merged.discoveredEvolutions.length > 0 ||
      merged.discoveredRelics.length > 0 ||
      merged.bossesDefeated.length > 0
    );
  }
  return (
    merged.expeditionsCompleted > remote.expeditionsCompleted ||
    merged.expeditionsAttempted > remote.expeditionsAttempted ||
    merged.bestSoloScore > remote.bestSoloScore ||
    merged.bestCoopScore > remote.bestCoopScore ||
    merged.regionsCleared.length > remote.regionsCleared.length ||
    merged.discoveredEvolutions.length > remote.discoveredEvolutions.length ||
    merged.discoveredRelics.length > remote.discoveredRelics.length ||
    merged.bossesDefeated.length > remote.bossesDefeated.length
  );
}

export async function syncMyAchievements(
  user: User | null,
  localState: PersistentAchievementsState,
  backfill?: ProgressionAchievementBackfill | null
): Promise<PersistentAchievementsState> {
  const localMerged = mergeAchievementsStates(localState, null, backfill);
  if (!user || user.isAnonymous || !user.emailVerified) return localMerged;

  const docPath = `userAchievements/${user.uid}`;
  const achRef = doc(db, 'userAchievements', user.uid);
  return runSerializedByUid(achWriteQueueByUid, user.uid, async () => {
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const snap = await getDocServerFirst(achRef);
        if (!snap) return localMerged;
        const remoteState = snap.exists() ? parseUserAchievementsDoc(snap.data()) : null;
        const merged = mergeAchievementsStates(localMerged, remoteState, backfill);

        if (hasAchievementsDirtyDiff(merged, remoteState)) {
          const payload = sanitizeUserAchievementsPayload(user.uid, merged);
          try {
            if (snap.exists()) {
              await updateDoc(achRef, {
                metrics: payload.metrics,
                unlockedIds: payload.unlockedIds,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(achRef, {
                ...payload,
                updatedAt: serverTimestamp(),
              });
            }
          } catch (writeErr) {
            if (attempt === 0 && isRetryableConflictError(writeErr)) {
              continue;
            }
            throw writeErr;
          }
        }
        return merged;
      }
      return localMerged;
    } catch (error) {
      if (isTransientOfflineFirestoreError(error)) return localMerged;
      try {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      } catch {
        return localMerged;
      }
    }
  });
}

export async function syncMyDungeonSave(
  user: User | null,
  localSave: DungeonPermanentSave
): Promise<DungeonPermanentSave> {
  const cleanLocal = mergeDungeonSaves(localSave, null);
  if (!user || user.isAnonymous || !user.emailVerified) return cleanLocal;

  const docPath = `userDungeonSaves/${user.uid}`;
  const saveRef = doc(db, 'userDungeonSaves', user.uid);
  return runSerializedByUid(dungeonWriteQueueByUid, user.uid, async () => {
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const snap = await getDocServerFirst(saveRef);
        if (!snap) return cleanLocal;
        const remoteSave = snap.exists() ? parseUserDungeonSaveDoc(snap.data()) : null;
        const merged = mergeDungeonSaves(cleanLocal, remoteSave);

        if (hasDungeonDirtyDiff(merged, remoteSave)) {
          const payload = sanitizeUserDungeonSavePayload(user.uid, merged);
          try {
            if (snap.exists()) {
              const { uid: _omitUid, version: _omitVer, ...updatable } = payload;
              await updateDoc(saveRef, {
                ...updatable,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(saveRef, {
                ...payload,
                updatedAt: serverTimestamp(),
              });
            }
          } catch (writeErr) {
            if (attempt === 0 && isRetryableConflictError(writeErr)) {
              continue;
            }
            throw writeErr;
          }
        }
        return merged;
      }
      return cleanLocal;
    } catch (error) {
      if (isTransientOfflineFirestoreError(error)) return cleanLocal;
      try {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      } catch {
        return cleanLocal;
      }
    }
  });
}

export async function registerVerifiedUserAccount(
  user: User | null,
  achievements: PersistentAchievementsState,
  progMetrics: RaceProgressSnapshot
): Promise<boolean> {
  if (!user || user.isAnonymous || !user.emailVerified) return false;
  const safeProg = clampProgressionToFirestoreBounds(progMetrics);
  try {
    await Promise.all([
      syncUserProgress(user, {
        bestWave: safeProg.bestWave,
        totalKills: safeProg.totalKills,
        achievementsUnlocked: achievements.unlockedIds.length,
      }).catch(() => undefined),
      syncMyRaceProgression(user, safeProg).catch(() => undefined),
      syncMyAchievements(user, achievements, safeProg).catch(() => undefined),
    ]);
    return true;
  } catch {
    return false;
  }
}

export interface FullAccountSyncResult {
  adminStatus: AdminAuthorizationStatus;
  progression: ServerProgressionDto | null;
  achievements: PersistentAchievementsState;
  dungeonSave: DungeonPermanentSave;
  preferences: UserAccountPreferences | null;
}

export async function hydrateAndSyncAllAccountData(
  user: User,
  localAchievements: PersistentAchievementsState,
  localDungeonSave: DungeonPermanentSave
): Promise<FullAccountSyncResult> {
  const existingInFlight = hydrateInFlightByUid.get(user.uid);
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async (): Promise<FullAccountSyncResult> => {
    const adminStatus = await checkServerAdminStatus(user, true);
    if (user.isAnonymous || !user.emailVerified) {
      return {
        adminStatus,
        progression: null,
        achievements: mergeAchievementsStates(localAchievements, null),
        dungeonSave: mergeDungeonSaves(localDungeonSave, null),
        preferences: null,
      };
    }

    const uid = user.uid;
    const progSnap = await getDocServerFirst(doc(db, 'progression', uid)).catch(() => null);
    const remoteProgMetrics = progSnap?.exists()
      ? clampProgressionToFirestoreBounds(progSnap.data() as Partial<RaceProgressSnapshot>)
      : null;

    const [mergedAchievements, mergedDungeon] = await Promise.all([
      syncMyAchievements(user, localAchievements, remoteProgMetrics),
      syncMyDungeonSave(user, localDungeonSave),
    ]);

    const derivedProgMetrics = clampProgressionToFirestoreBounds({
      bestWave: mergedAchievements.metrics.best_wave || 0,
      totalKills: mergedAchievements.metrics.total_kills || 0,
      bossesSlain: Math.max(
        mergedAchievements.metrics.bosses_slain || 0,
        mergedDungeon.bossesDefeated.length
      ),
      bestSurvivalSeconds: mergedAchievements.metrics.best_survival_seconds || 0,
      fusionsForged: mergedAchievements.metrics.fusions_forged || 0,
      totalChests: mergedAchievements.metrics.total_chests || 0,
      deathWavesSurvived: mergedAchievements.metrics.death_waves_survived || 0,
      achievementsUnlocked: mergedAchievements.unlockedIds.length,
      dungeonClears: mergedDungeon.expeditionsCompleted || 0,
    });

    const localUidPrefs = readStoredUserPreferences(uid);
    const [syncedProg, syncedPrefs] = await Promise.all([
      syncMyRaceProgression(user, derivedProgMetrics),
      syncMyUserPreferences(user, localUidPrefs, {
        bestWave: derivedProgMetrics.bestWave,
        totalKills: derivedProgMetrics.totalKills,
        achievementsUnlocked: mergedAchievements.unlockedIds.length,
      }).catch(() => localUidPrefs),
      syncUserProgress(user, {
        bestWave: derivedProgMetrics.bestWave,
        totalKills: derivedProgMetrics.totalKills,
        achievementsUnlocked: mergedAchievements.unlockedIds.length,
      }).catch(() => undefined),
    ]);

    await flushPendingRankingRuns(user).catch(() => undefined);

    const isAdmin = adminStatus.authorized;
    const achIds = mergedAchievements.unlockedIds;
    const finalMetrics =
      syncedProg?.metrics ||
      mergeProgressionMetricsSafe(remoteProgMetrics || { ...EMPTY_RACE_PROGRESS }, derivedProgMetrics);

    return {
      adminStatus,
      progression: syncedProg || {
        authenticated: true,
        eligible: true,
        isAdmin,
        metrics: finalMetrics,
        unlockedRaces: getUnlockedRaceIds(finalMetrics, isAdmin, achIds),
        unlockedClasses: getUnlockedClassIds(finalMetrics, isAdmin, achIds),
      },
      achievements: mergedAchievements,
      dungeonSave: mergedDungeon || createEmptyDungeonSave(),
      preferences: syncedPrefs,
    };
  })().finally(() => {
    if (hydrateInFlightByUid.get(user.uid) === task) {
      hydrateInFlightByUid.delete(user.uid);
    }
  });

  hydrateInFlightByUid.set(user.uid, task);
  return task;
}

