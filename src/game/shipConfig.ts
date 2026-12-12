export type HullType =
  | 'dart'
  | 'explorer'
  | 'hauler'
  | 'exotic'
  | 'corsair'
  | 'behemoth'
  | 'valkyrie'
  | 'spectre'
  | 'interceptor_mk2'
  | 'phoenix'
  | 'nebula_cruiser'
  | 'zenith_strikecraft'
  | 'solar_sailor'
  | 'hammerhead'
  | 'razorwing'
  | 'monolith_ark';

export type WingType =
  | 'delta'
  | 'gull'
  | 'halo'
  | 'heavy'
  | 'canard'
  | 'foldable_x'
  | 'swept_back'
  | 'twin_boomer'
  | 'tri_fold'
  | 'orbital_strut'
  | 'plasma_pylon'
  | 'vanguard_fin'
  | 'solar_sails'
  | 'scissor_wing'
  | 'crescent_ring'
  | 'quad_pylon';

export type EngineType =
  | 'plasma_cyan'
  | 'solar_amber'
  | 'void_violet'
  | 'emerald_ion'
  | 'magma_red'
  | 'quantum_gold'
  | 'ion_blue'
  | 'fusion_amber'
  | 'gamma_green'
  | 'solar_flare'
  | 'abyssal_purple'
  | 'nova_white'
  | 'hyper_teal'
  | 'crimson_antimatter'
  | 'celestial_gold'
  | 'cyber_indigo';

export type PaintSchemeId =
  | 'bobs_cobalt'
  | 'crimson_vanguard'
  | 'atlas_ivory'
  | 'obsidian_teal'
  | 'solar_gold'
  | 'horizon_slate'
  | 'emerald_king'
  | 'amethyst_void'
  | 'titanium_stealth'
  | 'sunset_ranger'
  | 'solar_flare_paint'
  | 'nebula_violet'
  | 'arctic_camo'
  | 'desert_storm'
  | 'carbon_fiber'
  | 'gold_plated'
  | 'neon_cyber'
  | 'plasma_pink'
  | 'deep_space_blue'
  | 'crimson_gold'
  | 'jade_emperor'
  | 'stellar_obsidian'
  | 'chrome_mirror'
  | 'matte_charcoal'
  | 'aurora_borealis'
  | 'royal_cobalt'
  | 'volcanic_ash'
  | 'cyber_lime'
  | 'copper_patina'
  | 'starlight_pearl'
  | 'blood_eclipse'
  | 'ice_glacier';

export type CanopyTint =
  | 'amber'
  | 'sapphire'
  | 'obsidian'
  | 'emerald'
  | 'crimson'
  | 'amethyst'
  | 'frost'
  | 'solar_gold'
  | 'iridescent'
  | 'obsidian_gold'
  | 'ruby_laser'
  | 'plasma_cyan';

export type NoseArt =
  | 'none'
  | 'chevron'
  | 'stripe'
  | 'star'
  | 'twin_fang'
  | 'atlas_crest'
  | 'nova_ring'
  | 'viper_stripes'
  | 'shark_teeth'
  | 'phoenix_wings'
  | 'solar_compass'
  | 'cyber_grid';

export type AttachmentType =
  | 'none'
  | 'twin_blasters'
  | 'radar_dish'
  | 'cargo_pods'
  | 'energy_ring'
  | 'missile_racks'
  | 'solar_fins'
  | 'boost_tanks';

export interface ShipCustomization {
  shipName: string;
  hull: HullType;
  wings: WingType;
  engine: EngineType;
  paint: PaintSchemeId;
  twinFins: boolean;
  canopyTint: CanopyTint;
  noseArt: NoseArt;
  attachment: AttachmentType;
}

export interface ShipStats {
  speed: number;       // 0 - 100
  handling: number;    // 0 - 100
  armor: number;       // 0 - 100 (determines reinforced maxHullHp)
  scanner: number;     // 0 - 100
  maxSpeedUnits: number;
  boostMultiplier: number;
  turnRate: number;
  maxHullHp: number;
  scanRadius: number;
}

