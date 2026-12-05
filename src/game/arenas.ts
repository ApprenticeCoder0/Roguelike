import type { EnemyArchetype } from './types';

export type InfiniteArenaId = 'basalt_ruins' | 'molten_foundry' | 'fungal_grove' | 'chaos';

export interface InfiniteArenaDefinition {
  id: InfiniteArenaId;
  name: string;
  namePt: string;
  subtitlePt: string;
  descriptionPt: string;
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
  hazardKind: 'none' | 'fire_patch' | 'poison_pool' | 'cursed_zone';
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
    subtitlePt: 'Clássica · 1.0x',
    descriptionPt:
      'Lajes antigas banhadas pela Lua de Sangue. Progressão clássica balanceada com todas as raças do abismo.',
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
    subtitlePt: '+12% XP · +5% Frag',
    descriptionPt:
      'Solo de ferro e brasa com hordas mais densas, projéteis velozes, chefes blindados e fendas ígneas periódicas.',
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
    shardMultiplier: 1.05,
    enemyHpMult: 1.18,
    enemyDamageMult: 1.14,
    enemySpeedMult: 1.07,
    spawnIntervalMult: 0.90,
    attackCadenceMult: 0.88,
    eliteChanceMult: 1.18,
    bossHpMult: 1.22,
    bossDamageMult: 1.15,
    hazardKind: 'fire_patch',
    hazardInterval: 6.5,
    hazardDamageScale: 1.0,
    favoredArchetypes: ['bulwark', 'artillery', 'crawler', 'leaper', 'chrono_gear', 'goliath', 'slag_titan'],
  },
  fungal_grove: {
    id: 'fungal_grove',
    name: 'Corrupted Spore Grove',
    namePt: 'Bosque Esporos',
    subtitlePt: '+5% XP · +18% Frag',
    descriptionPt:
      'Micélio tóxico com enxames ágeis, maior pressão de elites e poças de esporos corrosivos durante o combate.',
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
    xpMultiplier: 1.05,
    shardMultiplier: 1.18,
    enemyHpMult: 1.14,
    enemyDamageMult: 1.12,
    enemySpeedMult: 1.10,
    spawnIntervalMult: 0.88,
    attackCadenceMult: 0.90,
    eliteChanceMult: 1.22,
    bossHpMult: 1.18,
    bossDamageMult: 1.12,
    hazardKind: 'poison_pool',
    hazardInterval: 6.0,
    hazardDamageScale: 0.95,
    favoredArchetypes: ['plague_carrier', 'brood_weaver', 'spitter', 'stalker', 'summoner', 'leaper', 'blight_hound', 'thorn_stalker'],
  },
  chaos: {
    id: 'chaos',
    name: 'CHAOS',
    namePt: 'CHAOS',
    subtitlePt: '2x Classe/Raça · +20% XP',
    descriptionPt:
      'Modificador CHAOS: seus bônus de Classe e Raça valem 2x desde o início, porém a cada 5 ondas a vida dos monstros cresce aleatoriamente.',
    floorPalette: {
      base: '#120816',
      slab: '#1b0d22',
      bevel: '#2e1639',
      crack: '#4a1026',
      fleckA: '#9333ea',
      fleckB: '#be123c',
    },
    ambientColor: '#c084fc',
    vignetteTint: 'rgba(147, 51, 234, 0.16)',
    xpMultiplier: 1.20,
    shardMultiplier: 1.22,
    enemyHpMult: 1.22,
    enemyDamageMult: 1.16,
    enemySpeedMult: 1.08,
    spawnIntervalMult: 0.88,
    attackCadenceMult: 0.88,
    eliteChanceMult: 1.25,
    bossHpMult: 1.28,
    bossDamageMult: 1.18,
    hazardKind: 'cursed_zone',
    hazardInterval: 7.5,
    hazardDamageScale: 1.05,
    doubleBaseStats: true,
    chaosScalingIntervalWaves: 5,
    favoredArchetypes: ['rift_hunter', 'star_wraith', 'soul_drainer', 'chrono_gear', 'leaper', 'artillery', 'umbral_reaver', 'void_eye', 'dread_sentinel'],
  },
};

export const INFINITE_ARENA_LIST: InfiniteArenaDefinition[] = [
  INFINITE_ARENAS.basalt_ruins,
  INFINITE_ARENAS.molten_foundry,
  INFINITE_ARENAS.fungal_grove,
  INFINITE_ARENAS.chaos,
];
