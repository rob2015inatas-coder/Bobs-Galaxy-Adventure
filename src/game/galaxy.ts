import { fbm2D, hashString, mulberry32, ridgedNoise2D } from './prng';

export type BiomeId =
  | 'lush_paradise'
  | 'crimson_caldera'
  | 'biolum_tundra'
  | 'golden_dune'
  | 'toxic_spire'
  | 'crystal_abyss'
  | 'amethyst_nebula'
  | 'obsidian_basalt'
  | 'cobalt_archipelago'
  | 'coral_savanna'
  | 'sulfur_badlands'
  | 'jade_canopy'
  | 'frozen_methane'
  | 'volcanic_ash'
  | 'prism_canyon'
  | 'scarlet_fungus'
  | 'radiant_saltflat'
  | 'plasma_steppe'
  | 'amber_badlands'
  | 'void_glacier'
  | 'neon_lagoon';

export interface BiomePalette {
  id: BiomeId;
  label: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  sunColor: string;
  groundLow: string;
  groundMid: string;
  groundHigh: string;
  oceanColor: string;
  floraPrimary: string;
  floraAccent: string;
  crystalColor: string;
  resourceName: string;
  hazardNote: string;
}

export interface PlanetSpec {
  seed: number;
  seedCode: string;
  name: string;
  systemName: string;
  sectorX: number;
  sectorY: number;
  planetIndex: number;
  biome: BiomePalette;
  terrainScale: number;
  terrainAmplitude: number;
  ridgeFactor: number;
  oceanLevel: number;
  gravity: number;
  atmosphereDensity: number;
  hasRings: boolean;
  ringColor: string;
  moonCount: number;
  sentinelLevel: 'Low' | 'Moderate' | 'High';
  temperatureC: number;
  floraCount: number;
  crystalCount: number;
  monolithCount: number;
}

export interface StarSystemNode {
  sectorX: number;
  sectorY: number;
  systemName: string;
  starColor: string;
  starClass: string;
  distanceLy: number;
  planets: PlanetSpec[];
}

