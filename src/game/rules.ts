import {
  PlayerStats,
  ActiveSpell,
  SpellId,
  UpgradeOption,
  SubjectId,
  ClassId,
  EnemyArchetype,
  EnemyTier,
  ActivePassiveMagic,
} from './types';
import { BASE_SPELLS, FUSION_RECIPES, PASSIVE_MAGICS, PASSIVE_MAGIC_LIST } from './spells';
import { SUBJECTS, CLASSES } from './subjects';

/**
 * Configurable Stage 4 XP Progression Model:
 * Smooth early levels (Lv.1-5), steadily escalating mid-game, and demanding late-game effort.
 */
export const XP_PROGRESSION_CONFIG = {
  baseLevel1Mana: 15,
  linearPerLevel: 11,
  polynomialFactor: 7.4,
  polynomialExponent: 1.58,
  lateGameThreshold: 18,
  lateGameSurgeFactor: 2.0,
  lateGameExponent: 1.85,
};

export function getRequiredMana(level: number): number {
  if (level <= 1) return XP_PROGRESSION_CONFIG.baseLevel1Mana;
  const lv = level - 1;
  const base =
    XP_PROGRESSION_CONFIG.baseLevel1Mana +
    lv * XP_PROGRESSION_CONFIG.linearPerLevel +
    Math.pow(level, XP_PROGRESSION_CONFIG.polynomialExponent) *
      XP_PROGRESSION_CONFIG.polynomialFactor;

  const lateExtra =
    level > XP_PROGRESSION_CONFIG.lateGameThreshold
      ? Math.pow(
          level - XP_PROGRESSION_CONFIG.lateGameThreshold,
          XP_PROGRESSION_CONFIG.lateGameExponent
        ) * XP_PROGRESSION_CONFIG.lateGameSurgeFactor
      : 0;

  return Math.round(base + lateExtra);
}

/**
 * Wave-synchronized XP rewards per enemy archetype/tier:
 * scales smoothly as wave EHP rises so players unlock synergies and fusions on schedule.
 */
export function getEnemyXpReward(
  type: EnemyArchetype,
  tier: EnemyTier,
  wave: number = 1
): number {
  const w = Math.max(1, Math.floor(wave));
  const waveScale = 1 + Math.min(2.6, Math.max(0, w - 1) * 0.11);

  if (tier === 'boss') {
    return Math.round(50 + Math.min(140, w * 4.2));
  }
  if (tier === 'elite') {
    const eliteScale = 1 + Math.min(2.0, Math.max(0, w - 1) * 0.09);
    return Math.max(14, Math.round(14 * eliteScale));
  }
  if (tier === 'miniboss' || type === 'goliath') {
    return Math.max(7, Math.round(7 * waveScale));
  }

  let baseXp = 1;
  if (
    type === 'bulwark' ||
    type === 'summoner' ||
    type === 'soul_drainer' ||
    type === 'slag_titan' ||
    type === 'dread_sentinel' ||
    type === 'chrono_gear' ||
    type === 'frost_sentinel'
  ) {
    baseXp = 3;
  } else if (
    type === 'artillery' ||
    type === 'plague_carrier' ||
    type === 'rift_hunter' ||
    type === 'thorn_stalker' ||
    type === 'umbral_reaver' ||
    type === 'void_eye' ||
    type === 'star_wraith' ||
    type === 'fallen_acolyte' ||
    type === 'brood_weaver'
  ) {
    baseXp = 2;
  }

  return Math.max(1, Math.round(baseXp * waveScale));
}

export const STAT_CAPS = {
  maxHpRegen: 5.5,
  attackAmplifySoftStart: 0.78,
  maxAttackAmplify: 1.85,
  maxCritRate: 0.80,
  critDamageSoftStart: 2.40,
  maxCritDamage: 2.95,
  maxDamageTakenReduction: 0.56,
  maxEvasionRate: 0.36,
  maxCooldownReduction: 0.58,
  maxEliteDamageBonus: 0.70,
  maxSizeMultiplier: 2.35,
  maxDurationMultiplier: 2.15,
  maxKillHealAmount: 1.2,
} as const;

