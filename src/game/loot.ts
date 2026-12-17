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
  maxStacks: number;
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
  normalDropChance: 0.0008, // 0.08%
  minibossDropChance: 0.18, // 18%
  eliteBaseDropChance: 0.28, // 28% -> up to 40% late waves
  eliteMaxDropChance: 0.40,
  chunkDropChance: 0.0045, // 0.45% per chunk orb
  bossChestCount: 1, // 1 primary chest per boss kill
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
    bonusShardsMin: 5,
    bonusShardsMax: 10,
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
    bonusShardsMin: 12,
    bonusShardsMax: 20,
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
    bonusShardsMin: 22,
    bonusShardsMax: 36,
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
    bonusShardsMin: 42,
    bonusShardsMax: 68,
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
    description: '+12 Attack Power (+4 per upgrade). Max 2 stacks.',
    descriptionPt: '+12 de Poder de Ataque (+4 por melhoria). Máx. 2 acumulações.',
    rarity: 'common',
    kind: 'support',
    category: 'offensive',
    icon: 'sword',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 10,
    apply: (s, lvl = 1) => {
      s.attack += 12 + (lvl - 1) * 4;
    },
  },
  {
    id: 'executioners_lens',
    name: "Executioner's Lens",
    namePt: 'Lente do Carrasco',
    description: '+6% Crit Rate and +18% Crit Damage (+6% per upgrade). Unique stack (1).',
    descriptionPt: '+6% Chance Crítica e +18% Dano Crítico (+6% por melhoria). Único (1/1).',
    rarity: 'rare',
    kind: 'support',
    category: 'offensive',
    icon: 'crosshair',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.critRate = Math.min(0.85, s.critRate + 0.06 + (lvl - 1) * 0.015);
      s.critDamage += 0.18 + (lvl - 1) * 0.06;
    },
  },
  {
    id: 'rune_magnifying_glass',
    name: 'Rune Amplifier',
    namePt: 'Amplificador Rúnico',
    description: '+12% Spell Size & Blast Radius (+4% per upgrade). Max 2 stacks.',
    descriptionPt: '+12% Tamanho e Área de Magias (+4% por melhoria). Máx. 2 acumulações.',
    rarity: 'rare',
    kind: 'support',
    category: 'offensive',
    icon: 'maximize',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 16,
    apply: (s, lvl = 1) => {
      s.sizeMultiplier += 0.12 + (lvl - 1) * 0.04;
    },
  },
  {
    id: 'ember_catalyst',
    name: 'Ember Catalyst',
    namePt: 'Catalisador de Brasa',
    description: '+11% Attack Amplification (+3.5% per upgrade). Unique stack (1).',
    descriptionPt: '+11% Amplificação de Dano (+3.5% por melhoria). Único (1/1).',
    rarity: 'epic',
    kind: 'support',
    category: 'offensive',
    icon: 'flame',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 26,
    apply: (s, lvl = 1) => {
      s.attackAmplify += 0.11 + (lvl - 1) * 0.035;
    },
  },

  // DEFENSIVE
  {
    id: 'ironclad_pauldrons',
    name: 'Ironclad Pauldrons',
    namePt: 'Ombreiras de Ferro',
    description: '+4 Flat Armor and +4% Damage Reduction. Max 2 stacks.',
    descriptionPt: '+4 de Armadura e +4% Redução de Dano. Máx. 2 acumulações.',
    rarity: 'common',
    kind: 'support',
    category: 'defensive',
    icon: 'shield',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 10,
    apply: (s, lvl = 1) => {
      s.armor += 4 + (lvl - 1) * 1.5;
      s.damageTakenReduction = Math.min(0.56, s.damageTakenReduction + 0.04 + (lvl - 1) * 0.012);
    },
  },
  {
    id: 'wardens_aegis',
    name: "Warden's Wardstone",
    namePt: 'Pedra Protetora do Guardião',
    description: 'Grants +36 Rechargeable Shield and +24 Max HP. Max 2 stacks.',
    descriptionPt: 'Concede +36 de Escudo Protetor e +24 HP Máximo. Máx. 2 acumulações.',
    rarity: 'rare',
    kind: 'support',
    category: 'defensive',
    icon: 'shield-alert',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      const bonusShield = 36 + (lvl - 1) * 15;
      s.maxShield += bonusShield;
      s.shield = Math.min(s.maxShield, s.shield + bonusShield);
      s.maxHp += 24 + (lvl - 1) * 8;
      s.hp = Math.min(s.maxHp, s.hp + 24);
    },
  },
  {
    id: 'bloodmoss_vial',
    name: 'Bloodmoss Vial',
    namePt: 'Frasco de Musgo Sanguíneo',
    description: '+0.45 HP Regen/sec (+0.20/lvl) and +8 Life Orb Healing. Max 2 stacks.',
    descriptionPt: '+0.45 Regen HP/seg (+0.20/nv) e +8 Cura em Orbes. Máx. 2 acumulações.',
    rarity: 'common',
    kind: 'support',
    category: 'defensive',
    icon: 'heart',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 12,
    apply: (s, lvl = 1) => {
      s.hpRegen += 0.45 + (lvl - 1) * 0.20;
      s.lifeOrbRecovery += 8 + (lvl - 1) * 3;
    },
  },
  {
    id: 'phantom_cloak',
    name: 'Veil of Shadows',
    namePt: 'Véu das Sombras',
    description: '+5% Evasion Rate and +6% Damage Reduction. Unique stack (1).',
    descriptionPt: '+5% Esquiva e +6% Redução de Dano. Único (1/1).',
    rarity: 'epic',
    kind: 'support',
    category: 'defensive',
    icon: 'wind',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 24,
    apply: (s, lvl = 1) => {
      s.evasionRate = Math.min(0.36, s.evasionRate + 0.05 + (lvl - 1) * 0.012);
      s.damageTakenReduction = Math.min(0.56, s.damageTakenReduction + 0.06);
    },
  },

  // UTILITY
  {
    id: 'swiftstride_greaves',
    name: 'Swiftstride Greaves',
    namePt: 'Grevas da Agilidade',
    description: '+14 Movement Speed and +4% Evasion. Max 2 stacks.',
    descriptionPt: '+14 Velocidade de Movimento e +4% Esquiva. Máx. 2 acumulações.',
    rarity: 'common',
    kind: 'support',
    category: 'utility',
    icon: 'footprints',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 10,
    apply: (s, lvl = 1) => {
      s.moveSpeed += 14 + (lvl - 1) * 4;
      s.evasionRate = Math.min(0.42, s.evasionRate + 0.04);
    },
  },
  {
    id: 'scholar_astrolabe',
    name: "Scholar's Astrolabe",
    namePt: 'Astrolábio do Erudito',
    description: '+12% Mana Gain and +30px Item Pickup Range. Max 2 stacks.',
    descriptionPt: '+12% Ganho de Mana e +30px Raio de Coleta. Máx. 2 acumulações.',
    rarity: 'common',
    kind: 'support',
    category: 'utility',
    icon: 'orbit',
    maxLevel: 5,
    maxStacks: 2,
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
    description: '+6% Cooldown Reduction and +10% Spell Duration. Unique stack (1).',
    descriptionPt: '+6% Redução de Recarga e +10% Duração. Único (1/1).',
    rarity: 'rare',
    kind: 'support',
    category: 'utility',
    icon: 'clock',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.cooldownReduction = Math.min(0.65, s.cooldownReduction + 0.06 + (lvl - 1) * 0.015);
      s.durationMultiplier += 0.10;
    },
  },

  // SUMMONING
  {
    id: 'spirit_censer',
    name: 'Spirit Censer',
    namePt: 'Incensário Espiritual',
    description: '+20% Spirit, Undead & Construct Damage. Max 2 stacks.',
    descriptionPt: '+20% Dano de Espíritos, Mortos-Vivos e Constructos. Máx. 2 acumulações.',
    rarity: 'rare',
    kind: 'support',
    category: 'summoning',
    icon: 'ghost',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.summonDamageMult += 0.20 + (lvl - 1) * 0.07;
    },
  },
  {
    id: 'soul_commander_ring',
    name: 'Soul Commander Ring',
    namePt: 'Anel do Comandante de Almas',
    description: '+1 Max Summon Capacity and +20% Summon Duration. Unique stack (1).',
    descriptionPt: '+1 Limite de Invocações/Mortos-Vivos e +20% Duração. Único (1/1).',
    rarity: 'epic',
    kind: 'support',
    category: 'summoning',
    icon: 'crown',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 26,
    apply: (s, lvl = 1) => {
      s.bonusSummonCap += 1 + Math.floor((lvl - 1) / 3);
      s.summonDurationMult += 0.20 + (lvl - 1) * 0.06;
    },
  },
  {
    id: 'necrotic_phial',
    name: 'Necrotic Phial',
    namePt: 'Frasco Necrótico',
    description: '+15% Summon Damage and +15% Spell Duration. Max 2 stacks.',
    descriptionPt: '+15% Dano de Invocações e +15% Duração. Máx. 2 acumulações.',
    rarity: 'common',
    kind: 'support',
    category: 'summoning',
    icon: 'sparkles',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 12,
    apply: (s, lvl = 1) => {
      s.summonDamageMult += 0.15 + (lvl - 1) * 0.05;
      s.summonDurationMult += 0.15;
    },
  },

  // SPECIAL EFFECTS
  {
    id: 'berserkers_instinct',
    name: "Berserker's Instinct",
    namePt: 'Instinto do Berserker',
    description:
      'Below 30% HP: +15% Damage & +15% Speed for 8s (60s CD; recover above 50% HP to re-arm). Unique (1).',
    descriptionPt:
      'Abaixo de 30% HP: +15% Dano e +15% Velocidade por 8s (60s recarga; >50% HP para rearmar). Único (1/1).',
    rarity: 'epic',
    kind: 'support',
    category: 'special',
    icon: 'flame',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 32,
    apply: (s, lvl = 1) => {
      s.attack += 5 + (lvl - 1) * 4;
    },
  },
  {
    id: 'giantslayer_seal',
    name: 'Giantslayer Seal',
    namePt: 'Selo Caça-Titãs',
    description: '+18% Bonus Damage against Elites, Minibosses & Bosses. Max 2 stacks.',
    descriptionPt: '+18% Dano contra Elites, Minichefes e Chefes. Máx. 2 acumulações.',
    rarity: 'rare',
    kind: 'support',
    category: 'special',
    icon: 'skull',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 20,
    apply: (s, lvl = 1) => {
      s.eliteDamageBonus += 0.18 + (lvl - 1) * 0.06;
    },
  },
  {
    id: 'sanguine_tooth',
    name: 'Sanguine Fang',
    namePt: 'Presa Sanguínea',
    description: 'Restores +0.12 HP per kill (+0.05/lvl) & +8 Attack. Max 2 stacks.',
    descriptionPt: 'Restaura +0.12 HP por abate (+0.05/nv) e +8 Ataque. Máx. 2 acumulações.',
    rarity: 'rare',
    kind: 'support',
    category: 'special',
    icon: 'heart',
    maxLevel: 5,
    maxStacks: 2,
    recycleValue: 18,
    apply: (s, lvl = 1) => {
      s.killHealAmount += 0.12 + (lvl - 1) * 0.05;
      s.attack += 8 + (lvl - 1) * 3;
    },
  },
];

