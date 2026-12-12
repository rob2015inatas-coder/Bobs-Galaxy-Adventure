/**
 * Pure on-foot Jetpack flight state machine & fall damage evaluation.
 * - Shift boots up the jetpack for flight (10s max burn before overheating/dying).
 * - Overheated jetpack requires a 20s recharge before booting up again.
 * - Landing hard without touching down safely before overheat deals fall damage.
 */

export const JETPACK_MAX_FLIGHT_SEC = 10;
export const JETPACK_OVERHEAT_COOLDOWN_SEC = 20;
export const JETPACK_BOOT_SEC = 0.22;

export type JetpackStatus = 'ready' | 'booting' | 'flying' | 'overheated';

export interface JetpackState {
  status: JetpackStatus;
  fuelSec: number;
  bootProgress: number;
  cooldownRemainingSec: number;
}

export interface JetpackStepResult {
  nextState: JetpackState;
  isThrusting: boolean;
  thrustPower: number;
  justBooted: boolean;
  justOverheated: boolean;
  justRecharged: boolean;
}

export function createInitialJetpackState(): JetpackState {
  return {
    status: 'ready',
    fuelSec: JETPACK_MAX_FLIGHT_SEC,
    bootProgress: 0,
    cooldownRemainingSec: 0,
  };
}

export function stepJetpackState(params: {
  state: JetpackState;
  shiftHeld: boolean;
  isGrounded: boolean;
  dt: number;
}): JetpackStepResult {
  const dt = Math.max(0, params.dt);
  const prev = params.state;

  let status: JetpackStatus = prev.status;
  let fuelSec = prev.fuelSec;
  let bootProgress = prev.bootProgress;
  let cooldownRemainingSec = prev.cooldownRemainingSec;
  let isThrusting = false;
  let thrustPower = 0;
  let justBooted = false;
  let justOverheated = false;
  let justRecharged = false;

  if (status === 'overheated') {
    bootProgress = 0;
    cooldownRemainingSec = Math.max(0, cooldownRemainingSec - dt);
    if (cooldownRemainingSec <= 0) {
      status = 'ready';
      fuelSec = JETPACK_MAX_FLIGHT_SEC;
      cooldownRemainingSec = 0;
      justRecharged = true;
    }
  } else if (params.shiftHeld && fuelSec > 0) {
    if (status === 'ready') {
      justBooted = true;
    }
    bootProgress = Math.min(1, bootProgress + dt / JETPACK_BOOT_SEC);
    status = bootProgress >= 1 ? 'flying' : 'booting';
    fuelSec = Math.max(0, fuelSec - dt);
    isThrusting = true;
    thrustPower = 0.35 + 0.65 * bootProgress;

    if (fuelSec <= 0) {
      status = 'overheated';
      fuelSec = 0;
      bootProgress = 0;
      cooldownRemainingSec = JETPACK_OVERHEAT_COOLDOWN_SEC;
      isThrusting = false;
      thrustPower = 0;
      justOverheated = true;
    }
  } else {
    bootProgress = Math.max(0, bootProgress - dt * 4);
    status = 'ready';
    if (params.isGrounded && fuelSec < JETPACK_MAX_FLIGHT_SEC) {
      // Passive recharge when safely landed (without having overheated)
      fuelSec = Math.min(JETPACK_MAX_FLIGHT_SEC, fuelSec + dt * 1.25);
    }
  }

  return {
    nextState: {
      status,
      fuelSec,
      bootProgress,
      cooldownRemainingSec,
    },
    isThrusting,
    thrustPower,
    justBooted,
    justOverheated,
    justRecharged,
  };
}

export interface FallDamageResult {
  damage: number;
  severity: 'safe' | 'bruise' | 'heavy' | 'lethal';
}

export function evaluateFallDamage(params: {
  fallHeightM: number;
  impactSpeed: number;
  landedInWater: boolean;
  wasOverheated?: boolean;
}): FallDamageResult {
  if (params.landedInWater) {
    return { damage: 0, severity: 'safe' };
  }

  const height = Math.max(0, params.fallHeightM);
  const speed = Math.max(0, params.impactSpeed);

  // Safe landing threshold: low drops or gentle jetpack-feathered touchdowns take 0 damage
  if (height < 5.5 || speed < 11.0) {
    return { damage: 0, severity: 'safe' };
  }

  const base = 10 + (height - 5.5) * 3.1 + Math.max(0, speed - 14) * 0.85;
  const multiplier = params.wasOverheated ? 1.15 : 1.0;
  const damage = Math.max(6, Math.round(base * multiplier));

  const severity: FallDamageResult['severity'] =
    damage >= 75 ? 'lethal' : damage >= 35 ? 'heavy' : 'bruise';

  return { damage, severity };
}
