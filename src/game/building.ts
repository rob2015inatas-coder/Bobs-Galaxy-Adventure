export type StructureType =
  | 'hab_pod'
  | 'bio_hab_pod'
  | 'command_hab_pod'
  | 'science_hab_pod'
  | 'panoramic_hab_pod'
  | 'cryo_hab_pod'
  | 'solar_array'
  | 'beacon_tower'
  | 'extractor'
  | 'bio_planter'
  | 'med_station'
  | 'defense_turret'
  | 'refinery_forge'
  | 'protection_dome'
  | 'capacitor_pylon'
  | 'radar_dish'
  | 'teleporter_pad'
  | 'quantum_drill'
  | 'oxygen_condenser'
  | 'ammo_cache'
  | 'landing_pad_beacon'
  | 'research_terminal'
  | 'plasma_generator'
  | 'alloy_foundry'
  | 'gravity_stabilizer'
  | 'thermal_radiator'
  | 'cooling_tower'
  | 'flora_greenhouse'
  | 'heavy_turret'
  | 'repair_drone_bay'
  | 'observatory_dome'
  | 'cargo_silo'
  | 'atmosphere_scrubber'
  | 'holographic_monument'
  | 'fusion_reactor'
  | 'quantum_synthesizer'
  | 'plasma_turret'
  | 'kinetic_barrier_wall'
  | 'resource_silo'
  | 'atmospheric_scrubber_mk2'
  | 'drone_repair_bay'
  | 'teleportation_hub'
  | 'graviton_stabilizer'
  | 'hydroponic_bay'
  | 'mining_derrick'
  | 'alloy_smelter'
  | 'cryo_cooler'
  | 'radar_array_station'
  | 'heavy_capacitor_pylon'
  | 'observation_spire'
  | 'cargo_warehouse'
  | 'plasma_generator_mk2'
  | 'research_laboratory'
  | 'holographic_beacon_monument'
  | 'geothermal_tap'
  | 'mineral_refinery_mk2'
  | 'stellar_observatory'
  | 'ion_defense_pylon'
  | 'botanical_nursery'
  | 'comms_relay_tower'
  | 'docking_gantry'
  | 'nanite_workshop'
  | 'ore_crusher'
  | 'seismic_thumper'
  | 'storm_arrester'
  | 'field_armory'
  | 'bio_reactor'
  | 'quantum_beacon'
  | 'cargo_depot'
  | 'solar_concentrator'
  | 'water_purifier'
  | 'xenobiology_lab'
  | 'orbital_uplink_dish'
  | 'automated_smeltery'
  | 'planet_teleporter'
  | 'timber_watchtower';

export const HAB_POD_TYPES: readonly StructureType[] = [
  'hab_pod',
  'bio_hab_pod',
  'command_hab_pod',
  'science_hab_pod',
  'panoramic_hab_pod',
  'cryo_hab_pod',
] as const;

export function isHabPodType(type: StructureType): boolean {
  return HAB_POD_TYPES.includes(type);
}

export const PROTECTION_DOME_RADIUS = 16;
export const PROTECTION_DOME_DURATION_SEC = 90;

export interface ResourceStock {
  ferrite: number;
  tritium: number;
  quantum: number;
  copper?: number;
  gold?: number;
  uranium?: number;
  wood?: number;
}

export interface BuildingBlueprint {
  type: StructureType;
  name: string;
  shortDesc: string;
  cost: ResourceStock;
  accentColor: string;
}

