import {
  Artifact,
  BerserkerInstinctState,
  ChestOpenPayload,
  ChestTier,
  InventoryItem,
  ItemKind,
  ItemRarity,
  PlayerStats,
  SupportCategory,
} from './types';

export interface LootItemDefinition {
  id: string;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  rarity: ItemRarity;
  kind: ItemKind;
  category: SupportCategory;
  icon: string;
  maxLevel: number;
  recycleValue: number;
  apply: (stats: PlayerStats, level?: number) => void;
}

export const BERSERKER_INSTINCT_CONFIG = {
  triggerHpRatio: 0.30, // < 30% max HP
  rearmHpRatio: 0.50,  // Must recover > 50% max HP before re-triggering
  durationSeconds: 8.0,
  damageBonus: 0.15,   // +15% Attack Amplify
  speedBonus: 0.15,    // +15% Movement Speed
  cooldownSeconds: 60.0,
  grantsInvulnerability: false, // Invulnerability strictly removed
};

export type ChestSpawnSource = 'normal' | 'miniboss' | 'elite' | 'chunk' | 'boss' | 'event';

export const CHEST_SPAWN_CONFIG = {
  minIntervalSeconds: 42, // Minimum cooldown between non-milestone chests
  maxSimultaneousAmbientChests: 2, // Max simultaneous non-milestone chests on ground
  hardCapActiveChests: 3, // Hard cap for random/chunk spawns on map
  normalDropChance: 0.0008, // Drastically reduced from 0.008 (0.08%)
  minibossDropChance: 0.18, // Reduced from 0.45 (18%)
  eliteBaseDropChance: 0.28, // Reduced from 1.00 (28% -> up to 40% late waves)
  eliteMaxDropChance: 0.40,
  chunkDropChance: 0.0045, // Reduced from 0.023 (0.45% per chunk orb)
  bossChestCount: 1, // Reduced from 2 to 1 primary chest per boss kill
};

/**
 * Coordinates global chest spawns across mobs, elites, minibosses, bosses, events, and map chunks
 * so exploration remains rewarding without flooding the map or modal loop.
 */
export class ChestSpawnDirector {
  private lastRandomChestTime: number = -999;
  private consecutiveRandomCount: number = 0;

  public reset(): void {
    this.lastRandomChestTime = -999;
    this.consecutiveRandomCount = 0;
  }

  public canSpawnChest(
    source: ChestSpawnSource,
    runTime: number,
    activeChestsOnMap: number,
    wave: number = 1,
    rng: () => number = Math.random
  ): boolean {
    if (source === 'boss' || source === 'event') {
      return true;
    }

    if (activeChestsOnMap >= CHEST_SPAWN_CONFIG.hardCapActiveChests) {
      return false;
    }
    if (activeChestsOnMap >= CHEST_SPAWN_CONFIG.maxSimultaneousAmbientChests) {
      return false;
    }

    const cooldownScale = Math.max(0.75, 1 - wave * 0.012);
    const requiredInterval =
      CHEST_SPAWN_CONFIG.minIntervalSeconds *
      cooldownScale *
      (1 + Math.min(0.4, this.consecutiveRandomCount * 0.15));

    if (runTime - this.lastRandomChestTime < requiredInterval) {
      return false;
    }

    if (source === 'normal') {
      return rng() < CHEST_SPAWN_CONFIG.normalDropChance;
    }
    if (source === 'miniboss') {
      return rng() < CHEST_SPAWN_CONFIG.minibossDropChance;
    }
    if (source === 'elite') {
      const chance = Math.min(
        CHEST_SPAWN_CONFIG.eliteMaxDropChance,
        CHEST_SPAWN_CONFIG.eliteBaseDropChance + Math.max(0, wave - 2) * 0.01
      );
      return rng() < chance;
    }
    return true;
  }

  public recordChestSpawn(source: ChestSpawnSource, runTime: number): void {
    if (source === 'boss' || source === 'event') {
      this.consecutiveRandomCount = 0;
      return;
    }
    this.lastRandomChestTime = runTime;
    this.consecutiveRandomCount += 1;
  }
}

export interface ChestDropTierConfig {
  tier: ChestTier;
  label: string;
  labelPt: string;
  relicChance: number; // 0.015 for common, 0.04 for rare, 0.085 for epic
  bonusShardsMin: number;
  bonusShardsMax: number;
  rareSupportWeight: number;
  epicSupportWeight: number;
  choiceCount: number; // 2 choices for Common, 3 choices for Rare/Epic/Divine
  divineChoiceCount: number;
}

