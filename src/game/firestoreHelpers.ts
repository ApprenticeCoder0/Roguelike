import type { ClassId, GameSpeed, SubjectId } from './types';
import {
  EMPTY_RACE_PROGRESS,
  getUnlockedClassIds,
  getUnlockedRaceIds,
  mergeRaceProgressMax,
  sanitizeRaceProgressSnapshot,
  type RaceProgressSnapshot,
} from './raceProgression';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_METRIC_KEYS,
  reconcileAchievementsState,
  type AchievementMetric,
  type PersistentAchievementsState,
} from './achievements';
import {
  mergeDungeonSaves,
} from './dungeon/save';
import type { DungeonPermanentSave } from './dungeon/types';

export const BOOTSTRAP_ADMIN_EMAIL = 'tuliofelix1234@gmail.com';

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

export type FeaturedCategoryKeyClient = 'monstersSlain' | 'totalDamageDealt' | 'bestWave' | 'latest';

export interface ClientMatchSpellPayload {
  id: string;
  level: number;
  infusions?: string[];
  totalDamageDealt?: number;
}

export interface ClientMatchItemPayload {
  id: string;
  namePt: string;
  level: number;
  rarity: string;
  kind?: string;
}

export interface ClientMatchPassivePayload {
  id: string;
  level: number;
}

export interface ClientRunSubmissionInput {
  runId: string;
  monstersSlain: number;
  totalDamageDealt: number;
  bestWave: number;
  durationSeconds: number;
  mode?: 'infinite' | 'dungeon';
  matchDetails?: {
    characterClass?: string;
    subject?: string;
    bossesSlain?: number;
    highestHit?: number;
    levelReached?: number;
    chestsOpened?: number;
    deathWavesSurvived?: number;
    achievementsUnlocked?: number;
    gameSpeed?: GameSpeed;
    activeSpells?: ClientMatchSpellPayload[];
    fusedSpells?: string[];
    items?: ClientMatchItemPayload[];
    activePassives?: ClientMatchPassivePayload[];
    activeSkill?: {
      id: string;
      namePt: string;
      cooldown: number;
    };
  };
}

export interface SanitizedFeaturedRunData {
  uid: string;
  category: FeaturedCategoryKeyClient;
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
  gameSpeed?: GameSpeed;
  activeSpells: ClientMatchSpellPayload[];
  fusedSpells: string[];
  items: ClientMatchItemPayload[];
  activePassives: ClientMatchPassivePayload[];
  activeSkill?: {
    id: string;
    namePt: string;
    cooldown: number;
  };
}

export async function derivePublicTagClient(uid: string): Promise<string> {
  const input = new TextEncoder().encode(`abyss_tag:${uid}`);
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const hashBuffer = await subtle.digest('SHA-256', input);
    const bytes = new Uint8Array(hashBuffer);
    const hex = Array.from(bytes.slice(0, 2))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    return `#${hex}`;
  }
  // Fallback FNV-1a if SubtleCrypto is unavailable in a test runtime
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input[i];
    h = Math.imul(h, 0x01000193);
  }
  return `#${(h >>> 0).toString(16).padStart(8, '0').slice(0, 4).toUpperCase()}`;
}

