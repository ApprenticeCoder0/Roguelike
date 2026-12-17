import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ClassId, SubjectId } from '../game/types.ts';

export interface RankingAuthClaims {
  uid?: string | null;
  email_verified?: boolean | null;
  name?: string | null;
  firebase?: {
    sign_in_provider?: string | null;
  } | null;
}

export type RankingSortField = 'monstersSlain' | 'totalDamageDealt' | 'bestWave';
export type FeaturedRunKey = RankingSortField | 'latest';

const VALID_CLASS_IDS = new Set<string>([
  'wizard',
  'pyromancer',
  'electromancer',
  'shaman',
  'lich',
  'sorcerer',
  'astronomer',
  'bishop',
  'summoner',
  'magma_mage',
  'elementalist',
  'chronomancer',
  'angel',
  'demigod',
  'artificer',
  'riftwalker',
  'sky',
  'dulahan',
  'hydromancer',
  'frostweaver',
  'tempest_caller',
  'inquisitor',
  'plague_doctor',
  'blood_mage',
  'spellblade',
  'gravity_lord',
  'astral_herald',
  'void_emperor',
  'god_of_guardians',
]);

const VALID_SUBJECT_IDS = new Set<string>([
  'human',
  'demon',
  'spirit',
  'elf',
  'jack_o_lantern',
  'scholar',
  'vampire',
  'golem',
  'seraph_vessel',
  'void_wraith',
  'frost_revenant',
  'clockwork_automaton',
  'draconian',
  'shadow_elf',
  'abyssal_oni',
  'starborn',
  'plague_bearer',
  'iron_valkyrie',
  'necrolord',
  'storm_titan',
  'flesh_weaver',
  'eclipse_fiend',
]);

export interface FeaturedMatchSpellSnapshot {
  id: string;
  level: number;
  infusions?: string[];
  totalDamageDealt?: number;
}

export interface FeaturedMatchItemSnapshot {
  id: string;
  namePt: string;
  level: number;
  rarity: string;
  kind?: string;
}

export interface FeaturedMatchPassiveSnapshot {
  id: string;
  level: number;
}

export interface FeaturedMatchSnapshot {
  mode: 'infinite' | 'dungeon';
  characterClass: ClassId;
  subject: SubjectId;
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
  activeSpells: FeaturedMatchSpellSnapshot[];
  fusedSpells: string[];
  items: FeaturedMatchItemSnapshot[];
  activePassives: FeaturedMatchPassiveSnapshot[];
  activeSkill?: {
    id: string;
    namePt: string;
    cooldown: number;
  };
  recordedAt: string;
}

export interface FeaturedRunsMap {
  monstersSlain?: FeaturedMatchSnapshot;
  totalDamageDealt?: FeaturedMatchSnapshot;
  bestWave?: FeaturedMatchSnapshot;
  latest?: FeaturedMatchSnapshot;
}

export interface StoredRankingRecord {
  uid: string;
  tag: string;
  displayName: string;
  monstersSlain: number;
  totalDamageDealt: number;
  bestWave: number;
  matchesCount: number;
  updatedAt: string;
  processedRunIds: string[];
  featuredRuns?: FeaturedRunsMap;
}