export const BIOMES: Record<BiomeId, BiomePalette> = {
  lush_paradise: {
    id: 'lush_paradise',
    label: 'Lush Paradise',
    skyTop: '#164e78',
    skyHorizon: '#e8a87c',
    fogColor: '#d99b78',
    sunColor: '#fff0cc',
    groundLow: '#1b6b63',
    groundMid: '#2f9e73',
    groundHigh: '#8a725a',
    oceanColor: '#0e7490',
    floraPrimary: '#10b981',
    floraAccent: '#f59e0b',
    crystalColor: '#22d3ee',
    resourceName: 'Starbulb & Ferrite',
    hazardNote: 'Temperate Breeze',
  },
  crimson_caldera: {
    id: 'crimson_caldera',
    label: 'Crimson Caldera',
    skyTop: '#2a0d19',
    skyHorizon: '#d95338',
    fogColor: '#b8422c',
    sunColor: '#ffae70',
    groundLow: '#2b191d',
    groundMid: '#6e2824',
    groundHigh: '#a84f32',
    oceanColor: '#ea580c',
    floraPrimary: '#f97316',
    floraAccent: '#fde047',
    crystalColor: '#fb7185',
    resourceName: 'Solanium & Magma Core',
    hazardNote: 'Thermal Updrafts',
  },
  biolum_tundra: {
    id: 'biolum_tundra',
    label: 'Bioluminescent Tundra',
    skyTop: '#0b1838',
    skyHorizon: '#569cd6',
    fogColor: '#4882b8',
    sunColor: '#d8f3ff',
    groundLow: '#1e3a5f',
    groundMid: '#7cb5d9',
    groundHigh: '#e2eef8',
    oceanColor: '#0c4a6e',
    floraPrimary: '#38bdf8',
    floraAccent: '#a7f3d0',
    crystalColor: '#67e8f9',
    resourceName: 'Dioxite & Frost Crystal',
    hazardNote: 'Sub-Zero Squalls',
  },
  golden_dune: {
    id: 'golden_dune',
    label: 'Golden Mesa',
    skyTop: '#1c3a5e',
    skyHorizon: '#f2b866',
    fogColor: '#dfa75c',
    sunColor: '#fff4d6',
    groundLow: '#9c5a2c',
    groundMid: '#d9934c',
    groundHigh: '#edd09e',
    oceanColor: '#0f766e',
    floraPrimary: '#84cc16',
    floraAccent: '#facc15',
    crystalColor: '#f59e0b',
    resourceName: 'Cactus Flesh & Gold',
    hazardNote: 'Solar Glare',
  },
  toxic_spire: {
    id: 'toxic_spire',
    label: 'Emerald Spire',
    skyTop: '#10261b',
    skyHorizon: '#65b86e',
    fogColor: '#4f9959',
    sunColor: '#d9f99d',
    groundLow: '#1b3626',
    groundMid: '#3a7a47',
    groundHigh: '#7ca355',
    oceanColor: '#3f6212',
    floraPrimary: '#a3e635',
    floraAccent: '#2dd4bf',
    crystalColor: '#4ade80',
    resourceName: 'Ammonia & Jade Shard',
    hazardNote: 'Spore Haze',
  },
  crystal_abyss: {
    id: 'crystal_abyss',
    label: 'Quantum Rift',
    skyTop: '#0d0b24',
    skyHorizon: '#6d4aff',
    fogColor: '#4c38b8',
    sunColor: '#e0e7ff',
    groundLow: '#1a1635',
    groundMid: '#372b6b',
    groundHigh: '#7c65b8',
    oceanColor: '#312e81',
    floraPrimary: '#818cf8',
    floraAccent: '#38bdf8',
    crystalColor: '#c084fc',
    resourceName: 'Tritium & Quantum Shard',
    hazardNote: 'Graviton Anomalies',
  },
  amethyst_nebula: {
    id: 'amethyst_nebula',
    label: 'Amethyst Highlands',
    skyTop: '#230b38',
    skyHorizon: '#c084fc',
    fogColor: '#9333ea',
    sunColor: '#fae8ff',
    groundLow: '#2e1065',
    groundMid: '#581c87',
    groundHigh: '#a855f7',
    oceanColor: '#4c1d95',
    floraPrimary: '#f472b6',
    floraAccent: '#38bdf8',
    crystalColor: '#e879f9',
    resourceName: 'Indium & Amethyst Core',
    hazardNote: 'Ionized Squalls',
  },
  obsidian_basalt: {
    id: 'obsidian_basalt',
    label: 'Obsidian Basalt',
    skyTop: '#090d16',
    skyHorizon: '#64748b',
    fogColor: '#475569',
    sunColor: '#fde68a',
    groundLow: '#0f172a',
    groundMid: '#334155',
    groundHigh: '#94a3b8',
    oceanColor: '#1e293b',
    floraPrimary: '#f59e0b',
    floraAccent: '#ef4444',
    crystalColor: '#38bdf8',
    resourceName: 'Basalt & Magnetite',
    hazardNote: 'Static Ashfall',
  },
  cobalt_archipelago: {
    id: 'cobalt_archipelago',
    label: 'Cobalt Archipelago',
    skyTop: '#0a2e5c',
    skyHorizon: '#67e8f9',
    fogColor: '#38bdf8',
    sunColor: '#ffffff',
    groundLow: '#0f766e',
    groundMid: '#2dd4bf',
    groundHigh: '#f1f5f9',
    oceanColor: '#0284c7',
    floraPrimary: '#22d3ee',
    floraAccent: '#fde047',
    crystalColor: '#60a5fa',
    resourceName: 'Kelp Sac & Cobalt',
    hazardNote: 'Oceanic Monsoons',
  },
  coral_savanna: {
    id: 'coral_savanna',
    label: 'Coral Savanna',
    skyTop: '#1e293b',
    skyHorizon: '#fb7185',
    fogColor: '#e11d48',
    sunColor: '#fef3c7',
    groundLow: '#881337',
    groundMid: '#e11d48',
    groundHigh: '#fda4af',
    oceanColor: '#0e7490',
    floraPrimary: '#fbbf24',
    floraAccent: '#34d399',
    crystalColor: '#fb7185',
    resourceName: 'Paraffinium & Coral',
    hazardNote: 'Warm Trade Winds',
  },
  sulfur_badlands: {
    id: 'sulfur_badlands',
    label: 'Sulfur Badlands',
    skyTop: '#292510',
    skyHorizon: '#eab308',
    fogColor: '#ca8a04',
    sunColor: '#fef9c3',
    groundLow: '#422006',
    groundMid: '#a16207',
    groundHigh: '#fde047',
    oceanColor: '#713f12',
    floraPrimary: '#facc15',
    floraAccent: '#a3e635',
    crystalColor: '#eab308',
    resourceName: 'Copper & Sulfur Vent',
    hazardNote: 'Corrosive Rain',
  },
  jade_canopy: {
    id: 'jade_canopy',
    label: 'Jade Canopy',
    skyTop: '#064e3b',
    skyHorizon: '#6ee7b7',
    fogColor: '#10b981',
    sunColor: '#ecfdf5',
    groundLow: '#064e3b',
    groundMid: '#059669',
    groundHigh: '#a7f3d0',
    oceanColor: '#0f766e',
    floraPrimary: '#34d399',
    floraAccent: '#fbbf24',
    crystalColor: '#10b981',
    resourceName: 'Gold & Emerald Vine',
    hazardNote: 'Dense Monsoon Mist',
  },
  frozen_methane: {
    id: 'frozen_methane',
    label: 'Frozen Methane',
    skyTop: '#082f49',
    skyHorizon: '#bae6fd',
    fogColor: '#7dd3fc',
    sunColor: '#f0f9ff',
    groundLow: '#0c4a6e',
    groundMid: '#38bdf8',
    groundHigh: '#e0f2fe',
    oceanColor: '#0369a1',
    floraPrimary: '#7dd3fc',
    floraAccent: '#c084fc',
    crystalColor: '#e0f2fe',
    resourceName: 'Uranium & Cryo Ice',
    hazardNote: 'Cryogenic Gales',
  },
  volcanic_ash: {
    id: 'volcanic_ash',
    label: 'Volcanic Ash',
    skyTop: '#18181b',
    skyHorizon: '#f97316',
    fogColor: '#c2410c',
    sunColor: '#fed7aa',
    groundLow: '#18181b',
    groundMid: '#52525b',
    groundHigh: '#ea580c',
    oceanColor: '#dc2626',
    floraPrimary: '#fb923c',
    floraAccent: '#fde047',
    crystalColor: '#f97316',
    resourceName: 'Copper & Pyro Basalt',
    hazardNote: 'Ember Squalls',
  },
  prism_canyon: {
    id: 'prism_canyon',
    label: 'Prism Canyon',
    skyTop: '#1e1b4b',
    skyHorizon: '#f472b6',
    fogColor: '#db2777',
    sunColor: '#fdf4ff',
    groundLow: '#4c1d95',
    groundMid: '#be185d',
    groundHigh: '#fbcfe8',
    oceanColor: '#0284c7',
    floraPrimary: '#38bdf8',
    floraAccent: '#f472b6',
    crystalColor: '#f472b6',
    resourceName: 'Gold & Prism Quartz',
    hazardNote: 'Refractive Flares',
  },
  scarlet_fungus: {
    id: 'scarlet_fungus',
    label: 'Scarlet Mycelium',
    skyTop: '#2d0a1a',
    skyHorizon: '#fb7185',
    fogColor: '#be123c',
    sunColor: '#ffe4e6',
    groundLow: '#4c0519',
    groundMid: '#9f1239',
    groundHigh: '#fda4af',
    oceanColor: '#881337',
    floraPrimary: '#f43f5e',
    floraAccent: '#a3e635',
    crystalColor: '#84cc16',
    resourceName: 'Uranium & Spore Cap',
    hazardNote: 'Acidic Sporefall',
  },
  radiant_saltflat: {
    id: 'radiant_saltflat',
    label: 'Radiant Saltflat',
    skyTop: '#0c4a6e',
    skyHorizon: '#fde68a',
    fogColor: '#f5d0fe',
    sunColor: '#fffbeb',
    groundLow: '#67e8f9',
    groundMid: '#f8fafc',
    groundHigh: '#fbcfe8',
    oceanColor: '#06b6d4',
    floraPrimary: '#f472b6',
    floraAccent: '#22d3ee',
    crystalColor: '#fbbf24',
    resourceName: 'Gold & Halite Crystal',
    hazardNote: 'Static Salt Squalls',
  },
  plasma_steppe: {
    id: 'plasma_steppe',
    label: 'Plasma Steppe',
    skyTop: '#170736',
    skyHorizon: '#fb923c',
    fogColor: '#9333ea',
    sunColor: '#fed7aa',
    groundLow: '#1e1b4b',
    groundMid: '#6d28d9',
    groundHigh: '#f97316',
    oceanColor: '#c026d3',
    floraPrimary: '#38bdf8',
    floraAccent: '#facc15',
    crystalColor: '#fb923c',
    resourceName: 'Quantum & Plasma Core',
    hazardNote: 'Ionized Plasma Arcs',
  },
  amber_badlands: {
    id: 'amber_badlands',
    label: 'Amber Canyon',
    skyTop: '#2c1810',
    skyHorizon: '#f59e0b',
    fogColor: '#b45309',
    sunColor: '#fef3c7',
    groundLow: '#451a03',
    groundMid: '#b45309',
    groundHigh: '#fcd34d',
    oceanColor: '#d97706',
    floraPrimary: '#14b8a6',
    floraAccent: '#fbbf24',
    crystalColor: '#f59e0b',
    resourceName: 'Copper & Amber Resin',
    hazardNote: 'Thermal Sandstorms',
  },
  void_glacier: {
    id: 'void_glacier',
    label: 'Void Glacier',
    skyTop: '#030712',
    skyHorizon: '#4338ca',
    fogColor: '#312e81',
    sunColor: '#c7d2fe',
    groundLow: '#020617',
    groundMid: '#1e293b',
    groundHigh: '#a5f3fc',
    oceanColor: '#1e1b4b',
    floraPrimary: '#2dd4bf',
    floraAccent: '#a78bfa',
    crystalColor: '#67e8f9',
    resourceName: 'Tritium & Void Frost',
    hazardNote: 'Abyssal Cryo Gales',
  },
  neon_lagoon: {
    id: 'neon_lagoon',
    label: 'Bioluminescent Lagoon',
    skyTop: '#06283d',
    skyHorizon: '#34d399',
    fogColor: '#0d9488',
    sunColor: '#ccfbf1',
    groundLow: '#042f2e',
    groundMid: '#14b8a6',
    groundHigh: '#bef264',
    oceanColor: '#06b6d4',
    floraPrimary: '#fb7185',
    floraAccent: '#a3e635',
    crystalColor: '#22d3ee',
    resourceName: 'Starbulb & Pearl Ore',
    hazardNote: 'Tropical Monsoon Surge',
  },
};

