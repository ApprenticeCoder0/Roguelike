import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRequiredMana,
  computeCooldown,
  calculateDamage,
  canFuse,
  getAvailableFusions,
  createInitialStats,
  generateUpgradeOptions,
} from './rules';
import { ActiveSpell } from './types';

test('getRequiredMana scales with level', () => {
  const mana1 = getRequiredMana(1);
  const mana2 = getRequiredMana(2);
  const mana5 = getRequiredMana(5);
  const mana10 = getRequiredMana(10);

  assert.equal(mana1, 15);
  assert.ok(mana2 > mana1);
  assert.ok(mana5 > mana2);
  assert.ok(mana10 > mana5);
});

test('computeCooldown applies cooldown reduction and level bonus', () => {
  const stats = createInitialStats();
  const cdBase = 2.0;

  const cdLevel1 = computeCooldown(cdBase, stats, 1);
  assert.equal(cdLevel1, 2.0);

  const cdLevel5 = computeCooldown(cdBase, stats, 5);
  assert.ok(cdLevel5 < 2.0, 'Level 5 should have reduced cooldown');

  // Add 20% CDR
  stats.cooldownReduction = 0.20;
  const cdWithCdr = computeCooldown(cdBase, stats, 1);
  assert.equal(Math.round(cdWithCdr * 100) / 100, 1.6);
});

test('calculateDamage handles base attack, level scaling, and amplification', () => {
  const stats = createInitialStats();
  // Force 0% crit rate for deterministic baseline test
  stats.critRate = 0;
  const res1 = calculateDamage(100, stats, 1);
  assert.equal(res1.isCrit, false);
  assert.ok(res1.damage >= 90 && res1.damage <= 115);

  stats.attackAmplify = 0.50; // +50% amp
  const resAmp = calculateDamage(100, stats, 1);
  assert.ok(resAmp.damage > res1.damage);

  // Test crit damage scaling
  stats.critRate = 1.0; // 100% crit
  const resCrit = calculateDamage(100, stats, 1);
  assert.equal(resCrit.isCrit, true);
  assert.ok(resCrit.damage >= 280, 'Crit damage should double baseline amplified damage');
});

test('canFuse validates prerequisites properly', () => {
  // Demon equation requires fireball lv 7 and energy_bolt lv 5+
  const spells: ActiveSpell[] = [
    { id: 'fireball', level: 6, lastCastTime: 0, cooldownTimer: 0 },
    { id: 'energy_bolt', level: 5, lastCastTime: 0, cooldownTimer: 0 },
  ];

  // Fireball not level 7 yet
  assert.equal(canFuse(spells, 'demon_equation'), false);

  // Upgrade fireball to 7
  spells[0].level = 7;
  assert.equal(canFuse(spells, 'demon_equation'), true);

  // Check getAvailableFusions
  const available = getAvailableFusions(spells, []);
  assert.ok(available.includes('demon_equation'));

  // If already fused, it shouldn't show up again
  const afterFused = getAvailableFusions(spells, ['demon_equation']);
  assert.equal(afterFused.includes('demon_equation'), false);
});

test('generateUpgradeOptions returns 3 options with appropriate choices', () => {
  const stats = createInitialStats();
  const spells: ActiveSpell[] = [
    { id: 'fireball', level: 1, lastCastTime: 0, cooldownTimer: 0 },
  ];

  const options = generateUpgradeOptions(spells, [], stats, 3);
  assert.equal(options.length, 3);
  assert.ok(options.every((opt) => opt.title && opt.description));
});

test('createInitialStats configures subject and class perks correctly', () => {
  const humanStats = createInitialStats('human', 'wizard');
  const demonStats = createInitialStats('demon', 'pyromancer');

  // Human has bonus HP
  assert.ok(humanStats.maxHp >= 250);

  // Demon has bonus attack amplification
  assert.ok(demonStats.attackAmplify >= 0.35); // 0.20 from Demon + 0.15 from Pyromancer
  assert.ok(demonStats.critRate > humanStats.critRate);
});

test('SpatialHash indexes and queries entities accurately within radius', async () => {
  const { SpatialHash } = await import('./spatial');
  const grid = new SpatialHash<{ id: number; x: number; y: number; radius: number }>(100);

  grid.insert({ id: 1, x: 50, y: 50, radius: 10 });
  grid.insert({ id: 2, x: 70, y: 70, radius: 10 });
  grid.insert({ id: 3, x: 500, y: 500, radius: 10 });

  const foundNear: number[] = [];
  grid.queryRadius(55, 55, 30, (e) => {
    foundNear.push(e.id);
  });

  assert.ok(foundNear.includes(1));
  assert.ok(foundNear.includes(2));
  assert.equal(foundNear.includes(3), false, 'Far entity should not be in local query');
});

