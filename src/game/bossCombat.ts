import type { BossArchetype } from './types';

export type BossAttackCategory =
  | 'direct'
  | 'area'
  | 'pursuit'
  | 'space_control'
  | 'pressure'
  | 'special'
  | 'mobility'
  | 'summon';

export type BossComplexityTier =
  | 'early'
  | 'intermediate'
  | 'advanced'
  | 'endgame'
  | 'supreme';

export type BossRangeBand = 'any' | 'close' | 'mid' | 'far';

export interface BossPatternDefinition {
  id: string;
  namePt: string;
  categories: BossAttackCategory[];
  kind: 'PRIMARY' | 'SPECIAL';
  minPhase: number;
  maxPhase?: number;
  preferredRange: BossRangeBand;
  telegraphDuration: number; // Base readable warning duration in seconds
  castRecovery: number; // Post-cast recovery window in seconds
  cooldown: number; // Minimum seconds before this exact pattern can repeat
  weight: number;
  comboFollowUpId?: string;
  comboDelay?: number; // Short gap before follow-up telegraph starts
  vulnerableAfter?: number; // Punish window in seconds after heavy commits
  isDangerousSpecial?: boolean;
}

export interface BossPhaseConfig {
  phase: number;
  hpThreshold: number; // Transition triggers when hp <= maxHp * hpThreshold
  labelPt: string;
  bannerTextPt: string;
  shieldRatio: number; // Barrier shield added on phase break (not permanent invulnerability)
  cadenceMult: number; // < 1 means shorter walk gaps between moves
  speedMult: number; // Movement speed scale in this phase
  projSpeedMult: number; // Projectile speed scale in this phase
  transitionDuration: number; // Brief visual transformation burst window (seconds)
  auraColor: string;
}

export interface BossCombatProfile {
  archetype: BossArchetype;
  complexity: BossComplexityTier;
  identityPt: string;
  maxPhases: number;
  walkGapBase: number;
  specialEveryAttacks: number;
  phases: BossPhaseConfig[];
  patterns: BossPatternDefinition[];
}

export const MIN_LEGIBLE_TELEGRAPH_PRIMARY = 0.7;
export const MIN_LEGIBLE_TELEGRAPH_SPECIAL = 0.92;

const singlePhaseDefault = (auraColor: string): BossPhaseConfig[] => [
  {
    phase: 1,
    hpThreshold: 1.0,
    labelPt: 'Fase Única',
    bannerTextPt: '',
    shieldRatio: 0,
    cadenceMult: 1.0,
    speedMult: 1.0,
    projSpeedMult: 1.0,
    transitionDuration: 0,
    auraColor,
  },
];

const twoPhaseProfile = (
  p1Aura: string,
  p2Label: string,
  p2Banner: string,
  p2Aura: string,
  shieldRatio = 0.18
): BossPhaseConfig[] => [
  {
    phase: 1,
    hpThreshold: 1.0,
    labelPt: 'Fase I',
    bannerTextPt: '',
    shieldRatio: 0,
    cadenceMult: 1.0,
    speedMult: 1.0,
    projSpeedMult: 1.0,
    transitionDuration: 0,
    auraColor: p1Aura,
  },
  {
    phase: 2,
    hpThreshold: 0.55,
    labelPt: p2Label,
    bannerTextPt: p2Banner,
    shieldRatio,
    cadenceMult: 0.78,
    speedMult: 1.12,
    projSpeedMult: 1.08,
    transitionDuration: 0.72,
    auraColor: p2Aura,
  },
];

const threePhaseEndgameProfile = (
  p1Aura: string,
  p2Label: string,
  p2Banner: string,
  p2Aura: string,
  p3Label: string,
  p3Banner: string,
  p3Aura: string
): BossPhaseConfig[] => [
  {
    phase: 1,
    hpThreshold: 1.0,
    labelPt: 'Fase I',
    bannerTextPt: '',
    shieldRatio: 0,
    cadenceMult: 1.0,
    speedMult: 1.0,
    projSpeedMult: 1.0,
    transitionDuration: 0,
    auraColor: p1Aura,
  },
  {
    phase: 2,
    hpThreshold: 0.62,
    labelPt: p2Label,
    bannerTextPt: p2Banner,
    shieldRatio: 0.2,
    cadenceMult: 0.82,
    speedMult: 1.1,
    projSpeedMult: 1.08,
    transitionDuration: 0.75,
    auraColor: p2Aura,
  },
  {
    phase: 3,
    hpThreshold: 0.28,
    labelPt: p3Label,
    bannerTextPt: p3Banner,
    shieldRatio: 0.16,
    cadenceMult: 0.7,
    speedMult: 1.2,
    projSpeedMult: 1.14,
    transitionDuration: 0.85,
    auraColor: p3Aura,
  },
];

