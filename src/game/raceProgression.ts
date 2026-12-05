import { ACHIEVEMENTS } from './achievements';
import type { ClassId, SubjectId } from './types';

export const STARTER_RACE_IDS: readonly SubjectId[] = [
  'human',
  'demon',
  'spirit',
  'elf',
  'jack_o_lantern',
  'scholar',
] as const;

export const SUPERIOR_RACE_IDS: readonly SubjectId[] = [
  'vampire',
  'golem',
  'seraph_vessel',
  'void_wraith',
  'frost_revenant',
  'clockwork_automaton',
  // 10 New Expansion Superior Races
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
] as const;

export const STARTER_CLASS_IDS: readonly ClassId[] = [
  'wizard',
  'pyromancer',
  'electromancer',
  'shaman',
  'sorcerer',
  'bishop',
  'astronomer',
  'summoner',
  'magma_mage',
  'lich',
] as const;

export const UNLOCKABLE_CLASS_IDS: readonly ClassId[] = [
  // Tier I (Intermediate: Waves 8-14)
  'elementalist',
  'hydromancer',
  'chronomancer',
  'frostweaver',
  // Tier II (Advanced: Waves 18-25)
  'angel',
  'artificer',
  'tempest_caller',
  'plague_doctor',
  'riftwalker',
  // Tier III (Mastery: Waves 28-36)
  'inquisitor',
  'sky',
  'blood_mage',
  'spellblade',
  'demigod',
  // Tier IV (Abyssal Elite: Waves 42-48)
  'dulahan',
  'gravity_lord',
  // Tier V (Mythic Apex: Waves 55-68)
  'astral_herald',
  'void_emperor',
] as const;

export const ADMIN_EXCLUSIVE_CLASS_IDS: readonly ClassId[] = ['god_of_guardians'] as const;

export type RaceMetricKey =
  | 'bestWave'
  | 'totalKills'
  | 'bossesSlain'
  | 'bestSurvivalSeconds'
  | 'fusionsForged'
  | 'totalChests'
  | 'deathWavesSurvived'
  | 'achievementsUnlocked'
  | 'dungeonClears';

export interface RaceProgressSnapshot {
  bestWave: number;
  totalKills: number;
  bossesSlain: number;
  bestSurvivalSeconds: number;
  fusionsForged: number;
  totalChests: number;
  deathWavesSurvived: number;
  achievementsUnlocked: number;
  dungeonClears: number;
}

export interface RaceRequirementCriterion {
  metric: RaceMetricKey;
  target: number;
  labelPt: string;
  labelEn: string;
}

export interface SuperiorRaceUnlockRule {
  subjectId: SubjectId;
  tierLabelPt: string;
  unlockSummaryPt: string;
  criteria: RaceRequirementCriterion[];
  requiredAchievementIds?: string[];
}

export interface ClassUnlockRule {
  classId: ClassId;
  tierLabelPt: string;
  unlockSummaryPt: string;
  criteria: RaceRequirementCriterion[];
  requiredAchievementIds?: string[];
}

export const EMPTY_RACE_PROGRESS: RaceProgressSnapshot = {
  bestWave: 0,
  totalKills: 0,
  bossesSlain: 0,
  bestSurvivalSeconds: 0,
  fusionsForged: 0,
  totalChests: 0,
  deathWavesSurvived: 0,
  achievementsUnlocked: 0,
  dungeonClears: 0,
};

