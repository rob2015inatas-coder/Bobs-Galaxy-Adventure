import { PlanetSpec } from './galaxy';
import { mulberry32 } from './prng';

export interface AlienCityPlacementSpec {
  id: number;
  name: string;
  angle: number;
  targetDist: number;
  podCount: number;
  citizenCount: number;
  accentColor: string;
  skinPalette: string[];
}

const CITY_PREFIXES = [
  'Zeph', 'Vey', 'Kael', 'Lumi', 'Nyx', 'Orio', 'Thal', 'Xylo', 'Aethel', 'Syr', 'Myr', 'Cael',
];
const CITY_SUFFIXES = [
  'Sanctum', 'Enclave', 'Haven', 'Nexus', 'Spire', 'Concourse', 'Outpost', 'Citadel', 'Dome', 'Station',
];
const ALIEN_FIRST_NAMES = [
  'Zorik', 'Veyla', 'Kaelith', 'Nyxor', 'Lumina', 'Xylar', 'Thalix', 'Syril', 'Myraxx', 'Orilon', 'Caelis', 'Zyra',
];

const CITY_ACCENTS = ['#22d3ee', '#34d399', '#c084fc', '#fbbf24', '#f472b6', '#38bdf8'];
const ALIEN_SKIN_PALETTES = [
  ['#5eead4', '#6ee7b7', '#2dd4bf'],
  ['#d8b4fe', '#c4b5fd', '#f0abfc'],
  ['#7dd3fc', '#93c5fd', '#67e8f9'],
  ['#bef264', '#86efac', '#5eead4'],
];

export function generateAlienCitizenName(rng: () => number): string {
  const base = ALIEN_FIRST_NAMES[Math.floor(rng() * ALIEN_FIRST_NAMES.length)];
  const code = Math.floor(10 + rng() * 89);
  return `${base}-${code}`;
}

export function generateAlienCitySpecs(planet: Pick<PlanetSpec, 'seed' | 'biome'>): AlienCityPlacementSpec[] {
  const rng = mulberry32(planet.seed + 9187);
  const count = 3;
  const specs: AlienCityPlacementSpec[] = [];

  for (let i = 0; i < count; i++) {
    // City 0 stays relatively close to spawn so explorers can spot or track it early
    const angle =
      i === 0
        ? -Math.PI * 0.34 + (rng() - 0.5) * 0.25
        : (i / count) * Math.PI * 2 + 0.8 + (rng() - 0.5) * 0.5;
    const targetDist = i === 0 ? 152 + rng() * 32 : 420 + rng() * 580;
    const prefix = CITY_PREFIXES[Math.floor(rng() * CITY_PREFIXES.length)];
    const suffix = CITY_SUFFIXES[Math.floor(rng() * CITY_SUFFIXES.length)];
    const podCount = 6 + Math.floor(rng() * 3); // 6 to 8 habitation pods per city
    const citizenCount = 6 + Math.floor(rng() * 3); // 6 to 8 alien-looking citizens per city
    const accentColor = i === 0 ? planet.biome.crystalColor : CITY_ACCENTS[Math.floor(rng() * CITY_ACCENTS.length)];
    const skinPalette = ALIEN_SKIN_PALETTES[Math.floor(rng() * ALIEN_SKIN_PALETTES.length)];

    specs.push({
      id: i,
      name: `${prefix}-${suffix}`,
      angle,
      targetDist,
      podCount,
      citizenCount,
      accentColor,
      skinPalette,
    });
  }

  return specs;
}
