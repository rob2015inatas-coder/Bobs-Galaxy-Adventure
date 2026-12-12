import test from 'node:test';
import assert from 'node:assert/strict';
import { computePlanetSoundscape } from './soundscape';

test('computePlanetSoundscape maps cold temperatures to higher harmonic pitch than hot worlds', () => {
  const icy = computePlanetSoundscape(-65, 'clear', false);
  const magma = computePlanetSoundscape(210, 'clear', false);
  assert.ok(icy.droneFreqHz > magma.droneFreqHz);
  assert.equal(icy.waveform, 'sine');
  assert.equal(magma.waveform, 'sawtooth');
});

test('computePlanetSoundscape reflects weather intensity in filter cutoff and noise', () => {
  const clear = computePlanetSoundscape(20, 'clear', false);
  const storm = computePlanetSoundscape(20, 'dust_storm', false);
  const rain = computePlanetSoundscape(20, 'acid_rain', false);
  assert.ok(storm.noiseGain > clear.noiseGain);
  assert.ok(rain.filterCutoffHz > clear.filterCutoffHz);
  assert.ok(storm.lfoRateHz > clear.lfoRateHz);
});

test('computePlanetSoundscape attenuates noise and lowers cutoff in orbital space', () => {
  const surface = computePlanetSoundscape(25, 'dust_storm', false);
  const space = computePlanetSoundscape(25, 'dust_storm', true);
  assert.ok(space.noiseGain < surface.noiseGain);
  assert.ok(space.filterCutoffHz < surface.filterCutoffHz);
  assert.equal(space.waveform, 'sine');
});
