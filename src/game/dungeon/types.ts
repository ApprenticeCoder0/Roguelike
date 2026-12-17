import type { ClassId, GameSpeed, SubjectId } from '../types';

export type GameMode = 'infinite' | 'dungeon';
export type DungeonSessionMode = 'solo' | 'coop';

export type DungeonArchetypeId = Exclude<ClassId, 'god_of_guardians'>;

export type ClassEvolutionId =
  | 'archwizard'
  | 'arcane_sovereign'
  | 'inferno_lord'
  | 'solar_pyromancer'
  | 'storm_archon'
  | 'volt_herald'
  | 'totemic_elder'
  | 'tempest_druid'
  | 'dread_necromancer'
  | 'bone_sovereign'
  | 'void_sorcerer'
  | 'chaos_weaver'
  | 'celestial_astronomer'
  | 'star_oracle'
  | 'high_bishop'
  | 'seraphic_warden'
  | 'spirit_commander'
  | 'planar_summoner'
  | 'volcanic_titan'
  | 'obsidian_smith'
  | 'primordial_elementalist'
  | 'avatar_of_elements'
  | 'time_lord'
  | 'paradox_chrono'
  | 'archangel'
  | 'radiant_valkyrie'
  | 'transcendent_demigod'
  | 'crimson_avatar'
  | 'grand_artificer'
  | 'clockwork_sentinel'
  | 'dimension_stalker'
  | 'abyssal_walker'
  | 'sky_emperor'
  | 'celestial_wind'
  | 'headless_reaper'
  | 'omen_paladin'
  | 'abyssal_tidecaller'
  | 'glacial_maestro'
  | 'permafrost_monarch'
  | 'cryo_architect'
  | 'thunder_sovereign'
  | 'sky_striker'
  | 'grand_inquisitor'
  | 'witch_hunter'
  | 'blight_apothecary'
  | 'noxious_alchemist'
  | 'crimson_patriarch'
  | 'sanguine_reaver'
  | 'aether_blademaster'
  | 'runic_duelist'
  | 'singularity_sage'
  | 'astral_crusher'
  | 'celestial_harbinger'
  | 'nebula_prophet'
  | 'oblivion_sovereign'
  | 'abyssal_emperor';

export type WeaponCategory =
  | 'sword'
  | 'axe'
  | 'spear'
  | 'dagger'
  | 'bow'
  | 'crossbow'
  | 'staff'
  | 'tome'
  | 'holy_artifact';

export type GearSlot = 'armor' | 'helm' | 'boots' | 'gloves' | 'amulet' | 'ring';

export type SynergyTag =
  | 'bleed'
  | 'rapid'
  | 'poison'
  | 'duration'
  | 'fire'
  | 'explosion'
  | 'frost'
  | 'physical'
  | 'crit'
  | 'multishot'
  | 'heal'
  | 'shield'
  | 'heavy'
  | 'counter';

export type DungeonRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type DungeonRegionId = 'buried_catacombs' | 'abyssal_forge' | 'fungal_forest';
export type DungeonDifficultyId = 'normal' | 'veteran' | 'nightmare' | 'abyssal';

export type DungeonRoomType =
  | 'start'
  | 'combat'
  | 'advanced_combat'
  | 'elite'
  | 'treasure'
  | 'secret'
  | 'merchant'
  | 'event'
  | 'rest'
  | 'miniboss'
  | 'boss'
  | 'final_reward';

export type DungeonAttackPattern =
  | 'melee_cleave'
  | 'arcane_bolt'
  | 'pierce_arrow'
  | 'shadow_twin'
  | 'holy_smite';

export interface DungeonStatBlock {
  maxHp: number;
  hp: number;
  shield: number;
  maxShield: number;
  attackPower: number;
  attackSpeed: number; // attacks per second multiplier (1.0 base)
  moveSpeed: number; // px/sec
  armor: number; // flat/diminishing mitigation
  critChance: number; // 0..1
  critMultiplier: number; // e.g. 1.75
  cooldownReduction: number; // 0..0.6
  areaMultiplier: number; // 1.0 base
  durationMultiplier: number; // 1.0 base
  projectileCountBonus: number;
  lifesteal: number; // 0..0.35
  healPower: number; // 1.0 base
  hpRegen: number; // per sec
  thornsDamage: number;
  bleedBonus: number;
  poisonBonus: number;
  fireBonus: number;
  frostBonus: number;
}