// -----------------------------------------------------------------------------
// RARE RELICS (Unique stack = 1)
// -----------------------------------------------------------------------------
export const RELIC_ITEMS: LootItemDefinition[] = [
  {
    id: 'philosophers_stone',
    name: "Philosopher's Stone",
    namePt: 'Pedra Filosofal',
    description: '+35 Max HP (+10/lvl), +0.65 HP Regen/s (+0.20/lvl), +15% Mana Gain. Unique Relic (1).',
    descriptionPt: '+35 HP Máximo (+10/nv), +0.65 Regen HP/seg (+0.20/nv), +15% Mana. Relíquia Única (1/1).',
    rarity: 'rare',
    kind: 'relic',
    category: 'defensive',
    icon: 'heart',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 35,
    apply: (s, lvl = 1) => {
      const hpAdd = 35 + (lvl - 1) * 10;
      s.maxHp += hpAdd;
      s.hp = Math.min(s.maxHp, s.hp + hpAdd);
      s.hpRegen += 0.65 + (lvl - 1) * 0.20;
      s.manaGainMultiplier += 0.15;
    },
  },
  {
    id: 'titans_might',
    name: "Titan's Might",
    namePt: 'Força do Titã',
    description: '+42 Attack Power (+12/lvl) and +11% Attack Amplify. Unique Relic (1).',
    descriptionPt: '+42 Poder de Ataque (+12/nv) e +11% Amplificação. Relíquia Única (1/1).',
    rarity: 'epic',
    kind: 'relic',
    category: 'offensive',
    icon: 'zap',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 45,
    apply: (s, lvl = 1) => {
      s.attack += 42 + (lvl - 1) * 12;
      s.attackAmplify += 0.11 + (lvl - 1) * 0.035;
    },
  },
  {
    id: 'chronos_hourglass',
    name: 'Chronos Hourglass',
    namePt: 'Ampulheta de Chronos',
    description: '+13% Cooldown Reduction, +18% Magic Duration. Unique Relic (1).',
    descriptionPt: '+13% Redução de Recarga, +18% Duração das Magias. Relíquia Única (1/1).',
    rarity: 'epic',
    kind: 'relic',
    category: 'utility',
    icon: 'hourglass',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 45,
    apply: (s, lvl = 1) => {
      s.cooldownReduction = Math.min(0.65, s.cooldownReduction + 0.13 + (lvl - 1) * 0.02);
      s.durationMultiplier += 0.18 + (lvl - 1) * 0.04;
    },
  },
  {
    id: 'uranus_prism',
    name: 'Uranus Prism',
    namePt: 'Prisma de Urano',
    description: '+22% All Magics Size and Blast Radius. Unique Relic (1).',
    descriptionPt: '+22% Tamanho e Área de Todas as Magias. Relíquia Única (1/1).',
    rarity: 'rare',
    kind: 'relic',
    category: 'offensive',
    icon: 'maximize',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 35,
    apply: (s, lvl = 1) => {
      s.sizeMultiplier += 0.22 + (lvl - 1) * 0.05;
    },
  },
  {
    id: 'assassins_eye',
    name: "Assassin's Eye",
    namePt: 'Olho do Assassino',
    description: '+13% Critical Rate and +42% Critical Damage. Unique Relic (1).',
    descriptionPt: '+13% Chance Crítica e +42% Dano Crítico. Relíquia Única (1/1).',
    rarity: 'epic',
    kind: 'relic',
    category: 'offensive',
    icon: 'crosshair',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 45,
    apply: (s, lvl = 1) => {
      s.critRate = Math.min(0.85, s.critRate + 0.13 + (lvl - 1) * 0.02);
      s.critDamage += 0.42 + (lvl - 1) * 0.10;
    },
  },
  {
    id: 'aegis_of_immortals',
    name: 'Aegis of Immortals',
    namePt: 'Égide dos Imortais',
    description: '+12% Damage Reduction, +70 Barrier Shield, +6% Evasion. Unique Relic (1).',
    descriptionPt: '+12% Redução de Dano, +70 Escudo, +6% Esquiva. Relíquia Única (1/1).',
    rarity: 'legendary',
    kind: 'relic',
    category: 'defensive',
    icon: 'shield',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 60,
    apply: (s, lvl = 1) => {
      s.damageTakenReduction = Math.min(0.56, s.damageTakenReduction + 0.12);
      const bonus = 70 + (lvl - 1) * 18;
      s.maxShield += bonus;
      s.shield = Math.min(s.maxShield, s.shield + bonus);
      s.evasionRate = Math.min(0.36, s.evasionRate + 0.06);
    },
  },
  {
    id: 'infinity_stone',
    name: 'Arcane Infinity Stone',
    namePt: 'Pedra do Infinito Arcano',
    description: '+20% Attack Amplification, +9% CDR, +1 Summon Cap. Unique Relic (1).',
    descriptionPt: '+20% Amplificação, +9% Recarga, +1 Invocação. Relíquia Única (1/1).',
    rarity: 'legendary',
    kind: 'relic',
    category: 'special',
    icon: 'sparkles',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 65,
    apply: (s, lvl = 1) => {
      s.attackAmplify += 0.20 + (lvl - 1) * 0.05;
      s.cooldownReduction = Math.min(0.65, s.cooldownReduction + 0.09);
      s.bonusSummonCap += 1;
    },
  },
  {
    id: 'void_magnet',
    name: 'Void Singularity Core',
    namePt: 'Núcleo de Singularidade',
    description: '+95px Item Pickup Range, +22% Mana Gain. Unique Relic (1).',
    descriptionPt: '+95px Raio de Coleta, +22% Ganho de Mana. Relíquia Única (1/1).',
    rarity: 'rare',
    kind: 'relic',
    category: 'utility',
    icon: 'magnet',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 35,
    apply: (s, lvl = 1) => {
      s.itemPickupRange += 95 + (lvl - 1) * 22;
      s.manaGainMultiplier += 0.22 + (lvl - 1) * 0.05;
    },
  },
];

