import { BiomePalette } from './galaxy';

export type TimePhase = 'Dawn' | 'Day' | 'Sunset' | 'Night';

export interface TimeOfDayLighting {
  timeNorm: number;
  phase: TimePhase;
  clockText: string;
  sunElevation: number; // -1 (nadir) to +1 (zenith)
  sunDir: { x: number; y: number; z: number };
  sunIntensity: number;
  hemiIntensity: number;
  starOpacity: number;
  skyTopHex: string;
  skyHorizonHex: string;
  fogColorHex: string;
  sunColorHex: string;
  hemiSkyHex: string;
  hemiGroundHex: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return `#${((1 << 24) + (cr << 16) + (cg << 8) + cb).toString(16).slice(1)}`;
}

export function mixColorsHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [ar, ag, ab] = hexToRgb(hexA);
  const [br, bg, bb] = hexToRgb(hexB);
  return rgbToHex(
    ar + (br - ar) * clamped,
    ag + (bg - ag) * clamped,
    ab + (bb - ab) * clamped,
  );
}

export const DEFAULT_DAY_CYCLE_SEC = 108;

export function advanceTimeOfDay(
  currentNorm: number,
  dt: number,
  cycleDurationSec = DEFAULT_DAY_CYCLE_SEC,
): number {
  const next = (currentNorm + dt / Math.max(10, cycleDurationSec)) % 1;
  return next < 0 ? next + 1 : next;
}

export const PHASE_BOUNDS = {
  dawnStart: 0.21,
  dayStart: 0.34,
  sunsetStart: 0.68,
  nightStart: 0.82,
} as const;

export interface DayCycleHudMeta {
  timeNorm: number;
  phase: TimePhase;
  clockText: string;
  cyclePct: number;
  phaseProgressPct: number;
  nextPhase: TimePhase;
  nextTransitionLabel: string;
  secondsToNextPhase: number;
  sunElevation: number;
  isDaylight: boolean;
}

export function normalizeTimeNorm(timeNorm: number): number {
  const mod = timeNorm % 1;
  return mod < 0 ? mod + 1 : mod;
}

export function getTimePhase(timeNorm: number): TimePhase {
  const t = normalizeTimeNorm(timeNorm);
  if (t >= PHASE_BOUNDS.dawnStart && t < PHASE_BOUNDS.dayStart) return 'Dawn';
  if (t >= PHASE_BOUNDS.dayStart && t < PHASE_BOUNDS.sunsetStart) return 'Day';
  if (t >= PHASE_BOUNDS.sunsetStart && t < PHASE_BOUNDS.nightStart) return 'Sunset';
  return 'Night';
}

