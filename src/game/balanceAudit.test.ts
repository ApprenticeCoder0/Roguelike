import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOSS_DEFINITIONS,
  BOSS_WAVE_INTERVAL,
  getScheduledDeathEventForWave,
  getWaveDifficultyProfile,
  resolveBossSpawnStats,
  resolveEnemySpawnStats,
  selectBossEncounterForWave,
} from './waves';
import {
  applyPassiveMagics,
  calculateDamageBreakdown,
  computeCooldown,
  createInitialStats,
  getEnemyXpReward,
  getRequiredMana,
} from './rules';
import { BASE_SPELLS, FUSION_RECIPES } from './spells';
import { ALL_LOOT_ITEMS } from './loot';
import { INFINITE_ARENAS } from './arenas';
import { freezeEncounterDifficulty } from './dungeon/powerEvaluator';
import { DUNGEON_ENEMIES } from './dungeon/bestiary';
import type { EnemyArchetype, EnemyTier, PassiveMagicId, SpellId } from './types';

function getSpellMeta(id: SpellId) {
  return BASE_SPELLS[id] || FUSION_RECIPES.find((f) => f.id === id);
}

function computeEffectiveEnemy(
  type: EnemyArchetype,
  tier: EnemyTier,
  wave: number,
  arenaId: keyof typeof INFINITE_ARENAS = 'basalt_ruins'
) {
  const prof = getWaveDifficultyProfile(wave, BOSS_WAVE_INTERVAL);
  const ev = getScheduledDeathEventForWave(wave, prof.isBossWave, BOSS_WAVE_INTERVAL);
  const arena = INFINITE_ARENAS[arenaId];
  const res = resolveEnemySpawnStats({
    type,
    tier,
    wave,
    enemyHpMult: arena.enemyHpMult,
    enemyDamageMult: arena.enemyDamageMult,
    enemySpeedMult: arena.enemySpeedMult,
    deathEventAggressionMult: ev?.aggressionMult ?? 1.0,
    eliteModifiers: tier === 'elite' ? ['temp_shield'] : undefined,
    speedJitterRoll: 0.5,
  });
  const ehp = Math.round((res.hp + res.shieldHp) / Math.max(0.05, 1 - res.armorRatio));
  return { ...res, ehp };
}

function estimateLevelAtWave(
  targetWave: number,
  killsPerWaveFn: (w: number) => number,
  manaMultFn: (w: number) => number
): number {
  let lv = 1;
  let mana = 0;
  let req = getRequiredMana(1);
  for (let w = 1; w <= targetWave; w++) {
    const kills = killsPerWaveFn(w);
    const avgXp =
      getEnemyXpReward('crawler', 'normal', w) * 0.55 +
      getEnemyXpReward('spitter', 'normal', w) * 0.25 +
      getEnemyXpReward('bulwark', 'normal', w) * 0.20;
    const eliteBonus = w >= 3 ? Math.floor(w / 3) * getEnemyXpReward('elite', 'elite', w) : 0;
    const bossBonus = w % 5 === 0 ? getEnemyXpReward('goliath', 'boss', w) : 0;
    mana += (kills * avgXp + eliteBonus + bossBonus) * manaMultFn(w);
    while (mana >= req) {
      mana -= req;
      lv += 1;
      req = getRequiredMana(lv);
    }
  }
  return lv;
}