export interface DungeonActiveSkillDef {
  id: string;
  namePt: string;
  descriptionPt: string;
  cooldown: number;
  resourceCost: number;
  color: string;
}

export interface DungeonArchetypeDef {
  id: DungeonArchetypeId;
  name: string;
  namePt: string;
  rolePt: string;
  descriptionPt: string;
  resourceLabelPt: string;
  maxResource: number;
  attackPattern: DungeonAttackPattern;
  attackRange: number;
  starterWeaponId: string;
  compatibleWeapons: WeaponCategory[];
  preferredTags: SynergyTag[];
  color: string;
  accentColor: string;
  baseStats: Omit<DungeonStatBlock, 'hp' | 'shield'>;
  activeSkill: DungeonActiveSkillDef;
  evolutions: [ClassEvolutionId, ClassEvolutionId];
}

export interface ClassEvolutionDef {
  id: ClassEvolutionId;
  baseClass: DungeonArchetypeId;
  name: string;
  namePt: string;
  identityPt: string;
  descriptionPt: string;
  tradeoffHintPt: string;
  minLevel: number;
  color: string;
  accentColor: string;
  attackRangeBonus: number;
  baseStatsBonus: Partial<Omit<DungeonStatBlock, 'hp' | 'shield'>>;
  newActiveSkill: DungeonActiveSkillDef;
  bonusTags: SynergyTag[];
}

export interface WeaponDef {
  id: string;
  namePt: string;
  category: WeaponCategory;
  rarity: DungeonRarity;
  baseDamage: number;
  attackRateMult: number;
  rangeBonus: number;
  critBonus: number;
  extraProjectiles: number;
  tags: SynergyTag[];
  compatibleClasses: DungeonArchetypeId[];
  descriptionPt: string;
  color: string;
  level: number;
}

export interface GearDef {
  id: string;
  namePt: string;
  slot: GearSlot;
  rarity: DungeonRarity;
  tags: SynergyTag[];
  compatibleClasses: DungeonArchetypeId[] | 'all';
  descriptionPt: string;
  color: string;
  statBonuses: Partial<Omit<DungeonStatBlock, 'hp' | 'shield'>>;
}

export interface DungeonRelicDef {
  id: string;
  namePt: string;
  rarity: DungeonRarity;
  tags: SynergyTag[];
  compatibleClasses: DungeonArchetypeId[] | 'all';
  descriptionPt: string;
  color: string;
  statBonuses: Partial<Omit<DungeonStatBlock, 'hp' | 'shield'>>;
  specialHook?:
    | 'counter_nova'
    | 'bleed_detonate'
    | 'frost_armor'
    | 'radiant_aura'
    | 'shadow_echo'
    | 'phoenix_ember'
    | 'ricochet';
}

export interface ConsumableDef {
  id: string;
  namePt: string;
  descriptionPt: string;
  color: string;
  charges: number;
  effect: 'heal_burst' | 'shield_wall' | 'frenzy_tonic' | 'purify_amber' | 'smoke_vial';
}

export interface ActiveSynergy {
  id: string;
  namePt: string;
  descriptionPt: string;
  tags: [SynergyTag, SynergyTag];
  tier: 1 | 2;
  color: string;
}

export interface DungeonUpgradeChoice {
  id: string;
  kind: 'passive_trait' | 'skill_rank' | 'synergy_boon' | 'mastery';
  titlePt: string;
  descriptionPt: string;
  rarity: DungeonRarity;
  tags: SynergyTag[];
  color: string;
  statDeltas: Partial<Omit<DungeonStatBlock, 'hp' | 'shield'>>;
}

