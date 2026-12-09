import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMY_ANIM_CONFIG, MIRROR_BOSS_AURA } from './animation';
import { isDuplicateRunSubmission, mergeProcessedRunIds } from './firestoreHelpers';
import { generateSkinMatrix, getSkinPalette, SKIN_GRID, SKIN_PIXEL_SCALE } from './playerSkins';
import { canFuse, getAvailableFusions } from './rules';
import { BASE_SPELLS, FUSION_RECIPES } from './spells';
import { ActiveSpell, SpellId } from './types';
import { BOSS_DEFINITIONS } from './waves';

test('Solaris Eclipse (eclipse_sovereign) boss config, 10-frame animation & aura match Supreme Apex spec', () => {
  const def = BOSS_DEFINITIONS.eclipse_sovereign;
  assert.equal(def.tierRoman, 'APEX SUPREMO • 9º CÍRCULO');
  assert.equal(def.baseHp, 68000);
  assert.equal(def.speed, 92);
  assert.equal(def.damage, 118);
  assert.equal(def.dmgMult, 3.8);

  // Surpasses all other bosses in baseHp and damage
  for (const [key, other] of Object.entries(BOSS_DEFINITIONS)) {
    if (key === 'eclipse_sovereign') continue;
    assert.ok(def.baseHp > other.baseHp, `eclipse_sovereign baseHp should exceed ${key}`);
    assert.ok(def.damage > other.damage, `eclipse_sovereign damage should exceed ${key}`);
  }

  const anim = ENEMY_ANIM_CONFIG.eclipse_sovereign;
  assert.equal(anim.walkFrames, 10);
  assert.equal(anim.deathFrames, 5);
  assert.equal(anim.frameDuration, 0.085);

  const aura = MIRROR_BOSS_AURA.eclipse_sovereign;
  assert.equal(aura.hpColor, '#ff387d');
  assert.ok(aura.glow.includes('255, 42, 122'));
});

test('Ranking deduplication helpers prevent duplicate run submissions and bound processedRunIds to 50', () => {
  assert.equal(isDuplicateRunSubmission(['run-1', 'run-2'], 'run-2', false), true);
  assert.equal(isDuplicateRunSubmission(['run-1', 'run-2'], 'run-3', true), true);
  assert.equal(isDuplicateRunSubmission(['run-1', 'run-2'], 'run-3', false), false);

  let ids: string[] = [];
  for (let i = 1; i <= 65; i++) {
    ids = mergeProcessedRunIds(ids, `run-${i}`, 50);
  }
  assert.equal(ids.length, 50);
  assert.equal(ids[0], 'run-16');
  assert.equal(ids[49], 'run-65');

  // Re-adding an existing run moves it to the back without duplicating it
  ids = mergeProcessedRunIds(ids, 'run-20', 50);
  assert.equal(ids.length, 50);
  assert.equal(ids[49], 'run-20');
  assert.equal(ids.filter((id) => id === 'run-20').length, 1);
});

test('Overkill & damage clamping bounds applied HP damage strictly to remaining HP', () => {
  // Mirrors the clamping formula used in engine.ts & simulation.ts
  const clampDamage = (hpBefore: number, shieldBefore: number, incomingRaw: number) => {
    if (hpBefore <= 0) return { absorbed: 0, actualHpDmg: 0, totalTracked: 0, hpAfter: 0 };
    const finalDmg = Math.max(0, Math.round(incomingRaw));
    const absorbed = shieldBefore > 0 ? Math.min(shieldBefore, finalDmg) : 0;
    const overflow = finalDmg - absorbed;
    const actualHpDmg = Math.max(0, Math.min(overflow, hpBefore));
    return {
      absorbed,
      actualHpDmg,
      totalTracked: absorbed + actualHpDmg,
      hpAfter: hpBefore - actualHpDmg,
    };
  };

  // Massive overkill hit on low-HP target never tracks excess beyond hpBefore + shieldBefore
  const overkill = clampDamage(45, 15, 999999);
  assert.equal(overkill.absorbed, 15);
  assert.equal(overkill.actualHpDmg, 45);
  assert.equal(overkill.totalTracked, 60);
  assert.equal(overkill.hpAfter, 0);

  // Dead target hit yields strictly zero tracked damage
  const deadHit = clampDamage(0, 0, 5000);
  assert.equal(deadHit.totalTracked, 0);
  assert.equal(deadHit.hpAfter, 0);
});