// -----------------------------------------------------------------------------
// DIVINE ARTIFACTS (Strictly Exclusive to Divine Chests & Unique stack = 1!)
// -----------------------------------------------------------------------------
export const DIVINE_ARTIFACTS: LootItemDefinition[] = [
  {
    id: 'divine_crown_of_sol',
    name: 'Crown of Eternal Sol',
    namePt: 'Coroa do Sol Eterno',
    description: 'DIVINE: +30% Attack Amplify, +18% Crit Rate, +24% Elite/Boss Damage. Unique (1).',
    descriptionPt: 'DIVINO: +30% Amplificação, +18% Crítico, +24% Dano vs Chefes. Único (1/1).',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'offensive',
    icon: 'crown',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.attackAmplify += 0.30 + (lvl - 1) * 0.07;
      s.critRate = Math.min(0.85, s.critRate + 0.18);
      s.eliteDamageBonus += 0.24 + (lvl - 1) * 0.06;
    },
  },
  {
    id: 'divine_seraphic_bastion',
    name: 'Seraphic Bastion',
    namePt: 'Bastião Seráfico',
    description: 'DIVINE: +140 Barrier Shield, +110 Max HP, +1.2 Regen/s, +10 Armor. Unique (1).',
    descriptionPt: 'DIVINO: +140 Escudo, +110 HP Máximo, +1.2 Regen/s, +10 Armadura. Único (1/1).',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'defensive',
    icon: 'shield',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      const sh = 140 + (lvl - 1) * 28;
      s.maxShield += sh;
      s.shield = Math.min(s.maxShield, s.shield + sh);
      s.maxHp += 110 + (lvl - 1) * 18;
      s.hp = Math.min(s.maxHp, s.hp + 110);
      s.hpRegen += 1.2 + (lvl - 1) * 0.35;
      s.armor += 10;
    },
  },
  {
    id: 'divine_dominion_grimoire',
    name: 'Codex of the Spirit King',
    namePt: 'Códice do Rei dos Espíritos',
    description: 'DIVINE: +2 Max Summon Capacity, +50% Summon Damage, +30% Duration. Unique (1).',
    descriptionPt: 'DIVINO: +2 Invocações Máximas, +50% Dano de Invocação, +30% Duração. Único (1/1).',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'summoning',
    icon: 'ghost',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.bonusSummonCap += 2;
      s.summonDamageMult += 0.50 + (lvl - 1) * 0.12;
      s.summonDurationMult += 0.30;
    },
  },
  {
    id: 'divine_astral_hourglass',
    name: 'Astral Chronometer',
    namePt: 'Cronômetro Astral',
    description: 'DIVINE: +18% Cooldown Reduction, +26 Move Speed, +30% Spell Size. Unique (1).',
    descriptionPt: 'DIVINO: +18% Redução de Recarga, +26 Velocidade, +30% Área. Único (1/1).',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'utility',
    icon: 'clock',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.cooldownReduction = Math.min(0.65, s.cooldownReduction + 0.18);
      s.moveSpeed += 26 + (lvl - 1) * 5;
      s.sizeMultiplier += 0.30;
    },
  },
  {
    id: 'divine_crimson_heart',
    name: 'Heart of the Primordial',
    namePt: 'Coração Primordial',
    description: 'DIVINE: +55 Attack, +38% Crit Damage, +0.55 HP Heal per kill. Unique (1).',
    descriptionPt: 'DIVINO: +55 Ataque, +38% Dano Crítico, +0.55 Cura por Abate. Único (1/1).',
    rarity: 'divine',
    kind: 'divine_artifact',
    category: 'special',
    icon: 'flame',
    maxLevel: 5,
    maxStacks: 1,
    recycleValue: 120,
    apply: (s, lvl = 1) => {
      s.attack += 55 + (lvl - 1) * 14;
      s.critDamage += 0.38 + (lvl - 1) * 0.08;
      s.killHealAmount += 0.55;
    },
  },
];

