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

  // --- 20 NEW EXPANSION & ENDGAME ACHIEVEMENTS (TOTAL 39) ---
  // COMBAT EXPANSION
  {
    id: 'slayer_25000',
    category: 'combat',
    name: 'Butcher of Legions',
    namePt: 'Carniceiro das Legiões',
    description: 'Slay 25,000 abyssal fiends across your runs.',
    descriptionPt: 'Abata 25.000 criaturas abissais no total.',
    metric: 'total_kills',
    target: 25000,
    rewardTitlePt: 'Tormenta Carmesim',
    rewardStartingShards: 30,
    icon: 'swords',
    accentColor: '#ef4444',
  },
  {
    id: 'slayer_100000',
    category: 'combat',
    name: 'Harbinger of Extinction',
    namePt: 'Arauto da Extinção',
    description: 'Slay 100,000 abyssal fiends across your runs.',
    descriptionPt: 'Abata 100.000 criaturas abissais no total.',
    metric: 'total_kills',
    target: 100000,
    rewardTitlePt: 'Calamidade Suprema',
    rewardStartingShards: 45,
    icon: 'crown',
    accentColor: '#f43f5e',
  },
  {
    id: 'fusion_grandmaster',
    category: 'combat',
    name: 'Grandmaster of Synthesis',
    namePt: 'Grão-Mestre da Síntese',
    description: 'Forge 10 Spell Fusions across your runs.',
    descriptionPt: 'Forje 10 Fusões Mágicas nas suas partidas.',
    metric: 'fusions_forged',
    target: 10,
    rewardTitlePt: 'Arquiteto Gravitacional',
    rewardStartingShards: 20,
    icon: 'sparkles',
    accentColor: '#a855f7',
  },
  {
    id: 'fusion_archon',
    category: 'combat',
    name: 'Archon of Convergence',
    namePt: 'Arconte da Convergência',
    description: 'Forge 25 Spell Fusions across your runs.',
    descriptionPt: 'Forje 25 Fusões Mágicas nas suas partidas.',
    metric: 'fusions_forged',
    target: 25,
    rewardTitlePt: 'Tecelão Primordial',
    rewardStartingShards: 32,
    icon: 'sparkles',
    accentColor: '#e879f9',
  },

  // SURVIVAL EXPANSION (INFINITE WAVES & ENDURANCE)
  {
    id: 'survive_15m',
    category: 'survival',
    name: 'Tireless Sentinel',
    namePt: 'Guardião Incansável',
    description: 'Survive 15 minutes in a single run.',
    descriptionPt: 'Sobreviva 15 minutos em uma única partida.',
    metric: 'best_survival_seconds',
    target: 900,
    rewardTitlePt: 'Vigia Eterno',
    rewardStartingShards: 22,
    icon: 'clock',
    accentColor: '#38bdf8',
  },
  {
    id: 'survive_30m',
    category: 'survival',
    name: 'Immortal Legend',
    namePt: 'Lenda Imortal',
    description: 'Survive 30 minutes in a single run.',
    descriptionPt: 'Sobreviva 30 minutos em uma única partida.',
    metric: 'best_survival_seconds',
    target: 1800,
    rewardTitlePt: 'Imortal do Abismo',
    rewardStartingShards: 38,
    icon: 'shield',
    accentColor: '#f3d078',
  },
  {
    id: 'wave_20',
    category: 'survival',
    name: 'Deep Abyss',
    namePt: 'Abismo Profundo',
    description: 'Reach Wave 20 in Infinite mode.',
    descriptionPt: 'Alcance a Onda 20 no modo Infinito.',
    metric: 'best_wave',
    target: 20,
    rewardTitlePt: 'Explorador das Trevas',
    rewardStartingShards: 20,
    icon: 'zap',
    accentColor: '#f59e0b',
  },
  {
    id: 'wave_30',
    category: 'survival',
    name: 'Eclipse Frontier',
    namePt: 'Fronteira do Eclipse',
    description: 'Reach Wave 30 in Infinite mode.',
    descriptionPt: 'Alcance a Onda 30 no modo Infinito.',
    metric: 'best_wave',
    target: 30,
    rewardTitlePt: 'Campeão do Ocaso',
    rewardStartingShards: 28,
    icon: 'zap',
    accentColor: '#fb923c',
  },
  {
    id: 'wave_40',
    category: 'survival',
    name: 'Eternal Dawn',
    namePt: 'Alvorada Eterna',
    description: 'Reach Wave 40 in Infinite mode.',
    descriptionPt: 'Alcance a Onda 40 no modo Infinito.',
    metric: 'best_wave',
    target: 40,
    rewardTitlePt: 'Arauto da Alvorada',
    rewardStartingShards: 35,
    icon: 'crown',
    accentColor: '#fde047',
  },
  {
    id: 'wave_50',
    category: 'survival',
    name: 'Heart of Singularity',
    namePt: 'Coração da Singularidade',
    description: 'Reach Wave 50 in Infinite mode.',
    descriptionPt: 'Alcance a Onda 50 no modo Infinito.',
    metric: 'best_wave',
    target: 50,
    rewardTitlePt: 'Conquistador Astral',
    rewardStartingShards: 45,
    icon: 'crown',
    accentColor: '#c084fc',
  },
  {
    id: 'wave_65',
    category: 'survival',
    name: 'Infinite Transcendence',
    namePt: 'Transcendência Infinita',
    description: 'Reach Wave 65 in Infinite mode.',
    descriptionPt: 'Alcance a Onda 65 no modo Infinito.',
    metric: 'best_wave',
    target: 65,
    rewardTitlePt: 'Transcendente do Vazio',
    rewardStartingShards: 60,
    icon: 'crown',
    accentColor: '#f472b6',
  },
  {
    id: 'wave_80',
    category: 'survival',
    name: 'Abyssal Eternity',
    namePt: 'Eternidade Abissal',
    description: 'Reach Wave 80 in Infinite mode.',
    descriptionPt: 'Alcance a Onda 80 no modo Infinito.',
    metric: 'best_wave',
    target: 80,
    rewardTitlePt: 'Soberano Eterno',
    rewardStartingShards: 80,
    icon: 'crown',
    accentColor: '#fff5e4',
  },
  {
    id: 'death_wave_veteran',
    category: 'survival',
    name: 'Tamer of Dusk',
    namePt: 'Domador do Ocaso',
    description: 'Survive 4 High-Level Death Waves.',
    descriptionPt: 'Sobreviva a 4 Ondas da Morte de Alto Nível.',
    metric: 'death_waves_survived',
    target: 4,
    rewardTitlePt: 'Escudo do Eclipse',
    rewardStartingShards: 26,
    icon: 'shield',
    accentColor: '#c084fc',
  },
  {
    id: 'death_wave_immortal',
    category: 'survival',
    name: 'Sovereign of the Eclipse',
    namePt: 'Soberano do Eclipse',
    description: 'Survive 10 High-Level Death Waves.',
    descriptionPt: 'Sobreviva a 10 Ondas da Morte de Alto Nível.',
    metric: 'death_waves_survived',
    target: 10,
    rewardTitlePt: 'Imperador da Morte',
    rewardStartingShards: 42,
    icon: 'crown',
    accentColor: '#f43f5e',
  },

  // EXPLORATION EXPANSION
  {
    id: 'chest_hunter_150',
    category: 'exploration',
    name: 'Keeper of Vaults',
    namePt: 'Guardião dos Tesouros',
    description: 'Open 150 Treasure Chests.',
    descriptionPt: 'Abra 150 Baús de Tesouro.',
    metric: 'total_chests',
    target: 150,
    rewardTitlePt: 'Arquivista Dourado',
    rewardStartingShards: 26,
    icon: 'package',
    accentColor: '#fbbf24',
  },
  {
    id: 'divine_consecrator',
    category: 'exploration',
    name: 'Pantheon Chosen',
    namePt: 'Escolhido do Panteão',
    description: 'Open 5 Divine Reward Chests.',
    descriptionPt: 'Abra 5 Baús Divinos nas suas expedições.',
    metric: 'divine_chests_opened',
    target: 5,
    rewardTitlePt: 'Avatar Celestial',
    rewardStartingShards: 32,
    icon: 'crown',
    accentColor: '#fde68a',
  },
  {
    id: 'black_market_tycoon',
    category: 'exploration',
    name: 'Shadow Magnate',
    namePt: 'Magnata das Sombras',
    description: 'Perform 25 upgrades or recycles at the Black Market Merchant.',
    descriptionPt: 'Realize 25 melhorias ou reciclagens no Mercado Negro.',
    metric: 'black_market_trades',
    target: 25,
    rewardTitlePt: 'Barão Clandestino',
    rewardStartingShards: 24,
    icon: 'flame',
    accentColor: '#10b981',
  },

  // BOSSES EXPANSION
  {
    id: 'boss_hunter_20',
    category: 'bosses',
    name: 'Titan Executioner',
    namePt: 'Carrasco dos Titãs',
    description: 'Defeat 20 Wave Bosses.',
    descriptionPt: 'Derrote 20 Chefes de Onda.',
    metric: 'bosses_slain',
    target: 20,
    rewardTitlePt: 'Carrasco Abissal',
    rewardStartingShards: 30,
    icon: 'swords',
    accentColor: '#ef4444',
  },
  {
    id: 'boss_hunter_50',
    category: 'bosses',
    name: 'Abyssal Regicide',
    namePt: 'Regicida do Abismo',
    description: 'Defeat 50 Wave Bosses.',
    descriptionPt: 'Derrote 50 Chefes de Onda.',
    metric: 'bosses_slain',
    target: 50,
    rewardTitlePt: 'Regicida Supremo',
    rewardStartingShards: 50,
    icon: 'crown',
    accentColor: '#f43f5e',
  },
  {
    id: 'ember_wyrm_hunter_3',
    category: 'bosses',
    name: 'Bane of the Wyrms',
    namePt: 'Ruína das Serpes',
    description: 'Slay the Ember Wyrm 3 times across your runs.',
    descriptionPt: 'Derrote a Serpe das Brasas 3 vezes no total.',
    metric: 'ember_wyrm_slain',
    target: 3,
    rewardTitlePt: 'Algoz dos Dragões',
    rewardStartingShards: 30,
    icon: 'flame',
    accentColor: '#fb7185',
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

export const ACHIEVEMENT_METRIC_KEYS: AchievementMetric[] = [
  'total_kills',
  'total_chests',
  'best_wave',
  'best_survival_seconds',
  'bosses_slain',
  'death_waves_survived',
  'divine_chests_opened',
  'black_market_trades',
  'spirits_contracted',
  'undead_raised',
  'berserker_triggers',
  'fusions_forged',
  'ember_wyrm_slain',
];

const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));

