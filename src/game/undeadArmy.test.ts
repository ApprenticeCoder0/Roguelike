import assert from 'node:assert/strict';
import test from 'node:test';
import {
  UNDEAD_ARCHETYPES,
  UNDEAD_ARCHETYPE_SPECS,
  UNDEAD_SUMMON_KINDS,
  buildUndeadPaletteForAccent,
  classifyEnemyUndeadArchetype,
  computeUndeadFormationPosition,
  computeUndeadSpawnProgress,
  getUndeadArchetypeSpec,
  isUndeadSummonKind,
  resolveUndeadConversion,
} from './undeadArmy';

test('every undead archetype sprite frame has uniform row width and valid palette keys', () => {
  for (const id of UNDEAD_ARCHETYPES) {
    const spec = UNDEAD_ARCHETYPE_SPECS[id];
    const { idle, walk, attack, palette } = spec.sprites;
    const validKeys = new Set([...Object.keys(palette), '.']);
    const frames: Array<[string, string[]]> = [
      ['idle', idle],
      ['walk', walk],
      ['attack', attack],
    ];
    const expectedWidth = idle[0].length;
    const expectedHeight = idle.length;
    assert.ok(expectedWidth >= 14, `${id} width should be >= 14 (got ${expectedWidth})`);
    assert.ok(expectedHeight >= 14, `${id} height should be >= 14 (got ${expectedHeight})`);

    for (const [frameName, rows] of frames) {
      assert.equal(rows.length, expectedHeight, `${id}.${frameName} height mismatch`);
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        assert.equal(
          row.length,
          expectedWidth,
          `${id}.${frameName} row ${r} width ${row.length} !== ${expectedWidth}`
        );
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          assert.ok(
            validKeys.has(ch),
            `${id}.${frameName} row ${r} col ${c} has unknown palette char '${ch}'`
          );
        }
      }
    }
  }
});

test('isUndeadSummonKind isolates Lich undead from all other summon types', () => {
  for (const k of UNDEAD_SUMMON_KINDS) {
    assert.equal(isUndeadSummonKind(k), true);
  }
  assert.equal(isUndeadSummonKind('fire_spirit_common'), false);
  assert.equal(isUndeadSummonKind('fire_spirit_elite'), false);
  assert.equal(isUndeadSummonKind('fire_spirit_king'), false);
  assert.equal(isUndeadSummonKind('stone_spirit_common'), false);
  assert.equal(isUndeadSummonKind('stone_spirit_elite'), false);
  assert.equal(isUndeadSummonKind('stone_spirit_king'), false);
  assert.equal(isUndeadSummonKind('god_of_spirits'), false);
  assert.equal(isUndeadSummonKind('wisp_familiar'), false);
  assert.equal(isUndeadSummonKind('arcane_turret'), false);
  assert.equal(isUndeadSummonKind('chronos_clone'), false);
  assert.equal(isUndeadSummonKind('guardian_sentinel'), false);
});