export const CHEST_DROP_CONFIG: Record<ChestTier, ChestDropTierConfig> = {
  common: {
    tier: 'common',
    label: 'Iron Chest',
    labelPt: 'Baú Comum',
    relicChance: 0.015, // 1.5%
    bonusShardsMin: 4,
    bonusShardsMax: 8,
    rareSupportWeight: 0.25,
    epicSupportWeight: 0.0,
    choiceCount: 2,
    divineChoiceCount: 0,
  },
  rare: {
    tier: 'rare',
    label: 'Sapphire Chest',
    labelPt: 'Baú Raro',
    relicChance: 0.04, // 4%
    bonusShardsMin: 10,
    bonusShardsMax: 18,
    rareSupportWeight: 0.65,
    epicSupportWeight: 0.18,
    choiceCount: 3,
    divineChoiceCount: 0,
  },
  epic: {
    tier: 'epic',
    label: 'Abyssal Epic Chest',
    labelPt: 'Baú Épico',
    relicChance: 0.085, // 8.5%
    bonusShardsMin: 20,
    bonusShardsMax: 35,
    rareSupportWeight: 0.40,
    epicSupportWeight: 0.60,
    choiceCount: 3,
    divineChoiceCount: 0,
  },
  divine: {
    tier: 'divine',
    label: 'Divine Reward Chest',
    labelPt: 'Baú Divino',
    relicChance: 0, // Always yields Divine Artifact selection
    bonusShardsMin: 40,
    bonusShardsMax: 65,
    rareSupportWeight: 0,
    epicSupportWeight: 0,
    choiceCount: 3,
    divineChoiceCount: 3,
  },
};