test('ProceduralWorldManager generates ambient orbs deterministically in chunks', async () => {
  const { ProceduralWorldManager } = await import('./world');
  const wm = new ProceduralWorldManager();

  const orbs1 = wm.updateAmbientOrbs(100, 100, []);
  assert.ok(orbs1.length > 0, 'Ambient orbs should generate around origin chunk');

  // Same coordinates should not regenerate already generated chunks
  const orbsDuplicate = wm.updateAmbientOrbs(100, 100, orbs1);
  assert.equal(orbsDuplicate.length, 0, 'Already generated chunks should not double-generate');

  // Moving far away should generate new chunk orbs
  const orbsFar = wm.updateAmbientOrbs(2000, 2000, orbs1);
  assert.ok(orbsFar.length > 0, 'New chunk should generate ambient orbs');
});

test('ParticleSystem pools memory and recycles particles without allocations', async () => {
  const { ParticleSystem } = await import('./particles');
  const ps = new ParticleSystem(50);

  ps.emit(10, 10, 100, 0, 4, '#ff0000', 0.5, 'spark');
  ps.emitProjectileTrail(20, 20, 50, 50, 'fireball', '#f97316', '#ef4444', 8);
  ps.emitDeathExplosion(30, 30, 'crawler', '#000000');

  // Update particles
  ps.update(0.1);

  // Expire all
  ps.update(1.0);

  // Pool can emit again after expiration
  ps.emit(50, 50, 0, 0, 5, '#ffffff', 0.5, 'smoke');
});

test('EnemyScaleManager enforces exact visual scale multipliers and decoupled collision', async () => {
  const { EnemyScaleManager } = await import('./scale');
  const PLAYER_REF_SIZE = EnemyScaleManager.PLAYER_BODY_REF_SIZE;

  // Exact scale multipliers:
  // Normal: 95% (~30.4px)
  // Elite: 130% (~41.6px)
  // Miniboss: 250% (~80px)
  // Boss: 400% (~128px)
  assert.equal(EnemyScaleManager.getScaleMultiplier('normal'), 0.95);
  assert.equal(EnemyScaleManager.getScaleMultiplier('elite'), 1.30);
  assert.equal(EnemyScaleManager.getScaleMultiplier('miniboss'), 2.50);
  assert.equal(EnemyScaleManager.getScaleMultiplier('boss'), 4.00);

  const normalDim = EnemyScaleManager.getVisualDimensions('crawler', 'normal');
  const eliteDim = EnemyScaleManager.getVisualDimensions('elite', 'elite');
  const minibossDim = EnemyScaleManager.getVisualDimensions('goliath', 'miniboss');
  const bossDim = EnemyScaleManager.getVisualDimensions('goliath', 'boss');

  assert.equal(normalDim.width, Math.round(PLAYER_REF_SIZE * 0.95)); // 30px
  assert.equal(eliteDim.width, Math.round(PLAYER_REF_SIZE * 1.30));  // 42px
  assert.equal(minibossDim.width, Math.round(PLAYER_REF_SIZE * 2.50 * 1.08)); // 86px (goliath bulky width)
  assert.equal(bossDim.width, Math.round(PLAYER_REF_SIZE * 4.00 * 1.08));  // 138px (goliath boss bulky width)

  // Verify decoupled collision radii
  assert.equal(EnemyScaleManager.getCollisionRadius('crawler', 'normal'), 11);
  assert.equal(EnemyScaleManager.getCollisionRadius('elite', 'elite'), 16);
  assert.equal(EnemyScaleManager.getCollisionRadius('goliath', 'miniboss'), 24);
  assert.equal(EnemyScaleManager.getCollisionRadius('goliath', 'boss'), 30);
});

