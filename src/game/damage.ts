/**
 * Pure ship crash physics & engine subsystem damage / field repair calculations.
 * Decoupled from Three.js for deterministic unit testing.
 */

export type EngineStatus = 'nominal' | 'sputtering' | 'damaged' | 'critical';

export interface EnginePerformance {
  status: EngineStatus;
  label: string;
  speedFactor: number;
  turnFactor: number;
  boostAvailable: boolean;
}

export interface CrashImpactResult {
  severity: 'scrape' | 'hard' | 'severe';
  hullDamage: number;
  engineDamage: number;
  bounceUpVel: number;
  postImpactSpeed: number;
  trauma: number;
  hitstopSec: number;
}

export const REPAIR_COST = {
  ferrite: 4,
  tritium: 2,
} as const;

export const MINI_SHIELD_MAX_HP = 25;
export const MINI_SHIELD_HEAL_SECONDS = 30;
export const MINI_SHIELD_HEAL_RATE = MINI_SHIELD_MAX_HP / MINI_SHIELD_HEAL_SECONDS;

export type ShipHitSource = 'creature' | 'projectile' | 'weather' | 'crash';

export interface MiniShieldState {
  hp: number;
  recharging: boolean;
}

export interface MiniShieldAbsorbResult {
  miniShieldHp: number;
  recharging: boolean;
  absorbed: number;
  hullDamage: number;
}

/**
 * Ship Mini Shield (25 HP max) absorbs creature, projectile, and weather damage.
 * Terrain/object crash collisions bypass the mini shield.
 * Partial damage pauses without regenerating; recharge (0 -> 25 in 30s) only begins
 * once the shield depletes completely to 0 HP.
 */
export function absorbShipMiniShieldDamage(
  miniShieldHp: number,
  amount: number,
  source: ShipHitSource,
  currentlyRecharging = false,
): MiniShieldAbsorbResult {
  const safeShield = Math.max(0, Math.min(MINI_SHIELD_MAX_HP, miniShieldHp));
  const safeAmount = Math.max(0, amount);
  if (source === 'crash' || safeShield <= 0 || safeAmount <= 0) {
    return {
      miniShieldHp: safeShield,
      recharging: safeShield <= 0 ? true : currentlyRecharging,
      absorbed: 0,
      hullDamage: safeAmount,
    };
  }
  const absorbed = Math.min(safeShield, safeAmount);
  const nextHp = Math.max(0, safeShield - absorbed);
  return {
    miniShieldHp: nextHp,
    // Only triggers/continues recharge when depleted to 0; taking another hit cancels partial recharge until 0
    recharging: nextHp <= 0,
    absorbed,
    hullDamage: Math.max(0, safeAmount - absorbed),
  };
}

/**
 * Steps the Mini Shield state over dt seconds.
 * Shield only replenishes (0 -> 25 HP over 30s) after depleting fully to 0 HP.
 * Partial hits (e.g., 15/25) do NOT regenerate until another hit drops it to 0.
 */
export function stepShipMiniShieldState(
  state: MiniShieldState,
  dt: number,
  activelyAbsorbingWeather = false,
): MiniShieldState {
  const clamped = Math.max(0, Math.min(MINI_SHIELD_MAX_HP, state.hp));
  const isRecharging = state.recharging || clamped <= 0;

  if (!isRecharging) {
    return { hp: clamped, recharging: false };
  }
  if (clamped >= MINI_SHIELD_MAX_HP) {
    return { hp: MINI_SHIELD_MAX_HP, recharging: false };
  }
  if (activelyAbsorbingWeather || dt <= 0) {
    return { hp: clamped, recharging: true };
  }
  const nextHp = Math.min(MINI_SHIELD_MAX_HP, clamped + MINI_SHIELD_HEAL_RATE * dt);
  return {
    hp: nextHp,
    recharging: nextHp < MINI_SHIELD_MAX_HP,
  };
}

export function stepShipMiniShield(
  miniShieldHp: number,
  dt: number,
  activelyAbsorbingWeather = false,
  recharging = miniShieldHp <= 0,
): number {
  return stepShipMiniShieldState(
    { hp: miniShieldHp, recharging },
    dt,
    activelyAbsorbingWeather,
  ).hp;
}

export function computeMiniShieldRechargeSec(
  miniShieldHp: number,
  recharging = miniShieldHp <= 0,
): number {
  const clamped = Math.max(0, Math.min(MINI_SHIELD_MAX_HP, miniShieldHp));
  if (!recharging && clamped > 0) {
    return 0;
  }
  const missing = Math.max(0, MINI_SHIELD_MAX_HP - clamped);
  return Math.ceil(missing / MINI_SHIELD_HEAL_RATE);
}

export function clampPct(val: number): number {
  return Math.max(0, Math.min(100, val));
}

export function computeEnginePerformance(engineHp: number): EnginePerformance {
  const hp = clampPct(engineHp);
  if (hp > 70) {
    return {
      status: 'nominal',
      label: 'NOMINAL',
      speedFactor: 1.0,
      turnFactor: 1.0,
      boostAvailable: true,
    };
  }
  if (hp >= 40) {
    return {
      status: 'sputtering',
      label: 'SPUTTERING',
      speedFactor: 0.82,
      turnFactor: 0.9,
      boostAvailable: true,
    };
  }
  if (hp >= 15) {
    return {
      status: 'damaged',
      label: 'DAMAGED',
      speedFactor: 0.64,
      turnFactor: 0.78,
      boostAvailable: true,
    };
  }
  return {
    status: 'critical',
    label: 'CRITICAL',
    speedFactor: 0.44,
    turnFactor: 0.65,
    boostAvailable: false,
  };
}

