import * as THREE from 'three';
import {
  generateAlienCitizenName,
  generateAlienCitySpecs,
} from '../game/cities';
import {
  PLANET_SURFACE_RADIUS,
  PlanetSpec,
  sampleGridTerrainHeight,
  samplePlanetSurfaceWaterY,
  TerrainHeightGrid,
} from '../game/galaxy';
import { mulberry32 } from '../game/prng';

export interface WorldAlienCitizen {
  id: number;
  cityId: number;
  name: string;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  heading: number;
  speed: number;
  waitTimer: number;
  phaseOffset: number;
  scanned: boolean;
  group: THREE.Group;
  headPivot: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
}

export interface WorldAlienCity {
  id: number;
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  podCount: number;
  population: number;
  discovered: boolean;
  scanned: boolean;
  group: THREE.Group;
  beaconCore: THREE.Mesh;
}

export interface AlienCityCollider {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
}

export interface AlienCityBuildResult {
  cities: WorldAlienCity[];
  citizens: WorldAlienCitizen[];
  colliders: AlienCityCollider[];
  dispose: () => void;
}

function findDryCitySite(
  planet: PlanetSpec,
  terrainGrid: TerrainHeightGrid,
  baseAngle: number,
  baseDist: number,
): { x: number; y: number; z: number } {
  let best = { x: Math.cos(baseAngle) * baseDist, y: 0, z: Math.sin(baseAngle) * baseDist };
  let bestMargin = -Infinity;

  for (let dStep = 0; dStep < 6; dStep++) {
    const dist = Math.min(PLANET_SURFACE_RADIUS - 140, baseDist + dStep * 34);
    for (let aStep = 0; aStep < 8; aStep++) {
      const angle = baseAngle + (aStep % 2 === 0 ? 1 : -1) * Math.floor((aStep + 1) / 2) * 0.16;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const h = sampleGridTerrainHeight(terrainGrid, x, z);
      const waterY = samplePlanetSurfaceWaterY(planet, x, z);
      const margin = h - waterY;
      if (margin >= 2.2) {
        return { x, y: h, z };
      }
      if (margin > bestMargin) {
        bestMargin = margin;
        best = { x, y: Math.max(h, waterY + 1.2), z };
      }
    }
  }
  return best;
}

