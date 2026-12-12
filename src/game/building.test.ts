import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDING_BLUEPRINTS,
  BUILDING_LIST,
  canAffordStructure,
  clearAllSavedStructures,
  deductBuildCost,
  formatBuildCost,
  HAB_POD_TYPES,
  isHabPodType,
  loadAllPlanetTeleporters,
  loadPlanetStructures,
  PROTECTION_DOME_DURATION_SEC,
  PROTECTION_DOME_RADIUS,
  refundBuildCost,
  savePlanetStructures,
} from './building';

test('canAffordStructure accurately checks all 6 resource types', () => {
  const starterStock = { ferrite: 12, tritium: 8, quantum: 0, copper: 0, gold: 0, uranium: 0 };
  assert.equal(canAffordStructure(starterStock, 'hab_pod'), true);
  assert.equal(canAffordStructure(starterStock, 'solar_array'), true);
  assert.equal(canAffordStructure(starterStock, 'protection_dome'), true);
  assert.equal(canAffordStructure(starterStock, 'beacon_tower'), false);
  assert.equal(canAffordStructure(starterStock, 'extractor'), false);
  assert.equal(canAffordStructure({ ferrite: 20, tritium: 20, quantum: 10, copper: 1 }, 'alloy_smelter'), false);
  assert.equal(canAffordStructure({ ferrite: 20, tritium: 20, quantum: 10, copper: 3 }, 'alloy_smelter'), true);
});

test('deductBuildCost subtracts structure resource cost cleanly', () => {
  const stock = { ferrite: 16, tritium: 10, quantum: 3, copper: 5, gold: 0, uranium: 0 };
  const after = deductBuildCost(stock, 'alloy_smelter');
  const cost = BUILDING_BLUEPRINTS.alloy_smelter.cost;
  assert.equal(after.ferrite, stock.ferrite - cost.ferrite);
  assert.equal(after.tritium, stock.tritium - cost.tritium);
  assert.equal(after.quantum, stock.quantum - cost.quantum);
  assert.equal(after.copper, (stock.copper ?? 0) - (cost.copper ?? 0));
});

test('refundBuildCost restores structure resource cost cleanly on delete', () => {
  const stock = { ferrite: 4, tritium: 2, quantum: 0, copper: 1, gold: 0, uranium: 0 };
  const refunded = refundBuildCost(stock, 'solar_array');
  assert.equal(refunded.ferrite, 9);
  assert.equal(refunded.tritium, 5);
  assert.equal(refunded.quantum, 0);
});

test('formatBuildCost omits zero-cost resources', () => {
  assert.equal(formatBuildCost(BUILDING_BLUEPRINTS.hab_pod.cost), '6 Ferrite');
  assert.match(formatBuildCost(BUILDING_BLUEPRINTS.solar_array.cost), /5 Ferrite/);
  assert.match(formatBuildCost(BUILDING_BLUEPRINTS.solar_array.cost), /3 Tritium/);
});

test('outpost catalog has 76+ structures, 6+ hab pods, planet_teleporter, timber_watchtower, and no shield structures', () => {
  assert.ok(BUILDING_LIST.length >= 76);
  assert.ok(HAB_POD_TYPES.length >= 6);
  assert.equal(isHabPodType('hab_pod'), true);
  assert.equal(isHabPodType('bio_hab_pod'), true);
  assert.equal(isHabPodType('cryo_hab_pod'), true);
  assert.equal(isHabPodType('solar_array'), false);
  assert.equal(PROTECTION_DOME_DURATION_SEC, 90);
  assert.ok(PROTECTION_DOME_RADIUS >= 15);
  assert.ok(BUILDING_BLUEPRINTS.protection_dome);
  assert.ok(BUILDING_BLUEPRINTS.planet_teleporter);
  assert.ok(BUILDING_BLUEPRINTS.timber_watchtower);
  assert.equal(canAffordStructure({ ferrite: 2, tritium: 0, quantum: 0, wood: 5 }, 'timber_watchtower'), false);
  assert.equal(canAffordStructure({ ferrite: 2, tritium: 0, quantum: 0, wood: 6 }, 'timber_watchtower'), true);
  assert.match(formatBuildCost(BUILDING_BLUEPRINTS.timber_watchtower.cost), /6 Wood/);
  for (const b of BUILDING_LIST) {
    assert.equal(b.type.includes('shield'), false, `Unexpected shield structure: ${b.type}`);
    assert.equal(/shield/i.test(b.name), false, `Unexpected shield name: ${b.name}`);
    assert.equal(/shield/i.test(b.shortDesc), false, `Unexpected shield desc in ${b.type}`);
  }
});

test('clearAllSavedStructures removes saved buildings across all planets on death', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  try {
    savePlanetStructures('PLANET-A', [
      { id: 's1', type: 'hab_pod', planetSeedCode: 'PLANET-A', x: 0, y: 0, z: 0, yaw: 0 },
      {
        id: 'tp1',
        type: 'planet_teleporter',
        planetSeedCode: 'PLANET-A',
        planetName: 'Verdant Prime',
        biomeLabel: 'Lush Forest',
        x: 12,
        y: 3,
        z: -8,
        yaw: 0,
      },
    ]);
    savePlanetStructures('PLANET-B', [
      { id: 's2', type: 'solar_array', planetSeedCode: 'PLANET-B', x: 5, y: 0, z: 5, yaw: 0 },
      {
        id: 'tp2',
        type: 'planet_teleporter',
        planetSeedCode: 'PLANET-B',
        planetName: 'Ember Wastes',
        biomeLabel: 'Volcanic Ridge',
        x: -20,
        y: 4,
        z: 14,
        yaw: 1.2,
      },
    ]);
    assert.equal(loadPlanetStructures('PLANET-A').length, 2);
    assert.equal(loadPlanetStructures('PLANET-B').length, 2);
    const teleporters = loadAllPlanetTeleporters();
    assert.equal(teleporters.length, 2);
    assert.equal(teleporters[0].planetName, 'Verdant Prime');
    assert.equal(teleporters[1].planetSeedCode, 'PLANET-B');

    clearAllSavedStructures();
    assert.equal(loadPlanetStructures('PLANET-A').length, 0);
    assert.equal(loadPlanetStructures('PLANET-B').length, 0);
    assert.equal(loadAllPlanetTeleporters().length, 0);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
