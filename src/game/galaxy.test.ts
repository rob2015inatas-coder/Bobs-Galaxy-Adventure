import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIOMES,
  generateNearbyStarSystems,
  generatePlanet,
  generateStarSystem,
  PLANET_SURFACE_RADIUS,
  planetaryCurvatureDrop,
  sampleGridTerrainHeight,
  samplePlanetSurfaceWaterY,
  samplePlanetTerrainHeight,
} from './galaxy';

test('planet generation is deterministic for the same galaxy seed and coordinates', () => {
  const a = generatePlanet('BOB-ALPHA-7', 2, -1, 0);
  const b = generatePlanet('BOB-ALPHA-7', 2, -1, 0);
  assert.deepEqual(a, b);
});

test('different coordinates or planet indices yield distinct planets', () => {
  const p0 = generatePlanet('BOB-ALPHA-7', 0, 0, 0);
  const p1 = generatePlanet('BOB-ALPHA-7', 0, 0, 1);
  const pOther = generatePlanet('BOB-ALPHA-7', 5, -3, 0);

  assert.notEqual(p0.seed, p1.seed);
  assert.notEqual(p0.seed, pOther.seed);
  assert.notEqual(p0.name, pOther.name);
});

test('single star system holds 216+ planets and spans all 21 planet biome types', () => {
  const biomeIds = Object.keys(BIOMES);
  assert.equal(biomeIds.length, 21);
  for (const required of [
    'radiant_saltflat',
    'plasma_steppe',
    'amber_badlands',
    'void_glacier',
    'neon_lagoon',
  ]) {
    assert.ok(biomeIds.includes(required), `Missing new planet type: ${required}`);
  }

  const sys = generateStarSystem('BOB-EUCLID-1', 0, 0, 0, 0);
  assert.ok(sys.planets.length >= 216, `Expected >= 216 planets in single star system, got ${sys.planets.length}`);
  assert.ok(sys.planets.every((p) => p.systemName === sys.systemName));

  const representedBiomes = new Set(sys.planets.map((p) => p.biome.id));
  for (const id of biomeIds) {
    assert.ok(representedBiomes.has(id as keyof typeof BIOMES), `System should include biome ${id}`);
  }

  const nearby = generateNearbyStarSystems('BOB-EUCLID-1', 0, 0);
  assert.equal(nearby.length, 1);
  assert.equal(nearby[0].planets.length, sys.planets.length);
  assert.equal(nearby[0].distanceLy, 0);

  const uniqueNames = new Set(sys.planets.map((p) => p.name));
  assert.equal(uniqueNames.size, sys.planets.length, 'Every planet in the system must have a unique name');
});

test('terrain heightfield is continuous, planetary scale (>=1000m radius), and keeps spawn basin above ocean level', () => {
  assert.ok(PLANET_SURFACE_RADIUS >= 1000, `Expected planetary radius >= 1000, got ${PLANET_SURFACE_RADIUS}`);
  const planet = generatePlanet('BOB-ALPHA-7', 0, 0, 0);
  const hOrigin = samplePlanetTerrainHeight(planet, 0, 0);
  const hNear = samplePlanetTerrainHeight(planet, 0.5, 0.5);
  const waterOrigin = samplePlanetSurfaceWaterY(planet, 0, 0);
  assert.ok(hOrigin > waterOrigin, 'Spawn origin must be above local ocean level');
  assert.ok(Math.abs(hOrigin - hNear) < 2, 'Terrain height should be continuous');
});

test('planetary curvature drops smoothly toward horizon while keeping water depth invariant', () => {
  const planet = generatePlanet('BOB-ALPHA-7', 1, 2, 0);
  assert.equal(planetaryCurvatureDrop(0, 0), 0);
  assert.equal(planetaryCurvatureDrop(15, 15), 0);
  const farDrop = planetaryCurvatureDrop(850, 0);
  assert.ok(farDrop > 40, `Expected noticeable horizon curvature at 850m, got ${farDrop}`);

  // Relative elevation above water surface matches curvature-corrected terrain height
  const waterAtFar = samplePlanetSurfaceWaterY(planet, 850, 0);
  assert.ok(Math.abs((planet.oceanLevel - farDrop) - waterAtFar) < 1e-6);

  // Sample wide terrain points to confirm substantial planetary geological relief
  let minRel = Infinity;
  let maxRel = -Infinity;
  for (let x = -900; x <= 900; x += 150) {
    for (let z = -900; z <= 900; z += 150) {
      const rel = samplePlanetTerrainHeight(planet, x, z) - samplePlanetSurfaceWaterY(planet, x, z);
      if (rel < minRel) minRel = rel;
      if (rel > maxRel) maxRel = rel;
    }
  }
  assert.ok(maxRel - minRel > 28, `Expected broad planetary relief range > 28m, got ${maxRel - minRel}`);
});

test('sampleGridTerrainHeight matches exact triangle faces on the ground mesh', () => {
  const grid = {
    size: 20,
    segments: 2,
    // 3x3 vertices: (-10,-10)..(10,10)
    heights: new Float32Array([
      0, 10, 10,
      10, 20, 20,
      10, 20, 30,
    ]),
  };
  // Exact vertex hits
  assert.equal(sampleGridTerrainHeight(grid, -10, -10), 0);
  assert.equal(sampleGridTerrainHeight(grid, 0, 0), 20);
  assert.equal(sampleGridTerrainHeight(grid, 10, 10), 30);

  // Inside first triangle of first quad [(-10,-10), (-10,0), (0,-10)]: u=0.25, v=0.25 -> 0 + 2.5 + 2.5 = 5
  assert.ok(Math.abs(sampleGridTerrainHeight(grid, -7.5, -7.5) - 5) < 1e-6);
  // Center of diagonal (0,-10)->(-10,0) at u=0.5, v=0.5 -> 10
  assert.ok(Math.abs(sampleGridTerrainHeight(grid, -5, -5) - 10) < 1e-6);
  // Inside second triangle of first quad [(0,0) = 20, (-10,0) = 10, (0,-10) = 10]: u=0.75, v=0.75 -> 20 - 2.5 - 2.5 = 15
  assert.ok(Math.abs(sampleGridTerrainHeight(grid, -2.5, -2.5) - 15) < 1e-6);
});