export function applyStatSoftCapsAndLimits(stats: PlayerStats): PlayerStats {
  const amp = Math.max(0, stats.attackAmplify);
  const softStart = STAT_CAPS.attackAmplifySoftStart;
  const curvedAmp =
    amp <= softStart
      ? amp
      : softStart + (amp - softStart) / (1 + (amp - softStart) * 0.95);

  const cd = Math.max(1.0, stats.critDamage);
  const cdSoft = STAT_CAPS.critDamageSoftStart;
  const curvedCritDmg =
    cd <= cdSoft ? cd : cdSoft + (cd - cdSoft) / (1 + (cd - cdSoft) * 1.0);

  return {
    ...stats,
    hpRegen: Math.max(0, Math.min(STAT_CAPS.maxHpRegen, Number(stats.hpRegen.toFixed(2)))),
    attackAmplify: Math.min(STAT_CAPS.maxAttackAmplify, curvedAmp),
    critRate: Math.max(0, Math.min(STAT_CAPS.maxCritRate, stats.critRate)),
    critDamage: Math.min(STAT_CAPS.maxCritDamage, curvedCritDmg),
    damageTakenReduction: Math.max(0, Math.min(STAT_CAPS.maxDamageTakenReduction, stats.damageTakenReduction)),
    evasionRate: Math.max(0, Math.min(STAT_CAPS.maxEvasionRate, stats.evasionRate)),
    cooldownReduction: Math.max(0, Math.min(STAT_CAPS.maxCooldownReduction, stats.cooldownReduction)),
    eliteDamageBonus: Math.max(0, Math.min(STAT_CAPS.maxEliteDamageBonus, stats.eliteDamageBonus)),
    sizeMultiplier: Math.max(0.5, Math.min(STAT_CAPS.maxSizeMultiplier, stats.sizeMultiplier)),
    durationMultiplier: Math.max(0.5, Math.min(STAT_CAPS.maxDurationMultiplier, stats.durationMultiplier)),
    killHealAmount: Math.max(0, Math.min(STAT_CAPS.maxKillHealAmount, stats.killHealAmount)),
  };
}

export function computeCooldown(baseCooldown: number, stats: PlayerStats, spellLevel: number): number {
  const levelBonus = Math.max(0, (spellLevel - 1) * 0.024);
  const totalReduction = Math.min(STAT_CAPS.maxCooldownReduction, stats.cooldownReduction + levelBonus);
  return Math.max(0.22, baseCooldown * (1 - totalReduction));
}

export function calculatePreCritSpellDamage(
  baseDamage: number,
  stats: PlayerStats,
  spellLevel: number = 1
): number {
  const capped = applyStatSoftCapsAndLimits(stats);
  const attackRatio = Math.max(0.1, capped.attack / 100);
  const amplifyRatio = 1 + capped.attackAmplify;
  const levelMult = 1 + Math.max(0, spellLevel - 1) * 0.175;
  return baseDamage * attackRatio * amplifyRatio * levelMult;
}

export function resolveCritRoll(
  stats: PlayerStats,
  forceCrit?: boolean,
  rng: () => number = Math.random
): { isCrit: boolean; critMult: number } {
  const capped = applyStatSoftCapsAndLimits(stats);
  const isCrit = forceCrit !== undefined ? forceCrit : rng() < capped.critRate;
  return {
    isCrit,
    critMult: isCrit ? capped.critDamage : 1.0,
  };
}

export function calculateDamage(
  baseDamage: number,
  stats: PlayerStats,
  spellLevel: number = 1,
  rng: () => number = Math.random
): { damage: number; isCrit: boolean } {
  const preCrit = calculatePreCritSpellDamage(baseDamage, stats, spellLevel);
  const { isCrit, critMult } = resolveCritRoll(stats, undefined, rng);
  const variance = 0.95 + rng() * 0.1;
  return {
    damage: Math.max(1, Math.round(preCrit * critMult * variance)),
    isCrit,
  };
}

