import { ResourceStock } from './building';

export type CraftItemCategory = 'supply' | 'gear';

export type CraftItemId =
  | 'ship_fuel'
  | 'trail_rations'
  | 'med_gel'
  | 'hull_patch'
  | 'power_cell'
  | 'taming_treat'
  | 'quantum_cell'
  | 'titanium_pickaxe'
  | 'quantum_pickaxe'
  | 'deep_rebreather'
  | 'exo_armor'
  | 'thruster_overdrive'
  | 'oxygen_tank_pack'
  | 'reinforced_hull_core'
  | 'fusion_battery'
  | 'plasma_grenade'
  | 'salvage_laser_mod'
  | 'jetpack_mk2'
  | 'mining_drone_unit'
  | 'portable_beacon'
  | 'bio_stimulant'
  | 'alloy_plating'
  | 'quantum_stabilizer'
  | 'radar_amplifier'
  | 'plasma_torch'
  | 'cryo_coolant'
  | 'heavy_ammo_crate'
  | 'solar_lantern'
  | 'repair_nanites'
  | 'gravity_boots'
  | 'orbital_beacon_core'
  | 'zenith_core'
  | 'emergency_o2_canister'
  | 'mega_ration_pack'
  | 'hyper_fuel_canister'
  | 'super_hull_alloy'
  | 'deep_core_charge'
  | 'companion_treat_feast'
  | 'quantum_capacitor_charge'
  | 'chrono_pickaxe_mod'
  | 'nanite_suit_weave'
  | 'thermal_suit_lining'
  | 'ion_thruster_coil'
  | 'quantum_magnet_array'
  | 'exo_swim_fins'
  | 'astro_nav_computer'
  | 'timber_bio_fuel'
  | 'campfire_rations'
  | 'timber_survival_kit';

export interface CraftRecipe {
  id: CraftItemId;
  name: string;
  category: CraftItemCategory;
  shortDesc: string;
  cost: ResourceStock;
  accentColor: string;
  oneTimeUpgrade: boolean;
}