const BIOME_KEYS = Object.keys(BIOMES) as BiomeId[];
const NEW_PLANET_BIOMES: BiomeId[] = [
  'radiant_saltflat',
  'plasma_steppe',
  'amber_badlands',
  'void_glacier',
  'neon_lagoon',
];

const SYLLABLES_A = [
  'Aethel', 'Vey', 'Kor', 'Zeph', 'Sol', 'Nyx', 'Orio', 'Kael', 'Thal', 'Lumi',
  'Valk', 'Syr', 'Ery', 'Drak', 'Cael', 'Astr', 'Bore', 'Hal', 'Myr', 'Xylo',
];
const SYLLABLES_B = [
  'ia', 'on', 'os', 'ara', 'eth', 'is', 'ora', 'um', 'ax', 'en',
  'alis', 'ov', 'yne', 'ar', 'ion', 'ea', 'us', 'an', 'ir', 'ex',
];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'Prime', 'Major', 'Minor'];
const PLANET_EPITHETS_BY_BIOME: Record<BiomeId, string[]> = {
  lush_paradise: ['Verdant', 'Emerald', 'Halcyon', 'Eden', 'Sylvan', 'Luminous'],
  crimson_caldera: ['Infernal', 'Magma', 'Cinder', 'Pyre', 'Scarlet', 'Scorched'],
  biolum_tundra: ['Frost', 'Glacial', 'Boreal', 'Aurora', 'Crystal', 'Cryo'],
  golden_dune: ['Solaris', 'Gilded', 'Sunfire', 'Mirage', 'Amber', 'Dune'],
  toxic_spire: ['Venom', 'Jade', 'Miasma', 'Spore', 'Emerald', 'Blight'],
  crystal_abyss: ['Quantum', 'Astral', 'Rift', 'Prismatic', 'Hyperion', 'Aether'],
  amethyst_nebula: ['Amethyst', 'Nebula', 'Violet', 'Starlight', 'Celestial', 'Mystic'],
  obsidian_basalt: ['Obsidian', 'Onyx', 'Basalt', 'Iron', 'Shadow', 'Titan'],
  cobalt_archipelago: ['Cobalt', 'Azure', 'Tidal', 'Pelagic', 'Cerulean', 'Deep'],
  coral_savanna: ['Coral', 'Rose', 'Horizon', 'Savanna', 'Saffron', 'Crimson'],
  sulfur_badlands: ['Sulfur', 'Brimstone', 'Rust', 'Ochre', 'Canyon', 'Storm'],
  jade_canopy: ['Jade', 'Canopy', 'Wild', 'Tempest', 'Moss', 'Verdant'],
  frozen_methane: ['Methane', 'Subzero', 'Icebound', 'Permafrost', 'Polar', 'Cobalt'],
  volcanic_ash: ['Ashen', 'Volcanic', 'Ember', 'Smoldering', 'Basalt', 'Cinder'],
  prism_canyon: ['Prism', 'Radiant', 'Iridescent', 'Spectrum', 'Quartz', 'Rose'],
  scarlet_fungus: ['Mycelium', 'Crimson', 'Fungal', 'Sporeshroud', 'Ruby', 'Bloom'],
  radiant_saltflat: ['Radiant', 'Halite', 'Ivory', 'Mirror', 'Saltwind', 'Sunlit'],
  plasma_steppe: ['Plasma', 'Ion', 'Volt', 'Pulsar', 'Arc', 'Hyper'],
  amber_badlands: ['Amber', 'Resin', 'Bronze', 'Sunchasm', 'Sienna', 'Golden'],
  void_glacier: ['Void', 'Abyssal', 'Eclipse', 'Midnight', 'Starfrost', 'Umbral'],
  neon_lagoon: ['Neon', 'Lagoon', 'Biolum', 'Turquoise', 'Reef', 'Tropic'],
};

