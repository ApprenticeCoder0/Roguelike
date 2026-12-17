import {
  DifficultyScaleSnapshot,
  DungeonDifficultyId,
  DungeonPlayerState,
  DungeonRegionId,
  DungeonRoomType,
  PlayerPowerReport,
} from './types';

const DIFFICULTY_PRESET: Record<
  DungeonDifficultyId,
  { hpMult: number; dmgMult: number; countMult: number; eliteBonus: number; labelPt: string }
> = {
  normal: { hpMult: 1.02, dmgMult: 1.0, countMult: 1.0, eliteBonus: 0.02, labelPt: 'Normal' },
  veteran: { hpMult: 1.42, dmgMult: 1.25, countMult: 1.20, eliteBonus: 0.12, labelPt: 'Veterano' },
  nightmare: { hpMult: 1.86, dmgMult: 1.48, countMult: 1.36, eliteBonus: 0.22, labelPt: 'Pesadelo' },
  abyssal: { hpMult: 2.28, dmgMult: 1.72, countMult: 1.52, eliteBonus: 0.30, labelPt: 'Abissal' },
};

const REGION_PRESET: Record<DungeonRegionId, number> = {
  buried_catacombs: 1.0,
  abyssal_forge: 1.24,
  fungal_forest: 1.38,
};

const RARITY_SCORE: Record<string, number> = {
  common: 10,
  rare: 22,
  epic: 38,
  legendary: 60,
  mythic: 85,
};

export function evaluatePlayerPower(player: DungeonPlayerState): PlayerPowerReport {
  const s = player.stats;
  const projFactor = 1 + Math.min(4, s.projectileCountBonus) * 0.26;
  const critFactor = 1 + s.critChance * (s.critMultiplier - 1);
  const dotFactor = 1 + (s.bleedBonus + s.poisonBonus + s.fireBonus) * 0.25;
  const estimatedDps = Math.round(s.attackPower * s.attackSpeed * critFactor * projFactor * dotFactor);

  const armorMitigation = 1 + s.armor * 0.028;
  const effectiveHp = Math.round((s.maxHp + s.maxShield * 1.15) * armorMitigation);

  const mobilityScore = Math.round((s.moveSpeed - 140) * 0.45 + s.cooldownReduction * 85);
  const sustainScore = Math.round(s.hpRegen * 8 + s.lifesteal * 320 + s.healPower * 22);

  const weaponScore = player.weapon
    ? (RARITY_SCORE[player.weapon.rarity] || 10) + player.weapon.level * 12
    : 4;
  const gearScore = Object.values(player.gear).reduce(
    (sum, item) => sum + (item ? RARITY_SCORE[item.rarity] || 10 : 0),
    0
  );
  const relicScore = player.relics.reduce((sum, r) => sum + (RARITY_SCORE[r.rarity] || 14), 0);
  const synergyScore = player.activeSynergies.reduce((sum, syn) => sum + (syn.tier === 2 ? 48 : 26), 0);

  const evolutionMultiplier = player.evolutionId ? 1.22 : 1.0;

  const rawScore =
    estimatedDps * 1.15 +
    effectiveHp * 0.28 +
    Math.max(0, mobilityScore) * 0.9 +
    sustainScore * 0.8 +
    weaponScore +
    gearScore * 0.75 +
    relicScore +
    synergyScore +
    player.level * 16;

  const totalScore = Math.round(rawScore * evolutionMultiplier);

  return {
    playerId: player.id,
    totalScore,
    estimatedDps,
    effectiveHp,
    mobilityScore,
    sustainScore,
    synergyScore,
    evolutionMultiplier,
  };
}

/**
 * Computes balanced group power using weighted mean + carry influence + diminishing party factor.
 * Prevents 4 players from steamrolling solo curves OR getting crushed by naive N*scale multiplication.
 */