/**
 * Scales summoned ally damage with player attack, amplification, player level, and summonDamageMult
 * so spirits, skeletons, turrets, and clones stay impactful into late waves.
 */
export function computeSummonAllyDamage(
  baseDamage: number,
  stats: PlayerStats,
  playerLevel: number = 1,
  effectiveMult: number = 1.0
): number {
  const capped = applyStatSoftCapsAndLimits(stats);
  const attackRatio = Math.max(0.4, capped.attack / 100);
  const amplifyRatio = 1 + capped.attackAmplify * 0.85;
  const levelScale = 1 + Math.max(0, playerLevel - 1) * 0.085;
  const summonMult = Math.max(0.5, capped.summonDamageMult);
  return Math.max(
    1,
    Math.round(baseDamage * attackRatio * amplifyRatio * levelScale * summonMult * effectiveMult)
  );
}

export interface DamageBreakdown {
  preCritDamage: number;
  isCrit: boolean;
  critMultiplier: number;
  effectiveMult: number;
  eliteMult: number;
  finalDamage: number;
}

/**
 * Pure diagnostic & combat damage calculator ensuring Crit is NEVER applied more than once per hit.
 */
export function calculateDamageBreakdown(params: {
  baseDamage: number;
  stats: PlayerStats;
  spellLevel?: number;
  effectiveMult?: number;
  isEliteOrBoss?: boolean;
  enemyArmorRatio?: number;
  raceMult?: number;
  forceCrit?: boolean;
  variance?: number;
}): DamageBreakdown {
  const capped = applyStatSoftCapsAndLimits(params.stats);
  const preCritDamage = calculatePreCritSpellDamage(
    params.baseDamage,
    capped,
    params.spellLevel ?? 1
  );
  const { isCrit, critMult } = resolveCritRoll(capped, params.forceCrit);
  const effectiveMult = Math.max(0.1, params.effectiveMult ?? 1.0);
  const eliteMult = params.isEliteOrBoss ? 1 + capped.eliteDamageBonus : 1.0;
  const armorMult = 1 - Math.max(0, Math.min(0.75, params.enemyArmorRatio ?? 0));
  const raceMult = params.raceMult ?? 1.0;
  const variance = params.variance ?? 1.0;

  const rawFinal =
    preCritDamage * critMult * effectiveMult * eliteMult * armorMult * raceMult * variance;

  return {
    preCritDamage: Math.round(preCritDamage),
    isCrit,
    critMultiplier: critMult,
    effectiveMult,
    eliteMult,
    finalDamage: Math.max(1, Math.round(rawFinal)),
  };
}

export function applyPassiveMagics(
  stats: PlayerStats,
  activePassives: ActivePassiveMagic[]
): void {
  for (const p of activePassives) {
    const def = PASSIVE_MAGICS[p.id];
    const lv = Math.max(0, Math.min(def?.maxLevel || 5, p.level));
    if (lv <= 0) continue;

    switch (p.id) {
      case 'intelligence':
        stats.attackAmplify += 0.09 * lv;
        break;
      case 'vitality':
        stats.maxHp += Math.round(220 * 0.11 * lv);
        stats.hpRegen += 0.38 * lv;
        break;
      case 'fast_casting':
        stats.cooldownReduction = Math.min(STAT_CAPS.maxCooldownReduction, stats.cooldownReduction + 0.045 * lv);
        break;
      case 'arcane_effuse':
        stats.sizeMultiplier += 0.09 * lv;
        break;
      case 'haste':
        stats.moveSpeed += Math.round(155 * 0.05 * lv);
        break;
      case 'snipe':
        stats.critRate = Math.min(STAT_CAPS.maxCritRate, stats.critRate + 0.045 * lv);
        stats.critDamage += 0.11 * lv;
        break;
      case 'concentration':
        stats.durationMultiplier += 0.10 * lv;
        break;
      case 'explorer':
        stats.itemPickupRange = Math.round(stats.itemPickupRange * (1 + 0.22 * lv));
        stats.manaGainMultiplier += 0.11 * lv;
        break;
      case 'arcane_ward':
        stats.armor += 2.2 * lv;
        stats.maxShield += 14 * lv;
        break;
    }
  }
}