// -----------------------------------------------------------------------------
// SUPPORT ITEMS (Chest-only secondary items across 5 distinct categories)
// -----------------------------------------------------------------------------
export const SUPPORT_ITEMS: LootItemDefinition[] = [
  // OFFENSIVE
  {
    id: 'whetstone_edge',
    name: 'Abyssal Whetstone',
    namePt: 'Pedra de Amolar Abissal',
    description: '+12 Attack Power (+4 per upgrade).',
    descriptionPt: '+12 de Poder de Ataque (+4 por melhoria).',
    rarity: 'common',
    kind: 'support',
    category: 'offensive',
    icon: 'sword',
    maxLevel: 5,
    recycleValue: 10,
    apply: (s, lvl = 1) => {
      s.attack += 12 + (lvl - 1) * 4;
    },
  },
  {
    id: 'executioners_lens',
    name: "Executioner's Lens",
    namePt: 'Lente do Carrasco',
    description: '+6% Crit Rate and +20% Crit Damage.',
    descriptionPt: '+6% Chance Crítica e +20% Dano Crítico.',
    rarity: 'rare',
    kind: 'support',
    category: 'offensive',
    icon: 'crosshair',
    maxLevel: 5,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.critRate = Math.min(0.85, s.critRate + 0.06 + (lvl - 1) * 0.015);
      s.critDamage += 0.20 + (lvl - 1) * 0.08;
    },
  },
  {
    id: 'rune_magnifying_glass',
    name: 'Rune Amplifier',
    namePt: 'Amplificador Rúnico',
    description: '+14% Spell Size & Blast Radius.',
    descriptionPt: '+14% Tamanho e Área de Magias.',
    rarity: 'rare',
    kind: 'support',
    category: 'offensive',
    icon: 'maximize',
    maxLevel: 5,
    recycleValue: 16,
    apply: (s, lvl = 1) => {
      s.sizeMultiplier += 0.14 + (lvl - 1) * 0.04;
    },
  },
  {
    id: 'ember_catalyst',
    name: 'Ember Catalyst',
    namePt: 'Catalisador de Brasa',
    description: '+12% Attack Amplification (+4% per upgrade).',
    descriptionPt: '+12% Amplificação de Dano (+4% por melhoria).',
    rarity: 'epic',
    kind: 'support',
    category: 'offensive',
    icon: 'flame',
    maxLevel: 5,
    recycleValue: 26,
    apply: (s, lvl = 1) => {
      s.attackAmplify += 0.12 + (lvl - 1) * 0.04;
    },
  },

  // DEFENSIVE
  {
    id: 'ironclad_pauldrons',
    name: 'Ironclad Pauldrons',
    namePt: 'Ombreiras de Ferro',
    description: '+5 Flat Armor and +5% Damage Reduction.',
    descriptionPt: '+5 de Armadura e +5% Redução de Dano.',
    rarity: 'common',
    kind: 'support',
    category: 'defensive',
    icon: 'shield',
    maxLevel: 5,
    recycleValue: 10,
    apply: (s, lvl = 1) => {
      s.armor += 5 + (lvl - 1) * 2;
      s.damageTakenReduction = Math.min(0.75, s.damageTakenReduction + 0.05 + (lvl - 1) * 0.015);
    },
  },
  {
    id: 'wardens_aegis',
    name: "Warden's Wardstone",
    namePt: 'Pedra Protetora do Guardião',
    description: 'Grants +45 Rechargeable Barrier Shield and +25 Max HP.',
    descriptionPt: 'Concede +45 de Escudo Protetor e +25 HP Máximo.',
    rarity: 'rare',
    kind: 'support',
    category: 'defensive',
    icon: 'shield-alert',
    maxLevel: 5,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      const bonusShield = 45 + (lvl - 1) * 15;
      s.maxShield += bonusShield;
      s.shield = Math.min(s.maxShield, s.shield + bonusShield);
      s.maxHp += 25;
      s.hp = Math.min(s.maxHp, s.hp + 25);
    },
  },
  {
    id: 'bloodmoss_vial',
    name: 'Bloodmoss Vial',
    namePt: 'Frasco de Musgo Sanguíneo',
    description: '+1.2 HP Regen/sec and +15 Life Orb Healing.',
    descriptionPt: '+1.2 Regen de HP/seg e +15 Cura em Orbes de Vida.',
    rarity: 'common',
    kind: 'support',
    category: 'defensive',
    icon: 'heart',
    maxLevel: 5,
    recycleValue: 12,
    apply: (s, lvl = 1) => {
      s.hpRegen += 1.2 + (lvl - 1) * 0.4;
      s.lifeOrbRecovery += 15 + (lvl - 1) * 5;
    },
  },
  {
    id: 'phantom_cloak',
    name: 'Veil of Shadows',
    namePt: 'Véu das Sombras',
    description: '+7% Evasion Rate and +8% Damage Reduction.',
    descriptionPt: '+7% Esquiva e +8% Redução de Dano.',
    rarity: 'epic',
    kind: 'support',
    category: 'defensive',
    icon: 'wind',
    maxLevel: 5,
    recycleValue: 24,
    apply: (s, lvl = 1) => {
      s.evasionRate = Math.min(0.5, s.evasionRate + 0.07 + (lvl - 1) * 0.015);
      s.damageTakenReduction = Math.min(0.75, s.damageTakenReduction + 0.08);
    },
  },

  // UTILITY
  {
    id: 'swiftstride_greaves',
    name: 'Swiftstride Greaves',
    namePt: 'Grevas da Agilidade',
    description: '+14 Movement Speed and +4% Evasion.',
    descriptionPt: '+14 Velocidade de Movimento e +4% Esquiva.',
    rarity: 'common',
    kind: 'support',
    category: 'utility',
    icon: 'footprints',
    maxLevel: 5,
    recycleValue: 10,
    apply: (s, lvl = 1) => {
      s.moveSpeed += 14 + (lvl - 1) * 4;
      s.evasionRate = Math.min(0.5, s.evasionRate + 0.04);
    },
  },
  {
    id: 'scholar_astrolabe',
    name: "Scholar's Astrolabe",
    namePt: 'Astrolábio do Erudito',
    description: '+12% Mana Gain and +30px Item Pickup Range.',
    descriptionPt: '+12% Ganho de Mana e +30px Raio de Coleta.',
    rarity: 'common',
    kind: 'support',
    category: 'utility',
    icon: 'orbit',
    maxLevel: 5,
    recycleValue: 11,
    apply: (s, lvl = 1) => {
      s.manaGainMultiplier += 0.12 + (lvl - 1) * 0.04;
      s.itemPickupRange += 30 + (lvl - 1) * 10;
    },
  },
  {
    id: 'quickening_pendulum',
    name: 'Quickening Pendulum',
    namePt: 'Pêndulo Acelerador',
    description: '+6% Cooldown Reduction and +10% Spell Duration.',
    descriptionPt: '+6% Redução de Recarga e +10% Duração.',
    rarity: 'rare',
    kind: 'support',
    category: 'utility',
    icon: 'clock',
    maxLevel: 5,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.cooldownReduction = Math.min(0.70, s.cooldownReduction + 0.06 + (lvl - 1) * 0.015);
      s.durationMultiplier += 0.10;
    },
  },

  // SUMMONING
  {
    id: 'spirit_censer',
    name: 'Spirit Censer',
    namePt: 'Incensário Espiritual',
    description: '+22% Spirit, Undead & Construct Damage.',
    descriptionPt: '+22% Dano de Espíritos, Mortos-Vivos e Constructos.',
    rarity: 'rare',
    kind: 'support',
    category: 'summoning',
    icon: 'ghost',
    maxLevel: 5,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.summonDamageMult += 0.22 + (lvl - 1) * 0.08;
    },
  },
  {
    id: 'soul_commander_ring',
    name: 'Soul Commander Ring',
    namePt: 'Anel do Comandante de Almas',
    description: '+1 Max Summon / Undead Capacity and +20% Summon Duration.',
    descriptionPt: '+1 Limite de Invocações/Mortos-Vivos e +20% Duração.',
    rarity: 'epic',
    kind: 'support',
    category: 'summoning',
    icon: 'crown',
    maxLevel: 5,
    recycleValue: 26,
    apply: (s, lvl = 1) => {
      s.bonusSummonCap += 1 + Math.floor((lvl - 1) / 2);
      s.summonDurationMult += 0.20 + (lvl - 1) * 0.06;
    },
  },
  {
    id: 'necrotic_phial',
    name: 'Necrotic Phial',
    namePt: 'Frasco Necrótico',
    description: '+15% Summon Damage and +15% Spell Duration.',
    descriptionPt: '+15% Dano de Invocações e +15% Duração.',
    rarity: 'common',
    kind: 'support',
    category: 'summoning',
    icon: 'sparkles',
    maxLevel: 5,
    recycleValue: 12,
    apply: (s, lvl = 1) => {
      s.summonDamageMult += 0.15 + (lvl - 1) * 0.05;
      s.summonDurationMult += 0.15;
    },
  },

  // SPECIAL EFFECTS (Including Berserker's Instinct!)
  {
    id: 'berserkers_instinct',
    name: "Berserker's Instinct",
    namePt: 'Instinto do Berserker',
    description:
      'Below 30% HP: +15% Damage & +15% Speed for 8s (60s CD; recover above 50% HP to re-arm). No invulnerability.',
    descriptionPt:
      'Abaixo de 30% HP: +15% Dano e +15% Velocidade por 8s (60s recarga; recupere >50% HP para rearmar). Sem invulnerabilidade.',
    rarity: 'epic',
    kind: 'support',
    category: 'special',
    icon: 'flame',
    maxLevel: 5,
    recycleValue: 32,
    apply: (s, lvl = 1) => {
      // Passive base grit + upgrades slightly strengthen emergency attack
      s.attack += 5 + (lvl - 1) * 4;
    },
  },
  {
    id: 'giantslayer_seal',
    name: 'Giantslayer Seal',
    namePt: 'Selo Caça-Titãs',
    description: '+20% Bonus Damage against Elites, Minibosses & Bosses.',
    descriptionPt: '+20% de Dano contra Elites, Minichefes e Chefes.',
    rarity: 'rare',
    kind: 'support',
    category: 'special',
    icon: 'skull',
    maxLevel: 5,
    recycleValue: 20,
    apply: (s, lvl = 1) => {
      s.eliteDamageBonus += 0.20 + (lvl - 1) * 0.07;
    },
  },
  {
    id: 'sanguine_tooth',
    name: 'Sanguine Fang',
    namePt: 'Presa Sanguínea',
    description: 'Restores +1 HP per 5 kills (+0.4 per upgrade) & +8 Attack.',
    descriptionPt: 'Restaura HP ao abater inimigos e concede +8 Ataque.',
    rarity: 'rare',
    kind: 'support',
    category: 'special',
    icon: 'heart',
    maxLevel: 5,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.killHealAmount += 0.25 + (lvl - 1) * 0.1;
      s.attack += 8;
    },
  },
];