const PLANET_ROOTS = [
  'Haven', 'Reach', 'Spire', 'Crown', 'Verge', 'Crest', 'Bastion', 'Hollow',
  'Nexus', 'Crucible', 'Sanctum', 'Citadel', 'Horizon', 'Vanguard', 'Cradle',
  'Expanse', 'Atoll', 'Forge', 'Vault', 'Cascade', 'Zenith', 'Frontier', 'Rift',
  'Mirage', 'Enclave', 'Drift', 'Aegis', 'Oasis', 'Pinnacle', 'Solstice', 'Keep',
];
const COOL_NUMERALS = ['Prime', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'IX'];

const STAR_CLASSES = [
  { label: 'G2 Yellow Dwarf', color: '#fde68a' },
  { label: 'K4 Amber Giant', color: '#fdba74' },
  { label: 'B8 Blue Hypergiant', color: '#93c5fd' },
  { label: 'M1 Crimson Star', color: '#fca5a5' },
  { label: 'F5 Binary White', color: '#e0f2fe' },
];

export function generatePlanetName(
  rng: () => number,
  biomeId?: BiomeId,
  planetIndex?: number,
): string {
  const epithets = biomeId ? PLANET_EPITHETS_BY_BIOME[biomeId] : SYLLABLES_A;
  const epithet = epithets[Math.floor(rng() * epithets.length)];
  if (typeof planetIndex === 'number') {
    const rootCount = PLANET_ROOTS.length; // 31 (prime)
    const root = PLANET_ROOTS[(planetIndex * 11 + 5) % rootCount];
    const cycle = Math.floor(planetIndex / rootCount);
    if (cycle === 0) {
      return `${epithet} ${root}`;
    }
    if (cycle <= COOL_NUMERALS.length) {
      return `${epithet} ${root} ${COOL_NUMERALS[cycle - 1]}`;
    }
    return `${epithet} ${root} ${COOL_NUMERALS[(cycle - 1) % COOL_NUMERALS.length]}-${cycle}`;
  }
  const root = PLANET_ROOTS[Math.floor(rng() * PLANET_ROOTS.length)];
  const suffix = rng() > 0.45 ? ` ${COOL_NUMERALS[Math.floor(rng() * COOL_NUMERALS.length)]}` : '';
  return `${epithet} ${root}${suffix}`;
}

