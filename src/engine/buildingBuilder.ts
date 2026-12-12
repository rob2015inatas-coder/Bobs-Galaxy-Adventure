import * as THREE from 'three';
import {
  BUILDING_BLUEPRINTS,
  PlacedStructureRecord,
  PROTECTION_DOME_DURATION_SEC,
  PROTECTION_DOME_RADIUS,
  StructureType,
} from '../game/building';

export interface BuiltStructure {
  record: PlacedStructureRecord;
  group: THREE.Group;
  animPart?: THREE.Object3D;
  beaconMat?: THREE.MeshBasicMaterial;
  domeBubbleMat?: THREE.MeshBasicMaterial;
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
  const remainingLifeSec =
    record.type === 'protection_dome' ? PROTECTION_DOME_DURATION_SEC : undefined;

  const type: StructureType = record.type;
  if (type === 'hab_pod') {
    // Massive pressurized habitat dome
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(4.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hullMat,
    );
    dome.position.y = 0.5;
    dome.castShadow = !isSoftwareGl;
    group.add(dome);

    // Structural reinforced rib arches over the dome
    const ribGeo = trackGeo(new THREE.TorusGeometry(4.24, 0.14, 8, 24, Math.PI));
    const ribA = new THREE.Mesh(ribGeo, baseMat);
    ribA.position.y = 0.5;
    const ribB = ribA.clone();
    ribB.rotation.y = Math.PI / 2;
    group.add(ribA, ribB);

    // Double-wide airlock bulkhead & extended entry ramp
    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.4, 2.2)), baseMat);
    airlock.position.set(0, 1.4, 3.5);
    group.add(airlock);

    const ramp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.2, 2.0)), accentMat);
    ramp.position.set(0, 0.3, 4.8);
    ramp.rotation.x = 0.22;
    group.add(ramp);

    // Panoramic observation visor windows
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.9, 0.35)), glassMat);
    visor.position.set(0, 2.8, 3.1);
    group.add(visor);

    // Communications satellite dish mast on top
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.25, 3.5, 8)), baseMat);
    mast.position.set(2.2, 4.2, -1.2);
    group.add(mast);

    const dishGroup = new THREE.Group();
    dishGroup.position.set(2.2, 6.0, -1.2);
    const dish = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.4)), accentMat);
    dish.rotation.x = Math.PI / 4;
    dishGroup.add(dish);
    group.add(dishGroup);

    // Auxiliary solar collector wing
    const solarWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.12, 1.8)), hullMat);
    solarWing.position.set(-3.2, 3.2, 0);
    solarWing.rotation.z = -0.35;
    group.add(solarWing);

    beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: bp.accentColor }));
    const tip = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.4, 0)), beaconMat);
    tip.position.set(2.2, 6.9, -1.2);
    group.add(tip);
    animPart = dishGroup;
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
    const bioGlass = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(4.0, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      glassMat,
    );
    bioGlass.position.y = 0.5;
    group.add(bioGlass);

    const frameRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.05, 0.14, 8, 28)), hullMat);
    frameRing.rotation.x = Math.PI / 2;
    frameRing.position.y = 0.65;
    group.add(frameRing);

    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.3, 2.0)), baseMat);
    airlock.position.set(0, 1.35, 3.6);
    group.add(airlock);

    const floraCore = new THREE.Group();
    floraCore.position.y = 0.7;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const bulb = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.65, 0)), accentMat);
      bulb.position.set(Math.cos(a) * 1.8, 1.0, Math.sin(a) * 1.8);
      floraCore.add(bulb);
    }
    group.add(floraCore);
    animPart = floraCore;
  } else if (type === 'command_hab_pod') {
    const bunker = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.4, 3.6, 8)), hullMat);
    bunker.position.y = 2.2;
    bunker.castShadow = !isSoftwareGl;
    group.add(bunker);

    const visor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.92, 3.92, 0.75, 8)), glassMat);
    visor.position.y = 3.0;
    group.add(visor);

    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.3, 2.2)), baseMat);
    airlock.position.set(0, 1.35, 3.6);
    group.add(airlock);

    const radarGroup = new THREE.Group();
    radarGroup.position.set(0, 4.3, 0);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 2.0, 8)), baseMat);
    mast.position.y = 0.9;
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.28, 0.4)), accentMat);
    bar.position.y = 2.0;
    radarGroup.add(mast, bar);
    group.add(radarGroup);
    animPart = radarGroup;
  } else if (type === 'science_hab_pod') {
    const mainDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(3.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hullMat,
    );
    mainDome.position.set(-1.1, 0.5, 0);
    group.add(mainDome);

    const sideDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(2.4, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      glassMat,
    );
    sideDome.position.set(2.3, 0.5, -0.6);
    group.add(sideDome);

    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.6, 1.6)), baseMat);
    bridge.position.set(0.8, 1.3, -0.3);
    group.add(bridge);

    const ramp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.25, 2.2)), accentMat);
    ramp.position.set(-1.1, 0.4, 3.8);
    ramp.rotation.x = 0.2;
    group.add(ramp);

    const scanner = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.82, 0)), accentMat);
    scanner.position.set(-1.1, 4.6, 0);
    group.add(scanner);
    animPart = scanner;
  } else if (type === 'panoramic_hab_pod') {
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 3.2, 8));
    for (const [lx, lz] of [
      [-2.4, -2.4],
      [2.4, -2.4],
      [-2.4, 2.4],
      [2.4, 2.4],
    ]) {
      const leg = new THREE.Mesh(legGeo, baseMat);
      leg.position.set(lx, 1.8, lz);
      group.add(leg);
    }

    const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.1, 3.8, 0.5, 12)), hullMat);
    deck.position.y = 3.2;
    group.add(deck);

    const glassWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 3.6, 2.4, 16)), glassMat);
    glassWall.position.y = 4.6;
    group.add(glassWall);

    const roof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 4.2, 1.1, 12)), hullMat);
    roof.position.y = 6.3;
    group.add(roof);

    const stair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.25, 4.4)), accentMat);
    stair.position.set(0, 1.7, 3.4);
    stair.rotation.x = -0.68;
    group.add(stair);

    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.2, 0.14, 8, 24)), accentMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 7.2;
    group.add(halo);
    animPart = halo;
  } else if (type === 'cryo_hab_pod') {
    const hull = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.5, 2.5, 6.2, 12)), hullMat);
    hull.rotation.z = Math.PI / 2;
    hull.position.y = 2.4;
    hull.castShadow = !isSoftwareGl;
    group.add(hull);

    for (const rx of [-2.0, 0, 2.0]) {
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.6, 0.18, 8, 20)), baseMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(rx, 2.4, 0);
      group.add(collar);
    }

    const airlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.2, 1.8)), baseMat);
    airlock.position.set(0, 1.35, 2.8);
    group.add(airlock);

    const louver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.35, 1.6)), accentMat);
    louver.position.set(0, 5.1, 0);
    group.add(louver);
    animPart = louver;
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
    remainingLifeSec,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