export function buildProceduralAlienCities(
  planet: PlanetSpec,
  root: THREE.Group,
  isSoftwareGl: boolean,
  terrainGrid: TerrainHeightGrid,
): AlienCityBuildResult {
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

  const specs = generateAlienCitySpecs(planet);
  const cities: WorldAlienCity[] = [];
  const citizens: WorldAlienCitizen[] = [];
  const colliders: AlienCityCollider[] = [];

  // Shared materials for habitation pods
  const padDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.72,
      metalness: 0.45,
    }),
  );
  const podShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.3,
      metalness: 0.4,
    }),
  );
  const podGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      emissive: '#38bdf8',
      emissiveIntensity: 0.55,
      roughness: 0.1,
      metalness: 0.85,
      clearcoat: 1.0,
    }),
  );

  // Shared citizen geometries
  const robeGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.36, 1.02, 10));
  const chestGeo = trackGeo(new THREE.CapsuleGeometry(0.21, 0.34, 4, 8));
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 8));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.32, 14, 12));
  headGeo.scale(0.9, 1.32, 1.06);
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.09, 10, 8));
  eyeGeo.scale(1.18, 0.78, 0.75);
  const antennaStemGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.028, 0.36, 6));
  const antennaOrbGeo = trackGeo(new THREE.SphereGeometry(0.045, 8, 8));
  const limbGeo = trackGeo(new THREE.CapsuleGeometry(0.065, 0.54, 3, 6));
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.075, 0.62, 3, 6));

  const eyeMatGold = trackMat(new THREE.MeshBasicMaterial({ color: '#fde047' }));
  const eyeMatCyan = trackMat(new THREE.MeshBasicMaterial({ color: '#22d3ee' }));
  const eyeMatPink = trackMat(new THREE.MeshBasicMaterial({ color: '#f472b6' }));
  const eyeMats = [eyeMatGold, eyeMatCyan, eyeMatPink];

  // Shared pod geometries
  const plazaGeo = trackGeo(new THREE.CylinderGeometry(11.5, 13.0, 0.75, 8));
  const spireShaftGeo = trackGeo(new THREE.CylinderGeometry(0.45, 1.35, 15.5, 8));
  const spireRingGeo = trackGeo(new THREE.TorusGeometry(2.2, 0.16, 8, 24));
  const beaconCoreGeo = trackGeo(new THREE.OctahedronGeometry(1.15, 0));
  const podBaseGeo = trackGeo(new THREE.CylinderGeometry(3.75, 4.25, 0.55, 10));
  const podDomeGeo = trackGeo(
    new THREE.SphereGeometry(3.6, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
  );
  const podRibGeo = trackGeo(new THREE.TorusGeometry(3.64, 0.13, 8, 20, Math.PI));
  const podAirlockGeo = trackGeo(new THREE.BoxGeometry(1.9, 2.25, 2.1));
  const podVisorGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.8, 0.45));
  const podMastGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.16, 2.6, 6));
  const podTipGeo = trackGeo(new THREE.OctahedronGeometry(0.32, 0));
  const walkwayGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.24, 9.5));

  let citizenGlobalId = 0;

  for (const spec of specs) {
    const rng = mulberry32(planet.seed + 5501 + spec.id * 97);
    const site = findDryCitySite(planet, terrainGrid, spec.angle, spec.targetDist);

    const cityGroup = new THREE.Group();
    cityGroup.position.set(site.x, site.y - 0.18, site.z);

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.accentColor,
        emissive: spec.accentColor,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.65,
      }),
    );
    const glowMat = trackMat(new THREE.MeshBasicMaterial({ color: spec.accentColor }));

    // Central octagonal elevated plaza
    const plaza = new THREE.Mesh(plazaGeo, padDarkMat);
    plaza.position.y = 0.35;
    plaza.receiveShadow = !isSoftwareGl;
    cityGroup.add(plaza);

    // Central tall alien spire so cities stand out clearly on the planetary horizon
    const spire = new THREE.Mesh(spireShaftGeo, padDarkMat);
    spire.position.y = 8.1;
    spire.castShadow = !isSoftwareGl;
    cityGroup.add(spire);

    const spireRing = new THREE.Mesh(spireRingGeo, accentMat);
    spireRing.position.y = 11.4;
    spireRing.rotation.x = Math.PI * 0.35;
    cityGroup.add(spireRing);

    const beaconCore = new THREE.Mesh(beaconCoreGeo, glowMat);
    beaconCore.position.y = 17.2;
    cityGroup.add(beaconCore);

    colliders.push({
      x: site.x,
      y: site.y,
      z: site.z,
      radius: 2.0,
      height: 17.5,
    });

    // Cluster of 6–8 Alien Habitation Pods arranged around the central plaza
    const podRingRadius = 18.5;
    for (let p = 0; p < spec.podCount; p++) {
      const podAngle = (p / spec.podCount) * Math.PI * 2 + (rng() - 0.5) * 0.16;
      const dist = podRingRadius + (p % 2 === 0 ? 0 : 4.2) + (rng() - 0.5) * 2.4;
      const localX = Math.cos(podAngle) * dist;
      const localZ = Math.sin(podAngle) * dist;
      const worldX = site.x + localX;
      const worldZ = site.z + localZ;
      const groundH = sampleGridTerrainHeight(terrainGrid, worldX, worldZ);
      const localY = Math.max(-1.6, groundH - site.y);
      const podScale = 0.88 + rng() * 0.28;

      // Glowing walkway connecting plaza toward pod
      const walkway = new THREE.Mesh(walkwayGeo, padDarkMat);
      walkway.position.set(localX * 0.45, Math.max(0.18, localY * 0.45), localZ * 0.45);
      walkway.rotation.y = Math.atan2(localX, localZ);
      cityGroup.add(walkway);

      const podGroup = new THREE.Group();
      podGroup.position.set(localX, localY, localZ);
      podGroup.scale.setScalar(podScale);
      // Face pod doorway inward toward central plaza
      podGroup.rotation.y = Math.atan2(-localX, -localZ);

      const pBase = new THREE.Mesh(podBaseGeo, padDarkMat);
      pBase.position.y = 0.25;
      pBase.receiveShadow = !isSoftwareGl;
      podGroup.add(pBase);

      const dome = new THREE.Mesh(podDomeGeo, podShellMat);
      dome.position.y = 0.45;
      dome.castShadow = !isSoftwareGl;
      podGroup.add(dome);

      const ribA = new THREE.Mesh(podRibGeo, accentMat);
      ribA.position.y = 0.45;
      const ribB = ribA.clone();
      ribB.rotation.y = Math.PI / 2;
      podGroup.add(ribA, ribB);

      const airlock = new THREE.Mesh(podAirlockGeo, padDarkMat);
      airlock.position.set(0, 1.35, 3.15);
      podGroup.add(airlock);

      const doorGlow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, 1.65, 0.16)),
        glowMat,
      );
      doorGlow.position.set(0, 1.25, 4.18);
      podGroup.add(doorGlow);

      const visor = new THREE.Mesh(podVisorGeo, podGlassMat);
      visor.position.set(0, 2.65, 2.75);
      podGroup.add(visor);

      const mast = new THREE.Mesh(podMastGeo, padDarkMat);
      mast.position.set(1.4, 4.4, -0.8);
      podGroup.add(mast);

      const tip = new THREE.Mesh(podTipGeo, glowMat);
      tip.position.set(1.4, 5.85, -0.8);
      podGroup.add(tip);

      cityGroup.add(podGroup);
      colliders.push({
        x: worldX,
        y: groundH,
        z: worldZ,
        radius: 3.9 * podScale,
        height: 4.5 * podScale,
      });
    }

    root.add(cityGroup);

    // Spawn 6–8 Alien-Looking Citizens walking between habitation pods and plaza
    for (let c = 0; c < spec.citizenCount; c++) {
      const spawnAngle = (c / spec.citizenCount) * Math.PI * 2 + rng() * 0.4;
      const spawnDist = 5.5 + rng() * 14.5;
      const cx = site.x + Math.cos(spawnAngle) * spawnDist;
      const cz = site.z + Math.sin(spawnAngle) * spawnDist;
      const cy = Math.max(
        samplePlanetSurfaceWaterY(planet, cx, cz) + 0.25,
        sampleGridTerrainHeight(terrainGrid, cx, cz),
      );

      const skinHex = spec.skinPalette[c % spec.skinPalette.length];
      const skinMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: skinHex,
          emissive: skinHex,
          emissiveIntensity: 0.22,
          roughness: 0.45,
          metalness: 0.15,
        }),
      );
      const tunicHex = c % 2 === 0 ? '#334155' : '#1e1b4b';
      const tunicMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: tunicHex,
          roughness: 0.55,
          metalness: 0.35,
        }),
      );
      const eyeMat = eyeMats[c % eyeMats.length];

      const citizenGroup = new THREE.Group();
      citizenGroup.position.set(cx, cy, cz);

      const leftLeg = new THREE.Mesh(legGeo, tunicMat);
      leftLeg.position.set(-0.14, 0.38, 0);
      citizenGroup.add(leftLeg);

      const rightLeg = new THREE.Mesh(legGeo, tunicMat);
      rightLeg.position.set(0.14, 0.38, 0);
      citizenGroup.add(rightLeg);

      const robe = new THREE.Mesh(robeGeo, tunicMat);
      robe.position.y = 1.02;
      citizenGroup.add(robe);

      const chest = new THREE.Mesh(chestGeo, accentMat);
      chest.position.y = 1.38;
      citizenGroup.add(chest);

      const leftArm = new THREE.Mesh(limbGeo, skinMat);
      leftArm.position.set(-0.32, 1.38, 0);
      citizenGroup.add(leftArm);

      const rightArm = new THREE.Mesh(limbGeo, skinMat);
      rightArm.position.set(0.32, 1.38, 0);
      citizenGroup.add(rightArm);

      const headPivot = new THREE.Group();
      headPivot.position.set(0, 1.78, 0);

      const neck = new THREE.Mesh(neckGeo, skinMat);
      neck.position.y = 0.08;
      headPivot.add(neck);

      const cranium = new THREE.Mesh(headGeo, skinMat);
      cranium.position.y = 0.46;
      headPivot.add(cranium);

      // Large glowing alien almond eyes
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(side * 0.14, 0.45, 0.27);
        eye.rotation.z = side * -0.28;
        headPivot.add(eye);

        // Twin curved alien antennae with glowing tips
        const antPivot = new THREE.Group();
        antPivot.position.set(side * 0.14, 0.78, -0.02);
        antPivot.rotation.z = side * -0.32;
        antPivot.rotation.x = -0.18;
        const stem = new THREE.Mesh(antennaStemGeo, skinMat);
        stem.position.y = 0.18;
        const orb = new THREE.Mesh(antennaOrbGeo, glowMat);
        orb.position.y = 0.38;
        antPivot.add(stem, orb);
        headPivot.add(antPivot);
      }

      citizenGroup.add(headPivot);
      root.add(citizenGroup);

      const nextAngle = rng() * Math.PI * 2;
      const nextDist = 5.0 + rng() * 15.0;
      citizens.push({
        id: citizenGlobalId++,
        cityId: spec.id,
        name: generateAlienCitizenName(rng),
        x: cx,
        y: cy,
        z: cz,
        homeX: site.x,
        homeZ: site.z,
        targetX: site.x + Math.cos(nextAngle) * nextDist,
        targetZ: site.z + Math.sin(nextAngle) * nextDist,
        heading: rng() * Math.PI * 2,
        speed: 2.2 + rng() * 1.4,
        waitTimer: rng() * 2.5,
        phaseOffset: rng() * Math.PI * 2,
        scanned: false,
        group: citizenGroup,
        headPivot,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
      });
    }

    cities.push({
      id: spec.id,
      name: spec.name,
      x: site.x,
      y: site.y,
      z: site.z,
      radius: 26,
      podCount: spec.podCount,
      population: spec.citizenCount,
      discovered: false,
      scanned: false,
      group: cityGroup,
      beaconCore,
    });
  }

  return {
    cities,
    citizens,
    colliders,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