// -----------------------------------------------------------------------------
// RARE RELICS (Rare chest drops ~1.5% / ~4% / ~8.5%)
// -----------------------------------------------------------------------------
export const RELIC_ITEMS: LootItemDefinition[] = [
  {
    id: 'philosophers_stone',
    name: "Philosopher's Stone",
    namePt: 'Pedra Filosofal',
    description: '+15% Max HP, +1.5 HP Regen/s, +15% Mana Gain.',
    descriptionPt: '+15% HP Máximo, +1.5 Regen HP/seg, +15% Ganho de Mana.',
    rarity: 'rare',
    kind: 'relic',
    category: 'defensive',
    icon: 'heart',
    maxLevel: 5,
    recycleValue: 35,
    apply: (s, lvl = 1) => {
      const mult = 1 + 0.15 + (lvl - 1) * 0.04;
      s.maxHp = Math.round(s.maxHp * mult);
      s.hp = Math.min(s.maxHp, s.hp + 45);
      s.hpRegen += 1.5 + (lvl - 1) * 0.5;
      s.manaGainMultiplier += 0.15;
    },
  },
  {
    id: 'titans_might',
    name: "Titan's Might",
    namePt: 'Força do Titã',
    description: '+50 Attack Power and +12% Attack Amplify.',
    descriptionPt: '+50 Poder de Ataque e +12% Amplificação.',
    rarity: 'epic',
    kind: 'relic',
    category: 'offensive',
    icon: 'zap',
    maxLevel: 5,
    recycleValue: 45,
    apply: (s, lvl = 1) => {
      s.attack += 50 + (lvl - 1) * 15;
      s.attackAmplify += 0.12 + (lvl - 1) * 0.04;
    },
  },
  {
    id: 'chronos_hourglass',
    name: 'Chronos Hourglass',
    namePt: 'Ampulheta de Chronos',
    description: '+15% Cooldown Reduction, +20% Magic Duration.',
    descriptionPt: '+15% Redução de Recarga, +20% Duração das Magias.',
    rarity: 'epic',
    kind: 'relic',
    category: 'utility',
    icon: 'hourglass',
    maxLevel: 5,
    recycleValue: 45,
    apply: (s, lvl = 1) => {
      s.cooldownReduction = Math.min(0.70, s.cooldownReduction + 0.15 + (lvl - 1) * 0.02);
      s.durationMultiplier += 0.20 + (lvl - 1) * 0.05;
    },
  },
  {
    id: 'uranus_prism',
    name: 'Uranus Prism',
    namePt: 'Prisma de Urano',
    description: '+25% All Magics Size and Blast Radius.',
    descriptionPt: '+25% Tamanho e Área de Todas as Magias.',
    rarity: 'rare',
    kind: 'relic',
    category: 'offensive',
    icon: 'maximize',
    maxLevel: 5,
    recycleValue: 35,
    apply: (s, lvl = 1) => {
      s.sizeMultiplier += 0.25 + (lvl - 1) * 0.06;
    },
  },
  {
    id: 'assassins_eye',
    name: "Assassin's Eye",
    namePt: 'Olho do Assassino',
    description: '+15% Critical Rate and +60% Critical Damage.',
    descriptionPt: '+15% Chance Crítica e +60% Dano Crítico.',
    rarity: 'epic',
    kind: 'relic',
    category: 'offensive',
    icon: 'crosshair',
    maxLevel: 5,
    recycleValue: 45,
    apply: (s, lvl = 1) => {
      s.critRate = Math.min(0.90, s.critRate + 0.15 + (lvl - 1) * 0.02);
      s.critDamage += 0.60 + (lvl - 1) * 0.15;
    },
  },
  {
    id: 'aegis_of_immortals',
    name: 'Aegis of Immortals',
    namePt: 'Égide dos Imortais',
    description: '+18% Damage Reduction, +100 Barrier Shield, +8% Evasion.',
    descriptionPt: '+18% Redução de Dano, +100 Escudo, +8% Esquiva.',
    rarity: 'legendary',
    kind: 'relic',
    category: 'defensive',
    icon: 'shield',
    maxLevel: 5,
    recycleValue: 60,
    apply: (s, lvl = 1) => {
      s.damageTakenReduction = Math.min(0.75, s.damageTakenReduction + 0.18);
      const bonus = 100 + (lvl - 1) * 25;
      s.maxShield += bonus;
      s.shield = Math.min(s.maxShield, s.shield + bonus);
      s.evasionRate = Math.min(0.50, s.evasionRate + 0.08);
    },
  },
  {
    id: 'infinity_stone',
    name: 'Arcane Infinity Stone',
    namePt: 'Pedra do Infinito Arcano',
    description: '+25% Attack Amplification, +10% CDR, +1 Summon Cap.',
    descriptionPt: '+25% Amplificação, +10% Recarga, +1 Invocação.',
    rarity: 'legendary',
    kind: 'relic',
    category: 'special',
    icon: 'sparkles',
    maxLevel: 5,
    recycleValue: 65,
    apply: (s, lvl = 1) => {
      s.attackAmplify += 0.25 + (lvl - 1) * 0.06;
      s.cooldownReduction = Math.min(0.70, s.cooldownReduction + 0.10);
      s.bonusSummonCap += 1;
    },
  },
  {
    id: 'void_magnet',
    name: 'Void Singularity Core',
    namePt: 'Núcleo de Singularidade',
    description: '+100% Item Pickup Range, +25% Mana Gain.',
    descriptionPt: '+100% Raio de Coleta, +25% Ganho de Mana.',
    rarity: 'rare',
    kind: 'relic',
    category: 'utility',
    icon: 'magnet',
    maxLevel: 5,
    recycleValue: 35,
    apply: (s, lvl = 1) => {
      s.itemPickupRange += 95 + (lvl - 1) * 25;
      s.manaGainMultiplier += 0.25 + (lvl - 1) * 0.05;
    },
  },
];

