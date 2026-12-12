import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES } from './galaxy';
import {
  advanceTimeOfDay,
  computeDayCycleHudMeta,
  computeTimeOfDayState,
  DEFAULT_DAY_CYCLE_SEC,
} from './timeOfDay';

test('advanceTimeOfDay wraps smoothly across midnight boundary and defaults to slightly slower cycle', () => {
  const next = advanceTimeOfDay(0.95, 10, 100);
  assert.ok(Math.abs(next - 0.05) < 1e-6);
  assert.ok(DEFAULT_DAY_CYCLE_SEC > 96 && DEFAULT_DAY_CYCLE_SEC <= 120);
});

test('computeTimeOfDayState transitions cleanly across Dawn, Day, Sunset, and Night', () => {
  const biome = BIOMES.lush_paradise;

  const dawn = computeTimeOfDayState(0.26, biome);
  const noon = computeTimeOfDayState(0.5, biome);
  const sunset = computeTimeOfDayState(0.74, biome);
  const night = computeTimeOfDayState(0.0, biome);

  assert.equal(dawn.phase, 'Dawn');
  assert.equal(noon.phase, 'Day');
  assert.equal(sunset.phase, 'Sunset');
  assert.equal(night.phase, 'Night');

  assert.equal(noon.clockText, '12:00');
  assert.equal(night.clockText, '00:00');

  assert.ok(noon.sunElevation > 0.9);
  assert.ok(night.sunElevation < -0.9);
  assert.ok(noon.sunIntensity > night.sunIntensity);
  assert.ok(night.starOpacity > noon.starOpacity);

  // Horizon colors must shift distinctly during sunrise/sunset vs noon & night
  assert.notEqual(sunset.skyHorizonHex, noon.skyHorizonHex);
  assert.notEqual(dawn.skyHorizonHex, night.skyHorizonHex);
});

test('computeDayCycleHudMeta tracks phase progress, midnight wraparound, and next phase countdown', () => {
  const dawnStart = computeDayCycleHudMeta(0.21, 96);
  assert.equal(dawnStart.phase, 'Dawn');
  assert.equal(dawnStart.phaseProgressPct, 0);
  assert.equal(dawnStart.nextTransitionLabel, 'Daylight');

  const noon = computeDayCycleHudMeta(0.5, 96);
  assert.equal(noon.phase, 'Day');
  assert.equal(noon.cyclePct, 50);
  assert.equal(noon.isDaylight, true);
  assert.equal(noon.nextTransitionLabel, 'Sunset');
  assert.ok(noon.phaseProgressPct > 40 && noon.phaseProgressPct < 55);

  const sunsetMid = computeDayCycleHudMeta(0.75, 96);
  assert.equal(sunsetMid.phase, 'Sunset');
  assert.equal(sunsetMid.phaseProgressPct, 50);
  assert.equal(sunsetMid.nextTransitionLabel, 'Nightfall');

  const lateNight = computeDayCycleHudMeta(0.9, 96);
  const earlyNight = computeDayCycleHudMeta(0.1, 96);
  assert.equal(lateNight.phase, 'Night');
  assert.equal(earlyNight.phase, 'Night');
  assert.equal(lateNight.nextTransitionLabel, 'Sunrise');
  assert.ok(earlyNight.phaseProgressPct > lateNight.phaseProgressPct);
  assert.ok(earlyNight.secondsToNextPhase < lateNight.secondsToNextPhase);
});
