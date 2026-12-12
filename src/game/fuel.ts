/**
 * Pure ship fuel simulation & Ferrite refueling logic.
 * Tank max capacity: 10 liters.
 * Passive burn rate: 1 liter per 3 minutes (180 seconds).
 * Craftable from 5 Ferrite.
 */

export const MAX_SHIP_FUEL_LITERS = 10;
export const SHIP_FUEL_DRAIN_INTERVAL_SEC = 180; // 3 minutes per liter
export const SHIP_FUEL_CRAFT_FERRITE_COST = 5;
export const SHIP_FUEL_REFILL_LITERS = 2;

export interface StepShipFuelInput {
  fuelLiters: number;
  drainTimerSec: number;
  wallDt: number;
  active: boolean;
}

export interface StepShipFuelResult {
  fuelLiters: number;
  drainTimerSec: number;
  drainedLiters: number;
  justEmptied: boolean;
}

export function stepShipFuel(input: StepShipFuelInput): StepShipFuelResult {
  const safeFuel = Math.max(0, Math.min(MAX_SHIP_FUEL_LITERS, input.fuelLiters));
  if (!input.active || input.wallDt <= 0 || safeFuel <= 0) {
    return {
      fuelLiters: safeFuel,
      drainTimerSec: safeFuel <= 0 ? 0 : Math.max(0, input.drainTimerSec),
      drainedLiters: 0,
      justEmptied: false,
    };
  }

  let timer = Math.max(0, input.drainTimerSec) + input.wallDt;
  let fuel = safeFuel;
  let drainedLiters = 0;

  while (timer >= SHIP_FUEL_DRAIN_INTERVAL_SEC && fuel > 0) {
    timer -= SHIP_FUEL_DRAIN_INTERVAL_SEC;
    fuel -= 1;
    drainedLiters += 1;
  }

  if (fuel <= 0) {
    fuel = 0;
    timer = 0;
  }

  return {
    fuelLiters: fuel,
    drainTimerSec: timer,
    drainedLiters,
    justEmptied: safeFuel > 0 && fuel === 0,
  };
}

export function refuelShipWithFerrite(params: {
  fuelLiters: number;
  ferrite: number;
  litersPerCraft?: number;
}): {
  refueled: boolean;
  reason?: 'full' | 'no_ferrite';
  fuelLiters: number;
  ferrite: number;
  addedLiters: number;
} {
  const litersPerCraft = params.litersPerCraft ?? SHIP_FUEL_REFILL_LITERS;
  if (params.fuelLiters >= MAX_SHIP_FUEL_LITERS) {
    return {
      refueled: false,
      reason: 'full',
      fuelLiters: MAX_SHIP_FUEL_LITERS,
      ferrite: params.ferrite,
      addedLiters: 0,
    };
  }
  if (params.ferrite < SHIP_FUEL_CRAFT_FERRITE_COST) {
    return {
      refueled: false,
      reason: 'no_ferrite',
      fuelLiters: params.fuelLiters,
      ferrite: params.ferrite,
      addedLiters: 0,
    };
  }

  const nextFuel = Math.min(MAX_SHIP_FUEL_LITERS, params.fuelLiters + litersPerCraft);
  return {
    refueled: true,
    fuelLiters: nextFuel,
    ferrite: params.ferrite - SHIP_FUEL_CRAFT_FERRITE_COST,
    addedLiters: nextFuel - params.fuelLiters,
  };
}