// -----------------------------------------------------------------------------
// DIVINE ARTIFACTS (Strictly Exclusive to Divine Chests!)
// -----------------------------------------------------------------------------
export const DIVINE_ARTIFACTS: LootItemDefinition[] = [
  {
    id: 'divine_crown_of_sol',
    name: 'Crown of Eternal Sol',
    namePt: 'Coroa do Sol Eterno',
    description: 'DIVINE: +40% Attack Amplify, +25% Crit Rate, +30% Elite/Boss Damage.',
    descriptionPt: 'DIVINO: +40% Amplificação de Ataque, +25% Crítico, +30% Dano vs Chefes.',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'offensive',
    icon: 'crown',
    maxLevel: 5,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.attackAmplify += 0.40 + (lvl - 1) * 0.10;
      s.critRate = Math.min(0.95, s.critRate + 0.25);
      s.eliteDamageBonus += 0.30 + (lvl - 1) * 0.08;
    },
  },
  {
    id: 'divine_seraphic_bastion',
    name: 'Seraphic Bastion',
    namePt: 'Bastião Seráfico',
    description: 'DIVINE: +220 Barrier Shield, +160 Max HP, +4.0 Regen/s, +15 Armor.',
    descriptionPt: 'DIVINO: +220 de Escudo, +160 HP Máximo, +4.0 Regen/s, +15 Armadura.',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'defensive',
    icon: 'shield',
    maxLevel: 5,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      const sh = 220 + (lvl - 1) * 40;
      s.maxShield += sh;
      s.shield = Math.min(s.maxShield, s.shield + sh);
      s.maxHp += 160;
      s.hp = Math.min(s.maxHp, s.hp + 160);
      s.hpRegen += 4.0 + (lvl - 1) * 1.0;
      s.armor += 15;
    },
  },
  {
    id: 'divine_dominion_grimoire',
    name: 'Codex of the Spirit King',
    namePt: 'Códice do Rei dos Espíritos',
    description: 'DIVINE: +2 Max Summon Capacity, +60% Summon Damage, +35% Duration.',
    descriptionPt: 'DIVINO: +2 Invocações Máximas, +60% Dano de Invocação, +35% Duração.',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'summoning',
    icon: 'ghost',
    maxLevel: 5,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.bonusSummonCap += 2;
      s.summonDamageMult += 0.60 + (lvl - 1) * 0.15;
      s.summonDurationMult += 0.35;
    },
  },
  {
    id: 'divine_astral_hourglass',
    name: 'Astral Chronometer',
    namePt: 'Cronômetro Astral',
    description: 'DIVINE: +22% Cooldown Reduction, +30% Move Speed, +35% Spell Size.',
    descriptionPt: 'DIVINO: +22% Redução de Recarga, +30% Velocidade, +35% Área.',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'utility',
    icon: 'clock',
    maxLevel: 5,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.cooldownReduction = Math.min(0.70, s.cooldownReduction + 0.22);
      s.moveSpeed += 30 + (lvl - 1) * 6;
      s.sizeMultiplier += 0.35;
    },
  },
  {
    id: 'divine_crimson_heart',
    name: 'Heart of the Primordial',
    namePt: 'Coração Primordial',
    description: 'DIVINE: +80 Attack, +80% Crit Damage, +1.5 HP Heal on every kill.',
    descriptionPt: 'DIVINO: +80 Ataque, +80% Dano Crítico, +1.5 Cura por Abate.',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'special',
    icon: 'flame',
    maxLevel: 5,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.attack += 80 + (lvl - 1) * 20;
      s.critDamage += 0.80;
      s.killHealAmount += 1.5;
    },
  },
];