export interface PaintPalette {
  id: PaintSchemeId;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  metalness: number;
  roughness?: number;
  clearcoat?: number;
}

export const HULL_OPTIONS: Array<{
  id: HullType;
  label: string;
  summary: string;
  speedBonus: number;
  handlingBonus: number;
  armorBonus: number;
  scannerBonus: number;
}> = [
  {
    id: 'dart',
    label: 'Viper Dart',
    summary: 'Sleek needle nose built for high-velocity canyon runs',
    speedBonus: 5,
    handlingBonus: 4,
    armorBonus: 0,
    scannerBonus: 1,
  },
  {
    id: 'explorer',
    label: 'Pathfinder',
    summary: 'Bubble cockpit & extended array for deep planetary scans',
    speedBonus: 2,
    handlingBonus: 3,
    armorBonus: 2,
    scannerBonus: 6,
  },
  {
    id: 'hauler',
    label: 'Titan Hauler',
    summary: 'Reinforced armored fuselage with heavy titanium plating',
    speedBonus: 1,
    handlingBonus: 1,
    armorBonus: 6,
    scannerBonus: 2,
  },
  {
    id: 'exotic',
    label: 'Atlas Exotic',
    summary: 'Tri-fin geometric interceptor with balanced graviton core',
    speedBonus: 4,
    handlingBonus: 5,
    armorBonus: 3,
    scannerBonus: 4,
  },
  {
    id: 'corsair',
    label: 'Void Corsair',
    summary: 'Aggressive armored strike chassis built for high-speed runs',
    speedBonus: 5,
    handlingBonus: 4,
    armorBonus: 2,
    scannerBonus: 2,
  },
  {
    id: 'behemoth',
    label: 'Stellar Behemoth',
    summary: 'Heavy capital-class hull with twin-layered bulkhead armor',
    speedBonus: 0,
    handlingBonus: 1,
    armorBonus: 8,
    scannerBonus: 3,
  },
  {
    id: 'valkyrie',
    label: 'Valkyrie Strike',
    summary: 'Supersonic atmospheric interceptor with high velocity',
    speedBonus: 6,
    handlingBonus: 5,
    armorBonus: 1,
    scannerBonus: 1,
  },
  {
    id: 'spectre',
    label: 'Spectre Stealth',
    summary: 'Low radar cross-section scout for covert operations',
    speedBonus: 4,
    handlingBonus: 5,
    armorBonus: 1,
    scannerBonus: 4,
  },
  {
    id: 'interceptor_mk2',
    label: 'Interceptor MK-II',
    summary: 'Upgraded military combat fuselage with balanced stats',
    speedBonus: 4,
    handlingBonus: 4,
    armorBonus: 3,
    scannerBonus: 2,
  },
  {
    id: 'phoenix',
    label: 'Phoenix Heavy',
    summary: 'Armored tactical drop-ship built to endure severe impacts',
    speedBonus: 2,
    handlingBonus: 2,
    armorBonus: 7,
    scannerBonus: 3,
  },
  {
    id: 'nebula_cruiser',
    label: 'Nebula Cruiser',
    summary: 'Long-range exploration flagship with advanced sensors',
    speedBonus: 3,
    handlingBonus: 3,
    armorBonus: 4,
    scannerBonus: 6,
  },
  {
    id: 'zenith_strikecraft',
    label: 'Zenith Strikecraft',
    summary: 'Advanced graviton-driven elite starfighter',
    speedBonus: 6,
    handlingBonus: 5,
    armorBonus: 4,
    scannerBonus: 4,
  },
  {
    id: 'solar_sailor',
    label: 'Solar Sailor',
    summary: 'Regal bow-sparred cruiser with twin dorsal photonic masts',
    speedBonus: 4,
    handlingBonus: 3,
    armorBonus: 3,
    scannerBonus: 5,
  },
  {
    id: 'hammerhead',
    label: 'Hammerhead Corvette',
    summary: 'Broad twin-prow command hull with forward sensor bridge',
    speedBonus: 2,
    handlingBonus: 3,
    armorBonus: 6,
    scannerBonus: 4,
  },
  {
    id: 'razorwing',
    label: 'Razorwing Tri-Blade',
    summary: 'Split-nose aerodynamic dagger built for razor-tight turns',
    speedBonus: 5,
    handlingBonus: 6,
    armorBonus: 1,
    scannerBonus: 2,
  },
  {
    id: 'monolith_ark',
    label: 'Ark Dreadnought',
    summary: 'Stepped multi-deck expedition flagship with armored keel',
    speedBonus: 1,
    handlingBonus: 2,
    armorBonus: 7,
    scannerBonus: 5,
  },
];

