import test from 'node:test';
import assert from 'node:assert/strict';
import { consumeFoodRation, stepExplorerSurvival } from './survival';

test('explorer swimming depletes oxygen underwater and causes drowning damage at 0% oxygen', () => {
  // Deep underwater with full oxygen drains oxygen without drowning immediately
  const swim = stepExplorerSurvival({
    playerHp: 100,
    maxPlayerHp: 100,
    hungerPct: 80,
    oxygenPct: 40,
    terrainY: -3.5,
    oceanLevel: -1.0,
    isLanded: true,
    isSprinting: false,
    dt: 1.0,
  });
  assert.equal(swim.isSwimming, true);
  assert.equal(swim.isSubmerged, true);
  assert.equal(swim.isDrowning, false);
  assert.ok(swim.oxygenPct < 40);

  // At 0% oxygen underwater -> drowning damage reduces playerHp
  const drown = stepExplorerSurvival({
    playerHp: 80,
    maxPlayerHp: 100,
    hungerPct: 80,
    oxygenPct: 0,
    terrainY: -3.5,
    oceanLevel: -1.0,
    isLanded: true,
    isSprinting: false,
    dt: 1.0,
  });
  assert.equal(drown.isDrowning, true);
  assert.ok(drown.playerHp < 80);
});

test('starvation damages playerHp while high hunger regenerates health and eating restores both', () => {
  const starve = stepExplorerSurvival({
    playerHp: 60,
    maxPlayerHp: 100,
    hungerPct: 0,
    oxygenPct: 100,
    terrainY: 4,
    oceanLevel: -1,
    isLanded: true,
    isSprinting: false,
    dt: 2.0,
  });
  assert.equal(starve.isStarving, true);
  assert.ok(starve.playerHp < 60);

  const regen = stepExplorerSurvival({
    playerHp: 60,
    maxPlayerHp: 100,
    hungerPct: 85,
    oxygenPct: 100,
    terrainY: 4,
    oceanLevel: -1,
    isLanded: true,
    isSprinting: false,
    dt: 2.0,
  });
  assert.ok(regen.playerHp > 60);

  const ate = consumeFoodRation({
    playerHp: 55,
    maxPlayerHp: 100,
    hungerPct: 40,
    foodCount: 2,
  });
  assert.equal(ate.consumed, true);
  assert.equal(ate.foodCount, 1);
  assert.equal(ate.hungerPct, 78);
  assert.equal(ate.playerHp, 75);

  const slowWalk = stepExplorerSurvival({
    playerHp: 100,
    maxPlayerHp: 100,
    hungerPct: 100,
    oxygenPct: 100,
    terrainY: 4,
    oceanLevel: -1,
    isLanded: true,
    isSprinting: false,
    dt: 10.0,
  });
  assert.ok(slowWalk.hungerPct >= 98.5 && slowWalk.hungerPct < 100);
});

test('ocean swimming at surface float depth (0.62m) and hazardous storms without shelter actually drain oxygen', () => {
  const oceanSwim = stepExplorerSurvival({
    playerHp: 100,
    maxPlayerHp: 100,
    hungerPct: 100,
    oxygenPct: 100,
    terrainY: -5,
    playerY: -1.62,
    oceanLevel: -1.0,
    isLanded: true,
    isSprinting: false,
    dt: 2.0,
  });
  assert.equal(oceanSwim.isSwimming, true);
  assert.equal(oceanSwim.isSubmerged, true);
  assert.ok(oceanSwim.oxygenPct < 85, `Expected oxygen drop while swimming, got ${oceanSwim.oxygenPct}`);

  const toxicExposed = stepExplorerSurvival({
    playerHp: 100,
    maxPlayerHp: 100,
    hungerPct: 100,
    oxygenPct: 100,
    terrainY: 4,
    oceanLevel: -1,
    isLanded: true,
    isSprinting: false,
    hazardousAtmosphere: true,
    insideShelter: false,
    dt: 4.0,
  });
  assert.ok(toxicExposed.oxygenPct < 90, `Expected oxygen drop in toxic air, got ${toxicExposed.oxygenPct}`);

  const toxicSheltered = stepExplorerSurvival({
    playerHp: 100,
    maxPlayerHp: 100,
    hungerPct: 100,
    oxygenPct: 60,
    terrainY: 4,
    oceanLevel: -1,
    isLanded: true,
    isSprinting: false,
    hazardousAtmosphere: true,
    insideShelter: true,
    dt: 1.0,
  });
  assert.ok(toxicSheltered.oxygenPct > 60, 'Shelter should restore oxygen even during hazardous storms');
});
