import { DungeonSimulation } from './simulation';
import { renderDungeonSnapshot } from './renderer';
import { DUNGEON_ARCHETYPES } from './archetypes';
import { sound } from '../audio';
import { GamepadManager, type GamepadSnapshot } from '../gamepad';
import { computeResponsiveCanvasMetrics } from '../responsiveLayout';
import {
  CAMERA_ZOOM_DEFAULT,
  sanitizeCameraZoom,
  type GraphicsQuality,
} from '../uxSettings';
import type {
  ClassEvolutionId,
  CoopLobbyRoomState,
  DungeonArchetypeId,
  DungeonDifficultyId,
  DungeonRegionId,
  DungeonRunSnapshot,
} from './types';
import type { GameSpeed, SubjectId } from '../types';

export interface CoopClientCallbacks {
  onWelcome?: (playerId: string, reconnectToken: string) => void;
  onLobbyUpdate?: (lobby: CoopLobbyRoomState | null) => void;
  onSnapshot?: (snapshot: DungeonRunSnapshot, localPlayerId: string) => void;
  onError?: (message: string) => void;
  onNotice?: (message: string, ok: boolean) => void;
  onServerStatus?: (updating: boolean, message: string) => void;
}

export class CoopSocketClient {
  private ws: WebSocket | null = null;
  public playerId: string = '';
  public reconnectToken: string = '';
  public lobby: CoopLobbyRoomState | null = null;
  public latestSnapshot: DungeonRunSnapshot | null = null;
  private callbacks: CoopClientCallbacks = {};

  constructor(callbacks: CoopClientCallbacks) {
    this.callbacks = callbacks;
  }