export function canFuse(activeSpells: ActiveSpell[], fusionId: SpellId): boolean {
  const recipe = FUSION_RECIPES.find((r) => r.id === fusionId);
  if (!recipe) return false;

  const primary = activeSpells.find((s) => s.id === recipe.primarySpell);
  const secondary = activeSpells.find((s) => s.id === recipe.secondarySpell);

  if (!primary || !secondary) return false;

  return primary.level >= 7 && secondary.level >= 5;
}

export function getAvailableFusions(
  activeSpells: ActiveSpell[],
  alreadyFused: SpellId[]
): SpellId[] {
  return FUSION_RECIPES
    .filter((recipe) => !alreadyFused.includes(recipe.id))
    .filter((recipe) => canFuse(activeSpells, recipe.id))
    .map((r) => r.id);
}

function buildPassiveUpgradeOption(
  passiveId: import('./types').PassiveMagicId,
  currentLevel: number
): UpgradeOption {
  const def = PASSIVE_MAGICS[passiveId];
  const nextLevel = currentLevel + 1;
  const isMax = nextLevel >= def.maxLevel;
  return {
    type: 'passive_magic',
    passiveId,
    title: `${def.name} Lv.${nextLevel}`,
    titlePt: `${def.namePt} Nv.${nextLevel}`,
    description: `${def.description} (${nextLevel}/${def.maxLevel})`,
    descriptionPt: `${def.perLevelDescPt} (${nextLevel}/${def.maxLevel})`,
    color: def.color,
    icon: def.icon,
    levelBadge: isMax ? `PASSIVE MAX (${nextLevel}/${def.maxLevel})` : `PASSIVE LV.${nextLevel}/${def.maxLevel}`,
  };
}