export function generateSystemName(rng: () => number): string {
  const a = SYLLABLES_A[Math.floor(rng() * SYLLABLES_A.length)];
  const b = SYLLABLES_B[Math.floor(rng() * SYLLABLES_B.length)];
  const code = Math.floor(100 + rng() * 899);
  return `${a}${b}-${code}`;
}

export const PLANET_SURFACE_RADIUS = 1420;
export const PLANET_ORBITAL_CEILING = 240;
export const PLANET_CURVATURE_RADIUS = 3300;

export function planetaryCurvatureDrop(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const effectiveR = Math.max(0, r - 40);
  return (effectiveR * effectiveR) / (2 * PLANET_CURVATURE_RADIUS);
}

export function samplePlanetSurfaceWaterY(
  planet: Pick<PlanetSpec, 'oceanLevel'>,
  x: number,
  z: number,
): number {
  return planet.oceanLevel - planetaryCurvatureDrop(x, z);
}

export function generatePlanet(
  galaxySeed: string,
  sectorX: number,
  sectorY: number,
  planetIndex: number,
): PlanetSpec {
  const seedCode = `${galaxySeed}:${sectorX}:${sectorY}:${planetIndex}`;
  const seed = hashString(seedCode);
  const rng = mulberry32(seed);

  const sysSeed = hashString(`${galaxySeed}:${sectorX}:${sectorY}`);
  const sysRng = mulberry32(sysSeed);
  const systemName = generateSystemName(sysRng);

  let biomeKey: BiomeId;
  if (planetIndex >= 1 && planetIndex <= NEW_PLANET_BIOMES.length) {
    biomeKey = NEW_PLANET_BIOMES[planetIndex - 1];
  } else if (planetIndex > NEW_PLANET_BIOMES.length && planetIndex <= BIOME_KEYS.length) {
    biomeKey = BIOME_KEYS[(planetIndex * 7) % BIOME_KEYS.length];
  } else {
    biomeKey = BIOME_KEYS[Math.floor(rng() * BIOME_KEYS.length)];
  }
  const biome = BIOMES[biomeKey];

  const hasRings = rng() > 0.45;
  const sentinelRoll = rng();
  const sentinelLevel: PlanetSpec['sentinelLevel'] =
    sentinelRoll > 0.72 ? 'High' : sentinelRoll > 0.32 ? 'Moderate' : 'Low';

  const baseTemp =
    biomeKey === 'crimson_caldera' || biomeKey === 'volcanic_ash'
      ? 140 + rng() * 140
      : biomeKey === 'biolum_tundra' || biomeKey === 'frozen_methane' || biomeKey === 'void_glacier'
        ? -85 + rng() * 50
        : biomeKey === 'plasma_steppe'
          ? 48 + rng() * 44
          : biomeKey === 'golden_dune' ||
              biomeKey === 'coral_savanna' ||
              biomeKey === 'sulfur_badlands' ||
              biomeKey === 'amber_badlands'
            ? 34 + rng() * 36
            : biomeKey === 'obsidian_basalt'
              ? 65 + rng() * 45
              : biomeKey === 'radiant_saltflat'
                ? 22 + rng() * 20
                : 12 + rng() * 18;

  const terrainAmplitude =
    biomeKey === 'radiant_saltflat'
      ? 16 + rng() * 12
      : 30 + rng() * 24;
  const oceanLevel =
    biomeKey === 'neon_lagoon' || biomeKey === 'cobalt_archipelago'
      ? -0.8 + rng() * 3.6
      : -3.2 + rng() * 5.2;

  return {
    seed,
    seedCode,
    name: generatePlanetName(rng, biomeKey, planetIndex),
    systemName,
    sectorX,
    sectorY,
    planetIndex,
    biome,
    terrainScale: 0.0042 + rng() * 0.0024,
    terrainAmplitude,
    ridgeFactor: 0.24 + rng() * 0.36,
    oceanLevel,
    gravity: 0.75 + rng() * 0.6,
    atmosphereDensity: 0.5 + rng() * 0.5,
    hasRings,
    ringColor: biome.crystalColor,
    moonCount: 1 + Math.floor(rng() * 3),
    sentinelLevel,
    temperatureC: Math.round(baseTemp),
    floraCount: 540 + Math.floor(rng() * 200),
    crystalCount: 185 + Math.floor(rng() * 65),
    monolithCount: 14 + Math.floor(rng() * 5),
  };
}