export function reconcileAchievementsState(
  state: PersistentAchievementsState,
  nowMs: number = Date.now()
): PersistentAchievementsState {
  const base = createEmptyAchievementsState();
  const nextMetrics = { ...base.metrics };
  for (const key of ACHIEVEMENT_METRIC_KEYS) {
    const raw = state.metrics?.[key];
    nextMetrics[key] = typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
  }

  const unlockedSet = new Set<string>(
    (Array.isArray(state.unlockedIds) ? state.unlockedIds : []).filter(
      (id): id is string => typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id)
    )
  );
  const nextUnlockedAt: Record<string, number> = {};
  for (const id of unlockedSet) {
    const ts = state.unlockedAt?.[id];
    nextUnlockedAt[id] = typeof ts === 'number' && Number.isFinite(ts) && ts > 0 ? ts : nowMs;
  }

  for (const ach of ACHIEVEMENTS) {
    if (!unlockedSet.has(ach.id) && nextMetrics[ach.metric] >= ach.target) {
      unlockedSet.add(ach.id);
      nextUnlockedAt[ach.id] = nowMs;
    }
  }

  return {
    version: 1,
    metrics: nextMetrics,
    unlockedIds: Array.from(unlockedSet),
    unlockedAt: nextUnlockedAt,
  };
}

