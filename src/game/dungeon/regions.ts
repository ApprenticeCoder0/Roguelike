import { DungeonRegionId } from './types';

export interface DungeonRegionDef {
  id: DungeonRegionId;
  name: string;
  namePt: string;
  subtitlePt: string;
  descriptionPt: string;
  factionNamePt: string;
  bossNamePt: string;
  bossTitlePt: string;
  minibossNamePt: string;
  recommendedLevel: number;
  floorColors: {
    base: string;
    tileA: string;
    tileB: string;
    border: string;
    accent: string;
  };
  hazardType: 'spike_trap' | 'magma_vent' | 'spore_cloud';
  ambientTint: string;
  accentColor: string;
}

export const DUNGEON_REGIONS: Record<DungeonRegionId, DungeonRegionDef> = {
  buried_catacombs: {
    id: 'buried_catacombs',
    name: 'Catacombs of the Buried King',
    namePt: 'Catacumbas do Rei Sepulto',
    subtitlePt: 'Região I · Criptas & Ossuários Antigos',
    descriptionPt:
      'Galerias funerárias tomadas pelos Mortos do Rei Sepulto. Armadilhas de lanças rúnicas e guardiões blindados guardam os corredores.',
    factionNamePt: 'Mortos do Rei Sepulto',
    bossNamePt: 'Malakor, o Rei Sepulto',
    bossTitlePt: 'Soberano das Criptas Seladas',
    minibossNamePt: 'Carcereiro Ossuário',
    recommendedLevel: 1,
    floorColors: {
      base: '#100e12',
      tileA: '#19161d',
      tileB: '#141218',
      border: '#3b3245',
      accent: '#a78bfa',
    },
    hazardType: 'spike_trap',
    ambientTint: 'rgba(139, 92, 246, 0.08)',
    accentColor: '#a78bfa',
  },
  abyssal_forge: {
    id: 'abyssal_forge',
    name: 'Abyssal Forge',
    namePt: 'Forja Abissal',
    subtitlePt: 'Região II · Fundição Infernal & Construtos',
    descriptionPt:
      'Câmaras industriais de ferro derretido vigiadas por autômatos blindados, artilheiros de escória e fendas magmáticas.',
    factionNamePt: 'Construtos da Forja',
    bossNamePt: 'Vulkar, Arquiteto da Forja',
    bossTitlePt: 'Colosso da Bigorna Eterna',
    minibossNamePt: 'Guardião da Caldeira',
    recommendedLevel: 3,
    floorColors: {
      base: '#170d0a',
      tileA: '#24140f',
      tileB: '#1c100c',
      border: '#5c2b1c',
      accent: '#f97316',
    },
    hazardType: 'magma_vent',
    ambientTint: 'rgba(249, 115, 22, 0.1)',
    accentColor: '#f97316',
  },
  fungal_forest: {
    id: 'fungal_forest',
    name: 'Corrupted Fungal Forest',
    namePt: 'Floresta Fúngica Corrompida',
    subtitlePt: 'Região III · Micélio Vivo & Aberrações',
    descriptionPt:
      'Bosque subterrâneo sufocado por esporos bioluminescentes, invocadores simbióticos e aberrações explosivas.',
    factionNamePt: 'Aberrações Fúngicas',
    bossNamePt: 'Sporath, Mãe Micélia',
    bossTitlePt: 'Matriarca da Praga Viva',
    minibossNamePt: 'Colosso Esporado',
    recommendedLevel: 5,
    floorColors: {
      base: '#0a1410',
      tileA: '#102119',
      tileB: '#0c1a14',
      border: '#244f3c',
      accent: '#4ade80',
    },
    hazardType: 'spore_cloud',
    ambientTint: 'rgba(74, 222, 128, 0.09)',
    accentColor: '#4ade80',
  },
};

export const DUNGEON_REGION_LIST: DungeonRegionDef[] = [
  DUNGEON_REGIONS.buried_catacombs,
  DUNGEON_REGIONS.abyssal_forge,
  DUNGEON_REGIONS.fungal_forest,
];