export const SUPERIOR_RACE_REQUIREMENTS: Record<SubjectId, SuperiorRaceUnlockRule | null> = {
  human: null,
  demon: null,
  spirit: null,
  elf: null,
  jack_o_lantern: null,
  scholar: null,
  vampire: {
    subjectId: 'vampire',
    tierLabelPt: 'Linhagem Noturna',
    unlockSummaryPt: 'Alcance a Onda 12, abata 1.500 monstros e derrote 3 Chefes.',
    criteria: [
      { metric: 'bestWave', target: 12, labelPt: 'Alcançar Onda 12', labelEn: 'Reach Wave 12' },
      { metric: 'totalKills', target: 1500, labelPt: 'Abater 1.500 monstros', labelEn: 'Slay 1,500 monsters' },
      { metric: 'bossesSlain', target: 3, labelPt: 'Derrotar 3 Chefes', labelEn: 'Defeat 3 Bosses' },
    ],
  },
  golem: {
    subjectId: 'golem',
    tierLabelPt: 'Bastião Rúnico',
    unlockSummaryPt: 'Alcance a Onda 15, resista 480s, abra 14 Baús e conquiste Buscador de Relíquias.',
    criteria: [
      { metric: 'bestWave', target: 15, labelPt: 'Alcançar Onda 15', labelEn: 'Reach Wave 15' },
      { metric: 'bestSurvivalSeconds', target: 480, labelPt: 'Sobreviver 8 min (480s)', labelEn: 'Survive 480s' },
      { metric: 'totalChests', target: 14, labelPt: 'Abrir 14 Baús', labelEn: 'Open 14 Chests' },
    ],
    requiredAchievementIds: ['chest_hunter_10'],
  },
  draconian: {
    subjectId: 'draconian',
    tierLabelPt: 'Sangue Dracônico',
    unlockSummaryPt: 'Alcance a Onda 18, abata 2.500 monstros, derrote 5 Chefes e conquiste Cinzas da Serpe.',
    criteria: [
      { metric: 'bestWave', target: 18, labelPt: 'Alcançar Onda 18', labelEn: 'Reach Wave 18' },
      { metric: 'totalKills', target: 2500, labelPt: 'Abater 2.500 monstros', labelEn: 'Slay 2,500 monsters' },
      { metric: 'bossesSlain', target: 5, labelPt: 'Derrotar 5 Chefes', labelEn: 'Defeat 5 Bosses' },
    ],
    requiredAchievementIds: ['hidden_ember_wyrm'],
  },
  frost_revenant: {
    subjectId: 'frost_revenant',
    tierLabelPt: 'Cripta Glacial',
    unlockSummaryPt: 'Alcance a Onda 20, derrote 6 Chefes, forje 3 Fusões e conquiste Abismo Profundo.',
    criteria: [
      { metric: 'bestWave', target: 20, labelPt: 'Alcançar Onda 20', labelEn: 'Reach Wave 20' },
      { metric: 'bossesSlain', target: 6, labelPt: 'Derrotar 6 Chefes', labelEn: 'Defeat 6 Bosses' },
      { metric: 'fusionsForged', target: 3, labelPt: 'Forjar 3 Fusões Arcanas', labelEn: 'Forge 3 Arcane Fusions' },
    ],
    requiredAchievementIds: ['wave_20'],
  },
  shadow_elf: {
    subjectId: 'shadow_elf',
    tierLabelPt: 'Sombra Silvestre',
    unlockSummaryPt: 'Alcance a Onda 22, sobreviva 600s e desbloqueie 7 Conquistas.',
    criteria: [
      { metric: 'bestWave', target: 22, labelPt: 'Alcançar Onda 22', labelEn: 'Reach Wave 22' },
      { metric: 'bestSurvivalSeconds', target: 600, labelPt: 'Sobreviver 10 min (600s)', labelEn: 'Survive 600s' },
      { metric: 'achievementsUnlocked', target: 7, labelPt: 'Desbloquear 7 Conquistas', labelEn: 'Unlock 7 Achievements' },
    ],
  },
  abyssal_oni: {
    subjectId: 'abyssal_oni',
    tierLabelPt: 'Fúria de Onigashima',
    unlockSummaryPt: 'Alcance a Onda 25, abata 5.000 monstros, derrote 8 Chefes e conquiste No Limiar da Morte.',
    criteria: [
      { metric: 'bestWave', target: 25, labelPt: 'Alcançar Onda 25', labelEn: 'Reach Wave 25' },
      { metric: 'totalKills', target: 5000, labelPt: 'Abater 5.000 monstros', labelEn: 'Slay 5,000 monsters' },
      { metric: 'bossesSlain', target: 8, labelPt: 'Derrotar 8 Chefes', labelEn: 'Defeat 8 Bosses' },
    ],
    requiredAchievementIds: ['hidden_berserker_brink'],
  },
  clockwork_automaton: {
    subjectId: 'clockwork_automaton',
    tierLabelPt: 'Engenho Etérico',
    unlockSummaryPt: 'Alcance a Onda 28, forje 5 Fusões, abra 35 Baús e conquiste Síntese Proibida.',
    criteria: [
      { metric: 'bestWave', target: 28, labelPt: 'Alcançar Onda 28', labelEn: 'Reach Wave 28' },
      { metric: 'fusionsForged', target: 5, labelPt: 'Forjar 5 Fusões Arcanas', labelEn: 'Forge 5 Arcane Fusions' },
      { metric: 'totalChests', target: 35, labelPt: 'Abrir 35 Baús', labelEn: 'Open 35 Chests' },
    ],
    requiredAchievementIds: ['fusion_architect'],
  },
  starborn: {
    subjectId: 'starborn',
    tierLabelPt: 'Constelação Viva',
    unlockSummaryPt: 'Alcance a Onda 30, forje 6 Fusões, tenha 12 Conquistas e conquiste Fronteira do Eclipse.',
    criteria: [
      { metric: 'bestWave', target: 30, labelPt: 'Alcançar Onda 30', labelEn: 'Reach Wave 30' },
      { metric: 'fusionsForged', target: 6, labelPt: 'Forjar 6 Fusões Arcanas', labelEn: 'Forge 6 Arcane Fusions' },
      { metric: 'achievementsUnlocked', target: 12, labelPt: 'Desbloquear 12 Conquistas', labelEn: 'Unlock 12 Achievements' },
    ],
    requiredAchievementIds: ['wave_30'],
  },
  plague_bearer: {
    subjectId: 'plague_bearer',
    tierLabelPt: 'Miasma Ancestral',
    unlockSummaryPt: 'Alcance a Onda 33, abata 8.000 monstros, sobreviva a 3 Ondas da Morte e conquiste Mercado Negro.',
    criteria: [
      { metric: 'bestWave', target: 33, labelPt: 'Alcançar Onda 33', labelEn: 'Reach Wave 33' },
      { metric: 'totalKills', target: 8000, labelPt: 'Abater 8.000 monstros', labelEn: 'Slay 8,000 monsters' },
      { metric: 'deathWavesSurvived', target: 3, labelPt: 'Sobreviver a 3 Ondas da Morte', labelEn: 'Survive 3 Death Waves' },
    ],
    requiredAchievementIds: ['black_market_patron'],
  },
  seraph_vessel: {
    subjectId: 'seraph_vessel',
    tierLabelPt: 'Cânone Celestial',
    unlockSummaryPt: 'Alcance a Onda 36, derrote 14 Chefes, sobreviva a 4 Ondas da Morte e conquiste Tocado pela Divindade.',
    criteria: [
      { metric: 'bestWave', target: 36, labelPt: 'Alcançar Onda 36', labelEn: 'Reach Wave 36' },
      { metric: 'bossesSlain', target: 14, labelPt: 'Derrotar 14 Chefes', labelEn: 'Defeat 14 Bosses' },
      { metric: 'deathWavesSurvived', target: 4, labelPt: 'Sobreviver a 4 Ondas da Morte', labelEn: 'Survive 4 Death Waves' },
    ],
    requiredAchievementIds: ['divine_finder'],
  },
  iron_valkyrie: {
    subjectId: 'iron_valkyrie',
    tierLabelPt: 'Égide de Aço',
    unlockSummaryPt: 'Alcance a Onda 40, derrote 16 Chefes, conclua 1 Masmorra e conquiste Alvorada Eterna.',
    criteria: [
      { metric: 'bestWave', target: 40, labelPt: 'Alcançar Onda 40', labelEn: 'Reach Wave 40' },
      { metric: 'bossesSlain', target: 16, labelPt: 'Derrotar 16 Chefes', labelEn: 'Defeat 16 Bosses' },
      { metric: 'dungeonClears', target: 1, labelPt: 'Concluir 1 Masmorra', labelEn: 'Clear 1 Dungeon' },
    ],
    requiredAchievementIds: ['wave_40'],
  },
  necrolord: {
    subjectId: 'necrolord',
    tierLabelPt: 'Trono dos Ossos',
    unlockSummaryPt: 'Alcance a Onda 44, abata 15.000 monstros, forje 8 Fusões e conquiste Legião de Ossos.',
    criteria: [
      { metric: 'bestWave', target: 44, labelPt: 'Alcançar Onda 44', labelEn: 'Reach Wave 44' },
      { metric: 'totalKills', target: 15000, labelPt: 'Abater 15.000 monstros', labelEn: 'Slay 15,000 monsters' },
      { metric: 'fusionsForged', target: 8, labelPt: 'Forjar 8 Fusões Arcanas', labelEn: 'Forge 8 Arcane Fusions' },
    ],
    requiredAchievementIds: ['necromancer_lord'],
  },
  storm_titan: {
    subjectId: 'storm_titan',
    tierLabelPt: 'Forja dos Trovões',
    unlockSummaryPt: 'Alcance a Onda 50, derrote 24 Chefes, sobreviva a 5 Ondas da Morte e conquiste Coração da Singularidade.',
    criteria: [
      { metric: 'bestWave', target: 50, labelPt: 'Alcançar Onda 50', labelEn: 'Reach Wave 50' },
      { metric: 'bossesSlain', target: 24, labelPt: 'Derrotar 24 Chefes', labelEn: 'Defeat 24 Bosses' },
      { metric: 'deathWavesSurvived', target: 5, labelPt: 'Sobreviver a 5 Ondas da Morte', labelEn: 'Survive 5 Death Waves' },
    ],
    requiredAchievementIds: ['wave_50'],
  },
  void_wraith: {
    subjectId: 'void_wraith',
    tierLabelPt: 'Singularidade Suprema',
    unlockSummaryPt: 'Alcance a Onda 55, abata 35.000 inimigos, tenha 22 Conquistas e conquiste Domador do Ocaso.',
    criteria: [
      { metric: 'bestWave', target: 55, labelPt: 'Alcançar Onda 55', labelEn: 'Reach Wave 55' },
      { metric: 'totalKills', target: 35000, labelPt: 'Abater 35.000 monstros', labelEn: 'Slay 35,000 monsters' },
      { metric: 'achievementsUnlocked', target: 22, labelPt: 'Desbloquear 22 Conquistas', labelEn: 'Unlock 22 Achievements' },
    ],
    requiredAchievementIds: ['death_wave_veteran'],
  },
  flesh_weaver: {
    subjectId: 'flesh_weaver',
    tierLabelPt: 'Alquimia Carmesim',
    unlockSummaryPt: 'Alcance a Onda 60, abata 50.000 monstros, abra 150 Baús e conquiste Guardião dos Tesouros.',
    criteria: [
      { metric: 'bestWave', target: 60, labelPt: 'Alcançar Onda 60', labelEn: 'Reach Wave 60' },
      { metric: 'totalKills', target: 50000, labelPt: 'Abater 50.000 monstros', labelEn: 'Slay 50,000 monsters' },
      { metric: 'totalChests', target: 150, labelPt: 'Abrir 150 Baús', labelEn: 'Open 150 Chests' },
    ],
    requiredAchievementIds: ['chest_hunter_150'],
  },
  eclipse_fiend: {
    subjectId: 'eclipse_fiend',
    tierLabelPt: 'Ápice do Eclipse',
    unlockSummaryPt: 'Alcance a Onda 65, derrote 35 Chefes, sobreviva a 8 Ondas da Morte e conquiste Ruína das Serpes.',
    criteria: [
      { metric: 'bestWave', target: 65, labelPt: 'Alcançar Onda 65', labelEn: 'Reach Wave 65' },
      { metric: 'bossesSlain', target: 35, labelPt: 'Derrotar 35 Chefes', labelEn: 'Defeat 35 Bosses' },
      { metric: 'deathWavesSurvived', target: 8, labelPt: 'Sobreviver a 8 Ondas da Morte', labelEn: 'Survive 8 Death Waves' },
    ],
    requiredAchievementIds: ['wave_65', 'ember_wyrm_hunter_3'],
  },
};