export const CRAFT_RECIPES: Record<CraftItemId, CraftRecipe> = {
  ship_fuel: {
    id: 'ship_fuel',
    name: 'Ship Fuel Cell (+2 L)',
    category: 'supply',
    shortDesc: 'Refines 5 Ferrite into +2 Liters of starship fuel (max 10 L tank).',
    cost: { ferrite: 5, tritium: 0, quantum: 0 },
    accentColor: '#f59e0b',
    oneTimeUpgrade: false,
  },
  trail_rations: {
    id: 'trail_rations',
    name: 'Trail Rations (×2)',
    category: 'supply',
    shortDesc: 'Craft +2 Food Rations for eating or taming passive fauna.',
    cost: { ferrite: 3, tritium: 1, quantum: 0 },
    accentColor: '#34d399',
    oneTimeUpgrade: false,
  },
  med_gel: {
    id: 'med_gel',
    name: 'Nano Med-Gel',
    category: 'supply',
    shortDesc: 'Immediately restores +45 Suit HP and +40% Oxygen.',
    cost: { ferrite: 4, tritium: 1, quantum: 1 },
    accentColor: '#fb7185',
    oneTimeUpgrade: false,
  },
  hull_patch: {
    id: 'hull_patch',
    name: 'Hull & Engine Kit',
    category: 'supply',
    shortDesc: 'Repairs +45 Ship Hull HP and +40% Engine Integrity.',
    cost: { ferrite: 5, tritium: 3, quantum: 0 },
    accentColor: '#38bdf8',
    oneTimeUpgrade: false,
  },
  power_cell: {
    id: 'power_cell',
    name: 'Boost Capacitor Cell',
    category: 'supply',
    shortDesc: 'Overcharges Starship Boost capacitors & Suit Oxygen back to 100%.',
    cost: { ferrite: 2, tritium: 3, quantum: 1 },
    accentColor: '#facc15',
    oneTimeUpgrade: false,
  },
  taming_treat: {
    id: 'taming_treat',
    name: 'Golden Beast Treat',
    category: 'supply',
    shortDesc: 'Yields +3 Food Rations & +120 Units for rapid animal taming.',
    cost: { ferrite: 4, tritium: 2, quantum: 1 },
    accentColor: '#f59e0b',
    oneTimeUpgrade: false,
  },
  quantum_cell: {
    id: 'quantum_cell',
    name: 'Quantum Core (×2)',
    category: 'supply',
    shortDesc: 'Synthesizes +2 Quantum shards from refined Ferrite & Tritium.',
    cost: { ferrite: 8, tritium: 5, quantum: 0 },
    accentColor: '#c084fc',
    oneTimeUpgrade: false,
  },
  titanium_pickaxe: {
    id: 'titanium_pickaxe',
    name: 'Titanium Pickaxe',
    category: 'gear',
    shortDesc: 'Mk II Pickaxe: +65% swing mining power and +1 ore per vein.',
    cost: { ferrite: 8, tritium: 4, quantum: 0, copper: 2 },
    accentColor: '#facc15',
    oneTimeUpgrade: true,
  },
  quantum_pickaxe: {
    id: 'quantum_pickaxe',
    name: 'Quantum Pickaxe',
    category: 'gear',
    shortDesc: 'Mk III Pickaxe: 2.3× mining speed and +2 extra ore shards per vein.',
    cost: { ferrite: 12, tritium: 6, quantum: 3, gold: 2 },
    accentColor: '#c084fc',
    oneTimeUpgrade: true,
  },
  deep_rebreather: {
    id: 'deep_rebreather',
    name: 'Abyssal Rebreather',
    category: 'gear',
    shortDesc: 'Cuts underwater oxygen drain by 60% & boosts swim agility.',
    cost: { ferrite: 6, tritium: 5, quantum: 2 },
    accentColor: '#22d3ee',
    oneTimeUpgrade: true,
  },
  exo_armor: {
    id: 'exo_armor',
    name: 'Thermo-Weave Suit',
    category: 'gear',
    shortDesc: 'Raises Max Suit HP to 140 & cuts exploration hunger drain by 35%.',
    cost: { ferrite: 10, tritium: 4, quantum: 2, copper: 2 },
    accentColor: '#34d399',
    oneTimeUpgrade: true,
  },
  thruster_overdrive: {
    id: 'thruster_overdrive',
    name: 'Hyper-Thruster Core',
    category: 'gear',
    shortDesc: 'Increases starship top speed by +22% & speeds boost recharge.',
    cost: { ferrite: 10, tritium: 8, quantum: 3, gold: 1 },
    accentColor: '#f97316',
    oneTimeUpgrade: true,
  },
  oxygen_tank_pack: {
    id: 'oxygen_tank_pack',
    name: 'Oxygen Tank Pack',
    category: 'gear',
    shortDesc: 'Upgrades suit life support to hold +50% extra oxygen.',
    cost: { ferrite: 6, tritium: 2, quantum: 1 },
    accentColor: '#38bdf8',
    oneTimeUpgrade: true,
  },
  reinforced_hull_core: {
    id: 'reinforced_hull_core',
    name: 'Reinforced Hull Core',
    category: 'gear',
    shortDesc: 'Permanently increases starship maximum hull health by +30 HP.',
    cost: { ferrite: 10, tritium: 6, quantum: 2, copper: 2 },
    accentColor: '#38bdf8',
    oneTimeUpgrade: true,
  },
  fusion_battery: {
    id: 'fusion_battery',
    name: 'Fusion Energy Cell',
    category: 'supply',
    shortDesc: 'Restores +60% starship boost energy and suit stamina.',
    cost: { ferrite: 4, tritium: 3, quantum: 1 },
    accentColor: '#facc15',
    oneTimeUpgrade: false,
  },
  plasma_grenade: {
    id: 'plasma_grenade',
    name: 'Seismic Plasma Charge',
    category: 'supply',
    shortDesc: 'Explosive mining charge yielding immediate ore crystals.',
    cost: { ferrite: 8, tritium: 5, quantum: 2 },
    accentColor: '#ef4444',
    oneTimeUpgrade: false,
  },
  salvage_laser_mod: {
    id: 'salvage_laser_mod',
    name: 'Salvage Laser Lens',
    category: 'gear',
    shortDesc: 'Enhances mining yield from space asteroids and deposits.',
    cost: { ferrite: 9, tritium: 4, quantum: 2 },
    accentColor: '#f97316',
    oneTimeUpgrade: true,
  },
  jetpack_mk2: {
    id: 'jetpack_mk2',
    name: 'Jump Boots MK-II',
    category: 'gear',
    shortDesc: 'Extends jetpack flight duration before overheating.',
    cost: { ferrite: 12, tritium: 6, quantum: 3 },
    accentColor: '#22d3ee',
    oneTimeUpgrade: true,
  },
  mining_drone_unit: {
    id: 'mining_drone_unit',
    name: 'Auto-Mining Drone',
    category: 'supply',
    shortDesc: 'Deploys an autonomous drone collecting surface ores.',
    cost: { ferrite: 15, tritium: 8, quantum: 4 },
    accentColor: '#34d399',
    oneTimeUpgrade: false,
  },
  portable_beacon: {
    id: 'portable_beacon',
    name: 'Field Waypoint Beacon',
    category: 'supply',
    shortDesc: 'Deploys a visible navigational marker on planetary terrain.',
    cost: { ferrite: 5, tritium: 2, quantum: 1 },
    accentColor: '#22d3ee',
    oneTimeUpgrade: false,
  },
  bio_stimulant: {
    id: 'bio_stimulant',
    name: 'Vitality Stimulant',
    category: 'gear',
    shortDesc: 'Permanently increases Explorer Suit Max HP to 150.',
    cost: { ferrite: 14, tritium: 6, quantum: 3 },
    accentColor: '#fb7185',
    oneTimeUpgrade: true,
  },
  alloy_plating: {
    id: 'alloy_plating',
    name: 'Hardened Titanium Plates',
    category: 'gear',
    shortDesc: 'Reinforces starship hull against high-speed crash impacts.',
    cost: { ferrite: 16, tritium: 8, quantum: 3 },
    accentColor: '#94a3b8',
    oneTimeUpgrade: true,
  },
  quantum_stabilizer: {
    id: 'quantum_stabilizer',
    name: 'Graviton Stabilizer',
    category: 'gear',
    shortDesc: 'Smooths out planetary jump physics and fall velocities.',
    cost: { ferrite: 10, tritium: 5, quantum: 4 },
    accentColor: '#c084fc',
    oneTimeUpgrade: true,
  },
  radar_amplifier: {
    id: 'radar_amplifier',
    name: 'Deep Space Scanner Boost',
    category: 'gear',
    shortDesc: 'Extends radar pulse scan radius and fauna detection range.',
    cost: { ferrite: 8, tritium: 4, quantum: 2 },
    accentColor: '#60a5fa',
    oneTimeUpgrade: true,
  },
  plasma_torch: {
    id: 'plasma_torch',
    name: 'Industrial Cutting Torch',
    category: 'gear',
    shortDesc: 'Speeds up outpost dismantling and salvage operations.',
    cost: { ferrite: 7, tritium: 3, quantum: 1 },
    accentColor: '#fbbf24',
    oneTimeUpgrade: true,
  },
  cryo_coolant: {
    id: 'cryo_coolant',
    name: 'Thermal Cryo-Coolant',
    category: 'supply',
    shortDesc: 'Instantly resets jetpack overheat cooldown.',
    cost: { ferrite: 5, tritium: 4, quantum: 1 },
    accentColor: '#38bdf8',
    oneTimeUpgrade: false,
  },
  heavy_ammo_crate: {
    id: 'heavy_ammo_crate',
    name: 'High-Caliber Munitions',
    category: 'supply',
    shortDesc: 'Supplies defense turrets with enhanced kinetic rounds.',
    cost: { ferrite: 10, tritium: 5, quantum: 2 },
    accentColor: '#dc2626',
    oneTimeUpgrade: false,
  },
  solar_lantern: {
    id: 'solar_lantern',
    name: 'Portable Field Lantern',
    category: 'supply',
    shortDesc: 'Illuminates dark caves and planetary night cycles.',
    cost: { ferrite: 4, tritium: 2, quantum: 0 },
    accentColor: '#facc15',
    oneTimeUpgrade: true,
  },
  repair_nanites: {
    id: 'repair_nanites',
    name: 'Nanite Swarm Pack',
    category: 'supply',
    shortDesc: 'Instantly restores +80 Ship Hull HP and repairs engines.',
    cost: { ferrite: 12, tritium: 8, quantum: 3 },
    accentColor: '#34d399',
    oneTimeUpgrade: false,
  },
  gravity_boots: {
    id: 'gravity_boots',
    name: 'Magnetic Gravity Boots',
    category: 'gear',
    shortDesc: 'Improves traction and jump control on sloped terrain.',
    cost: { ferrite: 9, tritium: 4, quantum: 2 },
    accentColor: '#a855f7',
    oneTimeUpgrade: true,
  },
  orbital_beacon_core: {
    id: 'orbital_beacon_core',
    name: 'Orbital Transceiver Core',
    category: 'gear',
    shortDesc: 'Enables long-range deep space warp telemetry scanning.',
    cost: { ferrite: 20, tritium: 12, quantum: 6, gold: 3 },
    accentColor: '#818cf8',
    oneTimeUpgrade: true,
  },
  zenith_core: {
    id: 'zenith_core',
    name: 'Zenith Singularity Core',
    category: 'gear',
    shortDesc: 'Ultimate exploration drive granting infinite boost & max speed.',
    cost: { ferrite: 30, tritium: 20, quantum: 12, uranium: 3 },
    accentColor: '#f472b6',
    oneTimeUpgrade: true,
  },
  emergency_o2_canister: {
    id: 'emergency_o2_canister',
    name: 'Emergency O2 Canister',
    category: 'supply',
    shortDesc: 'Immediately refills Suit Oxygen to 100% & heals +20 Suit HP.',
    cost: { ferrite: 3, tritium: 2, quantum: 0 },
    accentColor: '#22d3ee',
    oneTimeUpgrade: false,
  },
  mega_ration_pack: {
    id: 'mega_ration_pack',
    name: 'Expedition Ration Crate (×5)',
    category: 'supply',
    shortDesc: 'Packs +5 Food Rations and restores Hunger to 100%.',
    cost: { ferrite: 6, tritium: 2, quantum: 1 },
    accentColor: '#4ade80',
    oneTimeUpgrade: false,
  },
  hyper_fuel_canister: {
    id: 'hyper_fuel_canister',
    name: 'Hyper-Fuel Drum (+5 L)',
    category: 'supply',
    shortDesc: 'High-density deuterium blend filling +5 L Starship Fuel.',
    cost: { ferrite: 9, tritium: 3, quantum: 0 },
    accentColor: '#f59e0b',
    oneTimeUpgrade: false,
  },
  super_hull_alloy: {
    id: 'super_hull_alloy',
    name: 'Composite Hull Weld Kit',
    category: 'supply',
    shortDesc: 'Emergency armor weld restoring Ship Hull & Engines to 100%.',
    cost: { ferrite: 14, tritium: 7, quantum: 2 },
    accentColor: '#38bdf8',
    oneTimeUpgrade: false,
  },
  deep_core_charge: {
    id: 'deep_core_charge',
    name: 'Deep-Core Bore Charge',
    category: 'supply',
    shortDesc: 'Cracks deep crust seams for +12 Ferrite, +6 Copper, +3 Gold, +2 Uranium.',
    cost: { ferrite: 10, tritium: 6, quantum: 2 },
    accentColor: '#ea580c',
    oneTimeUpgrade: false,
  },
  companion_treat_feast: {
    id: 'companion_treat_feast',
    name: 'Xenopet Feast Bundle',
    category: 'supply',
    shortDesc: 'Yields +6 Food Rations and +250 Units for befriending wildlife.',
    cost: { ferrite: 6, tritium: 3, quantum: 2 },
    accentColor: '#f472b6',
    oneTimeUpgrade: false,
  },
  quantum_capacitor_charge: {
    id: 'quantum_capacitor_charge',
    name: 'Quantum Flux Surge',
    category: 'supply',
    shortDesc: 'Full tactical reset: 100% Boost, Oxygen, Jetpack & +3 Quantum.',
    cost: { ferrite: 10, tritium: 8, quantum: 0 },
    accentColor: '#c084fc',
    oneTimeUpgrade: false,
  },
  chrono_pickaxe_mod: {
    id: 'chrono_pickaxe_mod',
    name: 'Chrono-Edge Pickaxe Core',
    category: 'gear',
    shortDesc: 'Supercharges Pickaxe swings (+35% damage & +1 extra ore shard).',
    cost: { ferrite: 11, tritium: 5, quantum: 2, copper: 2 },
    accentColor: '#facc15',
    oneTimeUpgrade: true,
  },
  nanite_suit_weave: {
    id: 'nanite_suit_weave',
    name: 'Self-Weaving Suit Lining',
    category: 'gear',
    shortDesc: 'Raises Suit Max HP to 165 with continuous passive HP regeneration.',
    cost: { ferrite: 15, tritium: 7, quantum: 4, gold: 1 },
    accentColor: '#34d399',
    oneTimeUpgrade: true,
  },
  thermal_suit_lining: {
    id: 'thermal_suit_lining',
    name: 'Anti-Corrosive Suit Lining',
    category: 'gear',
    shortDesc: 'Seals exosuit seams to reduce Acid Rain corrosion damage by 55%.',
    cost: { ferrite: 10, tritium: 5, quantum: 2 },
    accentColor: '#a3e635',
    oneTimeUpgrade: true,
  },
  ion_thruster_coil: {
    id: 'ion_thruster_coil',
    name: 'Ion Vector Thruster Coil',
    category: 'gear',
    shortDesc: 'Boosts Starship turn agility by +22% and top cruise speed by +14%.',
    cost: { ferrite: 12, tritium: 7, quantum: 3 },
    accentColor: '#38bdf8',
    oneTimeUpgrade: true,
  },
  quantum_magnet_array: {
    id: 'quantum_magnet_array',
    name: 'Quantum Salvage Collector',
    category: 'gear',
    shortDesc: 'Increases Unit bounties from scans, hunts & mining by +25%.',
    cost: { ferrite: 11, tritium: 5, quantum: 3, gold: 1 },
    accentColor: '#e879f9',
    oneTimeUpgrade: true,
  },
  exo_swim_fins: {
    id: 'exo_swim_fins',
    name: 'Hydro-Jet Swim Fins',
    category: 'gear',
    shortDesc: 'Boosts aquatic swim speed by +45% and slows Oxygen loss in oceans.',
    cost: { ferrite: 7, tritium: 4, quantum: 1 },
    accentColor: '#06b6d4',
    oneTimeUpgrade: true,
  },
  astro_nav_computer: {
    id: 'astro_nav_computer',
    name: 'Astro-Survey Nav Computer',
    category: 'gear',
    shortDesc: 'Extends Pulse Scan range by +30% and doubles landmark scan Units.',
    cost: { ferrite: 12, tritium: 5, quantum: 3 },
    accentColor: '#818cf8',
    oneTimeUpgrade: true,
  },
  timber_bio_fuel: {
    id: 'timber_bio_fuel',
    name: 'Timber Bio-Fuel (+2 L)',
    category: 'supply',
    shortDesc: 'Distills chopped Alien Wood into +2 Liters of starship bio-fuel.',
    cost: { ferrite: 0, tritium: 0, quantum: 0, wood: 4 },
    accentColor: '#d97706',
    oneTimeUpgrade: false,
  },
  campfire_rations: {
    id: 'campfire_rations',
    name: 'Campfire Smoked Rations (×2)',
    category: 'supply',
    shortDesc: 'Roasts rations over alien timber for +2 Food Rations and +20 Suit HP.',
    cost: { ferrite: 0, tritium: 0, quantum: 0, wood: 3 },
    accentColor: '#34d399',
    oneTimeUpgrade: false,
  },
  timber_survival_kit: {
    id: 'timber_survival_kit',
    name: 'Timber Field Survival Pack',
    category: 'supply',
    shortDesc: 'Crafts organic splints & filters for +45 Suit HP, +40% Hunger & +100% Oxygen.',
    cost: { ferrite: 2, tritium: 0, quantum: 0, wood: 6 },
    accentColor: '#f59e0b',
    oneTimeUpgrade: false,
  },
};