export const ALL_LOOT_ITEMS: Record<string, LootItemDefinition> = Object.fromEntries(
  [...SUPPORT_ITEMS, ...RELIC_ITEMS, ...DIVINE_ARTIFACTS].map((item) => [item.id, item])
);

export const RARITY_CASCADE_ORDER: readonly ItemRarity[] = [
  'divine',
  'legendary',
  'epic',
  'rare',
  'common',
] as const;

export const RARITY_LABELS_PT: Record<ItemRarity, string> = {
  common: 'Comum',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Lendário',
  divine: 'Divino',
};

export function getItemRarityLabelPt(rarity: ItemRarity): string {
  return RARITY_LABELS_PT[rarity] || rarity;
}

export const CHEST_COMPENSATORY_REWARD_CONFIG: Record<
  ChestTier,
  { bonusShards: number; healRatio: number; shieldBonus: number }
> = {
  common: { bonusShards: 28, healRatio: 0.10, shieldBonus: 8 },
  rare: { bonusShards: 48, healRatio: 0.16, shieldBonus: 16 },
  epic: { bonusShards: 78, healRatio: 0.22, shieldBonus: 24 },
  divine: { bonusShards: 125, healRatio: 0.30, shieldBonus: 40 },
};

export function computeCompensatoryChestReward(
  chestTier: ChestTier,
  maxHp: number,
  maxShield: number = 0,
  payloadBonusShards?: number
): { shards: number; healAmount: number; shieldAmount: number } {
  const compCfg = CHEST_COMPENSATORY_REWARD_CONFIG[chestTier];
  const shards = Math.max(compCfg.bonusShards, Math.round(payloadBonusShards ?? compCfg.bonusShards));
  const safeMaxHp = Math.max(1, Math.round(maxHp || 100));
  const healAmount = Math.max(1, Math.round(safeMaxHp * compCfg.healRatio));
  const shieldAmount = maxShield > 0 ? Math.max(0, compCfg.shieldBonus) : 0;
  return { shards, healAmount, shieldAmount };
}