export const CLASS_UNLOCK_REQUIREMENTS: Record<ClassId, ClassUnlockRule | null> = {
  wizard: null,
  pyromancer: null,
  electromancer: null,
  shaman: null,
  sorcerer: null,
  bishop: null,
  astronomer: null,
  summoner: null,
  magma_mage: null,
  lich: null,
  // --- TIER I: Intermediárias (Ondas 8-14) ---
  elementalist: {
    classId: 'elementalist',
    tierLabelPt: 'Grau I · Pacto Elemental',
    unlockSummaryPt: 'Alcance a Onda 8, abata 900 monstros, forje 1 Fusão e conquiste Quebra-Enxames.',
    criteria: [
      { metric: 'bestWave', target: 8, labelPt: 'Alcançar Onda 8', labelEn: 'Reach Wave 8' },
      { metric: 'totalKills', target: 900, labelPt: 'Abater 900 monstros', labelEn: 'Slay 900 monsters' },
      { metric: 'fusionsForged', target: 1, labelPt: 'Forjar 1 Fusão Arcana', labelEn: 'Forge 1 Arcane Fusion' },
    ],
    requiredAchievementIds: ['slayer_500'],
  },
  hydromancer: {
    classId: 'hydromancer',
    tierLabelPt: 'Grau I · Maré Abissal',
    unlockSummaryPt: 'Alcance a Onda 10, abata 1.200 monstros e abra 8 Baús.',
    criteria: [
      { metric: 'bestWave', target: 10, labelPt: 'Alcançar Onda 10', labelEn: 'Reach Wave 10' },
      { metric: 'totalKills', target: 1200, labelPt: 'Abater 1.200 monstros', labelEn: 'Slay 1,200 monsters' },
      { metric: 'totalChests', target: 8, labelPt: 'Abrir 8 Baús', labelEn: 'Open 8 Chests' },
    ],
  },
  chronomancer: {
    classId: 'chronomancer',
    tierLabelPt: 'Grau I · Domínio Temporal',
    unlockSummaryPt: 'Alcance a Onda 12, sobreviva 480s, tenha 4 Conquistas e conquiste Vontade de Ferro.',
    criteria: [
      { metric: 'bestWave', target: 12, labelPt: 'Alcançar Onda 12', labelEn: 'Reach Wave 12' },
      { metric: 'bestSurvivalSeconds', target: 480, labelPt: 'Sobreviver 8 min (480s)', labelEn: 'Survive 480s' },
      { metric: 'achievementsUnlocked', target: 4, labelPt: 'Desbloquear 4 Conquistas', labelEn: 'Unlock 4 Achievements' },
    ],
    requiredAchievementIds: ['survive_8m'],
  },
  frostweaver: {
    classId: 'frostweaver',
    tierLabelPt: 'Grau I · Cripta Gelada',
    unlockSummaryPt: 'Alcance a Onda 14, abata 1.800 monstros, derrote 3 Chefes e conquiste Queda do Colosso.',
    criteria: [
      { metric: 'bestWave', target: 14, labelPt: 'Alcançar Onda 14', labelEn: 'Reach Wave 14' },
      { metric: 'totalKills', target: 1800, labelPt: 'Abater 1.800 monstros', labelEn: 'Slay 1,800 monsters' },
      { metric: 'bossesSlain', target: 3, labelPt: 'Derrotar 3 Chefes', labelEn: 'Defeat 3 Bosses' },
    ],
    requiredAchievementIds: ['first_boss'],
  },
  // --- TIER II: Avançadas (Ondas 18-25) ---
  angel: {
    classId: 'angel',
    tierLabelPt: 'Grau II · Ordem Seráfica',
    unlockSummaryPt: 'Alcance a Onda 18, derrote 6 Chefes, abra 15 Baús e conquiste Tocado pela Divindade.',
    criteria: [
      { metric: 'bestWave', target: 18, labelPt: 'Alcançar Onda 18', labelEn: 'Reach Wave 18' },
      { metric: 'bossesSlain', target: 6, labelPt: 'Derrotar 6 Chefes', labelEn: 'Defeat 6 Bosses' },
      { metric: 'totalChests', target: 15, labelPt: 'Abrir 15 Baús', labelEn: 'Open 15 Chests' },
    ],
    requiredAchievementIds: ['divine_finder'],
  },
  artificer: {
    classId: 'artificer',
    tierLabelPt: 'Grau II · Forja Etérica',
    unlockSummaryPt: 'Alcance a Onda 20, abra 22 Baús, forje 4 Fusões e conquiste Síntese Proibida.',
    criteria: [
      { metric: 'bestWave', target: 20, labelPt: 'Alcançar Onda 20', labelEn: 'Reach Wave 20' },
      { metric: 'totalChests', target: 22, labelPt: 'Abrir 22 Baús', labelEn: 'Open 22 Chests' },
      { metric: 'fusionsForged', target: 4, labelPt: 'Forjar 4 Fusões Arcanas', labelEn: 'Forge 4 Arcane Fusions' },
    ],
    requiredAchievementIds: ['fusion_architect'],
  },
  tempest_caller: {
    classId: 'tempest_caller',
    tierLabelPt: 'Grau II · Olho da Tormenta',
    unlockSummaryPt: 'Alcance a Onda 22, abata 3.500 monstros, tenha 7 Conquistas e conquiste Abismo Profundo.',
    criteria: [
      { metric: 'bestWave', target: 22, labelPt: 'Alcançar Onda 22', labelEn: 'Reach Wave 22' },
      { metric: 'totalKills', target: 3500, labelPt: 'Abater 3.500 monstros', labelEn: 'Slay 3,500 monsters' },
      { metric: 'achievementsUnlocked', target: 7, labelPt: 'Desbloquear 7 Conquistas', labelEn: 'Unlock 7 Achievements' },
    ],
    requiredAchievementIds: ['wave_20'],
  },
  plague_doctor: {
    classId: 'plague_doctor',
    tierLabelPt: 'Grau II · Alquimia Tóxica',
    unlockSummaryPt: 'Alcance a Onda 24, sobreviva 600s, sobreviva a 2 Ondas da Morte e conquiste Freguês do Mercado Negro.',
    criteria: [
      { metric: 'bestWave', target: 24, labelPt: 'Alcançar Onda 24', labelEn: 'Reach Wave 24' },
      { metric: 'bestSurvivalSeconds', target: 600, labelPt: 'Sobreviver 10 min (600s)', labelEn: 'Survive 600s' },
      { metric: 'deathWavesSurvived', target: 2, labelPt: 'Sobreviver a 2 Ondas da Morte', labelEn: 'Survive 2 Death Waves' },
    ],
    requiredAchievementIds: ['black_market_patron'],
  },
  riftwalker: {
    classId: 'riftwalker',
    tierLabelPt: 'Grau II · Fenda Dimensional',
    unlockSummaryPt: 'Alcance a Onda 25, sobreviva a 2 Ondas da Morte, tenha 8 Conquistas e conquiste Desafiante do Eclipse.',
    criteria: [
      { metric: 'bestWave', target: 25, labelPt: 'Alcançar Onda 25', labelEn: 'Reach Wave 25' },
      { metric: 'deathWavesSurvived', target: 2, labelPt: 'Sobreviver a 2 Ondas da Morte', labelEn: 'Survive 2 Death Waves' },
      { metric: 'achievementsUnlocked', target: 8, labelPt: 'Desbloquear 8 Conquistas', labelEn: 'Unlock 8 Achievements' },
    ],
    requiredAchievementIds: ['death_wave_survivor'],
  },
  // --- TIER III: Mestria (Ondas 28-36) ---
  inquisitor: {
    classId: 'inquisitor',
    tierLabelPt: 'Grau III · Tribunal Rúnico',
    unlockSummaryPt: 'Alcance a Onda 28, derrote 10 Chefes, abata 6.000 monstros e conquiste Flagelo dos Guardiões.',
    criteria: [
      { metric: 'bestWave', target: 28, labelPt: 'Alcançar Onda 28', labelEn: 'Reach Wave 28' },
      { metric: 'bossesSlain', target: 10, labelPt: 'Derrotar 10 Chefes', labelEn: 'Defeat 10 Bosses' },
      { metric: 'totalKills', target: 6000, labelPt: 'Abater 6.000 monstros', labelEn: 'Slay 6,000 monsters' },
    ],
    requiredAchievementIds: ['boss_hunter_6'],
  },
  sky: {
    classId: 'sky',
    tierLabelPt: 'Grau III · Vanguarda Celeste',
    unlockSummaryPt: 'Alcance a Onda 30, derrote 12 Chefes, sobreviva 900s e conquiste Fronteira do Eclipse.',
    criteria: [
      { metric: 'bestWave', target: 30, labelPt: 'Alcançar Onda 30', labelEn: 'Reach Wave 30' },
      { metric: 'bossesSlain', target: 12, labelPt: 'Derrotar 12 Chefes', labelEn: 'Defeat 12 Bosses' },
      { metric: 'bestSurvivalSeconds', target: 900, labelPt: 'Sobreviver 15 min (900s)', labelEn: 'Survive 900s' },
    ],
    requiredAchievementIds: ['wave_30'],
  },
  blood_mage: {
    classId: 'blood_mage',
    tierLabelPt: 'Grau III · Pacto Carmesim',
    unlockSummaryPt: 'Alcance a Onda 32, abata 10.000 monstros, forje 6 Fusões e conquiste Aniquilador Abissal.',
    criteria: [
      { metric: 'bestWave', target: 32, labelPt: 'Alcançar Onda 32', labelEn: 'Reach Wave 32' },
      { metric: 'totalKills', target: 10000, labelPt: 'Abater 10.000 monstros', labelEn: 'Slay 10,000 monsters' },
      { metric: 'fusionsForged', target: 6, labelPt: 'Forjar 6 Fusões Arcanas', labelEn: 'Forge 6 Arcane Fusions' },
    ],
    requiredAchievementIds: ['slayer_10000'],
  },
  spellblade: {
    classId: 'spellblade',
    tierLabelPt: 'Grau III · Duelo Arcano',
    unlockSummaryPt: 'Alcance a Onda 34, derrote 14 Chefes, conclua 1 Masmorra e conquiste Guardião Incansável.',
    criteria: [
      { metric: 'bestWave', target: 34, labelPt: 'Alcançar Onda 34', labelEn: 'Reach Wave 34' },
      { metric: 'bossesSlain', target: 14, labelPt: 'Derrotar 14 Chefes', labelEn: 'Defeat 14 Bosses' },
      { metric: 'dungeonClears', target: 1, labelPt: 'Concluir 1 Masmorra', labelEn: 'Clear 1 Dungeon' },
    ],
    requiredAchievementIds: ['survive_15m'],
  },
  demigod: {
    classId: 'demigod',
    tierLabelPt: 'Grau III · Sangue Divino',
    unlockSummaryPt: 'Alcance a Onda 36, derrote 16 Chefes, sobreviva a 3 Ondas da Morte e conquiste Cinzas da Serpe.',
    criteria: [
      { metric: 'bestWave', target: 36, labelPt: 'Alcançar Onda 36', labelEn: 'Reach Wave 36' },
      { metric: 'bossesSlain', target: 16, labelPt: 'Derrotar 16 Chefes', labelEn: 'Defeat 16 Bosses' },
      { metric: 'deathWavesSurvived', target: 3, labelPt: 'Sobreviver a 3 Ondas da Morte', labelEn: 'Survive 3 Death Waves' },
    ],
    requiredAchievementIds: ['hidden_ember_wyrm'],
  },
  // --- TIER IV: Elite Abissal (Ondas 42-48) ---
  dulahan: {
    classId: 'dulahan',
    tierLabelPt: 'Grau IV · Sentença do Carrasco',
    unlockSummaryPt: 'Alcance a Onda 42, derrote 20 Chefes, sobreviva a 4 Ondas da Morte e conquiste Alvorada Eterna.',
    criteria: [
      { metric: 'bestWave', target: 42, labelPt: 'Alcançar Onda 42', labelEn: 'Reach Wave 42' },
      { metric: 'bossesSlain', target: 20, labelPt: 'Derrotar 20 Chefes', labelEn: 'Defeat 20 Bosses' },
      { metric: 'deathWavesSurvived', target: 4, labelPt: 'Sobreviver a 4 Ondas da Morte', labelEn: 'Survive 4 Death Waves' },
    ],
    requiredAchievementIds: ['wave_40'],
  },
  gravity_lord: {
    classId: 'gravity_lord',
    tierLabelPt: 'Grau IV · Singularidade Gravítica',
    unlockSummaryPt: 'Alcance a Onda 48, abata 25.000 monstros, forje 10 Fusões e conquiste Grão-Mestre da Síntese.',
    criteria: [
      { metric: 'bestWave', target: 48, labelPt: 'Alcançar Onda 48', labelEn: 'Reach Wave 48' },
      { metric: 'totalKills', target: 25000, labelPt: 'Abater 25.000 monstros', labelEn: 'Slay 25,000 monsters' },
      { metric: 'fusionsForged', target: 10, labelPt: 'Forjar 10 Fusões Arcanas', labelEn: 'Forge 10 Arcane Fusions' },
    ],
    requiredAchievementIds: ['slayer_25000', 'fusion_grandmaster'],
  },
  // --- TIER V: Míticas / Ápice (Ondas 55-68) ---
  astral_herald: {
    classId: 'astral_herald',
    tierLabelPt: 'Grau V · Profecia Astral',
    unlockSummaryPt: 'Alcance a Onda 55, derrote 28 Chefes, sobreviva a 6 Ondas da Morte e conquiste Coração da Singularidade & Escolhido do Panteão.',
    criteria: [
      { metric: 'bestWave', target: 55, labelPt: 'Alcançar Onda 55', labelEn: 'Reach Wave 55' },
      { metric: 'bossesSlain', target: 28, labelPt: 'Derrotar 28 Chefes', labelEn: 'Defeat 28 Bosses' },
      { metric: 'deathWavesSurvived', target: 6, labelPt: 'Sobreviver a 6 Ondas da Morte', labelEn: 'Survive 6 Death Waves' },
      { metric: 'achievementsUnlocked', target: 20, labelPt: 'Desbloquear 20 Conquistas', labelEn: 'Unlock 20 Achievements' },
    ],
    requiredAchievementIds: ['wave_50', 'divine_consecrator'],
  },
  void_emperor: {
    classId: 'void_emperor',
    tierLabelPt: 'Grau V · Soberania do Vazio',
    unlockSummaryPt: 'Alcance a Onda 68, abata 100.000 monstros, derrote 50 Chefes, sobreviva a 10 Ondas da Morte e domine as Conquistas Supremas.',
    criteria: [
      { metric: 'bestWave', target: 68, labelPt: 'Alcançar Onda 68', labelEn: 'Reach Wave 68' },
      { metric: 'totalKills', target: 100000, labelPt: 'Abater 100.000 monstros', labelEn: 'Slay 100,000 monsters' },
      { metric: 'bossesSlain', target: 50, labelPt: 'Derrotar 50 Chefes', labelEn: 'Defeat 50 Bosses' },
      { metric: 'deathWavesSurvived', target: 10, labelPt: 'Sobreviver a 10 Ondas da Morte', labelEn: 'Survive 10 Death Waves' },
    ],
    requiredAchievementIds: ['wave_65', 'boss_hunter_50', 'death_wave_immortal'],
  },
  god_of_guardians: null,
};