export const WING_OPTIONS: Array<{
  id: WingType;
  label: string;
  summary: string;
  speedBonus: number;
  handlingBonus: number;
  armorBonus: number;
}> = [
  {
    id: 'delta',
    label: 'Swept Delta',
    summary: 'Low-drag atmospheric interceptors',
    speedBonus: 3,
    handlingBonus: 3,
    armorBonus: 1,
  },
  {
    id: 'gull',
    label: 'Inverted Gull',
    summary: 'High-agility banking foils',
    speedBonus: 2,
    handlingBonus: 5,
    armorBonus: 1,
  },
  {
    id: 'halo',
    label: 'Orbital Halo',
    summary: 'Ringed magnetic stabilizer wing',
    speedBonus: 3,
    handlingBonus: 3,
    armorBonus: 3,
  },
  {
    id: 'heavy',
    label: 'Armored Pylon',
    summary: 'Twin armor pods & reinforced spars',
    speedBonus: 1,
    handlingBonus: 1,
    armorBonus: 5,
  },
  {
    id: 'canard',
    label: 'Canard Foreplanes',
    summary: 'Forward control surfaces for razor-sharp pitch response',
    speedBonus: 4,
    handlingBonus: 4,
    armorBonus: 1,
  },
  {
    id: 'foldable_x',
    label: 'X-Foil Interceptor',
    summary: 'Articulated dual-position tactical folding wings',
    speedBonus: 3,
    handlingBonus: 4,
    armorBonus: 3,
  },
  {
    id: 'swept_back',
    label: 'Swept-Back Aerofoils',
    summary: 'High-speed directional stability',
    speedBonus: 4,
    handlingBonus: 3,
    armorBonus: 1,
  },
  {
    id: 'twin_boomer',
    label: 'Twin Boomer Pods',
    summary: 'Dual-nacelle atmospheric stabilizers',
    speedBonus: 2,
    handlingBonus: 4,
    armorBonus: 2,
  },
  {
    id: 'tri_fold',
    label: 'Tri-Fold Interceptor Wings',
    summary: 'Multi-stage folding tactical foils',
    speedBonus: 4,
    handlingBonus: 4,
    armorBonus: 2,
  },
  {
    id: 'orbital_strut',
    label: 'Orbital Strut Wings',
    summary: 'Reinforced space-dock spars',
    speedBonus: 3,
    handlingBonus: 3,
    armorBonus: 4,
  },
  {
    id: 'plasma_pylon',
    label: 'Plasma Pylon Wings',
    summary: 'Energized magnetic lift wings',
    speedBonus: 5,
    handlingBonus: 4,
    armorBonus: 2,
  },
  {
    id: 'vanguard_fin',
    label: 'Vanguard Stabilizer Fin',
    summary: 'High-speed dorsal & twin tip stabilizers',
    speedBonus: 3,
    handlingBonus: 5,
    armorBonus: 2,
  },
  {
    id: 'solar_sails',
    label: 'Solar Sail Foils',
    summary: 'Sweeping multi-strut golden photonic sails',
    speedBonus: 4,
    handlingBonus: 3,
    armorBonus: 2,
  },
  {
    id: 'scissor_wing',
    label: 'Scissor Strike Blades',
    summary: 'Staggered dual dihedral blades for crisp roll response',
    speedBonus: 4,
    handlingBonus: 5,
    armorBonus: 2,
  },
  {
    id: 'crescent_ring',
    label: 'Crescent Arc Wings',
    summary: 'Sculpted crescent sweep with plasma edge trim',
    speedBonus: 3,
    handlingBonus: 4,
    armorBonus: 3,
  },
  {
    id: 'quad_pylon',
    label: 'Quad Vector Pylons',
    summary: 'Four-pod outrigger stabilization spars',
    speedBonus: 2,
    handlingBonus: 3,
    armorBonus: 4,
  },
];