export interface PublicRankingEntry {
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

export interface PublicPlayerMatchProfile {
  tag: string;
  displayName: string;
  rank: number;
  totalPlayers: number;
  sortBy: RankingSortField;
  isSelf?: boolean;
  entry: PublicRankingEntry;
  featuredMatch: FeaturedMatchSnapshot | null;
  availableCategories: {
    key: FeaturedRunKey;
    match: FeaturedMatchSnapshot;
  }[];
}

export interface SignedRunSession {
  runId: string;
  issuedAt: number;
  signature: string;
}

export interface MatchBuildDetailsInput {
  characterClass?: string;
  subject?: string;
  bossesSlain?: number;
  highestHit?: number;
  levelReached?: number;
  chestsOpened?: number;
  deathWavesSurvived?: number;
  gameSpeed?: 1 | 2 | 3;
  activeSpells?: unknown[];
  fusedSpells?: unknown[];
  items?: unknown[];
  activePassives?: unknown[];
  activeSkill?: {
    id?: unknown;
    namePt?: unknown;
    cooldown?: unknown;
  };
}

export interface MatchSubmissionInput {
  runId: string;
  sessionToken: string;
  issuedAt: number;
  monstersSlain: number;
  totalDamageDealt: number;
  bestWave: number;
  durationSeconds: number;
  mode?: 'infinite' | 'dungeon';
  dungeonVictory?: boolean;
  matchDetails?: MatchBuildDetailsInput;
}

export interface RankingMutationResult {
  ok: boolean;
  statusCode: number;
  reason?: string;
  entry?: PublicRankingEntry;
  rank?: number;
}

function sanitizeShortLabel(raw: unknown, fallback: string, maxLen: number = 48): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/@/g, '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : min;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeFeaturedMatchSnapshot(
  input: MatchSubmissionInput,
  recordedAtIso: string
): FeaturedMatchSnapshot {
  const d = input.matchDetails || {};
  const rawClass = typeof d.characterClass === 'string' ? d.characterClass : 'wizard';
  const rawSubject = typeof d.subject === 'string' ? d.subject : 'human';
  const characterClass: ClassId = VALID_CLASS_IDS.has(rawClass)
    ? (rawClass as ClassId)
    : 'wizard';
  const subject: SubjectId = VALID_SUBJECT_IDS.has(rawSubject)
    ? (rawSubject as SubjectId)
    : 'human';

  const durationSeconds = Math.max(1, clampInt(input.durationSeconds, 1, 864000));
  const monstersSlain = Math.max(0, clampInt(input.monstersSlain, 0, 1_000_000));
  const totalDamageDealt = Math.max(0, clampInt(input.totalDamageDealt, 0, 50_000_000_000));
  const waveReached = Math.max(1, clampInt(input.bestWave, 1, 1000));
  const avgDps = Math.max(0, Math.min(50_000_000, Math.round(totalDamageDealt / Math.max(1, durationSeconds))));

  const activeSpells: FeaturedMatchSpellSnapshot[] = Array.isArray(d.activeSpells)
    ? d.activeSpells
        .slice(0, 12)
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s) => ({
          id: sanitizeShortLabel(s.id, 'energy_bolt', 36),
          level: clampInt(s.level, 1, 20),
          infusions: Array.isArray(s.infusions)
            ? s.infusions
                .slice(0, 4)
                .map((inf) => sanitizeShortLabel(inf, '', 32))
                .filter(Boolean)
            : undefined,
          totalDamageDealt:
            typeof s.totalDamageDealt === 'number'
              ? clampInt(s.totalDamageDealt, 0, 50_000_000_000)
              : undefined,
        }))
    : [];

  const fusedSpells: string[] = Array.isArray(d.fusedSpells)
    ? d.fusedSpells
        .slice(0, 12)
        .map((f) => sanitizeShortLabel(f, '', 36))
        .filter(Boolean)
    : [];

  const items: FeaturedMatchItemSnapshot[] = Array.isArray(d.items)
    ? d.items
        .slice(0, 24)
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => ({
          id: sanitizeShortLabel(it.id, 'unknown_item', 48),
          namePt: sanitizeShortLabel(it.namePt, 'Artefato', 48),
          level: clampInt(it.level, 1, 20),
          rarity: sanitizeShortLabel(it.rarity, 'common', 16),
          kind: it.kind ? sanitizeShortLabel(it.kind, 'artifact', 20) : undefined,
        }))
    : [];

  const activePassives: FeaturedMatchPassiveSnapshot[] = Array.isArray(d.activePassives)
    ? d.activePassives
        .slice(0, 12)
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => ({
          id: sanitizeShortLabel(p.id, 'intelligence', 36),
          level: clampInt(p.level, 1, 10),
        }))
    : [];

  const activeSkill =
    d.activeSkill && typeof d.activeSkill === 'object'
      ? {
          id: sanitizeShortLabel(d.activeSkill.id, 'skill', 36),
          namePt: sanitizeShortLabel(d.activeSkill.namePt, 'Habilidade Ativa', 48),
          cooldown: clampInt(d.activeSkill.cooldown, 1, 120),
        }
      : undefined;

  return {
    mode: input.mode === 'dungeon' ? 'dungeon' : 'infinite',
    characterClass,
    subject,
    waveReached,
    durationSeconds,
    monstersSlain,
    totalDamageDealt,
    avgDps,
    bossesSlain: clampInt(d.bossesSlain, 0, 2000),
    highestHit: clampInt(d.highestHit, 0, 5_000_000_000),
    levelReached: clampInt(d.levelReached ?? 1, 1, 2000),
    chestsOpened: clampInt(d.chestsOpened, 0, 5000),
    deathWavesSurvived: clampInt(d.deathWavesSurvived, 0, 1000),
    ...(d.gameSpeed === 1 || d.gameSpeed === 2 || d.gameSpeed === 3 ? { gameSpeed: d.gameSpeed } : {}),
    activeSpells,
    fusedSpells,
    items,
    activePassives,
    activeSkill,
    recordedAt: recordedAtIso,
  };
}

