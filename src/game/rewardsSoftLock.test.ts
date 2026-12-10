import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ALL_LOOT_ITEMS,
  blackMarketRecycleItem,
  blackMarketUpgradeItem,
  canAcquireItem,
  computeCompensatoryChestReward,
  createInventoryItem,
  DIVINE_ARTIFACTS,
  enforceInventoryStackCaps,
  getItemMaxStacks,
  getItemStackCount,
  getUpgradeCost,
  RELIC_ITEMS,
  rollChestPayload,
  SUPPORT_ITEMS,
} from './loot';
import {
  createInitialStats,
  generateUpgradeOptions,
  getAvailableFusions,
} from './rules';
import { BASE_SPELLS, FUSION_RECIPES, PASSIVE_MAGIC_LIST } from './spells';
import { ActivePassiveMagic, ActiveSpell, ChestOpenPayload, InventoryItem, ItemRarity, SpellId } from './types';
import {
  DUNGEON_UPGRADE_POOL,
  generateDungeonLevelUpChoices,
} from './dungeon/progression';
import { DungeonSimulation } from './dungeon/simulation';
import { ChestModal } from '../components/ChestModal';
import { LevelUpModal } from '../components/LevelUpModal';

function buildMaxedInventoryForRarities(rarities: ItemRarity[]): InventoryItem[] {
  const raritySet = new Set(rarities);
  const items: InventoryItem[] = [];
  for (const def of Object.values(ALL_LOOT_ITEMS)) {
    if (!raritySet.has(def.rarity)) continue;
    for (let s = 0; s < def.maxStacks; s++) {
      items.push(createInventoryItem(def, def.rarity === 'divine' ? 'divine' : 'epic', s));
    }
  }
  return items;
}

// 1. Baú comum com itens elegíveis disponíveis -> entrega normal
test('1. Baú comum com itens elegíveis entrega recompensas normais sem duplicatas', () => {
  const payload = rollChestPayload('common', [], 15, () => 0.99);
  assert.equal(payload.chestTier, 'common');
  assert.equal(payload.isCompensatoryFallback, false);
  assert.equal(payload.items.length, 2);
  assert.equal(new Set(payload.items.map((i) => i.id)).size, 2);
  assert.ok(payload.items.every((i) => i.rarity !== 'divine' && i.origin === 'chest'));
  assert.ok(payload.openingId && payload.openingId.startsWith('opening_common_'));
});

// 2. Baú divino com relíquias divinas elegíveis disponíveis -> entrega normalmente
test('2. Baú divino com relíquias divinas elegíveis oferece escolhas divinas exclusivas', () => {
  const payload = rollChestPayload('divine', [], 120, () => 0.35);
  assert.equal(payload.chestTier, 'divine');
  assert.equal(payload.effectiveRarity, 'divine');
  assert.equal(payload.cascadedFromTier, undefined);
  assert.equal(payload.isCompensatoryFallback, false);
  assert.equal(payload.items.length, 3);
  assert.equal(payload.requiresChoice, true);
  assert.ok(payload.items.every((i) => i.rarity === 'divine' && i.kind === 'divine_artifact'));
});

// 3. Baú divino com todas as relíquias divinas já no máximo -> cai para Lendária
test('3. Baú divino com divinas esgotadas cai automaticamente para Lendária', () => {
  const owned = buildMaxedInventoryForRarities(['divine']);
  const payload = rollChestPayload('divine', owned, 200, () => 0.4);
  assert.equal(payload.chestTier, 'divine');
  assert.equal(payload.effectiveRarity, 'legendary');
  assert.equal(payload.cascadedFromTier, 'divine');
  assert.equal(payload.isCompensatoryFallback, false);
  assert.ok(payload.items.length >= 1);
  assert.ok(payload.items.every((i) => i.rarity === 'legendary'));
  assert.equal(new Set(payload.items.map((i) => i.id)).size, payload.items.length);
});