export const ENGINE_OPTIONS: Array<{
  id: EngineType;
  label: string;
  color: string;
  glow: string;
  speedBonus: number;
  scannerBonus: number;
}> = [
  {
    id: 'plasma_cyan',
    label: 'Plasma Cyan',
    color: '#22d3ee',
    glow: '#0891b2',
    speedBonus: 3,
    scannerBonus: 2,
  },
  {
    id: 'solar_amber',
    label: 'Solar Amber',
    color: '#fbbf24',
    glow: '#d97706',
    speedBonus: 4,
    scannerBonus: 1,
  },
  {
    id: 'void_violet',
    label: 'Void Violet',
    color: '#a78bfa',
    glow: '#7c3aed',
    speedBonus: 3,
    scannerBonus: 4,
  },
  {
    id: 'emerald_ion',
    label: 'Emerald Ion',
    color: '#34d399',
    glow: '#059669',
    speedBonus: 2,
    scannerBonus: 4,
  },
  {
    id: 'magma_red',
    label: 'Magma Red',
    color: '#ef4444',
    glow: '#b91c1c',
    speedBonus: 5,
    scannerBonus: 2,
  },
  {
    id: 'quantum_gold',
    label: 'Quantum Gold',
    color: '#f59e0b',
    glow: '#b45309',
    speedBonus: 4,
    scannerBonus: 4,
  },
  {
    id: 'ion_blue',
    label: 'Ion Cobalt',
    color: '#3b82f6',
    glow: '#1d4ed8',
    speedBonus: 4,
    scannerBonus: 3,
  },
  {
    id: 'fusion_amber',
    label: 'Fusion Orange',
    color: '#fb923c',
    glow: '#ea580c',
    speedBonus: 5,
    scannerBonus: 2,
  },
  {
    id: 'gamma_green',
    label: 'Gamma Lime',
    color: '#a3e635',
    glow: '#65a30d',
    speedBonus: 3,
    scannerBonus: 3,
  },
  {
    id: 'solar_flare',
    label: 'Solar Flare Crimson',
    color: '#fb7185',
    glow: '#e11d48',
    speedBonus: 5,
    scannerBonus: 1,
  },
  {
    id: 'abyssal_purple',
    label: 'Abyssal Magenta',
    color: '#e879f9',
    glow: '#a21caf',
    speedBonus: 3,
    scannerBonus: 5,
  },
  {
    id: 'nova_white',
    label: 'Nova White Core',
    color: '#f8fafc',
    glow: '#94a3b8',
    speedBonus: 5,
    scannerBonus: 4,
  },
  {
    id: 'hyper_teal',
    label: 'Hyperion Teal',
    color: '#14b8a6',
    glow: '#0f766e',
    speedBonus: 4,
    scannerBonus: 3,
  },
  {
    id: 'crimson_antimatter',
    label: 'Antimatter Crimson',
    color: '#f43f5e',
    glow: '#be123c',
    speedBonus: 5,
    scannerBonus: 2,
  },
  {
    id: 'celestial_gold',
    label: 'Celestial White-Gold',
    color: '#fef08a',
    glow: '#ca8a04',
    speedBonus: 4,
    scannerBonus: 4,
  },
  {
    id: 'cyber_indigo',
    label: 'Cyber Indigo',
    color: '#6366f1',
    glow: '#4338ca',
    speedBonus: 3,
    scannerBonus: 5,
  },
];