export function isEligibleRegisteredAccount(claims: RankingAuthClaims): {
  eligible: boolean;
  reason?: string;
} {
  const uid = typeof claims.uid === 'string' ? claims.uid.trim() : '';
  if (!uid) {
    return { eligible: false, reason: 'Conta não autenticada.' };
  }
  const provider = claims.firebase?.sign_in_provider || '';
  if (provider === 'anonymous') {
    return {
      eligible: false,
      reason: 'Contas de convidado ou anônimas não participam do Ranking Global.',
    };
  }
  if (claims.email_verified !== true) {
    return {
      eligible: false,
      reason: 'Apenas contas registradas e verificadas com Google participam do Ranking Global.',
    };
  }
  return { eligible: true };
}

export function derivePublicTag(uid: string): string {
  const digest = crypto.createHash('sha256').update(`abyss_tag:${uid}`).digest('hex');
  return `#${digest.slice(0, 4).toUpperCase()}`;
}

const RESERVED_SERVER_DISPLAY_TOKENS = new Set<string>([
  'admin',
  'adm',
  'administrador',
  'administrator',
  'gm',
  'gamemaster',
  'mod',
  'moderador',
  'moderator',
  'staff',
  'suporte',
  'support',
  'dev',
  'developer',
  'desenvolvedor',
  'sistema',
  'system',
  'oficial',
  'official',
  'owner',
  'dono',
  'fundador',
  'founder',
  'root',
  'bot',
  'servidor',
  'server',
]);

export function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Sobrevivente';
  // Strip email-like strings to ensure zero PII leaks into leaderboard
  const candidate = raw.includes('@') ? raw.split('@')[0] : raw;
  const cleaned = candidate
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 18);
  if (cleaned.length < 2) return 'Sobrevivente';
  const normalized = cleaned
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const tokens = normalized.split(/[\s_-]+/).filter(Boolean);
  if (
    tokens.some(
      (t) => RESERVED_SERVER_DISPLAY_TOKENS.has(t) || RESERVED_SERVER_DISPLAY_TOKENS.has(t.replace(/\d+$/g, ''))
    )
  ) {
    return 'Sobrevivente';
  }
  return cleaned;
}

export function validateMatchPlausibility(input: MatchSubmissionInput): {
  ok: boolean;
  reason?: string;
} {
  if (!input.runId || typeof input.runId !== 'string' || input.runId.length > 96) {
    return { ok: false, reason: 'Identificador de partida inválido.' };
  }
  const monstersSlain = Math.floor(Number(input.monstersSlain));
  const totalDamageDealt = Math.floor(Number(input.totalDamageDealt));
  const bestWave = Math.floor(Number(input.bestWave));
  const durationSeconds = Number(input.durationSeconds);

  if (
    !Number.isFinite(monstersSlain) ||
    !Number.isFinite(totalDamageDealt) ||
    !Number.isFinite(bestWave) ||
    !Number.isFinite(durationSeconds)
  ) {
    return { ok: false, reason: 'Métricas numéricas inválidas.' };
  }
  if (monstersSlain < 0 || totalDamageDealt < 0 || bestWave < 1 || durationSeconds < 1) {
    return { ok: false, reason: 'Métricas fora dos limites mínimos.' };
  }
  if (bestWave > 1000 || monstersSlain > 1_000_000 || totalDamageDealt > 50_000_000_000) {
    return { ok: false, reason: 'Valores de partida excedem os limites plausíveis do jogo.' };
  }
  const effectiveDur = Math.max(10, durationSeconds);
  const maxKillsPerSec = bestWave >= 25 ? 80 : 45;
  if (monstersSlain > effectiveDur * maxKillsPerSec + 120) {
    return { ok: false, reason: 'Taxa de abates incompatível com a duração da partida.' };
  }
  const maxAvgDps =
    bestWave >= 40
      ? 15_000_000
      : bestWave >= 25
      ? 4_000_000
      : bestWave >= 15
      ? 1_200_000
      : 250_000;
  if (totalDamageDealt > effectiveDur * maxAvgDps + 150_000) {
    return { ok: false, reason: 'Dano total incompatível com os limites balanceados do jogo.' };
  }
  if (
    input.mode !== 'dungeon' &&
    bestWave >= 6 &&
    durationSeconds < (bestWave - 1) * 15
  ) {
    return {
      ok: false,
      reason: 'Onda alcançada incompatível com a duração da partida.',
    };
  }
  return { ok: true };
}

