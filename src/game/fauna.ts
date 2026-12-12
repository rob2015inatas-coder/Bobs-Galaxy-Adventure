import { BiomePalette, PlanetSpec } from './galaxy';
import { mulberry32 } from './prng';

export type FaunaTemperament = 'passive' | 'neutral' | 'aggressive' | 'aquatic';
export type FaunaBodyPlan =
  | 'quadruped'
  | 'manta'
  | 'hopper'
  | 'stalker'
  | 'aquatic'
  | 'beetle'
  | 'serpent'
  | 'avian'
  | 'biped'
  | 'jelly'
  | 'crab';

export interface FaunaSpeciesSpec {
  speciesId: string;
  archetypeId?: string;
  name: string;
  bodyPlan: FaunaBodyPlan;
  temperament: FaunaTemperament;
  scale: number;
  baseColor: string;
  accentColor: string;
  eyeColor: string;
  moveSpeed: number;
  patrolRadius: number;
  strideFrequency: number;
  isAerial: boolean;
  isAquatic: boolean;
  cruiseAltitude: number;
  aggroRadius: number;
  foodYield: number;
  hasHorns?: boolean;
  hasDorsalPlates?: boolean;
  description?: string;
}

export interface FaunaSpawnSpec {
  id: number;
  species: FaunaSpeciesSpec;
  homeX: number;
  homeZ: number;
  initialAngle: number;
  phaseOffset: number;
}

export interface AnimalSpeciesArchetype {
  id: string;
  name: string;
  bodyPlan: FaunaBodyPlan;
  temperament: FaunaTemperament;
  baseScale: number;
  baseColor: string;
  accentColor: string;
  eyeColor: string;
  moveSpeed: number;
  patrolRadius: number;
  strideFrequency: number;
  isAerial: boolean;
  isAquatic: boolean;
  cruiseAltitude: number;
  aggroRadius: number;
  foodYield: number;
  hasHorns?: boolean;
  hasDorsalPlates?: boolean;
  description: string;
}

