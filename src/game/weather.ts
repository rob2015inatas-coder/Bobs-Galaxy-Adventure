import { BiomeId } from './galaxy';

export type WeatherId =
  | 'clear'
  | 'dense_fog'
  | 'acid_rain'
  | 'dust_storm'
  | 'sandstorm'
  | 'tornado'
  | 'volcano_eruption'
  | 'earthquake'
  | 'blizzard'
  | 'meteor_shower'
  | 'ion_storm'
  | 'plasma_squall'
  | 'ash_fallout'
  | 'solar_flare'
  | 'cryo_gale'
  | 'toxic_miasma'
  | 'magnetic_anomaly'
  | 'hail_tempest'
  | 'monsoon_deluge'
  | 'heat_wave'
  | 'aurora_wind'
  | 'static_haze'
  | 'spore_bloom'
  | 'frost_mist';

export interface WeatherSpec {
  id: WeatherId;
  label: string;
  toastMessage: string;
  toastTone: 'info' | 'warning';
  fogDensity: number;
  fogTintHex: string;
  fogBlend: number;
  particleColor: string;
  windX: number;
  fallSpeed: number;
  particlesPerSecond: number;
  speedMultiplier: number;
  scanRangeMultiplier: number;
  statusEffectLabel: string;
  quakeIntensity?: number;
  hasTornadoFunnel?: boolean;
  upwardParticles?: boolean;
}

