/**
 * Persistent Achievements & Progression System (Stage 6)
 * Rewards strictly non-equipment unlocks: Titles, Starting Abyssal Shards, Cosmetic Badges.
 * Equipment, Relics & Divine Artifacts remain 100% chest-exclusive.
 */

export type AchievementCategory = 'combat' | 'survival' | 'exploration' | 'bosses' | 'classes';

export type AchievementMetric =
  | 'total_kills'
  | 'total_chests'
  | 'best_wave'
  | 'best_survival_seconds'
  | 'bosses_slain'
  | 'death_waves_survived'
  | 'divine_chests_opened'
  | 'black_market_trades'
  | 'spirits_contracted'
  | 'undead_raised'
  | 'berserker_triggers'
  | 'fusions_forged'
  | 'ember_wyrm_slain';

export interface AchievementDefinition {
  id: string;
  category: AchievementCategory;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  metric: AchievementMetric;
  target: number;
  hidden?: boolean;
  rewardTitlePt: string;
  rewardStartingShards: number;
  icon: string;
  accentColor: string;
}

export interface PersistentAchievementsState {
  version: number;
  metrics: Record<AchievementMetric, number>;
  unlockedIds: string[];
  unlockedAt: Record<string, number>;
}

const STORAGE_KEY_BASE = 'dark_abyss_achievements_v1';
let currentStorageScope = 'guest';

export function setAchievementsStorageScope(uid: string | null | undefined): void {
  const clean = typeof uid === 'string' ? uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : '';
  currentStorageScope = clean ? `uid_${clean}` : 'guest';
}