export interface DungeonChestOption {
  optionId: string;
  kind: 'weapon' | 'gear' | 'relic' | 'consumable' | 'tribute';
  titlePt: string;
  subtitlePt: string;
  descriptionPt: string;
  rarity: DungeonRarity;
  tags: SynergyTag[];
  color: string;
  weapon?: WeaponDef;
  gear?: GearDef;
  relic?: DungeonRelicDef;
  consumable?: ConsumableDef;
}

export interface DungeonChestModalState {
  chestId: string;
  chestLabelPt: string;
  rarity: DungeonRarity;
  options: DungeonChestOption[];
}

export interface AscensionComparison {
  evolution: ClassEvolutionDef;
  tributeNamePt: string;
  sacrificedWeaponName: string | null;
  sacrificedGearNames: string[];
  sacrificedRelicNames: string[];
  sacrificedSynergiesCount: number;
  beforePowerScore: number;
  afterEstimatedPowerScore: number;
  beforeStats: Pick<DungeonStatBlock, 'maxHp' | 'attackPower' | 'attackSpeed' | 'armor' | 'critChance' | 'moveSpeed'>;
  afterStats: Pick<DungeonStatBlock, 'maxHp' | 'attackPower' | 'attackSpeed' | 'armor' | 'critChance' | 'moveSpeed'>;
  gainedBenefitsPt: string[];
}

export interface DungeonRoomNode {
  id: string;
  depth: number; // 0 = start, max = final_reward
  lane: number; // 0..2 vertical branch index
  type: DungeonRoomType;
  titlePt: string;
  subtitlePt: string;
  nextRoomIds: string[];
  visited: boolean;
  cleared: boolean;
  isSecret?: boolean;
  secretRevealed?: boolean;
  riskTagPt: string;
  rewardHintPt: string;
}

export interface DungeonMapGraph {
  regionId: DungeonRegionId;
  difficulty: DungeonDifficultyId;
  seed: number;
  startRoomId: string;
  bossRoomId: string;
  finalRoomId: string;
  rooms: Record<string, DungeonRoomNode>;
}

export type DungeonMonsterRole =
  | 'chaser'
  | 'ranged'
  | 'tank_shield'
  | 'support_healer'
  | 'summoner'
  | 'exploder'
  | 'area_denial'
  | 'elite';

export interface DungeonEnemyState {
  id: number;
  defId: string;
  spriteKey: string;
  namePt: string;
  faction: DungeonRegionId;
  role: DungeonMonsterRole;
  isBoss: boolean;
  isMiniboss: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  speed: number;
  damage: number;
  armor: number;
  color: string;
  glowColor: string;
  phase: number;
  aiTimer: number;
  actionCooldown: number;
  telegraphTimer: number;
  telegraphMax: number;
  telegraphKind?: 'slam' | 'cone' | 'line' | 'nova' | 'summon' | 'poison_barrage' | 'forge_beam';
  targetX: number;
  targetY: number;
  targetAngle: number;
  bleedStacks: number;
  bleedTimer: number;
  poisonStacks: number;
  poisonTimer: number;
  burnTimer: number;
  frostTimer: number;
  hitFlashTimer: number;
}

export interface DungeonProjectile {
  id: number;
  ownerId: string; // playerId or 'enemy'
  fromEnemy: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierce: number;
  hitEnemyIds: number[];
  life: number;
  color: string;
  kind: 'arrow' | 'bolt' | 'dagger' | 'slash' | 'holy' | 'enemy_orb' | 'enemy_slag' | 'enemy_spore';
  tags: SynergyTag[];
  isCrit?: boolean;
}

export interface DungeonHazard {
  id: number;
  kind: 'spike_trap' | 'magma_vent' | 'spore_cloud' | 'boss_telegraph' | 'sanctuary_aura' | 'frost_nova_ring';
  fromEnemy: boolean;
  x: number;
  y: number;
  radius: number;
  warmupTimer: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  damage: number;
  color: string;
  ownerId?: string;
}