export function generateUpgradeOptions(
  activeSpells: ActiveSpell[],
  alreadyFused: SpellId[],
  _stats: PlayerStats,
  count: number = 3,
  activePassives: ActivePassiveMagic[] = []
): UpgradeOption[] {
  const options: UpgradeOption[] = [];

  // 1. Check for ready fusions first
  const availableFusions = getAvailableFusions(activeSpells, alreadyFused);
  if (availableFusions.length > 0) {
    const fusionId = availableFusions[0];
    const def = BASE_SPELLS[fusionId];
    const recipe = FUSION_RECIPES.find((r) => r.id === fusionId);
    if (def && recipe) {
      options.push({
        type: 'fusion',
        fusionId: fusionId,
        title: `FUSION: ${def.name}`,
        titlePt: `FUSÃO: ${def.namePt}`,
        description: def.description,
        descriptionPt: def.descriptionPt,
        isLegendary: true,
        color: def.color,
        icon: def.icon,
        levelBadge: 'LEGENDARY COMBINATION',
      });
    }
  }

  // 2. Offer upgrades for current active spells that are not maxed
  const upgradeableSpells = activeSpells.filter((s) => {
    const def = BASE_SPELLS[s.id];
    return !def.isFusion && s.level < def.maxLevel;
  });

  const shuffledUpgradeable = [...upgradeableSpells].sort(() => Math.random() - 0.5);
  for (const s of shuffledUpgradeable) {
    if (options.length >= Math.max(1, count - 1)) break;
    const def = BASE_SPELLS[s.id];
    const nextLevel = s.level + 1;
    const isMax = nextLevel === def.maxLevel;
    options.push({
      type: 'upgrade_spell',
      spellId: s.id,
      title: `${def.name} Lv.${nextLevel}`,
      titlePt: `${def.namePt} Nv.${nextLevel}`,
      description: isMax
        ? `MAX LEVEL: Unlocks spell synergy & fusion readiness! +25% damage & size.`
        : `Level ${nextLevel}: +18% Damage, -5% Cooldown, +10% Size.`,
      descriptionPt: isMax
        ? `NÍVEL MÁXIMO: Habilita fusão mística! +25% dano e tamanho.`
        : `Nível ${nextLevel}: +18% Dano, -5% Recarga, +10% Tamanho.`,
      color: def.color,
      icon: def.icon,
      levelBadge: isMax ? 'MAX LEVEL' : `Lv.${nextLevel}`,
    });
  }

  // 3. Always include 1 Magic Survival Basic Passive Magic in the roll when available
  const upgradeablePassives = PASSIVE_MAGIC_LIST.filter((p) => {
    const existing = activePassives.find((ap) => ap.id === p.id);
    return (existing?.level || 0) < p.maxLevel;
  });
  const shuffledPassives = [...upgradeablePassives].sort(() => Math.random() - 0.5);
  if (shuffledPassives.length > 0 && options.length < count) {
    const firstPassive = shuffledPassives.shift()!;
    const currentLv = activePassives.find((ap) => ap.id === firstPassive.id)?.level || 0;
    options.push(buildPassiveUpgradeOption(firstPassive.id, currentLv));
  }

  // 4. Offer Arcane Infusions for active spells
  const infusionKeys: import('./types').SpellInfusionType[] = [
    'aoe_expansion',
    'velocity_surge',
    'split_fork',
    'elemental_fire',
    'elemental_frost',
    'elemental_shock',
    'temporal_haste',
  ];

  const eligibleForInfusion = activeSpells.filter((s) => (s.infusions?.length || 0) < 3);
  if (eligibleForInfusion.length > 0 && Math.random() < 0.65 && options.length < count) {
    const target = eligibleForInfusion[Math.floor(Math.random() * eligibleForInfusion.length)];
    const def = BASE_SPELLS[target.id];
    const availableInfusions = infusionKeys.filter((k) => !(target.infusions || []).includes(k));
    if (availableInfusions.length > 0) {
      const chosenInfusion = availableInfusions[Math.floor(Math.random() * availableInfusions.length)];
      const infMeta: Record<string, { name: string; namePt: string; desc: string; descPt: string; color: string; icon: string }> = {
        aoe_expansion: {
          name: 'Gravitational Bloom',
          namePt: 'Expansão Gravitacional',
          desc: '+30% AoE & Impact Radius.',
          descPt: '+30% de Área de Efeito e Raio de Impacto.',
          color: '#c084fc',
          icon: 'maximize',
        },
        velocity_surge: {
          name: 'Kinetic Thrust',
          namePt: 'Impulso Cinético',
          desc: '+35% Projectile Velocity & Orbital Spin.',
          descPt: '+35% de Velocidade de Projétil e Rotação.',
          color: '#38bdf8',
          icon: 'wind',
        },
        split_fork: {
          name: 'Rift Bifurcation',
          namePt: 'Bifurcação de Fenda',
          desc: '+1 Additional Projectile / Wave.',
          descPt: '+1 Projétil ou Feixe Adicional por disparo.',
          color: '#facc15',
          icon: 'git-branch',
        },
        elemental_fire: {
          name: 'Pyretic Transmutation',
          namePt: 'Transmutação Ígnea',
          desc: 'Infuses hits with Blazing Fire & Burn DoT.',
          descPt: 'Infunde dano ígneo e Queimadura contínua.',
          color: '#f97316',
          icon: 'flame',
        },
        elemental_frost: {
          name: 'Glacial Resonance',
          namePt: 'Ressonância Glacial',
          desc: 'Infuses Arctic Chill slowing & freezing swarms.',
          descPt: 'Infunde frio polar, causando lentidão e congelamento.',
          color: '#7dd3fc',
          icon: 'snowflake',
        },
        elemental_shock: {
          name: 'Voltaic Arc',
          namePt: 'Arco Voltaico',
          desc: 'Strikes arc lightning to adjacent enemies.',
          descPt: 'Golpes geram arcos de choque em cadeia.',
          color: '#fef08a',
          icon: 'zap',
        },
        temporal_haste: {
          name: 'Chronoshift',
          namePt: 'Aceleração Temporal',
          desc: '-20% Cooldown interval for this magic.',
          descPt: '-20% no Tempo de Recarga desta magia.',
          color: '#34d399',
          icon: 'clock',
        },
      };

      const meta = infMeta[chosenInfusion];
      if (meta && def) {
        options.push({
          type: 'arcane_infusion',
          targetSpellId: target.id,
          infusionType: chosenInfusion,
          title: `INFUSION: ${meta.name}`,
          titlePt: `INFUSÃO: ${meta.namePt}`,
          description: `Customizes ${def.name}: ${meta.desc}`,
          descriptionPt: `Customiza ${def.namePt}: ${meta.descPt}`,
          levelBadge: `INFUSION -> ${def.name}`,
          color: meta.color,
          icon: meta.icon,
        });
      }
    }
  }

  // 5. Offer new active spells if player has fewer than 6 active spells
  const activeBaseCount = activeSpells.filter((s) => !BASE_SPELLS[s.id]?.isFusion).length;
  if (activeBaseCount < 6) {
    const baseSpellIds = Object.keys(BASE_SPELLS).filter(
      (k) => !BASE_SPELLS[k as SpellId].isFusion
    ) as SpellId[];
    const unlearnedSpells = baseSpellIds.filter(
      (id) => !activeSpells.some((s) => s.id === id)
    );

    const shuffledUnlearned = [...unlearnedSpells].sort(() => Math.random() - 0.5);
    for (const id of shuffledUnlearned) {
      if (options.length >= count) break;
      const def = BASE_SPELLS[id];
      options.push({
        type: 'new_spell',
        spellId: id,
        title: `Learn: ${def.name}`,
        titlePt: `Aprender: ${def.namePt}`,
        description: def.description,
        descriptionPt: def.descriptionPt,
        color: def.color,
        icon: def.icon,
        levelBadge: 'NEW MAGIC',
      });
    }
  }

  // 6. Fill remaining slots with additional Basic Passive Magics
  for (const p of shuffledPassives) {
    if (options.length >= count) break;
    const currentLv = activePassives.find((ap) => ap.id === p.id)?.level || 0;
    options.push(buildPassiveUpgradeOption(p.id, currentLv));
  }

  // 7. Endless stat boons fallback once active spells and passive magics are exhausted
  const boons: UpgradeOption[] = [
    {
      type: 'stat_boon',
      title: 'Arcane Power',
      titlePt: 'Poder Arcano',
      description: '+12% Attack Amplification.',
      descriptionPt: '+12% Amplificação de Ataque.',
      color: '#f43f5e',
      icon: 'flame',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Haste Aura',
      titlePt: 'Aura da Rapidez',
      description: '+8% Movement Speed and +5% Cooldown Reduction.',
      descriptionPt: '+8% Velocidade de Movimento e +5% Redução de Recarga.',
      color: '#38bdf8',
      icon: 'wind',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Colossal Expansion',
      titlePt: 'Expansão Colossal',
      description: '+12% All Magics Size and Area.',
      descriptionPt: '+12% Tamanho e Área de Todas as Magias.',
      color: '#a855f7',
      icon: 'maximize',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Deadly Precision',
      titlePt: 'Precisão Mortal',
      description: '+6% Critical Strike Rate, +18% Critical Strike Damage.',
      descriptionPt: '+6% Chance Crítica, +18% Dano Crítico.',
      color: '#eab308',
      icon: 'crosshair',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Essence Extraction',
      titlePt: 'Extração de Essência',
      description: '+25% Item Pickup Range, +15% Mana Gain.',
      descriptionPt: '+25% Raio de Coleta de Itens, +15% Ganho de Mana.',
      color: '#10b981',
      icon: 'magnet',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Vitality Blessing',
      titlePt: 'Bênção de Vitalidade',
      description: '+30 Max HP, +0.6 HP Regen/sec.',
      descriptionPt: '+30 HP Máximo, +0.6 Regeneração de HP/seg.',
      color: '#22c55e',
      icon: 'heart',
      levelBadge: 'BOON',
    },
  ];

  const shuffledBoons = [...boons].sort(() => Math.random() - 0.5);
  for (const boon of shuffledBoons) {
    if (options.length >= count) break;
    options.push(boon);
  }

  if (options.length === 0 && boons.length > 0) {
    options.push(boons[0]);
  }

  return options;
}