export const PAINT_OPTIONS: PaintPalette[] = [
  {
    id: 'bobs_cobalt',
    label: "Bob's Cobalt",
    primary: '#2563eb',
    secondary: '#e2e8f0',
    accent: '#f59e0b',
    metalness: 0.45,
    clearcoat: 0.72,
  },
  {
    id: 'crimson_vanguard',
    label: 'Crimson Vanguard',
    primary: '#dc2626',
    secondary: '#1e293b',
    accent: '#fbbf24',
    metalness: 0.5,
    clearcoat: 0.75,
  },
  {
    id: 'atlas_ivory',
    label: 'Atlas Ivory',
    primary: '#f1f5f9',
    secondary: '#334155',
    accent: '#ef4444',
    metalness: 0.35,
    clearcoat: 0.85,
  },
  {
    id: 'obsidian_teal',
    label: 'Obsidian Teal',
    primary: '#0f172a',
    secondary: '#0d9488',
    accent: '#38bdf8',
    metalness: 0.7,
    clearcoat: 0.8,
  },
  {
    id: 'solar_gold',
    label: 'Solar Gold',
    primary: '#d97706',
    secondary: '#fef3c7',
    accent: '#0284c7',
    metalness: 0.65,
    clearcoat: 0.78,
  },
  {
    id: 'horizon_slate',
    label: 'Horizon Slate',
    primary: '#475569',
    secondary: '#cbd5e1',
    accent: '#f97316',
    metalness: 0.55,
  },
  {
    id: 'emerald_king',
    label: 'Emerald King',
    primary: '#059669',
    secondary: '#ecfdf5',
    accent: '#34d399',
    metalness: 0.6,
    clearcoat: 0.82,
  },
  {
    id: 'amethyst_void',
    label: 'Amethyst Void',
    primary: '#7c3aed',
    secondary: '#2e1065',
    accent: '#f472b6',
    metalness: 0.55,
    clearcoat: 0.78,
  },
  {
    id: 'titanium_stealth',
    label: 'Titanium Stealth',
    primary: '#334155',
    secondary: '#0f172a',
    accent: '#38bdf8',
    metalness: 0.85,
    roughness: 0.24,
  },
  {
    id: 'sunset_ranger',
    label: 'Sunset Ranger',
    primary: '#ea580c',
    secondary: '#ffedd5',
    accent: '#eab308',
    metalness: 0.5,
    clearcoat: 0.72,
  },
  {
    id: 'solar_flare_paint',
    label: 'Solar Flare Red',
    primary: '#b91c1c',
    secondary: '#fca5a5',
    accent: '#fde047',
    metalness: 0.58,
    clearcoat: 0.8,
  },
  {
    id: 'nebula_violet',
    label: 'Nebula Violet',
    primary: '#6d28d9',
    secondary: '#ddd6fe',
    accent: '#22d3ee',
    metalness: 0.52,
    clearcoat: 0.75,
  },
  {
    id: 'arctic_camo',
    label: 'Arctic Frost',
    primary: '#e2e8f0',
    secondary: '#94a3b8',
    accent: '#0ea5e9',
    metalness: 0.3,
    clearcoat: 0.65,
  },
  {
    id: 'desert_storm',
    label: 'Desert Sandstorm',
    primary: '#b45309',
    secondary: '#fde68a',
    accent: '#1e293b',
    metalness: 0.38,
    roughness: 0.44,
  },
  {
    id: 'carbon_fiber',
    label: 'Carbon Stealth',
    primary: '#111827',
    secondary: '#374151',
    accent: '#ef4444',
    metalness: 0.78,
    roughness: 0.36,
  },
  {
    id: 'gold_plated',
    label: 'Imperial Gold',
    primary: '#eab308',
    secondary: '#1e293b',
    accent: '#fef08a',
    metalness: 0.9,
    roughness: 0.16,
    clearcoat: 0.9,
  },
  {
    id: 'neon_cyber',
    label: 'Neon Cyber',
    primary: '#0f172a',
    secondary: '#06b6d4',
    accent: '#ec4899',
    metalness: 0.72,
    clearcoat: 0.85,
  },
  {
    id: 'plasma_pink',
    label: 'Plasma Rose',
    primary: '#db2777',
    secondary: '#fbcfe8',
    accent: '#38bdf8',
    metalness: 0.48,
    clearcoat: 0.82,
  },
  {
    id: 'deep_space_blue',
    label: 'Deep Space Navy',
    primary: '#1e3a8a',
    secondary: '#93c5fd',
    accent: '#facc15',
    metalness: 0.62,
    clearcoat: 0.78,
  },
  {
    id: 'crimson_gold',
    label: 'Crimson & Gold',
    primary: '#991b1b',
    secondary: '#fef3c7',
    accent: '#f59e0b',
    metalness: 0.68,
    clearcoat: 0.85,
  },
  {
    id: 'jade_emperor',
    label: 'Jade Emperor',
    primary: '#047857',
    secondary: '#a7f3d0',
    accent: '#fbbf24',
    metalness: 0.56,
    clearcoat: 0.8,
  },
  {
    id: 'stellar_obsidian',
    label: 'Stellar Obsidian',
    primary: '#020617',
    secondary: '#475569',
    accent: '#a855f7',
    metalness: 0.82,
    clearcoat: 0.88,
  },
  {
    id: 'chrome_mirror',
    label: 'Mirror Titanium',
    primary: '#e2e8f0',
    secondary: '#475569',
    accent: '#38bdf8',
    metalness: 0.94,
    roughness: 0.12,
    clearcoat: 1.0,
  },
  {
    id: 'matte_charcoal',
    label: 'Matte Shadow & Gold',
    primary: '#18181b',
    secondary: '#27272a',
    accent: '#f59e0b',
    metalness: 0.42,
    roughness: 0.52,
    clearcoat: 0.15,
  },
  {
    id: 'aurora_borealis',
    label: 'Aurora Iridescent',
    primary: '#0f766e',
    secondary: '#312e81',
    accent: '#5eead4',
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 0.95,
  },
  {
    id: 'royal_cobalt',
    label: 'Royal Sapphire & Pearl',
    primary: '#1d4ed8',
    secondary: '#f8fafc',
    accent: '#fbbf24',
    metalness: 0.58,
    clearcoat: 0.9,
  },
  {
    id: 'volcanic_ash',
    label: 'Volcanic Ember',
    primary: '#292524',
    secondary: '#7c2d12',
    accent: '#fb923c',
    metalness: 0.62,
    roughness: 0.34,
  },
  {
    id: 'cyber_lime',
    label: 'Cybernetic Lime',
    primary: '#1e293b',
    secondary: '#84cc16',
    accent: '#22d3ee',
    metalness: 0.66,
    clearcoat: 0.84,
  },
  {
    id: 'copper_patina',
    label: 'Forge Copper & Brass',
    primary: '#b45309',
    secondary: '#134e4a',
    accent: '#fcd34d',
    metalness: 0.82,
    roughness: 0.24,
    clearcoat: 0.72,
  },
  {
    id: 'starlight_pearl',
    label: 'Starlight Pearl',
    primary: '#f8fafc',
    secondary: '#cbd5e1',
    accent: '#a855f7',
    metalness: 0.45,
    roughness: 0.18,
    clearcoat: 1.0,
  },
  {
    id: 'blood_eclipse',
    label: 'Blood Eclipse',
    primary: '#450a0a',
    secondary: '#18181b',
    accent: '#f43f5e',
    metalness: 0.74,
    clearcoat: 0.86,
  },
  {
    id: 'ice_glacier',
    label: 'Glacier Mint',
    primary: '#bae6fd',
    secondary: '#0369a1',
    accent: '#67e8f9',
    metalness: 0.52,
    roughness: 0.2,
    clearcoat: 0.92,
  },
];