export const ALL_LOOT_ITEMS: Record<string, LootItemDefinition> = Object.fromEntries(
  [...SUPPORT_ITEMS, ...RELIC_ITEMS, ...DIVINE_ARTIFACTS].map((item) => [item.id, item])
);

let nextInventoryUid = 1;

export function createInventoryItem(
  def: LootItemDefinition,
  chestTier: ChestTier,
  acquiredAtTime: number = 0
): InventoryItem {
  return {
    uid: `chest_${chestTier}_${def.id}_${nextInventoryUid++}`,
    id: def.id,
    name: def.name,
    namePt: def.namePt,
    description: def.description,
    descriptionPt: def.descriptionPt,
    rarity: def.rarity,
    kind: def.kind,
    category: def.category,
    icon: def.icon,
    level: 1,
    maxLevel: def.maxLevel,
    origin: 'chest',
    originChestTier: chestTier,
    acquiredAtTime,
    recycleValue: def.recycleValue,
  };
}

/**
 * Generates chest loot strictly respecting chest-tier exclusivity rules AND offering 2–3 distinct choices:
 * - Common chests present 2 distinct choices; Rare, Epic, and Divine chests present 3 distinct choices.
 * - Player chooses exactly 1 item per chest (`requiresChoice: true` whenever >= 2 choices).
 * - Excludes maxed-level owned items and already-owned unique effects (e.g., berserkers_instinct).
 * - Guarantees ZERO duplicate item IDs inside the same chest.
 * - Divine Artifacts NEVER drop from Common, Rare, or Epic chests.
 */
