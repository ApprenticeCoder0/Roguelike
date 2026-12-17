import {
  AscensionComparison,
  DungeonArchetypeId,
  DungeonChestOption,
  DungeonDifficultyId,
  DungeonEnemyState,
  DungeonInteractiveNode,
  DungeonPlayerState,
  DungeonRarity,
  DungeonRegionId,
  DungeonRunSnapshot,
  DungeonSessionMode,
  DungeonUpgradeChoice,
  ClassEvolutionId,
  SynergyTag,
} from './types';
import type { GameSpeed, SubjectId } from '../types';
import { CLASS_EVOLUTIONS, DUNGEON_ARCHETYPES } from './archetypes';
import {
  CONSUMABLE_CATALOG,
  GEAR_CATALOG,
  RELIC_CATALOG,
  recomputeDungeonPlayerStats,
  WEAPON_CATALOG,
} from './items';
import {
  addRelic,
  applyAscensionSacrifice,
  buildAscensionComparisons,
  collectUpgradeDeltas,
  equipGear,
  equipWeapon,
  generateDungeonChestChoices,
  generateDungeonLevelUpChoices,
  refreshPlayerStats,
} from './progression';
import { freezeEncounterDifficulty } from './powerEvaluator';
import { generateDungeonMap } from './generator';
import { buildRoomEncounter, createScaledDungeonEnemy } from './bestiary';
import { DUNGEON_REGIONS } from './regions';

const ROOM_W = 1120;
const ROOM_H = 720;
const WALL_PAD = 44;

export interface PlayerInputState {
  moveX: number;
  moveY: number;
  aimAngle: number;
  attack: boolean;
}

export class DungeonSimulation {
  public state: DungeonRunSnapshot;
  private nextEntityId = 100;
  private bannerTimer = 0;
  private companionTimers: Map<string, number> = new Map();

  constructor(params: {
    runId: string;
    sessionMode: DungeonSessionMode;
    regionId: DungeonRegionId;
    difficulty: DungeonDifficultyId;
    players: Array<{
      id: string;
      name: string;
      subjectId: SubjectId;
      archetypeId: DungeonArchetypeId;
    }>;
    seed?: number;
    gameSpeed?: GameSpeed;
  }) {
    const resolvedGameSpeed: GameSpeed =
      params.sessionMode === 'coop'
        ? 1
        : params.gameSpeed === 2 || params.gameSpeed === 3
        ? params.gameSpeed
        : 1;
    const map = generateDungeonMap(params.regionId, params.difficulty, params.seed);
    const initializedPlayers = params.players.map((p, idx) =>
      this.createPlayerState(p.id, p.name, p.subjectId, p.archetypeId, idx)
    );

    const startRoom = map.rooms[map.startRoomId];
    const scale = freezeEncounterDifficulty({
      roomId: startRoom.id,
      roomType: startRoom.type,
      depth: startRoom.depth,
      regionId: params.regionId,
      difficulty: params.difficulty,
      players: initializedPlayers,
      elapsedTime: 0,
    });

    this.state = {
      runId: params.runId,
      sessionMode: params.sessionMode,
      regionId: params.regionId,
      difficulty: params.difficulty,
      gameSpeed: resolvedGameSpeed,
      status: 'playing',
      elapsedTime: 0,
      currentRoomId: map.startRoomId,
      roomWidth: ROOM_W,
      roomHeight: ROOM_H,
      roomCleared: true,
      objectivePt: 'Explore o Pórtico e escolha sua primeira rota.',
      map,
      scaleSnapshot: scale,
      players: initializedPlayers,
      enemies: [],
      projectiles: [],
      hazards: [],
      interactives: [],
      floatingTexts: [],
      recentBannerPt: `${DUNGEON_REGIONS[params.regionId].namePt} — Expedição Iniciada`,
    };
    this.bannerTimer = 4.0;
    this.populateRoomObjects(startRoom.id);
  }

  private allocId(): number {
    return this.nextEntityId++;
  }

  private createPlayerState(
    id: string,
    name: string,
    subjectId: SubjectId,
    archetypeId: DungeonArchetypeId,
    slotIndex: number
  ): DungeonPlayerState {
    const arch = DUNGEON_ARCHETYPES[archetypeId];
    const starterWeapon = { ...WEAPON_CATALOG[arch.starterWeaponId], level: 1 };
    const starterConsumable = { ...CONSUMABLE_CATALOG.con_crimson_flask };
    const { stats, activeSynergies } = recomputeDungeonPlayerStats({
      archetypeId,
      evolutionId: null,
      subjectId,
      level: 1,
      weapon: starterWeapon,
      gear: {},
      relics: [],
      upgradeDeltas: [],
    });

    return {
      id,
      name,
      connected: true,
      subjectId,
      archetypeId,
      evolutionId: null,
      x: 150 + (slotIndex % 2) * 34,
      y: ROOM_H * 0.5 + (slotIndex - 1) * 32,
      vx: 0,
      vy: 0,
      facingAngle: 0,
      radius: 14,
      level: 1,
      xp: 0,
      nextXp: 35,
      goldShards: 30,
      tributeCount: 0,
      ascensionUnlocked: false,
      stats,
      resource: arch.maxResource,
      maxResource: arch.maxResource,
      activeSkillCooldown: 0,
      activeSkillMaxCooldown: arch.activeSkill.cooldown,
      attackCooldown: 0,
      invulnTimer: 1.5,
      downed: false,
      downedTimer: 0,
      reviveProgress: 0,
      dead: false,
      weapon: starterWeapon,
      gear: {},
      relics: [],
      consumables: [starterConsumable],
      upgradeRanks: {},
      activeSynergies,
      pendingLevelUps: [],
      pendingChestModal: null,
      pendingAscensionModal: null,
      pendingRoomModal: null,
      kills: 0,
      damageDealt: 0,
      healingDone: 0,
      revivesDone: 0,
      inputMoveX: 0,
      inputMoveY: 0,
      inputAimAngle: 0,
      inputAttack: false,
    };
  }