  public connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/coop`;
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => resolve();
      socket.onerror = () => reject(new Error('Falha ao conectar ao servidor Co-op.'));
      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          if (msg.type === 'welcome') {
            this.playerId = String(msg.playerId || '');
            this.reconnectToken = String(msg.reconnectToken || '');
            this.callbacks.onWelcome?.(this.playerId, this.reconnectToken);
          } else if (msg.type === 'lobby_state') {
            this.lobby = (msg.lobby as CoopLobbyRoomState) || null;
            this.callbacks.onLobbyUpdate?.(this.lobby);
          } else if (msg.type === 'snapshot') {
            const snap = msg.snapshot as DungeonRunSnapshot;
            this.latestSnapshot = snap;
            this.callbacks.onSnapshot?.(snap, this.playerId);
          } else if (msg.type === 'error') {
            this.callbacks.onError?.(String(msg.message || 'Erro de conexão.'));
          } else if (msg.type === 'notice') {
            this.callbacks.onNotice?.(String(msg.message || ''), Boolean(msg.ok));
          } else if (msg.type === 'server_status') {
            this.callbacks.onServerStatus?.(
              Boolean(msg.updating),
              String(msg.message || '')
            );
          }
        } catch {
          // ignore malformed frames
        }
      };
      socket.onclose = () => {
        this.ws = null;
      };
    });
  }

  public send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public createRoom(params: {
    name: string;
    subjectId: SubjectId;
    archetypeId: DungeonArchetypeId;
    regionId: DungeonRegionId;
    difficulty: DungeonDifficultyId;
  }): void {
    this.send({ type: 'create_room', ...params });
  }

  public joinRoom(params: {
    roomCode: string;
    name: string;
    subjectId: SubjectId;
    archetypeId: DungeonArchetypeId;
    reconnectToken?: string;
  }): void {
    this.send({ type: 'join_room', ...params });
  }

  public updateMember(params: {
    name?: string;
    subjectId?: SubjectId;
    archetypeId?: DungeonArchetypeId;
    ready?: boolean;
  }): void {
    this.send({ type: 'update_member', ...params });
  }

  public updateRoomConfig(regionId: DungeonRegionId, difficulty: DungeonDifficultyId): void {
    this.send({ type: 'update_room_config', regionId, difficulty });
  }

  public startExpedition(): void {
    this.send({ type: 'start_expedition' });
  }

  public leaveRoom(): void {
    this.send({ type: 'leave_room' });
    this.lobby = null;
    this.latestSnapshot = null;
    this.callbacks.onLobbyUpdate?.(null);
  }

  public destroy(): void {
    this.ws?.close();
    this.ws = null;
    this.lobby = null;
    this.latestSnapshot = null;
  }
}

/**
 * Canvas Runner bridging either Solo Simulation or Authoritative Co-op WebSocket snapshots.
 */
export class DungeonCanvasController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTime = 0;
  private hudTimer = 0;

  public soloSim: DungeonSimulation | null = null;
  public coopClient: CoopSocketClient | null = null;
  public localPlayerId = 'solo_player';
  public paused = false;
  private gameSpeed: GameSpeed = 1;
  private endedSoundPlayed = false;

  private keysDown = new Set<string>();
  private mouseX = 0;
  private mouseY = 0;
  private mouseDown = false;
  private padManager = new GamepadManager();
  private lastGamepadAimAngle = 0;
  private viewW = 1280;
  private viewH = 720;
  private canvasDpr = 1;
  private graphicsQuality: GraphicsQuality = 'high';
  private cameraZoom: number = CAMERA_ZOOM_DEFAULT;
  private resizeObserver: ResizeObserver | null = null;
  private touchMove = { active: false, vx: 0, vy: 0 };
  public onTogglePause?: () => void;
  private onSnapshotUpdate: (snapshot: DungeonRunSnapshot, localPlayerId: string) => void;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerUp: () => void;
  private boundBlur: () => void;
  private boundResize: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshotUpdate: (snapshot: DungeonRunSnapshot, localPlayerId: string) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.onSnapshotUpdate = onSnapshotUpdate;

    this.boundKeyDown = (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      this.keysDown.add(e.code);
      if (this.paused) return;
      if (e.code === 'Space' || e.code === 'KeyQ') {
        e.preventDefault();
        this.triggerSkill();
      } else if (e.code === 'KeyE' || e.code === 'KeyF') {
        e.preventDefault();
        this.interact();
      } else if (e.code === 'Digit1') {
        this.useConsumable(0);
      } else if (e.code === 'Digit2') {
        this.useConsumable(1);
      }
    };

    this.boundKeyUp = (e) => {
      this.keysDown.delete(e.code);
    };

    this.boundPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
    };

    this.boundPointerDown = (e) => {
      if (e.button === 0) {
        this.mouseDown = true;
        this.boundPointerMove(e);
      }
    };

    this.boundPointerUp = () => {
      this.mouseDown = false;
    };

    this.boundBlur = () => {
      this.keysDown.clear();
      this.mouseDown = false;
      this.touchMove.active = false;
      this.touchMove.vx = 0;
      this.touchMove.vy = 0;
    };

    this.boundResize = () => {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : null;
      const rawW =
        (rect && rect.width > 16 ? rect.width : 0) ||
        window.visualViewport?.width ||
        window.innerWidth ||
        1280;
      const rawH =
        (rect && rect.height > 16 ? rect.height : 0) ||
        window.visualViewport?.height ||
        window.innerHeight ||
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
    };

    this.boundResize();
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    this.canvas.addEventListener('pointermove', this.boundPointerMove);
    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('orientationchange', this.boundResize);
    document.addEventListener('fullscreenchange', this.boundResize);
    window.visualViewport?.addEventListener('resize', this.boundResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.boundResize());
      this.resizeObserver.observe(this.canvas.parentElement || this.canvas);
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    if (this.graphicsQuality === quality) return;
    this.graphicsQuality = quality;
    this.boundResize();
  }

  public setCameraZoom(zoom: number): void {
    this.cameraZoom = sanitizeCameraZoom(zoom, CAMERA_ZOOM_DEFAULT);
  }

  public setGamepadTuning(deadzone: number, stickSensitivity: number): void {
    this.padManager.setTuning(deadzone, stickSensitivity);
  }

  public setExternalTouchMove(active: boolean, vx: number, vy: number): void {
    this.touchMove.active = active;
    this.touchMove.vx = Number.isFinite(vx) ? vx : 0;
    this.touchMove.vy = Number.isFinite(vy) ? vy : 0;
  }

  public getGameSpeed(): GameSpeed {
    if (this.coopClient) return 1;
    return this.soloSim?.state.gameSpeed ?? this.gameSpeed;
  }

  public setGameSpeed(speed: GameSpeed): void {
    // Speed is strictly pre-match / locked once a Solo run or Co-op session is active.
    if (this.coopClient) {
      this.gameSpeed = 1;
      return;
    }
    if (this.soloSim && this.soloSim.state.status === 'playing') {
      return;
    }
    this.gameSpeed = speed === 2 || speed === 3 ? speed : 1;
  }

  public startSolo(params: {
    subjectId: SubjectId;
    archetypeId: DungeonArchetypeId;
    regionId: DungeonRegionId;
    difficulty: DungeonDifficultyId;
    playerName?: string;
    gameSpeed?: GameSpeed;
  }): void {
    const requestedSpeed: GameSpeed =
      params.gameSpeed === 2 || params.gameSpeed === 3 ? params.gameSpeed : this.gameSpeed;
    this.gameSpeed = requestedSpeed;
    this.coopClient = null;
    this.localPlayerId = 'solo_player';
    this.paused = false;
    this.endedSoundPlayed = false;
    this.boundResize();
    sound.startAmbient(params.regionId);
    this.soloSim = new DungeonSimulation({
      runId: `solo_${Date.now()}`,
      sessionMode: 'solo',
      regionId: params.regionId,
      difficulty: params.difficulty,
      gameSpeed: requestedSpeed,
      players: [
        {
          id: 'solo_player',
          name:
            params.playerName?.trim() ||
            DUNGEON_ARCHETYPES[params.archetypeId]?.namePt ||
            'Arcanista',
          subjectId: params.subjectId,
          archetypeId: params.archetypeId,
        },
      ],
    });
    this.onSnapshotUpdate(this.soloSim.state, this.localPlayerId);
    this.startLoop();
  }

  public attachCoop(client: CoopSocketClient): void {
    this.gameSpeed = 1;
    this.soloSim = null;
    this.coopClient = client;
    this.localPlayerId = client.playerId;
    this.paused = false;
    this.endedSoundPlayed = false;
    this.boundResize();
    this.startLoop();
  }

  private startLoop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.lastTime = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.tick(dt);
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  private readInput(pad?: GamepadSnapshot): {
    moveX: number;
    moveY: number;
    aimAngle: number;
    attack: boolean;
  } {
    let mx = 0;
    let my = 0;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) mx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) mx += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) my -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) my += 1;

    if (this.touchMove.active) {
      mx = this.touchMove.vx;
      my = this.touchMove.vy;
    }

    if (pad?.connected && pad.isMoving) {
      mx = pad.moveX;
      my = pad.moveY;
    }

    const w = this.viewW || 1280;
    const h = this.viewH || 720;
    let aimAngle = Math.atan2(this.mouseY - h / 2, this.mouseX - w / 2);
    if (this.touchMove.active && (mx !== 0 || my !== 0)) {
      aimAngle = Math.atan2(my, mx);
      this.lastGamepadAimAngle = aimAngle;
    }
    if (pad?.connected) {
      if (Math.hypot(pad.rx, pad.ry) > 0.2) {
        aimAngle = Math.atan2(pad.ry, pad.rx);
        this.lastGamepadAimAngle = aimAngle;
      } else if (pad.isMoving && !this.mouseDown) {
        aimAngle = Math.atan2(pad.moveY, pad.moveX);
        this.lastGamepadAimAngle = aimAngle;
      } else if (!this.mouseDown && this.lastGamepadAimAngle !== 0) {
        aimAngle = this.lastGamepadAimAngle;
      }
    }

    const attack =
      this.mouseDown ||
      this.keysDown.has('KeyJ') ||
      Boolean(pad?.connected && pad.buttonX) ||
      mx !== 0 ||
      my !== 0;
    return { moveX: mx, moveY: my, aimAngle, attack };
  }

  private tick(dt: number): void {
    const pad = this.padManager.poll(dt);
    let activeSnap: DungeonRunSnapshot | null =
      this.soloSim?.state || this.coopClient?.latestSnapshot || null;
    const localP = activeSnap
      ? activeSnap.players.find((p) => p.id === this.localPlayerId) || activeSnap.players[0]
      : null;
    const hasOpenModal = Boolean(
      !activeSnap ||
        activeSnap.status !== 'playing' ||
        (localP &&
          (localP.pendingLevelUps.length > 0 ||
            localP.pendingChestModal ||
            (localP.pendingAscensionModal && localP.pendingAscensionModal.length > 0) ||
            localP.pendingRoomModal))
    );

    if (pad.connected) {
      if (pad.pressedPause && !hasOpenModal) {
        this.onTogglePause?.();
      } else if (!this.paused && !hasOpenModal) {
        if (pad.pressedSkill) this.triggerSkill();
        if (pad.pressedConfirm) this.interact();
        if (pad.pressedL1) this.useConsumable(0);
        if (pad.pressedR1) this.useConsumable(1);
      }
    }

    const input = this.readInput(pad);

    if (this.soloSim) {
      if (!this.paused) {
        this.soloSim.setPlayerInput(this.localPlayerId, input);
        const speed = this.soloSim.state.gameSpeed || 1;
        const STEP_MAX = 0.025;
        let remaining = dt * speed;
        while (remaining > 1e-6 && this.soloSim.state.status === 'playing') {
          const p =
            this.soloSim.state.players.find((pl) => pl.id === this.localPlayerId) ||
            this.soloSim.state.players[0];
          const modalBlocking = Boolean(
            p &&
              (p.pendingLevelUps.length > 0 ||
                p.pendingChestModal ||
                (p.pendingAscensionModal && p.pendingAscensionModal.length > 0) ||
                p.pendingRoomModal)
          );
          if (modalBlocking) break;
          const stepDt = Math.min(STEP_MAX, remaining);
          this.soloSim.step(stepDt);
          remaining -= stepDt;
        }
      }
      activeSnap = this.soloSim.state;
      this.hudTimer += dt;
      if (this.hudTimer >= 0.08) {
        this.hudTimer = 0;
        this.onSnapshotUpdate({ ...activeSnap }, this.localPlayerId);
      }
    } else if (this.coopClient) {
      this.hudTimer += dt;
      if (this.hudTimer >= 0.05) {
        this.hudTimer = 0;
        this.coopClient.send({ type: 'input', ...input });
      }
      activeSnap = this.coopClient.latestSnapshot;
    }

    if (activeSnap) {
      if (activeSnap.status === 'playing') {
        sound.setAmbientBiome(activeSnap.regionId);
        if (!this.paused && (input.moveX !== 0 || input.moveY !== 0)) {
          sound.playFootstep();
        }
      } else if (!this.endedSoundPlayed) {
        this.endedSoundPlayed = true;
        sound.stopAmbient();
        if (activeSnap.status === 'victory') {
          sound.playVictory();
        } else {
          sound.playGameOver();
        }
      }
      this.ctx.setTransform(this.canvasDpr, 0, 0, this.canvasDpr, 0, 0);
      renderDungeonSnapshot(
        this.ctx,
        this.viewW,
        this.viewH,
        activeSnap,
        this.localPlayerId,
        this.cameraZoom
      );
    }
  }

  public triggerSkill(): void {
    if (this.soloSim) {
      this.soloSim.triggerActiveSkill(this.localPlayerId);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
    } else {
      this.coopClient?.send({ type: 'skill' });
    }
  }

  public interact(): void {
    if (this.soloSim) {
      this.soloSim.interact(this.localPlayerId);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
    } else {
      this.coopClient?.send({ type: 'interact' });
    }
  }

  public useConsumable(index: number): void {
    if (this.soloSim) {
      this.soloSim.useConsumable(this.localPlayerId, index);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
    } else {
      this.coopClient?.send({ type: 'consumable', index });
    }
  }

  public chooseLevelUp(optionId: string): void {
    if (this.soloSim) {
      this.soloSim.chooseLevelUpOption(this.localPlayerId, optionId);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
    } else {
      this.coopClient?.send({ type: 'choose_levelup', optionId });
    }
  }

  public chooseChest(optionId: string): void {
    if (this.soloSim) {
      this.soloSim.chooseChestOption(this.localPlayerId, optionId);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
    } else {
      this.coopClient?.send({ type: 'choose_chest', optionId });
    }
  }

  public confirmAscension(evolutionId: ClassEvolutionId): void {
    if (this.soloSim) {
      this.soloSim.confirmAscension(this.localPlayerId, evolutionId);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
    } else {
      this.coopClient?.send({ type: 'confirm_ascension', evolutionId });
    }
  }

  public performRoomAction(
    action:
      | 'forge_weapon'
      | 'buy_potion'
      | 'buy_relic'
      | 'event_tribute'
      | 'event_blessing'
      | 'rest_heal'
  ): { ok: boolean; messagePt: string } | null {
    if (this.soloSim) {
      const res = this.soloSim.performRoomAction(this.localPlayerId, action);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
      return res;
    }
    this.coopClient?.send({ type: 'room_action', action });
    return null;
  }

  public dismissModal(modal: 'ascension' | 'room'): void {
    if (this.soloSim) {
      this.soloSim.dismissModal(this.localPlayerId, modal);
      this.onSnapshotUpdate({ ...this.soloSim.state }, this.localPlayerId);
    } else {
      this.coopClient?.send({ type: 'dismiss_modal', modal });
    }
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    this.canvas.removeEventListener('pointermove', this.boundPointerMove);
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('orientationchange', this.boundResize);
    document.removeEventListener('fullscreenchange', this.boundResize);
    window.visualViewport?.removeEventListener('resize', this.boundResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.keysDown.clear();
    this.mouseDown = false;
    sound.stopNatureOnly();
  }
}