export const CANOPY_OPTIONS: Array<{ id: CanopyTint; label: string; color: string }> = [
  { id: 'sapphire', label: 'Sapphire Glass', color: '#0284c7' },
  { id: 'amber', label: 'Amber Tint', color: '#f59e0b' },
  { id: 'emerald', label: 'Emerald Quartz', color: '#059669' },
  { id: 'obsidian', label: 'Obsidian Black', color: '#0f172a' },
  { id: 'crimson', label: 'Ruby Visor', color: '#e11d48' },
  { id: 'amethyst', label: 'Amethyst Prism', color: '#9333ea' },
  { id: 'frost', label: 'Cryo Frost', color: '#bae6fd' },
  { id: 'solar_gold', label: 'Mirrored Gold', color: '#fde047' },
  { id: 'iridescent', label: 'Iridescent Prism', color: '#38bdf8' },
  { id: 'obsidian_gold', label: 'Blackened Gold', color: '#d97706' },
  { id: 'ruby_laser', label: 'Crimson Hologlass', color: '#f43f5e' },
  { id: 'plasma_cyan', label: 'Plasma Crystal', color: '#2dd4bf' },
];

export const NOSE_ART_OPTIONS: Array<{ id: NoseArt; label: string }> = [
  { id: 'chevron', label: 'Vanguard Chevron' },
  { id: 'stripe', label: 'Racing Stripe' },
  { id: 'star', label: 'Explorer Star' },
  { id: 'twin_fang', label: 'Twin Fang Blades' },
  { id: 'atlas_crest', label: 'Atlas Diamond Crest' },
  { id: 'nova_ring', label: 'Nova Halo Ring' },
  { id: 'viper_stripes', label: 'Viper Dual Stripes' },
  { id: 'shark_teeth', label: 'Apex Fang Stripes' },
  { id: 'phoenix_wings', label: 'Phoenix Crest Wings' },
  { id: 'solar_compass', label: 'Galactic Astrolabe' },
  { id: 'cyber_grid', label: 'Neon Circuit Inlay' },
  { id: 'none', label: 'Clean Hull' },
];