export function generateStarSystem(
  galaxySeed: string,
  sectorX = 0,
  sectorY = 0,
  originX = 0,
  originY = 0,
): StarSystemNode {
  const sysSeed = hashString(`${galaxySeed}:${sectorX}:${sectorY}`);
  const rng = mulberry32(sysSeed);
  const systemName = generateSystemName(rng);
  const star = STAR_CLASSES[Math.floor(rng() * STAR_CLASSES.length)];
  // Consolidate all worlds into one expansive star system (+30+ more planets than before)
  const planetCount = 216 + Math.floor(rng() * 12);

  const planets: PlanetSpec[] = [];
  for (let i = 0; i < planetCount; i++) {
    planets.push(generatePlanet(galaxySeed, sectorX, sectorY, i));
  }

  const dx = sectorX - originX;
  const dy = sectorY - originY;
  const distanceLy = Math.round(Math.hypot(dx, dy) * 42 + (dx === 0 && dy === 0 ? 0 : 12));

  return {
    sectorX,
    sectorY,
    systemName,
    starColor: star.color,
    starClass: star.label,
    distanceLy,
    planets,
  };
}

export function generateNearbyStarSystems(
  galaxySeed: string,
  centerX = 0,
  centerY = 0,
): StarSystemNode[] {
  return [generateStarSystem(galaxySeed, centerX, centerY, centerX, centerY)];
}

