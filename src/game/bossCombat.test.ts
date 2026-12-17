import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BOSS_DEFINITIONS, BOSS_ORDER_BY_TIER } from './waves';
import {
  BOSS_COMBAT_PROFILES,
  MIN_LEGIBLE_TELEGRAPH_PRIMARY,
  MIN_LEGIBLE_TELEGRAPH_SPECIAL,
  clampBossHpAtPhaseGate,
  evaluateBossPhaseTransition,
  getBossMaxPhases,
  getBossPhaseConfig,
  resolveBossTelegraphDuration,
  selectNextBossPattern,
} from './bossCombat';
import { DungeonSimulation } from './dungeon/simulation';
import { createScaledDungeonEnemy } from './dungeon/bestiary';

test('Every one of the 22 bosses has a distinct, progression-scoped combat profile', () => {
  assert.equal(BOSS_ORDER_BY_TIER.length, 22);

  for (const arch of BOSS_ORDER_BY_TIER) {
    const profile = BOSS_COMBAT_PROFILES[arch];
    assert.ok(profile, `Missing combat profile for boss ${arch}`);
    assert.equal(profile.archetype, arch);
    assert.ok(profile.patterns.length >= 3, `Boss ${arch} must have >= 3 patterns`);

    if (profile.complexity === 'early') {
      assert.equal(profile.maxPhases, 1, `${arch} (early) must remain 1 phase`);
      assert.ok(profile.patterns.length >= 3);
    } else if (profile.complexity === 'intermediate') {
      assert.equal(profile.maxPhases, 1, `${arch} (intermediate) must remain 1 phase`);
      assert.ok(profile.patterns.length >= 4);
    } else if (profile.complexity === 'advanced') {
      assert.equal(profile.maxPhases, 2, `${arch} (advanced) must have 2 phases`);
      assert.ok(profile.patterns.length >= 5);
      assert.ok(
        profile.patterns.some((p) => p.minPhase === 2),
        `${arch} must unlock Phase II patterns`
      );
    } else if (profile.complexity === 'endgame') {
      assert.equal(profile.maxPhases, 3, `${arch} (endgame) must have 3 phases`);
      assert.ok(profile.patterns.length >= 6);
      assert.ok(profile.patterns.some((p) => p.minPhase === 2));
      assert.ok(profile.patterns.some((p) => p.minPhase === 3));
    } else {
      assert.equal(arch, 'eclipse_sovereign');
      assert.equal(profile.maxPhases, 4, 'Solaris Eclipse must have 4 phases');
      assert.ok(profile.patterns.length >= 7);
      assert.ok(profile.patterns.some((p) => p.minPhase === 2));
      assert.ok(profile.patterns.some((p) => p.minPhase === 3));
      assert.ok(profile.patterns.some((p) => p.minPhase === 4));
    }

    // Check every pattern has unique ID, combo validity, and readable telegraph bounds
    const ids = new Set<string>();
    for (const pat of profile.patterns) {
      assert.ok(!ids.has(pat.id), `Duplicate pattern id ${pat.id}`);
      ids.add(pat.id);

      for (const phase of [1, profile.maxPhases]) {
        const durLate = resolveBossTelegraphDuration(pat, phase, 60);
        const minFloor =
          pat.kind === 'SPECIAL' || pat.isDangerousSpecial
            ? MIN_LEGIBLE_TELEGRAPH_SPECIAL
            : MIN_LEGIBLE_TELEGRAPH_PRIMARY;
        assert.ok(
          durLate >= minFloor,
          `${pat.id} telegraph (${durLate}s) fell below fair reaction floor (${minFloor}s)`
        );
      }

      if (pat.comboFollowUpId) {
        assert.ok(
          profile.patterns.some((candidate) => candidate.id === pat.comboFollowUpId),
          `${pat.id} references missing comboFollowUpId ${pat.comboFollowUpId}`
        );
      }
    }
  }
});

test('Every boss pattern ID in BOSS_COMBAT_PROFILES is handled explicitly in engine.ts (both telegraph and execute)', () => {
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/engine.ts'), 'utf8');
  for (const arch of BOSS_ORDER_BY_TIER) {
    for (const pat of BOSS_COMBAT_PROFILES[arch].patterns) {
      const needle = `case '${pat.id}':`;
      const firstIdx = engineSrc.indexOf(needle);
      assert.ok(firstIdx !== -1, `Missing telegraph switch case for ${pat.id} in engine.ts`);
      const secondIdx = engineSrc.indexOf(needle, firstIdx + needle.length);
      assert.ok(secondIdx !== -1, `Missing execute switch case for ${pat.id} in engine.ts`);
    }
  }
});

