import * as THREE from 'three';
import {
  BUILDING_BLUEPRINTS,
  PlacedStructureRecord,
  PROTECTION_DOME_DURATION_SEC,
  PROTECTION_DOME_RADIUS,
  StructureType,
} from '../game/building';

export interface HabPodInteriorMeta {
  floorY: number;
  walkRadius: number;
  centerObstacleRadius: number;
  entryLocalX: number;
  entryLocalZ: number;
  interiorGroup: THREE.Group;
  interiorLight: THREE.PointLight;
  interiorAnimPart?: THREE.Object3D;
}

export interface BuiltStructure {
  record: PlacedStructureRecord;
  group: THREE.Group;
  animPart?: THREE.Object3D;
  beaconMat?: THREE.MeshBasicMaterial;
  domeBubbleMat?: THREE.MeshBasicMaterial;
  interior?: HabPodInteriorMeta;
  remainingLifeSec?: number;
  spawnAge?: number;
  dispose: () => void;
}

export function buildStructureMesh(
  record: PlacedStructureRecord,
  isSoftwareGl: boolean,
  shadowTexture?: THREE.Texture,
): BuiltStructure {
  const group = new THREE.Group();
  const bp = BUILDING_BLUEPRINTS[record.type];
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

  const baseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.78,
      metalness: 0.38,
    }),
  );
  const hullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.34,
      metalness: 0.42,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: bp.accentColor,
      emissive: bp.accentColor,
      emissiveIntensity: 0.5,
      roughness: 0.24,
      metalness: 0.65,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      emissive: bp.accentColor,
      emissiveIntensity: 0.38,
      roughness: 0.1,
      metalness: 0.85,
      clearcoat: 1.0,
    }),
  );

  // Soft radial contact shadow under foundation
  if (shadowTexture) {
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x040710,
        alphaMap: shadowTexture,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      }),
    );
    const shadowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.2, 24)), shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.03;
    group.add(shadowDisc);
  }

  // Two-tier octagonal foundation pad (bottom flush at y=0)
  const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.9, 3.35, 0.34, 8)), baseMat);
  pad.position.y = 0.17;
  pad.castShadow = !isSoftwareGl;
  pad.receiveShadow = !isSoftwareGl;
  group.add(pad);

  const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.55, 2.75, 0.16, 8)), hullMat);
  rim.position.y = 0.42;
  group.add(rim);

  let animPart: THREE.Object3D | undefined;
  let beaconMat: THREE.MeshBasicMaterial | undefined;
  let domeBubbleMat: THREE.MeshBasicMaterial | undefined;
  let remainingLifeSec: number | undefined;
  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      emissive: bp.accentColor,
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  let interior: HabPodInteriorMeta | undefined;

  const type: StructureType = record.type;
  if (type === 'hab_pod') {
    // Crew Quarters Habitation Pod: spacious pressurized dome with cozy furnished living quarters inside
    const widePad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.65, 0.36, 12)), baseMat);
    widePad.position.y = 0.26;
    widePad.receiveShadow = !isSoftwareGl;
    group.add(widePad);

    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(5.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hullMat,
    );
    dome.position.y = 0.5;
    dome.castShadow = !isSoftwareGl;
    group.add(dome);

    const ribGeo = trackGeo(new THREE.TorusGeometry(5.14, 0.14, 8, 28, Math.PI));
    const ribA = new THREE.Mesh(ribGeo, baseMat);
    ribA.position.y = 0.5;
    const ribB = ribA.clone();
    ribB.rotation.y = Math.PI / 2;
    group.add(ribA, ribB);

    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 2.5, 1.0)), baseMat);
    airlock.position.set(0, 1.45, 5.45);
    group.add(airlock);

    const ramp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.2, 2.1)), accentMat);
    ramp.position.set(0, 0.3, 6.4);
    ramp.rotation.x = 0.22;
    group.add(ramp);

    const visor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.16, 5.16, 0.95, 16, 1, true, -0.42, 0.84)),
      windowGlassMat,
    );
    visor.position.y = 2.65;
    group.add(visor);

    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.24, 2.3, 8)), baseMat);
    mast.position.set(2.6, 5.65, -1.5);
    group.add(mast);

    const dishGroup = new THREE.Group();
    dishGroup.position.set(2.6, 6.85, -1.5);
    const dish = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.4)),
      accentMat,
    );
    dish.rotation.x = Math.PI / 4;
    dishGroup.add(dish);
    group.add(dishGroup);

    const solarWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.12, 1.8)), hullMat);
    solarWing.position.set(-5.15, 3.65, 0);
    solarWing.rotation.z = -0.35;
    group.add(solarWing);

    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: bp.accentColor }));
    const tip = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.4, 0)), beaconMat);
    tip.position.set(2.6, 7.7, -1.5);
    group.add(tip);
    animPart = dishGroup;

    // --- DISTINCT INTERIOR: Crew Living Quarters ---
    const interiorGroup = new THREE.Group();
    const innerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dbeafe',
        roughness: 0.65,
        metalness: 0.15,
        side: THREE.BackSide,
      }),
    );
    const innerWall = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(4.92, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      innerMat,
    );
    innerWall.position.y = 0.5;
    interiorGroup.add(innerWall);

    const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72, metalness: 0.22 }));
    const floorDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.92, 4.92, 0.08, 24)), floorMat);
    floorDisc.position.y = 0.48;
    interiorGroup.add(floorDisc);

    const rugMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.9, metalness: 0.02 }));
    const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.04, 2.3)), rugMat);
    rug.position.set(0, 0.53, 0.1);
    interiorGroup.add(rug);

    // Ceiling halo light fixture
    const lampMat = trackMat(new THREE.MeshBasicMaterial({ color: '#fef3c7' }));
    const ceilingRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.1, 0.09, 8, 24)), lampMat);
    ceilingRing.rotation.x = Math.PI / 2;
    ceilingRing.position.y = 4.6;
    interiorGroup.add(ceilingRing);

    // Bunk Bed (left wall)
    const bedFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.5 }));
    const sheetMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.85 }));
    const pillowMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
    const bedGroup = new THREE.Group();
    bedGroup.position.set(-3.1, 0.52, -0.8);
    bedGroup.rotation.y = 0.35;
    const bedBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.48, 2.45)), bedFrameMat);
    bedBase.position.y = 0.24;
    const mattress = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.22, 2.3)), sheetMat);
    mattress.position.y = 0.56;
    const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.14, 0.52)), pillowMat);
    pillow.position.set(0, 0.72, -0.78);
    bedGroup.add(bedBase, mattress, pillow);
    interiorGroup.add(bedGroup);

    // Holo-Terminal Desk & Swivel Chair (back center)
    const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.78, 0.9)), baseMat);
    desk.position.set(0, 0.91, -3.55);
    const monitor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.78, 0.08)), glassMat);
    monitor.position.set(0, 1.72, -3.72);
    const chairSeat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.38, 0.14, 12)), accentMat);
    chairSeat.position.set(0, 1.0, -2.55);
    const chairStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 8)), baseMat);
    chairStem.position.set(0, 0.75, -2.55);
    interiorGroup.add(desk, monitor, chairSeat, chairStem);

    // Crew Storage Lockers & Airlock Frame (right wall & front doorway)
    for (let li = 0; li < 2; li++) {
      const locker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 2.25, 0.95)), hullMat);
      locker.position.set(3.2, 1.64, -1.2 + li * 1.15);
      locker.rotation.y = -0.35;
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.28, 0.12)), accentMat);
      led.position.set(2.75, 2.15, -1.2 + li * 1.15);
      interiorGroup.add(locker, led);
    }
    for (const side of [-0.95, 0.95]) {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.25, 0.24)), accentMat);
      jamb.position.set(side, 1.62, 4.62);
      interiorGroup.add(jamb);
    }
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.22, 0.24)), accentMat);
    lintel.position.set(0, 2.82, 4.62);
    interiorGroup.add(lintel);

    const interiorLight = new THREE.PointLight('#fef3c7', 3.0, 16, 1.2);
    interiorLight.position.set(0, 4.1, 0);
    interiorLight.visible = false;
    interiorGroup.add(interiorLight);
    group.add(interiorGroup);

    interior = {
      floorY: 0.52,
      walkRadius: 3.7,
      centerObstacleRadius: 0,
      entryLocalX: 0,
      entryLocalZ: 3.1,
      interiorGroup,
      interiorLight,
    };
  } else if (type === 'solar_array') {
    const pylon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 2.3, 10)), baseMat);
    pylon.position.y = 1.5;
    group.add(pylon);

    const batteryCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.58, 0.9, 10)), accentMat);
    batteryCore.position.y = 0.95;
    group.add(batteryCore);

    const tracker = new THREE.Group();
    tracker.position.y = 2.68;

    const solarCellMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1e3a8a',
        emissive: '#0284c7',
        emissiveIntensity: 0.3,
        roughness: 0.15,
        metalness: 0.88,
      }),
    );

    // Twin articulated solar wings on crossbeam truss
    const crossbeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.16, 0.22)), baseMat);
    tracker.add(crossbeam);

    const wingGeo = trackGeo(new THREE.BoxGeometry(2.25, 0.1, 2.05));
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(wingGeo, solarCellMat);
      panel.position.x = side * 1.45;
      panel.rotation.x = 0.42;
      tracker.add(panel);

      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.06, 0.18)), accentMat);
      frame.position.set(side * 1.45, 0.02, 0);
      frame.rotation.x = 0.42;
      tracker.add(frame);
    }

    group.add(tracker);
    animPart = tracker;
  } else if (type === 'beacon_tower') {
    const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 1.05, 6.6, 6)), hullMat);
    spire.position.y = 3.7;
    spire.castShadow = !isSoftwareGl;
    group.add(spire);

    // Three stabilizer guy-struts
    const strutGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 6));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const strut = new THREE.Mesh(strutGeo, baseMat);
      strut.position.set(Math.cos(a) * 1.35, 1.85, Math.sin(a) * 1.35);
      strut.rotation.z = Math.cos(a) * 0.42;
      strut.rotation.x = -Math.sin(a) * 0.42;
      group.add(strut);
    }

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.22, 0.13, 8, 24)), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 5.8;
    group.add(ring);

    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: '#22d3ee' }));
    const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.72, 0)), beaconMat);
    crystal.position.y = 7.4;
    group.add(crystal);
    animPart = crystal;
  } else if (type === 'bio_planter') {
    const greenhouse = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(2.05, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      glassMat,
    );
    greenhouse.position.y = 0.45;
    group.add(greenhouse);

    const soilBed = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.78, 1.85, 0.35, 12)),
      baseMat,
    );
    soilBed.position.y = 0.62;
    group.add(soilBed);

    const cropCluster = new THREE.Group();
    cropCluster.position.y = 0.9;
    const stemGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.9, 6));
    const bulbGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const stem = new THREE.Mesh(stemGeo, hullMat);
      stem.position.set(Math.cos(a) * 0.85, 0.35, Math.sin(a) * 0.85);
      const bulb = new THREE.Mesh(bulbGeo, accentMat);
      bulb.position.set(Math.cos(a) * 0.85, 0.85, Math.sin(a) * 0.85);
      cropCluster.add(stem, bulb);
    }
    group.add(cropCluster);
    animPart = cropCluster;
  } else if (type === 'med_station') {
    const kiosk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.5, 1.6)), hullMat);
    kiosk.position.y = 1.68;
    kiosk.castShadow = !isSoftwareGl;
    group.add(kiosk);

    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.25, 0.25, 1.72)), accentMat);
    trim.position.y = 2.85;
    group.add(trim);

    // Medical Cross Emblem on front
    const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.28, 0.14)), accentMat);
    crossH.position.set(0, 1.9, 0.84);
    const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.95, 0.14)), accentMat);
    crossV.position.set(0, 1.9, 0.84);
    group.add(crossH, crossV);

    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: bp.accentColor }));
    const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.38, 0)), beaconMat);
    orb.position.y = 3.55;
    group.add(orb);
    animPart = orb;
  } else if (type === 'defense_turret') {
    const pedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 1.25, 2.2, 8)), baseMat);
    pedestal.position.y = 1.5;
    pedestal.castShadow = !isSoftwareGl;
    group.add(pedestal);

    const turretHead = new THREE.Group();
    turretHead.position.y = 2.9;
    const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.85, 1.75)), hullMat);
    turretHead.add(housing);

    const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 1.95, 8));
    barrelGeo.rotateX(Math.PI / 2);
    for (const side of [-0.36, 0.36]) {
      const barrel = new THREE.Mesh(barrelGeo, baseMat);
      barrel.position.set(side, 0, -1.25);
      turretHead.add(barrel);
    }
    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: bp.accentColor }));
    const sensorEye = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.24, 0.2)), beaconMat);
    sensorEye.position.set(0, 0.2, -0.88);
    turretHead.add(sensorEye);

    group.add(turretHead);
    animPart = turretHead;
  } else if (type === 'refinery_forge') {
    const furnace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.85, 2.8, 10)), baseMat);
    furnace.position.y = 1.82;
    furnace.castShadow = !isSoftwareGl;
    group.add(furnace);

    const stackGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.48, 2.2, 8));
    for (const side of [-0.85, 0.85]) {
      const stack = new THREE.Mesh(stackGeo, hullMat);
      stack.position.set(side, 3.65, -0.35);
      group.add(stack);
    }

    const coreGroup = new THREE.Group();
    coreGroup.position.y = 2.0;
    const coreRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.58, 0.14, 8, 20)), accentMat);
    coreRing.rotation.x = Math.PI / 2;
    coreGroup.add(coreRing);
    group.add(coreGroup);
    animPart = coreGroup;
  } else if (type === 'protection_dome') {
    const projector = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.95, 1.35, 2.2, 8)),
      baseMat,
    );
    projector.position.y = 1.35;
    group.add(projector);

    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: '#34d399' }));
    const emitterOrb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.75, 1)), beaconMat);
    emitterOrb.position.y = 3.05;
    group.add(emitterOrb);
    animPart = emitterOrb;

    domeBubbleMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const bubble = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(
          PROTECTION_DOME_RADIUS,
          28,
          16,
          0,
          Math.PI * 2,
          0,
          Math.PI * 0.54,
        ),
      ),
      domeBubbleMat,
    );
    bubble.position.y = 0.25;
    group.add(bubble);

    const perimRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(PROTECTION_DOME_RADIUS - 0.15, 0.16, 8, 48)),
      accentMat,
    );
    perimRing.rotation.x = Math.PI / 2;
    perimRing.position.y = 0.35;
    group.add(perimRing);
    remainingLifeSec = PROTECTION_DOME_DURATION_SEC;
  } else if (type === 'capacitor_pylon' || type === 'heavy_capacitor_pylon') {
    const isHeavy = type === 'heavy_capacitor_pylon';
    const core = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isHeavy ? 1.45 : 1.15, 1.65, isHeavy ? 3.1 : 2.4, 8)),
      baseMat,
    );
    core.position.y = 1.6;
    group.add(core);
    const coilGroup = new THREE.Group();
    coilGroup.position.y = 2.9;
    const rings = isHeavy ? 3 : 2;
    for (let i = 0; i < rings; i++) {
      const cRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.65 - i * 0.22, 0.14, 8, 22)), accentMat);
      cRing.rotation.x = Math.PI / 2;
      cRing.position.y = i * 0.52;
      coilGroup.add(cRing);
    }
    group.add(coilGroup);
    animPart = coilGroup;
  } else if (type === 'radar_dish') {
    const pylon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.6, 3.5, 8)), baseMat);
    pylon.position.y = 1.8;
    group.add(pylon);
    const dishGroup = new THREE.Group();
    dishGroup.position.y = 3.6;
    const dish = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.4)), hullMat);
    dish.rotation.x = Math.PI / 4;
    dishGroup.add(dish);
    group.add(dishGroup);
    animPart = dishGroup;
  } else if (type === 'teleporter_pad') {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.2, 0.22, 10, 32)), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.4;
    group.add(ring);
    const emitter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.9, 0.2, 16)), hullMat);
    emitter.position.y = 0.25;
    group.add(emitter);
    animPart = ring;
  } else if (type === 'quantum_drill') {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 3.2, 2.5)), baseMat);
    frame.position.y = 1.8;
    group.add(frame);
    const drillHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.1, 2.8, 8)), accentMat);
    drillHead.rotation.x = Math.PI;
    drillHead.position.y = 3.5;
    group.add(drillHead);
    animPart = drillHead;
  } else if (type === 'oxygen_condenser') {
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.3, 3.2, 12)), hullMat);
    tank.position.y = 1.8;
    group.add(tank);
    const vents = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.2, 0.1, 8, 16)), accentMat);
    vents.rotation.x = Math.PI / 2;
    vents.position.y = 2.4;
    group.add(vents);
    animPart = vents;
  } else if (type === 'ammo_cache') {
    const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 1.6, 1.8)), hullMat);
    crate.position.y = 1.0;
    group.add(crate);
    const latch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.3, 0.2)), accentMat);
    latch.position.set(0, 1.0, 0.95);
    group.add(latch);
  } else if (type === 'landing_pad_beacon') {
    const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.5, 3.8, 0.25, 16)), hullMat);
    deck.position.y = 0.2;
    group.add(deck);
    const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.3, 4.5, 8)), baseMat);
    spire.position.set(2.8, 2.4, 0);
    group.add(spire);
    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: bp.accentColor }));
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.35, 12, 12)), beaconMat);
    beacon.position.set(2.8, 4.8, 0);
    group.add(beacon);
    animPart = beacon;
  } else if (type === 'research_terminal') {
    const consoleBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 1.5, 1.2)), hullMat);
    consoleBox.position.y = 1.2;
    group.add(consoleBox);
    const screen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.8, 0.1)), accentMat);
    screen.position.set(0, 1.8, 0.5);
    screen.rotation.x = -0.3;
    group.add(screen);
    animPart = screen;
  } else if (type === 'plasma_generator') {
    const reactor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 2.0, 3.5, 12)), baseMat);
    reactor.position.y = 2.0;
    group.add(reactor);
    const plasmaCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.0, 16, 16)), accentMat);
    plasmaCore.position.y = 2.0;
    group.add(plasmaCore);
    animPart = plasmaCore;
  } else if (type === 'alloy_foundry') {
    const furnace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 2.5, 2.8)), baseMat);
    furnace.position.y = 1.5;
    group.add(furnace);
    const chimney = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.5, 3.0, 8)), hullMat);
    chimney.position.set(0.8, 3.5, 0.8);
    group.add(chimney);
    animPart = chimney;
  } else if (type === 'gravity_stabilizer') {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.8, 1.5, 10)), baseMat);
    base.position.y = 0.9;
    group.add(base);
    const gyro = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.6, 0.18, 8, 20)), accentMat);
    gyro.rotation.x = Math.PI / 3;
    gyro.position.y = 2.5;
    group.add(gyro);
    animPart = gyro;
  } else if (type === 'thermal_radiator') {
    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 3.2, 1.5)), baseMat);
    core.position.y = 1.8;
    group.add(core);
    const finGeo = trackGeo(new THREE.BoxGeometry(2.4, 2.5, 0.15));
    for (const zOff of [-0.6, 0, 0.6]) {
      const fin = new THREE.Mesh(finGeo, accentMat);
      fin.position.set(0, 1.8, zOff);
      group.add(fin);
    }
  } else if (type === 'cooling_tower') {
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 1.8, 4.0, 12)), hullMat);
    tower.position.y = 2.2;
    group.add(tower);
    const fanRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.3, 0.15, 8, 16)), accentMat);
    fanRing.rotation.x = Math.PI / 2;
    fanRing.position.y = 4.2;
    group.add(fanRing);
    animPart = fanRing;
  } else if (type === 'flora_greenhouse') {
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), glassMat);
    dome.position.y = 0.4;
    group.add(dome);
    const plant = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.8, 0)), accentMat);
    plant.position.y = 1.2;
    group.add(plant);
    animPart = plant;
  } else if (type === 'heavy_turret') {
    const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.0, 1.5, 2.0, 8)), baseMat);
    stand.position.y = 1.2;
    group.add(stand);
    const cannonHead = new THREE.Group();
    cannonHead.position.y = 2.4;
    const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 1.0, 2.0)), hullMat);
    cannonHead.add(block);
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 2.4, 8)), accentMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 0, -1.2);
    cannonHead.add(bar);
    group.add(cannonHead);
    animPart = cannonHead;
  } else if (type === 'repair_drone_bay') {
    const bay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.2, 2.6)), baseMat);
    bay.position.y = 0.8;
    group.add(bay);
    const drone = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.5, 10, 10)), accentMat);
    drone.position.y = 2.2;
    group.add(drone);
    animPart = drone;
  } else if (type === 'observatory_dome') {
    const baseCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.2, 2.2, 12)), baseMat);
    baseCyl.position.y = 1.3;
    group.add(baseCyl);
    const roofDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), glassMat);
    roofDome.position.y = 2.4;
    group.add(roofDome);
    animPart = roofDome;
  } else if (type === 'cargo_silo') {
    const silo = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 3.8, 16)), hullMat);
    silo.position.y = 2.1;
    group.add(silo);
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), baseMat);
    cap.position.y = 4.0;
    group.add(cap);
  } else if (type === 'atmosphere_scrubber') {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 1.6, 3.5, 10)), hullMat);
    col.position.y = 1.9;
    group.add(col);
    const turbine = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.4, 0.12, 8, 20)), accentMat);
    turbine.rotation.x = Math.PI / 2;
    turbine.position.y = 3.5;
    group.add(turbine);
    animPart = turbine;
  } else if (type === 'kinetic_barrier_wall') {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 2.8, 0.85)), baseMat);
    wall.position.y = 1.6;
    wall.castShadow = !isSoftwareGl;
    group.add(wall);
    const visorBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.55, 0.96)), accentMat);
    visorBar.position.y = 2.25;
    group.add(visorBar);
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 3.6, 8)), hullMat);
      post.position.set(side * 3.4, 1.8, 0);
      group.add(post);
    }
  } else if (type === 'holographic_monument' || type === 'holographic_beacon_monument') {
    const pedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 2.4, 1.8, 6)), baseMat);
    pedestal.position.y = 1.1;
    group.add(pedestal);
    const obelisk = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.1, 6.4, 4)), hullMat);
    obelisk.position.y = 4.9;
    group.add(obelisk);
    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: bp.accentColor }));
    const holoOrb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.95, 0)), beaconMat);
    holoOrb.position.y = 7.4;
    group.add(holoOrb);
    animPart = holoOrb;
  } else if (type === 'fusion_reactor' || type === 'plasma_generator_mk2') {
    const chamber = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 2.1, 3.2, 12)), baseMat);
    chamber.position.y = 1.8;
    group.add(chamber);
    const torus = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.1, 0.32, 10, 24)), accentMat);
    torus.rotation.x = Math.PI / 2;
    torus.position.y = 2.8;
    group.add(torus);
    animPart = torus;
  } else if (type === 'quantum_synthesizer' || type === 'research_laboratory') {
    const labBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.4, 3.0)), hullMat);
    labBody.position.y = 1.5;
    group.add(labBody);
    const domeCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      glassMat,
    );
    domeCap.position.y = 2.7;
    group.add(domeCap);
    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.65, 0)), accentMat);
    core.position.y = 3.5;
    group.add(core);
    animPart = core;
  } else if (type === 'plasma_turret') {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.9, 1.4, 2.2, 8)), baseMat);
    base.position.y = 1.3;
    group.add(base);
    const turret = new THREE.Group();
    turret.position.y = 2.6;
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.9, 1.9)), hullMat);
    turret.add(head);
    const coil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 2.4, 10)), accentMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, 0.1, -1.2);
    turret.add(coil);
    group.add(turret);
    animPart = turret;
  } else if (type === 'resource_silo' || type === 'cargo_warehouse') {
    const isWh = type === 'cargo_warehouse';
    const warehouse = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isWh ? 4.4 : 3.2, 3.0, isWh ? 4.0 : 2.8)),
      hullMat,
    );
    warehouse.position.y = 1.7;
    group.add(warehouse);
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isWh ? 4.5 : 3.3, 0.4, isWh ? 4.1 : 2.9)),
      accentMat,
    );
    stripe.position.y = 2.6;
    group.add(stripe);
  } else if (type === 'atmospheric_scrubber_mk2' || type === 'cryo_cooler') {
    const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.9, 4.4, 12)), hullMat);
    stack.position.y = 2.4;
    group.add(stack);
    const impeller = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.45, 0.16, 8, 20)), accentMat);
    impeller.rotation.x = Math.PI / 2;
    impeller.position.y = 4.45;
    group.add(impeller);
    animPart = impeller;
  } else if (type === 'drone_repair_bay' || type === 'hydroponic_bay') {
    const padFrame = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.3, 2.5, 0.6, 8)), baseMat);
    padFrame.position.y = 0.6;
    group.add(padFrame);
    const pod = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      type === 'hydroponic_bay' ? glassMat : hullMat,
    );
    pod.position.y = 0.9;
    group.add(pod);
    const beacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.55, 0)), accentMat);
    beacon.position.y = 3.1;
    group.add(beacon);
    animPart = beacon;
  } else if (type === 'teleportation_hub') {
    const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.3, 0.24, 10, 28)), accentMat);
    arch.position.y = 2.6;
    group.add(arch);
    const padDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.4, 0.35, 16)), hullMat);
    padDeck.position.y = 0.45;
    group.add(padDeck);
    animPart = arch;
  } else if (type === 'graviton_stabilizer') {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.3, 1.7, 1.8, 8)), baseMat);
    base.position.y = 1.1;
    group.add(base);
    const gyro = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.65, 0.18, 8, 22)), accentMat);
    gyro.position.y = 3.0;
    group.add(gyro);
    animPart = gyro;
  } else if (type === 'mining_derrick' || type === 'alloy_smelter') {
    const derrick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 2.2, 5.2, 6)), baseMat);
    derrick.position.y = 2.8;
    group.add(derrick);
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.45, 0.85)), accentMat);
    beam.position.y = 5.3;
    group.add(beam);
    animPart = beam;
  } else if (type === 'radar_array_station' || type === 'observation_spire') {
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 1.25, 6.2, 8)), hullMat);
    tower.position.y = 3.3;
    group.add(tower);
    const scannerHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.45, 0.65)), accentMat);
    scannerHead.position.y = 6.5;
    group.add(scannerHead);
    animPart = scannerHead;
  } else if (type === 'bio_hab_pod') {
    // Botanical Bio-Dome Pod: crystal-clear greenhouse dome, central hydroponic fountain & lush planter beds
    const widePad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.65, 0.36, 12)), baseMat);
    widePad.position.y = 0.26;
    group.add(widePad);

    const bioGlass = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(5.05, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      windowGlassMat,
    );
    bioGlass.position.y = 0.5;
    group.add(bioGlass);

    const frameRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.1, 0.15, 8, 28)), hullMat);
    frameRing.rotation.x = Math.PI / 2;
    frameRing.position.y = 0.65;
    group.add(frameRing);

    const archA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.1, 0.1, 8, 26, Math.PI)), hullMat);
    archA.position.y = 0.5;
    const archB = archA.clone();
    archB.rotation.y = Math.PI / 2;
    group.add(archA, archB);

    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.4, 1.0)), baseMat);
    airlock.position.set(0, 1.4, 5.45);
    group.add(airlock);

    // --- DISTINCT INTERIOR: Botanical Conservatory ---
    const interiorGroup = new THREE.Group();
    const stoneFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 }));
    const mossMat = trackMat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 }));
    const leafMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#22c55e',
        emissive: '#10b981',
        emissiveIntensity: 0.25,
        roughness: 0.45,
      }),
    );
    const blossomMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f472b6',
        emissive: '#ec4899',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
    );
    const waterPoolMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#06b6d4',
        emissive: '#22d3ee',
        emissiveIntensity: 0.5,
        roughness: 0.12,
      }),
    );

    const floorDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.9, 4.9, 0.08, 24)), stoneFloorMat);
    floorDisc.position.y = 0.48;
    interiorGroup.add(floorDisc);

    // Central Hydroponic Fountain
    const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.32, 0.55, 12)), hullMat);
    basin.position.y = 0.78;
    const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.02, 1.02, 0.12, 12)), waterPoolMat);
    pool.position.y = 1.04;
    interiorGroup.add(basin, pool);

    const floraCore = new THREE.Group();
    floraCore.position.y = 1.65;
    const lotusCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.48, 0)), blossomMat);
    const haloStem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.75, 0.06, 6, 18)), leafMat);
    haloStem.rotation.x = Math.PI / 2;
    floraCore.add(lotusCore, haloStem);
    interiorGroup.add(floraCore);
    animPart = floraCore;

    // 4 Perimeter Raised Planter Beds with Alien Ferns & Crystal Blossoms
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const px = Math.cos(ang) * 3.15;
      const pz = Math.sin(ang) * 3.15;
      const bed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.05, 0.48, 8)), baseMat);
      bed.position.set(px, 0.74, pz);
      const soil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 8)), mossMat);
      soil.position.set(px, 0.99, pz);
      const fern = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55, 1.45, 6)), leafMat);
      fern.position.set(px, 1.72, pz);
      const flower = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), blossomMat);
      flower.position.set(px + 0.28, 1.48, pz - 0.18);
      interiorGroup.add(bed, soil, fern, flower);
    }

    // Timber Garden Bench along back wall
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.82 }));
    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.45, 0.65)), woodMat);
    bench.position.set(0, 0.74, -3.55);
    interiorGroup.add(bench);

    const interiorLight = new THREE.PointLight('#a7f3d0', 2.6, 15, 1.3);
    interiorLight.position.set(0, 4.1, 0);
    interiorLight.visible = false;
    interiorGroup.add(interiorLight);
    group.add(interiorGroup);

    interior = {
      floorY: 0.52,
      walkRadius: 3.7,
      centerObstacleRadius: 1.28,
      entryLocalX: 0,
      entryLocalZ: 3.15,
      interiorGroup,
      interiorLight,
      interiorAnimPart: floraCore,
    };
  } else if (type === 'command_hab_pod') {
    // Tactical Command Center Pod: armored bunker with rotating 3D hologram globe & curved command consoles
    const widePad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.7, 0.36, 8)), baseMat);
    widePad.position.y = 0.26;
    group.add(widePad);

    const bunker = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.9, 5.2, 4.1, 8)), hullMat);
    bunker.position.y = 2.55;
    bunker.castShadow = !isSoftwareGl;
    group.add(bunker);

    const visor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.02, 5.02, 0.95, 8)), windowGlassMat);
    visor.position.y = 3.25;
    group.add(visor);

    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 2.4, 1.0)), baseMat);
    airlock.position.set(0, 1.4, 5.45);
    group.add(airlock);

    const radarGroup = new THREE.Group();
    radarGroup.position.set(0, 4.8, 0);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 2.0, 8)), baseMat);
    mast.position.y = 0.9;
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.28, 0.4)), accentMat);
    bar.position.y = 2.0;
    radarGroup.add(mast, bar);
    group.add(radarGroup);
    animPart = radarGroup;

    // --- DISTINCT INTERIOR: Tactical Operations Deck ---
    const interiorGroup = new THREE.Group();
    const darkWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#334155',
        emissive: '#0f172a',
        emissiveIntensity: 0.45,
        roughness: 0.5,
        metalness: 0.4,
        side: THREE.BackSide,
      }),
    );
    const innerBunker = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.76, 4.98, 4.0, 8)), darkWallMat);
    innerBunker.position.y = 2.52;
    interiorGroup.add(innerBunker);

    const deckMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.5 }));
    const floorDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.9, 4.9, 0.08, 8)), deckMat);
    floorDisc.position.y = 0.48;
    interiorGroup.add(floorDisc);

    const floorTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.6, 0.07, 6, 8)), accentMat);
    floorTrim.rotation.x = Math.PI / 2;
    floorTrim.position.y = 0.53;
    interiorGroup.add(floorTrim);

    // Central Holographic Map Table
    const tablePedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.32, 0.88, 8)), baseMat);
    tablePedestal.position.y = 0.96;
    interiorGroup.add(tablePedestal);

    const holoGroup = new THREE.Group();
    holoGroup.position.y = 1.95;
    const holoMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        wireframe: true,
      }),
    );
    const holoPlanet = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.55, 1)), holoMat);
    const holoRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.88, 0.04, 6, 20)), accentMat);
    holoRing.rotation.x = Math.PI * 0.35;
    holoGroup.add(holoPlanet, holoRing);
    interiorGroup.add(holoGroup);

    // Curved Back Tactical Consoles & Captain's Chair
    for (const cAng of [-0.65, 0, 0.65]) {
      const cx = Math.sin(cAng) * 3.45;
      const cz = -Math.cos(cAng) * 3.45;
      const consoleBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.92, 0.72)), baseMat);
      consoleBox.position.set(cx, 0.98, cz);
      consoleBox.rotation.y = -cAng;
      const screen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.62, 0.08)), accentMat);
      screen.position.set(cx, 1.72, cz);
      screen.rotation.y = -cAng;
      interiorGroup.add(consoleBox, screen);
    }

    const interiorLight = new THREE.PointLight('#fde68a', 3.4, 18, 1.2);
    interiorLight.position.set(0, 3.9, 0);
    interiorLight.visible = false;
    interiorGroup.add(interiorLight);
    group.add(interiorGroup);

    interior = {
      floorY: 0.52,
      walkRadius: 3.45,
      centerObstacleRadius: 1.35,
      entryLocalX: 0,
      entryLocalZ: 3.0,
      interiorGroup,
      interiorLight,
      interiorAnimPart: holoGroup,
    };
  } else if (type === 'science_hab_pod') {
    // Science Lab Pod: clinical white research bay with glowing specimen containment tanks & refinery centrifuge
    const widePad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.65, 0.36, 12)), baseMat);
    widePad.position.y = 0.26;
    group.add(widePad);

    const mainDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(5.05, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hullMat,
    );
    mainDome.position.y = 0.5;
    group.add(mainDome);

    const sideDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.9, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      windowGlassMat,
    );
    sideDome.position.set(6.2, 0.5, -0.6);
    group.add(sideDome);

    const visor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.12, 5.12, 0.9, 16, 1, true, -0.42, 0.84)),
      windowGlassMat,
    );
    visor.position.y = 2.6;
    group.add(visor);

    const ramp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.24, 2.2)), accentMat);
    ramp.position.set(0, 0.38, 6.2);
    ramp.rotation.x = 0.2;
    group.add(ramp);

    const scanner = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.85, 0)), accentMat);
    scanner.position.set(0, 5.9, 0);
    group.add(scanner);
    animPart = scanner;

    // --- DISTINCT INTERIOR: Xenobiology & Refining Lab ---
    const interiorGroup = new THREE.Group();
    const labWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ecfeff',
        roughness: 0.32,
        metalness: 0.2,
        side: THREE.BackSide,
      }),
    );
    const innerLab = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(4.88, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      labWallMat,
    );
    innerLab.position.y = 0.5;
    interiorGroup.add(innerLab);

    const labFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.35 }));
    const floorDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.88, 4.88, 0.08, 24)), labFloorMat);
    floorDisc.position.y = 0.48;
    interiorGroup.add(floorDisc);

    // Twin Tall Specimen Containment Cylinders with suspended alien cores
    const specMatA = trackMat(new THREE.MeshBasicMaterial({ color: '#22d3ee' }));
    const specMatB = trackMat(new THREE.MeshBasicMaterial({ color: '#e879f9' }));
    for (const [sx, sMat] of [[-2.95, specMatA], [2.95, specMatB]] as const) {
      const capBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 0.35, 12)), baseMat);
      capBot.position.set(sx, 0.68, -2.0);
      const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 2.2, 12)), windowGlassMat);
      tube.position.set(sx, 1.95, -2.0);
      const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), sMat);
      core.position.set(sx, 1.95, -2.0);
      const capTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.7, 0.66, 0.28, 12)), baseMat);
      capTop.position.set(sx, 3.15, -2.0);
      interiorGroup.add(capBot, tube, core, capTop);
    }

    // Back Center Xenobiology Analyzer Desk
    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.82, 0.95)), hullMat);
    bench.position.set(0, 0.93, -3.45);
    const analyzerScreen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.85, 0.08)), glassMat);
    analyzerScreen.position.set(0, 1.85, -3.72);
    const microscope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.22, 0.55, 8)), accentMat);
    microscope.position.set(-0.65, 1.62, -3.35);
    interiorGroup.add(bench, analyzerScreen, microscope);

    // Left-wall Spinning Centrifuge
    const centBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.7, 0.95, 10)), baseMat);
    centBase.position.set(-3.25, 1.0, 0.55);
    const centRotor = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.45, 0)), accentMat);
    centRotor.position.set(-3.25, 1.82, 0.55);
    interiorGroup.add(centBase, centRotor);

    const interiorLight = new THREE.PointLight('#22d3ee', 2.6, 15, 1.3);
    interiorLight.position.set(0, 4.1, 0);
    interiorLight.visible = false;
    interiorGroup.add(interiorLight);
    group.add(interiorGroup);

    interior = {
      floorY: 0.52,
      walkRadius: 3.65,
      centerObstacleRadius: 0,
      entryLocalX: 0,
      entryLocalZ: 3.1,
      interiorGroup,
      interiorLight,
      interiorAnimPart: centRotor,
    };
  } else if (type === 'panoramic_hab_pod') {
    // Sky-Deck Lounge Pod: elevated 360-degree glass sky-deck with wraparound lounge sofa & star telescope
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 3.3, 8));
    for (const [lx, lz] of [
      [-3.1, -3.1],
      [3.1, -3.1],
      [-3.1, 3.1],
      [3.1, 3.1],
    ]) {
      const leg = new THREE.Mesh(legGeo, baseMat);
      leg.position.set(lx, 1.75, lz);
      group.add(leg);
    }

    const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.1, 4.7, 0.52, 16)), hullMat);
    deck.position.y = 3.24;
    group.add(deck);

    const glassWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.78, 4.78, 2.8, 24, 1, true)), windowGlassMat);
    glassWall.position.y = 4.9;
    group.add(glassWall);

    const roof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 5.2, 1.2, 16)), hullMat);
    roof.position.y = 6.85;
    group.add(roof);

    const stair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.25, 5.2)), accentMat);
    stair.position.set(0, 1.75, 4.1);
    stair.rotation.x = -0.64;
    group.add(stair);

    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.4, 0.14, 8, 24)), accentMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 7.8;
    group.add(halo);
    animPart = halo;

    // --- DISTINCT INTERIOR: Elevated 360° Sky-Deck Lounge ---
    const interiorGroup = new THREE.Group();
    const loungeFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.55, metalness: 0.15 }));
    const floorDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.72, 4.72, 0.06, 20)), loungeFloorMat);
    floorDisc.position.y = 3.5;
    interiorGroup.add(floorDisc);

    const innerCeilingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        roughness: 0.45,
        side: THREE.BackSide,
      }),
    );
    const innerCeiling = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 4.85, 1.15, 16)), innerCeilingMat);
    innerCeiling.position.y = 6.72;
    interiorGroup.add(innerCeiling);

    // Central Glass Star-Map Coffee Table
    const tableBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.72, 0.48, 12)), baseMat);
    tableBase.position.y = 3.74;
    const starOrb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 1)), accentMat);
    starOrb.position.y = 4.32;
    interiorGroup.add(tableBase, starOrb);

    // Plush Curved Back Lounge Sofa
    const sofaMat = trackMat(new THREE.MeshStandardMaterial({ color: '#be185d', roughness: 0.85 }));
    for (const sAng of [-0.65, 0, 0.65]) {
      const sx = Math.sin(sAng) * 2.55;
      const sz = -Math.cos(sAng) * 2.55;
      const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.52, 0.92)), sofaMat);
      cushion.position.set(sx, 3.78, sz);
      cushion.rotation.y = -sAng;
      const backrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.62, 0.24)), sofaMat);
      backrest.position.set(Math.sin(sAng) * 2.9, 4.24, -Math.cos(sAng) * 2.9);
      backrest.rotation.y = -sAng;
      interiorGroup.add(cushion, backrest);
    }

    // Brass Astronomical Telescope aimed out the panoramic window
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.85 }));
    const tripod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.48, 1.35, 6)), baseMat);
    tripod.position.set(2.65, 4.18, 1.35);
    const scopeTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 1.65, 10)), brassMat);
    scopeTube.position.set(2.85, 5.05, 1.55);
    scopeTube.rotation.set(Math.PI * 0.35, -0.55, 0);
    interiorGroup.add(tripod, scopeTube);

    const interiorLight = new THREE.PointLight('#fde68a', 2.7, 16, 1.3);
    interiorLight.position.set(0, 6.0, 0);
    interiorLight.visible = false;
    interiorGroup.add(interiorLight);
    group.add(interiorGroup);

    interior = {
      floorY: 3.53,
      walkRadius: 3.65,
      centerObstacleRadius: 1.05,
      entryLocalX: 0,
      entryLocalZ: 3.05,
      interiorGroup,
      interiorLight,
      interiorAnimPart: starOrb,
    };
  } else if (type === 'cryo_hab_pod') {
    // Cryo-Shelter Survival Pod: reinforced frost-vault chamber with central thermal brazier & vertical cryo stasis tubes
    const widePad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.1, 5.6, 0.36, 10)), baseMat);
    widePad.position.y = 0.26;
    group.add(widePad);

    const cryoHullMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        roughness: 0.28,
        metalness: 0.52,
      }),
    );
    const vaultWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.6, 4.95, 3.85, 12)), cryoHullMat);
    vaultWall.position.y = 2.42;
    vaultWall.castShadow = !isSoftwareGl;
    group.add(vaultWall);

    const roofCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 4.7, 0.95, 12)), baseMat);
    roofCap.position.y = 4.82;
    group.add(roofCap);

    for (const rx of [-2.2, 2.2]) {
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.85, 0.16, 8, 24)), accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = rx < 0 ? 1.45 : 3.45;
      group.add(collar);
    }

    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.35, 1.0)), baseMat);
    airlock.position.set(0, 1.4, 5.3);
    group.add(airlock);

    const louver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.35, 1.6)), accentMat);
    louver.position.set(0, 5.45, 0);
    group.add(louver);
    animPart = louver;

    // --- DISTINCT INTERIOR: Thermal Survival & Cryo-Stasis Vault ---
    const interiorGroup = new THREE.Group();
    const frostWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#155e75',
        emissive: '#083344',
        emissiveIntensity: 0.4,
        roughness: 0.42,
        metalness: 0.45,
        side: THREE.BackSide,
      }),
    );
    const innerVault = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.45, 4.78, 3.78, 12)), frostWallMat);
    innerVault.position.y = 2.4;
    interiorGroup.add(innerVault);

    const grateFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.65 }));
    const floorDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.72, 4.72, 0.08, 12)), grateFloorMat);
    floorDisc.position.y = 0.48;
    interiorGroup.add(floorDisc);

    // Central Thermal Plasma Brazier Hearth (warm orange core in the icy chamber)
    const hearthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f97316',
        emissive: '#ea580c',
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );
    const hearthBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.88, 1.05, 0.65, 8)), baseMat);
    hearthBase.position.y = 0.82;
    const plasmaFlame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.55, 0)), hearthMat);
    plasmaFlame.position.y = 1.68;
    interiorGroup.add(hearthBase, plasmaFlame);

    // 4 Vertical Frosted Cryo-Stasis Pods (2 left, 2 right)
    const cryoCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: '#67e8f9' }));
    for (const cx of [-3.05, 3.05]) {
      for (const cz of [-1.45, 0.65]) {
        const podPed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.64, 0.35, 10)), baseMat);
        podPed.position.set(cx, 0.68, cz);
        const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 2.15, 10)), windowGlassMat);
        tube.position.set(cx, 1.9, cz);
        const cryoCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 1.65, 8)), cryoCoreMat);
        cryoCore.position.set(cx, 1.9, cz);
        interiorGroup.add(podPed, tube, cryoCore);
      }
    }

    // Back-wall Med-Kit & Spare Oxygen Tank Rack
    const medCabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 1.35, 0.45)), hullMat);
    medCabinet.position.set(0, 1.65, -3.75);
    const medCrossMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ef4444' }));
    const medCross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.45, 0.08)), medCrossMat);
    medCross.position.set(0, 1.65, -3.5);
    interiorGroup.add(medCabinet, medCross);

    const interiorLight = new THREE.PointLight('#7dd3fc', 3.2, 18, 1.2);
    interiorLight.position.set(0, 3.9, 0);
    interiorLight.visible = false;
    interiorGroup.add(interiorLight);
    group.add(interiorGroup);

    interior = {
      floorY: 0.52,
      walkRadius: 3.35,
      centerObstacleRadius: 1.15,
      entryLocalX: 0,
      entryLocalZ: 2.85,
      interiorGroup,
      interiorLight,
      interiorAnimPart: plasmaFlame,
    };
  } else if (type === 'geothermal_tap' || type === 'ore_crusher' || type === 'seismic_thumper') {
    const gantry = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 2.1, 3.6, 8)), baseMat);
    gantry.position.y = 2.1;
    gantry.castShadow = !isSoftwareGl;
    group.add(gantry);

    const hammer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.55, 3.2, 8)), accentMat);
    hammer.position.y = 3.8;
    group.add(hammer);

    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.8, 0.18, 8, 20)), hullMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.8;
    group.add(collar);
    animPart = hammer;
  } else if (type === 'mineral_refinery_mk2' || type === 'automated_smeltery' || type === 'bio_reactor') {
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 2.1, 3.4, 10)), hullMat);
    tank.position.y = 2.1;
    tank.castShadow = !isSoftwareGl;
    group.add(tank);

    const stackA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.45, 2.6, 8)), baseMat);
    stackA.position.set(-1.3, 3.9, 0.6);
    const stackB = stackA.clone();
    stackB.position.set(1.3, 3.9, -0.6);
    group.add(stackA, stackB);

    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.05, 0.2, 8, 24)), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.6;
    group.add(ring);
    animPart = ring;
  } else if (type === 'stellar_observatory' || type === 'comms_relay_tower' || type === 'orbital_uplink_dish') {
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 1.45, 5.4, 8)), hullMat);
    shaft.position.y = 3.0;
    group.add(shaft);

    const dishGroup = new THREE.Group();
    dishGroup.position.y = 5.9;
    const dish = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(2.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42)),
      accentMat,
    );
    dish.rotation.x = Math.PI * 0.28;
    const emitter = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.45, 0)), glassMat);
    emitter.position.y = 1.4;
    dishGroup.add(dish, emitter);
    group.add(dishGroup);
    animPart = dishGroup;
  } else if (type === 'ion_defense_pylon') {
    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 1.25, 4.8, 6)), baseMat);
    pillar.position.y = 2.7;
    group.add(pillar);

    const arcHead = new THREE.Group();
    arcHead.position.y = 5.5;
    const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.75, 1)), accentMat);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.35, 0.14, 8, 20)), hullMat);
    ring.rotation.x = Math.PI / 3;
    arcHead.add(orb, ring);
    group.add(arcHead);
    animPart = arcHead;
  } else if (type === 'botanical_nursery' || type === 'xenobiology_lab') {
    const hall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.2, 2.8)), hullMat);
    hall.position.y = 1.5;
    group.add(hall);

    const canopy = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      glassMat,
    );
    canopy.position.y = 2.6;
    group.add(canopy);

    const core = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.65, 0)), accentMat);
    core.position.y = 3.4;
    group.add(core);
    animPart = core;
  } else if (type === 'docking_gantry') {
    const padDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.6, 0.36, 12)), baseMat);
    padDeck.position.y = 0.42;
    group.add(padDeck);

    const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.6, 0.28, 8, 20, Math.PI)), accentMat);
    arch.position.y = 0.6;
    group.add(arch);

    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.35, 3.2)), hullMat);
    arm.position.set(0, 4.2, 0);
    group.add(arm);
    animPart = arm;
  } else if (type === 'nanite_workshop' || type === 'water_purifier' || type === 'storm_arrester') {
    const pod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.85, 3.0, 8)), hullMat);
    pod.position.y = 1.9;
    group.add(pod);

    const spinner = new THREE.Group();
    spinner.position.y = 3.8;
    const vaneA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.22, 0.5)), accentMat);
    const vaneB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.22, 3.6)), accentMat);
    spinner.add(vaneA, vaneB);
    group.add(spinner);
    animPart = spinner;
  } else if (type === 'field_armory' || type === 'cargo_depot') {
    const bay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 2.6, 3.4)), hullMat);
    bay.position.y = 1.65;
    bay.castShadow = !isSoftwareGl;
    group.add(bay);

    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.15, 0.35, 3.55)), accentMat);
    trim.position.y = 2.65;
    group.add(trim);
  } else if (type === 'quantum_beacon' || type === 'solar_concentrator') {
    const pedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.7, 2.4, 8)), baseMat);
    pedestal.position.y = 1.5;
    group.add(pedestal);

    const focusGroup = new THREE.Group();
    focusGroup.position.y = 4.1;
    const mirror = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.15, 0)), accentMat);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.9, 0.16, 8, 22)), hullMat);
    ring.rotation.x = Math.PI / 2.4;
    focusGroup.add(mirror, ring);
    group.add(focusGroup);
    animPart = focusGroup;
  } else if (type === 'planet_teleporter') {
    // Interplanetary Stargate Teleporter: hex plinth, twin portal pylons, upright Stargate ring, portal veil & spinning vortex core
    const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.3, 3.85, 0.45, 6)), baseMat);
    plinth.position.y = 0.45;
    plinth.castShadow = !isSoftwareGl;
    group.add(plinth);

    const trimRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.25, 0.14, 8, 28)), accentMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.72;
    group.add(trimRing);

    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 5.2, 0.9)), baseMat);
      pylon.position.set(side * 2.95, 2.95, 0);
      pylon.rotation.z = side * 0.08;
      pylon.castShadow = !isSoftwareGl;
      group.add(pylon);
    }

    const outerGate = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.8, 0.28, 12, 36)), hullMat);
    outerGate.position.y = 3.7;
    group.add(outerGate);

    const innerGlowRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.45, 0.11, 8, 32)), accentMat);
    innerGlowRing.position.y = 3.7;
    group.add(innerGlowRing);

    const portalVeilMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#c084fc',
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const portalVeil = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.38, 28)), portalVeilMat);
    portalVeil.position.y = 3.7;
    group.add(portalVeil);

    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: '#e879f9' }));
    const vortexGroup = new THREE.Group();
    vortexGroup.position.y = 3.7;
    const vortexRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.55, 0.09, 8, 24)), accentMat);
    vortexRing.rotation.x = Math.PI * 0.25;
    const vortexCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.58, 0)), beaconMat);
    vortexGroup.add(vortexRing, vortexCore);
    group.add(vortexGroup);
    animPart = vortexGroup;
  } else if (type === 'timber_watchtower') {
    const timberMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#92400e',
        roughness: 0.82,
        metalness: 0.06,
      }),
    );
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 5.2, 7));
    for (const lx of [-1.35, 1.35]) {
      for (const lz of [-1.35, 1.35]) {
        const leg = new THREE.Mesh(legGeo, timberMat);
        leg.position.set(lx, 2.75, lz);
        leg.castShadow = !isSoftwareGl;
        group.add(leg);
      }
    }
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.36, 3.45)), timberMat);
    deck.position.y = 5.15;
    deck.castShadow = !isSoftwareGl;
    group.add(deck);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 1.75, 6));
    for (const px of [-1.45, 1.45]) {
      for (const pz of [-1.45, 1.45]) {
        const post = new THREE.Mesh(postGeo, timberMat);
        post.position.set(px, 6.15, pz);
        group.add(post);
      }
    }
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.65, 1.35, 4)), hullMat);
    roof.position.y = 7.4;
    roof.rotation.y = Math.PI / 4;
    group.add(roof);

    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: bp.accentColor }));
    const lanternGroup = new THREE.Group();
    lanternGroup.position.y = 6.1;
    const beaconOrb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.5, 0)), beaconMat);
    const vane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.14, 0.28)), accentMat);
    lanternGroup.add(beaconOrb, vane);
    group.add(lanternGroup);
    animPart = lanternGroup;
  } else {
    // Mineral Extractor: heavy industrial gantry, dual ore hoppers, glowing conduit & rotary auger
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.85, 2.7, 2.85)), baseMat);
    frame.position.y = 1.78;
    frame.castShadow = !isSoftwareGl;
    group.add(frame);

    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.15, 0.16, 8, 18)), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 3.15;
    group.add(collar);

    const tankGeo = trackGeo(new THREE.CapsuleGeometry(0.46, 1.65, 4, 10));
    for (const side of [-1, 1]) {
      const tank = new THREE.Mesh(tankGeo, hullMat);
      tank.position.set(side * 1.62, 1.68, 0);
      group.add(tank);

      const gauge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.9, 0.16)), glassMat);
      gauge.position.set(side * 1.62, 1.68, 0.44);
      group.add(gauge);
    }

    const drillGroup = new THREE.Group();
    drillGroup.position.y = 3.0;
    const drillHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.9, 2.35, 6)), accentMat);
    drillHead.rotation.x = Math.PI;
    drillHead.position.y = -0.95;
    drillGroup.add(drillHead);

    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.05, 0.45, 8)), hullMat);
    cap.position.y = 0.25;
    drillGroup.add(cap);

    group.add(drillGroup);
    animPart = drillGroup;
  }

  group.position.set(record.x, record.y, record.z);
  group.rotation.y = record.yaw;

  return {
    record,
    group,
    animPart,
    beaconMat,
    domeBubbleMat,
    interior,
    remainingLifeSec,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
