import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  PLANET_ORBITAL_CEILING,
  PLANET_SURFACE_RADIUS,
  planetaryCurvatureDrop,
  PlanetSpec,
  sampleGridTerrainHeight,
  samplePlanetSurfaceWaterY,
  samplePlanetTerrainHeight,
  TerrainHeightGrid,
} from '../game/galaxy';
import { ResourceId } from '../game/codex';
import { mulberry32 } from '../game/prng';
import {
  buildProceduralAlienCities,
  WorldAlienCitizen,
  WorldAlienCity,
} from './cityBuilder';
import { buildProceduralPlanetFauna, WorldCreature } from './faunaBuilder';

export type WorldResourceNodeKind = 'crystal' | 'rock' | 'asteroid';

export interface WorldInteractableCrystal {
  id: number;
  x: number;
  y: number;
  z: number;
  spawnPosY: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  radius: number;
  hp: number;
  maxHp: number;
  harvested: boolean;
  respawnTimer: number;
  scanned: boolean;
  isSpaceAsteroid: boolean;
  nodeKind: WorldResourceNodeKind;
  oreType: ResourceId;
  instanceIndex: number;
}

export interface WorldMonolith {
  id: number;
  x: number;
  y: number;
  z: number;
  name: string;
  scanned: boolean;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
}

export interface WorldSentinel {
  id: number;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  orbitAngle: number;
  orbitSpeed: number;
  orbitRadius: number;
  state: 'patrol' | 'windup' | 'cooldown';
  stateTimer: number;
  hitFlashTimer: number;
  hp: number;
  group: THREE.Group;
  eyeMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
}

export interface WorldFloraCollider {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  disabled?: boolean;
}

export interface WorldTreeNode {
  id: number;
  kind: 'flora' | 'palm';
  instanceIndex: number;
  colliderIndex: number;
  x: number;
  y: number;
  z: number;
  spawnPosY: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  radius: number;
  hp: number;
  maxHp: number;
  harvested: boolean;
  respawnTimer: number;
}

export type WorldPlanetaryFeatureKind =
  | 'archway'
  | 'crystal_spire'
  | 'geyser'
  | 'wreck'
  | 'floating_obelisk'
  | 'mega_flora'
  | 'stone_henge'
  | 'ancient_pyramid'
  | 'resonant_ring'
  | 'meteor_crater'
  | 'crystalline_tree';

export interface WorldPlanetaryFeature {
  id: number;
  kind: WorldPlanetaryFeatureKind;
  name: string;
  x: number;
  y: number;
  z: number;
  baseY: number;
  radius: number;
  height: number;
  scanned: boolean;
  isGeyser?: boolean;
  geyserTimer?: number;
  animPart?: THREE.Object3D;
}

export interface BuiltWorld {
  root: THREE.Group;
  skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSpaceBlend: { value: number };
  };
  starField: THREE.Points;
  crystals: WorldInteractableCrystal[];
  crystalMesh: THREE.InstancedMesh;
  rockMesh: THREE.InstancedMesh;
  asteroidMesh: THREE.InstancedMesh;
  trees: WorldTreeNode[];
  treeTrunkMesh: THREE.InstancedMesh;
  treeGillMesh: THREE.InstancedMesh;
  treeCanopyMesh: THREE.InstancedMesh;
  palmMesh: THREE.InstancedMesh;
  floraColliders: WorldFloraCollider[];
  monoliths: WorldMonolith[];
  features: WorldPlanetaryFeature[];
  sentinels: WorldSentinel[];
  creatures: WorldCreature[];
  alienCities: WorldAlienCity[];
  alienCitizens: WorldAlienCitizen[];
  skyPlanetGroup: THREE.Group;
  oceanMesh: THREE.Mesh;
  terrainGrid: TerrainHeightGrid;
  dispose: () => void;
}

const MONOLITH_NAMES = [
  'Atlas Resonator',
  'Korvax Relay Spire',
  'Gek Trade Obelisk',
  'Vy\'keen War Cairn',
  'Traveller Boundary Stone',
  'Quantum Archive',
];

