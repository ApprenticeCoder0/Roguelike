import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ELEMENTALIST_SPIRIT_KINDS,
  SPIRIT_BEHAVIOR_SPECS,
  computeSpiritOrbitPosition,
  computeSpiritSpawnProgress,
  getSpiritBehaviorSpec,
  getSpiritTierBadgePt,
  isElementalistSpirit,
} from './spiritBehaviors';
import { ELEMENTALIST_CONTRACTS } from './subjects';

test('Every Elementalist contract has a unique humanoid spirit mage matrix across idleA, idleB, and cast frames', () => {
  assert.equal(ELEMENTALIST_SPIRIT_KINDS.length, ELEMENTALIST_CONTRACTS.length);
  const attackPatterns = new Set<string>();

  for (const contract of ELEMENTALIST_CONTRACTS) {
    assert.equal(isElementalistSpirit(contract.id), true);
    const spec = getSpiritBehaviorSpec(contract.id);
    assert.ok(spec, `Missing behavior spec for ${contract.id}`);

    // Each contract must have its own distinct combat pattern
    assert.equal(
      attackPatterns.has(spec.attackPattern),
      false,
      `Duplicate attack pattern ${spec.attackPattern} on ${contract.id}`
    );
    attackPatterns.add(spec.attackPattern);

    const { idleA, idleB, cast, palette } = spec.sprites;
    const expectedRows = idleA.length;
    const expectedCols = idleA[0].length;
    assert.ok(expectedCols >= 14 && expectedRows >= 18, `${contract.id} must be humanoid-scale, got ${expectedCols}x${expectedRows}`);
    assert.ok(expectedRows > expectedCols, `${contract.id} silhouette should be taller than wide`);

    for (const [frameName, frame] of Object.entries({ idleA, idleB, cast })) {
      assert.equal(frame.length, expectedRows, `${contract.id}.${frameName} row count mismatch`);
      let solidPixels = 0;
      for (let r = 0; r < frame.length; r++) {
        assert.equal(
          frame[r].length,
          expectedCols,
          `${contract.id}.${frameName}[${r}] width ${frame[r].length} !== ${expectedCols}`
        );
        for (const ch of frame[r]) {
          if (ch !== '.') {
            assert.ok(palette[ch], `Unknown palette key '${ch}' in ${contract.id}.${frameName}[${r}]`);
            solidPixels++;
          }
        }
      }
      assert.ok(solidPixels >= 60, `${contract.id}.${frameName} looks too sparse (${solidPixels} pixels)`);
    }

    // Idle animation & cast frames must visibly differ
    assert.notDeepEqual(idleA, idleB, `${contract.id} idleA and idleB should animate`);
    assert.notDeepEqual(idleA, cast, `${contract.id} cast frame should differ from idleA`);
  }
});

