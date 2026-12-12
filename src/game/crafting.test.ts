import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCraftCost,
  canCraftItem,
  CRAFT_RECIPE_LIST,
  CRAFT_RECIPES,
  getPickaxeTierStats,
} from './crafting';

test('crafting catalog provides 49+ distinct supply and gear recipes with zero shields', () => {
  assert.ok(CRAFT_RECIPE_LIST.length >= 49);
  assert.ok(CRAFT_RECIPE_LIST.some((r) => r.category === 'supply'));
  assert.ok(CRAFT_RECIPE_LIST.some((r) => r.category === 'gear'));
  assert.ok(CRAFT_RECIPES.ship_fuel);
  assert.equal(CRAFT_RECIPES.ship_fuel.cost.ferrite, 5);
  assert.ok(CRAFT_RECIPES.reinforced_hull_core);
  assert.ok(CRAFT_RECIPES.chrono_pickaxe_mod);
  assert.ok(CRAFT_RECIPES.nanite_suit_weave);
  assert.ok(CRAFT_RECIPES.timber_bio_fuel);
  assert.ok(CRAFT_RECIPES.campfire_rations);
  assert.ok(CRAFT_RECIPES.timber_survival_kit);
  for (const r of CRAFT_RECIPE_LIST) {
    assert.equal(/shield/i.test(r.name), false, `Unexpected shield item: ${r.name}`);
    assert.equal(/shield/i.test(r.shortDesc), false, `Unexpected shield desc: ${r.id}`);
  }
});

test('canCraftItem validates all 7 resource types and prevents crafting duplicate permanent upgrades', () => {
  const stock = { ferrite: 12, tritium: 8, quantum: 3, copper: 4, gold: 3, uranium: 1, wood: 6 };
  assert.equal(canCraftItem(stock, 'ship_fuel', []), true);
  assert.equal(canCraftItem(stock, 'trail_rations', []), true);
  assert.equal(canCraftItem(stock, 'timber_bio_fuel', []), true);
  assert.equal(canCraftItem(stock, 'titanium_pickaxe', []), true);
  assert.equal(canCraftItem(stock, 'titanium_pickaxe', ['titanium_pickaxe']), false);
  assert.equal(canCraftItem({ ferrite: 12, tritium: 8, quantum: 3, copper: 0 }, 'titanium_pickaxe', []), false);
  assert.equal(canCraftItem({ ferrite: 12, tritium: 8, quantum: 3, wood: 2 }, 'timber_bio_fuel', []), false);
  // Supplies can always be crafted again
  assert.equal(canCraftItem(stock, 'trail_rations', ['titanium_pickaxe']), true);
  assert.equal(canCraftItem({ ferrite: 1, tritium: 0, quantum: 0 }, 'trail_rations', []), false);
});

test('applyCraftCost deducts exact recipe costs including new ores and wood', () => {
  const stock = { ferrite: 15, tritium: 10, quantum: 4, copper: 2, gold: 4, uranium: 1, wood: 9 };
  const after = applyCraftCost(stock, 'quantum_pickaxe');
  const cost = CRAFT_RECIPES.quantum_pickaxe.cost;
  assert.equal(after.ferrite, stock.ferrite - cost.ferrite);
  assert.equal(after.tritium, stock.tritium - cost.tritium);
  assert.equal(after.quantum, stock.quantum - cost.quantum);
  assert.equal(after.gold, (stock.gold ?? 0) - (cost.gold ?? 0));
  const afterWood = applyCraftCost(stock, 'timber_survival_kit');
  assert.equal(afterWood.wood, 3);
  assert.equal(afterWood.ferrite, 13);
});

test('getPickaxeTierStats scales damage and ore bonus across alloy, titanium, and quantum pickaxes', () => {
  const mk1 = getPickaxeTierStats([]);
  const mk2 = getPickaxeTierStats(['titanium_pickaxe']);
  const mk3 = getPickaxeTierStats(['titanium_pickaxe', 'quantum_pickaxe']);

  assert.equal(mk1.tier, 1);
  assert.equal(mk2.tier, 2);
  assert.equal(mk3.tier, 3);
  assert.ok(mk2.damagePerSwing > mk1.damagePerSwing);
  assert.ok(mk3.damagePerSwing > mk2.damagePerSwing);
  assert.ok(mk3.bonusOre > mk2.bonusOre && mk2.bonusOre > mk1.bonusOre);
});
