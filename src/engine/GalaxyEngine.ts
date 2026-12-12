import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  generateStarSystem,
  PLANET_ORBITAL_CEILING,
  PLANET_SURFACE_RADIUS,
  PlanetSpec,
  sampleGridTerrainHeight,
  samplePlanetSurfaceWaterY,
  samplePlanetTerrainHeight,
} from '../game/galaxy';
import {
  computeShipStats,
  getEngineSpec,
  ShipCustomization,
  ShipStats,
} from '../game/shipConfig';
import { soundEngine } from './audio';
import { computePlanetSoundscape } from '../game/soundscape';
import { ResourceId } from '../game/codex';
import { isAcidRainProtected, pickNextWeather, WEATHER_SPECS, WeatherId } from '../game/weather';
import {
  FEEDS_TO_TAME,
  FaunaSpeciesSpec,
  FaunaTemperament,
  feedPassiveCreature,
  stepCreatureBehavior,
} from '../game/fauna';
import {
  advanceTimeOfDay,
  computeTimeOfDayState,
  DEFAULT_DAY_CYCLE_SEC,
  TimePhase,
} from '../game/timeOfDay';
import { consumeFoodRation, stepExplorerSurvival } from '../game/survival';
import {
  applyCraftCost,
  canCraftItem,
  CRAFT_RECIPES,
  CraftItemId,
  getPickaxeTierStats,
} from '../game/crafting';
import {
  BUILDING_BLUEPRINTS,
  canAffordStructure,
  clearAllSavedStructures,
  deductBuildCost,
  isHabPodType,
  loadAllPlanetTeleporters,
  loadPlanetStructures,
  PlacedStructureRecord,
  PlanetTeleporterEntry,
  PROTECTION_DOME_RADIUS,
  refundBuildCost,
  savePlanetStructures,
  STRUCTURE_COLLIDER_BOUNDS,
  StructureType,
} from '../game/building';
import {
  MAX_SHIP_FUEL_LITERS,
  refuelShipWithFerrite,
  SHIP_FUEL_DRAIN_INTERVAL_SEC,
  stepShipFuel,
} from '../game/fuel';
import { buildStructureMesh, BuiltStructure } from './buildingBuilder';
import { ParticlePool } from './particles';
import { BuiltShip, buildCustomStarship, BuiltExplorer, buildAstronautExplorer } from './shipBuilder';
import { buildSpaceTransitScene, SpaceTransitScene } from './spaceTransitBuilder';
import {
  computeHopSquashStretch,
  computeSpringPopScale,
  computeTargetBearingDelta,
  computeTransitProgress,
  dampAngle,
} from '../game/spaceFlight';
import {
  absorbShipMiniShieldDamage,
  applyFieldRepair,
  computeEnginePerformance,
  computeHullFlightPerformance,
  computeMiniShieldRechargeSec,
  EngineStatus,
  evaluateCrashImpact,
  isFatalDescentCrash,
  MINI_SHIELD_MAX_HP,
  ShipHitSource,
  stepShipMiniShieldState,
} from '../game/damage';
import {
  createInitialJetpackState,
  evaluateFallDamage,
  JETPACK_MAX_FLIGHT_SEC,
  JetpackState,
  JetpackStatus,
  stepJetpackState,
} from '../game/jetpack';
import {
  createHullPanelTexture,
  createRadialShadowTexture,
  createTerrainMicroReliefTexture,
} from './textures';
import {
  BuiltWorld,
  buildProceduralWorld,
  WorldInteractableCrystal,
  WorldTreeNode,
} from './worldBuilder';

export type EngineMode = 'title' | 'playing' | 'hangar' | 'paused' | 'gameover';
export type FlightPhase = 'planet' | 'space' | 'entry';

export interface MinimapSnapshot {
  planetRadius: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  shipX: number;
  shipZ: number;
  monoliths: Array<{ x: number; z: number; scanned: boolean }>;
  crystals: Array<{ x: number; z: number }>;
  creatures: Array<{ x: number; z: number; temperament: FaunaTemperament; trusted?: boolean }>;
  structures: Array<{ x: number; z: number }>;
  alienCities: Array<{ x: number; z: number; discovered: boolean }>;
}

export interface HudTelemetry {
  speedKph: number;
  altitudeM: number;
  inSpace: boolean;
  flightPhase: FlightPhase;
  transitTargetName: string | null;
  transitTargetBiome: string | null;
  transitDistanceKm: number;
  transitProgressPct: number;
  transitBearingDeg: number;
  isLanded: boolean;
  shipFuel: number;
  maxShipFuel: number;
  shipFuelNextDrainSec: number;
  hullPct: number;
  hullHp: number;
  maxHullHp: number;
  miniShieldHp: number;
  maxMiniShieldHp: number;
  miniShieldRechargeSec: number;
  miniShieldRecharging: boolean;
  miniShieldAbsorbingWeather: boolean;
  enginePct: number;
  engineStatus: EngineStatus;
  engineStatusLabel: string;
  boostPct: number;
  playerHp: number;
  maxPlayerHp: number;
  playerHpPct: number;
  hungerPct: number;
  oxygenPct: number;
  food: number;
  isSwimming: boolean;
  isDrowning: boolean;
  feedTargetName: string | null;
  feedTargetDistM: number | null;
  feedTargetFeedCount: number;
  feedTargetTamed: boolean;
  trustedFollowersCount: number;
  trustedFollowerTimerSec: number;
  tamedCompanion: {
    name: string;
    hp: number;
    maxHp: number;
    sitting: boolean;
  } | null;
  timePhase: TimePhase;
  timeNorm: number;
  sunElevation: number;
  clockText: string;
  credits: number;
  ferrite: number;
  tritium: number;
  quantum: number;
  copper: number;
  gold: number;
  uranium: number;
  wood: number;
  craftedUpgrades: CraftItemId[];
  pickaxeTier: 1 | 2 | 3;
  pickaxeName: string;
  isPickaxeSwinging: boolean;
  scannedCount: number;
  totalLandmarks: number;
  targetName: string | null;
  targetType:
    | 'crystal'
    | 'rock'
    | 'tree'
    | 'asteroid'
    | 'monolith'
    | 'sentinel'
    | 'creature'
    | 'city'
    | 'citizen'
    | null;
  isMining: boolean;
  isBoosting: boolean;
  isCriticalDescent: boolean;
  jetpackStatus: JetpackStatus;
  jetpackFuelPct: number;
  jetpackFuelSec: number;
  jetpackCooldownSec: number;
  explorerAirAltM: number;
  scanCooldownPct: number;
  weather: WeatherId;
  weatherLabel: string;
  acidRainProtected: boolean;
  protectionDomeRemainingSec: number | null;
  planetStructuresCount: number;
  planetStructures: Array<{
    id: string;
    type: StructureType;
    name: string;
    distanceM: number;
  }>;
  planetTeleporters: PlanetTeleporterEntry[];
  borderDistanceM: number;
  insideHabPod: boolean;
  insideHabPodName: string | null;
  nearHabPod: boolean;
  minimap: MinimapSnapshot;
}

export interface EngineCallbacks {
  onTelemetry: (t: HudTelemetry) => void;
  onEventToast: (msg: string, tone?: 'info' | 'discovery' | 'warning') => void;
  onGameOver: (stats: {
    cause: 'player_death' | 'ship_destroyed' | 'critical_crash';
    title: string;
    description: string;
    credits: number;
    scannedCount: number;
    planetsVisited: number;
  }) => void;
  onPlanetChanged?: (planet: PlanetSpec) => void;
  onDiscoverPlanet?: (planet: PlanetSpec) => void;
  onDiscoverCreature?: (species: FaunaSpeciesSpec, planet: PlanetSpec) => void;
  onDiscoverResource?: (id: ResourceId, amount: number) => void;
}

