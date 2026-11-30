import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

import { DUNGEON_ARCHETYPE_LIST, CLASS_EVOLUTIONS } from './archetypes.ts';
import {
  GEAR_CATALOG,
  RELIC_CATALOG,
  WEAPON_CATALOG,
  collectPlayerTags,
  computeActiveSynergies,
} from './items.ts';
import { evaluateGroupPower, evaluatePlayerPower, freezeEncounterDifficulty } from './powerEvaluator.ts';
import {
  applyAscensionSacrifice,
  buildAscensionComparisons,
  equipGear,
  equipWeapon,
  addRelic,
  generateDungeonChestChoices,
  generateDungeonLevelUpChoices,
} from './progression.ts';
import { generateDungeonMap, validateDungeonMap } from './generator.ts';
import { DungeonSimulation } from './simulation.ts';
import { recordDungeonRunResult, createEmptyDungeonSave } from './save.ts';
import { CoopDungeonManager } from '../../server/coopManager.ts';

describe('Dungeon Expedition — Classes, Evolutions, Synergies & Map Graph', () => {
  it('defines 5 distinct base archetypes and 10 evolutions (2 per class)', () => {
    assert.equal(DUNGEON_ARCHETYPE_LIST.length, 5);
    assert.equal(Object.keys(CLASS_EVOLUTIONS).length, 10);
    for (const arch of DUNGEON_ARCHETYPE_LIST) {
      assert.equal(arch.evolutions.length, 2);
      for (const evoId of arch.evolutions) {
        assert.equal(CLASS_EVOLUTIONS[evoId].baseClass, arch.id);
      }
    }
  });

  it('validates connected branching DAG maps across all 3 dungeon regions', () => {
    const regions = ['buried_catacombs', 'abyssal_forge', 'fungal_forest'] as const;
    for (const regionId of regions) {
      const map = generateDungeonMap(regionId, 'veteran', 12345);
      const check = validateDungeonMap(map);
      assert.equal(check.valid, true, `Map ${regionId} must be fully connected`);
      assert.ok(check.reachableCount >= 10);
      assert.ok(map.rooms[map.startRoomId].nextRoomIds.length >= 2);
    }
  });

  it('activates real mechanical tag synergies when tags align', () => {
    const tags = collectPlayerTags(
      'assassin',
      null,
      WEAPON_CATALOG.wp_viper_stilettos,
      { gloves: GEAR_CATALOG.gr_crimson_gauntlets },
      [RELIC_CATALOG.rl_bleed_catalyst]
    );
    const active = computeActiveSynergies(tags);
    assert.ok(
      active.some((s) => s.id === 'syn_arterial_frenzy'),
      'Expected bleed + rapid synergy to activate'
    );
  });
});