export function rollChestPayload(
  chestTier: ChestTier,
  ownedItems: InventoryItem[],
  runTime: number = 0,
  rng: () => number = Math.random,
  sourceLabel?: string
): ChestOpenPayload {
  const cfg = CHEST_DROP_CONFIG[chestTier];
  const bonusShards =
    cfg.bonusShardsMin +
    Math.floor(rng() * (cfg.bonusShardsMax - cfg.bonusShardsMin + 1));

  const ownedMaxedIds = new Set(
    ownedItems.filter((it) => it.level >= it.maxLevel).map((it) => it.id)
  );
  const ownedAnyIds = new Set(ownedItems.map((it) => it.id));

  if (chestTier === 'divine') {
    const unowned = DIVINE_ARTIFACTS.filter((d) => !ownedAnyIds.has(d.id));
    const nonMaxed = DIVINE_ARTIFACTS.filter((d) => !ownedMaxedIds.has(d.id));
    const primaryPool =
      unowned.length >= cfg.divineChoiceCount
        ? unowned
        : nonMaxed.length >= cfg.divineChoiceCount
        ? nonMaxed
        : DIVINE_ARTIFACTS;
    const picked: LootItemDefinition[] = [];
    const usedIds = new Set<string>();
    const shuffled = [...primaryPool].sort(() => rng() - 0.5);
    for (const def of shuffled) {
      if (picked.length >= cfg.divineChoiceCount) break;
      if (!usedIds.has(def.id)) {
        usedIds.add(def.id);
        picked.push(def);
      }
    }
    // Top-up if primaryPool was smaller than choiceCount
    if (picked.length < cfg.divineChoiceCount) {
      for (const def of [...DIVINE_ARTIFACTS].sort(() => rng() - 0.5)) {
        if (picked.length >= cfg.divineChoiceCount) break;
        if (!usedIds.has(def.id)) {
          usedIds.add(def.id);
          picked.push(def);
        }
      }
    }
    return {
      chestTier,
      items: picked.map((def) => createInventoryItem(def, 'divine', runTime)),
      bonusShards,
      requiresChoice: picked.length > 1,
      sourceLabel,
    };
  }

  const desiredCount = Math.max(2, Math.min(3, cfg.choiceCount));
  const usedIds = new Set<string>();
  const pickedDefs: LootItemDefinition[] = [];

  const isEligible = (def: LootItemDefinition): boolean => {
    if (usedIds.has(def.id)) return false;
    if (ownedMaxedIds.has(def.id)) return false;
    if (def.id === 'berserkers_instinct' && ownedAnyIds.has(def.id)) return false;
    return true;
  };

  for (let slot = 0; slot < desiredCount; slot++) {
    const roll = rng();
    let chosen: LootItemDefinition | undefined;

    // Preserve authentic Relic probability (~1.5% / ~4% / ~8.5%) without ever allowing Divine items
    if (roll < cfg.relicChance) {
      const unownedRelics = RELIC_ITEMS.filter((r) => isEligible(r) && !ownedAnyIds.has(r.id));
      const eligibleRelics = RELIC_ITEMS.filter(isEligible);
      const relicPool = unownedRelics.length > 0 ? unownedRelics : eligibleRelics;
      if (relicPool.length > 0) {
        chosen = relicPool[Math.floor(rng() * relicPool.length)];
      }
    }

    if (!chosen) {
      const tierRoll = rng();
      let targetRarity: ItemRarity = 'common';
      if (tierRoll < cfg.epicSupportWeight) {
        targetRarity = 'epic';
      } else if (tierRoll < cfg.epicSupportWeight + cfg.rareSupportWeight) {
        targetRarity = 'rare';
      }

      const eligibleSupport = SUPPORT_ITEMS.filter(isEligible);
      const rarityMatchedUnowned = eligibleSupport.filter(
        (it) => it.rarity === targetRarity && !ownedAnyIds.has(it.id)
      );
      const rarityMatched = eligibleSupport.filter((it) => it.rarity === targetRarity);
      const anyUnowned = eligibleSupport.filter((it) => !ownedAnyIds.has(it.id));

      const pool =
        rarityMatchedUnowned.length > 0
          ? rarityMatchedUnowned
          : rarityMatched.length > 0
          ? rarityMatched
          : anyUnowned.length > 0
          ? anyUnowned
          : eligibleSupport.length > 0
          ? eligibleSupport
          : SUPPORT_ITEMS.filter((it) => !usedIds.has(it.id));

      if (pool.length > 0) {
        chosen = pool[Math.floor(rng() * pool.length)];
      }
    }

    if (chosen) {
      usedIds.add(chosen.id);
      pickedDefs.push(chosen);
    }
  }

  return {
    chestTier,
    items: pickedDefs.map((def) => createInventoryItem(def, chestTier, runTime)),
    bonusShards,
    requiresChoice: pickedDefs.length > 1,
    sourceLabel,
  };
}

