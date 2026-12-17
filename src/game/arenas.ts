import type { EnemyArchetype } from './types';

export type InfiniteArenaId =
  | 'basalt_ruins'
  | 'molten_foundry'
  | 'fungal_grove'
  | 'chaos'
  | 'obsidian_citadel'
  | 'eclipse_cathedral'
  | 'abyssal_throne';

export interface InfiniteArenaDefinition {
  id: InfiniteArenaId;
  name: string;
  namePt: string;
  subtitlePt: string;
  descriptionPt: string;
  floorStyle?: InfiniteArenaId;
  floorPalette: {
    base: string;
    slab: string;
    bevel: string;
    crack: string;
    fleckA: string;
    fleckB: string;
  };
  ambientColor: string;
  vignetteTint: string;
  xpMultiplier: number;
  shardMultiplier: number;
  enemyHpMult: number;
  enemyDamageMult: number;
  enemySpeedMult: number;
  spawnIntervalMult: number;
  attackCadenceMult: number;
  eliteChanceMult: number;
  bossHpMult: number;
  bossDamageMult: number;
  endgameRamp?: number;
  hazardKind: 'none' | 'fire_patch' | 'poison_pool' | 'cursed_zone' | 'eruption' | 'lightning_telegraph';
  hazardInterval: number;
  hazardDamageScale: number;
  doubleBaseStats?: boolean;
  chaosScalingIntervalWaves?: number;
  favoredArchetypes: EnemyArchetype[];
  bossOrderBias?: string[];
}