// 4. Baú divino com relíquias divinas e lendárias esgotadas -> cai para Épica
test('4. Baú divino com divinas e lendárias esgotadas cai automaticamente para Épica', () => {
  const owned = buildMaxedInventoryForRarities(['divine', 'legendary']);
  const payload = rollChestPayload('divine', owned, 240, () => 0.4);
  assert.equal(payload.chestTier, 'divine');
  assert.equal(payload.effectiveRarity, 'epic');
  assert.equal(payload.cascadedFromTier, 'divine');
  assert.equal(payload.isCompensatoryFallback, false);
  assert.equal(payload.items.length, 3);
  assert.ok(payload.items.every((i) => i.rarity === 'epic'));
  assert.equal(new Set(payload.items.map((i) => i.id)).size, 3);
});

// 5. Baú divino com divinas, lendárias e épicas esgotadas -> cai para Rara
test('5. Baú divino com divinas, lendárias e épicas esgotadas cai automaticamente para Rara', () => {
  const owned = buildMaxedInventoryForRarities(['divine', 'legendary', 'epic']);
  const payload = rollChestPayload('divine', owned, 280, () => 0.4);
  assert.equal(payload.chestTier, 'divine');
  assert.equal(payload.effectiveRarity, 'rare');
  assert.equal(payload.cascadedFromTier, 'divine');
  assert.equal(payload.isCompensatoryFallback, false);
  assert.equal(payload.items.length, 3);
  assert.ok(payload.items.every((i) => i.rarity === 'rare'));
  assert.equal(new Set(payload.items.map((i) => i.id)).size, 3);
});

// 6. Baú divino com todas até Raras esgotadas -> cai para Comum
test('6. Baú divino com todas até Raras esgotadas cai automaticamente para Comum', () => {
  const owned = buildMaxedInventoryForRarities(['divine', 'legendary', 'epic', 'rare']);
  const payload = rollChestPayload('divine', owned, 320, () => 0.4);
  assert.equal(payload.chestTier, 'divine');
  assert.equal(payload.effectiveRarity, 'common');
  assert.equal(payload.cascadedFromTier, 'divine');
  assert.equal(payload.isCompensatoryFallback, false);
  assert.equal(payload.items.length, 3);
  assert.ok(payload.items.every((i) => i.rarity === 'common'));
  assert.equal(new Set(payload.items.map((i) => i.id)).size, 3);
});

// 7. Baú divino com TODAS as recompensas de todas as raridades esgotadas -> fallback compensatório sem modal/soft-lock
test('7. Baú divino com TODAS as raridades esgotadas ativa fallback compensatório sem modal vazio', () => {
  const owned = buildMaxedInventoryForRarities(['divine', 'legendary', 'epic', 'rare', 'common']);
  const payload = rollChestPayload('divine', owned, 400, () => 0.5);
  assert.equal(payload.chestTier, 'divine');
  assert.equal(payload.items.length, 0);
  assert.equal(payload.requiresChoice, false);
  assert.equal(payload.isCompensatoryFallback, true);
  assert.ok(payload.bonusShards >= 125);

  const comp = computeCompensatoryChestReward('divine', 300, 100, payload.bonusShards);
  assert.ok(comp.shards >= 125);
  assert.equal(comp.healAmount, 150);
  assert.equal(comp.shieldAmount, 60);

  // Even at full HP, shards are strictly > 0 and beneficial
  const fullHpComp = computeCompensatoryChestReward('divine', 220, 0, payload.bonusShards);
  assert.ok(fullHpComp.shards >= 125);
});

// 8. Baú comum/raro/épico com todas as recompensas elegíveis esgotadas -> fallback seguro sem soft-lock
test('8. Baús comum, raro e épico com todos os pools esgotados geram fallback seguro sem soft-lock', () => {
  const owned = buildMaxedInventoryForRarities(['divine', 'legendary', 'epic', 'rare', 'common']);
  for (const tier of ['common', 'rare', 'epic'] as const) {
    const payload = rollChestPayload(tier, owned, 500, () => 0.5);
    assert.equal(payload.items.length, 0);
    assert.equal(payload.requiresChoice, false);
    assert.equal(payload.isCompensatoryFallback, true);
    const comp = computeCompensatoryChestReward(tier, 250, 50, payload.bonusShards);
    assert.ok(comp.shards > 0);
    assert.ok(comp.healAmount > 0);
  }
});

