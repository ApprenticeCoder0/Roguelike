import type { EnemyArchetype } from './types';

export type InfiniteArenaId = 'basalt_ruins' | 'molten_foundry' | 'fungal_grove';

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
  hazardKind: 'none' | 'ember_vent' | 'spore_cloud';
  favoredArchetypes: EnemyArchetype[];
  bossOrderBias?: string[];
}

export const INFINITE_ARENAS: Record<InfiniteArenaId, InfiniteArenaDefinition> = {
  basalt_ruins: {
    id: 'basalt_ruins',
    name: 'Basalt Ruins',
    namePt: 'Ruínas Basalto',
    subtitlePt: 'Arena Clássica',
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
    hazardKind: 'none',
    favoredArchetypes: ['crawler', 'stalker', 'spitter', 'goliath', 'bulwark', 'soul_drainer'],
  },
  molten_foundry: {
    id: 'molten_foundry',
    name: 'Molten Abyssal Foundry',
    namePt: 'Forja Abissal',
    subtitlePt: 'Vulcânica · +12% XP',
    descriptionPt:
      'Solo de ferro e brasa povoado por construtos blindados, atiradores infernais e fendas térmicas ocasionais.',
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
    hazardKind: 'ember_vent',
    favoredArchetypes: ['bulwark', 'artillery', 'crawler', 'leaper', 'chrono_gear', 'goliath'],
  },
  fungal_grove: {
    id: 'fungal_grove',
    name: 'Corrupted Spore Grove',
    namePt: 'Bosque Esporos',
    subtitlePt: 'Tóxica · +18% Frag',
    descriptionPt:
      'Solo musgoso e micélio bioluminescente dominado por enxames aracnídeos, portadores de praga e nuvens de esporos.',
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
    hazardKind: 'spore_cloud',
    favoredArchetypes: ['plague_carrier', 'brood_weaver', 'spitter', 'stalker', 'summoner', 'leaper'],
  },
};

export const INFINITE_ARENA_LIST: InfiniteArenaDefinition[] = [
  INFINITE_ARENAS.basalt_ruins,
  INFINITE_ARENAS.molten_foundry,
  INFINITE_ARENAS.fungal_grove,
];