  public setPlayerInput(playerId: string, input: PlayerInputState): void {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p) return;
    const len = Math.hypot(input.moveX, input.moveY);
    p.inputMoveX = len > 1 ? input.moveX / len : input.moveX;
    p.inputMoveY = len > 1 ? input.moveY / len : input.moveY;
    if (Number.isFinite(input.aimAngle)) p.inputAimAngle = input.aimAngle;
    p.inputAttack = Boolean(input.attack);
  }

  public setPlayerConnected(playerId: string, connected: boolean): void {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (p) {
      p.connected = connected;
      if (!connected) {
        p.inputMoveX = 0;
        p.inputMoveY = 0;
        p.inputAttack = false;
      }
    }
  }

  public enterRoom(roomId: string): boolean {
    const room = this.state.map.rooms[roomId];
    if (!room) return false;
    const current = this.state.map.rooms[this.state.currentRoomId];
    if (current && current.id !== roomId && !current.nextRoomIds.includes(roomId)) {
      return false;
    }
    if (current && !this.state.roomCleared) return false;

    room.visited = true;
    room.secretRevealed = true;
    this.state.currentRoomId = roomId;
    this.state.projectiles = [];
    this.state.hazards = [];
    this.state.interactives = [];
    this.state.enemies = [];

    // Reposition living/downed players to room west entrance
    this.state.players.forEach((p, idx) => {
      if (p.dead) return;
      if (p.downed) {
        p.downed = false;
        p.downedTimer = 0;
        p.stats.hp = Math.max(1, Math.round(p.stats.maxHp * 0.35));
      }
      p.x = 125 + (idx % 2) * 30;
      p.y = ROOM_H * 0.5 + (idx - 1) * 34;
      p.invulnTimer = 1.6;
      // Clear lingering modal states on room transition
      p.pendingChestModal = null;
      p.pendingRoomModal = null;
      p.pendingAscensionModal = null;
    });

    // Freeze difficulty snapshot at encounter initialization!
    this.state.scaleSnapshot = freezeEncounterDifficulty({
      roomId: room.id,
      roomType: room.type,
      depth: room.depth,
      regionId: this.state.regionId,
      difficulty: this.state.difficulty,
      players: this.state.players,
      elapsedTime: this.state.elapsedTime,
    });

    this.state.enemies = buildRoomEncounter({
      regionId: this.state.regionId,
      roomType: room.type,
      roomWidth: ROOM_W,
      roomHeight: ROOM_H,
      scale: this.state.scaleSnapshot,
      nextEnemyId: () => this.allocId(),
    });

    const isCombatRoom = this.state.enemies.length > 0;
    this.state.roomCleared = !isCombatRoom;
    room.cleared = !isCombatRoom;

    if (isCombatRoom) {
      this.spawnRoomEnvironmentalHazards(room.type);
      const reg = DUNGEON_REGIONS[this.state.regionId];
      this.state.objectivePt =
        room.type === 'boss'
          ? `Derrote ${reg.bossNamePt}`
          : room.type === 'miniboss'
          ? `Derrote ${reg.minibossNamePt}`
          : `Elimine os inimigos (${this.state.enemies.length})`;
      this.pushBanner(`${room.titlePt} · ${this.state.scaleSnapshot.tierLabelPt}`);
    } else {
      this.populateRoomObjects(room.id);
    }

    return true;
  }

  private spawnRoomEnvironmentalHazards(roomType: string): void {
    const reg = DUNGEON_REGIONS[this.state.regionId];
    const count = roomType === 'boss' ? 4 : roomType === 'elite' ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const hx = 340 + i * 190 + (Math.random() - 0.5) * 60;
      const hy = ROOM_H * (0.28 + (i % 2) * 0.44);
      this.state.hazards.push({
        id: this.allocId(),
        kind: reg.hazardType,
        fromEnemy: true,
        x: hx,
        y: hy,
        radius: 44,
        warmupTimer: 1.4 + i * 0.4,
        life: 999,
        maxLife: 999,
        tickTimer: 0.5,
        damage: Math.round(10 * this.state.scaleSnapshot.damageMultiplier),
        color: reg.accentColor,
      });
    }
  }

  private populateRoomObjects(roomId: string): void {
    const room = this.state.map.rooms[roomId];
    if (!room) return;

    this.state.interactives = [];

    if (room.type === 'treasure' || room.type === 'secret' || room.type === 'final_reward') {
      const rarity: DungeonRarity =
        room.type === 'final_reward'
          ? 'mythic'
          : room.type === 'secret'
          ? 'epic'
          : 'rare';
      this.state.interactives.push({
        id: `chest_${room.id}`,
        kind: room.type === 'secret' ? 'secret_cache' : 'chest',
        x: ROOM_W * 0.5,
        y: ROOM_H * 0.48,
        radius: 34,
        labelPt:
          room.type === 'final_reward'
            ? 'Cofre Supremo da Vitória [E]'
            : room.type === 'secret'
            ? 'Baú Secreto do Tributo [E]'
            : 'Baú do Tesouro [E]',
        usedByPlayerIds: [],
        rarity,
      });
    }

    if (room.type === 'merchant') {
      this.state.interactives.push({
        id: `merch_${room.id}`,
        kind: 'merchant',
        x: ROOM_W * 0.5,
        y: ROOM_H * 0.44,
        radius: 38,
        labelPt: 'Mercador Errante [E]',
        usedByPlayerIds: [],
      });
    }

    if (room.type === 'event') {
      this.state.interactives.push({
        id: `event_${room.id}`,
        kind: 'event_altar',
        x: ROOM_W * 0.5,
        y: ROOM_H * 0.46,
        radius: 36,
        labelPt: 'Altar dos Pactos [E]',
        usedByPlayerIds: [],
      });
    }

    if (room.type === 'rest') {
      this.state.interactives.push({
        id: `rest_${room.id}`,
        kind: 'rest_shrine',
        x: ROOM_W * 0.42,
        y: ROOM_H * 0.48,
        radius: 36,
        labelPt: 'Fogueira de Santuário [E]',
        usedByPlayerIds: [],
      });
      this.state.interactives.push({
        id: `asc_${room.id}`,
        kind: 'ascension_shrine',
        x: ROOM_W * 0.58,
        y: ROOM_H * 0.48,
        radius: 36,
        labelPt: 'Altar de Ascensão [E]',
        usedByPlayerIds: [],
      });
    }

    // Also spawn exit portals for next branches
    this.spawnExitPortals(roomId);
    this.state.objectivePt =
      room.type === 'final_reward'
        ? 'Cofre da Vitória aberto! Colete o espólio final.'
        : 'Escolha o próximo portal de rota para avançar.';
  }

  private spawnExitPortals(roomId: string): void {
    const room = this.state.map.rooms[roomId];
    if (!room) return;

    // If any player holds a Tribute and hasn't evolved, offer an Ascension Altar right after boss/miniboss/elite!
    const someoneHasTribute = this.state.players.some((p) => !p.evolutionId && p.tributeCount > 0);
    if (
      someoneHasTribute &&
      !this.state.interactives.some((n) => n.kind === 'ascension_shrine')
    ) {
      this.state.interactives.push({
        id: `asc_post_${room.id}`,
        kind: 'ascension_shrine',
        x: ROOM_W * 0.38,
        y: ROOM_H * 0.5,
        radius: 34,
        labelPt: 'Altar de Ascensão [E]',
        usedByPlayerIds: [],
      });
    }

    const total = room.nextRoomIds.length;
    room.nextRoomIds.forEach((nextId, idx) => {
      const target = this.state.map.rooms[nextId];
      if (!target) return;
      const spacing = total === 1 ? 0 : total === 2 ? 150 : 140;
      const offsetY = (idx - (total - 1) / 2) * spacing;
      this.state.interactives.push({
        id: `portal_${nextId}`,
        kind: 'exit_portal',
        x: ROOM_W - 95,
        y: ROOM_H * 0.5 + offsetY,
        radius: 34,
        labelPt: `${target.titlePt} (${target.riskTagPt}) [E]`,
        usedByPlayerIds: [],
        targetRoomId: nextId,
      });
    });
  }

  public step(rawDt: number): void {
    if (this.state.status !== 'playing') return;
    if (
      this.state.sessionMode === 'solo' &&
      this.state.players.some(
        (p) =>
          p.pendingLevelUps.length > 0 ||
          Boolean(p.pendingChestModal) ||
          Boolean(p.pendingAscensionModal && p.pendingAscensionModal.length > 0) ||
          Boolean(p.pendingRoomModal)
      )
    ) {
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.state.elapsedTime += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.state.recentBannerPt = null;
    }

    this.updatePlayers(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateFloatingTexts(dt);
    this.checkRoomCompletion();
    this.checkPartyDefeat();
  }

  private updatePlayers(dt: number): void {
    for (const p of this.state.players) {
      if (p.dead) continue;

      if (p.downed) {
        p.downedTimer -= dt;
        // Check if any living ally stands near to revive
        const reviver = this.state.players.find(
          (other) =>
            other.id !== p.id &&
            !other.dead &&
            !other.downed &&
            Math.hypot(other.x - p.x, other.y - p.y) <= 78
        );
        if (reviver) {
          p.reviveProgress += dt / 2.0;
          if (p.reviveProgress >= 1) {
            p.downed = false;
            p.downedTimer = 0;
            p.reviveProgress = 0;
            p.stats.hp = Math.max(1, Math.round(p.stats.maxHp * 0.45));
            p.invulnTimer = 2.5;
            reviver.revivesDone += 1;
            this.pushFloatText(p.x, p.y - 20, 'REVIVIDO!', '#7ac78f');
            continue;
          }
        } else {
          p.reviveProgress = Math.max(0, p.reviveProgress - dt * 0.3);
        }

        if (p.downed && p.downedTimer <= 0) {
          p.dead = true;
          p.downed = false;
        }
        continue;
      }

      // Passive HP regen & shield trickle for barrier/support classes
      if (p.stats.hpRegen > 0 && p.stats.hp < p.stats.maxHp) {
        p.stats.hp = Math.min(p.stats.maxHp, p.stats.hp + p.stats.hpRegen * dt);
      }
      if (p.stats.maxShield > 0 && p.stats.shield < p.stats.maxShield) {
        const highBarrier =
          p.archetypeId === 'bishop' ||
          p.archetypeId === 'angel' ||
          p.archetypeId === 'sky' ||
          p.archetypeId === 'frostweaver' ||
          p.archetypeId === 'void_emperor' ||
          p.evolutionId === 'high_bishop' ||
          p.evolutionId === 'archangel' ||
          p.evolutionId === 'sky_emperor' ||
          p.evolutionId === 'permafrost_monarch' ||
          p.evolutionId === 'abyssal_emperor';
        const shieldRate = highBarrier ? 3.8 : 1.5;
        p.stats.shield = Math.min(p.stats.maxShield, p.stats.shield + shieldRate * dt);
      }

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.activeSkillCooldown > 0) p.activeSkillCooldown = Math.max(0, p.activeSkillCooldown - dt);
      if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
      p.resource = Math.min(p.maxResource, p.resource + 9 * dt);

      // Pause movement while player has modal open in solo (in co-op only blocks that player's attack)
      const modalBlocking =
        this.state.sessionMode === 'solo' &&
        Boolean(p.pendingLevelUps.length > 0 || p.pendingChestModal || p.pendingAscensionModal || p.pendingRoomModal);

      if (!modalBlocking) {
        p.vx = p.inputMoveX * p.stats.moveSpeed;
        p.vy = p.inputMoveY * p.stats.moveSpeed;
        p.x = Math.max(WALL_PAD, Math.min(ROOM_W - WALL_PAD, p.x + p.vx * dt));
        p.y = Math.max(WALL_PAD, Math.min(ROOM_H - WALL_PAD, p.y + p.vy * dt));
        p.facingAngle = p.inputAimAngle;

        if (p.inputAttack && p.attackCooldown <= 0 && !this.state.roomCleared) {
          this.performBasicAttack(p);
        } else if (p.inputAttack && p.attackCooldown <= 0 && this.state.enemies.length > 0) {
          this.performBasicAttack(p);
        }

        // Autonomous companion strike for summon & temporal archetypes in active combat
        if (
          (p.archetypeId === 'summoner' ||
            p.archetypeId === 'lich' ||
            p.archetypeId === 'elementalist' ||
            p.archetypeId === 'artificer' ||
            p.archetypeId === 'chronomancer') &&
          this.state.enemies.length > 0
        ) {
          const prevTimer = this.companionTimers.get(p.id) ?? 0.6;
          const nextTimer = prevTimer - dt;
          if (nextTimer <= 0) {
            const baseInterval =
              p.archetypeId === 'summoner'
                ? 0.72
                : p.archetypeId === 'artificer'
                ? 0.78
                : p.archetypeId === 'elementalist'
                ? 0.85
                : 0.95;
            const interval = Math.max(
              0.38,
              (baseInterval * (1 - p.stats.cooldownReduction * 0.6)) / Math.max(0.8, p.stats.attackSpeed * 0.5 + 0.5)
            );
            this.companionTimers.set(p.id, interval);
            this.performSummonCompanionStrike(p);
          } else {
            this.companionTimers.set(p.id, nextTimer);
          }
        }
      }
    }
  }

  private performSummonCompanionStrike(p: DungeonPlayerState): void {
    let nearest = this.state.enemies[0];
    let bestD = Infinity;
    for (const e of this.state.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < bestD) {
        bestD = d;
        nearest = e;
      }
    }
    if (!nearest || bestD > 560) return;

    const isCrit = Math.random() < p.stats.critChance * 0.65;
    const baseRatio =
      p.archetypeId === 'elementalist'
        ? 0.92
        : p.archetypeId === 'summoner'
        ? 0.82
        : p.archetypeId === 'artificer'
        ? 0.84
        : 0.78;
    const evoMult = p.evolutionId ? 1.25 : 1.0;
    const dmg = Math.round(p.stats.attackPower * baseRatio * evoMult * (isCrit ? p.stats.critMultiplier : 1.0));
    const count = p.archetypeId === 'summoner' || p.evolutionId ? 2 : 1;
    const baseAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);

    for (let i = 0; i < count; i++) {
      const offsetAngle = (i - (count - 1) / 2) * 0.24;
      const ang = baseAngle + offsetAngle;
      const orbitOffsetAngle = p.facingAngle + Math.PI * 0.5 + i * Math.PI;
      const sx = p.x + Math.cos(orbitOffsetAngle) * 24;
      const sy = p.y + Math.sin(orbitOffsetAngle) * 24;
      const speed = p.archetypeId === 'artificer' ? 520 : 450;
      const color =
        p.archetypeId === 'lich'
          ? '#34d399'
          : p.archetypeId === 'elementalist'
          ? '#f97316'
          : p.archetypeId === 'artificer'
          ? '#fbbf24'
          : p.archetypeId === 'chronomancer'
          ? '#67e8f9'
          : '#c084fc';

      this.state.projectiles.push({
        id: this.allocId(),
        ownerId: p.id,
        fromEnemy: false,
        x: sx,
        y: sy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius: 7,
        damage: dmg,
        pierce: p.archetypeId === 'artificer' || p.archetypeId === 'chronomancer' ? 2 : 1,
        hitEnemyIds: [],
        life: 1.05,
        color,
        kind: p.archetypeId === 'summoner' || p.archetypeId === 'elementalist' ? 'holy' : 'bolt',
        tags:
          p.archetypeId === 'lich' || p.archetypeId === 'chronomancer'
            ? ['frost', 'duration']
            : p.archetypeId === 'elementalist'
            ? ['fire', 'explosion']
            : ['rapid', 'multishot'],
        isCrit,
      });
    }
  }

  private performBasicAttack(p: DungeonPlayerState): void {
    const arch = DUNGEON_ARCHETYPES[p.archetypeId];
    p.attackCooldown = Math.max(0.18, 0.72 / p.stats.attackSpeed);

    const aim = p.facingAngle;
    const baseProjCount = 1 + p.stats.projectileCountBonus;
    const isCritRoll = Math.random() < p.stats.critChance;
    const rawDamage = p.stats.attackPower * (isCritRoll ? p.stats.critMultiplier : 1.0);
    const weaponTags: SynergyTag[] = p.weapon ? [...p.weapon.tags] : [...arch.preferredTags.slice(0, 2)];

    if (arch.attackPattern === 'melee_cleave') {
      const range =
        arch.attackRange +
        (p.weapon?.rangeBonus || 0) +
        (p.evolutionId && p.evolutionId in CLASS_EVOLUTIONS
          ? CLASS_EVOLUTIONS[p.evolutionId].attackRangeBonus
          : 0);
      const hitRadius = range * p.stats.areaMultiplier;
      for (const e of [...this.state.enemies]) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d <= hitRadius + e.radius) {
          const angleDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim)));
          if (angleDiff <= 1.25 || d < 42) {
            this.applyHitToEnemy(p, e, rawDamage, isCritRoll, weaponTags);
          }
        }
      }
      // Spawn visual slash projectile briefly
      this.state.projectiles.push({
        id: this.allocId(),
        ownerId: p.id,
        fromEnemy: false,
        x: p.x + Math.cos(aim) * 34,
        y: p.y + Math.sin(aim) * 34,
        vx: Math.cos(aim) * 190,
        vy: Math.sin(aim) * 190,
        radius: 26 * p.stats.areaMultiplier,
        damage: 0, // already applied arc hit
        pierce: 99,
        hitEnemyIds: [],
        life: 0.14,
        color: arch.accentColor,
        kind: 'slash',
        tags: weaponTags,
        isCrit: isCritRoll,
      });
      p.resource = Math.min(p.maxResource, p.resource + 10);
      return;
    }

    const speed =
      arch.attackPattern === 'pierce_arrow'
        ? 560
        : arch.attackPattern === 'shadow_twin'
        ? 470
        : 410;
    const kind =
      arch.attackPattern === 'pierce_arrow'
        ? 'arrow'
        : arch.attackPattern === 'shadow_twin'
        ? 'dagger'
        : arch.attackPattern === 'holy_smite'
        ? 'holy'
        : 'bolt';
    const spreadStep = 0.16;
    const count = arch.attackPattern === 'shadow_twin' ? baseProjCount + 1 : baseProjCount;
    const pierce = arch.attackPattern === 'pierce_arrow' ? 3 : 1;

    for (let i = 0; i < count; i++) {
      const angle = aim + (i - (count - 1) / 2) * spreadStep;
      this.state.projectiles.push({
        id: this.allocId(),
        ownerId: p.id,
        fromEnemy: false,
        x: p.x + Math.cos(angle) * 18,
        y: p.y + Math.sin(angle) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: arch.attackPattern === 'holy_smite' ? 11 : 7,
        damage: rawDamage * (count > 2 ? 0.82 : 1.0),
        pierce,
        hitEnemyIds: [],
        life: (arch.attackRange + (p.weapon?.rangeBonus || 0)) / speed,
        color: p.weapon?.color || arch.accentColor,
        kind,
        tags: weaponTags,
        isCrit: isCritRoll,
      });
    }
  }

  public triggerActiveSkill(playerId: string): boolean {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p || p.dead || p.downed || p.activeSkillCooldown > 0) return false;

    const arch = DUNGEON_ARCHETYPES[p.archetypeId];
    const skillDef = p.evolutionId ? CLASS_EVOLUTIONS[p.evolutionId].newActiveSkill : arch.activeSkill;
    if (p.resource < skillDef.resourceCost) return false;

    p.resource -= skillDef.resourceCost;
    p.activeSkillCooldown = skillDef.cooldown * (1 - p.stats.cooldownReduction);
    p.activeSkillMaxCooldown = p.activeSkillCooldown;

    const power = p.stats.attackPower * 2.35;
    const areaR = 145 * p.stats.areaMultiplier;

    if (arch.attackPattern === 'melee_cleave') {
      p.stats.shield = Math.min(p.stats.maxShield, p.stats.shield + 32);
      for (const e of [...this.state.enemies]) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= areaR) {
          this.applyHitToEnemy(p, e, power, true, ['heavy', 'bleed', 'fire']);
          e.frostTimer = Math.max(e.frostTimer, 1.4);
        }
      }
      this.spawnFriendlyHazard('frost_nova_ring', p.x, p.y, areaR, 0.35, 0, skillDef.color, p.id);
      this.pushFloatText(p.x, p.y - 24, skillDef.namePt.toUpperCase(), skillDef.color);
      return true;
    }

    if (
      p.archetypeId === 'summoner' ||
      p.archetypeId === 'lich' ||
      p.archetypeId === 'elementalist' ||
      p.archetypeId === 'artificer' ||
      p.archetypeId === 'chronomancer'
    ) {
      const boltCount = p.evolutionId ? 10 : 8;
      for (let i = 0; i < boltCount; i++) {
        const ang = (i / boltCount) * Math.PI * 2;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: p.id,
          fromEnemy: false,
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 480,
          vy: Math.sin(ang) * 480,
          radius: 9,
          damage: power * 0.72,
          pierce: 2,
          hitEnemyIds: [],
          life: 0.95,
          color: skillDef.color,
          kind: 'holy',
          tags:
            p.archetypeId === 'lich' || p.archetypeId === 'chronomancer'
              ? ['frost', 'duration', 'explosion']
              : ['fire', 'multishot', 'explosion'],
          isCrit: true,
        });
      }
      if (p.archetypeId === 'lich' || p.archetypeId === 'elementalist') {
        this.applyHeal(p, Math.round(p.stats.maxHp * 0.10 * p.stats.healPower));
      } else {
        p.stats.shield = Math.min(p.stats.maxShield + 30, p.stats.shield + 30);
      }
      this.companionTimers.set(p.id, 0.1);
      this.spawnFriendlyHazard('frost_nova_ring', p.x, p.y, areaR, 0.4, 0, skillDef.color, p.id);
      this.pushFloatText(p.x, p.y - 24, skillDef.namePt.toUpperCase(), skillDef.color);
      return true;
    }

    if (arch.attackPattern === 'arcane_bolt') {
      const rings = p.evolutionId ? 2 : 1;
      for (let r = 0; r < rings; r++) {
        for (const e of [...this.state.enemies]) {
          if (Math.hypot(e.x - p.x, e.y - p.y) <= areaR * 1.15) {
            this.applyHitToEnemy(p, e, power * (r === 1 ? 0.7 : 1), true, ['fire', 'frost', 'explosion']);
          }
        }
      }
      this.spawnFriendlyHazard('frost_nova_ring', p.x, p.y, areaR * 1.15, 0.45, 0, skillDef.color, p.id);
      this.pushFloatText(p.x, p.y - 24, skillDef.namePt.toUpperCase(), skillDef.color);
      return true;
    }

    if (arch.attackPattern === 'pierce_arrow') {
      const volley = p.evolutionId ? 10 : 7;
      for (let i = 0; i < volley; i++) {
        const angle = p.facingAngle + (i - (volley - 1) / 2) * 0.14;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: p.id,
          fromEnemy: false,
          x: p.x,
          y: p.y,
          vx: Math.cos(angle) * 600,
          vy: Math.sin(angle) * 600,
          radius: 9,
          damage: power * 0.78,
          pierce: 4,
          hitEnemyIds: [],
          life: 0.9,
          color: skillDef.color,
          kind: 'arrow',
          tags: ['crit', 'multishot', 'frost'],
          isCrit: true,
        });
      }
      p.invulnTimer = Math.max(p.invulnTimer, 0.6);
      this.pushFloatText(p.x, p.y - 24, skillDef.namePt.toUpperCase(), skillDef.color);
      return true;
    }

    if (arch.attackPattern === 'shadow_twin') {
      p.invulnTimer = Math.max(p.invulnTimer, 0.9);
      if (p.archetypeId === 'riftwalker') {
        p.x = Math.max(WALL_PAD, Math.min(ROOM_W - WALL_PAD, p.x + Math.cos(p.facingAngle) * 120));
        p.y = Math.max(WALL_PAD, Math.min(ROOM_H - WALL_PAD, p.y + Math.sin(p.facingAngle) * 120));
      }
      const blades = p.evolutionId ? 10 : 8;
      for (let i = 0; i < blades; i++) {
        const ang = (i / blades) * Math.PI * 2;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: p.id,
          fromEnemy: false,
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 440,
          vy: Math.sin(ang) * 440,
          radius: 9,
          damage: power * 0.85,
          pierce: 2,
          hitEnemyIds: [],
          life: 0.65,
          color: skillDef.color,
          kind: 'dagger',
          tags: ['bleed', 'poison', 'crit'],
          isCrit: true,
        });
      }
      this.pushFloatText(p.x, p.y - 24, skillDef.namePt.toUpperCase(), skillDef.color);
      return true;
    }

    // Holy Smite / Support & Celestial classes (shaman, astronomer, bishop, angel, sky)
    this.spawnFriendlyHazard('sanctuary_aura', p.x, p.y, areaR, 4.2 * p.stats.durationMultiplier, power * 0.38, skillDef.color, p.id);
    this.applyHeal(p, Math.round(p.stats.maxHp * 0.15 * p.stats.healPower));
    p.stats.shield = Math.min(p.stats.maxShield, p.stats.shield + 30);
    this.pushFloatText(p.x, p.y - 24, skillDef.namePt.toUpperCase(), skillDef.color);
    return true;
  }

  public useConsumable(playerId: string, index: number): boolean {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p || p.dead || p.downed) return false;
    const item = p.consumables[index];
    if (!item || item.charges <= 0) return false;

    item.charges -= 1;
    if (item.effect === 'heal_burst') {
      this.applyHeal(p, Math.round(p.stats.maxHp * 0.30));
    } else if (item.effect === 'shield_wall') {
      for (const ally of this.state.players) {
        if (!ally.dead && !ally.downed) {
          ally.stats.shield = Math.min(ally.stats.maxShield + 65, ally.stats.shield + 65);
        }
      }
    } else if (item.effect === 'frenzy_tonic') {
      p.activeSkillCooldown *= 0.5;
      p.resource = Math.min(p.maxResource, p.resource + 50);
    } else if (item.effect === 'purify_amber') {
      this.applyHeal(p, Math.round(p.stats.maxHp * 0.24));
      p.invulnTimer = Math.max(p.invulnTimer, 1.4);
    }

    if (item.charges <= 0) {
      p.consumables.splice(index, 1);
    }
    this.pushFloatText(p.x, p.y - 26, item.namePt, item.color);
    return true;
  }

  public interact(playerId: string): boolean {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p || p.dead || p.downed) return false;

    // Find closest interactive node within 68px
    let nearest: DungeonInteractiveNode | null = null;
    let bestD = 72;
    for (const node of this.state.interactives) {
      const d = Math.hypot(node.x - p.x, node.y - p.y);
      if (d < bestD) {
        bestD = d;
        nearest = node;
      }
    }
    if (!nearest) return false;

    if (nearest.kind === 'exit_portal' && nearest.targetRoomId) {
      if (!this.state.roomCleared) return false;
      return this.enterRoom(nearest.targetRoomId);
    }

    if (nearest.kind === 'chest' || nearest.kind === 'secret_cache') {
      if (nearest.usedByPlayerIds.includes(p.id)) {
        this.pushFloatText(p.x, p.y - 22, 'Baú já saqueado por você', '#9e8f7a');
        return false;
      }
      nearest.usedByPlayerIds.push(p.id);
      const rarity = nearest.rarity || 'rare';
      const options = generateDungeonChestChoices(p, rarity, nearest.kind === 'secret_cache' || rarity === 'epic');
      if (nearest.kind === 'secret_cache' && !p.evolutionId) {
        p.tributeCount += 1;
        this.pushFloatText(p.x, p.y - 34, '+1 Tributo da Ascensão!', '#f3d078');
      }
      if (options.length === 0) {
        const bonusShards = rarity === 'epic' ? 50 : rarity === 'rare' ? 32 : 20;
        p.goldShards += bonusShards;
        this.applyHeal(p, Math.max(15, Math.round(p.stats.maxHp * 0.25)));
        this.pushFloatText(p.x, p.y - 26, `+${bonusShards} FRAG. · +HP`, '#f3d078');
        return true;
      }
      p.pendingChestModal = {
        chestId: nearest.id,
        chestLabelPt: nearest.labelPt,
        rarity,
        options,
      };
      return true;
    }

    if (nearest.kind === 'merchant') {
      p.pendingRoomModal = 'merchant';
      return true;
    }

    if (nearest.kind === 'event_altar') {
      if (nearest.usedByPlayerIds.includes(p.id)) return false;
      p.pendingRoomModal = 'event';
      return true;
    }

    if (nearest.kind === 'rest_shrine') {
      if (nearest.usedByPlayerIds.includes(p.id)) return false;
      p.pendingRoomModal = 'rest';
      return true;
    }

    if (nearest.kind === 'ascension_shrine') {
      const comparisons = buildAscensionComparisons(p);
      if (comparisons.length === 0) {
        this.pushFloatText(
          p.x,
          p.y - 24,
          p.evolutionId ? 'Já Ascendido' : 'Requer Nv.4 + 1 Tributo',
          '#f3d078'
        );
        return false;
      }
      p.pendingAscensionModal = comparisons;
      return true;
    }

    return false;
  }

  public chooseLevelUpOption(playerId: string, optionId: string): boolean {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p || p.pendingLevelUps.length === 0) return false;
    const currentChoices = p.pendingLevelUps[0];
    const picked = currentChoices.find((c) => c.id === optionId);
    if (!picked) return false;

    p.upgradeRanks[picked.id] = (p.upgradeRanks[picked.id] || 0) + 1;
    p.pendingLevelUps.shift();
    refreshPlayerStats(p);
    this.pushFloatText(p.x, p.y - 26, picked.titlePt, picked.color);
    return true;
  }

  public chooseChestOption(playerId: string, optionId: string): boolean {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p || !p.pendingChestModal) return false;
    const opt: DungeonChestOption | undefined = p.pendingChestModal.options.find(
      (o) => o.optionId === optionId
    );
    if (!opt) return false;

    if (opt.kind === 'weapon' && opt.weapon) {
      equipWeapon(p, opt.weapon);
    } else if (opt.kind === 'gear' && opt.gear) {
      equipGear(p, opt.gear);
    } else if (opt.kind === 'relic' && opt.relic) {
      addRelic(p, opt.relic);
    } else if (opt.kind === 'consumable' && opt.consumable) {
      p.consumables.push({ ...opt.consumable });
    } else if (opt.kind === 'tribute') {
      p.tributeCount += 1;
      p.ascensionUnlocked = true;
    }

    p.pendingChestModal = null;
    this.pushFloatText(p.x, p.y - 26, opt.titlePt, opt.color);

    // If final reward vault was claimed, mark expedition victory!
    const currentRoom = this.state.map.rooms[this.state.currentRoomId];
    if (currentRoom?.type === 'final_reward') {
      this.state.status = 'victory';
      this.pushBanner('EXPEDIÇÃO CONCLUÍDA COM SUCESSO!');
    }
    return true;
  }

  public confirmAscension(playerId: string, evolutionId: ClassEvolutionId): { ok: boolean; reasonPt?: string } {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p) return { ok: false, reasonPt: 'Jogador não encontrado.' };
    const res = applyAscensionSacrifice(p, evolutionId);
    if (res.ok) {
      const evo = CLASS_EVOLUTIONS[evolutionId];
      this.pushBanner(`${p.name} ascendeu para ${evo.namePt}!`);
      this.pushFloatText(p.x, p.y - 30, `ASCENSÃO: ${evo.namePt}`, evo.color);
    }
    return res;
  }

  public dismissModal(playerId: string, modal: 'ascension' | 'room'): void {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p) return;
    if (modal === 'ascension') p.pendingAscensionModal = null;
    if (modal === 'room') p.pendingRoomModal = null;
  }

  public performRoomAction(
    playerId: string,
    action: 'forge_weapon' | 'buy_potion' | 'buy_relic' | 'event_tribute' | 'event_blessing' | 'rest_heal'
  ): { ok: boolean; messagePt: string } {
    const p = this.state.players.find((pl) => pl.id === playerId);
    if (!p) return { ok: false, messagePt: 'Jogador inválido.' };

    if (action === 'forge_weapon') {
      const cost = 35 + (p.weapon?.level || 1) * 15;
      if (!p.weapon || p.goldShards < cost) {
        return { ok: false, messagePt: `Requer ${cost} Fragmentos.` };
      }
      p.goldShards -= cost;
      p.weapon.level += 1;
      refreshPlayerStats(p);
      return { ok: true, messagePt: `${p.weapon.namePt} reforjada para Nv.${p.weapon.level}!` };
    }

    if (action === 'buy_potion') {
      if (p.goldShards < 25) return { ok: false, messagePt: 'Requer 25 Fragmentos.' };
      p.goldShards -= 25;
      p.consumables.push({ ...CONSUMABLE_CATALOG.con_crimson_flask });
      return { ok: true, messagePt: 'Elixir Carmesim adicionado!' };
    }

    if (action === 'buy_relic') {
      if (p.goldShards < 55) return { ok: false, messagePt: 'Requer 55 Fragmentos.' };
      const available = Object.values(RELIC_CATALOG).filter(
        (r) => !p.relics.some((owned) => owned.id === r.id)
      );
      if (available.length === 0) return { ok: false, messagePt: 'Todas as relíquias já adquiridas.' };
      p.goldShards -= 55;
      const relic = available[Math.floor(Math.random() * available.length)];
      addRelic(p, relic);
      return { ok: true, messagePt: `Relíquia adquirida: ${relic.namePt}` };
    }

    if (action === 'event_tribute') {
      const hpCost = Math.round(p.stats.maxHp * 0.25);
      if (p.stats.hp <= hpCost) return { ok: false, messagePt: 'HP insuficiente para o pacto.' };
      p.stats.hp -= hpCost;
      p.tributeCount += 1;
      p.goldShards += 25;
      const node = this.state.interactives.find((n) => n.kind === 'event_altar');
      node?.usedByPlayerIds.push(p.id);
      p.pendingRoomModal = null;
      return { ok: true, messagePt: 'Pacto selado: +1 Tributo da Ascensão e +25 Fragmentos!' };
    }

    if (action === 'event_blessing') {
      const gearList = Object.values(GEAR_CATALOG).filter(
        (g) => g.compatibleClasses === 'all' || g.compatibleClasses.includes(p.archetypeId)
      );
      const gear = gearList[Math.floor(Math.random() * gearList.length)];
      if (gear) equipGear(p, gear);
      this.applyHeal(p, Math.round(p.stats.maxHp * 0.20));
      const node = this.state.interactives.find((n) => n.kind === 'event_altar');
      node?.usedByPlayerIds.push(p.id);
      p.pendingRoomModal = null;
      return { ok: true, messagePt: `Bênção concedida: ${gear?.namePt || 'Restauração'}!` };
    }

    if (action === 'rest_heal') {
      this.applyHeal(p, Math.round(p.stats.maxHp * 0.45));
      p.stats.shield = p.stats.maxShield;
      p.resource = p.maxResource;
      const node = this.state.interactives.find((n) => n.kind === 'rest_shrine');
      node?.usedByPlayerIds.push(p.id);
      p.pendingRoomModal = null;
      return { ok: true, messagePt: 'Fogueira revitalizou HP, Escudo e Recurso!' };
    }

    return { ok: false, messagePt: 'Ação desconhecida.' };
  }

  private applyHitToEnemy(
    attacker: DungeonPlayerState,
    enemy: DungeonEnemyState,
    rawDmg: number,
    isCrit: boolean,
    tags: SynergyTag[]
  ): void {
    if (enemy.hp <= 0) return;
    let dmg = rawDmg;

    // Shatter synergy: bonus physical/impact dmg vs frozen targets
    if (enemy.frostTimer > 0 && (attacker.activeSynergies.some((s) => s.id === 'syn_shatter_impact') || attacker.relics.some((r) => r.specialHook === 'frost_armor'))) {
      dmg *= 1.32;
    }

    // Apply armor reduction gently
    dmg = Math.max(2, dmg * (100 / (100 + enemy.armor * 2.5)));

    // Apply status tags
    if (tags.includes('bleed')) {
      enemy.bleedStacks = Math.min(8, enemy.bleedStacks + 1);
      enemy.bleedTimer = 4.0 * attacker.stats.durationMultiplier;
      if (enemy.bleedStacks >= 5 && attacker.relics.some((r) => r.specialHook === 'bleed_detonate')) {
        dmg += 28 * (1 + attacker.stats.bleedBonus);
        enemy.bleedStacks = 1;
      }
    }
    if (tags.includes('poison')) {
      enemy.poisonStacks = Math.min(6, enemy.poisonStacks + 1);
      enemy.poisonTimer = 4.5 * attacker.stats.durationMultiplier;
    }
    if (tags.includes('fire')) {
      enemy.burnTimer = Math.max(enemy.burnTimer, 3.2 * attacker.stats.durationMultiplier);
    }
    if (tags.includes('frost')) {
      enemy.frostTimer = Math.max(enemy.frostTimer, 2.5 * attacker.stats.durationMultiplier);
    }

    const finalDmg = Math.max(0, Math.round(dmg));
    let absorbed = 0;
    let overflow = finalDmg;
    if (enemy.shieldHp > 0) {
      absorbed = Math.min(enemy.shieldHp, finalDmg);
      enemy.shieldHp -= absorbed;
      overflow = finalDmg - absorbed;
    }

    const hpBefore = Math.max(0, enemy.hp);
    const actualHpDmg = Math.max(0, Math.min(overflow, hpBefore));
    const actualTotalDmg = absorbed + actualHpDmg;
    enemy.hp = hpBefore - actualHpDmg;

    enemy.hitFlashTimer = 0.1;
    attacker.damageDealt += actualTotalDmg;

    // Lifesteal
    if (attacker.stats.lifesteal > 0 && actualTotalDmg > 0) {
      const heal = Math.round(actualTotalDmg * attacker.stats.lifesteal);
      if (heal > 0) this.applyHeal(attacker, heal, false);
    }

    // Fire explosion synergy
    if (
      actualTotalDmg > 0 &&
      tags.includes('fire') &&
      (tags.includes('explosion') || attacker.activeSynergies.some((s) => s.id === 'syn_pyre_detonation'))
    ) {
      const splashDmg = Math.round(finalDmg * 0.35);
      for (const other of this.state.enemies) {
        if (other.id !== enemy.id && other.hp > 0 && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 68) {
          const splashActual = Math.min(splashDmg, other.hp);
          other.hp = Math.max(0, other.hp - splashActual);
          attacker.damageDealt += splashActual;
          other.hitFlashTimer = 0.08;
        }
      }
    }

    // Crit + Multishot splinter synergy
    if (isCrit && attacker.activeSynergies.some((s) => s.id === 'syn_critical_hail')) {
      const ang = Math.atan2(enemy.y - attacker.y, enemy.x - attacker.x) + 0.25;
      this.state.projectiles.push({
        id: this.allocId(),
        ownerId: attacker.id,
        fromEnemy: false,
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(ang) * 440,
        vy: Math.sin(ang) * 440,
        radius: 5,
        damage: Math.round(finalDmg * 0.45),
        pierce: 1,
        hitEnemyIds: [enemy.id],
        life: 0.45,
        color: '#facc15',
        kind: 'arrow',
        tags: ['crit'],
      });
    }

    if (actualTotalDmg > 0) {
      this.pushFloatText(
        enemy.x,
        enemy.y - enemy.radius - 4,
        `${actualTotalDmg}${isCrit ? '!' : ''}`,
        isCrit ? '#facc15' : '#e8dcc8',
        isCrit
      );
    }
  }

  private applyHeal(player: DungeonPlayerState, amount: number, showText = true): void {
    const healed = Math.max(0, Math.round(amount * player.stats.healPower));
    if (healed <= 0) return;
    player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + healed);
    player.healingDone += healed;
    if (
      player.activeSynergies.some((s) => s.id === 'syn_sacred_bulwark') ||
      player.relics.some((r) => r.specialHook === 'radiant_aura')
    ) {
      player.stats.shield = Math.min(
        player.stats.maxShield,
        player.stats.shield + Math.round(healed * 0.35)
      );
    }
    if (showText) this.pushFloatText(player.x, player.y - 22, `+${healed}`, '#7ac78f');
  }

  private damagePlayer(player: DungeonPlayerState, rawDamage: number): void {
    if (player.dead || player.downed || player.invulnTimer > 0) return;

    const mitigated = Math.max(2, Math.round(rawDamage * (100 / (100 + player.stats.armor * 3.5))));
    let remaining = mitigated;
    if (player.stats.shield > 0) {
      const absorbed = Math.min(player.stats.shield, remaining);
      player.stats.shield -= absorbed;
      remaining -= absorbed;
    }
    player.stats.hp -= remaining;
    player.invulnTimer = 0.42;

    // Counter / Thorns shockwave synergy
    if (
      player.stats.thornsDamage > 0 &&
      (player.activeSynergies.some((s) => s.id === 'syn_iron_retaliation') ||
        player.relics.some((r) => r.specialHook === 'counter_nova'))
    ) {
      const counterDmg = Math.round(player.stats.thornsDamage + player.stats.armor * 1.4);
      for (const e of this.state.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - player.x, e.y - player.y) <= 105) {
          const actualCounter = Math.min(counterDmg, e.hp);
          e.hp = Math.max(0, e.hp - actualCounter);
          player.damageDealt += actualCounter;
          e.hitFlashTimer = 0.08;
        }
      }
    }

    if (player.stats.hp <= 0) {
      player.stats.hp = 0;
      const hasOtherLiving = this.state.players.some(
        (other) => other.id !== player.id && !other.dead && !other.downed
      );
      if (this.state.sessionMode === 'coop' && hasOtherLiving) {
        player.downed = true;
        player.downedTimer = 25;
        player.reviveProgress = 0;
        this.pushBanner(`${player.name} caiu! Aproxime-se para reviver!`);
      } else {
        player.dead = true;
      }
    }
  }

  private updateEnemies(dt: number): void {
    const livingPlayers = this.state.players.filter((p) => !p.dead && !p.downed);
    if (livingPlayers.length === 0) return;

    for (let i = this.state.enemies.length - 1; i >= 0; i--) {
      const e = this.state.enemies[i];

      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

      // Status DoTs
      if (e.bleedTimer > 0 && e.bleedStacks > 0) {
        e.bleedTimer -= dt;
        const bleedDps = e.bleedStacks * 6.5;
        e.hp = Math.max(0, e.hp - bleedDps * dt);
      }
      if (e.poisonTimer > 0 && e.poisonStacks > 0) {
        e.poisonTimer -= dt;
        const poisonDps = e.poisonStacks * 7.5;
        e.hp = Math.max(0, e.hp - poisonDps * dt);
      }
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.hp = Math.max(0, e.hp - 12 * dt);
      }
      if (e.frostTimer > 0) {
        e.frostTimer = Math.max(0, e.frostTimer - dt);
      }

      if (e.hp <= 0) {
        this.handleEnemyKilled(e);
        this.state.enemies.splice(i, 1);
        continue;
      }

      // Boss phase transition
      if (e.isBoss && e.phase === 1 && e.hp <= e.maxHp * 0.55) {
        e.phase = 2;
        e.speed *= 1.18;
        e.shieldHp += Math.round(e.maxHp * 0.20);
        this.pushBanner(`${e.namePt} entrou na Fase 2!`);
      }

      // Find nearest target player
      let target = livingPlayers[0];
      let bestDist = Infinity;
      for (const pl of livingPlayers) {
        const d = Math.hypot(pl.x - e.x, pl.y - e.y);
        if (d < bestDist) {
          bestDist = d;
          target = pl;
        }
      }
      const angle = Math.atan2(target.y - e.y, target.x - e.x);

      // Telegraphed attacks (Bosses, Minibosses, Exploders, Area Denial)
      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          this.executeTelegraphedAttack(e, target);
        }
        continue;
      }

      const prevX = e.x;
      const prevY = e.y;

      e.actionCooldown -= dt;
      const slowFactor = e.frostTimer > 0 ? 0.58 : 1.0;

      if (e.role === 'ranged' && bestDist < 340) {
        if (bestDist < 170) {
          e.x -= Math.cos(angle) * e.speed * 0.65 * slowFactor * dt;
          e.y -= Math.sin(angle) * e.speed * 0.65 * slowFactor * dt;
        }
        if (e.actionCooldown <= 0) {
          e.actionCooldown = 2.0;
          this.state.projectiles.push({
            id: this.allocId(),
            ownerId: 'enemy',
            fromEnemy: true,
            x: e.x,
            y: e.y,
            vx: Math.cos(angle) * 260,
            vy: Math.sin(angle) * 260,
            radius: 7,
            damage: e.damage,
            pierce: 1,
            hitEnemyIds: [],
            life: 2.2,
            color: e.glowColor,
            kind: e.faction === 'abyssal_forge' ? 'enemy_slag' : e.faction === 'fungal_forest' ? 'enemy_spore' : 'enemy_orb',
            tags: [],
          });
        }
      } else if (e.role === 'support_healer') {
        if (bestDist < 220) {
          e.x -= Math.cos(angle) * e.speed * 0.6 * dt;
          e.y -= Math.sin(angle) * e.speed * 0.6 * dt;
        } else {
          e.x += Math.cos(angle) * e.speed * 0.6 * dt;
          e.y += Math.sin(angle) * e.speed * 0.6 * dt;
        }
        if (e.actionCooldown <= 0) {
          e.actionCooldown = 3.6;
          for (const ally of this.state.enemies) {
            if (Math.hypot(ally.x - e.x, ally.y - e.y) <= 180) {
              ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.14));
            }
          }
          this.pushFloatText(e.x, e.y - 18, 'CURA!', '#e879f9');
        }
      } else if (e.role === 'summoner') {
        if (e.actionCooldown <= 0 && this.state.enemies.length < 22) {
          e.actionCooldown = 5.2;
          const summonTpl =
            e.faction === 'buried_catacombs'
              ? 'cat_bone_thrall'
              : e.faction === 'abyssal_forge'
              ? 'frg_slag_hound'
              : 'fng_spore_stalker';
          this.state.enemies.push(
            createScaledDungeonEnemy(
              this.allocId(),
              summonTpl,
              Math.max(WALL_PAD, Math.min(ROOM_W - WALL_PAD, e.x + 36)),
              Math.max(WALL_PAD, Math.min(ROOM_H - WALL_PAD, e.y + 20)),
              this.state.scaleSnapshot
            )
          );
          this.pushFloatText(e.x, e.y - 20, 'INVOCAR!', e.glowColor);
        }
        e.x += Math.cos(angle) * e.speed * 0.55 * slowFactor * dt;
        e.y += Math.sin(angle) * e.speed * 0.55 * slowFactor * dt;
      } else if (e.role === 'exploder' && bestDist < 55) {
        e.telegraphKind = 'nova';
        e.telegraphTimer = 0.75;
        e.telegraphMax = 0.75;
        e.targetX = e.x;
        e.targetY = e.y;
      } else if ((e.isBoss || e.isMiniboss) && e.actionCooldown <= 0) {
        e.actionCooldown = e.isBoss ? (e.phase === 2 ? 1.85 : 2.55) : 2.8;
        const step = Math.floor(e.aiTimer);
        e.aiTimer += 1;
        if (e.isBoss) {
          let rotation: NonNullable<DungeonEnemyState['telegraphKind']>[];
          if (e.defId === 'frg_boss_vulkar') {
            rotation =
              e.phase === 2
                ? ['nova', 'forge_beam', 'slam', 'cone', 'summon']
                : ['forge_beam', 'slam', 'cone', 'line'];
          } else if (e.defId === 'fng_boss_sporath') {
            rotation =
              e.phase === 2
                ? ['nova', 'poison_barrage', 'summon', 'cone', 'slam']
                : ['poison_barrage', 'cone', 'summon', 'slam'];
          } else {
            // cat_boss_malakor & fallback dungeon boss
            rotation =
              e.phase === 2
                ? ['nova', 'summon', 'cone', 'slam', 'line']
                : ['line', 'slam', 'cone', 'summon'];
          }
          e.telegraphKind = rotation[step % rotation.length];
        } else {
          const miniRotation: NonNullable<DungeonEnemyState['telegraphKind']>[] =
            bestDist < 120 ? ['slam', 'cone', 'nova'] : ['line', 'cone', 'slam'];
          e.telegraphKind = miniRotation[step % miniRotation.length];
        }
        const isSpecialMove =
          e.telegraphKind === 'nova' ||
          e.telegraphKind === 'forge_beam' ||
          e.telegraphKind === 'summon';
        e.telegraphTimer = isSpecialMove ? 0.94 : 0.84;
        e.telegraphMax = e.telegraphTimer;
        e.targetX = target.x;
        e.targetY = target.y;
        e.targetAngle = angle;
      } else {
        e.x += Math.cos(angle) * e.speed * slowFactor * dt;
        e.y += Math.sin(angle) * e.speed * slowFactor * dt;
      }

      e.x = Math.max(WALL_PAD, Math.min(ROOM_W - WALL_PAD, e.x));
      e.y = Math.max(WALL_PAD, Math.min(ROOM_H - WALL_PAD, e.y));
      e.vx = (e.x - prevX) / dt;
      e.vy = (e.y - prevY) / dt;

      // Contact damage
      if (bestDist <= e.radius + target.radius) {
        this.damagePlayer(target, e.damage);
      }
    }
  }

  private executeTelegraphedAttack(e: DungeonEnemyState, target: DungeonPlayerState): void {
    if (e.role === 'exploder') {
      const r = 95;
      for (const pl of this.state.players) {
        if (!pl.dead && !pl.downed && Math.hypot(pl.x - e.x, pl.y - e.y) <= r) {
          this.damagePlayer(pl, e.damage * 1.4);
        }
      }
      this.spawnEnemyHazard('boss_telegraph', e.x, e.y, r, 0.35, 0, e.glowColor);
      e.hp = 0; // self-detonated
      return;
    }

    if (e.telegraphKind === 'nova') {
      const bolts = e.isBoss ? (e.phase === 2 ? 12 : 8) : 6;
      for (let i = 0; i < bolts; i++) {
        const ang = (i / bolts) * Math.PI * 2;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: 'enemy',
          fromEnemy: true,
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 265,
          vy: Math.sin(ang) * 265,
          radius: 8,
          damage: e.damage * 0.9,
          pierce: 1,
          hitEnemyIds: [],
          life: 2.5,
          color: e.glowColor,
          kind: 'enemy_orb',
          tags: [],
        });
      }
      if (Math.hypot(target.x - e.x, target.y - e.y) <= 135) {
        this.damagePlayer(target, e.damage * 1.15);
      }
    } else if (e.telegraphKind === 'slam') {
      const slamR = 135;
      for (const pl of this.state.players) {
        if (!pl.dead && !pl.downed && Math.hypot(pl.x - e.x, pl.y - e.y) <= slamR) {
          this.damagePlayer(pl, e.damage * 1.35);
        }
      }
      this.spawnEnemyHazard('boss_telegraph', e.x, e.y, slamR, 0.4, 0, '#ef4444');
    } else if (e.telegraphKind === 'cone') {
      const bolts = e.isBoss ? (e.phase === 2 ? 7 : 5) : 4;
      for (let i = 0; i < bolts; i++) {
        const ang = e.targetAngle + (i / Math.max(1, bolts - 1) - 0.5) * 0.9;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: 'enemy',
          fromEnemy: true,
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 285,
          vy: Math.sin(ang) * 285,
          radius: 8,
          damage: e.damage * 0.88,
          pierce: 1,
          hitEnemyIds: [],
          life: 2.0,
          color: e.glowColor,
          kind:
            e.faction === 'abyssal_forge'
              ? 'enemy_slag'
              : e.faction === 'fungal_forest'
              ? 'enemy_spore'
              : 'enemy_orb',
          tags: [],
        });
      }
    } else if (e.telegraphKind === 'summon') {
      if (this.state.enemies.length < 20) {
        const summonTpl =
          e.faction === 'abyssal_forge'
            ? 'frg_slag_hound'
            : e.faction === 'fungal_forest'
            ? 'fng_spore_stalker'
            : 'cat_bone_thrall';
        for (const ox of [-40, 40]) {
          this.state.enemies.push(
            createScaledDungeonEnemy(
              this.allocId(),
              summonTpl,
              Math.max(WALL_PAD, Math.min(ROOM_W - WALL_PAD, e.x + ox)),
              Math.max(WALL_PAD, Math.min(ROOM_H - WALL_PAD, e.y + 24)),
              this.state.scaleSnapshot
            )
          );
        }
        this.pushFloatText(e.x, e.y - 22, 'INVOCAR!', e.glowColor);
      }
      for (let i = 0; i < 4; i++) {
        const ang = e.targetAngle + (i * Math.PI) / 2;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: 'enemy',
          fromEnemy: true,
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 220,
          vy: Math.sin(ang) * 220,
          radius: 7,
          damage: e.damage * 0.8,
          pierce: 1,
          hitEnemyIds: [],
          life: 2.2,
          color: e.glowColor,
          kind: 'enemy_orb',
          tags: [],
        });
      }
    } else if (e.telegraphKind === 'forge_beam') {
      for (let i = -2; i <= 2; i++) {
        const ang = e.targetAngle + i * 0.09;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: 'enemy',
          fromEnemy: true,
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 355,
          vy: Math.sin(ang) * 355,
          radius: 9,
          damage: e.damage * 0.95,
          pierce: 1,
          hitEnemyIds: [],
          life: 2.2,
          color: '#fb923c',
          kind: 'enemy_slag',
          tags: [],
        });
      }
      this.spawnEnemyHazard('magma_vent', e.targetX, e.targetY, 64, 3.6, e.damage * 0.45, '#f97316');
    } else if (e.telegraphKind === 'poison_barrage') {
      for (let i = -2; i <= 2; i++) {
        const ang = e.targetAngle + i * 0.22;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: 'enemy',
          fromEnemy: true,
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 255,
          vy: Math.sin(ang) * 255,
          radius: 8,
          damage: e.damage * 0.85,
          pierce: 1,
          hitEnemyIds: [],
          life: 2.4,
          color: '#4ade80',
          kind: 'enemy_spore',
          tags: [],
        });
      }
      this.spawnEnemyHazard('spore_cloud', e.targetX, e.targetY, 72, 4.0, e.damage * 0.4, '#4ade80');
    } else {
      // Targeted 3-bolt line barrage
      for (let i = -1; i <= 1; i++) {
        const ang = e.targetAngle + i * 0.18;
        this.state.projectiles.push({
          id: this.allocId(),
          ownerId: 'enemy',
          fromEnemy: true,
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 320,
          vy: Math.sin(ang) * 320,
          radius: 9,
          damage: e.damage,
          pierce: 1,
          hitEnemyIds: [],
          life: 2.2,
          color: e.glowColor,
          kind: 'enemy_slag',
          tags: [],
        });
      }
    }
  }

  private handleEnemyKilled(e: DungeonEnemyState): void {
    const xpGain = e.isBoss ? 90 : e.isMiniboss ? 50 : e.role === 'elite' ? 28 : 11;
    const shardGain = e.isBoss ? 65 : e.isMiniboss ? 35 : e.role === 'elite' ? 14 : 4;

    for (const p of this.state.players) {
      if (p.dead) continue;
      p.kills += 1;
      p.goldShards += shardGain;
      p.xp += xpGain;
      while (p.xp >= p.nextXp) {
        p.xp -= p.nextXp;
        p.level += 1;
        p.nextXp = Math.round(p.nextXp * 1.32 + 18);
        refreshPlayerStats(p);
        const choices = generateDungeonLevelUpChoices(p);
        if (choices.length > 0) {
          p.pendingLevelUps.push(choices);
          this.pushFloatText(p.x, p.y - 26, `NÍVEL ${p.level}!`, '#f3d078');
        } else {
          p.goldShards += 20;
          this.applyHeal(p, Math.max(15, Math.round(p.stats.maxHp * 0.2)));
          this.pushFloatText(p.x, p.y - 26, `NÍVEL ${p.level}: +20 FRAG. · +HP`, '#f3d078');
        }
      }
    }

    if ((e.isBoss || e.isMiniboss) && !this.state.players.some((p) => p.evolutionId)) {
      // Grant Tribute to players who helped defeat boss/miniboss
      for (const p of this.state.players) {
        if (!p.dead && !p.evolutionId) {
          p.tributeCount += 1;
          p.ascensionUnlocked = true;
        }
      }
      this.pushBanner('Tributo da Ascensão obtido!');
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
      const pr = this.state.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      if (pr.life <= 0 || pr.x < 0 || pr.x > ROOM_W || pr.y < 0 || pr.y > ROOM_H) {
        this.state.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromEnemy) {
        let hit = false;
        for (const p of this.state.players) {
          if (!p.dead && !p.downed && Math.hypot(p.x - pr.x, p.y - pr.y) <= p.radius + pr.radius) {
            this.damagePlayer(p, pr.damage);
            hit = true;
            break;
          }
        }
        if (hit) this.state.projectiles.splice(i, 1);
      } else if (pr.damage > 0) {
        const owner = this.state.players.find((pl) => pl.id === pr.ownerId);
        if (!owner) {
          this.state.projectiles.splice(i, 1);
          continue;
        }
        let removed = false;
        for (const e of this.state.enemies) {
          if (pr.hitEnemyIds.includes(e.id)) continue;
          if (Math.hypot(e.x - pr.x, e.y - pr.y) <= e.radius + pr.radius) {
            pr.hitEnemyIds.push(e.id);
            this.applyHitToEnemy(owner, e, pr.damage, Boolean(pr.isCrit), pr.tags);
            pr.pierce -= 1;
            if (pr.pierce <= 0) {
              this.state.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          }
        }
        if (removed) continue;
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.state.hazards.length - 1; i >= 0; i--) {
      const hz = this.state.hazards[i];
      hz.life -= dt;
      if (hz.life <= 0) {
        this.state.hazards.splice(i, 1);
        continue;
      }
      if (hz.warmupTimer > 0) {
        hz.warmupTimer -= dt;
        continue;
      }
      hz.tickTimer -= dt;
      if (hz.tickTimer <= 0) {
        hz.tickTimer = 0.75;
        if (hz.fromEnemy && hz.damage > 0) {
          for (const p of this.state.players) {
            if (!p.dead && !p.downed && Math.hypot(p.x - hz.x, p.y - hz.y) <= hz.radius) {
              this.damagePlayer(p, hz.damage);
            }
          }
        } else if (hz.kind === 'sanctuary_aura') {
          const owner = this.state.players.find((pl) => pl.id === hz.ownerId);
          for (const p of this.state.players) {
            if (!p.dead && !p.downed && Math.hypot(p.x - hz.x, p.y - hz.y) <= hz.radius) {
              this.applyHeal(p, Math.round(p.stats.maxHp * 0.05));
            }
          }
          if (owner) {
            for (const e of this.state.enemies) {
              if (Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius) {
                this.applyHitToEnemy(owner, e, hz.damage, false, ['fire', 'heal']);
              }
            }
          }
        }
      }
    }
  }

  private spawnEnemyHazard(
    kind: DungeonRunSnapshot['hazards'][number]['kind'],
    x: number,
    y: number,
    radius: number,
    life: number,
    damage: number,
    color: string
  ): void {
    this.state.hazards.push({
      id: this.allocId(),
      kind,
      fromEnemy: true,
      x,
      y,
      radius,
      warmupTimer: 0,
      life,
      maxLife: life,
      tickTimer: 0.4,
      damage,
      color,
    });
  }

  private spawnFriendlyHazard(
    kind: DungeonRunSnapshot['hazards'][number]['kind'],
    x: number,
    y: number,
    radius: number,
    life: number,
    damage: number,
    color: string,
    ownerId: string
  ): void {
    this.state.hazards.push({
      id: this.allocId(),
      kind,
      fromEnemy: false,
      x,
      y,
      radius,
      warmupTimer: 0,
      life,
      maxLife: life,
      tickTimer: 0.5,
      damage,
      color,
      ownerId,
    });
  }

  private checkRoomCompletion(): void {
    if (this.state.roomCleared || this.state.enemies.length > 0) return;

    const room = this.state.map.rooms[this.state.currentRoomId];
    this.state.roomCleared = true;
    if (room) room.cleared = true;
    this.state.hazards = [];

    if (room && (room.type === 'advanced_combat' || room.type === 'elite' || room.type === 'miniboss' || room.type === 'boss' || Math.random() < 0.55)) {
      const rarity: DungeonRarity =
        room.type === 'boss'
          ? 'legendary'
          : room.type === 'miniboss'
          ? 'epic'
          : room.type === 'elite'
          ? 'epic'
          : 'rare';
      this.state.interactives.push({
        id: `reward_chest_${room.id}`,
        kind: 'chest',
        x: ROOM_W * 0.55,
        y: ROOM_H * 0.5,
        radius: 34,
        labelPt: `Baú de Recompensa (${rarity.toUpperCase()}) [E]`,
        usedByPlayerIds: [],
        rarity,
      });
    }

    this.spawnExitPortals(this.state.currentRoomId);
    this.state.objectivePt = 'Sala limpa! Colete seu baú ou avance pelo portal.';
    this.pushBanner('Câmara Limpa!');
  }

  private checkPartyDefeat(): void {
    const anyAlive = this.state.players.some((p) => !p.dead && !p.downed);
    if (!anyAlive) {
      this.state.status = 'defeat';
      this.pushBanner('O grupo foi derrotado na masmorra...');
    }
  }

  private pushBanner(text: string): void {
    this.state.recentBannerPt = text;
    this.bannerTimer = 3.6;
  }

  private pushFloatText(x: number, y: number, text: string, color: string, isCrit = false): void {
    if (this.state.floatingTexts.length > 36) this.state.floatingTexts.shift();
    this.state.floatingTexts.push({
      id: this.allocId(),
      x,
      y,
      text,
      color,
      life: 0.75,
      isCrit,
    });
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.state.floatingTexts[i];
      ft.y -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.state.floatingTexts.splice(i, 1);
    }
  }
}
