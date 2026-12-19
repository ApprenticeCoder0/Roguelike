export type GameState = 'title' | 'character_select' | 'playing' | 'paused' | 'gameover';

export type GameSpeed = 1 | 2 | 3;

export interface PlayerStats {
  maxHp: number;
  hp: number;
  hpRegen: number; // HP regen per second
  attack: number; // Base attack, default 100
  attackAmplify: number; // +% Amplify Attack
  sizeMultiplier: number; // All Magics' Size multiplier, default 1.0 (100%)
  durationMultiplier: number; // All Magics' Duration multiplier, default 1.0 (100%)
  cooldownReduction: number; // All Magics' Cooldown reduction (0 - 0.70)
  moveSpeed: number; // Movement speed
  critRate: number; // 0 to 1 (e.g. 0.05 = 5%)
  critDamage: number; // e.g. 2.0 = 200%
  itemPickupRange: number; // in pixels (magnet radius)
  manaGainMultiplier: number; // Mana gain %
  lifeOrbRecovery: number; // Flat recovery per life orb
  damageTakenReduction: number; // 0 to 0.75
  evasionRate: number; // 0 to 0.50
  // Expanded Combat & Summoning stats
  armor: number; // Flat damage mitigation
  shield: number; // Current barrier / shield HP
  maxShield: number; // Max rechargeable shield cap
  summonDamageMult: number; // Bonus multiplier for spirits/undead/turrets
  summonDurationMult: number; // Duration bonus for temporary summons
  bonusSummonCap: number; // Extra spirit/undead cap
  eliteDamageBonus: number; // Bonus dmg vs elite/miniboss/boss
  killHealAmount: number; // Conditional heal on kill
}

export type SubjectId =
  | 'human'
  | 'demon'
  | 'spirit'
  | 'elf'
  | 'jack_o_lantern'
  | 'scholar'
  | 'vampire'
  | 'golem'
  | 'seraph_vessel'
  | 'void_wraith'
  | 'frost_revenant'
  | 'clockwork_automaton'
  // 10 New Expansion Races
  | 'draconian'
  | 'shadow_elf'
  | 'abyssal_oni'
  | 'starborn'
  | 'plague_bearer'
  | 'iron_valkyrie'
  | 'necrolord'
  | 'storm_titan'
  | 'flesh_weaver'
  | 'eclipse_fiend';
export type ClassId =
  | 'wizard'
  | 'pyromancer'
  | 'electromancer'
  | 'shaman'
  | 'lich'
  | 'sorcerer'
  | 'astronomer'
  | 'bishop'
  | 'summoner'
  | 'magma_mage'
  | 'elementalist'
  | 'chronomancer'
  | 'angel'
  | 'demigod'
  | 'artificer'
  | 'riftwalker'
  | 'sky'
  | 'dulahan'
  // 10 New Expansion Classes
  | 'hydromancer'
  | 'frostweaver'
  | 'tempest_caller'
  | 'inquisitor'
  | 'plague_doctor'
  | 'blood_mage'
  | 'spellblade'
  | 'gravity_lord'
  | 'astral_herald'
  | 'void_emperor'
  | 'god_of_guardians';

export interface ActiveSkillDefinition {
  id: string;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  cooldown: number;
  resourceName?: string;
  resourceCost?: number;
  icon: string;
  color: string;
}

export interface SubjectDefinition {
  id: SubjectId;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  color: string;
  glowColor: string;
  bonusText: string;
  bonusTextPt: string;
  apply: (stats: PlayerStats) => void;
}

export interface ClassDefinition {
  id: ClassId;
  name: string;
  namePt: string;
  startingSpell: SpellId;
  description: string;
  descriptionPt: string;
  perkText: string;
  perkTextPt: string;
  color: string;
  icon: string;
  isAdminExclusive?: boolean;
  evolvesFrom?: ClassId;
  evolvesInto?: ClassId;
  activeSkill?: ActiveSkillDefinition;
  apply: (stats: PlayerStats) => void;
}