/**
 * Pure state machine for Berserker's Instinct (Stage 1 Rework):
 * - Triggers below 30% max HP if owned, armed, and off cooldown
 * - Grants +15% Damage and +15% Speed for 8s (ZERO invulnerability)
 * - Enters 60s cooldown and disarms until player recovers above 50% max HP
 */
export function stepBerserkerInstinct(
  state: BerserkerInstinctState,
  currentHp: number,
  maxHp: number,
  dt: number
): { triggeredNow: boolean } {
  let triggeredNow = false;
  if (!state.owned || maxHp <= 0) return { triggeredNow };

  if (state.activeTimer > 0) {
    state.activeTimer = Math.max(0, state.activeTimer - dt);
  }
  if (state.cooldownTimer > 0) {
    state.cooldownTimer = Math.max(0, state.cooldownTimer - dt);
  }

  const hpRatio = currentHp / maxHp;

  // Rearm ONLY once HP recovers above 50%
  if (!state.armed && hpRatio > BERSERKER_INSTINCT_CONFIG.rearmHpRatio) {
    state.armed = true;
  }

  // Trigger ONLY if armed, cooldown finished, and HP < 30% (and alive)
  if (
    state.armed &&
    state.cooldownTimer <= 0 &&
    state.activeTimer <= 0 &&
    currentHp > 0 &&
    hpRatio < BERSERKER_INSTINCT_CONFIG.triggerHpRatio
  ) {
    state.activeTimer = BERSERKER_INSTINCT_CONFIG.durationSeconds;
    state.cooldownTimer = BERSERKER_INSTINCT_CONFIG.cooldownSeconds;
    state.armed = false;
    triggeredNow = true;
  }

  return { triggeredNow };
}

// -----------------------------------------------------------------------------
// BLACK MARKET MERCHANT OPERATIONS (Strictly Chest-Only Origin Enforcement)
// -----------------------------------------------------------------------------
export function getUpgradeCost(item: InventoryItem): number {
  const rarityBase =
    item.rarity === 'divine'
      ? 55
      : item.rarity === 'legendary'
      ? 40
      : item.rarity === 'epic'
      ? 28
      : item.rarity === 'rare'
      ? 18
      : 12;
  return rarityBase * item.level;
}

export function blackMarketRecycleItem(
  inventory: InventoryItem[],
  uid: string
): { success: boolean; shardsGained: number; inventory: InventoryItem[]; reason?: string } {
  const idx = inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) {
    return { success: false, shardsGained: 0, inventory, reason: 'Item not found.' };
  }
  const item = inventory[idx];
  if (item.origin !== 'chest') {
    return { success: false, shardsGained: 0, inventory, reason: 'Only chest-origin items can be traded.' };
  }
  const shardsGained = Math.round(item.recycleValue * (1 + (item.level - 1) * 0.45));
  const nextInventory = [...inventory.slice(0, idx), ...inventory.slice(idx + 1)];
  return { success: true, shardsGained, inventory: nextInventory };
}

export function blackMarketUpgradeItem(
  inventory: InventoryItem[],
  uid: string,
  currentShards: number
): {
  success: boolean;
  shardsSpent: number;
  upgradedItem?: InventoryItem;
  inventory: InventoryItem[];
  reason?: string;
} {
  const idx = inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) {
    return { success: false, shardsSpent: 0, inventory, reason: 'Item not found.' };
  }
  const item = inventory[idx];
  if (item.origin !== 'chest') {
    return { success: false, shardsSpent: 0, inventory, reason: 'Only chest-acquired gear can be upgraded.' };
  }
  if (item.level >= item.maxLevel) {
    return { success: false, shardsSpent: 0, inventory, reason: 'Item is already at max level.' };
  }
  const cost = getUpgradeCost(item);
  if (currentShards < cost) {
    return { success: false, shardsSpent: 0, inventory, reason: 'Not enough Abyssal Shards.' };
  }

  const upgraded: InventoryItem = {
    ...item,
    level: item.level + 1,
  };
  const nextInventory = [...inventory];
  nextInventory[idx] = upgraded;
  return { success: true, shardsSpent: cost, upgradedItem: upgraded, inventory: nextInventory };
}

export function toLegacyArtifact(def: LootItemDefinition): Artifact {
  return {
    id: def.id,
    name: def.name,
    namePt: def.namePt,
    description: def.description,
    descriptionPt: def.descriptionPt,
    rarity: def.rarity === 'divine' ? 'legendary' : def.rarity,
    icon: def.icon,
    category: def.category,
    kind: def.kind,
    apply: def.apply,
  };
}
