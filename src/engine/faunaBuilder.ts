import * as THREE from 'three';
import {
  FaunaBehaviorState,
  FaunaBodyPlan,
  FaunaSpeciesSpec,
  generatePlanetFaunaSpecs,
} from '../game/fauna';
import {
  PlanetSpec,
  sampleGridTerrainHeight,
  samplePlanetSurfaceWaterY,
  samplePlanetTerrainHeight,
  TerrainHeightGrid,
} from '../game/galaxy';

export interface WorldCreature {
  id: number;
  species: FaunaSpeciesSpec;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  heading: number;
  wanderAngle: number;
  phaseOffset: number;
  state: FaunaBehaviorState;
  stateTimer: number;
  trustTimer: number;
  trustSparkleTimer: number;
  feedCount: number;
  tamed: boolean;
  sitting: boolean;
  provoked: boolean;
  dead: boolean;
  koTimer: number;
  respawnTimer: number;
  scanned: boolean;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  hideMat: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  legs: THREE.Object3D[];
  wings: THREE.Object3D[];
  headPivot: THREE.Object3D | null;
  tailPivot: THREE.Object3D | null;
  aggroRing: THREE.Mesh | null;
  trustRing: THREE.Mesh | null;
}

export interface BuiltFaunaSet {
  creatures: WorldCreature[];
  speciesCount: number;
  dispose: () => void;
}

function createSculptedWingGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.45);
  shape.quadraticCurveTo(1.2, -0.55, 2.35, 0.25);
  shape.quadraticCurveTo(1.6, 0.65, 0, 0.38);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function findWaterBasinSpots(
  planet: PlanetSpec,
  terrainGrid?: TerrainHeightGrid,
): Array<{ x: number; z: number; depth: number }> {
  const spots: Array<{ x: number; z: number; depth: number }> = [];
  for (let r = 45; r <= 1260; r += 45) {
    const steps = 20;
    for (let s = 0; s < steps; s++) {
      const angle = (s / steps) * Math.PI * 2 + r * 0.05;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const ground = terrainGrid
        ? sampleGridTerrainHeight(terrainGrid, x, z)
        : samplePlanetTerrainHeight(planet, x, z);
      const waterY = samplePlanetSurfaceWaterY(planet, x, z);
      const depth = waterY - ground;
      if (depth > 1.15) {
        spots.push({ x, z, depth });
      }
    }
  }
  spots.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  return spots;
}