test('Anti-one-shot phase gate protects multi-phase bosses while single-phase bosses allow clean kills', () => {
  // Single-phase early boss (wraith): no gate blocking lethal damage
  assert.equal(getBossMaxPhases('wraith'), 1);
  const wraithAfter = clampBossHpAtPhaseGate({
    archetype: 'wraith',
    currentPhase: 1,
    hpBefore: 1000,
    proposedHpAfter: 0,
    maxHp: 1000,
  });
  assert.equal(wraithAfter, 0);

  // Advanced 2-phase boss (ember_wyrm): giant burst clamps at 55% HP gate
  const wyrmAfter = clampBossHpAtPhaseGate({
    archetype: 'ember_wyrm',
    currentPhase: 1,
    hpBefore: 10000,
    proposedHpAfter: 0,
    maxHp: 10000,
  });
  assert.equal(wyrmAfter, 5500);
  const wyrmTrans = evaluateBossPhaseTransition({
    archetype: 'ember_wyrm',
    currentPhase: 1,
    hp: wyrmAfter,
    maxHp: 10000,
  });
  assert.equal(wyrmTrans.shouldTransition, true);
  assert.equal(wyrmTrans.nextPhase, 2);

  // Supreme 4-phase boss (eclipse_sovereign): steps cleanly 1 -> 2 -> 3 -> 4
  const maxHp = 100000;
  const gate2 = clampBossHpAtPhaseGate({
    archetype: 'eclipse_sovereign',
    currentPhase: 1,
    hpBefore: maxHp,
    proposedHpAfter: 0,
    maxHp,
  });
  assert.equal(gate2, 65000);

  const gate3 = clampBossHpAtPhaseGate({
    archetype: 'eclipse_sovereign',
    currentPhase: 2,
    hpBefore: gate2,
    proposedHpAfter: 0,
    maxHp,
  });
  assert.equal(gate3, 36000);

  const gate4 = clampBossHpAtPhaseGate({
    archetype: 'eclipse_sovereign',
    currentPhase: 3,
    hpBefore: gate3,
    proposedHpAfter: 0,
    maxHp,
  });
  assert.equal(gate4, 16000);

  const lethalInP4 = clampBossHpAtPhaseGate({
    archetype: 'eclipse_sovereign',
    currentPhase: 4,
    hpBefore: gate4,
    proposedHpAfter: 0,
    maxHp,
  });
  assert.equal(lethalInP4, 0);
  assert.equal(getBossPhaseConfig('eclipse_sovereign', 4).phase, 4);
});

test('Pattern selector honors combo chains, avoids immediate repeats, and cycles specials', () => {
  const comboPick = selectNextBossPattern({
    archetype: 'behemoth',
    phase: 1,
    distToPlayer: 200,
    lastPatternId: 'behemoth_brutal_rush',
    attacksSinceSpecial: 1,
    queuedComboId: 'behemoth_magma_slam',
  });
  assert.equal(comboPick.pattern.id, 'behemoth_magma_slam');

  const specialPick = selectNextBossPattern({
    archetype: 'ember_wyrm',
    phase: 2,
    distToPlayer: 240,
    lastPatternId: 'wyrm_cinder_breath',
    attacksSinceSpecial: 2,
    rng: () => 0.1,
  });
  assert.equal(specialPick.pattern.kind, 'SPECIAL');
  assert.equal(specialPick.nextAttacksSinceSpecial, 0);
});

test('Solaris Eclipse core stat invariants remain untouched', () => {
  const sol = BOSS_DEFINITIONS.eclipse_sovereign;
  assert.equal(sol.baseHp, 68000);
  assert.equal(sol.damage, 118);
  assert.equal(sol.speed, 92);
  assert.equal(sol.dmgMult, 3.8);
});

test('Dungeon bosses rotate through >= 3 distinct themed telegraphs across Phases 1 and 2', () => {
  for (const bossDefId of ['cat_boss_malakor', 'frg_boss_vulkar', 'fng_boss_sporath']) {
    const sim = new DungeonSimulation({
      runId: `test_${bossDefId}`,
      sessionMode: 'solo',
      regionId: 'buried_catacombs',
      difficulty: 'nightmare',
      gameSpeed: 1,
      players: [{ id: 'p1', name: 'Tester', subjectId: 'human', archetypeId: 'wizard' }],
      seed: 123,
    });
    sim.state.roomCleared = false;
    sim.state.enemies = [];
    const boss = createScaledDungeonEnemy(5001, bossDefId, 600, 360, sim.state.scaleSnapshot);
    boss.actionCooldown = 0;
    sim.state.enemies.push(boss);

    const seenKinds = new Set<string>();
    for (let step = 0; step < 30; step++) {
      boss.actionCooldown = 0;
      boss.telegraphTimer = 0;
      if (step === 15) {
        boss.hp = Math.round(boss.maxHp * 0.45);
      }
      sim.step(0.05);
      if (boss.telegraphKind) {
        seenKinds.add(boss.telegraphKind);
      }
    }
    assert.ok(
      seenKinds.size >= 4,
      `Dungeon boss ${bossDefId} expected >= 4 telegraph kinds, got: ${[...seenKinds].join(', ')}`
    );
  }
});