export type SpellId =
  // Base Spells
  | 'energy_bolt'
  | 'fireball'
  | 'cyclone'
  | 'thunderstorm'
  | 'electric_zone'
  | 'flash_shock'
  | 'satellite'
  | 'frost_nova'
  | 'magic_circle'
  | 'arcane_ray'
  | 'spirit'
  | 'meteor'
  | 'blizzard'
  | 'incineration'
  | 'tsunami'
  // Expansion Base Spells (Genuine New Mechanics)
  | 'gravity_well'
  | 'chain_arc'
  | 'permafrost_field'
  | 'aegis_ward'
  | 'phantom_blades'
  | 'chronos_rift'
  // Fused Spells (Magic Combinations)
  | 'demon_equation'     // Fireball + Energy Bolt
  | 'void'               // Cyclone + Satellite
  | 'frenzy'             // Flash Shock + Energy Bolt
  | 'current_overload'   // Electric Zone + Thunderstorm
  | 'frost_storm'        // Cyclone + Frost Nova
  | 'lightning_breath'   // Arcane Ray + Thunderstorm
  | 'celestial_ray'      // Magic Circle + Arcane Ray
  | 'solar_core'         // Satellite + Fireball
  | 'war_climate'        // Meteor + Blizzard
  | 'winter_storm'       // Blizzard + Cyclone
  | 'spirit_blade'       // Spirit + Flash Shock
  | 'flame_strike'       // Incineration + Fireball
  | 'great_rift'         // Tsunami + Frost Nova
  // 15 New Magic Fusions (28 Total)
  | 'supernova'          // Meteor + Gravity Well
  | 'railgun'            // Chain Arc + Arcane Ray
  | 'meissner_field'     // Electric Zone + Permafrost Field
  | 'heavenly_wrath'     // Thunderstorm + Aegis Ward
  | 'abyssal_tide'       // Tsunami + Gravity Well
  | 'chrono_overload'    // Chronos Rift + Magic Circle
  | 'judgment_blades'    // Phantom Blades + Aegis Ward
  | 'plasma_inferno'     // Incineration + Chain Arc
  | 'astral_orbit'       // Satellite + Spirit
  | 'crimson_scythe'     // Phantom Blades + Spirit
  | 'zero_singularity'   // Frost Nova + Gravity Well
  | 'tempest_lance'      // Flash Shock + Chain Arc
  | 'eternal_glacier'    // Blizzard + Permafrost Field
  | 'paradox_echo'       // Chronos Rift + Energy Bolt
  | 'seraphic_halo';     // Aegis Ward + Magic Circle

export interface SpellDefinition {
  id: SpellId;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  icon: string;
  maxLevel: number;
  isFusion?: boolean;
  fusionRecipe?: {
    primarySpell: SpellId;
    secondarySpell: SpellId;
  };
  baseDamage: number;
  baseCooldown: number; // in seconds
  baseDuration?: number; // in seconds
  baseCount?: number; // projectiles or count
  baseSize: number; // radius or scale
  color: string;
  glowColor: string;
  tag: 'fire' | 'electric' | 'wind' | 'arcane' | 'frost' | 'cosmic' | 'water';
}

export type SpellInfusionType =
  | 'aoe_expansion'
  | 'velocity_surge'
  | 'split_fork'
  | 'elemental_fire'
  | 'elemental_frost'
  | 'elemental_shock'
  | 'temporal_haste';

export interface SpellInfusionDefinition {
  type: SpellInfusionType;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  icon: string;
  color: string;
  glowColor: string;
}

export interface ActiveSpell {
  id: SpellId;
  level: number;
  lastCastTime: number;
  cooldownTimer: number;
  totalDamageDealt?: number;
  // Deep Magic Customization: active infusions applied to this spell
  infusions?: SpellInfusionType[];
  // Specific runtime state for persistent spells
  orbitAngle?: number;
  activeProjectiles?: any[];
  extraState?: any;
}

export interface FusionRecipe {
  id: SpellId;
  name: string;
  namePt: string;
  primarySpell: SpellId;
  secondarySpell: SpellId;
  description: string;
  descriptionPt: string;
  color: string;
  glowColor: string;
}

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'divine';
export type ChestTier = 'common' | 'rare' | 'epic' | 'divine';
export type SupportCategory = 'offensive' | 'defensive' | 'utility' | 'summoning' | 'special';
export type ItemKind = 'support' | 'relic' | 'divine_artifact';

export interface Artifact {
  id: string;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'divine';
  icon: string;
  category?: SupportCategory;
  kind?: ItemKind;
  apply: (stats: PlayerStats, level?: number) => void;
}

export interface InventoryItem {
  uid: string;
  id: string;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  rarity: ItemRarity;
  kind: ItemKind;
  category?: SupportCategory;
  icon: string;
  level: number; // Upgradeable +1..+5 in Black Market
  maxLevel: number;
  maxStacks?: number;
  origin: 'chest'; // Strictly chest-only acquisition guarantee
  originChestTier: ChestTier;
  acquiredAtTime: number;
  recycleValue: number;
}

