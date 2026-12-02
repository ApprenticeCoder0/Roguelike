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
  'elementalist',
  'chronomancer',
  'angel',
  'artificer',
  'riftwalker',
  'sky',
  'demigod',
  'dulahan',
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
}

export interface ClassUnlockRule {
  classId: ClassId;
  tierLabelPt: string;
  unlockSummaryPt: string;
  criteria: RaceRequirementCriterion[];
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
    unlockSummaryPt: 'Sobreviva à Onda 10, abata 1.200 monstros e derrote 3 Chefes.',
    criteria: [
      { metric: 'bestWave', target: 10, labelPt: 'Alcançar Onda 10', labelEn: 'Reach Wave 10' },
      { metric: 'totalKills', target: 1200, labelPt: 'Abater 1.200 monstros', labelEn: 'Slay 1,200 monsters' },
      { metric: 'bossesSlain', target: 3, labelPt: 'Derrotar 3 Chefes', labelEn: 'Defeat 3 Bosses' },
    ],
  },
  golem: {
    subjectId: 'golem',
    tierLabelPt: 'Bastião Rúnico',
    unlockSummaryPt: 'Alcance a Onda 12, resista 600s em uma partida e abra 12 Baús.',
    criteria: [
      { metric: 'bestWave', target: 12, labelPt: 'Alcançar Onda 12', labelEn: 'Reach Wave 12' },
      { metric: 'bestSurvivalSeconds', target: 600, labelPt: 'Sobreviver 10 min (600s)', labelEn: 'Survive 600s' },
      { metric: 'totalChests', target: 12, labelPt: 'Abrir 12 Baús', labelEn: 'Open 12 Chests' },
    ],
  },
  frost_revenant: {
    subjectId: 'frost_revenant',
    tierLabelPt: 'Cripta Glacial',
    unlockSummaryPt: 'Alcance a Onda 15, derrote 5 Chefes e forje 2 Fusões Arcanas.',
    criteria: [
      { metric: 'bestWave', target: 15, labelPt: 'Alcançar Onda 15', labelEn: 'Reach Wave 15' },
      { metric: 'bossesSlain', target: 5, labelPt: 'Derrotar 5 Chefes', labelEn: 'Defeat 5 Bosses' },
      { metric: 'fusionsForged', target: 2, labelPt: 'Forjar 2 Fusões Arcanas', labelEn: 'Forge 2 Arcane Fusions' },
    ],
  },
  clockwork_automaton: {
    subjectId: 'clockwork_automaton',
    tierLabelPt: 'Engenho Etérico',
    unlockSummaryPt: 'Forje 4 Fusões Arcanas, abra 25 Baús e desbloqueie 6 Conquistas.',
    criteria: [
      { metric: 'fusionsForged', target: 4, labelPt: 'Forjar 4 Fusões Arcanas', labelEn: 'Forge 4 Arcane Fusions' },
      { metric: 'totalChests', target: 25, labelPt: 'Abrir 25 Baús', labelEn: 'Open 25 Chests' },
      { metric: 'achievementsUnlocked', target: 6, labelPt: 'Desbloquear 6 Conquistas', labelEn: 'Unlock 6 Achievements' },
    ],
  },
  seraph_vessel: {
    subjectId: 'seraph_vessel',
    tierLabelPt: 'Cânone Celestial',
    unlockSummaryPt: 'Alcance a Onda 20, derrote 10 Chefes e sobreviva a 2 Ondas da Morte.',
    criteria: [
      { metric: 'bestWave', target: 20, labelPt: 'Alcançar Onda 20', labelEn: 'Reach Wave 20' },
      { metric: 'bossesSlain', target: 10, labelPt: 'Derrotar 10 Chefes', labelEn: 'Defeat 10 Bosses' },
      { metric: 'deathWavesSurvived', target: 2, labelPt: 'Sobreviver a 2 Ondas da Morte', labelEn: 'Survive 2 Death Waves' },
    ],
  },
  void_wraith: {
    subjectId: 'void_wraith',
    tierLabelPt: 'Singularidade Suprema',
    unlockSummaryPt: 'Alcance a Onda 25, abata 6.000 inimigos e conquiste 10 Conquistas.',
    criteria: [
      { metric: 'bestWave', target: 25, labelPt: 'Alcançar Onda 25', labelEn: 'Reach Wave 25' },
      { metric: 'totalKills', target: 6000, labelPt: 'Abater 6.000 monstros', labelEn: 'Slay 6,000 monsters' },
      { metric: 'achievementsUnlocked', target: 10, labelPt: 'Desbloquear 10 Conquistas', labelEn: 'Unlock 10 Achievements' },
    ],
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
  elementalist: {
    classId: 'elementalist',
    tierLabelPt: 'Pacto Elemental',
    unlockSummaryPt: 'Alcance a Onda 6, abata 600 monstros e forje 1 Fusão Arcana.',
    criteria: [
      { metric: 'bestWave', target: 6, labelPt: 'Alcançar Onda 6', labelEn: 'Reach Wave 6' },
      { metric: 'totalKills', target: 600, labelPt: 'Abater 600 monstros', labelEn: 'Slay 600 monsters' },
      { metric: 'fusionsForged', target: 1, labelPt: 'Forjar 1 Fusão Arcana', labelEn: 'Forge 1 Arcane Fusion' },
    ],
  },
  chronomancer: {
    classId: 'chronomancer',
    tierLabelPt: 'Domínio Temporal',
    unlockSummaryPt: 'Alcance a Onda 8, sobreviva 420s em uma partida e conquiste 2 Conquistas.',
    criteria: [
      { metric: 'bestWave', target: 8, labelPt: 'Alcançar Onda 8', labelEn: 'Reach Wave 8' },
      { metric: 'bestSurvivalSeconds', target: 420, labelPt: 'Sobreviver 7 min (420s)', labelEn: 'Survive 420s' },
      { metric: 'achievementsUnlocked', target: 2, labelPt: 'Desbloquear 2 Conquistas', labelEn: 'Unlock 2 Achievements' },
    ],
  },
  angel: {
    classId: 'angel',
    tierLabelPt: 'Ordem Seráfica',
    unlockSummaryPt: 'Alcance a Onda 10, derrote 3 Chefes e abra 8 Baús.',
    criteria: [
      { metric: 'bestWave', target: 10, labelPt: 'Alcançar Onda 10', labelEn: 'Reach Wave 10' },
      { metric: 'bossesSlain', target: 3, labelPt: 'Derrotar 3 Chefes', labelEn: 'Defeat 3 Bosses' },
      { metric: 'totalChests', target: 8, labelPt: 'Abrir 8 Baús', labelEn: 'Open 8 Chests' },
    ],
  },
  artificer: {
    classId: 'artificer',
    tierLabelPt: 'Forja Etérica',
    unlockSummaryPt: 'Alcance a Onda 10, abra 12 Baús e forje 2 Fusões Arcanas.',
    criteria: [
      { metric: 'bestWave', target: 10, labelPt: 'Alcançar Onda 10', labelEn: 'Reach Wave 10' },
      { metric: 'totalChests', target: 12, labelPt: 'Abrir 12 Baús', labelEn: 'Open 12 Chests' },
      { metric: 'fusionsForged', target: 2, labelPt: 'Forjar 2 Fusões Arcanas', labelEn: 'Forge 2 Arcane Fusions' },
    ],
  },
  riftwalker: {
    classId: 'riftwalker',
    tierLabelPt: 'Fenda Dimensional',
    unlockSummaryPt: 'Alcance a Onda 12, sobreviva a 1 Onda da Morte e tenha 4 Conquistas.',
    criteria: [
      { metric: 'bestWave', target: 12, labelPt: 'Alcançar Onda 12', labelEn: 'Reach Wave 12' },
      { metric: 'deathWavesSurvived', target: 1, labelPt: 'Sobreviver a 1 Onda da Morte', labelEn: 'Survive 1 Death Wave' },
      { metric: 'achievementsUnlocked', target: 4, labelPt: 'Desbloquear 4 Conquistas', labelEn: 'Unlock 4 Achievements' },
    ],
  },
  sky: {
    classId: 'sky',
    tierLabelPt: 'Vanguarda Celeste',
    unlockSummaryPt: 'Alcance a Onda 14, derrote 5 Chefes e sobreviva 540s.',
    criteria: [
      { metric: 'bestWave', target: 14, labelPt: 'Alcançar Onda 14', labelEn: 'Reach Wave 14' },
      { metric: 'bossesSlain', target: 5, labelPt: 'Derrotar 5 Chefes', labelEn: 'Defeat 5 Bosses' },
      { metric: 'bestSurvivalSeconds', target: 540, labelPt: 'Sobreviver 9 min (540s)', labelEn: 'Survive 540s' },
    ],
  },
  demigod: {
    classId: 'demigod',
    tierLabelPt: 'Sangue Divino',
    unlockSummaryPt: 'Alcance a Onda 16, abata 2.500 monstros e derrote 7 Chefes.',
    criteria: [
      { metric: 'bestWave', target: 16, labelPt: 'Alcançar Onda 16', labelEn: 'Reach Wave 16' },
      { metric: 'totalKills', target: 2500, labelPt: 'Abater 2.500 monstros', labelEn: 'Slay 2,500 monsters' },
      { metric: 'bossesSlain', target: 7, labelPt: 'Derrotar 7 Chefes', labelEn: 'Defeat 7 Bosses' },
    ],
  },
  dulahan: {
    classId: 'dulahan',
    tierLabelPt: 'Sentença do Carrasco',
    unlockSummaryPt: 'Alcance a Onda 18, derrote 8 Chefes e sobreviva a 2 Ondas da Morte.',
    criteria: [
      { metric: 'bestWave', target: 18, labelPt: 'Alcançar Onda 18', labelEn: 'Reach Wave 18' },
      { metric: 'bossesSlain', target: 8, labelPt: 'Derrotar 8 Chefes', labelEn: 'Defeat 8 Bosses' },
      { metric: 'deathWavesSurvived', target: 2, labelPt: 'Sobreviver a 2 Ondas da Morte', labelEn: 'Survive 2 Death Waves' },
    ],
  },
  god_of_guardians: null,
};

