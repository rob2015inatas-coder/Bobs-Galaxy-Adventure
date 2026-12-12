/**
 * Pure kinematics, smooth damping, and deep-space interplanetary transit helpers.
 * Decoupled from Three.js so flight math can be unit-tested deterministically.
 */

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function dampValue(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + diff * (1 - Math.exp(-lambda * Math.max(0, dt))));
}

export function computeTransitProgress(
  distanceRemaining: number,
  startDistance: number,
  entryRadius = 56,
): number {
  const span = Math.max(1, startDistance - entryRadius);
  const traveled = startDistance - distanceRemaining;
  return Math.max(0, Math.min(1, traveled / span));
}

export function computeTargetBearingDelta(
  shipX: number,
  shipZ: number,
  shipYaw: number,
  targetX: number,
  targetZ: number,
): number {
  const dx = targetX - shipX;
  const dz = targetZ - shipZ;
  // Forward in world space for yaw=0 is (0, -1), i.e. (-sin(yaw), -cos(yaw))
  const desiredYaw = Math.atan2(-dx, -dz);
  return normalizeAngle(desiredYaw - shipYaw);
}

/**
 * Volume-preserving squash & stretch curve for hopping creatures and construction pop-in.
 */
export function computeHopSquashStretch(cycleSin: number): {
  scaleY: number;
  scaleXZ: number;
} {
  // cycleSin in [-1, 1] where > 0 is airborne, <= 0 is ground contact
  if (cycleSin > 0) {
    const stretch = 1 + cycleSin * 0.16;
    const inv = 1 / Math.sqrt(stretch);
    return { scaleY: stretch, scaleXZ: inv };
  }
  const squash = Math.max(0.82, 1 + cycleSin * 0.14);
  const inv = 1 / Math.sqrt(squash);
  return { scaleY: squash, scaleXZ: inv };
}

export function computeSpringPopScale(ageSec: number, durationSec = 0.55): number {
  if (ageSec <= 0) return 0.05;
  if (ageSec >= durationSec) return 1.0;
  const t = ageSec / durationSec;
  // Damped underdamped overshoot spring: settles smoothly at 1.0
  const decay = Math.exp(-6.2 * t);
  const osc = Math.cos(t * Math.PI * 2.4);
  return Math.max(0.05, 1.0 - decay * osc);
}