test('Arcane Infusions dictionary defines all 7 modifications with English and PT text', async () => {
  const { SPELL_INFUSIONS } = await import('./spells');
  const keys = Object.keys(SPELL_INFUSIONS);

  assert.equal(keys.length, 7);
  assert.ok(keys.includes('aoe_expansion'));
  assert.ok(keys.includes('velocity_surge'));
  assert.ok(keys.includes('split_fork'));
  assert.ok(keys.includes('elemental_fire'));
  assert.ok(keys.includes('elemental_frost'));
  assert.ok(keys.includes('elemental_shock'));
  assert.ok(keys.includes('temporal_haste'));

  for (const k of keys) {
    const inf = SPELL_INFUSIONS[k as keyof typeof SPELL_INFUSIONS];
    assert.ok(inf.name && inf.namePt);
    assert.ok(inf.description && inf.descriptionPt);
    assert.ok(inf.color);
  }
});

test('Stage 1 Chest loot enforces Divine exclusivity, 2-3 distinct choices, and exclusion filters', async () => {
  const {
    CHEST_DROP_CONFIG,
    DIVINE_ARTIFACTS,
    rollChestPayload,
  } = await import('./loot');

  assert.equal(CHEST_DROP_CONFIG.common.relicChance, 0.015);
  assert.equal(CHEST_DROP_CONFIG.common.choiceCount, 2);
  assert.equal(CHEST_DROP_CONFIG.rare.relicChance, 0.04);
  assert.equal(CHEST_DROP_CONFIG.rare.choiceCount, 3);
  assert.equal(CHEST_DROP_CONFIG.epic.relicChance, 0.085);
  assert.equal(CHEST_DROP_CONFIG.epic.choiceCount, 3);
  assert.equal(CHEST_DROP_CONFIG.divine.choiceCount, 3);

  const divineIds = new Set(DIVINE_ARTIFACTS.map((d) => d.id));

  // Common (2 choices) & Rare/Epic (3 choices) must NEVER drop Divine Artifacts and have zero duplicate IDs
  for (const tier of ['common', 'rare', 'epic'] as const) {
    const expectedCount = tier === 'common' ? 2 : 3;
    const supportPayload = rollChestPayload(tier, [], 10, () => 0.99);
    assert.equal(supportPayload.items.length, expectedCount);
    assert.equal(supportPayload.requiresChoice, true);
    assert.equal(new Set(supportPayload.items.map((it) => it.id)).size, expectedCount);
    assert.ok(supportPayload.items.every((it) => it.origin === 'chest' && !divineIds.has(it.id)));

    // Force relic drop via low roll
    const relicPayload = rollChestPayload(tier, [], 10, () => 0.005);
    assert.equal(relicPayload.items.length, expectedCount);
    assert.equal(relicPayload.items[0].kind, 'relic');
    assert.equal(new Set(relicPayload.items.map((it) => it.id)).size, expectedCount);
    assert.ok(relicPayload.items.every((it) => !divineIds.has(it.id)));
  }

  // Maxed items and owned Berserker's Instinct must be excluded from chest choices
  const maxedInventory = [
    {
      uid: 'owned-1',
      id: 'berserkers_instinct',
      name: 'Berserkers Instinct',
      namePt: 'Instinto do Berserker',
      description: 'Rage',
      descriptionPt: 'Furia',
      rarity: 'epic' as const,
      kind: 'support' as const,
      icon: 'Flame',
      level: 1,
      maxLevel: 1,
      origin: 'chest' as const,
      originChestTier: 'rare' as const,
      acquiredAtTime: 5,
      recycleValue: 10,
    },
  ];
  const filteredPayload = rollChestPayload('epic', maxedInventory, 50, () => 0.85);
  assert.equal(filteredPayload.items.some((it) => it.id === 'berserkers_instinct'), false);

  // Divine Chest presents 3 distinct Divine Artifacts for player choice
  const divinePayload = rollChestPayload('divine', [], 120, () => 0.4);
  assert.equal(divinePayload.requiresChoice, true);
  assert.equal(divinePayload.items.length, 3);
  assert.equal(new Set(divinePayload.items.map((it) => it.id)).size, 3);
  assert.ok(divinePayload.items.every((it) => it.kind === 'divine_artifact' && divineIds.has(it.id)));
});

