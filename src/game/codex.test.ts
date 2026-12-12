import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialCodex,
  getCodexSummaryCounts,
  recordCreatureDiscovery,
  recordPlanetDiscovery,
  recordResourceDiscovery,
} from './codex';
import { generatePlanet } from './galaxy';
import { generatePlanetFaunaSpecs } from './fauna';

test('createInitialCodex initializes all biomes undiscovered and base resources', () => {
  const codex = createInitialCodex();
  const counts = getCodexSummaryCounts(codex);
  assert.equal(counts.discoveredBiomes, 0);
  assert.ok(counts.totalBiomes >= 21);
  assert.equal(counts.discoveredCreatures, 0);
  assert.equal(counts.discoveredResources, 2);
  assert.equal(counts.totalResources, 7);
});

test('recordPlanetDiscovery marks planet biome discovered and increments visit count', () => {
  let codex = createInitialCodex();
  const planet = generatePlanet('BOB-EUCLID-1', 0, 0, 0);
  codex = recordPlanetDiscovery(codex, planet);
  codex = recordPlanetDiscovery(codex, planet);

  const entry = codex.biomes[planet.biome.id];
  assert.equal(entry.discovered, true);
  assert.equal(entry.examplePlanet, planet.name);
  assert.equal(entry.visitCount, 2);
});

test('recordCreatureDiscovery and recordResourceDiscovery catalog unique discoveries including new ores', () => {
  let codex = createInitialCodex();
  const planet = generatePlanet('BOB-EUCLID-1', 1, 0, 1);
  const { species: [species] } = generatePlanetFaunaSpecs(planet);

  codex = recordCreatureDiscovery(codex, species, planet);
  codex = recordCreatureDiscovery(codex, species, planet); // duplicate ignored
  codex = recordResourceDiscovery(codex, 'quantum', 4);
  codex = recordResourceDiscovery(codex, 'copper', 3);
  codex = recordResourceDiscovery(codex, 'gold', 2);
  codex = recordResourceDiscovery(codex, 'uranium', 1);
  codex = recordResourceDiscovery(codex, 'wood', 5);

  const counts = getCodexSummaryCounts(codex);
  assert.equal(counts.discoveredCreatures, 1);
  assert.equal(counts.discoveredResources, 7);
  assert.equal(codex.resources.quantum.totalCollected, 4);
  assert.equal(codex.resources.copper.totalCollected, 3);
  assert.equal(codex.resources.gold.totalCollected, 2);
  assert.equal(codex.resources.uranium.totalCollected, 1);
  assert.equal(codex.resources.wood.totalCollected, 5);
});