export interface HullFlightPerformance {
  hullPct: number;
  speedFactor: number;
  isCriticalDescent: boolean;
  forcedSinkRate: number;
  forcedSinkPitch: number;
}

/**
 * Ship speed degrades continuously as hull health drops.
 * Below 20% hull health, the ship loses lift/thruster stability and sinks downward.
 */
export function computeHullFlightPerformance(
  hullHp: number,
  maxHullHp = 100,
): HullFlightPerformance {
  const safeMax = Math.max(1, maxHullHp);
  const hullPct = clampPct((hullHp / safeMax) * 100);
  const ratio = hullPct / 100;

  // Scales smoothly from 1.0 at 100% hull down to 0.34 near 0% hull
  const speedFactor = Number((0.34 + 0.66 * ratio).toFixed(3));
  const isCriticalDescent = hullPct > 0 && hullPct < 20;

  // Below 20% health: stronger downward sink & nose-down pull as hull gets closer to 0%
  const severity = isCriticalDescent ? (20 - hullPct) / 20 : 0;
  const forcedSinkRate = isCriticalDescent ? 6.5 + severity * 9.5 : 0;
  const forcedSinkPitch = isCriticalDescent ? -(0.24 + severity * 0.28) : 0;

  return {
    hullPct,
    speedFactor,
    isCriticalDescent,
    forcedSinkRate,
    forcedSinkPitch,
  };
}

export function isFatalDescentCrash(hullHp: number, maxHullHp = 100): boolean {
  const safeMax = Math.max(1, maxHullHp);
  const hullPct = clampPct((hullHp / safeMax) * 100);
  return hullPct < 20;
}

export function evaluateCrashImpact(params: {
  speed: number;
  impactFactor?: number;
}): CrashImpactResult {
  const speed = Math.max(0, params.speed);
  const factor = Math.max(0.4, Math.min(1.8, params.impactFactor ?? 1.0));
  const effectiveSpeed = speed * factor;

  const severity: CrashImpactResult['severity'] =
    effectiveSpeed >= 38 ? 'severe' : effectiveSpeed >= 22 ? 'hard' : 'scrape';

  const rawDamage =
    severity === 'severe'
      ? 22 + (effectiveSpeed - 38) * 0.42
      : severity === 'hard'
        ? 13 + (effectiveSpeed - 22) * 0.38
        : 8;

  const hullDamage = Math.max(6, Math.round(rawDamage));
  const engineDamage = Math.round(
    severity === 'severe'
      ? 26 + Math.min(18, (effectiveSpeed - 38) * 0.35)
      : severity === 'hard'
        ? 16
        : 8,
  );

  return {
    severity,
    hullDamage,
    engineDamage,
    bounceUpVel: severity === 'severe' ? 14 : severity === 'hard' ? 10 : 7,
    postImpactSpeed: Math.max(8, speed * 0.32),
    trauma: severity === 'severe' ? 0.88 : severity === 'hard' ? 0.62 : 0.38,
    hitstopSec: severity === 'severe' ? 0.065 : severity === 'hard' ? 0.045 : 0.025,
  };
}

export function canAffordFieldRepair(stock: {
  ferrite: number;
  tritium: number;
}): boolean {
  return stock.ferrite >= REPAIR_COST.ferrite && stock.tritium >= REPAIR_COST.tritium;
}

export function applyFieldRepair(params: {
  hullHp: number;
  maxHullHp: number;
  engineHp: number;
  ferrite: number;
  tritium: number;
}): {
  repaired: boolean;
  usedEmergencyPatch: boolean;
  hullHp: number;
  engineHp: number;
  ferrite: number;
  tritium: number;
} {
  const needsRepair = params.hullHp < params.maxHullHp || params.engineHp < 100;
  if (!needsRepair) {
    return {
      repaired: false,
      usedEmergencyPatch: false,
      hullHp: params.hullHp,
      engineHp: params.engineHp,
      ferrite: params.ferrite,
      tritium: params.tritium,
    };
  }

  if (canAffordFieldRepair(params)) {
    return {
      repaired: true,
      usedEmergencyPatch: false,
      hullHp: Math.min(params.maxHullHp, params.hullHp + 35),
      engineHp: Math.min(100, params.engineHp + 45),
      ferrite: params.ferrite - REPAIR_COST.ferrite,
      tritium: params.tritium - REPAIR_COST.tritium,
    };
  }

  // Emergency nano-patch prevents soft-lock when stranded with critical engine/hull and low ore
  if (params.engineHp < 40 || params.hullHp < 35) {
    return {
      repaired: true,
      usedEmergencyPatch: true,
      hullHp: Math.max(params.hullHp, Math.min(params.maxHullHp, 40)),
      engineHp: Math.max(params.engineHp, 45),
      ferrite: params.ferrite,
      tritium: params.tritium,
    };
  }

  return {
    repaired: false,
    usedEmergencyPatch: false,
    hullHp: params.hullHp,
    engineHp: params.engineHp,
    ferrite: params.ferrite,
    tritium: params.tritium,
  };
}