export interface EvaluatedCriterion extends RaceRequirementCriterion {
  current: number;
  completed: boolean;
  pct: number;
}

export interface EvaluatedAchievementRequirement {
  achievementId: string;
  namePt: string;
  completed: boolean;
}

export interface EvaluatedRaceStatus {
  subjectId: SubjectId;
  isSuperior: boolean;
  unlocked: boolean;
  tierLabelPt: string;
  unlockSummaryPt: string;
  criteria: EvaluatedCriterion[];
  achievementCriteria: EvaluatedAchievementRequirement[];
  overallPct: number;
}

export interface EvaluatedClassStatus {
  classId: ClassId;
  category: 'starter' | 'progression' | 'admin';
  unlocked: boolean;
  unlockedByProgress: boolean;
  tierLabelPt: string;
  unlockSummaryPt: string;
  criteria: EvaluatedCriterion[];
  achievementCriteria: EvaluatedAchievementRequirement[];
  overallPct: number;
}

const ACHIEVEMENT_NAME_BY_ID = new Map<string, string>(
  ACHIEVEMENTS.map((a) => [a.id, a.namePt])
);

function evaluateRequiredAchievements(
  requiredIds: string[] | undefined,
  unlockedAchievementIds?: readonly string[]
): EvaluatedAchievementRequirement[] {
  if (!requiredIds || requiredIds.length === 0) return [];
  const unlockedSet = new Set(unlockedAchievementIds || []);
  return requiredIds.map((achievementId) => ({
    achievementId,
    namePt: ACHIEVEMENT_NAME_BY_ID.get(achievementId) || achievementId,
    completed: unlockedSet.has(achievementId),
  }));
}