test('Elementalist spirits strictly escalate in visual presence and attack complexity by rank', () => {
  const fCommon = SPIRIT_BEHAVIOR_SPECS.fire_spirit_common;
  const fElite = SPIRIT_BEHAVIOR_SPECS.fire_spirit_elite;
  const fKing = SPIRIT_BEHAVIOR_SPECS.fire_spirit_king;
  const god = SPIRIT_BEHAVIOR_SPECS.god_of_spirits;

  // Rendered height & aura radius escalate strictly with rank
  const heightOf = (s: typeof fCommon) => s.sprites.idleA.length * s.sprites.pixelSize;
  assert.ok(heightOf(fCommon) < heightOf(fElite));
  assert.ok(heightOf(fElite) < heightOf(fKing));
  assert.ok(heightOf(fKing) < heightOf(god));

  assert.ok(fCommon.auraRadius < fElite.auraRadius);
  assert.ok(fElite.auraRadius < fKing.auraRadius);
  assert.ok(fKing.auraRadius < god.auraRadius);

  assert.ok(fCommon.spawnDuration < fElite.spawnDuration);
  assert.ok(fElite.spawnDuration < fKing.spawnDuration);
  assert.ok(fKing.spawnDuration < god.spawnDuration);

  // Mechanical complexity escalates: multi-shot -> AoE/fan -> pillars/meteors/shield -> tri-elemental storm
  assert.equal(fCommon.pillarCount, 0);
  assert.ok(fElite.projectileCount > fCommon.projectileCount);
  assert.ok(fKing.pillarCount >= 3);
  assert.ok(SPIRIT_BEHAVIOR_SPECS.stone_spirit_king.shieldGrant > 0);
  assert.ok(god.chainTargets >= 3 && god.pillarCount >= 1 && god.projectileCount >= 2 && god.shockwaveRadius > 120);

  // Rank badges remain clear and localized
  assert.equal(getSpiritTierBadgePt('common'), 'RANK I');
  assert.equal(getSpiritTierBadgePt('elite'), 'RANK II');
  assert.equal(getSpiritTierBadgePt('king'), 'RANK III');
  assert.equal(getSpiritTierBadgePt('god'), 'SUPREMO');
});

test('Spirit escort formation separates all 7 Elementalist spirits cleanly around the hero', () => {
  const ringTotals: Record<string, number> = {};
  const ringCursor: Record<string, number> = {};
  for (const k of ELEMENTALIST_SPIRIT_KINDS) {
    const ring = SPIRIT_BEHAVIOR_SPECS[k].orbitRing;
    ringTotals[ring] = (ringTotals[ring] || 0) + 1;
    ringCursor[ring] = 0;
  }

  const positions = ELEMENTALIST_SPIRIT_KINDS.map((kind, idx) => {
    const spec = SPIRIT_BEHAVIOR_SPECS[kind];
    const slot = ringCursor[spec.orbitRing]++;
    const pos = computeSpiritOrbitPosition(0, 0, spec, slot, ringTotals[spec.orbitRing], 1.25, idx * 1.1);
    return { kind, ...pos };
  });

  // God hovers above/behind hero
  const godPos = positions.find((p) => p.kind === 'god_of_spirits')!;
  assert.ok(godPos.y < -60, `Expected God of Spirits to hover behind/above hero, got y=${godPos.y}`);

  // Kings flank on opposite sides
  const fKingPos = positions.find((p) => p.kind === 'fire_spirit_king')!;
  const sKingPos = positions.find((p) => p.kind === 'stone_spirit_king')!;
  assert.ok(fKingPos.x * sKingPos.x < 0, 'Fire and Stone Kings must flank opposite sides of the hero');

  // Every pair maintains readable spacing
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const dist = Math.hypot(positions[i].x - positions[j].x, positions[i].y - positions[j].y);
      assert.ok(
        dist >= 28,
        `Spirits ${positions[i].kind} and ${positions[j].kind} overlap too closely (${dist.toFixed(1)}px)`
      );
    }
  }
});

test('Spirit helpers isolate Elementalist from undead and other summons and clamp spawn progress', () => {
  const nonElementalist = [
    'skeleton_warrior',
    'skeleton_archer',
    'bone_knight',
    'wisp_familiar',
    'arcane_turret',
    'chronos_clone',
    'guardian_sentinel',
  ];
  for (const kind of nonElementalist) {
    assert.equal(isElementalistSpirit(kind), false);
    assert.equal(getSpiritBehaviorSpec(kind), null);
  }

  const god = SPIRIT_BEHAVIOR_SPECS.god_of_spirits;
  assert.equal(computeSpiritSpawnProgress(undefined, god), 1);
  assert.equal(computeSpiritSpawnProgress(0, god), 1);
  assert.equal(computeSpiritSpawnProgress(god.spawnDuration, god), 0);
  assert.ok(Math.abs(computeSpiritSpawnProgress(god.spawnDuration / 2, god) - 0.5) < 0.001);
});