function simulateBuildAtWave(profile: 'mediana' | 'eficiente' | 'excepcional', wave: number) {
  const level = estimateLevelAtWave(
    wave,
    profile === 'mediana'
      ? (w) => 35 + w * 4
      : profile === 'eficiente'
      ? (w) => 45 + w * 6
      : (w) => 55 + w * 8,
    profile === 'mediana' ? () => 1.0 : profile === 'eficiente' ? () => 1.15 : () => 1.3
  );

  const stats = createInitialStats(
    profile === 'mediana' ? 'human' : profile === 'eficiente' ? 'scholar' : 'demon',
    profile === 'mediana' ? 'wizard' : profile === 'eficiente' ? 'pyromancer' : 'void_emperor'
  );

  const passivePts = Math.max(
    0,
    Math.floor(level * (profile === 'mediana' ? 0.22 : profile === 'eficiente' ? 0.28 : 0.30))
  );
  const passives: { id: PassiveMagicId; level: number }[] = [];
  if (passivePts >= 1) passives.push({ id: 'intelligence', level: Math.min(5, Math.ceil(passivePts * 0.28)) });
  if (passivePts >= 3) passives.push({ id: 'fast_casting', level: Math.min(5, Math.ceil(passivePts * 0.22)) });
  if (passivePts >= 5) passives.push({ id: 'arcane_ward', level: Math.min(5, Math.ceil(passivePts * 0.20)) });
  if (passivePts >= 7) passives.push({ id: 'vitality', level: Math.min(5, Math.ceil(passivePts * 0.18)) });
  if (passivePts >= 9) passives.push({ id: 'concentration', level: Math.min(5, Math.ceil(passivePts * 0.15)) });
  applyPassiveMagics(stats, passives);

  const chestCount =
    profile === 'mediana'
      ? Math.floor(wave / 3.0)
      : profile === 'eficiente'
      ? Math.floor(wave / 2.2)
      : Math.floor(wave / 1.7);
  if (chestCount >= 1) ALL_LOOT_ITEMS.whetstone_edge.apply(stats, Math.min(5, 1 + Math.floor(wave / 8)));
  if (chestCount >= 2 && profile !== 'mediana')
    ALL_LOOT_ITEMS.ironclad_pauldrons.apply(stats, Math.min(5, 1 + Math.floor(wave / 9)));
  if (chestCount >= 3) ALL_LOOT_ITEMS.executioners_lens.apply(stats, Math.min(5, 1 + Math.floor(wave / 8)));
  if (chestCount >= 4 && profile !== 'mediana')
    ALL_LOOT_ITEMS.wardens_aegis.apply(stats, Math.min(5, 1 + Math.floor(wave / 8)));
  if (chestCount >= 5 && profile !== 'mediana')
    ALL_LOOT_ITEMS.ember_catalyst.apply(stats, Math.min(5, 1 + Math.floor(wave / 10)));
  if (chestCount >= 6 && profile === 'excepcional')
    ALL_LOOT_ITEMS.titans_might.apply(stats, Math.min(5, 1 + Math.floor(wave / 8)));
  if (chestCount >= 7 && profile === 'excepcional')
    ALL_LOOT_ITEMS.aegis_of_immortals.apply(stats, Math.min(5, 1 + Math.floor(wave / 8)));
  if (chestCount >= 9 && profile === 'excepcional')
    ALL_LOOT_ITEMS.divine_crown_of_sol.apply(stats, Math.min(5, 1 + Math.floor(wave / 10)));

  const spellLevels = Math.max(1, level - passivePts);
  const spells: { id: SpellId; lv: number; hitsPerCast: number }[] = [];
  if (profile === 'mediana') {
    if (spellLevels >= 16)
      spells.push({ id: 'demon_equation', lv: Math.min(7, 4 + Math.floor((spellLevels - 16) / 3)), hitsPerCast: 2.2 });
    spells.push({ id: 'fireball', lv: Math.min(7, 1 + Math.floor(spellLevels * 0.35)), hitsPerCast: 1.8 });
    if (spellLevels >= 3)
      spells.push({ id: 'energy_bolt', lv: Math.min(7, Math.floor(spellLevels * 0.3)), hitsPerCast: 1.5 });
    if (spellLevels >= 6)
      spells.push({ id: 'electric_zone', lv: Math.min(7, Math.floor(spellLevels * 0.25)), hitsPerCast: 1.0 });
    if (spellLevels >= 10)
      spells.push({ id: 'frost_nova', lv: Math.min(7, Math.floor(spellLevels * 0.2)), hitsPerCast: 1.0 });
  } else if (profile === 'eficiente') {
    if (spellLevels >= 12)
      spells.push({ id: 'demon_equation', lv: Math.min(7, 5 + Math.floor((spellLevels - 12) / 4)), hitsPerCast: 2.6 });
    if (spellLevels >= 22)
      spells.push({ id: 'war_climate', lv: Math.min(7, 5 + Math.floor((spellLevels - 22) / 4)), hitsPerCast: 2.5 });
    spells.push({ id: 'fireball', lv: Math.min(7, 2 + Math.floor(spellLevels * 0.38)), hitsPerCast: 2.2 });
    if (spellLevels >= 2)
      spells.push({ id: 'energy_bolt', lv: Math.min(7, 1 + Math.floor(spellLevels * 0.34)), hitsPerCast: 2.0 });
    if (spellLevels >= 4)
      spells.push({ id: 'thunderstorm', lv: Math.min(7, Math.floor(spellLevels * 0.3)), hitsPerCast: 2.0 });
    if (spellLevels >= 7)
      spells.push({ id: 'meteor', lv: Math.min(7, Math.floor(spellLevels * 0.25)), hitsPerCast: 1.5 });
  } else {
    if (spellLevels >= 11) spells.push({ id: 'demon_equation', lv: 7, hitsPerCast: 3.0 });
    if (spellLevels >= 20) spells.push({ id: 'supernova', lv: 7, hitsPerCast: 2.8 });
    if (spellLevels >= 28) spells.push({ id: 'railgun', lv: 7, hitsPerCast: 2.8 });
    spells.push({ id: 'fireball', lv: Math.min(7, 2 + Math.floor(spellLevels * 0.4)), hitsPerCast: 2.5 });
    spells.push({ id: 'arcane_ray', lv: Math.min(7, 1 + Math.floor(spellLevels * 0.35)), hitsPerCast: 2.2 });
    spells.push({ id: 'chain_arc', lv: Math.min(7, 1 + Math.floor(spellLevels * 0.3)), hitsPerCast: 2.2 });
  }

  let singleTargetDps = 0;
  let aoePackDps = 0;
  for (const sp of spells) {
    const def = getSpellMeta(sp.id);
    assert.ok(def, `Missing spell definition for ${sp.id}`);
    const cd = computeCooldown(def.baseCooldown, stats, sp.lv);
    const noCrit = calculateDamageBreakdown({ baseDamage: def.baseDamage, stats, spellLevel: sp.lv, forceCrit: false }).finalDamage;
    const crit = calculateDamageBreakdown({ baseDamage: def.baseDamage, stats, spellLevel: sp.lv, forceCrit: true }).finalDamage;
    const expected = noCrit * (1 - stats.critRate) + crit * stats.critRate;
    const dpsSingle = expected / cd;
    singleTargetDps += dpsSingle;
    aoePackDps += dpsSingle * sp.hitsPerCast;
  }

  const effectiveHp = Math.round(
    (stats.maxHp + stats.maxShield) / (1 - Math.min(0.75, stats.damageTakenReduction)) + stats.armor * 4
  );
  const fusions = spells.filter((s) => FUSION_RECIPES.some((f) => f.id === s.id)).length;

  return { level, fusions, effectiveHp, singleTargetDps, aoePackDps };
}