export interface BerserkerInstinctState {
  owned: boolean;
  armed: boolean; // True initially and re-armed only after HP > 50%
  activeTimer: number; // > 0 when 8s rage is active
  cooldownTimer: number; // > 0 during ~60s internal cooldown
}

export interface ChestOpenPayload {
  openingId?: string;
  chestTier: ChestTier;
  effectiveRarity?: ItemRarity;
  cascadedFromTier?: ChestTier;
  items: InventoryItem[]; // Eligible choices (1..3); [] only when all pools exhausted -> compensatory fallback
  bonusShards: number;
  compensatoryHeal?: number;
  compensatoryShield?: number;
  isCompensatoryFallback?: boolean;
  requiresChoice: boolean;
  sourceLabel?: string;
}

export type PassiveMagicId =
  | 'intelligence'
  | 'vitality'
  | 'fast_casting'
  | 'arcane_effuse'
  | 'haste'
  | 'snipe'
  | 'concentration'
  | 'explorer'
  | 'arcane_ward';

export interface PassiveMagicDefinition {
  id: PassiveMagicId;
  name: string;
  namePt: string;
  description: string;
  descriptionPt: string;
  perLevelDescPt: string;
  maxLevel: number;
  icon: string;
  color: string;
}

export interface ActivePassiveMagic {
  id: PassiveMagicId;
  level: number;
}

export interface UpgradeOption {
  type: 'new_spell' | 'upgrade_spell' | 'fusion' | 'stat_boon' | 'arcane_infusion' | 'passive_magic';
  spellId?: SpellId;
  fusionId?: SpellId;
  passiveId?: PassiveMagicId;
  infusionType?: SpellInfusionType;
  targetSpellId?: SpellId;
  title: string;
  titlePt: string;
  description: string;
  descriptionPt: string;
  levelBadge?: string;
  isLegendary?: boolean;
  color?: string;
  icon?: string;
}

export type EnemyTier = 'normal' | 'elite' | 'miniboss' | 'boss';

export type EnemyRace =
  | 'aberration'
  | 'voidborn'
  | 'construct'
  | 'infernal'
  | 'undead'
  | 'arachnid'
  | 'frostkin'
  | 'celestial'
  | 'vampiric'
  | 'cosmic'
  // 5 New Monster Races
  | 'plagueborn'
  | 'abyssal_flora'
  | 'shadow_kin'
  | 'molten_forged'
  | 'eldritch';

export type PowerClass =
  | 'tier_1'
  | 'tier_2'
  | 'tier_3'
  | 'tier_4'
  | 'tier_5'
  | 'tier_6'
  | 'tier_7'
  | 'tier_8'
  | 'tier_9'
  | 'tier_10';

export type EnemyArchetype =
  | 'crawler'
  | 'stalker'
  | 'spitter'
  | 'goliath'
  | 'elite'
  | 'bulwark'
  | 'artillery'
  | 'plague_carrier'
  | 'rift_hunter'
  | 'summoner'
  | 'leaper'
  | 'soul_drainer'
  // Existing Race Archetypes
  | 'brood_weaver'
  | 'frost_sentinel'
  | 'fallen_acolyte'
  | 'blood_thrall'
  | 'star_wraith'
  | 'chrono_gear'
  // 6 New Monster Race Archetypes
  | 'blight_hound'
  | 'thorn_stalker'
  | 'umbral_reaver'
  | 'slag_titan'
  | 'void_eye'
  | 'dread_sentinel';

export type BossArchetype =
  // Existing 6 Bosses
  | 'iron_colossus'
  | 'brood_matriarch'
  | 'storm_tyrant'
  | 'grave_sovereign'
  | 'rift_stalker'
  | 'ember_wyrm'
  // 10 Bosses from Mirror HTML Pantheon
  | 'wraith'
  | 'seraph'
  | 'pontiff'
  | 'behemoth'
  | 'arachne'
  | 'glacier'
  | 'tempest'
  | 'bloodlord'
  | 'warden'
  | 'chronos'
  // 6 ULTRA HARD Abyssal Pantheon Bosses
  | 'obsidian_monarch'
  | 'void_architect'
  | 'scarlet_seraph'
  | 'abyssal_leviathan'
  | 'entropy_weaver'
  | 'eclipse_sovereign';

export type EliteModifier =
  | 'haste'
  | 'explosive_death'
  | 'regeneration'
  | 'elemental_resist'
  | 'reflect_shield'
  | 'temp_shield'
  | 'frenzied'
  | 'summoner_aura';