// 9. Relíquia única já possuída -> nunca oferecida novamente
test('9. Relíquia única já possuída nunca volta a ser elegível nem sorteada', () => {
  const uniqueRelic = RELIC_ITEMS.find((r) => r.maxStacks === 1)!;
  const divineRelic = DIVINE_ARTIFACTS[0];
  const owned = [
    createInventoryItem(uniqueRelic, 'rare', 10),
    createInventoryItem(divineRelic, 'divine', 20),
  ];

  assert.equal(canAcquireItem(owned, uniqueRelic.id), false);
  assert.equal(canAcquireItem(owned, divineRelic.id), false);

  for (let i = 0; i < 20; i++) {
    const rPayload = rollChestPayload('rare', owned, 100 + i, () => 0.001);
    assert.equal(rPayload.items.some((it) => it.id === uniqueRelic.id), false);
    const dPayload = rollChestPayload('divine', owned, 100 + i);
    assert.equal(dPayload.items.some((it) => it.id === divineRelic.id), false);
  }
});

// 10. Relíquia stackável abaixo do máximo -> elegível; ao atingir o máximo -> removida
test('10. Item stackável abaixo do máximo é elegível e ao atingir maxStacks é bloqueado', () => {
  const stackable = SUPPORT_ITEMS.find((s) => s.maxStacks === 2)!;
  const allOtherNonDivineMaxed = buildMaxedInventoryForRarities(['legendary', 'epic', 'rare', 'common']).filter(
    (it) => it.id !== stackable.id
  );

  // 0/2 -> eligible
  assert.equal(canAcquireItem(allOtherNonDivineMaxed, stackable.id), true);
  const firstOpen = rollChestPayload('common', allOtherNonDivineMaxed, 50, () => 0.9);
  assert.equal(firstOpen.items.length, 1);
  assert.equal(firstOpen.items[0].id, stackable.id);

  // 1/2 -> still eligible
  const withOneStack = [...allOtherNonDivineMaxed, firstOpen.items[0]];
  assert.equal(getItemStackCount(withOneStack, stackable.id), 1);
  assert.equal(canAcquireItem(withOneStack, stackable.id), true);
  const secondOpen = rollChestPayload('common', withOneStack, 60, () => 0.9);
  assert.equal(secondOpen.items.length, 1);
  assert.equal(secondOpen.items[0].id, stackable.id);

  // 2/2 -> hits maxStacks -> no longer offered; falls back cleanly!
  const withTwoStacks = [...withOneStack, secondOpen.items[0]];
  assert.equal(getItemStackCount(withTwoStacks, stackable.id), 2);
  assert.equal(canAcquireItem(withTwoStacks, stackable.id), false);
  const thirdOpen = rollChestPayload('common', withTwoStacks, 70, () => 0.9);
  assert.equal(thirdOpen.items.length, 0);
  assert.equal(thirdOpen.isCompensatoryFallback, true);
});

