import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { INFINITE_ARENA_LIST } from '../../../src/game/arenas.ts';
import {
  CONSUMABLE_DEFS,
  COSMETIC_PALETTES,
  OFFICIAL_CONSUMABLE_IDS,
  buildActiveCosmeticLoadout,
  resolveCosmeticPalette,
} from '../../../src/game/cosmetics.ts';
import {
  ALLOWED_ARENA_IDS,
  MAP_MILESTONE_DEFS,
  MAX_SHARDS_PER_RUN,
  SHARD_ELIXIR_BONUS_PCT,
  applyShardElixirBonus,
  computeMatchRewardAndValidation,
  computeSeasonRankReward,
  computeWeeklyRankReward,
  derivePublicTag,
  findMapMilestoneById,
  getIsoWeekKey,
  getPreviousIsoWeekKey,
  getPreviousSeasonInfo,
  getSeasonInfo,
  sanitizeIdempotencyKey,
  sanitizePublicDisplayName,
} from './economyRules.ts';
import { verifyFirebaseIdToken } from './firebaseJwt.ts';

function generateSelfSignedTestRsa() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return { publicKey, privateKey };
}

function signTestJwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  privateKeyPem: string
): string {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${h}.${p}`);
  signer.end();
  const sig = signer.sign(privateKeyPem).toString('base64url');
  return `${h}.${p}.${sig}`;
}

test('Firebase RS256 ID token verifier accepts valid token and rejects forged, expired, wrong-project, and anonymous tokens', async () => {
  const { publicKey, privateKey } = generateSelfSignedTestRsa();
  const certs = { 'test-kid-1': publicKey };
  const nowSec = Math.floor(Date.UTC(2026, 11, 18, 12, 0, 0) / 1000);
  const projectId = 'elemental-wording-7kpm1';

  const validToken = signTestJwt(
    { alg: 'RS256', kid: 'test-kid-1', typ: 'JWT' },
    {
      iss: `https://securetoken.google.com/${projectId}`,
      aud: projectId,
      sub: 'user-uid-12345',
      iat: nowSec - 10,
      exp: nowSec + 3600,
      auth_time: nowSec - 10,
      email: 'player@example.com',
      email_verified: true,
      name: 'Arcane Mage',
      firebase: { sign_in_provider: 'google.com' },
    },
    privateKey
  );

  const ok = await verifyFirebaseIdToken(validToken, {
    projectId,
    nowMs: nowSec * 1000,
    requireRegisteredAccount: true,
    getCerts: async () => certs,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.identity.uid, 'user-uid-12345');
    assert.equal(ok.identity.emailVerified, true);
    assert.equal(ok.identity.isAnonymous, false);
  }

  // Wrong alg (none)
  const algNone = `${Buffer.from('{"alg":"none","kid":"test-kid-1"}').toString('base64url')}.${Buffer.from(
    JSON.stringify({ iss: `https://securetoken.google.com/${projectId}`, aud: projectId, sub: 'x', iat: nowSec, exp: nowSec + 60 })
  ).toString('base64url')}.fake`;
  const badAlg = await verifyFirebaseIdToken(algNone, {
    projectId,
    nowMs: nowSec * 1000,
    getCerts: async () => certs,
  });
  assert.equal(badAlg.ok, false);
  if (!badAlg.ok) assert.equal(badAlg.status, 401);

  // Tampered payload
  const parts = validToken.split('.');
  const forgedPayload = Buffer.from(
    JSON.stringify({
      iss: `https://securetoken.google.com/${projectId}`,
      aud: projectId,
      sub: 'admin-uid-999',
      iat: nowSec - 10,
      exp: nowSec + 3600,
    })
  ).toString('base64url');
  const tampered = await verifyFirebaseIdToken(`${parts[0]}.${forgedPayload}.${parts[2]}`, {
    projectId,
    nowMs: nowSec * 1000,
    getCerts: async () => certs,
  });
  assert.equal(tampered.ok, false);

  // Expired token
  const expiredToken = signTestJwt(
    { alg: 'RS256', kid: 'test-kid-1' },
    {
      iss: `https://securetoken.google.com/${projectId}`,
      aud: projectId,
      sub: 'user-uid-12345',
      iat: nowSec - 7200,
      exp: nowSec - 300,
    },
    privateKey
  );
  const expired = await verifyFirebaseIdToken(expiredToken, {
    projectId,
    nowMs: nowSec * 1000,
    getCerts: async () => certs,
  });
  assert.equal(expired.ok, false);

  // Wrong project / audience
  const wrongAudToken = signTestJwt(
    { alg: 'RS256', kid: 'test-kid-1' },
    {
      iss: 'https://securetoken.google.com/other-project',
      aud: 'other-project',
      sub: 'user-uid-12345',
      iat: nowSec - 10,
      exp: nowSec + 3600,
    },
    privateKey
  );
  const wrongAud = await verifyFirebaseIdToken(wrongAudToken, {
    projectId,
    nowMs: nowSec * 1000,
    getCerts: async () => certs,
  });
  assert.equal(wrongAud.ok, false);

  // Anonymous account rejected on registered-only routes
  const anonToken = signTestJwt(
    { alg: 'RS256', kid: 'test-kid-1' },
    {
      iss: `https://securetoken.google.com/${projectId}`,
      aud: projectId,
      sub: 'anon-123',
      iat: nowSec - 10,
      exp: nowSec + 3600,
      firebase: { sign_in_provider: 'anonymous' },
    },
    privateKey
  );
  const anonRejected = await verifyFirebaseIdToken(anonToken, {
    projectId,
    nowMs: nowSec * 1000,
    requireRegisteredAccount: true,
    getCerts: async () => certs,
  });
  assert.equal(anonRejected.ok, false);
  if (!anonRejected.ok) assert.equal(anonRejected.status, 403);
});