test('Balance Audit: Enemy & Boss resolvers eliminate unintended stacking and cap armor/speed cleanly', () => {
  const waves = [1, 5, 9, 12, 15, 18, 20, 25, 30];
  let prevHpMult = 0;
  let prevDmgMult = 0;

  for (const w of waves) {
    const prof = getWaveDifficultyProfile(w, BOSS_WAVE_INTERVAL);
    assert.ok(prof.hpMultiplier > prevHpMult, `W${w} hpMultiplier must progress monotonically`);
    assert.ok(prof.damageMultiplier > prevDmgMult, `W${w} damageMultiplier must progress monotonically`);
    prevHpMult = prof.hpMultiplier;
    prevDmgMult = prof.damageMultiplier;

    // Speed and spawn density stay bounded so kiting & readability remain viable
    assert.ok(prof.speedMultiplier <= 1.45, `W${w} speedMultiplier too high: ${prof.speedMultiplier}`);
    assert.ok(prof.spawnInterval >= 0.40, `W${w} spawnInterval too short: ${prof.spawnInterval}`);
    assert.ok(prof.packSize <= 11, `W${w} packSize too large: ${prof.packSize}`);
    assert.ok(prof.packSize / prof.spawnInterval <= 28, `W${w} base spawn rate exceeds cap`);

    const bulwark = computeEffectiveEnemy('bulwark', 'normal', w);
    assert.ok(bulwark.armorRatio <= 0.48, `W${w} bulwark armor exceeded 48% cap: ${bulwark.armorRatio}`);

    const promotedElite = computeEffectiveEnemy('crawler', 'elite', w);
    const nativeElite = computeEffectiveEnemy('elite', 'elite', w);
    assert.ok(
      nativeElite.hp / promotedElite.hp <= 2.1,
      `Elite HP variance too wide at W${w}: ${nativeElite.hp} vs ${promotedElite.hp}`
    );
  }

  // Bosses scale coherently without 900k+ Solaris HP or 700+ raw contact damage
  const w15Boss = resolveBossSpawnStats({ archetype: 'obsidian_monarch', wave: 15 });
  assert.ok(w15Boss.hp < 30_000 && w15Boss.damage <= 120);

  const w30Solaris = resolveBossSpawnStats({ archetype: 'eclipse_sovereign', wave: 30 });
  assert.equal(BOSS_DEFINITIONS.eclipse_sovereign.baseHp, 68000);
  assert.equal(BOSS_DEFINITIONS.eclipse_sovereign.damage, 118);
  assert.ok(w30Solaris.hp >= 150_000 && w30Solaris.hp <= 200_000, `Unexpected Solaris HP: ${w30Solaris.hp}`);
  assert.ok(w30Solaris.damage >= 200 && w30Solaris.damage <= 280, `Unexpected Solaris dmg: ${w30Solaris.damage}`);
  assert.ok(w30Solaris.armorRatio <= 0.28);
});

