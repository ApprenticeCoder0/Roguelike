import test from 'node:test';
import assert from 'node:assert/strict';
import { derivePublicTag } from '../server/rankingManager';
import { EMPTY_RACE_PROGRESS } from './raceProgression';
import {
  createEmptyAchievementsState,
  getAchievementBonusShards,
  mergeAchievementsStates,
} from './achievements';
import { createEmptyDungeonSave, mergeDungeonSaves } from './dungeon/save';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  computeProgressionEvaluation,
  derivePublicTagClient,
  evaluateClientAdminStatus,
  hasReservedDisplayName,
  mergeProgressionMetricsSafe,
  mergeRunOutcomeMetrics,
  parseUserAchievementsDoc,
  parseUserDungeonSaveDoc,
  sanitizeDisplayNameClient,
  sanitizeFeaturedRunPayload,
  sanitizeUserAchievementsPayload,
  sanitizeUserDungeonSavePayload,
  validateClientMatchPlausibility,
  validatePlayerDisplayNameInput,
} from './firestoreHelpers';

test('derivePublicTagClient matches server SHA-256 tag format #XXXX', async () => {
  const clientTag = await derivePublicTagClient('uid_test_123');
  const serverTag = derivePublicTag('uid_test_123');
  assert.equal(clientTag, serverTag);
  assert.match(clientTag, /^#[0-9A-F]{4}$/);
});

test('sanitizeDisplayNameClient strips PII email parts, reserved terms, and enforces bounds', () => {
  assert.equal(sanitizeDisplayNameClient('player@gmail.com'), 'player');
  assert.equal(sanitizeDisplayNameClient('a@b.com'), 'Sobrevivente');
  assert.equal(sanitizeDisplayNameClient(''), 'Sobrevivente');
  assert.equal(sanitizeDisplayNameClient('Arquimago Supremo!!'), 'Arquimago Supremo');
  assert.equal(sanitizeDisplayNameClient('Admin'), 'Sobrevivente');
  assert.equal(sanitizeDisplayNameClient('GM_Oficial'), 'Sobrevivente');
});

test('validatePlayerDisplayNameInput blocks @ emails, invalid chars, bounds, and reserved staff terms', () => {
  assert.equal(validatePlayerDisplayNameInput('fulano@gmail.com').ok, false);
  assert.equal(validatePlayerDisplayNameInput('A').ok, false);
  assert.equal(validatePlayerDisplayNameInput('NomeMuitoLongoQuePassaDezoito').ok, false);
  assert.equal(validatePlayerDisplayNameInput('Mago<script>').ok, false);

  assert.equal(hasReservedDisplayName('Admin'), true);
  assert.equal(hasReservedDisplayName('administrador_01'), true);
  assert.equal(hasReservedDisplayName('GM Silva'), true);
  assert.equal(hasReservedDisplayName('Suporte Oficial'), true);
  assert.equal(hasReservedDisplayName('Deus dos Guardiões'), true);
  assert.equal(validatePlayerDisplayNameInput('Admin_Tulio').ok, false);
  assert.equal(validatePlayerDisplayNameInput('Moderador1').ok, false);

  // Legitimate names containing partial substrings like 'adm' inside a larger word stay allowed
  const okNormal = validatePlayerDisplayNameInput('  Arquimago   Kael_7  ');
  assert.equal(okNormal.ok, true);
  assert.equal(okNormal.normalized, 'Arquimago Kael_7');

  const okAccent = validatePlayerDisplayNameInput('Feiticeiro Épico');
  assert.equal(okAccent.ok, true);
  assert.equal(okAccent.normalized, 'Feiticeiro Épico');
});

test('validateClientMatchPlausibility blocks speedhack/DPS exploits and allows fair runs', () => {
  const valid = validateClientMatchPlausibility({
    runId: 'run_valid_1',
    monstersSlain: 950,
    totalDamageDealt: 1_200_000,
    bestWave: 12,
    durationSeconds: 320,
    mode: 'infinite',
  });
  assert.equal(valid.ok, true);

  const speedhack = validateClientMatchPlausibility({
    runId: 'run_bad_1',
    monstersSlain: 200,
    totalDamageDealt: 50_000,
    bestWave: 25,
    durationSeconds: 30,
    mode: 'infinite',
  });
  assert.equal(speedhack.ok, false);

  const dpsExploit = validateClientMatchPlausibility({
    runId: 'run_bad_2',
    monstersSlain: 500,
    totalDamageDealt: 99_000_000,
    bestWave: 10,
    durationSeconds: 180,
    mode: 'infinite',
  });
  assert.equal(dpsExploit.ok, false);

  const deepWaveLegit = validateClientMatchPlausibility({
    runId: 'run_valid_deep_wave',
    monstersSlain: 18_500,
    totalDamageDealt: 420_000_000,
    bestWave: 32,
    durationSeconds: 600,
    mode: 'infinite',
  });
  assert.equal(deepWaveLegit.ok, true);
});

test('sanitizeFeaturedRunPayload enforces Firestore Rules array caps and strips @ PII', () => {
  const spells = Array.from({ length: 20 }, (_, i) => ({
    id: `spell_${i}`,
    level: i + 1,
    totalDamageDealt: 1000,
  }));
  const items = Array.from({ length: 30 }, (_, i) => ({
    id: `item_${i}`,
    namePt: `Relíquia@${i}`,
    level: 2,
    rarity: 'rare',
  }));
  const out = sanitizeFeaturedRunPayload('uid_1', 'bestWave', {
    runId: 'run_1',
    monstersSlain: 450,
    totalDamageDealt: 500_000,
    bestWave: 12,
    durationSeconds: 300,
    mode: 'infinite',
    matchDetails: {
      characterClass: 'dulahan',
      subject: 'human',
      activeSpells: spells,
      fusedSpells: Array.from({ length: 16 }, (_, i) => `fusion_${i}`),
      items,
      activePassives: Array.from({ length: 16 }, (_, i) => ({ id: `p_${i}`, level: 2 })),
      activeSkill: { id: 'decapitation_omen', namePt: 'Presságio', cooldown: 14 },
    },
  });
  assert.equal(out.activeSpells.length, 12);
  assert.equal(out.fusedSpells.length, 12);
  assert.equal(out.items.length, 24);
  assert.equal(out.activePassives.length, 12);
  assert.equal(out.items[0].namePt.includes('@'), false);
  assert.equal(out.characterClass, 'dulahan');
  assert.equal(out.activeSkill?.id, 'decapitation_omen');
});

test('mergeRunOutcomeMetrics accumulates kills/bosses monotonically and never grants admin class to non-admin', () => {
  const afterRun1 = mergeRunOutcomeMetrics(EMPTY_RACE_PROGRESS, {
    waveReached: 10,
    monstersSlainAdd: 700,
    bossesSlainAdd: 2,
    durationSeconds: 300,
    fusionsForgedAdd: 1,
    chestsOpenedAdd: 4,
    deathWavesSurvivedAdd: 0,
    dungeonClearsAdd: 0,
  });
  const afterRun2 = mergeRunOutcomeMetrics(afterRun1, {
    waveReached: 12,
    monstersSlainAdd: 800,
    bossesSlainAdd: 2,
    durationSeconds: 340,
    fusionsForgedAdd: 1,
    chestsOpenedAdd: 5,
    deathWavesSurvivedAdd: 0,
    dungeonClearsAdd: 1,
    achievementsUnlocked: 5,
  });
  assert.equal(afterRun2.bestWave, 12);
  assert.equal(afterRun2.totalKills, 1500);
  assert.equal(afterRun2.bossesSlain, 4);
  assert.equal(afterRun2.dungeonClears, 1);
  assert.equal(afterRun2.achievementsUnlocked, 5);

  const clampedImplausible = mergeProgressionMetricsSafe(afterRun2, {
    bestWave: 80,
    bestSurvivalSeconds: 60,
  });
  assert.equal(clampedImplausible.bestWave, 12);

  const evalNonAdmin = computeProgressionEvaluation(EMPTY_RACE_PROGRESS, afterRun2, false);
  assert.ok(evalNonAdmin.unlockedRaces.includes('vampire'));
  assert.equal(evalNonAdmin.unlockedClasses.includes('god_of_guardians'), false);
});

test('evaluateClientAdminStatus blocks unverified email spoofing and anonymous accounts', () => {
  assert.equal(
    evaluateClientAdminStatus({
      email: BOOTSTRAP_ADMIN_EMAIL,
      emailVerified: false,
      isAnonymous: false,
      hasAdminDoc: true,
    }).authorized,
    false
  );
  assert.equal(
    evaluateClientAdminStatus({
      email: BOOTSTRAP_ADMIN_EMAIL,
      emailVerified: true,
      isAnonymous: true,
      hasAdminDoc: true,
    }).authorized,
    false
  );
  assert.equal(
    evaluateClientAdminStatus({
      email: BOOTSTRAP_ADMIN_EMAIL,
      emailVerified: true,
      isAnonymous: false,
      hasAdminDoc: false,
    }).authorized,
    true
  );
  assert.equal(
    evaluateClientAdminStatus({
      email: 'random@example.com',
      emailVerified: true,
      isAnonymous: false,
      hasAdminDoc: false,
    }).authorized,
    false
  );
});

test('mergeAchievementsStates restores cloud achievements, starting shards, and backfills from progression metrics', () => {
  const localEmpty = createEmptyAchievementsState();
  const remote = {
    version: 1,
    metrics: {
      ...createEmptyAchievementsState().metrics,
      total_kills: 550,
      divine_chests_opened: 1,
      spirits_contracted: 4,
    },
    unlockedIds: ['slayer_100', 'slayer_500', 'divine_finder', 'spirit_binder', 'unknown_hacked_id'],
    unlockedAt: { slayer_100: 1000 },
  };

  // Also backfill bestWave=10 and bossesSlain=1 from legacy /progression/{uid}
  const merged = mergeAchievementsStates(localEmpty, remote, {
    bestWave: 10,
    bossesSlain: 1,
    totalKills: 600,
  });

  assert.equal(merged.metrics.total_kills, 600);
  assert.equal(merged.metrics.best_wave, 10);
  assert.ok(merged.unlockedIds.includes('slayer_100'));
  assert.ok(merged.unlockedIds.includes('slayer_500'));
  assert.ok(merged.unlockedIds.includes('divine_finder'));
  assert.ok(merged.unlockedIds.includes('spirit_binder'));
  assert.ok(merged.unlockedIds.includes('wave_10'));
  assert.ok(merged.unlockedIds.includes('first_boss'));
  assert.equal(merged.unlockedIds.includes('unknown_hacked_id'), false);
  assert.ok(getAchievementBonusShards(merged) >= 5 + 8 + 18 + 12 + 15 + 12);
});

test('sanitizeUserAchievementsPayload & sanitizeUserDungeonSavePayload enforce Firestore Rules schema and monotonic merge', () => {
  const achState = mergeAchievementsStates(
    {
      metrics: { ...createEmptyAchievementsState().metrics, total_kills: 999_999_999, best_wave: 1500 },
      unlockedIds: ['slayer_100', 'slayer_10000'],
    },
    null
  );
  const achPayload = sanitizeUserAchievementsPayload('uid_player_1', achState);
  assert.equal(achPayload.uid, 'uid_player_1');
  assert.equal(achPayload.version, 1);
  assert.equal(achPayload.metrics.total_kills, 100_000_000);
  assert.equal(achPayload.metrics.best_wave, 1000);
  assert.equal(Object.keys(achPayload.metrics).length, 13);

  const parsedAch = parseUserAchievementsDoc(achPayload as unknown as Record<string, unknown>);
  assert.ok(parsedAch);
  assert.ok(parsedAch.unlockedIds.includes('slayer_10000'));

  const localDungeon = {
    ...createEmptyDungeonSave(),
    expeditionsCompleted: 1,
    expeditionsAttempted: 2,
    regionsCleared: ['buried_catacombs' as const],
    discoveredRelics: ['relic_a'],
    bestSoloScore: 1500,
  };
  const remoteDungeon = {
    ...createEmptyDungeonSave(),
    expeditionsCompleted: 3,
    expeditionsAttempted: 5,
    regionsCleared: ['abyssal_forge' as const],
    discoveredRelics: ['relic_a', 'relic_b'],
    bossesDefeated: ['abyssal_forge'],
    bestSoloScore: 2200,
  };
  const mergedDungeon = mergeDungeonSaves(localDungeon, remoteDungeon);
  assert.equal(mergedDungeon.expeditionsCompleted, 3);
  assert.equal(mergedDungeon.expeditionsAttempted, 5);
  assert.equal(mergedDungeon.regionsCleared.length, 2);
  assert.equal(mergedDungeon.discoveredRelics.length, 2);
  assert.equal(mergedDungeon.bestSoloScore, 2200);

  const dungeonPayload = sanitizeUserDungeonSavePayload('uid_player_1', mergedDungeon);
  assert.equal(dungeonPayload.uid, 'uid_player_1');
  assert.equal(dungeonPayload.version, 1);
  const parsedDungeon = parseUserDungeonSaveDoc(dungeonPayload as unknown as Record<string, unknown>);
  assert.deepEqual(parsedDungeon?.regionsCleared.sort(), ['abyssal_forge', 'buried_catacombs']);
});

test('resolveDungeonClearsAdd awards clears exclusively for victorious dungeon runs', async () => {
  const { resolveDungeonClearsAdd } = await import('./firestoreHelpers');
  assert.equal(resolveDungeonClearsAdd('dungeon', true), 1);
  assert.equal(resolveDungeonClearsAdd('dungeon', false), 0);
  assert.equal(resolveDungeonClearsAdd('dungeon', undefined), 0);
  assert.equal(resolveDungeonClearsAdd('infinite', true), 0);
  assert.equal(resolveDungeonClearsAdd(undefined, undefined), 0);
});

test('UX selectedGameSpeed and FeaturedRunPayload gameSpeed sanitize strictly to 1 | 2 | 3', async () => {
  const { sanitizeGameSpeed, sanitizeUxSettings } = await import('./uxSettings');

  assert.equal(sanitizeGameSpeed(1), 1);
  assert.equal(sanitizeGameSpeed(2), 2);
  assert.equal(sanitizeGameSpeed(3), 3);
  assert.equal(sanitizeGameSpeed(99), 1);
  assert.equal(sanitizeGameSpeed('2'), 1);

  const ux = sanitizeUxSettings({ selectedGameSpeed: 3 });
  assert.equal(ux.selectedGameSpeed, 3);
  const uxBad = sanitizeUxSettings({ selectedGameSpeed: 5 as never });
  assert.equal(uxBad.selectedGameSpeed, 1);

  const featWithSpeed = sanitizeFeaturedRunPayload('uid_speed', 'latest', {
    runId: 'run_speed_3',
    monstersSlain: 300,
    totalDamageDealt: 120_000,
    bestWave: 8,
    durationSeconds: 180,
    mode: 'infinite',
    matchDetails: {
      characterClass: 'wizard',
      subject: 'human',
      gameSpeed: 3,
      activeSpells: [],
      fusedSpells: [],
      items: [],
      activePassives: [],
    },
  });
  assert.equal(featWithSpeed.gameSpeed, 3);

  const featInvalidSpeed = sanitizeFeaturedRunPayload('uid_speed_bad', 'latest', {
    runId: 'run_speed_bad',
    monstersSlain: 300,
    totalDamageDealt: 120_000,
    bestWave: 8,
    durationSeconds: 180,
    mode: 'infinite',
    matchDetails: {
      characterClass: 'wizard',
      subject: 'human',
      gameSpeed: 9 as never,
      activeSpells: [],
      fusedSpells: [],
      items: [],
      activePassives: [],
    },
  });
  assert.equal(featInvalidSpeed.gameSpeed, undefined);
});