export function isSuperiorRace(subjectId: SubjectId): boolean {
  return (SUPERIOR_RACE_IDS as readonly string[]).includes(subjectId);
}

export function isAdminOnlyClass(classId: ClassId): boolean {
  return (ADMIN_EXCLUSIVE_CLASS_IDS as readonly string[]).includes(classId);
}

export function isProgressionLockedClass(classId: ClassId): boolean {
  return (UNLOCKABLE_CLASS_IDS as readonly string[]).includes(classId);
}

export function sanitizeRaceProgressSnapshot(raw: Partial<RaceProgressSnapshot> | null | undefined): RaceProgressSnapshot {
  const clampInt = (v: unknown, max: number) => {
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : 0;
    return Math.max(0, Math.min(max, n));
  };
  return {
    bestWave: clampInt(raw?.bestWave, 9999),
    totalKills: clampInt(raw?.totalKills, 100_000_000),
    bossesSlain: clampInt(raw?.bossesSlain, 1_000_000),
    bestSurvivalSeconds: clampInt(raw?.bestSurvivalSeconds, 864000),
    fusionsForged: clampInt(raw?.fusionsForged, 100_000),
    totalChests: clampInt(raw?.totalChests, 1_000_000),
    deathWavesSurvived: clampInt(raw?.deathWavesSurvived, 100_000),
    achievementsUnlocked: clampInt(raw?.achievementsUnlocked, 200),
    dungeonClears: clampInt(raw?.dungeonClears, 100_000),
  };
}