test('Balance Audit: Wave 9 is no longer a wall and Wave 18 is survivable by an Efficient build', () => {
  // Wave 9: crawler TTK < 0.7s, bulwark TTK < 3.5s, survival >= 7 hits
  const w9Crw = computeEffectiveEnemy('crawler', 'normal', 9);
  const w9Blw = computeEffectiveEnemy('bulwark', 'normal', 9);
  const w9El = computeEffectiveEnemy('elite', 'elite', 9);
  const w9Med = simulateBuildAtWave('mediana', 9);
  const w9Efi = simulateBuildAtWave('eficiente', 9);

  assert.ok(w9Crw.ehp / w9Med.singleTargetDps < 0.7, `W9 crawler TTK too slow for mediana`);
  assert.ok(w9Blw.ehp / w9Med.singleTargetDps < 3.5, `W9 bulwark TTK too slow for mediana`);
  assert.ok(w9El.ehp / w9Efi.singleTargetDps < 6.5, `W9 elite TTK too slow for eficiente`);
  assert.ok(w9Med.effectiveHp / w9Blw.damage >= 7.5, `W9 mediana dies too fast to bulwark`);

  // Wave 18: Efficient build reaches >= 1 fusion, clears packs cleanly, and withstands >= 6 elite hits
  const w18Prof = getWaveDifficultyProfile(18, BOSS_WAVE_INTERVAL);
  const w18Crw = computeEffectiveEnemy('crawler', 'normal', 18);
  const w18El = computeEffectiveEnemy('elite', 'elite', 18);
  const w18Efi = simulateBuildAtWave('eficiente', 18);
  const w18Exc = simulateBuildAtWave('excepcional', 18);

  assert.ok(w18Efi.fusions >= 1, `Efficient build should unlock >= 1 fusion by W18, got ${w18Efi.fusions}`);
  assert.ok(
    (w18Crw.ehp * w18Prof.packSize) / w18Efi.aoePackDps <= 1.0,
    `W18 pack clear time too slow for efficient build`
  );
  assert.ok(w18Efi.effectiveHp / w18El.damage >= 6.0, `W18 efficient survives too few elite hits`);
  assert.ok(w18Exc.singleTargetDps > w18Efi.singleTargetDps * 1.5);

  // Wave 30 Apex check: Solaris Eclipse is a genuine boss fight (~15s..75s TTK), neither trivial nor brick wall
  const w30Enc = selectBossEncounterForWave(30, [], () => 0.25);
  assert.equal(w30Enc.primary, 'eclipse_sovereign');
  const w30Solaris = resolveBossSpawnStats({ archetype: 'eclipse_sovereign', wave: 30 });
  const w30SolarisEhp = Math.round(w30Solaris.hp / (1 - w30Solaris.armorRatio));
  const w30Efi = simulateBuildAtWave('eficiente', 30);
  const w30Exc = simulateBuildAtWave('excepcional', 30);
  const ttkEfi = w30SolarisEhp / w30Efi.singleTargetDps;
  const ttkExc = w30SolarisEhp / w30Exc.singleTargetDps;
  assert.ok(ttkEfi >= 25 && ttkEfi <= 75, `W30 Solaris TTK (eficiente) out of range: ${ttkEfi.toFixed(1)}s`);
  assert.ok(ttkExc >= 12 && ttkExc <= 45, `W30 Solaris TTK (excepcional) out of range: ${ttkExc.toFixed(1)}s`);
});