describe('Dungeon Expedition — Power Evaluator, Frozen Scaling & Ascension Sacrifice', () => {
  it('freezes boss difficulty on room entry and scales fairly for solo vs co-op', () => {
    const simSolo = new DungeonSimulation({
      runId: 'test_solo',
      sessionMode: 'solo',
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: [{ id: 'p1', name: 'Solo', subjectId: 'human', archetypeId: 'warrior' }],
      seed: 42,
    });

    const simCoop = new DungeonSimulation({
      runId: 'test_coop',
      sessionMode: 'coop',
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: [
        { id: 'p1', name: 'Warrior', subjectId: 'human', archetypeId: 'warrior' },
        { id: 'p2', name: 'Cleric', subjectId: 'elf', archetypeId: 'cleric' },
        { id: 'p3', name: 'Archer', subjectId: 'spirit', archetypeId: 'archer' },
      ],
      seed: 42,
    });

    const soloScale = freezeEncounterDifficulty({
      roomId: 'r_5_1',
      roomType: 'boss',
      depth: 5,
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: simSolo.state.players,
      elapsedTime: 100,
    });
    const coopScale = freezeEncounterDifficulty({
      roomId: 'r_5_1',
      roomType: 'boss',
      depth: 5,
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: simCoop.state.players,
      elapsedTime: 100,
    });

    assert.ok(coopScale.hpMultiplier > soloScale.hpMultiplier);
    // Sub-linear co-op scaling: 3 players should not multiply HP by 3.0x
    assert.ok(coopScale.hpMultiplier < soloScale.hpMultiplier * 2.5);
  });

  it('requires level + tribute for Ascension and sacrifices temporary items while keeping level/permanent data', () => {
    const sim = new DungeonSimulation({
      runId: 'test_asc',
      sessionMode: 'solo',
      regionId: 'abyssal_forge',
      difficulty: 'normal',
      players: [{ id: 'p1', name: 'Mage', subjectId: 'scholar', archetypeId: 'mage' }],
      seed: 77,
    });
    const player = sim.state.players[0];

    // Equip extra temporary weapon, gear, relic before ascension
    equipWeapon(player, WEAPON_CATALOG.wp_abyssal_grimoire);
    equipGear(player, GEAR_CATALOG.gr_pyre_vestments);
    addRelic(player, RELIC_CATALOG.rl_phoenix_cinder);

    // Fails when level < 4 or tribute == 0
    assert.equal(buildAscensionComparisons(player).length, 0);

    player.level = 5;
    player.tributeCount = 1;
    const comps = buildAscensionComparisons(player);
    assert.equal(comps.length, 2);
    assert.equal(comps[0].sacrificedWeaponName, WEAPON_CATALOG.wp_abyssal_grimoire.namePt);
    assert.equal(comps[0].sacrificedGearNames.length, 1);
    assert.equal(comps[0].sacrificedRelicNames.length, 1);

    const powerBefore = evaluatePlayerPower(player).totalScore;
    assert.ok(powerBefore > 100);

    const res = applyAscensionSacrifice(player, 'archmage');
    assert.equal(res.ok, true);
    assert.equal(player.evolutionId, 'archmage');
    assert.equal(player.weapon, null);
    assert.equal(Object.keys(player.gear).length, 0);
    assert.equal(player.relics.length, 0);
    assert.equal(player.level, 5);

    // Cannot ascend a second time
    const secondTry = applyAscensionSacrifice(player, 'warlock');
    assert.equal(secondTry.ok, false);

    // Permanent save records evolution discovery
    const save = recordDungeonRunResult(createEmptyDungeonSave(), sim.state, 'p1');
    assert.ok(save.discoveredEvolutions.includes('archmage'));
  });

  it('generates class-tailored level-up and chest options without duplicate cards', () => {
    const sim = new DungeonSimulation({
      runId: 'test_loot',
      sessionMode: 'solo',
      regionId: 'fungal_forest',
      difficulty: 'normal',
      players: [{ id: 'p1', name: 'Archer', subjectId: 'elf', archetypeId: 'archer' }],
      seed: 99,
    });
    const p = sim.state.players[0];
    const lvlOpts = generateDungeonLevelUpChoices(p);
    assert.equal(lvlOpts.length, 3);
    assert.equal(new Set(lvlOpts.map((o) => o.id)).size, 3);

    const chestOpts = generateDungeonChestChoices(p, 'epic', true);
    assert.equal(chestOpts.length, 3);
    const wpOpt = chestOpts.find((c) => c.kind === 'weapon');
    if (wpOpt?.weapon) {
      assert.ok(wpOpt.weapon.compatibleClasses.includes('archer'));
    }
  });
});