export function formatClockText(timeNorm: number): string {
  const t = normalizeTimeNorm(timeNorm);
  const totalMinutes = Math.floor(t * 24 * 60);
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function computeDayCycleHudMeta(
  timeNorm: number,
  cycleDurationSec = DEFAULT_DAY_CYCLE_SEC,
): DayCycleHudMeta {
  const t = normalizeTimeNorm(timeNorm);
  const phase = getTimePhase(t);
  const clockText = formatClockText(t);
  const sunElevation = Math.sin((t - 0.25) * Math.PI * 2);

  let span = 0.2;
  let elapsedInPhase = 0;
  let nextPhase: TimePhase = 'Day';
  let nextTransitionLabel = 'Daylight';

  if (phase === 'Dawn') {
    span = PHASE_BOUNDS.dayStart - PHASE_BOUNDS.dawnStart;
    elapsedInPhase = t - PHASE_BOUNDS.dawnStart;
    nextPhase = 'Day';
    nextTransitionLabel = 'Daylight';
  } else if (phase === 'Day') {
    span = PHASE_BOUNDS.sunsetStart - PHASE_BOUNDS.dayStart;
    elapsedInPhase = t - PHASE_BOUNDS.dayStart;
    nextPhase = 'Sunset';
    nextTransitionLabel = 'Sunset';
  } else if (phase === 'Sunset') {
    span = PHASE_BOUNDS.nightStart - PHASE_BOUNDS.sunsetStart;
    elapsedInPhase = t - PHASE_BOUNDS.sunsetStart;
    nextPhase = 'Night';
    nextTransitionLabel = 'Nightfall';
  } else {
    span = 1 - PHASE_BOUNDS.nightStart + PHASE_BOUNDS.dawnStart;
    elapsedInPhase = t >= PHASE_BOUNDS.nightStart ? t - PHASE_BOUNDS.nightStart : t + (1 - PHASE_BOUNDS.nightStart);
    nextPhase = 'Dawn';
    nextTransitionLabel = 'Sunrise';
  }

  const ratio = Math.max(0, Math.min(1, elapsedInPhase / Math.max(0.01, span)));
  const remainingNorm = Math.max(0, span - elapsedInPhase);

  return {
    timeNorm: t,
    phase,
    clockText,
    cyclePct: Number((t * 100).toFixed(1)),
    phaseProgressPct: Math.round(ratio * 100),
    nextPhase,
    nextTransitionLabel,
    secondsToNextPhase: Math.max(1, Math.ceil(remainingNorm * cycleDurationSec)),
    sunElevation,
    isDaylight: sunElevation >= 0,
  };
}

/**
 * Computes rich atmospheric lighting and sky colors driven by time-of-day
 * and blended with the planet's procedural biome palette.
 */
export function computeTimeOfDayState(
  timeNorm: number,
  biome: Pick<BiomePalette, 'skyTop' | 'skyHorizon' | 'fogColor' | 'sunColor' | 'groundLow'>,
): TimeOfDayLighting {
  const t = normalizeTimeNorm(timeNorm);
  const phase = getTimePhase(t);
  const clockText = formatClockText(t);

  // Noon (t = 0.5) => theta = PI/2 => sin = +1 (zenith)
  // Dawn (t = 0.25) => theta = 0 => sin = 0, cos = +1 (east horizon)
  // Sunset (t = 0.75) => theta = PI => sin = 0, cos = -1 (west horizon)
  // Midnight (t = 0.0) => theta = -PI/2 => sin = -1 (nadir)
  const sunAngle = (t - 0.25) * Math.PI * 2;
  const sunElevation = Math.sin(sunAngle);
  const eastWest = Math.cos(sunAngle);

  // Keep directional light slightly elevated during night for soft moonlight illumination
  const rawY = sunElevation;
  const lightY = rawY >= -0.05 ? Math.max(0.18, rawY) : 0.42;
  const rawX = eastWest;
  const rawZ = -0.45;
  const len = Math.hypot(rawX, lightY, rawZ) || 1;
  const sunDir = { x: rawX / len, y: lightY / len, z: rawZ / len };

  // Smooth transition weights:
  // daylight: 1 at noon, 0 at night
  const dayFactor = Math.max(0, Math.min(1, (sunElevation + 0.22) / 0.62));
  const nightFactor = 1 - dayFactor;
  // Golden-hour peak around Dawn (t=0.25) & Sunset (t=0.75)
  const dawnPeak = Math.exp(-Math.pow((t - 0.26) / 0.075, 2));
  const sunsetPeak = Math.exp(-Math.pow((t - 0.74) / 0.08, 2));
  const twilightFactor = Math.min(1, dawnPeak + sunsetPeak);

  // Base sky colors shifted by sunrise, sunset, and nightfall (deep dark nights)
  const nightTop = '#02040b';
  const nightHorizon = '#070c1b';
  const nightFog = '#050814';
  const dawnHorizon = '#f59e6c';
  const sunsetHorizon = '#f45d48';
  const twilightTop = '#261c4a';

  let skyTopHex = mixColorsHex(nightTop, biome.skyTop, dayFactor);
  skyTopHex = mixColorsHex(skyTopHex, twilightTop, twilightFactor * 0.52);

  let skyHorizonHex = mixColorsHex(nightHorizon, biome.skyHorizon, dayFactor);
  if (dawnPeak >= sunsetPeak) {
    skyHorizonHex = mixColorsHex(skyHorizonHex, dawnHorizon, twilightFactor * 0.72);
  } else {
    skyHorizonHex = mixColorsHex(skyHorizonHex, sunsetHorizon, twilightFactor * 0.78);
  }

  let fogColorHex = mixColorsHex(nightFog, biome.fogColor, dayFactor);
  fogColorHex = mixColorsHex(
    fogColorHex,
    dawnPeak >= sunsetPeak ? '#ea9b6e' : '#df624c',
    twilightFactor * 0.58,
  );

  let sunColorHex = mixColorsHex('#4a69a8', biome.sunColor, dayFactor);
  sunColorHex = mixColorsHex(
    sunColorHex,
    dawnPeak >= sunsetPeak ? '#ffbe76' : '#ff7b54',
    twilightFactor * 0.85,
  );

  const hemiSkyHex = mixColorsHex('#070b18', skyTopHex, 0.28 + 0.72 * dayFactor);
  const hemiGroundHex = mixColorsHex('#020408', biome.groundLow, 0.22 + 0.78 * dayFactor);

  const sunIntensity = Number((0.18 + dayFactor * 1.95 - twilightFactor * 0.12).toFixed(3));
  const hemiIntensity = Number((0.14 + dayFactor * 0.66).toFixed(3));
  const starOpacity = Number(
    Math.max(0.18, Math.min(0.98, 0.22 + nightFactor * 0.74 + twilightFactor * 0.22)).toFixed(3),
  );

  return {
    timeNorm: t,
    phase,
    clockText,
    sunElevation,
    sunDir,
    sunIntensity,
    hemiIntensity,
    starOpacity,
    skyTopHex,
    skyHorizonHex,
    fogColorHex,
    sunColorHex,
    hemiSkyHex,
    hemiGroundHex,
  };
}