test('resolveUndeadConversion preserves fallen enemy role, tier rank, and race accent', () => {
  // No source (starting / Sacrifício Necrótico emergency summons)
  const defaultWarrior = resolveUndeadConversion('skeleton_warrior');
  assert.equal(defaultWarrior.archetype, 'soldier');
  assert.equal(defaultWarrior.rank, 1);
  assert.equal(defaultWarrior.accentColor, '#34d399');

  const defaultArcher = resolveUndeadConversion('skeleton_archer');
  assert.equal(defaultArcher.archetype, 'archer');

  const defaultKnight = resolveUndeadConversion('bone_knight');
  assert.equal(defaultKnight.archetype, 'knight');
  assert.equal(defaultKnight.rank, 2);

  // Caster enemies raised as skeleton_archer become Necromantic Mages
  const voidMage = resolveUndeadConversion('skeleton_archer', {
    enemyType: 'void_eye',
    enemyRace: 'voidborn',
    enemyTier: 'normal',
  });
  assert.equal(voidMage.archetype, 'mage');
  assert.equal(voidMage.rank, 2);
  assert.notEqual(voidMage.accentColor, '#34d399');

  // Frost sentinel mage keeps frostkin color
  const frostMage = resolveUndeadConversion('skeleton_archer', {
    enemyType: 'frost_sentinel',
    enemyRace: 'frostkin',
    enemyTier: 'normal',
  });
  assert.equal(frostMage.archetype, 'mage');
  assert.notEqual(frostMage.accentColor, voidMage.accentColor);

  // Ranged skirmishers stay Spectral Archers
  const vampArcher = resolveUndeadConversion('skeleton_archer', {
    enemyType: 'spitter',
    enemyRace: 'vampiric',
    enemyTier: 'normal',
  });
  assert.equal(vampArcher.archetype, 'archer');
  assert.notEqual(vampArcher.accentColor, '#34d399');

  // Heavy brutes raised as skeleton_warrior become Heavy Bruisers
  const infernalBruiser = resolveUndeadConversion('skeleton_warrior', {
    enemyType: 'slag_titan',
    enemyRace: 'infernal',
    enemyTier: 'normal',
  });
  assert.equal(infernalBruiser.archetype, 'heavy_bruiser');
  assert.equal(infernalBruiser.rank, 2);

  // Elites/minibosses raised as bone_knight become Rank III Sepulcher Champions
  const eliteChamp = resolveUndeadConversion('bone_knight', {
    enemyType: 'goliath',
    enemyRace: 'infernal',
    enemyTier: 'miniboss',
  });
  assert.equal(eliteChamp.archetype, 'champion');
  assert.equal(eliteChamp.rank, 3);

  // Normal bone_knight stays Rank II Dread Knight
  const waveKnight = resolveUndeadConversion('bone_knight', {
    enemyType: 'crawler',
    enemyRace: 'undead',
    enemyTier: 'normal',
  });
  assert.equal(waveKnight.archetype, 'knight');
  assert.equal(waveKnight.rank, 2);
  assert.equal(waveKnight.accentColor, '#34d399');

  // Basic crawler warrior stays Rank I Soldier
  const basicSoldier = resolveUndeadConversion('skeleton_warrior', {
    enemyType: 'crawler',
    enemyRace: 'undead',
    enemyTier: 'normal',
  });
  assert.equal(basicSoldier.archetype, 'soldier');
  assert.equal(basicSoldier.rank, 1);

  assert.equal(classifyEnemyUndeadArchetype('summoner', 'normal'), 'mage');
  assert.equal(classifyEnemyUndeadArchetype('brood_weaver', 'normal'), 'archer');
  assert.equal(classifyEnemyUndeadArchetype('bulwark', 'normal'), 'heavy_bruiser');
  assert.equal(classifyEnemyUndeadArchetype('crawler', 'elite'), 'champion');
  assert.equal(getUndeadArchetypeSpec('bone_knight', 'champion').id, 'champion');
});

test('buildUndeadPaletteForAccent tints only E and S slots while preserving bone, iron, and shroud', () => {
  const spec = UNDEAD_ARCHETYPE_SPECS.knight;
  const tinted = buildUndeadPaletteForAccent(spec, '#ef4444');
  assert.equal(tinted.E, '#ef4444');
  assert.notEqual(tinted.S, spec.sprites.palette.S);
  assert.equal(tinted.B, spec.sprites.palette.B);
  assert.equal(tinted.b, spec.sprites.palette.b);
  assert.equal(tinted.D, spec.sprites.palette.D);
  assert.equal(tinted.M, spec.sprites.palette.M);
  assert.equal(tinted.L, spec.sprites.palette.L);
  assert.equal(tinted.C, spec.sprites.palette.C);
  assert.equal(tinted.G, spec.sprites.palette.G);
});

test('computeUndeadFormationPosition cleanly separates vanguard, guard, and backline rings', () => {
  const vanguard = computeUndeadFormationPosition(0, 0, 0, UNDEAD_ARCHETYPE_SPECS.soldier, 0, 2);
  const backline = computeUndeadFormationPosition(0, 0, 0, UNDEAD_ARCHETYPE_SPECS.mage, 0, 2);
  const guard = computeUndeadFormationPosition(0, 0, 0, UNDEAD_ARCHETYPE_SPECS.knight, 0, 2);

  assert.ok(vanguard.x > 0, 'vanguard stands ahead of Lich');
  assert.ok(backline.x < 0, 'backline stands behind Lich');
  assert.ok(Math.abs(guard.y) > 30, 'guard flanks Lich shoulders');
  assert.ok(Math.hypot(vanguard.x - backline.x, vanguard.y - backline.y) > 80);
});

test('computeUndeadSpawnProgress clamps safely between 0 and 1', () => {
  const spec = UNDEAD_ARCHETYPE_SPECS.champion;
  assert.equal(computeUndeadSpawnProgress(undefined, spec), 1);
  assert.equal(computeUndeadSpawnProgress(0, spec), 1);
  assert.equal(computeUndeadSpawnProgress(-1, spec), 1);
  assert.equal(computeUndeadSpawnProgress(spec.spawnDuration * 2, spec), 0);
  const mid = computeUndeadSpawnProgress(spec.spawnDuration * 0.5, spec);
  assert.ok(mid > 0.45 && mid < 0.55);
});