export interface ProgressionAchievementBackfill {
  bestWave?: number;
  totalKills?: number;
  bossesSlain?: number;
  bestSurvivalSeconds?: number;
  fusionsForged?: number;
  totalChests?: number;
  deathWavesSurvived?: number;
}

export function mergeAchievementsStates(
  a: Partial<PersistentAchievementsState> | null | undefined,
  b: Partial<PersistentAchievementsState> | null | undefined,
  backfill?: ProgressionAchievementBackfill | null,
  nowMs: number = Date.now()
): PersistentAchievementsState {
  const base = createEmptyAchievementsState();
  const nextMetrics = { ...base.metrics };

  for (const key of ACHIEVEMENT_METRIC_KEYS) {
    const va = typeof a?.metrics?.[key] === 'number' && Number.isFinite(a.metrics[key]) ? a.metrics[key] : 0;
    const vb = typeof b?.metrics?.[key] === 'number' && Number.isFinite(b.metrics[key]) ? b.metrics[key] : 0;
    nextMetrics[key] = Math.max(0, Math.floor(va), Math.floor(vb));
  }

  if (backfill) {
    nextMetrics.best_wave = Math.max(nextMetrics.best_wave, Math.max(0, Math.floor(backfill.bestWave || 0)));
    nextMetrics.total_kills = Math.max(nextMetrics.total_kills, Math.max(0, Math.floor(backfill.totalKills || 0)));
    nextMetrics.bosses_slain = Math.max(nextMetrics.bosses_slain, Math.max(0, Math.floor(backfill.bossesSlain || 0)));
    nextMetrics.best_survival_seconds = Math.max(
      nextMetrics.best_survival_seconds,
      Math.max(0, Math.floor(backfill.bestSurvivalSeconds || 0))
    );
    nextMetrics.fusions_forged = Math.max(
      nextMetrics.fusions_forged,
      Math.max(0, Math.floor(backfill.fusionsForged || 0))
    );
    nextMetrics.total_chests = Math.max(nextMetrics.total_chests, Math.max(0, Math.floor(backfill.totalChests || 0)));
    nextMetrics.death_waves_survived = Math.max(
      nextMetrics.death_waves_survived,
      Math.max(0, Math.floor(backfill.deathWavesSurvived || 0))
    );
  }

  const unlockedSet = new Set<string>();
  const unlockedAt: Record<string, number> = {};
  for (const src of [a, b]) {
    if (!src) continue;
    for (const id of Array.isArray(src.unlockedIds) ? src.unlockedIds : []) {
      if (typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id)) {
        unlockedSet.add(id);
        const ts = src.unlockedAt?.[id];
        if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
          unlockedAt[id] = unlockedAt[id] ? Math.min(unlockedAt[id], ts) : ts;
        }
      }
    }
  }

  return reconcileAchievementsState(
    {
      version: 1,
      metrics: nextMetrics,
      unlockedIds: Array.from(unlockedSet),
      unlockedAt,
    },
    nowMs
  );
}

