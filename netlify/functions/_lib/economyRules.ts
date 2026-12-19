import crypto from 'node:crypto';

export const ALLOWED_ARENA_IDS = [
  'basalt_ruins',
  'molten_foundry',
  'fungal_grove',
  'chaos',
  'obsidian_citadel',
  'eclipse_cathedral',
  'abyssal_throne',
] as const;

export type ArenaId = (typeof ALLOWED_ARENA_IDS)[number];

export const ARENA_SHARD_MULTIPLIERS: Record<ArenaId, number> = {
  basalt_ruins: 1.0,
  molten_foundry: 1.08,
  fungal_grove: 1.18,
  chaos: 1.26,
  obsidian_citadel: 1.42,
  eclipse_cathedral: 1.62,
  abyssal_throne: 1.9,
};

const SEASON_DURATION_DAYS = 28;
const SEASON_ANCHOR_MS = Date.UTC(2026, 11, 1, 0, 0, 0); // 2026-12-01T00:00:00Z

export const MAX_SHARDS_PER_RUN = 1500;
export const SHARD_ELIXIR_BONUS_PCT = 35;
export const MIN_DURATION_SECONDS_FOR_REWARD = 15;
export const MAX_WAVE_PLAUSIBLE = 250;
export const MAX_DURATION_SECONDS_PLAUSIBLE = 6 * 60 * 60; // 6 hours
export const MIN_SECONDS_BETWEEN_CLAIMS = 10;

export function applyShardElixirBonus(baseShards: number, bonusPct: number): number {
  const safeBase = Math.max(0, Math.floor(baseShards));
  const safePct = Math.max(0, Math.min(100, Math.floor(bonusPct)));
  if (safePct === 0) return Math.min(MAX_SHARDS_PER_RUN, safeBase);
  return Math.min(MAX_SHARDS_PER_RUN, Math.floor(safeBase * (1 + safePct / 100)));
}