export interface Enemy {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  type: EnemyArchetype;
  tier: EnemyTier; // Rank in enemy hierarchy (normal, elite, miniboss, boss)
  race: EnemyRace; // Independent biological/arcane race
  powerClass: PowerClass; // Independent power tier (tier_1 .. tier_10)
  bossArchetype?: BossArchetype;
  bossName?: string;
  bossPhase?: number;
  bossMaxPhases?: number;
  bossTransitionTimer?: number;
  bossIntroTimer?: number;
  bossActionTimer?: number;
  bossPatternIndex?: number;
  bossCurrentPatternId?: string;
  bossQueuedComboId?: string;
  bossPatternCooldowns?: Record<string, number>;
  bossVulnerableTimer?: number;
  bossState?: 'WALK' | 'TELEGRAPH' | 'CASTING';
  bossStateTimer?: number;
  bossPatternKind?: 'PRIMARY' | 'SPECIAL';
  bossAttacksSinceSpecial?: number;
  bossDashVx?: number;
  bossDashVy?: number;
  bossLastAttackLabel?: string;
  eliteModifiers?: EliteModifier[];
  shieldHp?: number;
  armorRatio?: number; // 0..0.75 flat/percent mitigation (e.g. Bulwark / Construct)
  isSummonedMinion?: boolean;
  noLoot?: boolean;
  chestDropped?: boolean;
  xpValue?: number;
  color: string;
  glowColor: string;
  hitFlashTimer: number;
  knockbackX: number;
  knockbackY: number;
  isDying?: boolean;
  deathTimer?: number;
  shootCooldown?: number;
  abilityCooldown?: number;
  telegraphTimer?: number;
  telegraphType?: 'leap' | 'blink' | 'drain' | 'slam' | 'lightning' | 'breath' | 'charge' | 'summon';
  targetX?: number;
  targetY?: number;
  isDraining?: boolean;

  // Status Effects
  frozenTimer: number;
  slowTimer: number;
  burningTimer: number;
  shockTimer: number;

  // Frame-Based Sprite Animation Controller
  animController?: any;

  // Spatial Grid AI Movement Optimization
  headingX?: number;
  headingY?: number;
  aiTimer?: number;
  chaosScaledStage?: number;
  bossDamageWindowTimer?: number;
  bossDamageWindowTaken?: number;
}

export interface ChaosHudState {
  active: boolean;
  seed: number;
  enemyHpMultiplier: number;
  lastRolledFactor: number;
  surgeStage: number;
  nextSurgeWave: number;
  baseStatsMultiplier: number;
}

export type EnemyProjectileBehavior = 'straight' | 'boomerang' | 'homing' | 'accelerate';

export interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife?: number;
  speed?: number;
  kind?: 'spore' | 'artillery' | 'lightning' | 'cursed' | 'ember' | 'void' | 'scythe' | 'frost' | 'blood' | 'cosmic' | 'solar' | 'clock' | 'crescent';
  behavior?: EnemyProjectileBehavior;
  color?: string;
  coreColor?: string;
  sourceEnemyId?: number;
}

export interface BossTelegraph {
  id: number;
  type: 'LINE' | 'CIRCLE' | 'RING' | 'CONE';
  x: number;
  y: number;
  angle?: number;
  coneSpread?: number;
  length?: number;
  width?: number;
  radius?: number;
  timer: number;
  maxTimer: number;
  color: string;
  sourceBossId: number;
  sourceBossArchetype: BossArchetype;
  patternKind: 'PRIMARY' | 'SPECIAL';
  damage: number;
  effectOnDetonate?:
    | 'eruption'
    | 'pillar'
    | 'poison_pool'
    | 'web_snare'
    | 'slow_field'
    | 'black_hole'
    | 'blood_siphon'
    | 'shockwave'
    | 'ice_prison'
    | 'electric_zone'
    | 'fire_patch'
    | 'cursed_zone'
    | 'egg_zone';
}

export interface HazardZone {
  id: number;
  kind:
    | 'poison_pool'
    | 'egg_zone'
    | 'electric_zone'
    | 'cursed_zone'
    | 'fire_patch'
    | 'lightning_telegraph'
    | 'slam_telegraph'
    | 'web_snare'
    | 'slow_field'
    | 'black_hole'
    | 'blood_siphon'
    | 'ice_prison'
    | 'eruption'
    | 'shockwave';
  x: number;
  y: number;
  radius: number;
  maxRadius?: number;
  life: number;
  maxLife: number;
  warmupTimer: number; // > 0 means telegraphed warning before active damage
  tickTimer: number;
  damage: number;
  color?: string;
  sourceEnemyId?: number;
}