export function mergeRaceProgressMax(
  base: RaceProgressSnapshot,
  incoming: Partial<RaceProgressSnapshot>
): RaceProgressSnapshot {
  const clean = sanitizeRaceProgressSnapshot(incoming);
  return {
    bestWave: Math.max(base.bestWave, clean.bestWave),
    totalKills: Math.max(base.totalKills, clean.totalKills),
    bossesSlain: Math.max(base.bossesSlain, clean.bossesSlain),
    bestSurvivalSeconds: Math.max(base.bestSurvivalSeconds, clean.bestSurvivalSeconds),
    fusionsForged: Math.max(base.fusionsForged, clean.fusionsForged),
    totalChests: Math.max(base.totalChests, clean.totalChests),
    deathWavesSurvived: Math.max(base.deathWavesSurvived, clean.deathWavesSurvived),
    achievementsUnlocked: Math.max(base.achievementsUnlocked, clean.achievementsUnlocked),
    dungeonClears: Math.max(base.dungeonClears, clean.dungeonClears),
  };
}

export function evaluateRaceUnlock(
  subjectId: SubjectId,
  progress: RaceProgressSnapshot,
  unlockedAchievementIds?: readonly string[]
): EvaluatedRaceStatus {
  const rule = SUPERIOR_RACE_REQUIREMENTS[subjectId];
  if (!rule) {
    return {
      subjectId,
      isSuperior: false,
      unlocked: true,
      tierLabelPt: 'Receptáculo Base',
      unlockSummaryPt: 'Disponível desde o início da jornada.',
      criteria: [],
      achievementCriteria: [],
      overallPct: 100,
    };
  }

  const criteria: EvaluatedCriterion[] = rule.criteria.map((c) => {
    const current = Math.max(0, Number(progress[c.metric] || 0));
    const completed = current >= c.target;
    const pct = Math.max(0, Math.min(100, Math.round((current / Math.max(1, c.target)) * 100)));
    return { ...c, current, completed, pct };
  });

  const achievementCriteria = evaluateRequiredAchievements(
    rule.requiredAchievementIds,
    unlockedAchievementIds
  );

  const unlocked =
    criteria.every((c) => c.completed) && achievementCriteria.every((a) => a.completed);

  const totalSteps = criteria.length + achievementCriteria.length;
  const pctSum =
    criteria.reduce((acc, c) => acc + c.pct, 0) +
    achievementCriteria.reduce((acc, a) => acc + (a.completed ? 100 : 0), 0);
  const overallPct = totalSteps > 0 ? Math.round(pctSum / totalSteps) : 100;

  return {
    subjectId,
    isSuperior: true,
    unlocked,
    tierLabelPt: rule.tierLabelPt,
    unlockSummaryPt: rule.unlockSummaryPt,
    criteria,
    achievementCriteria,
    overallPct,
  };
}

