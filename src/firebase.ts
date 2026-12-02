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
export async function checkServerAdminStatus(
  user: User | null,
  forceRefreshToken: boolean = false
): Promise<AdminAuthorizationStatus> {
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
    const idToken = await user.getIdToken(forceRefreshToken);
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

export async function authorizeMatchStart(
  user: User | null,
  params: {
    subjectId: import('./game/types').SubjectId;
    classId: import('./game/types').ClassId;
    mode?: 'infinite' | 'dungeon';
  }
): Promise<{ ok: boolean; isAdmin: boolean; reason?: string }> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (user && !user.isAnonymous) {
      headers.Authorization = `Bearer ${await user.getIdToken()}`;
    }
    const res = await fetch('/api/match/authorize', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      authorized?: boolean;
      isAdmin?: boolean;
      reason?: string;
    };
    return {
      ok: Boolean(res.ok && data.authorized),
      isAdmin: Boolean(data.isAdmin),
      reason: data.reason,
    };
  } catch {
    return { ok: true, isAdmin: false };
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
  metrics: import('./game/raceProgression').RaceProgressSnapshot;
  unlockedRaces: import('./game/types').SubjectId[];
  unlockedClasses?: import('./game/types').ClassId[];
  newlyUnlocked?: import('./game/types').SubjectId[];
  newlyUnlockedClasses?: import('./game/types').ClassId[];
}

export interface RankingSessionDto {
  runId: string;
  issuedAt: number;
  signature: string;
}

export async function fetchServerStatus(): Promise<ServerStatusDto> {
  try {
    const res = await fetch('/api/server/status');
    if (!res.ok) {
      return {
        updating: false,
        message: 'Servidor operacional.',
        updatedAt: new Date().toISOString(),
        updatedBy: null,
      };
    }
    return (await res.json()) as ServerStatusDto;
  } catch {
    return {
      updating: false,
      message: 'Servidor operacional.',
      updatedAt: new Date().toISOString(),
      updatedBy: null,
    };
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
  try {
    const idToken = await user.getIdToken(true);
    const res = await fetch('/api/admin/server-status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ updating, message }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      status?: ServerStatusDto;
      reason?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      status: data.status,
      reason: data.reason,
    };
  } catch {
    return { ok: false, reason: 'Erro de comunicação ao atualizar status do servidor.' };
  }
}

export async function createRankingSession(
  user: User | null
): Promise<RankingSessionDto | null> {
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/ranking/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<RankingSessionDto> & { ok?: boolean };
    if (!data.ok || !data.runId || !data.signature || !data.issuedAt) return null;
    return {
      runId: data.runId,
      issuedAt: data.issuedAt,
      signature: data.signature,
    };
  } catch {
    return null;
  }
}

export async function submitRankingRun(
  user: User | null,
  payload: {
    runId: string;
    sessionToken: string;
    issuedAt: number;
    monstersSlain: number;
    totalDamageDealt: number;
    bestWave: number;
    durationSeconds: number;
    mode?: 'infinite' | 'dungeon';
    matchDetails?: {
      characterClass: string;
      subject: string;
      bossesSlain?: number;
      highestHit?: number;
      levelReached?: number;
      chestsOpened?: number;
      deathWavesSurvived?: number;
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
): Promise<{
  ok: boolean;
  entry?: RankingEntryDto;
  rank?: number;
  progression?: ServerProgressionDto;
  reason?: string;
}> {
  if (!user || user.isAnonymous || !user.emailVerified) {
    return { ok: false, reason: 'Conta registrada e verificada necessária.' };
  }
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/ranking/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        ...payload,
        displayName: user.displayName || undefined,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      entry?: RankingEntryDto;
      rank?: number;
      progression?: ServerProgressionDto;
      reason?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      entry: data.entry,
      rank: data.rank,
      progression: data.progression,
      reason: data.reason,
    };
  } catch {
    return { ok: false, reason: 'Falha ao enviar partida ao Ranking Global.' };
  }
}