export type SummonKind =
  | 'fire_spirit_common'
  | 'fire_spirit_elite'
  | 'fire_spirit_king'
  | 'stone_spirit_common'
  | 'stone_spirit_elite'
  | 'stone_spirit_king'
  | 'god_of_spirits'
  | 'wisp_familiar'
  | 'skeleton_warrior'
  | 'skeleton_archer'
  | 'bone_knight'
  | 'arcane_turret'
  | 'chronos_clone'
  | 'guardian_sentinel';

export type UndeadArchetype =
  | 'soldier'
  | 'heavy_bruiser'
  | 'archer'
  | 'mage'
  | 'knight'
  | 'champion';

export interface SummonedAlly {
  id: number;
  kind: SummonKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  attackCooldown: number;
  life: number; // -1 for permanent until destroyed/replaced
  maxLife: number;
  orbitAngle: number;
  color: string;
  label: string;
  /** Optional animation state used by Elementalist spirit mages */
  spawnTimer?: number;
  castTimer?: number;
  castMaxTimer?: number;
  facingX?: number;
  castCount?: number;
  hoverPhase?: number;
  elevationY?: number;
  /** Optional identity & animation state used by Lich undead army */
  undeadArchetype?: UndeadArchetype;
  undeadTierRank?: 1 | 2 | 3;
  sourceEnemyType?: EnemyArchetype;
  sourceEnemyRace?: EnemyRace;
  sourceEnemyTier?: EnemyTier;
  sourceAccentColor?: string;
  isMoving?: boolean;
  attackTimer?: number;
  attackMaxTimer?: number;
  attackAngle?: number;
}

export type OrbType =
  | 'mana_small'
  | 'mana_medium'
  | 'mana_large'
  | 'health'
  | 'chest'
  | 'rune_magnet'
  | 'rune_destruction'
  | 'shard';

export interface ManaOrb {
  id: number;
  x: number;
  y: number;
  type: OrbType;
  value: number;
  isHealth?: boolean;
  isChest?: boolean;
  chestTier?: ChestTier;
  chestLabel?: string;
  isWorldChunkChest?: boolean;
  isShard?: boolean;
  isRune?: boolean;
  runeType?: 'magnet' | 'destruction';
  glow: string;
  pulseTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  glow?: boolean;
  shape?: 'circle' | 'spark' | 'smoke' | 'ring' | 'shard' | 'flame';
}

export type FloatingTextType = 'damage' | 'crit' | 'freeze' | 'burn' | 'shock' | 'evade' | 'heal' | 'rune' | 'shield' | 'alert';

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  type: FloatingTextType;
  color: string;
  alpha: number;
  vy: number;
  life: number;
  isCrit?: boolean;
}

export interface ActiveBossHudInfo {
  name: string;
  archetype?: BossArchetype;
  hp: number;
  maxHp: number;
  shieldHp?: number;
  phase: number;
  maxPhases?: number;
  phaseLabel?: string;
  transitioning?: boolean;
  vulnerable: boolean;
  rankLabel?: string;
  powerClassLabel?: string;
  raceLabel?: string;
  patternInfo?: string;
  secondaryBoss?: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
    maxPhases?: number;
    powerClassLabel?: string;
    raceLabel?: string;
  };
}

export interface DeathEventHudInfo {
  active: boolean;
  id: string;
  name: string;
  namePt: string;
  isHighLevel: boolean;
  remainingTime: number;
  totalDuration: number;
}

export interface ClassResourceHudInfo {
  classId: ClassId;
  activeSkillName: string;
  activeSkillCooldown: number;
  activeSkillMaxCooldown: number;
  activeSkillReady: boolean;
  resourceLabel: string;
  resourceValue: number;
  resourceMax: number;
  spiritCount?: number;
  spiritCap?: number;
  hasGodOfSpirits?: boolean;
  undeadCount?: number;
  undeadCap?: number;
  shieldHp?: number;
  canEvolveToGod?: boolean;
}

export interface RunSummary {
  mode?: 'infinite' | 'dungeon';
  survivedTime: number; // in seconds
  enemiesSlain: number;
  bossesSlain: number;
  waveReached: number;
  levelReached: number;
  chestsOpened: number;
  activeSpells: ActiveSpell[];
  fusedSpells: SpellId[];
  artifacts: Artifact[];
  inventory: InventoryItem[];
  activePassives?: ActivePassiveMagic[];
  activeSkill?: {
    id: string;
    namePt: string;
    cooldown: number;
  };
  totalDamage: number;
  avgDps?: number;
  highestSingleHit?: number;
  subject: SubjectId;
  characterClass: ClassId;
  deathWavesSurvived: number;
  gameSpeed?: GameSpeed;
  sandboxTainted?: boolean;
}