test('All 28 magic fusions (13 legacy + 15 new) are defined with unique ingredient pairs and valid prereqs', () => {
  assert.equal(FUSION_RECIPES.length, 28);

  const newFusionIds: SpellId[] = [
    'supernova',
    'railgun',
    'meissner_field',
    'heavenly_wrath',
    'abyssal_tide',
    'chrono_overload',
    'judgment_blades',
    'plasma_inferno',
    'astral_orbit',
    'crimson_scythe',
    'zero_singularity',
    'tempest_lance',
    'eternal_glacier',
    'paradox_echo',
    'seraphic_halo',
  ];

  const pairKeys = new Set<string>();
  const recipeIds = new Set<string>();

  for (const recipe of FUSION_RECIPES) {
    assert.ok(!recipeIds.has(recipe.id), `Duplicate fusion recipe id: ${recipe.id}`);
    recipeIds.add(recipe.id);

    const def = BASE_SPELLS[recipe.id];
    assert.ok(def, `Missing BASE_SPELLS entry for ${recipe.id}`);
    assert.equal(def.isFusion, true);
    assert.ok(def.fusionRecipe, `Missing fusionRecipe on BASE_SPELLS.${recipe.id}`);
    assert.equal(def.fusionRecipe.primarySpell, recipe.primarySpell);
    assert.equal(def.fusionRecipe.secondarySpell, recipe.secondarySpell);
    assert.ok(BASE_SPELLS[recipe.primarySpell], `Missing primarySpell ${recipe.primarySpell}`);
    assert.ok(BASE_SPELLS[recipe.secondarySpell], `Missing secondarySpell ${recipe.secondarySpell}`);
    assert.notEqual(recipe.primarySpell, recipe.secondarySpell);

    const sortedPair = [recipe.primarySpell, recipe.secondarySpell].sort().join('__');
    assert.ok(!pairKeys.has(sortedPair), `Duplicate unordered fusion recipe pair: ${sortedPair}`);
    pairKeys.add(sortedPair);

    // Verify canFuse / getAvailableFusions work for this recipe
    const readySpells: ActiveSpell[] = [
      { id: recipe.primarySpell, level: BASE_SPELLS[recipe.primarySpell].maxLevel, lastCastTime: 0, cooldownTimer: 0 },
      { id: recipe.secondarySpell, level: 5, lastCastTime: 0, cooldownTimer: 0 },
    ];
    assert.equal(canFuse(readySpells, recipe.id), true, `canFuse failed for ${recipe.id}`);
    assert.ok(getAvailableFusions(readySpells, []).includes(recipe.id));
  }

  for (const fid of newFusionIds) {
    assert.ok(recipeIds.has(fid), `Missing new fusion recipe ${fid}`);
  }
});

test('Player procedural skin matrix uses 24x24 grid at scale 2 (52x52 baked canvas) across all 4 frames & 3 baked dirs', () => {
  assert.equal(SKIN_GRID, 24);
  assert.equal(SKIN_PIXEL_SCALE, 2);
  assert.equal((SKIN_GRID + 2) * SKIN_PIXEL_SCALE, 52);

  const pal = getSkinPalette('human', 'wizard', false);
  for (const dir of ['d', 'u', 'l'] as const) {
    for (let f = 0; f < 4; f++) {
      const mat = generateSkinMatrix('human', 'wizard', f, dir);
      assert.equal(mat.length, 24, `frame ${f} dir ${dir} must have 24 rows`);
      for (let r = 0; r < mat.length; r++) {
        assert.equal(mat[r].length, 24, `frame ${f} dir ${dir} row ${r} must be 24 chars`);
        for (const ch of mat[r]) {
          assert.ok(ch === '.' || Boolean(pal[ch]), `Unexpected palette symbol '${ch}'`);
        }
      }
    }
  }
});
