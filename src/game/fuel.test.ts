import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SHIP_FUEL_LITERS,
  refuelShipWithFerrite,
  SHIP_FUEL_CRAFT_FERRITE_COST,
  SHIP_FUEL_DRAIN_INTERVAL_SEC,
  SHIP_FUEL_REFILL_LITERS,
  stepShipFuel,
} from './fuel';

test('ship fuel starts max 10L and drains 1 liter every 3 minutes (180s)', () => {
  assert.equal(MAX_SHIP_FUEL_LITERS, 10);
  assert.equal(SHIP_FUEL_DRAIN_INTERVAL_SEC, 180);

  const partial = stepShipFuel({ fuelLiters: 10, drainTimerSec: 0, wallDt: 90, active: true });
  assert.equal(partial.fuelLiters, 10);
  assert.equal(partial.drainTimerSec, 90);
  assert.equal(partial.drainedLiters, 0);

  const oneDrain = stepShipFuel({
    fuelLiters: partial.fuelLiters,
    drainTimerSec: partial.drainTimerSec,
    wallDt: 90,
    active: true,
  });
  assert.equal(oneDrain.fuelLiters, 9);
  assert.equal(oneDrain.drainTimerSec, 0);
  assert.equal(oneDrain.drainedLiters, 1);

  const twoDrains = stepShipFuel({ fuelLiters: 9, drainTimerSec: 0, wallDt: 370, active: true });
  assert.equal(twoDrains.fuelLiters, 7);
  assert.equal(twoDrains.drainTimerSec, 10);
  assert.equal(twoDrains.drainedLiters, 2);

  const emptyClamp = stepShipFuel({ fuelLiters: 1, drainTimerSec: 170, wallDt: 360, active: true });
  assert.equal(emptyClamp.fuelLiters, 0);
  assert.equal(emptyClamp.drainTimerSec, 0);
  assert.equal(emptyClamp.justEmptied, true);
});

test('refuelShipWithFerrite refines 5 Ferrite into ship fuel up to 10L max', () => {
  assert.equal(SHIP_FUEL_CRAFT_FERRITE_COST, 5);
  assert.ok(SHIP_FUEL_REFILL_LITERS >= 1);

  const refilled = refuelShipWithFerrite({ fuelLiters: 6, ferrite: 12 });
  assert.equal(refilled.refueled, true);
  assert.equal(refilled.fuelLiters, 8);
  assert.equal(refilled.ferrite, 7);

  const capped = refuelShipWithFerrite({ fuelLiters: 9.5, ferrite: 5 });
  assert.equal(capped.refueled, true);
  assert.equal(capped.fuelLiters, 10);
  assert.equal(capped.ferrite, 0);

  const noFerrite = refuelShipWithFerrite({ fuelLiters: 5, ferrite: 4 });
  assert.equal(noFerrite.refueled, false);
  assert.equal(noFerrite.reason, 'no_ferrite');

  const alreadyFull = refuelShipWithFerrite({ fuelLiters: 10, ferrite: 10 });
  assert.equal(alreadyFull.refueled, false);
  assert.equal(alreadyFull.reason, 'full');
});