function getScopedStorageKey(): string {
  return `${STORAGE_KEY_BASE}_${currentStorageScope}`;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  // COMBAT
  {
    id: 'slayer_100',
    category: 'combat',
    name: 'First Bloodletting',
    namePt: 'Primeiro Banho de Sangue',
    description: 'Slay 100 abyssal fiends across your runs.',
    descriptionPt: 'Abata 100 criaturas abissais no total.',
    metric: 'total_kills',
    target: 100,
    rewardTitlePt: 'Caçador Iniciante',
    rewardStartingShards: 5,
    icon: 'skull',
    accentColor: '#c43c35',
  },
  {
    id: 'slayer_500',
    category: 'combat',
    name: 'Swarm Breaker',
    namePt: 'Quebra-Enxames',
    description: 'Slay 500 abyssal fiends across your runs.',
    descriptionPt: 'Abata 500 criaturas abissais no total.',
    metric: 'total_kills',
    target: 500,
    rewardTitlePt: 'Executor das Ruínas',
    rewardStartingShards: 8,
    icon: 'swords',
    accentColor: '#d96b27',
  },
  {
    id: 'slayer_1000',
    category: 'combat',
    name: 'Reaper of the Void',
    namePt: 'Ceifador do Vazio',
    description: 'Slay 1,000 abyssal fiends across your runs.',
    descriptionPt: 'Abata 1.000 criaturas abissais no total.',
    metric: 'total_kills',
    target: 1000,
    rewardTitlePt: 'Ceifador Abissal',
    rewardStartingShards: 12,
    icon: 'flame',
    accentColor: '#f3d078',
  },
  {
    id: 'slayer_10000',
    category: 'combat',
    name: 'Abyssal Annihilator',
    namePt: 'Aniquilador Abissal',
    description: 'Slay 10,000 abyssal fiends across your runs.',
    descriptionPt: 'Abata 10.000 criaturas abissais no total.',
    metric: 'total_kills',
    target: 10000,
    rewardTitlePt: 'Soberano da Ruína',
    rewardStartingShards: 25,
    icon: 'crown',
    accentColor: '#fbbf24',
  },
  {
    id: 'fusion_architect',
    category: 'combat',
    name: 'Forbidden Synthesis',
    namePt: 'Síntese Proibida',
    description: 'Forge 3 Spell Fusions across your runs.',
    descriptionPt: 'Forje 3 Fusões Mágicas nas suas partidas.',
    metric: 'fusions_forged',
    target: 3,
    rewardTitlePt: 'Alquimista Arcano',
    rewardStartingShards: 10,
    icon: 'sparkles',
    accentColor: '#c084fc',
  },

  // SURVIVAL
  {
    id: 'survive_3m',
    category: 'survival',
    name: 'Weathered the Storm',
    namePt: 'Resistiu à Tempestade',
    description: 'Survive at least 3 minutes in a single run.',
    descriptionPt: 'Sobreviva pelo menos 3 minutos em uma única partida.',
    metric: 'best_survival_seconds',
    target: 180,
    rewardTitlePt: 'Sobrevivente',
    rewardStartingShards: 6,
    icon: 'clock',
    accentColor: '#68a6a6',
  },
  {
    id: 'survive_8m',
    category: 'survival',
    name: 'Iron Resolve',
    namePt: 'Vontade de Ferro',
    description: 'Survive 8 minutes in a single run.',
    descriptionPt: 'Sobreviva 8 minutos em uma única partida.',
    metric: 'best_survival_seconds',
    target: 480,
    rewardTitlePt: 'Sentinela Inabalável',
    rewardStartingShards: 14,
    icon: 'shield',
    accentColor: '#7dd3fc',
  },
  {
    id: 'wave_10',
    category: 'survival',
    name: 'Decade of Ruin',
    namePt: 'Década de Ruína',
    description: 'Reach Wave 10 in any expedition.',
    descriptionPt: 'Alcance a Onda 10 em qualquer expedição.',
    metric: 'best_wave',
    target: 10,
    rewardTitlePt: 'Veterano das Ondas',
    rewardStartingShards: 15,
    icon: 'zap',
    accentColor: '#e5b94c',
  },
  {
    id: 'death_wave_survivor',
    category: 'survival',
    name: 'Defier of the Eclipse',
    namePt: 'Desafiante do Eclipse',
    description: 'Survive a High-Level Death Wave.',
    descriptionPt: 'Sobreviva a uma Onda da Morte de Alto Nível.',
    metric: 'death_waves_survived',
    target: 1,
    rewardTitlePt: 'Portador da Aurora',
    rewardStartingShards: 20,
    icon: 'crown',
    accentColor: '#f3d078',
  },

  // EXPLORATION
  {
    id: 'chest_hunter_10',
    category: 'exploration',
    name: 'Vault Seeker',
    namePt: 'Buscador de Relíquias',
    description: 'Open 10 Treasure Chests.',
    descriptionPt: 'Abra 10 Baús de Tesouro.',
    metric: 'total_chests',
    target: 10,
    rewardTitlePt: 'Saqueador de Tumbas',
    rewardStartingShards: 8,
    icon: 'package',
    accentColor: '#d9a441',
  },
  {
    id: 'chest_hunter_50',
    category: 'exploration',
    name: 'Hoarder of the Abyss',
    namePt: 'Colecionador do Abismo',
    description: 'Open 50 Treasure Chests.',
    descriptionPt: 'Abra 50 Baús de Tesouro.',
    metric: 'total_chests',
    target: 50,
    rewardTitlePt: 'Mestre dos Cofres',
    rewardStartingShards: 16,
    icon: 'package',
    accentColor: '#f3d078',
  },
  {
    id: 'divine_finder',
    category: 'exploration',
    name: 'Touched by Divinity',
    namePt: 'Tocado pela Divindade',
    description: 'Open your first Divine Reward Chest.',
    descriptionPt: 'Abra seu primeiro Baú Divino.',
    metric: 'divine_chests_opened',
    target: 1,
    rewardTitlePt: 'Escolhido Celestial',
    rewardStartingShards: 18,
    icon: 'crown',
    accentColor: '#fff5e4',
  },
  {
    id: 'black_market_patron',
    category: 'exploration',
    name: 'Shadow Broker Patron',
    namePt: 'Freguês do Mercado Negro',
    description: 'Perform 5 upgrades or recycles at the Black Market Merchant.',
    descriptionPt: 'Realize 5 melhorias ou reciclagens no Mercado Negro.',
    metric: 'black_market_trades',
    target: 5,
    rewardTitlePt: 'Negociante Sombrio',
    rewardStartingShards: 10,
    icon: 'flame',
    accentColor: '#34d399',
  },

  // BOSSES
  {
    id: 'first_boss',
    category: 'bosses',
    name: 'Giant Fall',
    namePt: 'Queda do Colosso',
    description: 'Defeat your first Wave Boss.',
    descriptionPt: 'Derrote seu primeiro Chefe de Onda.',
    metric: 'bosses_slain',
    target: 1,
    rewardTitlePt: 'Caçador de Chefes',
    rewardStartingShards: 12,
    icon: 'skull',
    accentColor: '#ef4444',
  },
  {
    id: 'boss_hunter_6',
    category: 'bosses',
    name: 'Bane of Wardens',
    namePt: 'Flagelo dos Guardiões',
    description: 'Defeat 6 Wave Bosses.',
    descriptionPt: 'Derrote 6 Chefes de Onda.',
    metric: 'bosses_slain',
    target: 6,
    rewardTitlePt: 'Matador de Titãs',
    rewardStartingShards: 22,
    icon: 'swords',
    accentColor: '#f97316',
  },
  {
    id: 'hidden_ember_wyrm',
    category: 'bosses',
    name: 'Ashes of the Wyrm',
    namePt: 'Cinzas da Serpe',
    description: 'Slay the Ember Wyrm in battle.',
    descriptionPt: 'Derrote a temível Serpe das Brasas.',
    metric: 'ember_wyrm_slain',
    target: 1,
    hidden: true,
    rewardTitlePt: 'Exterminador Dracônico',
    rewardStartingShards: 25,
    icon: 'flame',
    accentColor: '#f43f5e',
  },

  // CLASSES & MECHANICS
  {
    id: 'spirit_binder',
    category: 'classes',
    name: 'Pact of Embers & Stone',
    namePt: 'Pacto das Cinzas e Pedra',
    description: 'Forge 4 Spirit Contracts in battle.',
    descriptionPt: 'Firme 4 Contratos Espirituais em combate.',
    metric: 'spirits_contracted',
    target: 4,
    rewardTitlePt: 'Conjurador Supremo',
    rewardStartingShards: 12,
    icon: 'ghost',
    accentColor: '#f97316',
  },
  {
    id: 'necromancer_lord',
    category: 'classes',
    name: 'Legion of Bone',
    namePt: 'Legião de Ossos',
    description: 'Raise 25 fallen monsters into your undead army.',
    descriptionPt: 'Ergue 25 monstros caídos para seu exército de mortos-vivos.',
    metric: 'undead_raised',
    target: 25,
    rewardTitlePt: 'Senhor dos Caídos',
    rewardStartingShards: 12,
    icon: 'skull',
    accentColor: '#34d399',
  },
  {
    id: 'hidden_berserker_brink',
    category: 'classes',
    name: "On Death's Brink",
    namePt: 'No Limiar da Morte',
    description: "Trigger Berserker's Instinct 3 times without dying.",
    descriptionPt: 'Ative o Instinto do Berserker 3 vezes em combate.',
    metric: 'berserker_triggers',
    target: 3,
    hidden: true,
    rewardTitlePt: 'Fúria Implacável',
    rewardStartingShards: 15,
    icon: 'flame',
    accentColor: '#c43c35',
  },
];