export interface EvaluatedCriterion extends RaceRequirementCriterion {
  current: number;
  completed: boolean;
  pct: number;
}

export interface EvaluatedRaceStatus {
  subjectId: SubjectId;
  isSuperior: boolean;
  unlocked: boolean;
  tierLabelPt: string;
  unlockSummaryPt: string;
  criteria: EvaluatedCriterion[];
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
  overallPct: number;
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
  progress: RaceProgressSnapshot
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
      overallPct: 100,
    };
  }

  const criteria: EvaluatedCriterion[] = rule.criteria.map((c) => {
    const current = Math.max(0, Number(progress[c.metric] || 0));
    const completed = current >= c.target;
    const pct = Math.max(0, Math.min(100, Math.round((current / Math.max(1, c.target)) * 100)));
    return { ...c, current, completed, pct };
  });

  const unlocked = criteria.every((c) => c.completed);
  const overallPct =
    criteria.length > 0
      ? Math.round(criteria.reduce((acc, c) => acc + c.pct, 0) / criteria.length)
      : 100;

  return {
    subjectId,
    isSuperior: true,
    unlocked,
    tierLabelPt: rule.tierLabelPt,
    unlockSummaryPt: rule.unlockSummaryPt,
    criteria,
    overallPct,
  };
}

export function evaluateAllRaces(
  progress: RaceProgressSnapshot
): Record<SubjectId, EvaluatedRaceStatus> {
  const result = {} as Record<SubjectId, EvaluatedRaceStatus>;
  for (const id of [...STARTER_RACE_IDS, ...SUPERIOR_RACE_IDS]) {
    result[id] = evaluateRaceUnlock(id, progress);
  }
  return result;
}