export function buildProceduralPlanetFauna(
  planet: PlanetSpec,
  root: THREE.Group,
  isSoftwareGl: boolean,
  terrainGrid?: TerrainHeightGrid,
): BuiltFaunaSet {
  const { species, spawns } = generatePlanetFaunaSpecs(planet);
  const waterSpots = findWaterBasinSpots(planet, terrainGrid);
  let waterSpotIdx = 0;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Sculpted organic geometries
  const organicTorsoGeo = trackGeo(new THREE.CapsuleGeometry(0.62, 1.35, 6, 12));
  organicTorsoGeo.rotateX(Math.PI / 2);

  const carapaceGeo = trackGeo(new THREE.IcosahedronGeometry(0.92, 1));
  const headSkullGeo = trackGeo(new THREE.CapsuleGeometry(0.32, 0.45, 5, 10));
  headSkullGeo.rotateX(Math.PI / 2);

  const neckGeo = trackGeo(new THREE.CapsuleGeometry(0.22, 0.55, 4, 8));
  const upperLegGeo = trackGeo(new THREE.CapsuleGeometry(0.18, 0.48, 4, 8));
  upperLegGeo.translate(0, -0.32, 0);
  const lowerLegGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.16, 0.64, 8));
  lowerLegGeo.translate(0, -0.84, 0);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.14, -0.65),
    new THREE.Vector3(0, 0.05, -1.35),
  ]);
  const curvedTailGeo = trackGeo(new THREE.TubeGeometry(tailCurve, 10, 0.11, 7, false));

  const hornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.35, -0.12),
    new THREE.Vector3(0.02, 0.62, -0.35),
  ]);
  const curvedHornGeo = trackGeo(new THREE.TubeGeometry(hornCurve, 8, 0.07, 6, false));

  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.15, 0.68, 6));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  const sculptedWingGeo = trackGeo(createSculptedWingGeometry());
  const crestGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 1));
  const spotGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 6));
  const aggroRingGeo = trackGeo(new THREE.RingGeometry(1.55, 1.85, 24));
  aggroRingGeo.rotateX(-Math.PI / 2);

  // Shared accent & eye materials per species
  const speciesMaterials = new Map<
    string,
    {
      accentMat: THREE.MeshStandardMaterial;
      eyeMat: THREE.MeshBasicMaterial;
    }
  >();

  for (const sp of species) {
    speciesMaterials.set(sp.speciesId, {
      accentMat: trackMat(
        new THREE.MeshStandardMaterial({
          color: sp.accentColor,
          roughness: 0.24,
          metalness: 0.28,
          emissive: sp.temperament !== 'aggressive' ? sp.accentColor : '#000000',
          emissiveIntensity: sp.temperament === 'aquatic' ? 0.55 : sp.temperament === 'aggressive' ? 0 : 0.24,
        }),
      ),
      eyeMat: trackMat(
        new THREE.MeshBasicMaterial({
          color: sp.eyeColor,
        }),
      ),
    });
  }

  const creatures: WorldCreature[] = [];

  for (const spawn of spawns) {
    const sp = spawn.species;
    const shared = speciesMaterials.get(sp.speciesId)!;
    // Individual hide material per creature so hit-flashes isolate to struck creature
    const hideMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: sp.baseColor,
        roughness: sp.isAquatic ? 0.35 : 0.78,
        metalness: sp.isAquatic ? 0.16 : 0.06,
      }),
    );

    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    const legs: THREE.Object3D[] = [];
    const wings: THREE.Object3D[] = [];
    let headPivot: THREE.Object3D | null = null;
    let tailPivot: THREE.Object3D | null = null;
    let aggroRing: THREE.Mesh | null = null;
    let trustRing: THREE.Mesh | null = null;

    buildCompositeCreatureParts({
      species: sp,
      bodyGroup,
      hideMat,
      accentMat: shared.accentMat,
      eyeMat: shared.eyeMat,
      geometries: {
        organicTorsoGeo,
        carapaceGeo,
        headSkullGeo,
        neckGeo,
        upperLegGeo,
        lowerLegGeo,
        curvedTailGeo,
        curvedHornGeo,
        spikeGeo,
        eyeGeo,
        sculptedWingGeo,
        crestGeo,
        spotGeo,
      },
      legs,
      wings,
      onHead: (h) => {
        headPivot = h;
      },
      onTail: (t) => {
        tailPivot = t;
      },
      castShadow: !isSoftwareGl,
    });

    if (sp.temperament === 'aggressive' || sp.temperament === 'neutral') {
      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: sp.temperament === 'aggressive' ? '#ef4444' : '#f59e0b',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      aggroRing = new THREE.Mesh(aggroRingGeo, ringMat);
      aggroRing.position.y = 0.12;
      group.add(aggroRing);
    } else if (sp.temperament === 'passive') {
      const trustMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#34d399',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      trustRing = new THREE.Mesh(aggroRingGeo, trustMat);
      trustRing.position.y = 0.12;
      group.add(trustRing);
    }

    group.scale.setScalar(sp.scale);

    let homeX = spawn.homeX;
    let homeZ = spawn.homeZ;
    let startY: number;

    const localWaterY = samplePlanetSurfaceWaterY(planet, homeX, homeZ);
    if (sp.isAquatic && waterSpots.length > 0) {
      const spot = waterSpots[waterSpotIdx % waterSpots.length];
      waterSpotIdx++;
      homeX = spot.x;
      homeZ = spot.z;
      const groundY = terrainGrid
        ? sampleGridTerrainHeight(terrainGrid, homeX, homeZ)
        : samplePlanetTerrainHeight(planet, homeX, homeZ);
      const spotWaterY = samplePlanetSurfaceWaterY(planet, homeX, homeZ);
      startY = Math.min(spotWaterY - 0.55, Math.max(groundY + 0.65, spotWaterY - 1.35));
    } else {
      const sampledGround = terrainGrid
        ? sampleGridTerrainHeight(terrainGrid, homeX, homeZ)
        : samplePlanetTerrainHeight(planet, homeX, homeZ);
      const groundY = Math.max(sampledGround, localWaterY);
      startY = sp.isAerial
        ? groundY + sp.cruiseAltitude
        : sp.isAquatic
          ? localWaterY - 0.6
          : groundY;
    }

    group.position.set(homeX, startY, homeZ);
    group.rotation.y = spawn.initialAngle;

    const maxHp =
      sp.temperament === 'aggressive'
        ? 110
        : sp.temperament === 'neutral'
          ? 90
          : 65;

    root.add(group);
    creatures.push({
      id: spawn.id,
      species: sp,
      x: homeX,
      y: startY,
      z: homeZ,
      homeX,
      homeZ,
      heading: spawn.initialAngle,
      wanderAngle: spawn.initialAngle,
      phaseOffset: spawn.phaseOffset,
      state: 'wander',
      stateTimer: 0,
      trustTimer: 0,
      trustSparkleTimer: 0,
      feedCount: 0,
      tamed: false,
      sitting: false,
      provoked: false,
      dead: false,
      koTimer: 0,
      respawnTimer: 0,
      scanned: false,
      hp: maxHp,
      maxHp,
      hitFlashTimer: 0,
      hideMat,
      baseColor: new THREE.Color(sp.baseColor),
      group,
      bodyGroup,
      legs,
      wings,
      headPivot,
      tailPivot,
      aggroRing,
      trustRing,
    });
  }

  return {
    creatures,
    speciesCount: species.length,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

interface BuildPartsParams {
  species: FaunaSpeciesSpec;
  bodyGroup: THREE.Group;
  hideMat: THREE.Material;
  accentMat: THREE.Material;
  eyeMat: THREE.Material;
  geometries: {
    organicTorsoGeo: THREE.BufferGeometry;
    carapaceGeo: THREE.BufferGeometry;
    headSkullGeo: THREE.BufferGeometry;
    neckGeo: THREE.BufferGeometry;
    upperLegGeo: THREE.BufferGeometry;
    lowerLegGeo: THREE.BufferGeometry;
    curvedTailGeo: THREE.BufferGeometry;
    curvedHornGeo: THREE.BufferGeometry;
    spikeGeo: THREE.BufferGeometry;
    eyeGeo: THREE.BufferGeometry;
    sculptedWingGeo: THREE.BufferGeometry;
    crestGeo: THREE.BufferGeometry;
    spotGeo: THREE.BufferGeometry;
  };
  legs: THREE.Object3D[];
  wings: THREE.Object3D[];
  onHead: (h: THREE.Object3D) => void;
  onTail: (t: THREE.Object3D) => void;
  castShadow: boolean;
}

function buildCompositeCreatureParts(p: BuildPartsParams) {
  const { species, bodyGroup, hideMat, accentMat, eyeMat, geometries, legs, wings, castShadow } = p;
  const bodyPlan: FaunaBodyPlan = species.bodyPlan;

  if (bodyPlan === 'aquatic') {
    const torso = new THREE.Mesh(geometries.organicTorsoGeo, hideMat);
    torso.scale.set(0.84, 0.72, 1.38);
    bodyGroup.add(torso);

    // Sculpted dorsal crest & biolum spots
    for (let i = 0; i < 2; i++) {
      const fin = new THREE.Mesh(geometries.spikeGeo, accentMat);
      fin.position.set(0, 0.62 - i * 0.08, 0.2 - i * 0.65);
      fin.rotation.x = -0.52;
      bodyGroup.add(fin);
    }
    for (const side of [-1, 1]) {
      const spot = new THREE.Mesh(geometries.spotGeo, accentMat);
      spot.position.set(side * 0.48, 0.14, 0.25);
      spot.scale.setScalar(0.8);
      bodyGroup.add(spot);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.05, 1.15);
    const skull = new THREE.Mesh(geometries.headSkullGeo, hideMat);
    skull.scale.set(0.9, 0.65, 1.0);
    headPivot.add(skull);
    const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeL.position.set(-0.24, 0.12, 0.28);
    const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeR.position.set(0.24, 0.12, 0.28);
    headPivot.add(eyeL, eyeR);
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    // Pectoral swim fins attached to wings[] for gentle rhythmic stroke
    const finLeftPivot = new THREE.Group();
    finLeftPivot.position.set(-0.42, -0.05, 0.28);
    const finLeft = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    finLeft.scale.set(-0.62, 0.62, 0.62);
    finLeftPivot.add(finLeft);
    bodyGroup.add(finLeftPivot);

    const finRightPivot = new THREE.Group();
    finRightPivot.position.set(0.42, -0.05, 0.28);
    const finRight = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    finRight.scale.set(0.62, 0.62, 0.62);
    finRightPivot.add(finRight);
    bodyGroup.add(finRightPivot);
    wings.push(finLeftPivot, finRightPivot);

    // Caudal tail paddle
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -1.25);
    const tail = new THREE.Mesh(geometries.curvedTailGeo, hideMat);
    tail.scale.set(0.95, 1.15, 1.15);
    const fluke = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    fluke.position.set(0, 0.04, -1.3);
    fluke.rotation.z = Math.PI / 2;
    fluke.scale.set(0.55, 0.45, 0.72);
    tailPivot.add(tail, fluke);
    bodyGroup.add(tailPivot);
    p.onTail(tailPivot);
    return;
  }

  if (bodyPlan === 'quadruped') {
    const torso = new THREE.Mesh(geometries.organicTorsoGeo, hideMat);
    torso.position.set(0, 1.32, 0);
    torso.scale.set(1.08, 0.96, 1.05);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    const saddle = new THREE.Mesh(geometries.carapaceGeo, accentMat);
    saddle.position.set(0, 1.72, -0.05);
    saddle.scale.set(0.65, 0.36, 0.92);
    bodyGroup.add(saddle);

    // Bioluminescent flank spots
    for (const side of [-1, 1]) {
      const spot = new THREE.Mesh(geometries.spotGeo, accentMat);
      spot.position.set(side * 0.6, 1.35, 0.2);
      bodyGroup.add(spot);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.65, 1.05);
    const neck = new THREE.Mesh(geometries.neckGeo, hideMat);
    neck.position.set(0, 0.25, 0.16);
    neck.rotation.x = 0.45;
    headPivot.add(neck);

    const head = new THREE.Mesh(geometries.headSkullGeo, hideMat);
    head.position.set(0, 0.52, 0.38);
    headPivot.add(head);

    const crest = new THREE.Mesh(geometries.crestGeo, accentMat);
    crest.position.set(0, 0.85, 0.24);
    headPivot.add(crest);

    const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeL.position.set(-0.24, 0.58, 0.62);
    const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeR.position.set(0.24, 0.58, 0.62);
    headPivot.add(eyeL, eyeR);

    if (species.hasHorns) {
      const hornL = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
      hornL.position.set(-0.18, 0.72, 0.35);
      hornL.scale.set(-1.05, 1.15, 1.05);
      const hornR = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
      hornR.position.set(0.18, 0.72, 0.35);
      hornR.scale.set(1.05, 1.15, 1.05);
      headPivot.add(hornL, hornR);
    }
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    if (species.hasDorsalPlates) {
      for (let i = 0; i < 3; i++) {
        const plate = new THREE.Mesh(geometries.crestGeo, accentMat);
        plate.position.set(0, 1.98, 0.55 - i * 0.62);
        plate.scale.set(0.55, 1.45, 1.1);
        bodyGroup.add(plate);
      }
    }

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.35, -1.12);
    const tail = new THREE.Mesh(geometries.curvedTailGeo, accentMat);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);
    p.onTail(tailPivot);

    const legCoords: Array<[number, number]> = [
      [-0.46, 0.68],
      [0.46, 0.68],
      [-0.46, -0.68],
      [0.46, -0.68],
    ];
    for (const [lx, lz] of legCoords) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 1.18, lz);
      const upper = new THREE.Mesh(geometries.upperLegGeo, hideMat);
      upper.castShadow = castShadow;
      const lower = new THREE.Mesh(geometries.lowerLegGeo, hideMat);
      legPivot.add(upper, lower);
      bodyGroup.add(legPivot);
      legs.push(legPivot);
    }
    return;
  }

  if (bodyPlan === 'manta') {
    const body = new THREE.Mesh(geometries.carapaceGeo, hideMat);
    body.scale.set(0.82, 0.32, 1.65);
    body.castShadow = castShadow;
    bodyGroup.add(body);

    const dorsalFin = new THREE.Mesh(geometries.spikeGeo, accentMat);
    dorsalFin.position.set(0, 0.35, -0.1);
    dorsalFin.rotation.x = -0.35;
    bodyGroup.add(dorsalFin);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.04, 1.15);
    const head = new THREE.Mesh(geometries.headSkullGeo, accentMat);
    head.scale.set(0.85, 0.55, 0.85);
    headPivot.add(head);
    const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeL.position.set(-0.22, 0.08, 0.28);
    const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeR.position.set(0.22, 0.08, 0.28);
    headPivot.add(eyeL, eyeR);
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    const wingLeftPivot = new THREE.Group();
    wingLeftPivot.position.set(-0.45, 0, 0.1);
    const wingLeft = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    wingLeft.scale.x = -1;
    wingLeftPivot.add(wingLeft);
    bodyGroup.add(wingLeftPivot);

    const wingRightPivot = new THREE.Group();
    wingRightPivot.position.set(0.45, 0, 0.1);
    const wingRight = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    wingRightPivot.add(wingRight);
    bodyGroup.add(wingRightPivot);

    wings.push(wingLeftPivot, wingRightPivot);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -1.35);
    const tail = new THREE.Mesh(geometries.curvedTailGeo, hideMat);
    tail.scale.set(0.85, 0.65, 1.4);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);
    p.onTail(tailPivot);
    return;
  }

  if (bodyPlan === 'hopper') {
    const carapace = new THREE.Mesh(geometries.carapaceGeo, hideMat);
    carapace.position.set(0, 0.92, 0);
    carapace.scale.set(0.95, 0.85, 1.15);
    carapace.castShadow = castShadow;
    bodyGroup.add(carapace);

    const biolBulb = new THREE.Mesh(geometries.crestGeo, accentMat);
    biolBulb.position.set(0, 1.72, -0.15);
    biolBulb.scale.set(1.4, 1.25, 1.4);
    bodyGroup.add(biolBulb);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.92, 0.82);
    const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeL.position.set(-0.28, 0.12, 0.22);
    const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeR.position.set(0.28, 0.12, 0.22);
    const antL = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
    antL.position.set(-0.22, 0.28, 0.08);
    antL.scale.set(-0.7, 0.7, 0.7);
    const antR = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
    antR.position.set(0.22, 0.28, 0.08);
    antR.scale.set(0.7, 0.7, 0.7);
    headPivot.add(eyeL, eyeR, antL, antR);
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    const legOffsets: Array<[number, number]> = [
      [-0.55, 0.35],
      [0.55, 0.35],
      [-0.55, -0.45],
      [0.55, -0.45],
    ];
    for (const [lx, lz] of legOffsets) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.72, lz);
      const upper = new THREE.Mesh(geometries.upperLegGeo, accentMat);
      upper.scale.set(0.85, 0.65, 0.85);
      const lower = new THREE.Mesh(geometries.lowerLegGeo, hideMat);
      lower.scale.set(0.85, 0.65, 0.85);
      legPivot.add(upper, lower);
      bodyGroup.add(legPivot);
      legs.push(legPivot);
    }
    return;
  }

  if (bodyPlan === 'beetle') {
    const shell = new THREE.Mesh(geometries.carapaceGeo, hideMat);
    shell.position.set(0, 0.82, -0.08);
    shell.scale.set(1.16, 0.76, 1.42);
    shell.castShadow = castShadow;
    bodyGroup.add(shell);

    const elytraSeam = new THREE.Mesh(geometries.crestGeo, accentMat);
    elytraSeam.position.set(0, 1.38, -0.2);
    elytraSeam.scale.set(0.45, 0.48, 2.2);
    bodyGroup.add(elytraSeam);

    const abdomenGlow = new THREE.Mesh(geometries.spotGeo, accentMat);
    abdomenGlow.position.set(0, 0.72, -1.25);
    abdomenGlow.scale.set(1.8, 1.1, 1.4);
    bodyGroup.add(abdomenGlow);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.76, 1.05);
    const head = new THREE.Mesh(geometries.headSkullGeo, hideMat);
    head.scale.set(1.15, 0.75, 0.85);
    headPivot.add(head);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(geometries.eyeGeo, eyeMat);
      eye.position.set(side * 0.28, 0.14, 0.25);
      const mandible = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
      mandible.position.set(side * 0.22, -0.02, 0.35);
      mandible.rotation.x = Math.PI * 0.38;
      mandible.scale.set(side * 0.85, 0.85, 0.85);
      headPivot.add(eye, mandible);
    }
    if (species.hasHorns) {
      const rhinoHorn = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
      rhinoHorn.position.set(0, 0.24, 0.28);
      rhinoHorn.scale.set(1.4, 1.55, 1.4);
      headPivot.add(rhinoHorn);
    }
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    const beetleLegs: Array<[number, number]> = [
      [-0.82, 0.65],
      [0.82, 0.65],
      [-0.92, 0.0],
      [0.92, 0.0],
      [-0.82, -0.65],
      [0.82, -0.65],
    ];
    for (const [lx, lz] of beetleLegs) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.64, lz);
      legPivot.rotation.z = lx < 0 ? 0.32 : -0.32;
      const upper = new THREE.Mesh(geometries.upperLegGeo, accentMat);
      upper.scale.set(0.65, 0.58, 0.65);
      const lower = new THREE.Mesh(geometries.lowerLegGeo, hideMat);
      lower.scale.set(0.65, 0.52, 0.65);
      legPivot.add(upper, lower);
      bodyGroup.add(legPivot);
      legs.push(legPivot);
    }
    return;
  }

  if (bodyPlan === 'serpent') {
    for (let seg = 0; seg < 4; seg++) {
      const segMesh = new THREE.Mesh(geometries.organicTorsoGeo, seg % 2 === 0 ? hideMat : accentMat);
      const taper = 1 - seg * 0.16;
      segMesh.position.set(seg % 2 === 0 ? 0.14 : -0.14, 0.36, 0.55 - seg * 0.78);
      segMesh.scale.set(0.58 * taper, 0.48 * taper, 0.75 * taper);
      segMesh.castShadow = castShadow;
      bodyGroup.add(segMesh);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.72, 1.18);
    const neck = new THREE.Mesh(geometries.neckGeo, hideMat);
    neck.position.set(0, -0.22, -0.14);
    neck.rotation.x = 0.45;
    headPivot.add(neck);

    const skull = new THREE.Mesh(geometries.headSkullGeo, hideMat);
    skull.scale.set(1.25, 0.65, 1.15);
    headPivot.add(skull);

    if (species.hasDorsalPlates) {
      for (const side of [-1, 1]) {
        const hood = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
        hood.position.set(side * 0.2, 0.05, -0.2);
        hood.rotation.set(Math.PI * 0.38, 0, side * 0.25);
        hood.scale.set(side * 0.45, 0.45, 0.52);
        headPivot.add(hood);
      }
    }
    if (species.hasHorns) {
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
        horn.position.set(side * 0.22, 0.15, -0.05);
        horn.scale.set(side * 0.85, 0.85, 0.85);
        headPivot.add(horn);
      }
    }
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(geometries.eyeGeo, eyeMat);
      eye.position.set(side * 0.28, 0.12, 0.34);
      headPivot.add(eye);
    }
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.32, -1.9);
    const tail = new THREE.Mesh(geometries.curvedTailGeo, accentMat);
    tail.scale.set(0.95, 0.85, 1.45);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);
    p.onTail(tailPivot);
    return;
  }

  if (bodyPlan === 'avian') {
    const chest = new THREE.Mesh(geometries.organicTorsoGeo, hideMat);
    chest.position.set(0, 0.25, 0.1);
    chest.rotation.x = -0.24;
    chest.scale.set(0.84, 0.82, 1.05);
    chest.castShadow = castShadow;
    bodyGroup.add(chest);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.62, 0.96);
    const skull = new THREE.Mesh(geometries.headSkullGeo, hideMat);
    skull.scale.set(0.88, 0.82, 0.9);
    const beak = new THREE.Mesh(geometries.spikeGeo, accentMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.02, 0.62);
    beak.scale.set(0.75, 0.72, 0.75);
    const crest = new THREE.Mesh(geometries.crestGeo, accentMat);
    crest.position.set(0, 0.38, -0.08);
    crest.scale.set(0.65, 1.25, 1.15);
    const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeL.position.set(-0.22, 0.1, 0.24);
    const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeR.position.set(0.22, 0.1, 0.24);
    headPivot.add(skull, beak, crest, eyeL, eyeR);
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    const wingLeftPivot = new THREE.Group();
    wingLeftPivot.position.set(-0.42, 0.34, 0.22);
    const wingLeft = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    wingLeft.scale.set(-1.32, 1.0, 1.12);
    wingLeftPivot.add(wingLeft);
    bodyGroup.add(wingLeftPivot);

    const wingRightPivot = new THREE.Group();
    wingRightPivot.position.set(0.42, 0.34, 0.22);
    const wingRight = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    wingRight.scale.set(1.32, 1.0, 1.12);
    wingRightPivot.add(wingRight);
    bodyGroup.add(wingRightPivot);
    wings.push(wingLeftPivot, wingRightPivot);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.12, -0.88);
    const fan = new THREE.Mesh(geometries.sculptedWingGeo, accentMat);
    fan.rotation.y = Math.PI * 0.5;
    fan.scale.set(0.55, 0.65, 0.75);
    tailPivot.add(fan);
    bodyGroup.add(tailPivot);
    p.onTail(tailPivot);
    return;
  }

  if (bodyPlan === 'biped') {
    const torso = new THREE.Mesh(geometries.organicTorsoGeo, hideMat);
    torso.position.set(0, 1.48, 0);
    torso.rotation.x = -0.22;
    torso.scale.set(0.88, 0.92, 0.95);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    const plumage = new THREE.Mesh(geometries.carapaceGeo, accentMat);
    plumage.position.set(0, 1.68, -0.15);
    plumage.scale.set(0.74, 0.45, 0.85);
    bodyGroup.add(plumage);

    if (species.hasDorsalPlates) {
      for (let i = 0; i < 3; i++) {
        const spike = new THREE.Mesh(geometries.spikeGeo, accentMat);
        spike.position.set(0, 2.04 - i * 0.12, 0.25 - i * 0.42);
        spike.rotation.x = -0.45;
        bodyGroup.add(spike);
      }
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.98, 0.72);
    const neck = new THREE.Mesh(geometries.neckGeo, hideMat);
    neck.position.set(0, 0.35, 0.08);
    neck.rotation.x = 0.2;
    neck.scale.set(0.82, 1.35, 0.82);
    const head = new THREE.Mesh(geometries.headSkullGeo, hideMat);
    head.position.set(0, 0.86, 0.26);
    const beak = new THREE.Mesh(geometries.spikeGeo, accentMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.84, 0.75);
    beak.scale.set(0.7, 0.65, 0.7);
    const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeL.position.set(-0.22, 0.92, 0.44);
    const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeR.position.set(0.22, 0.92, 0.44);
    headPivot.add(neck, head, beak, eyeL, eyeR);
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.35, -0.85);
    const tail = new THREE.Mesh(geometries.curvedTailGeo, accentMat);
    tail.scale.set(0.92, 0.92, 1.35);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);
    p.onTail(tailPivot);

    for (const lx of [-0.42, 0.42]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 1.32, 0.05);
      const upper = new THREE.Mesh(geometries.upperLegGeo, hideMat);
      upper.scale.set(1.05, 1.15, 1.05);
      upper.castShadow = castShadow;
      const lower = new THREE.Mesh(geometries.lowerLegGeo, accentMat);
      lower.scale.set(0.9, 1.15, 0.9);
      legPivot.add(upper, lower);
      bodyGroup.add(legPivot);
      legs.push(legPivot);
    }
    return;
  }

  if (bodyPlan === 'jelly') {
    const bell = new THREE.Mesh(geometries.carapaceGeo, hideMat);
    bell.position.set(0, 0.55, 0);
    bell.scale.set(1.18, 0.74, 1.18);
    bodyGroup.add(bell);

    const coreGlow = new THREE.Mesh(geometries.crestGeo, accentMat);
    coreGlow.position.set(0, 0.52, 0);
    coreGlow.scale.set(1.55, 1.15, 1.55);
    bodyGroup.add(coreGlow);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.48, 0.85);
    const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeL.position.set(-0.28, 0.04, 0.1);
    const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
    eyeR.position.set(0.28, 0.04, 0.1);
    headPivot.add(eyeL, eyeR);
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    // 4 trailing glowing tentacles animated gently via legs[]
    const tentacleOffsets: Array<[number, number]> = [
      [-0.36, 0.36],
      [0.36, 0.36],
      [-0.36, -0.36],
      [0.36, -0.36],
    ];
    for (const [tx, tz] of tentacleOffsets) {
      const tentPivot = new THREE.Group();
      tentPivot.position.set(tx, 0.16, tz);
      const upper = new THREE.Mesh(geometries.upperLegGeo, accentMat);
      upper.scale.set(0.48, 0.82, 0.48);
      const lower = new THREE.Mesh(geometries.lowerLegGeo, accentMat);
      lower.scale.set(0.36, 0.85, 0.36);
      tentPivot.add(upper, lower);
      bodyGroup.add(tentPivot);
      legs.push(tentPivot);
    }
    return;
  }

  if (bodyPlan === 'crab') {
    const carapace = new THREE.Mesh(geometries.carapaceGeo, hideMat);
    carapace.position.set(0, 0.72, 0);
    carapace.scale.set(1.48, 0.58, 1.15);
    carapace.castShadow = castShadow;
    bodyGroup.add(carapace);

    const ridge = new THREE.Mesh(geometries.crestGeo, accentMat);
    ridge.position.set(0, 1.16, -0.08);
    ridge.scale.set(1.8, 0.5, 1.2);
    bodyGroup.add(ridge);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.78, 0.88);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(geometries.eyeGeo, eyeMat);
      eye.position.set(side * 0.36, 0.24, 0.14);
      const pincerArm = new THREE.Mesh(geometries.headSkullGeo, accentMat);
      pincerArm.position.set(side * 0.85, -0.08, 0.34);
      pincerArm.rotation.y = side * -0.45;
      pincerArm.scale.set(0.95, 0.72, 1.18);
      headPivot.add(eye, pincerArm);
    }
    bodyGroup.add(headPivot);
    p.onHead(headPivot);

    if (species.hasHorns) {
      // Scorpion stinger tail curving over the shell
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.92, -0.82);
      const stinger = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
      stinger.rotation.x = 0.25;
      stinger.scale.set(1.35, 1.65, 1.35);
      tailPivot.add(stinger);
      bodyGroup.add(tailPivot);
      p.onTail(tailPivot);
    }

    const crabLegs: Array<[number, number]> = [
      [-1.08, 0.45],
      [1.08, 0.45],
      [-1.18, -0.05],
      [1.18, -0.05],
      [-1.02, -0.55],
      [1.02, -0.55],
    ];
    for (const [lx, lz] of crabLegs) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.62, lz);
      legPivot.rotation.z = lx < 0 ? 0.38 : -0.38;
      const upper = new THREE.Mesh(geometries.upperLegGeo, hideMat);
      upper.scale.set(0.7, 0.62, 0.7);
      const lower = new THREE.Mesh(geometries.lowerLegGeo, accentMat);
      lower.scale.set(0.65, 0.56, 0.65);
      legPivot.add(upper, lower);
      bodyGroup.add(legPivot);
      legs.push(legPivot);
    }
    return;
  }

  // Aggressive Stalker predator: hunched organic torso, curved horns, dorsal spines, whip tail
  const torso = new THREE.Mesh(geometries.organicTorsoGeo, hideMat);
  torso.position.set(0, 1.38, 0);
  torso.rotation.x = 0.14;
  torso.scale.set(0.96, 0.94, 1.25);
  torso.castShadow = castShadow;
  bodyGroup.add(torso);

  for (let s = 0; s < 3; s++) {
    const spike = new THREE.Mesh(geometries.spikeGeo, accentMat);
    spike.position.set(0, 1.98 - s * 0.08, 0.45 - s * 0.55);
    spike.rotation.x = -0.35;
    bodyGroup.add(spike);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.72, 1.18);
  const skull = new THREE.Mesh(geometries.headSkullGeo, hideMat);
  skull.scale.set(1.12, 0.92, 1.2);
  headPivot.add(skull);

  const hornL = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
  hornL.position.set(-0.22, 0.18, -0.02);
  hornL.scale.x = -1;
  const hornR = new THREE.Mesh(geometries.curvedHornGeo, accentMat);
  hornR.position.set(0.22, 0.18, -0.02);
  const eyeL = new THREE.Mesh(geometries.eyeGeo, eyeMat);
  eyeL.position.set(-0.22, 0.1, 0.35);
  const eyeR = new THREE.Mesh(geometries.eyeGeo, eyeMat);
  eyeR.position.set(0.22, 0.1, 0.35);
  headPivot.add(hornL, hornR, eyeL, eyeR);
  bodyGroup.add(headPivot);
  p.onHead(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.32, -1.22);
  const tail = new THREE.Mesh(geometries.curvedTailGeo, hideMat);
  tail.scale.set(1.05, 1.05, 1.35);
  tailPivot.add(tail);
  bodyGroup.add(tailPivot);
  p.onTail(tailPivot);

  const stalkerLegs: Array<[number, number]> = [
    [-0.46, 0.76],
    [0.46, 0.76],
    [-0.48, -0.74],
    [0.48, -0.74],
  ];
  for (const [lx, lz] of stalkerLegs) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 1.2, lz);
    const upper = new THREE.Mesh(geometries.upperLegGeo, hideMat);
    upper.castShadow = castShadow;
    const lower = new THREE.Mesh(geometries.lowerLegGeo, hideMat);
    legPivot.add(upper, lower);
    bodyGroup.add(legPivot);
    legs.push(legPivot);
  }
}