const RESERVED_DISPLAY_TOKENS = new Set<string>([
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

const RESERVED_DISPLAY_PHRASES = [
  'administrador',
  'administrator',
  'gamemaster',
  'moderador',
  'moderator',
  'deusdosguardioes',
  'godofguardians',
  'abyssofmagics',
  'suporteoficial',
];

function normalizeDisplayNameCheck(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function hasReservedDisplayName(raw: string): boolean {
  const normalized = normalizeDisplayNameCheck(raw).trim();
  if (!normalized) return false;
  const tokens = normalized.split(/[\s_-]+/).filter(Boolean);
  for (const token of tokens) {
    const strippedDigits = token.replace(/\d+$/g, '');
    if (RESERVED_DISPLAY_TOKENS.has(token) || RESERVED_DISPLAY_TOKENS.has(strippedDigits)) {
      return true;
    }
  }
  const compact = normalized.replace(/[^a-z0-9]/g, '');
  return RESERVED_DISPLAY_PHRASES.some((phrase) => compact.includes(phrase));
}

export function validatePlayerDisplayNameInput(raw: unknown): {
  ok: boolean;
  normalized: string;
  reason?: string;
} {
  if (typeof raw !== 'string') {
    return { ok: false, normalized: '', reason: 'Informe um Nome de Jogador válido.' };
  }
  if (raw.includes('@')) {
    return {
      ok: false,
      normalized: '',
      reason: 'E-mails e o símbolo "@" não são permitidos no Nome de Jogador.',
    };
  }
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (collapsed.length < 2) {
    return {
      ok: false,
      normalized: '',
      reason: 'O Nome de Jogador deve ter pelo menos 2 caracteres.',
    };
  }
  if (collapsed.length > 18) {
    return {
      ok: false,
      normalized: '',
      reason: 'O Nome de Jogador pode ter no máximo 18 caracteres.',
    };
  }
  if (!/^[\p{L}\p{N}_\- ]+$/u.test(collapsed)) {
    return {
      ok: false,
      normalized: '',
      reason: 'Use apenas letras, números, espaços, hífen (-) ou sublinhado (_).',
    };
  }
  if (hasReservedDisplayName(collapsed)) {
    return {
      ok: false,
      normalized: '',
      reason: 'Este nome contém termos reservados da moderação ou do sistema.',
    };
  }
  return { ok: true, normalized: collapsed };
}

export function sanitizeDisplayNameClient(raw: unknown): string {
  if (typeof raw !== 'string') return 'Sobrevivente';
  const candidate = raw.includes('@') ? raw.split('@')[0] : raw;
  const cleaned = candidate
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 18);
  if (cleaned.length < 2 || hasReservedDisplayName(cleaned)) {
    return 'Sobrevivente';
  }
  return cleaned;
}

export function sanitizeShortLabelClient(raw: unknown, fallback: string, maxLen: number = 48): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/@/g, '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function clampIntClient(val: unknown, min: number, max: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : min;
  return Math.max(min, Math.min(max, n));
}

export function isPlausibleInfiniteWaveDurationClient(wave: number, survivalSeconds: number): boolean {
  if (!Number.isFinite(wave) || !Number.isFinite(survivalSeconds)) return false;
  if (wave < 10) return true;
  if (survivalSeconds <= 0) return false;
  return survivalSeconds >= (wave - 1) * 18;
}

export function validateClientMatchPlausibility(input: ClientRunSubmissionInput): {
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
  if (input.mode !== 'dungeon' && bestWave >= 6 && durationSeconds < (bestWave - 1) * 15) {
    return { ok: false, reason: 'Onda alcançada incompatível com a duração da partida.' };
  }
  return { ok: true };
}

export function sanitizeFeaturedRunPayload(
  uid: string,
  category: FeaturedCategoryKeyClient,
  input: ClientRunSubmissionInput
): SanitizedFeaturedRunData {
  const d = input.matchDetails || {};
  const rawClass = typeof d.characterClass === 'string' ? d.characterClass : 'wizard';
  const rawSubject = typeof d.subject === 'string' ? d.subject : 'human';
  const characterClass: ClassId = VALID_CLASS_IDS.has(rawClass) ? (rawClass as ClassId) : 'wizard';
  const subject: SubjectId = VALID_SUBJECT_IDS.has(rawSubject) ? (rawSubject as SubjectId) : 'human';

  const durationSeconds = Math.max(1, clampIntClient(input.durationSeconds, 1, 864000));
  const monstersSlain = Math.max(0, clampIntClient(input.monstersSlain, 0, 1_000_000));
  const totalDamageDealt = Math.max(0, clampIntClient(input.totalDamageDealt, 0, 50_000_000_000));
  const waveReached = Math.max(1, clampIntClient(input.bestWave, 1, 1000));
  const avgDps = Math.max(0, Math.min(50_000_000, Math.round(totalDamageDealt / Math.max(1, durationSeconds))));

  const activeSpells: ClientMatchSpellPayload[] = Array.isArray(d.activeSpells)
    ? d.activeSpells
        .slice(0, 12)
        .filter((s): s is ClientMatchSpellPayload => Boolean(s && typeof s === 'object'))
        .map((s) => {
          const item: ClientMatchSpellPayload = {
            id: sanitizeShortLabelClient(s.id, 'energy_bolt', 36),
            level: clampIntClient(s.level, 1, 20),
          };
          if (Array.isArray(s.infusions) && s.infusions.length > 0) {
            item.infusions = s.infusions
              .slice(0, 4)
              .map((inf) => sanitizeShortLabelClient(inf, '', 32))
              .filter(Boolean);
          }
          if (typeof s.totalDamageDealt === 'number' && Number.isFinite(s.totalDamageDealt)) {
            item.totalDamageDealt = clampIntClient(s.totalDamageDealt, 0, 50_000_000_000);
          }
          return item;
        })
    : [];

  const fusedSpells: string[] = Array.isArray(d.fusedSpells)
    ? d.fusedSpells
        .slice(0, 12)
        .map((f) => sanitizeShortLabelClient(f, '', 36))
        .filter(Boolean)
    : [];

  const items: ClientMatchItemPayload[] = Array.isArray(d.items)
    ? d.items
        .slice(0, 24)
        .filter((it): it is ClientMatchItemPayload => Boolean(it && typeof it === 'object'))
        .map((it) => {
          const entry: ClientMatchItemPayload = {
            id: sanitizeShortLabelClient(it.id, 'unknown_item', 48),
            namePt: sanitizeShortLabelClient(it.namePt, 'Artefato', 48),
            level: clampIntClient(it.level, 1, 20),
            rarity: sanitizeShortLabelClient(it.rarity, 'common', 16),
          };
          if (it.kind) {
            entry.kind = sanitizeShortLabelClient(it.kind, 'artifact', 20);
          }
          return entry;
        })
    : [];

  const activePassives: ClientMatchPassivePayload[] = Array.isArray(d.activePassives)
    ? d.activePassives
        .slice(0, 12)
        .filter((p): p is ClientMatchPassivePayload => Boolean(p && typeof p === 'object'))
        .map((p) => ({
          id: sanitizeShortLabelClient(p.id, 'intelligence', 36),
          level: clampIntClient(p.level, 1, 10),
        }))
    : [];

  const base: SanitizedFeaturedRunData = {
    uid,
    category,
    mode: input.mode === 'dungeon' ? 'dungeon' : 'infinite',
    characterClass,
    subject,
    waveReached,
    durationSeconds,
    monstersSlain,
    totalDamageDealt,
    avgDps,
    bossesSlain: clampIntClient(d.bossesSlain, 0, 2000),
    highestHit: clampIntClient(d.highestHit, 0, 5_000_000_000),
    levelReached: clampIntClient(d.levelReached ?? 1, 1, 2000),
    chestsOpened: clampIntClient(d.chestsOpened, 0, 5000),
    deathWavesSurvived: clampIntClient(d.deathWavesSurvived, 0, 1000),
    activeSpells,
    fusedSpells,
    items,
    activePassives,
  };

  if (d.gameSpeed === 1 || d.gameSpeed === 2 || d.gameSpeed === 3) {
    base.gameSpeed = d.gameSpeed;
  }

  if (d.activeSkill && typeof d.activeSkill === 'object') {
    base.activeSkill = {
      id: sanitizeShortLabelClient(d.activeSkill.id, 'skill', 36),
      namePt: sanitizeShortLabelClient(d.activeSkill.namePt, 'Habilidade Ativa', 48),
      cooldown: clampIntClient(d.activeSkill.cooldown, 1, 120),
    };
  }

  return base;
}

export function clampProgressionToFirestoreBounds(
  metrics: Partial<RaceProgressSnapshot> | null | undefined
): RaceProgressSnapshot {
  const clean = sanitizeRaceProgressSnapshot(metrics || EMPTY_RACE_PROGRESS);
  return {
    bestWave: Math.min(1000, Math.max(0, clean.bestWave)),
    totalKills: Math.min(100_000_000, Math.max(0, clean.totalKills)),
    bossesSlain: Math.min(1_000_000, Math.max(0, clean.bossesSlain)),
    bestSurvivalSeconds: Math.min(864_000, Math.max(0, clean.bestSurvivalSeconds)),
    fusionsForged: Math.min(100_000, Math.max(0, clean.fusionsForged)),
    totalChests: Math.min(1_000_000, Math.max(0, clean.totalChests)),
    deathWavesSurvived: Math.min(100_000, Math.max(0, clean.deathWavesSurvived)),
    achievementsUnlocked: Math.min(100, Math.max(0, clean.achievementsUnlocked)),
    dungeonClears: Math.min(1_000_000, Math.max(0, clean.dungeonClears)),
  };
}

export function mergeProgressionMetricsSafe(
  current: RaceProgressSnapshot,
  incoming: Partial<RaceProgressSnapshot>
): RaceProgressSnapshot {
  const sanitizedIncoming = clampProgressionToFirestoreBounds(incoming);
  if (
    sanitizedIncoming.bestWave >= 10 &&
    !isPlausibleInfiniteWaveDurationClient(
      sanitizedIncoming.bestWave,
      Math.max(current.bestSurvivalSeconds, sanitizedIncoming.bestSurvivalSeconds)
    )
  ) {
    sanitizedIncoming.bestWave = current.bestWave;
  }
  return clampProgressionToFirestoreBounds(mergeRaceProgressMax(current, sanitizedIncoming));
}

export function resolveDungeonClearsAdd(
  mode?: 'infinite' | 'dungeon',
  dungeonVictory?: boolean
): number {
  return mode === 'dungeon' && dungeonVictory === true ? 1 : 0;
}

export function mergeRunOutcomeMetrics(
  current: RaceProgressSnapshot,
  outcome: {
    waveReached: number;
    monstersSlainAdd: number;
    bossesSlainAdd: number;
    durationSeconds: number;
    fusionsForgedAdd: number;
    chestsOpenedAdd: number;
    deathWavesSurvivedAdd: number;
    dungeonClearsAdd?: number;
    achievementsUnlocked?: number;
  }
): RaceProgressSnapshot {
  const safeWave = Math.max(1, Math.min(1000, Math.floor(outcome.waveReached || 1)));
  const safeDur = Math.max(1, Math.min(864_000, Math.floor(outcome.durationSeconds || 1)));
  const merged = {
    bestWave:
      safeWave >= 10 && !isPlausibleInfiniteWaveDurationClient(safeWave, Math.max(current.bestSurvivalSeconds, safeDur))
        ? current.bestWave
        : Math.max(current.bestWave, safeWave),
    totalKills: current.totalKills + Math.max(0, Math.floor(outcome.monstersSlainAdd || 0)),
    bossesSlain: current.bossesSlain + Math.max(0, Math.floor(outcome.bossesSlainAdd || 0)),
    bestSurvivalSeconds: Math.max(current.bestSurvivalSeconds, safeDur),
    fusionsForged: current.fusionsForged + Math.max(0, Math.floor(outcome.fusionsForgedAdd || 0)),
    totalChests: current.totalChests + Math.max(0, Math.floor(outcome.chestsOpenedAdd || 0)),
    deathWavesSurvived:
      current.deathWavesSurvived + Math.max(0, Math.floor(outcome.deathWavesSurvivedAdd || 0)),
    achievementsUnlocked: Math.max(
      current.achievementsUnlocked,
      Math.max(0, Math.min(100, Math.floor(outcome.achievementsUnlocked || 0)))
    ),
    dungeonClears: current.dungeonClears + Math.max(0, Math.floor(outcome.dungeonClearsAdd || 0)),
  };
  return clampProgressionToFirestoreBounds(merged);
}

export function computeProgressionEvaluation(
  prevMetrics: RaceProgressSnapshot,
  nextMetrics: RaceProgressSnapshot,
  isAdmin: boolean,
  prevUnlockedAchievementIds?: readonly string[],
  nextUnlockedAchievementIds?: readonly string[]
): {
  metrics: RaceProgressSnapshot;
  unlockedRaces: SubjectId[];
  unlockedClasses: ClassId[];
  newlyUnlocked: SubjectId[];
  newlyUnlockedClasses: ClassId[];
} {
  const effectiveNextAch = nextUnlockedAchievementIds ?? prevUnlockedAchievementIds;
  const prevPublicRaces = new Set(getUnlockedRaceIds(prevMetrics, false, prevUnlockedAchievementIds));
  const nextPublicRaces = getUnlockedRaceIds(nextMetrics, false, effectiveNextAch);
  const prevPublicClasses = new Set(getUnlockedClassIds(prevMetrics, false, prevUnlockedAchievementIds));
  const nextPublicClasses = getUnlockedClassIds(nextMetrics, false, effectiveNextAch);

  return {
    metrics: nextMetrics,
    unlockedRaces: getUnlockedRaceIds(nextMetrics, isAdmin, effectiveNextAch),
    unlockedClasses: getUnlockedClassIds(nextMetrics, isAdmin, effectiveNextAch),
    newlyUnlocked: nextPublicRaces.filter((id) => !prevPublicRaces.has(id)),
    newlyUnlockedClasses: nextPublicClasses.filter((id) => !prevPublicClasses.has(id)),
  };
}

export function evaluateClientAdminStatus(params: {
  email?: string | null;
  emailVerified?: boolean;
  isAnonymous?: boolean;
  hasAdminDoc: boolean;
}): {
  authorized: boolean;
  canEvolveGodOfGuardians: boolean;
  canUseAdminSandbox: boolean;
  email: string | null;
  emailVerified: boolean;
  reason?: string;
} {
  const normalizedEmail = typeof params.email === 'string' ? params.email.trim().toLowerCase() : null;
  const emailVerified = Boolean(params.emailVerified);
  if (params.isAnonymous) {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: normalizedEmail,
      emailVerified: false,
      reason: 'Contas anônimas não possuem privilégio administrativo.',
    };
  }
  if (!emailVerified) {
    return {
      authorized: false,
      canEvolveGodOfGuardians: false,
      canUseAdminSandbox: false,
      email: normalizedEmail,
      emailVerified: false,
      reason: 'E-mail verificado obrigatório para acesso administrativo.',
    };
  }
  const authorized = Boolean(params.hasAdminDoc || normalizedEmail === BOOTSTRAP_ADMIN_EMAIL);
  return {
    authorized,
    canEvolveGodOfGuardians: authorized,
    canUseAdminSandbox: authorized,
    email: normalizedEmail,
    emailVerified,
    reason: authorized ? undefined : 'Conta conectada sem privilégio de evolução Deus dos Guardiões.',
  };
}

