import { FaunaSpeciesSpec } from './fauna';
import { BiomeId, BIOMES, PlanetSpec } from './galaxy';

export type ResourceId = 'ferrite' | 'tritium' | 'quantum' | 'copper' | 'gold' | 'uranium' | 'wood';

export interface CodexBiomeEntry {
  biomeId: BiomeId;
  label: string;
  discovered: boolean;
  examplePlanet: string;
  temperatureRange: string;
  hazardNote: string;
  resourceName: string;
  visitCount: number;
  swatchColor: string;
}

export interface CodexCreatureEntry {
  key: string;
  name: string;
  bodyPlan: FaunaSpeciesSpec['bodyPlan'];
  temperament: FaunaSpeciesSpec['temperament'];
  planetName: string;
  biomeLabel: string;
  accentColor: string;
  notes: string;
}

export interface CodexResourceEntry {
  id: ResourceId;
  name: string;
  discovered: boolean;
  source: string;
  uses: string;
  totalCollected: number;
  color: string;
}

export interface CodexState {
  biomes: Record<BiomeId, CodexBiomeEntry>;
  creatures: Record<string, CodexCreatureEntry>;
  resources: Record<ResourceId, CodexResourceEntry>;
}

const CODEX_STORAGE_KEY = 'bobs-galaxy-codex-v1';

const RESOURCE_CATALOG: Record<ResourceId, Omit<CodexResourceEntry, 'discovered' | 'totalCollected'>> = {
  ferrite: {
    id: 'ferrite',
    name: 'Ferrite Dust',
    source: 'Planetary Crystal Veins & Mineral Extractors',
    uses: 'Primary structural alloy for base building and hull repairs.',
    color: '#e2e8f0',
  },
  tritium: {
    id: 'tritium',
    name: 'Tritium Fuel',
    source: 'High-Orbit Asteroids & Planetary Deposits',
    uses: 'Powers pulse thrusters, Solar Arrays, and Mineral Extractors.',
    color: '#22d3ee',
  },
  quantum: {
    id: 'quantum',
    name: 'Quantum Shard',
    source: 'Rare Crystal Veins & Neutralized Sentinels',
    uses: 'Powers Beacon Towers and advanced deep-space relays.',
    color: '#c084fc',
  },
  copper: {
    id: 'copper',
    name: 'Copper Ore',
    source: 'Copper Mineral Veins & Mineable Surface Rocks',
    uses: 'Conductive alloy for Protection Domes, electronics, and ship wiring.',
    color: '#ea580c',
  },
  gold: {
    id: 'gold',
    name: 'Gold Nugget',
    source: 'Rich Gold Veins & Deep Surface Boulders',
    uses: 'High-conductivity plating for precision capacitors and rare gear.',
    color: '#facc15',
  },
  uranium: {
    id: 'uranium',
    name: 'Uranium Isotopes',
    source: 'Radioactive Uranium Veins',
    uses: 'High-density nuclear fuel cores and advanced outpost reactors.',
    color: '#84cc16',
  },
  wood: {
    id: 'wood',
    name: 'Alien Timber',
    source: 'Planetary Alien Flora & Coral-Palm Trees',
    uses: 'Organic structural timber for watchtowers, bio-fuel refining, and campfire rations.',
    color: '#d97706',
  },
};

export function createInitialCodex(): CodexState {
  const biomes = {} as Record<BiomeId, CodexBiomeEntry>;
  (Object.keys(BIOMES) as BiomeId[]).forEach((id) => {
    const b = BIOMES[id];
    biomes[id] = {
      biomeId: id,
      label: b.label,
      discovered: false,
      examplePlanet: 'Uncharted',
      temperatureRange: 'Unknown',
      hazardNote: b.hazardNote,
      resourceName: b.resourceName,
      visitCount: 0,
      swatchColor: b.groundMid,
    };
  });

  const resources = {
    ferrite: { ...RESOURCE_CATALOG.ferrite, discovered: true, totalCollected: 12 },
    tritium: { ...RESOURCE_CATALOG.tritium, discovered: true, totalCollected: 8 },
    quantum: { ...RESOURCE_CATALOG.quantum, discovered: false, totalCollected: 0 },
    copper: { ...RESOURCE_CATALOG.copper, discovered: false, totalCollected: 0 },
    gold: { ...RESOURCE_CATALOG.gold, discovered: false, totalCollected: 0 },
    uranium: { ...RESOURCE_CATALOG.uranium, discovered: false, totalCollected: 0 },
    wood: { ...RESOURCE_CATALOG.wood, discovered: false, totalCollected: 0 },
  };

  return {
    biomes,
    creatures: {},
    resources,
  };
}