export const BOSS_COMBAT_PROFILES: Record<BossArchetype, BossCombatProfile> = {
  // =========================================================================
  // EARLY BOSSES (Tier I..III — 1 Phase, 3+ distinct attacks & combo chains)
  // =========================================================================
  wraith: {
    archetype: 'wraith',
    complexity: 'early',
    identityPt: 'Caçador furtivo espectral que flanqueia com passos sombrios e foices boomerang.',
    maxPhases: 1,
    walkGapBase: 2.15,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#47c98a'),
    patterns: [
      {
        id: 'wraith_boomerang_scythes',
        namePt: 'Foices Boomerang Preditivas',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.85,
        castRecovery: 0.45,
        cooldown: 2.0,
        weight: 1.2,
      },
      {
        id: 'wraith_spectral_step',
        namePt: 'Passo Espectral de Flanco',
        categories: ['mobility'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.78,
        castRecovery: 0.3,
        cooldown: 5.5,
        weight: 1.1,
        comboFollowUpId: 'wraith_guillotine_x',
        comboDelay: 0.38,
      },
      {
        id: 'wraith_reap_arc',
        namePt: 'Ceifa Crescentina Próxima',
        categories: ['area', 'direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.82,
        castRecovery: 0.55,
        cooldown: 4.0,
        weight: 1.15,
        vulnerableAfter: 0.9,
      },
      {
        id: 'wraith_guillotine_x',
        namePt: 'Guilhotina em X + Retorno Letal',
        categories: ['area', 'special', 'pressure'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.05,
        castRecovery: 0.65,
        cooldown: 6.5,
        weight: 1.0,
        vulnerableAfter: 1.1,
        isDangerousSpecial: true,
      },
    ],
  },

  seraph: {
    archetype: 'seraph',
    complexity: 'early',
    identityPt: 'Artilheiro celestial que sela rotas com cruzes solares e leques de lanças.',
    maxPhases: 1,
    walkGapBase: 2.2,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#d9a74a'),
    patterns: [
      {
        id: 'seraph_solar_cross',
        namePt: 'Cruz Solar Travada no Alvo',
        categories: ['area', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.9,
        castRecovery: 0.45,
        cooldown: 3.0,
        weight: 1.2,
        comboFollowUpId: 'seraph_golden_fan',
        comboDelay: 0.45,
      },
      {
        id: 'seraph_golden_fan',
        namePt: 'Salva de Lanças Douradas',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.8,
        castRecovery: 0.45,
        cooldown: 2.4,
        weight: 1.15,
      },
      {
        id: 'seraph_halo_repulse',
        namePt: 'Repulsão do Halo Ardente',
        categories: ['area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.85,
        castRecovery: 0.5,
        cooldown: 5.0,
        weight: 1.2,
      },
      {
        id: 'seraph_divine_judgment',
        namePt: 'Julgamento das Lanças Celestiais',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.1,
        castRecovery: 0.7,
        cooldown: 7.0,
        weight: 1.0,
        vulnerableAfter: 1.0,
        isDangerousSpecial: true,
      },
    ],
  },

  iron_colossus: {
    archetype: 'iron_colossus',
    complexity: 'early',
    identityPt: 'Colosso blindado lento que combina investidas pesadas com terremotos telegrafados.',
    maxPhases: 1,
    walkGapBase: 2.35,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#d96b27'),
    patterns: [
      {
        id: 'colossus_seismic_slam',
        namePt: 'Impacto Sísmico Telegrafado',
        categories: ['area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.96,
        castRecovery: 0.55,
        cooldown: 3.5,
        weight: 1.3,
        vulnerableAfter: 1.1,
      },
      {
        id: 'colossus_anvil_barrage',
        namePt: 'Descarga de Bigorna em Leque',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.88,
        castRecovery: 0.45,
        cooldown: 3.0,
        weight: 1.15,
      },
      {
        id: 'colossus_armored_charge',
        namePt: 'Investida Blindada',
        categories: ['mobility', 'pursuit'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.95,
        castRecovery: 0.35,
        cooldown: 5.5,
        weight: 1.1,
        comboFollowUpId: 'colossus_forge_quake',
        comboDelay: 0.35,
      },
      {
        id: 'colossus_forge_quake',
        namePt: 'Onda de Choque da Forja',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.02,
        castRecovery: 0.75,
        cooldown: 7.0,
        weight: 1.0,
        vulnerableAfter: 1.65,
        isDangerousSpecial: true,
      },
    ],
  },

  pontiff: {
    archetype: 'pontiff',
    complexity: 'early',
    identityPt: 'Inquisidor rúnico que fecha corredores e guia pilares na rota de fuga.',
    maxPhases: 1,
    walkGapBase: 2.25,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#5ce1f2'),
    patterns: [
      {
        id: 'pontiff_escape_pillars',
        namePt: 'Pilares Rúnicos na Rota de Fuga',
        categories: ['pursuit', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.92,
        castRecovery: 0.45,
        cooldown: 3.2,
        weight: 1.25,
      },
      {
        id: 'pontiff_inquisition_ring',
        namePt: 'Orbes Rúnicos Acelerados',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.84,
        castRecovery: 0.45,
        cooldown: 2.8,
        weight: 1.15,
      },
      {
        id: 'pontiff_closed_cathedral',
        namePt: 'Catedral Fechada (Corredor Sagrado)',
        categories: ['space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.08,
        castRecovery: 0.65,
        cooldown: 6.5,
        weight: 1.0,
        comboFollowUpId: 'pontiff_inquisition_ring',
        comboDelay: 0.42,
        vulnerableAfter: 1.0,
        isDangerousSpecial: true,
      },
    ],
  },

  // =========================================================================
  // INTERMEDIATE BOSSES (Tier IV..VI — 1 Phase, 4 patterns & tactical combos)
  // =========================================================================
  behemoth: {
    archetype: 'behemoth',
    complexity: 'intermediate',
    identityPt: 'Behemoth de magma com investidas devastadoras encadeadas a terremotos e fissuras.',
    maxPhases: 1,
    walkGapBase: 2.1,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#f27d24'),
    patterns: [
      {
        id: 'behemoth_brutal_rush',
        namePt: 'Investida Brutal',
        categories: ['mobility', 'pursuit'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.88,
        castRecovery: 0.3,
        cooldown: 4.5,
        weight: 1.25,
        comboFollowUpId: 'behemoth_magma_slam',
        comboDelay: 0.32,
      },
      {
        id: 'behemoth_magma_slam',
        namePt: 'Esmagamento Vulcânico',
        categories: ['area', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.9,
        castRecovery: 0.6,
        cooldown: 3.5,
        weight: 1.2,
        vulnerableAfter: 1.35,
      },
      {
        id: 'behemoth_shard_cone',
        namePt: 'Sopro de Estilhaços Ígneos',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.82,
        castRecovery: 0.45,
        cooldown: 2.8,
        weight: 1.15,
      },
      {
        id: 'behemoth_volcanic_rain',
        namePt: 'Terremoto & Chuva de Magma',
        categories: ['special', 'area', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.08,
        castRecovery: 0.7,
        cooldown: 6.8,
        weight: 1.0,
        vulnerableAfter: 1.5,
        isDangerousSpecial: true,
      },
    ],
  },

  brood_matriarch: {
    archetype: 'brood_matriarch',
    complexity: 'intermediate',
    identityPt: 'Mãe do enxame que semeia casulos na arena enquanto pressiona com anéis tóxicos.',
    maxPhases: 1,
    walkGapBase: 2.15,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#84cc16'),
    patterns: [
      {
        id: 'matriarch_brood_cocoons',
        namePt: 'Ovos de Prole Venenosa',
        categories: ['summon', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.92,
        castRecovery: 0.45,
        cooldown: 5.5,
        weight: 1.15,
        comboFollowUpId: 'matriarch_acid_volley',
        comboDelay: 0.42,
      },
      {
        id: 'matriarch_acid_volley',
        namePt: 'Rajada Ácida de Enxame',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.8,
        castRecovery: 0.45,
        cooldown: 2.6,
        weight: 1.25,
      },
      {
        id: 'matriarch_hive_surge',
        namePt: 'Bote & Teia de Enxame',
        categories: ['mobility', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.86,
        castRecovery: 0.45,
        cooldown: 5.0,
        weight: 1.05,
      },
      {
        id: 'matriarch_spore_nova',
        namePt: 'Nova de Esporos Tóxicos',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.05,
        castRecovery: 0.65,
        cooldown: 6.5,
        weight: 1.0,
        vulnerableAfter: 1.0,
        isDangerousSpecial: true,
      },
    ],
  },

  arachne: {
    archetype: 'arachne',
    complexity: 'intermediate',
    identityPt: 'Emboscadora ágil que restringe rotas com teias e poças antes de desferir o bote.',
    maxPhases: 1,
    walkGapBase: 1.95,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#6ce856'),
    patterns: [
      {
        id: 'arachne_acid_nests',
        namePt: 'Ninhos Ácidos na Rota',
        categories: ['area', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.84,
        castRecovery: 0.4,
        cooldown: 3.5,
        weight: 1.2,
      },
      {
        id: 'arachne_brood_spit',
        namePt: 'Leque de Presas Peçonhentas',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.78,
        castRecovery: 0.4,
        cooldown: 2.5,
        weight: 1.2,
      },
      {
        id: 'arachne_fang_lunge',
        namePt: 'Bote Predatório com Veneno',
        categories: ['mobility', 'direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.82,
        castRecovery: 0.45,
        cooldown: 4.5,
        weight: 1.2,
      },
      {
        id: 'arachne_widow_ambush',
        namePt: 'Emboscada da Viúva (Teia + Bote)',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.02,
        castRecovery: 0.45,
        cooldown: 6.5,
        weight: 1.0,
        comboFollowUpId: 'arachne_fang_lunge',
        comboDelay: 0.36,
        isDangerousSpecial: true,
      },
    ],
  },

  storm_tyrant: {
    archetype: 'storm_tyrant',
    complexity: 'intermediate',
    identityPt: 'Senhor dos raios focado em zonas elétricas encadeadas e feixes voltaicos rápidos.',
    maxPhases: 1,
    walkGapBase: 2.0,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#facc15'),
    patterns: [
      {
        id: 'tyrant_thunder_cage',
        namePt: 'Prisão de Relâmpagos',
        categories: ['area', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.9,
        castRecovery: 0.45,
        cooldown: 3.5,
        weight: 1.2,
      },
      {
        id: 'tyrant_voltaic_fan',
        namePt: 'Leque Voltaico Triplo',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.78,
        castRecovery: 0.4,
        cooldown: 2.6,
        weight: 1.25,
      },
      {
        id: 'tyrant_arc_pursuit',
        namePt: 'Raios Perseguidores em Vetor',
        categories: ['pursuit', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.88,
        castRecovery: 0.45,
        cooldown: 4.5,
        weight: 1.1,
      },
      {
        id: 'tyrant_storm_cross',
        namePt: 'Tempestade em Cruz + Choque',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.05,
        castRecovery: 0.65,
        cooldown: 6.5,
        weight: 1.0,
        vulnerableAfter: 1.0,
        isDangerousSpecial: true,
      },
    ],
  },

  glacier: {
    archetype: 'glacier',
    complexity: 'intermediate',
    identityPt: 'Monarca glacial de controle que ergue prisões de gelo e detona estilhaços.',
    maxPhases: 1,
    walkGapBase: 2.05,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#90e0ef'),
    patterns: [
      {
        id: 'glacier_ice_lances',
        namePt: 'Lanças de Gelo de Alta Velocidade',
        categories: ['direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.8,
        castRecovery: 0.42,
        cooldown: 2.5,
        weight: 1.25,
      },
      {
        id: 'glacier_permafrost_cross',
        namePt: 'Cruz de Permafrost',
        categories: ['area', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.9,
        castRecovery: 0.48,
        cooldown: 4.2,
        weight: 1.15,
      },
      {
        id: 'glacier_glacial_prison',
        namePt: 'Prisão Glacial (Cerco)',
        categories: ['space_control', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 1.0,
        castRecovery: 0.35,
        cooldown: 6.2,
        weight: 1.1,
        comboFollowUpId: 'glacier_shatter_nova',
        comboDelay: 0.35,
        isDangerousSpecial: true,
      },
      {
        id: 'glacier_shatter_nova',
        namePt: 'Estilhaçamento Glacial Radial',
        categories: ['special', 'pressure'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.96,
        castRecovery: 0.65,
        cooldown: 6.5,
        weight: 0.95,
        vulnerableAfter: 1.1,
        isDangerousSpecial: true,
      },
    ],
  },

  grave_sovereign: {
    archetype: 'grave_sovereign',
    complexity: 'intermediate',
    identityPt: 'Rei necromante que ergue guarda ossuária enquanto fecha áreas com maldições.',
    maxPhases: 1,
    walkGapBase: 2.15,
    specialEveryAttacks: 3,
    phases: singlePhaseDefault('#34d399'),
    patterns: [
      {
        id: 'grave_unholy_guard',
        namePt: 'Zona Profana + Guarda Ossuária',
        categories: ['summon', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.92,
        castRecovery: 0.5,
        cooldown: 6.0,
        weight: 1.15,
        comboFollowUpId: 'grave_necrotic_fan',
        comboDelay: 0.45,
      },
      {
        id: 'grave_necrotic_fan',
        namePt: 'Leque Necrótico Duplo',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.82,
        castRecovery: 0.45,
        cooldown: 2.8,
        weight: 1.25,
      },
      {
        id: 'grave_crypt_pillars',
        namePt: 'Erupções Triangulares da Cripta',
        categories: ['area', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.94,
        castRecovery: 0.48,
        cooldown: 4.4,
        weight: 1.15,
      },
      {
        id: 'grave_soul_harvest',
        namePt: 'Colheita de Almas da Tumba',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 1.05,
        castRecovery: 0.65,
        cooldown: 6.8,
        weight: 1.1,
        vulnerableAfter: 1.1,
        isDangerousSpecial: true,
      },
    ],
  },

  // =========================================================================
  // ADVANCED BOSSES (Tier VII..IX — 2 Phases with genuine Phase II unlocks!)
  // =========================================================================
  tempest: {
    archetype: 'tempest',
    complexity: 'advanced',
    identityPt: 'Arconte velocista de raios; Fase II libera teleporte duplo e sobrecarga cruzada.',
    maxPhases: 2,
    walkGapBase: 1.85,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#ffe64d',
      'Sobrecarga Astral',
      'VOLTARIS — FASE II: SOBRECARGA ASTRAL!',
      '#38bdf8',
      0.18
    ),
    patterns: [
      {
        id: 'tempest_predictive_thunder',
        namePt: 'Trovão Preditivo + Feixe',
        categories: ['direct', 'pursuit'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.78,
        castRecovery: 0.4,
        cooldown: 2.6,
        weight: 1.2,
      },
      {
        id: 'tempest_blink_flank',
        namePt: 'Passo Relâmpago + Flanqueio',
        categories: ['mobility', 'direct'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.92,
        castRecovery: 0.48,
        cooldown: 5.2,
        weight: 1.15,
        comboFollowUpId: 'tempest_voltaic_burst',
        comboDelay: 0.34,
        isDangerousSpecial: true,
      },
      {
        id: 'tempest_voltaic_burst',
        namePt: 'Rajada Voltaica Concentrada',
        categories: ['pressure', 'direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.75,
        castRecovery: 0.42,
        cooldown: 2.5,
        weight: 1.1,
      },
      {
        id: 'tempest_double_crossfire',
        namePt: 'Flanqueio Duplo + Campo Elétrico',
        categories: ['mobility', 'space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 0.95,
        castRecovery: 0.55,
        cooldown: 6.2,
        weight: 1.35,
        vulnerableAfter: 0.9,
        isDangerousSpecial: true,
      },
      {
        id: 'tempest_chain_overload',
        namePt: 'Sobrecarga em Cadeia Quádrupla',
        categories: ['area', 'pressure'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'close',
        telegraphDuration: 0.94,
        castRecovery: 0.55,
        cooldown: 5.5,
        weight: 1.25,
        isDangerousSpecial: true,
      },
    ],
  },

  rift_stalker: {
    archetype: 'rift_stalker',
    complexity: 'advanced',
    identityPt: 'Predador dimensional; Fase II dobra o espaço com ecos e singularidades.',
    maxPhases: 2,
    walkGapBase: 1.9,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#c084fc',
      'Fenda Abissal',
      'PREDADOR DA FENDA — FASE II: FENDA ABISSAL!',
      '#e879f9',
      0.18
    ),
    patterns: [
      {
        id: 'rift_dimensional_leap',
        namePt: 'Salto Dimensional Telegrafado',
        categories: ['mobility', 'pursuit'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.86,
        castRecovery: 0.42,
        cooldown: 4.5,
        weight: 1.2,
        comboFollowUpId: 'rift_twin_slash',
        comboDelay: 0.32,
        vulnerableAfter: 0.95,
      },
      {
        id: 'rift_twin_slash',
        namePt: 'Corte em Tesoura do Vazio',
        categories: ['direct', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.78,
        castRecovery: 0.45,
        cooldown: 3.0,
        weight: 1.2,
      },
      {
        id: 'rift_void_nova',
        namePt: 'Nova do Vazio',
        categories: ['pressure', 'special'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.96,
        castRecovery: 0.55,
        cooldown: 5.6,
        weight: 1.05,
        isDangerousSpecial: true,
      },
      {
        id: 'rift_echo_ambush',
        namePt: 'Emboscada com Ecos da Fenda',
        categories: ['mobility', 'area', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 0.96,
        castRecovery: 0.58,
        cooldown: 6.4,
        weight: 1.35,
        vulnerableAfter: 1.0,
        isDangerousSpecial: true,
      },
      {
        id: 'rift_singularity_pull',
        namePt: 'Colapso da Singularidade',
        categories: ['space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'mid',
        telegraphDuration: 1.02,
        castRecovery: 0.65,
        cooldown: 7.0,
        weight: 1.25,
        isDangerousSpecial: true,
      },
    ],
  },

  bloodlord: {
    archetype: 'bloodlord',
    complexity: 'advanced',
    identityPt: 'Lorde vampírico teleguiado e drenador; Fase II abre sifões duplos e chuva escarlate.',
    maxPhases: 2,
    walkGapBase: 1.9,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#ff5c6c',
      'Frenesi Hemorrágico',
      'MALAKOR — FASE II: FRENESI HEMORRÁGICO!',
      '#dc2626',
      0.18
    ),
    patterns: [
      {
        id: 'bloodlord_homing_swarm',
        namePt: 'Enxame de Orbes Teleguiados',
        categories: ['pursuit', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.8,
        castRecovery: 0.42,
        cooldown: 2.8,
        weight: 1.25,
      },
      {
        id: 'bloodlord_bat_dash',
        namePt: 'Investida de Névoa Carmesim',
        categories: ['mobility', 'direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.84,
        castRecovery: 0.45,
        cooldown: 4.6,
        weight: 1.15,
        comboFollowUpId: 'bloodlord_crimson_siphon',
        comboDelay: 0.36,
      },
      {
        id: 'bloodlord_crimson_siphon',
        namePt: 'Sifão Carmesim (Drena & Cura)',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 1.0,
        castRecovery: 0.6,
        cooldown: 6.0,
        weight: 1.1,
        vulnerableAfter: 1.0,
        isDangerousSpecial: true,
      },
      {
        id: 'bloodlord_twin_siphon',
        namePt: 'Sifão Duplo + Anel de Sangue',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.04,
        castRecovery: 0.65,
        cooldown: 6.8,
        weight: 1.35,
        isDangerousSpecial: true,
      },
      {
        id: 'bloodlord_crimson_rain',
        namePt: 'Chuva de Lanças Vampíricas',
        categories: ['pressure', 'direct'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'far',
        telegraphDuration: 0.94,
        castRecovery: 0.55,
        cooldown: 5.5,
        weight: 1.25,
        isDangerousSpecial: true,
      },
    ],
  },

  ember_wyrm: {
    archetype: 'ember_wyrm',
    complexity: 'advanced',
    identityPt: 'Serpe ígnea reformulada com rasantes flamejantes, sopro cônico e chuva de meteoros.',
    maxPhases: 2,
    walkGapBase: 1.88,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#f97316',
      'Incêndio Dracônico',
      'SERPE DAS BRASAS — FASE II: INCÊNDIO DRACÔNICO!',
      '#ef4444',
      0.18
    ),
    patterns: [
      {
        id: 'wyrm_cinder_breath',
        namePt: 'Sopro Cônico das Brasas',
        categories: ['direct', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.88,
        castRecovery: 0.48,
        cooldown: 3.0,
        weight: 1.25,
      },
      {
        id: 'wyrm_flame_slither',
        namePt: 'Investida em Rastro de Magma',
        categories: ['mobility', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.86,
        castRecovery: 0.42,
        cooldown: 4.5,
        weight: 1.2,
        comboFollowUpId: 'wyrm_magma_ring',
        comboDelay: 0.34,
      },
      {
        id: 'wyrm_magma_ring',
        namePt: 'Anel de Ondas Vulcânicas',
        categories: ['area', 'special'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.98,
        castRecovery: 0.55,
        cooldown: 5.5,
        weight: 1.05,
        isDangerousSpecial: true,
      },
      {
        id: 'wyrm_meteor_eruption',
        namePt: 'Erupção de Crateras Dracônicas',
        categories: ['special', 'space_control', 'area'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.06,
        castRecovery: 0.65,
        cooldown: 6.8,
        weight: 1.4,
        vulnerableAfter: 1.05,
        isDangerousSpecial: true,
      },
      {
        id: 'wyrm_infernal_dive',
        namePt: 'Mergulho Infernal + Nova de Brasas',
        categories: ['mobility', 'pressure', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'far',
        telegraphDuration: 0.95,
        castRecovery: 0.6,
        cooldown: 6.2,
        weight: 1.3,
        vulnerableAfter: 1.15,
        isDangerousSpecial: true,
      },
    ],
  },

  obsidian_monarch: {
    archetype: 'obsidian_monarch',
    complexity: 'advanced',
    identityPt: 'Monarca sísmico blindado; Fase II detona terremotos duplos em estrela diagonal.',
    maxPhases: 2,
    walkGapBase: 1.92,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#f59e0b',
      'Égide Sísmica',
      'MALAKAR — FASE II: ÉGIDE DE OBSIDIANA!',
      '#e63946',
      0.2
    ),
    patterns: [
      {
        id: 'monarch_tectonic_lances',
        namePt: 'Lanças Tectônicas Triplas',
        categories: ['direct', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.85,
        castRecovery: 0.48,
        cooldown: 2.8,
        weight: 1.2,
      },
      {
        id: 'monarch_seismic_aegis',
        namePt: 'Égide Rúnica + Onda Sísmica',
        categories: ['area', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.94,
        castRecovery: 0.55,
        cooldown: 4.8,
        weight: 1.2,
        vulnerableAfter: 1.0,
      },
      {
        id: 'monarch_double_quake',
        namePt: 'Terremoto Duplo em Cruz',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.05,
        castRecovery: 0.68,
        cooldown: 6.2,
        weight: 1.05,
        vulnerableAfter: 1.2,
        isDangerousSpecial: true,
      },
      {
        id: 'monarch_obsidian_cage',
        namePt: 'Coroa de Pilares Vulcânicos',
        categories: ['space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.04,
        castRecovery: 0.65,
        cooldown: 6.8,
        weight: 1.35,
        vulnerableAfter: 1.25,
        isDangerousSpecial: true,
      },
      {
        id: 'monarch_molten_rush',
        namePt: 'Carga de Obsidiana Fundida',
        categories: ['mobility', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 2,
        preferredRange: 'mid',
        telegraphDuration: 0.88,
        castRecovery: 0.5,
        cooldown: 5.0,
        weight: 1.2,
        comboFollowUpId: 'monarch_double_quake',
        comboDelay: 0.35,
      },
    ],
  },

  void_architect: {
    archetype: 'void_architect',
    complexity: 'advanced',
    identityPt: 'Arquiteto espacial que fecha corredores com grades; Fase II rotaciona matrizes e abre singularidades gêmeas.',
    maxPhases: 2,
    walkGapBase: 1.85,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#a855f7',
      'Geometria Quebrada',
      'ZALVETH — FASE II: GEOMETRIA QUEBRADA!',
      '#38bdf8',
      0.18
    ),
    patterns: [
      {
        id: 'architect_rift_grid',
        namePt: 'Grade Dimensional de Fendas',
        categories: ['space_control', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.94,
        castRecovery: 0.45,
        cooldown: 3.4,
        weight: 1.25,
      },
      {
        id: 'architect_void_volley',
        namePt: 'Salva de Orbes Espaciais',
        categories: ['direct', 'pursuit'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.78,
        castRecovery: 0.42,
        cooldown: 2.6,
        weight: 1.15,
      },
      {
        id: 'architect_singularity_collapse',
        namePt: 'Singularidade de Puxão + Raios',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.06,
        castRecovery: 0.65,
        cooldown: 6.4,
        weight: 1.05,
        isDangerousSpecial: true,
      },
      {
        id: 'architect_diagonal_lattice',
        namePt: 'Matriz Diagonal de Fendas',
        categories: ['space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.02,
        castRecovery: 0.55,
        cooldown: 6.0,
        weight: 1.35,
        comboFollowUpId: 'architect_void_volley',
        comboDelay: 0.36,
        isDangerousSpecial: true,
      },
      {
        id: 'architect_twin_paradox',
        namePt: 'Singularidades Gêmeas do Vazio',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'mid',
        telegraphDuration: 1.08,
        castRecovery: 0.7,
        cooldown: 7.4,
        weight: 1.25,
        isDangerousSpecial: true,
      },
    ],
  },

  scarlet_seraph: {
    archetype: 'scarlet_seraph',
    complexity: 'advanced',
    identityPt: 'Valquíria sangrenta ultraveloz; Fase II combina rasantes aéreos e coroa de sifão.',
    maxPhases: 2,
    walkGapBase: 1.75,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#fb7185',
      'Coroa Escarlate',
      'SERAPHINA — FASE II: COROA DO ECLIPSE SANGRENTO!',
      '#e11d48',
      0.18
    ),
    patterns: [
      {
        id: 'scarlet_swoop_plumes',
        namePt: 'Voo Rasante & Plumas Sangrentas',
        categories: ['mobility', 'direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.82,
        castRecovery: 0.42,
        cooldown: 3.4,
        weight: 1.25,
      },
      {
        id: 'scarlet_feather_cone',
        namePt: 'Leque de Plumas Cortantes',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.78,
        castRecovery: 0.4,
        cooldown: 2.4,
        weight: 1.15,
      },
      {
        id: 'scarlet_crimson_crown',
        namePt: 'Coroa Carmesim (Sifão Duplo)',
        categories: ['special', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.02,
        castRecovery: 0.62,
        cooldown: 6.2,
        weight: 1.05,
        isDangerousSpecial: true,
      },
      {
        id: 'scarlet_triple_wing',
        namePt: 'Rasante Triplo + Crescente Boomerang',
        categories: ['mobility', 'pressure', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 0.96,
        castRecovery: 0.58,
        cooldown: 6.4,
        weight: 1.35,
        vulnerableAfter: 0.9,
        isDangerousSpecial: true,
      },
      {
        id: 'scarlet_blood_judgment',
        namePt: 'Julgamento Estelar Carmesim',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.06,
        castRecovery: 0.65,
        cooldown: 7.0,
        weight: 1.25,
        isDangerousSpecial: true,
      },
    ],
  },

  warden: {
    archetype: 'warden',
    complexity: 'advanced',
    identityPt: 'Guardião mecânico do relógio; Fase II acelera ponteiros quádruplos e travas temporais.',
    maxPhases: 2,
    walkGapBase: 1.88,
    specialEveryAttacks: 2,
    phases: twoPhaseProfile(
      '#d9a74a',
      'Descompasso Temporal',
      'KRONOS — FASE II: DESCOMPASSO TEMPORAL!',
      '#58c4d6',
      0.2
    ),
    patterns: [
      {
        id: 'warden_clock_hands',
        namePt: 'Ponteiros Giratórios em Cruz',
        categories: ['area', 'direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.88,
        castRecovery: 0.45,
        cooldown: 3.0,
        weight: 1.2,
      },
      {
        id: 'warden_gear_barrage',
        namePt: 'Salva de Engrenagens Precisas',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.8,
        castRecovery: 0.42,
        cooldown: 2.6,
        weight: 1.15,
      },
      {
        id: 'warden_temporal_paradox',
        namePt: 'Paradoxo Temporal (Zona Lenta)',
        categories: ['space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 1.02,
        castRecovery: 0.55,
        cooldown: 6.2,
        weight: 1.1,
        comboFollowUpId: 'warden_clock_hands',
        comboDelay: 0.36,
        isDangerousSpecial: true,
      },
      {
        id: 'warden_quad_sweep',
        namePt: 'Oito Ponteiros do Relógio',
        categories: ['special', 'area', 'pressure'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.04,
        castRecovery: 0.65,
        cooldown: 6.5,
        weight: 1.35,
        vulnerableAfter: 1.0,
        isDangerousSpecial: true,
      },
      {
        id: 'warden_time_lock_crush',
        namePt: 'Trava Temporal + Esmagamento',
        categories: ['space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'close',
        telegraphDuration: 1.02,
        castRecovery: 0.65,
        cooldown: 6.8,
        weight: 1.3,
        isDangerousSpecial: true,
      },
    ],
  },

  // =========================================================================
  // ENDGAME APEX BOSSES (3 Phases: Combate Inicial -> Intensificação -> Forma Suprema)
  // =========================================================================
  chronos: {
    archetype: 'chronos',
    complexity: 'endgame',
    identityPt: 'Oráculo cósmico de 3 fases; controla gravidade com buracos negros e colapsos estelares.',
    maxPhases: 3,
    walkGapBase: 1.8,
    specialEveryAttacks: 2,
    phases: threePhaseEndgameProfile(
      '#d957c8',
      'Convergência Astral',
      'ASTRALIS — FASE II: CONVERGÊNCIA ASTRAL!',
      '#4dd2ff',
      'Colapso da Constelação',
      'ASTRALIS — FASE III: COLAPSO CÓSMICO!',
      '#f43f5e'
    ),
    patterns: [
      {
        id: 'chronos_star_beams',
        namePt: 'Feixes Estelares Convergentes',
        categories: ['direct', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.86,
        castRecovery: 0.42,
        cooldown: 2.8,
        weight: 1.2,
      },
      {
        id: 'chronos_astral_missiles',
        namePt: 'Mísseis Orbitais Teleguiados',
        categories: ['pursuit', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.78,
        castRecovery: 0.4,
        cooldown: 2.6,
        weight: 1.15,
      },
      {
        id: 'chronos_astral_blink',
        namePt: 'Dobra Estelar Tática',
        categories: ['mobility'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'close',
        telegraphDuration: 0.84,
        castRecovery: 0.35,
        cooldown: 5.5,
        weight: 1.05,
        comboFollowUpId: 'chronos_star_beams',
        comboDelay: 0.34,
      },
      {
        id: 'chronos_black_hole',
        namePt: 'Buraco Negro Gravitacional',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.06,
        castRecovery: 0.55,
        cooldown: 6.4,
        weight: 1.3,
        comboFollowUpId: 'chronos_astral_missiles',
        comboDelay: 0.4,
        isDangerousSpecial: true,
      },
      {
        id: 'chronos_constellation_fan',
        namePt: 'Leque Híbrido da Constelação',
        categories: ['pressure', 'direct'],
        kind: 'PRIMARY',
        minPhase: 2,
        preferredRange: 'mid',
        telegraphDuration: 0.84,
        castRecovery: 0.48,
        cooldown: 4.2,
        weight: 1.2,
      },
      {
        id: 'chronos_supernova_collapse',
        namePt: 'Supernova do Oráculo (Fase III)',
        categories: ['special', 'area', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 3,
        preferredRange: 'any',
        telegraphDuration: 1.14,
        castRecovery: 0.75,
        cooldown: 7.4,
        weight: 1.5,
        vulnerableAfter: 1.2,
        isDangerousSpecial: true,
      },
    ],
  },

  abyssal_leviathan: {
    archetype: 'abyssal_leviathan',
    complexity: 'endgame',
    identityPt: 'Leviatã criogênico de 3 fases; inunda a arena com vórtices, icebergs e dilúvio glacial.',
    maxPhases: 3,
    walkGapBase: 1.82,
    specialEveryAttacks: 2,
    phases: threePhaseEndgameProfile(
      '#22d3ee',
      'Fúria Abissal',
      'KRAKORAX — FASE II: MARÉ DO ABISMO!',
      '#06b6d4',
      'Zero Absoluto',
      'KRAKORAX — FASE III: ZERO ABSOLUTO!',
      '#ecfeff'
    ),
    patterns: [
      {
        id: 'leviathan_tidal_wave',
        namePt: 'Maremoto Gélido Preditivo',
        categories: ['direct', 'area'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.86,
        castRecovery: 0.44,
        cooldown: 2.8,
        weight: 1.2,
      },
      {
        id: 'leviathan_cryo_spiral',
        namePt: 'Espiral de Lanças Abissais',
        categories: ['pressure', 'direct'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.82,
        castRecovery: 0.45,
        cooldown: 3.2,
        weight: 1.15,
      },
      {
        id: 'leviathan_glacial_vortex',
        namePt: 'Vórtice Glacial + Anel de Impacto',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.02,
        castRecovery: 0.58,
        cooldown: 6.0,
        weight: 1.1,
        isDangerousSpecial: true,
      },
      {
        id: 'leviathan_maelstrom_surge',
        namePt: 'Investida de Maremoto + Rastro Lento',
        categories: ['mobility', 'space_control'],
        kind: 'PRIMARY',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 0.9,
        castRecovery: 0.48,
        cooldown: 5.2,
        weight: 1.3,
        comboFollowUpId: 'leviathan_cryo_spiral',
        comboDelay: 0.36,
      },
      {
        id: 'leviathan_iceberg_eruption',
        namePt: 'Erupção de Icebergs Escalonada',
        categories: ['area', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.04,
        castRecovery: 0.65,
        cooldown: 6.6,
        weight: 1.3,
        isDangerousSpecial: true,
      },
      {
        id: 'leviathan_abyssal_deluge',
        namePt: 'Dilúvio do Zero Absoluto (Fase III)',
        categories: ['special', 'space_control', 'pressure'],
        kind: 'SPECIAL',
        minPhase: 3,
        preferredRange: 'any',
        telegraphDuration: 1.14,
        castRecovery: 0.78,
        cooldown: 7.5,
        weight: 1.5,
        vulnerableAfter: 1.25,
        isDangerousSpecial: true,
      },
    ],
  },

  entropy_weaver: {
    archetype: 'entropy_weaver',
    complexity: 'endgame',
    identityPt: 'Tecelã da entropia de 3 fases; entrelaça foices boomerang, distorção temporal e teias em tesoura.',
    maxPhases: 3,
    walkGapBase: 1.76,
    specialEveryAttacks: 2,
    phases: threePhaseEndgameProfile(
      '#e879f9',
      'Fio do Caos',
      'NYXIA — FASE II: FIOS DO CAOS!',
      '#a855f7',
      'Ruptura Total',
      'NYXIA — FASE III: RUPTURA DA ENTROPIA!',
      '#f43f5e'
    ),
    patterns: [
      {
        id: 'weaver_paradox_beams',
        namePt: 'Feixes Paradoxais Acelerados',
        categories: ['direct', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'mid',
        telegraphDuration: 0.82,
        castRecovery: 0.42,
        cooldown: 2.8,
        weight: 1.2,
      },
      {
        id: 'weaver_boomerang_threads',
        namePt: 'Fios Boomerang Cruzados',
        categories: ['direct', 'pursuit'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.82,
        castRecovery: 0.45,
        cooldown: 3.2,
        weight: 1.15,
      },
      {
        id: 'weaver_temporal_rupture',
        namePt: 'Ruptura Temporal (Lento + Singularidade)',
        categories: ['special', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.04,
        castRecovery: 0.58,
        cooldown: 6.4,
        weight: 1.1,
        isDangerousSpecial: true,
      },
      {
        id: 'weaver_entropy_blink',
        namePt: 'Translocação de Entropia',
        categories: ['mobility', 'area'],
        kind: 'PRIMARY',
        minPhase: 2,
        preferredRange: 'close',
        telegraphDuration: 0.84,
        castRecovery: 0.36,
        cooldown: 5.2,
        weight: 1.25,
        comboFollowUpId: 'weaver_boomerang_threads',
        comboDelay: 0.34,
      },
      {
        id: 'weaver_dimensional_snare',
        namePt: 'Prisão Hexagonal da Entropia',
        categories: ['space_control', 'special'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.05,
        castRecovery: 0.62,
        cooldown: 6.8,
        weight: 1.35,
        isDangerousSpecial: true,
      },
      {
        id: 'weaver_cataclysm_weave',
        namePt: 'Tear do Cataclismo (Fase III)',
        categories: ['special', 'area', 'pressure'],
        kind: 'SPECIAL',
        minPhase: 3,
        preferredRange: 'any',
        telegraphDuration: 1.15,
        castRecovery: 0.78,
        cooldown: 7.5,
        weight: 1.5,
        vulnerableAfter: 1.2,
        isDangerousSpecial: true,
      },
    ],
  },

  // =========================================================================
  // SUPREME FINAL BOSS (Solaris Eclipse — 4 Iconic Phases, 9º Círculo!)
  // =========================================================================
  eclipse_sovereign: {
    archetype: 'eclipse_sovereign',
    complexity: 'supreme',
    identityPt: 'Arquimago do 9º Círculo em 4 fases progressivas com estrela do juízo, monólitos e eclipse total.',
    maxPhases: 4,
    walkGapBase: 1.65,
    specialEveryAttacks: 2,
    phases: [
      {
        phase: 1,
        hpThreshold: 1.0,
        labelPt: 'Os Primeiros Círculos',
        bannerTextPt: '',
        shieldRatio: 0,
        cadenceMult: 1.0,
        speedMult: 1.0,
        projSpeedMult: 1.0,
        transitionDuration: 0,
        auraColor: '#ffe46b',
      },
      {
        phase: 2,
        hpThreshold: 0.65,
        labelPt: 'Selo Carmesim',
        bannerTextPt: 'SOLARIS ECLIPSE — FASE II: SELO CARMESIM!',
        shieldRatio: 0.18,
        cadenceMult: 0.85,
        speedMult: 1.08,
        projSpeedMult: 1.06,
        transitionDuration: 0.75,
        auraColor: '#ff387d',
      },
      {
        phase: 3,
        hpThreshold: 0.36,
        labelPt: 'Forma Suprema do 9º Círculo',
        bannerTextPt: 'SOLARIS ECLIPSE — FASE III: 9º CÍRCULO DESPERTO!',
        shieldRatio: 0.14,
        cadenceMult: 0.76,
        speedMult: 1.15,
        projSpeedMult: 1.12,
        transitionDuration: 0.85,
        auraColor: '#c084fc',
      },
      {
        phase: 4,
        hpThreshold: 0.16,
        labelPt: 'Eclipse Total (Desespero)',
        bannerTextPt: 'SOLARIS ECLIPSE — FASE IV: ECLIPSE TOTAL!',
        shieldRatio: 0.12,
        cadenceMult: 0.68,
        speedMult: 1.22,
        projSpeedMult: 1.16,
        transitionDuration: 0.9,
        auraColor: '#ef4444',
      },
    ],
    patterns: [
      {
        id: 'eclipse_star_judgment',
        namePt: 'Estrela do Juízo de 8 Pontas',
        categories: ['area', 'pressure'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 0.9,
        castRecovery: 0.45,
        cooldown: 2.8,
        weight: 1.25,
      },
      {
        id: 'eclipse_crescent_blades',
        namePt: 'Lâminas Crescentes do Eclipse',
        categories: ['direct', 'pursuit'],
        kind: 'PRIMARY',
        minPhase: 1,
        preferredRange: 'far',
        telegraphDuration: 0.8,
        castRecovery: 0.42,
        cooldown: 2.8,
        weight: 1.2,
      },
      {
        id: 'eclipse_solar_runes',
        namePt: 'Runas Solares de Detonação',
        categories: ['space_control', 'area'],
        kind: 'SPECIAL',
        minPhase: 1,
        preferredRange: 'any',
        telegraphDuration: 1.0,
        castRecovery: 0.58,
        cooldown: 5.8,
        weight: 1.1,
        isDangerousSpecial: true,
      },
      {
        id: 'eclipse_monolith_rain',
        namePt: '9º Círculo: Chuva de Monólitos',
        categories: ['special', 'space_control', 'area'],
        kind: 'SPECIAL',
        minPhase: 2,
        preferredRange: 'any',
        telegraphDuration: 1.08,
        castRecovery: 0.68,
        cooldown: 6.4,
        weight: 1.35,
        vulnerableAfter: 0.85,
        isDangerousSpecial: true,
      },
      {
        id: 'eclipse_imperial_corridor',
        namePt: 'Corredor Imperial do Eclipse',
        categories: ['space_control', 'direct'],
        kind: 'PRIMARY',
        minPhase: 3,
        preferredRange: 'mid',
        telegraphDuration: 0.9,
        castRecovery: 0.45,
        cooldown: 4.5,
        weight: 1.3,
        comboFollowUpId: 'eclipse_crescent_blades',
        comboDelay: 0.36,
      },
      {
        id: 'eclipse_imperial_convergence',
        namePt: 'Convergência do 9º Círculo (Fase III)',
        categories: ['special', 'pressure', 'area'],
        kind: 'SPECIAL',
        minPhase: 3,
        preferredRange: 'any',
        telegraphDuration: 1.08,
        castRecovery: 0.72,
        cooldown: 6.8,
        weight: 1.45,
        vulnerableAfter: 0.95,
        isDangerousSpecial: true,
      },
      {
        id: 'eclipse_total_doomsday',
        namePt: 'Juízo Final: Eclipse Total (Fase IV)',
        categories: ['special', 'area', 'pressure', 'space_control'],
        kind: 'SPECIAL',
        minPhase: 4,
        preferredRange: 'any',
        telegraphDuration: 1.16,
        castRecovery: 0.82,
        cooldown: 7.2,
        weight: 1.75,
        vulnerableAfter: 1.1,
        isDangerousSpecial: true,
      },
    ],
  },
};

export function getBossCombatProfile(archetype: BossArchetype): BossCombatProfile {
  return BOSS_COMBAT_PROFILES[archetype] || BOSS_COMBAT_PROFILES.wraith;
}

export function getBossMaxPhases(archetype: BossArchetype): number {
  return getBossCombatProfile(archetype).maxPhases;
}

export function getBossPhaseConfig(archetype: BossArchetype, phase: number): BossPhaseConfig {
  const profile = getBossCombatProfile(archetype);
  const clamped = Math.max(1, Math.min(profile.maxPhases, Math.floor(phase)));
  return profile.phases.find((p) => p.phase === clamped) || profile.phases[0];
}

export function getBossNextPhaseConfig(
  archetype: BossArchetype,
  currentPhase: number
): BossPhaseConfig | null {
  const profile = getBossCombatProfile(archetype);
  if (currentPhase >= profile.maxPhases) return null;
  return profile.phases.find((p) => p.phase === currentPhase + 1) || null;
}

export interface BossPhaseTransitionEvaluation {
  shouldTransition: boolean;
  nextPhase: number;
  phaseConfig?: BossPhaseConfig;
}

/**
 * Evaluates whether a boss should advance ONE phase step cleanly based on HP percentage.
 */
export function evaluateBossPhaseTransition(params: {
  archetype: BossArchetype;
  currentPhase: number;
  hp: number;
  maxHp: number;
}): BossPhaseTransitionEvaluation {
  const nextCfg = getBossNextPhaseConfig(params.archetype, params.currentPhase);
  if (!nextCfg || params.maxHp <= 0) {
    return { shouldTransition: false, nextPhase: params.currentPhase };
  }
  const thresholdHp = params.maxHp * nextCfg.hpThreshold;
  if (params.hp <= thresholdHp) {
    return {
      shouldTransition: true,
      nextPhase: nextCfg.phase,
      phaseConfig: nextCfg,
    };
  }
  return { shouldTransition: false, nextPhase: params.currentPhase };
}

/**
 * Anti-one-shot phase-gate clamp:
 * Ensures a massive single hit cannot leapfrog across an intermediate boss phase boundary
 * straight to death or past an unvisited phase without triggering that phase's mechanics.
 */
export function clampBossHpAtPhaseGate(params: {
  archetype: BossArchetype;
  currentPhase: number;
  hpBefore: number;
  proposedHpAfter: number;
  maxHp: number;
}): number {
  const nextCfg = getBossNextPhaseConfig(params.archetype, params.currentPhase);
  if (!nextCfg || params.maxHp <= 0) {
    return Math.max(0, params.proposedHpAfter);
  }
  const gateHp = Math.max(1, Math.ceil(params.maxHp * nextCfg.hpThreshold));
  if (params.hpBefore > gateHp && params.proposedHpAfter < gateHp) {
    return gateHp;
  }
  return Math.max(0, params.proposedHpAfter);
}

/**
 * Computes a legible telegraph duration across 1x / 2x / 3x speeds and late waves
 * without compressing dangerous attacks below fair human reaction limits.
 */
export function resolveBossTelegraphDuration(
  pattern: BossPatternDefinition,
  phase: number,
  wave: number
): number {
  const phaseScale = phase >= 4 ? 0.86 : phase === 3 ? 0.90 : phase === 2 ? 0.94 : 1.0;
  const waveScale = 1 - Math.min(0.14, Math.max(0, wave - 5) * 0.004);
  const floor =
    pattern.kind === 'SPECIAL' || pattern.isDangerousSpecial
      ? MIN_LEGIBLE_TELEGRAPH_SPECIAL
      : MIN_LEGIBLE_TELEGRAPH_PRIMARY;
  return Math.max(floor, Number((pattern.telegraphDuration * phaseScale * waveScale).toFixed(3)));
}

export function getDistanceRangeBand(dist: number): BossRangeBand {
  if (dist < 175) return 'close';
  if (dist > 340) return 'far';
  return 'mid';
}

export function selectNextBossPattern(params: {
  archetype: BossArchetype;
  phase: number;
  distToPlayer: number;
  lastPatternId?: string;
  attacksSinceSpecial: number;
  queuedComboId?: string;
  patternCooldowns?: Record<string, number>;
  rng?: () => number;
}): {
  pattern: BossPatternDefinition;
  nextAttacksSinceSpecial: number;
} {
  const profile = getBossCombatProfile(params.archetype);
  const rng = params.rng || Math.random;
  const cooldowns = params.patternCooldowns || {};

  // 1. Honor queued combo follow-ups deterministically if phase-eligible
  if (params.queuedComboId) {
    const comboStep = profile.patterns.find(
      (p) =>
        p.id === params.queuedComboId &&
        params.phase >= p.minPhase &&
        (p.maxPhase === undefined || params.phase <= p.maxPhase)
    );
    if (comboStep) {
      return {
        pattern: comboStep,
        nextAttacksSinceSpecial:
          comboStep.kind === 'SPECIAL' ? 0 : params.attacksSinceSpecial,
      };
    }
  }

  const eligible = profile.patterns.filter(
    (p) =>
      params.phase >= p.minPhase &&
      (p.maxPhase === undefined || params.phase <= p.maxPhase)
  );
  const offCooldown = eligible.filter((p) => (cooldowns[p.id] || 0) <= 0);
  const poolBase = offCooldown.length > 0 ? offCooldown : eligible;

  const specialDue = params.attacksSinceSpecial >= profile.specialEveryAttacks;
  const specials = poolBase.filter((p) => p.kind === 'SPECIAL');
  let candidates =
    specialDue && specials.length > 0
      ? specials
      : poolBase.filter((p) => p.kind === 'PRIMARY');
  if (candidates.length === 0) candidates = poolBase;

  // Avoid repeating the same attack twice in a row when alternatives exist
  if (params.lastPatternId && candidates.length > 1) {
    const nonRepeat = candidates.filter((p) => p.id !== params.lastPatternId);
    if (nonRepeat.length > 0) candidates = nonRepeat;
  }

  const band = getDistanceRangeBand(params.distToPlayer);
  const weights = candidates.map((p) => {
    let w = p.weight;
    if (p.preferredRange === band) w *= 1.55;
    else if (p.preferredRange === 'any') w *= 1.15;
    else if (
      (band === 'close' && p.preferredRange === 'far') ||
      (band === 'far' && p.preferredRange === 'close')
    ) {
      w *= 0.6;
    }
    // Slight preference for newly unlocked phase signature skills
    if (p.minPhase === params.phase && params.phase >= 2) {
      w *= 1.35;
    }
    return Math.max(0.05, w);
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let roll = rng() * totalWeight;
  let picked = candidates[candidates.length - 1];
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) {
      picked = candidates[i];
      break;
    }
  }

  return {
    pattern: picked,
    nextAttacksSinceSpecial:
      picked.kind === 'SPECIAL' ? 0 : params.attacksSinceSpecial + 1,
  };
}