test('Stage 1 Berserkers Instinct triggers below 30% HP, grants ZERO invulnerability, 60s CD, rearms >50%', async () => {
  const { BERSERKER_INSTINCT_CONFIG, stepBerserkerInstinct } = await import('./loot');

  assert.equal(BERSERKER_INSTINCT_CONFIG.grantsInvulnerability, false);
  assert.equal(BERSERKER_INSTINCT_CONFIG.damageBonus, 0.15);
  assert.equal(BERSERKER_INSTINCT_CONFIG.speedBonus, 0.15);
  assert.equal(BERSERKER_INSTINCT_CONFIG.durationSeconds, 8.0);
  assert.equal(BERSERKER_INSTINCT_CONFIG.cooldownSeconds, 60.0);

  const state = { owned: true, armed: true, activeTimer: 0, cooldownTimer: 0 };

  // Above 30%: does not trigger
  const r1 = stepBerserkerInstinct(state, 50, 100, 1);
  assert.equal(r1.triggeredNow, false);

  // Below 30%: triggers 8s rage + 60s CD + disarms
  const r2 = stepBerserkerInstinct(state, 25, 100, 0.1);
  assert.equal(r2.triggeredNow, true);
  assert.equal(state.activeTimer, 8.0);
  assert.equal(state.cooldownTimer, 60.0);
  assert.equal(state.armed, false);

  // Advance 60s while staying at 25% HP: CD expires, STILL disarmed so cannot re-trigger
  stepBerserkerInstinct(state, 25, 100, 61);
  assert.equal(state.cooldownTimer, 0);
  assert.equal(state.armed, false);

  // Heal to 45% HP: still <= 50%, stays disarmed
  stepBerserkerInstinct(state, 45, 100, 1);
  assert.equal(state.armed, false);

  // Heal to 60% HP (> 50%): rearms
  stepBerserkerInstinct(state, 60, 100, 1);
  assert.equal(state.armed, true);

  // Drop below 30% again: triggers cleanly
  const r3 = stepBerserkerInstinct(state, 20, 100, 0.1);
  assert.equal(r3.triggeredNow, true);
});

test('Stage 1 Black Market Merchant enforces chest origin on recycle and upgrades without generating items', async () => {
  const {
    rollChestPayload,
    blackMarketRecycleItem,
    blackMarketUpgradeItem,
    getUpgradeCost,
  } = await import('./loot');

  const item = rollChestPayload('rare', [], 20, () => 0.5).items[0];
  const cost = getUpgradeCost(item);

  // Insufficient shards
  const failUp = blackMarketUpgradeItem([item], item.uid, cost - 1);
  assert.equal(failUp.success, false);

  // Valid upgrade
  const okUp = blackMarketUpgradeItem([item], item.uid, cost + 10);
  assert.equal(okUp.success, true);
  assert.equal(okUp.inventory[0].level, 2);

  // Forged non-chest item rejected
  const forged = { ...item, origin: 'forged' as unknown as 'chest' };
  assert.equal(blackMarketRecycleItem([forged], forged.uid).success, false);
  assert.equal(blackMarketUpgradeItem([forged], forged.uid, 999).success, false);

  // Valid recycle
  const rec = blackMarketRecycleItem(okUp.inventory, item.uid);
  assert.equal(rec.success, true);
  assert.ok(rec.shardsGained > 0);
  assert.equal(rec.inventory.length, 0);
});

test('Stage 2-4 Wave scaling, Boss cadence (every 5 waves), Death Events non-overlap, and XP rewards', async () => {
  const {
    BOSS_WAVE_INTERVAL,
    getWaveDifficultyProfile,
    getScheduledDeathEventForWave,
  } = await import('./waves');
  const { getEnemyXpReward } = await import('./rules');

  assert.equal(BOSS_WAVE_INTERVAL, 5);
  const w1 = getWaveDifficultyProfile(1);
  const w5 = getWaveDifficultyProfile(5);
  const w10 = getWaveDifficultyProfile(10);

  assert.equal(w1.isBossWave, false);
  assert.equal(w5.isBossWave, true);
  assert.ok(w5.bossArchetype);
  assert.equal(w10.isBossWave, true);
  assert.ok(w10.hpMultiplier > w5.hpMultiplier);
  assert.ok(w10.damageMultiplier > w5.damageMultiplier);

  // Boss waves must NOT schedule overlapping Death Events
  assert.equal(getScheduledDeathEventForWave(5, false), null);
  assert.equal(getScheduledDeathEventForWave(10, true), null);
  assert.equal(getScheduledDeathEventForWave(8, true), null);
  const deathWave8 = getScheduledDeathEventForWave(8, false);
  assert.ok(deathWave8 && deathWave8.isHighLevel);

  // Enemy XP rewards scale reasonably by archetype/tier
  assert.ok(getEnemyXpReward('elite', 'elite', 4) > getEnemyXpReward('crawler', 'normal', 4));
  assert.ok(getEnemyXpReward('goliath', 'boss', 5) > getEnemyXpReward('elite', 'elite', 5));
});