test('Balance Audit: Alternate arenas & Dungeon difficulty curve remain coherent without spikes', () => {
  const w18GroveCrawler = computeEffectiveEnemy('crawler', 'normal', 18, 'fungal_grove');
  const w18FoundryBulwark = computeEffectiveEnemy('bulwark', 'normal', 18, 'molten_foundry');
  assert.ok(w18GroveCrawler.ehp < 360);
  assert.ok(w18FoundryBulwark.ehp < 2200);

  const mockPlayer = {
    id: 'p1',
    dead: false,
    archetypeId: 'pyromancer',
    level: 12,
    stats: {
      attackPower: 115,
      attackSpeed: 1.2,
      projectileCountBonus: 1,
      critChance: 0.25,
      critMultiplier: 2.0,
      bleedBonus: 0,
      poisonBonus: 0,
      fireBonus: 0.4,
      armor: 10,
      maxHp: 260,
      maxShield: 60,
      moveSpeed: 170,
      cooldownReduction: 0.15,
      hpRegen: 2,
      lifesteal: 0.04,
      healPower: 1,
    },
    weapon: { rarity: 'rare', level: 3 },
    gear: {},
    relics: [],
    activeSynergies: [],
  } as unknown as Parameters<typeof freezeEncounterDifficulty>[0]['players'][number];

  const dungeonSnap = freezeEncounterDifficulty({
    roomId: 'boss',
    roomType: 'boss',
    depth: 7,
    regionId: 'fungal_forest',
    difficulty: 'abyssal',
    players: [mockPlayer],
    elapsedTime: 300,
  });
  const sporath = DUNGEON_ENEMIES.fng_boss_sporath;
  assert.ok(sporath.baseHp * dungeonSnap.hpMultiplier < 25_000);
  assert.ok(sporath.baseDamage * dungeonSnap.damageMultiplier < 110);
});