export function getLootDefinition(itemId: string): LootItemDefinition | undefined {
  return ALL_LOOT_ITEMS[itemId];
}

export function getItemMaxStacks(itemId: string): number {
  return ALL_LOOT_ITEMS[itemId]?.maxStacks ?? 1;
}

export function getItemStackCount(inventory: InventoryItem[], itemId: string): number {
  let count = 0;
  for (const item of inventory) {
    if (item.id === itemId) count += 1;
  }
  return count;
}

export function canAcquireItem(inventory: InventoryItem[], itemId: string): boolean {
  const def = ALL_LOOT_ITEMS[itemId];
  if (!def) return false;
  return getItemStackCount(inventory, itemId) < def.maxStacks;
}

export function isItemEligibleForChest(
  ownedItems: InventoryItem[],
  itemId: string,
  excludeIds?: ReadonlySet<string>
): boolean {
  if (excludeIds?.has(itemId)) return false;
  return canAcquireItem(ownedItems, itemId);
}

export function getEligibleLootPoolByRarity(
  rarity: ItemRarity,
  ownedItems: InventoryItem[],
  options?: {
    includeDivine?: boolean;
    includeRelics?: boolean;
    includeSupport?: boolean;
    excludeIds?: ReadonlySet<string>;
  }
): LootItemDefinition[] {
  const includeDivine = options?.includeDivine ?? false;
  const includeRelics = options?.includeRelics ?? true;
  const includeSupport = options?.includeSupport ?? true;
  const excludeIds = options?.excludeIds;

  if (rarity === 'divine') {
    if (!includeDivine) return [];
    return DIVINE_ARTIFACTS.filter((def) => isItemEligibleForChest(ownedItems, def.id, excludeIds));
  }

  const combined: LootItemDefinition[] = [];
  if (includeRelics) {
    for (const def of RELIC_ITEMS) {
      if (def.rarity === rarity && isItemEligibleForChest(ownedItems, def.id, excludeIds)) {
        combined.push(def);
      }
    }
  }
  if (includeSupport) {
    for (const def of SUPPORT_ITEMS) {
      if (def.rarity === rarity && isItemEligibleForChest(ownedItems, def.id, excludeIds)) {
        combined.push(def);
      }
    }
  }
  return combined;
}