// 11. Abertura de dois baús consecutivos em sequência (incluindo item guardado no inventário)
test('11. Dois baús consecutivos (item único guardado no inventário -> 2º baú) usam estado atualizado e openingId distinto', () => {
  // Isolate a state where exactly 1 unique item remains eligible so Chest #1 shows single-item "GUARDAR NO INVENTÁRIO"
  const targetA = DIVINE_ARTIFACTS[0];
  const targetB = RELIC_ITEMS.find((r) => r.rarity === 'legendary')!;
  const allExceptAAndB = buildMaxedInventoryForRarities(['divine', 'legendary', 'epic', 'rare', 'common']).filter(
    (it) => it.id !== targetA.id && it.id !== targetB.id
  );

  // Chest 1: Divine chest sees only targetA (single choice -> "GUARDAR NO INVENTÁRIO")
  const chest1 = rollChestPayload('divine', allExceptAAndB, 100);
  assert.equal(chest1.items.length, 1);
  assert.equal(chest1.items[0].id, targetA.id);
  assert.equal(chest1.requiresChoice, false);

  // Simulate saving Chest 1 item into inventory with stack cap enforcement
  const inventoryAfterChest1 = enforceInventoryStackCaps([...allExceptAAndB, { ...chest1.items[0] }]);
  assert.equal(canAcquireItem(inventoryAfterChest1, targetA.id), false);

  // Chest 2 immediately after: Divine pool now empty -> cascades to targetB (Legendary), NEVER re-offering targetA
  const chest2 = rollChestPayload('divine', inventoryAfterChest1, 102);
  assert.notEqual(chest2.openingId, chest1.openingId);
  assert.equal(chest2.effectiveRarity, 'legendary');
  assert.equal(chest2.items.length, 1);
  assert.equal(chest2.items[0].id, targetB.id);
  assert.equal(chest2.items.some((i) => i.id === targetA.id), false);

  // Chest 3 after claiming targetB -> compensatory fallback cleanly!
  const inventoryAfterChest2 = enforceInventoryStackCaps([...inventoryAfterChest1, { ...chest2.items[0] }]);
  const chest3 = rollChestPayload('divine', inventoryAfterChest2, 104);
  assert.equal(chest3.items.length, 0);
  assert.equal(chest3.isCompensatoryFallback, true);
});

// 12. Subida de nível com todas as magias e passivas no máximo -> nunca retorna lista vazia
test('12. Level up com todas as magias e passivas no máximo gera stat_boon e Dungeon gera fallback infinito', () => {
  const allBaseIds = (Object.keys(BASE_SPELLS) as SpellId[]).filter((id) => !BASE_SPELLS[id].isFusion);
  const maxedSpells: ActiveSpell[] = allBaseIds.slice(0, 6).map((id) => ({
    id,
    level: BASE_SPELLS[id].maxLevel,
    lastCastTime: 0,
    cooldownTimer: 0,
    infusions: ['aoe_expansion', 'velocity_surge', 'split_fork'],
  }));
  const maxedPassives: ActivePassiveMagic[] = PASSIVE_MAGIC_LIST.map((p) => ({
    id: p.id,
    level: p.maxLevel,
  }));
  const allFusionIds = FUSION_RECIPES.map((r) => r.id);

  const options = generateUpgradeOptions(
    maxedSpells,
    allFusionIds,
    createInitialStats('human', 'wizard'),
    4,
    maxedPassives
  );
  assert.equal(options.length, 4);
  assert.ok(options.every((o) => o.type === 'stat_boon'));

  // Dungeon level-up with all compatible pool entries maxed at rank 5 must still yield non-empty boons
  const sim = new DungeonSimulation({
    runId: 'softlock_test_1',
    sessionMode: 'solo',
    regionId: 'fungal_forest',
    difficulty: 'normal',
    players: [{ id: 'p1', name: 'Hero', archetypeId: 'wizard', subjectId: 'human' }],
    seed: 42,
  });
  const dPlayer = sim.state.players[0];
  for (const entry of DUNGEON_UPGRADE_POOL) {
    dPlayer.upgradeRanks[entry.id] = 5;
  }
  const dungeonChoices = generateDungeonLevelUpChoices(dPlayer);
  assert.ok(dungeonChoices.length >= 1, 'Dungeon level-up must never return an empty choice list');
});

