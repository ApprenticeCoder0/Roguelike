import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import { DungeonSimulation } from '../game/dungeon/simulation.ts';
import type {
  ClassEvolutionId,
  CoopLobbyMember,
  CoopLobbyRoomState,
  DungeonArchetypeId,
  DungeonDifficultyId,
  DungeonRegionId,
} from '../game/dungeon/types.ts';
import { DUNGEON_ARCHETYPES } from '../game/dungeon/archetypes.ts';
import type { SubjectId } from '../game/types.ts';

interface ConnectedClient {
  socket: WebSocket;
  playerId: string;
  reconnectToken: string;
  roomCode: string | null;
}

interface CoopRoomInstance {
  roomCode: string;
  hostId: string;
  regionId: DungeonRegionId;
  difficulty: DungeonDifficultyId;
  started: boolean;
  members: Map<string, CoopLobbyMember & { reconnectToken: string }>;
  simulation: DungeonSimulation | null;
  tickTimer: NodeJS.Timeout | null;
  snapshotTimer: NodeJS.Timeout | null;
}

const VALID_REGIONS: Set<DungeonRegionId> = new Set([
  'buried_catacombs',
  'abyssal_forge',
  'fungal_forest',
]);
const VALID_DIFFICULTIES: Set<DungeonDifficultyId> = new Set([
  'normal',
  'veteran',
  'nightmare',
  'abyssal',
]);
const VALID_ARCHETYPES: Set<DungeonArchetypeId> = new Set(
  Object.keys(DUNGEON_ARCHETYPES) as DungeonArchetypeId[]
);

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Aventureiro';
  const cleaned = raw.replace(/[^\p{L}\p{N}_\- ]/gu, '').trim().slice(0, 18);
  return cleaned.length > 0 ? cleaned : 'Aventureiro';
}

export class CoopDungeonManager {
  private rooms = new Map<string, CoopRoomInstance>();
  private clients = new Map<WebSocket, ConnectedClient>();
  private isServerUpdating: () => boolean;
  private getServerStatusMessage: () => string;

  constructor(options?: {
    isServerUpdating?: () => boolean;
    getServerStatusMessage?: () => string;
  }) {
    this.isServerUpdating = options?.isServerUpdating || (() => false);
    this.getServerStatusMessage =
      options?.getServerStatusMessage ||
      (() => 'Servidor em Atualização: novas partidas Co-op estão temporariamente bloqueadas.');
  }

  public broadcastServerStatus(updating: boolean, message: string): void {
    const text = JSON.stringify({ type: 'server_status', updating, message });
    for (const [socket] of this.clients.entries()) {
      if (socket.readyState === 1) {
        socket.send(text);
      }
    }
  }