export class GlobalRankingManager {
  private records = new Map<string, StoredRankingRecord>();
  private storePath: string | null;
  private hmacSecret: string;

  constructor(options?: { storePath?: string | null; hmacSecret?: string }) {
    this.storePath =
      options?.storePath === undefined
        ? path.resolve(process.cwd(), '.data', 'ranking-store.json')
        : options.storePath;
    this.hmacSecret =
      options?.hmacSecret ||
      process.env.RANKING_HMAC_SECRET ||
      crypto
        .createHash('sha256')
        .update(`abyss_ranking_secret_${process.cwd()}`)
        .digest('hex');

    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!this.storePath) return;
    try {
      if (!fs.existsSync(this.storePath)) return;
      const raw = fs.readFileSync(this.storePath, 'utf8');
      const parsed = JSON.parse(raw) as StoredRankingRecord[];
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          if (row && typeof row.uid === 'string' && row.uid.length > 0) {
            this.records.set(row.uid, {
              uid: row.uid,
              tag: row.tag || derivePublicTag(row.uid),
              displayName: sanitizeDisplayName(row.displayName),
              monstersSlain: Math.max(0, Math.floor(Number(row.monstersSlain) || 0)),
              totalDamageDealt: Math.max(0, Math.floor(Number(row.totalDamageDealt) || 0)),
              bestWave: Math.max(0, Math.floor(Number(row.bestWave) || 0)),
              matchesCount: Math.max(0, Math.floor(Number(row.matchesCount) || 0)),
              updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : new Date().toISOString(),
              processedRunIds: Array.isArray(row.processedRunIds)
                ? row.processedRunIds.slice(-50)
                : [],
              featuredRuns: row.featuredRuns && typeof row.featuredRuns === 'object' ? row.featuredRuns : undefined,
            });
          }
        }
      }
    } catch {
      // Ignore corrupt store file and start clean
    }
  }

  private saveToDisk(): void {
    if (!this.storePath) return;
    try {
      const dir = path.dirname(this.storePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = JSON.stringify(Array.from(this.records.values()), null, 2);
      const tmpPath = `${this.storePath}.tmp`;
      fs.writeFileSync(tmpPath, data, 'utf8');
      fs.renameSync(tmpPath, this.storePath);
    } catch {
      // Non-fatal persistence warning
    }
  }

  public createSignedSession(uid: string): SignedRunSession {
    const runId = `run_${crypto.randomBytes(10).toString('hex')}`;
    const issuedAt = Date.now();
    const signature = this.signSession(uid, runId, issuedAt);
    return { runId, issuedAt, signature };
  }

  private signSession(uid: string, runId: string, issuedAt: number): string {
    return crypto
      .createHmac('sha256', this.hmacSecret)
      .update(`${uid}:${runId}:${issuedAt}`)
      .digest('hex');
  }

  public verifySignedSession(uid: string, runId: string, issuedAt: number, signature: string): boolean {
    if (!uid || !runId || !signature || !Number.isFinite(issuedAt)) return false;
    // Sessions expire after 6 hours
    if (Math.abs(Date.now() - issuedAt) > 6 * 60 * 60 * 1000) return false;
    const expected = this.signSession(uid, runId, issuedAt);
    try {
      const a = Buffer.from(signature, 'hex');
      const b = Buffer.from(expected, 'hex');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  }

  public submitMatch(
    claims: RankingAuthClaims,
    input: MatchSubmissionInput,
    customDisplayName?: string
  ): RankingMutationResult {
    const eligibility = isEligibleRegisteredAccount(claims);
    if (!eligibility.eligible) {
      return { ok: false, statusCode: 403, reason: eligibility.reason };
    }

    const uid = claims.uid!.trim();
    if (!this.verifySignedSession(uid, input.runId, input.issuedAt, input.sessionToken)) {
      return { ok: false, statusCode: 403, reason: 'Sessão de partida inválida ou expirada.' };
    }

    const plausibility = validateMatchPlausibility(input);
    if (!plausibility.ok) {
      return { ok: false, statusCode: 400, reason: plausibility.reason };
    }

    const existing = this.records.get(uid);
    if (existing && existing.processedRunIds.includes(input.runId)) {
      return { ok: false, statusCode: 409, reason: 'Partida já registrada no Ranking.' };
    }

    const monstersAdd = Math.max(0, Math.floor(input.monstersSlain));
    const damageAdd = Math.max(0, Math.floor(input.totalDamageDealt));
    const waveReached = Math.max(1, Math.floor(input.bestWave));
    const nowIso = new Date().toISOString();

    const snapshot = sanitizeFeaturedMatchSnapshot(input, nowIso);
    const prevFeatured: FeaturedRunsMap = existing?.featuredRuns || {};
    const nextFeatured: FeaturedRunsMap = {
      latest: snapshot,
      monstersSlain:
        !prevFeatured.monstersSlain || monstersAdd >= prevFeatured.monstersSlain.monstersSlain
          ? snapshot
          : prevFeatured.monstersSlain,
      totalDamageDealt:
        !prevFeatured.totalDamageDealt || damageAdd >= prevFeatured.totalDamageDealt.totalDamageDealt
          ? snapshot
          : prevFeatured.totalDamageDealt,
      bestWave:
        !prevFeatured.bestWave ||
        waveReached > prevFeatured.bestWave.waveReached ||
        (waveReached === prevFeatured.bestWave.waveReached &&
          damageAdd >= prevFeatured.bestWave.totalDamageDealt)
          ? snapshot
          : prevFeatured.bestWave,
    };

    const nextRecord: StoredRankingRecord = existing
      ? {
          ...existing,
          displayName: customDisplayName
            ? sanitizeDisplayName(customDisplayName)
            : existing.displayName,
          monstersSlain: existing.monstersSlain + monstersAdd,
          totalDamageDealt: existing.totalDamageDealt + damageAdd,
          bestWave: Math.max(existing.bestWave, waveReached),
          matchesCount: existing.matchesCount + 1,
          updatedAt: nowIso,
          processedRunIds: [...existing.processedRunIds.slice(-49), input.runId],
          featuredRuns: nextFeatured,
        }
      : {
          uid,
          tag: derivePublicTag(uid),
          displayName: sanitizeDisplayName(customDisplayName ?? claims.name),
          monstersSlain: monstersAdd,
          totalDamageDealt: damageAdd,
          bestWave: waveReached,
          matchesCount: 1,
          updatedAt: nowIso,
          processedRunIds: [input.runId],
          featuredRuns: nextFeatured,
        };

    this.records.set(uid, nextRecord);
    this.saveToDisk();

    const summary = this.getCallerSummary(uid);
    return {
      ok: true,
      statusCode: 200,
      entry: summary?.entry || undefined,
      rank: summary?.rank || undefined,
    };
  }

  private sortRecords(sortBy: RankingSortField): StoredRankingRecord[] {
    const list = Array.from(this.records.values());
    list.sort((a, b) => {
      if (sortBy === 'totalDamageDealt') {
        return (
          b.totalDamageDealt - a.totalDamageDealt ||
          b.monstersSlain - a.monstersSlain ||
          b.bestWave - a.bestWave
        );
      }
      if (sortBy === 'bestWave') {
        return (
          b.bestWave - a.bestWave ||
          b.monstersSlain - a.monstersSlain ||
          b.totalDamageDealt - a.totalDamageDealt
        );
      }
      return (
        b.monstersSlain - a.monstersSlain ||
        b.totalDamageDealt - a.totalDamageDealt ||
        b.bestWave - a.bestWave
      );
    });
    return list;
  }

  public getPublicLeaderboard(
    limit: number = 50,
    sortBy: RankingSortField = 'monstersSlain',
    viewerUid?: string | null
  ): PublicRankingEntry[] {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const sorted = this.sortRecords(sortBy);
    return sorted.slice(0, safeLimit).map((rec, idx) => ({
      rank: idx + 1,
      tag: rec.tag,
      displayName: rec.displayName,
      monstersSlain: rec.monstersSlain,
      totalDamageDealt: rec.totalDamageDealt,
      bestWave: rec.bestWave,
      matchesCount: rec.matchesCount,
      updatedAt: rec.updatedAt,
      hasMatchDetails: Boolean(
        rec.featuredRuns &&
          (rec.featuredRuns[sortBy] || rec.featuredRuns.latest)
      ),
      ...(viewerUid && rec.uid === viewerUid ? { isSelf: true } : {}),
    }));
  }

  public getCallerSummary(
    uid: string,
    sortBy: RankingSortField = 'monstersSlain'
  ): { rank: number | null; totalPlayers: number; entry: PublicRankingEntry | null } {
    const sorted = this.sortRecords(sortBy);
    const idx = sorted.findIndex((r) => r.uid === uid);
    if (idx < 0) {
      return { rank: null, totalPlayers: sorted.length, entry: null };
    }
    const rec = sorted[idx];
    return {
      rank: idx + 1,
      totalPlayers: sorted.length,
      entry: {
        rank: idx + 1,
        tag: rec.tag,
        displayName: rec.displayName,
        monstersSlain: rec.monstersSlain,
        totalDamageDealt: rec.totalDamageDealt,
        bestWave: rec.bestWave,
        matchesCount: rec.matchesCount,
        updatedAt: rec.updatedAt,
        hasMatchDetails: Boolean(
          rec.featuredRuns &&
            (rec.featuredRuns[sortBy] || rec.featuredRuns.latest)
        ),
        isSelf: true,
      },
    };
  }

  public getPublicPlayerDetails(
    rawTag: string,
    sortBy: RankingSortField = 'monstersSlain',
    viewerUid?: string | null
  ): PublicPlayerMatchProfile | null {
    const cleanTag = rawTag.startsWith('#') ? rawTag.toUpperCase() : `#${rawTag.toUpperCase()}`;
    const sorted = this.sortRecords(sortBy);
    const idx = sorted.findIndex((r) => r.tag.toUpperCase() === cleanTag);
    if (idx < 0) return null;

    const rec = sorted[idx];
    const featured = rec.featuredRuns || {};
    const featuredMatch =
      featured[sortBy] ||
      featured.bestWave ||
      featured.totalDamageDealt ||
      featured.monstersSlain ||
      featured.latest ||
      null;

    const categoryKeys: FeaturedRunKey[] = ['monstersSlain', 'totalDamageDealt', 'bestWave', 'latest'];
    const availableCategories = categoryKeys
      .filter((key): key is FeaturedRunKey => Boolean(featured[key]))
      .map((key) => ({
        key,
        match: featured[key]!,
      }));

    const isSelf = Boolean(viewerUid && rec.uid === viewerUid);

    return {
      tag: rec.tag,
      displayName: rec.displayName,
      rank: idx + 1,
      totalPlayers: sorted.length,
      sortBy,
      ...(isSelf ? { isSelf: true } : {}),
      entry: {
        rank: idx + 1,
        tag: rec.tag,
        displayName: rec.displayName,
        monstersSlain: rec.monstersSlain,
        totalDamageDealt: rec.totalDamageDealt,
        bestWave: rec.bestWave,
        matchesCount: rec.matchesCount,
        updatedAt: rec.updatedAt,
        hasMatchDetails: Boolean(featuredMatch),
        ...(isSelf ? { isSelf: true } : {}),
      },
      featuredMatch,
      availableCategories,
    };
  }
}
