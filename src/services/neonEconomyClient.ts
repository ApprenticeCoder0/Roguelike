import type { User } from 'firebase/auth';
import type { InfiniteArenaId } from '../game/arenas';

export interface NeonHealthStatus {
  ok: boolean;
  dbConfigured: boolean;
  firebaseProjectConfigured: boolean;
  dbConnected: boolean;
  schemaReady?: boolean;
  seasonId?: string;
  weekKey?: string;
  error?: string;
}

export interface NeonWallet {
  uid: string;
  balance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  totalRunsRewarded: number;
  lastRewardedAt: string | null;
  updatedAt: string;
}

export interface NeonLedgerEntry {
  id: string;
  entryType: string;
  amount: number;
  balanceAfter: number;
  referenceId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface NeonCatalogItem {
  itemId: string;
  category: string;
  namePt: string;
  descriptionPt: string;
  rarity: string;
  priceShards: number;
  accentColor: string;
  visualKey: string;
  maxStack?: number;
  quantity?: number;
  owned: boolean;
  equipped: boolean;
}

export interface NeonInventoryItem {
  itemId: string;
  category: string;
  equipped: boolean;
  acquiredAt: string;
  namePt: string;
  rarity: string;
  accentColor: string;
  visualKey: string;
}

export interface NeonConsumableItem {
  itemId: string;
  quantity: number;
  updatedAt: string;
  namePt: string;
  descriptionPt: string;
  rarity: string;
  accentColor: string;
  visualKey: string;
  maxStack: number;
}

export interface NeonRankingEntry {
  rank: number;
  displayName: string;
  publicTag: string;
  subjectId: string;
  classId: string;
  bestWave: number;
  bestKills: number;
  bestDurationSeconds: number;
  bestDamageDealt: number;
  score: number;
  updatedAt: string;
}

const API_BASE = '/api/neon';

function createIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}-${rand}`;
}

async function getAuthHeader(user: User): Promise<Record<string, string>> {
  const idToken = await user.getIdToken();
  return { Authorization: `Bearer ${idToken}` };
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {}
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || json.ok === false) {
      return {
        ok: false,
        status: res.ok && json.code === 'NEON_NOT_CONFIGURED' ? 503 : res.status,
        error:
          typeof json.error === 'string'
            ? json.error
            : res.status === 404
            ? 'API econômica (/api/neon) disponível no site publicado na Netlify.'
            : `Erro HTTP ${res.status} ao comunicar com o servidor.`,
      };
    }
    return { ok: true, data: json as T };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Servidor econômico indisponível no momento.',
    };
  }
}

export function fetchNeonHealth() {
  return requestJson<NeonHealthStatus>('/health', { method: 'GET' });
}

export async function fetchNeonWallet(user: User) {
  const auth = await getAuthHeader(user);
  return requestJson<{ ok: true; wallet: NeonWallet; ledger: NeonLedgerEntry[] }>(
    '/wallet',
    { method: 'GET', headers: auth }
  );
}

export async function fetchNeonCatalog(user?: User | null) {
  const headers = user ? await getAuthHeader(user) : undefined;
  return requestJson<{ ok: true; items: NeonCatalogItem[] }>('/catalog', {
    method: 'GET',
    headers,
  });
}

export async function purchaseNeonCosmetic(
  user: User,
  itemId: string,
  idempotencyKey: string = createIdempotencyKey('buy')
) {
  const auth = await getAuthHeader(user);
  return requestJson<{
    ok: true;
    itemId: string;
    namePt: string;
    category: string;
    isConsumable?: boolean;
    quantity?: number;
    pricePaid: number;
    balance: number;
    idempotentReplay?: boolean;
  }>('/purchase', {
    method: 'POST',
    headers: {
      ...auth,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ itemId }),
  });
}

export async function fetchNeonInventory(user: User) {
  const auth = await getAuthHeader(user);
  return requestJson<{
    ok: true;
    items: NeonInventoryItem[];
    consumables: NeonConsumableItem[];
  }>('/inventory', { method: 'GET', headers: auth });
}

export async function setNeonCosmeticEquipped(
  user: User,
  itemId: string,
  equipped: boolean
) {
  const auth = await getAuthHeader(user);
  return requestJson<{
    ok: true;
    items: NeonInventoryItem[];
    consumables: NeonConsumableItem[];
  }>('/inventory', {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ itemId, equipped }),
  });
}

export async function consumeNeonItem(
  user: User,
  itemId: string,
  matchId?: string | null,
  idempotencyKey: string = createIdempotencyKey('use')
) {
  const auth = await getAuthHeader(user);
  return requestJson<{
    ok: true;
    itemId: string;
    namePt: string;
    remainingQuantity: number;
    matchId: string | null;
    idempotentReplay?: boolean;
  }>('/consume', {
    method: 'POST',
    headers: {
      ...auth,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      itemId,
      ...(matchId ? { matchId } : {}),
    }),
  });
}

export async function submitNeonMatchReward(
  user: User,
  payload: {
    matchId?: string;
    arenaId: InfiniteArenaId;
    subjectId: string;
    classId: string;
    waveReached: number;
    kills: number;
    bossesDefeated: number;
    durationSeconds: number;
    damageDealt: number;
    victory: boolean;
    displayName?: string;
  }
) {
  const auth = await getAuthHeader(user);
  const matchId = payload.matchId || createIdempotencyKey('run');
  return requestJson<{
    ok: true;
    duplicate: boolean;
    matchId: string;
    shardsAwarded: number;
    shardBonusPct?: number;
    balance: number;
    score?: number;
    seasonId: string;
    weekKey: string;
  }>('/match-reward', {
    method: 'POST',
    headers: {
      ...auth,
      'Idempotency-Key': matchId,
    },
    body: JSON.stringify({ ...payload, matchId }),
  });
}

export function fetchNeonRankings(params: {
  arenaId: InfiniteArenaId;
  scope?: 'all_time' | 'weekly' | 'season';
  limit?: number;
  weekKey?: string;
  seasonId?: string;
}) {
  const qs = new URLSearchParams();
  qs.set('arenaId', params.arenaId);
  if (params.scope) qs.set('scope', params.scope);
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.weekKey) qs.set('weekKey', params.weekKey);
  if (params.seasonId) qs.set('seasonId', params.seasonId);
  return requestJson<{
    ok: true;
    scope: string;
    arenaId: string;
    weekKey: string | null;
    seasonId: string | null;
    entries: NeonRankingEntry[];
  }>(`/rankings?${qs.toString()}`, { method: 'GET' });
}

export interface NeonMapMilestone {
  id: string;
  arenaId: InfiniteArenaId;
  arenaNamePt: string;
  targetWave: number;
  labelPt: string;
  shards: number;
  progressWave: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface NeonRewardsResponse {
  ok: true;
  claimableCount: number;
  weekly: {
    currentWeekKey: string;
    currentRank: number | null;
    estimatedShards: number;
    estimatedTierLabelPt: string | null;
    previousWeekKey: string;
    previousRank: number | null;
    previousShards: number;
    previousTierLabelPt: string | null;
    claimed: boolean;
    canClaim: boolean;
  };
  season: {
    currentSeasonId: string;
    currentEndsAt: string;
    currentRank: number | null;
    estimatedShards: number;
    estimatedTierLabelPt: string | null;
    previousSeasonId: string | null;
    previousRank: number | null;
    previousShards: number;
    previousTierLabelPt: string | null;
    claimed: boolean;
    canClaim: boolean;
  };
  milestones: NeonMapMilestone[];
}

export async function fetchNeonRewards(user: User) {
  const auth = await getAuthHeader(user);
  return requestJson<NeonRewardsResponse>('/rewards', {
    method: 'GET',
    headers: auth,
  });
}

export async function claimNeonReward(
  user: User,
  payload: { kind: 'weekly' | 'season' | 'milestone'; milestoneId?: string },
  idempotencyKey: string = createIdempotencyKey('claim')
) {
  const auth = await getAuthHeader(user);
  return requestJson<{
    ok: true;
    kind: string;
    milestoneId?: string;
    labelPt: string;
    shardsAwarded: number;
    balance: number;
    idempotentReplay?: boolean;
  }>('/rewards', {
    method: 'POST',
    headers: {
      ...auth,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
}
