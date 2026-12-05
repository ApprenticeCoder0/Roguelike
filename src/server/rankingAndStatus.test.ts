import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

import { ServerStatusController } from './serverStatusPolicy.ts';
import {
  GlobalRankingManager,
  isEligibleRegisteredAccount,
  sanitizeDisplayName,
} from './rankingManager.ts';
import { CoopDungeonManager } from './coopManager.ts';

describe('ServerStatusController & Co-op Maintenance Guard', () => {
  it('defaults to operational unless SERVER_UPDATING=true and toggles cleanly', () => {
    const normal = new ServerStatusController(false);
    assert.equal(normal.isUpdating(), false);
    assert.equal(normal.isCoopBlocked(), false);

    const active = new ServerStatusController(true);
    assert.equal(active.isUpdating(), true);
    assert.equal(active.isCoopBlocked(), true);

    const updated = normal.setUpdating(true, 'Manutenção programada', 'admin@example.com');
    assert.equal(updated.updating, true);
    assert.equal(updated.message, 'Manutenção programada');
    assert.equal(updated.updatedBy, 'admin@example.com');
  });

  it('blocks Co-op room creation when server is updating and allows it when operational', async () => {
    const controller = new ServerStatusController(true);
    const server = http.createServer();
    const manager = new CoopDungeonManager({
      isServerUpdating: () => controller.isCoopBlocked(),
      getServerStatusMessage: () => controller.getStatus().message,
    });
    const wss = new WebSocketServer({ server, path: '/ws/coop' });
    wss.on('connection', (ws) => manager.handleConnection(ws));

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const port = (server.address() as { port: number }).port;
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/coop`);
    const msgs: Record<string, unknown>[] = [];
    ws.on('message', (d) => msgs.push(JSON.parse(d.toString())));
    await new Promise<void>((resolve) => ws.on('open', () => resolve()));

    try {
      for (let i = 0; i < 20 && !msgs.some((m) => m.type === 'welcome'); i++) {
        await new Promise((r) => setTimeout(r, 20));
      }

      ws.send(
        JSON.stringify({
          type: 'create_room',
          name: 'Tester',
          subjectId: 'human',
          archetypeId: 'wizard',
          regionId: 'buried_catacombs',
          difficulty: 'normal',
        })
      );

      for (let i = 0; i < 30 && !msgs.some((m) => m.type === 'error'); i++) {
        await new Promise((r) => setTimeout(r, 20));
      }
      assert.ok(msgs.some((m) => m.type === 'error'), 'Expected Co-op room creation block error while updating');

      // Flip off maintenance mode and verify room creation succeeds
      controller.setUpdating(false);
      ws.send(
        JSON.stringify({
          type: 'create_room',
          name: 'Tester',
          subjectId: 'wizard',
          archetypeId: 'wizard',
          regionId: 'buried_catacombs',
          difficulty: 'normal',
        })
      );

      for (let i = 0; i < 30 && !msgs.some((m) => m.type === 'lobby_state'); i++) {
        await new Promise((r) => setTimeout(r, 20));
      }
      assert.ok(msgs.some((m) => m.type === 'lobby_state'), 'Expected lobby_state once operational');
    } finally {
      ws.close();
      await new Promise<void>((resolve) => wss.close(() => server.close(() => resolve())));
    }
  });
});

describe('GlobalRankingManager — Registered Account Enforcement & Zero-PII Leaderboard', () => {
  it('strictly excludes anonymous and unverified accounts from ranking eligibility', () => {
    assert.equal(
      isEligibleRegisteredAccount({
        uid: 'anon1',
        email_verified: false,
        firebase: { sign_in_provider: 'anonymous' },
      }).eligible,
      false
    );
    assert.equal(
      isEligibleRegisteredAccount({
        uid: 'unver1',
        email_verified: false,
        firebase: { sign_in_provider: 'google.com' },
      }).eligible,
      false
    );
    assert.equal(
      isEligibleRegisteredAccount({
        uid: 'reg1',
        email_verified: true,
        firebase: { sign_in_provider: 'google.com' },
      }).eligible,
      true
    );
    assert.equal(sanitizeDisplayName('player.secret@gmail.com'), 'playersecret');
  });

  it('requires HMAC session, prevents replay & implausible exploits, aggregates stats, and leaks zero PII', () => {
    const manager = new GlobalRankingManager({
      storePath: null,
      hmacSecret: 'test-secret-key',
    });

    const p1Claims = {
      uid: 'uid_registered_1',
      email_verified: true,
      name: 'ArcanoAlpha@gmail.com',
      firebase: { sign_in_provider: 'google.com' },
    };
    const p2Claims = {
      uid: 'uid_registered_2',
      email_verified: true,
      name: 'PyroBeta',
      firebase: { sign_in_provider: 'google.com' },
    };
    const anonClaims = {
      uid: 'uid_guest',
      email_verified: false,
      firebase: { sign_in_provider: 'anonymous' },
    };

    const s1 = manager.createSignedSession(p1Claims.uid);
    const s2 = manager.createSignedSession(p2Claims.uid);

    // Anonymous rejected
    const anonRes = manager.submitMatch(anonClaims, {
      runId: s1.runId,
      sessionToken: s1.signature,
      issuedAt: s1.issuedAt,
      monstersSlain: 200,
      totalDamageDealt: 15000,
      bestWave: 5,
      durationSeconds: 120,
    });
    assert.equal(anonRes.ok, false);
    assert.equal(anonRes.statusCode, 403);

    // Tampered HMAC signature rejected
    const forgedRes = manager.submitMatch(p1Claims, {
      runId: s1.runId,
      sessionToken: 'deadbeef'.repeat(8),
      issuedAt: s1.issuedAt,
      monstersSlain: 200,
      totalDamageDealt: 15000,
      bestWave: 5,
      durationSeconds: 120,
    });
    assert.equal(forgedRes.ok, false);
    assert.equal(forgedRes.statusCode, 403);

    // Implausible >250k DPS exploit rejected
    const exploitRes = manager.submitMatch(p1Claims, {
      runId: s1.runId,
      sessionToken: s1.signature,
      issuedAt: s1.issuedAt,
      monstersSlain: 200,
      totalDamageDealt: 900_000_000,
      bestWave: 5,
      durationSeconds: 30,
    });
    assert.equal(exploitRes.ok, false);
    assert.equal(exploitRes.statusCode, 400);

    // Valid match 1 for player 1
    const ok1 = manager.submitMatch(p1Claims, {
      runId: s1.runId,
      sessionToken: s1.signature,
      issuedAt: s1.issuedAt,
      monstersSlain: 420,
      totalDamageDealt: 95_000,
      bestWave: 12,
      durationSeconds: 360,
    });
    assert.equal(ok1.ok, true);
    assert.equal(ok1.entry?.monstersSlain, 420);

    // Duplicate replay rejected (409)
    const replay = manager.submitMatch(p1Claims, {
      runId: s1.runId,
      sessionToken: s1.signature,
      issuedAt: s1.issuedAt,
      monstersSlain: 420,
      totalDamageDealt: 95_000,
      bestWave: 12,
      durationSeconds: 360,
    });
    assert.equal(replay.ok, false);
    assert.equal(replay.statusCode, 409);

    // Match 2 for player 1 accumulates totals
    const s1b = manager.createSignedSession(p1Claims.uid);
    const ok1b = manager.submitMatch(p1Claims, {
      runId: s1b.runId,
      sessionToken: s1b.signature,
      issuedAt: s1b.issuedAt,
      monstersSlain: 180,
      totalDamageDealt: 45_000,
      bestWave: 9,
      durationSeconds: 200,
    });
    assert.equal(ok1b.ok, true);
    assert.equal(ok1b.entry?.monstersSlain, 600);
    assert.equal(ok1b.entry?.totalDamageDealt, 140_000);
    assert.equal(ok1b.entry?.bestWave, 12);
    assert.equal(ok1b.entry?.matchesCount, 2);

    // Player 2 higher damage & wave, fewer kills
    const ok2 = manager.submitMatch(p2Claims, {
      runId: s2.runId,
      sessionToken: s2.signature,
      issuedAt: s2.issuedAt,
      monstersSlain: 350,
      totalDamageDealt: 320_000,
      bestWave: 24,
      durationSeconds: 500,
    });
    assert.equal(ok2.ok, true);

    const byKills = manager.getPublicLeaderboard(10, 'monstersSlain', p1Claims.uid);
    assert.equal(byKills.length, 2);
    assert.equal(byKills[0].monstersSlain, 600);
    assert.equal(byKills[0].isSelf, true);

    const byDamage = manager.getPublicLeaderboard(10, 'totalDamageDealt');
    assert.equal(byDamage[0].displayName, 'PyroBeta');

    const byWave = manager.getPublicLeaderboard(10, 'bestWave');
    assert.equal(byWave[0].bestWave, 24);

    // Ensure ZERO email or raw UID leaks in public leaderboard
    const serialized = JSON.stringify(byKills);
    assert.equal(serialized.includes('@'), false);
    assert.equal(serialized.includes('uid_registered_1'), false);
    assert.equal(serialized.includes('uid_registered_2'), false);
  });

  it('persists detailed FeaturedMatchSnapshot per category and serves zero-PII player profiles', () => {
    const manager = new GlobalRankingManager({
      storePath: null,
      hmacSecret: 'test-secret-key',
    });

    const pClaims = {
      uid: 'uid_dulahan_pro',
      email_verified: true,
      name: 'ShadowKnight@example.com',
      firebase: { sign_in_provider: 'google.com' },
    };

    const s1 = manager.createSignedSession(pClaims.uid);
    const res1 = manager.submitMatch(pClaims, {
      runId: s1.runId,
      sessionToken: s1.signature,
      issuedAt: s1.issuedAt,
      monstersSlain: 950,
      totalDamageDealt: 1_200_000,
      bestWave: 18,
      durationSeconds: 600,
      mode: 'infinite',
      matchDetails: {
        characterClass: 'dulahan',
        subject: 'vampire',
        bossesSlain: 4,
        highestHit: 8420,
        levelReached: 27,
        chestsOpened: 9,
        deathWavesSurvived: 1,
        activeSpells: [
          { id: 'phantom_blades', level: 7, infusions: ['split_fork'], totalDamageDealt: 650000 },
          { id: 'frost_nova', level: 5, totalDamageDealt: 320000 },
        ],
        fusedSpells: ['blade_tempest'],
        items: [
          { id: 'crimson_scythe', namePt: 'Foice Carmesim', level: 3, rarity: 'epic', kind: 'artifact' },
        ],
        activePassives: [{ id: 'intelligence', level: 4 }],
        activeSkill: { id: 'decapitation_omen', namePt: 'Sentença Decapitadora', cooldown: 10 },
      },
    });
    assert.equal(res1.ok, true);

    const tag = res1.entry!.tag;
    const profile = manager.getPublicPlayerDetails(tag, 'bestWave', pClaims.uid);
    assert.ok(profile, 'Profile should resolve by public tag');
    assert.equal(profile!.isSelf, true);
    assert.equal(profile!.featuredMatch?.characterClass, 'dulahan');
    assert.equal(profile!.featuredMatch?.subject, 'vampire');
    assert.equal(profile!.featuredMatch?.avgDps, 2000);
    assert.equal(profile!.featuredMatch?.highestHit, 8420);
    assert.equal(profile!.featuredMatch?.activeSpells.length, 2);
    assert.deepEqual(profile!.featuredMatch?.fusedSpells, ['blade_tempest']);
    assert.equal(profile!.featuredMatch?.items[0].namePt, 'Foice Carmesim');
    assert.equal(profile!.featuredMatch?.activeSkill?.id, 'decapitation_omen');

    // Ensure zero PII in serialized public profile
    const serialized = JSON.stringify(profile);
    assert.equal(serialized.includes('@'), false);
    assert.equal(serialized.includes('uid_dulahan_pro'), false);
  });
});

describe('UserProgressionManager — Server-Side Superior Race Validation', () => {
  it('enforces starter vs superior race unlocks monotonically without trusting forged client claims', async () => {
    const { UserProgressionManager } = await import('./progressionManager.ts');
    const prog = new UserProgressionManager({ storePath: null });
    const uid = 'uid_prog_tester';

    // Starter races always allowed, Superior Races locked initially (and for anonymous/null)
    assert.equal(prog.isRaceAllowedForUser(null, 'human'), true);
    assert.equal(prog.isRaceAllowedForUser(null, 'vampire'), false);
    assert.equal(prog.isRaceAllowedForUser(uid, 'scholar'), true);
    assert.equal(prog.isRaceAllowedForUser(uid, 'vampire'), false);
    assert.equal(prog.isRaceAllowedForUser(uid, 'void_wraith'), false);

    // Client attempts to inject invalid non-metric field; only sanitized metrics affect unlocks
    const step1 = prog.syncVerifiedMetrics(uid, {
      bestWave: 10,
      totalKills: 900,
      bossesSlain: 2,
    });
    assert.equal(step1.unlockedRaces.includes('vampire'), false);

    // Completing vampire threshold via verified match outcome unlocks vampire server-side
    const step2 = prog.recordMatchOutcome(uid, {
      waveReached: 12,
      monstersSlainAdd: 600,
      bossesSlainAdd: 1,
      durationSeconds: 320,
      fusionsForgedAdd: 1,
      chestsOpenedAdd: 4,
      deathWavesSurvivedAdd: 0,
    });
    assert.equal(step2.unlockedRaces.includes('vampire'), true);
    assert.ok(step2.newlyUnlocked.includes('vampire'));
    assert.equal(prog.isRaceAllowedForUser(uid, 'vampire'), true);
    assert.equal(prog.isRaceAllowedForUser(uid, 'void_wraith'), false);

    // Non-admin user cannot use locked classes (dulahan, god_of_guardians) until unlocked
    assert.equal(prog.isClassAllowedForUser(uid, 'wizard', false), true);
    assert.equal(prog.isClassAllowedForUser(uid, 'dulahan', false), false);
    assert.equal(prog.isClassAllowedForUser(uid, 'god_of_guardians', false), false);

    // Verified Admin account gets unrestricted individual access without unlocking non-admins
    const adminUid = 'uid_admin_tulio';
    const adminProg = prog.getUserProgression(adminUid, true);
    assert.equal(adminProg.isAdmin, true);
    assert.equal(adminProg.unlockedRaces.length, 22);
    assert.equal(adminProg.unlockedClasses.length, 29);
    assert.equal(prog.isRaceAllowedForUser(adminUid, 'void_wraith', true), true);
    assert.equal(prog.isRaceAllowedForUser(adminUid, 'eclipse_fiend', true), true);
    assert.equal(prog.isClassAllowedForUser(adminUid, 'dulahan', true), true);
    assert.equal(prog.isClassAllowedForUser(adminUid, 'void_emperor', true), true);
    assert.equal(prog.isClassAllowedForUser(adminUid, 'god_of_guardians', true), true);

    // Confirm regular user remains strictly locked after admin check
    assert.equal(prog.isRaceAllowedForUser(uid, 'void_wraith', false), false);
    assert.equal(prog.isClassAllowedForUser(uid, 'dulahan', false), false);
  });

  it('clamps implausible wave/survival claims, sanitizes polluted disk records, and never persists admin unlocks', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');
    const path = await import('node:path');
    const { UserProgressionManager, isPlausibleInfiniteWaveDuration } = await import('./progressionManager.ts');

    assert.equal(isPlausibleInfiniteWaveDuration(30, 89), false);
    assert.equal(isPlausibleInfiniteWaveDuration(30, 600), true);

    const tmpFile = path.join(os.tmpdir(), `prog-audit-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
    try {
      // Seed a polluted store file simulating old QA Sandbox / admin taint
      fs.writeFileSync(
        tmpFile,
        JSON.stringify([
          {
            uid: 'uid_former_admin',
            metrics: {
              bestWave: 30,
              totalKills: 897,
              bossesSlain: 2,
              bestSurvivalSeconds: 89,
              fusionsForged: 0,
              totalChests: 3,
              deathWavesSurvived: 0,
              dungeonClears: 0,
              achievementsUnlocked: 1,
            },
            unlockedRaces: ['human', 'vampire', 'void_wraith'],
            unlockedClasses: ['wizard', 'god_of_guardians', 'dulahan'],
            updatedAt: new Date().toISOString(),
          },
        ]),
        'utf8'
      );

      const prog = new UserProgressionManager({ storePath: tmpFile });

      // Without active admin flag, former admin loses god_of_guardians/dulahan/superior races AND corrupted bestWave is clamped
      const revokedView = prog.getUserProgression('uid_former_admin', false);
      assert.equal(revokedView.isAdmin, false);
      assert.ok(revokedView.metrics.bestWave < 10);
      assert.equal(revokedView.unlockedClasses.includes('god_of_guardians'), false);
      assert.equal(revokedView.unlockedClasses.includes('dulahan'), false);
      assert.equal(revokedView.unlockedRaces.includes('vampire'), false);
      assert.equal(revokedView.unlockedRaces.includes('void_wraith'), false);

      // Syncing while admin is active must NOT persist admin unlocks onto disk for non-admin future sessions
      prog.syncVerifiedMetrics('uid_former_admin', { bestWave: 30, bestSurvivalSeconds: 60 }, true);
      const afterAdminSyncNonAdmin = prog.getUserProgression('uid_former_admin', false);
      assert.ok(afterAdminSyncNonAdmin.metrics.bestWave < 10);
      assert.equal(afterAdminSyncNonAdmin.unlockedClasses.includes('god_of_guardians'), false);
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }

    // Ranking submission also rejects implausible bestWave vs durationSeconds
    const rankMgr = new GlobalRankingManager({ storePath: null, hmacSecret: 'audit-secret' });
    const claims = {
      uid: 'uid_plausibility',
      email_verified: true,
      name: 'Tester',
      firebase: { sign_in_provider: 'google.com' },
    };
    const sess = rankMgr.createSignedSession(claims.uid);
    const badWave = rankMgr.submitMatch(claims, {
      runId: sess.runId,
      sessionToken: sess.signature,
      issuedAt: sess.issuedAt,
      monstersSlain: 200,
      totalDamageDealt: 10000,
      bestWave: 30,
      durationSeconds: 60,
      mode: 'infinite',
    });
    assert.equal(badWave.ok, false);
    assert.equal(badWave.statusCode, 400);
  });
});