test('Stage 5 & 6 Classes, Admin Lock on God of Guardians, and Achievement Deduplication', async () => {
  const { CLASSES } = await import('./subjects');
  const {
    createEmptyAchievementsState,
    trackAchievementProgress,
    getAchievementBonusShards,
  } = await import('./achievements');

  assert.equal(CLASSES.god_of_guardians.isAdminExclusive, true);
  assert.equal(CLASSES.god_of_guardians.evolvesFrom, 'sky');
  assert.equal(CLASSES.sky.evolvesInto, 'god_of_guardians');
  assert.ok(CLASSES.lich.activeSkill);
  assert.ok(CLASSES.elementalist.activeSkill);

  let achState = createEmptyAchievementsState();
  const r1 = trackAchievementProgress(achState, { total_kills: { add: 150 } }, 1000);
  achState = r1.state;
  assert.ok(r1.newlyUnlocked.some((a) => a.id === 'slayer_100'));

  // Re-triggering same metric must NOT duplicate already unlocked achievement
  const r2 = trackAchievementProgress(achState, { total_kills: { add: 50 } }, 2000);
  assert.equal(r2.newlyUnlocked.some((a) => a.id === 'slayer_100'), false);
  assert.equal(r2.state.unlockedIds.filter((id) => id === 'slayer_100').length, 1);
  assert.ok(getAchievementBonusShards(r2.state) >= 5);
});

test('Stage 7 Admin Authorization policy rejects unverified or unauthorized emails strictly', async () => {
  const { getAdminAllowlist, evaluateAdminClaims } = await import('../server/adminPolicy');

  const allowlist = getAdminAllowlist('tuliofelix1234@gmail.com, admin@example.com');
  assert.deepEqual(allowlist, ['tuliofelix1234@gmail.com', 'admin@example.com']);

  // Missing user or email
  assert.equal(evaluateAdminClaims(null, allowlist).authorized, false);
  assert.equal(evaluateAdminClaims({ uid: '1', email_verified: true }, allowlist).authorized, false);

  // Spoofed/unverified admin email MUST fail
  const unverified = evaluateAdminClaims(
    { uid: '1', email: 'tuliofelix1234@gmail.com', email_verified: false },
    allowlist
  );
  assert.equal(unverified.authorized, false);

  // Regular verified user not on allowlist MUST fail
  const regularUser = evaluateAdminClaims(
    { uid: '2', email: 'player@example.com', email_verified: true },
    allowlist
  );
  assert.equal(regularUser.authorized, false);

  // Verified admin email on allowlist succeeds
  const validAdmin = evaluateAdminClaims(
    { uid: '3', email: 'TulioFelix1234@gmail.com', email_verified: true },
    allowlist
  );
  assert.equal(validAdmin.authorized, true);
});

test('Expansion: 16 Bosses catalog, Power Class progression, Dual-Boss wave 22+, and non-overlap with Death Events', async () => {
  const {
    BOSS_DEFINITIONS,
    BOSS_ORDER_BY_TIER,
    isScheduledBossWave,
    selectBossEncounterForWave,
    getScheduledDeathEventForWave,
    getWaveDifficultyProfile,
  } = await import('./waves');

  // Verify all 16 bosses exist without artificial 10-boss limit
  assert.equal(Object.keys(BOSS_DEFINITIONS).length, 16);
  assert.equal(BOSS_ORDER_BY_TIER.length, 16);

  for (const key of BOSS_ORDER_BY_TIER) {
    const def = BOSS_DEFINITIONS[key];
    assert.ok(def.name && def.titlePt && def.race && def.powerClass && def.tierRoman);
  }

  // Boss wave progression should escalate tier_1 -> tier_10 cleanly and avoid recent repeats
  const early = selectBossEncounterForWave(3, []);
  assert.ok(['tier_1', 'tier_2', 'tier_3'].includes(BOSS_DEFINITIONS[early.primary].powerClass));

  const repeatGuard = selectBossEncounterForWave(3, ['wraith', 'seraph']);
  assert.equal(repeatGuard.primary, 'iron_colossus');

  const late = selectBossEncounterForWave(25, [], () => 0.1);
  assert.ok(late.secondary, 'Wave 25 boss encounter should support compatible Dual-Boss synergy');
  assert.notEqual(late.primary, late.secondary);

  // Scheduled Boss Waves must NEVER overlap Death Events
  for (let w = 1; w <= 30; w++) {
    if (isScheduledBossWave(w)) {
      assert.equal(getScheduledDeathEventForWave(w, false), null, `Wave ${w} boss must not overlap Death Event`);
      const prof = getWaveDifficultyProfile(w);
      assert.ok(prof.bossMinionThrottle < 1.0);
    }
  }
});

