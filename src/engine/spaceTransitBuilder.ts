import * as THREE from 'three';
import { PlanetSpec } from '../game/galaxy';
import { mulberry32 } from '../game/prng';

export interface SpaceAsteroidNode {
  index: number;
  x: number;
  y: number;
  z: number;
  rotSpeedX: number;
  rotSpeedY: number;
  scale: number;
  hp: number;
  harvested: boolean;
}

export interface SpaceTransitScene {
  root: THREE.Group;
  destinationGroup: THREE.Group;
  destinationPos: THREE.Vector3;
  cloudLayer: THREE.Mesh;
  moons: Array<{ pivot: THREE.Group; speed: number }>;
  asteroids: SpaceAsteroidNode[];
  asteroidMesh: THREE.InstancedMesh;
  update: (
    dt: number,
    elapsed: number,
    shipPos: THREE.Vector3,
    shipForward: THREE.Vector3,
    speedNorm: number,
    isBoosting: boolean,
  ) => void;
  dispose: () => void;
}

const STREAK_COUNT = 220;
const _dummy = new THREE.Object3D();
const _vec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

function createPlanetSurfaceTexture(
  planet: PlanetSpec,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(planet.seed + 303);

  ctx.fillStyle = planet.biome.oceanColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Procedural continents / biome bands
  for (let i = 0; i < 42; i++) {
    const cx = rng() * canvas.width;
    const cy = 14 + rng() * (canvas.height - 28);
    const rx = 14 + rng() * 34;
    const ry = 8 + rng() * 20;
    ctx.fillStyle = i % 3 === 0 ? planet.biome.groundHigh : planet.biome.groundMid;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle polar ice / mineral caps
  const gradTop = ctx.createLinearGradient(0, 0, 0, 26);
  gradTop.addColorStop(0, planet.biome.groundHigh);
  gradTop.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradTop;
  ctx.fillRect(0, 0, canvas.width, 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildSpaceTransitScene(
  targetPlanet: PlanetSpec,
  startDist: number,
  maxAniso: number,
  isSoftwareGl: boolean,
): SpaceTransitScene {
  const root = new THREE.Group();
  const rng = mulberry32(targetPlanet.seed + 911);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. DEEP SPACE STARFIELD SHELL (Centered around ship each frame)
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  const starCols = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = 680 + rng() * 140;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = rng();
    if (tint > 0.72) _color.set('#93c5fd');
    else if (tint > 0.45) _color.set('#fef08a');
    else if (tint > 0.2) _color.set('#e2e8f0');
    else _color.set('#f9a8d4');
    starCols[i * 3] = _color.r;
    starCols[i * 3 + 1] = _color.g;
    starCols[i * 3 + 2] = _color.b;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  const starField = new THREE.Points(
    starGeo,
    trackMat(
      new THREE.PointsMaterial({
        size: 2.8,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        sizeAttenuation: false,
        depthWrite: false,
      }),
    ),
  );
  root.add(starField);

  // Distant Solar Star off to upper-left for dramatic rim lighting
  const starBeaconGroup = new THREE.Group();
  starBeaconGroup.position.set(-280, 140, -520);
  const sunCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(24, 18, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: targetPlanet.biome.sunColor })),
  );
  const sunHalo = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(42, 18, 14)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: targetPlanet.biome.skyHorizon,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    ),
  );
  starBeaconGroup.add(sunCore, sunHalo);
  root.add(starBeaconGroup);

  // 2. COMPOSITE DESTINATION PLANET AHEAD OF SHIP (-Z)
  const destinationPos = new THREE.Vector3(0, 6, -startDist);
  const destinationGroup = new THREE.Group();
  destinationGroup.position.copy(destinationPos);

  const surfaceTex = createPlanetSurfaceTexture(targetPlanet, maxAniso);
  textures.push(surfaceTex);

  const planetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: surfaceTex,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  const planetRadius = 32;
  const planetMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(planetRadius, 36, 26)),
    planetMat,
  );
  destinationGroup.add(planetMesh);

  // Translucent swirling atmosphere cloud layer
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: targetPlanet.biome.skyHorizon,
      emissive: targetPlanet.biome.skyHorizon,
      emissiveIntensity: 0.2,
      roughness: 0.45,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  const cloudLayer = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(planetRadius * 1.03, 28, 20)),
    cloudMat,
  );
  destinationGroup.add(cloudLayer);

  // Outer atmospheric rim halo
  const atmoRim = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(planetRadius * 1.11, 28, 20)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: targetPlanet.biome.skyHorizon,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    ),
  );
  destinationGroup.add(atmoRim);

  // Planetary Rings
  if (targetPlanet.hasRings) {
    const innerRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(planetRadius * 1.38, planetRadius * 1.85, 56)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: targetPlanet.ringColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        }),
      ),
    );
    innerRing.rotation.x = Math.PI * 0.41;
    innerRing.rotation.y = 0.22;
    destinationGroup.add(innerRing);

    const outerRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(planetRadius * 1.94, planetRadius * 2.28, 56)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: targetPlanet.biome.floraAccent,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        }),
      ),
    );
    outerRing.rotation.copy(innerRing.rotation);
    destinationGroup.add(outerRing);
  }

  // Orbiting Moons
  const moons: Array<{ pivot: THREE.Group; speed: number }> = [];
  for (let m = 0; m < targetPlanet.moonCount; m++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = m * 2.1;
    pivot.rotation.z = (m - 1) * 0.22;
    const moonMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(3.8 + m * 1.1, 16, 12)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: m % 2 === 0 ? '#cbd5e1' : targetPlanet.biome.groundHigh,
          roughness: 0.88,
          metalness: 0.1,
        }),
      ),
    );
    moonMesh.position.set(planetRadius * (1.85 + m * 0.55), 0, 0);
    pivot.add(moonMesh);
    destinationGroup.add(pivot);
    moons.push({ pivot, speed: 0.22 + m * 0.14 });
  }

  root.add(destinationGroup);

  // 3. PARALLAX HYPERSPACE STAR-STREAKS (InstancedMesh flying past ship)
  const streakGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1, 5));
  const streakMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }),
  );
  const streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, STREAK_COUNT);
  streakMesh.frustumCulled = false;

  const streaks: Array<{
    x: number;
    y: number;
    z: number;
    speedMul: number;
    baseColor: string;
  }> = [];

  for (let i = 0; i < STREAK_COUNT; i++) {
    const angle = rng() * Math.PI * 2;
    const rad = 8 + rng() * 68;
    const sx = Math.cos(angle) * rad;
    const sy = Math.sin(angle) * rad;
    const sz = (rng() - 0.5) * 190;
    const baseColor =
      i % 5 === 0
        ? targetPlanet.biome.crystalColor
        : i % 3 === 0
          ? '#38bdf8'
          : '#f8fafc';
    streaks.push({
      x: sx,
      y: sy,
      z: sz,
      speedMul: 0.75 + rng() * 0.85,
      baseColor,
    });
    _color.set(baseColor);
    streakMesh.setColorAt(i, _color);
  }
  if (streakMesh.instanceColor) streakMesh.instanceColor.needsUpdate = true;
  root.add(streakMesh);

  // 4. SPACE CORRIDOR ASTEROID BELT (Mineable floating boulders)
  const asteroidCount = isSoftwareGl ? 28 : 42;
  const asteroidGeo = trackGeo(new THREE.DodecahedronGeometry(2.8, 0));
  const asteroidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.84,
      metalness: 0.28,
    }),
  );
  const asteroidMesh = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
  asteroidMesh.frustumCulled = false;

  const asteroids: SpaceAsteroidNode[] = [];
  for (let i = 0; i < asteroidCount; i++) {
    const t = (i + 0.5) / asteroidCount;
    const z = -45 - t * (startDist - 95);
    const ringAngle = rng() * Math.PI * 2;
    const ringRadius = 16 + rng() * 72;
    const ax = Math.cos(ringAngle) * ringRadius;
    const ay = 6 + Math.sin(ringAngle) * ringRadius * 0.65;
    const sc = 0.7 + rng() * 1.45;
    asteroids.push({
      index: i,
      x: ax,
      y: ay,
      z,
      rotSpeedX: (rng() - 0.5) * 0.9,
      rotSpeedY: (rng() - 0.5) * 1.1,
      scale: sc,
      hp: 100,
      harvested: false,
    });
  }
  root.add(asteroidMesh);

  const update = (
    dt: number,
    elapsed: number,
    shipPos: THREE.Vector3,
    shipForward: THREE.Vector3,
    speedNorm: number,
    isBoosting: boolean,
  ) => {
    // Keep starfield sky shell centered on ship
    starField.position.copy(shipPos);
    starBeaconGroup.position.set(shipPos.x - 280, shipPos.y + 140, shipPos.z - 520);

    // Rotate destination planet, clouds & orbiting moons
    planetMesh.rotation.y += dt * 0.08;
    cloudLayer.rotation.y += dt * 0.13;
    for (const m of moons) {
      m.pivot.rotation.y += dt * m.speed;
    }

    // Align warp star-streaks smoothly opposite shipForward!
    _vec.copy(shipForward).normalize();
    _quat.setFromUnitVectors(_upAxis, _vec);
    const streakLen = isBoosting ? 8.5 + speedNorm * 6.5 : 2.2 + speedNorm * 3.8;
    const streakSpeed = (isBoosting ? 165 : 75) * (0.65 + speedNorm * 0.55);

    for (let i = 0; i < STREAK_COUNT; i++) {
      const s = streaks[i];
      // Flow streaks relative to ship position in a wrapping 190m corridor
      s.x -= _vec.x * streakSpeed * s.speedMul * dt;
      s.y -= _vec.y * streakSpeed * s.speedMul * dt;
      s.z -= _vec.z * streakSpeed * s.speedMul * dt;

      // Wrap around shipPos inside [-95, +95] box
      const dx = s.x - shipPos.x;
      const dy = s.y - shipPos.y;
      const dz = s.z - shipPos.z;
      if (dx > 95) s.x -= 190;
      else if (dx < -95) s.x += 190;
      if (dy > 95) s.y -= 190;
      else if (dy < -95) s.y += 190;
      if (dz > 95) s.z -= 190;
      else if (dz < -95) s.z += 190;

      _dummy.position.set(s.x, s.y, s.z);
      _dummy.quaternion.copy(_quat);
      _dummy.scale.set(isBoosting ? 1.35 : 0.85, streakLen * s.speedMul, isBoosting ? 1.35 : 0.85);
      _dummy.updateMatrix();
      streakMesh.setMatrixAt(i, _dummy.matrix);
    }
    streakMesh.instanceMatrix.needsUpdate = true;

    // Spin asteroids gently along the space corridor
    for (let i = 0; i < asteroids.length; i++) {
      const a = asteroids[i];
      if (a.harvested) {
        _dummy.position.set(0, -9999, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        asteroidMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      _dummy.position.set(a.x, a.y, a.z);
      _dummy.rotation.set(elapsed * a.rotSpeedX, elapsed * a.rotSpeedY, i * 0.4);
      _dummy.scale.set(a.scale, a.scale * 0.85, a.scale * 1.15);
      _dummy.updateMatrix();
      asteroidMesh.setMatrixAt(i, _dummy.matrix);
    }
    asteroidMesh.instanceMatrix.needsUpdate = true;
  };

  return {
    root,
    destinationGroup,
    destinationPos,
    cloudLayer,
    moons,
    asteroids,
    asteroidMesh,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
