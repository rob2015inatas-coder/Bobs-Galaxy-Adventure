import test from 'node:test';
import assert from 'node:assert/strict';
import { generateAlienCitizenName, generateAlienCitySpecs } from './cities';
import { generatePlanet } from './galaxy';
import { mulberry32 } from './prng';

test('generateAlienCitySpecs creates deterministic alien cities with multiple habitation pods and citizens', () => {
  const planet = generatePlanet('BOB-EUCLID-1', 0, 0, 0);
  const citiesA = generateAlienCitySpecs(planet);
  const citiesB = generateAlienCitySpecs(planet);

  assert.deepEqual(citiesA, citiesB);
  assert.ok(citiesA.length >= 3);
  assert.ok(citiesA[0].targetDist <= 200, 'First alien city should be within early exploration range');
  for (const city of citiesA) {
    assert.ok(city.podCount >= 6, `Expected >= 6 habitation pods, got ${city.podCount}`);
    assert.ok(city.citizenCount >= 6, `Expected >= 6 alien citizens, got ${city.citizenCount}`);
    assert.ok(city.name.length > 3);
  }
});

test('generateAlienCitizenName generates distinct deterministic citizen names', () => {
  const rng = mulberry32(42);
  const a = generateAlienCitizenName(rng);
  const b = generateAlienCitizenName(rng);
  assert.ok(a.includes('-'));
  assert.notEqual(a, b);
});