export const ANIMAL_SPECIES_CATALOG: readonly AnimalSpeciesArchetype[] = [
  // --- 6 Baseline Species ---
  {
    id: 'velostrider',
    name: 'Velostrider',
    bodyPlan: 'quadruped',
    temperament: 'passive',
    baseScale: 1.35,
    baseColor: '#4ade80',
    accentColor: '#38bdf8',
    eyeColor: '#67e8f9',
    moveSpeed: 4.5,
    patrolRadius: 22,
    strideFrequency: 5.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Swift herbivorous quadruped known for friendly curiosity around explorers.',
  },
  {
    id: 'zephmanta',
    name: 'Zephmanta',
    bodyPlan: 'manta',
    temperament: 'passive',
    baseScale: 1.48,
    baseColor: '#38bdf8',
    accentColor: '#a5f3fc',
    eyeColor: '#e0f2fe',
    moveSpeed: 11.5,
    patrolRadius: 34,
    strideFrequency: 4.4,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 16,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Graceful atmospheric ray that rides thermal updrafts on luminous wing membranes.',
  },
  {
    id: 'mycohopper',
    name: 'Mycohopper',
    bodyPlan: 'hopper',
    temperament: 'passive',
    baseScale: 1.05,
    baseColor: '#a3e635',
    accentColor: '#fde047',
    eyeColor: '#67e8f9',
    moveSpeed: 4.2,
    patrolRadius: 18,
    strideFrequency: 6.4,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Spring-legged fungal grazer crowned with a glowing bioluminescent spore bulb.',
  },
  {
    id: 'talohorn',
    name: 'Talohorn',
    bodyPlan: 'quadruped',
    temperament: 'neutral',
    baseScale: 1.55,
    baseColor: '#d97706',
    accentColor: '#fde047',
    eyeColor: '#fbbf24',
    moveSpeed: 4.8,
    patrolRadius: 20,
    strideFrequency: 4.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 16,
    foodYield: 2,
    hasHorns: true,
    description: 'Broad-chested horned grazer that remains calm unless provoked.',
  },
  {
    id: 'nyxostalker',
    name: 'Nyxostalker',
    bodyPlan: 'stalker',
    temperament: 'aggressive',
    baseScale: 1.38,
    baseColor: '#7f1d1d',
    accentColor: '#f97316',
    eyeColor: '#ef4444',
    moveSpeed: 9.2,
    patrolRadius: 24,
    strideFrequency: 5.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasHorns: true,
    description: 'Spined nocturnal ambush predator that hunts lone travelers across rough terrain.',
  },
  {
    id: 'koroleviathan',
    name: 'Koroleviathan',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.56,
    baseColor: '#0284c7',
    accentColor: '#67e8f9',
    eyeColor: '#a5f3fc',
    moveSpeed: 7.4,
    patrolRadius: 18,
    strideFrequency: 4.6,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 2,
    description: 'Streamlined ocean swimmer adorned with cyan dorsal fins and hydro-paddles.',
  },

  // --- 32 Newly Added Animal Species ---
  {
    id: 'crystal_scarab',
    name: 'Crystal Scarab',
    bodyPlan: 'beetle',
    temperament: 'passive',
    baseScale: 1.08,
    baseColor: '#0f766e',
    accentColor: '#5eead4',
    eyeColor: '#99f6e4',
    moveSpeed: 3.9,
    patrolRadius: 16,
    strideFrequency: 6.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Six-legged mineral beetle whose wing-cases shimmer like polished quartz.',
  },
  {
    id: 'solar_pillbug',
    name: 'Solar Pillbug',
    bodyPlan: 'beetle',
    temperament: 'passive',
    baseScale: 1.2,
    baseColor: '#ca8a04',
    accentColor: '#fef08a',
    eyeColor: '#fde047',
    moveSpeed: 3.3,
    patrolRadius: 14,
    strideFrequency: 5.5,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Armored dome-shelled insectoid that basks in starlight to warm its chitin.',
  },
  {
    id: 'amber_jewelbug',
    name: 'Amber Jewelbug',
    bodyPlan: 'beetle',
    temperament: 'passive',
    baseScale: 0.96,
    baseColor: '#b45309',
    accentColor: '#fdba74',
    eyeColor: '#fef3c7',
    moveSpeed: 4.6,
    patrolRadius: 18,
    strideFrequency: 6.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Nimble nectar-foraging beetle with glowing resinous shell stripes.',
  },
  {
    id: 'zephyr_roc',
    name: 'Zephyr Roc',
    bodyPlan: 'avian',
    temperament: 'passive',
    baseScale: 1.38,
    baseColor: '#0369a1',
    accentColor: '#bae6fd',
    eyeColor: '#facc15',
    moveSpeed: 12.2,
    patrolRadius: 36,
    strideFrequency: 4.8,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 18,
    aggroRadius: 12,
    foodYield: 1,
    description: 'High-soaring crested skybird with broad swept pinions.',
  },
  {
    id: 'mist_owl',
    name: 'Mist Owl',
    bodyPlan: 'avian',
    temperament: 'passive',
    baseScale: 1.12,
    baseColor: '#64748b',
    accentColor: '#cbd5e1',
    eyeColor: '#67e8f9',
    moveSpeed: 10.4,
    patrolRadius: 30,
    strideFrequency: 4.5,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 14,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Silent cloud-skimming avian with wide luminous ocular discs.',
  },
  {
    id: 'prism_finch',
    name: 'Prism Finch',
    bodyPlan: 'avian',
    temperament: 'passive',
    baseScale: 0.92,
    baseColor: '#7e22ce',
    accentColor: '#f472b6',
    eyeColor: '#fde047',
    moveSpeed: 13.0,
    patrolRadius: 28,
    strideFrequency: 5.8,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 12,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Iridescent song-flier that darts cleanly between canyon monoliths.',
  },
  {
    id: 'canyon_moa',
    name: 'Canyon Moa',
    bodyPlan: 'biped',
    temperament: 'passive',
    baseScale: 1.42,
    baseColor: '#b45309',
    accentColor: '#fcd34d',
    eyeColor: '#38bdf8',
    moveSpeed: 5.4,
    patrolRadius: 24,
    strideFrequency: 5.9,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Long-striding flightless runner with crested plumage and balanced tail.',
  },
  {
    id: 'boreal_ostrich',
    name: 'Boreal Ostrich',
    bodyPlan: 'biped',
    temperament: 'passive',
    baseScale: 1.36,
    baseColor: '#475569',
    accentColor: '#e2e8f0',
    eyeColor: '#7dd3fc',
    moveSpeed: 5.8,
    patrolRadius: 26,
    strideFrequency: 6.1,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Frost-adapted bipedal sprinter built for endurance across open plains.',
  },
  {
    id: 'nimbus_medusoid',
    name: 'Nimbus Medusoid',
    bodyPlan: 'jelly',
    temperament: 'passive',
    baseScale: 1.28,
    baseColor: '#6366f1',
    accentColor: '#a5b4fc',
    eyeColor: '#e0e7ff',
    moveSpeed: 7.8,
    patrolRadius: 30,
    strideFrequency: 3.6,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 15,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Lighter-than-air gas-filled sky jellyfish trailing glowing ion tendrils.',
  },
  {
    id: 'spore_float',
    name: 'Spore Float',
    bodyPlan: 'jelly',
    temperament: 'passive',
    baseScale: 1.15,
    baseColor: '#16a34a',
    accentColor: '#86efac',
    eyeColor: '#fef08a',
    moveSpeed: 6.9,
    patrolRadius: 25,
    strideFrequency: 3.4,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 12,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Buoyant fungal bell-drifter that disperses luminescent pollen on wind currents.',
  },
  {
    id: 'mossy_capygrazer',
    name: 'Mossy Capygrazer',
    bodyPlan: 'quadruped',
    temperament: 'passive',
    baseScale: 1.24,
    baseColor: '#3f6212',
    accentColor: '#bef264',
    eyeColor: '#67e8f9',
    moveSpeed: 3.6,
    patrolRadius: 18,
    strideFrequency: 4.5,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Placid moss-backed herbivore prized as an affectionate planetary companion.',
  },
  {
    id: 'bramble_stag',
    name: 'Bramble Stag',
    bodyPlan: 'quadruped',
    temperament: 'passive',
    baseScale: 1.48,
    baseColor: '#78350f',
    accentColor: '#34d399',
    eyeColor: '#a7f3d0',
    moveSpeed: 5.1,
    patrolRadius: 25,
    strideFrequency: 5.4,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    hasHorns: true,
    description: 'Slender antlered woodland quadruped with glowing botanical horn tips.',
  },
  {
    id: 'petal_jerboa',
    name: 'Petal Jerboa',
    bodyPlan: 'hopper',
    temperament: 'passive',
    baseScale: 0.9,
    baseColor: '#ec4899',
    accentColor: '#fbcfe8',
    eyeColor: '#67e8f9',
    moveSpeed: 4.9,
    patrolRadius: 19,
    strideFrequency: 7.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Petite bounding creature that leaps effortlessly across dunes and meadows.',
  },
  {
    id: 'obsidian_goliath',
    name: 'Obsidian Goliath',
    bodyPlan: 'beetle',
    temperament: 'neutral',
    baseScale: 1.58,
    baseColor: '#1e293b',
    accentColor: '#f59e0b',
    eyeColor: '#fbbf24',
    moveSpeed: 4.2,
    patrolRadius: 18,
    strideFrequency: 4.7,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 16,
    foodYield: 2,
    hasHorns: true,
    description: 'Massive volcanic rhinoceros beetle capable of crushing rock if threatened.',
  },
  {
    id: 'aether_condor',
    name: 'Aether Condor',
    bodyPlan: 'avian',
    temperament: 'neutral',
    baseScale: 1.62,
    baseColor: '#4c1d95',
    accentColor: '#facc15',
    eyeColor: '#fbbf24',
    moveSpeed: 12.6,
    patrolRadius: 40,
    strideFrequency: 4.2,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 19,
    aggroRadius: 18,
    foodYield: 2,
    description: 'Sovereign ridge-glider that patrols cliffs and fiercely defends its territory.',
  },
  {
    id: 'plated_stegodon',
    name: 'Plated Stegodon',
    bodyPlan: 'quadruped',
    temperament: 'neutral',
    baseScale: 1.72,
    baseColor: '#475569',
    accentColor: '#f59e0b',
    eyeColor: '#fbbf24',
    moveSpeed: 3.9,
    patrolRadius: 20,
    strideFrequency: 4.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 16,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Heavy quadruped armored in overlapping mineral ridge plates.',
  },
  {
    id: 'titan_hermit',
    name: 'Titan Hermit',
    bodyPlan: 'crab',
    temperament: 'neutral',
    baseScale: 1.42,
    baseColor: '#9a3412',
    accentColor: '#fdba74',
    eyeColor: '#fbbf24',
    moveSpeed: 3.8,
    patrolRadius: 16,
    strideFrequency: 6.4,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    description: 'Boulder-shelled crustacean wielding twin asymmetrical crushing pincers.',
  },
  {
    id: 'basalt_kingcrab',
    name: 'Basalt Kingcrab',
    bodyPlan: 'crab',
    temperament: 'neutral',
    baseScale: 1.52,
    baseColor: '#334155',
    accentColor: '#fb923c',
    eyeColor: '#fde047',
    moveSpeed: 4.1,
    patrolRadius: 18,
    strideFrequency: 6.1,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 16,
    foodYield: 2,
    description: 'Spined stone-carapaced shore walker with ember-tipped claws.',
  },
  {
    id: 'coral_pinchclaw',
    name: 'Coral Pinchclaw',
    bodyPlan: 'crab',
    temperament: 'neutral',
    baseScale: 1.26,
    baseColor: '#be185d',
    accentColor: '#fda4af',
    eyeColor: '#fef08a',
    moveSpeed: 4.5,
    patrolRadius: 17,
    strideFrequency: 6.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    description: 'Vivid reef crustacean that scuttles briskly along coastal shelves.',
  },
  {
    id: 'glacier_bull',
    name: 'Glacier Bull',
    bodyPlan: 'quadruped',
    temperament: 'neutral',
    baseScale: 1.65,
    baseColor: '#1e3a8a',
    accentColor: '#93c5fd',
    eyeColor: '#fbbf24',
    moveSpeed: 4.9,
    patrolRadius: 22,
    strideFrequency: 4.6,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 16,
    foodYield: 2,
    hasHorns: true,
    description: 'Thick-horned tundra charger that lowers its brow at any attacker.',
  },
  {
    id: 'pyre_bombardier',
    name: 'Pyre Bombardier',
    bodyPlan: 'beetle',
    temperament: 'aggressive',
    baseScale: 1.34,
    baseColor: '#991b1b',
    accentColor: '#f97316',
    eyeColor: '#ef4444',
    moveSpeed: 7.4,
    patrolRadius: 22,
    strideFrequency: 6.6,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 13,
    foodYield: 2,
    hasHorns: true,
    description: 'Volatile hive beetle with glowing thermal vents along its armored abdomen.',
  },
  {
    id: 'dune_sidewinder',
    name: 'Dune Sidewinder',
    bodyPlan: 'serpent',
    temperament: 'aggressive',
    baseScale: 1.38,
    baseColor: '#b45309',
    accentColor: '#ef4444',
    eyeColor: '#fca5a5',
    moveSpeed: 8.8,
    patrolRadius: 24,
    strideFrequency: 6.5,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    description: 'Fast undulating desert serpent that strikes swiftly from arid ridges.',
  },
  {
    id: 'cinder_cobra',
    name: 'Cinder Cobra',
    bodyPlan: 'serpent',
    temperament: 'aggressive',
    baseScale: 1.46,
    baseColor: '#450a0a',
    accentColor: '#fb923c',
    eyeColor: '#ef4444',
    moveSpeed: 8.4,
    patrolRadius: 23,
    strideFrequency: 6.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Hooded volcanic serpent bearing ember-bright dorsal ridges.',
  },
  {
    id: 'void_basilisk',
    name: 'Void Basilisk',
    bodyPlan: 'serpent',
    temperament: 'aggressive',
    baseScale: 1.58,
    baseColor: '#312e81',
    accentColor: '#e879f9',
    eyeColor: '#f43f5e',
    moveSpeed: 9.1,
    patrolRadius: 26,
    strideFrequency: 6.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    hasHorns: true,
    description: 'Apex horned wyrm whose crystalline spines crackle with static charge.',
  },
  {
    id: 'rift_harpy',
    name: 'Rift Harpy',
    bodyPlan: 'avian',
    temperament: 'aggressive',
    baseScale: 1.44,
    baseColor: '#7f1d1d',
    accentColor: '#f43f5e',
    eyeColor: '#ef4444',
    moveSpeed: 11.4,
    patrolRadius: 32,
    strideFrequency: 5.5,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 14,
    aggroRadius: 15,
    foodYield: 2,
    description: 'Fierce swooping aerial predator with crimson-edged flight feathers.',
  },
  {
    id: 'razor_raptor',
    name: 'Razor Raptor',
    bodyPlan: 'biped',
    temperament: 'aggressive',
    baseScale: 1.36,
    baseColor: '#881337',
    accentColor: '#fb7185',
    eyeColor: '#ef4444',
    moveSpeed: 9.6,
    patrolRadius: 25,
    strideFrequency: 6.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Relentless two-legged pack hunter capable of high-speed pursuit.',
  },
  {
    id: 'magma_scorpid',
    name: 'Magma Scorpid',
    bodyPlan: 'crab',
    temperament: 'aggressive',
    baseScale: 1.45,
    baseColor: '#7c2d12',
    accentColor: '#f97316',
    eyeColor: '#ef4444',
    moveSpeed: 7.9,
    patrolRadius: 21,
    strideFrequency: 7.1,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 13,
    foodYield: 2,
    hasHorns: true,
    description: 'Fierce armored arachnid armed with serrated pincers and a curved tail.',
  },
  {
    id: 'saber_lynx',
    name: 'Saber Lynx',
    bodyPlan: 'stalker',
    temperament: 'aggressive',
    baseScale: 1.32,
    baseColor: '#581c87',
    accentColor: '#f43f5e',
    eyeColor: '#ef4444',
    moveSpeed: 9.8,
    patrolRadius: 26,
    strideFrequency: 6.3,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    description: 'Agile shadow-furred hunter that stalks prey silently before lunging.',
  },
  {
    id: 'dire_wolfhound',
    name: 'Dire Wolfhound',
    bodyPlan: 'stalker',
    temperament: 'aggressive',
    baseScale: 1.42,
    baseColor: '#3f3f46',
    accentColor: '#ea580c',
    eyeColor: '#ef4444',
    moveSpeed: 9.3,
    patrolRadius: 25,
    strideFrequency: 6.1,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Ridge-backed predator built for sustained high-velocity chases.',
  },
  {
    id: 'abyssal_jelly',
    name: 'Abyssal Jelly',
    bodyPlan: 'jelly',
    temperament: 'aquatic',
    baseScale: 1.36,
    baseColor: '#0e7490',
    accentColor: '#22d3ee',
    eyeColor: '#cffafe',
    moveSpeed: 6.4,
    patrolRadius: 16,
    strideFrequency: 3.8,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 2,
    description: 'Luminous ocean medusa pulsing smoothly through deep planetary basins.',
  },
  {
    id: 'tidal_plesiosaur',
    name: 'Tidal Plesiosaur',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.72,
    baseColor: '#0369a1',
    accentColor: '#34d399',
    eyeColor: '#a7f3d0',
    moveSpeed: 8.1,
    patrolRadius: 20,
    strideFrequency: 4.2,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Broad-flippered marine glider patrolling sunlit bays and offshore trenches.',
  },
  {
    id: 'luminous_nautilus',
    name: 'Luminous Nautilus',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.24,
    baseColor: '#1d4ed8',
    accentColor: '#c084fc',
    eyeColor: '#e9d5ff',
    moveSpeed: 6.9,
    patrolRadius: 15,
    strideFrequency: 5.0,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 2,
    description: 'Bioluminescent pelagic swimmer with vibrant neon fin markings.',
  },
  {
    id: 'frost_wyrmling',
    name: 'Frost Wyrmling',
    bodyPlan: 'serpent',
    temperament: 'aquatic',
    baseScale: 1.48,
    baseColor: '#0f766e',
    accentColor: '#7dd3fc',
    eyeColor: '#e0f2fe',
    moveSpeed: 8.4,
    patrolRadius: 19,
    strideFrequency: 5.4,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 2,
    description: 'Undulating aquatic sea-serpent gleaming with glacial scale crests.',
  },

  // --- 20 Additional Newly Added Animal Species ---
  {
    id: 'lumen_gazelle',
    name: 'Lumen Gazelle',
    bodyPlan: 'quadruped',
    temperament: 'passive',
    baseScale: 1.28,
    baseColor: '#059669',
    accentColor: '#fde047',
    eyeColor: '#67e8f9',
    moveSpeed: 5.4,
    patrolRadius: 24,
    strideFrequency: 5.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 1,
    hasHorns: true,
    description: 'Graceful bounding antelope with luminous spiral horns.',
  },
  {
    id: 'velvet_pangolin',
    name: 'Velvet Pangolin',
    bodyPlan: 'quadruped',
    temperament: 'passive',
    baseScale: 1.18,
    baseColor: '#6d28d9',
    accentColor: '#f472b6',
    eyeColor: '#a5f3fc',
    moveSpeed: 3.7,
    patrolRadius: 18,
    strideFrequency: 4.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 1,
    hasDorsalPlates: true,
    description: 'Armored gentle burrower covered in overlapping violet mineral scales.',
  },
  {
    id: 'star_flamingo',
    name: 'Star Flamingo',
    bodyPlan: 'biped',
    temperament: 'passive',
    baseScale: 1.32,
    baseColor: '#db2777',
    accentColor: '#fbcfe8',
    eyeColor: '#fef08a',
    moveSpeed: 4.8,
    patrolRadius: 22,
    strideFrequency: 5.4,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 1,
    description: 'Long-necked coastal wader with glowing rose tail plumage.',
  },
  {
    id: 'cloud_pelican',
    name: 'Cloud Pelican',
    bodyPlan: 'avian',
    temperament: 'passive',
    baseScale: 1.36,
    baseColor: '#0284c7',
    accentColor: '#f8fafc',
    eyeColor: '#fde047',
    moveSpeed: 11.8,
    patrolRadius: 34,
    strideFrequency: 4.3,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 17,
    aggroRadius: 10,
    foodYield: 1,
    description: 'Broad-winged thermal glider that scoops mist particles mid-flight.',
  },
  {
    id: 'emerald_cicada',
    name: 'Emerald Cicada',
    bodyPlan: 'beetle',
    temperament: 'passive',
    baseScale: 0.98,
    baseColor: '#15803d',
    accentColor: '#a3e635',
    eyeColor: '#fef08a',
    moveSpeed: 4.4,
    patrolRadius: 17,
    strideFrequency: 6.7,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 1,
    description: 'Resonant chirping insectoid whose thorax hums like a tuning fork.',
  },
  {
    id: 'bubble_salamander',
    name: 'Bubble Salamander',
    bodyPlan: 'hopper',
    temperament: 'passive',
    baseScale: 1.02,
    baseColor: '#0891b2',
    accentColor: '#5eead4',
    eyeColor: '#cffafe',
    moveSpeed: 4.6,
    patrolRadius: 19,
    strideFrequency: 6.6,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 1,
    description: 'Amphibious spring-hopper wearing a buoyant bioluminescent crest.',
  },
  {
    id: 'gossamer_ray',
    name: 'Gossamer Ray',
    bodyPlan: 'manta',
    temperament: 'passive',
    baseScale: 1.54,
    baseColor: '#4338ca',
    accentColor: '#67e8f9',
    eyeColor: '#e0e7ff',
    moveSpeed: 12.0,
    patrolRadius: 36,
    strideFrequency: 4.1,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 18,
    aggroRadius: 10,
    foodYield: 1,
    description: 'Translucent sky-manta drifting silently on planetary magnetic currents.',
  },
  {
    id: 'halo_drifter',
    name: 'Halo Drifter',
    bodyPlan: 'jelly',
    temperament: 'passive',
    baseScale: 1.32,
    baseColor: '#be185d',
    accentColor: '#f9a8d4',
    eyeColor: '#fdf2f8',
    moveSpeed: 7.4,
    patrolRadius: 28,
    strideFrequency: 3.5,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 15,
    aggroRadius: 10,
    foodYield: 1,
    description: 'Floating sky-medusa radiating soft magenta light across twilight canyons.',
  },
  {
    id: 'iron_armadillo',
    name: 'Ironclad Armadillo',
    bodyPlan: 'quadruped',
    temperament: 'neutral',
    baseScale: 1.46,
    baseColor: '#334155',
    accentColor: '#cbd5e1',
    eyeColor: '#fbbf24',
    moveSpeed: 4.3,
    patrolRadius: 18,
    strideFrequency: 5.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Ferrite-plated grazer that charges defensively only if struck.',
  },
  {
    id: 'thunder_ram',
    name: 'Thunder Ram',
    bodyPlan: 'quadruped',
    temperament: 'neutral',
    baseScale: 1.52,
    baseColor: '#1e40af',
    accentColor: '#facc15',
    eyeColor: '#fef08a',
    moveSpeed: 5.3,
    patrolRadius: 22,
    strideFrequency: 5.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 16,
    foodYield: 2,
    hasHorns: true,
    description: 'Electrically charged alpine grazer boasting massive curled horns.',
  },
  {
    id: 'reef_pincher',
    name: 'Reef Pincher',
    bodyPlan: 'crab',
    temperament: 'neutral',
    baseScale: 1.34,
    baseColor: '#0f766e',
    accentColor: '#fb7185',
    eyeColor: '#fde047',
    moveSpeed: 4.4,
    patrolRadius: 16,
    strideFrequency: 6.5,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    hasHorns: true,
    description: 'Territorial tidal crustacean armed with coral-encrusted pincers.',
  },
  {
    id: 'storm_falcon',
    name: 'Storm Falcon',
    bodyPlan: 'avian',
    temperament: 'neutral',
    baseScale: 1.48,
    baseColor: '#1e293b',
    accentColor: '#38bdf8',
    eyeColor: '#facc15',
    moveSpeed: 12.8,
    patrolRadius: 38,
    strideFrequency: 4.6,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 18,
    aggroRadius: 17,
    foodYield: 2,
    description: 'Sharp-eyed tempest bird that ignores travelers unless attacked.',
  },
  {
    id: 'amber_stagbeetle',
    name: 'Amber Stagbeetle',
    bodyPlan: 'beetle',
    temperament: 'neutral',
    baseScale: 1.44,
    baseColor: '#78350f',
    accentColor: '#f59e0b',
    eyeColor: '#fde047',
    moveSpeed: 4.5,
    patrolRadius: 18,
    strideFrequency: 5.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    hasHorns: true,
    description: 'Towering golden-horned beetle that defends mineral outcrops when provoked.',
  },
  {
    id: 'ash_wyvern',
    name: 'Ash Wyvern',
    bodyPlan: 'avian',
    temperament: 'aggressive',
    baseScale: 1.56,
    baseColor: '#27272a',
    accentColor: '#f97316',
    eyeColor: '#ef4444',
    moveSpeed: 11.6,
    patrolRadius: 30,
    strideFrequency: 5.3,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 13,
    aggroRadius: 15,
    foodYield: 2,
    description: 'Smoldering winged hunter that swoops in at close range.',
  },
  {
    id: 'frost_fang',
    name: 'Frost Fang',
    bodyPlan: 'stalker',
    temperament: 'aggressive',
    baseScale: 1.38,
    baseColor: '#1e3a5f',
    accentColor: '#7dd3fc',
    eyeColor: '#ef4444',
    moveSpeed: 9.5,
    patrolRadius: 24,
    strideFrequency: 6.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasHorns: true,
    description: 'Pale-furred tundra stalker with ice-tipped cranial horns.',
  },
  {
    id: 'scarlet_viper',
    name: 'Scarlet Viper',
    bodyPlan: 'serpent',
    temperament: 'aggressive',
    baseScale: 1.35,
    baseColor: '#991b1b',
    accentColor: '#fca5a5',
    eyeColor: '#f43f5e',
    moveSpeed: 8.9,
    patrolRadius: 22,
    strideFrequency: 6.4,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 13,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Venomous crimson serpent waiting in ambush along canyon ledges.',
  },
  {
    id: 'cobalt_mantis',
    name: 'Cobalt Mantis',
    bodyPlan: 'crab',
    temperament: 'aggressive',
    baseScale: 1.36,
    baseColor: '#1d4ed8',
    accentColor: '#f43f5e',
    eyeColor: '#ef4444',
    moveSpeed: 8.3,
    patrolRadius: 21,
    strideFrequency: 7.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasHorns: true,
    description: 'Razor-clawed sapphire arthropod with lightning-fast pincer strikes.',
  },
  {
    id: 'void_shrike',
    name: 'Void Shrike',
    bodyPlan: 'biped',
    temperament: 'aggressive',
    baseScale: 1.34,
    baseColor: '#3b0764',
    accentColor: '#f43f5e',
    eyeColor: '#fb7185',
    moveSpeed: 9.4,
    patrolRadius: 24,
    strideFrequency: 6.7,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    description: 'Crested bipedal predator that pursues intruders within short territory bounds.',
  },
  {
    id: 'biolum_narwhal',
    name: 'Biolum Narwhal',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.64,
    baseColor: '#0e7490',
    accentColor: '#67e8f9',
    eyeColor: '#cffafe',
    moveSpeed: 7.9,
    patrolRadius: 20,
    strideFrequency: 4.4,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 2,
    hasHorns: true,
    description: 'Spiraled-tusk ocean swimmer glowing with cyan sonar markings.',
  },
  {
    id: 'kelp_seadragon',
    name: 'Kelp Sea-Dragon',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.42,
    baseColor: '#065f46',
    accentColor: '#bef264',
    eyeColor: '#fef08a',
    moveSpeed: 7.6,
    patrolRadius: 18,
    strideFrequency: 4.8,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Leafy-crested marine glide-fish weaving effortlessly through coral trenches.',
  },
  // --- 22 Newly Expanded Alien Species ---
  {
    id: 'opal_antelope',
    name: 'Opal Antelope',
    bodyPlan: 'quadruped',
    temperament: 'passive',
    baseScale: 1.32,
    baseColor: '#06b6d4',
    accentColor: '#f0abfc',
    eyeColor: '#67e8f9',
    moveSpeed: 5.4,
    patrolRadius: 24,
    strideFrequency: 5.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    hasHorns: true,
    description: 'Prismatic horned runner whose iridescent coat catches dawn light.',
  },
  {
    id: 'velvet_caribou',
    name: 'Velvet Caribou',
    bodyPlan: 'quadruped',
    temperament: 'passive',
    baseScale: 1.46,
    baseColor: '#7c2d12',
    accentColor: '#fde68a',
    eyeColor: '#bae6fd',
    moveSpeed: 4.5,
    patrolRadius: 22,
    strideFrequency: 4.9,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    hasHorns: true,
    description: 'Cold-weather herd grazer sporting broad luminescent antlers.',
  },
  {
    id: 'citrine_scaraboid',
    name: 'Citrine Scaraboid',
    bodyPlan: 'beetle',
    temperament: 'passive',
    baseScale: 1.05,
    baseColor: '#d97706',
    accentColor: '#fef08a',
    eyeColor: '#fde047',
    moveSpeed: 3.7,
    patrolRadius: 15,
    strideFrequency: 6.1,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Polished amber-shelled beetle that harvests mineral dew at dusk.',
  },
  {
    id: 'jade_kestrel',
    name: 'Jade Kestrel',
    bodyPlan: 'avian',
    temperament: 'passive',
    baseScale: 1.08,
    baseColor: '#059669',
    accentColor: '#6ee7b7',
    eyeColor: '#fef08a',
    moveSpeed: 12.4,
    patrolRadius: 34,
    strideFrequency: 5.1,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 16,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Swift emerald sky-glider that hovers gracefully above crystalline valleys.',
  },
  {
    id: 'sapphire_hornbill',
    name: 'Sapphire Hornbill',
    bodyPlan: 'avian',
    temperament: 'passive',
    baseScale: 1.24,
    baseColor: '#1d4ed8',
    accentColor: '#93c5fd',
    eyeColor: '#fde047',
    moveSpeed: 11.2,
    patrolRadius: 32,
    strideFrequency: 4.7,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 15,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Crested azure flier with resonant calls echoing across coastal cliffs.',
  },
  {
    id: 'quartz_kangaroo',
    name: 'Quartz Hopper',
    bodyPlan: 'hopper',
    temperament: 'passive',
    baseScale: 1.18,
    baseColor: '#9333ea',
    accentColor: '#f5d0fe',
    eyeColor: '#67e8f9',
    moveSpeed: 5.1,
    patrolRadius: 21,
    strideFrequency: 6.9,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Long-limbed crystal hopper capable of bounding effortlessly over boulders.',
  },
  {
    id: 'aurora_mantaray',
    name: 'Aurora Sky-Ray',
    bodyPlan: 'manta',
    temperament: 'passive',
    baseScale: 1.54,
    baseColor: '#0891b2',
    accentColor: '#a7f3d0',
    eyeColor: '#e0f2fe',
    moveSpeed: 11.8,
    patrolRadius: 38,
    strideFrequency: 4.1,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 18,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Broad-winged atmospheric manta trailing faint aurora ribbons at sunset.',
  },
  {
    id: 'starlight_moonjelly',
    name: 'Starlight Moonjelly',
    bodyPlan: 'jelly',
    temperament: 'passive',
    baseScale: 1.26,
    baseColor: '#4338ca',
    accentColor: '#c4b5fd',
    eyeColor: '#e0e7ff',
    moveSpeed: 7.2,
    patrolRadius: 28,
    strideFrequency: 3.3,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 14,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Translucent sky-drifter lit from within by steady violet starlight.',
  },
  {
    id: 'canyon_emu',
    name: 'Canyon Strut-Emu',
    bodyPlan: 'biped',
    temperament: 'passive',
    baseScale: 1.38,
    baseColor: '#92400e',
    accentColor: '#fcd34d',
    eyeColor: '#7dd3fc',
    moveSpeed: 5.6,
    patrolRadius: 24,
    strideFrequency: 6.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Plumed two-legged sprinter that patrols dry canyon floors in loose pairs.',
  },
  {
    id: 'cobalt_sandcrab',
    name: 'Cobalt Sandcrab',
    bodyPlan: 'crab',
    temperament: 'passive',
    baseScale: 1.1,
    baseColor: '#0369a1',
    accentColor: '#7dd3fc',
    eyeColor: '#bae6fd',
    moveSpeed: 3.6,
    patrolRadius: 15,
    strideFrequency: 6.5,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 12,
    foodYield: 1,
    description: 'Docile shoreline crustacean adorned with sapphire mineral ridges.',
  },
  {
    id: 'prism_gazehound',
    name: 'Prism Gazehound',
    bodyPlan: 'stalker',
    temperament: 'neutral',
    baseScale: 1.28,
    baseColor: '#312e81',
    accentColor: '#38bdf8',
    eyeColor: '#fbbf24',
    moveSpeed: 6.4,
    patrolRadius: 22,
    strideFrequency: 5.4,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Keen-eyed pack sentinel that watches peacefully unless attacked.',
  },
  {
    id: 'obsidian_boar',
    name: 'Obsidian Tuskboar',
    bodyPlan: 'quadruped',
    temperament: 'neutral',
    baseScale: 1.48,
    baseColor: '#27272a',
    accentColor: '#fb923c',
    eyeColor: '#fbbf24',
    moveSpeed: 4.9,
    patrolRadius: 19,
    strideFrequency: 5.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    hasHorns: true,
    description: 'Stocky basalt-armored tusker that charges fiercely if struck.',
  },
  {
    id: 'dune_pangolin',
    name: 'Dune Shieldback',
    bodyPlan: 'beetle',
    temperament: 'neutral',
    baseScale: 1.44,
    baseColor: '#78350f',
    accentColor: '#fbbf24',
    eyeColor: '#fde047',
    moveSpeed: 4.1,
    patrolRadius: 18,
    strideFrequency: 4.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Heavy-plated desert burrower that ignores peaceful visitors.',
  },
  {
    id: 'bronze_cassowary',
    name: 'Bronze Cassowary',
    bodyPlan: 'biped',
    temperament: 'neutral',
    baseScale: 1.48,
    baseColor: '#7c2d12',
    accentColor: '#f59e0b',
    eyeColor: '#fbbf24',
    moveSpeed: 5.9,
    patrolRadius: 22,
    strideFrequency: 5.8,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 15,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Crested territorial runner armed with a reinforced bronze helm.',
  },
  {
    id: 'garnet_spidercrab',
    name: 'Garnet Spidercrab',
    bodyPlan: 'crab',
    temperament: 'neutral',
    baseScale: 1.46,
    baseColor: '#881337',
    accentColor: '#fda4af',
    eyeColor: '#fbbf24',
    moveSpeed: 4.0,
    patrolRadius: 18,
    strideFrequency: 6.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 14,
    foodYield: 2,
    hasHorns: true,
    description: 'Ruby-shelled cliff crab that defends its rocky roost when provoked.',
  },
  {
    id: 'crimson_rattler',
    name: 'Crimson Rattler',
    bodyPlan: 'serpent',
    temperament: 'aggressive',
    baseScale: 1.32,
    baseColor: '#991b1b',
    accentColor: '#facc15',
    eyeColor: '#ef4444',
    moveSpeed: 8.6,
    patrolRadius: 20,
    strideFrequency: 6.2,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 13,
    foodYield: 2,
    hasHorns: true,
    description: 'Swift horned desert serpent that strikes trespassers inside its territory.',
  },
  {
    id: 'shadow_griffin',
    name: 'Shadow Ridgehawk',
    bodyPlan: 'avian',
    temperament: 'aggressive',
    baseScale: 1.54,
    baseColor: '#1f2937',
    accentColor: '#f43f5e',
    eyeColor: '#ef4444',
    moveSpeed: 12.8,
    patrolRadius: 34,
    strideFrequency: 4.9,
    isAerial: true,
    isAquatic: false,
    cruiseAltitude: 17,
    aggroRadius: 14,
    foodYield: 2,
    description: 'Apex high-altitude raptor with crimson-tipped swooping wings.',
  },
  {
    id: 'feral_jackal',
    name: 'Feral Craterjackal',
    bodyPlan: 'stalker',
    temperament: 'aggressive',
    baseScale: 1.34,
    baseColor: '#4c0519',
    accentColor: '#fb7185',
    eyeColor: '#ef4444',
    moveSpeed: 9.4,
    patrolRadius: 23,
    strideFrequency: 6.0,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 13,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Lean crater-prowling predator known for sudden close-range lunges.',
  },
  {
    id: 'venom_asp',
    name: 'Venom Dune-Asp',
    bodyPlan: 'serpent',
    temperament: 'aggressive',
    baseScale: 1.24,
    baseColor: '#14532d',
    accentColor: '#a3e635',
    eyeColor: '#ef4444',
    moveSpeed: 8.4,
    patrolRadius: 19,
    strideFrequency: 6.4,
    isAerial: false,
    isAquatic: false,
    cruiseAltitude: 0,
    aggroRadius: 13,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Hooded acid-green viper coiled around ancient ruins and craters.',
  },
  {
    id: 'abyss_lanternfish',
    name: 'Abyssal Lanternray',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.38,
    baseColor: '#1e1b4b',
    accentColor: '#38bdf8',
    eyeColor: '#a5f3fc',
    moveSpeed: 7.2,
    patrolRadius: 18,
    strideFrequency: 4.5,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 2,
    description: 'Deep-trench swimmer bearing glowing bioluminescent lure fins.',
  },
  {
    id: 'coral_seahorse',
    name: 'Coral Crest-Pike',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.32,
    baseColor: '#be185d',
    accentColor: '#fbcfe8',
    eyeColor: '#fde047',
    moveSpeed: 7.8,
    patrolRadius: 18,
    strideFrequency: 5.0,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 2,
    hasDorsalPlates: true,
    description: 'Sleek reef-dwelling swimmer crowned with magenta dorsal crests.',
  },
  {
    id: 'glacier_beluga',
    name: 'Glacier Glide-Whale',
    bodyPlan: 'aquatic',
    temperament: 'aquatic',
    baseScale: 1.68,
    baseColor: '#0f766e',
    accentColor: '#e0f2fe',
    eyeColor: '#bae6fd',
    moveSpeed: 6.5,
    patrolRadius: 20,
    strideFrequency: 3.9,
    isAerial: false,
    isAquatic: true,
    cruiseAltitude: 0,
    aggroRadius: 10,
    foodYield: 2,
    description: 'Gentle ice-ocean giant that breaches slowly beneath polar auroras.',
  },
];

