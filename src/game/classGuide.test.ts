import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, SUBJECTS } from './subjects';
import { BASE_SPELLS, PASSIVE_MAGICS } from './spells';
import {
  CLASS_GUIDE_ENTRIES,
  computeEffectiveActiveCooldown,
  filterClassGuideEntries,
  getClassGuideCoreRules,
  getClassGuideList,
} from './classGuide';
import type { ClassId } from './types';

test('CLASS_GUIDE_ENTRIES covers every defined class with accurate cooldown and valid synergy IDs', () => {
  const classIds = Object.keys(CLASSES) as ClassId[];
  assert.equal(Object.keys(CLASS_GUIDE_ENTRIES).length, classIds.length);

  for (const id of classIds) {
    const classDef = CLASSES[id];
    const entry = CLASS_GUIDE_ENTRIES[id];
    assert.ok(entry, `Missing guide entry for class "${id}"`);
    assert.equal(entry.classId, id);
    assert.ok(entry.roleLabelPt.trim().length > 4, `Empty roleLabelPt for "${id}"`);
    assert.ok(entry.innateStatSummaryPt.trim().length > 3, `Empty innateStatSummaryPt for "${id}"`);
    assert.ok(entry.innateMechanicPt.trim().length > 12, `Empty innateMechanicPt for "${id}"`);
    assert.ok(entry.activeSkillDetailsPt.trim().length > 15, `Empty activeSkillDetailsPt for "${id}"`);
    assert.ok(entry.metaStrategyPt.trim().length > 20, `Empty metaStrategyPt for "${id}"`);
    assert.equal(
      entry.activeCooldownBase,
      classDef.activeSkill?.cooldown ?? 10,
      `Mismatched base active cooldown for "${id}"`
    );

    assert.ok(entry.recommendedRaces.length >= 2, `Expected >=2 races for "${id}"`);
    for (const raceId of entry.recommendedRaces) {
      assert.ok(SUBJECTS[raceId], `Invalid race ID "${raceId}" in class "${id}"`);
    }

    assert.ok(entry.recommendedPassives.length >= 2, `Expected >=2 passives for "${id}"`);
    for (const passiveId of entry.recommendedPassives) {
      assert.ok(PASSIVE_MAGICS[passiveId], `Invalid passive ID "${passiveId}" in class "${id}"`);
    }

    assert.ok(entry.recommendedSpells.length >= 2, `Expected >=2 spells for "${id}"`);
    for (const spellId of entry.recommendedSpells) {
      assert.ok(BASE_SPELLS[spellId], `Invalid spell ID "${spellId}" in class "${id}"`);
    }
  }
});

test('computeEffectiveActiveCooldown matches engine 50% CDR efficiency and 3.5s minimum floor', () => {
  assert.equal(computeEffectiveActiveCooldown(10, 0), 10);
  assert.equal(computeEffectiveActiveCooldown(10, 0.5), 7.5);
  assert.equal(computeEffectiveActiveCooldown(8, 0.7), 5.2);
  assert.equal(computeEffectiveActiveCooldown(4, 0.7), 3.5);
});

test('getClassGuideList & filterClassGuideEntries filter accurately by tier, search query, and admin meta visibility', () => {
  const list = getClassGuideList();
  assert.equal(list.length, Object.keys(CLASSES).length);

  const starters = filterClassGuideEntries(list, { tier: 'starter' });
  const expansions = filterClassGuideEntries(list, { tier: 'expansion' });
  const admins = filterClassGuideEntries(list, { tier: 'admin' });

  assert.equal(starters.length, 10);
  assert.equal(expansions.length, 18);
  assert.equal(admins.length, 1);

  const lichMatches = filterClassGuideEntries(list, { query: 'Sacrifício Necrótico' });
  assert.equal(lichMatches.length, 1);
  assert.equal(lichMatches[0].classId, 'lich');

  const critAccentInsensitive = filterClassGuideEntries(list, { query: 'critico garantido' });
  assert.ok(critAccentInsensitive.some((e) => e.classId === 'inquisitor'));
  assert.ok(critAccentInsensitive.some((e) => e.classId === 'void_emperor'));

  // Non-admins should not match hidden metaStrategyPt text or see Meta core rule
  const hiddenMetaMatches = filterClassGuideEntries(list, { query: 'Meta único', includeMeta: false });
  assert.equal(hiddenMetaMatches.length, 0);
  const adminMetaMatches = filterClassGuideEntries(list, { query: 'Meta único', includeMeta: true });
  assert.equal(adminMetaMatches.length, 1);
  assert.equal(adminMetaMatches[0].classId, 'elementalist');

  const nonAdminRules = getClassGuideCoreRules(false);
  const adminRules = getClassGuideCoreRules(true);
  assert.equal(nonAdminRules.length, 3);
  assert.equal(adminRules.length, 3);
  assert.equal(nonAdminRules.some((r) => /meta/i.test(r.titlePt) || /meta/i.test(r.bodyPt)), false);
  assert.equal(adminRules.some((r) => /Como Montar o Meta/i.test(r.titlePt)), true);
});