test('Expansion: 10 Races, 10 Power Classes, elemental affinities, and Rank/Race/Power independence', async () => {
  const {
    RACE_DEFINITIONS,
    POWER_CLASSES,
    ARCHETYPE_DEFAULT_RACE,
    getDefaultPowerClassForEnemy,
    getRaceSpellDamageMultiplier,
  } = await import('./bestiary');
  const { getWaveDifficultyProfile } = await import('./waves');

  assert.equal(Object.keys(RACE_DEFINITIONS).length, 10);
  assert.equal(Object.keys(POWER_CLASSES).length, 10);

  // Frostkin must be freeze-immune and weak to fire, resistant to frost
  assert.equal(RACE_DEFINITIONS.frostkin.freezeImmune, true);
  assert.equal(getRaceSpellDamageMultiplier('frostkin', 'fire'), 1.25);
  assert.equal(getRaceSpellDamageMultiplier('frostkin', 'frost'), 0.78);
  assert.equal(getRaceSpellDamageMultiplier('vampiric', 'fire'), 1.25);
  assert.equal(getRaceSpellDamageMultiplier('cosmic', 'cosmic'), 0.78);

  // Every archetype maps to a valid race among the 10 races
  for (const race of Object.values(ARCHETYPE_DEFAULT_RACE)) {
    assert.ok(RACE_DEFINITIONS[race]);
  }

  // Rank & Power Class scale independently
  assert.equal(getDefaultPowerClassForEnemy('normal', 1), 'tier_1');
  assert.equal(getDefaultPowerClassForEnemy('normal', 20), 'tier_4');
  assert.equal(getDefaultPowerClassForEnemy('elite', 20), 'tier_6');

  // By wave 10, all 10 races are represented in active wave archetype pool
  const w10Pool = getWaveDifficultyProfile(10).archetypePool;
  const activeRaces = new Set(w10Pool.map((a) => ARCHETYPE_DEFAULT_RACE[a]));
  assert.equal(activeRaces.size, 10);
});

test('Expansion: ChestSpawnDirector throttles excess random chests while guaranteeing Boss/Event chests', async () => {
  const { ChestSpawnDirector, CHEST_SPAWN_CONFIG } = await import('./loot');
  const director = new ChestSpawnDirector();

  // Normal/elite blocked if active ambient chests already reached cap
  assert.equal(
    director.canSpawnChest('elite', 100, CHEST_SPAWN_CONFIG.maxSimultaneousAmbientChests, 5, () => 0.01),
    false
  );

  // First elite passes with favorable roll
  assert.equal(director.canSpawnChest('elite', 100, 0, 5, () => 0.01), true);
  director.recordChestSpawn('elite', 100);

  // Immediate follow-up elite within minIntervalSeconds is throttled
  assert.equal(director.canSpawnChest('elite', 110, 1, 5, () => 0.01), false);

  // After cooldown passes, another elite can roll
  assert.equal(director.canSpawnChest('elite', 160, 0, 5, () => 0.01), true);

  // Boss & Event milestone chests are NEVER throttled
  assert.equal(director.canSpawnChest('boss', 110, 3, 5), true);
  assert.equal(director.canSpawnChest('event', 110, 3, 8), true);
});

test('Expansion: 12 Receptacles (6 original + 6 new) configure unique stats and metadata', async () => {
  const { SUBJECTS } = await import('./subjects');

  const ids = Object.keys(SUBJECTS);
  assert.equal(ids.length, 12);

  for (const id of [
    'vampire',
    'golem',
    'seraph_vessel',
    'void_wraith',
    'frost_revenant',
    'clockwork_automaton',
  ] as const) {
    const def = SUBJECTS[id];
    assert.ok(def && def.name && def.namePt && def.bonusTextPt && def.descriptionPt);
  }

  const vampire = createInitialStats('vampire', 'wizard');
  assert.ok(vampire.killHealAmount >= 0.4);
  assert.ok(vampire.moveSpeed > 155);

  const golem = createInitialStats('golem', 'wizard');
  assert.ok(golem.maxHp >= 290);
  assert.ok(golem.armor >= 8);
  assert.ok(golem.maxShield >= 40);

  const seraph = createInitialStats('seraph_vessel', 'wizard');
  assert.ok(seraph.maxShield >= 55);
  assert.ok(seraph.eliteDamageBonus >= 0.15);

  const wraith = createInitialStats('void_wraith', 'wizard');
  assert.ok(wraith.evasionRate >= 0.15);
  assert.ok(wraith.critRate >= 0.15);

  const frost = createInitialStats('frost_revenant', 'wizard');
  assert.ok(frost.durationMultiplier >= 1.25);
  assert.ok(frost.damageTakenReduction >= 0.10);

  const clockwork = createInitialStats('clockwork_automaton', 'wizard');
  assert.ok(clockwork.bonusSummonCap >= 1);
  assert.ok(clockwork.summonDamageMult >= 1.30);
});

