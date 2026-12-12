import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHopSquashStretch,
  computeSpringPopScale,
  computeTargetBearingDelta,
  computeTransitProgress,
  dampAngle,
  dampValue,
} from './spaceFlight';

test('dampAngle wraps cleanly across +/- PI boundary', () => {
  const nearPosPi = Math.PI - 0.1;
  const nearNegPi = -Math.PI + 0.1;
  const next = dampAngle(nearPosPi, nearNegPi, 12, 0.05);
  // Should move shortest path across +PI/-PI rather than swinging through 0
  assert.ok(Math.abs(next) > 2.8, `Expected wrapped angle near +/-PI, got ${next}`);
});

test('dampValue approaches target monotonically without overshooting', () => {
  const mid = dampValue(0, 100, 5, 0.1);
  assert.ok(mid > 0 && mid < 100);
  const end = dampValue(mid, 100, 5, 5);
  assert.ok(Math.abs(end - 100) < 0.01);
});

test('computeTransitProgress tracks progress from launch to atmospheric entry', () => {
  assert.equal(computeTransitProgress(420, 420, 56), 0);
  const mid = computeTransitProgress(238, 420, 56);
  assert.ok(Math.abs(mid - 0.5) < 0.01);
  assert.equal(computeTransitProgress(40, 420, 56), 1);
});

test('computeTargetBearingDelta returns 0 when aimed directly at target along -Z', () => {
  const delta = computeTargetBearingDelta(0, 0, 0, 0, -400);
  assert.ok(Math.abs(delta) < 1e-6);
});

test('computeHopSquashStretch preserves approximate volume', () => {
  const air = computeHopSquashStretch(1);
  assert.ok(air.scaleY > 1 && air.scaleXZ < 1);
  assert.ok(Math.abs(air.scaleY * air.scaleXZ * air.scaleXZ - 1) < 0.01);

  const land = computeHopSquashStretch(-1);
  assert.ok(land.scaleY < 1 && land.scaleXZ > 1);
  assert.ok(Math.abs(land.scaleY * land.scaleXZ * land.scaleXZ - 1) < 0.01);
});

test('computeSpringPopScale starts small, overshoots subtly, and settles at 1', () => {
  assert.equal(computeSpringPopScale(0), 0.05);
  assert.equal(computeSpringPopScale(1.0, 0.55), 1.0);
});