export const BASELINE_SPECIES_COUNT = 6;
export const NEW_ANIMAL_SPECIES_COUNT = ANIMAL_SPECIES_CATALOG.length - BASELINE_SPECIES_COUNT;

const PREFIXES = [
  'Velo', 'Xeno', 'Cryo', 'Aether', 'Pyro', 'Litho', 'Myco', 'Strato', 'Sylva', 'Draco',
  'Koro', 'Nyxo', 'Bronto', 'Zeph', 'Talo', 'Gorg', 'Astro', 'Chroma',
];

const PASSIVE_SUFFIXES = [
  'strider', 'grazer', 'hopper', 'lumis', 'manta', 'drifter',
];

const NEUTRAL_SUFFIXES = [
  'horn', 'charger', 'ram', 'buck', 'glider', 'bull',
];

const AGGRESSIVE_SUFFIXES = [
  'stalker', 'ripper', 'maw', 'fang', 'prowler', 'ravager', 'claw', 'hunter',
];

const AQUATIC_SUFFIXES = [
  'fin', 'leviathan', 'ray', 'eel', 'nautilus', 'kelpie',
];

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.replace('#', ''), 16);
  const b = parseInt(hexB.replace('#', ''), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

export function generateFaunaSpeciesName(
  rng: () => number,
  temperament: FaunaTemperament,
): string {
  const p = PREFIXES[Math.floor(rng() * PREFIXES.length)];
  const pool =
    temperament === 'aggressive'
      ? AGGRESSIVE_SUFFIXES
      : temperament === 'neutral'
        ? NEUTRAL_SUFFIXES
        : temperament === 'aquatic'
          ? AQUATIC_SUFFIXES
          : PASSIVE_SUFFIXES;
  const s = pool[Math.floor(rng() * pool.length)];
  return `${p}${s}`;
}

function pickUniqueArchetype(
  pool: AnimalSpeciesArchetype[],
  rng: () => number,
  usedIds: Set<string>,
): AnimalSpeciesArchetype {
  const available = pool.filter((a) => !usedIds.has(a.id));
  const source = available.length > 0 ? available : pool;
  const chosen = source[Math.floor(rng() * source.length)];
  usedIds.add(chosen.id);
  return chosen;
}

export function generatePlanetFaunaSpecs(planet: PlanetSpec): {
  species: FaunaSpeciesSpec[];
  spawns: FaunaSpawnSpec[];
} {
  const rng = mulberry32(planet.seed + 911);
  const biome: BiomePalette = planet.biome;

  const groundPassives = ANIMAL_SPECIES_CATALOG.filter(
    (s) => s.temperament === 'passive' && !s.isAerial,
  );
  const allPassives = ANIMAL_SPECIES_CATALOG.filter((s) => s.temperament === 'passive');
  const neutrals = ANIMAL_SPECIES_CATALOG.filter((s) => s.temperament === 'neutral');
  const aggressives = ANIMAL_SPECIES_CATALOG.filter((s) => s.temperament === 'aggressive');
  const aquatics = ANIMAL_SPECIES_CATALOG.filter((s) => s.temperament === 'aquatic');

  const usedIds = new Set<string>();
  // Generate 10 distinct species per planet:
  // [0]=ground passive (tameable showcase), [1]=neutral, [2]=aggressive, [3]=aquatic,
  // [4..5]=extra passives (sky/land), [6..7]=extra neutral, [8]=extra aggressive, [9]=extra aquatic
  const chosenArchetypes: AnimalSpeciesArchetype[] = [
    pickUniqueArchetype(groundPassives, rng, usedIds),
    pickUniqueArchetype(neutrals, rng, usedIds),
    pickUniqueArchetype(aggressives, rng, usedIds),
    pickUniqueArchetype(aquatics, rng, usedIds),
    pickUniqueArchetype(allPassives, rng, usedIds),
    pickUniqueArchetype(neutrals, rng, usedIds),
    pickUniqueArchetype(aggressives, rng, usedIds),
    pickUniqueArchetype(allPassives, rng, usedIds),
    pickUniqueArchetype(neutrals, rng, usedIds),
    pickUniqueArchetype(aquatics, rng, usedIds),
  ];

  const species: FaunaSpeciesSpec[] = chosenArchetypes.map((arch, i) => {
    const scaleJitter = 0.92 + rng() * 0.16;
    const speedJitter = 0.94 + rng() * 0.12;
    const baseColor = mixHex(arch.baseColor, biome.groundMid, 0.22 + rng() * 0.14);
    const accentColor = mixHex(arch.accentColor, biome.floraAccent, 0.25 + rng() * 0.15);

    return {
      speciesId: `${planet.seed}-sp-${i}-${arch.id}`,
      archetypeId: arch.id,
      name: arch.name,
      bodyPlan: arch.bodyPlan,
      temperament: arch.temperament,
      scale: Number((arch.baseScale * scaleJitter).toFixed(2)),
      baseColor,
      accentColor,
      eyeColor: arch.eyeColor,
      moveSpeed: Number((arch.moveSpeed * speedJitter).toFixed(2)),
      patrolRadius: arch.patrolRadius,
      strideFrequency: arch.strideFrequency,
      isAerial: arch.isAerial,
      isAquatic: arch.isAquatic,
      cruiseAltitude: arch.cruiseAltitude,
      aggroRadius: arch.aggroRadius,
      foodYield: arch.foodYield,
      hasHorns: arch.hasHorns,
      hasDorsalPlates: arch.hasDorsalPlates,
      description: arch.description,
    };
  });

  const spawns: FaunaSpawnSpec[] = [];
  const totalCreatures = 40;

  for (let i = 0; i < totalCreatures; i++) {
    const sp = species[i % species.length];
    let hx: number;
    let hz: number;

    if (i === 0) {
      // Showcase passive creature forward-left in initial vista
      hx = -14;
      hz = -22;
    } else if (i === 1) {
      // Showcase neutral creature forward-right
      hx = 16;
      hz = -26;
    } else if (i === 2) {
      // Aggressive predator safely outside its 14m aggro radius from spawn
      hx = -24;
      hz = -56;
    } else if (i === 3) {
      // Aquatic creature (faunaBuilder snaps aquatic homes into water basins)
      hx = 26;
      hz = -44;
    } else if (i < 18) {
      // Near-midland fauna within 46..280m
      const angle = (i / 18) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const dist = 46 + rng() * 235;
      hx = Math.cos(angle) * dist;
      hz = Math.sin(angle) * dist;
    } else {
      // Far continental fauna spread evenly out to 1180m
      const angle = rng() * Math.PI * 2;
      const dist = 240 + Math.sqrt(rng()) * 940;
      hx = Math.cos(angle) * dist;
      hz = Math.sin(angle) * dist;
    }

    spawns.push({
      id: i,
      species: sp,
      homeX: hx,
      homeZ: hz,
      initialAngle: rng() * Math.PI * 2,
      phaseOffset: rng() * Math.PI * 2,
    });
  }

  return { species, spawns };
}

export const PASSIVE_TRUST_DURATION_SEC = 28;
export const PASSIVE_TRUST_MAX_SEC = 45;
export const FEEDS_TO_TAME = 3;

export type FaunaBehaviorState = 'wander' | 'flee' | 'chase' | 'cooldown' | 'follow';

export interface FaunaSteerInput {
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  heading: number;
  patrolRadius: number;
  moveSpeed: number;
  temperament: FaunaTemperament;
  aggroRadius: number;
  provoked?: boolean;
  isAquatic?: boolean;
  tamed?: boolean;
  sitting?: boolean;
  trustTimer?: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  groundY: number;
  state: FaunaBehaviorState;
  stateTimer: number;
  wanderAngle: number;
  dt: number;
}

export interface FaunaSteerResult {
  x: number;
  z: number;
  heading: number;
  state: FaunaBehaviorState;
  stateTimer: number;
  trustTimer: number;
  wanderAngle: number;
  speedMultiplier: number;
  triggeredStrike: boolean;
}

export interface FeedPassiveInput {
  temperament: FaunaTemperament;
  dead: boolean;
  playerFood: number;
  currentTrustTimer: number;
  currentFeedCount?: number;
  alreadyTamed?: boolean;
}

export interface FeedPassiveResult {
  fed: boolean;
  remainingFood: number;
  nextTrustTimer: number;
  nextFeedCount: number;
  tamed: boolean;
  newlyTamed: boolean;
  healedHp: number;
  reason?: 'not_passive' | 'dead' | 'no_food';
}

export function feedPassiveCreature(input: FeedPassiveInput): FeedPassiveResult {
  const prevCount = input.currentFeedCount ?? 0;
  const wasTamed = Boolean(input.alreadyTamed);

  if (input.dead) {
    return {
      fed: false,
      remainingFood: input.playerFood,
      nextTrustTimer: input.currentTrustTimer,
      nextFeedCount: prevCount,
      tamed: wasTamed,
      newlyTamed: false,
      healedHp: 0,
      reason: 'dead',
    };
  }
  if (input.temperament !== 'passive') {
    return {
      fed: false,
      remainingFood: input.playerFood,
      nextTrustTimer: input.currentTrustTimer,
      nextFeedCount: prevCount,
      tamed: wasTamed,
      newlyTamed: false,
      healedHp: 0,
      reason: 'not_passive',
    };
  }
  if (input.playerFood < 1) {
    return {
      fed: false,
      remainingFood: input.playerFood,
      nextTrustTimer: input.currentTrustTimer,
      nextFeedCount: prevCount,
      tamed: wasTamed,
      newlyTamed: false,
      healedHp: 0,
      reason: 'no_food',
    };
  }

  const nextFeedCount = prevCount + 1;
  const tamed = wasTamed || nextFeedCount >= FEEDS_TO_TAME;
  const newlyTamed = !wasTamed && tamed;

  return {
    fed: true,
    remainingFood: input.playerFood - 1,
    nextTrustTimer: tamed
      ? PASSIVE_TRUST_MAX_SEC
      : Math.min(
          PASSIVE_TRUST_MAX_SEC,
          Math.max(0, input.currentTrustTimer) + PASSIVE_TRUST_DURATION_SEC,
        ),
    nextFeedCount,
    tamed,
    newlyTamed,
    healedHp: 25,
  };
}

function normalizeAngleDiff(target: number, current: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function stepCreatureBehavior(input: FaunaSteerInput): FaunaSteerResult {
  const dxPlayer = input.playerX - input.x;
  const dzPlayer = input.playerZ - input.z;
  const horizDist = Math.hypot(dxPlayer, dzPlayer);
  const playerHeightAboveGround = input.playerY - input.groundY;
  const playerNearSurface = playerHeightAboveGround < 24;

  let state = input.state;
  let stateTimer = Math.max(0, input.stateTimer - input.dt);
  let trustTimer = Math.max(0, (input.trustTimer ?? 0) - input.dt);
  const wanderAngle = input.wanderAngle + input.dt * 0.35;
  let triggeredStrike = false;

  if (input.temperament === 'aggressive') {
    trustTimer = 0;
    if (state === 'cooldown') {
      if (stateTimer <= 0) state = 'wander';
    } else if (horizDist < input.aggroRadius && playerNearSurface) {
      state = 'chase';
      if (horizDist < 5.5 && Math.abs(input.playerY - input.groundY) < 7.5) {
        triggeredStrike = true;
        state = 'cooldown';
        stateTimer = 3.2;
      }
    } else if (state === 'chase') {
      state = 'wander';
    }
  } else if (input.temperament === 'neutral') {
    trustTimer = 0;
    // Neutral fauna ignore player until provoked (attacked)
    if (state === 'cooldown') {
      if (stateTimer <= 0) state = input.provoked ? 'chase' : 'wander';
    } else if (input.provoked && horizDist < input.aggroRadius * 1.15 && playerNearSurface) {
      state = 'chase';
      if (horizDist < 5.5 && Math.abs(input.playerY - input.groundY) < 7.5) {
        triggeredStrike = true;
        state = 'cooldown';
        stateTimer = 2.8;
      }
    } else {
      state = 'wander';
    }
  } else if (input.temperament === 'aquatic') {
    trustTimer = 0;
    // Aquatic creatures swim calmly; flee fast through water if provoked or bumped closely
    if ((input.provoked || horizDist < 7.5) && playerNearSurface) {
      state = 'flee';
      stateTimer = 2.0;
    } else if (state === 'flee' && stateTimer <= 0) {
      state = 'wander';
    }
  } else {
    // Passive fauna graze peacefully, follow permanently when tamed or temporarily when trusted, and flee if attacked/startled
    if (input.tamed) {
      trustTimer = PASSIVE_TRUST_MAX_SEC;
      state = 'follow';
      stateTimer = PASSIVE_TRUST_MAX_SEC;
    } else if (input.provoked) {
      trustTimer = 0;
      state = 'flee';
      stateTimer = 2.2;
    } else if (trustTimer > 0) {
      state = 'follow';
      stateTimer = trustTimer;
    } else if (state === 'follow') {
      state = 'wander';
      stateTimer = 0;
    } else if (horizDist < 4.5 && playerNearSurface) {
      state = 'flee';
      stateTimer = 2.2;
    } else if (state === 'flee' && stateTimer <= 0) {
      state = 'wander';
    }
  }

  let targetX = input.homeX + Math.cos(wanderAngle) * input.patrolRadius;
  let targetZ = input.homeZ + Math.sin(wanderAngle) * input.patrolRadius;
  let speedMultiplier = 1.0;

  if (state === 'chase') {
    targetX = input.playerX;
    targetZ = input.playerZ;
    speedMultiplier = 1.85;
  } else if (state === 'follow') {
    if (input.tamed && input.sitting) {
      return {
        x: input.x,
        z: input.z,
        heading: input.heading,
        state,
        stateTimer,
        trustTimer,
        wanderAngle,
        speedMultiplier: 0,
        triggeredStrike: false,
      };
    }
    targetX = input.playerX;
    targetZ = input.playerZ;
    if (horizDist > 9.5) {
      speedMultiplier = 1.6;
    } else if (horizDist > 4.6) {
      speedMultiplier = 1.15;
    } else {
      // Wait loyally beside the explorer without pushing into them
      speedMultiplier = 0;
    }
  } else if (state === 'flee') {
    targetX = input.x - dxPlayer;
    targetZ = input.z - dzPlayer;
    speedMultiplier = 1.65;
  }

  const toTargetX = targetX - input.x;
  const toTargetZ = targetZ - input.z;
  const distToTarget = Math.hypot(toTargetX, toTargetZ);

  let heading = input.heading;
  if (distToTarget > 0.25) {
    const desiredHeading = Math.atan2(toTargetX, toTargetZ);
    const diff = normalizeAngleDiff(desiredHeading, heading);
    heading += diff * Math.min(1, input.dt * (state === 'chase' || state === 'follow' ? 5.5 : 3.0));
  }

  const stepDist = input.moveSpeed * speedMultiplier * input.dt;
  const nextX = input.x + Math.sin(heading) * stepDist;
  const nextZ = input.z + Math.cos(heading) * stepDist;

  return {
    x: nextX,
    z: nextZ,
    heading,
    state,
    stateTimer,
    trustTimer,
    wanderAngle,
    speedMultiplier,
    triggeredStrike,
  };
}