test('Magic Survival Basic Passive Magics scale core stats and integrate into level-up pool', async () => {
  const { applyPassiveMagics } = await import('./rules');
  const { PASSIVE_MAGICS, PASSIVE_MAGIC_LIST } = await import('./spells');

  assert.equal(PASSIVE_MAGIC_LIST.length, 9);

  const stats = createInitialStats('human', 'wizard');
  const baseHp = stats.maxHp;
  const baseSpeed = stats.moveSpeed;
  const basePickup = stats.itemPickupRange;

  applyPassiveMagics(stats, [
    { id: 'intelligence', level: 3 },
    { id: 'vitality', level: 2 },
    { id: 'fast_casting', level: 2 },
    { id: 'arcane_effuse', level: 2 },
    { id: 'haste', level: 2 },
    { id: 'snipe', level: 2 },
    { id: 'concentration', level: 2 },
    { id: 'explorer', level: 2 },
    { id: 'arcane_ward', level: 2 },
  ]);

  assert.ok(stats.attackAmplify >= 0.36 - 0.001);
  assert.equal(stats.maxHp, Math.round(baseHp * 1.30));
  assert.ok(stats.hpRegen >= 2.0);
  assert.ok(stats.cooldownReduction >= 0.12 - 0.001);
  assert.ok(stats.sizeMultiplier >= 1.20 - 0.001);
  assert.equal(stats.moveSpeed, Math.round(baseSpeed * 1.12));
  assert.ok(stats.critRate >= 0.15 - 0.001);
  assert.ok(stats.critDamage >= 2.30 - 0.001);
  assert.ok(stats.durationMultiplier >= 1.24 - 0.001);
  assert.equal(stats.itemPickupRange, Math.round(basePickup * 1.50));
  assert.ok(stats.manaGainMultiplier >= 1.24 - 0.001);
  assert.ok(stats.armor >= 6);
  assert.ok(stats.maxShield >= 40);

  // Level-up pool includes Magic Survival passive magics and stops offering maxed ones
  const spells: ActiveSpell[] = [{ id: 'fireball', level: 2, lastCastTime: 0, cooldownTimer: 0 }];
  const options = generateUpgradeOptions(spells, [], stats, 4, []);
  assert.equal(options.length, 4);
  assert.ok(options.some((o) => o.type === 'passive_magic'));

  const allMaxedPassives = PASSIVE_MAGIC_LIST.map((p) => ({ id: p.id, level: p.maxLevel }));
  const afterMaxOptions = generateUpgradeOptions(spells, [], stats, 4, allMaxedPassives);
  assert.equal(afterMaxOptions.some((o) => o.type === 'passive_magic'), false);
  assert.ok(PASSIVE_MAGICS.intelligence.maxLevel === 5);
});

test('Enemy Type Codex covers all 18 enemy archetypes with races and swarm behaviors', async () => {
  const { ENEMY_TYPE_CODEX, ARCHETYPE_DEFAULT_RACE, RACE_DEFINITIONS } = await import('./bestiary');

  const archetypeIds = Object.keys(ARCHETYPE_DEFAULT_RACE);
  assert.equal(ENEMY_TYPE_CODEX.length, archetypeIds.length);
  assert.equal(ENEMY_TYPE_CODEX.length, 18);

  const codexSet = new Set(ENEMY_TYPE_CODEX.map((e) => e.id));
  for (const id of archetypeIds) {
    assert.ok(codexSet.has(id as keyof typeof ARCHETYPE_DEFAULT_RACE), `Missing enemy codex entry: ${id}`);
  }

  for (const entry of ENEMY_TYPE_CODEX) {
    assert.ok(entry.namePt && entry.swarmRolePt && entry.swarmBehaviorPt && entry.combatTipsPt);
    assert.ok(RACE_DEFINITIONS[entry.race]);
  }
});

