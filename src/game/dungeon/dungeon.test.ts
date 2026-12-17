import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

import {
  DUNGEON_ARCHETYPE_LIST,
  DUNGEON_ARCHETYPES,
  CLASS_EVOLUTIONS,
} from './archetypes.ts';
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
import { CLASSES } from '../subjects.ts';

describe('Dungeon Expedition — 28 Real Classes, 56 Evolutions, Synergies & Map Graph', () => {
  it('exclusively uses the 28 public CLASSES (excluding god_of_guardians) with 2 evolutions per class', () => {
    const publicClassIds = Object.keys(CLASSES).filter((id) => id !== 'god_of_guardians');
    assert.equal(DUNGEON_ARCHETYPE_LIST.length, 28);
    assert.equal(DUNGEON_ARCHETYPE_LIST.length, publicClassIds.length);
    assert.equal(Object.keys(CLASS_EVOLUTIONS).length, 56);
    assert.equal('god_of_guardians' in DUNGEON_ARCHETYPES, false);

    for (const removedId of ['warrior', 'mage', 'archer', 'assassin', 'cleric']) {
      assert.equal(removedId in DUNGEON_ARCHETYPES, false, `Legacy class ${removedId} must not exist`);
    }

    for (const arch of DUNGEON_ARCHETYPE_LIST) {
      assert.equal(arch.evolutions.length, 2);
      const starterWeapon = WEAPON_CATALOG[arch.starterWeaponId];
      assert.ok(starterWeapon, `Valid starter weapon for ${arch.id}`);
      assert.ok(
        starterWeapon.compatibleClasses.includes(arch.id),
        `Starter weapon ${arch.starterWeaponId} must list ${arch.id} in compatibleClasses`
      );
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

  it('activates real mechanical tag synergies when tags align for real classes', () => {
    const tags = collectPlayerTags(
      'riftwalker',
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

describe('Dungeon Expedition — Power Evaluator, Equipment/Co-op Scaling & Ascension Sacrifice', () => {
  it('freezes boss difficulty on room entry and scales with party count and accumulated gear power', () => {
    const simSolo = new DungeonSimulation({
      runId: 'test_solo',
      sessionMode: 'solo',
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: [{ id: 'p1', name: 'Solo', subjectId: 'human', archetypeId: 'wizard' }],
      seed: 42,
    });

    const simCoop = new DungeonSimulation({
      runId: 'test_coop',
      sessionMode: 'coop',
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: [
        { id: 'p1', name: 'Demigod', subjectId: 'human', archetypeId: 'demigod' },
        { id: 'p2', name: 'Bishop', subjectId: 'elf', archetypeId: 'bishop' },
        { id: 'p3', name: 'Artificer', subjectId: 'spirit', archetypeId: 'artificer' },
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
    const coopScaleBase = freezeEncounterDifficulty({
      roomId: 'r_5_1',
      roomType: 'boss',
      depth: 5,
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: simCoop.state.players,
      elapsedTime: 100,
    });

    // Equip high-tier gear & relics on party and verify difficulty reacts to accumulated gear power
    equipWeapon(simCoop.state.players[0], WEAPON_CATALOG.wp_abyssal_grimoire);
    addRelic(simCoop.state.players[0], RELIC_CATALOG.rl_phoenix_cinder);
    equipGear(simCoop.state.players[1], GEAR_CATALOG.gr_pyre_vestments);

    const coopScaleGeared = freezeEncounterDifficulty({
      roomId: 'r_5_1',
      roomType: 'boss',
      depth: 5,
      regionId: 'buried_catacombs',
      difficulty: 'normal',
      players: simCoop.state.players,
      elapsedTime: 100,
    });

    assert.ok(coopScaleBase.hpMultiplier > soloScale.hpMultiplier);
    assert.ok(coopScaleBase.hpMultiplier < soloScale.hpMultiplier * 2.5);
    assert.ok(coopScaleGeared.hpMultiplier > coopScaleBase.hpMultiplier);
  });

  it('requires level + tribute for Ascension and sacrifices temporary items while keeping level/permanent data', () => {
    const sim = new DungeonSimulation({
      runId: 'test_asc',
      sessionMode: 'solo',
      regionId: 'abyssal_forge',
      difficulty: 'normal',
      players: [{ id: 'p1', name: 'Pyro', subjectId: 'scholar', archetypeId: 'pyromancer' }],
      seed: 77,
    });
    const player = sim.state.players[0];

    equipWeapon(player, WEAPON_CATALOG.wp_abyssal_grimoire);
    equipGear(player, GEAR_CATALOG.gr_pyre_vestments);
    addRelic(player, RELIC_CATALOG.rl_phoenix_cinder);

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

    const chosenEvo = DUNGEON_ARCHETYPES.pyromancer.evolutions[0];
    const otherEvo = DUNGEON_ARCHETYPES.pyromancer.evolutions[1];
    const res = applyAscensionSacrifice(player, chosenEvo);
    assert.equal(res.ok, true);
    assert.equal(player.evolutionId, chosenEvo);
    assert.equal(player.weapon, null);
    assert.equal(Object.keys(player.gear).length, 0);
    assert.equal(player.relics.length, 0);
    assert.equal(player.level, 5);

    const secondTry = applyAscensionSacrifice(player, otherEvo);
    assert.equal(secondTry.ok, false);

    const save = recordDungeonRunResult(createEmptyDungeonSave(), sim.state, 'p1');
    assert.ok(save.discoveredEvolutions.includes(chosenEvo));
  });

  it('generates class-tailored level-up and chest options without duplicate cards', () => {
    const sim = new DungeonSimulation({
      runId: 'test_loot',
      sessionMode: 'solo',
      regionId: 'fungal_forest',
      difficulty: 'normal',
      players: [{ id: 'p1', name: 'Sky', subjectId: 'elf', archetypeId: 'sky' }],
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
      assert.ok(wpOpt.weapon.compatibleClasses.includes('sky'));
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
        { id: 'p1', name: 'Demigod', subjectId: 'human', archetypeId: 'demigod' },
        { id: 'p2', name: 'Bishop', subjectId: 'seraph_vessel', archetypeId: 'bishop' },
      ],
      seed: 11,
    });

    const entered = sim.enterRoom('r_1_0');
    assert.equal(entered, true);
    assert.ok(sim.state.enemies.length >= 4);
    assert.equal(sim.state.roomCleared, false);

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
          name: 'HostWizard',
          subjectId: 'human',
          archetypeId: 'wizard',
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
          name: 'GuestLich',
          subjectId: 'elf',
          archetypeId: 'lich',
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

describe('Dungeon Expedition — Exclusive Sprites, Bestiary Pool Integration & Simulation Velocity', () => {
  it('assigns valid spriteKeys including all 6 exclusive Dungeon sprites and mixed bestiary archetypes', async () => {
    const { DUNGEON_ENEMIES, FACTION_POOLS } = await import('./bestiary.ts');

    const allTemplates = Object.values(DUNGEON_ENEMIES);
    assert.ok(allTemplates.length >= 25);
    for (const tpl of allTemplates) {
      assert.ok(tpl.spriteKey && tpl.spriteKey.length > 0, `Template ${tpl.id} must define spriteKey`);
    }

    const assignedKeys = new Set(allTemplates.map((t) => t.spriteKey));
    for (const exclusive of [
      'ossuary_sentinel',
      'malakor_buried_king',
      'slag_automaton',
      'vulkar_forge_architect',
      'mycelial_stalker',
      'sporath_mycelia_mother',
    ]) {
      assert.ok(assignedKeys.has(exclusive), `Missing exclusive Dungeon spriteKey ${exclusive}`);
    }

    // Verify FACTION_POOLS reference valid DUNGEON_ENEMIES templates across all 3 regions
    for (const regionId of ['buried_catacombs', 'abyssal_forge', 'fungal_forest'] as const) {
      const pool = FACTION_POOLS[regionId];
      assert.ok(DUNGEON_ENEMIES[pool.boss], `Valid boss template for ${regionId}`);
      assert.ok(DUNGEON_ENEMIES[pool.miniboss], `Valid miniboss template for ${regionId}`);
      assert.ok(pool.standard.length >= 7, `Rich standard encounter variety for ${regionId}`);
      for (const tid of pool.standard) {
        assert.ok(DUNGEON_ENEMIES[tid], `Missing template ${tid} in ${regionId}`);
      }
    }
  });

  it('spawns enemies with spriteKey, tracks vx/vy movement, and provides Portuguese class names for every archetype', () => {
    for (const arch of DUNGEON_ARCHETYPE_LIST) {
      assert.ok(arch.namePt && arch.namePt.trim().length > 0);
      assert.notEqual(arch.namePt, 'Viajante');
      assert.notEqual(arch.namePt, 'Herói');
    }

    const sim = new DungeonSimulation({
      runId: 'test_sprites_vel',
      sessionMode: 'solo',
      regionId: 'abyssal_forge',
      difficulty: 'normal',
      players: [
        {
          id: 'p1',
          name: DUNGEON_ARCHETYPES.chronomancer.namePt,
          subjectId: 'human',
          archetypeId: 'chronomancer',
        },
      ],
      seed: 105,
    });

    assert.equal(sim.state.players[0].name, DUNGEON_ARCHETYPES.chronomancer.namePt);
    assert.equal(sim.enterRoom('r_1_0'), true);
    assert.ok(sim.state.enemies.length >= 4);
    assert.ok(sim.state.enemies.every((e) => typeof e.spriteKey === 'string' && e.spriteKey.length > 0));

    sim.step(0.1);
    sim.step(0.1);
    assert.ok(
      sim.state.enemies.some((e) => Math.abs(e.vx) > 0 || Math.abs(e.vy) > 0),
      'At least one moving enemy should update vx/vy for sprite orientation'
    );
  });

  it('supports locked 1x/2x/3x speed in Solo while forcing 1x in Co-op, adds Boss Phase 2 shield, and restrains rest_heal', async () => {
    const { createScaledDungeonEnemy } = await import('./bestiary.ts');
    const solo3x = new DungeonSimulation({
      runId: 'test_solo_3x',
      sessionMode: 'solo',
      regionId: 'buried_catacombs',
      difficulty: 'veteran',
      gameSpeed: 3,
      players: [{ id: 'p1', name: 'Mago', subjectId: 'human', archetypeId: 'wizard' }],
      seed: 77,
    });
    assert.equal(solo3x.state.gameSpeed, 3);

    const coopAttempt3x = new DungeonSimulation({
      runId: 'test_coop_locked_1x',
      sessionMode: 'coop',
      regionId: 'buried_catacombs',
      difficulty: 'nightmare',
      gameSpeed: 3,
      players: [
        { id: 'p1', name: 'Host', subjectId: 'human', archetypeId: 'wizard' },
        { id: 'p2', name: 'Guest', subjectId: 'elf', archetypeId: 'bishop' },
      ],
      seed: 78,
    });
    assert.equal(coopAttempt3x.state.gameSpeed, 1);

    // Restrained rest_heal restores 45% maxHp rather than full 100%
    const p1 = solo3x.state.players[0];
    p1.stats.hp = 10;
    solo3x.state.interactives.push({
      id: 'rest_test',
      kind: 'rest_shrine',
      x: p1.x,
      y: p1.y,
      radius: 40,
      labelPt: 'Fogueira',
      usedByPlayerIds: [],
    });
    const healRes = solo3x.performRoomAction('p1', 'rest_heal');
    assert.equal(healRes.ok, true);
    const expectedHp = Math.min(p1.stats.maxHp, 10 + Math.round(p1.stats.maxHp * 0.45));
    assert.equal(p1.stats.hp, expectedHp);

    // Boss Phase 2 transition grants +20% maxHp shield barrier and 1.85s action cooldown
    solo3x.state.roomCleared = false;
    const bossStub = createScaledDungeonEnemy(9991, 'cat_boss_malakor', 500, 360, solo3x.state.scaleSnapshot);
    bossStub.maxHp = 1000;
    bossStub.hp = 450;
    bossStub.shieldHp = 0;
    bossStub.actionCooldown = 0;
    solo3x.state.enemies.push(bossStub);
    solo3x.step(0.05);
    const boss = solo3x.state.enemies.find((e) => e.id === 9991)!;
    assert.equal(boss.phase, 2);
    assert.equal(boss.shieldHp, 200);
    assert.equal(boss.actionCooldown, 1.85);
  });
});