export function evaluateGroupPower(players: DungeonPlayerState[]): {
  activeCount: number;
  groupPowerScore: number;
  reports: PlayerPowerReport[];
  hasSupportSynergy: boolean;
} {
  const living = players.filter((p) => !p.dead);
  const pool = living.length > 0 ? living : players;
  const reports = pool.map(evaluatePlayerPower).sort((a, b) => b.totalScore - a.totalScore);

  if (reports.length === 0) {
    return { activeCount: 1, groupPowerScore: 180, reports: [], hasSupportSynergy: false };
  }

  const mean = reports.reduce((acc, r) => acc + r.totalScore, 0) / reports.length;
  const topCarry = reports[0].totalScore;
  const hasSupport = pool.some(
    (p) =>
      p.archetypeId === 'bishop' ||
      p.archetypeId === 'angel' ||
      p.archetypeId === 'shaman' ||
      p.archetypeId === 'sky' ||
      p.archetypeId === 'hydromancer' ||
      p.archetypeId === 'frostweaver' ||
      p.archetypeId === 'plague_doctor' ||
      p.evolutionId === 'high_bishop' ||
      p.evolutionId === 'archangel'
  );
  const hasFrontline = pool.some(
    (p) =>
      p.archetypeId === 'demigod' ||
      p.archetypeId === 'magma_mage' ||
      p.archetypeId === 'artificer' ||
      p.archetypeId === 'pyromancer' ||
      p.archetypeId === 'spellblade' ||
      p.archetypeId === 'inquisitor' ||
      p.archetypeId === 'blood_mage'
  );
  const hasSupportSynergy = pool.length > 1 && hasSupport && hasFrontline;

  const teamComboBonus = hasSupportSynergy ? 1.06 : pool.length > 1 ? 1.02 : 1.0;
  // Weighted: 68% average build + 32% strongest carry (includes gear/relic/weapon scores)
  const weightedBase = mean * 0.68 + topCarry * 0.32;
  const groupPowerScore = Math.round(weightedBase * teamComboBonus);

  return {
    activeCount: Math.max(1, pool.length),
    groupPowerScore,
    reports,
    hasSupportSynergy,
  };
}

/**
 * Freezes encounter scaling when entering a room or starting a boss fight.
 * Never recalculates mid-fight to guarantee deterministic fairness and prevent swap exploits.
 */
export function freezeEncounterDifficulty(params: {
  roomId: string;
  roomType: DungeonRoomType;
  depth: number;
  regionId: DungeonRegionId;
  difficulty: DungeonDifficultyId;
  players: DungeonPlayerState[];
  elapsedTime: number;
}): DifficultyScaleSnapshot {
  const diff = DIFFICULTY_PRESET[params.difficulty];
  const regMult = REGION_PRESET[params.regionId];
  const group = evaluateGroupPower(params.players);

  // Baseline expected power around start of run is ~220; rises toward ~680+ with gear/relics
  const powerDelta = Math.max(-0.2, Math.min(1.25, (group.groupPowerScore - 220) / 360));
  const depthFactor = 1 + params.depth * 0.12;

  // Sub-linear multiplayer scaling: 1p=1.0, 2p=1.55, 3p=2.08, 4p=2.56 HP
  const partyHpFactor =
    group.activeCount <= 1 ? 1.0 : 1.0 + (group.activeCount - 1) * 0.54;
  const partyCountFactor =
    group.activeCount <= 1 ? 1.0 : 1.0 + (group.activeCount - 1) * 0.36;
  const partyDamageFactor =
    group.activeCount <= 1 ? 1.0 : 1.0 + (group.activeCount - 1) * 0.09;

  const roomTypeBonus =
    params.roomType === 'boss'
      ? 1.32
      : params.roomType === 'miniboss'
      ? 1.18
      : params.roomType === 'elite'
      ? 1.15
      : params.roomType === 'advanced_combat'
      ? 1.08
      : 1.0;

  const hpMultiplier = Number(
    (diff.hpMult * regMult * depthFactor * partyHpFactor * roomTypeBonus * (1 + powerDelta * 0.54)).toFixed(3)
  );
  const damageMultiplier = Number(
    (diff.dmgMult * (0.95 + regMult * 0.08) * (1 + params.depth * 0.045) * partyDamageFactor * (1 + powerDelta * 0.22)).toFixed(3)
  );
  const enemyCountMultiplier = Number((diff.countMult * partyCountFactor).toFixed(3));
  const eliteChance = Math.min(0.68, 0.09 + params.depth * 0.048 + diff.eliteBonus);

  return {
    roomId: params.roomId,
    frozenAtTime: params.elapsedTime,
    playerCount: group.activeCount,
    groupPowerScore: group.groupPowerScore,
    hpMultiplier,
    damageMultiplier,
    enemyCountMultiplier,
    eliteChance,
    tierLabelPt: `${diff.labelPt} · Poder ${group.groupPowerScore}`,
  };
}

export function getDifficultyLabelPt(id: DungeonDifficultyId): string {
  return DIFFICULTY_PRESET[id]?.labelPt || 'Normal';
}