test('Endgame Expansion: Chaos W60+ reaches 40M-80M EHP, Apex maps scale uncapped W31..W100+ to 300M-500M EHP, and sustain caps stay bounded', async () => {
  const { STAT_CAPS, applyStatSoftCapsAndLimits } = await import('./rules');
  const { createMulberry32, rollChaosWaveHpFactor } = await import('./chaos');

  // Uncapped wave progression W30 -> W60 -> W90 -> W100
  const p30 = getWaveDifficultyProfile(30);
  const p60 = getWaveDifficultyProfile(60);
  const p90 = getWaveDifficultyProfile(90);
  const p100 = getWaveDifficultyProfile(100);
  assert.ok(p60.hpMultiplier > p30.hpMultiplier * 5);
  assert.ok(p90.hpMultiplier > p60.hpMultiplier);
  assert.ok(p100.hpMultiplier > p90.hpMultiplier);
  assert.ok(p90.bossHpScale > p60.bossHpScale && p100.bossHpScale > p90.bossHpScale);

  // Chaos W60..W65 boss EHP with deterministic Chaos surges (~40M-80M EHP)
  const rng = createMulberry32(20261215);
  let chaosSurgeMult = 1;
  for (let s = 1; s <= 12; s++) {
    chaosSurgeMult *= rollChaosWaveHpFactor(rng, s);
  }
  const chaos = INFINITE_ARENAS.chaos;
  const chaosW60Boss = resolveBossSpawnStats({
    archetype: 'eclipse_sovereign',
    wave: 60,
    bossHpMult: chaos.bossHpMult,
    bossDamageMult: chaos.bossDamageMult,
    enemySpeedMult: chaos.enemySpeedMult,
    chaosEnemyHpMult: chaosSurgeMult,
    arenaEndgameRamp: chaos.endgameRamp,
  });
  const chaosEhp = (chaosW60Boss.hp + chaosW60Boss.shieldHp) / (1 - chaosW60Boss.armorRatio);
  assert.ok(
    chaosEhp >= 40_000_000 && chaosEhp <= 80_000_000,
    `Chaos W60 boss EHP out of extreme target band: ${Math.round(chaosEhp).toLocaleString()}`
  );

  // Apex maps: eclipse_cathedral & abyssal_throne W85-W95 reach hundreds of millions EHP
  const cathedral = INFINITE_ARENAS.eclipse_cathedral;
  const throne = INFINITE_ARENAS.abyssal_throne;
  const cathW90Boss = resolveBossSpawnStats({
    archetype: 'eclipse_sovereign',
    wave: 90,
    bossHpMult: cathedral.bossHpMult,
    bossDamageMult: cathedral.bossDamageMult,
    enemySpeedMult: cathedral.enemySpeedMult,
    arenaEndgameRamp: cathedral.endgameRamp,
  });
  const throneW90Boss = resolveBossSpawnStats({
    archetype: 'eclipse_sovereign',
    wave: 90,
    bossHpMult: throne.bossHpMult,
    bossDamageMult: throne.bossDamageMult,
    enemySpeedMult: throne.enemySpeedMult,
    arenaEndgameRamp: throne.endgameRamp,
  });
  const cathEhp = (cathW90Boss.hp + cathW90Boss.shieldHp) / (1 - cathW90Boss.armorRatio);
  const throneEhp = (throneW90Boss.hp + throneW90Boss.shieldHp) / (1 - throneW90Boss.armorRatio);
  assert.ok(
    cathEhp >= 200_000_000 && cathEhp <= 600_000_000,
    `Eclipse Cathedral W90 boss EHP unexpected: ${Math.round(cathEhp).toLocaleString()}`
  );
  assert.ok(
    throneEhp >= 280_000_000 && throneEhp <= 650_000_000,
    `Abyssal Throne W90 boss EHP unexpected: ${Math.round(throneEhp).toLocaleString()}`
  );
  assert.ok(throneEhp > cathEhp);

  // Solaris Eclipse raw definition stays untouched
  assert.equal(BOSS_DEFINITIONS.eclipse_sovereign.baseHp, 68000);
  assert.equal(BOSS_DEFINITIONS.eclipse_sovereign.damage, 118);
  assert.equal(BOSS_DEFINITIONS.eclipse_sovereign.dmgMult, 3.8);

  // Tightened STAT_CAPS prevent immortality/infinity sustain stacking
  const greedy = createInitialStats('vampire', 'god_of_guardians');
  greedy.hpRegen = 45;
  greedy.killHealAmount = 20;
  greedy.evasionRate = 0.95;
  greedy.damageTakenReduction = 0.95;
  greedy.attackAmplify = 12;
  greedy.critDamage = 9;
  const capped = applyStatSoftCapsAndLimits(greedy);
  assert.equal(capped.hpRegen, STAT_CAPS.maxHpRegen);
  assert.equal(capped.killHealAmount, STAT_CAPS.maxKillHealAmount);
  assert.equal(capped.evasionRate, STAT_CAPS.maxEvasionRate);
  assert.equal(capped.damageTakenReduction, STAT_CAPS.maxDamageTakenReduction);
  assert.ok(capped.attackAmplify <= STAT_CAPS.maxAttackAmplify);
  assert.ok(capped.critDamage <= STAT_CAPS.maxCritDamage);
});