function buildNeutralBaseStats(): PlayerStats {
  return {
    maxHp: 220,
    hp: 220,
    hpRegen: 0.5,
    attack: 100,
    attackAmplify: 0,
    sizeMultiplier: 1.0,
    durationMultiplier: 1.0,
    cooldownReduction: 0.0,
    moveSpeed: 155,
    critRate: 0.05,
    critDamage: 2.0,
    itemPickupRange: 90,
    manaGainMultiplier: 1.0,
    lifeOrbRecovery: 35,
    damageTakenReduction: 0,
    evasionRate: 0.03,
    armor: 0,
    shield: 0,
    maxShield: 0,
    summonDamageMult: 1.0,
    summonDurationMult: 1.0,
    bonusSummonCap: 0,
    eliteDamageBonus: 0,
    killHealAmount: 0,
  };
}

export function createInitialStats(
  subjectId: SubjectId = 'human',
  classId: ClassId = 'wizard',
  options?: { doubleBaseContributions?: boolean }
): PlayerStats {
  const baseline = buildNeutralBaseStats();
  const subject = SUBJECTS[subjectId];
  const characterClass = CLASSES[classId];

  if (!options?.doubleBaseContributions) {
    const stats = { ...baseline };
    if (subject) subject.apply(stats);
    if (characterClass) characterClass.apply(stats);
    stats.hp = stats.maxHp;
    stats.shield = stats.maxShield;
    return stats;
  }

  const withSubject = { ...baseline };
  if (subject) subject.apply(withSubject);

  const withClass = { ...baseline };
  if (characterClass) characterClass.apply(withClass);

  const doubled = { ...baseline };
  const keys = Object.keys(baseline) as Array<keyof PlayerStats>;
  for (const key of keys) {
    if (key === 'hp' || key === 'shield') continue;
    const baseVal = baseline[key];
    const raceDelta = withSubject[key] - baseVal;
    const classDelta = withClass[key] - baseVal;
    doubled[key] = baseVal + raceDelta * 2 + classDelta * 2;
  }

  doubled.maxHp = Math.max(20, Math.round(doubled.maxHp));
  doubled.hp = doubled.maxHp;
  doubled.maxShield = Math.max(0, Math.round(doubled.maxShield));
  doubled.shield = doubled.maxShield;
  doubled.hpRegen = Math.max(0, Number(doubled.hpRegen.toFixed(2)));
  doubled.cooldownReduction = Math.max(0, Math.min(STAT_CAPS.maxCooldownReduction, doubled.cooldownReduction));
  doubled.critRate = Math.max(0, Math.min(STAT_CAPS.maxCritRate, doubled.critRate));
  doubled.damageTakenReduction = Math.max(
    0,
    Math.min(STAT_CAPS.maxDamageTakenReduction, doubled.damageTakenReduction)
  );
  doubled.evasionRate = Math.max(0, Math.min(STAT_CAPS.maxEvasionRate, doubled.evasionRate));
  doubled.sizeMultiplier = Math.max(0.5, Math.min(STAT_CAPS.maxSizeMultiplier, doubled.sizeMultiplier));
  doubled.durationMultiplier = Math.max(0.5, Math.min(STAT_CAPS.maxDurationMultiplier, doubled.durationMultiplier));
  return doubled;
}