export const INFINITE_ARENAS: Record<InfiniteArenaId, InfiniteArenaDefinition> = {
  basalt_ruins: {
    id: 'basalt_ruins',
    name: 'Basalt Ruins',
    namePt: 'Ruínas Basalto',
    subtitlePt: 'I · Clássica · 1.0x',
    descriptionPt:
      'Lajes antigas banhadas pela Lua de Sangue. Progressão clássica balanceada com todas as raças do abismo.',
    floorStyle: 'basalt_ruins',
    floorPalette: {
      base: '#120e0b',
      slab: '#191410',
      bevel: '#211a14',
      crack: '#0a0806',
      fleckA: '#1c261c',
      fleckB: '#261e17',
    },
    ambientColor: '#c89d54',
    vignetteTint: 'rgba(130, 34, 30, 0.12)',
    xpMultiplier: 1.0,
    shardMultiplier: 1.0,
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    enemySpeedMult: 1.0,
    spawnIntervalMult: 1.0,
    attackCadenceMult: 1.0,
    eliteChanceMult: 1.0,
    bossHpMult: 1.0,
    bossDamageMult: 1.0,
    hazardKind: 'none',
    hazardInterval: 0,
    hazardDamageScale: 0,
    favoredArchetypes: ['crawler', 'stalker', 'spitter', 'goliath', 'bulwark', 'soul_drainer', 'dread_sentinel', 'umbral_reaver'],
  },
  molten_foundry: {
    id: 'molten_foundry',
    name: 'Molten Abyssal Foundry',
    namePt: 'Forja Abissal',
    subtitlePt: 'II · +12% XP · +8% Frag',
    descriptionPt:
      'Solo de ferro e brasa com hordas mais densas, projéteis velozes, chefes blindados e fendas ígneas periódicas.',
    floorStyle: 'molten_foundry',
    floorPalette: {
      base: '#160c09',
      slab: '#20110c',
      bevel: '#2e1811',
      crack: '#4f180c',
      fleckA: '#8f2d14',
      fleckB: '#3b241c',
    },
    ambientColor: '#f97316',
    vignetteTint: 'rgba(217, 107, 39, 0.16)',
    xpMultiplier: 1.12,
    shardMultiplier: 1.08,
    enemyHpMult: 1.24,
    enemyDamageMult: 1.18,
    enemySpeedMult: 1.07,
    spawnIntervalMult: 0.90,
    attackCadenceMult: 0.88,
    eliteChanceMult: 1.22,
    bossHpMult: 1.32,
    bossDamageMult: 1.18,
    hazardKind: 'fire_patch',
    hazardInterval: 6.5,
    hazardDamageScale: 1.02,
    favoredArchetypes: ['bulwark', 'artillery', 'crawler', 'leaper', 'chrono_gear', 'goliath', 'slag_titan'],
  },
  fungal_grove: {
    id: 'fungal_grove',
    name: 'Corrupted Spore Grove',
    namePt: 'Bosque Esporos',
    subtitlePt: 'III · +8% XP · +18% Frag',
    descriptionPt:
      'Micélio tóxico com enxames ágeis, maior pressão de elites e poças de esporos corrosivos durante o combate.',
    floorStyle: 'fungal_grove',
    floorPalette: {
      base: '#0b1410',
      slab: '#101d17',
      bevel: '#172920',
      crack: '#070c0a',
      fleckA: '#2d6a4f',
      fleckB: '#4a2b5e',
    },
    ambientColor: '#4e9a67',
    vignetteTint: 'rgba(78, 154, 103, 0.14)',
    xpMultiplier: 1.08,
    shardMultiplier: 1.18,
    enemyHpMult: 1.18,
    enemyDamageMult: 1.16,
    enemySpeedMult: 1.10,
    spawnIntervalMult: 0.88,
    attackCadenceMult: 0.90,
    eliteChanceMult: 1.26,
    bossHpMult: 1.28,
    bossDamageMult: 1.16,
    hazardKind: 'poison_pool',
    hazardInterval: 6.0,
    hazardDamageScale: 1.0,
    favoredArchetypes: ['plague_carrier', 'brood_weaver', 'spitter', 'stalker', 'summoner', 'leaper', 'blight_hound', 'thorn_stalker'],
  },
  chaos: {
    id: 'chaos',
    name: 'CHAOS',
    namePt: 'CHAOS',
    subtitlePt: 'IV · 2x Base · +24% XP',
    descriptionPt:
      'Modificador CHAOS: seus bônus de Classe e Raça valem 2x no início, mas a cada 5 ondas os monstros ganham surtos brutais de vida e os chefes alcançam escala extrema.',
    floorStyle: 'chaos',
    floorPalette: {
      base: '#120816',
      slab: '#1b0d22',
      bevel: '#2e1639',
      crack: '#4a1026',
      fleckA: '#9333ea',
      fleckB: '#be123c',
    },
    ambientColor: '#c084fc',
    vignetteTint: 'rgba(147, 51, 234, 0.17)',
    xpMultiplier: 1.24,
    shardMultiplier: 1.26,
    enemyHpMult: 1.42,
    enemyDamageMult: 1.30,
    enemySpeedMult: 1.10,
    spawnIntervalMult: 0.84,
    attackCadenceMult: 0.84,
    eliteChanceMult: 1.38,
    bossHpMult: 1.35,
    bossDamageMult: 1.34,
    hazardKind: 'cursed_zone',
    hazardInterval: 6.2,
    hazardDamageScale: 1.18,
    doubleBaseStats: true,
    chaosScalingIntervalWaves: 5,
    favoredArchetypes: ['rift_hunter', 'star_wraith', 'soul_drainer', 'chrono_gear', 'leaper', 'artillery', 'umbral_reaver', 'void_eye', 'dread_sentinel'],
  },
  obsidian_citadel: {
    id: 'obsidian_citadel',
    name: 'Obsidian Citadel',
    namePt: 'Cidadela Obsidiana',
    subtitlePt: 'V · +40% XP · +42% Frag',
    descriptionPt:
      'Endgame Pós-Chaos: muralha vulcânica de obsidiana e brasa. Sem bônus 2x inicial, elites densos, erupções sísmicas e chefes blindados.',
    floorStyle: 'obsidian_citadel',
    floorPalette: {
      base: '#0c0910',
      slab: '#16111e',
      bevel: '#241a30',
      crack: '#3b2112',
      fleckA: '#4d2b16',
      fleckB: '#261a36',
    },
    ambientColor: '#f59e0b',
    vignetteTint: 'rgba(217, 119, 6, 0.18)',
    xpMultiplier: 1.40,
    shardMultiplier: 1.42,
    enemyHpMult: 2.15,
    enemyDamageMult: 1.40,
    enemySpeedMult: 1.13,
    spawnIntervalMult: 0.78,
    attackCadenceMult: 0.80,
    eliteChanceMult: 1.50,
    bossHpMult: 2.75,
    bossDamageMult: 1.40,
    endgameRamp: 1.0,
    hazardKind: 'eruption',
    hazardInterval: 5.2,
    hazardDamageScale: 1.24,
    favoredArchetypes: ['bulwark', 'slag_titan', 'dread_sentinel', 'artillery', 'chrono_gear', 'umbral_reaver', 'goliath'],
    bossOrderBias: ['obsidian_monarch', 'iron_colossus', 'behemoth', 'ember_wyrm', 'warden'],
  },
  eclipse_cathedral: {
    id: 'eclipse_cathedral',
    name: 'Eclipse Cathedral',
    namePt: 'Catedral Eclipse',
    subtitlePt: 'VI · +58% XP · +62% Frag',
    descriptionPt:
      'Endgame Extremo: nave profanada sob eclipse astral. Enxames implacáveis, zonas amaldiçoadas frequentes e chefes com égis astral massiva.',
    floorStyle: 'eclipse_cathedral',
    floorPalette: {
      base: '#0d0816',
      slab: '#171026',
      bevel: '#26193d',
      crack: '#311a4d',
      fleckA: '#4c2670',
      fleckB: '#3b2f1c',
    },
    ambientColor: '#e879f9',
    vignetteTint: 'rgba(168, 85, 247, 0.20)',
    xpMultiplier: 1.58,
    shardMultiplier: 1.62,
    enemyHpMult: 3.15,
    enemyDamageMult: 1.56,
    enemySpeedMult: 1.17,
    spawnIntervalMult: 0.72,
    attackCadenceMult: 0.74,
    eliteChanceMult: 1.72,
    bossHpMult: 3.30,
    bossDamageMult: 1.55,
    endgameRamp: 1.38,
    hazardKind: 'cursed_zone',
    hazardInterval: 4.5,
    hazardDamageScale: 1.36,
    favoredArchetypes: ['void_eye', 'star_wraith', 'rift_hunter', 'fallen_acolyte', 'soul_drainer', 'umbral_reaver', 'dread_sentinel'],
    bossOrderBias: ['void_architect', 'entropy_weaver', 'chronos', 'scarlet_seraph', 'eclipse_sovereign'],
  },
  abyssal_throne: {
    id: 'abyssal_throne',
    name: 'Abyssal Throne',
    namePt: 'Trono Abissal',
    subtitlePt: 'VII · +80% XP · +90% Frag',
    descriptionPt:
      'O Sétimo Selo do Abismo. Tempestades elétricas constantes, cadência letal e soberanos finais que alcançam centenas de milhões de EHP.',
    floorStyle: 'abyssal_throne',
    floorPalette: {
      base: '#0b0509',
      slab: '#14090f',
      bevel: '#240f1a',
      crack: '#360c1a',
      fleckA: '#4a1423',
      fleckB: '#361f16',
    },
    ambientColor: '#ff387d',
    vignetteTint: 'rgba(190, 18, 60, 0.22)',
    xpMultiplier: 1.80,
    shardMultiplier: 1.90,
    enemyHpMult: 4.65,
    enemyDamageMult: 1.74,
    enemySpeedMult: 1.22,
    spawnIntervalMult: 0.66,
    attackCadenceMult: 0.68,
    eliteChanceMult: 1.92,
    bossHpMult: 3.95,
    bossDamageMult: 1.72,
    endgameRamp: 1.56,
    hazardKind: 'lightning_telegraph',
    hazardInterval: 3.9,
    hazardDamageScale: 1.48,
    favoredArchetypes: ['dread_sentinel', 'umbral_reaver', 'void_eye', 'slag_titan', 'star_wraith', 'blood_thrall', 'goliath'],
    bossOrderBias: ['scarlet_seraph', 'abyssal_leviathan', 'entropy_weaver', 'eclipse_sovereign'],
  },
};

export const INFINITE_ARENA_LIST: InfiniteArenaDefinition[] = [
  INFINITE_ARENAS.basalt_ruins,
  INFINITE_ARENAS.molten_foundry,
  INFINITE_ARENAS.fungal_grove,
  INFINITE_ARENAS.chaos,
  INFINITE_ARENAS.obsidian_citadel,
  INFINITE_ARENAS.eclipse_cathedral,
  INFINITE_ARENAS.abyssal_throne,
];