export function getUnlockedRaceIds(
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false
): SubjectId[] {
  const all = [...STARTER_RACE_IDS, ...SUPERIOR_RACE_IDS];
  if (isAdmin) return all;
  return all.filter((id) => evaluateRaceUnlock(id, progress).unlocked);
}

export function evaluateClassUnlock(
  classId: ClassId,
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false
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
      overallPct: 100,
    };
  }

  const criteria: EvaluatedCriterion[] = rule.criteria.map((c) => {
    const current = Math.max(0, Number(progress[c.metric] || 0));
    const completed = current >= c.target;
    const pct = Math.max(0, Math.min(100, Math.round((current / Math.max(1, c.target)) * 100)));
    return { ...c, current, completed, pct };
  });

  const unlockedByProgress = criteria.every((c) => c.completed);
  const overallPct =
    criteria.length > 0
      ? Math.round(criteria.reduce((acc, c) => acc + c.pct, 0) / criteria.length)
      : 100;

  return {
    classId,
    category: 'progression',
    unlocked: isAdmin || unlockedByProgress,
    unlockedByProgress,
    tierLabelPt: rule.tierLabelPt,
    unlockSummaryPt: rule.unlockSummaryPt,
    criteria,
    overallPct,
  };
}

export function evaluateAllClasses(
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false
): Record<ClassId, EvaluatedClassStatus> {
  const result = {} as Record<ClassId, EvaluatedClassStatus>;
  for (const id of [...STARTER_CLASS_IDS, ...UNLOCKABLE_CLASS_IDS, ...ADMIN_EXCLUSIVE_CLASS_IDS]) {
    result[id] = evaluateClassUnlock(id, progress, isAdmin);
  }
  return result;
}

export function getUnlockedClassIds(
  progress: RaceProgressSnapshot,
  isAdmin: boolean = false
): ClassId[] {
  const all = [...STARTER_CLASS_IDS, ...UNLOCKABLE_CLASS_IDS, ...ADMIN_EXCLUSIVE_CLASS_IDS];
  if (isAdmin) return all;
  return all.filter((id) => evaluateClassUnlock(id, progress, false).unlocked);
}