export function recordPlanetDiscovery(codex: CodexState, planet: PlanetSpec): CodexState {
  const prev = codex.biomes[planet.biome.id];
  if (!prev) return codex;
  const nextEntry: CodexBiomeEntry = {
    ...prev,
    discovered: true,
    examplePlanet: prev.discovered ? prev.examplePlanet : planet.name,
    temperatureRange: `${planet.temperatureC}°C`,
    visitCount: prev.visitCount + 1,
  };
  return {
    ...codex,
    biomes: {
      ...codex.biomes,
      [planet.biome.id]: nextEntry,
    },
  };
}

export function recordCreatureDiscovery(
  codex: CodexState,
  species: FaunaSpeciesSpec,
  planet: PlanetSpec,
): CodexState {
  const key = `${species.name}:${planet.biome.id}`;
  if (codex.creatures[key]) return codex;
  const fallbackNote =
    species.temperament === 'aggressive'
      ? `Territorial ${species.bodyPlan} predator spotted on ${planet.name}. Hunt for food rations or keep distance.`
      : species.temperament === 'neutral'
        ? `Calm ${species.bodyPlan} native to ${planet.biome.label}. Peaceful unless provoked into defending itself.`
        : species.temperament === 'aquatic'
          ? `Amphibious ocean swimmer inhabiting the seas of ${planet.name}. Graceful in deep water.`
          : `Docile ${species.bodyPlan} native to ${planet.biome.label}. Friendly grazer and reliable ration source.`;
  const behaviorNote = species.description ? `${species.description} (${planet.name})` : fallbackNote;

  return {
    ...codex,
    creatures: {
      ...codex.creatures,
      [key]: {
        key,
        name: species.name,
        bodyPlan: species.bodyPlan,
        temperament: species.temperament,
        planetName: planet.name,
        biomeLabel: planet.biome.label,
        accentColor: species.accentColor,
        notes: behaviorNote,
      },
    },
  };
}

export function recordResourceDiscovery(
  codex: CodexState,
  resourceId: ResourceId,
  amountAdded: number,
): CodexState {
  const prev = codex.resources[resourceId];
  if (!prev) return codex;
  return {
    ...codex,
    resources: {
      ...codex.resources,
      [resourceId]: {
        ...prev,
        discovered: true,
        totalCollected: prev.totalCollected + Math.max(0, amountAdded),
      },
    },
  };
}

export function getCodexSummaryCounts(codex: CodexState): {
  discoveredBiomes: number;
  totalBiomes: number;
  discoveredCreatures: number;
  discoveredResources: number;
  totalResources: number;
} {
  const biomeList = Object.values(codex.biomes);
  const resourceList = Object.values(codex.resources);
  return {
    discoveredBiomes: biomeList.filter((b) => b.discovered).length,
    totalBiomes: biomeList.length,
    discoveredCreatures: Object.keys(codex.creatures).length,
    discoveredResources: resourceList.filter((r) => r.discovered).length,
    totalResources: resourceList.length,
  };
}

export function loadSavedCodex(): CodexState {
  const base = createInitialCodex();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(CODEX_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<CodexState>;
    return {
      biomes: { ...base.biomes, ...(parsed.biomes ?? {}) },
      creatures: { ...(parsed.creatures ?? {}) },
      resources: { ...base.resources, ...(parsed.resources ?? {}) },
    };
  } catch {
    return base;
  }
}

export function saveCodex(codex: CodexState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CODEX_STORAGE_KEY, JSON.stringify(codex));
  } catch {
    // Ignore storage quota errors
  }
}
