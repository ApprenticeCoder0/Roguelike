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
  linearPerLevel: 14,
  polynomialFactor: 13,
  polynomialExponent: 1.75,
  lateGameThreshold: 8,
  lateGameSurgeFactor: 4.5,
  lateGameExponent: 2.1,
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
 * Balanced XP rewards per enemy archetype/tier (stronger foes grant more XP without breaking the curve).
 */
export function getEnemyXpReward(
  type: EnemyArchetype,
  tier: EnemyTier,
  wave: number = 1
): number {
  if (tier === 'boss') return Math.round(45 + Math.min(40, wave * 2.5));
  if (tier === 'elite') return 14;
  if (tier === 'miniboss' || type === 'goliath') return 7;
  if (type === 'bulwark' || type === 'summoner' || type === 'soul_drainer') return 3;
  if (type === 'artillery' || type === 'plague_carrier' || type === 'rift_hunter') return 2;
  return 1;
}

export function computeCooldown(baseCooldown: number, stats: PlayerStats, spellLevel: number): number {
  const levelBonus = Math.max(0, (spellLevel - 1) * 0.03);
  const totalReduction = Math.min(0.70, stats.cooldownReduction + levelBonus);
  return Math.max(0.15, baseCooldown * (1 - totalReduction));
}

export function calculateDamage(
  baseDamage: number,
  stats: PlayerStats,
  spellLevel: number = 1
): { damage: number; isCrit: boolean } {
  const attackRatio = stats.attack / 100;
  const amplifyRatio = 1 + stats.attackAmplify;
  const levelMult = 1 + (spellLevel - 1) * 0.18;

  let totalDamage = baseDamage * attackRatio * amplifyRatio * levelMult;

  const isCrit = Math.random() < stats.critRate;
  if (isCrit) {
    totalDamage *= stats.critDamage;
  }

  const variance = 0.95 + Math.random() * 0.1;
  return {
    damage: Math.max(1, Math.round(totalDamage * variance)),
    isCrit,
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
        stats.attackAmplify += 0.12 * lv;
        break;
      case 'vitality':
        stats.maxHp = Math.round(stats.maxHp * (1 + 0.15 * lv));
        stats.hpRegen += 0.8 * lv;
        break;
      case 'fast_casting':
        stats.cooldownReduction = Math.min(0.70, stats.cooldownReduction + 0.06 * lv);
        break;
      case 'arcane_effuse':
        stats.sizeMultiplier += 0.10 * lv;
        break;
      case 'haste':
        stats.moveSpeed = Math.round(stats.moveSpeed * (1 + 0.06 * lv));
        break;
      case 'snipe':
        stats.critRate = Math.min(0.95, stats.critRate + 0.05 * lv);
        stats.critDamage += 0.15 * lv;
        break;
      case 'concentration':
        stats.durationMultiplier += 0.12 * lv;
        break;
      case 'explorer':
        stats.itemPickupRange = Math.round(stats.itemPickupRange * (1 + 0.25 * lv));
        stats.manaGainMultiplier += 0.12 * lv;
        break;
      case 'arcane_ward':
        stats.armor += 3 * lv;
        stats.maxShield += 20 * lv;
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
      description: '+15% Attack Amplification.',
      descriptionPt: '+15% Amplificação de Ataque.',
      color: '#f43f5e',
      icon: 'flame',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Haste Aura',
      titlePt: 'Aura da Rapidez',
      description: '+8% Movement Speed and +6% Cooldown Reduction.',
      descriptionPt: '+8% Velocidade de Movimento e +6% Redução de Recarga.',
      color: '#38bdf8',
      icon: 'wind',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Colossal Expansion',
      titlePt: 'Expansão Colossal',
      description: '+15% All Magics Size and Area.',
      descriptionPt: '+15% Tamanho e Área de Todas as Magias.',
      color: '#a855f7',
      icon: 'maximize',
      levelBadge: 'BOON',
    },
    {
      type: 'stat_boon',
      title: 'Deadly Precision',
      titlePt: 'Precisão Mortal',
      description: '+8% Critical Strike Rate, +25% Critical Strike Damage.',
      descriptionPt: '+8% Chance Crítica, +25% Dano Crítico.',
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
      description: '+40 Max HP, +1.0 HP Regen/sec.',
      descriptionPt: '+40 HP Máximo, +1.0 Regeneração de HP/seg.',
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

  return options;
}

export function createInitialStats(subjectId: SubjectId = 'human', classId: ClassId = 'wizard'): PlayerStats {
  const stats: PlayerStats = {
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

  const subject = SUBJECTS[subjectId];
  if (subject) {
    subject.apply(stats);
  }

  const characterClass = CLASSES[classId];
  if (characterClass) {
    characterClass.apply(stats);
  }

  return stats;
}