export const ATTACHMENT_OPTIONS: Array<{
  id: AttachmentType;
  label: string;
  summary: string;
  speedBonus: number;
  handlingBonus: number;
  armorBonus: number;
  scannerBonus: number;
}> = [
  {
    id: 'none',
    label: 'Clean Airframe',
    summary: 'Sleek aerodynamic profile with zero external hardpoints',
    speedBonus: 1,
    handlingBonus: 1,
    armorBonus: 0,
    scannerBonus: 0,
  },
  {
    id: 'twin_blasters',
    label: 'Twin Laser Blasters',
    summary: 'Dual underwing plasma cannons with cooling jackets',
    speedBonus: 0,
    handlingBonus: 0,
    armorBonus: 1,
    scannerBonus: 0,
  },
  {
    id: 'radar_dish',
    label: 'Deep-Space Radar Dish',
    summary: 'Dorsal gimballed sensor dish & telemetry mast',
    speedBonus: 0,
    handlingBonus: 0,
    armorBonus: 0,
    scannerBonus: 2,
  },
  {
    id: 'cargo_pods',
    label: 'Armored Cargo Pods',
    summary: 'Ribbed flank expedition pods with hazard trim',
    speedBonus: 0,
    handlingBonus: 0,
    armorBonus: 2,
    scannerBonus: 0,
  },
  {
    id: 'energy_ring',
    label: 'Graviton Halo Ring',
    summary: 'Glowing orbital ring mounted aft around the engines',
    speedBonus: 1,
    handlingBonus: 1,
    armorBonus: 0,
    scannerBonus: 1,
  },
  {
    id: 'missile_racks',
    label: 'Micro-Missile Pods',
    summary: 'Faceted quad-cell tactical pylons under the wings',
    speedBonus: 0,
    handlingBonus: 0,
    armorBonus: 1,
    scannerBonus: 1,
  },
  {
    id: 'solar_fins',
    label: 'Solar Collector Fins',
    summary: 'Angled gold-celled photonic radiator panels',
    speedBonus: 1,
    handlingBonus: 0,
    armorBonus: 0,
    scannerBonus: 1,
  },
  {
    id: 'boost_tanks',
    label: 'External Drop Tanks',
    summary: 'Conformal auxiliary deuterium fuel pods',
    speedBonus: 1,
    handlingBonus: 0,
    armorBonus: 1,
    scannerBonus: 0,
  },
];

export const DEFAULT_SHIP_CONFIG: ShipCustomization = {
  shipName: 'Radiant Bob MK-IV',
  hull: 'dart',
  wings: 'delta',
  engine: 'plasma_cyan',
  paint: 'bobs_cobalt',
  twinFins: true,
  canopyTint: 'sapphire',
  noseArt: 'chevron',
  attachment: 'none',
};