export async function syncPublicLeaderboardEntry(
  user: User,
  entry: RankingEntryDto
): Promise<void> {
  if (!user || user.isAnonymous || !user.emailVerified) return;
  try {
    await setDoc(
      doc(db, 'leaderboard', user.uid),
      {
        uid: user.uid,
        tag: entry.tag,
        displayName: entry.displayName,
        monstersSlain: entry.monstersSlain,
        totalDamageDealt: entry.totalDamageDealt,
        bestWave: entry.bestWave,
        matchesCount: entry.matchesCount,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-fatal client mirror failure (authoritative ranking stays on server store)
  }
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
}> {
  const headers: Record<string, string> = {};
  if (user) {
    try {
      headers.Authorization = `Bearer ${await user.getIdToken()}`;
    } catch {
      // Ignore unauthenticated token fetch
    }
  }

  try {
    const [boardRes, meRes] = await Promise.all([
      fetch(`/api/ranking/leaderboard?sortBy=${encodeURIComponent(sortBy)}&limit=50`, { headers }),
      user
        ? fetch(`/api/ranking/me?sortBy=${encodeURIComponent(sortBy)}`, { headers })
        : Promise.resolve(null),
    ]);

    const boardData = boardRes.ok
      ? ((await boardRes.json()) as { entries?: RankingEntryDto[]; totalPlayers?: number })
      : { entries: [], totalPlayers: 0 };

    let me: {
      eligible: boolean;
      reason?: string;
      rank: number | null;
      entry: RankingEntryDto | null;
    } | null = null;

    if (meRes && meRes.ok) {
      const meJson = (await meRes.json()) as {
        eligible?: boolean;
        reason?: string;
        rank?: number | null;
        entry?: RankingEntryDto | null;
      };
      me = {
        eligible: Boolean(meJson.eligible),
        reason: meJson.reason,
        rank: meJson.rank ?? null,
        entry: meJson.entry ?? null,
      };
    }

    return {
      entries: Array.isArray(boardData.entries) ? boardData.entries : [],
      totalPlayers: typeof boardData.totalPlayers === 'number' ? boardData.totalPlayers : 0,
      me,
    };
  } catch {
    return { entries: [], totalPlayers: 0, me: null };
  }
}

export async function fetchPlayerMatchDetails(
  tag: string,
  sortBy: RankingSortField,
  user: User | null
): Promise<PublicPlayerMatchProfileDto | null> {
  const cleanTag = tag.replace(/^#/, '').trim();
  if (!cleanTag) return null;

  const headers: Record<string, string> = {};
  if (user) {
    try {
      headers.Authorization = `Bearer ${await user.getIdToken()}`;
    } catch {
      // Optional caller auth
    }
  }

  try {
    const res = await fetch(
      `/api/ranking/player/${encodeURIComponent(cleanTag)}?sortBy=${encodeURIComponent(sortBy)}`,
      { headers }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; profile?: PublicPlayerMatchProfileDto };
    return data.ok && data.profile ? data.profile : null;
  } catch {
    return null;
  }
}

export async function fetchMyRaceProgression(
  user: User | null
): Promise<ServerProgressionDto | null> {
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/progression/me', {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<ServerProgressionDto> & { ok?: boolean };
    if (!data.ok || !data.metrics || !Array.isArray(data.unlockedRaces)) return null;
    return {
      authenticated: Boolean(data.authenticated),
      eligible: data.eligible,
      isAdmin: Boolean(data.isAdmin),
      metrics: data.metrics,
      unlockedRaces: data.unlockedRaces,
      unlockedClasses: Array.isArray(data.unlockedClasses) ? data.unlockedClasses : undefined,
      newlyUnlocked: data.newlyUnlocked,
      newlyUnlockedClasses: data.newlyUnlockedClasses,
    };
  } catch {
    return null;
  }
}

export async function syncMyRaceProgression(
  user: User | null,
  metrics: Partial<import('./game/raceProgression').RaceProgressSnapshot>
): Promise<ServerProgressionDto | null> {
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/progression/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ metrics }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<ServerProgressionDto> & { ok?: boolean };
    if (!data.ok || !data.metrics || !Array.isArray(data.unlockedRaces)) return null;
    return {
      authenticated: Boolean(data.authenticated),
      eligible: data.eligible,
      isAdmin: Boolean(data.isAdmin),
      metrics: data.metrics,
      unlockedRaces: data.unlockedRaces,
      unlockedClasses: Array.isArray(data.unlockedClasses) ? data.unlockedClasses : undefined,
      newlyUnlocked: data.newlyUnlocked,
      newlyUnlockedClasses: data.newlyUnlockedClasses,
    };
  } catch {
    return null;
  }
}