export function formatFirestoreDateIso(raw: unknown): string {
  if (raw && typeof raw === 'object') {
    const maybeTs = raw as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      try {
        return maybeTs.toDate().toISOString();
      } catch {
        // Fallback below
      }
    }
    if (typeof maybeTs.seconds === 'number' && Number.isFinite(maybeTs.seconds)) {
      return new Date(maybeTs.seconds * 1000).toISOString();
    }
  }
  if (typeof raw === 'string' && raw.length > 0) return raw;
  return new Date().toISOString();
}

const VALID_ACHIEVEMENT_ID_SET = new Set(ACHIEVEMENTS.map((a) => a.id));

export interface SanitizedUserAchievementsDoc {
  uid: string;
  version: number;
  metrics: Record<AchievementMetric, number>;
  unlockedIds: string[];
}

export function sanitizeUserAchievementsPayload(
  uid: string,
  state: Partial<PersistentAchievementsState> | null | undefined
): SanitizedUserAchievementsDoc {
  const reconciled = reconcileAchievementsState({
    version: 1,
    metrics: (state?.metrics || {}) as Record<AchievementMetric, number>,
    unlockedIds: Array.isArray(state?.unlockedIds) ? state.unlockedIds : [],
    unlockedAt: state?.unlockedAt || {},
  });

  const bounds: Record<AchievementMetric, number> = {
    total_kills: 100_000_000,
    total_chests: 1_000_000,
    best_wave: 1000,
    best_survival_seconds: 864_000,
    bosses_slain: 1_000_000,
    death_waves_survived: 100_000,
    divine_chests_opened: 1_000_000,
    black_market_trades: 1_000_000,
    spirits_contracted: 1_000_000,
    undead_raised: 10_000_000,
    berserker_triggers: 1_000_000,
    fusions_forged: 100_000,
    ember_wyrm_slain: 100_000,
  };

  const clampedMetrics = { ...reconciled.metrics };
  for (const key of ACHIEVEMENT_METRIC_KEYS) {
    clampedMetrics[key] = clampIntClient(clampedMetrics[key], 0, bounds[key]);
  }

  const unlockedIds = reconciled.unlockedIds
    .filter((id) => typeof id === 'string' && VALID_ACHIEVEMENT_ID_SET.has(id))
    .slice(0, 100);

  return {
    uid,
    version: 1,
    metrics: clampedMetrics,
    unlockedIds,
  };
}