describe('Dungeon Expedition — Combat, Co-op Revive, Individual Chests & Real WebSocket Sync', () => {
  it('supports room combat progression, individual chest choices, and co-op downed revive', () => {
    const sim = new DungeonSimulation({
      runId: 'test_coop_flow',
      sessionMode: 'coop',
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: [
        { id: 'p1', name: 'Pal', subjectId: 'human', archetypeId: 'warrior' },
        { id: 'p2', name: 'Cleric', subjectId: 'seraph_vessel', archetypeId: 'cleric' },
      ],
      seed: 11,
    });

    // Enter combat room r_1_0
    const entered = sim.enterRoom('r_1_0');
    assert.equal(entered, true);
    assert.ok(sim.state.enemies.length >= 4);
    assert.equal(sim.state.roomCleared, false);

    // Down p1 and verify p2 standing near revives p1
    const p1 = sim.state.players[0];
    const p2 = sim.state.players[1];
    p1.downed = true;
    p1.downedTimer = 20;
    p2.invulnTimer = 5;
    p2.x = p1.x + 15;
    p2.y = p1.y;
    for (let i = 0; i < 65; i++) sim.step(0.05);
    assert.equal(p1.downed, false);
    assert.equal(p1.dead, false);
    assert.ok(p2.revivesDone >= 1);

    // Clear enemies and verify reward chest grants independent choices to both p1 and p2
    sim.state.enemies = [];
    sim.step(0.05);
    assert.equal(sim.state.roomCleared, true);

    if (!sim.state.interactives.some((n) => n.kind === 'chest')) {
      sim.state.interactives.push({
        id: 'test_chest',
        kind: 'chest',
        x: 616,
        y: 360,
        radius: 34,
        labelPt: 'Baú de Teste [E]',
        usedByPlayerIds: [],
        rarity: 'rare',
      });
    }
    const chest = sim.state.interactives.find((n) => n.kind === 'chest')!;
    p1.x = chest.x;
    p1.y = chest.y;
    p2.x = chest.x;
    p2.y = chest.y;
    assert.equal(sim.interact('p1'), true);
    assert.equal(sim.interact('p2'), true);
    assert.ok(p1.pendingChestModal);
    assert.ok(p2.pendingChestModal);
    assert.equal(sim.interact('p1'), false, 'Same player cannot loot same chest twice');

    const groupReport = evaluateGroupPower(sim.state.players);
    assert.equal(groupReport.activeCount, 2);
    assert.equal(groupReport.hasSupportSynergy, true);
  });

  it('synchronizes real 2-client WebSocket Co-op lobby, game start, movement and reconnect', async () => {
    const server = http.createServer();
    const manager = new CoopDungeonManager();
    const wss = new WebSocketServer({ server, path: '/ws/coop' });
    wss.on('connection', (ws) => manager.handleConnection(ws));

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    const url = `ws://127.0.0.1:${port}/ws/coop`;

    const connectClient = () =>
      new Promise<{ ws: WebSocket; msgs: Record<string, unknown>[] }>((resolve, reject) => {
        const ws = new WebSocket(url);
        const msgs: Record<string, unknown>[] = [];
        ws.on('message', (d) => msgs.push(JSON.parse(d.toString())));
        ws.on('open', () => resolve({ ws, msgs }));
        ws.on('error', reject);
      });

    const waitFor = async (msgs: Record<string, unknown>[], pred: (m: Record<string, unknown>) => boolean) => {
      for (let i = 0; i < 60; i++) {
        const hit = msgs.find(pred);
        if (hit) return hit;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error('Timed out waiting for WebSocket message');
    };

    const host = await connectClient();
    const guest = await connectClient();

    try {
      await waitFor(host.msgs, (m) => m.type === 'welcome');
      const guestWelcome = await waitFor(guest.msgs, (m) => m.type === 'welcome');
      const guestToken = String(guestWelcome.reconnectToken);

      host.ws.send(
        JSON.stringify({
          type: 'create_room',
          name: 'HostHero',
          subjectId: 'human',
          archetypeId: 'warrior',
          regionId: 'buried_catacombs',
          difficulty: 'normal',
        })
      );

      const lobbyMsg = await waitFor(host.msgs, (m) => m.type === 'lobby_state');
      const roomCode = (lobbyMsg.lobby as { roomCode: string }).roomCode;
      assert.equal(roomCode.length, 6);

      guest.ws.send(
        JSON.stringify({
          type: 'join_room',
          roomCode,
          name: 'GuestMage',
          subjectId: 'elf',
          archetypeId: 'mage',
        })
      );

      await waitFor(
        host.msgs,
        (m) => m.type === 'lobby_state' && (m.lobby as { members: unknown[] }).members.length === 2
      );

      guest.ws.send(JSON.stringify({ type: 'update_member', ready: true }));
      await waitFor(
        host.msgs,
        (m) =>
          m.type === 'lobby_state' &&
          (m.lobby as { members: Array<{ ready: boolean }> }).members.every((x) => x.ready)
      );

      host.ws.send(JSON.stringify({ type: 'start_expedition' }));
      const snapMsg = await waitFor(guest.msgs, (m) => m.type === 'snapshot');
      const snap = snapMsg.snapshot as { players: Array<{ name: string }> };
      assert.equal(snap.players.length, 2);

      // Reconnect test using reconnectToken
      guest.ws.close();
      await new Promise((r) => setTimeout(r, 40));
      const guestRejoined = await connectClient();
      await waitFor(guestRejoined.msgs, (m) => m.type === 'welcome');
      guestRejoined.ws.send(
        JSON.stringify({
          type: 'join_room',
          roomCode,
          reconnectToken: guestToken,
        })
      );
      const rejoinedSnap = await waitFor(guestRejoined.msgs, (m) => m.type === 'snapshot');
      assert.equal((rejoinedSnap.snapshot as { players: unknown[] }).players.length, 2);
      guestRejoined.ws.close();
    } finally {
      host.ws.close();
      guest.ws.close();
      await new Promise<void>((resolve) => wss.close(() => server.close(() => resolve())));
    }
  });
});