export interface PlacedStructureRecord {
  id: string;
  planetSeedCode: string;
  planetName?: string;
  biomeLabel?: string;
  type: StructureType;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface PlanetTeleporterEntry {
  id: string;
  planetSeedCode: string;
  planetName: string;
  biomeLabel: string;
  x: number;
  y: number;
  z: number;
}

export const BUILDING_BLUEPRINTS: Record<StructureType, BuildingBlueprint> = {
  hab_pod: {
    type: 'hab_pod',
    name: 'Standard Hab Pod',
    shortDesc: 'Pressurized outpost dome for surface shelter (Press E near door to enter).',
    cost: { ferrite: 6, tritium: 0, quantum: 0 },
    accentColor: '#38bdf8',
  },
  bio_hab_pod: {
    type: 'bio_hab_pod',
    name: 'Bio-Dome Hab Pod',
    shortDesc: 'Glass botanical habitat pod that shelters you [E] and cultivates Food Rations.',
    cost: { ferrite: 8, tritium: 2, quantum: 0 },
    accentColor: '#34d399',
  },
  command_hab_pod: {
    type: 'command_hab_pod',
    name: 'Command Bunker Hab Pod',
    shortDesc: 'Reinforced tactical hex pod with twin radar masts & Units telemetry [E].',
    cost: { ferrite: 10, tritium: 4, quantum: 1, copper: 1 },
    accentColor: '#f59e0b',
  },
  science_hab_pod: {
    type: 'science_hab_pod',
    name: 'Science Lab Hab Pod',
    shortDesc: 'Twin-chamber research habitat sheltering explorer [E] & generating Quantum.',
    cost: { ferrite: 10, tritium: 4, quantum: 2 },
    accentColor: '#c084fc',
  },
  panoramic_hab_pod: {
    type: 'panoramic_hab_pod',
    name: 'Skyline Stilt Hab Pod',
    shortDesc: 'Elevated panoramic glass lounge pod on stabilizer struts — enter with [E].',
    cost: { ferrite: 9, tritium: 3, quantum: 1 },
    accentColor: '#22d3ee',
  },
  cryo_hab_pod: {
    type: 'cryo_hab_pod',
    name: 'Thermal-Core Hab Pod',
    shortDesc: 'Insulated triple-ribbed capsule engineered for extreme storms — enter [E].',
    cost: { ferrite: 9, tritium: 4, quantum: 1, copper: 1 },
    accentColor: '#fb7185',
  },
  solar_array: {
    type: 'solar_array',
    name: 'Solar Array',
    shortDesc: 'Recharges nearby ship boost energy and outpost capacitors.',
    cost: { ferrite: 5, tritium: 3, quantum: 0 },
    accentColor: '#facc15',
  },
  beacon_tower: {
    type: 'beacon_tower',
    name: 'Beacon Tower',
    shortDesc: 'Illuminated landmark tower visible across horizons.',
    cost: { ferrite: 4, tritium: 0, quantum: 1 },
    accentColor: '#22d3ee',
  },
  extractor: {
    type: 'extractor',
    name: 'Mineral Extractor',
    shortDesc: 'Automated rig generating Ferrite & Units over time.',
    cost: { ferrite: 8, tritium: 4, quantum: 1 },
    accentColor: '#f97316',
  },
  bio_planter: {
    type: 'bio_planter',
    name: 'Bio-Planter Dome',
    shortDesc: 'Hydroponic pod cultivating +1 Food Ration periodically nearby.',
    cost: { ferrite: 5, tritium: 2, quantum: 0 },
    accentColor: '#34d399',
  },
  med_station: {
    type: 'med_station',
    name: 'Field Med-Station',
    shortDesc: 'Heals Explorer Suit HP & replenishes Hunger when nearby.',
    cost: { ferrite: 6, tritium: 2, quantum: 1 },
    accentColor: '#fb7185',
  },
  defense_turret: {
    type: 'defense_turret',
    name: 'Defense Turret',
    shortDesc: 'Automated perimeter pylon that deters aggressive predators.',
    cost: { ferrite: 7, tritium: 4, quantum: 2 },
    accentColor: '#ef4444',
  },
  refinery_forge: {
    type: 'refinery_forge',
    name: 'Refinery Forge',
    shortDesc: 'Industrial furnace producing Tritium & Quantum over time.',
    cost: { ferrite: 9, tritium: 5, quantum: 1 },
    accentColor: '#a855f7',
  },
  protection_dome: {
    type: 'protection_dome',
    name: 'Protection Dome',
    shortDesc: 'Weatherproof 16m canopy blocking corrosive acid rain (auto-deletes after 1m 30s).',
    cost: { ferrite: 5, tritium: 2, quantum: 0 },
    accentColor: '#34d399',
  },
  capacitor_pylon: {
    type: 'capacitor_pylon',
    name: 'Capacitor Pylon',
    shortDesc: 'Overclocks nearby outpost generators and restores boost energy.',
    cost: { ferrite: 10, tritium: 5, quantum: 1, copper: 2 },
    accentColor: '#38bdf8',
  },
  radar_dish: {
    type: 'radar_dish',
    name: 'Radar Dish',
    shortDesc: 'Scans local planetary topology and reveals hidden mineral nodes.',
    cost: { ferrite: 8, tritium: 2, quantum: 1 },
    accentColor: '#22d3ee',
  },
  teleporter_pad: {
    type: 'teleporter_pad',
    name: 'Teleporter Pad',
    shortDesc: 'Quantum relay pad enabling instant teleportation across outposts.',
    cost: { ferrite: 15, tritium: 8, quantum: 5 },
    accentColor: '#a855f7',
  },
  quantum_drill: {
    type: 'quantum_drill',
    name: 'Quantum Drill',
    shortDesc: 'High-tier industrial mining rig extracting rare Quantum crystals.',
    cost: { ferrite: 14, tritium: 6, quantum: 4 },
    accentColor: '#f97316',
  },
  oxygen_condenser: {
    type: 'oxygen_condenser',
    name: 'Oxygen Condenser',
    shortDesc: 'Atmospheric scrubber generating life support resources continuously.',
    cost: { ferrite: 7, tritium: 3, quantum: 0 },
    accentColor: '#34d399',
  },
  ammo_cache: {
    type: 'ammo_cache',
    name: 'Ammo Cache',
    shortDesc: 'Secure storage locker supplying munitions and energy packs.',
    cost: { ferrite: 8, tritium: 4, quantum: 1 },
    accentColor: '#fb7185',
  },
  landing_pad_beacon: {
    type: 'landing_pad_beacon',
    name: 'Landing Pad Beacon',
    shortDesc: 'Automated homing beacon for secure ship touch-downs.',
    cost: { ferrite: 10, tritium: 5, quantum: 1 },
    accentColor: '#facc15',
  },
  research_terminal: {
    type: 'research_terminal',
    name: 'Research Terminal',
    shortDesc: 'Advanced scientific console unlocking exploratory telemetry.',
    cost: { ferrite: 9, tritium: 3, quantum: 3 },
    accentColor: '#60a5fa',
  },
  plasma_generator: {
    type: 'plasma_generator',
    name: 'Plasma Generator',
    shortDesc: 'High-output plasma power plant energizing local base grid.',
    cost: { ferrite: 16, tritium: 10, quantum: 2 },
    accentColor: '#fbbf24',
  },
  alloy_foundry: {
    type: 'alloy_foundry',
    name: 'Alloy Foundry',
    shortDesc: 'Advanced smelting foundry refining raw ores into hardened alloys.',
    cost: { ferrite: 12, tritium: 8, quantum: 2 },
    accentColor: '#ea580c',
  },
  gravity_stabilizer: {
    type: 'gravity_stabilizer',
    name: 'Gravity Stabilizer',
    shortDesc: 'Localized graviton generator smoothing surface jump velocity.',
    cost: { ferrite: 10, tritium: 4, quantum: 3 },
    accentColor: '#c084fc',
  },
  thermal_radiator: {
    type: 'thermal_radiator',
    name: 'Thermal Radiator',
    shortDesc: 'Heat dissipation unit regulating extreme planetary temperatures.',
    cost: { ferrite: 8, tritium: 5, quantum: 1 },
    accentColor: '#f43f5e',
  },
  cooling_tower: {
    type: 'cooling_tower',
    name: 'Cooling Tower',
    shortDesc: 'Industrial cryo-vent cooling high-temperature machinery.',
    cost: { ferrite: 9, tritium: 4, quantum: 1 },
    accentColor: '#38bdf8',
  },
  flora_greenhouse: {
    type: 'flora_greenhouse',
    name: 'Flora Greenhouse',
    shortDesc: 'Botanical biosphere cultivating rare alien flora and nutrients.',
    cost: { ferrite: 10, tritium: 4, quantum: 1 },
    accentColor: '#4ade80',
  },
  heavy_turret: {
    type: 'heavy_turret',
    name: 'Heavy Turret',
    shortDesc: 'High-caliber defensive cannon for robust base security.',
    cost: { ferrite: 14, tritium: 7, quantum: 3 },
    accentColor: '#dc2626',
  },
  repair_drone_bay: {
    type: 'repair_drone_bay',
    name: 'Repair Drone Bay',
    shortDesc: 'Autonomous drone hangar repairing nearby damaged structures.',
    cost: { ferrite: 12, tritium: 6, quantum: 2 },
    accentColor: '#38bdf8',
  },
  observatory_dome: {
    type: 'observatory_dome',
    name: 'Observatory Dome',
    shortDesc: 'Deep-space tracking dome scanning passing starships.',
    cost: { ferrite: 11, tritium: 4, quantum: 4 },
    accentColor: '#818cf8',
  },
  cargo_silo: {
    type: 'cargo_silo',
    name: 'Cargo Silo',
    shortDesc: 'Large-capacity warehouse for bulk resource stockpiling.',
    cost: { ferrite: 16, tritium: 2, quantum: 0 },
    accentColor: '#94a3b8',
  },
  atmosphere_scrubber: {
    type: 'atmosphere_scrubber',
    name: 'Atmosphere Scrubber',
    shortDesc: 'Purifies toxic air pollutants around the outpost.',
    cost: { ferrite: 8, tritium: 3, quantum: 1 },
    accentColor: '#2dd4bf',
  },
  holographic_monument: {
    type: 'holographic_monument',
    name: 'Holographic Monument',
    shortDesc: 'Majestic projection memorializing exploratory milestones.',
    cost: { ferrite: 20, tritium: 10, quantum: 8 },
    accentColor: '#f472b6',
  },
  fusion_reactor: {
    type: 'fusion_reactor',
    name: 'Fusion Reactor',
    shortDesc: 'High-output plasma reactor providing continuous power.',
    cost: { ferrite: 15, tritium: 8, quantum: 3 },
    accentColor: '#fbbf24',
  },
  quantum_synthesizer: {
    type: 'quantum_synthesizer',
    name: 'Quantum Synthesizer',
    shortDesc: 'Advanced laboratory generating rare Quantum resources.',
    cost: { ferrite: 18, tritium: 10, quantum: 5 },
    accentColor: '#c084fc',
  },
  plasma_turret: {
    type: 'plasma_turret',
    name: 'Plasma Defense Turret',
    shortDesc: 'Heavy automatic laser pylon disintegrating hostile fauna.',
    cost: { ferrite: 14, tritium: 7, quantum: 3 },
    accentColor: '#ef4444',
  },
  kinetic_barrier_wall: {
    type: 'kinetic_barrier_wall',
    name: 'Kinetic Barrier Wall',
    shortDesc: 'Fortified perimeter barricade protecting outpost approaches.',
    cost: { ferrite: 14, tritium: 6, quantum: 2, copper: 2 },
    accentColor: '#38bdf8',
  },
  resource_silo: {
    type: 'resource_silo',
    name: 'Bulk Storage Silo',
    shortDesc: 'Secure industrial warehouse for high-capacity stockpiles.',
    cost: { ferrite: 12, tritium: 4, quantum: 0 },
    accentColor: '#94a3b8',
  },
  atmospheric_scrubber_mk2: {
    type: 'atmospheric_scrubber_mk2',
    name: 'Atmosphere Scrubber MK-II',
    shortDesc: 'Advanced air purification tower filtering extreme hazards.',
    cost: { ferrite: 10, tritium: 5, quantum: 2 },
    accentColor: '#2dd4bf',
  },
  drone_repair_bay: {
    type: 'drone_repair_bay',
    name: 'Auto-Drone Hangar',
    shortDesc: 'Deploys nanite repair drones to maintain base structures.',
    cost: { ferrite: 14, tritium: 6, quantum: 3 },
    accentColor: '#34d399',
  },
  teleportation_hub: {
    type: 'teleportation_hub',
    name: 'Quantum Teleport Hub',
    shortDesc: 'Inter-outpost relay pad for instantaneous transit.',
    cost: { ferrite: 22, tritium: 12, quantum: 8 },
    accentColor: '#a855f7',
  },
  graviton_stabilizer: {
    type: 'graviton_stabilizer',
    name: 'Graviton Field Anchor',
    shortDesc: 'Stabilizes local planetary gravity and jump momentum.',
    cost: { ferrite: 12, tritium: 6, quantum: 3 },
    accentColor: '#60a5fa',
  },
  hydroponic_bay: {
    type: 'hydroponic_bay',
    name: 'Hydroponic Cultivator',
    shortDesc: 'Automated greenhouse producing food rations and flora.',
    cost: { ferrite: 8, tritium: 4, quantum: 1 },
    accentColor: '#4ade80',
  },
  mining_derrick: {
    type: 'mining_derrick',
    name: 'Deep-Core Mining Derrick',
    shortDesc: 'Heavy industrial rig extracting Copper, Gold, and Ferrite.',
    cost: { ferrite: 16, tritium: 8, quantum: 3 },
    accentColor: '#f97316',
  },
  alloy_smelter: {
    type: 'alloy_smelter',
    name: 'Advanced Alloy Smelter',
    shortDesc: 'Industrial furnace refining raw ores into titanium plates.',
    cost: { ferrite: 15, tritium: 7, quantum: 2, copper: 3 },
    accentColor: '#ea580c',
  },
  cryo_cooler: {
    type: 'cryo_cooler',
    name: 'Cryo-Cooling Tower',
    shortDesc: 'Refrigeration spire protecting machinery from extreme heat.',
    cost: { ferrite: 10, tritium: 5, quantum: 1 },
    accentColor: '#38bdf8',
  },
  radar_array_station: {
    type: 'radar_array_station',
    name: 'Long-Range Radar Array',
    shortDesc: 'Massive satellite scanner tracking planetary landmarks.',
    cost: { ferrite: 14, tritium: 4, quantum: 4, gold: 2 },
    accentColor: '#22d3ee',
  },
  heavy_capacitor_pylon: {
    type: 'heavy_capacitor_pylon',
    name: 'Heavy Capacitor Pylon',
    shortDesc: 'Fortified power relay pylon maximizing local base energy.',
    cost: { ferrite: 16, tritium: 8, quantum: 3, uranium: 1 },
    accentColor: '#0284c7',
  },
  observation_spire: {
    type: 'observation_spire',
    name: 'Stargazer Spire',
    shortDesc: 'Towering observation platform for stellar telemetry.',
    cost: { ferrite: 12, tritium: 3, quantum: 3 },
    accentColor: '#818cf8',
  },
  cargo_warehouse: {
    type: 'cargo_warehouse',
    name: 'Container Terminal',
    shortDesc: 'Massive staging warehouse for interplanetary freight.',
    cost: { ferrite: 20, tritium: 6, quantum: 1 },
    accentColor: '#64748b',
  },
  plasma_generator_mk2: {
    type: 'plasma_generator_mk2',
    name: 'Plasma Generator MK-II',
    shortDesc: 'Upgraded plasma dynamo feeding high-tier base outposts.',
    cost: { ferrite: 18, tritium: 10, quantum: 4 },
    accentColor: '#fbbf24',
  },
  research_laboratory: {
    type: 'research_laboratory',
    name: 'Exotic Research Lab',
    shortDesc: 'Scientific facility unlocking advanced exploratory blueprints.',
    cost: { ferrite: 16, tritium: 8, quantum: 6 },
    accentColor: '#3b82f6',
  },
  holographic_beacon_monument: {
    type: 'holographic_beacon_monument',
    name: 'Zenith Monument',
    shortDesc: 'Majestic holographic spire commemorating planetary mastery.',
    cost: { ferrite: 25, tritium: 15, quantum: 10 },
    accentColor: '#ec4899',
  },
  geothermal_tap: {
    type: 'geothermal_tap',
    name: 'Geothermal Bore Tap',
    shortDesc: 'Deep crust thermal siphon generating Copper, Ferrite & Boost energy.',
    cost: { ferrite: 10, tritium: 4, quantum: 1 },
    accentColor: '#f97316',
  },
  mineral_refinery_mk2: {
    type: 'mineral_refinery_mk2',
    name: 'Mineral Refinery MK-II',
    shortDesc: 'Twin-vat chemical separator outputting Tritium, Quantum & Gold.',
    cost: { ferrite: 12, tritium: 6, quantum: 2, copper: 2 },
    accentColor: '#a855f7',
  },
  stellar_observatory: {
    type: 'stellar_observatory',
    name: 'Stellar Observatory',
    shortDesc: 'Tracked telescope dome awarding steady deep-space exploration Units.',
    cost: { ferrite: 11, tritium: 4, quantum: 2 },
    accentColor: '#60a5fa',
  },
  ion_defense_pylon: {
    type: 'ion_defense_pylon',
    name: 'Ion Defense Pylon',
    shortDesc: 'High-voltage perimeter arc tower neutralizing hostile predators within 42m.',
    cost: { ferrite: 11, tritium: 5, quantum: 2 },
    accentColor: '#f43f5e',
  },
  botanical_nursery: {
    type: 'botanical_nursery',
    name: 'Botanical Nursery',
    shortDesc: 'Cultivates alien spore pods into fresh Food Rations automatically.',
    cost: { ferrite: 7, tritium: 3, quantum: 0 },
    accentColor: '#4ade80',
  },
  comms_relay_tower: {
    type: 'comms_relay_tower',
    name: 'Subspace Comms Relay',
    shortDesc: 'Broadcasts star-system trade telemetry for continuous Unit income.',
    cost: { ferrite: 9, tritium: 3, quantum: 1 },
    accentColor: '#22d3ee',
  },
  docking_gantry: {
    type: 'docking_gantry',
    name: 'Starship Docking Gantry',
    shortDesc: 'Automated maintenance arm restoring parked Ship Hull & Engine integrity.',
    cost: { ferrite: 12, tritium: 5, quantum: 1 },
    accentColor: '#38bdf8',
  },
  nanite_workshop: {
    type: 'nanite_workshop',
    name: 'Nanite Suit Workshop',
    shortDesc: 'Assembles micro-repair bots that heal Suit HP & Oxygen within 24m.',
    cost: { ferrite: 10, tritium: 4, quantum: 2 },
    accentColor: '#2dd4bf',
  },
  ore_crusher: {
    type: 'ore_crusher',
    name: 'Rotary Ore Crusher',
    shortDesc: 'Pulverizes bedrock into continuous Ferrite & Copper ingots.',
    cost: { ferrite: 9, tritium: 3, quantum: 0 },
    accentColor: '#fb923c',
  },
  seismic_thumper: {
    type: 'seismic_thumper',
    name: 'Seismic Crust Thumper',
    shortDesc: 'Tectonic resonator surfacing Ferrite, Copper & trace Uranium veins.',
    cost: { ferrite: 13, tritium: 5, quantum: 2 },
    accentColor: '#eab308',
  },
  storm_arrester: {
    type: 'storm_arrester',
    name: 'Storm Lightning Arrester',
    shortDesc: 'Grounds atmospheric surges to charge Suit Oxygen & Ship Boost nearby.',
    cost: { ferrite: 8, tritium: 4, quantum: 1 },
    accentColor: '#818cf8',
  },
  field_armory: {
    type: 'field_armory',
    name: 'Frontier Field Armory',
    shortDesc: 'Outpost weapon bench generating Munitions Units & perimeter deterrence.',
    cost: { ferrite: 10, tritium: 4, quantum: 1 },
    accentColor: '#ef4444',
  },
  bio_reactor: {
    type: 'bio_reactor',
    name: 'Biomass Fuel Reactor',
    shortDesc: 'Converts planetary flora into steady Tritium & energy reserves.',
    cost: { ferrite: 9, tritium: 3, quantum: 1 },
    accentColor: '#84cc16',
  },
  quantum_beacon: {
    type: 'quantum_beacon',
    name: 'Quantum Waypoint Spire',
    shortDesc: 'Luminous tri-ring spire guiding starships across stormy horizons.',
    cost: { ferrite: 7, tritium: 2, quantum: 2 },
    accentColor: '#e879f9',
  },
  cargo_depot: {
    type: 'cargo_depot',
    name: 'Orbital Cargo Depot',
    shortDesc: 'Automated freight staging yard generating steady trade Units.',
    cost: { ferrite: 14, tritium: 4, quantum: 1 },
    accentColor: '#94a3b8',
  },
  solar_concentrator: {
    type: 'solar_concentrator',
    name: 'Helios Solar Concentrator',
    shortDesc: 'Parabolic mirror tower supercharging Ship Boost & Engine recovery.',
    cost: { ferrite: 10, tritium: 4, quantum: 1 },
    accentColor: '#fde047',
  },
  water_purifier: {
    type: 'water_purifier',
    name: 'Hydro-Oxygen Purifier',
    shortDesc: 'Electrolyzes moisture into breathable Oxygen & Hunger hydration nearby.',
    cost: { ferrite: 8, tritium: 3, quantum: 0 },
    accentColor: '#06b6d4',
  },
  xenobiology_lab: {
    type: 'xenobiology_lab',
    name: 'Xenobiology Outpost Lab',
    shortDesc: 'Analyzes alien specimens for ongoing Research Units & Food Rations.',
    cost: { ferrite: 11, tritium: 4, quantum: 2 },
    accentColor: '#10b981',
  },
  orbital_uplink_dish: {
    type: 'orbital_uplink_dish',
    name: 'Orbital Uplink Array',
    shortDesc: 'Deep-space parabolic array streaming high-value telemetry Units.',
    cost: { ferrite: 13, tritium: 5, quantum: 3 },
    accentColor: '#38bdf8',
  },
  automated_smeltery: {
    type: 'automated_smeltery',
    name: 'Automated Arc Smeltery',
    shortDesc: 'Arc furnace continuously refining Ferrite, Tritium & Gold ingots.',
    cost: { ferrite: 14, tritium: 6, quantum: 2 },
    accentColor: '#f59e0b',
  },
  planet_teleporter: {
    type: 'planet_teleporter',
    name: 'Planet Teleporter',
    shortDesc: 'Interplanetary Stargate anchor — use the HUD Teleporter button from any world to warp straight back here.',
    cost: { ferrite: 8, tritium: 4, quantum: 2, copper: 2 },
    accentColor: '#a855f7',
  },
  timber_watchtower: {
    type: 'timber_watchtower',
    name: 'Timber Scout Tower',
    shortDesc: 'Organic alien-wood lookout tower that boosts nearby pulse scan range and heals Suit HP.',
    cost: { ferrite: 2, tritium: 0, quantum: 0, wood: 6 },
    accentColor: '#d97706',
  },
};

export const STRUCTURE_COLLIDER_BOUNDS: Record<
  StructureType,
  { radius: number; height: number }
> = {
  hab_pod: { radius: 7.5, height: 7.0 },
  bio_hab_pod: { radius: 7.2, height: 6.8 },
  command_hab_pod: { radius: 7.6, height: 7.8 },
  science_hab_pod: { radius: 7.8, height: 7.2 },
  panoramic_hab_pod: { radius: 7.2, height: 7.5 },
  cryo_hab_pod: { radius: 7.4, height: 7.0 },
  solar_array: { radius: 3.6, height: 5.2 },
  beacon_tower: { radius: 2.5, height: 9.6 },
  extractor: { radius: 3.4, height: 6.8 },
  bio_planter: { radius: 3.5, height: 4.2 },
  med_station: { radius: 3.2, height: 4.4 },
  defense_turret: { radius: 2.6, height: 6.0 },
  refinery_forge: { radius: 3.8, height: 6.4 },
  protection_dome: { radius: 2.2, height: 4.0 },
  capacitor_pylon: { radius: 3.4, height: 5.0 },
  radar_dish: { radius: 3.2, height: 6.5 },
  teleporter_pad: { radius: 3.5, height: 2.2 },
  quantum_drill: { radius: 3.6, height: 7.0 },
  oxygen_condenser: { radius: 3.0, height: 4.5 },
  ammo_cache: { radius: 2.8, height: 3.2 },
  landing_pad_beacon: { radius: 4.5, height: 3.5 },
  research_terminal: { radius: 3.0, height: 4.0 },
  plasma_generator: { radius: 4.0, height: 6.0 },
  alloy_foundry: { radius: 3.8, height: 5.5 },
  gravity_stabilizer: { radius: 3.4, height: 4.8 },
  thermal_radiator: { radius: 3.2, height: 5.8 },
  cooling_tower: { radius: 3.5, height: 6.2 },
  flora_greenhouse: { radius: 4.2, height: 4.5 },
  heavy_turret: { radius: 3.0, height: 6.5 },
  repair_drone_bay: { radius: 3.5, height: 4.2 },
  observatory_dome: { radius: 4.0, height: 5.5 },
  cargo_silo: { radius: 4.5, height: 5.0 },
  atmosphere_scrubber: { radius: 3.2, height: 4.8 },
  holographic_monument: { radius: 3.8, height: 8.5 },
  fusion_reactor: { radius: 4.0, height: 6.0 },
  quantum_synthesizer: { radius: 3.8, height: 5.2 },
  plasma_turret: { radius: 2.8, height: 6.5 },
  kinetic_barrier_wall: { radius: 4.2, height: 4.2 },
  resource_silo: { radius: 4.2, height: 5.0 },
  atmospheric_scrubber_mk2: { radius: 3.2, height: 5.0 },
  drone_repair_bay: { radius: 3.6, height: 4.5 },
  teleportation_hub: { radius: 4.0, height: 3.0 },
  graviton_stabilizer: { radius: 3.5, height: 5.2 },
  hydroponic_bay: { radius: 3.8, height: 4.2 },
  mining_derrick: { radius: 3.8, height: 7.2 },
  alloy_smelter: { radius: 3.6, height: 5.8 },
  cryo_cooler: { radius: 3.4, height: 6.0 },
  radar_array_station: { radius: 3.2, height: 8.0 },
  heavy_capacitor_pylon: { radius: 3.8, height: 5.5 },
  observation_spire: { radius: 3.0, height: 9.0 },
  cargo_warehouse: { radius: 4.8, height: 5.5 },
  plasma_generator_mk2: { radius: 4.2, height: 6.2 },
  research_laboratory: { radius: 4.0, height: 5.0 },
  holographic_beacon_monument: { radius: 4.0, height: 9.5 },
  geothermal_tap: { radius: 3.4, height: 6.6 },
  mineral_refinery_mk2: { radius: 3.8, height: 6.2 },
  stellar_observatory: { radius: 3.8, height: 6.0 },
  ion_defense_pylon: { radius: 2.8, height: 7.2 },
  botanical_nursery: { radius: 3.6, height: 4.4 },
  comms_relay_tower: { radius: 2.8, height: 8.4 },
  docking_gantry: { radius: 4.4, height: 6.5 },
  nanite_workshop: { radius: 3.5, height: 4.6 },
  ore_crusher: { radius: 3.8, height: 5.2 },
  seismic_thumper: { radius: 3.4, height: 6.8 },
  storm_arrester: { radius: 2.6, height: 8.2 },
  field_armory: { radius: 3.4, height: 4.4 },
  bio_reactor: { radius: 3.6, height: 5.6 },
  quantum_beacon: { radius: 2.8, height: 8.8 },
  cargo_depot: { radius: 4.6, height: 4.8 },
  solar_concentrator: { radius: 3.4, height: 6.8 },
  water_purifier: { radius: 3.2, height: 5.0 },
  xenobiology_lab: { radius: 3.8, height: 5.2 },
  orbital_uplink_dish: { radius: 3.6, height: 7.4 },
  automated_smeltery: { radius: 4.0, height: 6.0 },
  planet_teleporter: { radius: 4.2, height: 7.2 },
  timber_watchtower: { radius: 3.2, height: 8.0 },
};

export const BUILDING_LIST: BuildingBlueprint[] = Object.values(BUILDING_BLUEPRINTS);

const BUILDINGS_STORAGE_KEY = 'bobs-galaxy-buildings-v1';

export function canAffordStructure(stock: ResourceStock, type: StructureType): boolean {
  const cost = BUILDING_BLUEPRINTS[type].cost;
  return (
    stock.ferrite >= cost.ferrite &&
    stock.tritium >= cost.tritium &&
    stock.quantum >= cost.quantum &&
    (stock.copper ?? 0) >= (cost.copper ?? 0) &&
    (stock.gold ?? 0) >= (cost.gold ?? 0) &&
    (stock.uranium ?? 0) >= (cost.uranium ?? 0) &&
    (stock.wood ?? 0) >= (cost.wood ?? 0)
  );
}

export function deductBuildCost(stock: ResourceStock, type: StructureType): ResourceStock {
  const cost = BUILDING_BLUEPRINTS[type].cost;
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

export function refundBuildCost(stock: ResourceStock, type: StructureType): ResourceStock {
  const cost = BUILDING_BLUEPRINTS[type].cost;
  return {
    ferrite: stock.ferrite + cost.ferrite,
    tritium: stock.tritium + cost.tritium,
    quantum: stock.quantum + cost.quantum,
    copper: (stock.copper ?? 0) + (cost.copper ?? 0),
    gold: (stock.gold ?? 0) + (cost.gold ?? 0),
    uranium: (stock.uranium ?? 0) + (cost.uranium ?? 0),
    wood: (stock.wood ?? 0) + (cost.wood ?? 0),
  };
}

export function formatBuildCost(cost: ResourceStock): string {
  const parts: string[] = [];
  if (cost.ferrite > 0) parts.push(`${cost.ferrite} Ferrite`);
  if (cost.tritium > 0) parts.push(`${cost.tritium} Tritium`);
  if (cost.quantum > 0) parts.push(`${cost.quantum} Quantum`);
  if ((cost.copper ?? 0) > 0) parts.push(`${cost.copper} Copper`);
  if ((cost.gold ?? 0) > 0) parts.push(`${cost.gold} Gold`);
  if ((cost.uranium ?? 0) > 0) parts.push(`${cost.uranium} Uranium`);
  if ((cost.wood ?? 0) > 0) parts.push(`${cost.wood} Wood`);
  return parts.join(' · ');
}

export function loadPlanetStructures(planetSeedCode: string): PlacedStructureRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BUILDINGS_STORAGE_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, PlacedStructureRecord[]>;
    return all[planetSeedCode] ?? [];
  } catch {
    return [];
  }
}

export function loadAllPlanetTeleporters(): PlanetTeleporterEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BUILDINGS_STORAGE_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, PlacedStructureRecord[]>;
    const list: PlanetTeleporterEntry[] = [];
    for (const [seedCode, records] of Object.entries(all)) {
      if (!Array.isArray(records)) continue;
      for (const rec of records) {
        if (rec && rec.type === 'planet_teleporter') {
          const pSeed = rec.planetSeedCode || seedCode;
          list.push({
            id: rec.id,
            planetSeedCode: pSeed,
            planetName: rec.planetName || `Planet ${pSeed}`,
            biomeLabel: rec.biomeLabel || 'Outpost Beacon',
            x: rec.x,
            y: rec.y,
            z: rec.z,
          });
        }
      }
    }
    return list;
  } catch {
    return [];
  }
}

export function savePlanetStructures(
  planetSeedCode: string,
  structures: PlacedStructureRecord[],
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(BUILDINGS_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, PlacedStructureRecord[]>) : {};
    all[planetSeedCode] = structures;
    window.localStorage.setItem(BUILDINGS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAllSavedStructures(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(BUILDINGS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