interface PlanetaryCrater {
  x: number;
  z: number;
  radius: number;
  depth: number;
  rim: number;
}

const craterCache = new Map<number, PlanetaryCrater[]>();

function getPlanetaryCraters(seed: number): PlanetaryCrater[] {
  let cached = craterCache.get(seed);
  if (cached) return cached;
  const rng = mulberry32(seed + 7919);
  const craters: PlanetaryCrater[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + rng() * 0.75;
    const dist = i === 0 ? 185 + rng() * 50 : 290 + rng() * 920;
    const radius = 68 + rng() * 82;
    craters.push({
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist,
      radius,
      depth: 7.5 + rng() * 5.5,
      rim: 4.0 + rng() * 4.2,
    });
  }
  if (craterCache.size > 64) craterCache.clear();
  craterCache.set(seed, craters);
  return craters;
}

/**
 * Continuous procedural planetary heightfield at world (x, z) for a given PlanetSpec.
 * Combines smooth continental macro-relief, broad hills, gentle basins,
 * a clear spawn plateau near origin (0, 0), and subtle spherical horizon curvature.
 */
export function samplePlanetTerrainHeight(
  planet: PlanetSpec,
  x: number,
  z: number,
): number {
  const s = planet.terrainScale;
  const continental = fbm2D(x * 0.00155 + 7.1, z * 0.00155 - 4.3, planet.seed + 101, 3);
  const midlands = fbm2D(x * s * 0.72, z * s * 0.72, planet.seed, 3);
  const mountainMask = Math.max(
    0,
    Math.min(1, fbm2D(x * 0.0021 - 11.4, z * 0.0021 + 8.6, planet.seed + 307, 2) + 0.52),
  );
  const ridgeRaw = ridgedNoise2D(
    x * s * 0.48 + 13.7,
    z * s * 0.48 - 9.2,
    planet.seed + 503,
    3,
  );
  const ridge = Math.pow(Math.max(0, ridgeRaw), 1.45);

  let rawHeight =
    continental * planet.terrainAmplitude * 0.96 +
    midlands * planet.terrainAmplitude * 0.42 +
    (ridge - 0.24) * planet.terrainAmplitude * planet.ridgeFactor * (0.55 + mountainMask * 0.85);

  // Broad, smooth planetary impact basins (gentle bowl + soft rim without abrupt pits)
  const craters = getPlanetaryCraters(planet.seed);
  for (let i = 0; i < craters.length; i++) {
    const c = craters[i];
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.radius * 1.48) {
      const n = d / c.radius;
      if (n < 0.88) {
        const bowl = 1 - (n / 0.88) * (n / 0.88);
        rawHeight -= c.depth * bowl * bowl;
      }
      const rimDelta = (n - 0.94) / 0.28;
      const rimWeight = Math.exp(-rimDelta * rimDelta);
      rawHeight += c.rim * rimWeight;
    }
  }

  // Broad solid landing plateau near origin (0, 0) so initial spawn vista is always clear & even
  const distFromCenter = Math.hypot(x, z);
  const spawnRawT = Math.min(1, Math.max(0, (distFromCenter - 38) / 86));
  const spawnBlend = spawnRawT * spawnRawT * (3 - 2 * spawnRawT);
  const targetSpawnHeight = Math.max(planet.oceanLevel + 4.8, 2.2);
  let surfaceHeight = targetSpawnHeight * (1 - spawnBlend) + rawHeight * spawnBlend;

  // Gently dip unplayable outer rim (past 1480m border) below ocean shelf so planet forms a natural circular horizon
  if (distFromCenter > 1480) {
    const rimT = Math.min(1, (distFromCenter - 1480) / 320);
    surfaceHeight -= rimT * rimT * 48;
  }

  return surfaceHeight - planetaryCurvatureDrop(x, z);
}