export function createEmptyAchievementsState(): PersistentAchievementsState {
  return {
    version: 1,
    metrics: {
      total_kills: 0,
      total_chests: 0,
      best_wave: 0,
      best_survival_seconds: 0,
      bosses_slain: 0,
      death_waves_survived: 0,
      divine_chests_opened: 0,
      black_market_trades: 0,
      spirits_contracted: 0,
      undead_raised: 0,
      berserker_triggers: 0,
      fusions_forged: 0,
      ember_wyrm_slain: 0,
    },
    unlockedIds: [],
    unlockedAt: {},
  };
}

export function loadAchievementsState(): PersistentAchievementsState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyAchievementsState();
    }
    const raw = window.localStorage.getItem(getScopedStorageKey());
    if (!raw) return createEmptyAchievementsState();
    const parsed = JSON.parse(raw);
    const base = createEmptyAchievementsState();
    return {
      version: 1,
      metrics: { ...base.metrics, ...(parsed.metrics || {}) },
      unlockedIds: Array.isArray(parsed.unlockedIds)
        ? Array.from(new Set(parsed.unlockedIds))
        : [],
      unlockedAt: parsed.unlockedAt && typeof parsed.unlockedAt === 'object' ? parsed.unlockedAt : {},
    };
  } catch {
    return createEmptyAchievementsState();
  }
}

export function saveAchievementsState(state: PersistentAchievementsState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(getScopedStorageKey(), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function trackAchievementProgress(
  state: PersistentAchievementsState,
  updates: Partial<Record<AchievementMetric, { add?: number; max?: number }>>,
  nowMs: number = Date.now()
): { state: PersistentAchievementsState; newlyUnlocked: AchievementDefinition[] } {
  const nextMetrics = { ...state.metrics };

  for (const [key, op] of Object.entries(updates) as Array<
    [AchievementMetric, { add?: number; max?: number }]
  >) {
    if (!op) continue;
    const prev = nextMetrics[key] || 0;
    if (typeof op.add === 'number' && op.add > 0) {
      nextMetrics[key] = prev + op.add;
    } else if (typeof op.max === 'number') {
      nextMetrics[key] = Math.max(prev, op.max);
    }
  }

  const unlockedSet = new Set(state.unlockedIds);
  const nextUnlockedAt = { ...state.unlockedAt };
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (unlockedSet.has(ach.id)) continue;
    const val = nextMetrics[ach.metric] || 0;
    if (val >= ach.target) {
      unlockedSet.add(ach.id);
      nextUnlockedAt[ach.id] = nowMs;
      newlyUnlocked.push(ach);
    }
  }

  const nextState: PersistentAchievementsState = {
    version: 1,
    metrics: nextMetrics,
    unlockedIds: Array.from(unlockedSet),
    unlockedAt: nextUnlockedAt,
  };

  return { state: nextState, newlyUnlocked };
}

export function getAchievementBonusShards(state: PersistentAchievementsState): number {
  const unlocked = new Set(state.unlockedIds);
  return ACHIEVEMENTS.reduce((acc, ach) => {
    return unlocked.has(ach.id) ? acc + ach.rewardStartingShards : acc;
  }, 0);
}