export function parseUserAchievementsDoc(
  raw: Record<string, unknown> | null | undefined
): PersistentAchievementsState | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawMetrics = (raw.metrics && typeof raw.metrics === 'object' ? raw.metrics : {}) as Partial<
    Record<AchievementMetric, number>
  >;
  const rawUnlocked = Array.isArray(raw.unlockedIds)
    ? raw.unlockedIds.filter((id): id is string => typeof id === 'string' && VALID_ACHIEVEMENT_ID_SET.has(id))
    : [];
  return reconcileAchievementsState({
    version: 1,
    metrics: rawMetrics as Record<AchievementMetric, number>,
    unlockedIds: rawUnlocked,
    unlockedAt: {},
  });
}

export interface SanitizedUserDungeonSaveDoc {
  uid: string;
  version: number;
  expeditionsCompleted: number;
  expeditionsAttempted: number;
  regionsCleared: string[];
  discoveredEvolutions: string[];
  discoveredRelics: string[];
  bossesDefeated: string[];
  bestSoloScore: number;
  bestCoopScore: number;
}

export function sanitizeUserDungeonSavePayload(
  uid: string,
  save: Partial<DungeonPermanentSave> | null | undefined
): SanitizedUserDungeonSaveDoc {
  const merged = mergeDungeonSaves(save, null);
  return {
    uid,
    version: 1,
    expeditionsCompleted: clampIntClient(merged.expeditionsCompleted, 0, 1_000_000),
    expeditionsAttempted: clampIntClient(merged.expeditionsAttempted, 0, 1_000_000),
    regionsCleared: merged.regionsCleared.slice(0, 16),
    discoveredEvolutions: merged.discoveredEvolutions.slice(0, 96),
    discoveredRelics: merged.discoveredRelics.slice(0, 128),
    bossesDefeated: merged.bossesDefeated.slice(0, 32),
    bestSoloScore: clampIntClient(merged.bestSoloScore, 0, 100_000_000),
    bestCoopScore: clampIntClient(merged.bestCoopScore, 0, 100_000_000),
  };
}

export function parseUserDungeonSaveDoc(
  raw: Record<string, unknown> | null | undefined
): DungeonPermanentSave | null {
  if (!raw || typeof raw !== 'object') return null;
  return mergeDungeonSaves(raw as Partial<DungeonPermanentSave>, null);
}

export function isDuplicateRunSubmission(
  existingProcessedIds: unknown,
  runId: string,
  sentinelExists: boolean
): boolean {
  if (sentinelExists) return true;
  if (!Array.isArray(existingProcessedIds) || !runId) return false;
  return existingProcessedIds.includes(runId);
}

export function mergeProcessedRunIds(
  existingProcessedIds: unknown,
  runId: string,
  maxEntries: number = 50
): string[] {
  const safeCap = Math.max(1, Math.min(50, Math.floor(maxEntries)));
  const clean = Array.isArray(existingProcessedIds)
    ? existingProcessedIds.filter(
        (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 128 && id !== runId
      )
    : [];
  if (runId && runId.length <= 128) {
    clean.push(runId);
  }
  return clean.slice(-safeCap);
}