export function evaluateAllRaces(
  progress: RaceProgressSnapshot,
  unlockedAchievementIds?: readonly string[]
): Record<SubjectId, EvaluatedRaceStatus> {
  const result = {} as Record<SubjectId, EvaluatedRaceStatus>;
  for (const id of [...STARTER_RACE_IDS, ...SUPERIOR_RACE_IDS]) {
    result[id] = evaluateRaceUnlock(id, progress, unlockedAchievementIds);
  }
  return result;
}

export function getUnlockedRaceIds(
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false,
  unlockedAchievementIds?: readonly string[]
): SubjectId[] {
  const all = [...STARTER_RACE_IDS, ...SUPERIOR_RACE_IDS];
  if (isAdmin) return all;
  return all.filter((id) => evaluateRaceUnlock(id, progress, unlockedAchievementIds).unlocked);
}

export function evaluateClassUnlock(
  classId: ClassId,
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false,
  unlockedAchievementIds?: readonly string[]
): EvaluatedClassStatus {
  if (isAdminOnlyClass(classId)) {
    return {
      classId,
      category: 'admin',
      unlocked: isAdmin,
      unlockedByProgress: false,
      tierLabelPt: 'Ascensão Administrativa',
      unlockSummaryPt: 'Classe suprema exclusiva de conta administrativa autorizada.',
      criteria: [],
      achievementCriteria: [],
      overallPct: isAdmin ? 100 : 0,
    };
  }

  const rule = CLASS_UNLOCK_REQUIREMENTS[classId];
  if (!rule) {
    return {
      classId,
      category: 'starter',
      unlocked: true,
      unlockedByProgress: true,
      tierLabelPt: 'Grimório Base',
      unlockSummaryPt: 'Disponível desde o início da jornada.',
      criteria: [],
      achievementCriteria: [],
      overallPct: 100,
    };
  }

  const criteria: EvaluatedCriterion[] = rule.criteria.map((c) => {
    const current = Math.max(0, Number(progress[c.metric] || 0));
    const completed = current >= c.target;
    const pct = Math.max(0, Math.min(100, Math.round((current / Math.max(1, c.target)) * 100)));
    return { ...c, current, completed, pct };
  });

  const achievementCriteria = evaluateRequiredAchievements(
    rule.requiredAchievementIds,
    unlockedAchievementIds
  );

  const unlockedByProgress =
    criteria.every((c) => c.completed) && achievementCriteria.every((a) => a.completed);

  const totalSteps = criteria.length + achievementCriteria.length;
  const pctSum =
    criteria.reduce((acc, c) => acc + c.pct, 0) +
    achievementCriteria.reduce((acc, a) => acc + (a.completed ? 100 : 0), 0);
  const overallPct = totalSteps > 0 ? Math.round(pctSum / totalSteps) : 100;

  return {
    classId,
    category: 'progression',
    unlocked: isAdmin || unlockedByProgress,
    unlockedByProgress,
    tierLabelPt: rule.tierLabelPt,
    unlockSummaryPt: rule.unlockSummaryPt,
    criteria,
    achievementCriteria,
    overallPct,
  };
}

export function evaluateAllClasses(
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false,
  unlockedAchievementIds?: readonly string[]
): Record<ClassId, EvaluatedClassStatus> {
  const result = {} as Record<ClassId, EvaluatedClassStatus>;
  for (const id of [...STARTER_CLASS_IDS, ...UNLOCKABLE_CLASS_IDS, ...ADMIN_EXCLUSIVE_CLASS_IDS]) {
    result[id] = evaluateClassUnlock(id, progress, isAdmin, unlockedAchievementIds);
  }
  return result;
}

export function getUnlockedClassIds(
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false,
  unlockedAchievementIds?: readonly string[]
): ClassId[] {
  const all = [...STARTER_CLASS_IDS, ...UNLOCKABLE_CLASS_IDS, ...ADMIN_EXCLUSIVE_CLASS_IDS];
  if (isAdmin) return all;
  return all.filter((id) => evaluateClassUnlock(id, progress, false, unlockedAchievementIds).unlocked);
}