  public handleConnection(ws: WebSocket): void {
    const client: ConnectedClient = {
      socket: ws,
      playerId: `p_${crypto.randomBytes(6).toString('hex')}`,
      reconnectToken: crypto.randomBytes(16).toString('hex'),
      roomCode: null,
    };
    this.clients.set(ws, client);

    this.send(ws, {
      type: 'welcome',
      playerId: client.playerId,
      reconnectToken: client.reconnectToken,
    });

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg && typeof msg === 'object') {
          this.handleMessage(client, msg as Record<string, unknown>);
        }
      } catch {
        this.send(ws, { type: 'error', message: 'Mensagem inválida.' });
      }
    });

    ws.on('close', () => {
      this.handleDisconnect(client);
    });
  }

  private handleMessage(client: ConnectedClient, msg: Record<string, unknown>): void {
    const type = typeof msg.type === 'string' ? msg.type : '';

    if (type === 'create_room') {
      if (this.isServerUpdating()) {
        this.send(client.socket, {
          type: 'error',
          message: this.getServerStatusMessage(),
        });
        return;
      }
      this.leaveCurrentRoom(client);
      let code = generateRoomCode();
      while (this.rooms.has(code)) code = generateRoomCode();

      const archetypeId: DungeonArchetypeId = VALID_ARCHETYPES.has(msg.archetypeId as DungeonArchetypeId)
        ? (msg.archetypeId as DungeonArchetypeId)
        : 'wizard';
      const subjectId = typeof msg.subjectId === 'string' ? (msg.subjectId as SubjectId) : 'human';
      const regionId: DungeonRegionId = VALID_REGIONS.has(msg.regionId as DungeonRegionId)
        ? (msg.regionId as DungeonRegionId)
        : 'buried_catacombs';
      const difficulty: DungeonDifficultyId = VALID_DIFFICULTIES.has(msg.difficulty as DungeonDifficultyId)
        ? (msg.difficulty as DungeonDifficultyId)
        : 'normal';

      const room: CoopRoomInstance = {
        roomCode: code,
        hostId: client.playerId,
        regionId,
        difficulty,
        started: false,
        members: new Map(),
        simulation: null,
        tickTimer: null,
        snapshotTimer: null,
      };
      room.members.set(client.playerId, {
        playerId: client.playerId,
        reconnectToken: client.reconnectToken,
        name: sanitizeName(msg.name),
        isHost: true,
        ready: true,
        connected: true,
        subjectId,
        archetypeId,
      });
      this.rooms.set(code, room);
      client.roomCode = code;
      this.broadcastLobby(room);
      return;
    }

    if (type === 'join_room') {
      const code = typeof msg.roomCode === 'string' ? msg.roomCode.trim().toUpperCase() : '';
      const room = this.rooms.get(code);
      if (!room) {
        this.send(client.socket, { type: 'error', message: `Sala ${code} não encontrada.` });
        return;
      }

      // Check reconnect token first
      const reqReconnect = typeof msg.reconnectToken === 'string' ? msg.reconnectToken : '';
      if (reqReconnect) {
        for (const [memberId, member] of room.members.entries()) {
          if (member.reconnectToken === reqReconnect) {
            client.playerId = memberId;
            client.reconnectToken = member.reconnectToken;
            client.roomCode = code;
            member.connected = true;
            room.simulation?.setPlayerConnected(memberId, true);
            this.send(client.socket, {
              type: 'welcome',
              playerId: client.playerId,
              reconnectToken: client.reconnectToken,
            });
            this.broadcastLobby(room);
            if (room.simulation) {
              this.send(client.socket, { type: 'snapshot', snapshot: room.simulation.state });
            }
            return;
          }
        }
      }

      if (room.started) {
        this.send(client.socket, { type: 'error', message: 'Esta expedição já começou.' });
        return;
      }
      if (room.members.size >= 4) {
        this.send(client.socket, { type: 'error', message: 'Sala cheia (máximo 4 jogadores).' });
        return;
      }

      this.leaveCurrentRoom(client);
      const archetypeId: DungeonArchetypeId = VALID_ARCHETYPES.has(msg.archetypeId as DungeonArchetypeId)
        ? (msg.archetypeId as DungeonArchetypeId)
        : 'pyromancer';
      const subjectId = typeof msg.subjectId === 'string' ? (msg.subjectId as SubjectId) : 'human';

      room.members.set(client.playerId, {
        playerId: client.playerId,
        reconnectToken: client.reconnectToken,
        name: sanitizeName(msg.name),
        isHost: false,
        ready: false,
        connected: true,
        subjectId,
        archetypeId,
      });
      client.roomCode = code;
      this.broadcastLobby(room);
      return;
    }

    const room = client.roomCode ? this.rooms.get(client.roomCode) : undefined;
    if (!room) return;
    const member = room.members.get(client.playerId);
    if (!member) return;

    if (type === 'update_member' && !room.started) {
      if (VALID_ARCHETYPES.has(msg.archetypeId as DungeonArchetypeId)) {
        member.archetypeId = msg.archetypeId as DungeonArchetypeId;
      }
      if (typeof msg.subjectId === 'string') {
        member.subjectId = msg.subjectId as SubjectId;
      }
      if (typeof msg.ready === 'boolean') {
        member.ready = msg.ready;
      }
      if (typeof msg.name === 'string') {
        member.name = sanitizeName(msg.name);
      }
      this.broadcastLobby(room);
      return;
    }

    if (type === 'update_room_config' && !room.started && room.hostId === client.playerId) {
      if (VALID_REGIONS.has(msg.regionId as DungeonRegionId)) {
        room.regionId = msg.regionId as DungeonRegionId;
      }
      if (VALID_DIFFICULTIES.has(msg.difficulty as DungeonDifficultyId)) {
        room.difficulty = msg.difficulty as DungeonDifficultyId;
      }
      this.broadcastLobby(room);
      return;
    }

    if (type === 'start_expedition' && !room.started && room.hostId === client.playerId) {
      if (this.isServerUpdating()) {
        this.send(client.socket, {
          type: 'error',
          message: this.getServerStatusMessage(),
        });
        return;
      }
      const membersList = Array.from(room.members.values());
      if (membersList.length < 1) return;
      const allReady = membersList.every((m) => m.ready || m.isHost);
      if (!allReady) {
        this.send(client.socket, { type: 'error', message: 'Todos os jogadores devem estar prontos.' });
        return;
      }
      this.startRoomSimulation(room);
      return;
    }

    if (type === 'leave_room') {
      this.leaveCurrentRoom(client);
      return;
    }

    // Active expedition commands
    const sim = room.simulation;
    if (!sim) return;

    if (type === 'input') {
      const moveX = Number(msg.moveX) || 0;
      const moveY = Number(msg.moveY) || 0;
      const aimAngle = Number(msg.aimAngle) || 0;
      const attack = Boolean(msg.attack);
      sim.setPlayerInput(client.playerId, {
        moveX: Math.max(-1, Math.min(1, moveX)),
        moveY: Math.max(-1, Math.min(1, moveY)),
        aimAngle: Number.isFinite(aimAngle) ? aimAngle : 0,
        attack,
      });
    } else if (type === 'skill') {
      sim.triggerActiveSkill(client.playerId);
    } else if (type === 'interact') {
      sim.interact(client.playerId);
      this.broadcastSnapshot(room);
    } else if (type === 'consumable') {
      sim.useConsumable(client.playerId, Number(msg.index) || 0);
      this.broadcastSnapshot(room);
    } else if (type === 'choose_levelup' && typeof msg.optionId === 'string') {
      sim.chooseLevelUpOption(client.playerId, msg.optionId);
      this.broadcastSnapshot(room);
    } else if (type === 'choose_chest' && typeof msg.optionId === 'string') {
      sim.chooseChestOption(client.playerId, msg.optionId);
      this.broadcastSnapshot(room);
    } else if (type === 'confirm_ascension' && typeof msg.evolutionId === 'string') {
      const res = sim.confirmAscension(client.playerId, msg.evolutionId as ClassEvolutionId);
      if (!res.ok) {
        this.send(client.socket, { type: 'error', message: res.reasonPt || 'Falha na Ascensão.' });
      }
      this.broadcastSnapshot(room);
    } else if (type === 'room_action' && typeof msg.action === 'string') {
      const res = sim.performRoomAction(
        client.playerId,
        msg.action as
          | 'forge_weapon'
          | 'buy_potion'
          | 'buy_relic'
          | 'event_tribute'
          | 'event_blessing'
          | 'rest_heal'
      );
      this.send(client.socket, { type: 'notice', ok: res.ok, message: res.messagePt });
      this.broadcastSnapshot(room);
    } else if (type === 'dismiss_modal' && (msg.modal === 'ascension' || msg.modal === 'room')) {
      sim.dismissModal(client.playerId, msg.modal);
      this.broadcastSnapshot(room);
    }
  }

  private startRoomSimulation(room: CoopRoomInstance): void {
    room.started = true;
    const players = Array.from(room.members.values()).map((m) => ({
      id: m.playerId,
      name: m.name,
      subjectId: m.subjectId,
      archetypeId: m.archetypeId,
    }));

    room.simulation = new DungeonSimulation({
      runId: `coop_${room.roomCode}_${Date.now()}`,
      sessionMode: 'coop',
      regionId: room.regionId,
      difficulty: room.difficulty,
      players,
    });

    this.broadcastLobby(room);
    this.broadcastSnapshot(room);

    room.tickTimer = setInterval(() => {
      if (!room.simulation) return;
      room.simulation.step(1 / 30);
      if (room.simulation.state.status !== 'playing') {
        this.broadcastSnapshot(room);
        this.stopRoomTimers(room);
      }
    }, 33);

    room.snapshotTimer = setInterval(() => {
      if (room.simulation) {
        this.broadcastSnapshot(room);
      }
    }, 50);
  }

  private stopRoomTimers(room: CoopRoomInstance): void {
    if (room.tickTimer) {
      clearInterval(room.tickTimer);
      room.tickTimer = null;
    }
    if (room.snapshotTimer) {
      clearInterval(room.snapshotTimer);
      room.snapshotTimer = null;
    }
  }

  private handleDisconnect(client: ConnectedClient): void {
    this.clients.delete(client.socket);
    const room = client.roomCode ? this.rooms.get(client.roomCode) : undefined;
    if (!room) return;

    const member = room.members.get(client.playerId);
    if (member) {
      if (!room.started) {
        room.members.delete(client.playerId);
      } else {
        member.connected = false;
        room.simulation?.setPlayerConnected(client.playerId, false);
      }
    }

    const anyConnected = Array.from(room.members.values()).some((m) => m.connected);
    if (!anyConnected) {
      this.stopRoomTimers(room);
      this.rooms.delete(room.roomCode);
      return;
    }

    if (room.hostId === client.playerId) {
      const nextHost = Array.from(room.members.values()).find((m) => m.connected);
      if (nextHost) {
        room.hostId = nextHost.playerId;
        nextHost.isHost = true;
      }
    }
    this.broadcastLobby(room);
  }

  private leaveCurrentRoom(client: ConnectedClient): void {
    if (!client.roomCode) return;
    const prevCode = client.roomCode;
    client.roomCode = null;
    const room = this.rooms.get(prevCode);
    if (!room) return;
    room.members.delete(client.playerId);
    if (room.members.size === 0) {
      this.stopRoomTimers(room);
      this.rooms.delete(prevCode);
      return;
    }
    if (room.hostId === client.playerId) {
      const nextHost = Array.from(room.members.values())[0];
      if (nextHost) {
        room.hostId = nextHost.playerId;
        nextHost.isHost = true;
      }
    }
    this.broadcastLobby(room);
  }

  private broadcastLobby(room: CoopRoomInstance): void {
    const payload: CoopLobbyRoomState = {
      roomCode: room.roomCode,
      hostId: room.hostId,
      regionId: room.regionId,
      difficulty: room.difficulty,
      started: room.started,
      members: Array.from(room.members.values()).map(({ reconnectToken: _tok, ...rest }) => rest),
    };
    this.broadcastToRoom(room, { type: 'lobby_state', lobby: payload });
  }

  private broadcastSnapshot(room: CoopRoomInstance): void {
    if (!room.simulation) return;
    this.broadcastToRoom(room, { type: 'snapshot', snapshot: room.simulation.state });
  }

  private broadcastToRoom(room: CoopRoomInstance, payload: unknown): void {
    const text = JSON.stringify(payload);
    for (const [socket, client] of this.clients.entries()) {
      if (client.roomCode === room.roomCode && socket.readyState === 1) {
        socket.send(text);
      }
    }
  }

  private send(ws: WebSocket, payload: unknown): void {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  }
}