// 13. Sistema de fusões com ingredientes no nível máximo -> fusão continua elegível!
test('13. Fusão continua elegível mesmo quando as magias ingredientes atingem o nível máximo', () => {
  const recipe = FUSION_RECIPES[0]; // demon_equation: fireball (max 7) + energy_bolt (max 7)
  const activeSpells: ActiveSpell[] = [
    { id: recipe.primarySpell, level: BASE_SPELLS[recipe.primarySpell].maxLevel, lastCastTime: 0, cooldownTimer: 0 },
    { id: recipe.secondarySpell, level: BASE_SPELLS[recipe.secondarySpell].maxLevel, lastCastTime: 0, cooldownTimer: 0 },
  ];

  const fusions = getAvailableFusions(activeSpells, []);
  assert.ok(fusions.includes(recipe.id), 'Maxed ingredients must unlock fusion, never disqualify it');

  const opts = generateUpgradeOptions(activeSpells, [], createInitialStats(), 4, []);
  assert.ok(opts.some((o) => o.type === 'fusion' && o.fusionId === recipe.id));
});

// 14. Mercado Negro com itens no máximo ou fragmentos insuficientes -> bloqueio consistente
test('14. Mercado Negro revalida nível máximo, limite de stack e fragmentos antes de aprovar compra', () => {
  const itemDef = RELIC_ITEMS[0]; // maxLevel: 5, maxStacks: 1
  const maxedItem: InventoryItem = {
    ...createInventoryItem(itemDef, 'rare', 10),
    level: itemDef.maxLevel,
  };

  // Max level blocked
  const maxFail = blackMarketUpgradeItem([maxedItem], maxedItem.uid, 9999, 10);
  assert.equal(maxFail.success, false);

  // Insufficient shards blocked
  const lvl1Item = createInventoryItem(itemDef, 'rare', 10);
  const cost = getUpgradeCost(lvl1Item, 1);
  const shardFail = blackMarketUpgradeItem([lvl1Item], lvl1Item.uid, cost - 1, 1);
  assert.equal(shardFail.success, false);

  // Over-stack forged inventory rejected cleanly for upgrade, recycle still safe
  const forgedOverStack = [
    createInventoryItem(itemDef, 'rare', 10),
    createInventoryItem(itemDef, 'rare', 11),
  ];
  assert.equal(blackMarketUpgradeItem(forgedOverStack, forgedOverStack[0].uid, 9999, 1).success, false);
  assert.equal(blackMarketRecycleItem(forgedOverStack, forgedOverStack[0].uid).success, true);
});

// 15. Proteção de camada UI: payload vazio não renderiza modal preso nem botão de pular/recusar
test('15. Camada UI protege contra payload/opções vazios, exibe stacks corretamente e não possui botão de pular', () => {
  const emptyPayload: ChestOpenPayload = {
    openingId: 'empty_test_1',
    chestTier: 'divine',
    items: [],
    bonusShards: 125,
    isCompensatoryFallback: true,
    requiresChoice: false,
  };
  const emptyChestHtml = renderToStaticMarkup(
    React.createElement(ChestModal, {
      payload: emptyPayload,
      inventory: [],
      onClaim: () => {},
    })
  );
  assert.equal(emptyChestHtml, '', 'Empty ChestPayload must never render an empty modal');

  const emptyLevelHtml = renderToStaticMarkup(
    React.createElement(LevelUpModal, {
      level: 10,
      options: [],
      onSelect: () => {},
    })
  );
  assert.equal(emptyLevelHtml, '', 'Empty LevelUp options must never render an empty modal');

  // Valid cascaded chest renders localized rarity + stack counts + zero skip/ignore buttons
  const ownedDivine = buildMaxedInventoryForRarities(['divine']);
  const cascadedPayload = rollChestPayload('divine', ownedDivine, 180, () => 0.4);
  const validHtml = renderToStaticMarkup(
    React.createElement(ChestModal, {
      payload: cascadedPayload,
      inventory: ownedDivine,
      onClaim: () => {},
    })
  );
  assert.ok(validHtml.includes('data-testid="chest-modal"'));
  assert.ok(validHtml.includes('Lendário'), 'Cascaded Legendary item must show accurate Lendário rarity badge');
  assert.ok(validHtml.includes('Stack 0/1'), 'Stack current/max must be clearly rendered');
  assert.equal(/pular|recusar|ignorar|skip/i.test(validHtml), false, 'Must NEVER render a skip/refuse reward button');
  assert.equal(getItemMaxStacks('divine_crown_of_sol'), 1);
});