/**
 * Hard guard executed by the stat calculator & inventory mutators:
 * ensures even manually modified inventories never exceed per-item stack limits.
 */
export function enforceInventoryStackCaps(inventory: InventoryItem[]): InventoryItem[] {
  const counts = new Map<string, number>();
  const kept: InventoryItem[] = [];
  for (const item of inventory) {
    if (item.origin !== 'chest') continue;
    const cap = getItemMaxStacks(item.id);
    const cur = counts.get(item.id) || 0;
    if (cur < cap) {
      counts.set(item.id, cur + 1);
      kept.push({
        ...item,
        level: Math.max(1, Math.min(item.maxLevel, item.level)),
        maxStacks: cap,
      });
    }
  }
  return kept;
}

let nextInventoryUid = 1;
let nextChestOpeningSeq = 1;

export function createChestOpeningId(chestTier: ChestTier): string {
  return `opening_${chestTier}_${nextChestOpeningSeq++}`;
}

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
    maxStacks: def.maxStacks,
    origin: 'chest',
    originChestTier: chestTier,
    acquiredAtTime,
    recycleValue: def.recycleValue,
  };
}

function pickFromPoolPreferUnowned(
  pool: LootItemDefinition[],
  ownedAnyIds: ReadonlySet<string>,
  rng: () => number
): LootItemDefinition | undefined {
  if (pool.length === 0) return undefined;
  const unowned = pool.filter((item) => !ownedAnyIds.has(item.id));
  const activePool = unowned.length > 0 ? unowned : pool;
  return activePool[Math.floor(rng() * activePool.length)];
}

/**
 * Generates chest loot strictly respecting chest-tier exclusivity, per-item stack caps,
 * deterministic rarity cascade fallback (Divine -> Legendary -> Epic -> Rare -> Common),
 * and clean empty-pool compensatory metadata (never infinite recursion, never duplicate IDs).
 */
export function rollChestPayload(
  chestTier: ChestTier,
  ownedItems: InventoryItem[],
  runTime: number = 0,
  rng: () => number = Math.random,
  sourceLabel?: string
): ChestOpenPayload {
  const cfg = CHEST_DROP_CONFIG[chestTier];
  const openingId = createChestOpeningId(chestTier);
  const baseBonusShards =
    cfg.bonusShardsMin +
    Math.floor(rng() * (cfg.bonusShardsMax - cfg.bonusShardsMin + 1));

  const ownedAnyIds = new Set(ownedItems.map((it) => it.id));
  const usedIds = new Set<string>();

  if (chestTier === 'divine') {
    const picked: LootItemDefinition[] = [];
    let matchedRarity: ItemRarity | undefined;

    for (const rarity of RARITY_CASCADE_ORDER) {
      const pool = getEligibleLootPoolByRarity(rarity, ownedItems, {
        includeDivine: rarity === 'divine',
        includeRelics: true,
        includeSupport: true,
        excludeIds: usedIds,
      });
      if (pool.length === 0) continue;

      matchedRarity = rarity;
      const unownedFirst = [
        ...pool.filter((p) => !ownedAnyIds.has(p.id)).sort(() => rng() - 0.5),
        ...pool.filter((p) => ownedAnyIds.has(p.id)).sort(() => rng() - 0.5),
      ];
      for (const def of unownedFirst) {
        if (picked.length >= cfg.divineChoiceCount) break;
        if (!usedIds.has(def.id)) {
          usedIds.add(def.id);
          picked.push(def);
        }
      }
      break;
    }

    const isCompensatoryFallback = picked.length === 0;
    const compCfg = CHEST_COMPENSATORY_REWARD_CONFIG.divine;
    return {
      openingId,
      chestTier,
      effectiveRarity: matchedRarity,
      cascadedFromTier: matchedRarity && matchedRarity !== 'divine' ? 'divine' : undefined,
      items: picked.map((def) => createInventoryItem(def, chestTier, runTime)),
      bonusShards: isCompensatoryFallback
        ? Math.max(compCfg.bonusShards, baseBonusShards + 55)
        : baseBonusShards,
      isCompensatoryFallback,
      requiresChoice: picked.length > 1,
      sourceLabel,
    };
  }

  const desiredCount = Math.max(2, Math.min(3, cfg.choiceCount));
  const pickedDefs: LootItemDefinition[] = [];

  for (let slot = 0; slot < desiredCount; slot++) {
    const roll = rng();
    let chosen: LootItemDefinition | undefined;

    if (roll < cfg.relicChance) {
      const eligibleRelics = RELIC_ITEMS.filter((r) =>
        isItemEligibleForChest(ownedItems, r.id, usedIds)
      );
      chosen = pickFromPoolPreferUnowned(eligibleRelics, ownedAnyIds, rng);
    }

    if (!chosen) {
      const tierRoll = rng();
      let targetRarity: ItemRarity = 'common';
      if (tierRoll < cfg.epicSupportWeight) {
        targetRarity = 'epic';
      } else if (tierRoll < cfg.epicSupportWeight + cfg.rareSupportWeight) {
        targetRarity = 'rare';
      }

      // 1. Primary roll on Support items matching targetRarity -> cascade downward ('epic' -> 'rare' -> 'common')
      const downwardFromTarget = RARITY_CASCADE_ORDER.slice(
        Math.max(1, RARITY_CASCADE_ORDER.indexOf(targetRarity))
      );
      for (const r of downwardFromTarget) {
        if (r === 'divine') continue;
        const supportPool = getEligibleLootPoolByRarity(r, ownedItems, {
          includeDivine: false,
          includeRelics: false,
          includeSupport: true,
          excludeIds: usedIds,
        });
        if (supportPool.length > 0) {
          chosen = pickFromPoolPreferUnowned(supportPool, ownedAnyIds, rng);
          break;
        }
      }

      // 2. If lower support tiers were exhausted, check other non-divine support tiers ('epic' -> 'rare' -> 'common')
      if (!chosen) {
        for (const r of ['epic', 'rare', 'common'] as const) {
          const supportPool = getEligibleLootPoolByRarity(r, ownedItems, {
            includeDivine: false,
            includeRelics: false,
            includeSupport: true,
            excludeIds: usedIds,
          });
          if (supportPool.length > 0) {
            chosen = pickFromPoolPreferUnowned(supportPool, ownedAnyIds, rng);
            break;
          }
        }
      }

      // 3. Final non-divine fallback: cascade non-divine relics ('legendary' -> 'epic' -> 'rare' -> 'common')
      if (!chosen) {
        for (const r of ['legendary', 'epic', 'rare', 'common'] as const) {
          const relicPool = getEligibleLootPoolByRarity(r, ownedItems, {
            includeDivine: false,
            includeRelics: true,
            includeSupport: false,
            excludeIds: usedIds,
          });
          if (relicPool.length > 0) {
            chosen = pickFromPoolPreferUnowned(relicPool, ownedAnyIds, rng);
            break;
          }
        }
      }
    }

    if (chosen) {
      usedIds.add(chosen.id);
      pickedDefs.push(chosen);
    }
  }

  const isCompensatoryFallback = pickedDefs.length === 0;
  const compCfg = CHEST_COMPENSATORY_REWARD_CONFIG[chestTier];
  const rarityPriority: Record<ItemRarity, number> = {
    divine: 5,
    legendary: 4,
    epic: 3,
    rare: 2,
    common: 1,
  };
  let effectiveRarity: ItemRarity | undefined;
  for (const def of pickedDefs) {
    if (!effectiveRarity || rarityPriority[def.rarity] > rarityPriority[effectiveRarity]) {
      effectiveRarity = def.rarity;
    }
  }

  return {
    openingId,
    chestTier,
    effectiveRarity,
    cascadedFromTier:
      chestTier === 'epic' && effectiveRarity && rarityPriority[effectiveRarity] < rarityPriority.epic
        ? 'epic'
        : undefined,
    items: pickedDefs.map((def) => createInventoryItem(def, chestTier, runTime)),
    bonusShards: isCompensatoryFallback
      ? Math.max(compCfg.bonusShards, baseBonusShards + 35)
      : baseBonusShards,
    isCompensatoryFallback,
    requiresChoice: pickedDefs.length > 1,
    sourceLabel,
  };
}