export const WEATHER_SPECS: Record<WeatherId, WeatherSpec> = {
  clear: {
    id: 'clear',
    label: 'Clear Skies',
    toastMessage: 'Weather shift: Skies clearing — Optimal visibility restored',
    toastTone: 'info',
    fogDensity: 0.0024,
    fogTintHex: '#ffffff',
    fogBlend: 0,
    particleColor: '#ffffff',
    windX: 0,
    fallSpeed: 0,
    particlesPerSecond: 0,
    speedMultiplier: 1.0,
    scanRangeMultiplier: 1.0,
    statusEffectLabel: 'Optimal Flight & Suit Conditions',
  },
  dense_fog: {
    id: 'dense_fog',
    label: 'Dense Fog',
    toastMessage: 'Weather shift: Dense atmospheric fog — Speed reduced, scan range boosted',
    toastTone: 'info',
    fogDensity: 0.0068,
    fogTintHex: '#cbd5e1',
    fogBlend: 0.48,
    particleColor: '#e2e8f0',
    windX: 8,
    fallSpeed: 2.5,
    particlesPerSecond: 26,
    speedMultiplier: 0.86,
    scanRangeMultiplier: 1.25,
    statusEffectLabel: 'Scan Range +25% / Speed -14%',
  },
  acid_rain: {
    id: 'acid_rain',
    label: 'Acid Rain',
    toastMessage:
      'Weather warning: Corrosive acid rain — Board Ship, enter a Hab Pod, or build a Protection Dome!',
    toastTone: 'warning',
    fogDensity: 0.0044,
    fogTintHex: '#65a30d',
    fogBlend: 0.45,
    particleColor: '#a3e635',
    windX: 12,
    fallSpeed: 54,
    particlesPerSecond: 78,
    speedMultiplier: 0.92,
    scanRangeMultiplier: 1.0,
    statusEffectLabel: 'Corrosive Rain On Foot — Safe in Ship, Protection Dome, or Hab Pod',
  },
  dust_storm: {
    id: 'dust_storm',
    label: 'Dust Storm',
    toastMessage:
      'Weather warning: Dust storm active — Scanner range significantly increased, speed reduced',
    toastTone: 'warning',
    fogDensity: 0.0056,
    fogTintHex: '#d97706',
    fogBlend: 0.52,
    particleColor: '#fbbf24',
    windX: 44,
    fallSpeed: 8,
    particlesPerSecond: 66,
    speedMultiplier: 0.74,
    scanRangeMultiplier: 1.65,
    statusEffectLabel: 'Scan Range +65% / Speed -26%',
  },
  sandstorm: {
    id: 'sandstorm',
    label: 'Sandstorm',
    toastMessage: 'Weather warning: Blinding sandstorm sweeping terrain — Visibility low, high headwinds!',
    toastTone: 'warning',
    fogDensity: 0.0072,
    fogTintHex: '#b45309',
    fogBlend: 0.64,
    particleColor: '#fcd34d',
    windX: 62,
    fallSpeed: 6,
    particlesPerSecond: 92,
    speedMultiplier: 0.72,
    scanRangeMultiplier: 1.5,
    statusEffectLabel: 'Blinding Sand Gales — Scan +50% / Speed -28%',
  },
  tornado: {
    id: 'tornado',
    label: 'Tornado',
    toastMessage: 'Weather warning: Planetary tornado vortex spotted — Severe wind shear nearby!',
    toastTone: 'warning',
    fogDensity: 0.0048,
    fogTintHex: '#64748b',
    fogBlend: 0.46,
    particleColor: '#cbd5e1',
    windX: 74,
    fallSpeed: 10,
    particlesPerSecond: 85,
    speedMultiplier: 0.78,
    scanRangeMultiplier: 1.2,
    statusEffectLabel: 'Vortex Wind Shear — Turbulence & Debris',
    quakeIntensity: 0.24,
    hasTornadoFunnel: true,
    upwardParticles: true,
  },
  volcano_eruption: {
    id: 'volcano_eruption',
    label: 'Volcano Eruption',
    toastMessage: 'Weather warning: Volcanic eruption! Molten embers & seismic tremors active!',
    toastTone: 'warning',
    fogDensity: 0.0052,
    fogTintHex: '#dc2626',
    fogBlend: 0.56,
    particleColor: '#fb923c',
    windX: 18,
    fallSpeed: 18,
    particlesPerSecond: 88,
    speedMultiplier: 0.85,
    scanRangeMultiplier: 1.15,
    statusEffectLabel: 'Magma Fallout & Tremors — Pyroclastic Surge',
    quakeIntensity: 0.42,
    upwardParticles: true,
  },
  earthquake: {
    id: 'earthquake',
    label: 'Earthquake',
    toastMessage: 'Seismic alert: Planetary earthquake shaking the crust — Ground dust rising!',
    toastTone: 'warning',
    fogDensity: 0.0038,
    fogTintHex: '#78716c',
    fogBlend: 0.34,
    particleColor: '#d6d3d1',
    windX: 6,
    fallSpeed: 4,
    particlesPerSecond: 58,
    speedMultiplier: 0.88,
    scanRangeMultiplier: 1.35,
    statusEffectLabel: 'Seismic Crust Tremors — Deep Scan +35%',
    quakeIntensity: 0.65,
    upwardParticles: true,
  },
  blizzard: {
    id: 'blizzard',
    label: 'Blizzard',
    toastMessage: 'Weather warning: Cryogenic blizzard — Heavy snow gusts reducing flight speed',
    toastTone: 'warning',
    fogDensity: 0.0068,
    fogTintHex: '#e0f2fe',
    fogBlend: 0.58,
    particleColor: '#f8fafc',
    windX: 48,
    fallSpeed: 22,
    particlesPerSecond: 90,
    speedMultiplier: 0.76,
    scanRangeMultiplier: 1.1,
    statusEffectLabel: 'Whiteout Snow Gales — Speed -24%',
  },
  meteor_shower: {
    id: 'meteor_shower',
    label: 'Meteor Shower',
    toastMessage: 'Atmospheric event: Meteor shower streaking overhead — Rich thermal glow!',
    toastTone: 'info',
    fogDensity: 0.0011,
    fogTintHex: '#f59e0b',
    fogBlend: 0.18,
    particleColor: '#fde047',
    windX: 52,
    fallSpeed: 68,
    particlesPerSecond: 54,
    speedMultiplier: 1.04,
    scanRangeMultiplier: 1.3,
    statusEffectLabel: 'Orbital Debris Trails — Scan +30%',
  },
  ion_storm: {
    id: 'ion_storm',
    label: 'Ion Storm',
    toastMessage: 'Weather warning: Charged ion storm — Atmospheric static supercharging scanners!',
    toastTone: 'warning',
    fogDensity: 0.0024,
    fogTintHex: '#7c3aed',
    fogBlend: 0.42,
    particleColor: '#c084fc',
    windX: 30,
    fallSpeed: 28,
    particlesPerSecond: 64,
    speedMultiplier: 0.9,
    scanRangeMultiplier: 1.85,
    statusEffectLabel: 'Charged Ionosphere — Scan Range +85%',
  },
  plasma_squall: {
    id: 'plasma_squall',
    label: 'Plasma Squall',
    toastMessage: 'Weather warning: High-energy plasma squall — Electric atmospheric currents active!',
    toastTone: 'warning',
    fogDensity: 0.0023,
    fogTintHex: '#db2777',
    fogBlend: 0.4,
    particleColor: '#f472b6',
    windX: 38,
    fallSpeed: 16,
    particlesPerSecond: 72,
    speedMultiplier: 0.94,
    scanRangeMultiplier: 1.55,
    statusEffectLabel: 'Plasma Currents — Scan +55%',
    quakeIntensity: 0.12,
  },
  ash_fallout: {
    id: 'ash_fallout',
    label: 'Ash Fallout',
    toastMessage: 'Weather shift: Heavy volcanic ash drifting across the horizon',
    toastTone: 'info',
    fogDensity: 0.0058,
    fogTintHex: '#52525b',
    fogBlend: 0.55,
    particleColor: '#a1a1aa',
    windX: 16,
    fallSpeed: 12,
    particlesPerSecond: 68,
    speedMultiplier: 0.87,
    scanRangeMultiplier: 1.2,
    statusEffectLabel: 'Ash Plume — Scan +20% / Speed -13%',
  },
  solar_flare: {
    id: 'solar_flare',
    label: 'Solar Flare',
    toastMessage: 'Solar event: Intense coronal flare illuminating atmosphere — Thrusters superheated!',
    toastTone: 'info',
    fogDensity: 0.001,
    fogTintHex: '#fde047',
    fogBlend: 0.24,
    particleColor: '#fef08a',
    windX: 14,
    fallSpeed: 6,
    particlesPerSecond: 40,
    speedMultiplier: 1.08,
    scanRangeMultiplier: 1.4,
    statusEffectLabel: 'Solar Radiance — Speed +8% / Scan +40%',
    upwardParticles: true,
  },
  cryo_gale: {
    id: 'cryo_gale',
    label: 'Cryo Gale',
    toastMessage: 'Weather warning: Freezing cryo gale howling across the basin',
    toastTone: 'warning',
    fogDensity: 0.003,
    fogTintHex: '#0284c7',
    fogBlend: 0.44,
    particleColor: '#7dd3fc',
    windX: 55,
    fallSpeed: 18,
    particlesPerSecond: 74,
    speedMultiplier: 0.8,
    scanRangeMultiplier: 1.15,
    statusEffectLabel: 'Sub-Zero Headwinds — Speed -20%',
  },
  toxic_miasma: {
    id: 'toxic_miasma',
    label: 'Toxic Miasma',
    toastMessage: 'Weather shift: Thick emerald miasma rising from low planetary vents',
    toastTone: 'warning',
    fogDensity: 0.0066,
    fogTintHex: '#15803d',
    fogBlend: 0.54,
    particleColor: '#4ade80',
    windX: 10,
    fallSpeed: 3,
    particlesPerSecond: 48,
    speedMultiplier: 0.88,
    scanRangeMultiplier: 1.25,
    statusEffectLabel: 'Low-Lying Miasma — Scan +25%',
    upwardParticles: true,
  },
  magnetic_anomaly: {
    id: 'magnetic_anomaly',
    label: 'Magnetic Anomaly',
    toastMessage: 'Flux alert: Planetary magnetic anomaly — Compass interference & glowing motes!',
    toastTone: 'info',
    fogDensity: 0.0018,
    fogTintHex: '#4f46e5',
    fogBlend: 0.32,
    particleColor: '#818cf8',
    windX: 4,
    fallSpeed: 1,
    particlesPerSecond: 44,
    speedMultiplier: 0.96,
    scanRangeMultiplier: 1.75,
    statusEffectLabel: 'Geomagnetic Resonance — Scan +75%',
    upwardParticles: true,
  },
  hail_tempest: {
    id: 'hail_tempest',
    label: 'Hail Tempest',
    toastMessage: 'Weather warning: High-velocity hail tempest battering the surface!',
    toastTone: 'warning',
    fogDensity: 0.0028,
    fogTintHex: '#38bdf8',
    fogBlend: 0.4,
    particleColor: '#e0f2fe',
    windX: 32,
    fallSpeed: 64,
    particlesPerSecond: 84,
    speedMultiplier: 0.83,
    scanRangeMultiplier: 1.05,
    statusEffectLabel: 'Heavy Ice Hail — Speed -17%',
    quakeIntensity: 0.08,
  },
  monsoon_deluge: {
    id: 'monsoon_deluge',
    label: 'Monsoon Deluge',
    toastMessage: 'Weather shift: Torrential planetary monsoon rolling across the region',
    toastTone: 'info',
    fogDensity: 0.0031,
    fogTintHex: '#0369a1',
    fogBlend: 0.46,
    particleColor: '#60a5fa',
    windX: 26,
    fallSpeed: 58,
    particlesPerSecond: 94,
    speedMultiplier: 0.89,
    scanRangeMultiplier: 1.1,
    statusEffectLabel: 'Heavy Planetary Rain — Speed -11%',
  },
  heat_wave: {
    id: 'heat_wave',
    label: 'Heat Wave',
    toastMessage: 'Thermal surge: Scorching atmospheric heat wave shimmering across the ground',
    toastTone: 'warning',
    fogDensity: 0.0016,
    fogTintHex: '#ea580c',
    fogBlend: 0.34,
    particleColor: '#fdba74',
    windX: 12,
    fallSpeed: 4,
    particlesPerSecond: 38,
    speedMultiplier: 0.95,
    scanRangeMultiplier: 1.2,
    statusEffectLabel: 'Thermal Mirages — Updraft Embers',
    upwardParticles: true,
  },
  aurora_wind: {
    id: 'aurora_wind',
    label: 'Aurora Wind',
    toastMessage: 'Atmospheric wonder: Luminous aurora winds illuminating the sky!',
    toastTone: 'info',
    fogDensity: 0.0012,
    fogTintHex: '#14b8a6',
    fogBlend: 0.25,
    particleColor: '#5eead4',
    windX: 24,
    fallSpeed: 2,
    particlesPerSecond: 46,
    speedMultiplier: 1.05,
    scanRangeMultiplier: 1.45,
    statusEffectLabel: 'Aurora Tailwinds — Speed +5% / Scan +45%',
    upwardParticles: true,
  },
  static_haze: {
    id: 'static_haze',
    label: 'Static Haze',
    toastMessage: 'Weather shift: Crackling electrostatic haze hanging over the terrain',
    toastTone: 'info',
    fogDensity: 0.0033,
    fogTintHex: '#a855f7',
    fogBlend: 0.4,
    particleColor: '#e9d5ff',
    windX: 18,
    fallSpeed: 5,
    particlesPerSecond: 52,
    speedMultiplier: 0.91,
    scanRangeMultiplier: 1.5,
    statusEffectLabel: 'Electrostatic Mist — Scan +50%',
  },
  spore_bloom: {
    id: 'spore_bloom',
    label: 'Spore Bloom',
    toastMessage: 'Ecological event: Bioluminescent spore bloom drifting across the surface',
    toastTone: 'info',
    fogDensity: 0.0022,
    fogTintHex: '#ec4899',
    fogBlend: 0.32,
    particleColor: '#f9a8d4',
    windX: 11,
    fallSpeed: 2,
    particlesPerSecond: 54,
    speedMultiplier: 1.0,
    scanRangeMultiplier: 1.3,
    statusEffectLabel: 'Luminous Spore Clouds — Scan +30%',
    upwardParticles: true,
  },
  frost_mist: {
    id: 'frost_mist',
    label: 'Frost Mist',
    toastMessage: 'Weather shift: Crisp silver frost mist settling into lowlands',
    toastTone: 'info',
    fogDensity: 0.0037,
    fogTintHex: '#93c5fd',
    fogBlend: 0.45,
    particleColor: '#dbeafe',
    windX: 9,
    fallSpeed: 4,
    particlesPerSecond: 42,
    speedMultiplier: 0.92,
    scanRangeMultiplier: 1.2,
    statusEffectLabel: 'Chilled Vapor Mist — Scan +20%',
  },
};