export interface TerrainHeightGrid {
  size: number;
  segments: number;
  heights: Float32Array;
}

/**
 * Samples the exact barycentric triangle height on the rendered terrain PlaneGeometry
 * grid so physics/colliders match the visible 3D ground mesh with zero phantom highs or dips.
 */
export function sampleGridTerrainHeight(
  grid: TerrainHeightGrid,
  x: number,
  z: number,
): number {
  const { size, segments, heights } = grid;
  const half = size * 0.5;
  const step = size / segments;
  const stride = segments + 1;

  const gx = Math.max(0, Math.min(segments, (x + half) / step));
  const gz = Math.max(0, Math.min(segments, (z + half) / step));

  const ix = Math.min(segments - 1, Math.floor(gx));
  const iz = Math.min(segments - 1, Math.floor(gz));
  const u = Math.max(0, Math.min(1, gx - ix));
  const v = Math.max(0, Math.min(1, gz - iz));

  const ha = heights[iz * stride + ix];
  const hb = heights[(iz + 1) * stride + ix];
  const hc = heights[(iz + 1) * stride + (ix + 1)];
  const hd = heights[iz * stride + (ix + 1)];

  // Matches Three.js PlaneGeometry rotated -PI/2 around X:
  // Upper-left tri (a, b, d) for u + v <= 1; lower-right tri (b, c, d) for u + v > 1.
  if (u + v <= 1) {
    return ha + u * (hd - ha) + v * (hb - ha);
  }
  return hc + (1 - u) * (hb - hc) + (1 - v) * (hd - hc);
}
