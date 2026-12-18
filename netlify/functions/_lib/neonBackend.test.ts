import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { INFINITE_ARENA_LIST } from '../../../src/game/arenas.ts';
import {
  ALLOWED_ARENA_IDS,
  computeMatchRewardAndValidation,
  derivePublicTag,
  getIsoWeekKey,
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
