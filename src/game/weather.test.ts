import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_WEATHER_IDS,
  isAcidRainProtected,
  pickNextWeather,
  WEATHER_SPECS,
} from './weather';

test('clearing weather always transitions into an active weather effect', () => {
  const nextA = pickNextWeather('clear', 'toxic_spire', 0.2);
  const nextB = pickNextWeather('clear', 'golden_dune', 0.15);
  const nextC = pickNextWeather('clear', 'lush_paradise', 0.1);

  assert.equal(nextA, 'acid_rain');
  assert.equal(nextB, 'dust_storm');
  assert.notEqual(nextC, 'clear');
});

test('active storms transition either to clear or a different storm type', () => {
  assert.equal(pickNextWeather('acid_rain', 'lush_paradise', 0.15), 'clear');
  const shifted = pickNextWeather('acid_rain', 'lush_paradise', 0.8);
  assert.notEqual(shifted, 'acid_rain');
  assert.ok(WEATHER_SPECS[shifted]);
});

test('weather catalog includes 24 total conditions including sandstorm, tornado, volcano_eruption, and earthquake', () => {
  assert.ok(ALL_WEATHER_IDS.length >= 24, `Expected >= 24 weather types, got ${ALL_WEATHER_IDS.length}`);
  assert.ok(WEATHER_SPECS.sandstorm);
  assert.ok(WEATHER_SPECS.tornado);
  assert.ok(WEATHER_SPECS.volcano_eruption);
  assert.ok(WEATHER_SPECS.earthquake);
  assert.equal(WEATHER_SPECS.tornado.hasTornadoFunnel, true);
  assert.ok((WEATHER_SPECS.earthquake.quakeIntensity ?? 0) > 0.3);
  assert.ok((WEATHER_SPECS.volcano_eruption.quakeIntensity ?? 0) > 0.2);
});

test('acid rain protects ship, hab pod, and protection dome while exposing on-foot players', () => {
  assert.equal(
    isAcidRainProtected({ inShip: true, insideHabPod: false, insideProtectionDome: false }),
    true,
  );
  assert.equal(
    isAcidRainProtected({ inShip: false, insideHabPod: true, insideProtectionDome: false }),
    true,
  );
  assert.equal(
    isAcidRainProtected({ inShip: false, insideHabPod: false, insideProtectionDome: true }),
    true,
  );
  assert.equal(
    isAcidRainProtected({ inShip: false, insideHabPod: false, insideProtectionDome: false }),
    false,
  );
});

test('weather specs contain zero shield copy and acid rain guides players to Protection Dome', () => {
  assert.match(WEATHER_SPECS.acid_rain.toastMessage, /Protection Dome/);
  for (const spec of Object.values(WEATHER_SPECS)) {
    assert.equal(/shield/i.test(spec.toastMessage), false);
    assert.equal(/shield/i.test(spec.statusEffectLabel), false);
  }
});
