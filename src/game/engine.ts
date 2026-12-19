import { INFINITE_ARENAS, InfiniteArenaId } from './arenas';
import {
  ActiveBossHudInfo,
  ActivePassiveMagic,
  ActiveSpell,
  Artifact,
  BerserkerInstinctState,
  BossArchetype,
  BossTelegraph,
  ChaosHudState,
  ChestOpenPayload,
  ChestTier,
  ClassId,
  ClassResourceHudInfo,
  DeathEventHudInfo,
  EliteModifier,
  Enemy,
  EnemyArchetype,
  EnemyProjectile,
  EnemyTier,
  FloatingText,
  GameSpeed,
  GameState,
  HazardZone,
  InventoryItem,
  ManaOrb,
  OrbType,
  Particle,
  PlayerStats,
  RunSummary,
  SpellId,
  SpellInfusionType,
  SubjectId,
  SummonedAlly,
  SummonKind,
  UpgradeOption,
} from './types';
import {
  CHAOS_SURGE_WAVE_INTERVAL,
  applyChaosWaveHpScalingToEnemy,
  createMulberry32,
  rollChaosWaveHpFactor,
} from './chaos';
import { BASE_SPELLS, FUSION_RECIPES, PASSIVE_MAGICS, PASSIVE_MAGIC_LIST } from './spells';
import { CONSUMABLE_DEFS, type ActiveCosmeticLoadout } from './cosmetics';
import {
  computeSpiritOrbitPosition,
  getSpiritBehaviorSpec,
  isElementalistSpirit,
} from './spiritBehaviors';
import {
  computeUndeadFormationPosition,
  getUndeadArchetypeSpec,
  isUndeadSummonKind,
  resolveUndeadConversion,
  type UndeadConversionSource,
} from './undeadArmy';
import { gamepad, type GamepadVendor } from './gamepad';
import {
  computeResponsiveCanvasMetrics,
  getParticleQualityBudget,
} from './responsiveLayout';
import {
  CAMERA_ZOOM_DEFAULT,
  computeEffectiveBossPulseZoom,
  isEffectiveReducedMotion,
  sanitizeCameraZoom,
  type GraphicsQuality,
} from './uxSettings';
import {
  STAT_CAPS,
  applyPassiveMagics,
  applyStatSoftCapsAndLimits,
  calculateDamage,
  calculatePreCritSpellDamage,
  computeCooldown,
  computeSummonAllyDamage,
  createInitialStats,
  generateUpgradeOptions,
  getEnemyXpReward,
  getRequiredMana,
  resolveCritRoll,
} from './rules';
import {
  ALL_LOOT_ITEMS,
  BERSERKER_INSTINCT_CONFIG,
  BLACK_MARKET_SERVICES,
  BlackMarketServiceId,
  blackMarketRecycleItem,
  blackMarketUpgradeItem,
  canAcquireItem,
  CHEST_DROP_CONFIG,
  ChestSpawnDirector,
  computeCompensatoryChestReward,
  createChestOpeningId,
  enforceInventoryStackCaps,
  getBlackMarketServiceCost,
  resolveBlackMarketServiceEffect,
  rollChestPayload,
  stepBerserkerInstinct,
  toLegacyArtifact,
} from './loot';
import { CLASSES, ELEMENTALIST_CONTRACTS, SpiritContractSpec } from './subjects';
import {
  BOSS_DEFINITIONS,
  BOSS_WAVE_INTERVAL,
  DEATH_EVENT_CATALOG,
  DeathEventDefinition,
  ELITE_MODIFIER_META,
  getScheduledDeathEventForWave,
  getWaveDifficultyProfile,
  resolveBossSpawnStats,
  resolveEnemySpawnStats,
  rollEliteModifiers,
  selectBossEncounterForWave,
  WAVE_DURATION_SECONDS,
} from './waves';
import {
  getRaceSpellDamageMultiplier,
  POWER_CLASSES,
  RACE_DEFINITIONS,
  RANK_LABELS_PT,
} from './bestiary';
import {
  clampBossHpAtPhaseGate,
  evaluateBossPhaseTransition,
  getBossCombatProfile,
  getBossMaxPhases,
  getBossPhaseConfig,
  resolveBossTelegraphDuration,
  selectNextBossPattern,
} from './bossCombat';
import { sound } from './audio';
import { ParticleSystem, SpellImpactElement } from './particles';
import { EnemyAnimationController, SpriteSheetManager } from './animation';
import { SpatialHash } from './spatial';
import { ProceduralWorldManager } from './world';
import { EnemyScaleManager } from './scale';
import { PlayerSpriteManager } from './playerSprite';
import { resolveFacingDirection, SkinDirection } from './playerSkins';
import { SpriteBaker } from './spriteBaker';
import { SpellPixelRenderer } from './spellRenderer';

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  preCritDamage?: number;
  isCrit: boolean;
  pierce: number;
  life: number;
  maxLife: number;
  spellId: SpellId;
  color: string;
  glowColor: string;
  explosionRadius?: number;
  isHoming?: boolean;
  targetEnemyId?: number;
  hitEnemyIds?: Set<number>;
}

interface ActiveZone {
  spellId: SpellId;
  x: number;
  y: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  glowColor: string;
  tickTimer: number;
  pullStrength?: number;
  isMagicCircle?: boolean;
  angle?: number;
  coneAngle?: number;
  applyFreeze?: boolean;
  implodeOnEnd?: boolean;
}

interface DelayedDetonation {
  x: number;
  y: number;
  radius: number;
  damage: number;
  timer: number;
  color: string;
  spellId?: SpellId;
  isEnemyHazard?: boolean;
}

interface LightningStrike {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: string;
  segments: { x: number; y: number }[];
}

interface SpiritShockwave {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  glowColor: string;
  kind: 'seismic' | 'solar' | 'divine' | 'summon';
}

interface SpiritPillar {
  x: number;
  y: number;
  radius: number;
  damage: number;
  timer: number;
  maxTimer: number;
  detonated: boolean;
  color: string;
  glowColor: string;
  variant: 'fire' | 'stone' | 'divine';
  isCrit: boolean;
  applySlow: boolean;
  applyBurn: boolean;
}

export interface HudSnapshot {
  stats: PlayerStats;
  time: number;
  kills: number;
  level: number;
  mana: number;
  reqMana: number;
  wave: number;
  waveRemaining: number;
  abyssalShards: number;
  berserker: BerserkerInstinctState;
  activeBoss: ActiveBossHudInfo | null;
  deathEvent: DeathEventHudInfo | null;
  classResource: ClassResourceHudInfo;
  isGamepad: boolean;
  gamepadVendor?: GamepadVendor;
  inventoryCount: number;
  collectionsVersion: number;
  sandboxTainted?: boolean;
  marketServiceUses?: Record<BlackMarketServiceId, number>;
  arenaId: InfiniteArenaId;
  gameSpeed: GameSpeed;
  chaos: ChaosHudState;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  // Running State
  public gameState: GameState = 'title';
  private gameSpeed: GameSpeed = 1;
  private animFrameId: number | null = null;
  private lastTime: number = 0;
  private cameraShake: number = 0;
  private bossCameraPulseTimer: number = 0;
  private bossCameraPulsePeakZoom: number = 1.44;
  private eclipseIntroShown: boolean = false;
  private eclipsePhase2Shown: boolean = false;
  private eclipseDefeatedTriggered: boolean = false;

  // Character Configuration
  public selectedSubject: SubjectId = 'human';
  public selectedClass: ClassId = 'wizard';
  public selectedArenaId: InfiniteArenaId = 'basalt_ruins';
  public startingBonusShards: number = 0;

  // Player
  public player = {
    x: 0,
    y: 0,
    radius: 13,
    vx: 0,
    vy: 0,
    facingAngle: 0,
    level: 1,
    mana: 0,
    requiredMana: 15,
  };
  public stats: PlayerStats;
  public activeSpells: ActiveSpell[] = [];
  public activePassives: ActivePassiveMagic[] = [];
  public fusedSpells: SpellId[] = [];
  public artifacts: Artifact[] = [];

  // Stage 1: Chest-Only Inventory, Abyssal Shards & Reworked Berserker's Instinct
  public inventory: InventoryItem[] = [];
  public abyssalShards: number = 0;
  public chestsOpened: number = 0;
  public divineChestsOpened: number = 0;
  public berserkerState: BerserkerInstinctState = {
    owned: false,
    armed: true,
    activeTimer: 0,
    cooldownTimer: 0,
  };
  private runStatBoons = {
    attackAmplify: 0,
    moveSpeed: 0,
    cooldownReduction: 0,
    sizeMultiplier: 0,
    critRate: 0,
    critDamage: 0,
    itemPickupRangeMult: 1,
    manaGainMultiplier: 0,
    maxHp: 0,
    hpRegen: 0,
  };
  private consumableBoons = {
    maxHpMult: 1,
    itemPickupRangeMult: 1,
    attackAmplify: 0,
    cooldownReduction: 0,
    armor: 0,
    maxShield: 0,
    moveSpeedMult: 1,
    evasionRate: 0,
  };
  public activeCosmetics: ActiveCosmeticLoadout = {};
  public activeConsumablesUsed: string[] = [];
  public currentMatchId: string | null = null;
  private portalBurstTimer: number = 0;
  private spawnBurstTimer: number = 0;

  // Stage 2 & 3: Wave, Boss & Death Event State
  public currentWave: number = 1;
  private waveTimer: number = WAVE_DURATION_SECONDS;
  public bossesSlain: number = 0;
  public deathWavesSurvived: number = 0;
  private activeDeathEvent: DeathEventDefinition | null = null;
  private deathEventTimer: number = 0;
  private deathEventHazardTimer: number = 0;

  // Stage 5: Class Resources, Active Skills, Summons & Evolution
  public activeSkillCooldown: number = 0;
  public activeSkillMaxCooldown: number = 10;
  public contractedSpiritIds: string[] = [];
  public summonedAllies: SummonedAlly[] = [];
  private nextSummonId: number = 1;
  private chronostasisTimer: number = 0;
  private demigodEmpowerTimer: number = 0;
  private skyWindBuffTimer: number = 0;
  private chronomancerRewindCooldown: number = 0;
  private turretAutoDeployTimer: number = 8;
  private summonSurgeTimer: number = 0;
  private turretOverclockTimer: number = 0;
  private hasEvolvedToGod: boolean = false;
  public isAdminAuthorizedForGod: boolean = false;
  public adminInvulnerable: boolean = false;
  public adminOneHitKill: boolean = false;
  public isSandboxTainted: boolean = false;
  private chaosSeed: number = 1;
  private chaosRng: () => number = createMulberry32(1);
  private chaosEnemyHpMultiplier: number = 1;
  private chaosLastRolledFactor: number = 1;
  private chaosSurgeStage: number = 0;
  private arenaHazardTimer: number = 0;

  // World & Camera
  private camX: number = 0;
  private camY: number = 0;
  private baseCameraZoom: number = CAMERA_ZOOM_DEFAULT;
  public cameraZoom: number = CAMERA_ZOOM_DEFAULT;
  public runTime: number = 0;
  public kills: number = 0;
  public totalDamageDealt: number = 0;
  public highestSingleHit: number = 0;
  private collectionsVersion: number = 1;

  // Entities
  private enemies: Enemy[] = [];
  private visibleEnemiesBuffer: Enemy[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private playerProjectiles: Projectile[] = [];
  private activeZones: ActiveZone[] = [];
  private hazardZones: HazardZone[] = [];
  private delayedDetonations: DelayedDetonation[] = [];
  private lightningStrikes: LightningStrike[] = [];
  private spiritShockwaves: SpiritShockwave[] = [];
  private spiritPillars: SpiritPillar[] = [];
  private manaOrbs: ManaOrb[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];

  // Systems & Managers
  public particleSystem: ParticleSystem = new ParticleSystem(1600);
  public spriteSheetManager: SpriteSheetManager = new SpriteSheetManager();
  public playerSpriteManager: PlayerSpriteManager = new PlayerSpriteManager();
  private spellRenderer: SpellPixelRenderer = new SpellPixelRenderer();
  private spatialHash: SpatialHash<Enemy> = new SpatialHash<Enemy>(128);
  private worldManager: ProceduralWorldManager = new ProceduralWorldManager();
  private chestSpawnDirector: ChestSpawnDirector = new ChestSpawnDirector();
  private bossTelegraphs: BossTelegraph[] = [];
  private recentBossHistory: BossArchetype[] = [];
  private nextTelegraphId: number = 1;
  private playerSlowTimer: number = 0;
  private ambientOrbTimer: number = 0;
  private enemyAiTick: number = 0;
  private lastCritSoundTime: number = 0;
  private playerAnimFrame: number = 0;
  private playerAnimTimer: number = 0;
  private playerFacingDir: SkinDirection = 'd';
  private killHealProgress: number = 0;
  private abyssalPactTimer: number = 0;
  private satelliteHitCooldowns: Map<number, number> = new Map();
  public marketServiceUsesThisWave: Record<BlackMarketServiceId, number> = {
    heal_potion: 0,
    shield_temper: 0,
    abyssal_pact: 0,
    purify_elixir: 0,
  };

  // Dark Fantasy Visual Assets & Settings
  private groundPattern: CanvasPattern | null = null;
  private pixelMoon: HTMLCanvasElement;
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private bloodVignetteCanvas: HTMLCanvasElement | null = null;
  private goldAuraCanvas: HTMLCanvasElement;
  private crimsonAuraCanvas: HTMLCanvasElement;
  public showDamageNumbers: boolean = true;
  public screenShakeEnabled: boolean = true;
  public virtualJoystickEnabled: boolean = true;
  public externalTouchEnabled: boolean = false;
  public pauseBackgroundRender: boolean = false;
  private needsStaticRender: boolean = true;
  private viewW: number = 1280;
  private viewH: number = 720;
  private canvasDpr: number = 1;
  private graphicsQuality: GraphicsQuality = 'high';
  public reducedMotion: boolean = false;
  private resizeObserver: ResizeObserver | null = null;
  private externalTouchMove = { active: false, vx: 0, vy: 0 };

  // Live Title Demo Scene State
  private demoTime: number = 0;
  private demoOrbAngle: number = 0;
  private demoEnemies: {
    x: number;
    y: number;
    type: Enemy['type'];
    tier: EnemyTier;
    frame: number;
    frameTimer: number;
    hitFlash: number;
    hp: number;
    maxHp: number;
    flipX: boolean;
  }[] = [];

  // Spawning & timers
  private nextEnemyId: number = 1;
  private nextOrbId: number = 1;
  private nextTextId: number = 1;
  private nextHazardId: number = 1;
  private spawnTimer: number = 0;
  private eliteTimer: number = 42;
  private surroundTimer: number = 28;
  private uiUpdateTimer: number = 0;
  private playerInvulnTimer: number = 0;
  private shieldRegenCooldown: number = 0;

  // Controls
  public isGamepadConnected: boolean = false;
  public gamepadVendor: GamepadVendor = 'generic';
  private keysHeld = new Set<string>();
  public virtualJoystick = {
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
    vx: 0,
    vy: 0,
  };

  // Callbacks to UI
  private onHudUpdate?: (snapshot: HudSnapshot) => void;
  private onLevelUpTrigger?: (level: number, options: UpgradeOption[]) => void;
  private onOpenChestTrigger?: (payload: ChestOpenPayload) => void;
  private onGameOverTrigger?: (summary: RunSummary) => void;
  private onAchievementMetric?: (
    updates: Partial<Record<import('./achievements').AchievementMetric, { add?: number; max?: number }>>
  ) => void;
  public onOpenGrimoireTrigger?: () => void;
  public onOpenMarketTrigger?: () => void;
  public onOpenSpiritContractsTrigger?: () => void;
  public onPauseTrigger?: () => void;
  private onBossDialogueTrigger?: (
    lines: { speaker: string; text: string }[],
    onComplete?: () => void
  ) => void;
  private onEclipseCutsceneTrigger?: (onComplete: () => void) => void;
  private onHudNotice?: (message: string, ok?: boolean) => void;
  private claimedChestOpeningIds = new Set<string>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Could not get 2D context');
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.stats = createInitialStats(this.selectedSubject, this.selectedClass);

    const floorTile = SpriteBaker.createBasaltFloorTile();
    this.groundPattern = this.ctx.createPattern(floorTile, 'repeat');
    this.pixelMoon = SpriteBaker.createPixelBloodMoon();
    this.goldAuraCanvas = this.createAuraCanvas('rgba(243, 208, 120, 0.14)');
    this.crimsonAuraCanvas = this.createAuraCanvas('rgba(196, 60, 53, 0.24)');

    this.handleResize();
    this.setupInputs();
    this.initTitleDemo();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    document.addEventListener('fullscreenchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas.parentElement || this.canvas);
    }

    this.camX = -this.viewW / 2;
    this.camY = -this.viewH / 2;

    this.lastTime = performance.now();
    this.animFrameId = requestAnimationFrame(this.gameLoop);
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    if (this.graphicsQuality === quality) return;
    this.graphicsQuality = quality;
    this.particleSystem.setQualityBudget(getParticleQualityBudget(quality));
    this.handleResize();
  }

  public setReducedMotion(enabled: boolean) {
    this.reducedMotion = isEffectiveReducedMotion(enabled);
  }

  public setGamepadTuning(deadzone: number, stickSensitivity: number) {
    gamepad.setTuning(deadzone, stickSensitivity);
  }

  public setExternalTouchMove(active: boolean, vx: number, vy: number) {
    this.externalTouchMove.active = active;
    this.externalTouchMove.vx = Number.isFinite(vx) ? vx : 0;
    this.externalTouchMove.vy = Number.isFinite(vy) ? vy : 0;
  }

  public setPreviewConfig(subjectId: SubjectId, classId: ClassId) {
    this.selectedSubject = subjectId;
    this.selectedClass = classId;
  }

  public getGameSpeed(): GameSpeed {
    return this.gameSpeed;
  }

  public setGameSpeed(speed: GameSpeed) {
    // Strictly locked while a match is running or paused
    if (this.gameState === 'playing' || this.gameState === 'paused') return;
    if (speed === 1 || speed === 2 || speed === 3) {
      this.gameSpeed = speed;
    }
  }

  public setArena(arenaId: InfiniteArenaId) {
    this.selectedArenaId = arenaId;
    const arena = INFINITE_ARENAS[arenaId] || INFINITE_ARENAS.basalt_ruins;
    const style = arena.floorStyle || arenaId;
    const tile =
      style === 'basalt_ruins'
        ? SpriteBaker.createBasaltFloorTile()
        : SpriteBaker.createThemedFloorTile(arena.floorPalette, style);
    this.groundPattern = this.ctx.createPattern(tile, 'repeat');
    this.needsStaticRender = true;
    sound.setAmbientBiome(arenaId);
  }

  private initTitleDemo() {
    this.demoEnemies = [];
    const presets: { type: Enemy['type']; tier: EnemyTier }[] = [
      { type: 'crawler', tier: 'normal' },
      { type: 'stalker', tier: 'normal' },
      { type: 'bulwark', tier: 'normal' },
      { type: 'spitter', tier: 'normal' },
      { type: 'plague_carrier', tier: 'normal' },
      { type: 'elite', tier: 'elite' },
      { type: 'goliath', tier: 'miniboss' },
    ];
    for (let i = 0; i < presets.length; i++) {
      const a = (i / presets.length) * Math.PI * 2;
      const dist = 220 + (i % 3) * 70;
      const p = presets[i];
      this.demoEnemies.push({
        x: Math.cos(a) * dist,
        y: Math.sin(a) * dist,
        type: p.type,
        tier: p.tier,
        frame: i % 4,
        frameTimer: i * 0.08,
        hitFlash: 0,
        hp: 100,
        maxHp: 100,
        flipX: Math.cos(a) > 0,
      });
    }
  }

  public setCallbacks(callbacks: {
    onHudUpdate?: (snapshot: HudSnapshot) => void;
    onLevelUpTrigger?: (level: number, options: UpgradeOption[]) => void;
    onOpenChestTrigger?: (payload: ChestOpenPayload) => void;
    onGameOverTrigger?: (summary: RunSummary) => void;
    onAchievementMetric?: (
      updates: Partial<Record<import('./achievements').AchievementMetric, { add?: number; max?: number }>>
    ) => void;
    onOpenGrimoireTrigger?: () => void;
    onOpenMarketTrigger?: () => void;
    onOpenSpiritContractsTrigger?: () => void;
    onPauseTrigger?: () => void;
    onBossDialogueTrigger?: (
      lines: { speaker: string; text: string }[],
      onComplete?: () => void
    ) => void;
    onEclipseCutsceneTrigger?: (onComplete: () => void) => void;
    onHudNotice?: (message: string, ok?: boolean) => void;
  }) {
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onLevelUpTrigger = callbacks.onLevelUpTrigger;
    this.onOpenChestTrigger = callbacks.onOpenChestTrigger;
    this.onGameOverTrigger = callbacks.onGameOverTrigger;
    this.onAchievementMetric = callbacks.onAchievementMetric;
    this.onOpenGrimoireTrigger = callbacks.onOpenGrimoireTrigger;
    this.onOpenMarketTrigger = callbacks.onOpenMarketTrigger;
    this.onOpenSpiritContractsTrigger = callbacks.onOpenSpiritContractsTrigger;
    this.onPauseTrigger = callbacks.onPauseTrigger;
    this.onBossDialogueTrigger = callbacks.onBossDialogueTrigger;
    this.onEclipseCutsceneTrigger = callbacks.onEclipseCutsceneTrigger;
    this.onHudNotice = callbacks.onHudNotice;
  }

  private emitAchievementMetric(
    updates: Partial<Record<import('./achievements').AchievementMetric, { add?: number; max?: number }>>
  ) {
    if (this.isSandboxTainted) return;
    this.onAchievementMetric?.(updates);
  }

  public revokeAdminAccess(allowedRaces: SubjectId[], allowedClasses: ClassId[]) {
    this.isAdminAuthorizedForGod = false;
    this.adminInvulnerable = false;
    this.adminOneHitKill = false;

    const wasGodClass = this.selectedClass === 'god_of_guardians' || this.hasEvolvedToGod;
    let changed = false;
    if (!allowedRaces.includes(this.selectedSubject)) {
      this.selectedSubject = 'human';
      changed = true;
    }
    if (this.selectedClass === 'god_of_guardians' || !allowedClasses.includes(this.selectedClass)) {
      this.selectedClass = allowedClasses.includes('wizard')
        ? 'wizard'
        : allowedClasses[0] || 'wizard';
      this.hasEvolvedToGod = false;
      this.summonedAllies = this.summonedAllies.filter((a) => a.kind !== 'guardian_sentinel');
      changed = true;
    }

    if (changed) {
      this.collectionsVersion += 1;
      if (this.gameState === 'playing' || this.gameState === 'paused') {
        if (wasGodClass) {
          this.isSandboxTainted = true;
        }
        this.recomputePlayerStats();
        this.stats.hp = Math.min(this.stats.hp, this.stats.maxHp);
        this.stats.shield = Math.min(this.stats.shield, this.stats.maxShield);
      } else {
        this.stats = createInitialStats(this.selectedSubject, this.selectedClass);
      }
      this.needsStaticRender = true;
    }
    this.emitHudSnapshot();
  }

  public setCameraZoom(zoom: number): void {
    const clean = sanitizeCameraZoom(zoom, CAMERA_ZOOM_DEFAULT);
    this.baseCameraZoom = clean;
    if (this.bossCameraPulseTimer <= 0) {
      this.cameraZoom = clean;
    }
    this.needsStaticRender = true;
  }

  public getCameraZoom(): number {
    return this.baseCameraZoom;
  }

  private createAuraCanvas(innerColor: string): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 400;
    const gctx = c.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(200, 200, 10, 200, 200, 200);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 400, 400);
    }
    return c;
  }

  private rebuildVignetteCache(w: number, h: number) {
    const vigCanvas = document.createElement('canvas');
    vigCanvas.width = w;
    vigCanvas.height = h;
    const vctx = vigCanvas.getContext('2d');
    if (vctx) {
      const vig = vctx.createRadialGradient(w / 2, h / 2, w * 0.42, w / 2, h / 2, w * 0.85);
      vig.addColorStop(0, 'transparent');
      vig.addColorStop(1, 'rgba(13, 10, 8, 0.55)');
      vctx.fillStyle = vig;
      vctx.fillRect(0, 0, w, h);
    }
    this.vignetteCanvas = vigCanvas;

    const bloodCanvas = document.createElement('canvas');
    bloodCanvas.width = w;
    bloodCanvas.height = h;
    const bctx = bloodCanvas.getContext('2d');
    if (bctx) {
      const bloodVig = bctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.72);
      bloodVig.addColorStop(0, 'transparent');
      bloodVig.addColorStop(1, 'rgba(143, 38, 34, 0.48)');
      bctx.fillStyle = bloodVig;
      bctx.fillRect(0, 0, w, h);
    }
    this.bloodVignetteCanvas = bloodCanvas;
  }

  private handleResize = () => {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : null;
    const rawW =
      (rect && rect.width > 16 ? rect.width : 0) ||
      window.visualViewport?.width ||
      window.innerWidth ||
      document.documentElement.clientWidth ||
      1280;
    const rawH =
      (rect && rect.height > 16 ? rect.height : 0) ||
      window.visualViewport?.height ||
      window.innerHeight ||
      document.documentElement.clientHeight ||
      720;
    const metrics = computeResponsiveCanvasMetrics(
      rawW,
      rawH,
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      this.graphicsQuality
    );
    this.viewW = metrics.cssWidth;
    this.viewH = metrics.cssHeight;
    this.canvasDpr = metrics.dpr;
    if (
      this.canvas.width !== metrics.backingWidth ||
      this.canvas.height !== metrics.backingHeight
    ) {
      this.canvas.width = metrics.backingWidth;
      this.canvas.height = metrics.backingHeight;
    }
    this.ctx.setTransform(this.canvasDpr, 0, 0, this.canvasDpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.rebuildVignetteCache(this.viewW, this.viewH);
    this.needsStaticRender = true;
  };

  private boundInputKeyDown?: (e: KeyboardEvent) => void;
  private boundInputKeyUp?: (e: KeyboardEvent) => void;
  private boundWindowBlur?: () => void;
  private boundPointerDown?: (e: PointerEvent) => void;
  private boundPointerMove?: (e: PointerEvent) => void;
  private boundPointerUp?: (e: PointerEvent) => void;

  private setupInputs() {
    this.boundInputKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      this.keysHeld.add(e.code);
      if (e.code === 'KeyM') {
        sound.toggleMute();
      } else if (this.gameState === 'playing' && (e.code === 'Space' || e.code === 'KeyQ')) {
        e.preventDefault();
        this.triggerActiveSkill();
      } else if (this.gameState === 'playing' && e.code === 'KeyK' && this.onOpenMarketTrigger) {
        e.preventDefault();
        this.onOpenMarketTrigger();
      } else if (this.gameState === 'playing' && e.code === 'KeyB' && this.onOpenGrimoireTrigger) {
        e.preventDefault();
        this.onOpenGrimoireTrigger();
      }
    };

    this.boundInputKeyUp = (e: KeyboardEvent) => {
      this.keysHeld.delete(e.code);
    };

    this.boundWindowBlur = () => {
      this.keysHeld.clear();
      this.virtualJoystick.active = false;
      this.virtualJoystick.pointerId = -1;
      this.virtualJoystick.vx = 0;
      this.virtualJoystick.vy = 0;
      this.externalTouchMove.active = false;
      this.externalTouchMove.vx = 0;
      this.externalTouchMove.vy = 0;
    };

    this.boundPointerDown = (e: PointerEvent) => {
      if (this.gameState !== 'playing' || !this.virtualJoystickEnabled) return;
      if (this.externalTouchEnabled && e.pointerType === 'touch') return;
      if (this.virtualJoystick.active) return;
      this.virtualJoystick.active = true;
      this.virtualJoystick.pointerId = e.pointerId;
      this.virtualJoystick.startX = e.clientX;
      this.virtualJoystick.startY = e.clientY;
      this.virtualJoystick.currentX = e.clientX;
      this.virtualJoystick.currentY = e.clientY;
      this.virtualJoystick.vx = 0;
      this.virtualJoystick.vy = 0;
    };

    this.boundPointerMove = (e: PointerEvent) => {
      if (!this.virtualJoystick.active || (this.virtualJoystick.pointerId !== -1 && e.pointerId !== this.virtualJoystick.pointerId)) return;
      this.virtualJoystick.currentX = e.clientX;
      this.virtualJoystick.currentY = e.clientY;
      const dx = e.clientX - this.virtualJoystick.startX;
      const dy = e.clientY - this.virtualJoystick.startY;
      const dist = Math.hypot(dx, dy);
      const maxDist = 60;
      if (dist > 0) {
        const factor = Math.min(1, dist / maxDist);
        this.virtualJoystick.vx = (dx / dist) * factor;
        this.virtualJoystick.vy = (dy / dist) * factor;
      } else {
        this.virtualJoystick.vx = 0;
        this.virtualJoystick.vy = 0;
      }
    };

    this.boundPointerUp = (e: PointerEvent) => {
      if (this.virtualJoystick.pointerId === -1 || e.pointerId === this.virtualJoystick.pointerId) {
        this.virtualJoystick.active = false;
        this.virtualJoystick.pointerId = -1;
        this.virtualJoystick.vx = 0;
        this.virtualJoystick.vy = 0;
      }
    };

    window.addEventListener('keydown', this.boundInputKeyDown);
    window.addEventListener('keyup', this.boundInputKeyUp);
    window.addEventListener('blur', this.boundWindowBlur);
    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerUp);
  }

  public startNewGame(
    subjectId: SubjectId = this.selectedSubject,
    classId: ClassId = this.selectedClass,
    bonusShards: number = this.startingBonusShards,
    options?: { usedAdminBypass?: boolean; gameSpeed?: GameSpeed }
  ) {
    this.handleResize();
    if (options?.gameSpeed === 1 || options?.gameSpeed === 2 || options?.gameSpeed === 3) {
      this.gameSpeed = options.gameSpeed;
    }
    this.selectedSubject = subjectId;
    // Block selecting god_of_guardians directly unless verified admin
    if (classId === 'god_of_guardians' && !this.isAdminAuthorizedForGod) {
      classId = 'wizard';
    }
    this.selectedClass = classId;
    this.startingBonusShards = bonusShards;
    this.hasEvolvedToGod = classId === 'god_of_guardians';
    this.adminInvulnerable = false;
    this.adminOneHitKill = false;
    this.isSandboxTainted =
      Boolean(options?.usedAdminBypass) || classId === 'god_of_guardians';

    this.inventory = [];
    this.artifacts = [];
    this.activePassives = [];
    this.claimedChestOpeningIds.clear();
    this.runStatBoons = {
      attackAmplify: 0,
      moveSpeed: 0,
      cooldownReduction: 0,
      sizeMultiplier: 0,
      critRate: 0,
      critDamage: 0,
      itemPickupRangeMult: 1,
      manaGainMultiplier: 0,
      maxHp: 0,
      hpRegen: 0,
    };
    this.consumableBoons = {
      maxHpMult: 1,
      itemPickupRangeMult: 1,
      attackAmplify: 0,
      cooldownReduction: 0,
      armor: 0,
      maxShield: 0,
      moveSpeedMult: 1,
      evasionRate: 0,
    };
    this.activeConsumablesUsed = [];
    this.portalBurstTimer = this.activeCosmetics.portal ? 1.8 : 0;
    this.spawnBurstTimer = this.activeCosmetics.spawnFx ? 2.1 : 0;
    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    this.stats = createInitialStats(subjectId, classId, {
      doubleBaseContributions: Boolean(arena.doubleBaseStats),
    });
    this.chaosSeed = Math.floor(Math.random() * 0x7fffffff) || 1337;
    this.chaosRng = createMulberry32(this.chaosSeed);
    this.chaosEnemyHpMultiplier = 1;
    this.chaosLastRolledFactor = 1;
    this.chaosSurgeStage = 0;
    this.arenaHazardTimer = arena.hazardInterval > 0 ? arena.hazardInterval : 0;

    this.player = {
      x: 0,
      y: 0,
      radius: 13,
      vx: 0,
      vy: 0,
      facingAngle: 0,
      level: 1,
      mana: 0,
      requiredMana: getRequiredMana(1),
    };

    this.runTime = 0;
    this.kills = 0;
    this.totalDamageDealt = 0;
    this.highestSingleHit = 0;
    this.collectionsVersion += 1;
    this.chestsOpened = 0;
    this.divineChestsOpened = 0;
    this.bossesSlain = 0;
    this.deathWavesSurvived = 0;
    this.abyssalShards = Math.max(0, bonusShards);

    this.berserkerState = {
      owned: false,
      armed: true,
      activeTimer: 0,
      cooldownTimer: 0,
    };

    this.currentWave = 1;
    this.waveTimer = WAVE_DURATION_SECONDS;
    this.activeDeathEvent = null;
    this.deathEventTimer = 0;
    this.deathEventHazardTimer = 0;
    this.spawnTimer = 0.2;
    this.eliteTimer = 42;
    this.surroundTimer = 28;
    this.uiUpdateTimer = 0;
    this.playerInvulnTimer = 3.0;
    this.adminInvulnerable = false;
    this.adminOneHitKill = false;
    this.shieldRegenCooldown = 0;
    this.killHealProgress = 0;
    this.abyssalPactTimer = 0;
    this.satelliteHitCooldowns.clear();
    this.marketServiceUsesThisWave = {
      heal_potion: 0,
      shield_temper: 0,
      abyssal_pact: 0,
      purify_elixir: 0,
    };

    // Class active & summon resets
    const classDef = CLASSES[classId];
    this.activeSkillMaxCooldown = classDef?.activeSkill?.cooldown || 10;
    this.activeSkillCooldown = 0;
    this.contractedSpiritIds = [];
    this.summonedAllies = [];
    this.chronostasisTimer = 0;
    this.demigodEmpowerTimer = 0;
    this.skyWindBuffTimer = 0;
    this.chronomancerRewindCooldown = 0;
    this.turretAutoDeployTimer = 5;
    this.summonSurgeTimer = 0;
    this.turretOverclockTimer = 0;

    this.particleSystem.clear();
    if (this.activeCosmetics.spawnFx) {
      this.particleSystem.emitSpawnFx(0, 0, this.activeCosmetics.spawnFx);
    }
    this.worldManager.clear();
    this.chestSpawnDirector.reset();
    this.spatialHash.clear();
    this.bossTelegraphs = [];
    this.recentBossHistory = [];
    this.bossCameraPulseTimer = 0;
    this.bossCameraPulsePeakZoom = computeEffectiveBossPulseZoom(this.baseCameraZoom, 1.44);
    this.cameraZoom = this.baseCameraZoom;
    this.eclipseIntroShown = false;
    this.eclipsePhase2Shown = false;
    this.eclipseDefeatedTriggered = false;
    this.playerSlowTimer = 0;
    this.playerAnimFrame = 0;
    this.playerAnimTimer = 0;
    this.playerFacingDir = 'd';
    this.ambientOrbTimer = 0;
    this.enemies = [];
    this.enemyProjectiles = [];
    this.playerProjectiles = [];
    this.activeZones = [];
    this.hazardZones = [];
    this.delayedDetonations = [];
    this.lightningStrikes = [];
    this.spiritShockwaves = [];
    this.spiritPillars = [];
    this.manaOrbs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.fusedSpells = [];

    this.camX = this.player.x - this.viewW / 2;
    this.camY = this.player.y - this.viewH / 2;

    const startSpellId = classDef ? classDef.startingSpell : 'energy_bolt';
    this.activeSpells = [
      { id: startSpellId, level: 1, lastCastTime: 0, cooldownTimer: 0.1, totalDamageDealt: 0 },
    ];

    if (subjectId === 'scholar') {
      const secondSpell: SpellId = startSpellId === 'fireball' ? 'energy_bolt' : 'fireball';
      this.activeSpells.push({ id: secondSpell, level: 1, lastCastTime: 0, cooldownTimer: 0.3, totalDamageDealt: 0 });
    }

    // Class initial summons
    if (classId === 'elementalist') {
      this.grantSpiritContract('fire_spirit_common', true);
    } else if (classId === 'summoner') {
      this.spawnSummonAlly('wisp_familiar', this.player.x - 42, this.player.y, -1);
      this.spawnSummonAlly('wisp_familiar', this.player.x + 42, this.player.y, -1);
    } else if (classId === 'lich') {
      this.spawnSummonAlly('skeleton_warrior', this.player.x - 36, this.player.y, 36);
      this.spawnSummonAlly('skeleton_warrior', this.player.x + 36, this.player.y, 36);
    } else if (classId === 'artificer') {
      this.spawnSummonAlly('arcane_turret', this.player.x + 40, this.player.y, 22);
    } else if (classId === 'god_of_guardians') {
      this.spawnSummonAlly('guardian_sentinel', this.player.x + 50, this.player.y, -1);
    }

    this.gameState = 'playing';
    document.body.dataset.state = 'playing';
    sound.startAmbient(this.selectedArenaId);

    // Initial wave 1 horde around player
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const dist = 360 + Math.random() * 80;
      this.spawnEnemyAt(Math.cos(angle) * dist, Math.sin(angle) * dist, 'crawler');
    }

    // Place 1 starter exploration Common Chest slightly off-screen to showcase directional indicator cleanly!
    const chestAngle = Math.PI * 0.25;
    this.spawnChest(Math.cos(chestAngle) * 520, Math.sin(chestAngle) * 520, 'common');

    this.lastTime = performance.now();
    if (!this.animFrameId) {
      this.animFrameId = requestAnimationFrame(this.gameLoop);
    }
    this.emitHudSnapshot();
  }

  public setActiveCosmetics(loadout: ActiveCosmeticLoadout): void {
    this.activeCosmetics = loadout || {};
    this.needsStaticRender = true;
  }

  public applyConsumableEffect(itemId: string): { ok: boolean; label: string } {
    const def = CONSUMABLE_DEFS[itemId];
    if (!def) {
      return { ok: false, label: 'Consumível desconhecido.' };
    }
    if (this.activeConsumablesUsed.includes(itemId)) {
      return { ok: false, label: `${def.namePt} já está ativo nesta partida.` };
    }

    switch (itemId) {
      case 'cons_crimson_elixir':
        this.consumableBoons.maxHpMult *= 1.25;
        this.recomputePlayerStats();
        this.stats.hp = this.stats.maxHp;
        break;
      case 'cons_magnet_scroll':
        this.consumableBoons.itemPickupRangeMult *= 1.6;
        this.recomputePlayerStats();
        break;
      case 'cons_arcane_surge':
        this.consumableBoons.attackAmplify += 0.18;
        this.consumableBoons.cooldownReduction += 0.10;
        this.recomputePlayerStats();
        break;
      case 'cons_aegis_talisman':
        this.consumableBoons.maxShield += 80;
        this.consumableBoons.armor += 8;
        this.recomputePlayerStats();
        this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + 80);
        break;
      case 'cons_swift_feather':
        this.consumableBoons.moveSpeedMult *= 1.16;
        this.consumableBoons.evasionRate += 0.08;
        this.recomputePlayerStats();
        break;
      case 'cons_shard_elixir':
        // Verified server-side via audit_logs when claiming match reward
        break;
      default:
        return { ok: false, label: 'Efeito indisponível.' };
    }

    this.activeConsumablesUsed.push(itemId);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      this.particleSystem.emit(
        this.player.x + Math.cos(a) * 18,
        this.player.y + Math.sin(a) * 18,
        Math.cos(a) * 58,
        Math.sin(a) * 58,
        4,
        def.accentColor,
        0.55,
        'spark'
      );
    }
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 34,
      text: `${def.namePt}!`,
      type: 'alert',
      color: def.accentColor,
      alpha: 1,
      vy: -36,
      life: 1.5,
    });
    sound.playPowerup();
    this.needsStaticRender = true;
    this.emitHudSnapshot();
    return { ok: true, label: def.shortEffectPt };
  }

  public recomputePlayerStats() {
    const prevMaxHp = this.stats.maxHp || 100;
    const prevHp = this.stats.hp;
    const prevShield = this.stats.shield;

    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    const next = createInitialStats(this.selectedSubject, this.selectedClass, {
      doubleBaseContributions: Boolean(arena.doubleBaseStats),
    });

    // Level-up Magic Survival Passive Magics
    applyPassiveMagics(next, this.activePassives);

    // Level-up stat boons
    next.attackAmplify += this.runStatBoons.attackAmplify;
    next.moveSpeed += this.runStatBoons.moveSpeed;
    next.cooldownReduction = Math.min(STAT_CAPS.maxCooldownReduction, next.cooldownReduction + this.runStatBoons.cooldownReduction);
    next.sizeMultiplier += this.runStatBoons.sizeMultiplier;
    next.critRate = Math.min(STAT_CAPS.maxCritRate, next.critRate + this.runStatBoons.critRate);
    next.critDamage += this.runStatBoons.critDamage;
    next.itemPickupRange = Math.round(next.itemPickupRange * this.runStatBoons.itemPickupRangeMult);
    next.manaGainMultiplier += this.runStatBoons.manaGainMultiplier;
    next.maxHp += this.runStatBoons.maxHp;
    next.hpRegen += this.runStatBoons.hpRegen;

    // Active Neon consumable run buffs (persisted across recomputePlayerStats)
    next.maxHp = Math.round(next.maxHp * this.consumableBoons.maxHpMult);
    next.itemPickupRange = Math.round(next.itemPickupRange * this.consumableBoons.itemPickupRangeMult);
    next.attackAmplify += this.consumableBoons.attackAmplify;
    next.cooldownReduction = Math.min(
      STAT_CAPS.maxCooldownReduction,
      next.cooldownReduction + this.consumableBoons.cooldownReduction
    );
    next.maxShield += this.consumableBoons.maxShield;
    next.armor += this.consumableBoons.armor;
    next.moveSpeed = Math.round(next.moveSpeed * this.consumableBoons.moveSpeedMult);
    next.evasionRate = Math.min(0.5, next.evasionRate + this.consumableBoons.evasionRate);

    // Enforce per-item stack limits internally as well as in chests/UI
    this.inventory = enforceInventoryStackCaps(this.inventory);

    // Demigod wave survival scaling (+3% Attack Amplify per wave beyond wave 1, capped at +60%)
    if (this.selectedClass === 'demigod' && this.currentWave > 1) {
      next.attackAmplify += Math.min(0.60, (this.currentWave - 1) * 0.03);
    }

    // Chest-only inventory items
    let hasBerserker = false;
    for (const invItem of this.inventory) {
      if (invItem.origin !== 'chest') continue;
      if (invItem.id === 'berserkers_instinct') hasBerserker = true;
      const def = ALL_LOOT_ITEMS[invItem.id];
      if (def) {
        def.apply(next, invItem.level);
      }
    }
    this.berserkerState.owned = hasBerserker;

    // Apply structural diminishing returns & hard stat caps
    const capped = applyStatSoftCapsAndLimits(next);

    // Preserve proportional/added HP and shield cleanly
    const hpDiff = Math.max(0, capped.maxHp - prevMaxHp);
    capped.hp = Math.min(capped.maxHp, Math.max(1, prevHp + hpDiff));
    capped.shield = Math.min(capped.maxShield, prevShield + Math.max(0, capped.maxShield - this.stats.maxShield));

    this.stats = capped;
    this.artifacts = this.inventory
      .map((item) => {
        const def = ALL_LOOT_ITEMS[item.id];
        return def ? toLegacyArtifact(def) : null;
      })
      .filter((a): a is Artifact => a !== null);

    const classDef = CLASSES[this.selectedClass];
    this.activeSkillMaxCooldown = Math.max(
      3.5,
      (classDef?.activeSkill?.cooldown || 10) * (1 - this.stats.cooldownReduction * 0.5)
    );
  }

  public resumeGame() {
    if (this.gameState === 'paused') {
      this.gameState = 'playing';
      document.body.dataset.state = 'playing';
      this.lastTime = performance.now();
      sound.resumeAmbient(this.selectedArenaId);
    }
  }

  public pauseGame() {
    if (this.gameState === 'playing') {
      this.gameState = 'paused';
      this.keysHeld.clear();
      this.virtualJoystick.active = false;
      this.virtualJoystick.pointerId = -1;
      this.virtualJoystick.vx = 0;
      this.virtualJoystick.vy = 0;
      this.externalTouchMove.active = false;
      this.externalTouchMove.vx = 0;
      this.externalTouchMove.vy = 0;
      this.needsStaticRender = true;
      document.body.dataset.state = 'paused';
      sound.pauseAmbient();
    }
  }

  public applyCompensatoryChestReward(
    payload: Pick<ChestOpenPayload, 'openingId' | 'chestTier' | 'bonusShards'>,
    resume: boolean = true
  ): { applied: boolean; shards: number; healAmount: number; shieldAmount: number } {
    const openingKey = payload.openingId || createChestOpeningId(payload.chestTier);
    if (this.claimedChestOpeningIds.has(openingKey)) {
      if (resume && this.gameState === 'paused') {
        this.resumeGame();
      }
      return { applied: false, shards: 0, healAmount: 0, shieldAmount: 0 };
    }
    this.claimedChestOpeningIds.add(openingKey);

    const reward = computeCompensatoryChestReward(
      payload.chestTier,
      this.stats.maxHp,
      this.stats.maxShield,
      payload.bonusShards
    );
    this.abyssalShards += reward.shards;

    const hpBefore = this.stats.hp;
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + reward.healAmount);
    const actualHeal = Math.max(0, Math.round(this.stats.hp - hpBefore));

    let actualShield = 0;
    if (reward.shieldAmount > 0 && this.stats.maxShield > 0) {
      const shBefore = this.stats.shield;
      this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + reward.shieldAmount);
      actualShield = Math.max(0, Math.round(this.stats.shield - shBefore));
    }

    const tierLabel = CHEST_DROP_CONFIG[payload.chestTier]?.labelPt || 'Baú';
    const noticeParts = [`+${reward.shards} Fragmentos Abissais`];
    if (actualHeal > 0) {
      noticeParts.push(`+${actualHeal} HP`);
    } else {
      noticeParts.push(`HP cheio (+${reward.healAmount} cura convertida)`);
    }
    if (actualShield > 0) {
      noticeParts.push(`+${actualShield} Escudo`);
    }
    const noticeMsg = `${tierLabel} (relíquias no máximo): ${noticeParts.join(' · ')}`;

    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 36,
      text: `+${reward.shards} FRAG.${actualHeal > 0 ? ` · +${actualHeal} HP` : ''}`,
      type: 'alert',
      color: '#f3d078',
      alpha: 1,
      vy: -36,
      life: 1.8,
    });
    this.onHudNotice?.(noticeMsg, true);
    sound.playHealthPickup();

    if (resume) {
      this.gameState = 'playing';
      document.body.dataset.state = 'playing';
      this.lastTime = performance.now();
      sound.resumeAmbient(this.selectedArenaId);
    }
    this.emitHudSnapshot();
    return {
      applied: true,
      shards: reward.shards,
      healAmount: actualHeal,
      shieldAmount: actualShield,
    };
  }

  public handleChestCollection(tier: ChestTier, rng: () => number = Math.random): ChestOpenPayload {
    this.chestsOpened += 1;
    if (tier === 'divine') this.divineChestsOpened += 1;
    this.emitAchievementMetric({
      total_chests: { add: 1 },
      ...(tier === 'divine' ? { divine_chests_opened: { add: 1 } } : {}),
    });

    sound.playChestOpen(tier);
    this.triggerCameraShake(8);
    this.particleSystem.emitChestSparks(this.player.x, this.player.y);

    const payload = rollChestPayload(tier, this.inventory, this.runTime, rng);
    if (!payload.items || payload.items.length === 0 || payload.isCompensatoryFallback) {
      this.applyCompensatoryChestReward(payload, true);
      return payload;
    }

    if (this.onOpenChestTrigger) {
      this.pauseGame();
      this.onOpenChestTrigger(payload);
    } else {
      const firstEligible = payload.items.find((it) => canAcquireItem(this.inventory, it.id));
      if (firstEligible) {
        this.claimChestLoot(firstEligible, payload.bonusShards, true, payload.openingId);
      } else {
        this.applyCompensatoryChestReward(payload, true);
      }
    }
    return payload;
  }

  public claimChestLoot(
    item: InventoryItem | undefined,
    bonusShards: number,
    resume: boolean = true,
    openingId?: string
  ) {
    if (openingId && this.claimedChestOpeningIds.has(openingId)) {
      if (resume && this.gameState === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (!item || item.origin !== 'chest') {
      this.applyCompensatoryChestReward(
        { openingId, chestTier: 'common', bonusShards },
        resume
      );
      return;
    }

    if (openingId) {
      this.claimedChestOpeningIds.add(openingId);
    }

    if (canAcquireItem(this.inventory, item.id)) {
      this.inventory.push({ ...item });
      this.collectionsVersion += 1;
      this.abyssalShards += Math.max(0, bonusShards);
    } else {
      const converted = Math.max(12, item.recycleValue + 12);
      const healAmount = Math.max(1, Math.round(this.stats.maxHp * 0.2));
      this.abyssalShards += Math.max(0, bonusShards) + converted;
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + healAmount);
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: this.player.x,
        y: this.player.y - 34,
        text: `LIMITE DE STACK! +${converted} FRAG.`,
        type: 'alert',
        color: '#f3d078',
        alpha: 1,
        vy: -36,
        life: 1.5,
      });
      this.onHudNotice?.(
        `Limite de stack atingido para ${item.namePt}: convertido em +${converted} Fragmentos e +${healAmount} HP.`,
        true
      );
    }
    this.recomputePlayerStats();
    sound.playHealthPickup();
    if (resume) {
      this.gameState = 'playing';
      document.body.dataset.state = 'playing';
      this.lastTime = performance.now();
      sound.resumeAmbient(this.selectedArenaId);
    }
    this.emitHudSnapshot();
  }

  public marketRecycle(uid: string): { success: boolean; shardsGained: number; reason?: string } {
    const res = blackMarketRecycleItem(this.inventory, uid);
    if (!res.success) return { success: false, shardsGained: 0, reason: res.reason };
    this.inventory = res.inventory;
    this.collectionsVersion += 1;
    this.abyssalShards += res.shardsGained;
    this.recomputePlayerStats();
    sound.playPowerup();
    this.emitAchievementMetric({ black_market_trades: { add: 1 } });
    this.emitHudSnapshot();
    return { success: true, shardsGained: res.shardsGained };
  }

  public marketUpgrade(uid: string): { success: boolean; shardsSpent: number; reason?: string } {
    const res = blackMarketUpgradeItem(this.inventory, uid, this.abyssalShards, this.currentWave);
    if (!res.success) return { success: false, shardsSpent: 0, reason: res.reason };
    this.inventory = res.inventory;
    this.collectionsVersion += 1;
    this.abyssalShards -= res.shardsSpent;
    this.recomputePlayerStats();
    sound.playLevelUp();
    this.emitAchievementMetric({ black_market_trades: { add: 1 } });
    this.emitHudSnapshot();
    return { success: true, shardsSpent: res.shardsSpent };
  }

  public marketBuyFieldService(service: BlackMarketServiceId): { success: boolean; reason?: string } {
    const def = BLACK_MARKET_SERVICES[service];
    if (!def) return { success: false, reason: 'Serviço inválido.' };

    const used = this.marketServiceUsesThisWave[service] || 0;
    if (used >= def.maxUsesPerWave) {
      return {
        success: false,
        reason: `Limite por onda atingido (${used}/${def.maxUsesPerWave}) para ${def.namePt}.`,
      };
    }

    const cost = getBlackMarketServiceCost(service, this.currentWave, used);
    if (this.abyssalShards < cost) {
      return { success: false, reason: `Fragmentos Abissais insuficientes (${cost} necessários).` };
    }

    this.abyssalShards -= cost;
    this.marketServiceUsesThisWave[service] = used + 1;

    const applied = resolveBlackMarketServiceEffect(service, {
      hp: this.stats.hp,
      maxHp: this.stats.maxHp,
      shield: this.stats.shield,
      maxShield: this.stats.maxShield,
      abyssalPactTimer: this.abyssalPactTimer,
      activeSkillCooldown: this.activeSkillCooldown,
      playerSlowTimer: this.playerSlowTimer,
      playerInvulnTimer: this.playerInvulnTimer,
    });
    this.stats.hp = applied.hp;
    this.stats.shield = applied.shield;
    this.stats.maxShield = applied.maxShield;
    this.abyssalPactTimer = applied.abyssalPactTimer;
    this.activeSkillCooldown = applied.activeSkillCooldown;
    this.playerSlowTimer = applied.playerSlowTimer;
    this.playerInvulnTimer = applied.playerInvulnTimer;

    if (service === 'heal_potion' || service === 'purify_elixir') {
      sound.playHealthPickup();
    } else if (service === 'shield_temper') {
      sound.playPowerup();
    } else if (service === 'abyssal_pact') {
      sound.playSpecialAbility();
    }

    this.emitAchievementMetric({ black_market_trades: { add: 1 } });
    this.emitHudSnapshot();
    return { success: true };
  }

  public purchaseSpiritContract(contractId: string): { success: boolean; reason?: string } {
    if (this.selectedClass !== 'elementalist') {
      return { success: false, reason: 'Apenas o Elementalista pode firmar contratos espirituais.' };
    }
    const spec = ELEMENTALIST_CONTRACTS.find((c) => c.id === contractId);
    if (!spec) return { success: false, reason: 'Contrato inválido.' };
    if (this.contractedSpiritIds.includes(contractId)) {
      return { success: false, reason: 'Espírito já contratado.' };
    }
    if (this.player.level < spec.minLevel) {
      return { success: false, reason: `Requer Nível ${spec.minLevel}.` };
    }
    if (spec.requiresSpiritMastery && this.contractedSpiritIds.length < spec.requiresSpiritMastery) {
      return {
        success: false,
        reason: `Requer ao menos ${spec.requiresSpiritMastery} espíritos elementais contratados antes.`,
      };
    }
    if (this.abyssalShards < spec.shardCost) {
      return { success: false, reason: 'Fragmentos Abissais insuficientes.' };
    }

    this.abyssalShards -= spec.shardCost;
    this.grantSpiritContract(contractId, false);
    this.emitAchievementMetric({ spirits_contracted: { add: 1 } });
    this.emitHudSnapshot();
    return { success: true };
  }

  private grantSpiritContract(contractId: string, silent: boolean) {
    const spec = ELEMENTALIST_CONTRACTS.find((c) => c.id === contractId);
    if (!spec) return;
    if (!this.contractedSpiritIds.includes(contractId)) {
      this.contractedSpiritIds.push(contractId);
      this.collectionsVersion += 1;
    }
    this.spawnSummonAlly(spec.id as SummonKind, this.player.x + 35, this.player.y, -1, spec);
    if (!silent) {
      sound.playSpecialAbility();
      this.spawnScreenFlashBurst(spec.color);
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: this.player.x,
        y: this.player.y - 36,
        text: `CONTRATO: ${spec.namePt.toUpperCase()}!`,
        type: 'alert',
        color: spec.color,
        alpha: 1,
        vy: -38,
        life: 1.5,
      });
    }
  }

  public canEvolveToGod(): boolean {
    return (
      this.selectedClass === 'sky' &&
      !this.hasEvolvedToGod &&
      this.player.level >= 8 &&
      this.currentWave >= 5 &&
      this.isAdminAuthorizedForGod
    );
  }

  public evolveSkyToGodOfGuardians(): boolean {
    if (!this.isAdminAuthorizedForGod || this.selectedClass !== 'sky' || this.hasEvolvedToGod) {
      return false;
    }
    this.isSandboxTainted = true;
    this.selectedClass = 'god_of_guardians';
    this.hasEvolvedToGod = true;
    this.recomputePlayerStats();
    this.stats.hp = this.stats.maxHp;
    this.stats.shield = this.stats.maxShield;

    if (!this.activeSpells.some((s) => s.id === 'celestial_ray')) {
      this.activeSpells.push({
        id: 'celestial_ray',
        level: 1,
        lastCastTime: 0,
        cooldownTimer: 0.1,
        totalDamageDealt: 0,
      });
    }
    this.collectionsVersion += 1;

    this.spawnSummonAlly('guardian_sentinel', this.player.x - 50, this.player.y, -1);
    this.spawnSummonAlly('guardian_sentinel', this.player.x + 50, this.player.y, -1);
    sound.playSpecialAbility();
    this.triggerCameraShake(16);
    this.spawnScreenFlashBurst('#f3d078');
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 42,
      text: 'ASCENSÃO: DEUS DOS GUARDIÕES!',
      type: 'alert',
      color: '#fff5e4',
      alpha: 1,
      vy: -35,
      life: 2.2,
    });
    this.emitHudSnapshot();
    return true;
  }

  // --- ADMIN QA SANDBOX METHODS (STRICTLY GUARDED BY SERVER-VERIFIED isAdminAuthorizedForGod) ---
  public adminToggleInvulnerable(): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.adminInvulnerable = !this.adminInvulnerable;
    if (this.adminInvulnerable) {
      this.stats.hp = this.stats.maxHp;
    }
    this.emitHudSnapshot();
    return this.adminInvulnerable;
  }

  public adminToggleOneHitKill(): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.adminOneHitKill = !this.adminOneHitKill;
    this.emitHudSnapshot();
    return this.adminOneHitKill;
  }

  public adminFullHealAndShield(): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.stats.maxShield = Math.max(this.stats.maxShield, 120);
    this.stats.hp = this.stats.maxHp;
    this.stats.shield = this.stats.maxShield;
    this.activeSkillCooldown = 0;
    sound.playHealthPickup();
    this.emitHudSnapshot();
    return true;
  }

  public adminGrantShards(amount: number = 500): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.abyssalShards += Math.max(0, Math.floor(amount));
    sound.playPowerup();
    this.emitHudSnapshot();
    return true;
  }

  public adminForceLevelUp(levels: number = 1, openModal: boolean = true): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    const count = Math.max(1, Math.min(30, Math.floor(levels)));
    for (let i = 0; i < count; i++) {
      this.player.level += 1;
      this.player.requiredMana = getRequiredMana(this.player.level);
    }
    this.player.mana = 0;
    sound.playLevelUp();
    this.particleSystem.emitLevelUp(this.player.x, this.player.y, this.activeCosmetics.levelupFx);

    if (openModal && this.onLevelUpTrigger) {
      const options = generateUpgradeOptions(
        this.activeSpells,
        this.fusedSpells,
        this.stats,
        4,
        this.activePassives
      );
      if (options.length > 0) {
        this.pauseGame();
        this.onLevelUpTrigger(this.player.level, options);
      } else {
        this.abyssalShards += 20;
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.2));
        this.emitHudSnapshot();
      }
    } else {
      this.emitHudSnapshot();
    }
    return true;
  }

  public adminMaxAllPassives(): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    for (const def of PASSIVE_MAGIC_LIST) {
      const existing = this.activePassives.find((p) => p.id === def.id);
      if (existing) {
        existing.level = def.maxLevel;
      } else {
        this.activePassives.push({ id: def.id, level: def.maxLevel });
      }
    }
    this.recomputePlayerStats();
    this.stats.hp = this.stats.maxHp;
    this.stats.shield = this.stats.maxShield;
    sound.playFusionChime();
    this.emitHudSnapshot();
    return true;
  }

  public adminGrantOrMaxSpell(spellId: SpellId, maxOut: boolean = true): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    const def = BASE_SPELLS[spellId];
    if (!def) return false;
    const targetLevel = maxOut ? def.maxLevel : 1;
    const existing = this.activeSpells.find((s) => s.id === spellId);
    if (existing) {
      existing.level = Math.max(existing.level, targetLevel);
      existing.cooldownTimer = 0.05;
    } else {
      this.activeSpells.push({
        id: spellId,
        level: targetLevel,
        lastCastTime: 0,
        cooldownTimer: 0.05,
        totalDamageDealt: 0,
      });
    }
    sound.playLevelUp();
    this.emitHudSnapshot();
    return true;
  }

  public adminForceFusion(fusionId: SpellId): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    const recipe = FUSION_RECIPES.find((r) => r.id === fusionId);
    const def = BASE_SPELLS[fusionId];
    if (!recipe || !def) return false;

    this.activeSpells = this.activeSpells.filter(
      (s) => s.id !== recipe.primarySpell && s.id !== recipe.secondarySpell && s.id !== fusionId
    );
    this.activeSpells.push({
      id: fusionId,
      level: 1,
      lastCastTime: 0,
      cooldownTimer: 0.05,
      totalDamageDealt: 0,
    });
    if (!this.fusedSpells.includes(fusionId)) {
      this.fusedSpells.push(fusionId);
    }
    sound.playFusionChime();
    this.spawnScreenFlashBurst(def.color);
    this.emitHudSnapshot();
    return true;
  }

  public adminApplyInfusion(spellId: SpellId, infusion: SpellInfusionType): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    let spell = this.activeSpells.find((s) => s.id === spellId);
    if (!spell) {
      this.adminGrantOrMaxSpell(spellId, true);
      spell = this.activeSpells.find((s) => s.id === spellId);
    }
    if (!spell) return false;
    if (!spell.infusions) spell.infusions = [];
    if (!spell.infusions.includes(infusion)) {
      spell.infusions.push(infusion);
    }
    sound.playPowerup();
    this.emitHudSnapshot();
    return true;
  }

  public adminJumpToWave(wave: number): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    const targetWave = Math.max(1, Math.min(200, Math.floor(wave)));
    this.currentWave = targetWave;
    this.waveTimer = WAVE_DURATION_SECONDS;
    this.syncChaosWaveSurge();
    this.recomputePlayerStats();
    sound.playSpecialAbility();
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 38,
      text: `ADMIN: ONDA ${targetWave}`,
      type: 'alert',
      color: '#f3d078',
      alpha: 1,
      vy: -35,
      life: 1.5,
    });
    this.emitHudSnapshot();
    return true;
  }

  public adminSpawnBoss(primary: BossArchetype, secondary?: BossArchetype): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    if (!BOSS_DEFINITIONS[primary]) return false;
    this.activeDeathEvent = null;
    this.spawnWaveBoss(primary, 0);
    if (secondary && BOSS_DEFINITIONS[secondary]) {
      this.spawnWaveBoss(secondary, Math.PI);
    }
    this.emitHudSnapshot();
    return true;
  }

  public adminSpawnEnemyPack(tier: 'normal' | 'elite' | 'miniboss', count: number = 8): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    const profile = getWaveDifficultyProfile(this.currentWave, BOSS_WAVE_INTERVAL);
    const total = Math.max(1, Math.min(40, Math.floor(count)));
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2;
      const dist = 230 + (i % 3) * 45;
      const pool = profile.archetypePool;
      const chosen = pool[i % pool.length] || 'crawler';
      this.spawnEnemyAt(
        this.player.x + Math.cos(angle) * dist,
        this.player.y + Math.sin(angle) * dist,
        tier === 'miniboss' ? 'goliath' : chosen,
        false,
        false,
        tier
      );
    }
    this.emitHudSnapshot();
    return true;
  }

  public adminTriggerDeathEvent(eventId: string): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    const eventDef = DEATH_EVENT_CATALOG[eventId];
    if (!eventDef) return false;
    this.activeDeathEvent = eventDef;
    this.deathEventTimer = eventDef.durationSeconds;
    this.deathEventHazardTimer = 1.2;
    sound.playFusionChime();
    this.triggerCameraShake(10);
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 46,
      text: `${eventDef.namePt.toUpperCase()}!`,
      type: 'alert',
      color: eventDef.isHighLevel ? '#f3d078' : '#ef4444',
      alpha: 1,
      vy: -32,
      life: 2.2,
    });
    this.emitHudSnapshot();
    return true;
  }

  public adminClearArenaEnemies(): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.enemies = [];
    this.enemyProjectiles = [];
    this.bossTelegraphs = [];
    this.hazardZones = [];
    this.emitHudSnapshot();
    return true;
  }

  public adminSpawnChest(tier: ChestTier): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.spawnChest(this.player.x + 56, this.player.y - 24, tier);
    sound.playPowerup();
    this.emitHudSnapshot();
    return true;
  }

  public adminSpawnRune(runeType: 'magnet' | 'destruction'): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.spawnRune(this.player.x - 54, this.player.y - 24, runeType);
    sound.playPowerup();
    this.emitHudSnapshot();
    return true;
  }

  public adminTestGodAscension(): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.selectedClass = 'sky';
    this.hasEvolvedToGod = false;
    return this.evolveSkyToGodOfGuardians();
  }

  public adminSpawnAllSpirits(): boolean {
    if (!this.isAdminAuthorizedForGod) return false;
    this.isSandboxTainted = true;
    this.selectedClass = 'elementalist';
    for (const contract of ELEMENTALIST_CONTRACTS) {
      if (!this.contractedSpiritIds.includes(contract.id)) {
        this.grantSpiritContract(contract.id, true);
      }
    }
    sound.playFusionChime();
    this.emitHudSnapshot();
    return true;
  }

  public adminGetDiagnostics() {
    return {
      enemies: this.enemies.length,
      projectiles: this.playerProjectiles.length + this.enemyProjectiles.length,
      activeParticles: this.particleSystem.getActiveCount(),
      bossCount: this.enemies.filter((e) => e.tier === 'boss' && e.hp > 0 && !e.isDying).length,
      currentWave: this.currentWave,
      invulnerable: this.adminInvulnerable,
      oneHitKill: this.adminOneHitKill,
    };
  }

  private rollPreCritDamage(preCrit: number): { damage: number; isCrit: boolean } {
    const { isCrit, critMult } = resolveCritRoll(this.stats);
    return { damage: Math.max(1, Math.round(preCrit * critMult)), isCrit };
  }

  public triggerActiveSkill(): boolean {
    if (this.gameState !== 'playing' || this.activeSkillCooldown > 0) return false;
    const classDef = CLASSES[this.selectedClass];
    if (!classDef?.activeSkill) return false;

    this.activeSkillCooldown = this.activeSkillMaxCooldown;
    const preCritSkillDmg = calculatePreCritSpellDamage(135 + this.player.level * 12, this.stats, 1);
    const dmgBase = this.rollPreCritDamage(preCritSkillDmg);

    switch (this.selectedClass) {
      case 'wizard': {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * 540,
            vy: Math.sin(a) * 540,
            radius: 10 * this.stats.sizeMultiplier,
            damage: dmgBase.damage,
            isCrit: dmgBase.isCrit,
            pierce: 4,
            life: 1.4,
            maxLife: 1.4,
            spellId: 'energy_bolt',
            color: '#6b9ac4',
            glowColor: '#c8e0f5',
          });
        }
        sound.playLaser();
        break;
      }
      case 'pyromancer': {
        this.createExplosion(this.player.x, this.player.y, 175 * this.stats.sizeMultiplier, preCritSkillDmg * 1.4, '#d96b27', '#ef4444', 'fireball');
        sound.playFireball();
        this.triggerCameraShake(10);
        break;
      }
      case 'electromancer': {
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 440, 8);
        for (const t of targets) {
          this.createLightningStrike(this.player.x, this.player.y, t.x, t.y, '#facc15');
          this.damageEnemy(t, dmgBase.damage * 1.25, dmgBase.isCrit, this.player.x, this.player.y, 65, 'thunderstorm');
          this.applyShock(t, 1.8, dmgBase.damage * 0.3);
        }
        sound.playLightning();
        break;
      }
      case 'shaman': {
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.1));
        this.spatialHash.queryRadius(this.player.x, this.player.y, 230, (e) => {
          this.damageEnemy(e, dmgBase.damage * 0.9, false, this.player.x, this.player.y, 260, 'cyclone');
        });
        sound.playHealthPickup();
        break;
      }
      case 'lich': {
        const undead = this.summonedAllies.filter(
          (a) => a.kind === 'skeleton_warrior' || a.kind === 'skeleton_archer' || a.kind === 'bone_knight'
        );
        if (undead.length > 0) {
          const toSacrifice = undead.slice(0, 5);
          for (const ally of toSacrifice) {
            const scaledAllyDmg = computeSummonAllyDamage(
              ally.damage,
              this.stats,
              this.player.level,
              this.getEffectiveDamageMultiplier()
            );
            const burstColor = ally.sourceAccentColor || '#34d399';
            this.createExplosion(ally.x, ally.y, 145 * this.stats.sizeMultiplier, scaledAllyDmg * 4.0, burstColor, '#059669', 'frost_nova');
            // Bone shards & ascending soul wisps from sacrificed undead soldier
            for (let p = 0; p < 10; p++) {
              const ang = (p / 10) * Math.PI * 2 + Math.random() * 0.35;
              const spd = 55 + Math.random() * 85;
              this.particleSystem.emit(
                ally.x,
                ally.y,
                Math.cos(ang) * spd,
                Math.sin(ang) * spd - 30,
                p % 2 === 0 ? 3.2 : 2.6,
                p % 2 === 0 ? '#e8dcc8' : burstColor,
                0.42 + Math.random() * 0.25,
                p % 2 === 0 ? 'ink_splatter' : 'void_mote',
                burstColor
              );
            }
            this.summonedAllies = this.summonedAllies.filter((s) => s.id !== ally.id);
          }
          const heal = Math.round(this.stats.maxHp * 0.05 * toSacrifice.length);
          this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + heal);
          // Immediately re-raise 2 fresh skeleton warriors so the army keeps pressure
          this.spawnSummonAlly('skeleton_warrior', this.player.x - 36, this.player.y, 36);
          this.spawnSummonAlly('skeleton_warrior', this.player.x + 36, this.player.y, 36);
          sound.playFusionChime();
        } else {
          // Emergency raise 2 skeleton warriors
          this.spawnSummonAlly('skeleton_warrior', this.player.x - 36, this.player.y, 36);
          this.spawnSummonAlly('skeleton_warrior', this.player.x + 36, this.player.y, 36);
          sound.playPowerup();
        }
        break;
      }
      case 'sorcerer': {
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + this.player.facingAngle;
          const x2 = this.player.x + Math.cos(a) * 520;
          const y2 = this.player.y + Math.sin(a) * 520;
          this.createLightningStrike(this.player.x, this.player.y, x2, y2, '#c084fc');
          for (const e of this.enemies) {
            if (e.hp > 0 && this.distPointToSegment(e.x, e.y, this.player.x, this.player.y, x2, y2) < e.radius + 26) {
              this.damageEnemy(e, dmgBase.damage * 1.3, dmgBase.isCrit, this.player.x, this.player.y, 80, 'arcane_ray');
            }
          }
        }
        sound.playLaser();
        break;
      }
      case 'astronomer': {
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 460, 3);
        for (let i = 0; i < 3; i++) {
          const tx = targets[i]?.x ?? this.player.x + Math.cos(i * 2.1) * 180;
          const ty = targets[i]?.y ?? this.player.y + Math.sin(i * 2.1) * 180;
          this.createExplosion(tx, ty, 115 * this.stats.sizeMultiplier, preCritSkillDmg * 1.5, '#f3d078', '#d96b27', 'meteor');
        }
        sound.playFireball();
        break;
      }
      case 'bishop': {
        this.stats.maxShield = Math.max(this.stats.maxShield, 60);
        this.stats.shield = Math.min(this.stats.maxShield + 45, this.stats.shield + 45);
        this.createExplosion(this.player.x, this.player.y, 160 * this.stats.sizeMultiplier, preCritSkillDmg, '#f3d078', '#fff5e4', 'aegis_ward');
        sound.playHealthPickup();
        break;
      }
      case 'summoner': {
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 580, 10);
        const summonMult = Math.max(1, this.stats.summonDamageMult) * (this.summonSurgeTimer > 0 ? 1.25 : 1);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * 465,
            vy: Math.sin(a) * 465,
            radius: 12,
            damage: Math.round(dmgBase.damage * 0.9 * summonMult),
            isCrit: dmgBase.isCrit,
            pierce: 2,
            life: 2.3,
            maxLife: 2.3,
            spellId: 'spirit',
            color: '#c084fc',
            glowColor: '#e879f9',
            isHoming: true,
            targetEnemyId: targets[i % Math.max(1, targets.length)]?.id,
          });
        }
        // Summon 2 temporary phantom familiars for 12s to sustain boss & swarm pressure
        this.spawnSummonAlly('wisp_familiar', this.player.x - 45, this.player.y - 20, 12);
        this.spawnSummonAlly('wisp_familiar', this.player.x + 45, this.player.y - 20, 12);
        sound.playLaser();
        break;
      }
      case 'magma_mage': {
        for (let i = 0; i < 2; i++) {
          const cluster = this.getDensestCluster(this.player.x, this.player.y, 460);
          const ox = i === 0 ? cluster.x : this.player.x + (Math.random() * 200 - 100);
          const oy = i === 0 ? cluster.y : this.player.y + (Math.random() * 200 - 100);
          this.createExplosion(ox, oy, 150 * this.stats.sizeMultiplier, preCritSkillDmg * 1.9, '#ef4444', '#f97316', 'meteor');
        }
        sound.playFireball();
        this.triggerCameraShake(14);
        break;
      }
      case 'elementalist': {
        // Synchronized spirit convergence + +25% summon damage buff for 5s!
        this.summonSurgeTimer = 5.0;
        for (const ally of this.summonedAllies) {
          ally.attackCooldown = 0;
          const spec = getSpiritBehaviorSpec(ally.kind);
          const target = this.getClosestEnemy(ally.x, ally.y, spec ? Math.max(520, spec.range) : 520);
          if (spec) {
            ally.castTimer = spec.castWindupDuration;
            ally.castMaxTimer = spec.castWindupDuration;
          }
          if (target) {
            ally.facingX = target.x >= ally.x ? 1 : -1;
            const burstDmg = computeSummonAllyDamage(
              ally.damage,
              this.stats,
              this.player.level,
              this.getEffectiveDamageMultiplier() * 1.25
            ) * 2.0;
            if (ally.kind === 'god_of_spirits') {
              const chain = this.getClosestEnemies(target.x, target.y, 290, 3);
              let px = ally.x;
              let py = ally.y - 12;
              for (const t of chain) {
                this.createLightningStrike(px, py, t.x, t.y, '#fff5e4');
                this.damageEnemy(t, Math.round(burstDmg * 0.9), true, px, py, 60, undefined, 'electric');
                px = t.x;
                py = t.y;
              }
              this.spawnSpiritPillar(target.x, target.y, 128 * this.stats.sizeMultiplier, burstDmg * 1.15, '#fde047', '#c084fc', 'divine', 0.35, true, true, true);
              this.spawnSpiritShockwave(ally.x, ally.y + 8, 165, 0.55, '#fde047', '#c084fc', 'divine');
            } else if (ally.kind === 'fire_spirit_king') {
              this.spawnSpiritPillar(target.x, target.y, 118 * this.stats.sizeMultiplier, burstDmg, '#facc15', '#ef4444', 'fire', 0.32, true, false, true);
              this.spawnSpiritShockwave(target.x, target.y, 128, 0.48, '#fb923c', '#ef4444', 'solar');
            } else if (ally.kind === 'stone_spirit_king') {
              this.spawnSpiritPillar(target.x, target.y, 126 * this.stats.sizeMultiplier, burstDmg, '#d4a24c', '#a8a29e', 'stone', 0.36, true, true, false);
              this.spawnSpiritShockwave(target.x, target.y, 145, 0.52, '#f3d078', '#a8a29e', 'seismic');
              this.stats.maxShield = Math.max(this.stats.maxShield, 45);
              this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + 20);
            } else if (spec?.element === 'stone') {
              this.spawnSpiritShockwave(target.x, target.y, (spec.shockwaveRadius || 86) * this.stats.sizeMultiplier, 0.45, '#d6d3d1', '#f59e0b', 'seismic');
              this.createExplosion(target.x, target.y, 92 * this.stats.sizeMultiplier, burstDmg, ally.color, '#fff5e4', 'fireball');
              target.slowTimer = Math.max(target.slowTimer, 2.0);
            } else {
              this.spawnSpiritShockwave(ally.x, ally.y + 6, 76, 0.36, ally.color, '#fff5e4', 'solar');
              this.createExplosion(target.x, target.y, 82 * this.stats.sizeMultiplier, burstDmg, ally.color, '#fff5e4', 'fireball');
            }
          }
        }
        sound.playFusionChime();
        break;
      }
      case 'chronomancer': {
        this.chronostasisTimer = 4.5;
        this.spawnSummonAlly('chronos_clone', this.player.x - 40, this.player.y, 12);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < 340) {
            e.slowTimer = Math.max(e.slowTimer, 4.5);
          }
        }
        sound.playFreeze();
        break;
      }
      case 'angel': {
        this.stats.maxShield = Math.max(this.stats.maxShield, 110);
        this.stats.shield = Math.min(this.stats.maxShield + 110, this.stats.shield + 110);
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.18));
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 380, 6);
        for (const t of targets) {
          this.createLightningStrike(t.x, t.y - 320, t.x, t.y, '#fef08a');
          this.damageEnemy(t, dmgBase.damage * 1.35, true, this.player.x, this.player.y, 90, 'aegis_ward');
        }
        sound.playHealthPickup();
        break;
      }
      case 'demigod': {
        this.demigodEmpowerTimer = 5.0;
        this.createExplosion(this.player.x, this.player.y, 185 * this.stats.sizeMultiplier, preCritSkillDmg * 1.7, '#f43f5e', '#f3d078', 'phantom_blades');
        sound.playFlashShock();
        this.triggerCameraShake(12);
        break;
      }
      case 'artificer': {
        const cap = 3 + this.stats.bonusSummonCap;
        const turrets = this.summonedAllies.filter((a) => a.kind === 'arcane_turret');
        if (turrets.length >= cap) {
          this.summonedAllies = this.summonedAllies.filter((a) => a.id !== turrets[0].id);
        }
        this.spawnSummonAlly('arcane_turret', this.player.x, this.player.y, 24);
        this.turretOverclockTimer = 5.0;
        let idx = 0;
        for (const t of this.summonedAllies) {
          if (t.kind === 'arcane_turret') {
            t.attackCooldown = 0;
            if (Math.hypot(t.x - this.player.x, t.y - this.player.y) > 260) {
              const ang = (idx++ * Math.PI * 2) / Math.max(1, turrets.length);
              t.x = this.player.x + Math.cos(ang) * 56;
              t.y = this.player.y + Math.sin(ang) * 56;
            }
          }
        }
        sound.playPowerup();
        break;
      }
      case 'riftwalker': {
        const prevX = this.player.x;
        const prevY = this.player.y;
        const angle = this.player.facingAngle;
        this.player.x += Math.cos(angle) * 165;
        this.player.y += Math.sin(angle) * 165;
        this.playerInvulnTimer = Math.max(this.playerInvulnTimer, 0.55);
        this.createExplosion(prevX, prevY, 130 * this.stats.sizeMultiplier, preCritSkillDmg * 1.4, '#c084fc', '#581c87', 'gravity_well');
        sound.playLaser();
        break;
      }
      case 'sky': {
        this.skyWindBuffTimer = 4.0;
        this.stats.maxShield = Math.max(this.stats.maxShield, 65);
        this.stats.shield = Math.min(this.stats.maxShield + 65, this.stats.shield + 65);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * 580,
            vy: Math.sin(a) * 580,
            radius: 12,
            damage: dmgBase.damage * 1.15,
            isCrit: dmgBase.isCrit,
            pierce: 4,
            life: 1.5,
            maxLife: 1.5,
            spellId: 'phantom_blades',
            color: '#7dd3fc',
            glowColor: '#fff5e4',
          });
        }
        sound.playFlashShock();
        break;
      }
      case 'god_of_guardians': {
        this.stats.maxShield = Math.max(this.stats.maxShield, 250);
        this.stats.shield = Math.min(this.stats.maxShield + 250, this.stats.shield + 250);
        const sentinels = this.summonedAllies.filter((a) => a.kind === 'guardian_sentinel');
        if (sentinels.length < 3) {
          this.spawnSummonAlly('guardian_sentinel', this.player.x + 48, this.player.y, 25);
        }
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 500, 10);
        for (const t of targets) {
          this.createLightningStrike(t.x, t.y - 400, t.x, t.y, '#f3d078');
          this.damageEnemy(t, dmgBase.damage * 2.2, true, this.player.x, this.player.y, 120, 'celestial_ray');
        }
        sound.playFusionChime();
        this.triggerCameraShake(14);
        break;
      }
      case 'dulahan': {
        this.createExplosion(
          this.player.x,
          this.player.y,
          155 * this.stats.sizeMultiplier,
          preCritSkillDmg * 1.35,
          '#e11d48',
          '#fda4af',
          'phantom_blades'
        );
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 440, 8);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + this.player.facingAngle;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            radius: 13 * this.stats.sizeMultiplier,
            damage: dmgBase.damage * 1.15,
            isCrit: dmgBase.isCrit,
            pierce: 4,
            life: 1.4,
            maxLife: 1.4,
            spellId: 'phantom_blades',
            color: '#e11d48',
            glowColor: '#fda4af',
            isHoming: i % 2 === 0,
            targetEnemyId: targets[i % Math.max(1, targets.length)]?.id,
          });
        }
        this.spatialHash.queryRadius(this.player.x, this.player.y, 220, (e) => {
          if (e.hp > 0 && !e.isDying) {
            e.slowTimer = Math.max(e.slowTimer, 3.0);
          }
        });
        sound.playFlashShock();
        this.triggerCameraShake(11);
        break;
      }
      case 'hydromancer': {
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.10));
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + this.player.facingAngle;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * 480,
            vy: Math.sin(a) * 480,
            radius: 15 * this.stats.sizeMultiplier,
            damage: dmgBase.damage * 1.15,
            isCrit: dmgBase.isCrit,
            pierce: 5,
            life: 1.5,
            maxLife: 1.5,
            spellId: 'tsunami',
            color: '#06b6d4',
            glowColor: '#67e8f9',
          });
        }
        this.spatialHash.queryRadius(this.player.x, this.player.y, 190 * this.stats.sizeMultiplier, (e) => {
          if (e.hp > 0 && !e.isDying) this.applyFreeze(e, 1.8);
        });
        sound.playFreeze();
        break;
      }
      case 'frostweaver': {
        this.stats.maxShield = Math.max(this.stats.maxShield, 55);
        this.stats.shield = Math.min(this.stats.maxShield + 55, this.stats.shield + 55);
        const burstRadius = 230 * this.stats.sizeMultiplier;
        this.createExplosion(this.player.x, this.player.y, burstRadius, preCritSkillDmg * 1.2, '#67e8f9', '#cffafe', 'permafrost_field');
        this.spatialHash.queryRadius(this.player.x, this.player.y, burstRadius, (e) => {
          if (e.hp > 0 && !e.isDying) this.applyFreeze(e, 2.8);
        });
        sound.playFreeze();
        break;
      }
      case 'tempest_caller': {
        this.skyWindBuffTimer = Math.max(this.skyWindBuffTimer, 3.5);
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 460, 10);
        for (const t of targets) {
          this.createLightningStrike(this.player.x, this.player.y, t.x, t.y, '#38bdf8');
          this.damageEnemy(t, dmgBase.damage * 1.2, dmgBase.isCrit, this.player.x, this.player.y, 60, 'chain_arc');
          this.applyShock(t, 2.0, dmgBase.damage * 0.32);
        }
        sound.playLightning();
        break;
      }
      case 'inquisitor': {
        const candidates = this.getClosestEnemies(this.player.x, this.player.y, 520, 18).sort((a, b) => {
          const ap = a.tier === 'boss' ? 3 : a.tier === 'miniboss' ? 2 : a.tier === 'elite' ? 1 : 0;
          const bp = b.tier === 'boss' ? 3 : b.tier === 'miniboss' ? 2 : b.tier === 'elite' ? 1 : 0;
          return bp - ap;
        });
        const targets = candidates.slice(0, 6);
        for (const t of targets) {
          this.createLightningStrike(t.x, t.y - 340, t.x, t.y, '#f59e0b');
          this.damageEnemy(t, dmgBase.damage * 1.45, true, this.player.x, this.player.y, 85, 'flash_shock');
        }
        sound.playFlashShock();
        this.triggerCameraShake(9);
        break;
      }
      case 'plague_doctor': {
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.12));
        const cluster = this.getDensestCluster(this.player.x, this.player.y, 420);
        for (let i = 0; i < 3; i++) {
          const fx = i === 0 ? cluster.x : this.player.x + Math.cos(i * 2.1 + this.player.facingAngle) * 145;
          const fy = i === 0 ? cluster.y : this.player.y + Math.sin(i * 2.1 + this.player.facingAngle) * 145;
          this.createExplosion(fx, fy, 125 * this.stats.sizeMultiplier, preCritSkillDmg * 1.3, '#84cc16', '#bef264', 'electric_zone');
          this.spatialHash.queryRadius(fx, fy, 130 * this.stats.sizeMultiplier, (e) => {
            if (e.hp > 0 && !e.isDying) e.slowTimer = Math.max(e.slowTimer, 3.0);
          });
        }
        sound.playHealthPickup();
        break;
      }
      case 'blood_mage': {
        this.demigodEmpowerTimer = Math.max(this.demigodEmpowerTimer, 4.0);
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.08));
        this.createExplosion(this.player.x, this.player.y, 185 * this.stats.sizeMultiplier, preCritSkillDmg * 1.55, '#e11d48', '#f97316', 'incineration');
        sound.playFireball();
        this.triggerCameraShake(11);
        break;
      }
      case 'spellblade': {
        this.stats.maxShield = Math.max(this.stats.maxShield, 50);
        this.stats.shield = Math.min(this.stats.maxShield + 50, this.stats.shield + 50);
        this.createExplosion(this.player.x, this.player.y, 145 * this.stats.sizeMultiplier, preCritSkillDmg * 1.25, '#60a5fa', '#e0f2fe', 'phantom_blades');
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + this.player.facingAngle;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * 560,
            vy: Math.sin(a) * 560,
            radius: 12 * this.stats.sizeMultiplier,
            damage: dmgBase.damage * 1.1,
            isCrit: dmgBase.isCrit,
            pierce: 4,
            life: 1.35,
            maxLife: 1.35,
            spellId: 'phantom_blades',
            color: '#60a5fa',
            glowColor: '#bfdbfe',
          });
        }
        sound.playFlashShock();
        break;
      }
      case 'gravity_lord': {
        const cluster = this.getDensestCluster(this.player.x, this.player.y, 440);
        this.spatialHash.queryRadius(cluster.x, cluster.y, 210, (e) => {
          if (e.hp > 0 && !e.isDying && e.tier !== 'boss') {
            e.x += (cluster.x - e.x) * 0.45;
            e.y += (cluster.y - e.y) * 0.45;
          }
        });
        this.createExplosion(cluster.x, cluster.y, 190 * this.stats.sizeMultiplier, preCritSkillDmg * 1.75, '#a855f7', '#e9d5ff', 'gravity_well');
        sound.playLaser();
        this.triggerCameraShake(12);
        break;
      }
      case 'astral_herald': {
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 480, 5);
        for (let i = 0; i < 5; i++) {
          const tx = targets[i]?.x ?? this.player.x + Math.cos(i * 1.25) * 190;
          const ty = targets[i]?.y ?? this.player.y + Math.sin(i * 1.25) * 190;
          this.createExplosion(tx, ty, 120 * this.stats.sizeMultiplier, preCritSkillDmg * 1.35, '#f472b6', '#fbcfe8', 'blizzard');
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * 470,
            vy: Math.sin(a) * 470,
            radius: 11 * this.stats.sizeMultiplier,
            damage: dmgBase.damage * 0.95,
            isCrit: dmgBase.isCrit,
            pierce: 3,
            life: 2.0,
            maxLife: 2.0,
            spellId: 'blizzard',
            color: '#f472b6',
            glowColor: '#fdf2f8',
            isHoming: true,
            targetEnemyId: targets[i % Math.max(1, targets.length)]?.id,
          });
        }
        sound.playFusionChime();
        break;
      }
      case 'void_emperor': {
        this.stats.maxShield = Math.max(this.stats.maxShield, 80);
        this.stats.shield = Math.min(this.stats.maxShield + 80, this.stats.shield + 80);
        this.createExplosion(this.player.x, this.player.y, 200 * this.stats.sizeMultiplier, preCritSkillDmg * 1.8, '#818cf8', '#c084fc', 'chronos_rift');
        this.spatialHash.queryRadius(this.player.x, this.player.y, 320, (e) => {
          if (e.hp > 0 && !e.isDying) e.slowTimer = Math.max(e.slowTimer, 3.0);
        });
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 500, 6);
        for (const t of targets) {
          this.createLightningStrike(this.player.x, this.player.y, t.x, t.y, '#818cf8');
          this.damageEnemy(t, dmgBase.damage * 1.4, true, this.player.x, this.player.y, 90, 'chronos_rift');
        }
        sound.playFusionChime();
        this.triggerCameraShake(13);
        break;
      }
    }

    sound.playSpecialAbility();
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 30,
      text: classDef.activeSkill.namePt.toUpperCase(),
      type: 'alert',
      color: classDef.activeSkill.color,
      alpha: 1,
      vy: -45,
      life: 1.0,
    });
    this.emitHudSnapshot();
    return true;
  }

  public selectUpgrade(option: UpgradeOption) {
    if (option.type === 'fusion' && option.fusionId) {
      const fusionDef = BASE_SPELLS[option.fusionId];
      if (fusionDef && fusionDef.fusionRecipe) {
        const { primarySpell, secondarySpell } = fusionDef.fusionRecipe;
        this.activeSpells = this.activeSpells.filter((s) => s.id !== secondarySpell);
        const primaryIdx = this.activeSpells.findIndex((s) => s.id === primarySpell);
        if (primaryIdx >= 0) {
          this.activeSpells[primaryIdx] = {
            id: option.fusionId,
            level: 1,
            lastCastTime: 0,
            cooldownTimer: 0.1,
            totalDamageDealt: 0,
          };
        } else {
          this.activeSpells.push({
            id: option.fusionId,
            level: 1,
            lastCastTime: 0,
            cooldownTimer: 0.1,
            totalDamageDealt: 0,
          });
        }
        this.fusedSpells.push(option.fusionId);
        this.emitAchievementMetric({ fusions_forged: { add: 1 } });
        sound.playFusionChime();
        this.triggerCameraShake(14);
        this.spawnScreenFlashBurst('#f59e0b');
      }
    } else if (option.type === 'new_spell' && option.spellId) {
      this.activeSpells.push({
        id: option.spellId,
        level: 1,
        lastCastTime: 0,
        cooldownTimer: 0.2,
        totalDamageDealt: 0,
      });
      sound.playLevelUp();
    } else if (option.type === 'upgrade_spell' && option.spellId) {
      const spell = this.activeSpells.find((s) => s.id === option.spellId);
      if (spell) {
        const maxLv = BASE_SPELLS[option.spellId]?.maxLevel ?? 7;
        spell.level = Math.min(maxLv, spell.level + 1);
        sound.playLevelUp();
      }
    } else if (option.type === 'arcane_infusion' && option.targetSpellId && option.infusionType) {
      this.infuseSpell(option.targetSpellId, option.infusionType);
      sound.playPowerup();
      this.spawnScreenFlashBurst('#38bdf8');
    } else if (option.type === 'passive_magic' && option.passiveId) {
      const def = PASSIVE_MAGICS[option.passiveId];
      const existing = this.activePassives.find((p) => p.id === option.passiveId);
      if (existing) {
        existing.level = Math.min(def?.maxLevel || 5, existing.level + 1);
      } else {
        this.activePassives.push({ id: option.passiveId, level: 1 });
      }
      this.recomputePlayerStats();
      sound.playPowerup();
    } else if (option.type === 'stat_boon') {
      if (option.title.includes('Power')) this.runStatBoons.attackAmplify += 0.12;
      else if (option.title.includes('Haste')) {
        this.runStatBoons.moveSpeed += 12;
        this.runStatBoons.cooldownReduction += 0.05;
      } else if (option.title.includes('Colossal')) this.runStatBoons.sizeMultiplier += 0.12;
      else if (option.title.includes('Precision')) {
        this.runStatBoons.critRate += 0.06;
        this.runStatBoons.critDamage += 0.18;
      } else if (option.title.includes('Essence')) {
        this.runStatBoons.itemPickupRangeMult *= 1.25;
        this.runStatBoons.manaGainMultiplier += 0.15;
      } else if (option.title.includes('Vitality')) {
        this.runStatBoons.maxHp += 30;
        this.runStatBoons.hpRegen += 0.6;
      }
      this.recomputePlayerStats();
      sound.playPowerup();
    }

    if (this.selectedClass === 'summoner') {
      const targetFamiliars = Math.min(
        6,
        2 + (this.player.level >= 4 ? 1 : 0) + (this.player.level >= 8 ? 1 : 0) + Math.max(0, this.stats.bonusSummonCap - 1)
      );
      const permFamiliars = this.summonedAllies.filter(
        (a) => a.kind === 'wisp_familiar' && a.life < 0
      ).length;
      for (let k = permFamiliars; k < targetFamiliars; k++) {
        this.spawnSummonAlly('wisp_familiar', this.player.x + (k % 2 === 0 ? -42 : 42), this.player.y, -1);
      }
    }

    this.collectionsVersion += 1;
    this.gameState = 'playing';
    document.body.dataset.state = 'playing';
    this.lastTime = performance.now();
    sound.resumeAmbient(this.selectedArenaId);
    this.emitHudSnapshot();
  }

  public infuseSpell(spellId: SpellId, infusion: SpellInfusionType): boolean {
    const spell = this.activeSpells.find((s) => s.id === spellId);
    if (!spell) return false;
    if (!spell.infusions) spell.infusions = [];
    if (spell.infusions.includes(infusion)) return false;
    if (spell.infusions.length >= 3) return false;
    spell.infusions.push(infusion);
    this.collectionsVersion += 1;
    sound.playPowerup();
    return true;
  }

  public getSpellSizeMult(spell: ActiveSpell): number {
    const hasAoe = spell.infusions?.includes('aoe_expansion');
    return this.stats.sizeMultiplier * (hasAoe ? 1.3 : 1.0);
  }

  public getSpellSpeedMult(spell: ActiveSpell): number {
    const hasVel = spell.infusions?.includes('velocity_surge');
    return hasVel ? 1.35 : 1.0;
  }

  public getSpellCountBonus(spell: ActiveSpell): number {
    return spell.infusions?.includes('split_fork') ? 1 : 0;
  }

  private gameLoop = (currentTime: number) => {
    const rawDt = Math.max(0, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;
    const dt = Math.min(rawDt, 0.05);

    if (this.gameState === 'title' || this.gameState === 'character_select') {
      if (!this.pauseBackgroundRender || this.needsStaticRender) {
        this.updateTitleDemo(dt);
        this.renderTitleDemo();
        this.needsStaticRender = false;
      }
    } else if (this.gameState === 'playing') {
      const STEP_MAX = 0.025;
      let remaining = dt * this.gameSpeed;
      while (remaining > 1e-6 && this.gameState === 'playing') {
        const stepDt = Math.min(STEP_MAX, remaining);
        this.updateSimulation(stepDt);
        remaining -= stepDt;
      }
      this.render();
      this.needsStaticRender = true;
    } else if (this.needsStaticRender) {
      this.render();
      this.needsStaticRender = false;
    }

    this.animFrameId = requestAnimationFrame(this.gameLoop);
  };

  private updateTitleDemo(dt: number) {
    this.demoTime += dt;
    this.demoOrbAngle += dt * 2.4;
    this.playerAnimTimer += dt;
    if (this.playerAnimTimer >= 0.18) {
      this.playerAnimTimer -= 0.18;
      this.playerAnimFrame = (this.playerAnimFrame + 1) % 4;
    }

    const px = Math.cos(this.demoTime * 0.45) * 40;
    const py = Math.sin(this.demoTime * 0.45) * 28;
    const orbDist = 88;

    for (let i = 0; i < this.demoEnemies.length; i++) {
      const e = this.demoEnemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.frameTimer += dt;
      if (e.frameTimer >= 0.18) {
        e.frameTimer = 0;
        e.frame = (e.frame + 1) % 4;
      }

      const dx = px - e.x;
      const dy = py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const spd = e.tier === 'miniboss' ? 22 : e.tier === 'elite' ? 30 : 40;
      if (dist > 60) {
        e.x += (dx / dist) * spd * dt;
        e.y += (dy / dist) * spd * dt;
      }
      e.flipX = dx < 0;

      for (let k = 0; k < 4; k++) {
        const a = this.demoOrbAngle + (Math.PI / 2) * k;
        const ox = px + Math.cos(a) * orbDist;
        const oy = py + Math.sin(a) * orbDist;
        if (Math.hypot(e.x - ox, e.y - oy) < 28 && e.hitFlash <= 0) {
          e.hitFlash = 0.12;
          e.hp -= 25;
          e.x -= (dx / dist) * 14;
          e.y -= (dy / dist) * 14;
          if (e.hp <= 0) {
            const ra = Math.random() * Math.PI * 2;
            const rd = 280 + Math.random() * 110;
            e.x = px + Math.cos(ra) * rd;
            e.y = py + Math.sin(ra) * rd;
            e.hp = e.maxHp;
          }
        }
      }
    }
  }

  private renderTitleDemo() {
    const w = this.viewW;
    const h = this.viewH;
    const ctx = this.ctx;
    ctx.setTransform(this.canvasDpr, 0, 0, this.canvasDpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const px = Math.cos(this.demoTime * 0.45) * 40;
    const py = Math.sin(this.demoTime * 0.45) * 28;
    const camX = px - w / 2;
    const camY = py - h / 2;

    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));
    if (this.groundPattern) {
      ctx.fillStyle = this.groundPattern;
      ctx.fillRect(Math.floor(camX / 96) * 96 - 96, Math.floor(camY / 96) * 96 - 96, w + 256, h + 256);
    } else {
      ctx.fillStyle = '#120e0b';
      ctx.fillRect(camX, camY, w, h);
    }
    ctx.restore();

    const moonX = Math.floor(w * 0.78 - this.pixelMoon.width / 2);
    const moonY = Math.floor(h * 0.13);
    ctx.drawImage(this.pixelMoon, moonX, moonY);

    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));
    ctx.drawImage(this.goldAuraCanvas, Math.round(px - 200), Math.round(py - 200));

    const drawList: { isPlayer: boolean; y: number; enemy?: GameEngine['demoEnemies'][number] }[] = [
      { isPlayer: true, y: py },
      ...this.demoEnemies.map((e) => ({ isPlayer: false, y: e.y, enemy: e })),
    ].sort((a, b) => a.y - b.y);

    for (const item of drawList) {
      if (item.isPlayer) {
        const demoVx = -Math.sin(this.demoTime * 0.45) * 40 * 0.45;
        const demoVy = Math.cos(this.demoTime * 0.45) * 28 * 0.45;
        const demoDir = resolveFacingDirection(demoVx, demoVy, 'd', 0.1);
        this.playerSpriteManager.drawPlayer(
          ctx,
          px,
          py,
          this.selectedSubject,
          this.selectedClass,
          false,
          this.playerAnimFrame,
          false,
          false,
          true,
          demoDir
        );
      } else if (item.enemy) {
        const e = item.enemy;
        this.spriteSheetManager.drawEnemy(
          ctx,
          e.type,
          e.x,
          e.y,
          14,
          e.hitFlash > 0 ? 'hit' : 'walk',
          e.frame,
          e.flipX,
          e.hitFlash > 0,
          false,
          false,
          e.tier
        );
      }
    }

    const clsColor = CLASSES[this.selectedClass]?.color || '#c89d54';
    for (let i = 0; i < 4; i++) {
      const a = this.demoOrbAngle + (Math.PI / 2) * i;
      const ox = Math.round(px + Math.cos(a) * 88);
      const oy = Math.round(py + Math.sin(a) * 88);
      ctx.fillStyle = '#090705';
      ctx.fillRect(ox - 9, oy - 9, 18, 18);
      ctx.fillStyle = clsColor;
      ctx.fillRect(ox - 7, oy - 7, 14, 14);
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(ox - 3, oy - 3, 6, 6);
    }

    ctx.restore();
    this.renderScreenVignette(ctx, w, h);
  }

  private updateSimulation(dt: number) {
    this.runTime += dt;

    // HP Regen & Barrier Shield slow recharge
    if (this.stats.hp < this.stats.maxHp && this.stats.hpRegen > 0) {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + this.stats.hpRegen * dt);
    }
    if (this.shieldRegenCooldown > 0) {
      this.shieldRegenCooldown -= dt;
    } else if (this.stats.maxShield > 0 && this.stats.shield < this.stats.maxShield) {
      this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + 4.5 * dt);
    }

    if (this.playerInvulnTimer > 0) this.playerInvulnTimer -= dt;
    if (this.activeSkillCooldown > 0) this.activeSkillCooldown = Math.max(0, this.activeSkillCooldown - dt);
    if (this.chronostasisTimer > 0) this.chronostasisTimer -= dt;
    if (this.demigodEmpowerTimer > 0) this.demigodEmpowerTimer -= dt;
    if (this.skyWindBuffTimer > 0) this.skyWindBuffTimer -= dt;
    if (this.chronomancerRewindCooldown > 0) this.chronomancerRewindCooldown -= dt;
    if (this.abyssalPactTimer > 0) this.abyssalPactTimer = Math.max(0, this.abyssalPactTimer - dt);
    if (this.summonSurgeTimer > 0) this.summonSurgeTimer = Math.max(0, this.summonSurgeTimer - dt);
    if (this.turretOverclockTimer > 0) this.turretOverclockTimer = Math.max(0, this.turretOverclockTimer - dt);
    if (this.portalBurstTimer > 0) this.portalBurstTimer = Math.max(0, this.portalBurstTimer - dt);
    if (this.spawnBurstTimer > 0) this.spawnBurstTimer = Math.max(0, this.spawnBurstTimer - dt);
    for (const [eid, rem] of this.satelliteHitCooldowns.entries()) {
      if (rem - dt <= 0) this.satelliteHitCooldowns.delete(eid);
      else this.satelliteHitCooldowns.set(eid, rem - dt);
    }

    // Artificer automatic turret deployment
    if (this.selectedClass === 'artificer') {
      this.turretAutoDeployTimer -= dt;
      if (this.turretAutoDeployTimer <= 0) {
        this.turretAutoDeployTimer = 8;
        const turrets = this.summonedAllies.filter((a) => a.kind === 'arcane_turret');
        if (turrets.length >= 3 + this.stats.bonusSummonCap) {
          this.summonedAllies = this.summonedAllies.filter((a) => a.id !== turrets[0].id);
        }
        this.spawnSummonAlly('arcane_turret', this.player.x + 28, this.player.y + 12, 22);
      }
    }

    // Reworked Berserker's Instinct state machine (strictly NO invulnerability)
    const berserkerStep = stepBerserkerInstinct(this.berserkerState, this.stats.hp, this.stats.maxHp, dt);
    if (berserkerStep.triggeredNow) {
      sound.playPowerup();
      this.triggerCameraShake(7);
      this.emitAchievementMetric({ berserker_triggers: { add: 1 } });
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: this.player.x,
        y: this.player.y - 32,
        text: 'INSTINTO BERSERKER (+15% DANO/VEL)!',
        type: 'alert',
        color: '#ef4444',
        alpha: 1,
        vy: -45,
        life: 1.4,
      });
    }

    // Wave Progression & Death Events
    this.updateWavesAndEvents(dt);

    // Movement: Keyboard, Touch Virtual Joystick, Gamepad
    let mx = 0;
    let my = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) my -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) my += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) mx -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) mx += 1;

    if (this.externalTouchMove.active) {
      mx = this.externalTouchMove.vx;
      my = this.externalTouchMove.vy;
    } else if (this.virtualJoystick.active) {
      mx = this.virtualJoystick.vx;
      my = this.virtualJoystick.vy;
    } else {
      const len = Math.hypot(mx, my);
      if (len > 0) {
        mx /= len;
        my /= len;
      }
    }

    const pad = gamepad.poll(dt);
    if (pad.connected) {
      this.isGamepadConnected = true;
      this.gamepadVendor = pad.vendor;
      if (pad.isMoving) {
        mx = pad.moveX;
        my = pad.moveY;
      }
      if (pad.pressedPause) {
        if (this.onPauseTrigger) this.onPauseTrigger();
        else this.pauseGame();
      } else if (pad.pressedL1 && this.onOpenMarketTrigger) {
        this.onOpenMarketTrigger();
      } else if (pad.pressedGrimoire && this.onOpenGrimoireTrigger) {
        this.onOpenGrimoireTrigger();
      } else if (pad.pressedX && this.selectedClass === 'elementalist' && this.onOpenSpiritContractsTrigger) {
        this.onOpenSpiritContractsTrigger();
      }
      if (pad.buttonY || pad.buttonR2 || pad.pressedSkill) {
        this.triggerActiveSkill();
      }
    } else {
      this.isGamepadConnected = false;
      this.gamepadVendor = 'generic';
    }

    const isMoving = mx !== 0 || my !== 0;
    if (isMoving) {
      this.playerAnimTimer += dt;
      if (this.playerAnimTimer >= 0.12) {
        this.playerAnimTimer -= 0.12;
        this.playerAnimFrame = (this.playerAnimFrame + 1) % 4;
      }
    } else {
      this.playerAnimTimer = 0;
      this.playerAnimFrame = 0;
    }

    if (this.playerSlowTimer > 0) {
      this.playerSlowTimer = Math.max(0, this.playerSlowTimer - dt);
    }

    let speedMult = 1.0;
    if (this.berserkerState.activeTimer > 0) speedMult += BERSERKER_INSTINCT_CONFIG.speedBonus; // +15%
    if (this.chronostasisTimer > 0) speedMult += 0.25;
    if (this.demigodEmpowerTimer > 0) speedMult += 0.25;
    if (this.skyWindBuffTimer > 0) speedMult += 0.20;
    if (this.playerSlowTimer > 0) speedMult *= 0.58;

    const currentSpeed = this.stats.moveSpeed * speedMult;
    this.player.vx = mx * currentSpeed;
    this.player.vy = my * currentSpeed;
    this.playerFacingDir = resolveFacingDirection(
      this.player.vx,
      this.player.vy,
      this.playerFacingDir,
      5
    );
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    if (isMoving) {
      this.player.facingAngle = Math.atan2(my, mx);
      sound.playFootstep();
      const trailPalette = this.activeCosmetics.trail;
      const spawnChance = trailPalette ? 0.58 : 0.25;
      if (Math.random() < spawnChance) {
        const useSecondary = trailPalette && Math.random() < 0.45;
        this.particleSystem.emit(
          this.player.x + (Math.random() * 10 - 5),
          this.player.y + (Math.random() * 8 - 4) + (trailPalette ? 10 : 0),
          -mx * (trailPalette ? 18 : 12),
          -my * (trailPalette ? 18 : 12),
          trailPalette ? 3 + Math.random() * 2.5 : 3 + Math.random() * 2,
          trailPalette
            ? useSecondary
              ? trailPalette.secondary
              : trailPalette.primary
            : this.berserkerState.activeTimer > 0
            ? '#ef4444'
            : '#334155',
          trailPalette ? 0.42 : 0.3,
          trailPalette ? 'spark' : 'smoke'
        );
      }
    }

    const targetCamX = this.player.x - this.viewW / 2;
    const targetCamY = this.player.y - this.viewH / 2;
    this.camX += (targetCamX - this.camX) * (1 - Math.exp(-12 * dt));
    this.camY += (targetCamY - this.camY) * (1 - Math.exp(-12 * dt));

    this.spatialHash.clear();
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp > 0 && !e.isDying) {
        this.spatialHash.insert(e);
      }
    }

    this.ambientOrbTimer += dt;
    if (this.ambientOrbTimer >= 0.25) {
      this.ambientOrbTimer = 0;
      const spawnedOrbs = this.worldManager.updateAmbientOrbs(this.player.x, this.player.y, this.manaOrbs);
      if (spawnedOrbs.length > 0) {
        let activeChestsCount = this.manaOrbs.reduce((acc, o) => acc + (o.isChest ? 1 : 0), 0);
        for (const orb of spawnedOrbs) {
          if (orb.isChest && orb.isWorldChunkChest) {
            if (
              this.chestSpawnDirector.canSpawnChest(
                'chunk',
                this.runTime,
                activeChestsCount,
                this.currentWave
              )
            ) {
              this.chestSpawnDirector.recordChestSpawn('chunk', this.runTime);
              activeChestsCount += 1;
              this.manaOrbs.push(orb);
            }
          } else {
            this.manaOrbs.push(orb);
          }
        }
      }
      if (this.manaOrbs.length > 220) {
        this.manaOrbs = this.worldManager.cullDistantOrbs(this.player.x, this.player.y, this.manaOrbs);
      }
    }

    this.updateSpells(dt);
    this.updateSummonedAllies(dt);
    this.updateProjectiles(dt);
    this.updateZones(dt);
    this.updateDelayedDetonations(dt);
    this.updateSpiritEffects(dt);
    if (this.gameState !== 'playing') return;
    this.updateBossTelegraphs(dt);
    if (this.gameState !== 'playing') return;
    this.updateHazardZones(dt);
    if (this.gameState !== 'playing') return;
    this.updateLightning(dt);
    this.updateEnemies(dt);
    if (this.gameState !== 'playing') return;
    this.updateEnemyProjectiles(dt);
    if (this.gameState !== 'playing') return;
    this.updateOrbs(dt);
    this.particleSystem.update(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 25);
    }
    if (this.bossCameraPulseTimer > 0) {
      this.bossCameraPulseTimer = Math.max(0, this.bossCameraPulseTimer - dt);
      const targetZoom =
        this.bossCameraPulseTimer > 0 ? this.bossCameraPulsePeakZoom : this.baseCameraZoom;
      this.cameraZoom += (targetZoom - this.cameraZoom) * (1 - Math.exp(-7 * dt));
    } else if (Math.abs(this.cameraZoom - this.baseCameraZoom) > 0.002) {
      this.cameraZoom += (this.baseCameraZoom - this.cameraZoom) * (1 - Math.exp(-5 * dt));
    } else {
      this.cameraZoom = this.baseCameraZoom;
    }

    this.uiUpdateTimer += dt;
    if (this.uiUpdateTimer >= 0.1) {
      this.uiUpdateTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private syncChaosWaveSurge() {
    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    const interval = arena.chaosScalingIntervalWaves || 0;
    if (this.selectedArenaId !== 'chaos' || interval <= 0) return;

    const targetStage = Math.floor(this.currentWave / interval);
    while (this.chaosSurgeStage < targetStage) {
      this.chaosSurgeStage += 1;
      const factor = rollChaosWaveHpFactor(this.chaosRng, this.chaosSurgeStage);
      this.chaosLastRolledFactor = factor;
      this.chaosEnemyHpMultiplier = Math.round(this.chaosEnemyHpMultiplier * factor * 1000) / 1000;
      for (const enemy of this.enemies) {
        if (enemy.hp > 0 && !enemy.isDying) {
          applyChaosWaveHpScalingToEnemy(enemy, factor, this.chaosSurgeStage);
        }
      }
      sound.playFusionChime();
      this.triggerCameraShake(8);
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: this.player.x,
        y: this.player.y - 54,
        text: `SURTO CHAOS W${this.currentWave}: HP x${this.chaosEnemyHpMultiplier.toFixed(2)} (+${Math.round((factor - 1) * 100)}%)!`,
        type: 'alert',
        color: '#c084fc',
        alpha: 1,
        vy: -36,
        life: 2.6,
      });
    }
  }

  private updateWavesAndEvents(dt: number) {
    const activeBoss = this.getActiveBoss();

    // Update active Death Event timer & arena hazards
    if (this.activeDeathEvent) {
      this.deathEventTimer -= dt;
      this.deathEventHazardTimer -= dt;
      if (this.deathEventHazardTimer <= 0) {
        this.deathEventHazardTimer = this.activeDeathEvent.hazardInterval;
        const a = Math.random() * Math.PI * 2;
        const d = 110 + Math.random() * 190;
        const kind = this.activeDeathEvent.isHighLevel ? 'lightning_telegraph' : 'cursed_zone';
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind,
          x: this.player.x + Math.cos(a) * d,
          y: this.player.y + Math.sin(a) * d,
          radius: this.activeDeathEvent.isHighLevel ? 48 : 54,
          life: 4.5,
          maxLife: 4.5,
          warmupTimer: 1.1,
          tickTimer: 0.4,
          damage: Math.round(12 + Math.min(28, this.currentWave * 1.2)),
        });
      }

      if (this.deathEventTimer <= 0) {
        // Survived Death Event -> spawn guaranteed Reward Chest (Divine on High-Level Death Wave!)
        const finishedEvent = this.activeDeathEvent;
        this.activeDeathEvent = null;
        this.spawnChest(this.player.x + 55, this.player.y - 35, finishedEvent.rewardChestTier);
        if (finishedEvent.isHighLevel) {
          this.deathWavesSurvived += 1;
          this.emitAchievementMetric({ death_waves_survived: { add: 1 } });
        }
        sound.playFusionChime();
        this.floatingTexts.push({
          id: this.nextTextId++,
          x: this.player.x,
          y: this.player.y - 44,
          text: finishedEvent.isHighLevel
            ? 'ONDA DA MORTE SOBREVIVIDA! BAÚ DIVINO!'
            : 'EVENTO CONCLUÍDO! BAÚ CONCEDIDO!',
          type: 'alert',
          color: '#fff5e4',
          alpha: 1,
          vy: -35,
          life: 2.2,
        });
      }
    }

    // Hold wave advance timer while a wave boss is still alive
    if (!activeBoss) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.currentWave += 1;
        this.waveTimer = WAVE_DURATION_SECONDS;
        this.syncChaosWaveSurge();
        this.marketServiceUsesThisWave = {
          heal_potion: 0,
          shield_temper: 0,
          abyssal_pact: 0,
          purify_elixir: 0,
        };
        this.recomputePlayerStats();
        this.emitAchievementMetric({
          best_wave: { max: this.currentWave },
          best_survival_seconds: { max: Math.floor(this.runTime) },
        });

        const profile = getWaveDifficultyProfile(this.currentWave, BOSS_WAVE_INTERVAL);
        const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
        if (profile.isBossWave) {
          // Ensure non-overlapping: cancel any lingering non-boss Death Event cleanly
          this.activeDeathEvent = null;
          const encounter = selectBossEncounterForWave(
            this.currentWave,
            this.recentBossHistory,
            undefined,
            arena.bossOrderBias
          );
          this.recentBossHistory.push(encounter.primary);
          if (encounter.secondary) this.recentBossHistory.push(encounter.secondary);
          if (this.recentBossHistory.length > 6) {
            this.recentBossHistory = this.recentBossHistory.slice(-6);
          }
          this.spawnWaveBoss(encounter.primary, 0);
          if (encounter.secondary) {
            this.spawnWaveBoss(encounter.secondary, Math.PI);
          }
        } else {
          const eventDef = getScheduledDeathEventForWave(this.currentWave, false, BOSS_WAVE_INTERVAL);
          if (eventDef) {
            this.activeDeathEvent = eventDef;
            this.deathEventTimer = eventDef.durationSeconds;
            this.deathEventHazardTimer = 1.6;
            sound.playFusionChime();
            this.triggerCameraShake(10);
            this.floatingTexts.push({
              id: this.nextTextId++,
              x: this.player.x,
              y: this.player.y - 46,
              text: `${eventDef.namePt.toUpperCase()}!`,
              type: 'alert',
              color: eventDef.isHighLevel ? '#f3d078' : '#ef4444',
              alpha: 1,
              vy: -32,
              life: 2.4,
            });
          } else {
            sound.playWaveStart();
            this.floatingTexts.push({
              id: this.nextTextId++,
              x: this.player.x,
              y: this.player.y - 36,
              text: `ONDA ${this.currentWave}`,
              type: 'alert',
              color: '#f3d078',
              alpha: 1,
              vy: -35,
              life: 1.4,
            });
          }
        }
      }
    }
  }

  private getEffectiveDamageMultiplier(): number {
    let mult = 1.0;
    if (this.berserkerState.activeTimer > 0) {
      mult += BERSERKER_INSTINCT_CONFIG.damageBonus; // +15%
    }
    if (this.demigodEmpowerTimer > 0) {
      mult += 0.30;
    }
    if (this.abyssalPactTimer > 0) {
      mult += 0.18;
    }
    return mult;
  }

  private emitHudSnapshot() {
    if (!this.onHudUpdate) return;
    const classDef = CLASSES[this.selectedClass];
    const undeadCount = this.summonedAllies.filter(
      (a) => a.kind === 'skeleton_warrior' || a.kind === 'skeleton_archer' || a.kind === 'bone_knight'
    ).length;
    const spiritCount = this.summonedAllies.filter((a) => a.kind.includes('spirit') || a.kind === 'wisp_familiar').length;

    let resourceLabel = 'MAGIAS';
    let resourceValue = this.activeSpells.length;
    let resourceMax = 6;
    if (this.selectedClass === 'lich') {
      resourceLabel = 'MORTOS-VIVOS';
      resourceValue = undeadCount;
      resourceMax = 5 + this.stats.bonusSummonCap;
    } else if (this.selectedClass === 'elementalist') {
      resourceLabel = 'ESPÍRITOS';
      resourceValue = this.contractedSpiritIds.length;
      resourceMax = ELEMENTALIST_CONTRACTS.length;
    } else if (this.selectedClass === 'summoner') {
      resourceLabel = 'FAMILIARES';
      resourceValue = spiritCount;
      resourceMax = 4 + this.stats.bonusSummonCap;
    } else if (this.selectedClass === 'artificer') {
      resourceLabel = 'TORRES';
      resourceValue = this.summonedAllies.filter((a) => a.kind === 'arcane_turret').length;
      resourceMax = 3 + this.stats.bonusSummonCap;
    } else if (this.stats.maxShield > 0) {
      resourceLabel = 'ESCUDO';
      resourceValue = Math.round(this.stats.shield);
      resourceMax = Math.round(this.stats.maxShield);
    }

    this.onHudUpdate({
      stats: { ...this.stats },
      time: this.runTime,
      kills: this.kills,
      level: this.player.level,
      mana: this.player.mana,
      reqMana: this.player.requiredMana,
      wave: this.currentWave,
      waveRemaining: Math.max(0, Math.ceil(this.waveTimer)),
      abyssalShards: this.abyssalShards,
      berserker: { ...this.berserkerState },
      activeBoss: this.getActiveBoss(),
      deathEvent: this.activeDeathEvent
        ? {
            active: true,
            id: this.activeDeathEvent.id,
            name: this.activeDeathEvent.name,
            namePt: this.activeDeathEvent.namePt,
            isHighLevel: this.activeDeathEvent.isHighLevel,
            remainingTime: Math.max(0, this.deathEventTimer),
            totalDuration: this.activeDeathEvent.durationSeconds,
          }
        : null,
      classResource: {
        classId: this.selectedClass,
        activeSkillName: classDef?.activeSkill?.namePt || 'Habilidade Ativa',
        activeSkillCooldown: this.activeSkillCooldown,
        activeSkillMaxCooldown: this.activeSkillMaxCooldown,
        activeSkillReady: this.activeSkillCooldown <= 0,
        resourceLabel,
        resourceValue,
        resourceMax,
        spiritCount,
        spiritCap: ELEMENTALIST_CONTRACTS.length,
        hasGodOfSpirits: this.contractedSpiritIds.includes('god_of_spirits'),
        undeadCount,
        undeadCap: 5 + this.stats.bonusSummonCap,
        shieldHp: Math.round(this.stats.shield),
        canEvolveToGod: this.canEvolveToGod(),
      },
      isGamepad: this.isGamepadConnected,
      gamepadVendor: this.gamepadVendor,
      inventoryCount: this.inventory.length,
      collectionsVersion: this.collectionsVersion,
      sandboxTainted: this.isSandboxTainted,
      marketServiceUses: { ...this.marketServiceUsesThisWave },
      arenaId: this.selectedArenaId,
      gameSpeed: this.gameSpeed,
      chaos: {
        active: this.selectedArenaId === 'chaos',
        seed: this.chaosSeed,
        enemyHpMultiplier: this.chaosEnemyHpMultiplier,
        lastRolledFactor: this.chaosLastRolledFactor,
        surgeStage: this.chaosSurgeStage,
        nextSurgeWave: (this.chaosSurgeStage + 1) * CHAOS_SURGE_WAVE_INTERVAL,
        baseStatsMultiplier: INFINITE_ARENAS[this.selectedArenaId]?.doubleBaseStats ? 2 : 1,
      },
    });
  }

  // --- SMART TARGETING HELPERS ---
  private getClosestEnemy(x: number, y: number, maxDist: number = 650): Enemy | null {
    let closest: Enemy | null = null;
    let minD = maxDist;
    this.spatialHash.queryRadius(x, y, maxDist, (e) => {
      if (e.hp <= 0 || e.isDying) return;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < minD) {
        minD = d;
        closest = e;
      }
    });
    return closest;
  }

  private getDensestCluster(x: number, y: number, maxDist: number = 650): { x: number; y: number; count: number } {
    const alive = this.enemies.filter((e) => e.hp > 0 && !e.isDying && Math.hypot(e.x - x, e.y - y) <= maxDist);
    if (alive.length === 0) {
      return { x: x + Math.cos(this.player.facingAngle) * 200, y: y + Math.sin(this.player.facingAngle) * 200, count: 0 };
    }

    let bestCluster = { x: alive[0].x, y: alive[0].y, count: 1 };
    let maxNeighbors = 0;

    const step = Math.max(1, Math.floor(alive.length / 16));
    for (let i = 0; i < alive.length; i += step) {
      const target = alive[i];
      let neighbors = 0;
      let sumX = 0;
      let sumY = 0;
      this.spatialHash.queryRadius(target.x, target.y, 140, (other) => {
        if (other.hp > 0 && !other.isDying) {
          neighbors++;
          sumX += other.x;
          sumY += other.y;
        }
      });
      if (neighbors > maxNeighbors) {
        maxNeighbors = neighbors;
        bestCluster = { x: sumX / Math.max(1, neighbors), y: sumY / Math.max(1, neighbors), count: neighbors };
      }
    }
    return bestCluster;
  }

  private updateSpells(dt: number) {
    for (const spell of this.activeSpells) {
      const def = BASE_SPELLS[spell.id];
      if (!def) continue;

      spell.cooldownTimer -= dt;

      if (spell.id === 'satellite' || spell.id === 'solar_core' || spell.id === 'astral_orbit') {
        const isAstral = spell.id === 'astral_orbit';
        const isSolar = spell.id === 'solar_core';
        spell.orbitAngle = (spell.orbitAngle || 0) + dt * (isAstral ? 3.2 : 2.8) * this.getSpellSpeedMult(spell);
        const count =
          (isAstral
            ? 6
            : isSolar
            ? 5
            : Math.min(6, 2 + Math.floor(spell.level / 2) + (this.selectedClass === 'astronomer' ? 1 : 0))) +
          this.getSpellCountBonus(spell);
        const orbitRadius = (isAstral ? 76 : 65) * this.getSpellSizeMult(spell);
        const orbRadius = (isSolar ? 18 : isAstral ? 15 : 10) * this.getSpellSizeMult(spell);

        for (let i = 0; i < count; i++) {
          const a = (spell.orbitAngle || 0) + (i / count) * Math.PI * 2;
          const ox = this.player.x + Math.cos(a) * orbitRadius;
          const oy = this.player.y + Math.sin(a) * orbitRadius;

          this.spatialHash.queryRadius(ox, oy, orbRadius, (enemy) => {
            if (enemy.hp <= 0) return;
            // Enforce orbital per-target hit cooldown (prevents 60Hz frame-stacking DPS)
            if ((this.satelliteHitCooldowns.get(enemy.id) || 0) > 0) return;
            this.satelliteHitCooldowns.set(enemy.id, 0.24);

            const preCrit = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
            const { damage, isCrit } = this.rollPreCritDamage(preCrit);
            this.damageEnemy(enemy, damage, isCrit, ox, oy, 80, spell.id);

            if (isSolar) {
              this.createExplosion(
                ox,
                oy,
                40 * this.getSpellSizeMult(spell),
                preCrit * 0.65,
                '#f97316',
                '#ef4444',
                spell.id,
                false,
                enemy.id
              );
              this.applyBurn(enemy, 3.0, preCrit * 0.3);
              sound.playFireball();
            } else if (isAstral) {
              const wispTarget = this.getClosestEnemy(ox, oy, 420);
              const wispAngle = wispTarget ? Math.atan2(wispTarget.y - oy, wispTarget.x - ox) : a;
              const wispSpeed = 480 * this.getSpellSpeedMult(spell);
              const summonMult = Math.max(1, this.stats.summonDamageMult) * (this.summonSurgeTimer > 0 ? 1.25 : 1);
              this.playerProjectiles.push({
                x: ox,
                y: oy,
                vx: Math.cos(wispAngle) * wispSpeed,
                vy: Math.sin(wispAngle) * wispSpeed,
                radius: 10 * this.getSpellSizeMult(spell),
                damage: Math.round(damage * 0.72 * summonMult),
                isCrit,
                pierce: 2,
                life: 1.8,
                maxLife: 1.8,
                spellId: 'astral_orbit',
                color: '#c084fc',
                glowColor: '#f3d078',
                isHoming: true,
                targetEnemyId: wispTarget?.id,
              });
            }
          });
        }
      }

      if (spell.cooldownTimer <= 0) {
        this.castSpell(spell);
        let actualCd = computeCooldown(def.baseCooldown, this.stats, spell.level);
        if (spell.infusions?.includes('temporal_haste')) {
          actualCd *= 0.78;
        }
        spell.cooldownTimer = actualCd;
      }
    }
  }

  private castSpell(spell: ActiveSpell) {
    const def = BASE_SPELLS[spell.id];
    if (!def) return;
    const sizeMult = this.getSpellSizeMult(spell);
    const speedMult = this.getSpellSpeedMult(spell);
    const extraCount = this.getSpellCountBonus(spell);

    switch (spell.id) {
      case 'energy_bolt': {
        const closestEnemies = this.getClosestEnemies(this.player.x, this.player.y, 500, 1 + Math.floor(spell.level / 3) + extraCount);
        const count = Math.max(1, closestEnemies.length);
        for (let i = 0; i < count; i++) {
          const target = closestEnemies[i];
          const angle = target
            ? Math.atan2(target.y - this.player.y, target.x - this.player.x) + (Math.random() * 0.15 - 0.075)
            : this.player.facingAngle;
          const speed = 500 * speedMult;
          const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: def.baseSize * sizeMult,
            damage,
            isCrit,
            pierce: 1 + Math.floor(spell.level / 2),
            life: 1.5,
            maxLife: 1.5,
            spellId: spell.id,
            color: def.color,
            glowColor: def.glowColor,
          });
        }
        sound.playLaser();
        break;
      }

      case 'fireball': {
        const count = 1 + extraCount;
        for (let i = 0; i < count; i++) {
          const cluster = this.getDensestCluster(this.player.x, this.player.y, 600);
          const angle = Math.atan2(cluster.y - this.player.y, cluster.x - this.player.x) + (i - (count - 1) / 2) * 0.25;
          const speed = 380 * speedMult;
          const preCrit = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
          const { damage, isCrit } = this.rollPreCritDamage(preCrit);

          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 12 * sizeMult,
            damage,
            preCritDamage: preCrit,
            isCrit,
            pierce: 1,
            life: 2.0,
            maxLife: 2.0,
            spellId: spell.id,
            color: def.color,
            glowColor: def.glowColor,
            explosionRadius: def.baseSize * (1 + spell.level * 0.1) * sizeMult,
          });
        }
        sound.playFireball();
        break;
      }

      case 'demon_equation': {
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 650, 3 + extraCount);
        const count = 3 + extraCount;
        for (let i = 0; i < count; i++) {
          const target = targets[i] || targets[0];
          const angle = target
            ? Math.atan2(target.y - this.player.y, target.x - this.player.x) + (i - 1) * 0.25
            : this.player.facingAngle + (i - 1) * 0.25;
          const speed = 440 * speedMult;
          const preCrit = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
          const { damage, isCrit } = this.rollPreCritDamage(preCrit);

          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 20 * sizeMult,
            damage,
            preCritDamage: preCrit,
            isCrit,
            pierce: 1,
            life: 2.2,
            maxLife: 2.2,
            spellId: spell.id,
            color: '#ff2200',
            glowColor: '#ffaa00',
            explosionRadius: def.baseSize * 1.5 * sizeMult,
          });
        }
        sound.playFireball();
        this.triggerCameraShake(6);
        break;
      }

      case 'spirit':
      case 'spirit_blade': {
        const isBlade = spell.id === 'spirit_blade';
        const count = (def.baseCount || 3) + Math.floor(spell.level / 2) + (this.selectedClass === 'summoner' ? 1 : 0) + extraCount;
        const { damage: baseRolled, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        const summonMult = Math.max(1, this.stats.summonDamageMult) * (this.summonSurgeTimer > 0 ? 1.25 : 1);
        const damage = Math.round(baseRolled * summonMult);
        const enemies = this.getClosestEnemies(this.player.x, this.player.y, 600, count);

        for (let i = 0; i < count; i++) {
          const target = enemies[i] || enemies[0];
          const angle = target ? Math.atan2(target.y - this.player.y, target.x - this.player.x) : (i / count) * Math.PI * 2;
          const speed = (isBlade ? 560 : 450) * speedMult;

          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: (isBlade ? 16 : 9) * sizeMult,
            damage,
            isCrit,
            pierce: isBlade ? 3 : 2,
            life: 2.2,
            maxLife: 2.2,
            spellId: spell.id,
            color: def.color,
            glowColor: def.glowColor,
            isHoming: true,
            targetEnemyId: target?.id,
          });
        }
        sound.playLaser();
        break;
      }

      case 'meteor':
      case 'war_climate': {
        const isWar = spell.id === 'war_climate';
        const count = (isWar ? 4 : (def.baseCount || 1) + Math.floor(spell.level / 4)) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 600, count);

        for (let i = 0; i < count; i++) {
          const target = targets[i] || this.getDensestCluster(this.player.x, this.player.y, 550);
          const tx = target.x + (Math.random() * 40 - 20);
          const ty = target.y + (Math.random() * 40 - 20);
          const blastR = def.baseSize * sizeMult;
          const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);

          this.createExplosion(tx, ty, blastR, preCritDmg, isWar && i % 2 === 0 ? '#38bdf8' : '#ef4444', '#f97316', spell.id);
          sound.playFireball();
          this.spatialHash.queryRadius(tx, ty, blastR, (e) => {
            if (e.hp <= 0) return;
            if (isWar && i % 2 === 0) this.applyFreeze(e, 2.5);
            else this.applyBurn(e, 4.0, preCritDmg * 0.35);
          });
        }
        this.triggerCameraShake(8);
        break;
      }

      case 'blizzard':
      case 'winter_storm': {
        const isWinter = spell.id === 'winter_storm';
        const count = (isWinter ? 8 : (def.baseCount || 6) + Math.floor(spell.level / 2)) + extraCount;
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);

        for (let i = 0; i < count; i++) {
          const rx = this.player.x + (Math.random() * 600 - 300);
          const ry = this.player.y + (Math.random() * 600 - 300);
          const blastR = def.baseSize * sizeMult;
          this.createExplosion(rx, ry, blastR, preCritDmg, '#7dd3fc', '#ffffff', spell.id);
          this.spatialHash.queryRadius(rx, ry, blastR, (e) => {
            if (e.hp <= 0) return;
            this.applyFreeze(e, isWinter ? 3.0 : 1.8);
          });
        }
        sound.playFreeze();
        break;
      }

      case 'incineration':
      case 'flame_strike': {
        const nearest = this.getClosestEnemy(this.player.x, this.player.y, 500);
        const angle = nearest ? Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x) : this.player.facingAngle;

        this.activeZones.push({
          spellId: spell.id,
          x: this.player.x,
          y: this.player.y,
          radius: (def.baseSize || 40) * 3 * sizeMult,
          damage: calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level),
          life: (def.baseDuration || 1.8) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 1.8) * this.stats.durationMultiplier,
          color: def.color,
          glowColor: def.glowColor,
          tickTimer: 0.2,
          angle,
          coneAngle: Math.PI / 3,
        });
        sound.playFireball();
        break;
      }

      case 'tsunami':
      case 'great_rift': {
        const isRift = spell.id === 'great_rift';
        const cluster = this.getDensestCluster(this.player.x, this.player.y, 600);
        const angle = Math.atan2(cluster.y - this.player.y, cluster.x - this.player.x);
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const edist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
          if (edist <= 450) {
            const eAngle = Math.atan2(e.y - this.player.y, e.x - this.player.x);
            let diff = Math.abs(angle - eAngle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < Math.PI / 3) {
              this.damageEnemy(e, damage, isCrit, this.player.x, this.player.y, 140, spell.id);
              if (isRift) this.applyFreeze(e, 3.5);
            }
          }
        }
        this.triggerCameraShake(7);
        sound.playNoiseWithSynth(0.4, 90, 'triangle');
        break;
      }

      case 'cyclone':
      case 'void':
      case 'frost_storm': {
        const isVoid = spell.id === 'void';
        const target = this.getClosestEnemy(this.player.x, this.player.y, 450);
        const spawnX = target ? target.x : this.player.x + (Math.random() * 80 - 40);
        const spawnY = target ? target.y : this.player.y + (Math.random() * 80 - 40);
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);

        this.activeZones.push({
          spellId: spell.id,
          x: spawnX,
          y: spawnY,
          radius: def.baseSize * sizeMult,
          damage: preCritDmg,
          life: (def.baseDuration || 4.5) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 4.5) * this.stats.durationMultiplier,
          color: def.color,
          glowColor: def.glowColor,
          tickTimer: isVoid ? 0.18 : 0.25,
          pullStrength: isVoid ? 140 : 45,
          applyFreeze: spell.id === 'frost_storm',
        });

        if (isVoid) {
          sound.playNoiseWithSynth(0.4, 70, 'sawtooth');
          this.triggerCameraShake(8);
        }
        break;
      }

      case 'thunderstorm': {
        const count = (def.baseCount || 2) + Math.floor(spell.level / 3) + extraCount;
        const enemies = this.getClosestEnemies(this.player.x, this.player.y, 500, count);

        for (let i = 0; i < count; i++) {
          const target = enemies[i];
          const tx = target ? target.x : this.player.x + (Math.random() * 400 - 200);
          const ty = target ? target.y : this.player.y + (Math.random() * 400 - 200);
          this.createLightningStrike(tx, ty - 450, tx, ty, '#facc15');
          const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
          this.createExplosion(tx, ty, def.baseSize * sizeMult, preCritDmg, '#facc15', '#ffffff', spell.id);
          if (target) this.applyShock(target, 1.2, preCritDmg * 0.3);
        }
        sound.playLightning();
        this.triggerCameraShake(5);
        break;
      }

      case 'electric_zone': {
        const radius = def.baseSize * (1 + spell.level * 0.1) * sizeMult;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
          if (dist < radius + enemy.radius) {
            this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 40, spell.id);
          }
        }
        break;
      }

      case 'current_overload': {
        const radius = def.baseSize * sizeMult;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        const targets = this.getClosestEnemies(this.player.x, this.player.y, radius + 100, 8 + extraCount);

        for (const enemy of targets) {
          this.createLightningStrike(this.player.x, this.player.y, enemy.x, enemy.y, '#818cf8');
          this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 60, spell.id);
          this.applyShock(enemy, 1.0, damage * 0.25);
        }
        if (targets.length > 0) sound.playLightning();
        break;
      }

      case 'flash_shock': {
        const target = this.getClosestEnemy(this.player.x, this.player.y, 500);
        const angle = target ? Math.atan2(target.y - this.player.y, target.x - this.player.x) : Math.PI / 4;
        const x1 = this.player.x - Math.cos(angle) * 700;
        const y1 = this.player.y - Math.sin(angle) * 700;
        const x2 = this.player.x + Math.cos(angle) * 700;
        const y2 = this.player.y + Math.sin(angle) * 700;

        this.createLightningStrike(x1, y1, x2, y2, '#ffffff');
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          const distToLine = this.distPointToSegment(enemy.x, enemy.y, x1, y1, x2, y2);
          if (distToLine < enemy.radius + 26 * sizeMult) {
            this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 110, spell.id);
          }
        }
        sound.playFlashShock();
        this.triggerCameraShake(7);
        break;
      }

      case 'frenzy': {
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 500, 4 + extraCount);
        for (let i = 0; i < 4 + extraCount; i++) {
          const t = targets[i] || targets[0];
          const angle = t ? Math.atan2(t.y - this.player.y, t.x - this.player.x) + (i - 1.5) * 0.3 : (i * Math.PI) / 4;
          const x1 = this.player.x - Math.cos(angle) * 650;
          const y1 = this.player.y - Math.sin(angle) * 650;
          const x2 = this.player.x + Math.cos(angle) * 650;
          const y2 = this.player.y + Math.sin(angle) * 650;

          this.createLightningStrike(x1, y1, x2, y2, '#67e8f9');
          const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

          for (const enemy of this.enemies) {
            if (enemy.hp <= 0) continue;
            const dist = this.distPointToSegment(enemy.x, enemy.y, x1, y1, x2, y2);
            if (dist < enemy.radius + 28 * sizeMult) {
              this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 130, spell.id);
            }
          }
        }
        sound.playFlashShock();
        this.triggerCameraShake(9);
        break;
      }

      case 'frost_nova': {
        const radius = def.baseSize * (1 + spell.level * 0.08) * sizeMult;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
          if (dist < radius + enemy.radius) {
            this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 80, spell.id);
            this.applyFreeze(enemy, 2.8);
          }
        }
        sound.playFreeze();
        break;
      }

      case 'magic_circle': {
        const radius = def.baseSize * sizeMult;
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        this.activeZones.push({
          spellId: spell.id,
          x: this.player.x,
          y: this.player.y,
          radius,
          damage: preCritDmg,
          life: (def.baseDuration || 3.5) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 3.5) * this.stats.durationMultiplier,
          color: '#eab308',
          glowColor: '#ca8a04',
          tickTimer: 0.5,
          isMagicCircle: true,
        });
        sound.playNoiseWithSynth(0.3, 220, 'sine');
        break;
      }

      case 'arcane_ray': {
        const target = this.getClosestEnemy(this.player.x, this.player.y, 600);
        const angle = target ? Math.atan2(target.y - this.player.y, target.x - this.player.x) : this.player.facingAngle;
        const x2 = this.player.x + Math.cos(angle) * 500;
        const y2 = this.player.y + Math.sin(angle) * 500;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          const dist = this.distPointToSegment(enemy.x, enemy.y, this.player.x, this.player.y, x2, y2);
          if (dist < enemy.radius + 18 * sizeMult) {
            this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 50, spell.id);
          }
        }
        this.createLightningStrike(this.player.x, this.player.y, x2, y2, '#ec4899');
        sound.playLaser();
        break;
      }

      case 'lightning_breath': {
        const target = this.getClosestEnemy(this.player.x, this.player.y, 600);
        const angle = target ? Math.atan2(target.y - this.player.y, target.x - this.player.x) : this.player.facingAngle;
        const x2 = this.player.x + Math.cos(angle) * 540;
        const y2 = this.player.y + Math.sin(angle) * 540;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          const dist = this.distPointToSegment(enemy.x, enemy.y, this.player.x, this.player.y, x2, y2);
          if (dist < enemy.radius + 28 * sizeMult) {
            this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 60, spell.id);
            this.applyShock(enemy, 1.2, damage * 0.3);
          }
        }
        this.createLightningStrike(this.player.x, this.player.y, x2, y2, '#38bdf8');
        sound.playLightning();
        break;
      }

      case 'celestial_ray': {
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + this.runTime * 1.2;
          const x2 = this.player.x + Math.cos(a) * 520;
          const y2 = this.player.y + Math.sin(a) * 520;
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0) continue;
            const dist = this.distPointToSegment(enemy.x, enemy.y, this.player.x, this.player.y, x2, y2);
            if (dist < enemy.radius + 16 * sizeMult) {
              this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 60, spell.id);
            }
          }
          this.createLightningStrike(this.player.x, this.player.y, x2, y2, '#fef08a');
        }
        sound.playLaser();
        break;
      }

      // --- 6 NEW EXPANSION BASE SPELLS ---
      case 'gravity_well': {
        const cluster = this.getDensestCluster(this.player.x, this.player.y, 480);
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        this.activeZones.push({
          spellId: 'gravity_well',
          x: cluster.x,
          y: cluster.y,
          radius: def.baseSize * sizeMult,
          damage: preCritDmg,
          life: (def.baseDuration || 3.2) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 3.2) * this.stats.durationMultiplier,
          color: '#a855f7',
          glowColor: '#581c87',
          tickTimer: 0.3,
          pullStrength: 165,
          implodeOnEnd: true,
        });
        sound.playNoiseWithSynth(0.25, 95, 'sawtooth');
        break;
      }

      case 'chain_arc': {
        const bounces = (def.baseCount || 4) + Math.floor(spell.level / 2) + extraCount;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        const hitIds = new Set<number>();
        let prevX = this.player.x;
        let prevY = this.player.y;

        for (let b = 0; b < bounces; b++) {
          let nextTarget: Enemy | null = null;
          let minD = 280;
          this.spatialHash.queryRadius(prevX, prevY, minD, (e) => {
            if (e.hp <= 0 || e.isDying || hitIds.has(e.id)) return;
            const d = Math.hypot(e.x - prevX, e.y - prevY);
            if (d < minD) {
              minD = d;
              nextTarget = e;
            }
          });
          if (!nextTarget) break;
          const target: Enemy = nextTarget;
          hitIds.add(target.id);
          this.createLightningStrike(prevX, prevY, target.x, target.y, '#fde047');
          this.damageEnemy(target, Math.round(damage * Math.pow(0.9, b)), isCrit, prevX, prevY, 45, spell.id);
          this.applyShock(target, 1.0, damage * 0.2);
          prevX = target.x;
          prevY = target.y;
        }
        if (hitIds.size > 0) sound.playLightning();
        break;
      }

      case 'permafrost_field': {
        const cluster = this.getDensestCluster(this.player.x, this.player.y, 440);
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        this.activeZones.push({
          spellId: 'permafrost_field',
          x: cluster.x,
          y: cluster.y,
          radius: def.baseSize * sizeMult,
          damage: preCritDmg,
          life: (def.baseDuration || 4.0) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 4.0) * this.stats.durationMultiplier,
          color: '#7dd3fc',
          glowColor: '#0284c7',
          tickTimer: 0.35,
          applyFreeze: true,
        });
        sound.playFreeze();
        break;
      }

      case 'aegis_ward': {
        const radius = def.baseSize * sizeMult;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        this.spatialHash.queryRadius(this.player.x, this.player.y, radius, (enemy) => {
          this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 90, spell.id);
        });
        const shieldGain = 6 + spell.level * 2;
        this.stats.maxShield = Math.max(this.stats.maxShield, 32 + spell.level * 6);
        this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + shieldGain);
        sound.playHealthPickup();
        break;
      }

      case 'phantom_blades': {
        const count = (def.baseCount || 2) + Math.floor(spell.level / 2) + extraCount;
        const nearest = this.getClosestEnemy(this.player.x, this.player.y, 420);
        const baseAngle = nearest ? Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x) : this.player.facingAngle;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const angle = baseAngle + (i - (count - 1) / 2) * 0.45;
          const speed = 480 * speedMult;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 17 * sizeMult,
            damage,
            isCrit,
            pierce: 4,
            life: 0.9,
            maxLife: 0.9,
            spellId: 'phantom_blades',
            color: '#f87171',
            glowColor: '#b91c1c',
          });
        }
        sound.playFlashShock();
        break;
      }

      case 'chronos_rift': {
        const count = (def.baseCount || 2) + Math.floor(spell.level / 3) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 460, count);
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const t = targets[i];
          const tx = t ? t.x : this.player.x + (Math.random() * 300 - 150);
          const ty = t ? t.y : this.player.y + (Math.random() * 300 - 150);
          if (t) t.slowTimer = Math.max(t.slowTimer, 1.2);
          this.delayedDetonations.push({
            x: tx,
            y: ty,
            radius: def.baseSize * sizeMult,
            damage: preCritDmg,
            timer: 0.65,
            color: '#67e8f9',
            spellId: 'chronos_rift',
          });
        }
        sound.playFreeze();
        break;
      }

      // --- 15 NEW MAGIC FUSIONS ---
      case 'supernova': {
        const count = (def.baseCount || 2) + extraCount;
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const cluster = this.getDensestCluster(this.player.x, this.player.y, 520);
          const tx = cluster.x + (i === 0 ? 0 : (Math.random() - 0.5) * 180);
          const ty = cluster.y + (i === 0 ? 0 : (Math.random() - 0.5) * 180);
          this.activeZones.push({
            spellId: 'supernova',
            x: tx,
            y: ty,
            radius: def.baseSize * sizeMult,
            damage: preCritDmg * 0.42,
            life: (def.baseDuration || 2.0) * this.stats.durationMultiplier,
            maxLife: (def.baseDuration || 2.0) * this.stats.durationMultiplier,
            color: def.color,
            glowColor: def.glowColor,
            tickTimer: 0.24,
            pullStrength: 210,
            implodeOnEnd: true,
          });
          this.createExplosion(tx, ty, def.baseSize * 0.68 * sizeMult, preCritDmg * 0.55, '#ff6b35', '#c084fc', 'supernova');
        }
        sound.playFireball();
        this.triggerCameraShake(8);
        break;
      }

      case 'railgun': {
        const count = (def.baseCount || 2) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 620, count);
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const t = targets[i] || targets[0];
          const angle = t
            ? Math.atan2(t.y - this.player.y, t.x - this.player.x) + (i - (count - 1) / 2) * 0.14
            : this.player.facingAngle + (i - (count - 1) / 2) * 0.14;
          const x2 = this.player.x + Math.cos(angle) * 680;
          const y2 = this.player.y + Math.sin(angle) * 680;
          this.createLightningStrike(this.player.x, this.player.y, x2, y2, '#38bdf8');
          const speed = 900 * speedMult;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 18 * sizeMult,
            damage,
            isCrit,
            pierce: 18,
            life: 0.85,
            maxLife: 0.85,
            spellId: 'railgun',
            color: def.color,
            glowColor: def.glowColor,
          });
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0) continue;
            const d = this.distPointToSegment(enemy.x, enemy.y, this.player.x, this.player.y, x2, y2);
            if (d < enemy.radius + def.baseSize * sizeMult) {
              this.damageEnemy(enemy, Math.round(damage * 0.55), isCrit, this.player.x, this.player.y, 85, 'railgun');
              this.applyShock(enemy, 1.2, damage * 0.25);
            }
          }
        }
        sound.playLaser();
        this.triggerCameraShake(5);
        break;
      }

      case 'meissner_field': {
        const radius = def.baseSize * sizeMult;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        let shockedCount = 0;
        this.spatialHash.queryRadius(this.player.x, this.player.y, radius, (enemy) => {
          if (enemy.hp <= 0) return;
          this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 45, 'meissner_field');
          this.applyShock(enemy, 1.0, damage * 0.2);
          enemy.slowTimer = Math.max(enemy.slowTimer, 1.4);
          if (Math.random() < 0.25) this.applyFreeze(enemy, 1.1);
          if (shockedCount < 3 && Math.random() < 0.35) {
            shockedCount++;
            this.createLightningStrike(this.player.x, this.player.y, enemy.x, enemy.y, '#67e8f9');
          }
        });
        break;
      }

      case 'heavenly_wrath': {
        const count = (def.baseCount || 5) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 560, count);
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const target = targets[i];
          const tx = target ? target.x : this.player.x + (Math.random() * 440 - 220);
          const ty = target ? target.y : this.player.y + (Math.random() * 440 - 220);
          this.createLightningStrike(tx, ty - 500, tx, ty, '#fde047');
          this.createExplosion(tx, ty, def.baseSize * sizeMult, preCritDmg, '#fde047', '#fff5e4', 'heavenly_wrath');
          if (target) this.applyShock(target, 1.4, preCritDmg * 0.3);
        }
        this.stats.maxShield = Math.max(this.stats.maxShield, 42);
        this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + 4 + spell.level * 2);
        sound.playLightning();
        this.triggerCameraShake(7);
        break;
      }

      case 'abyssal_tide': {
        const cluster = this.getDensestCluster(this.player.x, this.player.y, 560);
        const angle = Math.atan2(cluster.y - this.player.y, cluster.x - this.player.x);
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const edist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
          if (edist <= 470) {
            const eAngle = Math.atan2(e.y - this.player.y, e.x - this.player.x);
            let diff = Math.abs(angle - eAngle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < Math.PI / 2.8) {
              this.damageEnemy(e, damage, isCrit, this.player.x, this.player.y, 160, 'abyssal_tide');
              e.slowTimer = Math.max(e.slowTimer, 2.0);
            }
          }
        }
        const preCritZone = calculatePreCritSpellDamage(def.baseDamage * 0.42, this.stats, spell.level);
        this.activeZones.push({
          spellId: 'abyssal_tide',
          x: cluster.x,
          y: cluster.y,
          radius: def.baseSize * sizeMult,
          damage: preCritZone,
          life: (def.baseDuration || 3.4) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 3.4) * this.stats.durationMultiplier,
          color: def.color,
          glowColor: def.glowColor,
          tickTimer: 0.26,
          pullStrength: 165,
          implodeOnEnd: true,
        });
        this.triggerCameraShake(8);
        sound.playNoiseWithSynth(0.42, 85, 'triangle');
        break;
      }

      case 'chrono_overload': {
        const circleR = def.baseSize * sizeMult;
        const preCritZone = calculatePreCritSpellDamage(def.baseDamage * 0.45, this.stats, spell.level);
        this.activeZones.push({
          spellId: 'chrono_overload',
          x: this.player.x,
          y: this.player.y,
          radius: circleR,
          damage: preCritZone,
          life: (def.baseDuration || 4.0) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 4.0) * this.stats.durationMultiplier,
          color: def.color,
          glowColor: def.glowColor,
          tickTimer: 0.4,
          isMagicCircle: true,
        });
        const count = (def.baseCount || 4) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 500, count);
        const preCritBomb = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const t = targets[i];
          const tx = t ? t.x : this.player.x + Math.cos((i / count) * Math.PI * 2) * 180;
          const ty = t ? t.y : this.player.y + Math.sin((i / count) * Math.PI * 2) * 180;
          if (t) this.applyFreeze(t, 1.3);
          this.delayedDetonations.push({
            x: tx,
            y: ty,
            radius: 75 * sizeMult,
            damage: preCritBomb,
            timer: 0.55,
            color: '#67e8f9',
            spellId: 'chrono_overload',
          });
        }
        sound.playFreeze();
        break;
      }

      case 'judgment_blades': {
        const count = (def.baseCount || 6) + extraCount;
        const nearest = this.getClosestEnemy(this.player.x, this.player.y, 460);
        const baseAngle = nearest ? Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x) : this.player.facingAngle;
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const angle = baseAngle + (i - (count - 1) / 2) * 0.24;
          const speed = 560 * speedMult;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 20 * sizeMult,
            damage,
            isCrit,
            pierce: 6,
            life: 1.15,
            maxLife: 1.15,
            spellId: 'judgment_blades',
            color: def.color,
            glowColor: def.glowColor,
          });
        }
        this.stats.maxShield = Math.max(this.stats.maxShield, 38);
        this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + 4);
        sound.playFlashShock();
        break;
      }

      case 'plasma_inferno': {
        const nearest = this.getClosestEnemy(this.player.x, this.player.y, 520);
        const angle = nearest ? Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x) : this.player.facingAngle;
        this.activeZones.push({
          spellId: 'plasma_inferno',
          x: this.player.x,
          y: this.player.y,
          radius: (def.baseSize || 48) * 3.1 * sizeMult,
          damage: calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level),
          life: (def.baseDuration || 2.2) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 2.2) * this.stats.durationMultiplier,
          color: def.color,
          glowColor: def.glowColor,
          tickTimer: 0.18,
          angle,
          coneAngle: Math.PI / 2.6,
        });
        sound.playFireball();
        break;
      }

      case 'astral_orbit': {
        // Primary 6 orbiting moons are handled in updateSpells; cast releases bonus homing astral wisps
        const count = 2 + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 550, count);
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        const summonMult = Math.max(1, this.stats.summonDamageMult) * (this.summonSurgeTimer > 0 ? 1.25 : 1);
        for (let i = 0; i < count; i++) {
          const target = targets[i] || targets[0];
          const angle = target ? Math.atan2(target.y - this.player.y, target.x - this.player.x) : (i / count) * Math.PI * 2;
          const speed = 500 * speedMult;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 12 * sizeMult,
            damage: Math.round(damage * summonMult),
            isCrit,
            pierce: 3,
            life: 2.0,
            maxLife: 2.0,
            spellId: 'astral_orbit',
            color: def.color,
            glowColor: def.glowColor,
            isHoming: true,
            targetEnemyId: target?.id,
          });
        }
        sound.playLaser();
        break;
      }

      case 'crimson_scythe': {
        const count = (def.baseCount || 5) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 580, count);
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        const summonMult = Math.max(1, this.stats.summonDamageMult) * (this.summonSurgeTimer > 0 ? 1.25 : 1);
        for (let i = 0; i < count; i++) {
          const t = targets[i] || targets[0];
          const angle = t ? Math.atan2(t.y - this.player.y, t.x - this.player.x) : (i / count) * Math.PI * 2;
          const speed = 540 * speedMult;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 19 * sizeMult,
            damage: Math.round(damage * summonMult),
            isCrit,
            pierce: 7,
            life: 2.0,
            maxLife: 2.0,
            spellId: 'crimson_scythe',
            color: def.color,
            glowColor: def.glowColor,
            isHoming: true,
            targetEnemyId: t?.id,
          });
        }
        sound.playFlashShock();
        break;
      }

      case 'zero_singularity': {
        const cluster = this.getDensestCluster(this.player.x, this.player.y, 480);
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        this.activeZones.push({
          spellId: 'zero_singularity',
          x: cluster.x,
          y: cluster.y,
          radius: def.baseSize * sizeMult,
          damage: preCritDmg,
          life: (def.baseDuration || 3.6) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 3.6) * this.stats.durationMultiplier,
          color: def.color,
          glowColor: def.glowColor,
          tickTimer: 0.24,
          pullStrength: 185,
          applyFreeze: true,
          implodeOnEnd: true,
        });
        this.spatialHash.queryRadius(cluster.x, cluster.y, def.baseSize * sizeMult, (e) => {
          if (e.hp > 0) this.applyFreeze(e, 2.2);
        });
        sound.playFreeze();
        break;
      }

      case 'tempest_lance': {
        const count = (def.baseCount || 3) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 580, count);
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const t = targets[i] || targets[0];
          const angle = t
            ? Math.atan2(t.y - this.player.y, t.x - this.player.x) + (i - (count - 1) / 2) * 0.2
            : this.player.facingAngle + (i - (count - 1) / 2) * 0.25;
          const x2 = this.player.x + Math.cos(angle) * 650;
          const y2 = this.player.y + Math.sin(angle) * 650;
          this.createLightningStrike(this.player.x, this.player.y, x2, y2, '#fef08a');
          const speed = 780 * speedMult;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 18 * sizeMult,
            damage,
            isCrit,
            pierce: 10,
            life: 0.9,
            maxLife: 0.9,
            spellId: 'tempest_lance',
            color: def.color,
            glowColor: def.glowColor,
          });
          for (const enemy of this.enemies) {
            if (enemy.hp <= 0) continue;
            const d = this.distPointToSegment(enemy.x, enemy.y, this.player.x, this.player.y, x2, y2);
            if (d < enemy.radius + def.baseSize * sizeMult) {
              this.damageEnemy(enemy, Math.round(damage * 0.6), isCrit, this.player.x, this.player.y, 95, 'tempest_lance');
              this.applyShock(enemy, 1.4, damage * 0.3);
            }
          }
        }
        sound.playLightning();
        this.triggerCameraShake(7);
        break;
      }

      case 'eternal_glacier': {
        const count = (def.baseCount || 3) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 500, count);
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        for (let i = 0; i < count; i++) {
          const t = targets[i];
          const tx = t ? t.x : this.player.x + (Math.random() * 440 - 220);
          const ty = t ? t.y : this.player.y + (Math.random() * 440 - 220);
          this.activeZones.push({
            spellId: 'eternal_glacier',
            x: tx,
            y: ty,
            radius: def.baseSize * sizeMult,
            damage: preCritDmg * 0.45,
            life: (def.baseDuration || 4.5) * this.stats.durationMultiplier,
            maxLife: (def.baseDuration || 4.5) * this.stats.durationMultiplier,
            color: def.color,
            glowColor: def.glowColor,
            tickTimer: 0.3,
            applyFreeze: true,
            implodeOnEnd: true,
          });
          this.createExplosion(tx, ty, def.baseSize * 0.65 * sizeMult, preCritDmg * 0.75, '#bae6fd', '#0284c7', 'eternal_glacier');
        }
        sound.playFreeze();
        break;
      }

      case 'paradox_echo': {
        const count = (def.baseCount || 4) + extraCount;
        const targets = this.getClosestEnemies(this.player.x, this.player.y, 560, count);
        const preCrit = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        const { damage, isCrit } = this.rollPreCritDamage(preCrit);
        for (let i = 0; i < count; i++) {
          const t = targets[i] || targets[0];
          const angle = t
            ? Math.atan2(t.y - this.player.y, t.x - this.player.x) + (Math.random() - 0.5) * 0.14
            : this.player.facingAngle + (i - (count - 1) / 2) * 0.22;
          const speed = 590 * speedMult;
          this.playerProjectiles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 13 * sizeMult,
            damage,
            preCritDamage: preCrit,
            isCrit,
            pierce: 2,
            life: 1.5,
            maxLife: 1.5,
            spellId: 'paradox_echo',
            color: def.color,
            glowColor: def.glowColor,
            explosionRadius: def.baseSize * sizeMult,
            isHoming: true,
            targetEnemyId: t?.id,
          });
        }
        sound.playLaser();
        break;
      }

      case 'seraphic_halo': {
        const radius = def.baseSize * sizeMult;
        const preCritDmg = calculatePreCritSpellDamage(def.baseDamage, this.stats, spell.level);
        this.activeZones.push({
          spellId: 'seraphic_halo',
          x: this.player.x,
          y: this.player.y,
          radius,
          damage: preCritDmg * 0.55,
          life: (def.baseDuration || 4.0) * this.stats.durationMultiplier,
          maxLife: (def.baseDuration || 4.0) * this.stats.durationMultiplier,
          color: def.color,
          glowColor: def.glowColor,
          tickTimer: 0.35,
          isMagicCircle: true,
        });
        const { damage, isCrit } = calculateDamage(def.baseDamage, this.stats, spell.level);
        this.spatialHash.queryRadius(this.player.x, this.player.y, radius, (enemy) => {
          if (enemy.hp <= 0) return;
          this.damageEnemy(enemy, damage, isCrit, this.player.x, this.player.y, 110, 'seraphic_halo');
        });
        this.stats.maxShield = Math.max(this.stats.maxShield, 45);
        this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + 6);
        const healAmt = Math.max(2, Math.round(this.stats.maxHp * 0.014));
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + healAmt);
        sound.playHealthPickup();
        break;
      }
    }
  }

  private spawnSummonAlly(
    kind: SummonKind,
    x: number,
    y: number,
    duration: number,
    spec?: SpiritContractSpec,
    undeadSource?: UndeadConversionSource
  ) {
    const labelMap: Record<SummonKind, string> = {
      fire_spirit_common: 'Espírito Fogo',
      fire_spirit_elite: 'Ígnis Elite',
      fire_spirit_king: 'Rei Fogo',
      stone_spirit_common: 'Espírito Pedra',
      stone_spirit_elite: 'Monolito Elite',
      stone_spirit_king: 'Rei Pedra',
      god_of_spirits: 'Deus dos Espíritos',
      wisp_familiar: 'Familiar Espectral',
      skeleton_warrior: 'Guerreiro Morto-Vivo',
      skeleton_archer: 'Arqueiro Espectral',
      bone_knight: 'Cavaleiro Morto-Vivo',
      arcane_turret: 'Torre Arcana',
      chronos_clone: 'Clone Temporal',
      guardian_sentinel: 'Sentinela Celeste',
    };

    const baseDamage = spec
      ? spec.damage
      : kind === 'god_of_spirits'
      ? 520
      : kind === 'guardian_sentinel'
      ? 145
      : kind === 'bone_knight'
      ? 110
      : kind === 'arcane_turret'
      ? 72
      : kind === 'chronos_clone'
      ? 68
      : kind === 'wisp_familiar'
      ? 38
      : kind === 'skeleton_archer'
      ? 52
      : 60;

    const spiritSpec = getSpiritBehaviorSpec(kind);
    const undeadConv = isUndeadSummonKind(kind)
      ? resolveUndeadConversion(
          kind as 'skeleton_warrior' | 'skeleton_archer' | 'bone_knight',
          undeadSource
        )
      : undefined;
    const undeadSpec = undeadConv
      ? getUndeadArchetypeSpec(kind, undeadConv.archetype)
      : undefined;
    const hoverPhase = (this.nextSummonId * 1.37) % (Math.PI * 2);

    this.summonedAllies.push({
      id: this.nextSummonId++,
      kind,
      x,
      y,
      hp: 180,
      maxHp: 180,
      damage: baseDamage,
      attackCooldown: spiritSpec ? 0.35 + spiritSpec.rank * 0.08 : undeadSpec ? 0.28 : 0.2,
      life: duration > 0 ? duration * this.stats.summonDurationMult : -1,
      maxLife: duration > 0 ? duration * this.stats.summonDurationMult : -1,
      orbitAngle: Math.random() * Math.PI * 2,
      color:
        spec?.color ||
        spiritSpec?.primaryColor ||
        undeadConv?.accentColor ||
        (kind === 'wisp_familiar' ? '#c084fc' : '#34d399'),
      label: undeadConv?.label || labelMap[kind] || 'Invocação',
      spawnTimer: spiritSpec?.spawnDuration ?? undeadSpec?.spawnDuration,
      castTimer: 0,
      castMaxTimer: spiritSpec?.castWindupDuration,
      facingX: 1,
      castCount: 0,
      hoverPhase,
      elevationY: 0,
      undeadArchetype: undeadConv?.archetype,
      undeadTierRank: undeadConv?.rank,
      sourceEnemyType: undeadSource?.enemyType,
      sourceEnemyRace: undeadSource?.enemyRace,
      sourceEnemyTier: undeadSource?.enemyTier,
      sourceAccentColor: undeadConv?.accentColor,
      isMoving: false,
      attackTimer: 0,
      attackMaxTimer: undeadSpec?.attackWindupDuration,
      attackAngle: 0,
    });

    if (spiritSpec) {
      // Dramatic summoning entrance shockwave + swirling elemental motes
      this.spawnSpiritShockwave(
        x,
        y + 10,
        42 + spiritSpec.rank * 24,
        0.55 + spiritSpec.rank * 0.12,
        spiritSpec.secondaryColor,
        spiritSpec.glowColor,
        'summon'
      );
      const burstCount = 10 + spiritSpec.rank * 6;
      for (let p = 0; p < burstCount; p++) {
        const a = (p / burstCount) * Math.PI * 2 + Math.random() * 0.3;
        const spd = 45 + Math.random() * (55 + spiritSpec.rank * 25);
        this.particleSystem.emit(
          x,
          y,
          Math.cos(a) * spd,
          Math.sin(a) * spd - 35,
          2.5 + spiritSpec.rank * 0.7,
          p % 2 === 0 ? spiritSpec.primaryColor : spiritSpec.secondaryColor,
          0.45 + Math.random() * 0.35,
          'spark',
          spiritSpec.glowColor
        );
      }
      if (spiritSpec.rank >= 3) {
        this.triggerCameraShake(spiritSpec.rank === 4 ? 10 : 5);
      }
    } else if (undeadSpec && undeadConv) {
      // Necromantic grave-rise shockwave + earth/bone shards & rising soul wisps
      this.spawnSpiritShockwave(
        x,
        y + 12,
        28 + undeadSpec.rank * 16,
        0.48 + undeadSpec.rank * 0.08,
        undeadConv.accentColor,
        '#064e3b',
        'summon'
      );
      const count = 8 + undeadSpec.rank * 5;
      for (let p = 0; p < count; p++) {
        const isBone = p % 3 === 0;
        const a = (p / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 24 + Math.random() * (34 + undeadSpec.rank * 14);
        this.particleSystem.emit(
          x + (Math.random() - 0.5) * 18,
          y + 10,
          Math.cos(a) * spd * 0.7,
          -32 - Math.random() * (38 + undeadSpec.rank * 16),
          isBone ? 2.6 : 2.1 + undeadSpec.rank * 0.4,
          isBone ? '#d9cbb3' : undeadConv.accentColor,
          0.38 + Math.random() * 0.28,
          isBone ? 'ink_splatter' : 'void_mote',
          undeadConv.accentColor
        );
      }
      if (undeadSpec.rank >= 3) {
        this.triggerCameraShake(4);
      }
    }
  }

  private spawnSpiritShockwave(
    x: number,
    y: number,
    radius: number,
    maxLife: number,
    color: string,
    glowColor: string,
    kind: SpiritShockwave['kind']
  ) {
    if (this.spiritShockwaves.length >= 28) {
      this.spiritShockwaves.shift();
    }
    this.spiritShockwaves.push({ x, y, radius, life: maxLife, maxLife, color, glowColor, kind });
  }

  private spawnSpiritPillar(
    x: number,
    y: number,
    radius: number,
    damage: number,
    color: string,
    glowColor: string,
    variant: SpiritPillar['variant'],
    delay: number,
    isCrit: boolean,
    applySlow: boolean,
    applyBurn: boolean
  ) {
    if (this.spiritPillars.length >= 22) {
      this.spiritPillars.shift();
    }
    const maxTimer = delay + 0.34;
    this.spiritPillars.push({
      x,
      y,
      radius,
      damage,
      timer: maxTimer,
      maxTimer,
      detonated: false,
      color,
      glowColor,
      variant,
      isCrit,
      applySlow,
      applyBurn,
    });
  }

  private updateSpiritEffects(dt: number) {
    for (let i = this.spiritShockwaves.length - 1; i >= 0; i--) {
      const sw = this.spiritShockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.spiritShockwaves.splice(i, 1);
      }
    }

    for (let i = this.spiritPillars.length - 1; i >= 0; i--) {
      const pl = this.spiritPillars[i];
      pl.timer -= dt;
      const progress = 1 - Math.max(0, pl.timer) / Math.max(0.05, pl.maxTimer);
      if (!pl.detonated && progress >= 0.62) {
        pl.detonated = true;
        const sizeMult = this.stats.sizeMultiplier;
        const r = pl.radius * sizeMult;
        this.spatialHash.queryRadius(pl.x, pl.y, r, (enemy) => {
          if (enemy.hp <= 0 || enemy.isDying) return;
          this.damageEnemy(
            enemy,
            Math.round(pl.damage),
            pl.isCrit,
            pl.x,
            pl.y,
            pl.variant === 'stone' ? 145 : 95,
            undefined,
            pl.variant === 'divine' ? 'electric' : pl.variant === 'fire' ? 'fire' : 'arcane'
          );
          if (pl.applySlow) enemy.slowTimer = Math.max(enemy.slowTimer, pl.variant === 'stone' ? 2.4 : 1.5);
          if (pl.applyBurn) this.applyBurn(enemy, 3.5, Math.max(1, pl.damage * 0.25));
        });
        this.spawnSpiritShockwave(
          pl.x,
          pl.y,
          r * 1.12,
          0.42,
          pl.color,
          pl.glowColor,
          pl.variant === 'stone' ? 'seismic' : pl.variant === 'divine' ? 'divine' : 'solar'
        );
        for (let p = 0; p < 12; p++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 60 + Math.random() * (r * 1.9);
          this.particleSystem.emit(
            pl.x,
            pl.y,
            Math.cos(a) * spd,
            Math.sin(a) * spd - 45,
            3 + Math.random() * 2.5,
            p % 2 === 0 ? pl.color : '#fffdf5',
            0.35 + Math.random() * 0.2,
            'spark',
            pl.glowColor
          );
        }
        if (pl.variant === 'stone') {
          this.triggerCameraShake(5);
        } else {
          sound.playFireball();
        }
      }
      if (pl.timer <= 0) {
        this.spiritPillars.splice(i, 1);
      }
    }
  }

  private updateSummonedAllies(dt: number) {
    const surgeMult = this.summonSurgeTimer > 0 ? 1.25 : 1.0;

    // Pre-group Elementalist spirit ring slots for clean non-overlapping escort formation
    const ringTotals: Record<'inner' | 'mid' | 'flank' | 'crown', number> = {
      inner: 0,
      mid: 0,
      flank: 0,
      crown: 0,
    };
    const ringCursor: Record<'inner' | 'mid' | 'flank' | 'crown', number> = {
      inner: 0,
      mid: 0,
      flank: 0,
      crown: 0,
    };
    const undeadRingTotals: Record<'vanguard' | 'backline' | 'guard', number> = {
      vanguard: 0,
      backline: 0,
      guard: 0,
    };
    const undeadRingCursor: Record<'vanguard' | 'backline' | 'guard', number> = {
      vanguard: 0,
      backline: 0,
      guard: 0,
    };
    for (const ally of this.summonedAllies) {
      const sp = getSpiritBehaviorSpec(ally.kind);
      if (sp) ringTotals[sp.orbitRing]++;
      if (isUndeadSummonKind(ally.kind)) {
        const uSp = getUndeadArchetypeSpec(ally.kind, ally.undeadArchetype);
        undeadRingTotals[uSp.formationRing]++;
      }
    }

    for (let i = this.summonedAllies.length - 1; i >= 0; i--) {
      const ally = this.summonedAllies[i];
      if (ally.life > 0) {
        ally.life -= dt;
        if (ally.life <= 0) {
          if (isUndeadSummonKind(ally.kind)) {
            // Subtle bone-crumb & ascending emerald soul dissipation when summon expires
            const soulColor = ally.sourceAccentColor || '#34d399';
            for (let p = 0; p < 7; p++) {
              const isBone = p % 2 === 0;
              this.particleSystem.emit(
                ally.x + (Math.random() - 0.5) * 14,
                ally.y + (Math.random() - 0.5) * 12,
                (Math.random() - 0.5) * 38,
                isBone ? 12 + Math.random() * 20 : -24 - Math.random() * 34,
                isBone ? 2.4 : 2.1,
                isBone ? '#d9cbb3' : soulColor,
                0.42 + Math.random() * 0.24,
                isBone ? 'ink_splatter' : 'void_mote',
                soulColor
              );
            }
          }
          this.summonedAllies.splice(i, 1);
          continue;
        }
      }

      // Advance optional Elementalist spirit & Lich undead timers
      if (ally.spawnTimer && ally.spawnTimer > 0) {
        ally.spawnTimer = Math.max(0, ally.spawnTimer - dt);
      }
      if (ally.castTimer && ally.castTimer > 0) {
        ally.castTimer = Math.max(0, ally.castTimer - dt);
      }
      if (ally.attackTimer && ally.attackTimer > 0) {
        ally.attackTimer = Math.max(0, ally.attackTimer - dt);
      }

      const spiritSpec = getSpiritBehaviorSpec(ally.kind);
      const undeadSpec = isUndeadSummonKind(ally.kind)
        ? getUndeadArchetypeSpec(ally.kind, ally.undeadArchetype)
        : undefined;

      // Movement: Recall distant Turrets/Clones, Structured Escort for Elementalist Spirits, Orbiting Familiars/Sentinels, Chasing Undead
      if (ally.kind === 'arcane_turret' || ally.kind === 'chronos_clone') {
        const recallDist = ally.kind === 'arcane_turret' ? 520 : 420;
        const distToPlayer = Math.hypot(ally.x - this.player.x, ally.y - this.player.y);
        if (distToPlayer > recallDist) {
          const ang = (ally.id * 1.7) % (Math.PI * 2);
          ally.x = this.player.x + Math.cos(ang) * 56;
          ally.y = this.player.y + Math.sin(ang) * 56;
          this.particleSystem.emit(ally.x, ally.y, 0, 0, 5, '#67e8f9', 0.35, 'spark');
        }
      } else if (spiritSpec) {
        const slot = ringCursor[spiritSpec.orbitRing]++;
        const total = ringTotals[spiritSpec.orbitRing];
        const phase = ally.hoverPhase ?? ally.id * 1.37;
        const targetPos = computeSpiritOrbitPosition(
          this.player.x,
          this.player.y,
          spiritSpec,
          slot,
          total,
          this.runTime,
          phase
        );
        const lerpRate = Math.min(1, dt * (spiritSpec.rank >= 3 ? 6.5 : 8.0));
        ally.x += (targetPos.x - ally.x) * lerpRate;
        ally.y += (targetPos.y - ally.y) * lerpRate;
        ally.elevationY = targetPos.elevationY;
        // Ambient elemental wisp motes while escorting (lightweight & scaled by rank)
        if (Math.random() < dt * (1.2 + spiritSpec.rank * 1.1)) {
          this.particleSystem.emit(
            ally.x + (Math.random() - 0.5) * 18,
            ally.y + (Math.random() - 0.5) * 16 + (ally.elevationY || 0),
            (Math.random() - 0.5) * 16,
            -18 - Math.random() * 22,
            1.8 + spiritSpec.rank * 0.4,
            Math.random() > 0.45 ? spiritSpec.primaryColor : spiritSpec.secondaryColor,
            0.35 + Math.random() * 0.25,
            'spark',
            spiritSpec.glowColor
          );
        }
      } else if (ally.kind === 'guardian_sentinel' || ally.kind === 'wisp_familiar') {
        ally.orbitAngle += dt * (ally.kind === 'wisp_familiar' ? 2.3 : 1.9);
        const orbitR =
          ally.kind === 'wisp_familiar'
            ? 52 + (ally.id % 3) * 14
            : 58 + (ally.id % 3) * 18;
        const tx = this.player.x + Math.cos(ally.orbitAngle) * orbitR;
        const ty = this.player.y + Math.sin(ally.orbitAngle) * orbitR;
        ally.x += (tx - ally.x) * Math.min(1, dt * 8);
        ally.y += (ty - ally.y) * Math.min(1, dt * 8);
      } else if (undeadSpec) {
        // Lich undead army: marches toward closest foe or holds disciplined escort formation around the Lich
        const slot = undeadRingCursor[undeadSpec.formationRing]++;
        const total = undeadRingTotals[undeadSpec.formationRing];
        const target = this.getClosestEnemy(ally.x, ally.y, 480);
        const prevX = ally.x;
        const prevY = ally.y;
        if (target) {
          const dx = target.x - ally.x;
          const dy = target.y - ally.y;
          const d = Math.hypot(dx, dy) || 1;
          ally.facingX = dx >= 0 ? 1 : -1;
          if (d > undeadSpec.engagementRange) {
            ally.x += (dx / d) * undeadSpec.moveSpeed * dt;
            ally.y += (dy / d) * undeadSpec.moveSpeed * dt;
          }
        } else {
          const formPos = computeUndeadFormationPosition(
            this.player.x,
            this.player.y,
            this.player.facingAngle,
            undeadSpec,
            slot,
            total
          );
          const fdx = formPos.x - ally.x;
          const fdy = formPos.y - ally.y;
          const fd = Math.hypot(fdx, fdy);
          if (fd > 6) {
            const step = Math.min(fd, undeadSpec.moveSpeed * dt);
            ally.x += (fdx / fd) * step;
            ally.y += (fdy / fd) * step;
            if (Math.abs(fdx) > 2) ally.facingX = fdx >= 0 ? 1 : -1;
          }
        }
        const movedDist = Math.hypot(ally.x - prevX, ally.y - prevY);
        ally.isMoving = movedDist > 18 * dt;
        // Subtle rank III soul-aura trail motes
        if (undeadSpec.rank >= 3 && Math.random() < dt * 2.2) {
          const accent = ally.sourceAccentColor || undeadSpec.baseAccentColor;
          this.particleSystem.emit(
            ally.x + (Math.random() - 0.5) * 18,
            ally.y + (Math.random() - 0.5) * 14,
            (Math.random() - 0.5) * 12,
            -16 - Math.random() * 18,
            2.0,
            accent,
            0.34,
            'spark',
            accent
          );
        }
      } else {
        // Fallback safety for any future non-undead summon
        const target = this.getClosestEnemy(ally.x, ally.y, 480);
        if (target) {
          const dx = target.x - ally.x;
          const dy = target.y - ally.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > 30) {
            ally.x += (dx / d) * 210 * dt;
            ally.y += (dy / d) * 210 * dt;
          }
        } else {
          ally.orbitAngle += dt * 1.5;
          const tx = this.player.x + Math.cos(ally.orbitAngle) * 65;
          const ty = this.player.y + Math.sin(ally.orbitAngle) * 65;
          ally.x += (tx - ally.x) * Math.min(1, dt * 6);
          ally.y += (ty - ally.y) * Math.min(1, dt * 6);
        }
      }

      ally.attackCooldown -= dt;
      if (ally.attackCooldown <= 0) {
        const range = spiritSpec ? spiritSpec.range : ally.kind === 'arcane_turret' ? 420 : 390;
        const target = this.getClosestEnemy(ally.x, ally.y, range);
        if (target) {
          const dmg = computeSummonAllyDamage(
            ally.damage,
            this.stats,
            this.player.level,
            this.getEffectiveDamageMultiplier() * surgeMult
          );
          const isCrit = Math.random() < this.stats.critRate * 0.55;
          const finalDmg = isCrit ? Math.round(dmg * 1.75) : dmg;

          if (spiritSpec) {
            ally.facingX = target.x >= ally.x ? 1 : -1;
            ally.castTimer = spiritSpec.castWindupDuration;
            ally.castMaxTimer = spiritSpec.castWindupDuration;
            ally.castCount = (ally.castCount ?? 0) + 1;

            const baseAngle = Math.atan2(target.y - ally.y, target.x - ally.x);
            const castX = ally.x + (ally.facingX >= 0 ? 14 : -14);
            const castY = ally.y + (ally.elevationY || 0) - 4;

            switch (spiritSpec.attackPattern) {
              case 'ember_twin_bolts': {
                // Rank I Fire: 2 quick twin ember sparks with narrow spread
                const spreads = [-0.14, 0.14];
                for (const off of spreads) {
                  const a = baseAngle + off;
                  this.playerProjectiles.push({
                    x: castX,
                    y: castY,
                    vx: Math.cos(a) * 465,
                    vy: Math.sin(a) * 465,
                    radius: 8,
                    damage: Math.round(finalDmg * 0.62),
                    isCrit,
                    pierce: 1,
                    life: 1.35,
                    maxLife: 1.35,
                    spellId: 'fireball',
                    color: '#f97316',
                    glowColor: '#fed7aa',
                    explosionRadius: 28,
                  });
                }
                ally.attackCooldown = spiritSpec.baseCooldown;
                break;
              }
              case 'basalt_boulder': {
                // Rank I Stone: heavy rolling basalt shard with knockback burst & brief slow
                this.playerProjectiles.push({
                  x: castX,
                  y: castY,
                  vx: Math.cos(baseAngle) * 340,
                  vy: Math.sin(baseAngle) * 340,
                  radius: 13,
                  damage: finalDmg,
                  isCrit,
                  pierce: 1,
                  life: 1.6,
                  maxLife: 1.6,
                  spellId: 'meteor',
                  color: '#78716c',
                  glowColor: '#d6d3d1',
                  explosionRadius: 52,
                });
                target.slowTimer = Math.max(target.slowTimer, 1.0);
                this.spawnSpiritShockwave(target.x, target.y, 44, 0.3, '#a8a29e', '#57534e', 'seismic');
                ally.attackCooldown = spiritSpec.baseCooldown;
                break;
              }
              case 'solar_flare_fan': {
                // Rank II Fire: 3 explosive solar spheres in a fan + guaranteed burn & ignition spark
                const spreads = [-0.26, 0, 0.26];
                for (let k = 0; k < spreads.length; k++) {
                  const a = baseAngle + spreads[k];
                  this.playerProjectiles.push({
                    x: castX,
                    y: castY,
                    vx: Math.cos(a) * 440,
                    vy: Math.sin(a) * 440,
                    radius: k === 1 ? 13 : 10,
                    damage: Math.round(finalDmg * (k === 1 ? 0.65 : 0.45)),
                    isCrit,
                    pierce: 1,
                    life: 1.5,
                    maxLife: 1.5,
                    spellId: 'solar_core',
                    color: '#ef4444',
                    glowColor: '#facc15',
                    explosionRadius: k === 1 ? 68 : 48,
                  });
                }
                this.applyBurn(target, 3.5, Math.max(1, finalDmg * 0.25));
                this.spawnSpiritShockwave(castX, castY, 42, 0.26, '#fb923c', '#ef4444', 'solar');
                ally.attackCooldown = spiritSpec.baseCooldown;
                break;
              }
              case 'seismic_shockwave': {
                // Rank II Stone: expanding ground seismic wave ring + delayed secondary fissure tremor
                const waveR = spiritSpec.shockwaveRadius * this.stats.sizeMultiplier;
                this.spatialHash.queryRadius(target.x, target.y, waveR, (e) => {
                  if (e.hp <= 0 || e.isDying) return;
                  this.damageEnemy(e, finalDmg, isCrit, target.x, target.y, 130, undefined, 'arcane');
                  e.slowTimer = Math.max(e.slowTimer, 2.2);
                });
                this.spawnSpiritShockwave(target.x, target.y, waveR, 0.46, '#d6d3d1', '#f59e0b', 'seismic');
                this.spawnSpiritPillar(
                  target.x,
                  target.y,
                  waveR * 0.72,
                  Math.round(finalDmg * 0.65),
                  '#f59e0b',
                  '#a8a29e',
                  'stone',
                  0.45,
                  isCrit,
                  true,
                  false
                );
                ally.attackCooldown = spiritSpec.baseCooldown;
                break;
              }
              case 'infernal_pillar_cascade': {
                // Rank III Fire King (Solaris): 3 cascading infernal flame pillars + solar wave from King
                const targets = this.getClosestEnemies(this.player.x, this.player.y, spiritSpec.range + 60, 3);
                const pillarTargets = targets.length > 0 ? targets : [target];
                for (let k = 0; k < 3; k++) {
                  const pt = pillarTargets[k % pillarTargets.length];
                  const ox = k === 0 ? pt.x : pt.x + (Math.cos(k * 2.1 + this.runTime) * 44);
                  const oy = k === 0 ? pt.y : pt.y + (Math.sin(k * 2.1 + this.runTime) * 32);
                  this.spawnSpiritPillar(
                    ox,
                    oy,
                    92,
                    Math.round(finalDmg * 0.78),
                    '#facc15',
                    '#ef4444',
                    'fire',
                    0.26 + k * 0.16,
                    isCrit,
                    false,
                    true
                  );
                }
                this.spawnSpiritShockwave(ally.x, ally.y + 10, spiritSpec.shockwaveRadius, 0.48, '#facc15', '#ea580c', 'solar');
                ally.attackCooldown = spiritSpec.baseCooldown;
                break;
              }
              case 'telluric_meteor_bastion': {
                // Rank III Stone King (Terravorn): 3 heavy telluric meteors + periodic shield bastion for hero
                const targets = this.getClosestEnemies(this.player.x, this.player.y, spiritSpec.range + 60, 3);
                const meteorTargets = targets.length > 0 ? targets : [target];
                for (let k = 0; k < 3; k++) {
                  const pt = meteorTargets[k % meteorTargets.length];
                  const ox = k === 0 ? pt.x : pt.x + Math.cos(k * 2.3 + this.runTime) * 52;
                  const oy = k === 0 ? pt.y : pt.y + Math.sin(k * 2.3 + this.runTime) * 36;
                  this.spawnSpiritPillar(
                    ox,
                    oy,
                    98,
                    Math.round(finalDmg * 0.85),
                    '#d4a24c',
                    '#a8a29e',
                    'stone',
                    0.32 + k * 0.18,
                    isCrit,
                    true,
                    false
                  );
                }
                if (ally.castCount % spiritSpec.shieldEveryCasts === 0 && spiritSpec.shieldGrant > 0) {
                  this.stats.maxShield = Math.max(this.stats.maxShield, 45);
                  this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + spiritSpec.shieldGrant);
                  this.spawnSpiritShockwave(this.player.x, this.player.y + 8, 72, 0.45, '#f3d078', '#d4a24c', 'summon');
                }
                ally.attackCooldown = spiritSpec.baseCooldown;
                break;
              }
              case 'sovereign_tri_storm': {
                // Rank IV God of Spirits: Lightning Chain (3 foes) + Solar Pillar + Telluric Shockwave + 2 Homing Astral Blades!
                const chain = this.getClosestEnemies(target.x, target.y, 280, 3);
                let prevX = castX;
                let prevY = castY;
                for (let k = 0; k < chain.length; k++) {
                  const foe = chain[k];
                  this.createLightningStrike(prevX, prevY, foe.x, foe.y, k === 0 ? '#fff5e4' : '#fde047');
                  this.damageEnemy(
                    foe,
                    Math.round(finalDmg * (k === 0 ? 0.85 : 0.62)),
                    isCrit,
                    prevX,
                    prevY,
                    55,
                    undefined,
                    'electric'
                  );
                  prevX = foe.x;
                  prevY = foe.y;
                }
                this.spawnSpiritPillar(
                  target.x,
                  target.y,
                  112,
                  Math.round(finalDmg * 0.92),
                  '#fde047',
                  '#c084fc',
                  'divine',
                  0.28,
                  isCrit,
                  true,
                  true
                );
                this.spawnSpiritShockwave(ally.x, ally.y + 12, spiritSpec.shockwaveRadius, 0.52, '#fff5e4', '#c084fc', 'divine');
                // Launch 2 homing astral spirit blades toward flank foes
                const bladeTargets = this.getClosestEnemies(ally.x, ally.y, spiritSpec.range, 2);
                for (let b = 0; b < 2; b++) {
                  const bTarget = bladeTargets[b % bladeTargets.length] || target;
                  const bAngle = baseAngle + (b === 0 ? -0.55 : 0.55);
                  this.playerProjectiles.push({
                    x: castX,
                    y: castY,
                    vx: Math.cos(bAngle) * 520,
                    vy: Math.sin(bAngle) * 520,
                    radius: 10,
                    damage: Math.round(finalDmg * 0.55),
                    isCrit,
                    pierce: 3,
                    life: 1.6,
                    maxLife: 1.6,
                    spellId: 'spirit_blade',
                    color: '#fde047',
                    glowColor: '#c084fc',
                    isHoming: true,
                    targetEnemyId: bTarget.id,
                  });
                }
                if (ally.castCount % spiritSpec.shieldEveryCasts === 0 && spiritSpec.shieldGrant > 0) {
                  this.stats.maxShield = Math.max(this.stats.maxShield, 45);
                  this.stats.shield = Math.min(this.stats.maxShield, this.stats.shield + spiritSpec.shieldGrant);
                }
                ally.attackCooldown = spiritSpec.baseCooldown;
                break;
              }
            }
          } else if (ally.kind === 'wisp_familiar') {
            const a = Math.atan2(target.y - ally.y, target.x - ally.x);
            this.playerProjectiles.push({
              x: ally.x,
              y: ally.y,
              vx: Math.cos(a) * 470,
              vy: Math.sin(a) * 470,
              radius: 8,
              damage: finalDmg,
              isCrit,
              pierce: 2,
              life: 1.5,
              maxLife: 1.5,
              spellId: 'spirit',
              color: '#c084fc',
              glowColor: '#e879f9',
              isHoming: true,
              targetEnemyId: target.id,
            });
            ally.attackCooldown = 0.85;
          } else if (ally.kind === 'skeleton_archer') {
            const a = Math.atan2(target.y - ally.y, target.x - ally.x);
            const isMage = undeadSpec?.role === 'ranged_mage';
            const accent = ally.sourceAccentColor || undeadSpec?.baseAccentColor || '#34d399';
            ally.facingX = target.x >= ally.x ? 1 : -1;
            ally.attackAngle = a;
            ally.attackTimer = undeadSpec?.attackWindupDuration ?? 0.24;
            ally.attackMaxTimer = ally.attackTimer;
            this.playerProjectiles.push({
              x: ally.x + (ally.facingX >= 0 ? 12 : -12),
              y: ally.y - (isMage ? 8 : 3),
              vx: Math.cos(a) * (isMage ? 450 : 510),
              vy: Math.sin(a) * (isMage ? 450 : 510),
              radius: isMage ? 9 : 8,
              damage: finalDmg,
              isCrit,
              pierce: 1,
              life: 1.5,
              maxLife: 1.5,
              spellId: isMage ? 'spirit' : 'energy_bolt',
              color: accent,
              glowColor: isMage ? '#ecfdf5' : '#a7f3d0',
            });
            this.particleSystem.emit(
              ally.x + (ally.facingX >= 0 ? 14 : -14),
              ally.y - (isMage ? 9 : 3),
              Math.cos(a) * 45,
              Math.sin(a) * 45,
              isMage ? 2.8 : 2.0,
              accent,
              0.22,
              'spark',
              accent
            );
            ally.attackCooldown = 0.95;
          } else if (ally.kind === 'arcane_turret' || ally.kind === 'chronos_clone' || ally.kind === 'guardian_sentinel') {
            const a = Math.atan2(target.y - ally.y, target.x - ally.x);
            const isTurret = ally.kind === 'arcane_turret';
            const isClone = ally.kind === 'chronos_clone';
            this.playerProjectiles.push({
              x: ally.x,
              y: ally.y,
              vx: Math.cos(a) * (isTurret ? 520 : 480),
              vy: Math.sin(a) * (isTurret ? 520 : 480),
              radius: isTurret ? 9 : 8,
              damage: finalDmg,
              isCrit,
              pierce: ally.kind === 'guardian_sentinel' ? 3 : isTurret || isClone ? 2 : 1,
              life: 1.5,
              maxLife: 1.5,
              spellId: isClone ? 'chronos_rift' : 'energy_bolt',
              color: isTurret ? '#fbbf24' : isClone ? '#67e8f9' : ally.color,
              glowColor: '#fff5e4',
            });
            if (isClone) {
              target.slowTimer = Math.max(target.slowTimer, 1.2);
            }
            if (ally.kind === 'guardian_sentinel') {
              ally.attackCooldown = 0.8;
            } else if (isTurret) {
              ally.attackCooldown = this.turretOverclockTimer > 0 ? 0.4 : 0.78;
            } else if (isClone) {
              ally.attackCooldown = 0.75;
            } else {
              ally.attackCooldown = 0.95;
            }
          } else {
            // Skeleton warrior / Heavy bruiser / Bone knight / Champion melee strike (Bone Knight / Champion cleave 68px AoE!)
            if (Math.hypot(target.x - ally.x, target.y - ally.y) < 56) {
              const a = Math.atan2(target.y - ally.y, target.x - ally.x);
              const accent = ally.sourceAccentColor || undeadSpec?.baseAccentColor || '#34d399';
              ally.facingX = target.x >= ally.x ? 1 : -1;
              ally.attackAngle = a;
              ally.attackTimer = undeadSpec?.attackWindupDuration ?? 0.26;
              ally.attackMaxTimer = ally.attackTimer;
              if (ally.kind === 'bone_knight') {
                this.spatialHash.queryRadius(target.x, target.y, 68, (e) => {
                  if (e.hp > 0 && !e.isDying) {
                    this.damageEnemy(e, finalDmg, isCrit, ally.x, ally.y, 90, undefined, 'arcane');
                  }
                });
                for (let p = 0; p < 5; p++) {
                  const sa = a + (p - 2) * 0.35;
                  this.particleSystem.emit(
                    target.x,
                    target.y,
                    Math.cos(sa) * (65 + Math.random() * 40),
                    Math.sin(sa) * (65 + Math.random() * 40),
                    2.6,
                    p % 2 === 0 ? accent : '#f8fafc',
                    0.26,
                    'spark',
                    accent
                  );
                }
                ally.attackCooldown = 0.78;
              } else {
                this.damageEnemy(target, finalDmg, isCrit, ally.x, ally.y, 90, undefined, 'arcane');
                this.particleSystem.emit(
                  target.x,
                  target.y,
                  Math.cos(a) * 55,
                  Math.sin(a) * 55,
                  2.2,
                  accent,
                  0.2,
                  'spark',
                  accent
                );
                ally.attackCooldown = 0.78;
              }
            } else {
              ally.attackCooldown = 0.2;
            }
          }
        } else {
          ally.attackCooldown = 0.2;
        }
      }
    }
  }

  // --- STATUS EFFECTS HELPERS ---
  public applyFreeze(enemy: Enemy, duration: number) {
    if (enemy.hp <= 0) return;
    if (RACE_DEFINITIONS[enemy.race]?.freezeImmune) {
      if (this.floatingTexts.length < 24 && Math.random() < 0.25) {
        this.floatingTexts.push({
          id: this.nextTextId++,
          x: enemy.x,
          y: enemy.y - 20,
          text: 'IMUNE',
          type: 'freeze',
          color: '#90e0ef',
          alpha: 0.9,
          vy: -35,
          life: 0.45,
        });
      }
      return;
    }
    const isNew = enemy.frozenTimer <= 0;
    enemy.frozenTimer = Math.max(enemy.frozenTimer, enemy.tier === 'boss' ? duration * 0.45 : duration);
    if (isNew && this.floatingTexts.length < 24) {
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: enemy.x,
        y: enemy.y - 20,
        text: 'CONGELADO',
        type: 'freeze',
        color: '#38bdf8',
        alpha: 1.0,
        vy: -40,
        life: 0.55,
      });
    }
  }

  public applyBurn(enemy: Enemy, duration: number, _tickDamage: number) {
    if (enemy.hp <= 0) return;
    enemy.burningTimer = Math.max(enemy.burningTimer, duration);
  }

  public applyShock(enemy: Enemy, duration: number, _damage: number) {
    if (enemy.hp <= 0) return;
    enemy.shockTimer = Math.max(enemy.shockTimer, duration);
  }

  private updateProjectiles(dt: number) {
    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const p = this.playerProjectiles[i];

      if (p.isHoming) {
        let target = p.targetEnemyId ? this.enemies.find((e) => e.id === p.targetEnemyId && e.hp > 0) : null;
        if (!target) {
          target = this.getClosestEnemy(p.x, p.y, 400);
          if (target) p.targetEnemyId = target.id;
        }
        if (target) {
          const desiredAngle = Math.atan2(target.y - p.y, target.x - p.x);
          const curAngle = Math.atan2(p.vy, p.vx);
          const speed = Math.hypot(p.vx, p.vy);
          let diff = desiredAngle - curAngle;
          while (diff < -Math.PI) diff += Math.PI * 2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          const turnRate = 12 * dt;
          const newAngle = curAngle + Math.max(-turnRate, Math.min(turnRate, diff));
          p.vx = Math.cos(newAngle) * speed;
          p.vy = Math.sin(newAngle) * speed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      this.particleSystem.emitProjectileTrail(p.x, p.y, p.vx, p.vy, p.spellId, p.color, p.glowColor, p.radius);

      let hit = false;
      this.spatialHash.queryRadius(p.x, p.y, p.radius, (enemy) => {
        if (enemy.hp <= 0) return;
        if (p.hitEnemyIds?.has(enemy.id)) return;
        hit = true;
        if (p.pierce > 1) {
          if (!p.hitEnemyIds) p.hitEnemyIds = new Set<number>();
          p.hitEnemyIds.add(enemy.id);
        }
        this.damageEnemy(enemy, p.damage, p.isCrit, p.x, p.y, 70, p.spellId);

        if (p.explosionRadius) {
          const expBase = p.preCritDamage !== undefined ? p.preCritDamage * 0.72 : p.damage * 0.68;
          this.createExplosion(
            p.x,
            p.y,
            p.explosionRadius,
            expBase,
            p.color,
            p.glowColor,
            p.spellId,
            p.preCritDamage === undefined,
            enemy.id
          );
          this.applyBurn(enemy, 3.0, expBase * 0.3);
          if (p.spellId === 'paradox_echo') {
            enemy.slowTimer = Math.max(enemy.slowTimer, 1.2);
            this.delayedDetonations.push({
              x: p.x,
              y: p.y,
              radius: p.explosionRadius * 1.15,
              damage: expBase * 0.9,
              timer: 0.45,
              color: '#67e8f9',
              spellId: 'paradox_echo',
            });
          } else {
            sound.playFireball();
          }
        }

        p.pierce -= 1;
        if (p.pierce <= 0) return true;
      });

      if (hit && p.pierce <= 0) {
        this.playerProjectiles.splice(i, 1);
      } else if (p.life <= 0) {
        if (p.explosionRadius) {
          const expBase = p.preCritDamage !== undefined ? p.preCritDamage * 0.72 : p.damage * 0.68;
          this.createExplosion(
            p.x,
            p.y,
            p.explosionRadius,
            expBase,
            p.color,
            p.glowColor,
            p.spellId,
            p.preCritDamage === undefined
          );
        }
        this.playerProjectiles.splice(i, 1);
      }
    }
  }

  private updateZones(dt: number) {
    for (let i = this.activeZones.length - 1; i >= 0; i--) {
      const zone = this.activeZones[i];
      zone.life -= dt;
      zone.tickTimer -= dt;

      if (
        zone.isMagicCircle ||
        zone.spellId === 'incineration' ||
        zone.spellId === 'flame_strike' ||
        zone.spellId === 'plasma_inferno'
      ) {
        zone.x = this.player.x;
        zone.y = this.player.y;
      } else if (
        zone.spellId === 'cyclone' ||
        zone.spellId === 'void' ||
        zone.spellId === 'frost_storm' ||
        zone.spellId === 'winter_storm'
      ) {
        zone.x += Math.cos(this.runTime + i) * 35 * dt;
        zone.y += Math.sin(this.runTime * 0.8 + i) * 35 * dt;
      }

      if (zone.pullStrength) {
        this.spatialHash.queryRadius(zone.x, zone.y, zone.radius * 1.5, (enemy) => {
          if (enemy.hp <= 0 || enemy.tier === 'boss') return;
          const dx = zone.x - enemy.x;
          const dy = zone.y - enemy.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            enemy.x += (dx / dist) * zone.pullStrength! * dt;
            enemy.y += (dy / dist) * zone.pullStrength! * dt;
          }
        });
      }

      if (zone.tickTimer <= 0) {
        zone.tickTimer = zone.spellId === 'void' || zone.spellId === 'plasma_inferno' ? 0.18 : 0.28;
        let plasmaArcs = 0;
        this.spatialHash.queryRadius(zone.x, zone.y, zone.radius, (enemy) => {
          if (enemy.hp <= 0) return;

          if (zone.coneAngle && zone.angle !== undefined) {
            const eAngle = Math.atan2(enemy.y - zone.y, enemy.x - zone.x);
            let diff = Math.abs(zone.angle - eAngle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff <= zone.coneAngle / 2) {
              const { damage: dmg, isCrit } = this.rollPreCritDamage(zone.damage);
              this.damageEnemy(enemy, dmg, isCrit, zone.x, zone.y, 25, zone.spellId);
              this.applyBurn(enemy, 3.0, zone.damage * 0.3);
              if (zone.spellId === 'plasma_inferno') {
                this.applyShock(enemy, 1.0, zone.damage * 0.25);
                if (plasmaArcs < 2 && Math.random() < 0.35) {
                  plasmaArcs++;
                  this.createLightningStrike(zone.x, zone.y, enemy.x, enemy.y, '#38bdf8');
                }
              }
            }
          } else {
            const { damage: dmg, isCrit } = this.rollPreCritDamage(zone.damage);
            this.damageEnemy(enemy, dmg, isCrit, zone.x, zone.y, 20, zone.spellId);
            if (zone.applyFreeze) {
              enemy.slowTimer = Math.max(enemy.slowTimer, 1.5);
              if (Math.random() < 0.25) this.applyFreeze(enemy, 1.4);
            }
          }
        });
      }

      if (zone.life <= 0) {
        if (zone.implodeOnEnd) {
          this.createExplosion(zone.x, zone.y, zone.radius * 1.15, zone.damage * 2.1, zone.color, zone.glowColor, zone.spellId);
        }
        this.activeZones.splice(i, 1);
      }
    }
  }

  private updateDelayedDetonations(dt: number) {
    for (let i = this.delayedDetonations.length - 1; i >= 0; i--) {
      if (this.gameState !== 'playing') return;
      const d = this.delayedDetonations[i];
      d.timer -= dt;
      if (d.timer <= 0) {
        if (d.isEnemyHazard) {
          if (Math.hypot(this.player.x - d.x, this.player.y - d.y) <= d.radius + this.player.radius) {
            this.damagePlayer(d.damage);
          }
          this.particleSystem.emitDeathExplosion(d.x, d.y, 'crawler', d.color);
        } else {
          this.createExplosion(d.x, d.y, d.radius, d.damage, d.color, '#ffffff', d.spellId);
        }
        this.delayedDetonations.splice(i, 1);
      }
    }
  }

  private getPredictedPlayerPos(secondsAhead: number = 0.40): { x: number; y: number } {
    return {
      x: this.player.x + this.player.vx * secondsAhead,
      y: this.player.y + this.player.vy * secondsAhead,
    };
  }

  private updateBossTelegraphs(dt: number) {
    for (let i = this.bossTelegraphs.length - 1; i >= 0; i--) {
      if (this.gameState !== 'playing') return;
      const t = this.bossTelegraphs[i];
      t.timer -= dt;
      if (t.timer <= 0) {
        this.detonateBossTelegraph(t);
        this.bossTelegraphs.splice(i, 1);
      }
    }
  }

  private detonateBossTelegraph(t: BossTelegraph) {
    if (t.type === 'CIRCLE') {
      if (t.effectOnDetonate === 'poison_pool') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'poison_pool',
          x: t.x,
          y: t.y,
          radius: t.radius || 50,
          life: 3.4,
          maxLife: 3.4,
          warmupTimer: 0,
          tickTimer: 0.2,
          damage: t.damage,
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'fire_patch') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'fire_patch',
          x: t.x,
          y: t.y,
          radius: t.radius || 50,
          life: 3.6,
          maxLife: 3.6,
          warmupTimer: 0,
          tickTimer: 0.25,
          damage: t.damage,
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'electric_zone') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'electric_zone',
          x: t.x,
          y: t.y,
          radius: t.radius || 54,
          life: 3.0,
          maxLife: 3.0,
          warmupTimer: 0,
          tickTimer: 0.28,
          damage: t.damage,
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'cursed_zone') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'cursed_zone',
          x: t.x,
          y: t.y,
          radius: t.radius || 60,
          life: 4.0,
          maxLife: 4.0,
          warmupTimer: 0,
          tickTimer: 0.35,
          damage: Math.max(6, Math.round(t.damage * 0.65)),
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'egg_zone') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'egg_zone',
          x: t.x,
          y: t.y,
          radius: t.radius || 28,
          life: 1.8,
          maxLife: 1.8,
          warmupTimer: 1.2,
          tickTimer: 0.4,
          damage: Math.max(6, Math.round(t.damage * 0.45)),
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'web_snare') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'web_snare',
          x: t.x,
          y: t.y,
          radius: t.radius || 44,
          life: 3.6,
          maxLife: 3.6,
          warmupTimer: 0,
          tickTimer: 0.45,
          damage: Math.max(6, Math.round(t.damage * 0.55)),
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'slow_field' || t.effectOnDetonate === 'ice_prison') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: t.effectOnDetonate === 'ice_prison' ? 'ice_prison' : 'slow_field',
          x: t.x,
          y: t.y,
          radius: t.radius || 110,
          life: 3.2,
          maxLife: 3.2,
          warmupTimer: 0,
          tickTimer: 0.65,
          damage: Math.max(8, Math.round(t.damage * 0.6)),
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'black_hole') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'black_hole',
          x: t.x,
          y: t.y,
          radius: t.radius || 135,
          life: 2.2,
          maxLife: 2.2,
          warmupTimer: 0,
          tickTimer: 0.55,
          damage: t.damage,
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      } else if (t.effectOnDetonate === 'blood_siphon') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'blood_siphon',
          x: t.x,
          y: t.y,
          radius: t.radius || 92,
          life: 0.6,
          maxLife: 0.6,
          warmupTimer: 0,
          tickTimer: 0.1,
          damage: t.damage,
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
        if (Math.hypot(this.player.x - t.x, this.player.y - t.y) <= (t.radius || 92) + this.player.radius) {
          this.damagePlayer(t.damage);
          const srcBoss = this.enemies.find((e) => e.id === t.sourceBossId && e.hp > 0 && !e.isDying);
          if (srcBoss) {
            const heal = Math.min(Math.round(srcBoss.maxHp * 0.03), Math.round(t.damage * 6));
            srcBoss.hp = Math.min(srcBoss.maxHp, srcBoss.hp + heal);
            this.floatingTexts.push({
              id: this.nextTextId++,
              x: srcBoss.x,
              y: srcBoss.y - 45,
              text: `+${heal} SIFÃO!`,
              type: 'heal',
              color: '#ff5c6c',
              alpha: 1,
              vy: -38,
              life: 1.0,
            });
          }
        }
      } else {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'eruption',
          x: t.x,
          y: t.y,
          radius: t.radius || 52,
          life: 0.55,
          maxLife: 0.55,
          warmupTimer: 0,
          tickTimer: 99,
          damage: t.damage,
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
        if (Math.hypot(this.player.x - t.x, this.player.y - t.y) <= (t.radius || 52) + this.player.radius) {
          this.damagePlayer(t.damage);
        }
      }
      this.particleSystem.emitDeathExplosion(t.x, t.y, 'crawler', t.color);
    } else if (t.type === 'RING') {
      this.hazardZones.push({
        id: this.nextHazardId++,
        kind: 'shockwave',
        x: t.x,
        y: t.y,
        radius: 18,
        maxRadius: (t.radius || 120) + 65,
        life: 0.52,
        maxLife: 0.52,
        warmupTimer: 0,
        tickTimer: 0.12,
        damage: t.damage,
        color: t.color,
        sourceEnemyId: t.sourceBossId,
      });
    } else if (t.type === 'LINE') {
      const len = t.length || 360;
      const w = t.width || 24;
      const ang = t.angle || 0;
      for (let step = 28; step <= len; step += 46) {
        const ex = t.x + Math.cos(ang) * step;
        const ey = t.y + Math.sin(ang) * step;
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'eruption',
          x: ex,
          y: ey,
          radius: Math.round(w * 0.7),
          life: 0.45,
          maxLife: 0.45,
          warmupTimer: 0,
          tickTimer: 99,
          damage: t.damage,
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
        if (Math.hypot(this.player.x - ex, this.player.y - ey) <= w * 0.72 + this.player.radius) {
          this.damagePlayer(t.damage);
        }
      }
    } else if (t.type === 'CONE') {
      const r = t.radius || 250;
      const ang = t.angle || 0;
      const halfSpread = (t.coneSpread || 0.72) * 0.5;
      const dx = this.player.x - t.x;
      const dy = this.player.y - t.y;
      const d = Math.hypot(dx, dy);
      if (d <= r + this.player.radius) {
        const pAng = Math.atan2(dy, dx);
        let diff = pAng - ang;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= halfSpread + 0.08) {
          this.damagePlayer(t.damage);
        }
      }
      for (let s = -2; s <= 2; s++) {
        const rayA = ang + (s / 2) * halfSpread * 0.85;
        const rx = t.x + Math.cos(rayA) * (r * 0.62);
        const ry = t.y + Math.sin(rayA) * (r * 0.62);
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'eruption',
          x: rx,
          y: ry,
          radius: 26,
          life: 0.4,
          maxLife: 0.4,
          warmupTimer: 0,
          tickTimer: 99,
          damage: Math.round(t.damage * 0.7),
          color: t.color,
          sourceEnemyId: t.sourceBossId,
        });
      }
    }
  }

  private updateHazardZones(dt: number) {
    for (let i = this.hazardZones.length - 1; i >= 0; i--) {
      if (this.gameState !== 'playing') return;
      const hz = this.hazardZones[i];
      hz.life -= dt;
      const dist = Math.hypot(this.player.x - hz.x, this.player.y - hz.y);

      // Continuous spatial effects (black hole pull, slow field, web snare, expanding shockwave)
      if (hz.kind === 'black_hole') {
        if (dist < hz.radius * 1.65 && dist > 12) {
          const pullAngle = Math.atan2(hz.y - this.player.y, hz.x - this.player.x);
          this.player.x += Math.cos(pullAngle) * 140 * dt;
          this.player.y += Math.sin(pullAngle) * 140 * dt;
        }
        if (hz.life <= 0 && dist < hz.radius * 0.92) {
          this.damagePlayer(Math.round(hz.damage * 1.35));
        }
      } else if ((hz.kind === 'slow_field' || hz.kind === 'web_snare') && dist <= hz.radius + this.player.radius) {
        this.playerSlowTimer = Math.max(this.playerSlowTimer, 0.45);
      } else if (hz.kind === 'shockwave') {
        const ratio = Math.max(0, hz.life / (hz.maxLife || 1));
        const curR = (hz.maxRadius || hz.radius + 70) * (1 - ratio);
        if (Math.abs(dist - curR) < 22) {
          this.damagePlayer(hz.damage);
        }
      }

      if (hz.warmupTimer > 0) {
        hz.warmupTimer -= dt;
        if (hz.warmupTimer <= 0) {
          if (dist <= hz.radius + this.player.radius) {
            this.damagePlayer(hz.damage);
          }
          if (hz.kind === 'egg_zone') {
            this.spawnEnemyAt(hz.x, hz.y, 'leaper', true, true);
            this.hazardZones.splice(i, 1);
            continue;
          }
        }
      } else if (hz.kind !== 'shockwave' && hz.kind !== 'eruption' && hz.kind !== 'blood_siphon') {
        hz.tickTimer -= dt;
        if (hz.tickTimer <= 0) {
          hz.tickTimer = 0.65;
          if (dist <= hz.radius + this.player.radius) {
            this.damagePlayer(Math.max(5, Math.round(hz.damage * 0.5)));
          }
        }
      }
      if (hz.life <= 0) {
        this.hazardZones.splice(i, 1);
      }
    }
  }

  private updateLightning(dt: number) {
    for (let i = this.lightningStrikes.length - 1; i >= 0; i--) {
      const strike = this.lightningStrikes[i];
      strike.life -= dt;
      if (strike.life <= 0) {
        this.lightningStrikes.splice(i, 1);
      }
    }
  }

  private createLightningStrike(x1: number, y1: number, x2: number, y2: number, color: string) {
    const segments: { x: number; y: number }[] = [];
    const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
    const steps = Math.max(4, Math.floor(dist / 25));

    segments.push({ x: x1, y: y1 });
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const normalX = -(y2 - y1) / dist;
      const normalY = (x2 - x1) / dist;
      const offset = (Math.random() - 0.5) * 22;
      segments.push({
        x: x1 + (x2 - x1) * t + normalX * offset,
        y: y1 + (y2 - y1) * t + normalY * offset,
      });
    }
    segments.push({ x: x2, y: y2 });

    this.lightningStrikes.push({
      x1,
      y1,
      x2,
      y2,
      life: 0.16,
      maxLife: 0.16,
      color,
      segments,
    });
  }

  private createExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    color: string,
    glowColor: string,
    spellId?: SpellId,
    alreadyCritted: boolean = false,
    skipEnemyId?: number
  ) {
    this.spatialHash.queryRadius(x, y, radius, (enemy) => {
      if (enemy.hp <= 0 || enemy.id === skipEnemyId) return;
      if (alreadyCritted) {
        this.damageEnemy(enemy, Math.round(damage), false, x, y, 90, spellId);
      } else {
        const { damage: dmg, isCrit } = this.rollPreCritDamage(damage);
        this.damageEnemy(enemy, dmg, isCrit, x, y, 90, spellId);
      }
    });

    const pCount = Math.min(16, Math.floor(radius / 3));
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = Math.random() * (radius * 2.5);
      this.particleSystem.emit(
        x,
        y,
        Math.cos(a) * speed,
        Math.sin(a) * speed,
        2.5 + Math.random() * 3,
        Math.random() > 0.4 ? color : glowColor,
        0.3 + Math.random() * 0.2,
        'spark',
        glowColor
      );
    }
  }

  private updateEnemies(dt: number) {
    const waveProfile = getWaveDifficultyProfile(this.currentWave, BOSS_WAVE_INTERVAL);
    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    const deathBoost = this.activeDeathEvent?.spawnBoostMult || 1.0;
    const bossActive = this.enemies.some((e) => e.tier === 'boss' && e.hp > 0 && !e.isDying);
    const bossThrottle = bossActive ? waveProfile.bossMinionThrottle : 1.0;

    this.spawnTimer -= dt * deathBoost * bossThrottle;
    this.eliteTimer -= dt * (bossActive ? 0.65 : 1.0) * arena.eliteChanceMult;
    this.surroundTimer -= dt * (bossActive ? 0.55 : 1.0);

    if (arena.hazardKind !== 'none' && arena.hazardInterval > 0) {
      this.arenaHazardTimer -= dt;
      if (this.arenaHazardTimer <= 0) {
        this.arenaHazardTimer = arena.hazardInterval;
        const angle = Math.random() * Math.PI * 2;
        const distFromPlayer = 125 + Math.random() * 140;
        const hazardDmg = Math.max(
          8,
          Math.round((12 + this.currentWave * 1.9) * arena.hazardDamageScale)
        );
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: arena.hazardKind,
          x: this.player.x + Math.cos(angle) * distFromPlayer,
          y: this.player.y + Math.sin(angle) * distFromPlayer,
          radius: arena.hazardKind === 'fire_patch' ? 42 : 46,
          life: 5.5,
          maxLife: 5.5,
          warmupTimer: 1.05,
          tickTimer: 0.45,
          damage: hazardDmg,
        });
      }
    }

    if (this.spawnTimer <= 0) {
      this.spawnTimer = waveProfile.spawnInterval * arena.spawnIntervalMult;
      this.spawnWave(waveProfile);
    }

    if (this.surroundTimer <= 0) {
      this.surroundTimer = Math.max(18, 34 - this.currentWave);
      this.spawnSurroundWave(waveProfile);
    }

    if (this.eliteTimer <= 0) {
      this.eliteTimer = Math.max(20, 44 - this.currentWave * 1.5);
      this.spawnEliteEnemy(waveProfile);
    }

    this.enemyAiTick = (this.enemyAiTick + 1) % 120;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this.gameState !== 'playing') return;
      const enemy = this.enemies[i];

      if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer -= dt;
      if (enemy.slowTimer > 0) enemy.slowTimer -= dt;
      if (enemy.bossDamageWindowTimer && enemy.bossDamageWindowTimer > 0) {
        enemy.bossDamageWindowTimer = Math.max(0, enemy.bossDamageWindowTimer - dt);
        if (enemy.bossDamageWindowTimer <= 0) {
          enemy.bossDamageWindowTaken = 0;
        }
      }

      if (enemy.frozenTimer > 0) {
        enemy.frozenTimer -= dt;
        enemy.knockbackX = 0;
        enemy.knockbackY = 0;
        continue;
      }

      if (enemy.shockTimer > 0) enemy.shockTimer -= dt;

      if (enemy.burningTimer > 0) {
        enemy.burningTimer -= dt;
        if (Math.random() < 0.15) {
          this.damageEnemy(enemy, Math.round(10 + this.stats.attack * 0.1), false, enemy.x, enemy.y, 0);
        }
      }

      // Elite Modifier: Regeneration & Abyssal Flora natural regeneration
      if (!enemy.isDying && enemy.burningTimer <= 0 && enemy.eliteModifiers?.includes('regeneration')) {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.maxHp * 0.02 * dt);
      } else if (!enemy.isDying && enemy.burningTimer <= 0 && enemy.race === 'abyssal_flora') {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.maxHp * 0.015 * dt);
      }

      enemy.x += enemy.knockbackX * dt;
      enemy.y += enemy.knockbackY * dt;
      enemy.knockbackX *= 0.85;
      enemy.knockbackY *= 0.85;

      if (enemy.isDying) {
        enemy.deathTimer = (enemy.deathTimer || 0.25) - dt;
        if (enemy.deathTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const dist = Math.hypot(dx, dy);

      const visibleHalfDiag =
        Math.hypot(this.viewW / 2, this.viewH / 2) / Math.max(0.25, this.cameraZoom);
      const recycleDist = Math.max(1300, visibleHalfDiag + 260);
      if (dist > recycleDist && enemy.tier === 'normal') {
        if (this.enemies.length > waveProfile.maxConcurrentEnemies) {
          this.enemies.splice(i, 1);
          continue;
        } else {
          const moveAngle = this.player.facingAngle + (Math.random() - 0.5) * 1.5;
          const spawnDist = Math.max(600, visibleHalfDiag + 80) + Math.random() * 140;
          enemy.x = this.player.x + Math.cos(moveAngle) * spawnDist;
          enemy.y = this.player.y + Math.sin(moveAngle) * spawnDist;
          enemy.headingX = undefined;
          enemy.headingY = undefined;
          continue;
        }
      }

      const shouldUpdateAi = (enemy.id + this.enemyAiTick) % 2 === 0 || enemy.headingX === undefined;
      if (shouldUpdateAi && dist > 0) {
        let nx = dx / dist;
        let ny = dy / dist;

        if (dist < 650) {
          let repulseX = 0;
          let repulseY = 0;
          const separationRadius = Math.max(24, enemy.radius * 2.0);
          this.spatialHash.queryRadius(enemy.x, enemy.y, separationRadius, (other) => {
            if (other.id === enemy.id || other.hp <= 0 || other.isDying) return;
            const sepDx = enemy.x - other.x;
            const sepDy = enemy.y - other.y;
            const sepDist = Math.hypot(sepDx, sepDy);
            if (sepDist > 0 && sepDist < separationRadius) {
              const push = (separationRadius - sepDist) / separationRadius;
              repulseX += (sepDx / sepDist) * push * 0.5;
              repulseY += (sepDy / sepDist) * push * 0.5;
            }
          });
          nx += repulseX;
          ny += repulseY;
          const newLen = Math.hypot(nx, ny);
          if (newLen > 0) {
            nx /= newLen;
            ny /= newLen;
          }
        }

        enemy.headingX = nx;
        enemy.headingY = ny;
      }

      const moveVx = enemy.headingX ?? (dist > 0 ? dx / dist : 0);
      const moveVy = enemy.headingY ?? (dist > 0 ? dy / dist : 0);
      let effectiveSpeed = enemy.speed;
      if (enemy.slowTimer > 0) effectiveSpeed *= 0.48;
      if (this.chronostasisTimer > 0 && dist < 360) effectiveSpeed *= 0.42;
      if (enemy.eliteModifiers?.includes('frenzied') && enemy.hp < enemy.maxHp * 0.45) {
        effectiveSpeed *= 1.35;
      }

      if (enemy.animController) {
        const animVx = enemy.knockbackX || moveVx;
        enemy.animController.update(dt, animVx, enemy.hitFlashTimer > 0, !!enemy.isDying);
      }

      // Elite Summoner Aura
      if (enemy.eliteModifiers?.includes('summoner_aura')) {
        enemy.abilityCooldown = (enemy.abilityCooldown ?? 6.0) - dt;
        if (enemy.abilityCooldown <= 0) {
          enemy.abilityCooldown = 7.0;
          if (this.enemies.length < waveProfile.maxConcurrentEnemies + 15) {
            this.spawnEnemyAt(enemy.x + 28, enemy.y + 18, 'crawler', true, true);
          }
        }
      }

      // Boss Multi-Phase AI & Patterns
      if (enemy.tier === 'boss' && enemy.bossArchetype) {
        this.updateBossBehavior(enemy, dist, dx, dy, moveVx, moveVy, effectiveSpeed, dt, waveProfile.projectileSpeedMultiplier);
      } else {
        this.updateArchetypeBehavior(enemy, dist, dx, dy, moveVx, moveVy, effectiveSpeed, dt, waveProfile);
      }

      if (dist < enemy.radius + this.player.radius) {
        const frenzyMult = enemy.eliteModifiers?.includes('frenzied') && enemy.hp < enemy.maxHp * 0.45 ? 1.2 : 1.0;
        const contactDmg = Math.round(enemy.damage * frenzyMult);
        this.damagePlayer(contactDmg);
        // Vampiric race lifesteal on contact
        const lifesteal = RACE_DEFINITIONS[enemy.race]?.lifestealRatio;
        if (lifesteal && lifesteal > 0 && enemy.hp > 0) {
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + Math.round(contactDmg * lifesteal * 3));
        }
        const hitAngle = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
        if (enemy.tier !== 'boss') {
          enemy.knockbackX = Math.cos(hitAngle) * 115;
          enemy.knockbackY = Math.sin(hitAngle) * 115;
        }
      }
    }
  }

  private updateArchetypeBehavior(
    enemy: Enemy,
    dist: number,
    dx: number,
    dy: number,
    moveVx: number,
    moveVy: number,
    effectiveSpeed: number,
    dt: number,
    waveProfile: ReturnType<typeof getWaveDifficultyProfile>
  ) {
    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    const cadence = waveProfile.attackCadenceMultiplier * arena.attackCadenceMult;
    const projSpeedMult = waveProfile.projectileSpeedMultiplier;

    switch (enemy.type) {
      case 'spitter': {
        enemy.shootCooldown = (enemy.shootCooldown ?? 2.4) - dt;
        if (dist > 260) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else if (dist < 170) {
          enemy.x -= moveVx * effectiveSpeed * dt;
          enemy.y -= moveVy * effectiveSpeed * dt;
        }
        if (enemy.shootCooldown <= 0) {
          enemy.shootCooldown = 2.8 * cadence;
          const shootAngle = Math.atan2(dy, dx);
          this.enemyProjectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(shootAngle) * 165 * projSpeedMult,
            vy: Math.sin(shootAngle) * 165 * projSpeedMult,
            radius: 6,
            damage: enemy.damage,
            life: 4.0,
            kind: 'spore',
          });
        }
        break;
      }

      case 'artillery': {
        enemy.shootCooldown = (enemy.shootCooldown ?? 2.8) - dt;
        if (dist > 360) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else if (dist < 220) {
          enemy.x -= moveVx * effectiveSpeed * 0.8 * dt;
          enemy.y -= moveVy * effectiveSpeed * 0.8 * dt;
        }
        if (enemy.shootCooldown <= 0 && dist < 540) {
          enemy.shootCooldown = 3.2 * cadence;
          const baseA = Math.atan2(dy, dx);
          for (let k = -1; k <= 1; k++) {
            const a = baseA + k * 0.22;
            this.enemyProjectiles.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(a) * 185 * projSpeedMult,
              vy: Math.sin(a) * 185 * projSpeedMult,
              radius: 7,
              damage: Math.round(enemy.damage * 0.9),
              life: 3.6,
              kind: 'artillery',
              color: '#f97316',
            });
          }
        }
        break;
      }

      case 'plague_carrier': {
        enemy.x += moveVx * effectiveSpeed * dt;
        enemy.y += moveVy * effectiveSpeed * dt;
        enemy.abilityCooldown = (enemy.abilityCooldown ?? 3.8) - dt;
        if (enemy.abilityCooldown <= 0) {
          enemy.abilityCooldown = 4.2 * cadence;
          this.hazardZones.push({
            id: this.nextHazardId++,
            kind: 'poison_pool',
            x: enemy.x,
            y: enemy.y,
            radius: 38,
            life: 5.0,
            maxLife: 5.0,
            warmupTimer: 0.4,
            tickTimer: 0.5,
            damage: Math.max(8, Math.round(enemy.damage * 0.65)),
          });
        }
        break;
      }

      case 'leaper': {
        if (enemy.telegraphTimer && enemy.telegraphTimer > 0) {
          enemy.telegraphTimer -= dt;
          if (enemy.telegraphTimer <= 0 && enemy.targetX !== undefined && enemy.targetY !== undefined) {
            const lx = enemy.targetX - enemy.x;
            const ly = enemy.targetY - enemy.y;
            const ld = Math.hypot(lx, ly) || 1;
            const jumpDist = Math.min(180, ld);
            enemy.x += (lx / ld) * jumpDist;
            enemy.y += (ly / ld) * jumpDist;
            enemy.telegraphType = undefined;
          }
        } else {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
          enemy.abilityCooldown = (enemy.abilityCooldown ?? 3.5) - dt;
          if (enemy.abilityCooldown <= 0 && dist < 240 && dist > 65) {
            enemy.abilityCooldown = 4.4 * cadence;
            enemy.telegraphType = 'leap';
            enemy.telegraphTimer = 0.65;
            enemy.targetX = this.player.x;
            enemy.targetY = this.player.y;
          }
        }
        break;
      }

      case 'rift_hunter': {
        if (enemy.telegraphTimer && enemy.telegraphTimer > 0) {
          enemy.telegraphTimer -= dt;
          if (enemy.telegraphTimer <= 0) {
            const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.8;
            enemy.x = this.player.x - Math.cos(a) * 95;
            enemy.y = this.player.y - Math.sin(a) * 95;
            enemy.telegraphType = undefined;
          }
        } else {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
          enemy.abilityCooldown = (enemy.abilityCooldown ?? 4.8) - dt;
          if (enemy.abilityCooldown <= 0 && dist > 160 && dist < 440) {
            enemy.abilityCooldown = 5.4 * cadence;
            enemy.telegraphType = 'blink';
            enemy.telegraphTimer = 0.6;
          }
        }
        break;
      }

      case 'summoner': {
        if (dist > 280) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else if (dist < 180) {
          enemy.x -= moveVx * effectiveSpeed * 0.85 * dt;
          enemy.y -= moveVy * effectiveSpeed * 0.85 * dt;
        }
        enemy.abilityCooldown = (enemy.abilityCooldown ?? 5.5) - dt;
        if (enemy.abilityCooldown <= 0 && this.enemies.length < waveProfile.maxConcurrentEnemies + 12) {
          enemy.abilityCooldown = 6.2 * cadence;
          this.spawnEnemyAt(enemy.x - 24, enemy.y + 18, 'crawler', true, true);
          this.spawnEnemyAt(enemy.x + 24, enemy.y + 18, 'crawler', true, true);
        }
        break;
      }

      case 'soul_drainer': {
        enemy.x += moveVx * effectiveSpeed * dt;
        enemy.y += moveVy * effectiveSpeed * dt;
        enemy.isDraining = dist < 165;
        if (enemy.isDraining) {
          enemy.abilityCooldown = (enemy.abilityCooldown ?? 1.0) - dt;
          if (enemy.abilityCooldown <= 0) {
            enemy.abilityCooldown = 1.15;
            this.damagePlayer(Math.max(5, Math.round(enemy.damage * 0.45)));
          }
        }
        break;
      }

      case 'brood_weaver': {
        if (dist > 250) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else if (dist < 140) {
          enemy.x -= moveVx * effectiveSpeed * 0.75 * dt;
          enemy.y -= moveVy * effectiveSpeed * 0.75 * dt;
        }
        enemy.shootCooldown = (enemy.shootCooldown ?? 2.8) - dt;
        if (enemy.shootCooldown <= 0 && dist < 440) {
          enemy.shootCooldown = 3.2 * cadence;
          const a = Math.atan2(dy, dx);
          this.enemyProjectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * 175 * projSpeedMult,
            vy: Math.sin(a) * 175 * projSpeedMult,
            radius: 6,
            damage: enemy.damage,
            life: 3.4,
            kind: 'spore',
            color: '#6ce856',
            coreColor: '#c4ff9e',
          });
        }
        break;
      }

      case 'frost_sentinel': {
        if (dist > 280) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        }
        enemy.shootCooldown = (enemy.shootCooldown ?? 3.0) - dt;
        if (enemy.shootCooldown <= 0 && dist < 480) {
          enemy.shootCooldown = 3.4 * cadence;
          const a = Math.atan2(dy, dx);
          this.enemyProjectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * 215 * projSpeedMult,
            vy: Math.sin(a) * 215 * projSpeedMult,
            radius: 6,
            damage: enemy.damage,
            life: 3.2,
            kind: 'frost',
            color: '#4ea8de',
            coreColor: '#ffffff',
          });
        }
        break;
      }

      case 'fallen_acolyte': {
        if (dist > 310) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else if (dist < 190) {
          enemy.x -= moveVx * effectiveSpeed * 0.8 * dt;
          enemy.y -= moveVy * effectiveSpeed * 0.8 * dt;
        }
        enemy.shootCooldown = (enemy.shootCooldown ?? 2.7) - dt;
        if (enemy.shootCooldown <= 0 && dist < 500) {
          enemy.shootCooldown = 3.1 * cadence;
          const baseA = Math.atan2(dy, dx);
          for (const off of [-0.14, 0.14]) {
            const a = baseA + off;
            this.enemyProjectiles.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(a) * 195 * projSpeedMult,
              vy: Math.sin(a) * 195 * projSpeedMult,
              radius: 6,
              damage: Math.round(enemy.damage * 0.9),
              life: 3.4,
              kind: 'solar',
              color: '#d9a74a',
              coreColor: '#fff3b0',
            });
          }
        }
        break;
      }

      case 'blood_thrall': {
        enemy.x += moveVx * effectiveSpeed * 1.12 * dt;
        enemy.y += moveVy * effectiveSpeed * 1.12 * dt;
        break;
      }

      case 'star_wraith': {
        if (dist > 260) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else {
          // Orbit player evasively
          enemy.x += -moveVy * effectiveSpeed * 0.9 * dt;
          enemy.y += moveVx * effectiveSpeed * 0.9 * dt;
        }
        enemy.shootCooldown = (enemy.shootCooldown ?? 3.4) - dt;
        if (enemy.shootCooldown <= 0 && dist < 520) {
          enemy.shootCooldown = 3.9 * cadence;
          const a = Math.atan2(dy, dx);
          const spd = 145 * projSpeedMult;
          this.enemyProjectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            speed: spd,
            radius: 7,
            damage: enemy.damage,
            life: 4.2,
            maxLife: 4.2,
            kind: 'cosmic',
            behavior: 'homing',
            color: '#d957c8',
            coreColor: '#ffffff',
          });
        }
        break;
      }

      case 'chrono_gear': {
        enemy.x += moveVx * effectiveSpeed * dt;
        enemy.y += moveVy * effectiveSpeed * dt;
        enemy.shootCooldown = (enemy.shootCooldown ?? 3.1) - dt;
        if (enemy.shootCooldown <= 0 && dist < 440) {
          enemy.shootCooldown = 3.5 * cadence;
          const a = Math.atan2(dy, dx);
          this.enemyProjectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * 115 * projSpeedMult,
            vy: Math.sin(a) * 115 * projSpeedMult,
            radius: 6,
            damage: enemy.damage,
            life: 3.4,
            kind: 'clock',
            behavior: 'accelerate',
            color: '#d9a74a',
            coreColor: '#58c4d6',
          });
        }
        break;
      }

      case 'blight_hound': {
        enemy.x += moveVx * effectiveSpeed * 1.22 * dt;
        enemy.y += moveVy * effectiveSpeed * 1.22 * dt;
        break;
      }

      case 'thorn_stalker': {
        if (dist > 260) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else if (dist < 150) {
          enemy.x -= moveVx * effectiveSpeed * 0.75 * dt;
          enemy.y -= moveVy * effectiveSpeed * 0.75 * dt;
        }
        enemy.shootCooldown = (enemy.shootCooldown ?? 2.6) - dt;
        if (enemy.shootCooldown <= 0 && dist < 460) {
          enemy.shootCooldown = 2.9 * cadence;
          const a = Math.atan2(dy, dx);
          this.enemyProjectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * 190 * projSpeedMult,
            vy: Math.sin(a) * 190 * projSpeedMult,
            radius: 6,
            damage: enemy.damage,
            life: 3.4,
            kind: 'spore',
            color: '#22c55e',
            coreColor: '#bef264',
          });
        }
        break;
      }

      case 'umbral_reaver': {
        if (enemy.telegraphTimer && enemy.telegraphTimer > 0) {
          enemy.telegraphTimer -= dt;
          if (enemy.telegraphTimer <= 0 && enemy.targetX !== undefined && enemy.targetY !== undefined) {
            const lx = enemy.targetX - enemy.x;
            const ly = enemy.targetY - enemy.y;
            const ld = Math.hypot(lx, ly) || 1;
            const dashDist = Math.min(200, ld);
            enemy.x += (lx / ld) * dashDist;
            enemy.y += (ly / ld) * dashDist;
            enemy.telegraphType = undefined;
          }
        } else {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
          enemy.abilityCooldown = (enemy.abilityCooldown ?? 3.6) - dt;
          if (enemy.abilityCooldown <= 0 && dist < 260 && dist > 60) {
            enemy.abilityCooldown = 4.2 * cadence;
            enemy.telegraphType = 'leap';
            enemy.telegraphTimer = 0.5;
            enemy.targetX = this.player.x;
            enemy.targetY = this.player.y;
          }
        }
        break;
      }

      case 'slag_titan': {
        enemy.x += moveVx * effectiveSpeed * 0.88 * dt;
        enemy.y += moveVy * effectiveSpeed * 0.88 * dt;
        break;
      }

      case 'void_eye': {
        if (dist > 340) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        } else if (dist < 200) {
          enemy.x -= moveVx * effectiveSpeed * 0.8 * dt;
          enemy.y -= moveVy * effectiveSpeed * 0.8 * dt;
        }
        enemy.shootCooldown = (enemy.shootCooldown ?? 3.0) - dt;
        if (enemy.shootCooldown <= 0 && dist < 540) {
          enemy.shootCooldown = 3.4 * cadence;
          const a = Math.atan2(dy, dx);
          const spd = 165 * projSpeedMult;
          this.enemyProjectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            speed: spd,
            radius: 7,
            damage: enemy.damage,
            life: 3.8,
            maxLife: 3.8,
            kind: 'cosmic',
            behavior: 'homing',
            color: '#ec4899',
            coreColor: '#fdf4ff',
          });
        }
        break;
      }

      case 'dread_sentinel': {
        if (dist > 290) {
          enemy.x += moveVx * effectiveSpeed * dt;
          enemy.y += moveVy * effectiveSpeed * dt;
        }
        enemy.shootCooldown = (enemy.shootCooldown ?? 3.0) - dt;
        if (enemy.shootCooldown <= 0 && dist < 480) {
          enemy.shootCooldown = 3.4 * cadence;
          const baseA = Math.atan2(dy, dx);
          for (const off of [-0.12, 0.12]) {
            const a = baseA + off;
            this.enemyProjectiles.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(a) * 195 * projSpeedMult,
              vy: Math.sin(a) * 195 * projSpeedMult,
              radius: 6,
              damage: Math.round(enemy.damage * 0.88),
              life: 3.3,
              kind: 'cursed',
              color: '#34d399',
              coreColor: '#99f6e4',
            });
          }
        }
        break;
      }

      default: {
        enemy.x += moveVx * effectiveSpeed * dt;
        enemy.y += moveVy * effectiveSpeed * dt;
        break;
      }
    }
  }

  private startBossPatternTelegraph(boss: Enemy) {
    const arch = boss.bossArchetype;
    if (!arch) return;
    const def = BOSS_DEFINITIONS[arch];
    if (!def) return;

    const dist = Math.hypot(this.player.x - boss.x, this.player.y - boss.y);
    const phase = boss.bossPhase || 1;
    const { pattern, nextAttacksSinceSpecial } = selectNextBossPattern({
      archetype: arch,
      phase,
      distToPlayer: dist,
      lastPatternId: boss.bossCurrentPatternId,
      attacksSinceSpecial: boss.bossAttacksSinceSpecial || 0,
      queuedComboId: boss.bossQueuedComboId,
      patternCooldowns: boss.bossPatternCooldowns,
    });

    boss.bossQueuedComboId = undefined;
    boss.bossCurrentPatternId = pattern.id;
    boss.bossAttacksSinceSpecial = nextAttacksSinceSpecial;
    boss.bossPatternKind = pattern.kind;
    boss.bossState = 'TELEGRAPH';
    const telegraphDur = resolveBossTelegraphDuration(pattern, phase, this.currentWave);
    boss.bossStateTimer = telegraphDur;
    boss.bossLastAttackLabel = pattern.namePt;
    boss.bossDashVx = 0;
    boss.bossDashVy = 0;

    boss.bossPatternCooldowns = boss.bossPatternCooldowns || {};
    boss.bossPatternCooldowns[pattern.id] = pattern.cooldown;

    sound.playBossTelegraphCue(pattern.kind === 'SPECIAL');

    const pred = this.getPredictedPlayerPos(0.42);
    const aimToPlayer = Math.atan2(this.player.y - boss.y, this.player.x - boss.x);
    const aimToPred = Math.atan2(pred.y - boss.y, pred.x - boss.x);
    const baseDmg = Math.max(18, Math.round(boss.damage * (pattern.kind === 'SPECIAL' ? 0.85 : 0.72)));

    const pushTelegraph = (
      t: Omit<
        BossTelegraph,
        'id' | 'timer' | 'maxTimer' | 'sourceBossId' | 'sourceBossArchetype' | 'patternKind' | 'damage'
      > & { damage?: number }
    ) => {
      this.bossTelegraphs.push({
        id: this.nextTelegraphId++,
        timer: telegraphDur,
        maxTimer: telegraphDur,
        sourceBossId: boss.id,
        sourceBossArchetype: arch,
        patternKind: pattern.kind,
        damage: t.damage ?? baseDmg,
        ...t,
      });
    };

    const blinkFlank = (radiusDist: number, burstColor: string) => {
      const side = Math.random() < 0.5 ? 1 : -1;
      const flankAng = aimToPlayer + side * (Math.PI * 0.55);
      const nx = this.player.x + Math.cos(flankAng) * radiusDist;
      const ny = this.player.y + Math.sin(flankAng) * radiusDist;
      this.particleSystem.emitDeathExplosion(boss.x, boss.y, 'crawler', burstColor);
      boss.x = nx;
      boss.y = ny;
      this.particleSystem.emitDeathExplosion(boss.x, boss.y, 'crawler', '#ffffff');
    };

    switch (pattern.id) {
      // --- EARLY BOSSES ---
      case 'wraith_boomerang_scythes': {
        [-0.25, 0, 0.25].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 400, width: 20, color: '#47c98a' })
        );
        break;
      }
      case 'wraith_spectral_step': {
        blinkFlank(155, '#47c98a');
        const newAim = Math.atan2(pred.y - boss.y, pred.x - boss.x);
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 52, color: '#47c98a' });
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: newAim, length: 340, width: 22, color: '#a8ffcf' });
        break;
      }
      case 'wraith_reap_arc': {
        pushTelegraph({
          type: 'CONE',
          x: boss.x,
          y: boss.y,
          angle: aimToPred,
          radius: 175,
          coneSpread: Math.PI * 0.68,
          color: '#47c98a',
        });
        break;
      }
      case 'wraith_guillotine_x': {
        pushTelegraph({ type: 'LINE', x: pred.x - 160, y: pred.y - 160, angle: Math.PI / 4, length: 450, width: 26, color: '#a8ffcf' });
        pushTelegraph({ type: 'LINE', x: pred.x + 160, y: pred.y - 160, angle: (3 * Math.PI) / 4, length: 450, width: 26, color: '#a8ffcf' });
        break;
      }

      case 'seraph_solar_cross': {
        pushTelegraph({ type: 'LINE', x: pred.x - 240, y: pred.y, angle: 0, length: 480, width: 28, color: '#f3d078' });
        pushTelegraph({ type: 'LINE', x: pred.x, y: pred.y - 240, angle: Math.PI / 2, length: 480, width: 28, color: '#f3d078' });
        break;
      }
      case 'seraph_golden_fan': {
        pushTelegraph({
          type: 'CONE',
          x: boss.x,
          y: boss.y,
          angle: aimToPred,
          radius: 280,
          coneSpread: 0.62,
          color: '#f3d078',
        });
        break;
      }
      case 'seraph_halo_repulse': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 135, color: '#ffe46b' });
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 95, color: '#d9a74a' });
        break;
      }
      case 'seraph_divine_judgment': {
        [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: this.player.x - Math.cos(ang) * 230,
            y: this.player.y - Math.sin(ang) * 230,
            angle: ang,
            length: 460,
            width: 24,
            color: '#ff8c42',
          })
        );
        break;
      }

      case 'colossus_seismic_slam': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 82, color: '#d96b27' });
        pushTelegraph({ type: 'RING', x: pred.x, y: pred.y, radius: 130, color: '#fb923c' });
        break;
      }
      case 'colossus_anvil_barrage': {
        pushTelegraph({
          type: 'CONE',
          x: boss.x,
          y: boss.y,
          angle: aimToPred,
          radius: 260,
          coneSpread: 0.72,
          color: '#f97316',
        });
        break;
      }
      case 'colossus_armored_charge': {
        boss.bossDashVx = Math.cos(aimToPred) * 430;
        boss.bossDashVy = Math.sin(aimToPred) * 430;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 340, width: 54, color: '#d96b27' });
        break;
      }
      case 'colossus_forge_quake': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 175, color: '#ffe07d' });
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 96, color: '#d96b27' });
        break;
      }

      case 'pontiff_escape_pillars': {
        for (let step = 0; step < 4; step++) {
          const px = this.player.x + this.player.vx * (step * 0.22);
          const py = this.player.y + this.player.vy * (step * 0.22);
          pushTelegraph({ type: 'CIRCLE', x: px, y: py, radius: 42, color: '#5ce1f2' });
        }
        break;
      }
      case 'pontiff_inquisition_ring': {
        [-0.28, 0, 0.28].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 420, width: 20, color: '#5ce1f2' })
        );
        break;
      }
      case 'pontiff_closed_cathedral': {
        const perp = aimToPlayer + Math.PI / 2;
        [-95, 95].forEach((side) => {
          const sx = this.player.x + Math.cos(perp) * side - Math.cos(aimToPlayer) * 200;
          const sy = this.player.y + Math.sin(perp) * side - Math.sin(aimToPlayer) * 200;
          pushTelegraph({ type: 'LINE', x: sx, y: sy, angle: aimToPlayer, length: 440, width: 26, color: '#5ce1f2' });
        });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 56, color: '#e0fbff', effectOnDetonate: 'slow_field' });
        break;
      }

      // --- INTERMEDIATE BOSSES ---
      case 'behemoth_brutal_rush': {
        boss.bossDashVx = Math.cos(aimToPred) * 440;
        boss.bossDashVy = Math.sin(aimToPred) * 440;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 360, width: 54, color: '#f27d24' });
        break;
      }
      case 'behemoth_magma_slam': {
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 92, color: '#f27d24', effectOnDetonate: 'fire_patch' });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 155, color: '#ffe07d' });
        break;
      }
      case 'behemoth_shard_cone': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 280, coneSpread: 0.78, color: '#fb923c' });
        break;
      }
      case 'behemoth_volcanic_rain': {
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI / 2) * k + Math.PI / 4;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 105,
            y: pred.y + Math.sin(a) * 105,
            radius: 56,
            color: '#f27d24',
            effectOnDetonate: 'fire_patch',
          });
        }
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 74, color: '#ffe07d' });
        break;
      }

      case 'matriarch_brood_cocoons': {
        [-65, 65].forEach((off) =>
          pushTelegraph({
            type: 'CIRCLE',
            x: boss.x + off,
            y: boss.y + 34,
            radius: 36,
            color: '#84cc16',
            effectOnDetonate: 'egg_zone',
          })
        );
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 340, width: 22, color: '#bef264' });
        break;
      }
      case 'matriarch_acid_volley': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 265, coneSpread: 0.7, color: '#84cc16' });
        break;
      }
      case 'matriarch_hive_surge': {
        boss.bossDashVx = Math.cos(aimToPred) * 350;
        boss.bossDashVy = Math.sin(aimToPred) * 350;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 280, width: 42, color: '#84cc16' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 54, color: '#bef264', effectOnDetonate: 'web_snare' });
        break;
      }
      case 'matriarch_spore_nova': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 160, color: '#84cc16' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 58, color: '#a3e635', effectOnDetonate: 'poison_pool' });
        break;
      }

      case 'arachne_acid_nests': {
        pushTelegraph({ type: 'CIRCLE', x: this.player.x, y: this.player.y, radius: 50, color: '#6ce856', effectOnDetonate: 'poison_pool' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 50, color: '#c4ff9e', effectOnDetonate: 'poison_pool' });
        break;
      }
      case 'arachne_brood_spit': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 260, coneSpread: 0.58, color: '#6ce856' });
        break;
      }
      case 'arachne_fang_lunge': {
        boss.bossDashVx = Math.cos(aimToPred) * 430;
        boss.bossDashVy = Math.sin(aimToPred) * 430;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 300, width: 38, color: '#6ce856' });
        break;
      }
      case 'arachne_widow_ambush': {
        for (let k = 0; k < 6; k++) {
          const a = ((Math.PI * 2) / 6) * k;
          pushTelegraph({
            type: 'CIRCLE',
            x: this.player.x + Math.cos(a) * 105,
            y: this.player.y + Math.sin(a) * 105,
            radius: 40,
            color: '#6ce856',
            effectOnDetonate: 'web_snare',
          });
        }
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 48, color: '#c4ff9e', effectOnDetonate: 'poison_pool' });
        break;
      }

      case 'tyrant_thunder_cage': {
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI / 2) * k;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 95,
            y: pred.y + Math.sin(a) * 95,
            radius: 46,
            color: '#facc15',
            effectOnDetonate: 'electric_zone',
          });
        }
        break;
      }
      case 'tyrant_voltaic_fan': {
        [-0.25, 0, 0.25].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 420, width: 20, color: '#facc15' })
        );
        break;
      }
      case 'tyrant_arc_pursuit': {
        for (let step = 0; step < 4; step++) {
          const px = this.player.x + this.player.vx * (step * 0.2);
          const py = this.player.y + this.player.vy * (step * 0.2);
          pushTelegraph({ type: 'CIRCLE', x: px, y: py, radius: 44, color: '#fde047', effectOnDetonate: step === 3 ? 'electric_zone' : undefined });
        }
        break;
      }
      case 'tyrant_storm_cross': {
        [0, Math.PI / 2, Math.PI / 4, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 210,
            y: pred.y - Math.sin(ang) * 210,
            angle: ang,
            length: 420,
            width: 24,
            color: '#facc15',
          })
        );
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 64, color: '#fef08a', effectOnDetonate: 'electric_zone' });
        break;
      }

      case 'glacier_ice_lances': {
        [-0.18, 0, 0.18].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 440, width: 18, color: '#90e0ef' })
        );
        break;
      }
      case 'glacier_permafrost_cross': {
        pushTelegraph({ type: 'LINE', x: boss.x - 200, y: boss.y, angle: 0, length: 400, width: 26, color: '#90e0ef' });
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y - 200, angle: Math.PI / 2, length: 400, width: 26, color: '#90e0ef' });
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 85, color: '#4ea8de', effectOnDetonate: 'slow_field' });
        break;
      }
      case 'glacier_glacial_prison': {
        pushTelegraph({ type: 'RING', x: pred.x, y: pred.y, radius: 125, color: '#caf0f8' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 60, color: '#4ea8de', effectOnDetonate: 'ice_prison' });
        break;
      }
      case 'glacier_shatter_nova': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 175, color: '#caf0f8' });
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 75, color: '#90e0ef' });
        break;
      }

      case 'grave_unholy_guard': {
        pushTelegraph({ type: 'CIRCLE', x: this.player.x, y: this.player.y, radius: 64, color: '#34d399', effectOnDetonate: 'cursed_zone' });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 90, color: '#10b981' });
        break;
      }
      case 'grave_necrotic_fan': {
        [-0.25, 0, 0.25].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 410, width: 22, color: '#34d399' })
        );
        break;
      }
      case 'grave_crypt_pillars': {
        for (let k = 0; k < 3; k++) {
          const a = aimToPlayer + (k * Math.PI * 2) / 3;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 85,
            y: pred.y + Math.sin(a) * 85,
            radius: 48,
            color: '#34d399',
            effectOnDetonate: 'cursed_zone',
          });
        }
        break;
      }
      case 'grave_soul_harvest': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 150, color: '#34d399' });
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 88, color: '#6ee7b7', effectOnDetonate: 'cursed_zone' });
        break;
      }

      // --- ADVANCED BOSSES (2 PHASES) ---
      case 'tempest_predictive_thunder': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 48, color: '#ffe64d' });
        pushTelegraph({
          type: 'LINE',
          x: boss.x,
          y: boss.y,
          angle: aimToPred,
          length: Math.max(140, Math.hypot(pred.x - boss.x, pred.y - boss.y)),
          width: 22,
          color: '#4dd2ff',
        });
        break;
      }
      case 'tempest_blink_flank': {
        blinkFlank(150, '#ffe64d');
        const newAim = Math.atan2(pred.y - boss.y, pred.x - boss.x);
        [-0.3, 0, 0.3].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: newAim + off, length: 390, width: 24, color: '#ffe64d' })
        );
        break;
      }
      case 'tempest_voltaic_burst': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 290, coneSpread: 0.55, color: '#ffe64d' });
        break;
      }
      case 'tempest_double_crossfire': {
        blinkFlank(165, '#38bdf8');
        [0, Math.PI / 2].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 210,
            y: pred.y - Math.sin(ang) * 210,
            angle: ang,
            length: 420,
            width: 24,
            color: '#38bdf8',
          })
        );
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 64, color: '#ffe64d', effectOnDetonate: 'electric_zone' });
        break;
      }
      case 'tempest_chain_overload': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 155, color: '#38bdf8' });
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI / 2) * k + Math.PI / 4;
          pushTelegraph({
            type: 'CIRCLE',
            x: boss.x + Math.cos(a) * 115,
            y: boss.y + Math.sin(a) * 115,
            radius: 44,
            color: '#ffe64d',
            effectOnDetonate: 'electric_zone',
          });
        }
        break;
      }

      case 'rift_dimensional_leap': {
        blinkFlank(148, '#c084fc');
        const newAim = Math.atan2(pred.y - boss.y, pred.x - boss.x);
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 58, color: '#c084fc' });
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: newAim, length: 300, width: 26, color: '#e879f9' });
        break;
      }
      case 'rift_twin_slash': {
        [-0.22, 0.22].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 380, width: 26, color: '#c084fc' })
        );
        break;
      }
      case 'rift_void_nova': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 175, color: '#c084fc' });
        break;
      }
      case 'rift_echo_ambush': {
        blinkFlank(140, '#e879f9');
        pushTelegraph({ type: 'CIRCLE', x: this.player.x, y: this.player.y, radius: 60, color: '#e879f9' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 64, color: '#c084fc' });
        break;
      }
      case 'rift_singularity_pull': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 120, color: '#e879f9', effectOnDetonate: 'black_hole' });
        break;
      }

      case 'bloodlord_homing_swarm': {
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 74, color: '#ff5c6c' });
        break;
      }
      case 'bloodlord_bat_dash': {
        boss.bossDashVx = Math.cos(aimToPred) * 430;
        boss.bossDashVy = Math.sin(aimToPred) * 430;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 360, width: 34, color: '#ff5c6c' });
        break;
      }
      case 'bloodlord_crimson_siphon': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 92, color: '#b82535', effectOnDetonate: 'blood_siphon' });
        break;
      }
      case 'bloodlord_twin_siphon': {
        [-88, 88].forEach((offset) => {
          const px = pred.x + Math.cos(aimToPlayer + Math.PI / 2) * offset;
          const py = pred.y + Math.sin(aimToPlayer + Math.PI / 2) * offset;
          pushTelegraph({ type: 'CIRCLE', x: px, y: py, radius: 78, color: '#dc2626', effectOnDetonate: 'blood_siphon' });
        });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 165, color: '#ff5c6c' });
        break;
      }
      case 'bloodlord_crimson_rain': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 310, coneSpread: 0.78, color: '#dc2626' });
        for (let k = -1; k <= 1; k++) {
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + k * 78,
            y: pred.y + (k === 0 ? -35 : 35),
            radius: 44,
            color: '#ff5c6c',
          });
        }
        break;
      }

      case 'wyrm_cinder_breath': {
        pushTelegraph({
          type: 'CONE',
          x: boss.x,
          y: boss.y,
          angle: aimToPred,
          radius: 255,
          coneSpread: 0.85,
          color: '#f97316',
        });
        break;
      }
      case 'wyrm_flame_slither': {
        boss.bossDashVx = Math.cos(aimToPred) * 440;
        boss.bossDashVy = Math.sin(aimToPred) * 440;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 380, width: 44, color: '#f97316' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 56, color: '#fb923c', effectOnDetonate: 'fire_patch' });
        break;
      }
      case 'wyrm_magma_ring': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 170, color: '#ef4444' });
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 74, color: '#f97316', effectOnDetonate: 'fire_patch' });
        break;
      }
      case 'wyrm_meteor_eruption': {
        for (let k = 0; k < 5; k++) {
          const a = ((Math.PI * 2) / 5) * k + Math.PI / 6;
          const r = k === 0 ? 0 : 112;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * r,
            y: pred.y + Math.sin(a) * r,
            radius: 54,
            color: '#ef4444',
            effectOnDetonate: 'fire_patch',
          });
        }
        break;
      }
      case 'wyrm_infernal_dive': {
        boss.bossDashVx = Math.cos(aimToPred) * 510;
        boss.bossDashVy = Math.sin(aimToPred) * 510;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 450, width: 52, color: '#ef4444' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 95, color: '#fde047', effectOnDetonate: 'fire_patch' });
        break;
      }

      case 'monarch_tectonic_lances': {
        [-0.32, 0, 0.32].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 480, width: 28, color: '#e63946' })
        );
        break;
      }
      case 'monarch_seismic_aegis': {
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 145, color: '#d9a74a' });
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 90, color: '#f59e0b' });
        break;
      }
      case 'monarch_double_quake': {
        [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 240,
            y: pred.y - Math.sin(ang) * 240,
            angle: ang,
            length: 480,
            width: 26,
            color: '#ff7b54',
          })
        );
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 140, color: '#e63946' });
        break;
      }
      case 'monarch_obsidian_cage': {
        for (let k = 0; k < 6; k++) {
          const a = ((Math.PI * 2) / 6) * k;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 115,
            y: pred.y + Math.sin(a) * 115,
            radius: 48,
            color: '#e63946',
            effectOnDetonate: 'fire_patch',
          });
        }
        break;
      }
      case 'monarch_molten_rush': {
        boss.bossDashVx = Math.cos(aimToPred) * 440;
        boss.bossDashVy = Math.sin(aimToPred) * 440;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 380, width: 52, color: '#f59e0b' });
        break;
      }

      case 'architect_rift_grid': {
        [-100, 0, 100].forEach((off) => {
          pushTelegraph({ type: 'LINE', x: pred.x - 240, y: pred.y + off, angle: 0, length: 480, width: 22, color: '#7b3fe4' });
          pushTelegraph({ type: 'LINE', x: pred.x + off, y: pred.y - 240, angle: Math.PI / 2, length: 480, width: 22, color: '#38bdf8' });
        });
        break;
      }
      case 'architect_void_volley': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 300, coneSpread: 0.72, color: '#a855f7' });
        break;
      }
      case 'architect_singularity_collapse': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 145, color: '#e879f9', effectOnDetonate: 'black_hole' });
        pushTelegraph({ type: 'CIRCLE', x: this.player.x, y: this.player.y, radius: 75, color: '#38bdf8' });
        break;
      }
      case 'architect_diagonal_lattice': {
        [-95, 0, 95].forEach((off) => {
          pushTelegraph({ type: 'LINE', x: pred.x - 200 + off, y: pred.y - 200, angle: Math.PI / 4, length: 480, width: 22, color: '#38bdf8' });
          pushTelegraph({ type: 'LINE', x: pred.x + 200 + off, y: pred.y - 200, angle: (3 * Math.PI) / 4, length: 480, width: 22, color: '#a855f7' });
        });
        break;
      }
      case 'architect_twin_paradox': {
        [-115, 115].forEach((off) => {
          const px = pred.x + Math.cos(aimToPlayer + Math.PI / 2) * off;
          const py = pred.y + Math.sin(aimToPlayer + Math.PI / 2) * off;
          pushTelegraph({ type: 'CIRCLE', x: px, y: py, radius: 112, color: '#e879f9', effectOnDetonate: 'black_hole' });
        });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 170, color: '#38bdf8' });
        break;
      }

      case 'scarlet_swoop_plumes': {
        boss.bossDashVx = Math.cos(aimToPred) * 460;
        boss.bossDashVy = Math.sin(aimToPred) * 460;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 420, width: 34, color: '#e11d48' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 72, color: '#fda4af' });
        break;
      }
      case 'scarlet_feather_cone': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 290, coneSpread: 0.85, color: '#fb7185' });
        break;
      }
      case 'scarlet_crimson_crown': {
        [-95, 95].forEach((offset) => {
          const px = pred.x + Math.cos(aimToPlayer + Math.PI / 2) * offset;
          const py = pred.y + Math.sin(aimToPlayer + Math.PI / 2) * offset;
          pushTelegraph({ type: 'CIRCLE', x: px, y: py, radius: 88, color: '#e11d48', effectOnDetonate: 'blood_siphon' });
        });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 175, color: '#f59e0b' });
        break;
      }
      case 'scarlet_triple_wing': {
        boss.bossDashVx = Math.cos(aimToPred) * 490;
        boss.bossDashVy = Math.sin(aimToPred) * 490;
        [-0.2, 0, 0.2].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 430, width: 26, color: '#e11d48' })
        );
        break;
      }
      case 'scarlet_blood_judgment': {
        [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 230,
            y: pred.y - Math.sin(ang) * 230,
            angle: ang,
            length: 460,
            width: 24,
            color: '#e11d48',
          })
        );
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 84, color: '#fb7185', effectOnDetonate: 'blood_siphon' });
        break;
      }

      case 'warden_clock_hands': {
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 460, width: 24, color: '#d9a74a' });
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + Math.PI / 2, length: 340, width: 20, color: '#58c4d6' });
        break;
      }
      case 'warden_gear_barrage': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 295, coneSpread: 0.65, color: '#d9a74a' });
        break;
      }
      case 'warden_temporal_paradox': {
        pushTelegraph({ type: 'CIRCLE', x: this.player.x, y: this.player.y, radius: 112, color: '#58c4d6', effectOnDetonate: 'slow_field' });
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 480, width: 26, color: '#fff3b0' });
        break;
      }
      case 'warden_quad_sweep': {
        for (let k = 0; k < 4; k++) {
          const ang = aimToPred + (k * Math.PI) / 4;
          pushTelegraph({
            type: 'LINE',
            x: boss.x - Math.cos(ang) * 230,
            y: boss.y - Math.sin(ang) * 230,
            angle: ang,
            length: 460,
            width: 24,
            color: k % 2 === 0 ? '#d9a74a' : '#58c4d6',
          });
        }
        break;
      }
      case 'warden_time_lock_crush': {
        pushTelegraph({ type: 'CIRCLE', x: this.player.x, y: this.player.y, radius: 115, color: '#58c4d6', effectOnDetonate: 'slow_field' });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 185, color: '#d9a74a' });
        break;
      }

      // --- ENDGAME APEX BOSSES (3 PHASES) ---
      case 'chronos_star_beams': {
        [-0.36, 0, 0.36].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 500, width: 22, color: '#4dd2ff' })
        );
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 48, color: '#d957c8' });
        break;
      }
      case 'chronos_astral_missiles': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 305, coneSpread: 0.85, color: '#d957c8' });
        break;
      }
      case 'chronos_astral_blink': {
        blinkFlank(175, '#4dd2ff');
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 75, color: '#d957c8' });
        break;
      }
      case 'chronos_black_hole': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 135, color: '#d957c8', effectOnDetonate: 'black_hole' });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 220, color: '#fff3b0' });
        break;
      }
      case 'chronos_constellation_fan': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 310, coneSpread: 0.72, color: '#4dd2ff' });
        [-0.48, 0.48].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 480, width: 20, color: '#d957c8' })
        );
        break;
      }
      case 'chronos_supernova_collapse': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 140, color: '#f43f5e', effectOnDetonate: 'black_hole' });
        [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 240,
            y: pred.y - Math.sin(ang) * 240,
            angle: ang,
            length: 480,
            width: 24,
            color: '#4dd2ff',
          })
        );
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 240, color: '#d957c8' });
        break;
      }

      case 'leviathan_tidal_wave': {
        [-0.24, 0, 0.24].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 500, width: 30, color: '#06b6d4' })
        );
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 64, color: '#67e8f9' });
        break;
      }
      case 'leviathan_cryo_spiral': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 310, coneSpread: 0.9, color: '#22d3ee' });
        break;
      }
      case 'leviathan_glacial_vortex': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 125, color: '#06b6d4', effectOnDetonate: 'slow_field' });
        pushTelegraph({ type: 'RING', x: pred.x, y: pred.y, radius: 165, color: '#ecfeff' });
        break;
      }
      case 'leviathan_maelstrom_surge': {
        boss.bossDashVx = Math.cos(aimToPred) * 450;
        boss.bossDashVy = Math.sin(aimToPred) * 450;
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 420, width: 46, color: '#06b6d4' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 75, color: '#67e8f9', effectOnDetonate: 'slow_field' });
        break;
      }
      case 'leviathan_iceberg_eruption': {
        for (let k = 0; k < 5; k++) {
          const a = ((Math.PI * 2) / 5) * k;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 108,
            y: pred.y + Math.sin(a) * 108,
            radius: 52,
            color: '#67e8f9',
            effectOnDetonate: k === 0 ? 'ice_prison' : undefined,
          });
        }
        break;
      }
      case 'leviathan_abyssal_deluge': {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 135, color: '#06b6d4', effectOnDetonate: 'slow_field' });
        [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: boss.x - Math.cos(ang) * 260,
            y: boss.y - Math.sin(ang) * 260,
            angle: ang,
            length: 520,
            width: 28,
            color: '#ecfeff',
          })
        );
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 245, color: '#22d3ee' });
        break;
      }

      case 'weaver_paradox_beams': {
        [-0.45, 0, 0.45].forEach((off) =>
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred + off, length: 490, width: 22, color: '#a855f7' })
        );
        break;
      }
      case 'weaver_boomerang_threads': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 300, coneSpread: 0.85, color: '#e879f9' });
        break;
      }
      case 'weaver_temporal_rupture': {
        pushTelegraph({ type: 'CIRCLE', x: this.player.x, y: this.player.y, radius: 118, color: '#f43f5e', effectOnDetonate: 'slow_field' });
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 108, color: '#d9a74a', effectOnDetonate: 'black_hole' });
        break;
      }
      case 'weaver_entropy_blink': {
        blinkFlank(155, '#e879f9');
        pushTelegraph({ type: 'CIRCLE', x: boss.x, y: boss.y, radius: 74, color: '#f43f5e' });
        break;
      }
      case 'weaver_dimensional_snare': {
        for (let k = 0; k < 6; k++) {
          const a = ((Math.PI * 2) / 6) * k;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 112,
            y: pred.y + Math.sin(a) * 112,
            radius: 44,
            color: '#a855f7',
            effectOnDetonate: k % 2 === 0 ? 'slow_field' : undefined,
          });
        }
        break;
      }
      case 'weaver_cataclysm_weave': {
        [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 240,
            y: pred.y - Math.sin(ang) * 240,
            angle: ang,
            length: 480,
            width: 24,
            color: '#f43f5e',
          })
        );
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 125, color: '#a855f7', effectOnDetonate: 'black_hole' });
        break;
      }

      // --- SOLARIS ECLIPSE (SUPREME 4-PHASE BOSS) ---
      case 'eclipse_star_judgment': {
        const isHigh = phase >= 2;
        for (let k = 0; k < 4; k++) {
          const ang = (Math.PI / 4) * k + (isHigh ? Math.PI / 8 : 0);
          pushTelegraph({
            type: 'LINE',
            x: boss.x - Math.cos(ang) * 280,
            y: boss.y - Math.sin(ang) * 280,
            angle: ang,
            length: 560,
            width: 26,
            color: isHigh ? '#ff387d' : '#ffe46b',
          });
        }
        if (isHigh) {
          pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 560, width: 26, color: '#ffe46b' });
        }
        break;
      }
      case 'eclipse_crescent_blades': {
        pushTelegraph({ type: 'CONE', x: boss.x, y: boss.y, angle: aimToPred, radius: 330, coneSpread: 1.0, color: '#ffe46b' });
        break;
      }
      case 'eclipse_solar_runes': {
        const runeCount = phase >= 2 ? 8 : 6;
        for (let k = 0; k < runeCount; k++) {
          const a = ((Math.PI * 2) / runeCount) * k + Math.PI / 8;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 112,
            y: pred.y + Math.sin(a) * 112,
            radius: 62,
            color: k % 2 === 0 ? '#ff387d' : '#ffe46b',
            effectOnDetonate: phase >= 2 && k === 0 ? 'black_hole' : k === 1 ? 'slow_field' : undefined,
          });
        }
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 220, color: '#c084fc' });
        break;
      }
      case 'eclipse_monolith_rain': {
        for (let k = 0; k < 6; k++) {
          const a = ((Math.PI * 2) / 6) * k;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 124,
            y: pred.y + Math.sin(a) * 124,
            radius: 58,
            color: '#ff387d',
            effectOnDetonate: k % 3 === 0 ? 'fire_patch' : undefined,
          });
        }
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 245, color: '#ffe46b' });
        break;
      }
      case 'eclipse_imperial_corridor': {
        const perp = aimToPlayer + Math.PI / 2;
        [-95, 95].forEach((side) => {
          const sx = this.player.x + Math.cos(perp) * side - Math.cos(aimToPlayer) * 230;
          const sy = this.player.y + Math.sin(perp) * side - Math.sin(aimToPlayer) * 230;
          pushTelegraph({ type: 'LINE', x: sx, y: sy, angle: aimToPlayer, length: 500, width: 26, color: '#c084fc' });
        });
        pushTelegraph({ type: 'LINE', x: boss.x, y: boss.y, angle: aimToPred, length: 520, width: 24, color: '#ffe46b' });
        break;
      }
      case 'eclipse_imperial_convergence': {
        [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((ang) =>
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 260,
            y: pred.y - Math.sin(ang) * 260,
            angle: ang,
            length: 520,
            width: 26,
            color: '#c084fc',
          })
        );
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 130, color: '#ff387d', effectOnDetonate: 'black_hole' });
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 250, color: '#ffe46b' });
        break;
      }
      case 'eclipse_total_doomsday': {
        for (let k = 0; k < 4; k++) {
          const ang = (Math.PI / 4) * k;
          pushTelegraph({
            type: 'LINE',
            x: pred.x - Math.cos(ang) * 280,
            y: pred.y - Math.sin(ang) * 280,
            angle: ang,
            length: 560,
            width: 28,
            color: '#ef4444',
          });
        }
        for (let k = 0; k < 8; k++) {
          const a = ((Math.PI * 2) / 8) * k;
          pushTelegraph({
            type: 'CIRCLE',
            x: pred.x + Math.cos(a) * 130,
            y: pred.y + Math.sin(a) * 130,
            radius: 54,
            color: k % 2 === 0 ? '#ef4444' : '#ffe46b',
            effectOnDetonate: k === 0 ? 'black_hole' : undefined,
          });
        }
        pushTelegraph({ type: 'RING', x: boss.x, y: boss.y, radius: 270, color: '#ff387d' });
        break;
      }

      default: {
        pushTelegraph({ type: 'CIRCLE', x: pred.x, y: pred.y, radius: 64, color: def.color });
        break;
      }
    }
  }

  private executeBossPatternAttack(boss: Enemy, projSpeedMult: number) {
    const arch = boss.bossArchetype;
    if (!arch) return;
    const profile = getBossCombatProfile(arch);
    const pattern =
      profile.patterns.find((p) => p.id === boss.bossCurrentPatternId) || profile.patterns[0];
    const phase = boss.bossPhase || 1;
    const phaseCfg = getBossPhaseConfig(arch, phase);
    const speedScale = projSpeedMult * phaseCfg.projSpeedMult;

    const pred = this.getPredictedPlayerPos(0.3);
    const aimToPred = Math.atan2(pred.y - boss.y, pred.x - boss.x);
    const baseDmg = Math.max(16, Math.round(boss.damage * (pattern.kind === 'SPECIAL' ? 0.82 : 0.7)));

    boss.bossState = 'CASTING';
    boss.bossStateTimer = pattern.castRecovery;
    if (pattern.vulnerableAfter && pattern.vulnerableAfter > 0) {
      boss.bossVulnerableTimer = Math.max(boss.bossVulnerableTimer || 0, pattern.vulnerableAfter);
    }
    if (pattern.comboFollowUpId) {
      boss.bossQueuedComboId = pattern.comboFollowUpId;
    }

    this.triggerCameraShake(pattern.kind === 'SPECIAL' ? 9 : 5);

    const fireFan = (
      count: number,
      spread: number,
      spd: number,
      projKind: EnemyProjectile['kind'],
      color: string,
      coreColor: string,
      behavior: EnemyProjectile['behavior'] = 'straight',
      radius = 8,
      life = 2.7,
      centerAngle = aimToPred
    ) => {
      for (let i = 0; i < count; i++) {
        const a = count === 1 ? centerAngle : centerAngle + (i / (count - 1) - 0.5) * spread;
        const finalSpd = spd * speedScale;
        this.enemyProjectiles.push({
          x: boss.x,
          y: boss.y,
          vx: Math.cos(a) * finalSpd,
          vy: Math.sin(a) * finalSpd,
          speed: finalSpd,
          radius,
          damage: baseDmg,
          life,
          maxLife: life,
          kind: projKind,
          behavior,
          color,
          coreColor,
          sourceEnemyId: boss.id,
        });
      }
    };

    const fireRing = (
      count: number,
      spd: number,
      projKind: EnemyProjectile['kind'],
      color: string,
      coreColor: string,
      behavior: EnemyProjectile['behavior'] = 'straight',
      offsetAngle = 0,
      radius = 8,
      life = 2.9
    ) => {
      for (let i = 0; i < count; i++) {
        const a = ((Math.PI * 2) / count) * i + offsetAngle;
        const finalSpd = spd * speedScale;
        this.enemyProjectiles.push({
          x: boss.x,
          y: boss.y,
          vx: Math.cos(a) * finalSpd,
          vy: Math.sin(a) * finalSpd,
          speed: finalSpd,
          radius,
          damage: baseDmg,
          life,
          maxLife: life,
          kind: projKind,
          behavior,
          color,
          coreColor,
          sourceEnemyId: boss.id,
        });
      }
    };

    switch (pattern.id) {
      // --- WRAITH ---
      case 'wraith_boomerang_scythes':
        fireFan(3, 0.52, 280, 'scythe', '#47c98a', '#a8ffcf', 'boomerang', 9, 2.3);
        break;
      case 'wraith_spectral_step':
        fireFan(2, 0.2, 260, 'scythe', '#47c98a', '#a8ffcf', 'straight', 8, 2.2);
        break;
      case 'wraith_reap_arc':
        fireFan(4, 0.9, 265, 'scythe', '#47c98a', '#a8ffcf', 'straight', 9, 1.9);
        break;
      case 'wraith_guillotine_x':
        fireFan(5, 0.72, 285, 'scythe', '#47c98a', '#a8ffcf', 'boomerang', 9, 2.4);
        break;

      // --- SERAPH ---
      case 'seraph_solar_cross':
        fireFan(4, 0.5, 245, 'solar', '#d9a74a', '#fff3b0', 'straight', 7, 2.5);
        break;
      case 'seraph_golden_fan':
        fireFan(5, 0.6, 255, 'solar', '#d9a74a', '#fff3b0', 'straight', 7, 2.6);
        break;
      case 'seraph_halo_repulse':
        fireRing(8, 215, 'solar', '#ffe46b', '#fff9d6', 'straight', aimToPred, 7, 2.4);
        break;
      case 'seraph_divine_judgment':
        fireFan(7, 1.05, 255, 'solar', '#d9a74a', '#fff3b0', 'straight', 8, 2.7);
        break;

      // --- IRON COLOSSUS ---
      case 'colossus_seismic_slam':
        fireRing(6, 175, 'ember', '#d96b27', '#ffe07d', 'straight', aimToPred, 8, 2.3);
        break;
      case 'colossus_anvil_barrage':
        fireFan(5, 0.72, 210, 'ember', '#d96b27', '#ffe07d', 'straight', 8, 2.5);
        break;
      case 'colossus_armored_charge':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        break;
      case 'colossus_forge_quake':
        fireRing(8, 195, 'ember', '#d96b27', '#ffe07d', 'straight', aimToPred, 8, 2.6);
        break;

      // --- PONTIFF ---
      case 'pontiff_escape_pillars':
        fireFan(4, 0.45, 130, 'cursed', '#5ce1f2', '#e0fbff', 'accelerate', 8, 2.7);
        break;
      case 'pontiff_inquisition_ring':
        fireFan(5, 0.62, 125, 'cursed', '#5ce1f2', '#e0fbff', 'accelerate', 8, 2.8);
        break;
      case 'pontiff_closed_cathedral':
        fireFan(7, 0.85, 120, 'cursed', '#5ce1f2', '#e0fbff', 'accelerate', 8, 2.9);
        break;

      // --- BEHEMOTH ---
      case 'behemoth_brutal_rush':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(3, 0.4, 195, 'ember', '#f27d24', '#ffe07d', 'straight', 8, 2.3);
        break;
      case 'behemoth_magma_slam':
        fireRing(6, 190, 'ember', '#f27d24', '#ffe07d', 'straight', aimToPred, 8, 2.4);
        break;
      case 'behemoth_shard_cone':
        fireFan(6, 0.78, 215, 'ember', '#f27d24', '#ffe07d', 'straight', 8, 2.4);
        break;
      case 'behemoth_volcanic_rain':
        fireRing(8, 205, 'ember', '#f27d24', '#ffe07d', 'straight', aimToPred, 9, 2.5);
        break;

      // --- BROOD MATRIARCH ---
      case 'matriarch_brood_cocoons':
        fireFan(3, 0.4, 175, 'spore', '#84cc16', '#ecfccb', 'straight', 7, 2.6);
        break;
      case 'matriarch_acid_volley':
        fireFan(5, 0.68, 205, 'spore', '#84cc16', '#ecfccb', 'straight', 7, 2.7);
        break;
      case 'matriarch_hive_surge':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(4, 0.6, 190, 'spore', '#84cc16', '#ecfccb', 'straight', 7, 2.5);
        break;
      case 'matriarch_spore_nova':
        fireRing(10, 175, 'spore', '#84cc16', '#ecfccb', 'straight', aimToPred, 7, 3.0);
        break;

      // --- ARACHNE ---
      case 'arachne_acid_nests':
        fireFan(3, 0.4, 215, 'spore', '#6ce856', '#c4ff9e', 'straight', 7, 2.5);
        break;
      case 'arachne_brood_spit':
        fireFan(4, 0.56, 235, 'spore', '#6ce856', '#c4ff9e', 'straight', 7, 2.5);
        break;
      case 'arachne_fang_lunge':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(3, 0.36, 240, 'spore', '#6ce856', '#c4ff9e', 'straight', 7, 2.2);
        break;
      case 'arachne_widow_ambush':
        fireFan(7, 0.88, 225, 'spore', '#6ce856', '#c4ff9e', 'straight', 7, 2.6);
        break;

      // --- STORM TYRANT ---
      case 'tyrant_thunder_cage':
        fireFan(3, 0.35, 250, 'lightning', '#facc15', '#ffffff', 'straight', 7, 2.5);
        break;
      case 'tyrant_voltaic_fan':
        fireFan(5, 0.65, 240, 'lightning', '#facc15', '#ffffff', 'straight', 7, 2.8);
        break;
      case 'tyrant_arc_pursuit':
        fireFan(4, 0.42, 265, 'lightning', '#fde047', '#ffffff', 'straight', 7, 2.5);
        break;
      case 'tyrant_storm_cross':
        fireRing(8, 235, 'lightning', '#facc15', '#ffffff', 'straight', aimToPred, 8, 2.6);
        break;

      // --- GLACIER ---
      case 'glacier_ice_lances':
        fireFan(5, 0.55, 285, 'frost', '#4ea8de', '#ffffff', 'straight', 7, 2.5);
        break;
      case 'glacier_permafrost_cross':
        fireRing(6, 225, 'frost', '#90e0ef', '#ffffff', 'straight', aimToPred, 7, 2.5);
        break;
      case 'glacier_glacial_prison':
        fireFan(4, 0.5, 245, 'frost', '#4ea8de', '#ffffff', 'straight', 7, 2.4);
        break;
      case 'glacier_shatter_nova':
        fireRing(8, 275, 'frost', '#90e0ef', '#ffffff', 'straight', aimToPred, 7, 2.6);
        break;

      // --- GRAVE SOVEREIGN ---
      case 'grave_unholy_guard': {
        const activeBossMinions = this.enemies.filter((e) => e.isSummonedMinion && !e.isDying).length;
        if (activeBossMinions < 6) {
          this.spawnEnemyAt(boss.x - 45, boss.y, 'bulwark', true, true);
          this.spawnEnemyAt(boss.x + 45, boss.y, 'crawler', true, true);
        }
        fireFan(3, 0.4, 180, 'cursed', '#34d399', '#99f6e4', 'straight', 7, 2.7);
        break;
      }
      case 'grave_necrotic_fan':
        fireFan(5, 0.65, 195, 'cursed', '#34d399', '#99f6e4', 'straight', 8, 3.0);
        break;
      case 'grave_crypt_pillars':
        fireFan(4, 0.52, 185, 'cursed', '#34d399', '#99f6e4', 'straight', 8, 2.8);
        break;
      case 'grave_soul_harvest':
        fireRing(8, 185, 'cursed', '#34d399', '#99f6e4', 'straight', aimToPred, 8, 2.9);
        break;

      // --- TEMPEST ---
      case 'tempest_predictive_thunder':
        fireFan(3, 0.35, 305, 'lightning', '#ffe64d', '#ffffff', 'straight', 7, 2.2);
        break;
      case 'tempest_blink_flank':
        fireFan(4, 0.46, 300, 'lightning', '#ffe64d', '#ffffff', 'straight', 7, 2.3);
        break;
      case 'tempest_voltaic_burst':
        fireFan(5, 0.52, 315, 'lightning', '#ffe64d', '#ffffff', 'straight', 7, 2.2);
        break;
      case 'tempest_double_crossfire':
        fireFan(6, 0.65, 315, 'lightning', '#38bdf8', '#ffffff', 'straight', 7, 2.4);
        break;
      case 'tempest_chain_overload':
        fireRing(8, 285, 'lightning', '#ffe64d', '#ffffff', 'straight', aimToPred, 7, 2.4);
        break;

      // --- RIFT STALKER ---
      case 'rift_dimensional_leap':
        fireFan(3, 0.42, 220, 'void', '#c084fc', '#f5d0fe', 'straight', 7, 2.4);
        break;
      case 'rift_twin_slash':
        fireFan(5, 0.56, 235, 'void', '#c084fc', '#f5d0fe', 'straight', 8, 2.5);
        break;
      case 'rift_void_nova':
        fireRing(10, 200, 'void', '#c084fc', '#f5d0fe', 'straight', aimToPred, 7, 3.0);
        break;
      case 'rift_echo_ambush':
        fireFan(6, 0.72, 230, 'void', '#e879f9', '#ffffff', 'accelerate', 8, 2.7);
        break;
      case 'rift_singularity_pull':
        fireRing(8, 190, 'void', '#c084fc', '#e879f9', 'homing', aimToPred, 8, 2.9);
        break;

      // --- BLOODLORD ---
      case 'bloodlord_homing_swarm':
        fireFan(4, 0.95, 165, 'blood', '#b82535', '#ff5c6c', 'homing', 8, 3.0);
        break;
      case 'bloodlord_bat_dash':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(3, 0.4, 210, 'blood', '#ff5c6c', '#ffe4e6', 'straight', 7, 2.4);
        break;
      case 'bloodlord_crimson_siphon':
        fireFan(5, 1.05, 170, 'blood', '#b82535', '#ff5c6c', 'homing', 8, 3.1);
        break;
      case 'bloodlord_twin_siphon':
        fireFan(6, 1.2, 175, 'blood', '#dc2626', '#fda4af', 'homing', 8, 3.2);
        break;
      case 'bloodlord_crimson_rain':
        fireFan(7, 0.82, 235, 'blood', '#ff5c6c', '#ffffff', 'accelerate', 8, 2.7);
        break;

      // --- EMBER WYRM ---
      case 'wyrm_cinder_breath':
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'fire_patch',
          x: boss.x + Math.cos(aimToPred) * 58,
          y: boss.y + Math.sin(aimToPred) * 58,
          radius: 44,
          life: 4.0,
          maxLife: 4.0,
          warmupTimer: 0.25,
          tickTimer: 0.45,
          damage: Math.round(boss.damage * 0.55),
        });
        fireFan(6, 0.82, 225, 'ember', '#f97316', '#fde047', 'straight', 8, 2.8);
        break;
      case 'wyrm_flame_slither':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'fire_patch',
          x: boss.x,
          y: boss.y,
          radius: 48,
          life: 4.4,
          maxLife: 4.4,
          warmupTimer: 0.3,
          tickTimer: 0.45,
          damage: Math.round(boss.damage * 0.58),
        });
        fireFan(4, 0.5, 220, 'ember', '#f97316', '#fde047', 'straight', 8, 2.5);
        break;
      case 'wyrm_magma_ring':
        fireRing(10, 210, 'ember', '#ef4444', '#fde047', 'straight', aimToPred, 8, 2.7);
        break;
      case 'wyrm_meteor_eruption':
        fireRing(8, 225, 'ember', '#f97316', '#ffffff', 'accelerate', aimToPred, 8, 2.8);
        break;
      case 'wyrm_infernal_dive':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireRing(12, 220, 'ember', '#ef4444', '#fde047', 'straight', aimToPred, 8, 2.8);
        break;

      // --- OBSIDIAN MONARCH ---
      case 'monarch_tectonic_lances':
        fireFan(6, 0.85, 250, 'ember', '#e63946', '#fff3b0', 'straight', 9, 2.7);
        break;
      case 'monarch_seismic_aegis':
        boss.shieldHp = (boss.shieldHp || 0) + Math.round(boss.maxHp * 0.02);
        fireRing(6, 220, 'ember', '#f59e0b', '#fff3b0', 'straight', aimToPred, 9, 2.6);
        break;
      case 'monarch_double_quake':
        fireRing(10, 240, 'ember', '#e63946', '#fff3b0', 'straight', aimToPred, 9, 2.8);
        break;
      case 'monarch_obsidian_cage':
        fireRing(8, 235, 'ember', '#f59e0b', '#fde047', 'straight', aimToPred, 9, 2.8);
        break;
      case 'monarch_molten_rush':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(5, 0.65, 245, 'ember', '#e63946', '#fff3b0', 'straight', 8, 2.5);
        break;

      // --- VOID ARCHITECT ---
      case 'architect_rift_grid':
        fireFan(5, 0.72, 195, 'void', '#7b3fe4', '#38bdf8', 'accelerate', 8, 2.9);
        break;
      case 'architect_void_volley':
        fireFan(5, 0.68, 190, 'void', '#a855f7', '#38bdf8', 'homing', 8, 3.0);
        break;
      case 'architect_singularity_collapse':
        fireRing(8, 195, 'void', '#7b3fe4', '#38bdf8', 'accelerate', aimToPred, 8, 3.0);
        break;
      case 'architect_diagonal_lattice':
        fireRing(8, 200, 'void', '#38bdf8', '#e879f9', 'straight', Math.PI / 4, 8, 2.9);
        break;
      case 'architect_twin_paradox':
        fireRing(10, 195, 'void', '#7b3fe4', '#38bdf8', 'homing', aimToPred, 8, 3.1);
        break;

      // --- SCARLET SERAPH ---
      case 'scarlet_swoop_plumes':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(5, 0.75, 240, 'blood', '#e11d48', '#fff1f2', 'straight', 8, 2.7);
        break;
      case 'scarlet_feather_cone':
        fireFan(6, 0.85, 250, 'blood', '#fb7185', '#fff1f2', 'straight', 8, 2.7);
        break;
      case 'scarlet_crimson_crown':
        fireRing(9, 225, 'blood', '#e11d48', '#fff1f2', 'homing', aimToPred, 8, 2.9);
        break;
      case 'scarlet_triple_wing':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(3, 0.52, 260, 'crescent', '#fb7185', '#fff1f2', 'boomerang', 10, 2.6);
        break;
      case 'scarlet_blood_judgment':
        fireRing(10, 240, 'blood', '#e11d48', '#fff1f2', 'accelerate', aimToPred, 8, 2.9);
        break;

      // --- WARDEN ---
      case 'warden_clock_hands':
        fireFan(6, 0.72, 215, 'clock', '#d9a74a', '#fff3b0', 'straight', 8, 2.6);
        break;
      case 'warden_gear_barrage':
        fireFan(5, 0.62, 225, 'clock', '#d9a74a', '#fff3b0', 'straight', 8, 2.6);
        break;
      case 'warden_temporal_paradox':
        fireRing(6, 200, 'clock', '#58c4d6', '#fff3b0', 'straight', aimToPred, 8, 2.6);
        break;
      case 'warden_quad_sweep':
        fireRing(8, 220, 'clock', '#d9a74a', '#fff3b0', 'straight', aimToPred, 8, 2.8);
        break;
      case 'warden_time_lock_crush':
        fireRing(8, 210, 'clock', '#58c4d6', '#fff3b0', 'accelerate', aimToPred, 8, 2.8);
        break;

      // --- CHRONOS (3 PHASES) ---
      case 'chronos_star_beams':
        fireFan(5, 0.75, 195, 'cosmic', '#4dd2ff', '#ffffff', 'accelerate', 8, 2.9);
        break;
      case 'chronos_astral_missiles':
        fireFan(5, 0.85, 185, 'cosmic', '#d957c8', '#ffffff', 'homing', 8, 3.0);
        break;
      case 'chronos_astral_blink':
        fireRing(6, 195, 'cosmic', '#4dd2ff', '#ffffff', 'straight', aimToPred, 8, 2.7);
        break;
      case 'chronos_black_hole':
        fireRing(8, 185, 'cosmic', '#d957c8', '#ffffff', 'homing', aimToPred, 8, 3.0);
        break;
      case 'chronos_constellation_fan':
        fireFan(7, 0.95, 195, 'cosmic', '#4dd2ff', '#ffffff', 'accelerate', 8, 2.9);
        break;
      case 'chronos_supernova_collapse':
        fireRing(14, 195, 'cosmic', '#f43f5e', '#fff3b0', 'accelerate', aimToPred, 9, 3.1);
        break;

      // --- ABYSSAL LEVIATHAN (3 PHASES) ---
      case 'leviathan_tidal_wave':
        fireFan(6, 0.85, 265, 'frost', '#06b6d4', '#ecfeff', 'straight', 8, 2.7);
        break;
      case 'leviathan_cryo_spiral':
        fireFan(7, 0.95, 275, 'frost', '#22d3ee', '#ecfeff', 'straight', 8, 2.8);
        break;
      case 'leviathan_glacial_vortex':
        fireRing(10, 260, 'frost', '#06b6d4', '#ecfeff', 'straight', aimToPred, 8, 2.8);
        break;
      case 'leviathan_maelstrom_surge':
        boss.knockbackX = boss.bossDashVx || 0;
        boss.knockbackY = boss.bossDashVy || 0;
        fireFan(6, 0.72, 265, 'frost', '#06b6d4', '#ecfeff', 'straight', 8, 2.6);
        break;
      case 'leviathan_iceberg_eruption':
        fireRing(12, 275, 'frost', '#67e8f9', '#ecfeff', 'straight', aimToPred, 8, 2.8);
        break;
      case 'leviathan_abyssal_deluge':
        fireRing(16, 260, 'frost', '#22d3ee', '#ecfeff', 'accelerate', aimToPred, 8, 3.0);
        break;

      // --- ENTROPY WEAVER (3 PHASES) ---
      case 'weaver_paradox_beams':
        fireFan(5, 0.78, 235, 'cosmic', '#a855f7', '#f43f5e', 'accelerate', 8, 2.7);
        break;
      case 'weaver_boomerang_threads':
        fireFan(6, 0.88, 245, 'scythe', '#e879f9', '#f43f5e', 'boomerang', 9, 2.5);
        break;
      case 'weaver_temporal_rupture':
        fireRing(7, 230, 'scythe', '#a855f7', '#f43f5e', 'accelerate', aimToPred, 9, 2.7);
        break;
      case 'weaver_entropy_blink':
        fireFan(5, 0.68, 240, 'cosmic', '#f43f5e', '#fdf4ff', 'homing', 8, 2.8);
        break;
      case 'weaver_dimensional_snare':
        fireRing(8, 235, 'scythe', '#a855f7', '#f43f5e', 'boomerang', aimToPred, 9, 2.6);
        break;
      case 'weaver_cataclysm_weave':
        fireRing(12, 245, 'scythe', '#f43f5e', '#fdf4ff', 'boomerang', aimToPred, 9, 2.7);
        break;

      // --- SOLARIS ECLIPSE (4 PHASES) ---
      case 'eclipse_star_judgment':
        fireRing(phase >= 2 ? 16 : 12, 180, 'solar', '#ffe46b', '#fff9d6', 'accelerate', phase >= 2 ? Math.PI / 8 : 0, 8, 3.0);
        fireFan(phase >= 3 ? 6 : 5, 1.05, 245, 'crescent', '#ffe46b', '#fff9d6', 'boomerang', 12, 2.8);
        break;
      case 'eclipse_crescent_blades':
        fireFan(phase >= 3 ? 7 : 5, 1.1, 255, 'crescent', '#ffe46b', '#fff9d6', 'boomerang', 12, 2.8);
        break;
      case 'eclipse_solar_runes':
        fireRing(phase >= 2 ? 20 : 16, 175, 'cosmic', '#ff387d', '#fff9d6', 'accelerate', aimToPred, 8, 3.2);
        break;
      case 'eclipse_monolith_rain':
        fireRing(22, 185, 'solar', '#ff387d', '#fff9d6', 'accelerate', aimToPred, 8, 3.2);
        fireFan(4, 0.9, 195, 'cosmic', '#c084fc', '#ffe8f3', 'homing', 9, 3.2);
        break;
      case 'eclipse_imperial_corridor':
        fireFan(7, 0.88, 225, 'solar', '#c084fc', '#fff9d6', 'accelerate', 9, 2.9);
        break;
      case 'eclipse_imperial_convergence':
        fireRing(24, 185, 'cosmic', '#c084fc', '#ffe8f3', 'accelerate', aimToPred, 8, 3.2);
        fireFan(7, 1.1, 255, 'crescent', '#ffe46b', '#fff9d6', 'boomerang', 12, 2.8);
        this.bossCameraPulseTimer = 0.85;
        this.bossCameraPulsePeakZoom = computeEffectiveBossPulseZoom(this.baseCameraZoom, 1.2);
        break;
      case 'eclipse_total_doomsday':
        fireRing(28, 190, 'solar', '#ef4444', '#fff9d6', 'accelerate', aimToPred, 9, 3.3);
        fireRing(6, 185, 'cosmic', '#c084fc', '#ffe8f3', 'homing', Math.PI / 6, 9, 3.3);
        fireFan(7, 1.2, 260, 'crescent', '#ffe46b', '#fff9d6', 'boomerang', 12, 2.9);
        this.bossCameraPulseTimer = 0.95;
        this.bossCameraPulsePeakZoom = computeEffectiveBossPulseZoom(this.baseCameraZoom, 1.22);
        break;

      default:
        fireFan(5, 0.65, 220, 'solar', '#f3d078', '#fff3b0', 'straight', 8, 2.6);
        break;
    }
  }

  private updateBossBehavior(
    boss: Enemy,
    dist: number,
    _dx: number,
    _dy: number,
    moveVx: number,
    moveVy: number,
    effectiveSpeed: number,
    dt: number,
    projSpeedMult: number
  ) {
    const arch = boss.bossArchetype;
    if (!arch) {
      boss.x += moveVx * effectiveSpeed * dt;
      boss.y += moveVy * effectiveSpeed * dt;
      return;
    }

    const profile = getBossCombatProfile(arch);
    boss.bossMaxPhases = profile.maxPhases;

    // Tick down per-pattern cooldowns & transition timers
    if (boss.bossPatternCooldowns) {
      for (const key of Object.keys(boss.bossPatternCooldowns)) {
        if (boss.bossPatternCooldowns[key] > 0) {
          boss.bossPatternCooldowns[key] = Math.max(0, boss.bossPatternCooldowns[key] - dt);
        }
      }
    }
    if (boss.bossTransitionTimer && boss.bossTransitionTimer > 0) {
      boss.bossTransitionTimer = Math.max(0, boss.bossTransitionTimer - dt);
    }
    if (boss.bossVulnerableTimer && boss.bossVulnerableTimer > 0) {
      boss.bossVulnerableTimer = Math.max(0, boss.bossVulnerableTimer - dt);
    }

    // Progression-scoped multi-phase check (Advanced 2P, Endgame 3P, Solaris 4P; Early/Mid stay 1P)
    const phaseEval = evaluateBossPhaseTransition({
      archetype: arch,
      currentPhase: boss.bossPhase || 1,
      hp: boss.hp,
      maxHp: boss.maxHp,
    });
    if (phaseEval.shouldTransition && phaseEval.phaseConfig) {
      const nextCfg = phaseEval.phaseConfig;
      boss.bossPhase = phaseEval.nextPhase;
      boss.shieldHp = (boss.shieldHp || 0) + Math.round(boss.maxHp * nextCfg.shieldRatio);
      boss.bossTransitionTimer = nextCfg.transitionDuration;
      boss.bossDamageWindowTimer = 0.8;
      boss.bossDamageWindowTaken = Math.round(boss.maxHp * 0.08);
      boss.bossQueuedComboId = undefined;

      this.triggerCameraShake(14 + phaseEval.nextPhase * 2);
      sound.playFusionChime();

      // Phase transition shockwave warning ring (telegraphed & readable)
      this.bossTelegraphs.push({
        id: this.nextTelegraphId++,
        type: 'RING',
        x: boss.x,
        y: boss.y,
        radius: 175 + phaseEval.nextPhase * 20,
        timer: 0.92,
        maxTimer: 0.92,
        damage: Math.max(18, Math.round(boss.damage * 0.72)),
        color: nextCfg.auraColor,
        sourceBossId: boss.id,
        sourceBossArchetype: arch,
        patternKind: 'SPECIAL',
      });

      this.floatingTexts.push({
        id: this.nextTextId++,
        x: boss.x,
        y: boss.y - 48,
        text: nextCfg.bannerTextPt || `${boss.bossName || 'CHEFE'} — FASE ${phaseEval.nextPhase}!`,
        type: 'alert',
        color: nextCfg.auraColor,
        alpha: 1,
        vy: -35,
        life: 2.1,
      });

      if (arch === 'eclipse_sovereign' && phaseEval.nextPhase === 2 && !this.eclipsePhase2Shown) {
        this.eclipsePhase2Shown = true;
        this.bossCameraPulseTimer = 1.1;
        this.bossCameraPulsePeakZoom = computeEffectiveBossPulseZoom(this.baseCameraZoom, 1.48);
        this.enemyProjectiles = [];
        this.bossTelegraphs = this.bossTelegraphs.filter((t) => t.sourceBossId !== boss.id);
        if (this.onBossDialogueTrigger) {
          this.pauseGame();
          this.onBossDialogueTrigger(
            [
              {
                speaker: 'SOLARIS ECLIPSE — FASE II',
                text: 'Impressionante... Você me forçou a romper o Selo Carmesim!',
              },
              {
                speaker: 'SOLARIS ECLIPSE — FASE II',
                text: 'Contemple o verdadeiro terror dos Nove Círculos!',
              },
            ],
            () => {
              this.resumeGame();
              this.startBossPatternTelegraph(boss);
            }
          );
          return;
        }
      }
    }

    const phaseCfg = getBossPhaseConfig(arch, boss.bossPhase || 1);
    const phaseSpeed = effectiveSpeed * phaseCfg.speedMult;

    // Unified predictive telegraph state machine for ALL 22 bosses
    const state = boss.bossState || 'WALK';
    if (state === 'WALK') {
      if (dist > 110) {
        const vulnSlow = boss.bossVulnerableTimer && boss.bossVulnerableTimer > 0 ? 0.52 : 1.0;
        const transSlow = boss.bossTransitionTimer && boss.bossTransitionTimer > 0 ? 0.35 : 1.0;
        boss.x += moveVx * phaseSpeed * vulnSlow * transSlow * dt;
        boss.y += moveVy * phaseSpeed * vulnSlow * transSlow * dt;
      }
      boss.bossActionTimer = (boss.bossActionTimer ?? profile.walkGapBase) - dt;
      if (boss.bossActionTimer <= 0 && (!boss.bossTransitionTimer || boss.bossTransitionTimer <= 0.15)) {
        this.startBossPatternTelegraph(boss);
      }
    } else if (state === 'TELEGRAPH') {
      boss.bossStateTimer = (boss.bossStateTimer ?? 0.72) - dt;
      if (boss.bossStateTimer <= 0) {
        this.executeBossPatternAttack(boss, projSpeedMult);
      }
    } else {
      // CASTING recovery window; chains queued follow-up combos rapidly but still telegraphed!
      boss.bossStateTimer = (boss.bossStateTimer ?? 0.45) - dt;
      if (boss.bossStateTimer <= 0) {
        boss.bossState = 'WALK';
        if (boss.bossQueuedComboId) {
          const prevPat = profile.patterns.find((p) => p.id === boss.bossCurrentPatternId);
          boss.bossActionTimer = prevPat?.comboDelay ?? 0.36;
        } else {
          boss.bossActionTimer = Math.max(0.95, profile.walkGapBase * phaseCfg.cadenceMult);
        }
      }
    }
  }

  private updateEnemyProjectiles(dt: number) {
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      if (this.gameState !== 'playing') return;
      const ep = this.enemyProjectiles[i];
      const slowMult =
        this.chronostasisTimer > 0 && Math.hypot(ep.x - this.player.x, ep.y - this.player.y) < 360 ? 0.35 : 1.0;

      if (ep.behavior === 'boomerang') {
        const maxLife = ep.maxLife || 2.3;
        if (ep.life < maxLife * 0.52) {
          const src = ep.sourceEnemyId
            ? this.enemies.find((e) => e.id === ep.sourceEnemyId && e.hp > 0)
            : null;
          const targetX = src ? src.x : this.player.x;
          const targetY = src ? src.y : this.player.y;
          const retAng = Math.atan2(targetY - ep.y, targetX - ep.x);
          ep.vx += Math.cos(retAng) * 580 * dt;
          ep.vy += Math.sin(retAng) * 580 * dt;
          const spd = Math.hypot(ep.vx, ep.vy);
          const cap = ep.speed ? ep.speed * 1.15 : 320;
          if (spd > cap) {
            ep.vx = (ep.vx / spd) * cap;
            ep.vy = (ep.vy / spd) * cap;
          }
        }
      } else if (ep.behavior === 'homing') {
        const targetAng = Math.atan2(this.player.y - ep.y, this.player.x - ep.x);
        const curAng = Math.atan2(ep.vy, ep.vx);
        let diff = targetAng - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 2.4 * dt;
        const newAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
        const spd = ep.speed || Math.hypot(ep.vx, ep.vy) || 165;
        ep.vx = Math.cos(newAng) * spd;
        ep.vy = Math.sin(newAng) * spd;
      } else if (ep.behavior === 'accelerate') {
        const factor = Math.pow(1.65, dt);
        ep.vx *= factor;
        ep.vy *= factor;
      }

      ep.x += ep.vx * slowMult * dt;
      ep.y += ep.vy * slowMult * dt;
      ep.life -= dt;

      const dist = Math.hypot(this.player.x - ep.x, this.player.y - ep.y);
      if (dist < ep.radius + this.player.radius) {
        this.damagePlayer(ep.damage);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (ep.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private emitSpellImpactEffect(
    enemy: Enemy,
    spellId: SpellId | undefined,
    isCrit: boolean,
    elementOverride?: SpellImpactElement
  ) {
    const def = spellId ? BASE_SPELLS[spellId] : undefined;
    const element: SpellImpactElement = elementOverride || def?.tag || 'arcane';
    this.particleSystem.emitSpellImpact(enemy.x, enemy.y, element, isCrit, def?.color);

    if (spellId) {
      const spell = this.activeSpells.find((s) => s.id === spellId);
      if (spell?.infusions?.length) {
        if (spell.infusions.includes('elemental_fire') && element !== 'fire' && (isCrit || Math.random() < 0.35)) {
          this.particleSystem.emitSpellImpact(enemy.x, enemy.y, 'fire', false);
        } else if (
          spell.infusions.includes('elemental_frost') &&
          element !== 'frost' &&
          (isCrit || Math.random() < 0.35)
        ) {
          this.particleSystem.emitSpellImpact(enemy.x, enemy.y, 'frost', false);
        } else if (
          spell.infusions.includes('elemental_shock') &&
          element !== 'electric' &&
          (isCrit || Math.random() < 0.35)
        ) {
          this.particleSystem.emitSpellImpact(enemy.x, enemy.y, 'electric', false);
        }
      }
    }
  }

  private damageEnemy(
    enemy: Enemy,
    damage: number,
    isCrit: boolean,
    sourceX: number,
    sourceY: number,
    knockbackForce: number = 60,
    spellId?: SpellId,
    impactElementOverride?: SpellImpactElement
  ) {
    if (enemy.hp <= 0 || enemy.isDying) return;

    let finalDamage = Math.round(damage * this.getEffectiveDamageMultiplier());

    // Elite/Boss damage bonus (Giantslayer Seal, Crown of Sol)
    if ((enemy.tier === 'elite' || enemy.tier === 'miniboss' || enemy.tier === 'boss') && this.stats.eliteDamageBonus > 0) {
      finalDamage = Math.round(finalDamage * (1 + this.stats.eliteDamageBonus));
    }

    // Boss vulnerability window bonus
    if (enemy.bossVulnerableTimer && enemy.bossVulnerableTimer > 0) {
      finalDamage = Math.round(finalDamage * 1.35);
    }

    // Race elemental affinities / resistances (independent from Rank & Power Class)
    if (spellId) {
      const spellDef = BASE_SPELLS[spellId];
      if (spellDef) {
        const raceMult = getRaceSpellDamageMultiplier(enemy.race, spellDef.tag);
        if (raceMult !== 1.0) {
          finalDamage = Math.max(1, Math.round(finalDamage * raceMult));
        }
      }
    }

    // Bulwark / Construct / Power armor & Elemental Resist modifier
    if (enemy.armorRatio && enemy.armorRatio > 0) {
      finalDamage = Math.max(1, Math.round(finalDamage * (1 - enemy.armorRatio)));
    }
    if (enemy.eliteModifiers?.includes('elemental_resist') && spellId) {
      finalDamage = Math.max(1, Math.round(finalDamage * 0.75));
    }

    // Dulahan Execution Omen: +15% execution damage vs enemies at or below 35% HP (bounded before boss cap)
    if (this.selectedClass === 'dulahan' && enemy.hp <= enemy.maxHp * 0.35) {
      finalDamage = Math.max(1, Math.round(finalDamage * 1.15));
    }

    // Hard structural ceiling & burst dampener against bosses: no build can melt a Boss in seconds
    if (enemy.tier === 'boss' && !(this.adminOneHitKill && this.isAdminAuthorizedForGod)) {
      if (enemy.bossTransitionTimer && enemy.bossTransitionTimer > 0) {
        finalDamage = Math.max(1, Math.round(finalDamage * 0.15));
      }

      const maxPerHit = Math.max(120, Math.round(enemy.maxHp * 0.075));
      finalDamage = Math.min(finalDamage, maxPerHit);

      if (!enemy.bossDamageWindowTimer || enemy.bossDamageWindowTimer <= 0) {
        enemy.bossDamageWindowTimer = 0.8;
        enemy.bossDamageWindowTaken = 0;
      }
      const burstCap = Math.max(200, Math.round(enemy.maxHp * 0.14));
      const prevWindowDmg = enemy.bossDamageWindowTaken || 0;
      if (prevWindowDmg >= burstCap) {
        finalDamage = Math.max(1, Math.round(finalDamage * 0.12));
      } else if (prevWindowDmg + finalDamage > burstCap) {
        const headroom = burstCap - prevWindowDmg;
        const excess = finalDamage - headroom;
        finalDamage = Math.max(1, headroom + Math.round(excess * 0.12));
      }
      enemy.bossDamageWindowTaken = prevWindowDmg + finalDamage;
    }

    // Admin QA Sandbox 1-Hit Kill mode (strictly server-verified admin only)
    if (this.adminOneHitKill && this.isAdminAuthorizedForGod) {
      finalDamage = Math.max(finalDamage, enemy.hp + (enemy.shieldHp || 0) + 99999);
    }

    // Elite temp_shield / Boss phase barrier absorption
    let absorbedShield = 0;
    if (enemy.shieldHp && enemy.shieldHp > 0) {
      absorbedShield = Math.min(enemy.shieldHp, finalDamage);
      enemy.shieldHp -= absorbedShield;
      finalDamage -= absorbedShield;
    }

    const hpBefore = Math.max(0, enemy.hp);
    let proposedHpAfter = Math.max(0, hpBefore - finalDamage);
    if (
      enemy.tier === 'boss' &&
      enemy.bossArchetype &&
      !(this.adminOneHitKill && this.isAdminAuthorizedForGod)
    ) {
      proposedHpAfter = clampBossHpAtPhaseGate({
        archetype: enemy.bossArchetype,
        currentPhase: enemy.bossPhase || 1,
        hpBefore,
        proposedHpAfter,
        maxHp: enemy.maxHp,
      });
    }
    const actualHpDamage = Math.max(0, hpBefore - proposedHpAfter);
    const recordedDamage = actualHpDamage + absorbedShield;
    enemy.hp = proposedHpAfter;
    enemy.hitFlashTimer = 0.08;
    this.totalDamageDealt += recordedDamage;
    if (recordedDamage > this.highestSingleHit) {
      this.highestSingleHit = recordedDamage;
    }

    if (spellId || impactElementOverride) {
      this.emitSpellImpactEffect(enemy, spellId, isCrit, impactElementOverride);
    }

    // Elite reflect_shield counter-bolt (with cooldown)
    if (enemy.eliteModifiers?.includes('reflect_shield') && Math.random() < 0.06 && enemy.hp > 0) {
      const a = Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x);
      this.enemyProjectiles.push({
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(a) * 165,
        vy: Math.sin(a) * 165,
        radius: 6,
        damage: 14,
        life: 2.5,
        kind: 'cursed',
        color: '#facc15',
      });
    }

    if (spellId) {
      const spell = this.activeSpells.find((s) => s.id === spellId);
      if (spell) {
        spell.totalDamageDealt = (spell.totalDamageDealt || 0) + recordedDamage;
        if (spell.infusions?.includes('elemental_fire')) this.applyBurn(enemy, 3.5, Math.max(1, recordedDamage) * 0.35);
        if (spell.infusions?.includes('elemental_frost')) this.applyFreeze(enemy, 2.0);
        if (spell.infusions?.includes('elemental_shock')) this.applyShock(enemy, 1.5, Math.max(1, recordedDamage) * 0.3);
      }
    }

    const dx = enemy.x - sourceX;
    const dy = enemy.y - sourceY;
    const dist = Math.hypot(dx, dy) || 1;
    const kbScale = enemy.tier === 'boss' ? 0.12 : enemy.type === 'bulwark' ? 0.35 : 1.0;
    enemy.knockbackX = (dx / dist) * knockbackForce * kbScale;
    enemy.knockbackY = (dy / dist) * knockbackForce * kbScale;

    if (this.floatingTexts.length > 28) {
      this.floatingTexts.splice(0, this.floatingTexts.length - 24);
    }

    if (isCrit && recordedDamage > 0) {
      const critPalette = this.activeCosmetics.critFx;
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: enemy.x + (Math.random() * 8 - 4),
        y: enemy.y - 18,
        text: `${recordedDamage}!`,
        type: 'crit',
        color: critPalette ? critPalette.primary : '#facc15',
        alpha: 1.0,
        vy: -55,
        life: 0.65,
        isCrit: true,
      });
      if (critPalette) {
        this.particleSystem.emitCritSpark(enemy.x, enemy.y - 8, critPalette);
      }
      if (this.runTime - this.lastCritSoundTime > 0.055) {
        sound.playHit();
        this.lastCritSoundTime = this.runTime;
      }
      this.triggerCameraShake(1.8);
    } else if (recordedDamage > 0) {
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: enemy.x + (Math.random() * 10 - 5),
        y: enemy.y - 10,
        text: `${recordedDamage}`,
        type: 'damage',
        color: '#e2e8f0',
        alpha: 1.0,
        vy: -45,
        life: 0.45,
        isCrit: false,
      });
    }

    if (enemy.hp <= 0) {
      enemy.isDying = true;
      enemy.deathTimer = 0.25;
      this.kills += 1;
      this.emitAchievementMetric({ total_kills: { add: 1 } });

      // Kill healing items (Sanguine Fang / Primordial Heart)
      if (this.stats.killHealAmount > 0) {
        this.killHealProgress += this.stats.killHealAmount;
        if (this.killHealProgress >= 1) {
          const healAmt = Math.floor(this.killHealProgress);
          this.killHealProgress -= healAmt;
          this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + healAmt);
        }
      }

      // Lich Master of the Undead: raise fallen non-boss, non-minion foes!
      if (this.selectedClass === 'lich' && enemy.tier !== 'boss' && !enemy.isSummonedMinion) {
        const undead = this.summonedAllies.filter(
          (a) => a.kind === 'skeleton_warrior' || a.kind === 'skeleton_archer' || a.kind === 'bone_knight'
        );
        const cap = 5 + this.stats.bonusSummonCap;
        const isPriorityRaise = enemy.tier === 'elite' || enemy.tier === 'miniboss';
        if (undead.length < cap && (isPriorityRaise || Math.random() < 0.65)) {
          const roll = Math.random();
          const kind: SummonKind = isPriorityRaise
            ? 'bone_knight'
            : this.currentWave >= 3 && roll < 0.18
            ? 'bone_knight'
            : roll < 0.56
            ? 'skeleton_archer'
            : 'skeleton_warrior';
          this.spawnSummonAlly(kind, enemy.x, enemy.y, 36, undefined, {
            enemyType: enemy.type,
            enemyRace: enemy.race,
            enemyTier: enemy.tier,
          });
          this.emitAchievementMetric({ undead_raised: { add: 1 } });
        }
      }

      // Plague Carrier leaves toxic pool on death; Brood Weaver drops web snare; Explosive Elite detonates
      if (enemy.type === 'plague_carrier' || enemy.type === 'blight_hound') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'poison_pool',
          x: enemy.x,
          y: enemy.y,
          radius: enemy.type === 'blight_hound' ? 34 : 44,
          life: enemy.type === 'blight_hound' ? 3.5 : 4.5,
          maxLife: enemy.type === 'blight_hound' ? 3.5 : 4.5,
          warmupTimer: 0.45,
          tickTimer: 0.55,
          damage: Math.round(10 + Math.min(22, this.currentWave * 0.75)),
        });
      }
      if (enemy.type === 'slag_titan') {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'fire_patch',
          x: enemy.x,
          y: enemy.y,
          radius: 42,
          life: 4.0,
          maxLife: 4.0,
          warmupTimer: 0.45,
          tickTimer: 0.55,
          damage: Math.round(12 + Math.min(24, this.currentWave * 0.85)),
        });
      }
      if (enemy.type === 'brood_weaver' && Math.random() < 0.45) {
        this.hazardZones.push({
          id: this.nextHazardId++,
          kind: 'web_snare',
          x: enemy.x,
          y: enemy.y,
          radius: 38,
          life: 3.2,
          maxLife: 3.2,
          warmupTimer: 0.25,
          tickTimer: 0.35,
          damage: Math.max(6, Math.round(enemy.damage * 0.5)),
        });
      }
      if (enemy.eliteModifiers?.includes('explosive_death')) {
        this.delayedDetonations.push({
          x: enemy.x,
          y: enemy.y,
          radius: 68,
          damage: Math.round(enemy.damage * 1.15),
          timer: 0.75,
          color: '#f97316',
          isEnemyHazard: true,
        });
      }

      // Rewards: Strictly XP orbs, Shards, Health, Non-berserk Runes & Rebalanced Chests
      const activeChestsOnMap = this.manaOrbs.reduce((acc, o) => acc + (o.isChest ? 1 : 0), 0);

      if (enemy.tier === 'boss') {
        this.bossesSlain += 1;
        this.emitAchievementMetric({
          bosses_slain: { add: 1 },
          ...(enemy.bossArchetype === 'ember_wyrm' ? { ember_wyrm_slain: { add: 1 } } : {}),
        });
        for (let b = 0; b < 6; b++) {
          this.spawnOrb(enemy.x + (Math.random() * 50 - 25), enemy.y + (Math.random() * 50 - 25), 'mana_large', 18);
        }
        const bossDef = enemy.bossArchetype ? BOSS_DEFINITIONS[enemy.bossArchetype] : null;
        const primaryChestTier: ChestTier = bossDef?.rewardChestTier || 'epic';
        const remainingActiveBosses = this.enemies.some(
          (e) => e.id !== enemy.id && e.tier === 'boss' && e.hp > 0 && !e.isDying
        );
        if (!enemy.chestDropped && !remainingActiveBosses) {
          this.spawnChest(enemy.x, enemy.y, primaryChestTier);
          this.chestSpawnDirector.recordChestSpawn('boss', this.runTime);
          enemy.chestDropped = true;
        } else {
          // Dual-boss first kill grants bonus shards instead of flooding chests
          this.spawnShard(enemy.x + 16, enemy.y, 14);
          enemy.chestDropped = true;
        }
        this.spawnShard(enemy.x, enemy.y - 18, 22);
        this.spawnHealthOrb(enemy.x, enemy.y);
        this.triggerCameraShake(22);
        sound.playBossDefeated();
        this.floatingTexts.push({
          id: this.nextTextId++,
          x: enemy.x,
          y: enemy.y - 40,
          text: remainingActiveBosses ? 'CHEFE ABATIDO!' : 'CHEFE DERROTADO!',
          type: 'alert',
          color: '#facc15',
          alpha: 1.0,
          vy: -55,
          life: 2.0,
        });

        if (enemy.bossArchetype === 'eclipse_sovereign' && !this.eclipseDefeatedTriggered) {
          this.eclipseDefeatedTriggered = true;
          this.enemyProjectiles = [];
          this.bossTelegraphs = [];
          if (this.onEclipseCutsceneTrigger) {
            this.pauseGame();
            this.onEclipseCutsceneTrigger(() => {
              this.resumeGame();
            });
          }
        }
      } else if (enemy.tier === 'elite') {
        this.spawnOrb(enemy.x, enemy.y, 'mana_large', enemy.xpValue || 12);
        this.spawnShard(enemy.x + 12, enemy.y, 6);
        if (
          !enemy.chestDropped &&
          this.chestSpawnDirector.canSpawnChest('elite', this.runTime, activeChestsOnMap, this.currentWave)
        ) {
          const eliteChestTier: ChestTier =
            this.currentWave >= 10 && Math.random() < 0.28 ? 'epic' : Math.random() < 0.6 ? 'rare' : 'common';
          this.spawnChest(enemy.x, enemy.y, eliteChestTier);
          this.chestSpawnDirector.recordChestSpawn('elite', this.runTime);
          enemy.chestDropped = true;
        }
        this.triggerCameraShake(10);
      } else if (enemy.tier === 'miniboss') {
        this.spawnOrb(enemy.x, enemy.y, 'mana_medium', enemy.xpValue || 5);
        if (
          !enemy.chestDropped &&
          this.chestSpawnDirector.canSpawnChest('miniboss', this.runTime, activeChestsOnMap, this.currentWave)
        ) {
          this.spawnChest(enemy.x, enemy.y, Math.random() < 0.35 ? 'rare' : 'common');
          this.chestSpawnDirector.recordChestSpawn('miniboss', this.runTime);
          enemy.chestDropped = true;
        }
        if (Math.random() < 0.45) this.spawnShard(enemy.x, enemy.y, 4);
      } else if (!enemy.noLoot) {
        const xp = enemy.xpValue || 1;
        this.spawnOrb(enemy.x, enemy.y, xp >= 4 ? 'mana_medium' : 'mana_small', xp);
        if (Math.random() < 0.04) this.spawnShard(enemy.x, enemy.y, 2);
        if (
          !enemy.chestDropped &&
          this.chestSpawnDirector.canSpawnChest('normal', this.runTime, activeChestsOnMap, this.currentWave)
        ) {
          this.spawnChest(enemy.x, enemy.y, 'common');
          this.chestSpawnDirector.recordChestSpawn('normal', this.runTime);
          enemy.chestDropped = true;
        }
      }

      if (!enemy.noLoot && Math.random() < 0.065) {
        this.spawnHealthOrb(enemy.x, enemy.y);
      }

      // Utility runes only (NO berserk rune!)
      if (!enemy.noLoot) {
        const runeRoll = Math.random();
        if (runeRoll < 0.011) {
          this.spawnRune(enemy.x, enemy.y, 'magnet');
        } else if (runeRoll < 0.018) {
          this.spawnRune(enemy.x, enemy.y, 'destruction');
        }
      }

      this.particleSystem.emitDeathExplosion(
        enemy.x,
        enemy.y,
        enemy.type,
        enemy.color,
        this.activeCosmetics.deathFx
      );
    }
  }

  private damagePlayer(amount: number) {
    if (this.adminInvulnerable && this.isAdminAuthorizedForGod) return;
    if (this.playerInvulnTimer > 0) return;
    this.playerInvulnTimer = 0.42; // Balanced post-hit i-frames preventing stacked overlap bursts

    if (Math.random() < this.stats.evasionRate) {
      this.floatingTexts.push({
        id: this.nextTextId++,
        x: this.player.x,
        y: this.player.y - 20,
        text: 'ESQUIVA',
        type: 'evade',
        color: '#38bdf8',
        alpha: 1.0,
        vy: -60,
        life: 0.7,
      });
      return;
    }

    const reduction = Math.min(0.75, Math.max(0, this.stats.damageTakenReduction));
    let finalDamage = Math.max(1, Math.round(amount * (1 - reduction) - this.stats.armor * 0.45));

    // Shield Barrier absorption first
    if (this.stats.shield > 0) {
      this.shieldRegenCooldown = 4.0;
      const absorbed = Math.min(this.stats.shield, finalDamage);
      this.stats.shield -= absorbed;
      finalDamage -= absorbed;
      if (absorbed > 0 && finalDamage === 0) {
        sound.playShieldHit();
        this.floatingTexts.push({
          id: this.nextTextId++,
          x: this.player.x,
          y: this.player.y - 16,
          text: `ESCUDO -${Math.round(absorbed)}`,
          type: 'shield',
          color: '#7dd3fc',
          alpha: 1,
          vy: -45,
          life: 0.7,
        });
        return;
      }
    }

    this.stats.hp -= finalDamage;
    sound.playPlayerHurt();
    this.triggerCameraShake(8);

    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 15,
      text: `-${finalDamage}`,
      type: 'damage',
      color: '#ef4444',
      alpha: 1.0,
      vy: -50,
      life: 0.8,
    });

    if (this.stats.hp <= 0) {
      // Chronomancer Bounded Emergency Time Rewind (Strictly cooldown-limited, NO permanent invulnerability)
      if (this.selectedClass === 'chronomancer' && this.chronomancerRewindCooldown <= 0) {
        this.chronomancerRewindCooldown = 45.0;
        this.stats.hp = Math.round(this.stats.maxHp * 0.45);
        this.playerInvulnTimer = 1.0;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < 260) {
            e.slowTimer = 3.0;
            e.knockbackX = (e.x - this.player.x) * 1.4;
            e.knockbackY = (e.y - this.player.y) * 1.4;
          }
        }
        sound.playFreeze();
        this.floatingTexts.push({
          id: this.nextTextId++,
          x: this.player.x,
          y: this.player.y - 36,
          text: 'REVERSÃO TEMPORAL!',
          type: 'alert',
          color: '#38bdf8',
          alpha: 1,
          vy: -40,
          life: 1.8,
        });
        return;
      }

      this.stats.hp = 0;
      this.handleGameOver();
    }
  }

  private buildRunSummary(): RunSummary {
    const classDef = CLASSES[this.selectedClass];
    return {
      mode: 'infinite',
      survivedTime: this.runTime,
      enemiesSlain: this.kills,
      bossesSlain: this.bossesSlain,
      waveReached: this.currentWave,
      levelReached: this.player.level,
      chestsOpened: this.chestsOpened,
      activeSpells: this.activeSpells.map((s) => ({
        ...s,
        infusions: s.infusions ? [...s.infusions] : undefined,
      })),
      fusedSpells: [...this.fusedSpells],
      artifacts: [...this.artifacts],
      inventory: [...this.inventory],
      activePassives: this.activePassives.map((p) => ({ ...p })),
      activeSkill: classDef?.activeSkill
        ? {
            id: classDef.activeSkill.id,
            namePt: classDef.activeSkill.namePt,
            cooldown: this.activeSkillMaxCooldown,
          }
        : undefined,
      totalDamage: this.totalDamageDealt,
      avgDps: this.runTime > 0 ? Math.round(this.totalDamageDealt / this.runTime) : 0,
      highestSingleHit: this.highestSingleHit,
      subject: this.selectedSubject,
      characterClass: this.selectedClass,
      deathWavesSurvived: this.deathWavesSurvived,
      sandboxTainted: this.isSandboxTainted,
      gameSpeed: this.gameSpeed,
    };
  }

  public extractActiveRunSummary(): RunSummary | null {
    if (this.gameState !== 'playing' && this.gameState !== 'paused') {
      return null;
    }
    return this.buildRunSummary();
  }

  private handleGameOver() {
    this.gameState = 'gameover';
    document.body.dataset.state = 'gameover';
    sound.stopAmbient();
    sound.playGameOver();
    this.emitAchievementMetric({
      best_wave: { max: this.currentWave },
      best_survival_seconds: { max: Math.floor(this.runTime) },
    });

    if (this.onGameOverTrigger) {
      this.onGameOverTrigger(this.buildRunSummary());
    }
  }

  private spawnWave(profile: ReturnType<typeof getWaveDifficultyProfile>) {
    if (this.enemies.length >= profile.maxConcurrentEnemies) return;

    const count = profile.packSize;
    const dist = Math.max(this.viewW, this.viewH) * 0.55;
    const isPincer = count >= 6 && Math.random() < 0.65;
    const baseAngle1 = Math.random() * Math.PI * 2;
    const baseAngle2 = baseAngle1 + Math.PI + (Math.random() - 0.5) * 0.4;

    for (let i = 0; i < count; i++) {
      const packAngle = isPincer && i >= count / 2 ? baseAngle2 : baseAngle1;
      const angle = packAngle + (Math.random() - 0.5) * 0.45;
      const spawnDist = dist + (Math.random() - 0.5) * 70;
      const x = this.player.x + Math.cos(angle) * spawnDist;
      const y = this.player.y + Math.sin(angle) * spawnDist;

      const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
      const pool = profile.archetypePool;
      const useArenaBias = this.selectedArenaId !== 'basalt_ruins' && Math.random() < 0.42;
      const type = useArenaBias
        ? arena.favoredArchetypes[Math.floor(Math.random() * arena.favoredArchetypes.length)]
        : pool[Math.floor(Math.random() * pool.length)] || 'crawler';
      const promoteElite =
        Math.random() < profile.eliteChance * 0.25 * arena.eliteChanceMult && type !== 'goliath';
      this.spawnEnemyAt(x, y, type, false, false, promoteElite ? 'elite' : undefined);
    }
  }

  private spawnSurroundWave(profile: ReturnType<typeof getWaveDifficultyProfile>) {
    if (this.enemies.length >= profile.maxConcurrentEnemies + 10) return;
    const count = Math.min(16, 8 + Math.floor(this.currentWave * 0.45));
    const dist = Math.max(this.viewW, this.viewH) * 0.58;
    const ringType: EnemyArchetype = this.currentWave >= 5 && Math.random() < 0.35 ? 'leaper' : 'crawler';
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x = this.player.x + Math.cos(angle) * (dist + (Math.random() - 0.5) * 40);
      const y = this.player.y + Math.sin(angle) * (dist + (Math.random() - 0.5) * 40);
      this.spawnEnemyAt(x, y, ringType);
    }
  }

  private spawnEnemyAt(
    x: number,
    y: number,
    type: Enemy['type'],
    noLoot: boolean = false,
    isSummonedMinion: boolean = false,
    forcedTier?: EnemyTier
  ) {
    if (this.enemies.length >= 210) return;

    const profile = getWaveDifficultyProfile(this.currentWave, BOSS_WAVE_INTERVAL);
    const aggMult = this.activeDeathEvent?.aggressionMult || 1.0;
    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    const chaosMult = this.selectedArenaId === 'chaos' ? this.chaosEnemyHpMultiplier : 1.0;
    const tier: EnemyTier = forcedTier || (type === 'goliath' ? 'miniboss' : type === 'elite' ? 'elite' : 'normal');
    const eliteModifiers = tier === 'elite' ? rollEliteModifiers(profile.maxEliteModifiers) : undefined;

    const resolved = resolveEnemySpawnStats({
      type,
      tier,
      wave: this.currentWave,
      enemyHpMult: arena.enemyHpMult,
      enemyDamageMult: arena.enemyDamageMult,
      enemySpeedMult: arena.enemySpeedMult,
      chaosEnemyHpMult: chaosMult,
      arenaEndgameRamp: arena.endgameRamp,
      deathEventAggressionMult: aggMult,
      eliteModifiers,
      speedJitterRoll: Math.random(),
    });

    const collisionRadius = EnemyScaleManager.getCollisionRadius(type, tier);
    const xpValue = isSummonedMinion
      ? 0
      : Math.max(1, Math.round(getEnemyXpReward(type, tier, this.currentWave) * arena.xpMultiplier));

    this.enemies.push({
      id: this.nextEnemyId++,
      x,
      y,
      radius: collisionRadius,
      hp: resolved.hp,
      maxHp: resolved.hp,
      shieldHp: resolved.shieldHp,
      armorRatio: resolved.armorRatio,
      speed: resolved.speed,
      damage: resolved.damage,
      type,
      tier,
      race: resolved.race,
      powerClass: resolved.powerClass,
      eliteModifiers,
      isSummonedMinion,
      noLoot,
      xpValue,
      color: resolved.color,
      glowColor: resolved.glowColor,
      hitFlashTimer: 0,
      knockbackX: 0,
      knockbackY: 0,
      frozenTimer: 0,
      slowTimer: 0,
      burningTimer: 0,
      shockTimer: 0,
      chaosScaledStage: this.chaosSurgeStage,
      animController: new EnemyAnimationController(type),
    });
  }

  private spawnEliteEnemy(profile: ReturnType<typeof getWaveDifficultyProfile>) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(this.viewW, this.viewH) * 0.55;
    const x = this.player.x + Math.cos(angle) * dist;
    const y = this.player.y + Math.sin(angle) * dist;
    const pool = profile.archetypePool.filter((t) => t !== 'crawler');
    const chosen: EnemyArchetype = pool.length > 0 && Math.random() < 0.65 ? pool[Math.floor(Math.random() * pool.length)] : 'elite';
    this.spawnEnemyAt(x, y, chosen, false, false, 'elite');
  }

  private spawnWaveBoss(archetype: BossArchetype, angleOffset?: number) {
    const def = BOSS_DEFINITIONS[archetype];
    const angle = angleOffset !== undefined ? angleOffset : Math.random() * Math.PI * 2;
    const dist = Math.max(this.viewW, this.viewH) * 0.54;
    const x = this.player.x + Math.cos(angle) * dist;
    const y = this.player.y + Math.sin(angle) * dist;

    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    const chaosMult = this.selectedArenaId === 'chaos' ? this.chaosEnemyHpMultiplier : 1.0;
    const resolved = resolveBossSpawnStats({
      archetype,
      wave: this.currentWave,
      bossHpMult: arena.bossHpMult,
      bossDamageMult: arena.bossDamageMult,
      enemySpeedMult: arena.enemySpeedMult,
      chaosEnemyHpMult: chaosMult,
      arenaEndgameRamp: arena.endgameRamp,
    });
    const collisionRadius = EnemyScaleManager.getCollisionRadius('goliath', 'boss');

    this.enemies.push({
      id: this.nextEnemyId++,
      x,
      y,
      radius: collisionRadius,
      hp: resolved.hp,
      maxHp: resolved.hp,
      shieldHp: resolved.shieldHp,
      bossDamageWindowTimer: 0,
      bossDamageWindowTaken: 0,
      armorRatio: resolved.armorRatio,
      speed: resolved.speed,
      damage: resolved.damage,
      type: 'goliath',
      tier: 'boss',
      race: def.race,
      powerClass: def.powerClass,
      bossArchetype: archetype,
      bossName: def.titlePt,
      bossPhase: 1,
      bossMaxPhases: getBossMaxPhases(archetype),
      bossTransitionTimer: 0,
      bossActionTimer: 2.0,
      bossPatternIndex: 0,
      bossState: 'WALK',
      bossStateTimer: 0,
      bossAttacksSinceSpecial: 0,
      bossPatternCooldowns: {},
      xpValue: Math.max(1, Math.round(getEnemyXpReward('goliath', 'boss', this.currentWave) * arena.xpMultiplier)),
      color: def.color,
      glowColor: def.glowColor,
      hitFlashTimer: 0,
      knockbackX: 0,
      knockbackY: 0,
      frozenTimer: 0,
      slowTimer: 0,
      burningTimer: 0,
      shockTimer: 0,
      chaosScaledStage: this.chaosSurgeStage,
      animController: new EnemyAnimationController(archetype),
    });

    sound.playBossRoar();
    this.triggerCameraShake(18);
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: this.player.x,
      y: this.player.y - 45,
      text: `CHEFE [${def.tierRoman}] • ${def.name}!`,
      type: 'alert',
      color: '#ef4444',
      alpha: 1.0,
      vy: -38,
      life: 2.6,
    });

    if (archetype === 'eclipse_sovereign' && !this.eclipseIntroShown) {
      this.eclipseIntroShown = true;
      this.bossCameraPulseTimer = 1.0;
      this.bossCameraPulsePeakZoom = computeEffectiveBossPulseZoom(this.baseCameraZoom, 1.44);
      if (this.onBossDialogueTrigger) {
        this.pauseGame();
        this.onBossDialogueTrigger(
          [
            {
              speaker: 'SOLARIS ECLIPSE',
              text: 'Mortal... você ousa atravessar o Sétimo Selo e despertar meu altar?',
            },
            {
              speaker: 'SOLARIS ECLIPSE',
              text: 'Eu sou o Arquimago do 9º Círculo. Sob este eclipse, sua magia não passa de faísca.',
            },
          ],
          () => {
            this.resumeGame();
          }
        );
      }
    }
  }

  public getActiveBoss(): ActiveBossHudInfo | null {
    const bosses = this.enemies.filter((e) => e.tier === 'boss' && e.hp > 0 && !e.isDying);
    if (bosses.length === 0) return null;
    const boss = bosses[0];
    const def = boss.bossArchetype ? BOSS_DEFINITIONS[boss.bossArchetype] : undefined;
    const secondary = bosses[1];
    const secDef = secondary?.bossArchetype ? BOSS_DEFINITIONS[secondary.bossArchetype] : undefined;
    const maxPhases = boss.bossArchetype
      ? boss.bossMaxPhases || getBossMaxPhases(boss.bossArchetype)
      : 1;
    const phaseCfg = boss.bossArchetype
      ? getBossPhaseConfig(boss.bossArchetype, boss.bossPhase || 1)
      : undefined;

    return {
      name: boss.bossName || def?.name || 'ANCIENT TITAN',
      archetype: boss.bossArchetype,
      hp: boss.hp,
      maxHp: boss.maxHp,
      shieldHp: boss.shieldHp || 0,
      phase: boss.bossPhase || 1,
      maxPhases,
      phaseLabel: maxPhases > 1 ? phaseCfg?.labelPt : undefined,
      transitioning: (boss.bossTransitionTimer || 0) > 0,
      vulnerable: (boss.bossVulnerableTimer || 0) > 0,
      rankLabel: RANK_LABELS_PT[boss.tier],
      powerClassLabel: POWER_CLASSES[boss.powerClass]?.roman || def?.tierRoman,
      raceLabel: RACE_DEFINITIONS[boss.race]?.namePt,
      patternInfo: boss.bossLastAttackLabel,
      secondaryBoss: secondary
        ? {
            name: secondary.bossName || secDef?.name || 'DUAL GUARDIAN',
            hp: secondary.hp,
            maxHp: secondary.maxHp,
            phase: secondary.bossPhase || 1,
            maxPhases: secondary.bossArchetype
              ? secondary.bossMaxPhases || getBossMaxPhases(secondary.bossArchetype)
              : 1,
            powerClassLabel: POWER_CLASSES[secondary.powerClass]?.roman || secDef?.tierRoman,
            raceLabel: RACE_DEFINITIONS[secondary.race]?.namePt,
          }
        : undefined,
    };
  }

  private spawnOrb(x: number, y: number, type: ManaOrb['type'], value: number) {
    this.manaOrbs.push({
      id: this.nextOrbId++,
      x,
      y,
      type,
      value,
      glow: value >= 12 ? '#facc15' : value >= 4 ? '#818cf8' : '#38bdf8',
      pulseTimer: Math.random() * 6,
    });
  }

  private spawnHealthOrb(x: number, y: number) {
    this.manaOrbs.push({
      id: this.nextOrbId++,
      x,
      y,
      type: 'health',
      value: 1,
      isHealth: true,
      glow: '#ef4444',
      pulseTimer: 0,
    });
  }

  private spawnShard(x: number, y: number, value: number) {
    const arena = INFINITE_ARENAS[this.selectedArenaId] || INFINITE_ARENAS.basalt_ruins;
    const scaledValue = Math.max(1, Math.round(value * arena.shardMultiplier));
    this.manaOrbs.push({
      id: this.nextOrbId++,
      x,
      y,
      type: 'shard',
      value: scaledValue,
      isShard: true,
      glow: '#c084fc',
      pulseTimer: Math.random() * 6,
    });
  }

  private spawnChest(x: number, y: number, chestTier: ChestTier = 'common') {
    this.manaOrbs.push({
      id: this.nextOrbId++,
      x,
      y,
      type: 'chest',
      value: 0,
      isChest: true,
      chestTier,
      glow: chestTier === 'divine' ? '#fff5e4' : chestTier === 'epic' ? '#c084fc' : chestTier === 'rare' ? '#60a5fa' : '#fbbf24',
      pulseTimer: 0,
    });
  }

  private spawnRune(x: number, y: number, runeType: 'magnet' | 'destruction') {
    this.manaOrbs.push({
      id: this.nextOrbId++,
      x,
      y,
      type: `rune_${runeType}` as OrbType,
      value: 0,
      isRune: true,
      runeType,
      glow: runeType === 'magnet' ? '#38bdf8' : '#ef4444',
      pulseTimer: 0,
    });
  }

  private updateOrbs(dt: number) {
    if (this.gameState !== 'playing') return;
    const pickupRange = this.stats.itemPickupRange;

    for (let i = this.manaOrbs.length - 1; i >= 0; i--) {
      if (this.gameState !== 'playing') return;
      const orb = this.manaOrbs[i];
      orb.pulseTimer += dt;

      const dx = this.player.x - orb.x;
      const dy = this.player.y - orb.y;
      const dist = Math.hypot(dx, dy);

      if (dist < pickupRange && !orb.isChest) {
        const pullSpeed = 380 + (pickupRange - dist) * 4;
        orb.x += (dx / dist) * pullSpeed * dt;
        orb.y += (dy / dist) * pullSpeed * dt;
      }

      if (dist < this.player.radius + (orb.isChest ? 20 : 12)) {
        if (orb.isRune && orb.runeType) {
          this.manaOrbs.splice(i, 1);
          sound.playFusionChime();
          this.triggerCameraShake(8);
          this.particleSystem.emitRunePickup(this.player.x, this.player.y, orb.runeType);

          if (orb.runeType === 'magnet') {
            this.floatingTexts.push({
              id: this.nextTextId++,
              x: this.player.x,
              y: this.player.y - 25,
              text: 'RUNA IMÃ!',
              type: 'rune',
              color: '#38bdf8',
              alpha: 1.0,
              vy: -55,
              life: 1.0,
            });
            for (const other of this.manaOrbs) {
              if (!other.isChest) {
                other.x = this.player.x + (Math.random() * 20 - 10);
                other.y = this.player.y + (Math.random() * 20 - 10);
              }
            }
          } else if (orb.runeType === 'destruction') {
            this.floatingTexts.push({
              id: this.nextTextId++,
              x: this.player.x,
              y: this.player.y - 25,
              text: 'RUNA DESTRUIÇÃO!',
              type: 'rune',
              color: '#ef4444',
              alpha: 1.0,
              vy: -55,
              life: 1.0,
            });
            this.spawnScreenFlashBurst('#ef4444');
            for (const e of this.enemies) {
              if (e.hp > 0 && e.tier === 'normal') {
                this.damageEnemy(e, 9999, true, this.player.x, this.player.y, 100);
              }
            }
          }
          return;
        }

        if (orb.isChest) {
          this.manaOrbs.splice(i, 1);
          const tier = orb.chestTier || 'common';
          this.handleChestCollection(tier);
          return;
        } else if (orb.isShard) {
          this.abyssalShards += orb.value;
          sound.playOrbPickup();
          this.floatingTexts.push({
            id: this.nextTextId++,
            x: this.player.x,
            y: this.player.y - 20,
            text: `+${orb.value} FRAG.`,
            type: 'rune',
            color: '#c084fc',
            alpha: 1,
            vy: -45,
            life: 0.7,
          });
        } else if (orb.isHealth) {
          const heal = this.stats.lifeOrbRecovery;
          this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + heal);
          sound.playHealthPickup();
          this.floatingTexts.push({
            id: this.nextTextId++,
            x: this.player.x,
            y: this.player.y - 20,
            text: `+${heal} HP`,
            type: 'heal',
            color: '#22c55e',
            alpha: 1.0,
            vy: -45,
            life: 0.6,
          });
        } else {
          const gainedMana = orb.value * this.stats.manaGainMultiplier;
          this.player.mana += gainedMana;
          sound.playManaCollect();

          if (this.player.mana >= this.player.requiredMana) {
            this.player.mana -= this.player.requiredMana;
            this.player.level += 1;
            this.player.requiredMana = getRequiredMana(this.player.level);
            sound.playLevelUp();
            this.particleSystem.emitLevelUp(this.player.x, this.player.y, this.activeCosmetics.levelupFx);

            const options = generateUpgradeOptions(
              this.activeSpells,
              this.fusedSpells,
              this.stats,
              4,
              this.activePassives
            );
            if (options.length > 0 && this.onLevelUpTrigger) {
              this.pauseGame();
              this.onLevelUpTrigger(this.player.level, options);
            } else if (options.length === 0) {
              this.abyssalShards += 20;
              this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.2));
              this.onHudNotice?.('Maestria total atingida: +20 Fragmentos e +20% HP!', true);
              this.emitHudSnapshot();
            }
          }
        }

        this.manaOrbs.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      ft.alpha = Math.max(0, ft.life / 0.6);
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  // --- RENDERING PIPELINE ---
  private render() {
    const w = this.viewW;
    const h = this.viewH;
    const ctx = this.ctx;
    ctx.setTransform(this.canvasDpr, 0, 0, this.canvasDpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0 && this.screenShakeEnabled) {
      shakeX = (Math.random() - 0.5) * this.cameraShake * 2;
      shakeY = (Math.random() - 0.5) * this.cameraShake * 2;
    }

    ctx.save();
    const cx = w / 2;
    const cy = h / 2;
    ctx.translate(cx, cy);
    ctx.scale(this.cameraZoom, this.cameraZoom);
    ctx.translate(-cx, -cy);
    ctx.translate(-Math.round(this.camX + shakeX), -Math.round(this.camY + shakeY));

    this.renderFloor(ctx, w, h);
    this.renderHazardZones(ctx);
    this.renderZones(ctx);
    this.renderLightning(ctx);
    this.renderOrbs(ctx);
    this.renderEntitiesYSorted(ctx);
    this.renderEnemyProjectiles(ctx);
    this.renderProjectiles(ctx);
    const safeZoom = Math.max(0.25, this.cameraZoom);
    const zoomedW = w / safeZoom;
    const zoomedH = h / safeZoom;
    const zoomedCamX = this.camX + w / 2 - zoomedW / 2;
    const zoomedCamY = this.camY + h / 2 - zoomedH / 2;
    this.particleSystem.render(ctx, zoomedCamX, zoomedCamY, zoomedW, zoomedH);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    ctx.restore();

    // Directional Off-Screen Chest Indicator Arrow
    this.renderOffscreenChestIndicator(ctx, w, h);

    // Screen Vignette (including Death Event eclipse tint)
    this.renderScreenVignette(ctx, w, h);

    if (this.virtualJoystick.active && this.virtualJoystickEnabled) {
      this.renderVirtualJoystick(ctx);
    }
  }

  private renderOffscreenChestIndicator(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (this.gameState !== 'playing') return;
    const centerX = this.camX + w / 2;
    const centerY = this.camY + h / 2;
    const halfViewW = w / (2 * this.cameraZoom) - 24;
    const halfViewH = h / (2 * this.cameraZoom) - 24;

    const offscreenChests: { orb: ManaOrb; dist: number; angle: number }[] = [];
    for (const orb of this.manaOrbs) {
      if (!orb.isChest) continue;
      const dx = orb.x - centerX;
      const dy = orb.y - centerY;
      if (Math.abs(dx) > halfViewW || Math.abs(dy) > halfViewH) {
        offscreenChests.push({
          orb,
          dist: Math.hypot(orb.x - this.player.x, orb.y - this.player.y),
          angle: Math.atan2(dy, dx),
        });
      }
    }

    if (offscreenChests.length === 0) return;
    offscreenChests.sort((a, b) => a.dist - b.dist);
    const nearest = offscreenChests[0];
    this.spellRenderer.drawChestIndicatorArrow(
      ctx,
      w,
      h,
      nearest.angle,
      nearest.dist,
      nearest.orb.chestTier || 'common',
      offscreenChests.length
    );
  }

  private renderFloor(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const tileSize = 96;
    const halfW = w / 2 / this.cameraZoom + 192;
    const halfH = h / 2 / this.cameraZoom + 192;
    const centerX = this.camX + w / 2;
    const centerY = this.camY + h / 2;
    const startX = Math.floor((centerX - halfW) / tileSize) * tileSize;
    const startY = Math.floor((centerY - halfH) / tileSize) * tileSize;
    const endX = Math.ceil((centerX + halfW) / tileSize) * tileSize;
    const endY = Math.ceil((centerY + halfH) / tileSize) * tileSize;

    ctx.fillStyle = this.groundPattern || '#120e0b';
    ctx.fillRect(startX, startY, endX - startX, endY - startY);

    const landmarkTileSize = 256;
    const lmStartX = Math.floor((centerX - halfW) / landmarkTileSize) * landmarkTileSize;
    const lmStartY = Math.floor((centerY - halfH) / landmarkTileSize) * landmarkTileSize;
    const arenaId = this.selectedArenaId;
    const pulse = this.reducedMotion ? 0.7 : 0.65 + 0.35 * Math.sin(this.runTime * 2.4);

    for (let x = lmStartX; x <= endX; x += landmarkTileSize) {
      for (let y = lmStartY; y <= endY; y += landmarkTileSize) {
        const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const val = hash - Math.floor(hash);
        const hashB = Math.sin(x * 39.123 + y * 19.717) * 28411.713;
        const valB = hashB - Math.floor(hashB);
        const px = Math.round(x + val * 140 + 24);
        const py = Math.round(y + valB * 140 + 24);

        if (val > 0.66) {
          if (arenaId === 'basalt_ruins') {
            ctx.fillStyle = '#090705';
            ctx.fillRect(px - 7, py - 9, 14, 18);
            ctx.fillStyle = '#9e8f7a';
            ctx.fillRect(px - 6, py - 8, 12, 16);
            ctx.fillStyle = '#4a392d';
            ctx.fillRect(px - 4, py - 5, 8, 2);
            ctx.fillRect(px - 4, py - 1, 6, 2);
            ctx.fillRect(px - 4, py + 3, 7, 2);
          } else if (arenaId === 'molten_foundry') {
            ctx.fillStyle = '#0d0705';
            ctx.fillRect(px - 14, py - 10, 28, 20);
            ctx.fillStyle = '#2d1a14';
            ctx.fillRect(px - 12, py - 8, 24, 16);
            ctx.fillStyle = '#b45309';
            for (let gx = -9; gx <= 9; gx += 6) {
              ctx.fillRect(px + gx, py - 6, 3, 12);
            }
          } else if (arenaId === 'fungal_grove') {
            ctx.fillStyle = '#07110d';
            ctx.fillRect(px - 10, py - 4, 20, 10);
            ctx.fillStyle = '#34d399';
            ctx.globalAlpha = 0.55 * pulse;
            ctx.fillRect(px - 8, py - 9, 16, 7);
            ctx.fillStyle = '#a78bfa';
            ctx.fillRect(px - 4, py - 12, 8, 4);
            ctx.globalAlpha = 1;
          } else if (arenaId === 'chaos') {
            ctx.fillStyle = '#0b0410';
            ctx.fillRect(px - 12, py - 12, 24, 24);
            ctx.fillStyle = '#a855f7';
            ctx.globalAlpha = 0.45 * pulse;
            ctx.fillRect(px - 9, py - 2, 18, 4);
            ctx.fillRect(px - 2, py - 9, 4, 18);
            ctx.globalAlpha = 1;
          } else if (arenaId === 'obsidian_citadel') {
            // Shattered obsidian plinth + ember seam
            ctx.fillStyle = '#06040a';
            ctx.fillRect(px - 12, py - 14, 24, 28);
            ctx.fillStyle = '#1e162a';
            ctx.fillRect(px - 10, py - 12, 20, 24);
            ctx.fillStyle = '#2e2240';
            ctx.fillRect(px - 8, py - 10, 8, 20);
            ctx.fillStyle = '#f59e0b';
            ctx.globalAlpha = 0.65 * pulse;
            ctx.fillRect(px - 2, py - 8, 4, 16);
            ctx.fillRect(px - 7, py, 14, 2);
            ctx.globalAlpha = 1;
          } else if (arenaId === 'eclipse_cathedral') {
            // Astral stained-glass floor seal
            ctx.fillStyle = '#0b0614';
            ctx.fillRect(px - 16, py - 16, 32, 32);
            ctx.fillStyle = '#c084fc';
            ctx.globalAlpha = 0.42 * pulse;
            ctx.fillRect(px - 13, py - 1, 26, 2);
            ctx.fillRect(px - 1, py - 13, 2, 26);
            ctx.fillStyle = '#f3d078';
            ctx.fillRect(px - 6, py - 6, 12, 2);
            ctx.fillRect(px - 6, py + 4, 12, 2);
            ctx.fillRect(px - 6, py - 6, 2, 12);
            ctx.fillRect(px + 4, py - 6, 2, 12);
            ctx.globalAlpha = 1;
          } else if (arenaId === 'abyssal_throne') {
            // 9th-Circle crimson brazier pillar & sealed sigil
            ctx.fillStyle = '#090306';
            ctx.fillRect(px - 13, py - 13, 26, 26);
            ctx.fillStyle = '#2c111b';
            ctx.fillRect(px - 11, py - 11, 22, 22);
            ctx.fillStyle = '#fb7185';
            ctx.globalAlpha = 0.65 * pulse;
            ctx.fillRect(px - 7, py - 7, 14, 2);
            ctx.fillRect(px - 7, py + 5, 14, 2);
            ctx.fillStyle = '#f3d078';
            ctx.fillRect(px - 2, py - 2, 4, 4);
            ctx.globalAlpha = 1;
          }
        }

        // Crisp deterministic ambient ash / embers / spores on high/medium graphics
        if (!this.reducedMotion && this.graphicsQuality !== 'low' && valB > 0.64) {
          const drift = ((this.runTime * 18 + val * 120) % 48) - 24;
          const sx = Math.round(px + 28 + Math.sin(this.runTime * 1.3 + x) * 8);
          const sy = Math.round(py - 18 - drift);
          ctx.fillStyle =
            arenaId === 'fungal_grove'
              ? '#4e9a67'
              : arenaId === 'eclipse_cathedral'
              ? '#e879f9'
              : arenaId === 'chaos'
              ? '#c084fc'
              : arenaId === 'abyssal_throne'
              ? '#fb7185'
              : '#f59e0b';
          ctx.globalAlpha = 0.36;
          ctx.fillRect(sx, sy, 2, 2);
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  private renderHazardZones(ctx: CanvasRenderingContext2D) {
    const halfW = this.viewW / 2 / this.cameraZoom + 260;
    const halfH = this.viewH / 2 / this.cameraZoom + 260;
    const centerX = this.camX + this.viewW / 2;
    const centerY = this.camY + this.viewH / 2;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minY = centerY - halfH;
    const maxY = centerY + halfH;

    for (const t of this.bossTelegraphs) {
      if (t.x < minX - 240 || t.x > maxX + 240 || t.y < minY - 240 || t.y > maxY + 240) continue;
      this.spellRenderer.drawBossTelegraph(ctx, t);
    }
    for (const hz of this.hazardZones) {
      if (hz.x < minX || hz.x > maxX || hz.y < minY || hz.y > maxY) continue;
      this.spellRenderer.drawHazardZone(ctx, hz, this.runTime);
    }
    for (const d of this.delayedDetonations) {
      if (d.x < minX || d.x > maxX || d.y < minY || d.y > maxY) continue;
      const ix = Math.round(d.x);
      const iy = Math.round(d.y);
      const r = Math.round(d.radius);
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(ix - r, iy - r, r * 2, r * 2);
      const inner = Math.round(r * Math.max(0.15, 1 - d.timer));
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(ix - inner, iy - inner, inner * 2, inner * 2);
    }
    for (const sw of this.spiritShockwaves) {
      if (sw.x < minX || sw.x > maxX || sw.y < minY || sw.y > maxY) continue;
      const progress = 1 - Math.max(0, sw.life) / Math.max(0.05, sw.maxLife);
      this.spellRenderer.drawSpiritShockwave(ctx, sw.x, sw.y, progress, sw.radius, sw.color, sw.glowColor, sw.kind);
    }
    for (const pl of this.spiritPillars) {
      if (pl.x < minX || pl.x > maxX || pl.y < minY || pl.y > maxY) continue;
      const progress = 1 - Math.max(0, pl.timer) / Math.max(0.05, pl.maxTimer);
      this.spellRenderer.drawSpiritPillar(ctx, pl.x, pl.y, pl.radius, progress, pl.color, pl.glowColor, pl.variant);
    }
  }

  private renderZones(ctx: CanvasRenderingContext2D) {
    const halfW = this.viewW / 2 / this.cameraZoom + 220;
    const halfH = this.viewH / 2 / this.cameraZoom + 220;
    const centerX = this.camX + this.viewW / 2;
    const centerY = this.camY + this.viewH / 2;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minY = centerY - halfH;
    const maxY = centerY + halfH;

    for (const zone of this.activeZones) {
      if (zone.x < minX || zone.x > maxX || zone.y < minY || zone.y > maxY) continue;
      if (zone.isMagicCircle) {
        this.spellRenderer.drawMagicCircle(ctx, zone.x, zone.y, zone.radius, this.runTime, zone.color, zone.glowColor, zone.spellId);
      } else if (
        zone.spellId === 'void' ||
        zone.spellId === 'gravity_well' ||
        zone.spellId === 'supernova' ||
        zone.spellId === 'zero_singularity' ||
        zone.spellId === 'abyssal_tide'
      ) {
        this.spellRenderer.drawVoidZone(ctx, zone.x, zone.y, zone.radius, this.runTime, zone.color, zone.glowColor, zone.spellId);
      } else if (zone.spellId === 'incineration' || zone.spellId === 'flame_strike' || zone.spellId === 'plasma_inferno') {
        if (zone.angle !== undefined && zone.coneAngle !== undefined) {
          this.spellRenderer.drawFlameCone(
            ctx,
            zone.x,
            zone.y,
            zone.radius,
            zone.angle,
            zone.coneAngle,
            this.runTime,
            zone.spellId === 'plasma_inferno'
          );
        }
      } else if (
        zone.spellId === 'cyclone' ||
        zone.spellId === 'frost_storm' ||
        zone.spellId === 'winter_storm' ||
        zone.spellId === 'permafrost_field' ||
        zone.spellId === 'eternal_glacier'
      ) {
        this.spellRenderer.drawCyclone(
          ctx,
          zone.x,
          zone.y,
          zone.radius,
          zone.spellId === 'frost_storm' ||
            zone.spellId === 'winter_storm' ||
            zone.spellId === 'permafrost_field' ||
            zone.spellId === 'eternal_glacier',
          this.runTime,
          zone.color,
          zone.glowColor
        );
      }
    }
  }

  private renderLightning(ctx: CanvasRenderingContext2D) {
    for (const strike of this.lightningStrikes) {
      this.spellRenderer.drawLightning(ctx, strike.segments, strike.color);
    }
  }

  private renderOrbs(ctx: CanvasRenderingContext2D) {
    const halfW = this.viewW / 2 / this.cameraZoom + 80;
    const halfH = this.viewH / 2 / this.cameraZoom + 80;
    const centerX = this.camX + this.viewW / 2;
    const centerY = this.camY + this.viewH / 2;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minY = centerY - halfH;
    const maxY = centerY + halfH;

    for (const orb of this.manaOrbs) {
      if (orb.x < minX || orb.x > maxX || orb.y < minY || orb.y > maxY) continue;
      this.spellRenderer.drawOrb(ctx, orb, this.runTime);
    }
  }

  private renderEntitiesYSorted(ctx: CanvasRenderingContext2D) {
    const halfW = this.viewW / 2 / this.cameraZoom + 120;
    const halfH = this.viewH / 2 / this.cameraZoom + 120;
    const centerX = this.camX + this.viewW / 2;
    const centerY = this.camY + this.viewH / 2;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minY = centerY - halfH;
    const maxY = centerY + halfH;

    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);
    ctx.drawImage(
      this.berserkerState.activeTimer > 0 ? this.crimsonAuraCanvas : this.goldAuraCanvas,
      px - 200,
      py - 200
    );

    const visibleEnemies = this.visibleEnemiesBuffer;
    visibleEnemies.length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.x >= minX && e.x <= maxX && e.y >= minY && e.y <= maxY) {
        visibleEnemies.push(e);
      }
    }
    // Insertion sort on pooled buffer avoids creating temporary arrays every frame
    for (let i = 1; i < visibleEnemies.length; i++) {
      const curr = visibleEnemies[i];
      let j = i - 1;
      while (j >= 0 && visibleEnemies[j].y > curr.y) {
        visibleEnemies[j + 1] = visibleEnemies[j];
        j--;
      }
      visibleEnemies[j + 1] = curr;
    }

    // Draw Summoned Allies (Elementalist Humanoid Spirit Mages, Lich Undead Army, Turrets, Clones, Sentinels)
    for (const ally of this.summonedAllies) {
      if (isElementalistSpirit(ally.kind)) {
        this.spellRenderer.drawElementalistSpirit(ctx, ally, this.runTime);
      } else if (isUndeadSummonKind(ally.kind)) {
        this.spellRenderer.drawUndeadAlly(ctx, ally, this.runTime);
      } else {
        this.spellRenderer.drawSummonedAlly(ctx, ally.kind, ally.x, ally.y, this.runTime);
      }
    }

    let playerDrawn = false;
    for (let i = 0; i < visibleEnemies.length; i++) {
      const enemy = visibleEnemies[i];
      if (!playerDrawn && this.player.y <= enemy.y) {
        this.renderPlayer(ctx);
        playerDrawn = true;
      }
      this.renderSingleEnemy(ctx, enemy);
    }

    if (!playerDrawn) {
      this.renderPlayer(ctx);
    }
  }

  private renderSingleEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
    const isHit = enemy.hitFlashTimer > 0;
    const isFrozen = enemy.frozenTimer > 0;
    const isBurning = enemy.burningTimer > 0;

    // Telegraphed attack reticles / soul drain tether
    if (enemy.telegraphTimer && enemy.telegraphTimer > 0 && enemy.targetX !== undefined && enemy.targetY !== undefined) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(enemy.targetX - 18), Math.round(enemy.targetY - 18), 36, 36);
    }
    if (enemy.isDraining) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.round(enemy.x), Math.round(enemy.y));
      ctx.lineTo(Math.round(this.player.x), Math.round(this.player.y));
      ctx.stroke();
    }

    const isEclipseSovereign =
      enemy.tier === 'boss' && enemy.bossArchetype === 'eclipse_sovereign' && !enemy.isDying;
    if (isEclipseSovereign) {
      this.drawEclipseSovereignAuraAndCircles(ctx, enemy);
    } else if (
      enemy.tier === 'boss' &&
      enemy.bossArchetype &&
      !enemy.isDying &&
      ((enemy.bossPhase || 1) >= 2 || (enemy.bossTransitionTimer || 0) > 0)
    ) {
      const phaseCfg = getBossPhaseConfig(enemy.bossArchetype, enemy.bossPhase || 1);
      const ringR = enemy.radius * 1.45 + Math.sin(this.runTime * 4) * 3;
      ctx.save();
      ctx.globalAlpha = (enemy.bossTransitionTimer || 0) > 0 ? 0.65 : 0.36;
      ctx.strokeStyle = phaseCfg.auraColor;
      ctx.lineWidth = (enemy.bossPhase || 1) >= 3 ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(Math.round(enemy.x), Math.round(enemy.y + 4), ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this.spriteSheetManager.drawEnemy(
      ctx,
      enemy.type,
      enemy.x,
      enemy.y,
      enemy.radius,
      enemy.animController?.currentState || (enemy.isDying ? 'death' : isHit ? 'hit' : 'walk'),
      enemy.animController?.currentFrame || 0,
      enemy.animController?.flipX || false,
      isHit,
      isFrozen,
      isBurning,
      enemy.tier,
      enemy.bossArchetype,
      enemy.bossPhase
    );

    if (isEclipseSovereign && enemy.bossState === 'CASTING') {
      const t = this.runTime;
      const pulseR = 11 + Math.sin(t * 18) * 3.5;
      const cx = Math.round(enemy.x);
      const cy = Math.round(enemy.y - 6);
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#ff387d';
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#ffe46b';
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe8f3';
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (isFrozen && !enemy.isDying) {
      const ix = Math.round(enemy.x);
      const iy = Math.round(enemy.y);
      ctx.fillStyle = '#b5dce8';
      ctx.fillRect(ix - 10, iy - 12, 4, 4);
      ctx.fillRect(ix + 6, iy - 10, 4, 4);
    }

    if (!enemy.isDying && (enemy.hp < enemy.maxHp || enemy.tier === 'boss' || enemy.tier === 'elite' || enemy.tier === 'miniboss')) {
      const { barW, barH, yOffset } = EnemyScaleManager.getHealthBarConfig(enemy.tier);
      const pct = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
      const bx = Math.round(enemy.x - barW / 2);
      const by = Math.round(enemy.y - yOffset);
      ctx.fillStyle = '#090705';
      ctx.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
      ctx.fillStyle =
        enemy.tier === 'boss'
          ? '#c43c35'
          : enemy.tier === 'miniboss'
          ? '#d96b27'
          : enemy.tier === 'elite'
          ? '#c89d54'
          : '#5ca372';
      ctx.fillRect(bx, by, Math.round(barW * pct), barH);

      if (enemy.shieldHp && enemy.shieldHp > 0) {
        const shieldPct = Math.max(0.05, Math.min(1, enemy.shieldHp / Math.max(1, enemy.maxHp * 0.45)));
        ctx.fillStyle = '#090705';
        ctx.fillRect(bx - 1, by - 5, barW + 2, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx, by - 4, Math.round(barW * shieldPct), 2);
      }

      // Elite modifier colored pips above bar
      if (enemy.eliteModifiers && enemy.eliteModifiers.length > 0) {
        for (let m = 0; m < enemy.eliteModifiers.length; m++) {
          const meta = ELITE_MODIFIER_META[enemy.eliteModifiers[m]];
          ctx.fillStyle = meta?.badgeColor || '#f3d078';
          ctx.fillRect(bx + m * 7, by - 6, 5, 4);
        }
      }
    }
  }

  private drawEclipseSovereignAuraAndCircles(ctx: CanvasRenderingContext2D, enemy: Enemy) {
    const state = enemy.bossState || 'WALK';
    const phase = enemy.bossPhase || 1;
    const isPhase2Plus = phase >= 2;
    const isChanneling = state === 'TELEGRAPH' || state === 'CASTING';
    const circleCount =
      state === 'CASTING'
        ? 9
        : state === 'TELEGRAPH'
        ? Math.min(9, 5 + phase)
        : phase >= 4
        ? 9
        : phase === 3
        ? 7
        : phase === 2
        ? 5
        : 3;

    const ix = Math.round(enemy.x);
    const iy = Math.round(enemy.y);
    const t = this.runTime;
    const baseColor =
      phase >= 4 ? '#ef4444' : phase === 3 ? '#c084fc' : phase === 2 ? '#ff387d' : '#ffe46b';
    const secColor = phase >= 3 ? '#ff387d' : phase === 2 ? '#ffe46b' : '#ff387d';

    for (let c = 1; c <= circleCount; c++) {
      const radius = 48 + c * 22;
      const dir = c % 2 === 0 ? 1 : -1;
      const rot = t * (0.95 + (10 - c) * 0.16) * dir;
      const color = c % 3 === 0 ? '#c084fc' : c % 2 === 0 ? secColor : baseColor;
      const alpha = c <= 3 ? 0.36 : 0.28 + 0.14 * Math.sin(t * 4.5 + c);
      const detail = c >= 7 ? 3 : c >= 4 ? 2 : 1;
      this.drawEclipseMagicCircle(ctx, ix, iy, radius, rot, color, alpha, detail);
    }

    // Dynamic crescent arc behind body (scales with phase)
    const crescentColor = isPhase2Plus ? baseColor : '#ffe46b';
    const crescentR = 54 + Math.sin(t * 3.2) * 3;
    const crescentRot = Math.sin(t * 1.4) * 0.22;
    ctx.save();
    ctx.translate(ix, iy - 4);
    ctx.rotate(crescentRot);
    ctx.globalAlpha = isChanneling ? 0.72 : 0.48;
    ctx.fillStyle = crescentColor;
    ctx.beginPath();
    ctx.arc(0, 0, crescentR, -Math.PI * 0.12, Math.PI * 1.12);
    ctx.arc(0, -10, crescentR * 0.84, Math.PI * 1.06, -Math.PI * 0.06, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 6-8 orbital stone fragments accelerating during TELEGRAPH / CASTING
    const shardCount = isChanneling ? 8 : 6;
    const orbitSpeed = isChanneling ? 3.8 : 1.45;
    ctx.save();
    for (let d = 0; d < shardCount; d++) {
      const ang = ((Math.PI * 2) / shardCount) * d + t * orbitSpeed;
      const sx = Math.round(ix + Math.cos(ang) * 72);
      const sy = Math.round(iy + Math.sin(ang) * 36);
      ctx.fillStyle = '#210924';
      ctx.fillRect(sx - 4, sy - 4, 8, 8);
      ctx.fillStyle = '#4a3d42';
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
      if (isChanneling || d % 2 === 0) {
        ctx.fillStyle = isPhase2Plus ? baseColor : '#ffe46b';
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
    }
    ctx.restore();
  }

  private drawEclipseMagicCircle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    rot: number,
    color: string,
    alpha: number,
    detailLevel: number
  ) {
    if (radius < 6 || alpha <= 0.02) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    ctx.lineWidth = detailLevel >= 3 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    const ticks = detailLevel >= 3 ? 24 : 12;
    for (let i = 0; i < ticks; i++) {
      const a = ((Math.PI * 2) / ticks) * i;
      const r1 = radius * 0.88;
      const r2 = radius * 0.99;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();

      if (i % (ticks / 4) === 0) {
        ctx.save();
        ctx.translate(Math.cos(a) * radius * 0.94, Math.sin(a) * radius * 0.94);
        ctx.rotate(a + Math.PI / 4);
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    }

    if (detailLevel >= 2) {
      const sides = detailLevel >= 3 ? 4 : 3;
      const innerR = radius * 0.84;
      for (let p = 0; p < 2; p++) {
        ctx.beginPath();
        const offset = (Math.PI / sides) * p;
        for (let s = 0; s <= sides; s++) {
          const a = ((Math.PI * 2) / sides) * s + offset;
          const px = Math.cos(a) * innerR;
          const py = Math.sin(a) * innerR;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    if (detailLevel >= 3) {
      const nodes = 8;
      for (let n = 0; n < nodes; n++) {
        const a = ((Math.PI * 2) / nodes) * n;
        const nx = Math.cos(a) * radius * 0.84;
        const ny = Math.sin(a) * radius * 0.84;
        const pulse = 3.5 + Math.sin(this.runTime * 5 + n) * 1.2;
        ctx.beginPath();
        ctx.arc(nx, ny, pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private renderEnemyProjectiles(ctx: CanvasRenderingContext2D) {
    const halfW = this.viewW / 2 / this.cameraZoom + 80;
    const halfH = this.viewH / 2 / this.cameraZoom + 80;
    const centerX = this.camX + this.viewW / 2;
    const centerY = this.camY + this.viewH / 2;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minY = centerY - halfH;
    const maxY = centerY + halfH;

    for (const ep of this.enemyProjectiles) {
      if (ep.x < minX || ep.x > maxX || ep.y < minY || ep.y > maxY) continue;
      this.spellRenderer.drawEnemyProjectile(ctx, ep, this.runTime);
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);

    const electricZone = this.activeSpells.find(
      (s) => s.id === 'electric_zone' || s.id === 'current_overload' || s.id === 'meissner_field' || s.id === 'seraphic_halo'
    );
    if (electricZone) {
      const def = BASE_SPELLS[electricZone.id];
      const radius = def.baseSize * this.stats.sizeMultiplier;
      const steps = electricZone.id === 'meissner_field' || electricZone.id === 'seraphic_halo' ? 32 : 24;
      ctx.fillStyle =
        electricZone.id === 'meissner_field'
          ? '#67e8f9'
          : electricZone.id === 'seraphic_halo'
          ? '#fff5e4'
          : electricZone.id === 'current_overload'
          ? '#c89d54'
          : '#9c6ba6';
      for (let i = 0; i < steps; i++) {
        const a = this.runTime * 1.5 + (i / steps) * Math.PI * 2;
        const rx = Math.round(px + Math.cos(a) * radius);
        const ry = Math.round(py + Math.sin(a) * radius);
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
        if ((electricZone.id === 'meissner_field' || electricZone.id === 'seraphic_halo') && i % 2 === 0) {
          const irx = Math.round(px + Math.cos(-a * 1.3) * radius * 0.72);
          const iry = Math.round(py + Math.sin(-a * 1.3) * radius * 0.72);
          ctx.fillStyle = electricZone.id === 'meissner_field' ? '#a855f7' : '#f59e0b';
          ctx.fillRect(irx - 2, iry - 2, 4, 4);
          ctx.fillStyle = electricZone.id === 'meissner_field' ? '#67e8f9' : '#fff5e4';
        }
      }
    }

    // Shield Barrier Pixel Outline when shield > 0 (framed cleanly around 52x52 sprite)
    if (this.stats.shield > 0) {
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 26, py - 26, 52, 52);
    }

    // Equipped Neon Portal Spawn Burst
    const portalPalette = this.activeCosmetics.portal;
    if (portalPalette && this.portalBurstTimer > 0) {
      const progress = 1 - this.portalBurstTimer / 1.8;
      const ringRadius = Math.round(18 + progress * 92);
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - progress) * 0.85);
      ctx.strokeStyle = portalPalette.primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px, py, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = portalPalette.secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(8, ringRadius - 10), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Equipped Neon Spawn FX (descending energy pillar + double ground runic ring)
    const spawnPalette = this.activeCosmetics.spawnFx;
    if (spawnPalette && this.spawnBurstTimer > 0) {
      const progress = 1 - this.spawnBurstTimer / 2.1;
      const fade = Math.max(0, 1 - progress);
      const pillarWidth = Math.round(48 * (1 - progress * 0.65));
      const ringRadius = Math.round(22 + progress * 108);
      ctx.save();
      ctx.globalAlpha = fade * 0.42;
      ctx.fillStyle = spawnPalette.glow;
      ctx.fillRect(Math.round(px - pillarWidth * 0.85), Math.round(py - 280), Math.round(pillarWidth * 1.7), 296);
      ctx.globalAlpha = fade * 0.72;
      ctx.fillStyle = spawnPalette.primary;
      ctx.fillRect(Math.round(px - pillarWidth * 0.45), Math.round(py - 280), Math.round(pillarWidth * 0.9), 296);
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = spawnPalette.secondary;
      ctx.fillRect(Math.round(px - Math.max(4, pillarWidth * 0.16)), Math.round(py - 280), Math.max(8, Math.round(pillarWidth * 0.32)), 296);
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = spawnPalette.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py + 12, ringRadius, Math.round(ringRadius * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = spawnPalette.secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 12, Math.max(10, Math.round(ringRadius * 0.65)), Math.max(5, Math.round(ringRadius * 0.28)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Equipped Neon Aura (rotating pixel rune circle beneath the hero)
    const auraPalette = this.activeCosmetics.aura;
    if (auraPalette) {
      ctx.save();
      const pulse = 1 + Math.sin(this.runTime * 4) * 0.08;
      const auraRadius = Math.round(30 * pulse);
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = auraPalette.glow;
      ctx.beginPath();
      ctx.ellipse(px, py + 14, auraRadius, Math.round(auraRadius * 0.48), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.92;
      const dots = 8;
      for (let i = 0; i < dots; i++) {
        const a = this.runTime * 2.1 + (i / dots) * Math.PI * 2;
        const ax = Math.round(px + Math.cos(a) * auraRadius);
        const ay = Math.round(py + 14 + Math.sin(a) * auraRadius * 0.48);
        ctx.fillStyle = i % 2 === 0 ? auraPalette.primary : auraPalette.secondary;
        ctx.fillRect(ax - 2, ay - 2, 4, 4);
      }
      ctx.restore();
    }

    // Equipped Neon Class Theme (ornamental corner frame + orbiting sigils for all 29 classes)
    const classPalette = this.activeCosmetics.classSkin;
    if (classPalette) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = classPalette.glow;
      ctx.beginPath();
      ctx.arc(px, py, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = classPalette.primary;
      const cOff = 24;
      // Top-left & top-right & bottom-left & bottom-right pixel corner sigils
      ctx.fillRect(px - cOff, py - cOff, 6, 2);
      ctx.fillRect(px - cOff, py - cOff, 2, 6);
      ctx.fillRect(px + cOff - 6, py - cOff, 6, 2);
      ctx.fillRect(px + cOff - 2, py - cOff, 2, 6);
      ctx.fillRect(px - cOff, py + cOff - 2, 6, 2);
      ctx.fillRect(px - cOff, py + cOff - 6, 2, 6);
      ctx.fillRect(px + cOff - 6, py + cOff - 2, 6, 2);
      ctx.fillRect(px + cOff - 2, py + cOff - 6, 2, 6);
      for (let i = 0; i < 2; i++) {
        const oa = this.runTime * 3.2 + i * Math.PI;
        const ox = Math.round(px + Math.cos(oa) * 28);
        const oy = Math.round(py - 2 + Math.sin(oa) * 14);
        ctx.fillStyle = classPalette.secondary;
        ctx.fillRect(ox - 2, oy - 2, 5, 5);
        ctx.fillStyle = classPalette.primary;
        ctx.fillRect(ox - 1, oy - 1, 3, 3);
      }
      ctx.restore();
    }

    // Lich Commander necromantic sigil aura beneath feet
    if (this.selectedClass === 'lich') {
      this.spellRenderer.drawLichCommanderAura(ctx, px, py + 20, this.runTime);
    }

    const isHitFlash = this.playerInvulnTimer > 0.25 && this.playerInvulnTimer < 0.36;
    this.playerSpriteManager.drawPlayer(
      ctx,
      px,
      py,
      this.selectedSubject,
      this.selectedClass,
      this.berserkerState.activeTimer > 0,
      this.playerAnimFrame,
      false,
      isHitFlash,
      true,
      this.playerFacingDir
    );

    const barW = 36;
    const barH = 4;
    const hpPct = Math.max(0, Math.min(1, this.stats.hp / this.stats.maxHp));
    const bx = px - Math.round(barW / 2);
    const by = py + 29;
    ctx.fillStyle = '#090705';
    ctx.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
    ctx.fillStyle = hpPct > 0.3 ? '#4e9a67' : '#c43c35';
    ctx.fillRect(bx, by, Math.round(barW * hpPct), barH);
    if (this.stats.maxShield > 0 && this.stats.shield > 0) {
      const shPct = Math.min(1, this.stats.shield / this.stats.maxShield);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(bx, by - 3, Math.round(barW * shPct), 2);
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    const halfW = this.viewW / 2 / this.cameraZoom + 90;
    const halfH = this.viewH / 2 / this.cameraZoom + 90;
    const centerX = this.camX + this.viewW / 2;
    const centerY = this.camY + this.viewH / 2;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minY = centerY - halfH;
    const maxY = centerY + halfH;

    const spellTheme = this.activeCosmetics.spellTheme || null;
    const fusionTheme = this.activeCosmetics.fusionTheme || null;

    for (const p of this.playerProjectiles) {
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      const isFusion = Boolean(BASE_SPELLS[p.spellId]?.isFusion);
      const theme = isFusion ? fusionTheme : spellTheme;
      const projColor = theme ? theme.primary : p.color;
      const projGlow = theme ? theme.glow : p.glowColor;
      this.spellRenderer.drawProjectile(ctx, p.spellId, p.x, p.y, p.vx, p.vy, p.radius, projColor, projGlow, this.runTime);
      if (isFusion && fusionTheme) {
        const sparkAngle = this.runTime * 6 + p.x * 0.05;
        const sr = Math.max(8, p.radius + 5);
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = fusionTheme.secondary;
        ctx.fillRect(Math.round(p.x + Math.cos(sparkAngle) * sr) - 2, Math.round(p.y + Math.sin(sparkAngle) * sr) - 2, 4, 4);
        ctx.fillStyle = fusionTheme.primary;
        ctx.fillRect(Math.round(p.x - Math.cos(sparkAngle) * sr) - 2, Math.round(p.y - Math.sin(sparkAngle) * sr) - 2, 4, 4);
        ctx.restore();
      }
    }

    const satelliteSpell = this.activeSpells.find(
      (s) => s.id === 'satellite' || s.id === 'solar_core' || s.id === 'astral_orbit'
    );
    if (satelliteSpell) {
      const isSolar = satelliteSpell.id === 'solar_core';
      const isAstral = satelliteSpell.id === 'astral_orbit';
      const satIsFusion = isSolar || isAstral;
      const satTheme = satIsFusion ? fusionTheme : spellTheme;
      const count =
        (isAstral
          ? 6
          : isSolar
          ? 5
          : Math.min(6, 2 + Math.floor(satelliteSpell.level / 2) + (this.selectedClass === 'astronomer' ? 1 : 0))) +
        this.getSpellCountBonus(satelliteSpell);
      const orbitRadius = (isAstral ? 76 : 65) * this.getSpellSizeMult(satelliteSpell);
      const orbRadius = (isSolar ? 14 : isAstral ? 13 : 9) * this.getSpellSizeMult(satelliteSpell);

      for (let i = 0; i < count; i++) {
        const a = (satelliteSpell.orbitAngle || 0) + (i / count) * Math.PI * 2;
        const ox = this.player.x + Math.cos(a) * orbitRadius;
        const oy = this.player.y + Math.sin(a) * orbitRadius;
        this.spellRenderer.drawSatellite(ctx, isSolar, ox, oy, orbRadius, this.runTime, satelliteSpell.id, satTheme);
      }
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const s = Math.max(2, Math.round(p.size * 1.4));
      const half = Math.round(s / 2);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x) - half, Math.round(p.y) - half, s, s);
    }
    ctx.globalAlpha = 1;
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D) {
    if (!this.showDamageNumbers) return;
    ctx.textAlign = 'center';

    const halfW = this.viewW / 2 / this.cameraZoom + 40;
    const halfH = this.viewH / 2 / this.cameraZoom + 40;
    const centerX = this.camX + this.viewW / 2;
    const centerY = this.camY + this.viewH / 2;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minY = centerY - halfH;
    const maxY = centerY + halfH;

    for (const ft of this.floatingTexts) {
      if (ft.x < minX || ft.x > maxX || ft.y < minY || ft.y > maxY) continue;
      const fx = Math.round(ft.x);
      const fy = Math.round(ft.y);
      ctx.globalAlpha = ft.alpha;
      ctx.font = ft.type === 'crit' || ft.type === 'alert' ? '11px "Press Start 2P", monospace' : '9px "Press Start 2P", monospace';
      ctx.fillStyle = '#090705';
      ctx.fillText(ft.text, fx + 2, fy + 2);
      ctx.fillStyle = ft.type === 'crit' ? '#f3d078' : ft.type === 'damage' ? '#e8dcc8' : ft.color;
      ctx.fillText(ft.text, fx, fy);
    }
    ctx.globalAlpha = 1;
  }

  private renderScreenVignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (this.vignetteCanvas) {
      ctx.drawImage(this.vignetteCanvas, 0, 0, w, h);
    }
    const arena = INFINITE_ARENAS[this.selectedArenaId];
    if (arena && arena.id !== 'basalt_ruins') {
      ctx.save();
      ctx.fillStyle = arena.vignetteTint;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 10, w, 10);
      ctx.fillRect(0, 10, 10, Math.max(0, h - 20));
      ctx.fillRect(w - 10, 10, 10, Math.max(0, h - 20));
      ctx.restore();
    }
    if (this.gameState === 'playing' && this.activeDeathEvent) {
      ctx.fillStyle = this.activeDeathEvent.isHighLevel ? 'rgba(143, 38, 34, 0.14)' : 'rgba(88, 28, 135, 0.10)';
      ctx.fillRect(0, 0, w, h);
    }
    const hpRatio = this.stats.hp / this.stats.maxHp;
    if (this.gameState === 'playing' && hpRatio < 0.35 && this.bloodVignetteCanvas) {
      const pulse = this.reducedMotion ? 0.42 : 0.5 + Math.sin(this.runTime * 6) * 0.5;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.drawImage(this.bloodVignetteCanvas, 0, 0, w, h);
      ctx.restore();
    }
  }

  private renderVirtualJoystick(ctx: CanvasRenderingContext2D) {
    const { startX, startY, currentX, currentY } = this.virtualJoystick;
    const maxRadius = 44;
    const sx = Math.round(startX);
    const sy = Math.round(startY);
    const kx = Math.round(currentX);
    const ky = Math.round(currentY);

    ctx.save();
    ctx.fillStyle = 'rgba(23, 18, 14, 0.65)';
    ctx.fillRect(sx - maxRadius, sy - maxRadius, maxRadius * 2, maxRadius * 2);
    ctx.strokeStyle = '#c89d54';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx - maxRadius, sy - maxRadius, maxRadius * 2, maxRadius * 2);

    ctx.strokeStyle = 'rgba(200, 157, 84, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(kx, ky);
    ctx.stroke();

    ctx.fillStyle = '#090705';
    ctx.fillRect(kx - 16, ky - 16, 32, 32);
    ctx.fillStyle = '#8f2622';
    ctx.fillRect(kx - 13, ky - 13, 26, 26);
    ctx.fillStyle = '#f3d078';
    ctx.fillRect(kx - 5, ky - 5, 10, 10);
    ctx.restore();
  }

  public triggerCameraShake(intensity: number) {
    if (!this.screenShakeEnabled || this.reducedMotion) return;
    this.cameraShake = Math.max(this.cameraShake, intensity);
  }

  private spawnScreenFlashBurst(color: string) {
    const count = this.reducedMotion || this.graphicsQuality === 'low' ? 8 : 36;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 100 + Math.random() * 280;
      this.particleSystem.emit(
        this.player.x,
        this.player.y,
        Math.cos(a) * s,
        Math.sin(a) * s,
        4 + Math.random() * 4,
        color,
        0.55,
        'spark',
        color
      );
    }
  }

  private getClosestEnemies(x: number, y: number, maxDist: number, count: number): Enemy[] {
    return this.enemies
      .filter((e) => e.hp > 0)
      .map((e) => ({ enemy: e, dist: Math.hypot(e.x - x, e.y - y) }))
      .filter((item) => item.dist <= maxDist)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, count)
      .map((item) => item.enemy);
  }

  private distPointToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const nearestX = x1 + t * dx;
    const nearestY = y1 + t * dy;
    return Math.hypot(px - nearestX, py - nearestY);
  }

  public destroy() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    sound.stopAmbient();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    document.removeEventListener('fullscreenchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.boundInputKeyDown) window.removeEventListener('keydown', this.boundInputKeyDown);
    if (this.boundInputKeyUp) window.removeEventListener('keyup', this.boundInputKeyUp);
    if (this.boundWindowBlur) window.removeEventListener('blur', this.boundWindowBlur);
    if (this.boundPointerDown) this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    if (this.boundPointerMove) window.removeEventListener('pointermove', this.boundPointerMove);
    if (this.boundPointerUp) {
      window.removeEventListener('pointerup', this.boundPointerUp);
      window.removeEventListener('pointercancel', this.boundPointerUp);
    }
    this.keysHeld.clear();
  }
}
