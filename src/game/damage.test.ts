import test from 'node:test';
import assert from 'node:assert/strict';
import {
  absorbShipMiniShieldDamage,
  applyFieldRepair,
  canAffordFieldRepair,
  computeEnginePerformance,
  computeHullFlightPerformance,
  computeMiniShieldRechargeSec,
  evaluateCrashImpact,
  isFatalDescentCrash,
  MINI_SHIELD_HEAL_SECONDS,
  MINI_SHIELD_MAX_HP,
  stepShipMiniShield,
  stepShipMiniShieldState,
} from './damage';

test('computeEnginePerformance transitions cleanly across integrity thresholds', () => {
  const nom = computeEnginePerformance(95);
  assert.equal(nom.status, 'nominal');
  assert.equal(nom.speedFactor, 1.0);
  assert.equal(nom.boostAvailable, true);

  const sputter = computeEnginePerformance(55);
  assert.equal(sputter.status, 'sputtering');
  assert.ok(sputter.speedFactor < 1.0 && sputter.speedFactor > 0.7);

  const dmg = computeEnginePerformance(25);
  assert.equal(dmg.status, 'damaged');
  assert.ok(dmg.speedFactor < sputter.speedFactor);

  const crit = computeEnginePerformance(10);
  assert.equal(crit.status, 'critical');
  assert.equal(crit.boostAvailable, false);
});

test('computeHullFlightPerformance slows ship with less hull health and forces descent below 20%', () => {
  const full = computeHullFlightPerformance(100, 100);
  const half = computeHullFlightPerformance(50, 100);
  const low25 = computeHullFlightPerformance(25, 100);
  const crit15 = computeHullFlightPerformance(15, 100);
  const crit5 = computeHullFlightPerformance(5, 100);

  assert.equal(full.speedFactor, 1.0);
  assert.equal(full.isCriticalDescent, false);
  assert.equal(full.forcedSinkRate, 0);

  assert.ok(half.speedFactor < full.speedFactor);
  assert.ok(low25.speedFactor < half.speedFactor);
  assert.equal(low25.isCriticalDescent, false);

  assert.ok(crit15.speedFactor < low25.speedFactor);
  assert.equal(crit15.isCriticalDescent, true);
  assert.ok(crit15.forcedSinkRate > 0);
  assert.ok(crit15.forcedSinkPitch < 0);

  assert.ok(crit5.forcedSinkRate > crit15.forcedSinkRate);
  assert.equal(isFatalDescentCrash(19, 100), true);
  assert.equal(isFatalDescentCrash(20, 100), false);
});

test('evaluateCrashImpact scales hull and engine damage smoothly with impact speed', () => {
  const fastCrash = evaluateCrashImpact({ speed: 46 });
  const slowScrape = evaluateCrashImpact({ speed: 14 });

  assert.equal(fastCrash.severity, 'severe');
  assert.ok(fastCrash.hullDamage > slowScrape.hullDamage);
  assert.ok(fastCrash.engineDamage > slowScrape.engineDamage);
  assert.ok(fastCrash.postImpactSpeed < 46);
});

test('applyFieldRepair spends Ferrite + Tritium or applies emergency patch when critical', () => {
  assert.equal(canAffordFieldRepair({ ferrite: 4, tritium: 2 }), true);
  assert.equal(canAffordFieldRepair({ ferrite: 3, tritium: 2 }), false);

  const fullRepair = applyFieldRepair({
    hullHp: 50,
    maxHullHp: 100,
    engineHp: 30,
    ferrite: 10,
    tritium: 6,
  });
  assert.equal(fullRepair.repaired, true);
  assert.equal(fullRepair.usedEmergencyPatch, false);
  assert.equal(fullRepair.hullHp, 85);
  assert.equal(fullRepair.engineHp, 75);
  assert.equal(fullRepair.ferrite, 6);
  assert.equal(fullRepair.tritium, 4);

  const emergency = applyFieldRepair({
    hullHp: 20,
    maxHullHp: 100,
    engineHp: 10,
    ferrite: 0,
    tritium: 0,
  });
  assert.equal(emergency.repaired, true);
  assert.equal(emergency.usedEmergencyPatch, true);
  assert.equal(emergency.engineHp, 45);
  assert.equal(emergency.hullHp, 40);
});

test('ship mini shield has 25 HP, absorbs creature/projectile/weather dmg, and only replenishes after full depletion', () => {
  assert.equal(MINI_SHIELD_MAX_HP, 25);
  assert.equal(MINI_SHIELD_HEAL_SECONDS, 30);

  // Creature hit: 25 -> 15 (partial damage must NOT recharge)
  const afterCreature = absorbShipMiniShieldDamage(25, 10, 'creature');
  assert.equal(afterCreature.absorbed, 10);
  assert.equal(afterCreature.hullDamage, 0);
  assert.equal(afterCreature.miniShieldHp, 15);
  assert.equal(afterCreature.recharging, false);
  assert.equal(computeMiniShieldRechargeSec(15, false), 0);

  const partialStep = stepShipMiniShieldState({ hp: 15, recharging: false }, 20, false);
  assert.equal(partialStep.hp, 15, 'Partially damaged mini shield must not regenerate');
  assert.equal(partialStep.recharging, false);

  // Projectile hit: 15 -> 5
  const afterProj = absorbShipMiniShieldDamage(afterCreature.miniShieldHp, 10, 'projectile');
  assert.equal(afterProj.absorbed, 10);
  assert.equal(afterProj.hullDamage, 0);
  assert.equal(afterProj.miniShieldHp, 5);
  assert.equal(afterProj.recharging, false);

  // Overflow when hit exceeds remaining shield (5 -> 0, 7 hull dmg, triggers recharge)
  const overflow = absorbShipMiniShieldDamage(5, 12, 'projectile');
  assert.equal(overflow.absorbed, 5);
  assert.equal(overflow.hullDamage, 7);
  assert.equal(overflow.miniShieldHp, 0);
  assert.equal(overflow.recharging, true);

  // Crash bypasses mini shield
  const crash = absorbShipMiniShieldDamage(25, 22, 'crash');
  assert.equal(crash.absorbed, 0);
  assert.equal(crash.hullDamage, 22);
  assert.equal(crash.miniShieldHp, 25);

  // Once fully depleted to 0, heals 0 -> 25 HP in 30 seconds
  assert.equal(computeMiniShieldRechargeSec(0, true), 30);
  assert.equal(stepShipMiniShield(0, 15, true, true), 0);
  const halfHealed = stepShipMiniShieldState({ hp: 0, recharging: true }, 15, false);
  assert.ok(Math.abs(halfHealed.hp - 12.5) < 0.001);
  assert.equal(halfHealed.recharging, true);
  const fullHealed = stepShipMiniShieldState(halfHealed, 15, false);
  assert.equal(fullHealed.hp, 25);
  assert.equal(fullHealed.recharging, false);
});