export interface DungeonInteractiveNode {
  id: string;
  kind: 'chest' | 'merchant' | 'event_altar' | 'rest_shrine' | 'ascension_shrine' | 'exit_portal' | 'secret_cache';
  x: number;
  y: number;
  radius: number;
  labelPt: string;
  usedByPlayerIds: string[];
  rarity?: DungeonRarity;
  targetRoomId?: string;
  costShards?: number;
}

export interface DungeonPlayerState {
  id: string;
  name: string;
  isBotOrHost?: boolean;
  connected: boolean;
  subjectId: SubjectId;
  archetypeId: DungeonArchetypeId;
  evolutionId: ClassEvolutionId | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  radius: number;
  level: number;
  xp: number;
  nextXp: number;
  goldShards: number;
  tributeCount: number;
  ascensionUnlocked: boolean;
  stats: DungeonStatBlock;
  resource: number;
  maxResource: number;
  activeSkillCooldown: number;
  activeSkillMaxCooldown: number;
  attackCooldown: number;
  invulnTimer: number;
  downed: boolean;
  downedTimer: number; // time remaining before bleedout if everyone else falls or timer expires
  reviveProgress: number; // 0..1
  dead: boolean;
  weapon: WeaponDef | null;
  gear: Partial<Record<GearSlot, GearDef>>;
  relics: DungeonRelicDef[];
  consumables: ConsumableDef[];
  upgradeRanks: Record<string, number>;
  activeSynergies: ActiveSynergy[];
  pendingLevelUps: DungeonUpgradeChoice[][];
  pendingChestModal: DungeonChestModalState | null;
  pendingAscensionModal: AscensionComparison[] | null;
  pendingRoomModal: 'merchant' | 'event' | 'rest' | null;
  kills: number;
  damageDealt: number;
  healingDone: number;
  revivesDone: number;
  // Input state
  inputMoveX: number;
  inputMoveY: number;
  inputAimAngle: number;
  inputAttack: boolean;
}

export interface PlayerPowerReport {
  playerId: string;
  totalScore: number;
  estimatedDps: number;
  effectiveHp: number;
  mobilityScore: number;
  sustainScore: number;
  synergyScore: number;
  evolutionMultiplier: number;
}

export interface DifficultyScaleSnapshot {
  roomId: string;
  frozenAtTime: number;
  playerCount: number;
  groupPowerScore: number;
  hpMultiplier: number;
  damageMultiplier: number;
  enemyCountMultiplier: number;
  eliteChance: number;
  tierLabelPt: string;
}

export interface DungeonFloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  isCrit?: boolean;
}

export interface DungeonRunSnapshot {
  runId: string;
  sessionMode: DungeonSessionMode;
  regionId: DungeonRegionId;
  difficulty: DungeonDifficultyId;
  gameSpeed: GameSpeed;
  status: 'playing' | 'victory' | 'defeat';
  elapsedTime: number;
  currentRoomId: string;
  roomWidth: number;
  roomHeight: number;
  roomCleared: boolean;
  objectivePt: string;
  map: DungeonMapGraph;
  scaleSnapshot: DifficultyScaleSnapshot;
  players: DungeonPlayerState[];
  enemies: DungeonEnemyState[];
  projectiles: DungeonProjectile[];
  hazards: DungeonHazard[];
  interactives: DungeonInteractiveNode[];
  floatingTexts: DungeonFloatingText[];
  recentBannerPt: string | null;
}

export interface CoopLobbyMember {
  playerId: string;
  name: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  subjectId: SubjectId;
  archetypeId: DungeonArchetypeId;
}

export interface CoopLobbyRoomState {
  roomCode: string;
  hostId: string;
  regionId: DungeonRegionId;
  difficulty: DungeonDifficultyId;
  started: boolean;
  members: CoopLobbyMember[];
}

export interface DungeonPermanentSave {
  version: number;
  expeditionsCompleted: number;
  expeditionsAttempted: number;
  regionsCleared: DungeonRegionId[];
  discoveredEvolutions: ClassEvolutionId[];
  discoveredRelics: string[];
  bossesDefeated: string[];
  bestSoloScore: number;
  bestCoopScore: number;
}