function createCurvedOceanDiscGeometry(
  radius: number,
  radialRings: number,
  angularSegs: number,
): THREE.BufferGeometry {
  const positions: number[] = [0, 0, 0];
  const uvs: number[] = [0.5, 0.5];
  const indices: number[] = [];

  for (let rIdx = 1; rIdx <= radialRings; rIdx++) {
    const frac = rIdx / radialRings;
    const rad = radius * frac;
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const theta = (aIdx / angularSegs) * Math.PI * 2;
      const vx = Math.cos(theta) * rad;
      const vz = Math.sin(theta) * rad;
      const vy = -planetaryCurvatureDrop(vx, vz);
      positions.push(vx, vy, vz);
      uvs.push(0.5 + (vx / (radius * 2)), 0.5 + (vz / (radius * 2)));
    }
  }

  // Inner fan triangles
  for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
    const nextA = (aIdx + 1) % angularSegs;
    indices.push(0, 1 + nextA, 1 + aIdx);
  }

  // Concentric ring quads
  for (let rIdx = 1; rIdx < radialRings; rIdx++) {
    const innerStart = 1 + (rIdx - 1) * angularSegs;
    const outerStart = 1 + rIdx * angularSegs;
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const nextA = (aIdx + 1) % angularSegs;
      const i0 = innerStart + aIdx;
      const i1 = innerStart + nextA;
      const o0 = outerStart + aIdx;
      const o1 = outerStart + nextA;
      indices.push(i0, i1, o1);
      indices.push(i0, o1, o0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildProceduralWorld(
  planet: PlanetSpec,
  terrainBumpMap: THREE.Texture,
  isSoftwareGl: boolean,
): BuiltWorld {
  const root = new THREE.Group();
  const rng = mulberry32(planet.seed + 77);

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

  // 1. SKY DOME WITH ALTITUDE-BASED SPACE TRANSITION
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(planet.biome.skyTop) },
    uHorizonColor: { value: new THREE.Color(planet.biome.skyHorizon) },
    uSpaceBlend: { value: 0 },
  };
  const skyGeo = trackGeo(new THREE.SphereGeometry(4800, 32, 20));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform float uSpaceBlend;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y * 0.85 + 0.15, 0.0, 1.0);
          vec3 atmoColor = mix(uHorizonColor, uTopColor, pow(h, 0.62));
          vec3 spaceColor = vec3(0.015, 0.025, 0.06);
          vec3 finalCol = mix(atmoColor, spaceColor, uSpaceBlend);
          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  root.add(skyDome);

  // 2. DEEP SPACE STARFIELD (Visible faintly at zenith & brilliantly in high orbit)
  const starCount = 1500;
  const starPos = new Float32Array(starCount * 3);
  const starCols = new Float32Array(starCount * 3);
  const tmpCol = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = 3600 + rng() * 650;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = rng();
    if (tint > 0.7) tmpCol.set('#93c5fd');
    else if (tint > 0.4) tmpCol.set('#fef3c7');
    else tmpCol.set('#f8fafc');
    starCols[i * 3] = tmpCol.r;
    starCols[i * 3 + 1] = tmpCol.g;
    starCols[i * 3 + 2] = tmpCol.b;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      size: 2.6,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      sizeAttenuation: false,
      depthWrite: false,
    }),
  );
  const starField = new THREE.Points(starGeo, starMat);
  starField.frustumCulled = false;
  root.add(starField);

  // 3. DISTANT SKY GIANT PLANET WITH RINGS + MOONS (Monumental NMS Horizon Vista)
  const skyPlanetGroup = new THREE.Group();
  skyPlanetGroup.position.set(780, 720, -1880);
  const giantGeo = trackGeo(new THREE.SphereGeometry(265, 32, 22));
  const giantMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: planet.biome.floraAccent,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );
  const giant = new THREE.Mesh(giantGeo, giantMat);
  skyPlanetGroup.add(giant);

  if (planet.hasRings) {
    const ringGeo = trackGeo(new THREE.RingGeometry(345, 515, 56));
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: planet.ringColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
      }),
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.38;
    ring.rotation.y = 0.25;
    skyPlanetGroup.add(ring);
  }

  for (let m = 0; m < planet.moonCount; m++) {
    const moonGeo = trackGeo(new THREE.SphereGeometry(42 + m * 12, 18, 14));
    const moonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: m % 2 === 0 ? '#cbd5e1' : planet.biome.groundHigh,
        roughness: 0.9,
      }),
    );
    const moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.set(-440 + m * 390, 125 - m * 110, 220);
    skyPlanetGroup.add(moon);
  }
  root.add(skyPlanetGroup);

  // 4. PROCEDURAL PLANET TERRAIN (3440m x 3440m) WITH CURVED HORIZON & GEOLOGICAL STRATA
  const terrainSize = 3440;
  const segments = isSoftwareGl ? 144 : 224;
  const terrainGeo = trackGeo(
    new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments),
  );
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const vertCount = posAttr.count;
  const heights = new Float32Array(vertCount);
  for (let i = 0; i < vertCount; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = samplePlanetTerrainHeight(planet, vx, vz);
    posAttr.setY(i, vy);
    heights[i] = vy;
  }
  const terrainGrid: TerrainHeightGrid = {
    size: terrainSize,
    segments,
    heights,
  };
  terrainGeo.computeVertexNormals();

  const normAttr = terrainGeo.attributes.normal;
  const colors = new Float32Array(vertCount * 3);

  const cLow = new THREE.Color(planet.biome.groundLow);
  const cMid = new THREE.Color(planet.biome.groundMid);
  const cHigh = new THREE.Color(planet.biome.groundHigh);
  const cCliff = new THREE.Color(planet.biome.groundHigh).lerp(new THREE.Color('#1e293b'), 0.42);
  const cShore = new THREE.Color(planet.biome.groundLow).lerp(cHigh, 0.38);
  const cMixed = new THREE.Color();

  for (let i = 0; i < vertCount; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const curvDrop = planetaryCurvatureDrop(vx, vz);
    const hFlat = posAttr.getY(i) + curvDrop;
    const relOcean = hFlat - planet.oceanLevel;
    const slope = 1 - Math.max(0, Math.min(1, normAttr.getY(i)));

    const normH = THREE.MathUtils.clamp(
      (hFlat - (planet.oceanLevel - 5)) / (planet.terrainAmplitude * 1.35),
      0,
      1,
    );
    if (relOcean < 0.75) {
      cMixed.copy(cLow);
    } else if (relOcean < 3.2) {
      const t = (relOcean - 0.75) / 2.45;
      cMixed.copy(cShore).lerp(cMid, t * 0.72);
    } else if (normH < 0.52) {
      cMixed.copy(cLow).lerp(cMid, normH / 0.52);
    } else {
      cMixed.copy(cMid).lerp(cHigh, (normH - 0.52) / 0.48);
    }

    if (slope > 0.1) {
      const cliffBlend = THREE.MathUtils.clamp((slope - 0.1) / 0.24, 0, 0.9);
      cMixed.lerp(cCliff, cliffBlend);
    }

    colors[i * 3] = cMixed.r;
    colors[i * 3 + 1] = cMixed.g;
    colors[i * 3 + 2] = cMixed.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      bumpMap: terrainBumpMap,
      bumpScale: 0.42,
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // 5. CURVED CIRCULAR PLANETARY OCEAN / MAGMA / ICE SEA SHELL
  const oceanGeo = trackGeo(
    createCurvedOceanDiscGeometry(
      1960,
      isSoftwareGl ? 38 : 58,
      isSoftwareGl ? 48 : 72,
    ),
  );
  const isMagma = planet.biome.id === 'crimson_caldera' || planet.biome.id === 'volcanic_ash';
  const isPlasma = planet.biome.id === 'plasma_steppe';
  const isBiolumOcean = planet.biome.id === 'neon_lagoon';
  const oceanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: planet.biome.oceanColor,
      emissive: isMagma
        ? '#ea580c'
        : isPlasma
          ? '#a855f7'
          : isBiolumOcean
            ? '#06b6d4'
            : '#000000',
      emissiveIntensity: isMagma ? 0.55 : isPlasma ? 0.48 : isBiolumOcean ? 0.28 : 0,
      roughness: isMagma ? 0.45 : 0.16,
      metalness: isMagma ? 0.1 : 0.35,
      transparent: !isMagma,
      opacity: isMagma ? 1 : 0.84,
    }),
  );
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = planet.oceanLevel;
  oceanMesh.receiveShadow = true;
  root.add(oceanMesh);

  // 5B. GEOLOGICAL ROCK OUTCROPS & BOULDER CLUSTERS (Composite 3-part InstancedMesh)
  const rockCount = 210;
  const rockMain = new THREE.DodecahedronGeometry(1.45, 0);
  rockMain.scale(1.25, 0.92, 1.05);
  rockMain.translate(0, 0.8, 0);
  const rockSlab = new THREE.DodecahedronGeometry(0.95, 0);
  rockSlab.scale(0.85, 1.5, 0.72);
  rockSlab.rotateZ(0.32);
  rockSlab.translate(1.05, 0.75, 0.28);
  const rockScree = new THREE.DodecahedronGeometry(0.8, 0);
  rockScree.scale(1.45, 0.55, 1.25);
  rockScree.translate(-0.75, 0.32, -0.45);
  const rockGeo = trackGeo(
    mergeGeometries([rockMain, rockSlab, rockScree]) ?? rockMain,
  );
  rockMain.dispose();
  rockSlab.dispose();
  rockScree.dispose();

  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.9,
      metalness: 0.08,
      bumpMap: terrainBumpMap,
      bumpScale: 0.35,
    }),
  );
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = !isSoftwareGl;
  rockInst.frustumCulled = false;

  const crystals: WorldInteractableCrystal[] = [];
  const rockDummy = new THREE.Object3D();
  const cRockA = new THREE.Color(planet.biome.groundHigh);
  const cRockB = new THREE.Color('#334155');
  const cRockMix = new THREE.Color();
  let placedRocks = 0;
  let rockGuard = 0;
  while (placedRocks < rockCount && rockGuard < rockCount * 6) {
    rockGuard++;
    const angle = rng() * Math.PI * 2;
    const dist =
      placedRocks < 18
        ? 40 + rng() * 145
        : 105 + Math.sqrt(rng()) * (PLANET_SURFACE_RADIUS - 145);
    const rx = Math.cos(angle) * dist;
    const rz = Math.sin(angle) * dist;
    const ry = sampleGridTerrainHeight(terrainGrid, rx, rz);
    const rw = samplePlanetSurfaceWaterY(planet, rx, rz);
    if (ry < rw - 0.8) continue;

    const rScale = 0.95 + rng() * 1.95;
    const spawnPosY = ry - 0.32;
    const rotX = (rng() - 0.5) * 0.25;
    const rotY = rng() * Math.PI * 2;
    const rotZ = (rng() - 0.5) * 0.25;
    rockDummy.position.set(rx, spawnPosY, rz);
    rockDummy.rotation.set(rotX, rotY, rotZ);
    rockDummy.scale.setScalar(rScale);
    rockDummy.updateMatrix();
    rockInst.setMatrixAt(placedRocks, rockDummy.matrix);
    cRockMix.copy(cRockA).lerp(cRockB, 0.25 + rng() * 0.55);
    rockInst.setColorAt(placedRocks, cRockMix);

    crystals.push({
      id: 2000 + placedRocks,
      x: rx,
      y: ry + 0.9 * rScale,
      z: rz,
      spawnPosY,
      rotX,
      rotY,
      rotZ,
      scaleX: rScale,
      scaleY: rScale,
      scaleZ: rScale,
      radius: 2.35 * rScale,
      hp: 75,
      maxHp: 75,
      harvested: false,
      respawnTimer: 0,
      scanned: false,
      isSpaceAsteroid: false,
      nodeKind: 'rock',
      oreType: 'ferrite',
      instanceIndex: placedRocks,
    });
    placedRocks++;
  }
  rockInst.count = placedRocks;
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  root.add(rockInst);

  // 6. ALIEN FLORA (Composite 3-part InstancedMesh: Tapered Lathe Trunk + Biolum Under-Gill + Sculpted Canopy)
  const floraCount = planet.floraCount;
  const trunkPts = [
    new THREE.Vector2(0.54, 0),
    new THREE.Vector2(0.36, 0.9),
    new THREE.Vector2(0.28, 2.2),
    new THREE.Vector2(0.22, 3.6),
    new THREE.Vector2(0.38, 3.85),
  ];
  const trunkGeo = trackGeo(new THREE.LatheGeometry(trunkPts, 9));
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: planet.biome.groundHigh,
      roughness: 0.86,
      metalness: 0.05,
    }),
  );

  const gillGeo = trackGeo(new THREE.CylinderGeometry(1.15, 0.42, 0.55, 10));
  gillGeo.translate(0, 3.55, 0);
  const gillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: planet.biome.floraAccent,
      emissive: planet.biome.floraAccent,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.1,
    }),
  );

  const canopyUpper = new THREE.IcosahedronGeometry(1.65, 1);
  canopyUpper.scale(1.32, 0.58, 1.32);
  canopyUpper.translate(0, 4.15, 0);
  const canopyCrown = new THREE.IcosahedronGeometry(1.05, 1);
  canopyCrown.scale(1.15, 0.55, 1.15);
  canopyCrown.translate(0, 4.72, 0);
  const canopyGeo = trackGeo(mergeGeometries([canopyUpper, canopyCrown]) ?? canopyUpper);
  canopyUpper.dispose();
  canopyCrown.dispose();

  const canopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.48,
      metalness: 0.08,
    }),
  );

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, floraCount);
  const gillInst = new THREE.InstancedMesh(gillGeo, gillMat, floraCount);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, floraCount);
  trunkInst.castShadow = !isSoftwareGl;
  canopyInst.castShadow = !isSoftwareGl;
  trunkInst.frustumCulled = false;
  gillInst.frustumCulled = false;
  canopyInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const cFloraA = new THREE.Color(planet.biome.floraPrimary);
  const cFloraB = new THREE.Color(planet.biome.floraAccent);
  const cInst = new THREE.Color();

  // 5b. PROCEDURAL ALIEN CITIES (Clusters of Habitation Pods & Alien NPCs)
  const citySet = buildProceduralAlienCities(planet, root, isSoftwareGl, terrainGrid);

  const floraColliders: WorldFloraCollider[] = [...citySet.colliders];
  const trees: WorldTreeNode[] = [];
  let nextTreeId = 1;
  let placedFlora = 0;
  let guard = 0;
  while (placedFlora < floraCount && guard < floraCount * 6) {
    guard++;
    const angle = rng() * Math.PI * 2;
    const dist =
      placedFlora < 12
        ? 34 + rng() * 115
        : 55 + Math.sqrt(rng()) * (PLANET_SURFACE_RADIUS - 115);
    const fx = Math.cos(angle) * dist;
    const fz = Math.sin(angle) * dist;
    if (citySet.cities.some((c) => Math.hypot(fx - c.x, fz - c.z) < 26)) continue;
    const fy = sampleGridTerrainHeight(terrainGrid, fx, fz);
    if (fy < samplePlanetSurfaceWaterY(planet, fx, fz) + 0.6) continue;

    const sc = 0.75 + rng() * 0.95;
    const spawnPosY = fy - 0.1;
    const rotX = (rng() - 0.5) * 0.14;
    const rotY = rng() * Math.PI * 2;
    const rotZ = (rng() - 0.5) * 0.14;
    dummy.position.set(fx, spawnPosY, fz);
    dummy.rotation.set(rotX, rotY, rotZ);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(placedFlora, dummy.matrix);
    gillInst.setMatrixAt(placedFlora, dummy.matrix);
    canopyInst.setMatrixAt(placedFlora, dummy.matrix);

    const colliderIndex = floraColliders.length;
    floraColliders.push({
      x: fx,
      y: fy,
      z: fz,
      radius: 1.55 * sc,
      height: 5.1 * sc,
    });

    trees.push({
      id: nextTreeId++,
      kind: 'flora',
      instanceIndex: placedFlora,
      colliderIndex,
      x: fx,
      y: fy + 2.4 * sc,
      z: fz,
      spawnPosY,
      rotX,
      rotY,
      rotZ,
      scale: sc,
      radius: 2.55 * sc,
      hp: 60,
      maxHp: 60,
      harvested: false,
      respawnTimer: 0,
    });

    cInst.copy(cFloraA).lerp(cFloraB, rng() * 0.55);
    canopyInst.setColorAt(placedFlora, cInst);
    placedFlora++;
  }
  trunkInst.count = placedFlora;
  gillInst.count = placedFlora;
  canopyInst.count = placedFlora;
  trunkInst.instanceMatrix.needsUpdate = true;
  gillInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  gillInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  root.add(trunkInst, gillInst, canopyInst);

  // 6B. SECONDARY ALIEN FLORA: CORAL-PALM SPIRAL STALKS + GLOWING GROUND SHRUB CLUSTERS
  const palmCount = 110;
  const palmStemRaw = new THREE.CylinderGeometry(0.18, 0.42, 4.6, 7);
  palmStemRaw.translate(0, 2.3, 0);
  const palmStemGeo = palmStemRaw.toNonIndexed();
  palmStemRaw.dispose();
  const palmCrownRaw = new THREE.OctahedronGeometry(1.15, 0);
  palmCrownRaw.scale(1.5, 0.42, 1.5);
  palmCrownRaw.translate(0, 4.7, 0);
  const palmCrownGeo = palmCrownRaw.index ? palmCrownRaw.toNonIndexed() : palmCrownRaw;
  const palmSpireRaw = new THREE.ConeGeometry(0.45, 1.4, 6);
  palmSpireRaw.translate(0, 5.4, 0);
  const palmSpireGeo = palmSpireRaw.toNonIndexed();
  palmSpireRaw.dispose();
  const palmGeo = trackGeo(mergeGeometries([palmStemGeo, palmCrownGeo, palmSpireGeo]) ?? palmStemGeo);
  palmStemGeo.dispose();
  palmCrownRaw.dispose();
  palmSpireGeo.dispose();

  const palmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: planet.biome.floraAccent,
      emissiveIntensity: 0.16,
      roughness: 0.46,
      metalness: 0.12,
    }),
  );
  const palmInst = new THREE.InstancedMesh(palmGeo, palmMat, palmCount);
  palmInst.castShadow = !isSoftwareGl;
  palmInst.frustumCulled = false;
  let placedPalms = 0;
  let palmGuard = 0;
  while (placedPalms < palmCount && palmGuard < palmCount * 6) {
    palmGuard++;
    const angle = rng() * Math.PI * 2;
    const dist =
      placedPalms < 10
        ? 36 + rng() * 145
        : 95 + Math.sqrt(rng()) * (PLANET_SURFACE_RADIUS - 135);
    const px = Math.cos(angle) * dist;
    const pz = Math.sin(angle) * dist;
    if (citySet.cities.some((c) => Math.hypot(px - c.x, pz - c.z) < 26)) continue;
    const py = sampleGridTerrainHeight(terrainGrid, px, pz);
    if (py < samplePlanetSurfaceWaterY(planet, px, pz) + 0.4) continue;

    const sc = 0.72 + rng() * 0.92;
    const spawnPosY = py - 0.1;
    const rotX = (rng() - 0.5) * 0.22;
    const rotY = rng() * Math.PI * 2;
    const rotZ = (rng() - 0.5) * 0.22;
    dummy.position.set(px, spawnPosY, pz);
    dummy.rotation.set(rotX, rotY, rotZ);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    palmInst.setMatrixAt(placedPalms, dummy.matrix);
    cInst.copy(cFloraB).lerp(cFloraA, 0.25 + rng() * 0.55);
    palmInst.setColorAt(placedPalms, cInst);

    const colliderIndex = floraColliders.length;
    floraColliders.push({
      x: px,
      y: py,
      z: pz,
      radius: 0.95 * sc,
      height: 5.8 * sc,
    });

    trees.push({
      id: nextTreeId++,
      kind: 'palm',
      instanceIndex: placedPalms,
      colliderIndex,
      x: px,
      y: py + 2.6 * sc,
      z: pz,
      spawnPosY,
      rotX,
      rotY,
      rotZ,
      scale: sc,
      radius: 2.15 * sc,
      hp: 45,
      maxHp: 45,
      harvested: false,
      respawnTimer: 0,
    });
    placedPalms++;
  }
  palmInst.count = placedPalms;
  palmInst.instanceMatrix.needsUpdate = true;
  if (palmInst.instanceColor) palmInst.instanceColor.needsUpdate = true;
  palmInst.computeBoundingSphere();
  root.add(palmInst);

  const shrubCount = 130;
  const shrubBulbA = new THREE.DodecahedronGeometry(0.68, 0);
  shrubBulbA.scale(1.15, 0.75, 1.15);
  shrubBulbA.translate(0, 0.45, 0);
  const shrubBulbB = new THREE.DodecahedronGeometry(0.45, 0);
  shrubBulbB.translate(0.55, 0.34, 0.25);
  const shrubBulbC = new THREE.DodecahedronGeometry(0.4, 0);
  shrubBulbC.translate(-0.48, 0.3, -0.32);
  const shrubGeo = trackGeo(mergeGeometries([shrubBulbA, shrubBulbB, shrubBulbC]) ?? shrubBulbA);
  shrubBulbA.dispose();
  shrubBulbB.dispose();
  shrubBulbC.dispose();

  const shrubMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: planet.biome.floraAccent,
      emissiveIntensity: 0.34,
      roughness: 0.38,
      metalness: 0.08,
    }),
  );
  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCount);
  shrubInst.frustumCulled = false;
  let placedShrubs = 0;
  let shrubGuard = 0;
  while (placedShrubs < shrubCount && shrubGuard < shrubCount * 6) {
    shrubGuard++;
    const angle = rng() * Math.PI * 2;
    const dist =
      placedShrubs < 14
        ? 28 + rng() * 135
        : 75 + Math.sqrt(rng()) * (PLANET_SURFACE_RADIUS - 110);
    const sx = Math.cos(angle) * dist;
    const sz = Math.sin(angle) * dist;
    if (citySet.cities.some((c) => Math.hypot(sx - c.x, sz - c.z) < 22)) continue;
    const sy = sampleGridTerrainHeight(terrainGrid, sx, sz);
    if (sy < samplePlanetSurfaceWaterY(planet, sx, sz) + 0.15) continue;

    const sc = 0.7 + rng() * 1.1;
    dummy.position.set(sx, sy - 0.08, sz);
    dummy.rotation.set((rng() - 0.5) * 0.2, rng() * Math.PI * 2, (rng() - 0.5) * 0.2);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(placedShrubs, dummy.matrix);
    cInst.copy(cFloraA).lerp(cFloraB, 0.35 + rng() * 0.65);
    shrubInst.setColorAt(placedShrubs, cInst);
    placedShrubs++;
  }
  shrubInst.count = placedShrubs;
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  root.add(shrubInst);

  // 7. HARVESTABLE MULTI-SHARD ORE & CRYSTAL CLUSTERS + HIGH-ORBIT ASTEROIDS
  const shardMain = new THREE.ConeGeometry(0.82, 4.4, 6);
  shardMain.translate(0, 2.2, 0);
  const shardLeft = new THREE.ConeGeometry(0.56, 3.1, 6);
  shardLeft.rotateZ(0.38);
  shardLeft.translate(-0.78, 1.45, 0.25);
  const shardRight = new THREE.ConeGeometry(0.52, 2.8, 6);
  shardRight.rotateZ(-0.42);
  shardRight.rotateY(0.6);
  shardRight.translate(0.74, 1.32, -0.2);
  const shardBase = new THREE.CylinderGeometry(1.25, 1.55, 0.65, 7);
  shardBase.translate(0, 0.3, 0);

  const crystalGeo = trackGeo(
    mergeGeometries([shardMain, shardLeft, shardRight, shardBase]) ?? shardMain,
  );
  shardMain.dispose();
  shardLeft.dispose();
  shardRight.dispose();
  shardBase.dispose();

  const crystalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      emissive: '#1e293b',
      emissiveIntensity: 0.32,
      roughness: 0.16,
      metalness: 0.28,
      clearcoat: 1.0,
    }),
  );

  const planetCrystalCount = planet.crystalCount;
  const crystalMesh = new THREE.InstancedMesh(crystalGeo, crystalMat, planetCrystalCount);
  crystalMesh.frustumCulled = false;

  const cBaseCrystal = new THREE.Color(planet.biome.crystalColor);
  const cCopperOre = new THREE.Color('#ea580c');
  const cGoldOre = new THREE.Color('#facc15');
  const cUraniumOre = new THREE.Color('#84cc16');

  let cIdx = 0;
  let cGuard = 0;
  while (cIdx < planetCrystalCount && cGuard < planetCrystalCount * 7) {
    cGuard++;
    const angle = rng() * Math.PI * 2;
    // Ensure a generous cluster near spawn vista, and distribute remaining crystals across continents
    const dist =
      cIdx < 12
        ? 36 + rng() * 135
        : 130 + Math.sqrt(rng()) * (PLANET_SURFACE_RADIUS - 190);
    const cx = Math.cos(angle) * dist;
    const cz = Math.sin(angle) * dist;
    const cy = sampleGridTerrainHeight(terrainGrid, cx, cz);
    if (cy < samplePlanetSurfaceWaterY(planet, cx, cz) + 0.3) continue;

    // Distribute biome crystals alongside Copper, Gold, and Uranium veins
    const oreRoll = rng();
    let oreType: ResourceId = 'quantum';
    let veinColor = cBaseCrystal;
    if (oreRoll < 0.26) {
      oreType = 'copper';
      veinColor = cCopperOre;
    } else if (oreRoll < 0.44) {
      oreType = 'gold';
      veinColor = cGoldOre;
    } else if (oreRoll < 0.58) {
      oreType = 'uranium';
      veinColor = cUraniumOre;
    }

    const sc = 0.85 + rng() * 0.75;
    const rotX = (rng() - 0.5) * 0.24;
    const rotY = rng() * Math.PI * 2;
    const rotZ = (rng() - 0.5) * 0.24;
    const spawnPosY = cy - 0.15;
    dummy.position.set(cx, spawnPosY, cz);
    dummy.rotation.set(rotX, rotY, rotZ);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    crystalMesh.setMatrixAt(cIdx, dummy.matrix);
    crystalMesh.setColorAt(cIdx, veinColor);

    crystals.push({
      id: cIdx,
      x: cx,
      y: cy + 1.8 * sc,
      z: cz,
      spawnPosY,
      rotX,
      rotY,
      rotZ,
      scaleX: sc,
      scaleY: sc,
      scaleZ: sc,
      radius: 3.4 * sc,
      hp: 100,
      maxHp: 100,
      harvested: false,
      respawnTimer: 0,
      scanned: false,
      isSpaceAsteroid: false,
      nodeKind: 'crystal',
      oreType,
      instanceIndex: cIdx,
    });
    cIdx++;
  }
  crystalMesh.count = cIdx;
  crystalMesh.instanceMatrix.needsUpdate = true;
  if (crystalMesh.instanceColor) crystalMesh.instanceColor.needsUpdate = true;
  root.add(crystalMesh);

  // Orbital Asteroids (Upper stratosphere y = 148 - 228)
  const asteroidCount = 64;
  const asteroidGeo = trackGeo(new THREE.DodecahedronGeometry(3.6, 0));
  const asteroidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.88,
      metalness: 0.25,
      bumpMap: terrainBumpMap,
      bumpScale: 0.4,
    }),
  );
  const asteroidMesh = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
  asteroidMesh.frustumCulled = false;

  for (let i = 0; i < asteroidCount; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 75 + Math.sqrt(rng()) * (PLANET_SURFACE_RADIUS - 200);
    const ax = Math.cos(angle) * dist;
    const az = Math.sin(angle) * dist;
    const ay = 148 + rng() * (PLANET_ORBITAL_CEILING - 160);
    const sc = 0.75 + rng() * 1.1;

    const rotX = rng() * Math.PI;
    const rotY = rng() * Math.PI;
    const rotZ = rng() * Math.PI;
    const scaleX = sc;
    const scaleY = sc * 0.82;
    const scaleZ = sc * 1.1;

    dummy.position.set(ax, ay, az);
    dummy.rotation.set(rotX, rotY, rotZ);
    dummy.scale.set(scaleX, scaleY, scaleZ);
    dummy.updateMatrix();
    asteroidMesh.setMatrixAt(i, dummy.matrix);

    crystals.push({
      id: 1000 + i,
      x: ax,
      y: ay,
      z: az,
      spawnPosY: ay,
      rotX,
      rotY,
      rotZ,
      scaleX,
      scaleY,
      scaleZ,
      radius: 4.5 * sc,
      hp: 120,
      maxHp: 120,
      harvested: false,
      respawnTimer: 0,
      scanned: false,
      isSpaceAsteroid: true,
      nodeKind: 'asteroid',
      oreType: 'tritium',
      instanceIndex: i,
    });
  }
  asteroidMesh.instanceMatrix.needsUpdate = true;
  root.add(asteroidMesh);

  // 8. ATLAS MONOLITH LANDMARKS (Stepped ceremonial dais, glowing rune pillars, orbital halo & floating core)
  const monoliths: WorldMonolith[] = [];
  const plinthGeo = trackGeo(new THREE.CylinderGeometry(4.8, 6.2, 1.1, 6));
  const upperDaisGeo = trackGeo(new THREE.CylinderGeometry(3.4, 4.1, 0.8, 6));
  const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.95, 1.45, 15.2, 4));
  const runeStripGeo = trackGeo(new THREE.BoxGeometry(0.24, 11.4, 1.55));
  const coreGeo = trackGeo(new THREE.OctahedronGeometry(1.75, 0));
  const haloGeo = trackGeo(new THREE.TorusGeometry(2.75, 0.14, 8, 28));

  const monolithMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.28,
      metalness: 0.78,
    }),
  );
  const coreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: planet.biome.crystalColor,
      emissive: planet.biome.crystalColor,
      emissiveIntensity: 1.4,
      roughness: 0.12,
      metalness: 0.4,
    }),
  );

  // Place Monolith 0 directly in the initial spawn forward vista so the horizon always has a focal landmark!
  for (let i = 0; i < planet.monolithCount; i++) {
    const angle = i === 0 ? -Math.PI * 0.48 : (i / planet.monolithCount) * Math.PI * 2 + rng() * 0.45;
    const dist = i === 0 ? 92 : 190 + rng() * (PLANET_SURFACE_RADIUS - 320);
    const mx = Math.cos(angle) * dist;
    const mz = Math.sin(angle) * dist;
    const my = Math.max(
      samplePlanetSurfaceWaterY(planet, mx, mz) + 0.5,
      sampleGridTerrainHeight(terrainGrid, mx, mz),
    );

    const mGroup = new THREE.Group();
    mGroup.position.set(mx, my - 0.2, mz);

    const plinth = new THREE.Mesh(plinthGeo, monolithMat);
    plinth.position.y = 0.55;
    plinth.receiveShadow = true;
    mGroup.add(plinth);

    const upperDais = new THREE.Mesh(upperDaisGeo, monolithMat);
    upperDais.position.y = 1.45;
    mGroup.add(upperDais);

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, monolithMat);
      pillar.position.set(side * 2.35, 8.5, 0);
      pillar.rotation.y = Math.PI / 4;
      pillar.rotation.z = side * 0.06;
      pillar.castShadow = !isSoftwareGl;
      mGroup.add(pillar);

      const runeStrip = new THREE.Mesh(runeStripGeo, coreMat);
      runeStrip.position.set(side * 2.1, 8.2, 0);
      runeStrip.rotation.z = side * 0.06;
      mGroup.add(runeStrip);
    }

    const halo = new THREE.Mesh(haloGeo, monolithMat);
    halo.position.set(0, 9.6, 0);
    halo.rotation.x = Math.PI * 0.35;
    mGroup.add(halo);

    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.set(0, 9.6, 0);
    mGroup.add(coreMesh);

    root.add(mGroup);
    monoliths.push({
      id: i,
      x: mx,
      y: my + 9.6,
      z: mz,
      name: MONOLITH_NAMES[(planet.seed + i) % MONOLITH_NAMES.length],
      scanned: false,
      group: mGroup,
      coreMesh,
    });
  }

  // 9. SENTINEL PATROL DRONES (Composite 6-part armored interceptor drones!)
  const sentinels: WorldSentinel[] = [];
  const sentinelCount =
    planet.sentinelLevel === 'High' ? 9 : planet.sentinelLevel === 'Moderate' ? 6 : 4;

  const sBodyGeo = trackGeo(new THREE.OctahedronGeometry(1.25, 1));
  const sShellGeo = trackGeo(new THREE.CapsuleGeometry(0.45, 1.35, 4, 8));
  sShellGeo.rotateX(Math.PI / 2);
  const sNacelleGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 1.65, 8));
  sNacelleGeo.rotateX(Math.PI / 2);
  const sGyroGeo = trackGeo(new THREE.TorusGeometry(1.68, 0.08, 8, 24));
  const sBezelGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.64, 0.35, 12));
  sBezelGeo.rotateX(Math.PI / 2);
  const sEyeGeo = trackGeo(new THREE.SphereGeometry(0.44, 12, 10));
  const sRingGeo = trackGeo(new THREE.RingGeometry(1.85, 2.2, 24));

  const sBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.34,
      metalness: 0.82,
    }),
  );
  const sArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.4,
      metalness: 0.55,
    }),
  );

  for (let i = 0; i < sentinelCount; i++) {
    const angle = (i / sentinelCount) * Math.PI * 2 + 0.7;
    const dist = i < 2 ? 95 + i * 75 : 220 + rng() * (PLANET_SURFACE_RADIUS - 380);
    const hx = Math.cos(angle) * dist;
    const hz = Math.sin(angle) * dist;
    const hy = Math.max(
      samplePlanetSurfaceWaterY(planet, hx, hz) + 14,
      sampleGridTerrainHeight(terrainGrid, hx, hz) + 16,
    );

    const sGroup = new THREE.Group();
    sGroup.position.set(hx, hy, hz);

    const sBody = new THREE.Mesh(sBodyGeo, sBodyMat);
    sGroup.add(sBody);

    const topPlate = new THREE.Mesh(sShellGeo, sArmorMat);
    topPlate.position.set(0, 0.82, -0.1);
    sGroup.add(topPlate);

    for (const side of [-1, 1]) {
      const nacelle = new THREE.Mesh(sNacelleGeo, sArmorMat);
      nacelle.position.set(side * 1.48, -0.12, -0.1);
      sGroup.add(nacelle);
    }

    const gyro = new THREE.Mesh(sGyroGeo, sBodyMat);
    gyro.rotation.x = Math.PI / 2;
    sGroup.add(gyro);

    const bezel = new THREE.Mesh(sBezelGeo, sBodyMat);
    bezel.position.set(0, 0, 1.0);
    sGroup.add(bezel);

    const eyeMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
      }),
    );
    const eyeMesh = new THREE.Mesh(sEyeGeo, eyeMat);
    eyeMesh.position.set(0, 0, 1.08);
    sGroup.add(eyeMesh);

    const telegraphMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      }),
    );
    const telegraphRing = new THREE.Mesh(sRingGeo, telegraphMat);
    telegraphRing.position.set(0, 0, 1.25);
    sGroup.add(telegraphRing);

    root.add(sGroup);
    sentinels.push({
      id: i,
      x: hx,
      y: hy,
      z: hz,
      homeX: hx,
      homeZ: hz,
      orbitAngle: rng() * Math.PI * 2,
      orbitSpeed: 0.35 + rng() * 0.25,
      orbitRadius: 24 + rng() * 14,
      state: 'patrol',
      stateTimer: 0,
      hitFlashTimer: 0,
      hp: 100,
      group: sGroup,
      eyeMesh,
      telegraphRing,
    });
  }

  // 9B. RICH PROCEDURAL PLANETARY FEATURES (Archways, Crystal Spires, Geysers, Wrecks, Floating Obelisks, Mega-Flora, Stone Henges)
  const features: WorldPlanetaryFeature[] = [];
  let nextFeatureId = 1;

  const featureStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(planet.biome.groundHigh).lerp(new THREE.Color('#334155'), 0.45),
      roughness: 0.85,
      metalness: 0.14,
      bumpMap: terrainBumpMap,
      bumpScale: 0.35,
    }),
  );
  const featureCrystalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: planet.biome.crystalColor,
      emissive: planet.biome.crystalColor,
      emissiveIntensity: 0.48,
      roughness: 0.15,
      metalness: 0.35,
      clearcoat: 1.0,
    }),
  );
  const featureWreckMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.55,
      metalness: 0.72,
    }),
  );
  const featureWreckAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#ea580c',
      emissiveIntensity: 0.45,
      roughness: 0.38,
      metalness: 0.55,
    }),
  );
  const featureGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: planet.biome.floraAccent,
      emissive: planet.biome.floraAccent,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );

  // Shared geometries for features
  const archSpanGeo = trackGeo(new THREE.TorusGeometry(8.5, 1.45, 7, 18, Math.PI));
  const archPillarGeo = trackGeo(new THREE.CylinderGeometry(1.35, 2.0, 6.2, 7));
  const spireShardGeo = trackGeo(new THREE.ConeGeometry(2.1, 14.5, 6));
  const spireSubGeo = trackGeo(new THREE.ConeGeometry(1.2, 8.8, 6));
  const geyserRimGeo = trackGeo(new THREE.CylinderGeometry(2.4, 3.8, 1.8, 10, 1, false));
  const geyserVentGeo = trackGeo(new THREE.CylinderGeometry(1.35, 1.65, 0.5, 10));
  const wreckHullGeo = trackGeo(new THREE.ConeGeometry(2.8, 13.5, 6));
  wreckHullGeo.rotateX(Math.PI / 2);
  const wreckWingGeo = trackGeo(new THREE.BoxGeometry(9.6, 0.38, 3.2));
  const obeliskBaseGeo = trackGeo(new THREE.CylinderGeometry(2.6, 3.5, 1.4, 6));
  const obeliskFloatGeo = trackGeo(new THREE.OctahedronGeometry(2.4, 0));
  obeliskFloatGeo.scale(0.85, 2.1, 0.85);
  const obeliskRingGeo = trackGeo(new THREE.TorusGeometry(3.4, 0.22, 6, 20));
  const megaTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.95, 1.8, 13.5, 8));
  const megaCapGeo = trackGeo(new THREE.SphereGeometry(5.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48));
  const hengeSlabGeo = trackGeo(new THREE.BoxGeometry(1.6, 6.8, 1.2));
  const hengeCapGeo = trackGeo(new THREE.BoxGeometry(4.8, 0.95, 1.5));

  const placedFeatureCoords: Array<{ x: number; z: number }> = [];
  const placeFeatureSpot = (
    minDist: number,
    maxDist: number,
    fixedAngle?: number,
    allowNearWater = false,
  ) => {
    for (let tries = 0; tries < 28; tries++) {
      const a = fixedAngle !== undefined && tries === 0 ? fixedAngle : rng() * Math.PI * 2;
      const d = tries === 0 && fixedAngle !== undefined ? minDist : minDist + rng() * (maxDist - minDist);
      const fx = Math.cos(a) * d;
      const fz = Math.sin(a) * d;
      if (citySet.cities.some((c) => Math.hypot(fx - c.x, fz - c.z) < 44)) continue;
      if (placedFeatureCoords.some((p) => Math.hypot(fx - p.x, fz - p.z) < 34)) continue;
      const fy = sampleGridTerrainHeight(terrainGrid, fx, fz);
      const fw = samplePlanetSurfaceWaterY(planet, fx, fz);
      if (!allowNearWater && fy < fw + 0.6) continue;
      placedFeatureCoords.push({ x: fx, z: fz });
      return { x: fx, y: fy, z: fz, yaw: rng() * Math.PI * 2 };
    }
    return null;
  };

  // 1) 5 Natural Stone Archways (Landmark #0 sits right in the forward spawn vista!)
  for (let i = 0; i < 5; i++) {
    const spot = placeFeatureSpot(
      i === 0 ? 86 : 185,
      i === 0 ? 78 : PLANET_SURFACE_RADIUS - 190,
      i === 0 ? -Math.PI * 0.34 : undefined,
    );
    if (!spot) continue;
    const archGroup = new THREE.Group();
    archGroup.position.set(spot.x, spot.y - 0.6, spot.z);
    archGroup.rotation.y = spot.yaw;

    const span = new THREE.Mesh(archSpanGeo, featureStoneMat);
    span.position.y = 5.4;
    span.castShadow = !isSoftwareGl;
    archGroup.add(span);

    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(archPillarGeo, featureStoneMat);
      col.position.set(side * 8.4, 3.0, 0);
      archGroup.add(col);
      // Place colliders only on the two side pillars so player & ship can pass right under the archway!
      const cosY = Math.cos(spot.yaw);
      const sinY = Math.sin(spot.yaw);
      const px = spot.x + side * 8.4 * cosY;
      const pz = spot.z - side * 8.4 * sinY;
      floraColliders.push({ x: px, y: spot.y, z: pz, radius: 1.8, height: 14.2 });
    }
    root.add(archGroup);
    features.push({
      id: nextFeatureId++,
      kind: 'archway',
      name: 'Stone Sky-Archway',
      x: spot.x,
      y: spot.y + 7.5,
      z: spot.z,
      baseY: spot.y,
      radius: 10.5,
      height: 15,
      scanned: false,
    });
  }

  // 2) 8 Colossal Crystal Spires
  for (let i = 0; i < 8; i++) {
    const spot = placeFeatureSpot(
      i === 0 ? 128 : 165,
      i === 0 ? 130 : PLANET_SURFACE_RADIUS - 160,
      i === 0 ? -Math.PI * 0.62 : undefined,
    );
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.5, spot.z);
    g.rotation.y = spot.yaw;
    const main = new THREE.Mesh(spireShardGeo, featureCrystalMat);
    main.position.y = 7.0;
    main.rotation.z = 0.08;
    const subA = new THREE.Mesh(spireSubGeo, featureCrystalMat);
    subA.position.set(-2.2, 4.1, 0.8);
    subA.rotation.z = 0.36;
    const subB = new THREE.Mesh(spireSubGeo, featureCrystalMat);
    subB.position.set(2.0, 3.8, -0.9);
    subB.rotation.z = -0.32;
    g.add(main, subA, subB);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 2.8, height: 14.5 });
    features.push({
      id: nextFeatureId++,
      kind: 'crystal_spire',
      name: 'Colossal Crystal Spire',
      x: spot.x,
      y: spot.y + 6.5,
      z: spot.z,
      baseY: spot.y,
      radius: 3.8,
      height: 14.5,
      scanned: false,
    });
  }

  // 3) 6 Geothermal / Volcanic Geyser Vents
  for (let i = 0; i < 6; i++) {
    const spot = placeFeatureSpot(
      i === 0 ? 94 : 135,
      i === 0 ? 92 : PLANET_SURFACE_RADIUS - 160,
      i === 0 ? -Math.PI * 0.56 : undefined,
      true,
    );
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.25, spot.z);
    const rimMesh = new THREE.Mesh(geyserRimGeo, featureStoneMat);
    rimMesh.position.y = 0.9;
    const ventMesh = new THREE.Mesh(geyserVentGeo, featureGlowMat);
    ventMesh.position.y = 1.68;
    g.add(rimMesh, ventMesh);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 2.6, height: 2.2 });
    features.push({
      id: nextFeatureId++,
      kind: 'geyser',
      name: 'Thermal Geyser Vent',
      x: spot.x,
      y: spot.y + 2.0,
      z: spot.z,
      baseY: spot.y,
      radius: 3.4,
      height: 3.0,
      scanned: false,
      isGeyser: true,
      geyserTimer: rng() * 2.5,
    });
  }

  // 4) 4 Crashed Alien Freighter / Ship Wrecks
  for (let i = 0; i < 4; i++) {
    const spot = placeFeatureSpot(
      i === 0 ? 128 : 210,
      i === 0 ? 120 : PLANET_SURFACE_RADIUS - 180,
      i === 0 ? -Math.PI * 0.42 : undefined,
    );
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y + 1.1, spot.z);
    g.rotation.set(0.28, spot.yaw, 0.34);
    const hull = new THREE.Mesh(wreckHullGeo, featureWreckMat);
    const wing = new THREE.Mesh(wreckWingGeo, featureWreckMat);
    wing.position.set(0, -0.3, -1.8);
    wing.rotation.z = -0.18;
    const beaconPod = new THREE.Mesh(geyserVentGeo, featureWreckAccentMat);
    beaconPod.position.set(0, 1.6, 1.4);
    g.add(hull, wing, beaconPod);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 4.5, height: 5.5 });
    features.push({
      id: nextFeatureId++,
      kind: 'wreck',
      name: 'Crashed Starship Wreck',
      x: spot.x,
      y: spot.y + 2.4,
      z: spot.z,
      baseY: spot.y,
      radius: 5.5,
      height: 6,
      scanned: false,
    });
  }

  // 5) 5 Floating Ancient Obelisks
  for (let i = 0; i < 5; i++) {
    const spot = placeFeatureSpot(165, PLANET_SURFACE_RADIUS - 170);
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.1, spot.z);
    const dais = new THREE.Mesh(obeliskBaseGeo, featureStoneMat);
    dais.position.y = 0.7;
    g.add(dais);

    const floatPivot = new THREE.Group();
    floatPivot.position.y = 7.5;
    const shard = new THREE.Mesh(obeliskFloatGeo, featureCrystalMat);
    const halo = new THREE.Mesh(obeliskRingGeo, featureGlowMat);
    halo.rotation.x = Math.PI * 0.35;
    floatPivot.add(shard, halo);
    g.add(floatPivot);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 3.1, height: 11.5 });
    features.push({
      id: nextFeatureId++,
      kind: 'floating_obelisk',
      name: 'Floating Harmonic Obelisk',
      x: spot.x,
      y: spot.y + 7.5,
      z: spot.z,
      baseY: spot.y + 7.5,
      radius: 3.8,
      height: 12,
      scanned: false,
      animPart: floatPivot,
    });
  }

  // 6) 8 Giant Elder Mega-Flora Mushrooms/Canopies
  for (let i = 0; i < 8; i++) {
    const spot = placeFeatureSpot(125, PLANET_SURFACE_RADIUS - 140);
    if (!spot) continue;
    const sc = 0.9 + rng() * 0.5;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.2, spot.z);
    g.scale.setScalar(sc);
    const trunk = new THREE.Mesh(megaTrunkGeo, featureStoneMat);
    trunk.position.y = 6.7;
    const cap = new THREE.Mesh(megaCapGeo, featureGlowMat);
    cap.position.y = 12.6;
    g.add(trunk, cap);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 1.9 * sc, height: 15.5 * sc });
    features.push({
      id: nextFeatureId++,
      kind: 'mega_flora',
      name: 'Elder Bioluminescent Canopy',
      x: spot.x,
      y: spot.y + 10.5 * sc,
      z: spot.z,
      baseY: spot.y,
      radius: 3.2 * sc,
      height: 15.5 * sc,
      scanned: false,
    });
  }

  // 7) 4 Ancient Stone Henge Rings
  for (let i = 0; i < 4; i++) {
    const spot = placeFeatureSpot(190, PLANET_SURFACE_RADIUS - 200);
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.2, spot.z);
    const pillars = 6;
    const ringR = 8.2;
    for (let k = 0; k < pillars; k++) {
      const ang = (k / pillars) * Math.PI * 2;
      const sx = Math.cos(ang) * ringR;
      const sz = Math.sin(ang) * ringR;
      const slab = new THREE.Mesh(hengeSlabGeo, featureStoneMat);
      slab.position.set(sx, 3.4, sz);
      slab.rotation.y = -ang + Math.PI / 2;
      g.add(slab);
      if (k % 2 === 0) {
        const cap = new THREE.Mesh(hengeCapGeo, featureStoneMat);
        cap.position.set(sx, 7.1, sz);
        cap.rotation.y = -ang + Math.PI / 2;
        g.add(cap);
      }
      floraColliders.push({ x: spot.x + sx, y: spot.y, z: spot.z + sz, radius: 1.4, height: 7.8 });
    }
    const altar = new THREE.Mesh(obeliskFloatGeo, featureGlowMat);
    altar.position.y = 2.6;
    altar.scale.setScalar(0.55);
    g.add(altar);
    root.add(g);
    features.push({
      id: nextFeatureId++,
      kind: 'stone_henge',
      name: 'Ancient Stone Circle',
      x: spot.x,
      y: spot.y + 3.5,
      z: spot.z,
      baseY: spot.y,
      radius: 9.0,
      height: 7.8,
      scanned: false,
      animPart: altar,
    });
  }

  // 8) 4 Sunken Step Ziggurats (Ancient Pyramids)
  const zigBaseGeo = trackGeo(new THREE.BoxGeometry(13.0, 2.2, 13.0));
  const zigMidGeo = trackGeo(new THREE.BoxGeometry(9.2, 2.1, 9.2));
  const zigTopGeo = trackGeo(new THREE.BoxGeometry(5.6, 2.0, 5.6));
  const zigCapGeo = trackGeo(new THREE.OctahedronGeometry(1.35, 0));
  for (let i = 0; i < 3; i++) {
    const spot = placeFeatureSpot(
      i === 0 ? 142 : 200,
      i === 0 ? 160 : PLANET_SURFACE_RADIUS - 190,
      i === 0 ? -Math.PI * 0.48 : undefined,
    );
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.4, spot.z);
    g.rotation.y = spot.yaw;

    const b1 = new THREE.Mesh(zigBaseGeo, featureStoneMat);
    b1.position.y = 1.1;
    const b2 = new THREE.Mesh(zigMidGeo, featureStoneMat);
    b2.position.y = 3.2;
    const b3 = new THREE.Mesh(zigTopGeo, featureStoneMat);
    b3.position.y = 5.1;
    const cap = new THREE.Mesh(zigCapGeo, featureGlowMat);
    cap.position.y = 7.4;
    g.add(b1, b2, b3, cap);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 6.5, height: 8.5 });
    features.push({
      id: nextFeatureId++,
      kind: 'ancient_pyramid',
      name: 'Sunken Step Ziggurat',
      x: spot.x,
      y: spot.y + 5.5,
      z: spot.z,
      baseY: spot.y + 7.0,
      radius: 7.5,
      height: 9.0,
      scanned: false,
      animPart: cap,
    });
  }

  // 9) 5 Orbital Resonance Gates (Twin Pylons + Spinning Energy Ring)
  const resRingOuterGeo = trackGeo(new THREE.TorusGeometry(5.2, 0.55, 8, 28));
  const resRingInnerGeo = trackGeo(new THREE.TorusGeometry(4.15, 0.2, 8, 28));
  const resPylonGeo = trackGeo(new THREE.BoxGeometry(1.4, 8.6, 1.4));
  for (let i = 0; i < 4; i++) {
    const spot = placeFeatureSpot(155, PLANET_SURFACE_RADIUS - 180);
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.3, spot.z);
    g.rotation.y = spot.yaw;

    const outer = new THREE.Mesh(resRingOuterGeo, featureStoneMat);
    outer.position.y = 6.5;
    g.add(outer);

    const inner = new THREE.Mesh(resRingInnerGeo, featureGlowMat);
    inner.position.y = 6.5;
    g.add(inner);

    const cosY = Math.cos(spot.yaw);
    const sinY = Math.sin(spot.yaw);
    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(resPylonGeo, featureWreckMat);
      pylon.position.set(side * 5.2, 4.3, 0);
      g.add(pylon);
      floraColliders.push({
        x: spot.x + side * 5.2 * cosY,
        y: spot.y,
        z: spot.z - side * 5.2 * sinY,
        radius: 1.5,
        height: 11.5,
      });
    }
    root.add(g);
    features.push({
      id: nextFeatureId++,
      kind: 'resonant_ring',
      name: 'Orbital Resonance Gate',
      x: spot.x,
      y: spot.y + 6.5,
      z: spot.z,
      baseY: spot.y + 6.5,
      radius: 6.2,
      height: 12.0,
      scanned: false,
      animPart: inner,
    });
  }

  // 10) 6 Meteor Impact Craters (Grants rare ores on first Pulse Scan!)
  const craterRimGeo = trackGeo(new THREE.TorusGeometry(5.8, 1.35, 8, 22));
  craterRimGeo.rotateX(Math.PI / 2);
  const craterFloorGeo = trackGeo(new THREE.CylinderGeometry(4.8, 5.2, 0.45, 16));
  const craterCoreGeo = trackGeo(new THREE.OctahedronGeometry(1.75, 0));
  for (let i = 0; i < 4; i++) {
    const spot = placeFeatureSpot(
      i === 0 ? 108 : 150,
      i === 0 ? 126 : PLANET_SURFACE_RADIUS - 170,
      i === 0 ? -Math.PI * 0.25 : undefined,
    );
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.15, spot.z);
    const rim = new THREE.Mesh(craterRimGeo, featureStoneMat);
    rim.position.y = 0.7;
    const floor = new THREE.Mesh(craterFloorGeo, featureWreckMat);
    floor.position.y = 0.22;
    const core = new THREE.Mesh(craterCoreGeo, featureCrystalMat);
    core.position.y = 2.1;
    g.add(rim, floor, core);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 2.3, height: 3.6 });
    features.push({
      id: nextFeatureId++,
      kind: 'meteor_crater',
      name: 'Meteor Impact Crater',
      x: spot.x,
      y: spot.y + 2.1,
      z: spot.z,
      baseY: spot.y + 2.1,
      radius: 6.0,
      height: 4.5,
      scanned: false,
      animPart: core,
    });
  }

  // 11) 8 Giant Crystal Blossoms
  const blossomTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.65, 1.35, 10.5, 6));
  const blossomPetalGeo = trackGeo(new THREE.ConeGeometry(1.15, 4.4, 5));
  const blossomStamenGeo = trackGeo(new THREE.OctahedronGeometry(1.0, 0));
  for (let i = 0; i < 5; i++) {
    const spot = placeFeatureSpot(115, PLANET_SURFACE_RADIUS - 150);
    if (!spot) continue;
    const g = new THREE.Group();
    g.position.set(spot.x, spot.y - 0.2, spot.z);
    const trunk = new THREE.Mesh(blossomTrunkGeo, featureStoneMat);
    trunk.position.y = 5.2;
    g.add(trunk);

    const crownGroup = new THREE.Group();
    crownGroup.position.y = 10.6;
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(blossomPetalGeo, featureCrystalMat);
      petal.position.set(Math.cos(ang) * 2.1, 0.5, Math.sin(ang) * 2.1);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = -ang;
      petal.rotation.z = -Math.PI * 0.34;
      crownGroup.add(petal);
    }
    const stamen = new THREE.Mesh(blossomStamenGeo, featureGlowMat);
    stamen.position.y = 1.2;
    crownGroup.add(stamen);
    g.add(crownGroup);
    root.add(g);
    floraColliders.push({ x: spot.x, y: spot.y, z: spot.z, radius: 1.9, height: 13.5 });
    features.push({
      id: nextFeatureId++,
      kind: 'crystalline_tree',
      name: 'Giant Crystal Blossom',
      x: spot.x,
      y: spot.y + 10.2,
      z: spot.z,
      baseY: spot.y + 10.6,
      radius: 3.4,
      height: 13.5,
      scanned: false,
      animPart: crownGroup,
    });
  }

  // 10. PROCEDURAL PLANETARY FAUNA (Harmless grazers/gliders & Aggressive predators)
  const faunaSet = buildProceduralPlanetFauna(planet, root, isSoftwareGl, terrainGrid);

  return {
    root,
    skyUniforms,
    starField,
    crystals,
    crystalMesh,
    rockMesh: rockInst,
    asteroidMesh,
    trees,
    treeTrunkMesh: trunkInst,
    treeGillMesh: gillInst,
    treeCanopyMesh: canopyInst,
    palmMesh: palmInst,
    floraColliders,
    monoliths,
    features,
    sentinels,
    creatures: faunaSet.creatures,
    alienCities: citySet.cities,
    alienCitizens: citySet.citizens,
    skyPlanetGroup,
    oceanMesh,
    terrainGrid,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      faunaSet.dispose();
      citySet.dispose();
    },
  };
}