test('Economy rules match all game arenas, compute 28-day seasons/weeks, and enforce reward plausibility', () => {
  const gameArenaIds = INFINITE_ARENA_LIST.map((a) => a.id).sort();
  assert.deepEqual([...ALLOWED_ARENA_IDS].sort(), gameArenaIds);

  assert.equal(getIsoWeekKey(new Date('2026-12-18T12:00:00Z')), '2026-W51');
  const s1 = getSeasonInfo(Date.UTC(2026, 11, 18, 0, 0, 0));
  assert.equal(s1.seasonId, 'season-1');
  const s2 = getSeasonInfo(Date.UTC(2026, 11, 30, 0, 0, 0));
  assert.equal(s2.seasonId, 'season-2');

  // Valid run reward scales higher on harder arena
  const basalt = computeMatchRewardAndValidation({
    matchId: 'run-test-0001',
    arenaId: 'basalt_ruins',
    subjectId: 'human',
    classId: 'wizard',
    waveReached: 10,
    kills: 450,
    bossesDefeated: 2,
    durationSeconds: 300,
    damageDealt: 150000,
    victory: false,
    displayName: 'Mago<script>',
  });
  const throne = computeMatchRewardAndValidation({
    matchId: 'run-test-0002',
    arenaId: 'abyssal_throne',
    subjectId: 'human',
    classId: 'wizard',
    waveReached: 10,
    kills: 450,
    bossesDefeated: 2,
    durationSeconds: 300,
    damageDealt: 150000,
    victory: false,
  });
  assert.equal(basalt.ok, true);
  assert.equal(throne.ok, true);
  if (basalt.ok && throne.ok) {
    assert.ok(throne.data.shardsAwarded > basalt.data.shardsAwarded);
    assert.ok(!basalt.data.displayName.includes('<'));
  }

  // Legitimate high-wave horde run (e.g. Wave 63 / 78.8K kills) is accepted
  const lateGame = computeMatchRewardAndValidation({
    matchId: 'run-late-0001',
    arenaId: 'basalt_ruins',
    subjectId: 'human',
    classId: 'wizard',
    waveReached: 63,
    kills: 78798,
    bossesDefeated: 12,
    durationSeconds: 2800,
    damageDealt: 715050000,
    victory: false,
  });
  assert.equal(lateGame.ok, true);
  if (lateGame.ok) {
    assert.ok(lateGame.data.shardsAwarded > 0);
  }

  // Reject impossible forged wave for short duration
  const forged = computeMatchRewardAndValidation({
    matchId: 'run-forged-0001',
    arenaId: 'abyssal_throne',
    subjectId: 'human',
    classId: 'wizard',
    waveReached: 100,
    kills: 50000,
    bossesDefeated: 20,
    durationSeconds: 30,
    damageDealt: 999999999,
    victory: true,
  });
  assert.equal(forged.ok, false);

  // Too short run rejected
  const tooShort = computeMatchRewardAndValidation({
    matchId: 'run-short-0001',
    arenaId: 'basalt_ruins',
    subjectId: 'human',
    classId: 'wizard',
    waveReached: 1,
    kills: 5,
    bossesDefeated: 0,
    durationSeconds: 5,
    damageDealt: 100,
    victory: false,
  });
  assert.equal(tooShort.ok, false);

  // Idempotency key & tag sanitizers
  assert.equal(sanitizeIdempotencyKey('abc'), null);
  assert.equal(sanitizeIdempotencyKey('valid-key_12345'), 'valid-key_12345');
  assert.equal(sanitizeIdempotencyKey('bad key with spaces!'), null);
  assert.equal(sanitizePublicDisplayName('  <b>Hero</b>  '), 'bHero/b');
  assert.match(derivePublicTag('uid-abc'), /^#[0-9A-F]{6}$/);
});

test('Official cosmetics palettes, 6 consumables, loadout builder, and shard elixir bonus behave accurately', () => {
  // Shard elixir bonus math & hard cap
  assert.equal(SHARD_ELIXIR_BONUS_PCT, 35);
  assert.equal(applyShardElixirBonus(100, 0), 100);
  assert.equal(applyShardElixirBonus(100, 35), 135);
  assert.equal(applyShardElixirBonus(MAX_SHARDS_PER_RUN, 35), MAX_SHARDS_PER_RUN);
  assert.equal(applyShardElixirBonus(-50, 35), 0);

  // All 6 official consumables exist with valid labels & accent colors
  assert.equal(OFFICIAL_CONSUMABLE_IDS.length, 6);
  for (const id of OFFICIAL_CONSUMABLE_IDS) {
    const def = CONSUMABLE_DEFS[id];
    assert.ok(def && def.namePt.length > 0 && def.shortEffectPt.length > 0);
    assert.match(def.accentColor, /^#[0-9a-fA-F]{6}$/);
  }

  // Every visual palette resolves cleanly
  const paletteKeys = Object.keys(COSMETIC_PALETTES);
  assert.equal(paletteKeys.length, 36);
  for (const key of paletteKeys) {
    const resolved = resolveCosmeticPalette(key);
    assert.ok(resolved);
    assert.match(resolved.primary, /^#[0-9a-fA-F]{6}$/);
    assert.match(resolved.secondary, /^#[0-9a-fA-F]{6}$/);
    assert.match(resolved.glow, /^#[0-9a-fA-F]{6}$/);
  }

  // Loadout maps every equipped category and skips unequipped items
  const loadout = buildActiveCosmeticLoadout([
    { itemId: 'aura_lunar_mist', category: 'aura', equipped: true, namePt: 'Aura Névoa Lunar', accentColor: '#7dd3fc', visualKey: 'aura_lunar' },
    { itemId: 'aura_ember_sigil', category: 'aura', equipped: false, namePt: 'Aura Selo de Brasa', accentColor: '#f97316', visualKey: 'aura_ember' },
    { itemId: 'class_void_emissary', category: 'class_skin', equipped: true, namePt: 'Veste Emissário', accentColor: '#a855f7', visualKey: 'class_void' },
    { itemId: 'spell_azure_frost', category: 'spell_theme', equipped: true, namePt: 'Magias: Gelo Astral', accentColor: '#7dd3fc', visualKey: 'spell_frost' },
    { itemId: 'fusion_abyssal_nova', category: 'fusion_theme', equipped: true, namePt: 'Fusões: Nova do Abismo', accentColor: '#f43f5e', visualKey: 'fusion_abyssal' },
    { itemId: 'trail_starlight', category: 'trail', equipped: true, namePt: 'Rastro Poeira Estelar', accentColor: '#fde047', visualKey: 'trail_starlight' },
    { itemId: 'spawn_solar_ascension', category: 'spawn_fx', equipped: true, namePt: 'Surgimento: Ascensão Solar', accentColor: '#fde047', visualKey: 'spawn_solar' },
    { itemId: 'death_eclipse_nova', category: 'death_fx', equipped: true, namePt: 'Morte: Nova do Eclipse', accentColor: '#c084fc', visualKey: 'death_eclipse' },
    { itemId: 'levelup_astral_storm', category: 'levelup_fx', equipped: true, namePt: 'Nível: Tempestade Astral', accentColor: '#38bdf8', visualKey: 'levelup_astral' },
    { itemId: 'crit_eclipse_gold', category: 'crit_fx', equipped: true, namePt: 'Crítico: Selo do Eclipse', accentColor: '#facc15', visualKey: 'crit_eclipse' },
    { itemId: 'frame_obsidian_gold', category: 'frame', equipped: true, namePt: 'Moldura Obsidiana', accentColor: '#f3d078', visualKey: 'frame_obsidian' },
    { itemId: 'title_eclipse_hunter', category: 'title', equipped: true, namePt: 'Título: Caçador do Eclipse', accentColor: '#fde047', visualKey: 'title_hunter' },
    { itemId: 'portal_blood_moon', category: 'portal', equipped: true, namePt: 'Portal Lua de Sangue', accentColor: '#f43f5e', visualKey: 'portal_blood' },
  ]);
  assert.equal(loadout.aura?.visualKey, 'aura_lunar');
  assert.equal(loadout.classSkin?.visualKey, 'class_void');
  assert.equal(loadout.spellTheme?.visualKey, 'spell_frost');
  assert.equal(loadout.fusionTheme?.visualKey, 'fusion_abyssal');
  assert.equal(loadout.trail?.visualKey, 'trail_starlight');
  assert.equal(loadout.spawnFx?.visualKey, 'spawn_solar');
  assert.equal(loadout.deathFx?.visualKey, 'death_eclipse');
  assert.equal(loadout.levelupFx?.visualKey, 'levelup_astral');
  assert.equal(loadout.critFx?.visualKey, 'crit_eclipse');
  assert.equal(loadout.frame?.visualKey, 'frame_obsidian');
  assert.equal(loadout.title?.namePt, 'Caçador do Eclipse');
  assert.equal(loadout.portal?.visualKey, 'portal_blood');
});

test('Weekly/season ranking rewards and 21 arena-scaled map milestones compute accurately', () => {
  assert.equal(getPreviousIsoWeekKey(new Date('2026-12-18T12:00:00Z')), '2026-W50');
  assert.equal(getPreviousSeasonInfo(Date.UTC(2026, 11, 18, 0, 0, 0)), null);
  const prevAfterS2 = getPreviousSeasonInfo(Date.UTC(2026, 11, 30, 0, 0, 0));
  assert.equal(prevAfterS2?.seasonId, 'season-1');

  assert.equal(computeWeeklyRankReward(null), null);
  assert.equal(computeWeeklyRankReward(1)?.shards, 500);
  assert.equal(computeWeeklyRankReward(2)?.shards, 350);
  assert.equal(computeWeeklyRankReward(3)?.shards, 250);
  assert.equal(computeWeeklyRankReward(8)?.shards, 150);
  assert.equal(computeWeeklyRankReward(25)?.shards, 75);
  assert.equal(computeWeeklyRankReward(120)?.shards, 30);

  assert.equal(computeSeasonRankReward(null), null);
  assert.equal(computeSeasonRankReward(1)?.shards, 1800);
  assert.equal(computeSeasonRankReward(2)?.shards, 1250);
  assert.equal(computeSeasonRankReward(3)?.shards, 900);
  assert.equal(computeSeasonRankReward(7)?.shards, 550);
  assert.equal(computeSeasonRankReward(30)?.shards, 250);
  assert.equal(computeSeasonRankReward(80)?.shards, 100);

  // 7 arenas × 3 wave tiers = 21 unique milestones, harder maps pay more
  assert.equal(MAP_MILESTONE_DEFS.length, 21);
  const basalt50 = findMapMilestoneById('basalt_ruins_w50');
  const throne50 = findMapMilestoneById('abyssal_throne_w50');
  assert.ok(basalt50 && throne50);
  assert.ok(throne50.shards > basalt50.shards);
  assert.equal(findMapMilestoneById('nonexistent_w10'), null);
});