export const ALL_WEATHER_IDS = Object.keys(WEATHER_SPECS) as WeatherId[];

const STORM_TYPES: WeatherId[] = ALL_WEATHER_IDS.filter((w) => w !== 'clear');

export function isAcidRainProtected(params: {
  inShip: boolean;
  insideHabPod: boolean;
  insideProtectionDome: boolean;
}): boolean {
  return params.inShip || params.insideHabPod || params.insideProtectionDome;
}

export function pickNextWeather(
  current: WeatherId,
  biomeId: BiomeId,
  roll: number,
): WeatherId {
  const clamped = Math.max(0, Math.min(0.9999, roll));

  // If currently clear, shift into a biome-favored or varied active weather phenomenon
  if (current === 'clear') {
    if (
      biomeId === 'toxic_spire' ||
      biomeId === 'crystal_abyss' ||
      biomeId === 'sulfur_badlands' ||
      biomeId === 'scarlet_fungus'
    ) {
      if (clamped < 0.36) return 'acid_rain';
      if (clamped < 0.56) return 'toxic_miasma';
      if (clamped < 0.72) return 'spore_bloom';
      if (clamped < 0.86) return 'ion_storm';
      return 'earthquake';
    }
    if (
      biomeId === 'golden_dune' ||
      biomeId === 'coral_savanna' ||
      biomeId === 'prism_canyon' ||
      biomeId === 'amber_badlands'
    ) {
      if (clamped < 0.28) return 'dust_storm';
      if (clamped < 0.56) return 'sandstorm';
      if (clamped < 0.74) return 'tornado';
      if (clamped < 0.88) return 'heat_wave';
      return 'solar_flare';
    }
    if (biomeId === 'crimson_caldera' || biomeId === 'volcanic_ash' || biomeId === 'obsidian_basalt') {
      if (clamped < 0.34) return 'volcano_eruption';
      if (clamped < 0.56) return 'ash_fallout';
      if (clamped < 0.76) return 'earthquake';
      if (clamped < 0.9) return 'heat_wave';
      return 'meteor_shower';
    }
    if (biomeId === 'biolum_tundra' || biomeId === 'frozen_methane' || biomeId === 'void_glacier') {
      if (clamped < 0.32) return 'blizzard';
      if (clamped < 0.55) return 'cryo_gale';
      if (clamped < 0.74) return 'frost_mist';
      if (clamped < 0.88) return 'aurora_wind';
      return 'hail_tempest';
    }
    if (biomeId === 'plasma_steppe' || biomeId === 'radiant_saltflat') {
      if (clamped < 0.28) return 'ion_storm';
      if (clamped < 0.52) return 'plasma_squall';
      if (clamped < 0.72) return 'solar_flare';
      if (clamped < 0.88) return 'static_haze';
      return 'magnetic_anomaly';
    }
    if (biomeId === 'neon_lagoon') {
      if (clamped < 0.35) return 'monsoon_deluge';
      if (clamped < 0.62) return 'aurora_wind';
      if (clamped < 0.85) return 'spore_bloom';
      return 'tornado';
    }
    return STORM_TYPES[Math.floor(clamped * STORM_TYPES.length)];
  }

  // From an active storm, 38% chance to clear up, 62% chance to shift to a different storm
  if (clamped < 0.38) {
    return 'clear';
  }
  const alternatives = STORM_TYPES.filter((w) => w !== current);
  const idx = Math.floor(((clamped - 0.38) / 0.62) * alternatives.length);
  return alternatives[Math.min(alternatives.length - 1, idx)];
}