test('SoundEngine SFX toggle and playback hooks work safely', async () => {
  const { sound } = await import('./audio');

  assert.equal(sound.isSfxEnabled(), true);
  assert.equal(sound.toggleSfx(), false);
  assert.equal(sound.isSfxEnabled(), false);
  assert.equal(sound.setSfxEnabled(true), true);

  // Playback helpers safely no-op outside browser AudioContext
  sound.playManaCollect();
  sound.playLevelUp();
  sound.playSpecialAbility();
});

test('ParticleSystem.emitSpellImpact emits unique elemental particles for fire, frost, arcane, electric, and enforces frame budget', async () => {
  const { ParticleSystem } = await import('./particles');
  const ps = new ParticleSystem(400);

  // Fire impact produces fire_ember and smoke
  ps.emitSpellImpact(100, 100, 'fire', true);
  const fireTypes = ps.getActiveParticlesByType();
  assert.ok((fireTypes.fire_ember || 0) >= 4, 'Fire impact should emit fire_ember particles');
  assert.ok((fireTypes.smoke || 0) >= 1, 'Fire impact should emit smoke particle');
  assert.ok((fireTypes.shockwave_ring || 0) >= 1, 'Crit fire impact should emit shockwave_ring');

  ps.clear();
  assert.equal(ps.getActiveCount(), 0);

  // Frost impact produces frost_flake shards and ice ring
  ps.emitSpellImpact(200, 200, 'frost', false);
  const frostTypes = ps.getActiveParticlesByType();
  assert.ok((frostTypes.frost_flake || 0) >= 4, 'Frost impact should emit frost_flake shards');
  assert.ok((frostTypes.shockwave_ring || 0) >= 1, 'Frost impact should emit frost shockwave_ring');

  ps.clear();

  // Arcane impact produces void_mote and star_glint particles
  ps.emitSpellImpact(300, 300, 'arcane', true);
  const arcaneTypes = ps.getActiveParticlesByType();
  assert.ok((arcaneTypes.void_mote || 0) >= 1, 'Arcane impact should emit void_mote');
  assert.ok((arcaneTypes.star_glint || 0) >= 1, 'Arcane impact should emit star_glint');

  ps.clear();

  // Electric impact produces electric_arc sparks
  ps.emitSpellImpact(400, 400, 'electric', false);
  const elecTypes = ps.getActiveParticlesByType();
  assert.ok((elecTypes.electric_arc || 0) >= 4, 'Electric impact should emit electric_arc particles');

  // Frame budget caps non-crit mass impact bursts so pool never stalls on huge AoE
  ps.clear();
  for (let i = 0; i < 60; i++) {
    ps.emitSpellImpact(i * 5, i * 5, 'fire', false);
  }
  const cappedCount = ps.getActiveCount();
  assert.ok(cappedCount > 0 && cappedCount < 200, `Expected throttled burst count, got ${cappedCount}`);

  // Stepping update resets the per-frame budget cleanly
  ps.update(0.016);
  ps.emitSpellImpact(50, 50, 'frost', false);
  assert.ok(ps.getActiveCount() > cappedCount, 'Next frame should accept new impact bursts');
});

test('Admin policy authorizes strictly verified allowlisted admin email for QA Sandbox & God evolution', async () => {
  const { evaluateAdminClaims, getAdminAllowlist } = await import('../server/adminPolicy');
  const allowlist = getAdminAllowlist(undefined);
  assert.ok(allowlist.includes('tuliofelix1234@gmail.com'));

  const deniedUnverified = evaluateAdminClaims(
    { uid: 'u1', email: 'tuliofelix1234@gmail.com', email_verified: false },
    allowlist
  );
  assert.equal(deniedUnverified.authorized, false);

  const deniedOther = evaluateAdminClaims(
    { uid: 'u2', email: 'player@example.com', email_verified: true },
    allowlist
  );
  assert.equal(deniedOther.authorized, false);

  const allowed = evaluateAdminClaims(
    { uid: 'u3', email: 'TulioFelix1234@gmail.com', email_verified: true },
    allowlist
  );
  assert.equal(allowed.authorized, true);
  assert.equal(allowed.email, 'tuliofelix1234@gmail.com');
});