export function computeShipStats(config: ShipCustomization): ShipStats {
  const hull = HULL_OPTIONS.find((h) => h.id === config.hull) ?? HULL_OPTIONS[0];
  const wings = WING_OPTIONS.find((w) => w.id === config.wings) ?? WING_OPTIONS[0];
  const engine = ENGINE_OPTIONS.find((e) => e.id === config.engine) ?? ENGINE_OPTIONS[0];
  const attachment =
    ATTACHMENT_OPTIONS.find((a) => a.id === config.attachment) ?? ATTACHMENT_OPTIONS[0];

  const speed = Math.min(
    100,
    Math.max(20, 66 + hull.speedBonus + wings.speedBonus + engine.speedBonus + attachment.speedBonus),
  );
  const handling = Math.min(
    100,
    66 +
      hull.handlingBonus +
      wings.handlingBonus +
      attachment.handlingBonus +
      (config.twinFins ? 2 : 0),
  );
  const armor = Math.min(
    100,
    64 + hull.armorBonus + wings.armorBonus + attachment.armorBonus,
  );
  const scanner = Math.min(
    100,
    66 + hull.scannerBonus + engine.scannerBonus + attachment.scannerBonus,
  );

  return {
    speed,
    handling,
    armor,
    scanner,
    maxSpeedUnits: 54 + (speed - 70) * 0.45,
    boostMultiplier: 1.88 + (speed - 70) * 0.004,
    turnRate: 2.15 + (handling - 70) * 0.015,
    maxHullHp: Math.round(75 + armor * 0.5),
    scanRadius: Math.round(180 + (scanner - 65) * 1.8),
  };
}

export function getPaintPalette(paintId: PaintSchemeId): PaintPalette {
  return PAINT_OPTIONS.find((p) => p.id === paintId) ?? PAINT_OPTIONS[0];
}

export function getEngineSpec(engineId: EngineType) {
  return ENGINE_OPTIONS.find((e) => e.id === engineId) ?? ENGINE_OPTIONS[0];
}

const STORAGE_KEY = 'bobs_galaxy_ship_v1';

export function loadSavedShipConfig(): ShipCustomization {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_SHIP_CONFIG;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SHIP_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ShipCustomization>;
    return {
      shipName:
        typeof parsed.shipName === 'string' && parsed.shipName.trim().length > 0
          ? parsed.shipName.slice(0, 28)
          : DEFAULT_SHIP_CONFIG.shipName,
      hull: HULL_OPTIONS.some((h) => h.id === parsed.hull)
        ? (parsed.hull as HullType)
        : DEFAULT_SHIP_CONFIG.hull,
      wings: WING_OPTIONS.some((w) => w.id === parsed.wings)
        ? (parsed.wings as WingType)
        : DEFAULT_SHIP_CONFIG.wings,
      engine: ENGINE_OPTIONS.some((e) => e.id === parsed.engine)
        ? (parsed.engine as EngineType)
        : DEFAULT_SHIP_CONFIG.engine,
      paint: PAINT_OPTIONS.some((p) => p.id === parsed.paint)
        ? (parsed.paint as PaintSchemeId)
        : DEFAULT_SHIP_CONFIG.paint,
      twinFins:
        typeof parsed.twinFins === 'boolean' ? parsed.twinFins : DEFAULT_SHIP_CONFIG.twinFins,
      canopyTint: CANOPY_OPTIONS.some((c) => c.id === parsed.canopyTint)
        ? (parsed.canopyTint as CanopyTint)
        : DEFAULT_SHIP_CONFIG.canopyTint,
      noseArt: NOSE_ART_OPTIONS.some((n) => n.id === parsed.noseArt)
        ? (parsed.noseArt as NoseArt)
        : DEFAULT_SHIP_CONFIG.noseArt,
      attachment: ATTACHMENT_OPTIONS.some((a) => a.id === parsed.attachment)
        ? (parsed.attachment as AttachmentType)
        : DEFAULT_SHIP_CONFIG.attachment,
    };
  } catch {
    return DEFAULT_SHIP_CONFIG;
  }
}

export function saveShipConfig(config: ShipCustomization): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage quota errors
  }
}
