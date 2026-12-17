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
  const res1 = calculateDamage(100, stats, 1, () => 0.5);
  assert.equal(res1.isCrit, false);
  assert.ok(res1.damage >= 90 && res1.damage <= 115);

  stats.attackAmplify = 0.50; // +50% amp
  const resAmp = calculateDamage(100, stats, 1, () => 0.5);
  assert.ok(resAmp.damage > res1.damage);

  // Test crit damage scaling (critRate capped at maxCritRate 0.85; deterministic roll 0.1 < 0.85)
  stats.critRate = 1.0;
  const resCrit = calculateDamage(100, stats, 1, () => 0.1);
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

  // Verify all 22 bosses (16 standard + 6 ULTRA HARD) exist without artificial cap
  assert.equal(Object.keys(BOSS_DEFINITIONS).length, 22);
  assert.equal(BOSS_ORDER_BY_TIER.length, 22);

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

test('Expansion: 15 Monster Races, 10 Power Classes, elemental affinities, and Rank/Race/Power independence', async () => {
  const {
    RACE_DEFINITIONS,
    POWER_CLASSES,
    ARCHETYPE_DEFAULT_RACE,
    getDefaultPowerClassForEnemy,
    getRaceSpellDamageMultiplier,
  } = await import('./bestiary');
  const { getWaveDifficultyProfile } = await import('./waves');

  assert.equal(Object.keys(RACE_DEFINITIONS).length, 15);
  assert.equal(Object.keys(POWER_CLASSES).length, 10);

  // Frostkin must be freeze-immune and weak to fire, resistant to frost
  assert.equal(RACE_DEFINITIONS.frostkin.freezeImmune, true);
  assert.equal(getRaceSpellDamageMultiplier('frostkin', 'fire'), 1.25);
  assert.equal(getRaceSpellDamageMultiplier('frostkin', 'frost'), 0.78);
  assert.equal(getRaceSpellDamageMultiplier('vampiric', 'fire'), 1.25);
  assert.equal(getRaceSpellDamageMultiplier('cosmic', 'cosmic'), 0.78);

  // Every archetype maps to a valid race among the 15 races
  for (const race of Object.values(ARCHETYPE_DEFAULT_RACE)) {
    assert.ok(RACE_DEFINITIONS[race]);
  }

  // Rank & Power Class scale independently
  assert.equal(getDefaultPowerClassForEnemy('normal', 1), 'tier_1');
  assert.equal(getDefaultPowerClassForEnemy('normal', 20), 'tier_4');
  assert.equal(getDefaultPowerClassForEnemy('elite', 20), 'tier_6');

  // By wave 14, all 15 races are represented in active wave archetype pool
  const w14Pool = getWaveDifficultyProfile(14).archetypePool;
  const activeRaces = new Set(w14Pool.map((a) => ARCHETYPE_DEFAULT_RACE[a]));
  assert.equal(activeRaces.size, 15);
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

test('Expansion: 22 Receptacles (6 starter + 16 superior) configure unique stats and metadata', async () => {
  const { SUBJECTS } = await import('./subjects');

  const ids = Object.keys(SUBJECTS);
  assert.equal(ids.length, 22);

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
  assert.ok(vampire.killHealAmount >= 0.2);
  assert.ok(vampire.moveSpeed > 155);

  const golem = createInitialStats('golem', 'wizard');
  assert.ok(golem.maxHp >= 280);
  assert.ok(golem.armor >= 8);
  assert.ok(golem.maxShield >= 35);

  const seraph = createInitialStats('seraph_vessel', 'wizard');
  assert.ok(seraph.maxShield >= 45);
  assert.ok(seraph.eliteDamageBonus >= 0.12);

  const wraith = createInitialStats('void_wraith', 'wizard');
  assert.ok(wraith.evasionRate >= 0.09);
  assert.ok(wraith.critRate >= 0.13);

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

  assert.ok(stats.attackAmplify >= 0.27 - 0.001);
  assert.equal(stats.maxHp, baseHp + Math.round(220 * 0.11 * 2));
  assert.ok(stats.hpRegen >= 1.26 - 0.001);
  assert.ok(stats.cooldownReduction >= 0.09 - 0.001);
  assert.ok(stats.sizeMultiplier >= 1.18 - 0.001);
  assert.equal(stats.moveSpeed, baseSpeed + Math.round(155 * 0.05 * 2));
  assert.ok(stats.critRate >= 0.13 - 0.001);
  assert.ok(stats.critDamage >= 2.22 - 0.001);
  assert.ok(stats.durationMultiplier >= 1.20 - 0.001);
  assert.equal(stats.itemPickupRange, Math.round(basePickup * 1.44));
  assert.ok(stats.manaGainMultiplier >= 1.22 - 0.001);
  assert.ok(stats.armor >= 4);
  assert.ok(stats.maxShield >= 28);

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

test('Enemy Type Codex covers all 24 enemy archetypes with races and swarm behaviors', async () => {
  const { ENEMY_TYPE_CODEX, ARCHETYPE_DEFAULT_RACE, RACE_DEFINITIONS } = await import('./bestiary');

  const archetypeIds = Object.keys(ARCHETYPE_DEFAULT_RACE);
  assert.equal(ENEMY_TYPE_CODEX.length, archetypeIds.length);
  assert.equal(ENEMY_TYPE_CODEX.length, 24);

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

test('Damage Calculation: 7 isolated scenarios prevent double-crit & runaway >200k DPS exploits', async () => {
  const { calculateDamageBreakdown, STAT_CAPS, applyStatSoftCapsAndLimits } = await import('./rules');

  const neutralStats = () => {
    const s = createInitialStats();
    s.attack = 100;
    s.attackAmplify = 0;
    return s;
  };

  // 1. Baseline non-crit (100 base dmg, 100 attack, 0% amplify, lv1)
  const s1 = neutralStats();
  s1.critRate = 0;
  const d1 = calculateDamageBreakdown({ baseDamage: 100, stats: s1, spellLevel: 1, forceCrit: false });
  assert.equal(d1.isCrit, false);
  assert.equal(d1.finalDamage, 100);

  // 2. Single Crit pass (must NEVER multiply critDamage twice)
  const s2 = neutralStats();
  s2.critDamage = 2.0;
  const d2 = calculateDamageBreakdown({ baseDamage: 100, stats: s2, spellLevel: 1, forceCrit: true });
  assert.equal(d2.isCrit, true);
  assert.equal(d2.critMultiplier, 2.0);
  assert.equal(d2.finalDamage, 200);

  // 3. Attack Power + Spell Level scaling (attack=150, lv4 => 1.5 * 1.525 = 2.2875x => 229)
  const s3 = neutralStats();
  s3.attack = 150;
  const d3 = calculateDamageBreakdown({ baseDamage: 100, stats: s3, spellLevel: 4, forceCrit: false });
  assert.equal(d3.finalDamage, 229);

  // 4. Diminishing returns & hard caps on stacked AttackAmplify + CritDamage
  const s4 = neutralStats();
  s4.attackAmplify = 10.0; // Attempt extreme stack
  s4.critDamage = 12.0;    // Attempt extreme crit stack
  const capped = applyStatSoftCapsAndLimits(s4);
  assert.ok(capped.attackAmplify <= STAT_CAPS.maxAttackAmplify);
  assert.ok(capped.critDamage <= STAT_CAPS.maxCritDamage);
  const d4 = calculateDamageBreakdown({ baseDamage: 100, stats: s4, spellLevel: 5, forceCrit: true });
  assert.ok(d4.finalDamage < 2000, `Expected bounded hit damage, got ${d4.finalDamage}`);

  // 5. Elite/Boss multiplier applies only when target is Elite/Boss
  const s5 = neutralStats();
  s5.eliteDamageBonus = 0.40;
  const d5Normal = calculateDamageBreakdown({ baseDamage: 100, stats: s5, isEliteOrBoss: false, forceCrit: false });
  const d5Boss = calculateDamageBreakdown({ baseDamage: 100, stats: s5, isEliteOrBoss: true, forceCrit: false });
  assert.equal(d5Normal.finalDamage, 100);
  assert.equal(d5Boss.finalDamage, 140);

  // 6. Enemy Armor Mitigation reduces incoming hit damage and clamps cleanly <= 75%
  const d6Armored = calculateDamageBreakdown({
    baseDamage: 100,
    stats: neutralStats(),
    enemyArmorRatio: 0.30,
    forceCrit: false,
  });
  const d6OverCapArmor = calculateDamageBreakdown({
    baseDamage: 100,
    stats: neutralStats(),
    enemyArmorRatio: 0.99,
    forceCrit: false,
  });
  assert.equal(d6Armored.finalDamage, 70);
  assert.equal(d6OverCapArmor.finalDamage, 25);

  // 7. Elemental Race Affinity (weakness 1.25x vs resistance 0.78x) combined with effectiveMult
  const d7Weak = calculateDamageBreakdown({
    baseDamage: 100,
    stats: neutralStats(),
    effectiveMult: 1.5,
    raceMult: 1.25,
    forceCrit: false,
  });
  const d7Resist = calculateDamageBreakdown({
    baseDamage: 100,
    stats: neutralStats(),
    effectiveMult: 1.5,
    raceMult: 0.78,
    forceCrit: false,
  });
  assert.equal(d7Weak.finalDamage, 188);
  assert.equal(d7Resist.finalDamage, 117);
});

test('Item Stack Limits: Bloodmoss regen exploit & repeated items strictly clamped in loot + stats', async () => {
  const {
    ALL_LOOT_ITEMS,
    enforceInventoryStackCaps,
    getItemMaxStacks,
    rollChestPayload,
  } = await import('./loot');
  const { applyStatSoftCapsAndLimits, STAT_CAPS } = await import('./rules');

  const bloodmossDef = ALL_LOOT_ITEMS.bloodmoss_vial;
  assert.ok(bloodmossDef);
  assert.ok(bloodmossDef.maxStacks <= 2);

  // Simulate 4 duplicated level-5 bloodmoss vials (the exact Wave 28 immortality exploit!)
  const forgedDupes = Array.from({ length: 4 }, (_, i) => ({
    uid: `forged_${i}`,
    id: 'bloodmoss_vial',
    name: bloodmossDef.name,
    namePt: bloodmossDef.namePt,
    description: bloodmossDef.description,
    descriptionPt: bloodmossDef.descriptionPt,
    rarity: bloodmossDef.rarity,
    kind: bloodmossDef.kind,
    category: bloodmossDef.category,
    icon: bloodmossDef.icon,
    level: 5,
    maxLevel: 5,
    maxStacks: 2,
    origin: 'chest' as const,
    originChestTier: 'rare' as const,
    acquiredAtTime: 10 + i,
    recycleValue: 15,
  }));

  const clamped = enforceInventoryStackCaps(forgedDupes);
  assert.equal(clamped.length, getItemMaxStacks('bloodmoss_vial'));

  const stats = createInitialStats();
  for (const item of clamped) {
    ALL_LOOT_ITEMS[item.id].apply(stats, item.level);
  }
  const finalStats = applyStatSoftCapsAndLimits(stats);
  assert.ok(finalStats.hpRegen <= STAT_CAPS.maxHpRegen, `HP regen must stay capped <= ${STAT_CAPS.maxHpRegen}`);

  // Once stack cap reached, chest loot must NOT offer another bloodmoss_vial
  const payload = rollChestPayload('rare', clamped, 200, () => 0.75);
  assert.equal(payload.items.some((it) => it.id === 'bloodmoss_vial'), false);
});

test('6 New ULTRA HARD Bosses schedule cleanly on late waves and Black Market scales with wave', async () => {
  const { BOSS_DEFINITIONS, ULTRA_HARD_BOSS_IDS, selectBossEncounterForWave } = await import('./waves');
  const { BLACK_MARKET_SERVICES, getBlackMarketServiceCost, getUpgradeCost, rollChestPayload } = await import('./loot');

  assert.equal(ULTRA_HARD_BOSS_IDS.length, 6);
  for (const id of ULTRA_HARD_BOSS_IDS) {
    assert.equal(BOSS_DEFINITIONS[id].ultraHard, true);
    assert.ok((BOSS_DEFINITIONS[id].minWave || 0) >= 15);
  }

  assert.equal(selectBossEncounterForWave(15).primary, 'obsidian_monarch');
  assert.equal(selectBossEncounterForWave(20).primary, 'void_architect');
  assert.equal(selectBossEncounterForWave(22).primary, 'scarlet_seraph');
  assert.equal(selectBossEncounterForWave(25).primary, 'abyssal_leviathan');
  assert.equal(selectBossEncounterForWave(27).primary, 'entropy_weaver');
  assert.equal(selectBossEncounterForWave(30).primary, 'eclipse_sovereign');

  // Black Market wave scaling & per-wave caps
  assert.equal(Object.keys(BLACK_MARKET_SERVICES).length, 4);
  const w1Heal = getBlackMarketServiceCost('heal_potion', 1, 0);
  const w20Heal = getBlackMarketServiceCost('heal_potion', 20, 0);
  const w20Repeat = getBlackMarketServiceCost('heal_potion', 20, 1);
  assert.ok(w20Heal > w1Heal);
  assert.ok(w20Repeat > w20Heal);

  const sampleItem = rollChestPayload('common', [], 5, () => 0.5).items[0];
  assert.ok(getUpgradeCost(sampleItem, 25) > getUpgradeCost(sampleItem, 1));
});

test('Dulahan headless knight class configures phantom_blades, Decapitation Omen, and balanced stats', async () => {
  const { CLASSES, SUBJECTS } = await import('./subjects');
  const { createInitialStats } = await import('./rules');

  const dulahan = CLASSES.dulahan;
  assert.ok(dulahan, 'Dulahan class must exist');
  assert.equal(dulahan.startingSpell, 'phantom_blades');
  assert.equal(dulahan.activeSkill?.id, 'decapitation_omen');
  assert.equal(dulahan.isAdminExclusive, undefined);

  const dStats = createInitialStats('human', 'dulahan');
  const wizStats = createInitialStats('human', 'wizard');
  assert.ok(dStats.maxHp > wizStats.maxHp);
  assert.ok(dStats.attack > wizStats.attack - 10);
  assert.ok(dStats.critRate > wizStats.critRate);
  assert.ok(dStats.critDamage > wizStats.critDamage);

  // Ensure all 22 SUBJECTS bonuses remain intact
  assert.equal(Object.keys(SUBJECTS).length, 22);
});

test('Race Progression separates 6 Starter Races from 16 Superior Races and evaluates milestone unlocks cleanly', async () => {
  const {
    STARTER_RACE_IDS,
    SUPERIOR_RACE_IDS,
    SUPERIOR_RACE_REQUIREMENTS,
    EMPTY_RACE_PROGRESS,
    evaluateRaceUnlock,
    getUnlockedRaceIds,
    mergeRaceProgressMax,
    sanitizeRaceProgressSnapshot,
  } = await import('./raceProgression');
  const { SUBJECTS } = await import('./subjects');

  assert.equal(STARTER_RACE_IDS.length, 6);
  assert.equal(SUPERIOR_RACE_IDS.length, 16);
  assert.equal(STARTER_RACE_IDS.length + SUPERIOR_RACE_IDS.length, Object.keys(SUBJECTS).length);

  for (const id of SUPERIOR_RACE_IDS) {
    assert.ok(SUPERIOR_RACE_REQUIREMENTS[id], `Superior race ${id} must define unlock requirements`);
    assert.ok(SUPERIOR_RACE_REQUIREMENTS[id]!.criteria.length >= 2);
  }

  // Baseline starts with only the 6 starter races unlocked
  const starterUnlocked = getUnlockedRaceIds(EMPTY_RACE_PROGRESS);
  assert.equal(starterUnlocked.length, 6);
  for (const id of STARTER_RACE_IDS) {
    assert.equal(evaluateRaceUnlock(id, EMPTY_RACE_PROGRESS).unlocked, true);
  }
  for (const id of SUPERIOR_RACE_IDS) {
    assert.equal(evaluateRaceUnlock(id, EMPTY_RACE_PROGRESS).unlocked, false);
  }

  // Vampire unlocks strictly when all 3 criteria are satisfied (wave 12, 1500 kills, 3 bosses)
  const partialVampire = mergeRaceProgressMax(EMPTY_RACE_PROGRESS, {
    bestWave: 12,
    totalKills: 1500,
    bossesSlain: 2,
  });
  assert.equal(evaluateRaceUnlock('vampire', partialVampire).unlocked, false);

  const fullVampire = mergeRaceProgressMax(partialVampire, { bossesSlain: 3 });
  assert.equal(evaluateRaceUnlock('vampire', fullVampire).unlocked, true);
  assert.equal(evaluateRaceUnlock('void_wraith', fullVampire).unlocked, false);
  assert.equal(evaluateRaceUnlock('eclipse_fiend', fullVampire).unlocked, false);

  // Sanitization clamps negatives and extreme absurd inputs
  const clamped = sanitizeRaceProgressSnapshot({
    bestWave: -5,
    totalKills: 999_999_999_999,
    achievementsUnlocked: 5000,
  });
  assert.equal(clamped.bestWave, 0);
  assert.equal(clamped.totalKills, 100_000_000);
  assert.equal(clamped.achievementsUnlocked, 200);
});

test('Class Progression locks 18 progression classes across 5 difficulty tiers and grants unrestricted Admin bypass', async () => {
  const { CLASSES, SUBJECTS } = await import('./subjects');
  const {
    STARTER_CLASS_IDS,
    UNLOCKABLE_CLASS_IDS,
    ADMIN_EXCLUSIVE_CLASS_IDS,
    CLASS_UNLOCK_REQUIREMENTS,
    EMPTY_RACE_PROGRESS,
    evaluateClassUnlock,
    getUnlockedClassIds,
    getUnlockedRaceIds,
    mergeRaceProgressMax,
  } = await import('./raceProgression');
  const { createInitialStats } = await import('./rules');

  // Every ClassId in CLASSES is accounted for across the 3 tiers (10 + 18 + 1 = 29)
  const totalTierCount =
    STARTER_CLASS_IDS.length + UNLOCKABLE_CLASS_IDS.length + ADMIN_EXCLUSIVE_CLASS_IDS.length;
  assert.equal(totalTierCount, Object.keys(CLASSES).length);
  assert.equal(STARTER_CLASS_IDS.length, 10);
  assert.equal(UNLOCKABLE_CLASS_IDS.length, 18);
  assert.equal(Object.keys(CLASSES).length, 29);

  // Every unlockable class has non-empty requirements and higher tiers demand harder waves than Tier I
  for (const cid of UNLOCKABLE_CLASS_IDS) {
    const req = CLASS_UNLOCK_REQUIREMENTS[cid];
    assert.ok(req && req.criteria.length >= 3, `Unlockable class ${cid} must define >= 3 criteria`);
  }
  const waveTarget = (cid: (typeof UNLOCKABLE_CLASS_IDS)[number]) =>
    CLASS_UNLOCK_REQUIREMENTS[cid]!.criteria.find((c) => c.metric === 'bestWave')?.target ?? 0;
  assert.ok(waveTarget('elementalist') < waveTarget('dulahan'));
  assert.ok(waveTarget('dulahan') < waveTarget('astral_herald'));
  assert.ok(waveTarget('astral_herald') < waveTarget('void_emperor'));

  // Regular fresh user starts with only the 10 starter classes (progression & God locked)
  const starterUnlocked = getUnlockedClassIds(EMPTY_RACE_PROGRESS, false);
  assert.equal(starterUnlocked.length, 10);
  assert.equal(evaluateClassUnlock('wizard', EMPTY_RACE_PROGRESS, false).unlocked, true);
  assert.equal(evaluateClassUnlock('hydromancer', EMPTY_RACE_PROGRESS, false).unlocked, false);
  assert.equal(evaluateClassUnlock('dulahan', EMPTY_RACE_PROGRESS, false).unlocked, false);
  assert.equal(evaluateClassUnlock('void_emperor', EMPTY_RACE_PROGRESS, false).unlocked, false);
  assert.equal(evaluateClassUnlock('god_of_guardians', EMPTY_RACE_PROGRESS, false).unlocked, false);

  // Wave 22 / 10 bosses no longer unlocks Dulahan (rebalanced to Wave 42, 20 bosses, 4 death waves + wave_40 achievement)
  const oldDulahanProgress = mergeRaceProgressMax(EMPTY_RACE_PROGRESS, {
    bestWave: 22,
    bossesSlain: 10,
    deathWavesSurvived: 2,
  });
  assert.equal(evaluateClassUnlock('dulahan', oldDulahanProgress, false, ['wave_40']).unlocked, false);

  // Achieving metrics alone without required achievement still keeps Dulahan locked
  const dulahanProgress = mergeRaceProgressMax(EMPTY_RACE_PROGRESS, {
    bestWave: 42,
    bossesSlain: 20,
    deathWavesSurvived: 4,
  });
  assert.equal(evaluateClassUnlock('dulahan', dulahanProgress, false, []).unlocked, false);
  assert.equal(evaluateClassUnlock('dulahan', dulahanProgress, false, ['wave_40']).unlocked, true);
  assert.equal(evaluateClassUnlock('void_emperor', dulahanProgress, false, ['wave_40']).unlocked, false);
  assert.equal(evaluateClassUnlock('god_of_guardians', dulahanProgress, false, ['wave_40']).unlocked, false);

  // Verify expanded 39-achievement catalog & infinite apex waves (>= 60)
  const { ACHIEVEMENTS } = await import('./achievements');
  assert.equal(ACHIEVEMENTS.length, 39);
  assert.ok(waveTarget('void_emperor') >= 65);
  assert.ok(waveTarget('astral_herald') >= 50);

  // Verified Admin receives unrestricted access to ALL 29 classes and ALL 22 races individually
  const adminClasses = getUnlockedClassIds(EMPTY_RACE_PROGRESS, true);
  const adminRaces = getUnlockedRaceIds(EMPTY_RACE_PROGRESS, true);
  assert.equal(adminClasses.length, 29);
  assert.equal(adminRaces.length, 22);
  assert.equal(evaluateClassUnlock('dulahan', EMPTY_RACE_PROGRESS, true).unlocked, true);
  assert.equal(evaluateClassUnlock('dulahan', EMPTY_RACE_PROGRESS, true).unlockedByProgress, false);
  assert.equal(evaluateClassUnlock('void_emperor', EMPTY_RACE_PROGRESS, true).unlocked, true);
  assert.equal(evaluateClassUnlock('god_of_guardians', EMPTY_RACE_PROGRESS, true).unlocked, true);

  // Every ClassId and SubjectId yields finite, positive base stats
  for (const sid of Object.keys(SUBJECTS) as Array<keyof typeof SUBJECTS>) {
    for (const cid of Object.keys(CLASSES) as Array<keyof typeof CLASSES>) {
      const s = createInitialStats(sid, cid);
      assert.ok(Number.isFinite(s.maxHp) && s.maxHp > 0);
      assert.ok(Number.isFinite(s.attack) && s.attack > 0);
    }
  }
});

test('Bestiary & Waves include all 15 Monster Races and 24 Enemy Archetypes with spawn weights', async () => {
  const { RACE_DEFINITIONS, ENEMY_TYPE_CODEX, ARCHETYPE_DEFAULT_RACE } = await import('./bestiary');
  const { getWaveDifficultyProfile } = await import('./waves');
  const { getEnemyXpReward } = await import('./rules');

  assert.equal(Object.keys(RACE_DEFINITIONS).length, 15);
  assert.equal(Object.keys(ENEMY_TYPE_CODEX).length, 24);

  for (const newRace of ['plagueborn', 'abyssal_flora', 'shadow_kin', 'molten_forged', 'eldritch'] as const) {
    assert.ok(RACE_DEFINITIONS[newRace], `Missing monster race ${newRace}`);
  }

  const profileW14 = getWaveDifficultyProfile(14);
  const codexById = new Map(ENEMY_TYPE_CODEX.map((e) => [e.id, e]));
  for (const arch of ['blight_hound', 'thorn_stalker', 'dread_sentinel', 'umbral_reaver', 'slag_titan', 'void_eye'] as const) {
    assert.ok(codexById.get(arch), `Missing codex entry for ${arch}`);
    assert.ok(RACE_DEFINITIONS[ARCHETYPE_DEFAULT_RACE[arch]], `Invalid race mapping for ${arch}`);
    assert.ok(profileW14.archetypePool.includes(arch), `Archetype ${arch} must spawn by Wave 14`);
    assert.ok(getEnemyXpReward(arch, 'normal', 14) >= 1);
  }
});

test('Arenas Rebalance: Basalt Ruins stays 1.0 baseline while Foundry & Grove scale difficulty cleanly', async () => {
  const { INFINITE_ARENAS, INFINITE_ARENA_LIST } = await import('./arenas');

  assert.equal(INFINITE_ARENA_LIST.length, 7);

  const basalt = INFINITE_ARENAS.basalt_ruins;
  assert.equal(basalt.xpMultiplier, 1.0);
  assert.equal(basalt.shardMultiplier, 1.0);
  assert.equal(basalt.enemyHpMult, 1.0);
  assert.equal(basalt.enemyDamageMult, 1.0);
  assert.equal(basalt.bossHpMult, 1.0);
  assert.equal(basalt.hazardKind, 'none');

  for (const arenaId of [
    'molten_foundry',
    'fungal_grove',
    'obsidian_citadel',
    'eclipse_cathedral',
    'abyssal_throne',
  ] as const) {
    const arena = INFINITE_ARENAS[arenaId];
    assert.ok(arena.xpMultiplier >= 1.05);
    assert.ok(arena.shardMultiplier >= 1.05);
    assert.ok(arena.enemyHpMult > 1.1);
    assert.ok(arena.enemyDamageMult > 1.1);
    assert.ok(arena.spawnIntervalMult < 1.0);
    assert.ok(arena.attackCadenceMult < 1.0);
    assert.ok(arena.eliteChanceMult > 1.1);
    assert.ok(arena.bossHpMult > 1.15);
    assert.notEqual(arena.hazardKind, 'none');
  }

  assert.ok(
    INFINITE_ARENAS.abyssal_throne.bossHpMult > INFINITE_ARENAS.eclipse_cathedral.bossHpMult &&
      INFINITE_ARENAS.eclipse_cathedral.bossHpMult > INFINITE_ARENAS.obsidian_citadel.bossHpMult &&
      INFINITE_ARENAS.obsidian_citadel.bossHpMult > INFINITE_ARENAS.chaos.bossHpMult
  );

  const chaos = INFINITE_ARENAS.chaos;
  assert.equal(chaos.doubleBaseStats, true);
  assert.equal(chaos.chaosScalingIntervalWaves, 5);
  assert.ok(chaos.xpMultiplier >= 1.2);
});

test('CHAOS Arena: doubles ONLY Race+Class base deltas without doubling passives and scales enemy HP deterministically', async () => {
  const { applyPassiveMagics } = await import('./rules');
  const {
    CHAOS_SURGE_MAX_FACTOR,
    CHAOS_SURGE_MIN_FACTOR,
    applyChaosWaveHpScalingToEnemy,
    createMulberry32,
    rollChaosWaveHpFactor,
  } = await import('./chaos');

  const normalStats = createInitialStats('demon', 'pyromancer');
  const chaosStats = createInitialStats('demon', 'pyromancer', {
    doubleBaseContributions: true,
  });

  // Base neutral stats: attack=100, attackAmplify=0, maxHp=220, critRate=0.05, critDamage=2.0
  // Demon (+0.20 amp, +0.06 crit, +0.25 critDmg) + Pyromancer (+0.15 amp)
  // Normal amp = 0.35, Chaos amp = 0.70 (doubled deltas only, neutral 100 attack untouched)
  assert.ok(Math.abs(normalStats.attackAmplify - 0.35) < 0.001);
  assert.ok(Math.abs(chaosStats.attackAmplify - 0.70) < 0.001);
  assert.equal(normalStats.attack, 100);
  assert.equal(chaosStats.attack, 100);

  // Scholar (+10 attack, +1.0 hpRegen) + Wizard: only the +10 attack delta doubles (100 + 20 = 120)
  const scholarNormal = createInitialStats('scholar', 'wizard');
  const scholarChaos = createInitialStats('scholar', 'wizard', {
    doubleBaseContributions: true,
  });
  assert.equal(scholarChaos.attack - 100, (scholarNormal.attack - 100) * 2);
  assert.ok(Math.abs((scholarChaos.hpRegen - 0.5) - (scholarNormal.hpRegen - 0.5) * 2) < 0.01);

  // Applying passives afterwards adds flat normal increments without being doubled
  const ampBeforePassive = chaosStats.attackAmplify;
  applyPassiveMagics(chaosStats, [{ id: 'intelligence', level: 2 }]);
  assert.ok(Math.abs(chaosStats.attackAmplify - (ampBeforePassive + 0.18)) < 0.001);

  // Mulberry32 PRNG determinism & factor bounds
  const rngA = createMulberry32(987654321);
  const rngB = createMulberry32(987654321);
  for (let stage = 1; stage <= 6; stage++) {
    const fA = rollChaosWaveHpFactor(rngA, stage);
    const fB = rollChaosWaveHpFactor(rngB, stage);
    assert.equal(fA, fB);
    assert.ok(fA >= CHAOS_SURGE_MIN_FACTOR && fA <= CHAOS_SURGE_MAX_FACTOR);
  }

  // Idempotent per-stage scaling preserves HP ratio
  const enemy = { hp: 500, maxHp: 1000, chaosScaledStage: 0 };
  const applied = applyChaosWaveHpScalingToEnemy(enemy, 1.3, 1);
  assert.equal(applied, true);
  assert.equal(enemy.maxHp, 1300);
  assert.equal(enemy.hp, 650);
  assert.equal(enemy.chaosScaledStage, 1);

  const duplicateApplied = applyChaosWaveHpScalingToEnemy(enemy, 1.3, 1);
  assert.equal(duplicateApplied, false);
  assert.equal(enemy.maxHp, 1300);
});

test('Eclipse Sovereign Arquimago do 9º Círculo surpasses all bosses in stats and sets 10-frame aura config', async () => {
  const { BOSS_DEFINITIONS } = await import('./waves');
  const { ENEMY_ANIM_CONFIG, MIRROR_BOSS_AURA } = await import('./animation');

  const es = BOSS_DEFINITIONS.eclipse_sovereign;
  assert.equal(es.tierRoman, 'APEX SUPREMO • 9º CÍRCULO');
  assert.equal(es.baseHp, 68000);
  assert.equal(es.speed, 92);
  assert.equal(es.damage, 118);
  assert.equal(es.dmgMult, 3.8);
  assert.ok(es.primaryNamePt.includes('Lâminas do Eclipse') && es.primaryNamePt.includes('Estrela do Juízo'));
  assert.ok(es.specialNamePt.includes('Runas de Detonação') && es.specialNamePt.includes('Chuva de Monólitos'));

  for (const [id, def] of Object.entries(BOSS_DEFINITIONS)) {
    if (id === 'eclipse_sovereign') continue;
    assert.ok(es.baseHp > def.baseHp, `eclipse_sovereign baseHp must exceed ${id}`);
    assert.ok(es.speed > def.speed, `eclipse_sovereign speed must exceed ${id}`);
    assert.ok(es.damage > def.damage, `eclipse_sovereign damage must exceed ${id}`);
    assert.ok(es.dmgMult > def.dmgMult, `eclipse_sovereign dmgMult must exceed ${id}`);
  }

  assert.deepEqual(ENEMY_ANIM_CONFIG.eclipse_sovereign, {
    walkFrames: 10,
    deathFrames: 5,
    frameDuration: 0.085,
  });
  assert.deepEqual(MIRROR_BOSS_AURA.eclipse_sovereign, {
    glow: 'rgba(255, 42, 122, 0.38)',
    hpColor: '#ff387d',
  });
});

test('Summon Classes Rework: computeSummonAllyDamage scales with attack, amplify, level, and summonDamageMult', async () => {
  const { computeSummonAllyDamage, createInitialStats } = await import('./rules');
  const { CLASSES, ELEMENTALIST_CONTRACTS } = await import('./subjects');

  const wiz = createInitialStats('human', 'wizard');
  const elem = createInitialStats('human', 'elementalist');
  const sum = createInitialStats('human', 'summoner');
  const lich = createInitialStats('human', 'lich');
  const art = createInitialStats('human', 'artificer');
  const chrono = createInitialStats('human', 'chronomancer');

  assert.ok(elem.summonDamageMult >= 1.45);
  assert.ok(lich.summonDamageMult >= 1.35);
  assert.ok(art.summonDamageMult >= 1.35);
  assert.ok(sum.summonDamageMult >= 1.3 && sum.bonusSummonCap >= 1);
  assert.ok(chrono.summonDamageMult >= 1.2 && chrono.summonDurationMult >= 1.25);

  const lv1Dmg = computeSummonAllyDamage(100, wiz, 1);
  const lv10ElemDmg = computeSummonAllyDamage(100, elem, 10, 1.25);
  assert.ok(lv1Dmg >= 100);
  assert.ok(lv10ElemDmg > lv1Dmg * 2.2, `Expected strong late-game summon scaling, got ${lv10ElemDmg}`);

  assert.ok((CLASSES.lich.activeSkill?.cooldown || 99) <= 9);
  assert.ok((CLASSES.summoner.activeSkill?.cooldown || 99) <= 8);
  assert.ok((CLASSES.elementalist.activeSkill?.cooldown || 99) <= 8);
  assert.ok((CLASSES.artificer.activeSkill?.cooldown || 99) <= 9);

  const godSpirit = ELEMENTALIST_CONTRACTS.find((c) => c.id === 'god_of_spirits');
  assert.ok(godSpirit && godSpirit.damage >= 500);
});

test('Accessibility & Account Preferences: sanitizeUserPreferences, mergeUserPreferences, and FONT_SCALE_OPTIONS', async () => {
  const {
    DEFAULT_USER_PREFERENCES,
    FONT_SCALE_FACTORS,
    FONT_SCALE_OPTIONS,
    mergeUserPreferences,
    sanitizeFontScale,
    sanitizeUserPreferences,
  } = await import('./uiSettings');

  assert.equal(FONT_SCALE_OPTIONS.length, 4);
  assert.equal(FONT_SCALE_FACTORS.normal, 1.0);
  assert.equal(FONT_SCALE_FACTORS.xxlarge, 1.45);
  assert.equal(sanitizeFontScale('invalid_preset'), 'normal');
  assert.equal(sanitizeFontScale('xlarge'), 'xlarge');

  const dirty = sanitizeUserPreferences({
    selectedSubject: 'nonexistent_race' as never,
    selectedClass: 'nonexistent_class' as never,
    selectedArenaId: 'unknown_arena' as never,
    fontScale: 'large',
    tutorialCompleted: true,
    updatedAtMs: -50,
  });
  assert.equal(dirty.selectedSubject, 'human');
  assert.equal(dirty.selectedClass, 'wizard');
  assert.equal(dirty.selectedArenaId, 'basalt_ruins');
  assert.equal(dirty.fontScale, 'large');
  assert.equal(dirty.tutorialCompleted, true);
  assert.equal(dirty.updatedAtMs, 0);

  const localOld = sanitizeUserPreferences({
    ...DEFAULT_USER_PREFERENCES,
    fontScale: 'normal',
    tutorialCompleted: true,
    updatedAtMs: 100,
  });
  const remoteNew = sanitizeUserPreferences({
    ...DEFAULT_USER_PREFERENCES,
    fontScale: 'xxlarge',
    tutorialCompleted: false,
    updatedAtMs: 200,
  });
  const merged = mergeUserPreferences(localOld, remoteNew);
  assert.equal(merged.fontScale, 'xxlarge');
  assert.equal(merged.tutorialCompleted, true);
});

test('Gamepad Compatibility: detects Xbox, PlayStation DualSense/DualShock, Switch & decodes POV axes[9]', async () => {
  const { decodePovHatAxis, detectGamepadVendor } = await import('./gamepad');

  assert.equal(
    detectGamepadVendor('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'),
    'playstation'
  );
  assert.equal(detectGamepadVendor('Sony Interactive Entertainment Wireless Controller'), 'playstation');
  assert.equal(detectGamepadVendor('Xbox Wireless Controller (Vendor: 045e Product: 0b13)'), 'xbox');
  assert.equal(detectGamepadVendor('Nintendo Switch Pro Controller (Vendor: 057e Product: 2009)'), 'nintendo');
  assert.equal(detectGamepadVendor('USB Generic Arcade Stick'), 'generic');

  // Neutral resting value on Linux DualSense (3.2857) must NOT trigger any D-Pad direction
  assert.deepEqual(decodePovHatAxis(3.2857), { up: false, down: false, left: false, right: false });
  assert.deepEqual(decodePovHatAxis(Number.NaN), { up: false, down: false, left: false, right: false });

  // Cardinal POV directions
  assert.deepEqual(decodePovHatAxis(-1.0), { up: true, down: false, left: false, right: false });
  assert.deepEqual(decodePovHatAxis(-0.4285), { up: false, down: false, left: false, right: true });
  assert.deepEqual(decodePovHatAxis(0.1428), { up: false, down: true, left: false, right: false });
  assert.deepEqual(decodePovHatAxis(0.7142), { up: false, down: false, left: true, right: false });
});

test('Tutorial Catalog: covers all 4 onboarding chapters cleanly', async () => {
  const { TUTORIAL_CHAPTERS } = await import('./tutorialData');
  assert.equal(TUTORIAL_CHAPTERS.length, 4);
  for (const ch of TUTORIAL_CHAPTERS) {
    assert.ok(ch.headlinePt.length > 0);
    assert.ok(ch.cards.length >= 2);
  }
});

test('Admin Sandbox isolation: isAdminOnlyClass returns true ONLY for god_of_guardians', async () => {
  const { CLASSES } = await import('./subjects');
  const { isAdminOnlyClass } = await import('./raceProgression');
  const allClassIds = Object.keys(CLASSES) as Array<keyof typeof CLASSES>;
  assert.equal(allClassIds.length, 29);

  for (const cid of allClassIds) {
    if (cid === 'god_of_guardians') {
      assert.equal(isAdminOnlyClass(cid), true);
    } else {
      assert.equal(isAdminOnlyClass(cid), false, `Class ${cid} must NOT be admin-only sandboxed`);
    }
  }
});

test('Account Persistence Round-Trip: achievements, dungeon save, progression, and match build payloads stay within Firestore bounds', async () => {
  const {
    sanitizeUserAchievementsPayload,
    parseUserAchievementsDoc,
    sanitizeUserDungeonSavePayload,
    parseUserDungeonSaveDoc,
    sanitizeFeaturedRunPayload,
    clampProgressionToFirestoreBounds,
  } = await import('./firestoreHelpers');
  const { ACHIEVEMENT_METRIC_KEYS, reconcileAchievementsState } = await import('./achievements');

  const achPayload = sanitizeUserAchievementsPayload('uid_test_1', {
    version: 1,
    metrics: {
      total_kills: 2500,
      total_chests: 35,
      best_wave: 28,
      best_survival_seconds: 1200,
      bosses_slain: 12,
      death_waves_survived: 4,
      divine_chests_opened: 3,
      black_market_trades: 9,
      spirits_contracted: 5,
      undead_raised: 60,
      berserker_triggers: 2,
      fusions_forged: 4,
      ember_wyrm_slain: 1,
    },
    unlockedIds: [],
    unlockedAt: {},
  });
  assert.equal(Object.keys(achPayload.metrics).length, ACHIEVEMENT_METRIC_KEYS.length);
  assert.ok(achPayload.unlockedIds.length > 0 && achPayload.unlockedIds.length <= 100);
  const parsedAch = parseUserAchievementsDoc(achPayload as unknown as Record<string, unknown>);
  assert.ok(parsedAch);
  assert.equal(parsedAch.metrics.best_wave, 28);
  assert.deepEqual(
    reconcileAchievementsState(parsedAch).unlockedIds.sort(),
    [...achPayload.unlockedIds].sort()
  );

  const dPayload = sanitizeUserDungeonSavePayload('uid_test_1', {
    version: 1,
    expeditionsCompleted: 3,
    expeditionsAttempted: 5,
    regionsCleared: ['buried_catacombs'],
    discoveredEvolutions: ['archwizard'],
    discoveredRelics: ['relic_1'],
    bossesDefeated: ['boss_crypt'],
    bestSoloScore: 14500,
    bestCoopScore: 0,
  });
  const parsedDungeon = parseUserDungeonSaveDoc(dPayload as unknown as Record<string, unknown>);
  assert.ok(parsedDungeon);
  assert.equal(parsedDungeon.expeditionsCompleted, 3);
  assert.equal(parsedDungeon.bestSoloScore, 14500);

  const feat = sanitizeFeaturedRunPayload('uid_test_1', 'bestWave', {
    runId: 'run_123',
    monstersSlain: 2500,
    totalDamageDealt: 1_500_000,
    bestWave: 28,
    durationSeconds: 1200,
    mode: 'infinite',
    matchDetails: {
      characterClass: 'sky',
      subject: 'human',
      bossesSlain: 5,
      highestHit: 42000,
      levelReached: 34,
      chestsOpened: 10,
      deathWavesSurvived: 3,
      activeSpells: [{ id: 'fireball', level: 7, infusions: ['aoe_expansion'], totalDamageDealt: 500000 }],
      fusedSpells: ['demon_equation'],
      items: [{ id: 'ruby_ring', namePt: 'Anel Rubi', level: 3, rarity: 'rare', kind: 'artifact' }],
      activePassives: [{ id: 'intelligence', level: 4 }],
      activeSkill: { id: 'sky_judgment', namePt: 'Julgamento Celeste', cooldown: 12 },
    },
  });
  assert.equal(feat.characterClass, 'sky');
  assert.equal(feat.waveReached, 28);
  assert.equal(feat.fusedSpells[0], 'demon_equation');

  const prog = clampProgressionToFirestoreBounds({
    bestWave: 28,
    totalKills: 2500,
    bossesSlain: 12,
    bestSurvivalSeconds: 1200,
    fusionsForged: 4,
    totalChests: 35,
    deathWavesSurvived: 4,
    achievementsUnlocked: achPayload.unlockedIds.length,
    dungeonClears: 3,
  });
  assert.equal(prog.dungeonClears, 3);
  assert.equal(prog.achievementsUnlocked, achPayload.unlockedIds.length);
});

test('resolveBlackMarketServiceEffect aligns heal, shield, abyssal pact sacrifice/duration, and purify cooldown reduction with BLACK_MARKET_SERVICES', async () => {
  const { BLACK_MARKET_SERVICES, resolveBlackMarketServiceEffect } = await import('./loot');

  assert.ok(BLACK_MARKET_SERVICES.heal_potion.descriptionPt.includes('22%'));
  assert.ok(BLACK_MARKET_SERVICES.shield_temper.descriptionPt.includes('+55'));
  assert.ok(BLACK_MARKET_SERVICES.abyssal_pact.descriptionPt.includes('10%') && BLACK_MARKET_SERVICES.abyssal_pact.descriptionPt.includes('25s'));
  assert.ok(BLACK_MARKET_SERVICES.purify_elixir.descriptionPt.includes('35%') && BLACK_MARKET_SERVICES.purify_elixir.descriptionPt.includes('12%'));

  const base = {
    hp: 100,
    maxHp: 200,
    shield: 10,
    maxShield: 20,
    abyssalPactTimer: 0,
    activeSkillCooldown: 12,
    playerSlowTimer: 3,
    playerInvulnTimer: 0,
  };

  const healed = resolveBlackMarketServiceEffect('heal_potion', base);
  assert.equal(healed.hp, 144); // 100 + 22% of 200 (44)

  const shielded = resolveBlackMarketServiceEffect('shield_temper', base);
  assert.equal(shielded.maxShield, 55);
  assert.equal(shielded.shield, 55);

  const pact = resolveBlackMarketServiceEffect('abyssal_pact', base);
  assert.equal(pact.hp, 90); // 100 - 10% current HP
  assert.equal(pact.abyssalPactTimer, 25);

  // Sacrifice never self-kills even at 1 HP
  const lowHpPact = resolveBlackMarketServiceEffect('abyssal_pact', { ...base, hp: 1 });
  assert.equal(lowHpPact.hp, 1);
  assert.equal(lowHpPact.abyssalPactTimer, 25);

  const purified = resolveBlackMarketServiceEffect('purify_elixir', base);
  assert.equal(purified.playerSlowTimer, 0);
  assert.ok(Math.abs(purified.activeSkillCooldown - 7.8) < 1e-6); // 35% cooldown reduction
  assert.equal(purified.hp, 124); // 100 + 12% of 200 (24)
  assert.ok(purified.playerInvulnTimer >= 0.8);
});