export function isValidArenaId(value: unknown): value is ArenaId {
  return typeof value === 'string' && (ALLOWED_ARENA_IDS as readonly string[]).includes(value);
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getSeasonInfo(nowMs: number = Date.now()): {
  seasonId: string;
  seasonNumber: number;
  startsAt: string;
  endsAt: string;
} {
  const durationMs = SEASON_DURATION_DAYS * 86400000;
  const elapsed = Math.max(0, nowMs - SEASON_ANCHOR_MS);
  const index = Math.floor(elapsed / durationMs);
  const seasonNumber = index + 1;
  const startMs = SEASON_ANCHOR_MS + index * durationMs;
  const endMs = startMs + durationMs;
  return {
    seasonId: `season-${seasonNumber}`,
    seasonNumber,
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
  };
}

export function getPreviousIsoWeekKey(date: Date = new Date()): string {
  const prev = new Date(date.getTime() - 7 * 86400000);
  return getIsoWeekKey(prev);
}

export function getPreviousSeasonInfo(nowMs: number = Date.now()): {
  seasonId: string;
  seasonNumber: number;
  startsAt: string;
  endsAt: string;
} | null {
  const current = getSeasonInfo(nowMs);
  if (current.seasonNumber <= 1) return null;
  const durationMs = SEASON_DURATION_DAYS * 86400000;
  const prevNumber = current.seasonNumber - 1;
  const prevIndex = prevNumber - 1;
  const startMs = SEASON_ANCHOR_MS + prevIndex * durationMs;
  const endMs = startMs + durationMs;
  return {
    seasonId: `season-${prevNumber}`,
    seasonNumber: prevNumber,
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
  };
}

export interface RankRewardTier {
  rankTier: string;
  labelPt: string;
  shards: number;
}

export function computeWeeklyRankReward(rank: number | null): RankRewardTier | null {
  if (rank === null || !Number.isFinite(rank) || rank < 1) return null;
  const r = Math.floor(rank);
  if (r === 1) return { rankTier: 'top_1', labelPt: '1º Lugar Semanal', shards: 500 };
  if (r === 2) return { rankTier: 'top_2', labelPt: '2º Lugar Semanal', shards: 350 };
  if (r === 3) return { rankTier: 'top_3', labelPt: '3º Lugar Semanal', shards: 250 };
  if (r <= 10) return { rankTier: 'top_10', labelPt: 'Top 10 Semanal', shards: 150 };
  if (r <= 50) return { rankTier: 'top_50', labelPt: 'Top 50 Semanal', shards: 75 };
  return { rankTier: 'participant', labelPt: 'Participação Semanal', shards: 30 };
}

export function computeSeasonRankReward(rank: number | null): RankRewardTier | null {
  if (rank === null || !Number.isFinite(rank) || rank < 1) return null;
  const r = Math.floor(rank);
  if (r === 1) return { rankTier: 'top_1', labelPt: 'Campeão da Temporada', shards: 1800 };
  if (r === 2) return { rankTier: 'top_2', labelPt: 'Vice-Campeão', shards: 1250 };
  if (r === 3) return { rankTier: 'top_3', labelPt: '3º Lugar da Temporada', shards: 900 };
  if (r <= 10) return { rankTier: 'top_10', labelPt: 'Top 10 da Temporada', shards: 550 };
  if (r <= 50) return { rankTier: 'top_50', labelPt: 'Top 50 da Temporada', shards: 250 };
  return { rankTier: 'participant', labelPt: 'Participação na Temporada', shards: 100 };
}

export const ARENA_NAMES_PT: Record<ArenaId, string> = {
  basalt_ruins: 'Ruínas de Basalto',
  molten_foundry: 'Forja Derretida',
  fungal_grove: 'Bosque Fúngico',
  chaos: 'Caos',
  obsidian_citadel: 'Cidadela de Obsidiana',
  eclipse_cathedral: 'Catedral do Eclipse',
  abyssal_throne: 'Trono Abissal',
};

export interface MapMilestoneDef {
  id: string;
  arenaId: ArenaId;
  arenaNamePt: string;
  targetWave: number;
  labelPt: string;
  shards: number;
  progressKey: string;
  claimKey: string;
}

const MILESTONE_TIERS: Array<{ wave: number; baseShards: number; suffixPt: string }> = [
  { wave: 10, baseShards: 60, suffixPt: 'Sobrevivente' },
  { wave: 25, baseShards: 140, suffixPt: 'Veterano' },
  { wave: 50, baseShards: 300, suffixPt: 'Lenda' },
];

export const MAP_MILESTONE_DEFS: MapMilestoneDef[] = ALLOWED_ARENA_IDS.flatMap((arenaId) => {
  const mult = ARENA_SHARD_MULTIPLIERS[arenaId];
  const arenaNamePt = ARENA_NAMES_PT[arenaId];
  return MILESTONE_TIERS.map((tier) => {
    const id = `${arenaId}_w${tier.wave}`;
    return {
      id,
      arenaId,
      arenaNamePt,
      targetWave: tier.wave,
      labelPt: `${arenaNamePt} · Onda ${tier.wave} (${tier.suffixPt})`,
      shards: Math.round(tier.baseShards * mult),
      progressKey: `best_wave_${arenaId}`,
      claimKey: `milestone_claim:${id}`,
    };
  });
});

export function findMapMilestoneById(id: string): MapMilestoneDef | null {
  return MAP_MILESTONE_DEFS.find((m) => m.id === id) || null;
}

export function sanitizeIdempotencyKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 8 || trimmed.length > 128) return null;
  if (!/^[a-zA-Z0-9._:-]+$/.test(trimmed)) return null;
  return trimmed;
}

export function sanitizeIdentifier(raw: unknown, fallback: string, maxLen = 48): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

export function sanitizePublicDisplayName(raw: unknown, fallback = 'Viajante'): string {
  if (typeof raw !== 'string') return fallback;
  const stripped = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length < 2) return fallback;
  return stripped.slice(0, 24);
}

export function derivePublicTag(uid: string): string {
  const hash = crypto.createHash('sha256').update(uid).digest('hex').slice(0, 6).toUpperCase();
  return `#${hash}`;
}

export interface MatchRewardInput {
  matchId: unknown;
  arenaId: unknown;
  subjectId: unknown;
  classId: unknown;
  waveReached: unknown;
  kills: unknown;
  bossesDefeated: unknown;
  durationSeconds: unknown;
  damageDealt: unknown;
  victory: unknown;
  displayName?: unknown;
}

export interface ValidatedMatchReward {
  matchId: string;
  arenaId: ArenaId;
  subjectId: string;
  classId: string;
  waveReached: number;
  kills: number;
  bossesDefeated: number;
  durationSeconds: number;
  damageDealt: number;
  victory: boolean;
  shardsAwarded: number;
  score: number;
  displayName: string;
}

function toSafeInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const floored = Math.floor(value);
  if (floored < min || floored > max) return null;
  return floored;
}

/**
 * Validates client-reported run stats against hard mathematical plausibility
 * bounds and computes the authoritative shard reward exclusively on the server.
 */
export function computeMatchRewardAndValidation(
  raw: MatchRewardInput
): { ok: true; data: ValidatedMatchReward } | { ok: false; error: string } {
  const matchId = sanitizeIdempotencyKey(raw.matchId);
  if (!matchId) {
    return { ok: false, error: 'matchId inválido ou ausente (use 8–128 caracteres alfanuméricos).' };
  }
  if (!isValidArenaId(raw.arenaId)) {
    return { ok: false, error: 'arenaId não reconhecido.' };
  }

  const waveReached = toSafeInt(raw.waveReached, 1, MAX_WAVE_PLAUSIBLE);
  const durationSeconds = toSafeInt(raw.durationSeconds, 0, MAX_DURATION_SECONDS_PLAUSIBLE);
  const kills = toSafeInt(raw.kills, 0, 250000);
  const bossesDefeated = toSafeInt(raw.bossesDefeated, 0, 200);
  const damageDealtRaw =
    typeof raw.damageDealt === 'number' && Number.isFinite(raw.damageDealt)
      ? Math.max(0, Math.min(1e12, Math.floor(raw.damageDealt)))
      : 0;

  if (waveReached === null || durationSeconds === null || kills === null || bossesDefeated === null) {
    return { ok: false, error: 'Estatísticas da partida fora dos limites permitidos.' };
  }

  // Plausibility checks against obvious forged payloads
  if (durationSeconds < MIN_DURATION_SECONDS_FOR_REWARD) {
    return {
      ok: false,
      error: `Partida muito curta para recompensa (mínimo ${MIN_DURATION_SECONDS_FOR_REWARD}s).`,
    };
  }
  const maxPlausibleWaveForTime = Math.max(2, Math.floor(durationSeconds / 8) + 2);
  if (waveReached > maxPlausibleWaveForTime) {
    return { ok: false, error: 'Onda incompatível com a duração informada.' };
  }
  const maxPlausibleKills = Math.max(100, Math.floor(durationSeconds * 35));
  if (kills > maxPlausibleKills) {
    return { ok: false, error: 'Abates incompatíveis com a duração informada.' };
  }
  const maxPlausibleBosses = Math.max(1, Math.floor(waveReached / 2) + 2);
  if (bossesDefeated > maxPlausibleBosses) {
    return { ok: false, error: 'Chefes derrotados incompatíveis com a onda alcançada.' };
  }

  const victory = raw.victory === true;
  const arenaMult = ARENA_SHARD_MULTIPLIERS[raw.arenaId];

  // Server-authoritative reward formula
  const baseFromWave = waveReached * 4;
  const baseFromKills = Math.floor(Math.min(kills, 20000) / 35);
  const baseFromBosses = bossesDefeated * 18;
  const baseFromTime = Math.floor(Math.min(durationSeconds, 3600) / 90) * 3;
  const victoryBonus = victory ? 35 : 0;

  const rawReward = (baseFromWave + baseFromKills + baseFromBosses + baseFromTime + victoryBonus) * arenaMult;
  const timeCap = Math.max(15, Math.ceil(durationSeconds / 60) * 90);
  const shardsAwarded = Math.max(
    1,
    Math.min(MAX_SHARDS_PER_RUN, timeCap, Math.floor(rawReward))
  );

  const score =
    waveReached * 10000 +
    Math.min(kills, 99999) +
    Math.floor(Math.min(durationSeconds, 36000) * 2) +
    bossesDefeated * 2500;

  return {
    ok: true,
    data: {
      matchId,
      arenaId: raw.arenaId,
      subjectId: sanitizeIdentifier(raw.subjectId, 'human', 36),
      classId: sanitizeIdentifier(raw.classId, 'wizard', 36),
      waveReached,
      kills,
      bossesDefeated,
      durationSeconds,
      damageDealt: damageDealtRaw,
      victory,
      shardsAwarded,
      score,
      displayName: sanitizePublicDisplayName(raw.displayName, 'Viajante'),
    },
  };
}