// Pre-allocated zero-GC math scratch objects
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _fogColorDay = new THREE.Color();
const _fogColorWeather = new THREE.Color();
const _fogColorSpace = new THREE.Color('#040712');

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class GalaxyEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly playerLampLight: THREE.PointLight;
  private readonly hullBumpMap: THREE.Texture;
  private readonly terrainBumpMap: THREE.Texture;
  private readonly shadowTex: THREE.Texture;
  private readonly particles: ParticlePool;

  private ship: BuiltShip | null = null;
  private shipShadowDisc: THREE.Mesh;
  public isLanded = false;
  private explorer: BuiltExplorer | null = null;
  private explorerPos = new THREE.Vector3(0, 0, 0);
  private explorerYaw = 0;
  private explorerYawVel = 0;
  private explorerWalkBlend = 0;
  private explorerSpeed = 0;
  private world: BuiltWorld | null = null;
  private spaceTransit: SpaceTransitScene | null = null;
  private flightPhase: FlightPhase = 'planet';
  private transitTargetPlanet: PlanetSpec | null = null;
  private transitStartDist = 420;
  private entryTimer = 0;
  private buildingGroup = new THREE.Group();
  private placedStructures: BuiltStructure[] = [];
  private extractorTimer = 0;
  private bioPlanterTimer = 0;
  private refineryTimer = 0;
  private outpostPassiveTimer = 0;
  private turretCooldown = 0;
  private currentPlanet: PlanetSpec;
  private shipConfig: ShipCustomization;
  private shipStats: ShipStats;

  // Smooth landing / takeoff animation state
  private landingAnim: {
    mode: 'land' | 'takeoff';
    t: number;
    duration: number;
    startPos: THREE.Vector3;
    targetPos: THREE.Vector3;
    startYaw: number;
    startPitch: number;
    startRoll: number;
  } | null = null;

  // Dynamic visual effects meshes
  private readonly scanRingMesh: THREE.Mesh;
  private readonly scanRingMat: THREE.MeshBasicMaterial;
  private readonly miningBeamMesh: THREE.Mesh;
  private readonly miningBeamMat: THREE.MeshBasicMaterial;
  private readonly sentinelBeamMesh: THREE.Mesh;
  private readonly miniShieldMesh: THREE.Mesh;
  private readonly miniShieldMat: THREE.MeshBasicMaterial;
  private readonly tornadoGroup: THREE.Group;
  private readonly tornadoGeos: THREE.BufferGeometry[] = [];
  private readonly tornadoMats: THREE.Material[] = [];
  private tornadoOffsetAngle = 0.45;

  // Simulation state
  private mode: EngineMode = 'title';
  private frameId = 0;
  private lastTimeMs = 0;
  private elapsed = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private warpTimer = 0;
  private borderWarpCooldown = 2.5;
  private scanWaveTimer = 0;
  private scanCooldown = 0;
  private miningSoundTick = 0;
  private telemetryTimer = 0;
  private wasInSpace = false;

  // Player ship kinematics (spring/inertia damped)
  private shipPos = new THREE.Vector3(0, 18, 22);
  private shipYaw = 0; // 0 = facing -Z
  private shipPitch = -0.04;
  private shipRoll = 0;
  private shipYawVel = 0;
  private shipPitchVel = 0;
  private shipSpeed = 16;
  private camCurrentPos = new THREE.Vector3(-7.2, 24.2, 29.8);
  private camCurrentLook = new THREE.Vector3(0.2, 20.6, 10.0);
  private camInitialized = false;
  private hullHp = 100;
  private maxHullHp = 100;
  private miniShieldHp = MINI_SHIELD_MAX_HP;
  private miniShieldRecharging = false;
  private miniShieldFlashTimer = 0;
  private miniShieldWeatherAbsorbing = false;
  private engineHp = 100;
  private shipFuel = MAX_SHIP_FUEL_LITERS;
  private shipFuelDrainTimer = 0;
  private fuelWarnCooldown = 0;
  private crashCooldown = 0;
  private engineSmokeCarry = 0;
  private engineWarnCooldown = 0;
  private criticalDescentWarnCooldown = 0;
  private boostEnergy = 100;

  // Dynamic planetary weather & time-of-day state
  private currentWeather: WeatherId = 'clear';
  private weatherTimer = 7.5;
  private weatherParticleCarry = 0;
  private acidWarnCooldown = 0;
  private currentFogDensity = 0.0022;
  private currentWeatherFogBlend = 0;
  private timeOfDay = 0.42;

  // Explorer personal health, hunger, swimming, oxygen, jetpack, fall physics, pickaxe & crafted gear
  private playerHp = 100;
  private maxPlayerHp = 100;
  private hungerPct = 100;
  private oxygenPct = 100;
  private food = 2;
  private insideHabPod = false;
  private insidePodId: string | null = null;
  private isSwimming = false;
  private isDrowning = false;
  private drownWarnCooldown = 0;
  private swimSplashCarry = 0;
  private jetpackState: JetpackState = createInitialJetpackState();
  private explorerVelY = 0;
  private explorerAirborne = false;
  private explorerPeakY = 0;
  private pickaxeSwinging = false;
  private pickaxeSwingPhase = 0;
  private pickaxeHitApplied = false;
  private craftedUpgrades = new Set<CraftItemId>();

  // Progression & resources
  private credits = 250;
  private ferrite = 12;
  private tritium = 8;
  private quantum = 0;
  private copper = 0;
  private gold = 0;
  private uranium = 0;
  private wood = 0;
  private scannedLandmarks = 0;
  private planetsVisited = 1;

  // Hangar orbit state
  private hangarYaw = 0.65;
  private hangarPitch = 0.25;
  private isDraggingHangar = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Unified input state
  private readonly heldKeys = new Set<string>();
  private mouseFireHeld = false;
  private mouseAimX = 0;
  private mouseAimY = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialPlanet: PlanetSpec,
    initialShip: ShipCustomization,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.currentPlanet = initialPlanet;
    this.shipConfig = initialShip;
    this.shipStats = computeShipStats(initialShip);
    this.maxHullHp = this.shipStats.maxHullHp;
    this.hullHp = this.maxHullHp;
    this.callbacks = callbacks;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 6500);

    // Mandatory studio environment map for PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm/cool 3-point lighting contrast
    this.hemiLight = new THREE.HemisphereLight('#93c5fd', '#7c2d12', 0.72);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#fff5db', 2.0);
    this.dirLight.position.set(110, 165, 85);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 520;
    const d = 140;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.playerLampLight = new THREE.PointLight('#dbeafe', 0, 95, 1.3);
    this.scene.add(this.playerLampLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.hullBumpMap = createHullPanelTexture(maxAniso);
    this.terrainBumpMap = createTerrainMicroReliefTexture(maxAniso);

    // Pooled particles & player structures group
    this.particles = new ParticlePool();
    this.scene.add(this.particles.mesh);
    this.scene.add(this.buildingGroup);

    // Ship radial contact shadow disc
    this.shadowTex = createRadialShadowTexture();
    this.shipShadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.8, 24),
      new THREE.MeshBasicMaterial({
        color: 0x040710,
        alphaMap: this.shadowTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    this.shipShadowDisc.rotation.x = -Math.PI / 2;
    this.scene.add(this.shipShadowDisc);

    // Expanding Pulse Scan ring
    this.scanRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.scanRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.0, 48),
      this.scanRingMat,
    );
    this.scanRingMesh.rotation.x = -Math.PI / 2;
    this.scanRingMesh.visible = false;
    this.scene.add(this.scanRingMesh);

    // Mining laser beam cylinder (origin at base, extends along +Z then oriented via lookAt)
    const beamGeo = new THREE.CylinderGeometry(0.11, 0.16, 1, 8);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 0.5);
    this.miningBeamMat = new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.9,
    });
    this.miningBeamMesh = new THREE.Mesh(beamGeo, this.miningBeamMat);
    this.miningBeamMesh.visible = false;
    this.scene.add(this.miningBeamMesh);

    // Sentinel attack laser beam
    this.sentinelBeamMesh = new THREE.Mesh(
      beamGeo.clone(),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.85,
      }),
    );
    this.sentinelBeamMesh.visible = false;
    this.scene.add(this.sentinelBeamMesh);

    // Ship Mini Shield energy bubble (25 HP, flares on deflect)
    this.miniShieldMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      wireframe: true,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
    });
    this.miniShieldMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.55, 1),
      this.miniShieldMat,
    );
    this.miniShieldMesh.visible = false;
    this.scene.add(this.miniShieldMesh);

    // Volumetric Swirling Tornado Funnel (visible during 'tornado' weather)
    this.tornadoGroup = new THREE.Group();
    const funnelCoreMat = new THREE.MeshBasicMaterial({
      color: '#94a3b8',
      transparent: true,
      opacity: 0.24,
      wireframe: true,
      depthWrite: false,
    });
    const funnelRingMat = new THREE.MeshBasicMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.tornadoMats.push(funnelCoreMat, funnelRingMat);

    const coreGeo = new THREE.ConeGeometry(16, 78, 16, 6, true);
    coreGeo.rotateX(Math.PI);
    coreGeo.translate(0, 39, 0);
    this.tornadoGeos.push(coreGeo);
    this.tornadoGroup.add(new THREE.Mesh(coreGeo, funnelCoreMat));

    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const ringR = 2.4 + t * 14.5;
      const ringGeo = new THREE.TorusGeometry(ringR, 0.35 + t * 0.28, 6, 20);
      this.tornadoGeos.push(ringGeo);
      const ring = new THREE.Mesh(ringGeo, funnelRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 3 + t * 68;
      this.tornadoGroup.add(ring);
    }
    this.tornadoGroup.visible = false;
    this.scene.add(this.tornadoGroup);

    // Build initial ship & world
    this.rebuildShip(initialShip);
    this.loadPlanetWorld(initialPlanet, false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);

    this.resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
    this.resizeObserver.observe(this.container);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    soundEngine.unlock();
    this.heldKeys.add(e.code);

    if (this.mode === 'playing') {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.triggerPulseScan();
      }
      if (e.code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        if (this.insideHabPod) {
          this.toggleHabPodEntry();
        } else if (this.isLanded) {
          const nearestPodDist = this.getNearestHabPodDistance();
          const shipDist = this.ship
            ? Math.hypot(
                this.explorerPos.x - this.ship.root.position.x,
                this.explorerPos.z - this.ship.root.position.z,
              )
            : Infinity;
          if (nearestPodDist < 9.5 && (nearestPodDist <= shipDist || shipDist >= 9.0)) {
            this.toggleHabPodEntry();
          } else {
            this.toggleLanding();
          }
        } else {
          this.toggleLanding();
        }
      }
      if (e.code === 'KeyL' && !e.repeat) {
        e.preventDefault();
        this.toggleLanding();
      }
      if (e.code === 'KeyR' && !e.repeat) {
        e.preventDefault();
        this.triggerFieldRepair();
      }
      if (e.code === 'KeyH' && !e.repeat) {
        e.preventDefault();
        this.consumeFood();
      }
      if (e.code === 'KeyT' && !e.repeat) {
        e.preventDefault();
        this.feedNearestPassiveCreature();
      }
      if (e.code === 'KeyK' && !e.repeat) {
        e.preventDefault();
        this.toggleCompanionSit();
      }
      if ((e.code === 'KeyX' || e.code === 'Delete') && !e.repeat) {
        e.preventDefault();
        this.deleteNearestStructure();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.heldKeys.clear();
    this.mouseFireHeld = false;
    this.isDraggingHangar = false;
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.heldKeys.clear();
      this.mouseFireHeld = false;
      this.isDraggingHangar = false;
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    soundEngine.unlock();
    if (this.mode === 'hangar') {
      this.isDraggingHangar = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (this.mode === 'playing' && e.button === 0) {
      this.mouseFireHeld = true;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.mouseAimX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseAimY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }

    if (this.mode === 'hangar' && this.isDraggingHangar) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.hangarYaw -= dx * 0.008;
      this.hangarPitch = THREE.MathUtils.clamp(this.hangarPitch + dy * 0.006, -0.35, 0.85);
    }
  };

  private handlePointerUp = () => {
    this.mouseFireHeld = false;
    this.isDraggingHangar = false;
  };

  private syncAmbience() {
    const params = computePlanetSoundscape(
      this.currentPlanet.temperatureC,
      this.currentWeather,
      this.shipPos.y > 185,
    );
    soundEngine.updateAmbience(params, this.mode === 'playing');
  }

  public setMode(nextMode: EngineMode) {
    const prev = this.mode;
    this.mode = nextMode;
    if (nextMode === 'playing' && prev === 'title') {
      // Smoothly reset spawn orientation toward horizon landmark
      this.heldKeys.clear();
      this.mouseFireHeld = false;
      this.shipSpeed = 20;
    }
    if (nextMode !== 'playing') {
      this.heldKeys.clear();
      this.mouseFireHeld = false;
      this.miningBeamMesh.visible = false;
      this.sentinelBeamMesh.visible = false;
    }
    if (nextMode === 'hangar') {
      this.hangarYaw = 0.92;
      this.hangarPitch = 0.22;
      const dist = 8.4;
      this.camCurrentPos.set(
        this.shipPos.x + Math.sin(this.hangarYaw) * Math.cos(this.hangarPitch) * dist,
        this.shipPos.y + Math.sin(this.hangarPitch) * dist + 0.75,
        this.shipPos.z + Math.cos(this.hangarYaw) * Math.cos(this.hangarPitch) * dist,
      );
      this.camCurrentLook.set(this.shipPos.x, this.shipPos.y - 1.45, this.shipPos.z);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    }
    this.syncAmbience();
    this.pushTelemetryNow();
  }

  public rebuildShip(config: ShipCustomization) {
    this.shipConfig = config;
    this.shipStats = computeShipStats(config);
    const prevMax = Math.max(1, this.maxHullHp);
    const prevRatio = this.hullHp / prevMax;
    this.maxHullHp =
      this.shipStats.maxHullHp + (this.craftedUpgrades.has('reinforced_hull_core') ? 30 : 0);
    this.hullHp = Math.min(this.maxHullHp, Math.max(1, Math.round(prevRatio * this.maxHullHp)));

    if (this.ship) {
      this.scene.remove(this.ship.root);
      this.ship.dispose();
    }
    this.ship = buildCustomStarship(config, this.hullBumpMap, this.isSoftwareGl);
    this.ship.root.position.copy(this.shipPos);
    this.scene.add(this.ship.root);

    const eng = getEngineSpec(config.engine);
    this.miningBeamMat.color.set(eng.color);
    this.pushTelemetryNow();
  }

  private getNearestHabPodDistance(): number {
    if (!this.isLanded) return Infinity;
    let best = Infinity;
    for (const s of this.placedStructures) {
      if (isHabPodType(s.record.type)) {
        const d = Math.hypot(this.explorerPos.x - s.record.x, this.explorerPos.z - s.record.z);
        if (d < best) best = d;
      }
    }
    return best;
  }

  public hasNearestHabPodNearby(maxDist: number): boolean {
    return this.getNearestHabPodDistance() < maxDist;
  }

  public toggleHabPodEntry() {
    if (!this.isLanded || !this.world) return;
    if (this.insideHabPod) {
      const pod =
        this.placedStructures.find((s) => s.record.id === this.insidePodId) ??
        this.placedStructures.find((s) => isHabPodType(s.record.type));
      if (pod?.interior) {
        pod.interior.interiorLight.visible = false;
      }
      this.insideHabPod = false;
      this.insidePodId = null;
      if (pod) {
        const outDist = Math.max(7.4, STRUCTURE_COLLIDER_BOUNDS[pod.record.type].radius * 0.8 + 1.2);
        const ox = pod.record.x + Math.sin(pod.record.yaw) * outDist;
        const oz = pod.record.z + Math.cos(pod.record.yaw) * outDist;
        const oy = Math.max(
          this.sampleTerrainHeight(ox, oz),
          samplePlanetSurfaceWaterY(this.currentPlanet, ox, oz),
        );
        this.explorerPos.set(ox, oy, oz);
        this.explorerYaw = pod.record.yaw;
      }
      this.explorerSpeed = 0;
      this.explorerYawVel = 0;
      this.explorerVelY = 0;
      this.explorerAirborne = false;
      if (this.explorer) {
        this.explorer.root.position.copy(this.explorerPos);
        this.explorer.root.rotation.y = this.explorerYaw;
        this.explorer.root.visible = true;
      }
      this.camCurrentPos.set(
        this.explorerPos.x + Math.sin(this.explorerYaw) * 5.2,
        this.explorerPos.y + 2.45,
        this.explorerPos.z + Math.cos(this.explorerYaw) * 5.2,
      );
      this.camCurrentLook.set(
        this.explorerPos.x - Math.sin(this.explorerYaw) * 1.4,
        this.explorerPos.y + 1.28,
        this.explorerPos.z - Math.cos(this.explorerYaw) * 1.4,
      );
      this.callbacks.onEventToast('Exited Habitation Pod', 'discovery');
      soundEngine.playUiClick(300);
      this.pushTelemetryNow();
    } else {
      let nearestPod: BuiltStructure | null = null;
      let minDist = 10.5;
      for (const s of this.placedStructures) {
        if (isHabPodType(s.record.type)) {
          const d = Math.hypot(this.explorerPos.x - s.record.x, this.explorerPos.z - s.record.z);
          if (d < minDist) {
            minDist = d;
            nearestPod = s;
          }
        }
      }
      if (nearestPod) {
        this.insideHabPod = true;
        this.insidePodId = nearestPod.record.id;
        this.explorerSpeed = 0;
        this.explorerYawVel = 0;
        this.explorerVelY = 0;
        this.explorerAirborne = false;
        this.pickaxeSwinging = false;
        this.heldKeys.clear();
        this.mouseFireHeld = false;

        const interior = nearestPod.interior;
        const floorY = interior?.floorY ?? 0.52;
        const lx = interior?.entryLocalX ?? 0;
        const lz = interior?.entryLocalZ ?? 3.05;
        const cy = Math.cos(nearestPod.record.yaw);
        const sy = Math.sin(nearestPod.record.yaw);
        const wx = nearestPod.record.x + lx * cy + lz * sy;
        const wz = nearestPod.record.z - lx * sy + lz * cy;

        this.explorerPos.set(wx, nearestPod.record.y + floorY, wz);
        this.explorerYaw = nearestPod.record.yaw;
        if (interior) {
          interior.interiorLight.visible = true;
        }
        if (this.explorer) {
          this.explorer.root.position.copy(this.explorerPos);
          this.explorer.root.rotation.y = this.explorerYaw;
          this.explorer.root.visible = true;
        }
        // Snap camera cleanly inside the pod behind the astronaut so walls never occlude entry
        this.camCurrentPos.set(
          this.explorerPos.x + Math.sin(this.explorerYaw) * 1.15,
          this.explorerPos.y + 2.15,
          this.explorerPos.z + Math.cos(this.explorerYaw) * 1.15,
        );
        this.camCurrentLook.set(
          this.explorerPos.x - Math.sin(this.explorerYaw) * 1.35,
          this.explorerPos.y + 1.18,
          this.explorerPos.z - Math.cos(this.explorerYaw) * 1.35,
        );
        const podName = BUILDING_BLUEPRINTS[nearestPod.record.type].name;
        this.callbacks.onEventToast(
          `Entered ${podName} — Walk around [WASD] · Press [E] to exit.`,
          'discovery',
        );
        soundEngine.playUiClick(480);
        this.pushTelemetryNow();
      } else {
        this.callbacks.onEventToast('Move closer to a Habitation Pod to enter inside!', 'warning');
      }
    }
  }

  public toggleLanding() {
    if (this.insideHabPod) {
      this.callbacks.onEventToast('Press [E] to exit the Habitation Pod first.', 'warning');
      return;
    }
    if (this.isLanded && this.shipFuel <= 0) {
      this.callbacks.onEventToast(
        'Fuel tank empty (0/10 L)! Mine 5 Ferrite [Q] and craft Ship Fuel [G] to launch.',
        'warning',
      );
      return;
    }
    if (this.flightPhase === 'space' || this.shipPos.y > 185) {
      this.callbacks.onEventToast(
        'Enter planetary atmosphere before landing on the surface!',
        'warning',
      );
      return;
    }
    if (!this.world || this.landingAnim) return;

    const groundY = Math.max(
      this.sampleTerrainHeight( this.shipPos.x, this.shipPos.z),
      samplePlanetSurfaceWaterY(this.currentPlanet, this.shipPos.x, this.shipPos.z),
    );

    if (!this.isLanded) {
      // Smooth animated descent & touchdown before deploying explorer
      const targetPos = new THREE.Vector3(
        this.shipPos.x + Math.cos(this.shipYaw) * 4.2,
        groundY + 0.55,
        this.shipPos.z - Math.sin(this.shipYaw) * 4.2,
      );
      const parkGround = Math.max(
        this.sampleTerrainHeight( targetPos.x, targetPos.z),
        samplePlanetSurfaceWaterY(this.currentPlanet, targetPos.x, targetPos.z),
      );
      targetPos.y = parkGround + 0.55;

      this.landingAnim = {
        mode: 'land',
        t: 0,
        duration: 0.55,
        startPos: this.shipPos.clone(),
        targetPos,
        startYaw: this.shipYaw,
        startPitch: this.shipPitch,
        startRoll: this.shipRoll,
      };
      this.explorerPos.set(this.shipPos.x, groundY, this.shipPos.z);
      this.explorerYaw = this.shipYaw;
      soundEngine.playUiClick(360);
    } else {
      // Smooth animated boarding & vertical thruster liftoff
      if (this.explorer) this.explorer.root.visible = false;
      this.isLanded = false;
      const startPos = this.ship
        ? this.ship.root.position.clone()
        : new THREE.Vector3(this.explorerPos.x, groundY + 0.55, this.explorerPos.z);
      const targetPos = new THREE.Vector3(
        this.explorerPos.x,
        Math.max(
          groundY,
          samplePlanetSurfaceWaterY(this.currentPlanet, this.explorerPos.x, this.explorerPos.z),
        ) + 14,
        this.explorerPos.z,
      );
      this.shipPos.copy(startPos);
      this.landingAnim = {
        mode: 'takeoff',
        t: 0,
        duration: 0.48,
        startPos,
        targetPos,
        startYaw: this.explorerYaw,
        startPitch: 0,
        startRoll: 0,
      };
      this.particles.spawnBurst(
        startPos.x,
        groundY + 0.4,
        startPos.z,
        '#38bdf8',
        16,
        11,
        1.1,
      );
      soundEngine.playUiClick(580);
      this.callbacks.onEventToast('Igniting launch thrusters...', 'info');
    }
    this.pushTelemetryNow();
  }

  private updateLandingTransition(dt: number) {
    if (!this.landingAnim || !this.ship) return;
    this.miningBeamMesh.visible = false;
    const anim = this.landingAnim;
    anim.t = Math.min(1, anim.t + dt / anim.duration);
    // Smooth cubic in-out easing
    const s = anim.t < 0.5
      ? 4 * anim.t * anim.t * anim.t
      : 1 - Math.pow(-2 * anim.t + 2, 3) / 2;

    this.shipPos.lerpVectors(anim.startPos, anim.targetPos, s);
    this.shipYaw = anim.startYaw;
    this.shipPitch = THREE.MathUtils.lerp(anim.startPitch, anim.mode === 'takeoff' ? -0.05 : 0, s);
    this.shipRoll = THREE.MathUtils.lerp(anim.startRoll, 0, s);
    this.animateShipTransform(dt, anim.mode === 'takeoff');

    if (anim.mode === 'land' && Math.random() < 0.75) {
      this.particles.spawn(
        this.shipPos.x + (Math.random() - 0.5) * 2.4,
        this.shipPos.y - 0.3,
        this.shipPos.z + (Math.random() - 0.5) * 2.4,
        (Math.random() - 0.5) * 6,
        1.2 + Math.random() * 2,
        (Math.random() - 0.5) * 6,
        this.currentPlanet.biome.groundHigh,
        0.55,
        0.4,
      );
    }

    if (anim.t >= 1) {
      if (anim.mode === 'land') {
        this.isLanded = true;
        this.explorerWalkBlend = 0;
        this.explorerSpeed = 0;
        this.explorerVelY = 0;
        this.explorerAirborne = false;
        const groundY = Math.max(
          this.sampleTerrainHeight( this.explorerPos.x, this.explorerPos.z),
          samplePlanetSurfaceWaterY(this.currentPlanet, this.explorerPos.x, this.explorerPos.z),
        );
        this.explorerPos.y = groundY;
        this.explorerPeakY = groundY;
        if (this.explorer) {
          this.explorer.root.position.copy(this.explorerPos);
          this.explorer.root.rotation.y = this.explorerYaw;
          this.explorer.root.visible = true;
        }
        this.ship.root.position.copy(anim.targetPos);
        this.ship.root.rotation.set(0, anim.startYaw, 0);
        for (const flame of this.ship.thrusterFlames) {
          flame.scale.set(0.18, 0.18, 0.14);
        }
        this.particles.spawnBurst(
          anim.targetPos.x,
          anim.targetPos.y - 0.3,
          anim.targetPos.z,
          this.currentPlanet.biome.groundHigh,
          18,
          10,
          0.95,
        );
        this.callbacks.onEventToast(
          'Landed on planet surface. Hold [Shift] to boot Jetpack or [E] to board',
          'discovery',
        );
      } else {
        this.shipSpeed = 22;
        this.shipYawVel = 0;
        this.shipPitchVel = 0;
        this.callbacks.onEventToast('Airborne — upward & away!', 'info');
      }
      this.landingAnim = null;
      this.pushTelemetryNow();
    }
  }

  private updateExplorer(dt: number) {
    if (!this.isLanded || !this.explorer) return;

    // Inside Habitation Pod: full interior walking & turning constrained within pod walls and furniture
    if (this.insideHabPod) {
      const pod = this.placedStructures.find((s) => s.record.id === this.insidePodId);
      if (!pod || !pod.interior) {
        this.insideHabPod = false;
        this.insidePodId = null;
      } else {
        const interior = pod.interior;
        const isSprinting = this.heldKeys.has('KeyB') && this.boostEnergy > 4;
        if (isSprinting) {
          this.boostEnergy = Math.max(0, this.boostEnergy - dt * 12);
        } else {
          this.boostEnergy = Math.min(100, this.boostEnergy + dt * 20);
        }

        const turnRate = 3.6;
        const moveFwd = this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp');
        const moveBack = this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown');
        const turnLeft = this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft');
        const turnRight = this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight');

        let turnInput = 0;
        if (turnLeft) turnInput += 1;
        if (turnRight) turnInput -= 1;
        this.explorerYawVel = THREE.MathUtils.damp(this.explorerYawVel, turnInput * turnRate, 13, dt);
        this.explorerYaw += this.explorerYawVel * dt;

        let moveDir = 0;
        if (moveFwd) moveDir += 1;
        if (moveBack) moveDir -= 1;

        const walkSpeed = isSprinting ? 7.2 : 4.8;
        this.explorerSpeed = THREE.MathUtils.damp(this.explorerSpeed, moveDir * walkSpeed, 12, dt);

        if (Math.abs(this.explorerSpeed) > 0.03) {
          _forward.set(-Math.sin(this.explorerYaw), 0, -Math.cos(this.explorerYaw));
          this.explorerPos.addScaledVector(_forward, this.explorerSpeed * dt);
        }

        // Constrain explorer inside the pod's circular floor & around any central fixture
        let dx = this.explorerPos.x - pod.record.x;
        let dz = this.explorerPos.z - pod.record.z;
        const radial = Math.hypot(dx, dz);
        if (radial > interior.walkRadius) {
          const scale = interior.walkRadius / radial;
          dx *= scale;
          dz *= scale;
        }
        if (interior.centerObstacleRadius > 0) {
          const minCenterR = interior.centerObstacleRadius + 0.52;
          const postR = Math.hypot(dx, dz);
          if (postR < minCenterR) {
            if (postR < 0.01) {
              dx = 0;
              dz = minCenterR;
            } else {
              const scale = minCenterR / postR;
              dx *= scale;
              dz *= scale;
            }
          }
        }
        this.explorerPos.set(pod.record.x + dx, pod.record.y + interior.floorY, pod.record.z + dz);
        this.explorerVelY = 0;
        this.explorerAirborne = false;
        this.pickaxeSwinging = false;
        this.miningBeamMesh.visible = false;

        this.explorer.root.position.copy(this.explorerPos);
        this.explorer.root.rotation.y = this.explorerYaw;

        const speedMag = Math.abs(this.explorerSpeed);
        const targetBlend = THREE.MathUtils.clamp(speedMag / 4.8, 0, 1.35);
        this.explorerWalkBlend = THREE.MathUtils.damp(this.explorerWalkBlend, targetBlend, 11, dt);
        const walkWeight = Math.min(1, this.explorerWalkBlend);
        const sprintWeight = Math.max(0, this.explorerWalkBlend - 0.9) * 1.4;
        const strideCycle = this.elapsed * (isSprinting ? 14.5 : 10.0);
        const legSwing = Math.sin(strideCycle) * (0.58 * walkWeight + 0.14 * sprintWeight);
        this.explorer.leftLeg.rotation.x = legSwing;
        this.explorer.rightLeg.rotation.x = -legSwing;
        this.explorer.leftArm.rotation.x = -legSwing * 0.78;
        this.explorer.rightArm.rotation.x = 0.28 + legSwing * 0.35;
        this.explorer.rightArm.rotation.z = -0.14;
        this.explorer.bodyRig.position.y = Math.abs(Math.sin(strideCycle)) * 0.08 * walkWeight;
        this.explorer.bodyRig.rotation.x = THREE.MathUtils.damp(
          this.explorer.bodyRig.rotation.x,
          moveDir > 0 ? -0.05 : moveDir < 0 ? 0.05 : 0,
          9,
          dt,
        );
        this.explorer.bodyRig.rotation.z = THREE.MathUtils.damp(
          this.explorer.bodyRig.rotation.z,
          -this.explorerYawVel * 0.03,
          9,
          dt,
        );
        this.explorer.upperBodyGroup.position.y = 0.84 + Math.sin(this.elapsed * 2.4) * 0.014 * (1 - walkWeight);
        this.explorer.upperBodyGroup.rotation.y = -Math.sin(strideCycle) * 0.12 * walkWeight;
        this.explorer.headGroup.rotation.y = THREE.MathUtils.damp(
          this.explorer.headGroup.rotation.y,
          walkWeight < 0.15 ? Math.sin(this.elapsed * 0.9) * 0.18 : -this.explorerYawVel * 0.08,
          7,
          dt,
        );
        this.explorer.headGroup.rotation.x = THREE.MathUtils.damp(
          this.explorer.headGroup.rotation.x,
          0.03 * walkWeight,
          7,
          dt,
        );
        for (const flame of this.explorer.jetpackFlames) {
          flame.scale.set(0.2, 0.1, 0.2);
        }
        return;
      }
    }

    // On foot: B sprints on ground, whereas Shift ALWAYS boots up the Jetpack for aerial flight!
    const isSprinting = this.heldKeys.has('KeyB') && this.boostEnergy > 4;
    const shiftHeld = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');

    const groundY = this.sampleTerrainHeight(
      this.explorerPos.x,
      this.explorerPos.z,
    );
    const oceanY = samplePlanetSurfaceWaterY(
      this.currentPlanet,
      this.explorerPos.x,
      this.explorerPos.z,
    );
    const waterDepthAtGround = Math.max(0, oceanY - groundY);
    const inWaterPool = waterDepthAtGround > 0.35;
    const floorY = inWaterPool
      ? Math.max(groundY + 0.15, oceanY - 0.62 + Math.sin(this.elapsed * 3.4) * 0.08)
      : groundY;
    const isGroundedNow = this.explorerPos.y <= floorY + 0.18 && this.explorerVelY <= 0.25;

    const jpDt =
      shiftHeld &&
      this.jetpackState.status !== 'overheated' &&
      this.craftedUpgrades.has('jetpack_mk2')
        ? dt * 0.65
        : dt;
    const jp = stepJetpackState({
      state: this.jetpackState,
      shiftHeld,
      isGrounded: isGroundedNow,
      dt: jpDt,
    });
    this.jetpackState = jp.nextState;

    if (jp.justBooted) {
      soundEngine.playUiClick(520);
      this.particles.spawnBurst(
        this.explorerPos.x,
        this.explorerPos.y + 0.9,
        this.explorerPos.z,
        '#38bdf8',
        12,
        7,
        0.5,
      );
      this.callbacks.onEventToast('Jetpack ignited! (10s max burn before overheat)', 'info');
    }
    if (jp.justOverheated) {
      soundEngine.playDamageHit();
      this.particles.spawnBurst(
        this.explorerPos.x,
        this.explorerPos.y + 0.9,
        this.explorerPos.z,
        '#f97316',
        18,
        11,
        0.85,
      );
      this.callbacks.onEventToast(
        'JETPACK OVERHEATED & OFFLINE! Recharging 20s — brace for landing!',
        'warning',
      );
    }
    if (jp.justRecharged) {
      soundEngine.playRepairChime();
      this.callbacks.onEventToast('Jetpack recharged! Hold [Shift] to fly again.', 'discovery');
    }

    if (isSprinting && isGroundedNow && !jp.isThrusting) {
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 18);
    } else {
      this.boostEnergy = Math.min(100, this.boostEnergy + dt * 20);
    }

    const turnRate = 3.6;
    const moveFwd = this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp');
    const moveBack = this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown');
    const turnLeft = this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft');
    const turnRight = this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight');

    let turnInput = 0;
    if (turnLeft) turnInput += 1;
    if (turnRight) turnInput -= 1;
    this.explorerYawVel = THREE.MathUtils.damp(this.explorerYawVel, turnInput * turnRate, 13, dt);
    this.explorerYaw += this.explorerYawVel * dt;

    let moveDir = 0;
    if (moveFwd) moveDir += 1;
    if (moveBack) moveDir -= 1;

    const airborneOrFlying = !isGroundedNow || jp.isThrusting;
    const swimmingNow = inWaterPool && !jp.isThrusting && this.explorerPos.y <= oceanY + 0.15;

    const rebreatherBonus =
      (this.craftedUpgrades.has('deep_rebreather') ? 1.25 : 1.0) *
      (this.craftedUpgrades.has('exo_swim_fins') ? 1.45 : 1.0);
    const groundGripBonus = this.craftedUpgrades.has('gravity_boots') ? 1.15 : 1.0;
    const moveSpeedBase = swimmingNow
      ? (isSprinting ? 8.8 : 4.6) * rebreatherBonus
      : airborneOrFlying
        ? 10.6
        : (isSprinting ? 11.2 : 6.0) * groundGripBonus;
    const targetSpeed = moveDir * moveSpeedBase;
    this.explorerSpeed = THREE.MathUtils.damp(this.explorerSpeed, targetSpeed, 11, dt);

    if (Math.abs(this.explorerSpeed) > 0.05) {
      _forward.set(-Math.sin(this.explorerYaw), 0, -Math.cos(this.explorerYaw));
      this.explorerPos.addScaledVector(_forward, this.explorerSpeed * dt);
    }

    this.resolveExplorerCollisions();

    // Vertical Jetpack Thrust + Gravity + Fall Damage Touchdown
    const postGroundY = this.sampleTerrainHeight(
      this.explorerPos.x,
      this.explorerPos.z,
    );
    const postOceanY = samplePlanetSurfaceWaterY(
      this.currentPlanet,
      this.explorerPos.x,
      this.explorerPos.z,
    );
    const postWaterDepth = Math.max(0, postOceanY - postGroundY);
    const postInWater = postWaterDepth > 0.35;
    const postFloorY = postInWater
      ? Math.max(postGroundY + 0.15, postOceanY - 0.62 + Math.sin(this.elapsed * 3.4) * 0.08)
      : postGroundY;

    if (jp.isThrusting) {
      this.explorerAirborne = true;
      const targetClimb = 11.4 * jp.thrustPower;
      this.explorerVelY = THREE.MathUtils.damp(this.explorerVelY, targetClimb, 7.5, dt);
      this.explorerPos.y += this.explorerVelY * dt;
      this.explorerPeakY = Math.max(this.explorerPeakY, this.explorerPos.y);
    } else if (this.explorerPos.y > postFloorY + 0.06 || this.explorerVelY > 0.1) {
      this.explorerAirborne = true;
      this.explorerPeakY = Math.max(this.explorerPeakY, this.explorerPos.y);
      this.explorerVelY = Math.max(-38, this.explorerVelY - 22.0 * dt);
      this.explorerPos.y += this.explorerVelY * dt;

      if (this.explorerPos.y <= postFloorY) {
        const fallHeightM = Math.max(0, this.explorerPeakY - postFloorY);
        const impactSpeed = Math.abs(this.explorerVelY);
        this.explorerPos.y = postFloorY;
        this.explorerVelY = 0;
        this.explorerAirborne = false;
        this.explorerPeakY = postFloorY;

        const fall = evaluateFallDamage({
          fallHeightM,
          impactSpeed,
          landedInWater: postInWater,
          wasOverheated: this.jetpackState.status === 'overheated',
        });
        const fallDmg = this.craftedUpgrades.has('quantum_stabilizer')
          ? Math.round(fall.damage * 0.6)
          : fall.damage;
        if (fallDmg > 0) {
          this.applyExplorerDamage(
            fallDmg,
            this.jetpackState.status === 'overheated'
              ? `Fall Damage — Jetpack Overheated (${Math.round(fallHeightM)}m drop)`
              : `Fall Impact (${Math.round(fallHeightM)}m drop)`,
          );
          if (this.mode !== 'playing') return;
        }
      }
    } else {
      this.explorerPos.y = postFloorY;
      this.explorerVelY = 0;
      this.explorerPeakY = postFloorY;
      this.explorerAirborne = false;
    }

    this.explorer.root.position.copy(this.explorerPos);
    this.explorer.root.rotation.y = this.explorerYaw;

    // Strictly hide any ship laser beam when on foot — explorer uses Minecraft-style Pickaxe with Q!
    this.miningBeamMesh.visible = false;

    const swingHeld = this.heldKeys.has('KeyQ') || this.mouseFireHeld;
    if (swingHeld && !this.pickaxeSwinging) {
      this.pickaxeSwinging = true;
      this.pickaxeSwingPhase = 0;
      this.pickaxeHitApplied = false;
    }

    if (this.pickaxeSwinging) {
      this.pickaxeSwingPhase += dt / 0.34;
      if (this.pickaxeSwingPhase >= 0.45 && !this.pickaxeHitApplied) {
        this.pickaxeHitApplied = true;
        this.performPickaxeStrike();
      }
      if (this.pickaxeSwingPhase >= 1) {
        if (swingHeld) {
          this.pickaxeSwingPhase -= 1;
          this.pickaxeHitApplied = false;
        } else {
          this.pickaxeSwinging = false;
          this.pickaxeSwingPhase = 0;
          this.pickaxeHitApplied = false;
        }
      }
    }

    // Compute Minecraft-style downward pickaxe chop angle
    let swingArmRotX = 0;
    let swingArmRotZ = -0.14;
    let swingWristRotX = 0.55;
    let swingTorsoYaw = 0;
    if (this.pickaxeSwinging) {
      const p = this.pickaxeSwingPhase;
      if (p < 0.28) {
        const up = p / 0.28;
        swingArmRotX = THREE.MathUtils.lerp(0.42, 2.08, up);
        swingArmRotZ = THREE.MathUtils.lerp(-0.14, -0.34, up);
        swingWristRotX = THREE.MathUtils.lerp(0.55, 0.28, up);
        swingTorsoYaw = THREE.MathUtils.lerp(0, -0.16, up);
      } else if (p < 0.64) {
        const down = (p - 0.28) / 0.36;
        const eased = 1 - (1 - down) * (1 - down);
        swingArmRotX = THREE.MathUtils.lerp(2.08, 0.22, eased);
        swingArmRotZ = THREE.MathUtils.lerp(-0.34, 0.14, eased);
        swingWristRotX = THREE.MathUtils.lerp(0.28, 0.92, eased);
        swingTorsoYaw = THREE.MathUtils.lerp(-0.16, 0.22, eased);
      } else {
        const rec = (p - 0.64) / 0.36;
        swingArmRotX = THREE.MathUtils.lerp(0.22, 0.42, rec);
        swingArmRotZ = THREE.MathUtils.lerp(0.14, -0.14, rec);
        swingWristRotX = THREE.MathUtils.lerp(0.92, 0.55, rec);
        swingTorsoYaw = THREE.MathUtils.lerp(0.22, 0, rec);
      }
    }

    // Blended idle -> walk -> sprint OR swimming OR airborne jetpack articulated animation
    const speedMag = Math.abs(this.explorerSpeed);
    const targetBlend = THREE.MathUtils.clamp(speedMag / 6.0, 0, 1.5);
    this.explorerWalkBlend = THREE.MathUtils.damp(this.explorerWalkBlend, targetBlend, 10, dt);
    const walkWeight = Math.min(1, this.explorerWalkBlend);
    const sprintWeight = Math.max(0, this.explorerWalkBlend - 0.9) * 1.4;

    if (swimmingNow && !this.explorerAirborne) {
      const swimCycle = this.elapsed * (speedMag > 0.5 ? 9.5 : 4.2);
      const kickAmp = speedMag > 0.5 ? 0.65 : 0.25;
      this.explorer.leftLeg.rotation.x = Math.sin(swimCycle) * kickAmp;
      this.explorer.rightLeg.rotation.x = -Math.sin(swimCycle) * kickAmp;

      // Lean body horizontally into swimming stroke
      this.explorer.bodyRig.position.y = 0.42 + Math.sin(swimCycle * 0.5) * 0.05;
      this.explorer.bodyRig.rotation.x = THREE.MathUtils.damp(
        this.explorer.bodyRig.rotation.x,
        -1.08,
        8,
        dt,
      );
      this.explorer.bodyRig.rotation.z = THREE.MathUtils.damp(
        this.explorer.bodyRig.rotation.z,
        -this.explorerYawVel * 0.05 + Math.sin(swimCycle) * 0.08,
        8,
        dt,
      );
      this.explorer.upperBodyGroup.position.y = 0.84;
      this.explorer.upperBodyGroup.rotation.y = Math.sin(swimCycle) * 0.18 + swingTorsoYaw;
      this.explorer.headGroup.rotation.x = THREE.MathUtils.damp(
        this.explorer.headGroup.rotation.x,
        0.72,
        8,
        dt,
      );
      this.explorer.headGroup.rotation.y = THREE.MathUtils.damp(
        this.explorer.headGroup.rotation.y,
        -this.explorerYawVel * 0.06,
        8,
        dt,
      );

      this.explorer.leftArm.rotation.x = 0.55 + Math.sin(swimCycle) * 1.05;
      this.explorer.rightArm.rotation.x = this.pickaxeSwinging
        ? swingArmRotX
        : 0.55 - Math.sin(swimCycle) * 1.05;
      this.explorer.rightArm.rotation.z = this.pickaxeSwinging ? swingArmRotZ : -0.14;
      this.explorer.pickaxeGroup.rotation.x = swingWristRotX;

      for (const flame of this.explorer.jetpackFlames) {
        flame.scale.set(0.3, 0.2, 0.3);
      }

      // Surface water ripples & bubbles while swimming
      this.swimSplashCarry += (speedMag > 0.5 ? 14 : 4) * dt;
      const splashes = Math.floor(this.swimSplashCarry);
      this.swimSplashCarry -= splashes;
      for (let i = 0; i < splashes; i++) {
        this.particles.spawn(
          this.explorerPos.x + (Math.random() - 0.5) * 0.9,
          oceanY + 0.08,
          this.explorerPos.z + (Math.random() - 0.5) * 0.9,
          (Math.random() - 0.5) * 2.2,
          0.9 + Math.random() * 1.4,
          (Math.random() - 0.5) * 2.2,
          '#bae6fd',
          0.35,
          0.42,
        );
      }
    } else if (this.explorerAirborne || jp.isThrusting) {
      // Airborne jetpack flight pose: tucked knees, leaned chest, huge thruster flames
      this.explorer.leftLeg.rotation.x = THREE.MathUtils.damp(
        this.explorer.leftLeg.rotation.x,
        0.38 + Math.sin(this.elapsed * 8) * 0.08,
        9,
        dt,
      );
      this.explorer.rightLeg.rotation.x = THREE.MathUtils.damp(
        this.explorer.rightLeg.rotation.x,
        -0.18 + Math.cos(this.elapsed * 8) * 0.08,
        9,
        dt,
      );
      this.explorer.bodyRig.position.y = 0.06;
      this.explorer.bodyRig.rotation.x = THREE.MathUtils.damp(
        this.explorer.bodyRig.rotation.x,
        moveDir > 0 ? -0.24 : moveDir < 0 ? 0.14 : -0.06,
        7,
        dt,
      );
      this.explorer.bodyRig.rotation.z = THREE.MathUtils.damp(
        this.explorer.bodyRig.rotation.z,
        -this.explorerYawVel * 0.07,
        8,
        dt,
      );
      this.explorer.upperBodyGroup.position.y = 0.84;
      this.explorer.upperBodyGroup.rotation.y = swingTorsoYaw;
      this.explorer.headGroup.rotation.x = THREE.MathUtils.damp(
        this.explorer.headGroup.rotation.x,
        jp.isThrusting ? -0.1 : 0.18,
        8,
        dt,
      );
      this.explorer.headGroup.rotation.y = THREE.MathUtils.damp(
        this.explorer.headGroup.rotation.y,
        -this.explorerYawVel * 0.08,
        8,
        dt,
      );
      this.explorer.leftArm.rotation.x = -0.35 + Math.sin(this.elapsed * 9) * 0.12;
      if (this.pickaxeSwinging) {
        this.explorer.rightArm.rotation.x = swingArmRotX;
        this.explorer.rightArm.rotation.z = swingArmRotZ;
        this.explorer.pickaxeGroup.rotation.x = swingWristRotX;
      } else {
        this.explorer.rightArm.rotation.x = 0.3;
        this.explorer.rightArm.rotation.z = -0.18;
        this.explorer.pickaxeGroup.rotation.x = 0.55;
      }

      if (jp.isThrusting) {
        const jetHeight = 2.0 + Math.sin(this.elapsed * 42) * 0.42;
        for (const flame of this.explorer.jetpackFlames) {
          flame.scale.set(1.35, jetHeight, 1.35);
        }
        _forward.set(-Math.sin(this.explorerYaw), 0, -Math.cos(this.explorerYaw));
        for (let i = 0; i < 2; i++) {
          this.particles.spawn(
            this.explorerPos.x - _forward.x * 0.34 + (Math.random() - 0.5) * 0.36,
            this.explorerPos.y + 0.78,
            this.explorerPos.z - _forward.z * 0.34 + (Math.random() - 0.5) * 0.36,
            (Math.random() - 0.5) * 2.2,
            -6.5 - Math.random() * 2.5,
            (Math.random() - 0.5) * 2.2,
            this.jetpackState.fuelSec < 2.5 ? '#f97316' : '#38bdf8',
            0.55,
            0.35,
          );
        }
      } else {
        for (const flame of this.explorer.jetpackFlames) {
          flame.scale.set(0.32, 0.15, 0.32);
        }
        if (this.jetpackState.status === 'overheated' && Math.random() < 0.65) {
          this.particles.spawn(
            this.explorerPos.x + (Math.random() - 0.5) * 0.35,
            this.explorerPos.y + 1.0,
            this.explorerPos.z + (Math.random() - 0.5) * 0.35,
            (Math.random() - 0.5) * 1.6,
            1.4,
            (Math.random() - 0.5) * 1.6,
            '#ef4444',
            0.5,
            0.48,
          );
        }
      }
    } else {
      const strideRate = isSprinting ? 17.5 : 11.5;
      const strideCycle = this.elapsed * strideRate;

      const legAmp = 0.62 * walkWeight + 0.18 * sprintWeight;
      const legSwing = Math.sin(strideCycle) * legAmp;
      this.explorer.leftLeg.rotation.x = legSwing;
      this.explorer.rightLeg.rotation.x = -legSwing;

      // Upper body torso counter-twist, breathing & dynamic sprint lean
      const idleBreath = Math.sin(this.elapsed * 2.5) * 0.015 * (1 - walkWeight);
      const strideBob = Math.abs(Math.sin(strideCycle)) * 0.095 * walkWeight;
      this.explorer.bodyRig.position.y = strideBob;
      this.explorer.bodyRig.rotation.x = THREE.MathUtils.damp(
        this.explorer.bodyRig.rotation.x,
        moveDir > 0 ? -(0.06 + sprintWeight * 0.14) : moveDir < 0 ? 0.06 : 0,
        9,
        dt,
      );
      this.explorer.bodyRig.rotation.z = THREE.MathUtils.damp(
        this.explorer.bodyRig.rotation.z,
        -this.explorerYawVel * 0.035,
        9,
        dt,
      );

      this.explorer.upperBodyGroup.position.y = 0.84 + idleBreath;
      this.explorer.upperBodyGroup.rotation.y =
        -Math.sin(strideCycle) * 0.14 * walkWeight + swingTorsoYaw;

      // Curious idle head scan vs focused forward gaze while moving/turning
      const targetHeadYaw =
        walkWeight < 0.15
          ? Math.sin(this.elapsed * 0.85) * 0.22
          : -this.explorerYawVel * 0.09;
      const targetHeadPitch =
        walkWeight < 0.15
          ? Math.sin(this.elapsed * 1.35) * 0.07
          : 0.05 * walkWeight;
      this.explorer.headGroup.rotation.y = THREE.MathUtils.damp(
        this.explorer.headGroup.rotation.y,
        targetHeadYaw,
        7,
        dt,
      );
      this.explorer.headGroup.rotation.x = THREE.MathUtils.damp(
        this.explorer.headGroup.rotation.x,
        targetHeadPitch,
        7,
        dt,
      );

      this.explorer.leftArm.rotation.x = -legSwing * 0.82 - idleBreath * 1.2;
      if (this.pickaxeSwinging) {
        this.explorer.rightArm.rotation.x = swingArmRotX;
        this.explorer.rightArm.rotation.z = swingArmRotZ;
        this.explorer.pickaxeGroup.rotation.x = swingWristRotX;
      } else {
        this.explorer.rightArm.rotation.x = THREE.MathUtils.damp(
          this.explorer.rightArm.rotation.x,
          0.36 + legSwing * 0.34,
          12,
          dt,
        );
        this.explorer.rightArm.rotation.z = THREE.MathUtils.damp(
          this.explorer.rightArm.rotation.z,
          -0.14,
          12,
          dt,
        );
        this.explorer.pickaxeGroup.rotation.x = THREE.MathUtils.damp(
          this.explorer.pickaxeGroup.rotation.x,
          0.55,
          12,
          dt,
        );
      }

      // Jetpack pilot flare vs overheated smoke on ground
      const isOverheated = this.jetpackState.status === 'overheated';
      const jetScale = isOverheated
        ? 0.1
        : isSprinting
          ? 1.15 + Math.sin(this.elapsed * 30) * 0.22
          : walkWeight > 0.1
            ? 0.45 + Math.sin(this.elapsed * 18) * 0.08
            : 0.26;
      for (const flame of this.explorer.jetpackFlames) {
        flame.scale.set(isOverheated ? 0.2 : 0.72, jetScale, isOverheated ? 0.2 : 0.72);
      }

      if (isOverheated && Math.random() < 0.4) {
        this.particles.spawn(
          this.explorerPos.x + (Math.random() - 0.5) * 0.28,
          this.explorerPos.y + 1.0,
          this.explorerPos.z + (Math.random() - 0.5) * 0.28,
          (Math.random() - 0.5) * 1.2,
          1.4,
          (Math.random() - 0.5) * 1.2,
          '#64748b',
          0.42,
          0.5,
        );
      }
    }
  }

  public warpToPlanet(planet: PlanetSpec) {
    this.launchSpaceTransit(planet, true);
  }

  public teleportToPlanet(planetSeedCode: string, structureId?: string): boolean {
    const system = generateStarSystem('BOB-EUCLID-1', 0, 0);
    const targetPlanet = system.planets.find((p) => p.seedCode === planetSeedCode);
    if (!targetPlanet) return false;

    const wasLanded = this.isLanded;
    this.landingAnim = null;
    this.insideHabPod = false;
    this.insidePodId = null;

    if (this.flightPhase === 'space') {
      if (this.spaceTransit) {
        this.scene.remove(this.spaceTransit.root);
        this.spaceTransit.dispose();
        this.spaceTransit = null;
      }
      this.transitTargetPlanet = null;
      this.flightPhase = 'planet';
      this.entryTimer = 0;
    }

    if (planetSeedCode !== this.currentPlanet.seedCode || !this.world) {
      this.planetsVisited += 1;
      this.loadPlanetWorld(targetPlanet, false);
      this.callbacks.onPlanetChanged?.(targetPlanet);
    }

    const teleporter =
      (structureId
        ? this.placedStructures.find((s) => s.record.id === structureId)
        : undefined) ??
      this.placedStructures.find((s) => s.record.type === 'planet_teleporter');
    if (!teleporter) return false;

    const tx = teleporter.record.x;
    const ty = teleporter.record.y;
    const tz = teleporter.record.z;
    const padX = tx + 5.2;
    const padZ = tz + 5.2;
    const padGroundY = Math.max(
      this.sampleTerrainHeight(padX, padZ),
      samplePlanetSurfaceWaterY(this.currentPlanet, padX, padZ),
    );

    if (wasLanded) {
      this.isLanded = true;
      this.explorerPos.set(padX, padGroundY, padZ);
      this.explorerPeakY = padGroundY;
      this.explorerVelY = 0;
      this.explorerAirborne = false;
      this.explorerSpeed = 0;
      this.explorerYawVel = 0;
      this.explorerYaw = Math.atan2(-(tx - padX), -(tz - padZ));

      const shipParkX = tx + 11.5;
      const shipParkZ = tz + 11.5;
      const shipGroundY = Math.max(
        this.sampleTerrainHeight(shipParkX, shipParkZ),
        samplePlanetSurfaceWaterY(this.currentPlanet, shipParkX, shipParkZ),
      );
      this.shipPos.set(shipParkX, shipGroundY + 0.55, shipParkZ);
      this.shipPitch = 0;
      this.shipRoll = 0;
      if (this.ship) {
        this.ship.root.position.copy(this.shipPos);
        this.ship.root.rotation.set(0, this.shipYaw, 0);
      }
      if (this.explorer) {
        this.explorer.root.position.copy(this.explorerPos);
        this.explorer.root.rotation.y = this.explorerYaw;
        this.explorer.root.visible = true;
      }
      this.camCurrentPos.set(
        padX + Math.sin(this.explorerYaw) * 5.6,
        padGroundY + 2.5,
        padZ + Math.cos(this.explorerYaw) * 5.6,
      );
      this.camCurrentLook.set(tx, ty + 2.2, tz);
    } else {
      this.isLanded = false;
      if (this.explorer) this.explorer.root.visible = false;
      this.shipPos.set(padX, Math.max(padGroundY + 14, ty + 14), padZ);
      this.shipYaw = 0;
      this.shipPitch = -0.04;
      this.shipRoll = 0;
      this.shipYawVel = 0;
      this.shipPitchVel = 0;
      this.shipSpeed = 16;
      if (this.ship) {
        this.ship.root.position.copy(this.shipPos);
        this.ship.root.rotation.set(this.shipPitch, this.shipYaw, 0);
      }
      this.camCurrentPos.set(this.shipPos.x, this.shipPos.y + 3.8, this.shipPos.z + 10.6);
      this.camCurrentLook.set(this.shipPos.x, this.shipPos.y - 1.5, this.shipPos.z - 16);
    }

    this.warpTimer = 0.75;
    this.borderWarpCooldown = 3.0;
    this.trauma = 0.25;
    soundEngine.playWarpJump();
    this.particles.spawnBurst(tx, ty + 3.2, tz, '#a855f7', 28, 16, 1.3);
    this.particles.spawnBurst(padX, padGroundY + 1.5, padZ, '#e879f9', 18, 12, 1.0);
    this.callbacks.onEventToast(
      `Teleported to ${this.currentPlanet.name} via Planet Teleporter!`,
      'discovery',
    );
    this.pushTelemetryNow();
    return true;
  }

  private warpAcrossBorder() {
    const system = generateStarSystem('BOB-EUCLID-1', 0, 0);
    const allPlanets = system.planets;
    const idx = allPlanets.findIndex((p) => p.seedCode === this.currentPlanet.seedCode);
    const nextPlanet =
      allPlanets.length > 1
        ? allPlanets[(idx + 1) % allPlanets.length]
        : allPlanets[0];
    if (!nextPlanet || nextPlanet.seedCode === this.currentPlanet.seedCode) return;

    this.launchSpaceTransit(nextPlanet, false);
  }

  private launchSpaceTransit(targetPlanet: PlanetSpec, fromWarpMap: boolean) {
    soundEngine.playWarpJump();
    this.landingAnim = null;
    this.isLanded = false;
    if (this.explorer) this.explorer.root.visible = false;

    this.flightPhase = 'space';
    this.transitTargetPlanet = targetPlanet;
    this.transitStartDist = fromWarpMap ? 200 : 290;
    this.warpTimer = 0.85;
    this.borderWarpCooldown = 4.0;
    this.trauma = 0.42;

    if (this.world) this.world.root.visible = false;
    this.buildingGroup.visible = false;
    this.shipShadowDisc.visible = false;

    if (this.spaceTransit) {
      this.scene.remove(this.spaceTransit.root);
      this.spaceTransit.dispose();
    }
    this.spaceTransit = buildSpaceTransitScene(
      targetPlanet,
      this.transitStartDist,
      this.renderer.capabilities.getMaxAnisotropy(),
      this.isSoftwareGl,
    );
    this.scene.add(this.spaceTransit.root);

    this.scene.background = new THREE.Color('#030611');
    this.scene.fog = new THREE.FogExp2('#030611', 0.00045);

    this.shipPos.set(0, 6, 0);
    this.shipYaw = 0;
    this.shipPitch = 0;
    this.shipRoll = 0;
    this.shipYawVel = 0;
    this.shipPitchVel = 0;
    this.shipSpeed = fromWarpMap ? 58 : 44;

    this.syncAmbience();
    this.callbacks.onEventToast(
      `Deep Space Transit -> Fly toward ${targetPlanet.name} (${targetPlanet.biome.label}) · Hold B to Hyper-Boost`,
      'discovery',
    );
    this.pushTelemetryNow();
  }

  public buildStructure(type: StructureType): boolean {
    const stock = {
      ferrite: this.ferrite,
      tritium: this.tritium,
      quantum: this.quantum,
      copper: this.copper,
      gold: this.gold,
      uranium: this.uranium,
      wood: this.wood,
    };
    if (!canAffordStructure(stock, type)) {
      this.callbacks.onEventToast(
        'Insufficient resources — harvest ores, trees, rocks, or asteroids first!',
        'warning',
      );
      return false;
    }

    const updated = deductBuildCost(stock, type);
    this.ferrite = updated.ferrite;
    this.tritium = updated.tritium;
    this.quantum = updated.quantum;
    this.copper = updated.copper ?? this.copper;
    this.gold = updated.gold ?? this.gold;
    this.uranium = updated.uranium ?? this.uranium;
    this.wood = updated.wood ?? this.wood;

    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    const yaw = this.isLanded ? this.explorerYaw : this.shipYaw;
    const colliderR = STRUCTURE_COLLIDER_BOUNDS[type].radius;
    const offsetDist = this.isLanded ? Math.max(6.8, colliderR * 0.95 + 1.4) : Math.max(12.5, colliderR + 3.5);
    if (!this.isLanded) {
      this.crashCooldown = Math.max(this.crashCooldown, 1.1);
    }
    const px = anchor.x - Math.sin(yaw) * offsetDist;
    const pz = anchor.z - Math.cos(yaw) * offsetDist;
    const py = Math.max(
      this.sampleTerrainHeight(px, pz),
      samplePlanetSurfaceWaterY(this.currentPlanet, px, pz) + 0.1,
    );

    const record: PlacedStructureRecord = {
      id: `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      planetSeedCode: this.currentPlanet.seedCode,
      planetName: this.currentPlanet.name,
      biomeLabel: this.currentPlanet.biome.label,
      type,
      x: px,
      y: py,
      z: pz,
      yaw,
    };

    const built = buildStructureMesh(record, this.isSoftwareGl, this.shadowTex);
    built.spawnAge = 0;
    built.group.scale.setScalar(0.05);
    this.placedStructures.push(built);
    this.buildingGroup.add(built.group);

    savePlanetStructures(
      this.currentPlanet.seedCode,
      this.placedStructures
        .filter((s) => s.record.type !== 'protection_dome')
        .map((s) => s.record),
    );

    soundEngine.playBuildStructure();
    this.particles.spawnBurst(
      px,
      py + 1.5,
      pz,
      BUILDING_BLUEPRINTS[type].accentColor,
      18,
      12,
      1.1,
    );
    this.callbacks.onEventToast(
      type === 'protection_dome'
        ? `Deployed Protection Dome (16m acid rain shelter · auto-deletes in 1m 30s)!`
        : type === 'planet_teleporter'
          ? `Planet Teleporter online on ${this.currentPlanet.name}! Use the Teleporter button from any world to return here.`
          : `Constructed ${BUILDING_BLUEPRINTS[type].name} on ${this.currentPlanet.name}!`,
      'discovery',
    );
    this.pushTelemetryNow();
    return true;
  }

  public deleteStructure(id: string): boolean {
    const idx = this.placedStructures.findIndex((s) => s.record.id === id);
    if (idx === -1) return false;
    const target = this.placedStructures[idx];
    const { type, x, y, z } = target.record;

    if (this.insideHabPod && this.insidePodId === id) {
      this.insideHabPod = false;
      this.insidePodId = null;
      const safeY = Math.max(
        this.sampleTerrainHeight(this.explorerPos.x, this.explorerPos.z),
        samplePlanetSurfaceWaterY(this.currentPlanet, this.explorerPos.x, this.explorerPos.z),
      );
      this.explorerPos.y = safeY;
      this.explorerVelY = 0;
      this.explorerAirborne = false;
      if (this.explorer) {
        this.explorer.root.position.copy(this.explorerPos);
        this.explorer.root.visible = this.isLanded;
      }
    }

    this.buildingGroup.remove(target.group);
    target.dispose();
    this.placedStructures.splice(idx, 1);

    savePlanetStructures(
      this.currentPlanet.seedCode,
      this.placedStructures
        .filter((s) => s.record.type !== 'protection_dome')
        .map((s) => s.record),
    );

    const refunded = refundBuildCost(
      {
        ferrite: this.ferrite,
        tritium: this.tritium,
        quantum: this.quantum,
        copper: this.copper,
        gold: this.gold,
        uranium: this.uranium,
        wood: this.wood,
      },
      type,
    );
    this.ferrite = refunded.ferrite;
    this.tritium = refunded.tritium;
    this.quantum = refunded.quantum;
    this.copper = refunded.copper ?? this.copper;
    this.gold = refunded.gold ?? this.gold;
    this.uranium = refunded.uranium ?? this.uranium;
    this.wood = refunded.wood ?? this.wood;

    soundEngine.playUiClick(340);
    this.particles.spawnBurst(x, y + 1.4, z, '#94a3b8', 16, 11, 0.95);
    this.callbacks.onEventToast(
      `Dismantled ${BUILDING_BLUEPRINTS[type].name} — materials refunded!`,
      'info',
    );
    this.pushTelemetryNow();
    return true;
  }

  public deleteNearestStructure(maxRangeM = 55): boolean {
    if (this.placedStructures.length === 0) {
      this.callbacks.onEventToast('No buildings on this planet to delete.', 'info');
      return false;
    }
    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const s of this.placedStructures) {
      const d = Math.hypot(s.record.x - anchor.x, s.record.z - anchor.z);
      if (d < bestDist) {
        bestDist = d;
        bestId = s.record.id;
      }
    }
    if (!bestId || bestDist > maxRangeM) {
      this.callbacks.onEventToast(
        'Move closer to a building or open Build Menu [G] to delete it.',
        'info',
      );
      return false;
    }
    return this.deleteStructure(bestId);
  }

  public consumeFood(): boolean {
    const res = consumeFoodRation({
      playerHp: this.playerHp,
      maxPlayerHp: this.maxPlayerHp,
      hungerPct: this.hungerPct,
      foodCount: this.food,
    });
    if (!res.consumed) {
      if (this.food <= 0) {
        this.callbacks.onEventToast(
          'No Food rations! Craft Trail Rations [G] or strike fauna with Pickaxe [Q] for food.',
          'warning',
        );
      } else {
        this.callbacks.onEventToast('Explorer Health & Hunger are already full!', 'info');
      }
      return false;
    }

    this.food = res.foodCount;
    this.playerHp = res.playerHp;
    this.hungerPct = res.hungerPct;
    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    soundEngine.playRepairChime();
    this.particles.spawnBurst(anchor.x, anchor.y + 1.1, anchor.z, '#34d399', 16, 8, 0.85);
    this.callbacks.onEventToast(
      `Consumed Ration (+20 Health, +38% Hunger · ${this.food} left)`,
      'discovery',
    );
    this.pushTelemetryNow();
    return true;
  }

  private syncPickaxeVisual() {
    if (!this.explorer) return;
    const stats = getPickaxeTierStats(this.craftedUpgrades);
    this.explorer.pickaxeHeadMat.color.set(stats.headColor);
    this.explorer.pickaxeHeadMat.emissive.set(stats.headColor);
    this.explorer.pickaxeHeadMat.emissiveIntensity =
      stats.tier === 3 ? 0.55 : stats.tier === 2 ? 0.38 : 0.25;
  }

  public refuelShip(): boolean {
    const res = refuelShipWithFerrite({
      fuelLiters: this.shipFuel,
      ferrite: this.ferrite,
    });
    if (!res.refueled) {
      if (res.reason === 'full') {
        this.callbacks.onEventToast(
          `Ship Fuel Tank already full (${MAX_SHIP_FUEL_LITERS}/${MAX_SHIP_FUEL_LITERS} L)!`,
          'info',
        );
      } else {
        this.callbacks.onEventToast('Need 5 Ferrite to craft Ship Fuel (+2 L)!', 'warning');
      }
      return false;
    }

    this.shipFuel = res.fuelLiters;
    this.ferrite = res.ferrite;
    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    soundEngine.playRepairChime();
    this.particles.spawnBurst(anchor.x, anchor.y + 1.0, anchor.z, '#f59e0b', 16, 9, 0.9);
    this.callbacks.onEventToast(
      `Refueled Starship (+${res.addedLiters} L -> ${this.shipFuel}/${MAX_SHIP_FUEL_LITERS} L)`,
      'discovery',
    );
    this.pushTelemetryNow();
    return true;
  }

  public craftItem(id: CraftItemId): boolean {
    if (id === 'ship_fuel') {
      return this.refuelShip();
    }

    const recipe = CRAFT_RECIPES[id];
    const stock = {
      ferrite: this.ferrite,
      tritium: this.tritium,
      quantum: this.quantum,
      copper: this.copper,
      gold: this.gold,
      uranium: this.uranium,
      wood: this.wood,
    };

    if (!canCraftItem(stock, id, this.craftedUpgrades)) {
      if (recipe.oneTimeUpgrade && this.craftedUpgrades.has(id)) {
        this.callbacks.onEventToast(`${recipe.name} is already equipped!`, 'info');
      } else {
        const parts: string[] = [];
        if (recipe.cost.ferrite > 0) parts.push(`${recipe.cost.ferrite} Ferrite`);
        if (recipe.cost.tritium > 0) parts.push(`${recipe.cost.tritium} Tritium`);
        if (recipe.cost.quantum > 0) parts.push(`${recipe.cost.quantum} Quantum`);
        if ((recipe.cost.copper ?? 0) > 0) parts.push(`${recipe.cost.copper} Copper`);
        if ((recipe.cost.gold ?? 0) > 0) parts.push(`${recipe.cost.gold} Gold`);
        if ((recipe.cost.uranium ?? 0) > 0) parts.push(`${recipe.cost.uranium} Uranium`);
        if ((recipe.cost.wood ?? 0) > 0) parts.push(`${recipe.cost.wood} Wood`);
        this.callbacks.onEventToast(
          `Need ${parts.join(', ')} to craft ${recipe.name}.`,
          'warning',
        );
      }
      return false;
    }

    const nextStock = applyCraftCost(stock, id);
    this.ferrite = nextStock.ferrite;
    this.tritium = nextStock.tritium;
    this.quantum = nextStock.quantum;
    this.copper = nextStock.copper ?? this.copper;
    this.gold = nextStock.gold ?? this.gold;
    this.uranium = nextStock.uranium ?? this.uranium;
    this.wood = nextStock.wood ?? this.wood;

    let toastMsg = `Crafted ${recipe.name}!`;
    if (id === 'trail_rations') {
      this.food += 2;
      toastMsg = `Crafted Trail Rations (+2 Food · ${this.food} in pack)`;
    } else if (id === 'med_gel') {
      this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + 45);
      this.oxygenPct = Math.min(100, this.oxygenPct + 40);
      toastMsg = `Applied Nano Med-Gel (+45 Suit HP, +40% Oxygen)`;
    } else if (id === 'hull_patch') {
      this.hullHp = Math.min(this.maxHullHp, this.hullHp + 45);
      this.engineHp = Math.min(100, this.engineHp + 40);
      toastMsg = `Applied Hull & Engine Kit (+45 Hull, +40% Engine)`;
    } else if (id === 'power_cell') {
      this.boostEnergy = 100;
      this.oxygenPct = 100;
      toastMsg = `Boost Capacitor Cell charged Boost & Oxygen to 100%!`;
    } else if (id === 'taming_treat') {
      this.food += 3;
      this.credits += 120;
      toastMsg = `Crafted Golden Beast Treat (+3 Food Rations, +120 Units)`;
    } else if (id === 'quantum_cell') {
      this.quantum += 2;
      this.callbacks.onDiscoverResource?.('quantum', 2);
      toastMsg = `Synthesized Quantum Core (+2 Quantum)`;
    } else if (id === 'titanium_pickaxe') {
      this.craftedUpgrades.add('titanium_pickaxe');
      this.syncPickaxeVisual();
      toastMsg = `Forged Titanium Pickaxe (Mk II) — +65% Mining Power!`;
    } else if (id === 'quantum_pickaxe') {
      this.craftedUpgrades.add('quantum_pickaxe');
      this.syncPickaxeVisual();
      toastMsg = `Forged Quantum Pickaxe (Mk III) — 2.3× Power & +2 Bonus Ore!`;
    } else if (id === 'deep_rebreather') {
      this.craftedUpgrades.add('deep_rebreather');
      this.oxygenPct = 100;
      toastMsg = `Equipped Abyssal Rebreather — -60% Underwater O2 Drain!`;
    } else if (id === 'exo_armor') {
      this.craftedUpgrades.add('exo_armor');
      this.maxPlayerHp = Math.max(this.maxPlayerHp, 140);
      this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + 40);
      toastMsg = `Equipped Thermo-Weave Suit — Max HP raised to ${this.maxPlayerHp}!`;
    } else if (id === 'thruster_overdrive') {
      this.craftedUpgrades.add('thruster_overdrive');
      toastMsg = `Installed Hyper-Thruster Core — +22% Ship Speed & Boost Regen!`;
    } else if (id === 'oxygen_tank_pack') {
      this.craftedUpgrades.add('oxygen_tank_pack');
      this.oxygenPct = 100;
      toastMsg = `Equipped Oxygen Tank Pack — +50% Underwater Oxygen Capacity!`;
    } else if (id === 'reinforced_hull_core') {
      this.craftedUpgrades.add('reinforced_hull_core');
      this.maxHullHp = this.shipStats.maxHullHp + 30;
      this.hullHp = Math.min(this.maxHullHp, this.hullHp + 30);
      toastMsg = `Installed Reinforced Hull Core (+30 Max Hull HP -> ${this.maxHullHp})!`;
    } else if (id === 'fusion_battery') {
      this.boostEnergy = Math.min(100, this.boostEnergy + 60);
      this.hungerPct = Math.min(100, this.hungerPct + 25);
      toastMsg = `Used Fusion Energy Cell (+60% Boost Energy, +25% Hunger)!`;
    } else if (id === 'plasma_grenade') {
      this.ferrite += 6;
      this.copper += 3;
      this.gold += 1;
      this.callbacks.onDiscoverResource?.('ferrite', 6);
      this.callbacks.onDiscoverResource?.('copper', 3);
      this.callbacks.onDiscoverResource?.('gold', 1);
      toastMsg = `Detonated Seismic Charge (+6 Ferrite, +3 Copper, +1 Gold)!`;
    } else if (id === 'salvage_laser_mod') {
      this.craftedUpgrades.add('salvage_laser_mod');
      toastMsg = `Installed Salvage Laser Lens (+2 Ore Yield on Asteroids & Veins)!`;
    } else if (id === 'jetpack_mk2') {
      this.craftedUpgrades.add('jetpack_mk2');
      toastMsg = `Equipped Jump Boots MK-II — Extended Jetpack Efficiency!`;
    } else if (id === 'mining_drone_unit') {
      this.ferrite += 10;
      this.copper += 4;
      this.gold += 2;
      this.uranium += 1;
      this.callbacks.onDiscoverResource?.('copper', 4);
      this.callbacks.onDiscoverResource?.('gold', 2);
      this.callbacks.onDiscoverResource?.('uranium', 1);
      toastMsg = `Deployed Auto-Mining Drone (+10 Ferrite, +4 Copper, +2 Gold, +1 Uranium)!`;
    } else if (id === 'portable_beacon') {
      this.credits += 150;
      this.scannedLandmarks += 1;
      toastMsg = `Deployed Field Waypoint Beacon (+150 Units, +1 Landmark)!`;
    } else if (id === 'bio_stimulant') {
      this.craftedUpgrades.add('bio_stimulant');
      this.maxPlayerHp = 150;
      this.playerHp = 150;
      toastMsg = `Injected Vitality Stimulant — Suit Max HP permanently raised to 150!`;
    } else if (id === 'alloy_plating') {
      this.craftedUpgrades.add('alloy_plating');
      toastMsg = `Bolted Hardened Titanium Plates — -25% Crash Hull Damage!`;
    } else if (id === 'quantum_stabilizer') {
      this.craftedUpgrades.add('quantum_stabilizer');
      toastMsg = `Equipped Graviton Stabilizer — -40% Fall Impact Damage!`;
    } else if (id === 'radar_amplifier') {
      this.craftedUpgrades.add('radar_amplifier');
      toastMsg = `Installed Deep Space Scanner Boost — +40% Pulse Scan Range!`;
    } else if (id === 'plasma_torch') {
      this.craftedUpgrades.add('plasma_torch');
      toastMsg = `Equipped Industrial Cutting Torch — Faster Precision Mining!`;
    } else if (id === 'cryo_coolant') {
      this.jetpackState = createInitialJetpackState();
      this.boostEnergy = 100;
      toastMsg = `Flushed Thermal Cryo-Coolant — Jetpack & Boost Reset to 100%!`;
    } else if (id === 'heavy_ammo_crate') {
      this.credits += 180;
      toastMsg = `Loaded High-Caliber Munitions (+180 Units & Turret Overcharge)!`;
    } else if (id === 'solar_lantern') {
      this.craftedUpgrades.add('solar_lantern');
      toastMsg = `Activated Portable Field Lantern — Night Exploration Illuminated!`;
    } else if (id === 'repair_nanites') {
      this.hullHp = Math.min(this.maxHullHp, this.hullHp + 80);
      this.engineHp = 100;
      toastMsg = `Deployed Nanite Swarm Pack (+80 Hull HP, Engines 100%)!`;
    } else if (id === 'gravity_boots') {
      this.craftedUpgrades.add('gravity_boots');
      toastMsg = `Equipped Magnetic Gravity Boots — Enhanced Terrain Grip!`;
    } else if (id === 'orbital_beacon_core') {
      this.craftedUpgrades.add('orbital_beacon_core');
      toastMsg = `Installed Orbital Transceiver Core — Deep Space Telemetry Active!`;
    } else if (id === 'zenith_core') {
      this.craftedUpgrades.add('zenith_core');
      this.boostEnergy = 100;
      toastMsg = `Equipped Zenith Singularity Core — Infinite Boost & Max Thrusters!`;
    } else if (id === 'emergency_o2_canister') {
      this.oxygenPct = 100;
      this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + 15);
      toastMsg = `Cracked Emergency O2 Canister (100% Oxygen, +15 Suit HP)!`;
    } else if (id === 'mega_ration_pack') {
      this.food += 5;
      this.hungerPct = 100;
      toastMsg = `Packed Mega Ration Bundle (+5 Food Rations, 100% Hunger)!`;
    } else if (id === 'hyper_fuel_canister') {
      this.shipFuel = MAX_SHIP_FUEL_LITERS;
      this.shipFuelDrainTimer = 0;
      toastMsg = `Loaded Hyper-Fuel Canister (Ship Fuel 10/10 L)!`;
    } else if (id === 'super_hull_alloy') {
      this.hullHp = this.maxHullHp;
      this.engineHp = 100;
      toastMsg = `Applied Super Hull Alloy Plate (Hull & Engines 100%)!`;
    } else if (id === 'deep_core_charge') {
      this.ferrite += 12;
      this.copper += 6;
      this.gold += 3;
      this.uranium += 2;
      this.callbacks.onDiscoverResource?.('ferrite', 12);
      this.callbacks.onDiscoverResource?.('copper', 6);
      this.callbacks.onDiscoverResource?.('gold', 3);
      this.callbacks.onDiscoverResource?.('uranium', 2);
      toastMsg = `Detonated Deep Core Charge (+12 Ferrite, +6 Copper, +3 Gold, +2 Uranium)!`;
    } else if (id === 'companion_treat_feast') {
      this.food += 6;
      this.credits += 180;
      toastMsg = `Prepared Companion Feast (+6 Food Rations, +180 Units)!`;
    } else if (id === 'quantum_capacitor_charge') {
      this.quantum += 4;
      this.boostEnergy = 100;
      this.callbacks.onDiscoverResource?.('quantum', 4);
      toastMsg = `Discharged Quantum Capacitor (+4 Quantum, 100% Boost)!`;
    } else if (id === 'chrono_pickaxe_mod') {
      this.craftedUpgrades.add('chrono_pickaxe_mod');
      toastMsg = `Fitted Chrono-Pickaxe Mod (+35% Swing Speed & +1 Bonus Ore)!`;
    } else if (id === 'nanite_suit_weave') {
      this.craftedUpgrades.add('nanite_suit_weave');
      this.maxPlayerHp = Math.max(this.maxPlayerHp, 165);
      this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + 25);
      toastMsg = `Wove Nanite Suit Weave (Max HP ${this.maxPlayerHp} + Passive HP Regen)!`;
    } else if (id === 'thermal_suit_lining') {
      this.craftedUpgrades.add('thermal_suit_lining');
      toastMsg = `Lined Suit With Thermal Insulation (-55% Acid & Hazard Damage)!`;
    } else if (id === 'ion_thruster_coil') {
      this.craftedUpgrades.add('ion_thruster_coil');
      toastMsg = `Mounted Ion Thruster Coils (+22% Turn Agility & +14% Cruise Speed)!`;
    } else if (id === 'quantum_magnet_array') {
      this.craftedUpgrades.add('quantum_magnet_array');
      toastMsg = `Activated Quantum Magnet Array (+25% Units on Mining & Scans)!`;
    } else if (id === 'exo_swim_fins') {
      this.craftedUpgrades.add('exo_swim_fins');
      toastMsg = `Equipped Hydro-Propulsion Swim Fins (+45% Swim Speed, -35% O2 Drain)!`;
    } else if (id === 'astro_nav_computer') {
      this.craftedUpgrades.add('astro_nav_computer');
      toastMsg = `Booted Astro-Nav Computer (+30% Scan Radius & 2× Landmark Units)!`;
    } else if (id === 'timber_bio_fuel') {
      this.shipFuel = Math.min(MAX_SHIP_FUEL_LITERS, this.shipFuel + 2);
      toastMsg = `Distilled Timber Bio-Fuel (+2 L -> ${this.shipFuel}/${MAX_SHIP_FUEL_LITERS} L)!`;
    } else if (id === 'campfire_rations') {
      this.food += 2;
      this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + 20);
      toastMsg = `Cooked Campfire Smoked Rations (+2 Food, +20 Suit HP)!`;
    } else if (id === 'timber_survival_kit') {
      this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + 45);
      this.hungerPct = Math.min(100, this.hungerPct + 40);
      this.oxygenPct = 100;
      toastMsg = `Used Timber Field Pack (+45 Suit HP, +40% Hunger, 100% O2)!`;
    }

    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    soundEngine.playRepairChime();
    this.particles.spawnBurst(anchor.x, anchor.y + 1.0, anchor.z, recipe.accentColor, 18, 10, 0.9);
    this.callbacks.onEventToast(toastMsg, 'discovery');
    this.pushTelemetryNow();
    return true;
  }

  private findFeedCandidateCreature(maxRange = 16) {
    if (!this.world || !this.isLanded || this.flightPhase === 'space') return null;
    _forward.set(-Math.sin(this.explorerYaw), 0, -Math.cos(this.explorerYaw)).normalize();
    let best = null;
    let bestScore = Infinity;

    for (const c of this.world.creatures) {
      if (c.dead || c.species.temperament !== 'passive') continue;
      const dx = c.x - this.explorerPos.x;
      const dz = c.z - this.explorerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxRange) continue;
      // Slightly prefer creatures in front of explorer
      const dirDot = dist > 0.1 ? (dx / dist) * _forward.x + (dz / dist) * _forward.z : 1;
      const score = dist * (1.25 - Math.max(-0.5, dirDot) * 0.35);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  public feedNearestPassiveCreature(): boolean {
    if (!this.isLanded) {
      this.callbacks.onEventToast(
        'Exit your ship [E] on foot to feed & tame passive creatures!',
        'info',
      );
      return false;
    }

    const candidate = this.findFeedCandidateCreature(18);
    if (!candidate) {
      this.callbacks.onEventToast(
        'Move closer to a passive animal to feed or tame it!',
        'info',
      );
      return false;
    }

    const res = feedPassiveCreature({
      temperament: candidate.species.temperament,
      dead: candidate.dead,
      playerFood: this.food,
      currentTrustTimer: candidate.trustTimer,
      currentFeedCount: candidate.feedCount,
      alreadyTamed: candidate.tamed,
    });

    if (!res.fed) {
      this.callbacks.onEventToast(
        'No Food rations left! Craft Trail Rations [G] or strike fauna [Q] for food.',
        'warning',
      );
      return false;
    }

    this.food = res.remainingFood;
    candidate.feedCount = res.nextFeedCount;
    candidate.trustTimer = res.nextTrustTimer;
    candidate.provoked = false;
    candidate.state = 'follow';
    candidate.stateTimer = res.nextTrustTimer;
    candidate.trustSparkleTimer = 0.2;
    candidate.hp = Math.min(candidate.maxHp, candidate.hp + res.healedHp);

    if (res.newlyTamed) {
      // Keep a single active permanent Companion in the HUD slot cleanly
      if (this.world) {
        for (const other of this.world.creatures) {
          if (other !== candidate && other.tamed) {
            other.tamed = false;
            other.trustTimer = 14;
          }
        }
      }
      candidate.tamed = true;
    }

    if (!candidate.scanned) {
      candidate.scanned = true;
      this.scannedLandmarks += 1;
      this.credits += 60;
    }
    this.callbacks.onDiscoverCreature?.(candidate.species, this.currentPlanet);

    soundEngine.playRepairChime();
    this.particles.spawnBurst(
      candidate.x,
      candidate.y + 1.3,
      candidate.z,
      res.newlyTamed ? '#facc15' : '#34d399',
      res.newlyTamed ? 24 : 16,
      res.newlyTamed ? 12 : 9,
      res.newlyTamed ? 1.15 : 0.95,
    );
    this.particles.spawnBurst(
      candidate.x,
      candidate.y + 1.5,
      candidate.z,
      '#fb7185',
      10,
      7,
      0.85,
    );

    if (res.newlyTamed) {
      this.callbacks.onEventToast(
        `TAMED ${candidate.species.name}! Now your permanent Companion!`,
        'discovery',
      );
    } else if (res.tamed) {
      this.callbacks.onEventToast(
        `Fed Companion ${candidate.species.name} (+${res.healedHp} HP · ${Math.round(candidate.hp)}/${candidate.maxHp})`,
        'discovery',
      );
    } else {
      this.callbacks.onEventToast(
        `Fed ${candidate.species.name} (${candidate.feedCount}/${FEEDS_TO_TAME} to Tame) — Trust ${Math.round(candidate.trustTimer)}s`,
        'discovery',
      );
    }
    this.pushTelemetryNow();
    return true;
  }

  public toggleCompanionSit(): boolean {
    if (!this.world) return false;
    const tamed = this.world.creatures.find((c) => c.tamed && !c.dead);
    if (!tamed) {
      this.callbacks.onEventToast(
        'No tamed companion yet — feed a passive animal ×3 [T] first!',
        'info',
      );
      return false;
    }

    tamed.sitting = !tamed.sitting;
    soundEngine.playUiClick(tamed.sitting ? 360 : 540);
    this.particles.spawnBurst(
      tamed.x,
      tamed.y + 1.0,
      tamed.z,
      tamed.sitting ? '#f59e0b' : '#34d399',
      12,
      7,
      0.7,
    );
    this.callbacks.onEventToast(
      tamed.sitting
        ? `${tamed.species.name} is sitting and staying put. Press [K] to call.`
        : `${tamed.species.name} stood up and is following you again!`,
      'discovery',
    );
    this.pushTelemetryNow();
    return true;
  }

  public triggerFieldRepair(): boolean {
    const res = applyFieldRepair({
      hullHp: this.hullHp,
      maxHullHp: this.maxHullHp,
      engineHp: this.engineHp,
      ferrite: this.ferrite,
      tritium: this.tritium,
    });

    if (!res.repaired) {
      if (this.hullHp >= this.maxHullHp && this.engineHp >= 100) {
        this.callbacks.onEventToast('Hull & Engines already at 100% integrity!', 'info');
      } else {
        this.callbacks.onEventToast(
          'Need 4 Ferrite + 2 Tritium to run Field Repairs!',
          'warning',
        );
      }
      return false;
    }

    this.hullHp = res.hullHp;
    this.engineHp = res.engineHp;
    this.ferrite = res.ferrite;
    this.tritium = res.tritium;

    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    soundEngine.playRepairChime();
    this.particles.spawnBurst(anchor.x, anchor.y + 0.6, anchor.z, '#38bdf8', 22, 12, 1.0);
    this.particles.spawnBurst(anchor.x, anchor.y + 0.6, anchor.z, '#34d399', 14, 9, 0.85);

    this.callbacks.onEventToast(
      res.usedEmergencyPatch
        ? 'Emergency Nano-Patch applied — Engines & Hull stabilized!'
        : 'Field Repairs complete (+45% Engine, +35 Hull)!',
      'discovery',
    );
    this.pushTelemetryNow();
    return true;
  }

  private wipeAllProgressionOnDeath() {
    this.credits = 0;
    this.ferrite = 0;
    this.tritium = 0;
    this.quantum = 0;
    this.copper = 0;
    this.gold = 0;
    this.uranium = 0;
    this.wood = 0;
    this.food = 0;
    this.scannedLandmarks = 0;
    this.planetsVisited = 1;
    this.craftedUpgrades.clear();
    this.maxPlayerHp = 100;
    this.maxHullHp = this.shipStats.maxHullHp;
    this.insideHabPod = false;
    this.insidePodId = null;
    this.syncPickaxeVisual();

    if (this.world) {
      for (const m of this.world.monoliths) {
        m.scanned = false;
      }
      for (const f of this.world.features) {
        f.scanned = false;
      }
      for (const c of this.world.crystals) {
        c.scanned = false;
      }
      for (const c of this.world.creatures) {
        c.tamed = false;
        c.sitting = false;
        c.feedCount = 0;
        c.trustTimer = 0;
        c.scanned = false;
        c.provoked = false;
      }
    }

    this.clearPlacedStructures();
    clearAllSavedStructures();
  }

  private triggerDeath(
    cause: 'player_death' | 'ship_destroyed' | 'critical_crash',
    title: string,
    description: string,
  ) {
    if (this.mode === 'gameover') return;
    const preResetCredits = this.credits;
    const preResetScanned = this.scannedLandmarks;
    const preResetPlanets = this.planetsVisited;

    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    soundEngine.playCrashImpact('severe');
    this.particles.spawnBurst(anchor.x, anchor.y + 1, anchor.z, '#ef4444', 32, 22, 1.5);
    this.particles.spawnBurst(anchor.x, anchor.y + 1, anchor.z, '#f97316', 24, 18, 1.3);

    this.wipeAllProgressionOnDeath();
    this.pushTelemetryNow();
    this.setMode('gameover');
    this.callbacks.onGameOver({
      cause,
      title,
      description,
      credits: preResetCredits,
      scannedCount: preResetScanned,
      planetsVisited: preResetPlanets,
    });
  }

  public restartExpedition(fullWipe = false) {
    if (fullWipe) {
      this.wipeAllProgressionOnDeath();
    }
    this.hullHp = this.maxHullHp;
    this.miniShieldHp = MINI_SHIELD_MAX_HP;
    this.miniShieldRecharging = false;
    this.miniShieldFlashTimer = 0;
    this.miniShieldWeatherAbsorbing = false;
    this.engineHp = 100;
    this.shipFuel = MAX_SHIP_FUEL_LITERS;
    this.shipFuelDrainTimer = 0;
    this.boostEnergy = 100;
    this.playerHp = this.maxPlayerHp;
    this.hungerPct = 100;
    this.oxygenPct = 100;
    this.insideHabPod = false;
    this.insidePodId = null;
    this.isSwimming = false;
    this.isDrowning = false;
    this.jetpackState = createInitialJetpackState();
    this.explorerVelY = 0;
    this.explorerAirborne = false;
    this.explorerPeakY = 0;
    this.criticalDescentWarnCooldown = 0;
    this.pickaxeSwinging = false;
    this.pickaxeSwingPhase = 0;
    this.pickaxeHitApplied = false;
    this.syncPickaxeVisual();
    this.crashCooldown = 0;
    this.landingAnim = null;
    this.isLanded = false;
    if (this.explorer) this.explorer.root.visible = false;

    if (this.spaceTransit) {
      this.scene.remove(this.spaceTransit.root);
      this.spaceTransit.dispose();
      this.spaceTransit = null;
    }
    this.transitTargetPlanet = null;
    this.flightPhase = 'planet';
    this.entryTimer = 0;

    if (this.world) this.world.root.visible = true;
    this.buildingGroup.visible = true;
    this.scene.background = new THREE.Color(this.currentPlanet.biome.skyTop);
    this.scene.fog = new THREE.FogExp2(
      this.currentPlanet.biome.fogColor,
      WEATHER_SPECS.clear.fogDensity,
    );

    const groundAtOrigin = this.sampleTerrainHeight( 0, 22);
    const waterAtOrigin = samplePlanetSurfaceWaterY(this.currentPlanet, 0, 22);
    this.shipPos.set(0, Math.max(groundAtOrigin + 14, waterAtOrigin + 16, 18), 22);
    this.shipYaw = 0;
    this.shipPitch = -0.04;
    this.shipRoll = 0;
    this.shipYawVel = 0;
    this.shipPitchVel = 0;
    this.shipSpeed = 18;
    this.borderWarpCooldown = 2.5;
    this.heldKeys.clear();
    this.mouseFireHeld = false;
    this.syncAmbience();
    this.pushTelemetryNow();
  }

  private clearPlacedStructures() {
    for (const s of this.placedStructures) {
      this.buildingGroup.remove(s.group);
      s.dispose();
    }
    this.placedStructures = [];
  }

  private sampleTerrainHeight(x: number, z: number): number {
    if (this.world) {
      return sampleGridTerrainHeight(this.world.terrainGrid, x, z);
    }
    return samplePlanetTerrainHeight(this.currentPlanet, x, z);
  }

  private loadPlanetWorld(planet: PlanetSpec, isWarp: boolean) {
    this.currentPlanet = planet;
    if (this.world) {
      this.scene.remove(this.world.root);
      this.world.dispose();
    }
    this.world = buildProceduralWorld(planet, this.terrainBumpMap, this.isSoftwareGl);
    this.scene.add(this.world.root);
    this.buildingGroup.visible = true;

    // Load persisted player structures for this planet
    this.clearPlacedStructures();
    const savedStructures = loadPlanetStructures(planet.seedCode);
    for (const rec of savedStructures) {
      const built = buildStructureMesh(rec, this.isSoftwareGl, this.shadowTex);
      built.spawnAge = 10;
      this.placedStructures.push(built);
      this.buildingGroup.add(built.group);
    }

    this.timeOfDay = 0.38 + (planet.seed % 11) * 0.015;
    const tod = computeTimeOfDayState(this.timeOfDay, planet.biome);
    _fogColorDay.set(tod.fogColorHex);
    this.scene.fog = new THREE.FogExp2(tod.fogColorHex, WEATHER_SPECS.clear.fogDensity);
    this.scene.background = new THREE.Color(tod.skyTopHex);
    this.dirLight.color.set(tod.sunColorHex);
    this.dirLight.intensity = tod.sunIntensity;
    this.hemiLight.color.set(tod.hemiSkyHex);
    this.hemiLight.groundColor.set(tod.hemiGroundHex);
    this.hemiLight.intensity = tod.hemiIntensity;

    const groundAtOrigin = this.sampleTerrainHeight(0, 22);
    const waterAtOrigin = samplePlanetSurfaceWaterY(planet, 0, 22);
    if (isWarp) {
      this.shipPos.set(0, Math.max(groundAtOrigin + 85, 118), 95);
      this.shipPitch = -0.32;
      this.shipSpeed = 54;
    } else {
      this.shipPos.set(0, Math.max(groundAtOrigin + 14, waterAtOrigin + 16, 18), 22);
      this.shipPitch = -0.04;
      this.shipSpeed = 18;
    }
    this.shipYaw = 0;
    this.shipRoll = 0;
    this.shipYawVel = 0;
    this.shipPitchVel = 0;
    // Preserve ship health (hullHp & engineHp) when entering a new planet
    this.hullHp = Math.min(this.maxHullHp, Math.max(1, this.hullHp));
    this.oxygenPct = 100;
    this.isSwimming = false;
    this.isDrowning = false;
    this.currentWeather = 'clear';
    this.weatherTimer = 3.8;
    this.borderWarpCooldown = 3.5;
    this.currentFogDensity = WEATHER_SPECS.clear.fogDensity;
    this.currentWeatherFogBlend = 0;

    this.isLanded = false;
    this.insideHabPod = false;
    this.insidePodId = null;
    this.landingAnim = null;
    if (this.explorer) {
      this.scene.remove(this.explorer.root);
      this.explorer.dispose();
    }
    this.explorer = buildAstronautExplorer(this.isSoftwareGl, this.shadowTex);
    this.explorer.root.visible = false;
    this.scene.add(this.explorer.root);

    if (this.ship) {
      this.ship.root.position.copy(this.shipPos);
    }
    this.camCurrentPos.set(this.shipPos.x, this.shipPos.y + 3.8, this.shipPos.z + 10.6);
    this.camCurrentLook.set(this.shipPos.x, this.shipPos.y - 1.5, this.shipPos.z - 16);
    this.callbacks.onDiscoverPlanet?.(planet);
    this.syncAmbience();
    this.pushTelemetryNow();
  }

  public triggerPulseScan() {
    if (this.scanCooldown > 0 || !this.world) return;
    soundEngine.playPulseScan();
    this.scanCooldown = 2.4;
    this.scanWaveTimer = 1.1;

    const scanOrigin = this.isLanded ? this.explorerPos : this.shipPos;
    this.scanRingMesh.position.set(scanOrigin.x, scanOrigin.y + 0.3, scanOrigin.z);
    this.scanRingMesh.scale.setScalar(2);
    this.scanRingMesh.visible = true;

    const weatherSpec = WEATHER_SPECS[this.currentWeather];
    const radarBoost =
      (this.craftedUpgrades.has('radar_amplifier') ? 1.4 : 1.0) *
      (this.craftedUpgrades.has('astro_nav_computer') ? 1.3 : 1.0);
    const landmarkUnitMult =
      (this.craftedUpgrades.has('astro_nav_computer') ? 2 : 1) *
      (this.craftedUpgrades.has('quantum_magnet_array') ? 1.25 : 1);
    const range = this.shipStats.scanRadius * weatherSpec.scanRangeMultiplier * radarBoost;
    let newlyScanned = 0;
    let bonusCredits = 0;

    for (const m of this.world.monoliths) {
      if (!m.scanned && Math.hypot(m.x - scanOrigin.x, m.z - scanOrigin.z) <= range) {
        m.scanned = true;
        newlyScanned++;
        bonusCredits += Math.round(180 * landmarkUnitMult);
        this.particles.spawnBurst(m.x, m.y, m.z, this.currentPlanet.biome.crystalColor, 20, 16, 1.4);
      }
    }

    for (const f of this.world.features) {
      if (!f.scanned && Math.hypot(f.x - scanOrigin.x, f.z - scanOrigin.z) <= range) {
        f.scanned = true;
        newlyScanned++;
        bonusCredits += Math.round(125 * landmarkUnitMult);
        if (f.kind === 'wreck') {
          this.ferrite += 4;
          this.copper += 2;
          this.callbacks.onDiscoverResource?.('ferrite', 4);
          this.callbacks.onDiscoverResource?.('copper', 2);
        } else if (f.kind === 'meteor_crater') {
          this.ferrite += 3;
          this.copper += 2;
          this.gold += 1;
          this.callbacks.onDiscoverResource?.('ferrite', 3);
          this.callbacks.onDiscoverResource?.('copper', 2);
          this.callbacks.onDiscoverResource?.('gold', 1);
        }
        this.particles.spawnBurst(
          f.x,
          f.y,
          f.z,
          f.kind === 'wreck'
            ? '#f59e0b'
            : f.kind === 'meteor_crater'
              ? '#facc15'
              : this.currentPlanet.biome.floraAccent,
          16,
          14,
          1.2,
        );
      }
    }

    for (const c of this.world.crystals) {
      if (
        !c.harvested &&
        !c.scanned &&
        Math.hypot(c.x - scanOrigin.x, c.z - scanOrigin.z) <= range
      ) {
        c.scanned = true;
        newlyScanned++;
        bonusCredits += 35;
      }
    }

    for (const fauna of this.world.creatures) {
      if (
        !fauna.scanned &&
        Math.hypot(fauna.x - scanOrigin.x, fauna.z - scanOrigin.z) <= range
      ) {
        fauna.scanned = true;
        newlyScanned++;
        bonusCredits += fauna.species.temperament === 'aggressive' ? 140 : 110;
        this.callbacks.onDiscoverCreature?.(fauna.species, this.currentPlanet);
        this.particles.spawnBurst(fauna.x, fauna.y + 1, fauna.z, fauna.species.accentColor, 14, 12, 1.1);
      }
    }

    for (const city of this.world.alienCities) {
      if (!city.scanned && Math.hypot(city.x - scanOrigin.x, city.z - scanOrigin.z) <= range + 25) {
        city.scanned = true;
        city.discovered = true;
        newlyScanned++;
        bonusCredits += 220;
        this.particles.spawnBurst(city.x, city.y + 8, city.z, '#22d3ee', 22, 18, 1.4);
      }
    }

    for (const citizen of this.world.alienCitizens) {
      if (!citizen.scanned && Math.hypot(citizen.x - scanOrigin.x, citizen.z - scanOrigin.z) <= range) {
        citizen.scanned = true;
        newlyScanned++;
        bonusCredits += 45;
        this.particles.spawnBurst(citizen.x, citizen.y + 1.5, citizen.z, '#5eead4', 10, 10, 0.9);
      }
    }

    if (newlyScanned > 0) {
      this.scannedLandmarks += newlyScanned;
      this.credits += bonusCredits;
      soundEngine.playDiscoveryChime(newlyScanned);
      this.callbacks.onEventToast(
        `Scan cataloged ${newlyScanned} ${newlyScanned === 1 ? 'discovery' : 'discoveries'} (+${bonusCredits} u)`,
        'discovery',
      );
    } else {
      this.callbacks.onEventToast('Pulse Scan complete — move closer to landmarks or fauna', 'info');
    }
    this.pushTelemetryNow();
  }

  private scheduleNextFrame() {
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(this.tick, 16);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = () => {
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const wallDt = Math.min(Math.max(rawDt, 0.001), 0.5);

    this.update(dt, wallDt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private update(dt: number, wallDt: number = dt) {
    this.elapsed += dt;
    if (this.warpTimer > 0) this.warpTimer = Math.max(0, this.warpTimer - dt);
    if (this.entryTimer > 0) {
      this.entryTimer = Math.max(0, this.entryTimer - dt);
      if (this.entryTimer <= 0 && this.flightPhase === 'entry') {
        this.flightPhase = 'planet';
      }
    }
    if (this.borderWarpCooldown > 0) this.borderWarpCooldown = Math.max(0, this.borderWarpCooldown - dt);
    if (this.crashCooldown > 0) this.crashCooldown = Math.max(0, this.crashCooldown - dt);
    if (this.engineWarnCooldown > 0) this.engineWarnCooldown = Math.max(0, this.engineWarnCooldown - dt);
    if (this.criticalDescentWarnCooldown > 0) {
      this.criticalDescentWarnCooldown = Math.max(0, this.criticalDescentWarnCooldown - dt);
    }
    if (this.drownWarnCooldown > 0) this.drownWarnCooldown = Math.max(0, this.drownWarnCooldown - dt);
    if (this.fuelWarnCooldown > 0) this.fuelWarnCooldown = Math.max(0, this.fuelWarnCooldown - wallDt);
    if (this.acidWarnCooldown > 0) this.acidWarnCooldown = Math.max(0, this.acidWarnCooldown - wallDt);
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 1.45);
    if (this.scanCooldown > 0) this.scanCooldown = Math.max(0, this.scanCooldown - dt);

    // Animate scan wave ring
    if (this.scanWaveTimer > 0) {
      this.scanWaveTimer = Math.max(0, this.scanWaveTimer - dt);
      const progress = 1 - this.scanWaveTimer / 1.1;
      const radius = 3 + progress * this.shipStats.scanRadius * 0.72;
      this.scanRingMesh.scale.setScalar(radius);
      this.scanRingMat.opacity = (1 - progress) * 0.75;
      if (this.scanWaveTimer <= 0) {
        this.scanRingMesh.visible = false;
      }
    }

    // Sim-level hitstop freezes gameplay physics briefly on heavy impact while visuals tick
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.particles.update(dt);
      this.updateCamera(dt);
      return;
    }

    if (this.mode === 'title') {
      this.updateTitleFlyover(dt);
    } else if (this.mode === 'hangar') {
      this.updateHangarShowcase(dt);
    } else if (this.mode === 'playing') {
      // Passive ship fuel burn: -1 L every 3 minutes (180s) while airborne/in flight
      const fuelStep = stepShipFuel({
        fuelLiters: this.shipFuel,
        drainTimerSec: this.shipFuelDrainTimer,
        wallDt,
        active: !this.isLanded && !this.landingAnim,
      });
      this.shipFuel = fuelStep.fuelLiters;
      this.shipFuelDrainTimer = fuelStep.drainTimerSec;
      if (fuelStep.justEmptied) {
        this.callbacks.onEventToast(
          'Ship Fuel Tank Empty (0/10 L)! Craft Ship Fuel from 5 Ferrite [G] or land [E]!',
          'warning',
        );
      } else if (fuelStep.drainedLiters > 0 && this.shipFuel <= 2) {
        this.callbacks.onEventToast(
          `Low Ship Fuel: ${this.shipFuel}/${MAX_SHIP_FUEL_LITERS} L left! Craft Fuel [G] (5 Ferrite).`,
          'warning',
        );
      }

      if (this.landingAnim) {
        this.updateLandingTransition(dt);
      } else if (this.flightPhase === 'space') {
        this.updateSpaceTransit(dt);
      } else if (this.isLanded) {
        this.updateExplorer(dt);
      } else {
        this.updateGameplay(dt);
      }
      if (this.mode === 'playing' && this.flightPhase !== 'space') {
        this.updateStructures(dt, wallDt);
        this.updateResourceRespawns(wallDt);
        this.updateExplorerSurvival(dt);
        if (
          this.craftedUpgrades.has('nanite_suit_weave') &&
          this.playerHp > 0 &&
          this.playerHp < this.maxPlayerHp
        ) {
          this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + dt * 2.2);
        }
      }
    }

    // Rotate Monolith cores, planetary features, and sky planet
    if (this.world && this.flightPhase !== 'space') {
      for (const m of this.world.monoliths) {
        m.coreMesh.rotation.y += dt * 1.15;
        m.coreMesh.rotation.x = Math.sin(this.elapsed * 0.9 + m.id) * 0.25;
        m.coreMesh.position.y = 9.6 + Math.sin(this.elapsed * 2.0 + m.id) * 0.55;
      }
      const geyserAnchor = this.isLanded ? this.explorerPos : this.shipPos;
      for (const f of this.world.features) {
        if (f.kind === 'floating_obelisk' && f.animPart) {
          f.animPart.rotation.y += dt * 1.1;
          f.animPart.position.y = 7.5 + Math.sin(this.elapsed * 2.1 + f.id) * 0.85;
        } else if (f.kind === 'stone_henge' && f.animPart) {
          f.animPart.rotation.y -= dt * 0.9;
        } else if (f.kind === 'ancient_pyramid' && f.animPart) {
          f.animPart.rotation.y += dt * 1.3;
          f.animPart.position.y = 7.4 + Math.sin(this.elapsed * 2.3 + f.id) * 0.45;
        } else if (f.kind === 'resonant_ring' && f.animPart) {
          f.animPart.rotation.z += dt * 1.9;
          f.animPart.rotation.y = Math.sin(this.elapsed * 1.1 + f.id) * 0.35;
        } else if (f.kind === 'meteor_crater' && f.animPart) {
          f.animPart.rotation.y += dt * 0.85;
          f.animPart.position.y = 2.1 + Math.sin(this.elapsed * 2.0 + f.id) * 0.25;
        } else if (f.kind === 'crystalline_tree' && f.animPart) {
          f.animPart.rotation.y += dt * 0.45;
        } else if (f.isGeyser) {
          f.geyserTimer = (f.geyserTimer ?? 0) - dt;
          if (f.geyserTimer <= 0) {
            f.geyserTimer = 2.0 + Math.random() * 2.4;
            if (Math.hypot(f.x - geyserAnchor.x, f.z - geyserAnchor.z) < 165) {
              this.particles.spawnBurst(
                f.x,
                f.baseY + 1.8,
                f.z,
                this.currentPlanet.biome.floraAccent,
                6,
                10,
                0.9,
              );
            }
          }
        }
      }
      this.world.skyPlanetGroup.rotation.y += dt * 0.015;
      if (this.mode === 'playing') {
        this.timeOfDay = advanceTimeOfDay(this.timeOfDay, wallDt, DEFAULT_DAY_CYCLE_SEC);
      }
    }

    if (this.flightPhase !== 'space') {
      this.updateWeather(dt, wallDt);
      this.updateCreatures(dt);
      this.updateAlienCities(dt);
    } else {
      this.miniShieldWeatherAbsorbing = false;
      this.tornadoGroup.visible = false;
    }

    if (this.mode === 'playing') {
      const nextShield = stepShipMiniShieldState(
        { hp: this.miniShieldHp, recharging: this.miniShieldRecharging },
        wallDt,
        this.miniShieldWeatherAbsorbing,
      );
      this.miniShieldHp = nextShield.hp;
      this.miniShieldRecharging = nextShield.recharging;
      if (this.miniShieldFlashTimer > 0) {
        this.miniShieldFlashTimer = Math.max(0, this.miniShieldFlashTimer - dt);
      }
      this.miniShieldMesh.visible = this.miniShieldHp > 0 && !this.isLanded && this.flightPhase !== 'space';
      if (this.miniShieldMesh.visible) {
        this.miniShieldMesh.position.copy(this.shipPos);
        this.miniShieldMesh.rotation.y += dt * 0.65;
        this.miniShieldMesh.rotation.x += dt * 0.25;
        const flash = this.miniShieldFlashTimer / 0.55;
        this.miniShieldMat.opacity = this.miniShieldWeatherAbsorbing
          ? 0.16 + Math.sin(this.elapsed * 9) * 0.05
          : 0.045 + flash * 0.36;
      }
    } else {
      this.miniShieldMesh.visible = false;
    }

    this.particles.update(dt);
    this.updateAtmosphereAndLighting(dt, wallDt);
    this.updateCamera(dt);

    const nowInSpace = this.flightPhase === 'space' || this.shipPos.y > 185;
    if (nowInSpace !== this.wasInSpace) {
      this.wasInSpace = nowInSpace;
      this.syncAmbience();
    }

    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.125) {
      this.telemetryTimer = 0;
      this.pushTelemetryNow();
    }
  }

  private updateExplorerSurvival(dt: number) {
    if (this.mode !== 'playing') return;
    // B sprints on ground; Shift boots jetpack for aerial flight
    const isSprinting = this.heldKeys.has('KeyB') && this.boostEnergy > 4;
    const localWaterY = samplePlanetSurfaceWaterY(
      this.currentPlanet,
      this.explorerPos.x,
      this.explorerPos.z,
    );
    const groundY = this.isLanded
      ? this.sampleTerrainHeight( this.explorerPos.x, this.explorerPos.z)
      : localWaterY + 2;

    const hazardousAtmosphere =
      this.currentWeather === 'toxic_miasma' ||
      this.currentWeather === 'ash_fallout' ||
      this.currentWeather === 'volcano_eruption' ||
      this.currentWeather === 'sandstorm';
    const insideShelter = this.isProtectedFromAcidRain(
      this.explorerPos.x,
      this.explorerPos.z,
    );

    const o2Mult =
      (this.craftedUpgrades.has('deep_rebreather') ? 0.4 : 1.0) *
      (this.craftedUpgrades.has('oxygen_tank_pack') ? 0.67 : 1.0) *
      (this.craftedUpgrades.has('exo_swim_fins') ? 0.65 : 1.0);

    const res = stepExplorerSurvival({
      playerHp: this.playerHp,
      maxPlayerHp: this.maxPlayerHp,
      hungerPct: this.hungerPct,
      oxygenPct: this.oxygenPct,
      terrainY: groundY,
      playerY: this.isLanded ? this.explorerPos.y : groundY,
      oceanLevel: localWaterY,
      isLanded: this.isLanded,
      isSprinting,
      hazardousAtmosphere,
      insideShelter,
      oxygenDrainMultiplier: o2Mult,
      hungerDrainMultiplier: this.craftedUpgrades.has('exo_armor') ? 0.65 : 1.0,
      dt,
    });

    const prevSwimming = this.isSwimming;
    this.playerHp = res.playerHp;
    this.hungerPct = res.hungerPct;
    this.oxygenPct = res.oxygenPct;
    this.isSwimming = res.isSwimming;
    this.isDrowning = res.isDrowning;

    if (!prevSwimming && res.isSwimming) {
      this.callbacks.onEventToast(
        res.isSubmerged
          ? 'Deep Water! Swim with WASD/B or Shift Jetpack — watch Oxygen!'
          : 'Swimming in shallow water — hold B to swim faster!',
        'info',
      );
    }

    if (res.isDrowning && this.drownWarnCooldown <= 0) {
      this.drownWarnCooldown = 2.6;
      soundEngine.playDamageHit();
      this.particles.spawnBurst(
        this.explorerPos.x,
        localWaterY + 0.1,
        this.explorerPos.z,
        '#bae6fd',
        12,
        7,
        0.75,
      );
      this.callbacks.onEventToast(
        'DROWNING! Swim back to shallow shore or press [E] to board ship!',
        'warning',
      );
    }

    if (this.playerHp <= 0) {
      this.triggerDeath(
        'player_death',
        'Explorer Vital Signs Lost',
        res.isDrowning
          ? 'Bob drowned beneath alien waters. All items, units, upgrades, and stats were lost and reset.'
          : 'Bob succumbed to starvation on the frontier. All items, units, upgrades, and stats were lost and reset.',
      );
    }
  }

  private updateResourceRespawns(dt: number) {
    if (!this.world) return;
    let crystalDirty = false;
    let rockDirty = false;
    let asteroidDirty = false;

    for (const c of this.world.crystals) {
      if (!c.harvested) continue;
      if (c.respawnTimer > 0) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.harvested = false;
          c.respawnTimer = 0;
          c.hp = c.maxHp;
          c.scanned = false;

          _dummy.position.set(c.x, c.spawnPosY, c.z);
          _dummy.rotation.set(c.rotX, c.rotY, c.rotZ);
          _dummy.scale.set(c.scaleX, c.scaleY, c.scaleZ);
          _dummy.updateMatrix();

          if (c.isSpaceAsteroid) {
            this.world.asteroidMesh.setMatrixAt(c.instanceIndex, _dummy.matrix);
            asteroidDirty = true;
          } else if (c.nodeKind === 'rock') {
            this.world.rockMesh.setMatrixAt(c.instanceIndex, _dummy.matrix);
            rockDirty = true;
            this.particles.spawnBurst(c.x, c.y, c.z, '#94a3b8', 8, 6, 0.65);
          } else {
            this.world.crystalMesh.setMatrixAt(c.instanceIndex, _dummy.matrix);
            crystalDirty = true;
            this.particles.spawnBurst(
              c.x,
              c.y,
              c.z,
              this.currentPlanet.biome.crystalColor,
              10,
              8,
              0.7,
            );
          }
        }
      }
    }

    if (crystalDirty) {
      this.world.crystalMesh.instanceMatrix.needsUpdate = true;
    }
    if (rockDirty) {
      this.world.rockMesh.instanceMatrix.needsUpdate = true;
    }
    if (asteroidDirty) {
      this.world.asteroidMesh.instanceMatrix.needsUpdate = true;
    }

    let floraTreeDirty = false;
    let palmTreeDirty = false;
    for (const t of this.world.trees) {
      if (!t.harvested) continue;
      if (t.respawnTimer > 0) {
        t.respawnTimer -= dt;
        if (t.respawnTimer <= 0) {
          t.harvested = false;
          t.respawnTimer = 0;
          t.hp = t.maxHp;
          if (this.world.floraColliders[t.colliderIndex]) {
            this.world.floraColliders[t.colliderIndex].disabled = false;
          }
          _dummy.position.set(t.x, t.spawnPosY, t.z);
          _dummy.rotation.set(t.rotX, t.rotY, t.rotZ);
          _dummy.scale.setScalar(t.scale);
          _dummy.updateMatrix();
          if (t.kind === 'flora') {
            this.world.treeTrunkMesh.setMatrixAt(t.instanceIndex, _dummy.matrix);
            this.world.treeGillMesh.setMatrixAt(t.instanceIndex, _dummy.matrix);
            this.world.treeCanopyMesh.setMatrixAt(t.instanceIndex, _dummy.matrix);
            floraTreeDirty = true;
          } else {
            this.world.palmMesh.setMatrixAt(t.instanceIndex, _dummy.matrix);
            palmTreeDirty = true;
          }
          this.particles.spawnBurst(t.x, t.y, t.z, '#d97706', 8, 6, 0.65);
        }
      }
    }
    if (floraTreeDirty) {
      this.world.treeTrunkMesh.instanceMatrix.needsUpdate = true;
      this.world.treeGillMesh.instanceMatrix.needsUpdate = true;
      this.world.treeCanopyMesh.instanceMatrix.needsUpdate = true;
    }
    if (palmTreeDirty) {
      this.world.palmMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private isProtectedFromAcidRain(x: number, z: number): boolean {
    let insideProtectionDome = false;
    for (const s of this.placedStructures) {
      if (s.record.type === 'protection_dome') {
        const d = Math.hypot(x - s.record.x, z - s.record.z);
        if (d <= PROTECTION_DOME_RADIUS) {
          insideProtectionDome = true;
          break;
        }
      }
    }
    return isAcidRainProtected({
      inShip: !this.isLanded,
      insideHabPod: this.insideHabPod,
      insideProtectionDome,
    });
  }

  private updateStructures(dt: number, wallDt: number) {
    if (this.placedStructures.length === 0) return;

    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    let extractorCount = 0;
    let bioPlanterCount = 0;
    let refineryCount = 0;
    let passiveUnitOutpostCount = 0;
    if (this.turretCooldown > 0) this.turretCooldown = Math.max(0, this.turretCooldown - dt);

    for (let i = this.placedStructures.length - 1; i >= 0; i--) {
      const s = this.placedStructures[i];
      if (s.spawnAge !== undefined && s.spawnAge < 0.65) {
        s.spawnAge += dt;
        const popScale = computeSpringPopScale(s.spawnAge, 0.58);
        s.group.scale.setScalar(popScale);
      }

      const st = s.record.type;
      if (st === 'protection_dome') {
        if (s.animPart) s.animPart.rotation.y += dt * 1.4;
        if (s.remainingLifeSec !== undefined) {
          s.remainingLifeSec -= wallDt;
          if (s.domeBubbleMat) {
            if (s.remainingLifeSec <= 10) {
              s.domeBubbleMat.opacity = 0.08 + Math.abs(Math.sin(this.elapsed * 8)) * 0.16;
            } else {
              s.domeBubbleMat.opacity = 0.16 + Math.sin(this.elapsed * 2.2) * 0.03;
            }
          }
          if (s.remainingLifeSec <= 0) {
            const { x, y, z } = s.record;
            this.buildingGroup.remove(s.group);
            s.dispose();
            this.placedStructures.splice(i, 1);
            this.particles.spawnBurst(x, y + 2.5, z, '#34d399', 18, 12, 1.0);
            this.callbacks.onEventToast('Protection Dome expired after 1m 30s!', 'info');
            this.pushTelemetryNow();
            continue;
          }
        }
      } else if (st === 'beacon_tower' && s.animPart) {
        s.animPart.rotation.y += dt * 1.8;
        s.animPart.position.y = 7.2 + Math.sin(this.elapsed * 2.8) * 0.4;
      } else if (
        st === 'extractor' ||
        st === 'quantum_drill' ||
        st === 'mining_derrick' ||
        st === 'geothermal_tap' ||
        st === 'ore_crusher' ||
        st === 'seismic_thumper'
      ) {
        extractorCount++;
        if (s.animPart) s.animPart.rotation.y += dt * 4.8;
      } else if (
        st === 'solar_array' ||
        st === 'capacitor_pylon' ||
        st === 'heavy_capacitor_pylon' ||
        st === 'plasma_generator' ||
        st === 'plasma_generator_mk2' ||
        st === 'fusion_reactor' ||
        st === 'solar_concentrator' ||
        st === 'quantum_beacon'
      ) {
        if (s.animPart) {
          s.animPart.rotation.y =
            st === 'solar_array'
              ? Math.sin(this.elapsed * 0.42) * 0.36
              : s.animPart.rotation.y + dt * 2.1;
        }
        const dist = Math.hypot(anchor.x - s.record.x, anchor.z - s.record.z);
        if (dist < 52) {
          this.boostEnergy = Math.min(100, this.boostEnergy + dt * 20);
          if (this.engineHp < 100) {
            this.engineHp = Math.min(100, this.engineHp + dt * 7);
          }
        }
      } else if (isHabPodType(st)) {
        if (s.animPart) s.animPart.rotation.y += dt * 0.8;
        if (s.interior?.interiorAnimPart) {
          s.interior.interiorAnimPart.rotation.y += dt * 1.1;
        }
        if (st === 'bio_hab_pod') bioPlanterCount++;
        if (st === 'science_hab_pod') refineryCount++;
        if (st === 'command_hab_pod') passiveUnitOutpostCount++;
        const dist = Math.hypot(anchor.x - s.record.x, anchor.z - s.record.z);
        if (dist < 9.5 || (this.insideHabPod && this.insidePodId === s.record.id)) {
          this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + dt * 25);
          this.oxygenPct = 100;
          this.hungerPct = Math.min(100, this.hungerPct + dt * 15);
          if (st === 'command_hab_pod') {
            this.boostEnergy = Math.min(100, this.boostEnergy + dt * 18);
          }
        }
      } else if (
        st === 'bio_planter' ||
        st === 'flora_greenhouse' ||
        st === 'hydroponic_bay' ||
        st === 'botanical_nursery' ||
        st === 'xenobiology_lab'
      ) {
        bioPlanterCount++;
        if (st === 'xenobiology_lab') passiveUnitOutpostCount++;
        if (s.animPart) s.animPart.rotation.y += dt * 0.7;
      } else if (
        st === 'med_station' ||
        st === 'oxygen_condenser' ||
        st === 'atmosphere_scrubber' ||
        st === 'atmospheric_scrubber_mk2' ||
        st === 'nanite_workshop' ||
        st === 'water_purifier' ||
        st === 'storm_arrester'
      ) {
        if (s.animPart) s.animPart.rotation.y += dt * 1.6;
        const dist = Math.hypot(anchor.x - s.record.x, anchor.z - s.record.z);
        if (dist < 26) {
          if (st === 'med_station' || st === 'nanite_workshop') {
            this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + dt * 12);
          }
          if (st === 'med_station' || st === 'water_purifier') {
            this.hungerPct = Math.min(100, this.hungerPct + dt * 14);
          }
          this.oxygenPct = Math.min(100, this.oxygenPct + dt * 26);
        }
      } else if (st === 'docking_gantry') {
        if (s.animPart) s.animPart.rotation.y += dt * 0.9;
        const shipDist = Math.hypot(this.shipPos.x - s.record.x, this.shipPos.z - s.record.z);
        if (shipDist < 42) {
          this.hullHp = Math.min(this.maxHullHp, this.hullHp + dt * 6);
          this.engineHp = Math.min(100, this.engineHp + dt * 10);
        }
      } else if (
        st === 'refinery_forge' ||
        st === 'alloy_foundry' ||
        st === 'alloy_smelter' ||
        st === 'quantum_synthesizer' ||
        st === 'mineral_refinery_mk2' ||
        st === 'automated_smeltery' ||
        st === 'bio_reactor'
      ) {
        refineryCount++;
        if (s.animPart) s.animPart.rotation.y += dt * 2.4;
      } else if (
        st === 'defense_turret' ||
        st === 'heavy_turret' ||
        st === 'plasma_turret' ||
        st === 'ion_defense_pylon'
      ) {
        if (s.animPart) {
          s.animPart.rotation.y += dt * 0.9;
        }
        if (this.world && this.turretCooldown <= 0) {
          let targetThreat = null;
          let bestDist = st === 'defense_turret' ? 30 : 42;
          for (const c of this.world.creatures) {
            if (c.dead || c.tamed) continue;
            const hostile =
              c.species.temperament === 'aggressive' ||
              (c.species.temperament === 'neutral' && c.provoked);
            if (!hostile) continue;
            const d = Math.hypot(c.x - s.record.x, c.z - s.record.z);
            if (d < bestDist) {
              bestDist = d;
              targetThreat = c;
            }
          }
          if (targetThreat) {
            this.turretCooldown = 1.6;
            if (s.animPart) {
              s.animPart.rotation.y = Math.atan2(
                targetThreat.x - s.record.x,
                targetThreat.z - s.record.z,
              );
            }
            targetThreat.hp -= st === 'defense_turret' ? 26 : 38;
            targetThreat.hitFlashTimer = 0.14;
            this.particles.spawnBurst(
              targetThreat.x,
              targetThreat.y + 1.0,
              targetThreat.z,
              st === 'ion_defense_pylon' ? '#38bdf8' : '#fb7185',
              10,
              8,
              0.7,
            );
            if (targetThreat.hp <= 0) {
              targetThreat.dead = true;
              targetThreat.koTimer = 0.45;
              targetThreat.respawnTimer = 28;
              targetThreat.provoked = false;
              this.food += targetThreat.species.foodYield;
              this.credits += 45;
            }
          }
        }
      } else if (st === 'planet_teleporter') {
        if (s.animPart) {
          s.animPart.rotation.y += dt * 2.8;
          s.animPart.rotation.z += dt * 1.4;
        }
      } else if (st === 'timber_watchtower') {
        if (s.animPart) s.animPart.rotation.y += dt * 1.5;
        const dist = Math.hypot(anchor.x - s.record.x, anchor.z - s.record.z);
        if (dist < 34) {
          this.playerHp = Math.min(this.maxPlayerHp, this.playerHp + dt * 10);
          this.oxygenPct = Math.min(100, this.oxygenPct + dt * 18);
        }
      } else if (
        st === 'stellar_observatory' ||
        st === 'comms_relay_tower' ||
        st === 'field_armory' ||
        st === 'cargo_depot' ||
        st === 'orbital_uplink_dish'
      ) {
        passiveUnitOutpostCount++;
        if (s.animPart) s.animPart.rotation.y += dt * 1.1;
      } else if (s.animPart) {
        s.animPart.rotation.y += dt * 1.1;
      }
    }

    if (extractorCount > 0) {
      this.extractorTimer += wallDt;
      if (this.extractorTimer >= 8) {
        this.extractorTimer = 0;
        const ferriteGain = extractorCount;
        const copperGain = Math.max(1, Math.floor(extractorCount / 2));
        const unitGain = extractorCount * 15;
        this.ferrite += ferriteGain;
        this.copper += copperGain;
        this.credits += unitGain;
        this.callbacks.onDiscoverResource?.('ferrite', ferriteGain);
        this.callbacks.onDiscoverResource?.('copper', copperGain);
      }
    }

    if (bioPlanterCount > 0) {
      this.bioPlanterTimer += wallDt;
      if (this.bioPlanterTimer >= 16) {
        this.bioPlanterTimer = 0;
        this.food += bioPlanterCount;
      }
    }

    if (refineryCount > 0) {
      this.refineryTimer += wallDt;
      if (this.refineryTimer >= 13) {
        this.refineryTimer = 0;
        this.tritium += refineryCount;
        this.quantum += refineryCount;
        this.gold += 1;
        this.callbacks.onDiscoverResource?.('tritium', refineryCount);
        this.callbacks.onDiscoverResource?.('quantum', refineryCount);
        this.callbacks.onDiscoverResource?.('gold', 1);
      }
    }

    if (passiveUnitOutpostCount > 0) {
      this.outpostPassiveTimer += wallDt;
      if (this.outpostPassiveTimer >= 10) {
        this.outpostPassiveTimer = 0;
        this.credits += passiveUnitOutpostCount * 22;
      }
    }
  }

  private updateTitleFlyover(dt: number) {
    // Calm hero cruise keeping the full starship cleanly framed in the right two-thirds
    const t = this.elapsed * 0.55;
    this.shipPos.set(
      2.6 + Math.sin(t * 0.7) * 1.1,
      21.5 + Math.sin(t) * 0.9,
      16 + Math.cos(t * 0.5) * 1.1,
    );
    this.shipYaw = 0.34 + Math.sin(t * 0.6) * 0.05;
    this.shipPitch = -0.04 + Math.cos(t) * 0.025;
    this.shipRoll = -0.14 + Math.sin(t * 0.7) * 0.05;
    this.animateShipTransform(dt, false);
  }

  private updateHangarShowcase(dt: number) {
    if (!this.isDraggingHangar) {
      this.hangarYaw += dt * 0.35;
    }
    this.shipRoll = THREE.MathUtils.damp(this.shipRoll, 0, 6, dt);
    this.shipPitch = THREE.MathUtils.damp(this.shipPitch, 0, 6, dt);
    this.animateShipTransform(dt, false);
  }

  private updateSpaceTransit(dt: number) {
    if (!this.spaceTransit || !this.transitTargetPlanet) return;

    const engPerf = computeEnginePerformance(this.engineHp);
    const ionCoilTurn = this.craftedUpgrades.has('ion_thruster_coil') ? 1.22 : 1.0;
    const ionCoilSpeed = this.craftedUpgrades.has('ion_thruster_coil') ? 1.14 : 1.0;
    const turnRate = this.shipStats.turnRate * 0.92 * engPerf.turnFactor * ionCoilTurn;
    const yawLeft = this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft');
    const yawRight = this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight');
    const ascend = this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp');
    const descend = this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown');
    const boostKey =
      this.heldKeys.has('KeyB') ||
      this.heldKeys.has('ShiftLeft') ||
      this.heldKeys.has('ShiftRight');

    if (boostKey && !engPerf.boostAvailable && this.engineWarnCooldown <= 0) {
      this.engineWarnCooldown = 2.4;
      this.callbacks.onEventToast('Engines critical — Boost offline! Press [R] to repair!', 'warning');
    }

    const hasZenith = this.craftedUpgrades.has('zenith_core');
    const hasFuel = this.shipFuel > 0 || hasZenith;
    const isBoosting = boostKey && hasFuel && engPerf.boostAvailable && (hasZenith || this.boostEnergy > 4);

    if (hasZenith) {
      this.boostEnergy = 100;
    } else if (isBoosting) {
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 16);
    } else {
      this.boostEnergy = Math.min(100, this.boostEnergy + dt * 22);
    }

    let yawInput = 0;
    if (yawLeft) yawInput += 1;
    if (yawRight) yawInput -= 1;
    this.shipYawVel = THREE.MathUtils.damp(this.shipYawVel, yawInput * turnRate, 8.5, dt);
    this.shipYaw += this.shipYawVel * dt;

    let pitchInput = 0;
    if (ascend) pitchInput += 1;
    if (descend) pitchInput -= 1;
    this.shipPitchVel = THREE.MathUtils.damp(this.shipPitchVel, pitchInput * 1.35 * engPerf.turnFactor, 8.5, dt);
    this.shipPitch = THREE.MathUtils.clamp(
      this.shipPitch + this.shipPitchVel * dt,
      -0.82,
      0.82,
    );

    const targetPos = this.spaceTransit.destinationPos;

    const sputterWobble =
      engPerf.status === 'damaged' || engPerf.status === 'critical'
        ? Math.sin(this.elapsed * 9.5) * 0.08
        : 0;
    const targetRoll = (this.shipYawVel / Math.max(0.5, turnRate)) * 0.5 + sputterWobble;
    this.shipRoll = THREE.MathUtils.damp(this.shipRoll, targetRoll, 7.5, dt);

    const hullPerf = computeHullFlightPerformance(this.hullHp, this.maxHullHp);
    const fuelSpeedFactor = hasFuel ? 1.0 : 0.65;
    const spaceCruise = 50 * engPerf.speedFactor * hullPerf.speedFactor * fuelSpeedFactor * ionCoilSpeed;
    const spaceHyper = 104 * engPerf.speedFactor * hullPerf.speedFactor * ionCoilSpeed;
    const targetSpeed = isBoosting ? spaceHyper : spaceCruise;
    this.shipSpeed = THREE.MathUtils.damp(this.shipSpeed, targetSpeed, 3.6, dt);

    if (hullPerf.isCriticalDescent) {
      this.shipPitch = THREE.MathUtils.damp(this.shipPitch, hullPerf.forcedSinkPitch, 3.8, dt);
      if (this.criticalDescentWarnCooldown <= 0) {
        this.criticalDescentWarnCooldown = 3.0;
        this.callbacks.onEventToast(
          'CRITICAL HULL (<20%) — Ship losing altitude! Press [R] to repair!',
          'warning',
        );
      }
    }

    _forward.set(
      -Math.sin(this.shipYaw) * Math.cos(this.shipPitch),
      Math.sin(this.shipPitch),
      -Math.cos(this.shipYaw) * Math.cos(this.shipPitch),
    );
    _forward.normalize();

    this.shipPos.addScaledVector(_forward, this.shipSpeed * dt);
    if (hullPerf.isCriticalDescent) {
      this.shipPos.y -= hullPerf.forcedSinkRate * 0.55 * dt;
    }

    // Check Mid-Space Asteroid Belt collisions!
    if (this.crashCooldown <= 0) {
      for (const a of this.spaceTransit.asteroids) {
        if (a.harvested) continue;
        const dx = this.shipPos.x - a.x;
        const dy = this.shipPos.y - a.y;
        const dz = this.shipPos.z - a.z;
        const hitDist = 3.4 * a.scale + 1.4;
        if (dx * dx + dy * dy + dz * dz < hitDist * hitDist) {
          a.harvested = true;
          this.particles.spawnBurst(a.x, a.y, a.z, '#f97316', 24, 20, 1.4);
          this.shipRoll += (Math.random() > 0.5 ? 1 : -1) * 0.55;
          this.handleShipCrash('Asteroid Collision', this.shipSpeed, 1.05, false);
          if (this.mode !== 'playing') return;
          break;
        }
      }
    }

    this.animateShipTransform(dt, isBoosting);

    // Hyper-drive plasma exhaust & wingtip streaks
    if (Math.random() < (isBoosting ? 0.98 : 0.65)) {
      const eng = getEngineSpec(this.shipConfig.engine);
      _vecA.copy(this.shipPos).addScaledVector(_forward, -2.4);
      this.particles.spawn(
        _vecA.x + (Math.random() - 0.5) * 0.45,
        _vecA.y + (Math.random() - 0.5) * 0.3,
        _vecA.z + (Math.random() - 0.5) * 0.45,
        -_forward.x * 16,
        -_forward.y * 16,
        -_forward.z * 16,
        isBoosting ? '#38bdf8' : eng.color,
        isBoosting ? 1.15 : 0.65,
        0.38,
      );
    }

    // Space corridor asteroid mining
    const miningHeld = this.heldKeys.has('KeyF') || this.mouseFireHeld;
    this.updateSpaceAsteroidMining(dt, miningHeld);

    const speedNorm = THREE.MathUtils.clamp((this.shipSpeed - 35) / 70, 0, 1);
    this.spaceTransit.update(dt, this.elapsed, this.shipPos, _forward, speedNorm, isBoosting);

    // Check planetary arrival -> smooth Atmospheric Entry Dive!
    const distToPlanet = this.shipPos.distanceTo(targetPos);
    if (distToPlanet <= 56) {
      const arriving = this.transitTargetPlanet;
      this.scene.remove(this.spaceTransit.root);
      this.spaceTransit.dispose();
      this.spaceTransit = null;
      this.transitTargetPlanet = null;

      this.flightPhase = 'entry';
      this.entryTimer = 1.65;
      this.warpTimer = 1.1;
      this.planetsVisited += 1;
      this.loadPlanetWorld(arriving, true);
      this.callbacks.onPlanetChanged?.(arriving);
      soundEngine.playDiscoveryChime(2);
      this.particles.spawnBurst(
        this.shipPos.x,
        this.shipPos.y,
        this.shipPos.z,
        arriving.biome.skyHorizon,
        28,
        24,
        1.5,
      );
      this.callbacks.onEventToast(
        `Entering ${arriving.name} atmosphere — ${arriving.biome.label}!`,
        'discovery',
      );
    } else if (distToPlanet > 760) {
      // Gently turn course back toward destination if player flew far out into deep void
      const homeYaw = Math.atan2(-(targetPos.x - this.shipPos.x), -(targetPos.z - this.shipPos.z));
      this.shipYaw = dampAngle(this.shipYaw, homeYaw, 3.0, dt);
    }
  }

  private updateSpaceAsteroidMining(dt: number, miningHeld: boolean) {
    if (!this.spaceTransit || !miningHeld) {
      if (this.flightPhase === 'space') this.miningBeamMesh.visible = false;
      return;
    }

    _vecB.copy(this.shipPos).addScaledVector(_forward, 2.4);
    let hitAsteroid = null;
    let bestScore = Infinity;

    for (const a of this.spaceTransit.asteroids) {
      if (a.harvested) continue;
      _vecA.set(a.x - this.shipPos.x, a.y - this.shipPos.y, a.z - this.shipPos.z);
      const dist = _vecA.length();
      if (dist > 95 || dist < 1) continue;
      _vecA.divideScalar(dist);
      const dot = _vecA.dot(_forward);
      if (dot > 0.72) {
        const score = dist * (1.25 - dot);
        if (score < bestScore) {
          bestScore = score;
          hitAsteroid = a;
        }
      }
    }

    if (hitAsteroid) {
      _vecC.set(hitAsteroid.x, hitAsteroid.y, hitAsteroid.z);
      const dist = _vecB.distanceTo(_vecC);
      this.miningBeamMesh.visible = true;
      this.miningBeamMesh.position.copy(_vecB);
      this.miningBeamMesh.lookAt(_vecC);
      this.miningBeamMesh.scale.set(1, 1, dist);

      hitAsteroid.hp -= dt * 110;
      this.miningSoundTick += dt;
      if (this.miningSoundTick >= 0.09) {
        this.miningSoundTick = 0;
        soundEngine.playMiningTick();
      }
      if (hitAsteroid.hp <= 0) {
        hitAsteroid.harvested = true;
        this.tritium += 8;
        this.credits += 95;
        this.callbacks.onDiscoverResource?.('tritium', 8);
        soundEngine.playCrystalHarvest();
        this.particles.spawnBurst(hitAsteroid.x, hitAsteroid.y, hitAsteroid.z, '#38bdf8', 22, 18, 1.3);
        this.callbacks.onEventToast('Mined Deep Space Asteroid (+8 Tritium, +95 u)', 'discovery');
      }
    } else {
      _vecC.copy(_vecB).addScaledVector(_forward, 60);
      this.miningBeamMesh.visible = true;
      this.miningBeamMesh.position.copy(_vecB);
      this.miningBeamMesh.lookAt(_vecC);
      this.miningBeamMesh.scale.set(0.8, 0.8, 60);
    }
  }

  private updateGameplay(dt: number) {
    const engPerf = computeEnginePerformance(this.engineHp);
    const hullPerf = computeHullFlightPerformance(this.hullHp, this.maxHullHp);
    const ionCoilTurn = this.craftedUpgrades.has('ion_thruster_coil') ? 1.22 : 1.0;
    const ionCoilSpeed = this.craftedUpgrades.has('ion_thruster_coil') ? 1.14 : 1.0;
    const turnRate = this.shipStats.turnRate * engPerf.turnFactor * ionCoilTurn;
    const yawLeft = this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft');
    const yawRight = this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight');
    const ascend = this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp');
    const descend = this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown');
    const boostKey =
      this.heldKeys.has('KeyB') ||
      this.heldKeys.has('ShiftLeft') ||
      this.heldKeys.has('ShiftRight');

    if (boostKey && !engPerf.boostAvailable && this.engineWarnCooldown <= 0) {
      this.engineWarnCooldown = 2.4;
      this.callbacks.onEventToast('Engines critical — Boost offline! Press [R] to repair!', 'warning');
    }

    const hasZenith = this.craftedUpgrades.has('zenith_core');
    const hasFuel = this.shipFuel > 0 || hasZenith;
    const isBoosting = boostKey && hasFuel && engPerf.boostAvailable && (hasZenith || this.boostEnergy > 4);
    if (boostKey && !hasFuel && this.fuelWarnCooldown <= 0) {
      this.fuelWarnCooldown = 3.0;
      this.callbacks.onEventToast(
        'Fuel tank empty (0/10 L) — Boost offline! Craft Ship Fuel from 5 Ferrite [G]!',
        'warning',
      );
    }

    const boostRegenMult = this.craftedUpgrades.has('thruster_overdrive') ? 1.45 : 1.0;
    if (hasZenith) {
      this.boostEnergy = 100;
    } else if (isBoosting) {
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 26);
    } else {
      this.boostEnergy = Math.min(100, this.boostEnergy + dt * 16 * boostRegenMult);
    }

    // Smooth angular velocity & aerodynamic banking roll
    let yawInput = 0;
    if (yawLeft) yawInput += 1;
    if (yawRight) yawInput -= 1;
    this.shipYawVel = THREE.MathUtils.damp(this.shipYawVel, yawInput * turnRate, 8.5, dt);
    this.shipYaw += this.shipYawVel * dt;

    const sputterRoll =
      hullPerf.isCriticalDescent
        ? Math.sin(this.elapsed * 14.5) * 0.14
        : engPerf.status === 'damaged' || engPerf.status === 'critical'
          ? Math.sin(this.elapsed * 11.2) * 0.085
          : engPerf.status === 'sputtering'
            ? Math.sin(this.elapsed * 7.5) * 0.03
            : 0;
    const weatherRoll =
      (this.currentWeather === 'dust_storm' ||
        this.currentWeather === 'sandstorm' ||
        this.currentWeather === 'tornado' ||
        this.currentWeather === 'blizzard' ||
        this.currentWeather === 'cryo_gale') &&
      this.shipPos.y <= 185
        ? Math.sin(this.elapsed * 5.6) * (this.currentWeather === 'tornado' ? 0.095 : 0.045)
        : 0;
    const targetRoll =
      (this.shipYawVel / Math.max(0.5, turnRate)) * 0.46 +
      sputterRoll +
      weatherRoll;
    this.shipRoll = THREE.MathUtils.damp(this.shipRoll, targetRoll, 7.5, dt);

    // Smooth vertical climb/dive angular velocity — NO auto-leveling when steering released
    let pitchInput = 0;
    if (ascend) pitchInput += 1;
    if (descend) pitchInput -= 1;
    this.shipPitchVel = THREE.MathUtils.damp(
      this.shipPitchVel,
      pitchInput * 1.32 * engPerf.turnFactor,
      9.0,
      dt,
    );
    this.shipPitch = THREE.MathUtils.clamp(
      this.shipPitch + this.shipPitchVel * dt,
      -0.78,
      0.88,
    );
    if (hullPerf.isCriticalDescent) {
      // Below 20% hull health: ship loses lift and starts going down!
      const maxPullPitch = -0.06;
      const targetCritPitch = Math.min(maxPullPitch, hullPerf.forcedSinkPitch);
      this.shipPitch = THREE.MathUtils.damp(this.shipPitch, targetCritPitch, 3.6, dt);
      if (this.criticalDescentWarnCooldown <= 0) {
        this.criticalDescentWarnCooldown = 2.8;
        this.callbacks.onEventToast(
          'HULL BELOW 20% — Ship losing altitude! Press [R] to repair before crashing!',
          'warning',
        );
      }
    }

    // Less hull health = slower flight, compounded cleanly with engine integrity
    const weatherSpec = WEATHER_SPECS[this.currentWeather];
    const overdriveSpeedMult =
      (hasZenith ? 1.35 : this.craftedUpgrades.has('thruster_overdrive') ? 1.22 : 1.0) *
      ionCoilSpeed;
    const fuelCruiseMult = hasFuel ? 1.0 : 0.6;
    const baseMax =
      this.shipStats.maxSpeedUnits *
      1.18 *
      weatherSpec.speedMultiplier *
      engPerf.speedFactor *
      hullPerf.speedFactor *
      overdriveSpeedMult;
    const targetSpeed = isBoosting
      ? baseMax * this.shipStats.boostMultiplier
      : baseMax * 0.72 * fuelCruiseMult;
    this.shipSpeed = THREE.MathUtils.damp(this.shipSpeed, targetSpeed, 3.8, dt);

    // Compute movement vector from yaw & pitch (forward = -Z)
    _forward.set(
      -Math.sin(this.shipYaw) * Math.cos(this.shipPitch),
      Math.sin(this.shipPitch),
      -Math.cos(this.shipYaw) * Math.cos(this.shipPitch),
    );
    _forward.normalize();

    this.shipPos.addScaledVector(_forward, this.shipSpeed * dt);
    if (hullPerf.isCriticalDescent) {
      this.shipPos.y -= hullPerf.forcedSinkRate * dt;
    }

    // Terrain collision vs soft low-speed hover cushion
    const terrainY = this.sampleTerrainHeight(
      this.shipPos.x,
      this.shipPos.z,
    );
    const surfaceBase = Math.max(
      terrainY,
      samplePlanetSurfaceWaterY(this.currentPlanet, this.shipPos.x, this.shipPos.z),
    );
    const crashCeiling = surfaceBase + 2.2;
    const hoverFloor = surfaceBase + 4.2;
    const isDivingOrFast = this.shipPitch < -0.14 || isBoosting || this.shipSpeed > 23;

    if (this.shipPos.y < crashCeiling && (hullPerf.isCriticalDescent || isDivingOrFast)) {
      if (hullPerf.isCriticalDescent) {
        this.hullHp = 0;
        this.playerHp = 0;
        this.triggerDeath(
          'critical_crash',
          'Fatal Descent Crash',
          'Your critically damaged ship (<20% hull) lost altitude and crashed into the planet surface. All items, units, upgrades, and stats were lost.',
        );
        return;
      }
      const divePitch = this.shipPitch;
      this.shipPos.y = surfaceBase + 2.8;
      this.shipPitch = Math.max(0.2, this.shipPitch + 0.36);
      this.shipRoll += (Math.random() > 0.5 ? 1 : -1) * 0.48;
      if (this.crashCooldown <= 0) {
        this.handleShipCrash(
          'Terrain Crash',
          this.shipSpeed,
          Math.min(1.5, 0.8 + Math.abs(divePitch) * 1.1),
          true,
        );
        if (this.mode !== 'playing') return;
      }
    } else if (!hullPerf.isCriticalDescent && !isDivingOrFast && this.shipPos.y < hoverFloor) {
      this.shipPos.y = THREE.MathUtils.damp(this.shipPos.y, hoverFloor, 14, dt);
      if (this.shipPitch < 0) this.shipPitch = THREE.MathUtils.damp(this.shipPitch, 0.04, 10, dt);
    } else if (this.shipPos.y < surfaceBase + 1.1) {
      // Hard terrain floor clamp even during crash cooldown so ship never clips underground
      this.shipPos.y = surfaceBase + 1.6;
      if (this.shipPitch < 0) this.shipPitch = 0.12;
    }

    // Check collisions with monoliths, crystal formations, orbital asteroids & sentinel drones
    if (this.crashCooldown <= 0) {
      this.checkPlanetaryObstacleCollisions();
      if (this.mode !== 'playing') return;
    }

    // Atmospheric re-entry plasma streaks during entry dive
    if (this.flightPhase === 'entry' && Math.random() < 0.9) {
      this.particles.spawn(
        this.shipPos.x + (Math.random() - 0.5) * 3.5,
        this.shipPos.y + (Math.random() - 0.5) * 1.4,
        this.shipPos.z + (Math.random() - 0.5) * 3.5,
        -_forward.x * 12,
        -_forward.y * 12 + 2,
        -_forward.z * 12,
        this.currentPlanet.biome.skyHorizon,
        0.85,
        0.4,
      );
    }

    // Leave planet borders or climb above upper atmosphere to launch into Deep Space flight!
    const radialDist = Math.hypot(this.shipPos.x, this.shipPos.z);
    if (
      this.borderWarpCooldown <= 0 &&
      (radialDist > PLANET_SURFACE_RADIUS || this.shipPos.y > PLANET_ORBITAL_CEILING)
    ) {
      this.warpAcrossBorder();
      return;
    }

    this.animateShipTransform(dt, isBoosting);

    // Engine exhaust + wingtip contrail particles
    if (Math.random() < (isBoosting ? 0.95 : 0.45)) {
      const eng = getEngineSpec(this.shipConfig.engine);
      _vecA.copy(this.shipPos).addScaledVector(_forward, -2.3);
      this.particles.spawn(
        _vecA.x + (Math.random() - 0.5) * 0.5,
        _vecA.y + (Math.random() - 0.5) * 0.3,
        _vecA.z + (Math.random() - 0.5) * 0.5,
        -_forward.x * 8,
        -_forward.y * 8 + (Math.random() - 0.5) * 1.5,
        -_forward.z * 8,
        engPerf.status === 'critical' ? '#ef4444' : engPerf.status === 'damaged' ? '#f97316' : eng.color,
        isBoosting ? 0.9 : 0.55,
        0.34,
      );
    }

    // Mining laser & target acquisition
    const miningHeld = this.heldKeys.has('KeyF') || this.mouseFireHeld;
    this.updateMiningAndTargets(dt, miningHeld);

    // Sentinel drones AI & telegraph attack
    this.updateSentinels(dt);
  }

  private checkPlanetaryObstacleCollisions() {
    if (!this.world) return;

    // 1. Monolith pillars
    for (const m of this.world.monoliths) {
      const horiz = Math.hypot(this.shipPos.x - m.x, this.shipPos.z - m.z);
      if (horiz < 4.8 && this.shipPos.y < m.y + 7.5 && this.shipPos.y > m.y - 11.0) {
        const pushX = (this.shipPos.x - m.x) / Math.max(0.5, horiz);
        const pushZ = (this.shipPos.z - m.z) / Math.max(0.5, horiz);
        this.shipPos.x = m.x + pushX * 5.6;
        this.shipPos.z = m.z + pushZ * 5.6;
        this.shipRoll += 0.45;
        this.handleShipCrash('Monolith Impact', this.shipSpeed, 1.0, false);
        return;
      }
    }

    // 2. Harvestable crystal clusters & high-orbit asteroids
    for (const c of this.world.crystals) {
      if (c.harvested) continue;
      const distSq =
        (this.shipPos.x - c.x) ** 2 +
        (this.shipPos.y - c.y) ** 2 +
        (this.shipPos.z - c.z) ** 2;
      const hitRad = (c.isSpaceAsteroid ? c.radius * 0.92 : c.radius * 0.78) + 1.25;
      if (distSq < hitRad * hitRad) {
        const d = Math.max(0.5, Math.sqrt(distSq));
        this.shipPos.x = c.x + ((this.shipPos.x - c.x) / d) * (hitRad + 1.6);
        this.shipPos.y = Math.max(this.shipPos.y, c.y + 1.8);
        this.shipPos.z = c.z + ((this.shipPos.z - c.z) / d) * (hitRad + 1.6);
        this.shipRoll -= 0.42;
        this.handleShipCrash(
          c.isSpaceAsteroid
            ? 'Orbital Asteroid Impact'
            : c.nodeKind === 'rock'
              ? 'Boulder Impact'
              : 'Crystal Spire Crash',
          this.shipSpeed,
          0.92,
          false,
        );
        return;
      }
    }

    // 3. Mid-air Sentinel Drone collision
    for (const s of this.world.sentinels) {
      if (s.hp <= 0) continue;
      const distSq =
        (this.shipPos.x - s.x) ** 2 +
        (this.shipPos.y - s.y) ** 2 +
        (this.shipPos.z - s.z) ** 2;
      if (distSq < 3.4 * 3.4) {
        s.hp -= 35;
        s.hitFlashTimer = 0.2;
        this.shipRoll += 0.5;
        this.handleShipCrash('Sentinel Mid-Air Collision', this.shipSpeed, 1.05, false);
        return;
      }
    }

    // 4. Giant Alien Flora / Tree collisions
    for (const tree of this.world.floraColliders) {
      if (tree.disabled) continue;
      const horiz = Math.hypot(this.shipPos.x - tree.x, this.shipPos.z - tree.z);
      const hitRad = tree.radius + 1.1;
      if (horiz < hitRad && this.shipPos.y < tree.y + tree.height + 0.8 && this.shipPos.y > tree.y - 1.5) {
        const nx = (this.shipPos.x - tree.x) / Math.max(0.4, horiz);
        const nz = (this.shipPos.z - tree.z) / Math.max(0.4, horiz);
        this.shipPos.x = tree.x + nx * (hitRad + 1.4);
        this.shipPos.z = tree.z + nz * (hitRad + 1.4);
        this.shipRoll += (Math.random() > 0.5 ? 1 : -1) * 0.35;
        this.handleShipCrash('Flora Tree Collision', this.shipSpeed, 0.85, false);
        return;
      }
    }

    // 5. Player-Built Outpost Structure collisions
    for (const st of this.placedStructures) {
      const bounds = STRUCTURE_COLLIDER_BOUNDS[st.record.type];
      const horiz = Math.hypot(this.shipPos.x - st.record.x, this.shipPos.z - st.record.z);
      const hitRad = bounds.radius + 1.1;
      if (
        horiz < hitRad &&
        this.shipPos.y < st.record.y + bounds.height + 0.8 &&
        this.shipPos.y > st.record.y - 1.5
      ) {
        const nx = (this.shipPos.x - st.record.x) / Math.max(0.4, horiz);
        const nz = (this.shipPos.z - st.record.z) / Math.max(0.4, horiz);
        this.shipPos.x = st.record.x + nx * (hitRad + 1.8);
        this.shipPos.z = st.record.z + nz * (hitRad + 1.8);
        this.shipRoll -= 0.42;
        this.handleShipCrash(
          `${BUILDING_BLUEPRINTS[st.record.type].name} Collision`,
          this.shipSpeed,
          0.95,
          false,
        );
        return;
      }
    }
  }

  private resolveExplorerCollisions() {
    if (!this.world) return;
    const bodyRad = 0.68;

    const pushOut2D = (cx: number, cz: number, minRad: number, topY: number) => {
      // Allow jetpack flight cleanly above obstacles without horizontal pushback
      if (this.explorerPos.y > topY) return;
      const dx = this.explorerPos.x - cx;
      const dz = this.explorerPos.z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < minRad * minRad) {
        const d = Math.max(0.05, Math.sqrt(distSq));
        this.explorerPos.x = cx + (dx / d) * minRad;
        this.explorerPos.z = cz + (dz / d) * minRad;
      }
    };

    for (const m of this.world.monoliths) {
      pushOut2D(m.x, m.z, 4.4 + bodyRad, m.y + 8.0);
    }
    for (const c of this.world.crystals) {
      if (c.harvested || c.isSpaceAsteroid) continue;
      pushOut2D(c.x, c.z, c.radius * 0.55 + bodyRad, c.y + c.radius * 1.6);
    }
    for (const tree of this.world.floraColliders) {
      if (tree.disabled) continue;
      pushOut2D(tree.x, tree.z, tree.radius * 0.58 + bodyRad, tree.y + tree.height + 0.6);
    }
    for (const st of this.placedStructures) {
      const bounds = STRUCTURE_COLLIDER_BOUNDS[st.record.type];
      pushOut2D(st.record.x, st.record.z, bounds.radius * 0.8 + bodyRad, st.record.y + bounds.height + 0.6);
    }
    if (this.ship) {
      pushOut2D(this.ship.root.position.x, this.ship.root.position.z, 2.3 + bodyRad, this.ship.root.position.y + 3.2);
    }
  }

  private handleShipCrash(
    cause: string,
    impactSpeed: number,
    impactFactor: number,
    bounceUp: boolean,
  ) {
    const wasCriticalDescent = isFatalDescentCrash(this.hullHp, this.maxHullHp);
    if (wasCriticalDescent) {
      this.hullHp = 0;
      this.playerHp = 0;
      this.triggerDeath(
        'critical_crash',
        'Fatal Critical-Damage Crash',
        `${cause} while your ship was going down below 20% hull integrity! All items, units, upgrades, and stats were lost.`,
      );
      return;
    }

    this.crashCooldown = 0.85;
    const prevStatus = computeEnginePerformance(this.engineHp).status;
    const res = evaluateCrashImpact({
      speed: impactSpeed,
      impactFactor,
    });
    const hullDamage = this.craftedUpgrades.has('alloy_plating')
      ? Math.max(3, Math.round(res.hullDamage * 0.75))
      : res.hullDamage;

    this.hullHp = Math.max(0, this.hullHp - hullDamage);
    this.engineHp = Math.max(5, this.engineHp - res.engineDamage);
    this.shipSpeed = res.postImpactSpeed;
    if (bounceUp) {
      this.shipPos.y += 1.4;
    }

    this.hitstopTimer = res.hitstopSec;
    this.trauma = Math.min(1, this.trauma + res.trauma);
    soundEngine.playCrashImpact(res.severity);

    // Debris, fiery sparks & dark engine smoke burst at impact
    this.particles.spawnBurst(this.shipPos.x, this.shipPos.y, this.shipPos.z, '#f97316', 24, 19, 1.25);
    this.particles.spawnBurst(this.shipPos.x, this.shipPos.y, this.shipPos.z, '#ef4444', 14, 15, 0.95);
    this.particles.spawnBurst(this.shipPos.x, this.shipPos.y, this.shipPos.z, '#475569', 14, 9, 1.15);

    const nextPerf = computeEnginePerformance(this.engineHp);

    if (this.hullHp <= 0) {
      this.playerHp = 0;
      this.triggerDeath(
        'ship_destroyed',
        'Starship Destroyed',
        `${cause} reduced ship hull integrity to 0%. All items, credits, crafted upgrades, and stats have been reset.`,
      );
      return;
    }

    const lowHullAlert =
      this.hullHp < this.maxHullHp * 0.2
        ? ' — WARNING: Hull <20%, going down! [R] Repair'
        : nextPerf.status !== prevStatus
          ? ` — Engines ${nextPerf.label}! Press [R] to repair`
          : ` (-${hullDamage} Hull, -${res.engineDamage}% Engine · [R] Repair)`;
    this.callbacks.onEventToast(`${cause}!${lowHullAlert}`, 'warning');
    this.pushTelemetryNow();
  }

  private animateShipTransform(dt: number, isBoosting: boolean) {
    if (!this.ship) return;
    const engPerf = computeEnginePerformance(this.engineHp);
    const hullPerf = computeHullFlightPerformance(this.hullHp, this.maxHullHp);
    const hoverFloat =
      this.mode === 'playing' && !this.isLanded && !this.landingAnim
        ? Math.sin(this.elapsed * 2.8) * 0.14
        : 0;
    this.ship.root.position.set(this.shipPos.x, this.shipPos.y + hoverFloat, this.shipPos.z);
    this.ship.root.rotation.order = 'YXZ';
    this.ship.root.rotation.y = this.shipYaw;
    this.ship.root.rotation.x = this.shipPitch;
    this.ship.root.rotation.z = this.shipRoll;

    // Thruster flame stretch, sputter flicker & heat tint when engines or hull are damaged
    const engSpec = getEngineSpec(this.shipConfig.engine);
    if (engPerf.status === 'critical' || hullPerf.isCriticalDescent) {
      this.ship.engineGlowMaterial.color.set('#ef4444');
    } else if (engPerf.status === 'damaged') {
      this.ship.engineGlowMaterial.color.set('#f97316');
    } else {
      this.ship.engineGlowMaterial.color.set(engSpec.color);
    }

    const sputterWave =
      engPerf.status === 'nominal' && !hullPerf.isCriticalDescent
        ? 1.0
        : engPerf.status === 'sputtering' && !hullPerf.isCriticalDescent
          ? 0.72 + Math.sin(this.elapsed * 37) * 0.28
          : 0.45 + Math.max(0, Math.sin(this.elapsed * 53)) * 0.55;

    const flameScaleZ =
      (isBoosting ? 2.15 + Math.sin(this.elapsed * 42) * 0.3 : 0.95 + Math.sin(this.elapsed * 26) * 0.14) *
      sputterWave;
    const flameThickness = (isBoosting ? 1.32 : 0.9) * (engPerf.status === 'critical' || hullPerf.isCriticalDescent ? 0.72 : 1.0);
    for (let i = 0; i < this.ship.thrusterFlames.length; i++) {
      const asym = engPerf.status === 'nominal' ? 1 : i === 0 ? 1 : 0.65 + Math.sin(this.elapsed * 29) * 0.35;
      this.ship.thrusterFlames[i].scale.set(flameThickness, flameThickness, Math.max(0.15, flameScaleZ * asym));
    }

    // Continuous trailing dark smoke & sparks when engines or hull are damaged during active flight
    if (this.mode === 'playing' && !this.isLanded && (this.engineHp < 70 || hullPerf.isCriticalDescent)) {
      const smokeRate =
        hullPerf.isCriticalDescent || engPerf.status === 'critical'
          ? 28
          : engPerf.status === 'damaged'
            ? 18
            : 9;
      this.engineSmokeCarry += smokeRate * dt;
      const emitCount = Math.floor(this.engineSmokeCarry);
      this.engineSmokeCarry -= emitCount;
      _forward.set(
        -Math.sin(this.shipYaw) * Math.cos(this.shipPitch),
        Math.sin(this.shipPitch),
        -Math.cos(this.shipYaw) * Math.cos(this.shipPitch),
      );
      for (let i = 0; i < emitCount; i++) {
        _vecA.copy(this.shipPos).addScaledVector(_forward, -2.2);
        const isSpark = Math.random() < (hullPerf.isCriticalDescent || engPerf.status === 'critical' ? 0.48 : 0.25);
        this.particles.spawn(
          _vecA.x + (Math.random() - 0.5) * 0.9,
          _vecA.y + (Math.random() - 0.5) * 0.4,
          _vecA.z + (Math.random() - 0.5) * 0.9,
          -_forward.x * 6 + (Math.random() - 0.5) * 4,
          1.2 + Math.random() * 2.5,
          -_forward.z * 6 + (Math.random() - 0.5) * 4,
          isSpark ? '#f97316' : '#334155',
          isSpark ? 0.55 : 0.95,
          isSpark ? 0.32 : 0.72,
        );
      }
    }

    // Ground contact shadow beneath ship (planet phase only)
    if (this.flightPhase === 'space') {
      this.shipShadowDisc.visible = false;
      return;
    }

    const groundY = Math.max(
      this.sampleTerrainHeight( this.shipPos.x, this.shipPos.z),
      samplePlanetSurfaceWaterY(this.currentPlanet, this.shipPos.x, this.shipPos.z),
    );
    const heightAbove = Math.max(0, this.shipPos.y - groundY);
    if (heightAbove < 38) {
      this.shipShadowDisc.visible = true;
      this.shipShadowDisc.position.set(this.shipPos.x, groundY + 0.08, this.shipPos.z);
      const scale = 0.85 + heightAbove * 0.05;
      this.shipShadowDisc.scale.setScalar(scale);
      (this.shipShadowDisc.material as THREE.MeshBasicMaterial).opacity =
        Math.max(0, 0.45 * (1 - heightAbove / 38));
    } else {
      this.shipShadowDisc.visible = false;
    }
  }

  private findAimedCrystal(origin: THREE.Vector3 = this.shipPos): WorldInteractableCrystal | null {
    if (!this.world) return null;
    const maxDist = this.isLanded ? 15.0 : 88;
    const minDot = this.isLanded ? 0.34 : 0.72;
    let best: WorldInteractableCrystal | null = null;
    let bestScore = Infinity;

    for (const c of this.world.crystals) {
      if (c.harvested) continue;
      if (this.isLanded) {
        if (c.isSpaceAsteroid) continue;
        _vecA.set(c.x - origin.x, 0, c.z - origin.z);
        const dist = _vecA.length();
        if (dist > maxDist) continue;
        const dot = dist > 0.2 ? (_vecA.x * _forward.x + _vecA.z * _forward.z) / dist : 1;
        if (dot > minDot || dist < 5.5) {
          const score = dist * (1.28 - Math.max(0, dot) * 0.8);
          if (score < bestScore) {
            bestScore = score;
            best = c;
          }
        }
      } else {
        _vecA.set(c.x - origin.x, c.y - origin.y, c.z - origin.z);
        const dist = _vecA.length();
        if (dist > maxDist || dist < 0.4) continue;
        _vecA.divideScalar(dist);
        const dot = _vecA.dot(_forward);
        if (dot > minDot) {
          const score = dist * (1.28 - Math.max(0, dot) * 0.8);
          if (score < bestScore) {
            bestScore = score;
            best = c;
          }
        }
      }
    }
    return best;
  }

  private findAimedCreature(origin: THREE.Vector3 = this.shipPos) {
    if (!this.world) return null;
    const maxDist = this.isLanded ? 8.5 : 68;
    const minDot = this.isLanded ? 0.35 : 0.82;
    let best = null;
    let bestScore = Infinity;
    for (const c of this.world.creatures) {
      if (c.dead) continue;
      if (this.isLanded && c.tamed) continue;
      _vecA.set(c.x - origin.x, c.y + 0.8 - origin.y, c.z - origin.z);
      const dist = _vecA.length();
      if (dist > maxDist || dist < 0.4) continue;
      _vecA.divideScalar(dist);
      const dot = _vecA.dot(_forward);
      if (dot > minDot || (this.isLanded && dist < 3.6)) {
        const score = dist * (1.25 - Math.max(0, dot) * 0.75);
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }
    }
    return best;
  }

  private awardHarvestedNode(node: WorldInteractableCrystal, toolName?: string, bonusOre = 0) {
    if (!this.world) return;
    node.harvested = true;
    node.respawnTimer = 60 + Math.random() * 60;
    _dummy.position.set(0, -9999, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();

    const salvageBonus =
      (this.craftedUpgrades.has('salvage_laser_mod') ? 2 : 0) +
      (this.craftedUpgrades.has('chrono_pickaxe_mod') ? 1 : 0);
    const magnetUnitsMult = this.craftedUpgrades.has('quantum_magnet_array') ? 1.25 : 1.0;
    const extraOre = bonusOre + salvageBonus;
    const yieldBonus = this.currentWeather === 'acid_rain' ? 1.5 : 1.0;

    if (node.isSpaceAsteroid) {
      this.world.asteroidMesh.setMatrixAt(node.instanceIndex, _dummy.matrix);
      this.world.asteroidMesh.instanceMatrix.needsUpdate = true;
      const tritAdd = 8 + extraOre;
      const unitGain = Math.round(95 * magnetUnitsMult);
      this.tritium += tritAdd;
      this.credits += unitGain;
      this.callbacks.onDiscoverResource?.('tritium', tritAdd);
      this.callbacks.onEventToast(`Mined Orbital Asteroid (+${tritAdd} Tritium, +${unitGain} u)`, 'discovery');
    } else if (node.nodeKind === 'rock') {
      this.world.rockMesh.setMatrixAt(node.instanceIndex, _dummy.matrix);
      this.world.rockMesh.instanceMatrix.needsUpdate = true;
      const ferriteAdd = Math.round(5 * yieldBonus) + extraOre;
      const copperAdd = Math.random() < 0.45 ? 1 : 0;
      this.ferrite += ferriteAdd;
      this.copper += copperAdd;
      this.credits += Math.round(45 * magnetUnitsMult);
      this.callbacks.onDiscoverResource?.('ferrite', ferriteAdd);
      if (copperAdd > 0) this.callbacks.onDiscoverResource?.('copper', copperAdd);
      this.callbacks.onEventToast(
        `Mined Surface Rock${toolName ? ` (${toolName})` : ''} (+${ferriteAdd} Ferrite${copperAdd > 0 ? `, +${copperAdd} Copper` : ''})`,
        'discovery',
      );
    } else {
      this.world.crystalMesh.setMatrixAt(node.instanceIndex, _dummy.matrix);
      this.world.crystalMesh.instanceMatrix.needsUpdate = true;
      const ferriteAdd = Math.round(4 * yieldBonus) + extraOre;
      this.ferrite += ferriteAdd;
      this.callbacks.onDiscoverResource?.('ferrite', ferriteAdd);

      const ore = node.oreType;
      const primaryAdd = Math.round((ore === 'uranium' ? 2 : 3) * yieldBonus) + (bonusOre > 1 ? 1 : 0);
      let oreLabel = 'Quantum';
      if (ore === 'copper') {
        this.copper += primaryAdd;
        oreLabel = 'Copper';
      } else if (ore === 'gold') {
        this.gold += primaryAdd;
        oreLabel = 'Gold';
      } else if (ore === 'uranium') {
        this.uranium += primaryAdd;
        oreLabel = 'Uranium';
      } else {
        this.quantum += primaryAdd;
        oreLabel = 'Quantum';
      }
      this.callbacks.onDiscoverResource?.(ore, primaryAdd);
      const baseUnits = ore === 'uranium' ? 110 : ore === 'gold' ? 95 : 75;
      this.credits += Math.round(baseUnits * magnetUnitsMult);
      this.callbacks.onEventToast(
        `Mined ${oreLabel} Vein${toolName ? ` with ${toolName}` : ''} (+${ferriteAdd} Ferrite, +${primaryAdd} ${oreLabel})`,
        'discovery',
      );
    }
  }

  private findAimedTree(origin: THREE.Vector3 = this.shipPos): WorldTreeNode | null {
    if (!this.world) return null;
    const maxDist = this.isLanded ? 13.5 : 84;
    const minDot = this.isLanded ? 0.34 : 0.72;
    let best: WorldTreeNode | null = null;
    let bestScore = Infinity;

    for (const t of this.world.trees) {
      if (t.harvested) continue;
      if (this.isLanded) {
        _vecA.set(t.x - origin.x, 0, t.z - origin.z);
        const dist = _vecA.length();
        if (dist > maxDist) continue;
        const dot = dist > 0.2 ? (_vecA.x * _forward.x + _vecA.z * _forward.z) / dist : 1;
        if (dot > minDot || dist < 5.0) {
          const score = dist * (1.28 - Math.max(0, dot) * 0.8);
          if (score < bestScore) {
            bestScore = score;
            best = t;
          }
        }
      } else {
        _vecA.set(t.x - origin.x, t.y - origin.y, t.z - origin.z);
        const dist = _vecA.length();
        if (dist > maxDist || dist < 0.4) continue;
        _vecA.divideScalar(dist);
        const dot = _vecA.dot(_forward);
        if (dot > minDot) {
          const score = dist * (1.28 - Math.max(0, dot) * 0.8);
          if (score < bestScore) {
            bestScore = score;
            best = t;
          }
        }
      }
    }
    return best;
  }

  private awardHarvestedTree(node: WorldTreeNode, toolName?: string, bonusWood = 0) {
    if (!this.world) return;
    node.harvested = true;
    node.respawnTimer = 60 + Math.random() * 60;
    if (this.world.floraColliders[node.colliderIndex]) {
      this.world.floraColliders[node.colliderIndex].disabled = true;
    }
    _dummy.position.set(0, -9999, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();

    if (node.kind === 'flora') {
      this.world.treeTrunkMesh.setMatrixAt(node.instanceIndex, _dummy.matrix);
      this.world.treeGillMesh.setMatrixAt(node.instanceIndex, _dummy.matrix);
      this.world.treeCanopyMesh.setMatrixAt(node.instanceIndex, _dummy.matrix);
      this.world.treeTrunkMesh.instanceMatrix.needsUpdate = true;
      this.world.treeGillMesh.instanceMatrix.needsUpdate = true;
      this.world.treeCanopyMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.world.palmMesh.setMatrixAt(node.instanceIndex, _dummy.matrix);
      this.world.palmMesh.instanceMatrix.needsUpdate = true;
    }

    const baseWood = node.kind === 'flora' ? 4 : 3;
    const salvageBonus =
      (this.craftedUpgrades.has('salvage_laser_mod') ? 2 : 0) +
      (this.craftedUpgrades.has('chrono_pickaxe_mod') ? 1 : 0);
    const woodAdd = baseWood + bonusWood + salvageBonus;
    const magnetUnitsMult = this.craftedUpgrades.has('quantum_magnet_array') ? 1.25 : 1.0;
    const unitGain = Math.round(35 * magnetUnitsMult);

    this.wood += woodAdd;
    this.credits += unitGain;
    this.callbacks.onDiscoverResource?.('wood', woodAdd);
    this.callbacks.onEventToast(
      `Chopped ${node.kind === 'flora' ? 'Alien Tree' : 'Coral-Palm'}${toolName ? ` with ${toolName}` : ''} (+${woodAdd} Wood, +${unitGain} u)`,
      'discovery',
    );
  }

  private performPickaxeStrike() {
    if (!this.world || !this.isLanded) return;
    this.miningBeamMesh.visible = false;
    _forward.set(-Math.sin(this.explorerYaw), 0.04, -Math.cos(this.explorerYaw)).normalize();
    const tierStats = getPickaxeTierStats(this.craftedUpgrades);
    const torchMult =
      (this.craftedUpgrades.has('plasma_torch') ? 1.25 : 1.0) *
      (this.craftedUpgrades.has('chrono_pickaxe_mod') ? 1.35 : 1.0);
    soundEngine.playMiningTick();

    const targetCrystal = this.findAimedCrystal(this.explorerPos);
    if (targetCrystal) {
      targetCrystal.hp -= tierStats.damagePerSwing * torchMult;
      this.trauma = Math.min(1, this.trauma + 0.07);
      const sparkColor =
        targetCrystal.nodeKind === 'rock'
          ? '#cbd5e1'
          : targetCrystal.oreType === 'copper'
            ? '#ea580c'
            : targetCrystal.oreType === 'gold'
              ? '#facc15'
              : targetCrystal.oreType === 'uranium'
                ? '#84cc16'
                : this.currentPlanet.biome.crystalColor;
      this.particles.spawnBurst(
        targetCrystal.x,
        targetCrystal.y,
        targetCrystal.z,
        sparkColor,
        8,
        7,
        0.5,
      );

      if (targetCrystal.hp <= 0) {
        this.awardHarvestedNode(targetCrystal, tierStats.name, tierStats.bonusOre);
        soundEngine.playCrystalHarvest();
        this.hitstopTimer = 0.035;
        this.trauma = Math.min(1, this.trauma + 0.24);
        this.particles.spawnBurst(
          targetCrystal.x,
          targetCrystal.y,
          targetCrystal.z,
          sparkColor,
          22,
          18,
          1.3,
        );
      }
      return;
    }

    const targetTree = this.findAimedTree(this.explorerPos);
    if (targetTree) {
      targetTree.hp -= tierStats.damagePerSwing * torchMult;
      this.trauma = Math.min(1, this.trauma + 0.06);
      this.particles.spawnBurst(
        targetTree.x,
        targetTree.y,
        targetTree.z,
        '#d97706',
        8,
        7,
        0.5,
      );
      if (targetTree.hp <= 0) {
        this.awardHarvestedTree(targetTree, tierStats.name, tierStats.bonusOre);
        soundEngine.playCrystalHarvest();
        this.hitstopTimer = 0.03;
        this.trauma = Math.min(1, this.trauma + 0.2);
        this.particles.spawnBurst(
          targetTree.x,
          targetTree.y,
          targetTree.z,
          '#d97706',
          20,
          14,
          1.2,
        );
      }
      return;
    }

    const hitCreature = this.findAimedCreature(this.explorerPos);
    if (hitCreature) {
      hitCreature.hp -= tierStats.damagePerSwing * 0.92;
      hitCreature.hitFlashTimer = 0.12;
      hitCreature.provoked = true;
      hitCreature.trustTimer = 0;
      this.trauma = Math.min(1, this.trauma + 0.08);
      this.particles.spawnBurst(
        hitCreature.x,
        hitCreature.y + 0.9,
        hitCreature.z,
        hitCreature.species.accentColor,
        9,
        8,
        0.55,
      );

      if (hitCreature.hp <= 0) {
        hitCreature.dead = true;
        hitCreature.koTimer = 0.45;
        hitCreature.respawnTimer = 28;
        hitCreature.provoked = false;
        hitCreature.trustTimer = 0;
        hitCreature.state = 'wander';

        const foodGain = hitCreature.species.foodYield;
        const unitGain =
          hitCreature.species.temperament === 'aggressive'
            ? 65
            : hitCreature.species.temperament === 'neutral'
              ? 50
              : 35;
        this.food += foodGain;
        this.credits += unitGain;
        this.callbacks.onDiscoverCreature?.(hitCreature.species, this.currentPlanet);
        soundEngine.playCrystalHarvest();
        this.hitstopTimer = 0.04;
        this.trauma = Math.min(1, this.trauma + 0.22);
        this.particles.spawnBurst(
          hitCreature.x,
          hitCreature.y + 0.9,
          hitCreature.z,
          hitCreature.species.accentColor,
          20,
          15,
          1.1,
        );
        this.callbacks.onEventToast(
          `Hunted ${hitCreature.species.name} (+${foodGain} Food Ration, +${unitGain} u)`,
          'discovery',
        );
      }
      return;
    }

    // Visual spark puff in front of pickaxe swing when striking air/rock
    _vecB.copy(this.explorerPos).addScaledVector(_forward, 1.45);
    _vecB.y += 1.05;
    this.particles.spawn(
      _vecB.x,
      _vecB.y,
      _vecB.z,
      _forward.x * 2,
      1.2,
      _forward.z * 2,
      tierStats.headColor,
      0.32,
      0.24,
    );
  }

  private updateMiningAndTargets(
    dt: number,
    miningHeld: boolean,
    origin: THREE.Vector3 = this.shipPos,
    muzzleYOffset = -0.25,
  ) {
    if (!this.world) return;
    const targetCrystal = this.findAimedCrystal(origin);

    if (miningHeld) {
      _vecB.copy(origin).addScaledVector(_forward, this.isLanded ? 0.85 : 2.4);
      _vecB.y += muzzleYOffset;

      if (targetCrystal) {
        _vecC.set(targetCrystal.x, targetCrystal.y, targetCrystal.z);
        const dist = _vecB.distanceTo(_vecC);
        this.miningBeamMesh.visible = true;
        this.miningBeamMesh.position.copy(_vecB);
        this.miningBeamMesh.lookAt(_vecC);
        this.miningBeamMesh.scale.set(1, 1, dist);

        targetCrystal.hp -= dt * 95;
        this.miningSoundTick += dt;
        if (this.miningSoundTick >= 0.09) {
          this.miningSoundTick = 0;
          soundEngine.playMiningTick();
          this.particles.spawn(
            targetCrystal.x,
            targetCrystal.y,
            targetCrystal.z,
            (Math.random() - 0.5) * 10,
            Math.random() * 8,
            (Math.random() - 0.5) * 10,
            this.currentPlanet.biome.crystalColor,
            0.7,
            0.35,
          );
        }

        if (targetCrystal.hp <= 0) {
          this.awardHarvestedNode(targetCrystal);
          soundEngine.playCrystalHarvest();
          this.hitstopTimer = 0.035;
          this.trauma = Math.min(1, this.trauma + 0.28);
          this.particles.spawnBurst(
            targetCrystal.x,
            targetCrystal.y,
            targetCrystal.z,
            targetCrystal.nodeKind === 'rock' ? '#cbd5e1' : this.currentPlanet.biome.crystalColor,
            22,
            18,
            1.3,
          );
        }
      } else {
        const targetTree = this.findAimedTree(origin);
        if (targetTree) {
          _vecC.set(targetTree.x, targetTree.y, targetTree.z);
          const dist = _vecB.distanceTo(_vecC);
          this.miningBeamMesh.visible = true;
          this.miningBeamMesh.position.copy(_vecB);
          this.miningBeamMesh.lookAt(_vecC);
          this.miningBeamMesh.scale.set(1, 1, dist);

          targetTree.hp -= dt * 95;
          this.miningSoundTick += dt;
          if (this.miningSoundTick >= 0.09) {
            this.miningSoundTick = 0;
            soundEngine.playMiningTick();
            this.particles.spawn(
              targetTree.x,
              targetTree.y,
              targetTree.z,
              (Math.random() - 0.5) * 9,
              Math.random() * 7,
              (Math.random() - 0.5) * 9,
              '#d97706',
              0.7,
              0.35,
            );
          }

          if (targetTree.hp <= 0) {
            this.awardHarvestedTree(targetTree);
            soundEngine.playCrystalHarvest();
            this.hitstopTimer = 0.035;
            this.trauma = Math.min(1, this.trauma + 0.24);
            this.particles.spawnBurst(
              targetTree.x,
              targetTree.y,
              targetTree.z,
              '#d97706',
              22,
              16,
              1.25,
            );
          }
          return;
        }

        // Check creature hunting hits first, then sentinels, otherwise fire beam straight forward
        const hitCreature = this.findAimedCreature(origin);

        if (hitCreature) {
          _vecC.set(hitCreature.x, hitCreature.y + 0.85, hitCreature.z);
          const dist = _vecB.distanceTo(_vecC);
          this.miningBeamMesh.visible = true;
          this.miningBeamMesh.position.copy(_vecB);
          this.miningBeamMesh.lookAt(_vecC);
          this.miningBeamMesh.scale.set(1, 1, dist);

          hitCreature.hp -= dt * 78;
          hitCreature.hitFlashTimer = 0.09;
          hitCreature.provoked = true;
          hitCreature.trustTimer = 0;
          this.miningSoundTick += dt;
          if (this.miningSoundTick >= 0.09) {
            this.miningSoundTick = 0;
            soundEngine.playMiningTick();
            this.particles.spawn(
              hitCreature.x,
              hitCreature.y + 0.9,
              hitCreature.z,
              (Math.random() - 0.5) * 8,
              Math.random() * 6,
              (Math.random() - 0.5) * 8,
              hitCreature.species.accentColor,
              0.55,
              0.3,
            );
          }

          if (hitCreature.hp <= 0) {
            hitCreature.dead = true;
            hitCreature.koTimer = 0.45;
            hitCreature.respawnTimer = 28;
            hitCreature.provoked = false;
            hitCreature.trustTimer = 0;
            hitCreature.state = 'wander';

            const foodGain = hitCreature.species.foodYield;
            const unitGain =
              hitCreature.species.temperament === 'aggressive'
                ? 65
                : hitCreature.species.temperament === 'neutral'
                  ? 50
                  : 35;
            this.food += foodGain;
            this.credits += unitGain;
            this.callbacks.onDiscoverCreature?.(hitCreature.species, this.currentPlanet);
            soundEngine.playCrystalHarvest();
            this.hitstopTimer = 0.04;
            this.trauma = Math.min(1, this.trauma + 0.22);
            this.particles.spawnBurst(
              hitCreature.x,
              hitCreature.y + 0.9,
              hitCreature.z,
              hitCreature.species.accentColor,
              20,
              15,
              1.1,
            );
            this.callbacks.onEventToast(
              `Hunted ${hitCreature.species.name} (+${foodGain} Food Ration, +${unitGain} u)`,
              'discovery',
            );
          }
        } else {
          // Shoot mining beam straight forward 55m
          _vecC.copy(_vecB).addScaledVector(_forward, 55);
          this.miningBeamMesh.visible = true;
          this.miningBeamMesh.position.copy(_vecB);
          this.miningBeamMesh.lookAt(_vecC);
          this.miningBeamMesh.scale.set(0.8, 0.8, 55);

          // Also check sentinel hits!
          for (const s of this.world.sentinels) {
            if (s.hp <= 0) continue;
            _vecA.set(s.x - origin.x, s.y - origin.y, s.z - origin.z);
            const d = _vecA.length();
            if (d < 62) {
              _vecA.divideScalar(d);
              if (_vecA.dot(_forward) > 0.88) {
                s.hp -= dt * 80;
                s.hitFlashTimer = 0.08;
                if (s.hp <= 0) {
                  s.group.visible = false;
                  this.quantum += 5;
                  this.credits += 150;
                  this.callbacks.onDiscoverResource?.('quantum', 5);
                  this.hitstopTimer = 0.05;
                  this.trauma = Math.min(1, this.trauma + 0.35);
                  soundEngine.playCrystalHarvest();
                  this.particles.spawnBurst(s.x, s.y, s.z, '#f59e0b', 24, 20, 1.4);
                  this.callbacks.onEventToast('Sentinel Neutralized (+5 Quantum, +150 u)', 'info');
                }
              }
            }
          }
        }
      }
    } else {
      this.miningBeamMesh.visible = false;
    }
  }

  private updateSentinels(dt: number) {
    if (!this.world) return;
    let activeBeamDrawn = false;

    for (const s of this.world.sentinels) {
      if (s.hp <= 0) continue;

      if (s.hitFlashTimer > 0) {
        s.hitFlashTimer = Math.max(0, s.hitFlashTimer - dt);
        (s.eyeMesh.material as THREE.MeshBasicMaterial).color.set('#ffffff');
      } else {
        (s.eyeMesh.material as THREE.MeshBasicMaterial).color.set(
          s.state === 'windup' ? '#ef4444' : '#38bdf8',
        );
      }

      const distToPlayer = Math.hypot(
        this.shipPos.x - s.x,
        this.shipPos.y - s.y,
        this.shipPos.z - s.z,
      );

      if (s.state === 'patrol') {
        s.orbitAngle += s.orbitSpeed * dt;
        s.x = s.homeX + Math.cos(s.orbitAngle) * s.orbitRadius;
        s.z = s.homeZ + Math.sin(s.orbitAngle) * s.orbitRadius;
        const ground = this.sampleTerrainHeight( s.x, s.z);
        s.y =
          Math.max(
            ground + 12,
            samplePlanetSurfaceWaterY(this.currentPlanet, s.x, s.z) + 12,
          ) +
          Math.sin(this.elapsed * 2 + s.id) * 2.0;

        (s.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;

        // Enter windup telegraph if player flies within aggression bubble
        if (distToPlayer < 48) {
          s.state = 'windup';
          s.stateTimer = 0.75; // 750ms visible windup telegraph
        }
      } else if (s.state === 'windup') {
        s.stateTimer -= dt;
        const pulse = 1 + Math.sin(this.elapsed * 24) * 0.22;
        s.telegraphRing.scale.setScalar(pulse);
        (s.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.88;
        s.group.lookAt(this.shipPos);

        if (s.stateTimer <= 0) {
          // Strike!
          if (distToPlayer < 62) {
            this.applyPlayerDamage(16, 'projectile');
            _vecA.set(s.x, s.y, s.z);
            this.sentinelBeamMesh.visible = true;
            this.sentinelBeamMesh.position.copy(_vecA);
            this.sentinelBeamMesh.lookAt(this.shipPos);
            this.sentinelBeamMesh.scale.set(1.2, 1.2, distToPlayer);
            activeBeamDrawn = true;
          }
          s.state = 'cooldown';
          s.stateTimer = 2.4;
        }
      } else {
        s.stateTimer -= dt;
        (s.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
        if (s.stateTimer <= 0) {
          s.state = 'patrol';
        }
      }

      s.group.position.set(s.x, s.y, s.z);
      if (s.state === 'patrol') {
        s.group.lookAt(
          s.homeX + Math.cos(s.orbitAngle + 0.1) * s.orbitRadius,
          s.y,
          s.homeZ + Math.sin(s.orbitAngle + 0.1) * s.orbitRadius,
        );
      }
    }

    if (!activeBeamDrawn && this.sentinelBeamMesh.visible) {
      // Fade out strike beam quickly
      this.sentinelBeamMesh.visible = false;
    }
  }

  private updateCreatures(dt: number) {
    if (!this.world || !this.world.creatures) return;

    const actorPos = this.isLanded ? this.explorerPos : this.shipPos;

    for (const c of this.world.creatures) {
      if (c.hitFlashTimer > 0) {
        c.hitFlashTimer = Math.max(0, c.hitFlashTimer - dt);
        c.hideMat.emissive.set('#ffffff');
        c.hideMat.emissiveIntensity = 0.75;
      } else if (c.hideMat.emissiveIntensity > 0) {
        c.hideMat.emissiveIntensity = 0;
      }

      if (c.dead) {
        if (c.koTimer > 0) {
          c.koTimer = Math.max(0, c.koTimer - dt);
          c.group.rotation.z = THREE.MathUtils.damp(c.group.rotation.z, Math.PI * 0.48, 12, dt);
          if (c.koTimer <= 0) {
            c.group.visible = false;
          }
        }
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.dead = false;
          c.hp = c.maxHp;
          c.provoked = false;
          c.trustTimer = 0;
          c.tamed = false;
          c.feedCount = 0;
          c.state = 'wander';
          c.x = c.homeX;
          c.z = c.homeZ;
          c.group.rotation.z = 0;
          c.group.scale.setScalar(c.species.scale);
          c.group.visible = true;
        }
        continue;
      }

      // Gently keep permanently tamed companion near the explorer if following (unless ordered to sit)
      if (c.tamed && !c.sitting && this.isLanded && this.flightPhase !== 'space') {
        const companionDist = Math.hypot(c.x - this.explorerPos.x, c.z - this.explorerPos.z);
        if (companionDist > 58) {
          c.x = this.explorerPos.x - Math.sin(this.explorerYaw) * 5.2;
          c.z = this.explorerPos.z - Math.cos(this.explorerYaw) * 5.2;
        }
      }

      const terrainH = this.sampleTerrainHeight( c.x, c.z);
      const prevTrustTimer = c.trustTimer;
      const activeTrust = this.flightPhase === 'space' ? 0 : c.trustTimer;
      const res = stepCreatureBehavior({
        x: c.x,
        z: c.z,
        homeX: c.homeX,
        homeZ: c.homeZ,
        heading: c.heading,
        patrolRadius: c.species.patrolRadius,
        moveSpeed: c.species.moveSpeed,
        temperament: c.species.temperament,
        aggroRadius: c.species.aggroRadius,
        provoked: c.provoked,
        isAquatic: c.species.isAquatic,
        tamed: c.tamed,
        sitting: c.sitting,
        trustTimer: activeTrust,
        playerX: actorPos.x,
        playerY: actorPos.y,
        playerZ: actorPos.z,
        groundY: terrainH,
        state: c.state,
        stateTimer: c.stateTimer,
        wanderAngle: c.wanderAngle,
        dt,
      });

      if (c.species.isAquatic) {
        const nextTerrain = this.sampleTerrainHeight( res.x, res.z);
        const nextWaterY = samplePlanetSurfaceWaterY(this.currentPlanet, res.x, res.z);
        if (nextTerrain > nextWaterY - 0.5) {
          // Keep aquatic swimmers in water basins by turning back toward home pool
          c.heading = dampAngle(
            c.heading,
            Math.atan2(c.homeX - c.x, c.homeZ - c.z),
            6,
            dt,
          );
          c.x += Math.sin(c.heading) * c.species.moveSpeed * dt;
          c.z += Math.cos(c.heading) * c.species.moveSpeed * dt;
        } else {
          c.x = res.x;
          c.z = res.z;
          c.heading = dampAngle(c.heading, res.heading, 8.5, dt);
        }
      } else {
        c.x = res.x;
        c.z = res.z;
        c.heading = dampAngle(c.heading, res.heading, 8.5, dt);
      }

      c.state = res.state;
      c.stateTimer = res.stateTimer;
      c.trustTimer = res.trustTimer;
      c.wanderAngle = res.wanderAngle;

      if (!c.tamed && prevTrustTimer > 0 && c.trustTimer <= 0 && !c.provoked && this.flightPhase !== 'space') {
        this.callbacks.onEventToast(
          `${c.species.name}'s trust duration ended — wandering back to herd.`,
          'info',
        );
      }

      if (res.triggeredStrike) {
        if (this.isLanded) {
          this.applyExplorerDamage(14, `Attacked by ${c.species.name}!`);
        } else {
          this.applyPlayerDamage(14, 'creature', c.species.name);
        }
      }

      const walkCycle = this.elapsed * c.species.strideFrequency + c.phaseOffset;
      const isMoving = res.speedMultiplier > 0.05;
      const creatureWaterY = samplePlanetSurfaceWaterY(this.currentPlanet, c.x, c.z);

      if (c.tamed && c.sitting) {
        c.y = Math.max(terrainH, creatureWaterY);
        c.bodyGroup.position.y = -0.32;
        c.bodyGroup.rotation.z = 0;
        c.bodyGroup.rotation.x = -0.14;
      } else if (c.species.isAquatic) {
        const subSurfaceY = Math.min(
          creatureWaterY - 0.55,
          Math.max(terrainH + 0.65, creatureWaterY - 1.35),
        );
        c.y = subSurfaceY + Math.sin(this.elapsed * 2.2 + c.phaseOffset) * 0.25;
        c.bodyGroup.rotation.z = Math.sin(walkCycle) * 0.14;
        if (c.species.bodyPlan === 'serpent') {
          c.bodyGroup.rotation.y = Math.sin(walkCycle * 1.15) * 0.22;
        }
      } else if (c.species.bodyPlan === 'hopper') {
        const hopPhase = isMoving ? Math.sin(walkCycle * 0.75) : Math.sin(this.elapsed * 2.4 + c.phaseOffset) * 0.3;
        const bounce = Math.max(0, hopPhase) * (isMoving ? 1.15 : 0.35);
        const ss = computeHopSquashStretch(hopPhase);
        c.y = Math.max(terrainH, creatureWaterY) + bounce;
        c.bodyGroup.scale.set(ss.scaleXZ, ss.scaleY, ss.scaleXZ);
      } else if (c.species.bodyPlan === 'jelly') {
        c.y = Math.max(terrainH, creatureWaterY) + c.species.cruiseAltitude + Math.sin(this.elapsed * 2.0 + c.phaseOffset) * 2.0;
        const pulse = 1 + Math.sin(this.elapsed * 3.8 + c.phaseOffset) * 0.08;
        c.bodyGroup.scale.set(pulse, 2 - pulse, pulse);
      } else if (c.species.isAerial) {
        c.y = Math.max(terrainH, creatureWaterY) + c.species.cruiseAltitude + Math.sin(this.elapsed * 2.4 + c.phaseOffset) * 2.2;
        c.bodyGroup.rotation.z = Math.sin(this.elapsed * 1.6 + c.phaseOffset) * 0.22;
        c.bodyGroup.rotation.x = Math.cos(this.elapsed * 2.4 + c.phaseOffset) * 0.1;
      } else if (c.species.bodyPlan === 'serpent') {
        c.y = Math.max(terrainH, creatureWaterY);
        c.bodyGroup.rotation.y = isMoving ? Math.sin(walkCycle) * 0.2 : Math.sin(this.elapsed * 1.8 + c.phaseOffset) * 0.06;
        c.bodyGroup.position.y = 0.02;
      } else {
        c.y = Math.max(terrainH, creatureWaterY);
        c.bodyGroup.rotation.x = 0;
        c.bodyGroup.position.y = isMoving ? Math.abs(Math.sin(walkCycle)) * 0.14 : Math.sin(this.elapsed * 2.4 + c.phaseOffset) * 0.04;
      }

      c.group.position.set(c.x, c.y, c.z);
      c.group.rotation.y = c.heading;

      if (c.legs.length > 0) {
        if (c.tamed && c.sitting) {
          for (let i = 0; i < c.legs.length; i++) {
            c.legs[i].rotation.x = i % 2 === 0 ? -0.58 : 0.68;
          }
        } else if (c.species.bodyPlan === 'jelly') {
          for (let i = 0; i < c.legs.length; i++) {
            c.legs[i].rotation.x = Math.sin(this.elapsed * 3.2 + i * 1.3 + c.phaseOffset) * 0.24;
            c.legs[i].rotation.z = Math.cos(this.elapsed * 2.7 + i * 1.1 + c.phaseOffset) * 0.18;
          }
        } else {
          const strideAmp = !isMoving ? 0.04 : c.state === 'chase' ? 0.52 : c.state === 'flee' ? 0.48 : 0.3;
          const phaseStep = c.legs.length === 2 ? Math.PI : Math.PI * 0.5;
          for (let i = 0; i < c.legs.length; i++) {
            c.legs[i].rotation.x = Math.sin(walkCycle + i * phaseStep) * strideAmp;
          }
        }
      }
      if (c.wings.length > 0) {
        const flap = c.species.isAquatic
          ? Math.sin(this.elapsed * 5.4 + c.phaseOffset) * 0.36
          : Math.sin(this.elapsed * 7.8 + c.phaseOffset) * 0.58;
        c.wings[0].rotation.z = flap;
        c.wings[1].rotation.z = -flap;
      }
      if (c.headPivot) {
        c.headPivot.rotation.y = Math.sin(this.elapsed * 1.9 + c.phaseOffset) * 0.2;
        c.headPivot.rotation.x =
          c.state === 'follow'
            ? -0.08 + Math.sin(this.elapsed * 4.2 + c.phaseOffset) * 0.12
            : Math.sin(this.elapsed * 2.7 + c.phaseOffset) * 0.1;
      }
      if (c.tailPivot) {
        const wagFreq = c.state === 'chase' ? 9.5 : c.state === 'follow' ? 8.2 : 3.8;
        const wagAmp = c.state === 'follow' ? 0.5 : 0.34;
        c.tailPivot.rotation.y = Math.sin(this.elapsed * wagFreq + c.phaseOffset) * wagAmp;
        c.tailPivot.rotation.x = Math.sin(this.elapsed * 2.6 + c.phaseOffset) * 0.09;
      }

      if (c.aggroRing) {
        (c.aggroRing.material as THREE.MeshBasicMaterial).opacity = c.state === 'chase' ? 0.75 : 0;
      }
      if (c.trustRing) {
        (c.trustRing.material as THREE.MeshBasicMaterial).opacity =
          c.trustTimer > 0 ? 0.52 + Math.sin(this.elapsed * 5 + c.phaseOffset) * 0.2 : 0;
      }

      if (c.trustTimer > 0) {
        c.trustSparkleTimer -= dt;
        if (c.trustSparkleTimer <= 0) {
          c.trustSparkleTimer = 1.25;
          this.particles.spawn(
            c.x + (Math.random() - 0.5) * 0.9,
            c.y + 1.45,
            c.z + (Math.random() - 0.5) * 0.9,
            (Math.random() - 0.5) * 1.4,
            1.8 + Math.random() * 1.4,
            (Math.random() - 0.5) * 1.4,
            Math.random() < 0.4 ? '#fb7185' : '#34d399',
            0.55,
            0.65,
          );
        }
      }
    }
  }

  private applyExplorerDamage(amount: number, reason: string) {
    this.hitstopTimer = 0.04;
    this.trauma = Math.min(1, this.trauma + 0.45);
    soundEngine.playDamageHit();
    this.particles.spawnBurst(
      this.explorerPos.x,
      this.explorerPos.y + 1.0,
      this.explorerPos.z,
      '#ef4444',
      14,
      11,
      0.85,
    );
    this.playerHp = Math.max(0, this.playerHp - amount);
    if (this.playerHp <= 0) {
      this.triggerDeath(
        'player_death',
        'Explorer Vital Signs Lost',
        `${reason} reduced Bob's health to 0. All items, units, upgrades, and stats were lost and reset.`,
      );
    } else {
      this.callbacks.onEventToast(`${reason} (-${amount} Health)`, 'warning');
      this.pushTelemetryNow();
    }
  }

  private applyPlayerDamage(
    amount: number,
    source: ShipHitSource = 'projectile',
    attackerName?: string,
  ) {
    const shieldRes = absorbShipMiniShieldDamage(
      this.miniShieldHp,
      amount,
      source,
      this.miniShieldRecharging,
    );
    this.miniShieldHp = shieldRes.miniShieldHp;
    this.miniShieldRecharging = shieldRes.recharging;

    if (shieldRes.absorbed > 0) {
      this.miniShieldFlashTimer = 0.55;
      this.particles.spawnBurst(
        this.shipPos.x,
        this.shipPos.y,
        this.shipPos.z,
        '#38bdf8',
        12,
        11,
        0.7,
      );
      if (shieldRes.hullDamage <= 0) {
        soundEngine.playUiClick(820);
        this.callbacks.onEventToast(
          shieldRes.miniShieldHp <= 0
            ? `Mini Shield depleted (0/${MINI_SHIELD_MAX_HP}) — 30s recharge started!`
            : `Mini Shield absorbed ${source === 'creature' ? (attackerName ?? 'creature') : 'projectile'} hit (${Math.ceil(shieldRes.miniShieldHp)}/${MINI_SHIELD_MAX_HP})`,
          'info',
        );
        this.pushTelemetryNow();
        return;
      }
    }

    const hullDmg = shieldRes.hullDamage;
    this.hitstopTimer = 0.045;
    this.trauma = Math.min(1, this.trauma + 0.55);
    soundEngine.playDamageHit();
    this.particles.spawnBurst(
      this.shipPos.x,
      this.shipPos.y,
      this.shipPos.z,
      '#ef4444',
      14,
      14,
      0.95,
    );

    this.hullHp = Math.max(0, this.hullHp - hullDmg);

    if (this.hullHp <= 0) {
      this.playerHp = 0;
      this.triggerDeath(
        'ship_destroyed',
        'Starship Destroyed',
        'Hostile fire reduced starship hull integrity to 0%. All items, units, upgrades, and stats have been reset.',
      );
    } else if (this.hullHp < this.maxHullHp * 0.2) {
      this.callbacks.onEventToast(
        'HULL BELOW 20% — Ship losing altitude! Repair [R] immediately!',
        'warning',
      );
    } else {
      this.callbacks.onEventToast(
        attackerName
          ? `Attacked by ${attackerName}! (-${Math.round(hullDmg)} Hull)`
          : 'Hostile impact — evade or press [R] to repair!',
        'warning',
      );
    }
  }

  public shiftWeather(forcedWeather?: WeatherId) {
    const next =
      forcedWeather ??
      pickNextWeather(this.currentWeather, this.currentPlanet.biome.id, Math.random());
    if (next === this.currentWeather) return;
    this.currentWeather = next;
    this.weatherTimer = 14 + Math.random() * 10;
    const spec = WEATHER_SPECS[next];
    if (this.mode === 'playing') {
      this.callbacks.onEventToast(spec.toastMessage, spec.toastTone);
    }
    this.syncAmbience();
    this.pushTelemetryNow();
  }

  private updateWeather(dt: number, wallDt: number = dt) {
    this.miniShieldWeatherAbsorbing = false;
    if (this.mode !== 'playing') {
      this.tornadoGroup.visible = false;
      return;
    }

    const inSpace = this.shipPos.y > 185;
    if (!inSpace) {
      this.weatherTimer -= wallDt;
      if (this.weatherTimer <= 0) {
        this.shiftWeather();
      }
    }

    const spec = WEATHER_SPECS[this.currentWeather];
    const anchor = this.isLanded ? this.explorerPos : this.shipPos;

    // 3D Tornado Funnel animation & ambient debris vortex
    if (!inSpace && spec.hasTornadoFunnel) {
      this.tornadoOffsetAngle += dt * 0.14;
      const tx = anchor.x + Math.cos(this.tornadoOffsetAngle) * 58;
      const tz = anchor.z + Math.sin(this.tornadoOffsetAngle) * 58;
      const ty = Math.max(
        this.sampleTerrainHeight(tx, tz),
        samplePlanetSurfaceWaterY(this.currentPlanet, tx, tz),
      );
      this.tornadoGroup.visible = true;
      this.tornadoGroup.position.set(tx, ty - 1.5, tz);
      this.tornadoGroup.rotation.y += dt * 5.2;
      this.tornadoGroup.rotation.z = Math.sin(this.elapsed * 2.2) * 0.08;
    } else {
      this.tornadoGroup.visible = false;
    }

    // Seismic camera micro-rumble for Earthquakes, Volcano Eruptions, and Tornadoes
    if (!inSpace && spec.quakeIntensity && spec.quakeIntensity > 0) {
      const pulse = 0.45 + 0.55 * Math.abs(Math.sin(this.elapsed * 4.2));
      this.trauma = Math.max(this.trauma, spec.quakeIntensity * pulse);
    }

    if (!inSpace && spec.particlesPerSecond > 0) {
      this.weatherParticleCarry += spec.particlesPerSecond * dt;
      const count = Math.floor(this.weatherParticleCarry);
      this.weatherParticleCarry -= count;

      for (let i = 0; i < count; i++) {
        const px = anchor.x + (Math.random() - 0.5) * 68;
        const py = spec.upwardParticles
          ? anchor.y - 2 + Math.random() * 14
          : anchor.y + 8 + Math.random() * 24;
        const pz = anchor.z + (Math.random() - 0.5) * 68;
        const vy = spec.upwardParticles
          ? 4 + Math.random() * (spec.fallSpeed + 6)
          : -spec.fallSpeed - Math.random() * 6;
        this.particles.spawn(
          px,
          py,
          pz,
          spec.windX + (Math.random() - 0.5) * 10,
          vy,
          (Math.random() - 0.5) * 10,
          spec.particleColor,
          this.currentWeather === 'acid_rain' ? 0.36 : 0.68,
          this.currentWeather === 'acid_rain' ? 0.55 : 1.05,
        );
      }

      // Acid rain damages the explorer ONLY when on foot outside a Protection Dome or Hab Pod.
      // Safe inside the Ship (!this.isLanded), inside a Hab Pod, or inside a Protection Dome!
      if (
        this.currentWeather === 'acid_rain' &&
        this.isLanded &&
        !this.isProtectedFromAcidRain(this.explorerPos.x, this.explorerPos.z)
      ) {
        const thermalReduction = this.craftedUpgrades.has('thermal_suit_lining') ? 0.45 : 1.0;
        this.playerHp = Math.max(0, this.playerHp - dt * 4.5 * thermalReduction);
        if (this.playerHp <= 0) {
          this.triggerDeath(
            'player_death',
            'Acid Rain Corrosion',
            'Corrosive acid rain overwhelmed your exosuit on foot. Board your ship, enter a Hab Pod, or build a Protection Dome next time.',
          );
          return;
        }
        if (this.acidWarnCooldown <= 0) {
          this.acidWarnCooldown = 4.2;
          this.callbacks.onEventToast(
            'Corrosive Acid Rain damaging suit! Board Ship [E], enter Hab Pod [E], or build Protection Dome [G]!',
            'warning',
          );
        }
      }
    }
  }

  private updateAlienCities(dt: number) {
    if (!this.world) return;
    const actor = this.isLanded ? this.explorerPos : this.shipPos;

    for (const city of this.world.alienCities) {
      city.beaconCore.rotation.y += dt * 1.4;
      city.beaconCore.rotation.x += dt * 0.55;
      city.beaconCore.position.y = 17.2 + Math.sin(this.elapsed * 2.1 + city.id) * 0.6;

      if (!city.discovered && Math.hypot(city.x - actor.x, city.z - actor.z) <= 64) {
        city.discovered = true;
        this.credits += 150;
        soundEngine.playDiscoveryChime(2);
        this.particles.spawnBurst(city.x, city.y + 8, city.z, '#22d3ee', 20, 16, 1.3);
        this.callbacks.onEventToast(
          `Alien City Discovered: ${city.name} (${city.podCount} Hab Pods, ${city.population} Citizens, +150 u)`,
          'discovery',
        );
      }
    }

    for (const c of this.world.alienCitizens) {
      const dxPlayer = this.explorerPos.x - c.x;
      const dzPlayer = this.explorerPos.z - c.z;
      const distToExplorer = this.isLanded ? Math.hypot(dxPlayer, dzPlayer) : 999;

      if (distToExplorer < 9.5) {
        // Pause and greet explorer with friendly head turn & wave
        const targetHeading = Math.atan2(dxPlayer, dzPlayer);
        c.heading = dampAngle(c.heading, targetHeading, 6.5, dt);
        c.leftLeg.rotation.x = THREE.MathUtils.damp(c.leftLeg.rotation.x, 0, 8, dt);
        c.rightLeg.rotation.x = THREE.MathUtils.damp(c.rightLeg.rotation.x, 0, 8, dt);
        c.leftArm.rotation.x = THREE.MathUtils.damp(c.leftArm.rotation.x, 0, 8, dt);
        c.rightArm.rotation.z = -2.35 + Math.sin(this.elapsed * 6.5 + c.phaseOffset) * 0.35;
        c.headPivot.rotation.y = Math.sin(this.elapsed * 2.2 + c.phaseOffset) * 0.14;
      } else {
        c.rightArm.rotation.z = THREE.MathUtils.damp(c.rightArm.rotation.z, 0, 8, dt);
        if (c.waitTimer > 0) {
          c.waitTimer -= dt;
          c.leftLeg.rotation.x = THREE.MathUtils.damp(c.leftLeg.rotation.x, 0, 8, dt);
          c.rightLeg.rotation.x = THREE.MathUtils.damp(c.rightLeg.rotation.x, 0, 8, dt);
          c.leftArm.rotation.x = THREE.MathUtils.damp(c.leftArm.rotation.x, 0, 8, dt);
          c.rightArm.rotation.x = THREE.MathUtils.damp(c.rightArm.rotation.x, 0, 8, dt);
          c.headPivot.rotation.y = Math.sin(this.elapsed * 1.8 + c.phaseOffset) * 0.35;
        } else {
          const dx = c.targetX - c.x;
          const dz = c.targetZ - c.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 1.2) {
            c.waitTimer = 1.4 + ((c.id * 17) % 5) * 0.45;
            const angle = ((c.id * 1.37 + this.elapsed * 0.7) % (Math.PI * 2));
            const r = 4.5 + ((c.id * 3 + Math.floor(this.elapsed)) % 14);
            c.targetX = c.homeX + Math.cos(angle) * r;
            c.targetZ = c.homeZ + Math.sin(angle) * r;
          } else {
            const moveHeading = Math.atan2(dx, dz);
            c.heading = dampAngle(c.heading, moveHeading, 5.5, dt);
            const step = Math.min(dist, c.speed * dt);
            c.x += (dx / dist) * step;
            c.z += (dz / dist) * step;
            const stride = Math.sin(this.elapsed * 6.8 + c.phaseOffset) * 0.48;
            c.leftLeg.rotation.x = stride;
            c.rightLeg.rotation.x = -stride;
            c.leftArm.rotation.x = -stride * 0.6;
            c.rightArm.rotation.x = stride * 0.6;
            c.headPivot.rotation.y = Math.sin(this.elapsed * 2.0 + c.phaseOffset) * 0.12;
          }
        }
      }

      const groundH = Math.max(
        samplePlanetSurfaceWaterY(this.currentPlanet, c.x, c.z) + 0.2,
        this.sampleTerrainHeight(c.x, c.z),
      );
      c.y = groundH;
      c.group.position.set(c.x, c.y, c.z);
      c.group.rotation.y = c.heading;
    }
  }

  private updateAtmosphereAndLighting(dt: number, wallDt: number = dt) {
    if (this.flightPhase === 'space') {
      this.playerLampLight.intensity = 0;
      // Deep space lighting + hyperspace boost FOV sweep
      const isBoosting =
        this.mode === 'playing' &&
        (this.heldKeys.has('KeyB') ||
          this.heldKeys.has('ShiftLeft') ||
          this.heldKeys.has('ShiftRight')) &&
        this.boostEnergy > 4;
      const targetFov = this.warpTimer > 0 ? 88 : isBoosting ? 79 : 65;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6.5, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (!this.world) return;
    // Dynamic Time-of-Day atmospheric & directional sun lighting shift
    const tod = computeTimeOfDayState(this.timeOfDay, this.currentPlanet.biome);
    this.world.skyUniforms.uTopColor.value.set(tod.skyTopHex);
    this.world.skyUniforms.uHorizonColor.value.set(tod.skyHorizonHex);
    this.dirLight.color.set(tod.sunColorHex);
    this.dirLight.intensity = tod.sunIntensity;
    this.hemiLight.color.set(tod.hemiSkyHex);
    this.hemiLight.groundColor.set(tod.hemiGroundHex);
    this.hemiLight.intensity = tod.hemiIntensity;

    const anchor = this.isLanded ? this.explorerPos : this.shipPos;
    this.dirLight.position.set(
      anchor.x + tod.sunDir.x * 220,
      anchor.y + tod.sunDir.y * 220,
      anchor.z + tod.sunDir.z * 220,
    );
    this.dirLight.target.position.copy(anchor);
    this.dirLight.target.updateMatrixWorld();

    // Smoothly transition sky & fog into deep outer space as ship ascends past y=115..210
    const spaceBlend = THREE.MathUtils.clamp((this.shipPos.y - 115) / 95, 0, 1);
    const nightDarkness = THREE.MathUtils.clamp(-tod.sunElevation * 1.4, 0, 1);
    this.playerLampLight.position.set(anchor.x, anchor.y + 3.2, anchor.z);
    const lanternBonus = this.craftedUpgrades.has('solar_lantern') ? 2.6 : 0;
    this.playerLampLight.intensity =
      (nightDarkness * 3.4 + lanternBonus) * (1 - spaceBlend);
    this.playerLampLight.distance = this.craftedUpgrades.has('solar_lantern') ? 135 : 95;

    this.world.skyUniforms.uSpaceBlend.value = spaceBlend;
    (this.world.starField.material as THREE.PointsMaterial).opacity = Math.max(
      tod.starOpacity,
      spaceBlend,
    );
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.set(tod.skyTopHex).lerp(_fogColorSpace, spaceBlend);
    }

    _fogColorDay.set(tod.fogColorHex);
    const spec = WEATHER_SPECS[this.currentWeather];
    const weatherDampDt = Math.min(0.25, wallDt);
    const targetFogDensity = spec.fogDensity + nightDarkness * 0.0022;
    this.currentFogDensity = THREE.MathUtils.damp(
      this.currentFogDensity,
      targetFogDensity,
      1.8,
      weatherDampDt,
    );
    this.currentWeatherFogBlend = THREE.MathUtils.damp(
      this.currentWeatherFogBlend,
      spec.fogBlend,
      1.8,
      weatherDampDt,
    );

    if (this.scene.fog instanceof THREE.FogExp2) {
      _fogColorWeather.set(spec.fogTintHex);
      this.scene.fog.color
        .copy(_fogColorDay)
        .lerp(_fogColorWeather, this.currentWeatherFogBlend)
        .lerp(_fogColorSpace, spaceBlend);
      this.scene.fog.density = THREE.MathUtils.lerp(this.currentFogDensity, 0.0005, spaceBlend);
    }

    // Dynamic FOV kick for boost, entry dive & warp
    const isBoosting =
      this.mode === 'playing' &&
      (this.heldKeys.has('KeyB') ||
        this.heldKeys.has('ShiftLeft') ||
        this.heldKeys.has('ShiftRight')) &&
      this.boostEnergy > 4;
    const targetFov =
      this.warpTimer > 0
        ? 86
        : this.flightPhase === 'entry'
          ? 74
          : this.insideHabPod
            ? 72
            : isBoosting
              ? 73
              : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateCamera(dt: number) {
    if (this.mode === 'title') {
      // Hero composition: full ship framed cleanly on right two-thirds, calm sky on left third
      _desiredCamPos.set(-7.2, 24.2, 29.8);
      _lookTarget.set(0.2, 20.6, 10.0);
      if (!this.camInitialized) {
        this.camCurrentPos.copy(_desiredCamPos);
        this.camCurrentLook.copy(_lookTarget);
        this.camInitialized = true;
      } else {
        const a = 1 - Math.exp(-4.5 * dt);
        this.camCurrentPos.lerp(_desiredCamPos, a);
        this.camCurrentLook.lerp(_lookTarget, a);
      }
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    if (this.mode === 'hangar') {
      const dist = 8.4;
      const cx = this.shipPos.x + Math.sin(this.hangarYaw) * Math.cos(this.hangarPitch) * dist;
      const cy = this.shipPos.y + Math.sin(this.hangarPitch) * dist + 0.75;
      const cz = this.shipPos.z + Math.cos(this.hangarYaw) * Math.cos(this.hangarPitch) * dist;
      _desiredCamPos.set(cx, cy, cz);
      _lookTarget.set(this.shipPos.x, this.shipPos.y - 1.45, this.shipPos.z);
      const a = 1 - Math.exp(-8.5 * dt);
      this.camCurrentPos.lerp(_desiredCamPos, a);
      this.camCurrentLook.lerp(_lookTarget, a);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    if (this.isLanded && this.mode === 'playing') {
      const insidePod =
        this.insideHabPod && this.insidePodId
          ? this.placedStructures.find((s) => s.record.id === this.insidePodId)
          : undefined;
      if (insidePod?.interior) {
        const interior = insidePod.interior;
        const desiredDist = 2.85;
        const shoulderOffset = 0.56;
        let camX =
          this.explorerPos.x +
          Math.sin(this.explorerYaw) * desiredDist +
          Math.cos(this.explorerYaw) * shoulderOffset;
        let camZ =
          this.explorerPos.z +
          Math.cos(this.explorerYaw) * desiredDist -
          Math.sin(this.explorerYaw) * shoulderOffset;
        const maxCamR = interior.walkRadius + 0.72;
        const camDx = camX - insidePod.record.x;
        const camDz = camZ - insidePod.record.z;
        const camR = Math.hypot(camDx, camDz);
        if (camR > maxCamR) {
          const s = maxCamR / camR;
          camX = insidePod.record.x + camDx * s;
          camZ = insidePod.record.z + camDz * s;
        }
        const horizToPlayer = Math.hypot(
          camX - this.explorerPos.x,
          camZ - this.explorerPos.z,
        );
        const camHeight = horizToPlayer < 1.65 ? 2.24 : 1.92;
        _desiredCamPos.set(
          camX,
          insidePod.record.y + interior.floorY + camHeight,
          camZ,
        );
        _lookTarget.set(
          this.explorerPos.x -
            Math.sin(this.explorerYaw) * 1.6 +
            Math.cos(this.explorerYaw) * 0.28,
          insidePod.record.y + interior.floorY + 1.24,
          this.explorerPos.z -
            Math.cos(this.explorerYaw) * 1.6 -
            Math.sin(this.explorerYaw) * 0.28,
        );
        const posAlpha = 1 - Math.exp(-11 * dt);
        const lookAlpha = 1 - Math.exp(-13 * dt);
        this.camCurrentPos.lerp(_desiredCamPos, posAlpha);
        this.camCurrentLook.lerp(_lookTarget, lookAlpha);
        this.camera.position.copy(this.camCurrentPos);
        this.camera.lookAt(this.camCurrentLook);
        return;
      }

      _desiredCamPos.set(
        this.explorerPos.x + Math.sin(this.explorerYaw) * 5.2,
        this.explorerPos.y + 2.45,
        this.explorerPos.z + Math.cos(this.explorerYaw) * 5.2,
      );
      const camGround = this.sampleTerrainHeight(
        _desiredCamPos.x,
        _desiredCamPos.z,
      );
      if (_desiredCamPos.y < camGround + 1.2) {
        _desiredCamPos.y = camGround + 1.2;
      }
      _lookTarget.set(
        this.explorerPos.x - Math.sin(this.explorerYaw) * 1.4,
        this.explorerPos.y + 1.28,
        this.explorerPos.z - Math.cos(this.explorerYaw) * 1.4,
      );
      const posAlpha = 1 - Math.exp(-9.5 * dt);
      const lookAlpha = 1 - Math.exp(-12 * dt);
      this.camCurrentPos.lerp(_desiredCamPos, posAlpha);
      this.camCurrentLook.lerp(_lookTarget, lookAlpha);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      if (this.trauma > 0.005) {
        const shake = this.trauma * this.trauma;
        this.camera.rotateZ((Math.random() - 0.5) * 0.065 * shake);
        this.camera.rotateX((Math.random() - 0.5) * 0.045 * shake);
      }
      return;
    }

    // Playing chase camera rig (planet flight & deep space flight)
    _forward.set(
      -Math.sin(this.shipYaw) * Math.cos(this.shipPitch),
      Math.sin(this.shipPitch),
      -Math.cos(this.shipYaw) * Math.cos(this.shipPitch),
    );
    _forward.normalize();
    _up.set(0, 1, 0);
    _right.crossVectors(_forward, _up).normalize();

    const followDist = this.flightPhase === 'space' ? 11.4 : 10.2;
    const followHeight = this.flightPhase === 'space' ? 3.0 : 3.2;

    _desiredCamPos
      .copy(this.shipPos)
      .addScaledVector(_forward, -followDist)
      .addScaledVector(_up, followHeight);

    if (this.flightPhase !== 'space') {
      const camGround = this.sampleTerrainHeight(
        _desiredCamPos.x,
        _desiredCamPos.z,
      );
      if (_desiredCamPos.y < camGround + 2.0) {
        _desiredCamPos.y = camGround + 2.0;
      }
    }

    const posAlpha = 1 - Math.exp(-9.0 * dt);
    const lookAlpha = 1 - Math.exp(-12.5 * dt);
    this.camCurrentPos.lerp(_desiredCamPos, posAlpha);

    _lookTarget.copy(this.shipPos).addScaledVector(_forward, 18);
    _lookTarget.y += 0.55;
    this.camCurrentLook.lerp(_lookTarget, lookAlpha);

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);

    if (this.trauma > 0.005) {
      const shake = this.trauma * this.trauma;
      this.camera.rotateZ((Math.random() - 0.5) * 0.08 * shake);
      this.camera.rotateX((Math.random() - 0.5) * 0.05 * shake);
    }
  }

  private pushTelemetryNow() {
    let targetName: string | null = null;
    let targetType: HudTelemetry['targetType'] = null;
    if (this.flightPhase !== 'space') {
      const actorOrigin = this.isLanded ? this.explorerPos : this.shipPos;
      if (this.isLanded) {
        _forward.set(-Math.sin(this.explorerYaw), 0, -Math.cos(this.explorerYaw)).normalize();
      } else {
        _forward
          .set(
            -Math.sin(this.shipYaw) * Math.cos(this.shipPitch),
            Math.sin(this.shipPitch),
            -Math.cos(this.shipYaw) * Math.cos(this.shipPitch),
          )
          .normalize();
      }
      const target = this.findAimedCrystal(actorOrigin);
      const targetTree = target ? null : this.findAimedTree(actorOrigin);
      if (target) {
        if (target.isSpaceAsteroid) {
          targetName = 'Tritium Asteroid';
          targetType = 'asteroid';
        } else if (target.nodeKind === 'rock') {
          targetName = 'Surface Boulder (Ferrite)';
          targetType = 'rock';
        } else {
          targetName =
            target.oreType === 'copper'
              ? 'Copper Ore Vein'
              : target.oreType === 'gold'
                ? 'Gold Ore Vein'
                : target.oreType === 'uranium'
                  ? 'Uranium Ore Vein'
                  : 'Quantum Crystal Vein';
          targetType = 'crystal';
        }
      } else if (targetTree) {
        targetName = targetTree.kind === 'flora' ? 'Alien Tree (Wood)' : 'Coral-Palm Tree (Wood)';
        targetType = 'tree';
      } else {
        const aimedCreature = this.findAimedCreature(actorOrigin);
        if (aimedCreature) {
          const tempLabel =
            aimedCreature.species.temperament.charAt(0).toUpperCase() +
            aimedCreature.species.temperament.slice(1);
          targetName = `${aimedCreature.species.name} (${tempLabel})`;
          targetType = 'creature';
        } else if (this.world) {
          for (const citizen of this.world.alienCitizens) {
            const d = Math.hypot(citizen.x - actorOrigin.x, citizen.z - actorOrigin.z);
            if (d < 22) {
              targetName = `${citizen.name} (Alien Citizen)`;
              targetType = 'citizen';
              break;
            }
          }
          if (!targetName) {
            for (const city of this.world.alienCities) {
              const d = Math.hypot(city.x - actorOrigin.x, city.z - actorOrigin.z);
              if (d < 95) {
                targetName = `${city.name} (Alien City · ${city.podCount} Pods)`;
                targetType = 'city';
                break;
              }
            }
          }
          if (!targetName) {
            for (const m of this.world.monoliths) {
              const d = Math.hypot(m.x - actorOrigin.x, m.z - actorOrigin.z);
              if (d < 85) {
                targetName = m.scanned ? `${m.name} (Cataloged)` : `${m.name} — Press Space`;
                targetType = 'monolith';
                break;
              }
            }
          }
          if (!targetName) {
            for (const f of this.world.features) {
              const d = Math.hypot(f.x - actorOrigin.x, f.z - actorOrigin.z);
              if (d < 62) {
                targetName = f.scanned ? `${f.name} (Cataloged)` : `${f.name} — Press Space`;
                targetType = 'monolith';
                break;
              }
            }
          }
        }
      }
    }

    const groundY = Math.max(
      this.sampleTerrainHeight( this.shipPos.x, this.shipPos.z),
      samplePlanetSurfaceWaterY(this.currentPlanet, this.shipPos.x, this.shipPos.z),
    );
    const alt =
      this.flightPhase === 'space'
        ? Math.round(this.shipPos.y + 420)
        : Math.max(0, Math.round(this.shipPos.y - groundY));
    const isBoosting =
      this.mode === 'playing' &&
      (this.heldKeys.has('KeyB') ||
        (!this.isLanded &&
          (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')))) &&
      this.boostEnergy > 4;
    const radialDist = Math.hypot(this.shipPos.x, this.shipPos.z);
    const borderDistanceM = Math.max(0, Math.round(PLANET_SURFACE_RADIUS - radialDist));

    let transitDistanceKm = 0;
    let transitProgressPct = 0;
    let transitBearingDeg = 0;
    if (this.flightPhase === 'space' && this.spaceTransit) {
      const dist = this.shipPos.distanceTo(this.spaceTransit.destinationPos);
      transitDistanceKm = Math.max(0, Math.round(dist - 56));
      transitProgressPct = Math.round(
        computeTransitProgress(dist, this.transitStartDist, 56) * 100,
      );
      transitBearingDeg = Math.round(
        THREE.MathUtils.radToDeg(
          computeTargetBearingDelta(
            this.shipPos.x,
            this.shipPos.z,
            this.shipYaw,
            this.spaceTransit.destinationPos.x,
            this.spaceTransit.destinationPos.z,
          ),
        ),
      );
    }

    const engPerf = computeEnginePerformance(this.engineHp);
    const actorAnchor = this.isLanded ? this.explorerPos : this.shipPos;
    const planetStructures = this.placedStructures
      .map((s) => ({
        id: s.record.id,
        type: s.record.type,
        name: BUILDING_BLUEPRINTS[s.record.type].name,
        distanceM: Math.round(
          Math.hypot(s.record.x - actorAnchor.x, s.record.z - actorAnchor.z),
        ),
      }))
      .sort((a, b) => a.distanceM - b.distanceM);

    const tod = computeTimeOfDayState(this.timeOfDay, this.currentPlanet.biome);
    const minimap: MinimapSnapshot = {
      planetRadius: PLANET_SURFACE_RADIUS,
      playerX: Math.round(actorAnchor.x),
      playerZ: Math.round(actorAnchor.z),
      playerYaw: this.isLanded ? this.explorerYaw : this.shipYaw,
      shipX: Math.round(this.ship ? this.ship.root.position.x : this.shipPos.x),
      shipZ: Math.round(this.ship ? this.ship.root.position.z : this.shipPos.z),
      monoliths: this.world
        ? this.world.monoliths.map((m) => ({
            x: Math.round(m.x),
            z: Math.round(m.z),
            scanned: m.scanned,
          }))
        : [],
      crystals: this.world
        ? this.world.crystals
            .filter((c) => !c.harvested && !c.isSpaceAsteroid)
            .map((c) => ({ x: Math.round(c.x), z: Math.round(c.z) }))
        : [],
      creatures: this.world
        ? this.world.creatures
            .filter((c) => !c.dead)
            .map((c) => ({
              x: Math.round(c.x),
              z: Math.round(c.z),
              temperament: c.species.temperament,
              trusted: c.trustTimer > 0,
            }))
        : [],
      structures: this.placedStructures.map((s) => ({
        x: Math.round(s.record.x),
        z: Math.round(s.record.z),
      })),
      alienCities: this.world
        ? this.world.alienCities.map((c) => ({
            x: Math.round(c.x),
            z: Math.round(c.z),
            discovered: c.discovered,
          }))
        : [],
    };

    const feedCandidate = this.findFeedCandidateCreature(16);
    const feedTargetDistM = feedCandidate
      ? Math.round(
          Math.hypot(
            feedCandidate.x - this.explorerPos.x,
            feedCandidate.z - this.explorerPos.z,
          ),
        )
      : null;

    let trustedFollowersCount = 0;
    let maxTrustTimer = 0;
    let tamedCompanion: HudTelemetry['tamedCompanion'] = null;
    if (this.world) {
      for (const c of this.world.creatures) {
        if (!c.dead && c.tamed) {
          tamedCompanion = {
            name: c.species.name,
            hp: Math.max(0, Math.round(c.hp)),
            maxHp: Math.round(c.maxHp),
            sitting: c.sitting,
          };
        }
        if (!c.dead && c.trustTimer > 0) {
          trustedFollowersCount++;
          if (c.trustTimer > maxTrustTimer) maxTrustTimer = c.trustTimer;
        }
      }
    }

    const pickaxeStats = getPickaxeTierStats(this.craftedUpgrades);
    const explorerGroundY = this.isLanded
      ? Math.max(
          this.sampleTerrainHeight( this.explorerPos.x, this.explorerPos.z),
          samplePlanetSurfaceWaterY(this.currentPlanet, this.explorerPos.x, this.explorerPos.z),
        )
      : 0;
    const explorerAirAltM = this.isLanded
      ? Math.max(0, Math.round(this.explorerPos.y - explorerGroundY))
      : 0;
    const hullPerf = computeHullFlightPerformance(this.hullHp, this.maxHullHp);
    const activeDomes = this.placedStructures.filter(
      (s) => s.record.type === 'protection_dome' && (s.remainingLifeSec ?? 0) > 0,
    );
    const protectionDomeRemainingSec =
      activeDomes.length > 0
        ? Math.ceil(Math.max(...activeDomes.map((s) => s.remainingLifeSec ?? 0)))
        : null;

    this.callbacks.onTelemetry({
      speedKph: this.isLanded ? Math.round(Math.abs(this.explorerSpeed) * 4) : Math.round(this.shipSpeed * 14),
      altitudeM: this.isLanded ? explorerAirAltM : alt,
      inSpace: this.flightPhase === 'space' || this.shipPos.y > 185,
      flightPhase: this.flightPhase,
      transitTargetName: this.transitTargetPlanet?.name ?? null,
      transitTargetBiome: this.transitTargetPlanet?.biome.label ?? null,
      transitDistanceKm,
      transitProgressPct,
      transitBearingDeg,
      isLanded: this.isLanded,
      shipFuel: this.shipFuel,
      maxShipFuel: MAX_SHIP_FUEL_LITERS,
      shipFuelNextDrainSec: Math.max(
        0,
        Math.ceil(SHIP_FUEL_DRAIN_INTERVAL_SEC - this.shipFuelDrainTimer),
      ),
      hullPct: Math.round((this.hullHp / this.maxHullHp) * 100),
      hullHp: Math.round(this.hullHp),
      maxHullHp: this.maxHullHp,
      miniShieldHp: Math.ceil(this.miniShieldHp),
      maxMiniShieldHp: MINI_SHIELD_MAX_HP,
      miniShieldRechargeSec: computeMiniShieldRechargeSec(
        this.miniShieldHp,
        this.miniShieldRecharging,
      ),
      miniShieldRecharging: this.miniShieldRecharging,
      miniShieldAbsorbingWeather: this.miniShieldWeatherAbsorbing,
      enginePct: Math.round(this.engineHp),
      engineStatus: engPerf.status,
      engineStatusLabel: engPerf.label,
      boostPct: Math.round(this.boostEnergy),
      playerHp: Math.round(this.playerHp),
      maxPlayerHp: this.maxPlayerHp,
      playerHpPct: Math.round((this.playerHp / this.maxPlayerHp) * 100),
      hungerPct: Math.round(this.hungerPct),
      oxygenPct: Math.round(this.oxygenPct),
      food: this.food,
      isSwimming: this.isSwimming,
      isDrowning: this.isDrowning,
      feedTargetName: feedCandidate ? feedCandidate.species.name : null,
      feedTargetDistM,
      feedTargetFeedCount: feedCandidate ? feedCandidate.feedCount : 0,
      feedTargetTamed: feedCandidate ? feedCandidate.tamed : false,
      trustedFollowersCount,
      trustedFollowerTimerSec: Math.ceil(maxTrustTimer),
      tamedCompanion,
      timePhase: tod.phase,
      timeNorm: tod.timeNorm,
      sunElevation: tod.sunElevation,
      clockText: tod.clockText,
      credits: this.credits,
      ferrite: this.ferrite,
      tritium: this.tritium,
      quantum: this.quantum,
      copper: this.copper,
      gold: this.gold,
      uranium: this.uranium,
      wood: this.wood,
      craftedUpgrades: Array.from(this.craftedUpgrades),
      pickaxeTier: pickaxeStats.tier,
      pickaxeName: pickaxeStats.name,
      isPickaxeSwinging: this.pickaxeSwinging,
      scannedCount: this.scannedLandmarks,
      totalLandmarks: this.world
        ? this.world.monoliths.length + this.world.features.length + this.world.crystals.length
        : 0,
      targetName,
      targetType,
      isMining: this.isLanded ? this.pickaxeSwinging : this.miningBeamMesh.visible,
      isBoosting,
      isCriticalDescent: !this.isLanded && hullPerf.isCriticalDescent,
      jetpackStatus: this.jetpackState.status,
      jetpackFuelPct: Math.round((this.jetpackState.fuelSec / JETPACK_MAX_FLIGHT_SEC) * 100),
      jetpackFuelSec: Number(this.jetpackState.fuelSec.toFixed(1)),
      jetpackCooldownSec: Math.ceil(this.jetpackState.cooldownRemainingSec),
      explorerAirAltM,
      scanCooldownPct: Math.round((1 - this.scanCooldown / 2.4) * 100),
      weather: this.currentWeather,
      weatherLabel: WEATHER_SPECS[this.currentWeather].label,
      acidRainProtected: this.isProtectedFromAcidRain(actorAnchor.x, actorAnchor.z),
      protectionDomeRemainingSec,
      planetStructuresCount: this.placedStructures.length,
      planetStructures,
      planetTeleporters: loadAllPlanetTeleporters(),
      borderDistanceM,
      insideHabPod: this.insideHabPod,
      insideHabPodName: (() => {
        if (!this.insideHabPod || !this.insidePodId) return null;
        const pod = this.placedStructures.find((s) => s.record.id === this.insidePodId);
        return pod ? BUILDING_BLUEPRINTS[pod.record.type].name : 'Habitation Pod';
      })(),
      nearHabPod: this.hasNearestHabPodNearby(9.5),
      minimap,
    });
  }

  public dispose() {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    soundEngine.updateAmbience(
      computePlanetSoundscape(this.currentPlanet.temperatureC, this.currentWeather, false),
      false,
    );

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.resizeObserver?.disconnect();
    this.clearPlacedStructures();
    this.ship?.dispose();
    this.explorer?.dispose();
    this.world?.dispose();
    this.spaceTransit?.dispose();
    this.particles.dispose();
    this.miniShieldMesh.geometry.dispose();
    this.miniShieldMat.dispose();
    this.tornadoGeos.forEach((g) => g.dispose());
    this.tornadoMats.forEach((m) => m.dispose());
    this.hullBumpMap.dispose();
    this.terrainBumpMap.dispose();
    this.shadowTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