/**
 * Pure state machine for Berserker's Instinct:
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

  if (!state.armed && hpRatio > BERSERKER_INSTINCT_CONFIG.rearmHpRatio) {
    state.armed = true;
  }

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
// BLACK MARKET MERCHANT OPERATIONS (Rebalanced Economy & Wave-Scaled Costs)
// -----------------------------------------------------------------------------
export type BlackMarketServiceId = 'heal_potion' | 'shield_temper' | 'abyssal_pact' | 'purify_elixir';

export interface BlackMarketServiceDef {
  id: BlackMarketServiceId;
  namePt: string;
  descriptionPt: string;
  baseCost: number;
  waveIncrement: number;
  maxUsesPerWave: number;
  color: string;
}

export const BLACK_MARKET_SERVICES: Record<BlackMarketServiceId, BlackMarketServiceDef> = {
  heal_potion: {
    id: 'heal_potion',
    namePt: 'Poção de Sangue Carmesim',
    descriptionPt: 'Restaura 22% do HP Máximo imediatamente.',
    baseCost: 26,
    waveIncrement: 2.8,
    maxUsesPerWave: 1,
    color: '#22c55e',
  },
  shield_temper: {
    id: 'shield_temper',
    namePt: 'Têmpera Rúnica',
    descriptionPt: 'Forja +55 de Escudo Protetor na barreira.',
    baseCost: 30,
    waveIncrement: 3.0,
    maxUsesPerWave: 1,
    color: '#38bdf8',
  },
  abyssal_pact: {
    id: 'abyssal_pact',
    namePt: 'Pacto Abissal de Sangue',
    descriptionPt: 'Sacrifica 10% do HP atual por +18% de Dano por 25s.',
    baseCost: 34,
    waveIncrement: 3.2,
    maxUsesPerWave: 1,
    color: '#f43f5e',
  },
  purify_elixir: {
    id: 'purify_elixir',
    namePt: 'Elixir Temporal',
    descriptionPt: 'Reduz recarga da Habilidade Ativa em 35% e cura +12% HP.',
    baseCost: 34,
    waveIncrement: 3.4,
    maxUsesPerWave: 1,
    color: '#a855f7',
  },
};

export function getBlackMarketServiceCost(
  serviceId: BlackMarketServiceId,
  currentWave: number = 1,
  usesThisWave: number = 0
): number {
  const def = BLACK_MARKET_SERVICES[serviceId];
  const waveScale = Math.max(0, currentWave - 1) * def.waveIncrement;
  const repeatMult = 1 + Math.max(0, usesThisWave) * 0.35;
  return Math.round((def.baseCost + waveScale) * repeatMult);
}

export interface BlackMarketServiceEffectResult {
  hp: number;
  shield: number;
  maxShield: number;
  abyssalPactTimer: number;
  activeSkillCooldown: number;
  playerSlowTimer: number;
  playerInvulnTimer: number;
}

export function resolveBlackMarketServiceEffect(
  service: BlackMarketServiceId,
  current: {
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    abyssalPactTimer: number;
    activeSkillCooldown: number;
    playerSlowTimer: number;
    playerInvulnTimer: number;
  }
): BlackMarketServiceEffectResult {
  const next: BlackMarketServiceEffectResult = { ...current };
  if (service === 'heal_potion') {
    const heal = Math.round(current.maxHp * 0.22);
    next.hp = Math.min(current.maxHp, current.hp + heal);
  } else if (service === 'shield_temper') {
    next.maxShield = Math.max(current.maxShield, 55);
    next.shield = Math.min(next.maxShield, current.shield + 55);
  } else if (service === 'abyssal_pact') {
    const sacrifice = Math.min(Math.max(0, current.hp - 1), Math.round(current.hp * 0.1));
    next.hp = Math.max(1, current.hp - sacrifice);
    next.abyssalPactTimer = 25;
  } else if (service === 'purify_elixir') {
    next.playerSlowTimer = 0;
    next.playerInvulnTimer = Math.max(current.playerInvulnTimer, 0.8);
    next.activeSkillCooldown = Math.max(0, current.activeSkillCooldown * 0.65);
    next.hp = Math.min(current.maxHp, current.hp + Math.round(current.maxHp * 0.12));
    next.maxShield = Math.max(current.maxShield, 40);
    next.shield = Math.min(next.maxShield, current.shield + 28);
  }
  return next;
}

export function getUpgradeCost(item: InventoryItem, currentWave: number = 1): number {
  const rarityBase =
    item.rarity === 'divine'
      ? 82
      : item.rarity === 'legendary'
      ? 58
      : item.rarity === 'epic'
      ? 40
      : item.rarity === 'rare'
      ? 26
      : 16;
  const levelMult = 1 + (item.level - 1) * 0.62 + Math.pow(Math.max(0, item.level - 1), 2) * 0.12;
  const waveScale = 1 + Math.min(0.85, Math.max(0, currentWave - 1) * 0.03);
  return Math.round(rarityBase * levelMult * waveScale);
}

export function getRecycleValue(item: InventoryItem): number {
  return Math.round(item.recycleValue * (1 + (item.level - 1) * 0.50));
}

export function blackMarketRecycleItem(
  inventory: InventoryItem[],
  uid: string
): { success: boolean; shardsGained: number; inventory: InventoryItem[]; reason?: string } {
  const idx = inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) {
    return { success: false, shardsGained: 0, inventory, reason: 'Item não encontrado.' };
  }
  const item = inventory[idx];
  if (item.origin !== 'chest') {
    return { success: false, shardsGained: 0, inventory, reason: 'Apenas itens obtidos em baús podem ser reciclados.' };
  }
  const shardsGained = getRecycleValue(item);
  const nextInventory = [...inventory.slice(0, idx), ...inventory.slice(idx + 1)];
  return { success: true, shardsGained, inventory: nextInventory };
}

export function blackMarketUpgradeItem(
  inventory: InventoryItem[],
  uid: string,
  currentShards: number,
  currentWave: number = 1
): {
  success: boolean;
  shardsSpent: number;
  upgradedItem?: InventoryItem;
  inventory: InventoryItem[];
  reason?: string;
} {
  const idx = inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) {
    return { success: false, shardsSpent: 0, inventory, reason: 'Item não encontrado.' };
  }
  const item = inventory[idx];
  if (item.origin !== 'chest') {
    return { success: false, shardsSpent: 0, inventory, reason: 'Apenas equipamentos de baú podem ser aprimorados.' };
  }
  if (item.level >= item.maxLevel) {
    return { success: false, shardsSpent: 0, inventory, reason: 'Item já está no nível máximo.' };
  }
  const stackLimit = getItemMaxStacks(item.id);
  const ownedCount = getItemStackCount(inventory, item.id);
  if (ownedCount > stackLimit) {
    return { success: false, shardsSpent: 0, inventory, reason: 'Limite de stack excedido para este item.' };
  }
  const cost = getUpgradeCost(item, currentWave);
  if (currentShards < cost) {
    return { success: false, shardsSpent: 0, inventory, reason: 'Fragmentos Abissais insuficientes.' };
  }

  const upgraded: InventoryItem = {
    ...item,
    level: item.level + 1,
    maxStacks: stackLimit,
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