export const CRAFT_RECIPE_LIST: CraftRecipe[] = Object.values(CRAFT_RECIPES);

export function canCraftItem(
  stock: ResourceStock,
  id: CraftItemId,
  ownedUpgrades: ReadonlySet<CraftItemId> | readonly CraftItemId[],
): boolean {
  const recipe = CRAFT_RECIPES[id];
  const hasUpgrade = Array.isArray(ownedUpgrades)
    ? ownedUpgrades.includes(id)
    : (ownedUpgrades as ReadonlySet<CraftItemId>).has(id);
  if (recipe.oneTimeUpgrade && hasUpgrade) {
    return false;
  }
  return (
    stock.ferrite >= recipe.cost.ferrite &&
    stock.tritium >= recipe.cost.tritium &&
    stock.quantum >= recipe.cost.quantum &&
    (stock.copper ?? 0) >= (recipe.cost.copper ?? 0) &&
    (stock.gold ?? 0) >= (recipe.cost.gold ?? 0) &&
    (stock.uranium ?? 0) >= (recipe.cost.uranium ?? 0) &&
    (stock.wood ?? 0) >= (recipe.cost.wood ?? 0)
  );
}

export function applyCraftCost(stock: ResourceStock, id: CraftItemId): ResourceStock {
  const cost = CRAFT_RECIPES[id].cost;
  return {
    ferrite: Math.max(0, stock.ferrite - cost.ferrite),
    tritium: Math.max(0, stock.tritium - cost.tritium),
    quantum: Math.max(0, stock.quantum - cost.quantum),
    copper: Math.max(0, (stock.copper ?? 0) - (cost.copper ?? 0)),
    gold: Math.max(0, (stock.gold ?? 0) - (cost.gold ?? 0)),
    uranium: Math.max(0, (stock.uranium ?? 0) - (cost.uranium ?? 0)),
    wood: Math.max(0, (stock.wood ?? 0) - (cost.wood ?? 0)),
  };
}

export function getPickaxeTierStats(
  ownedUpgrades: ReadonlySet<CraftItemId> | readonly CraftItemId[],
): { tier: 1 | 2 | 3; name: string; damagePerSwing: number; bonusOre: number; headColor: string } {
  const has = (id: CraftItemId) =>
    Array.isArray(ownedUpgrades)
      ? ownedUpgrades.includes(id)
      : (ownedUpgrades as ReadonlySet<CraftItemId>).has(id);

  if (has('quantum_pickaxe')) {
    return {
      tier: 3,
      name: 'Quantum Pickaxe',
      damagePerSwing: 78,
      bonusOre: 2,
      headColor: '#c084fc',
    };
  }
  if (has('titanium_pickaxe')) {
    return {
      tier: 2,
      name: 'Titanium Pickaxe',
      damagePerSwing: 55,
      bonusOre: 1,
      headColor: '#facc15',
    };
  }
  return {
    tier: 1,
    name: 'Alloy Pickaxe',
    damagePerSwing: 34,
    bonusOre: 0,
    headColor: '#38bdf8',
  };
}
