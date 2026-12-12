import * as THREE from 'three';
import {
  CANOPY_OPTIONS,
  getEngineSpec,
  getPaintPalette,
  ShipCustomization,
} from '../game/shipConfig';

/**
 * Composite multi-part procedural starship & articulated astronaut explorer builder.
 * Uses procedural aerospace panel CanvasTextures, LatheGeometry nose cones/nozzles,
 * ExtrudeGeometry beveled hulls/wings/fins, TubeGeometry conduits, and MeshPhysicalMaterial
 * clearcoat/iridescent paints & canopy glass.
 */

export interface BuiltShip {
  root: THREE.Group;
  thrusterFlames: THREE.Mesh[];
  engineGlowMaterial: THREE.MeshBasicMaterial;
  dispose: () => void;
}

let cachedPanelTexture: THREE.CanvasTexture | null = null;

function getShipPanelTexture(): THREE.CanvasTexture | null {
  if (cachedPanelTexture) return cachedPanelTexture;
  if (typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base bright neutral tint so material.color remains true and vivid
  ctx.fillStyle = '#f3f6fa';
  ctx.fillRect(0, 0, size, size);

  // Subtle aerospace plating shade variation
  ctx.fillStyle = '#e5ebf3';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);

  ctx.fillStyle = '#edf2f7';
  ctx.fillRect(12, 12, 104, 104);
  ctx.fillRect(140, 140, 104, 104);

  // Crisp panel seam lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, size);
  ctx.moveTo(0, 128);
  ctx.lineTo(size, 128);
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.moveTo(128, 192);
  ctx.lineTo(size, 192);
  ctx.stroke();

  // Recessed micro-rivets along panel corners
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  const rivetCoords = [
    [10, 10], [118, 10], [10, 54], [118, 54],
    [10, 74], [118, 74], [10, 118], [118, 118],
    [138, 138], [246, 138], [138, 246], [246, 246],
  ];
  for (const [rx, ry] of rivetCoords) {
    ctx.fillRect(rx - 1.5, ry - 1.5, 3, 3);
  }

  // Subtle louver cooling slits
  ctx.fillStyle = 'rgba(30, 41, 59, 0.16)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(156, 32 + i * 11, 72, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  cachedPanelTexture = tex;
  return tex;
}

function createExtrudedWing(
  points: Array<[number, number]>,
  depth: number,
  bevel = 0.045,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function buildCustomStarship(
  config: ShipCustomization,
  hullBumpMap: THREE.Texture,
  isSoftwareGl: boolean,
): BuiltShip {
  const root = new THREE.Group();
  const palette = getPaintPalette(config.paint);
  const engineSpec = getEngineSpec(config.engine);
  const panelTex = getShipPanelTexture();

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const thrusterFlames: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const isIridescentPaint =
    config.paint === 'aurora_borealis' ||
    config.paint === 'starlight_pearl' ||
    config.paint === 'neon_cyber';

  // Materials with calibrated roughness/metalness contrast (>= 0.25 delta) + clearcoat
  const primaryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.primary,
      roughness: palette.roughness ?? 0.26,
      metalness: palette.metalness,
      clearcoat: palette.clearcoat ?? 0.75,
      clearcoatRoughness: 0.14,
      iridescence: isIridescentPaint ? 0.65 : 0.08,
      iridescenceIOR: 1.35,
      map: panelTex ?? undefined,
      bumpMap: hullBumpMap,
      bumpScale: 0.03,
    }),
  );

  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.secondary,
      roughness: 0.56,
      metalness: 0.24,
      map: panelTex ?? undefined,
      bumpMap: hullBumpMap,
      bumpScale: 0.018,
    }),
  );

  const accentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.accent,
      roughness: 0.18,
      metalness: 0.84,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    }),
  );

  const darkFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.78,
      metalness: 0.44,
    }),
  );

  const trimEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: engineSpec.color,
      emissive: engineSpec.color,
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );

  const canopySpec = CANOPY_OPTIONS.find((c) => c.id === config.canopyTint) ?? CANOPY_OPTIONS[0];
  const isIridescentCanopy =
    config.canopyTint === 'iridescent' ||
    config.canopyTint === 'amethyst' ||
    config.canopyTint === 'plasma_cyan';
  const canopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: canopySpec.color,
      emissive:
        config.canopyTint === 'ruby_laser' || config.canopyTint === 'plasma_cyan'
          ? canopySpec.color
          : '#000000',
      emissiveIntensity: 0.16,
      roughness: 0.05,
      metalness: config.canopyTint === 'obsidian_gold' || config.canopyTint === 'solar_gold' ? 0.45 : 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: isIridescentCanopy ? 0.85 : 0.22,
      transmission: isSoftwareGl ? 0 : 0.74,
      transparent: true,
      opacity: isSoftwareGl ? 0.62 : 0.92,
      ior: 1.54,
    }),
  );

  const decalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: palette.accent,
      roughness: 0.2,
      metalness: 0.82,
      clearcoat: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const engineGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: engineSpec.color,
      transparent: true,
      opacity: 0.94,
    }),
  );

  const flameCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.92,
    }),
  );

  const navPortMat = trackMat(new THREE.MeshBasicMaterial({ color: '#f59e0b' }));
  const navStarboardMat = trackMat(new THREE.MeshBasicMaterial({ color: '#22d3ee' }));

  const addSideIntakes = (xOffset: number, yOffset: number, zCenter: number, scale = 1) => {
    const intakeCowlGeo = trackGeo(
      createExtrudedWing(
        [
          [-0.18 * scale, -0.85 * scale],
          [0.2 * scale, -0.75 * scale],
          [0.24 * scale, 0.85 * scale],
          [-0.18 * scale, 0.85 * scale],
        ],
        0.34 * scale,
        0.04,
      ),
    );
    const ventGeo = trackGeo(new THREE.BoxGeometry(0.24 * scale, 0.2 * scale, 0.08 * scale));
    const lipGeo = trackGeo(new THREE.BoxGeometry(0.32 * scale, 0.28 * scale, 0.09 * scale));
    for (const side of [-1, 1]) {
      const cowl = new THREE.Mesh(intakeCowlGeo, secondaryMat);
      cowl.scale.x = side;
      cowl.position.set(side * xOffset, yOffset + 0.17 * scale, zCenter);
      cowl.castShadow = !isSoftwareGl;
      root.add(cowl);

      const lip = new THREE.Mesh(lipGeo, darkFrameMat);
      lip.position.set(side * xOffset, yOffset, zCenter - 0.82 * scale);
      root.add(lip);

      const vent = new THREE.Mesh(ventGeo, trimEmissiveMat);
      vent.position.set(side * xOffset, yOffset, zCenter - 0.85 * scale);
      root.add(vent);
    }
  };

  // 1. PRIMARY FUSELAGE SILHOUETTE (Ship forward = -Z)
  if (config.hull === 'dart') {
    const lathePts = [
      new THREE.Vector2(0.0, 3.45),
      new THREE.Vector2(0.24, 2.45),
      new THREE.Vector2(0.54, 0.95),
      new THREE.Vector2(0.72, -0.75),
      new THREE.Vector2(0.6, -2.1),
      new THREE.Vector2(0.0, -2.25),
    ];
    const fuselageGeo = trackGeo(new THREE.LatheGeometry(lathePts, 18));
    fuselageGeo.rotateX(-Math.PI / 2);
    fuselageGeo.scale(1.16, 0.72, 1.0);
    const fuselage = new THREE.Mesh(fuselageGeo, primaryMat);
    fuselage.castShadow = !isSoftwareGl;
    fuselage.receiveShadow = !isSoftwareGl;
    root.add(fuselage);

    addSideIntakes(0.78, -0.02, 0.35, 0.92);
  } else if (config.hull === 'explorer') {
    const fuselageGeo = trackGeo(new THREE.CapsuleGeometry(0.66, 2.55, 10, 18));
    fuselageGeo.rotateX(Math.PI / 2);
    fuselageGeo.scale(1.12, 0.84, 1.0);
    const fuselage = new THREE.Mesh(fuselageGeo, primaryMat);
    fuselage.castShadow = !isSoftwareGl;
    root.add(fuselage);

    // Forward parabolic scanner dish + glowing emitter spike
    const dishGeo = trackGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.22, 0.06),
      new THREE.Vector2(0.48, 0.24),
    ], 18));
    dishGeo.rotateX(-Math.PI / 2);
    const dish = new THREE.Mesh(dishGeo, accentMat);
    dish.position.set(0, -0.04, -2.02);
    root.add(dish);

    const probeTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 8)), trimEmissiveMat);
    probeTip.position.set(0, -0.04, -2.3);
    root.add(probeTip);

    addSideIntakes(0.8, 0.0, 0.3, 0.95);
  } else if (config.hull === 'hauler') {
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-0.88, -0.52);
    bodyShape.lineTo(0.88, -0.52);
    bodyShape.lineTo(0.66, 0.64);
    bodyShape.lineTo(-0.66, 0.64);
    bodyShape.closePath();

    const fuselageGeo = trackGeo(
      new THREE.ExtrudeGeometry(bodyShape, {
        depth: 3.9,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.14,
        bevelSegments: 3,
      }),
    );
    fuselageGeo.center();
    const fuselage = new THREE.Mesh(fuselageGeo, primaryMat);
    fuselage.castShadow = !isSoftwareGl;
    root.add(fuselage);

    const noseGeo = trackGeo(
      createExtrudedWing(
        [
          [-0.64, -0.62],
          [0.64, -0.62],
          [0.48, 0.6],
          [-0.48, 0.6],
        ],
        0.68,
        0.07,
      ),
    );
    const nose = new THREE.Mesh(noseGeo, secondaryMat);
    nose.position.set(0, 0.32, -2.28);
    nose.castShadow = !isSoftwareGl;
    root.add(nose);

    addSideIntakes(1.06, 0.02, 0.2, 1.08);
  } else if (config.hull === 'corsair' || config.hull === 'valkyrie') {
    const isValk = config.hull === 'valkyrie';
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0, -2.85);
    bodyShape.lineTo(isValk ? 0.74 : 0.94, -0.32);
    bodyShape.lineTo(isValk ? 0.58 : 0.78, 1.85);
    bodyShape.lineTo(0, 2.08);
    bodyShape.lineTo(isValk ? -0.58 : -0.78, 1.85);
    bodyShape.lineTo(isValk ? -0.74 : -0.94, -0.32);
    bodyShape.closePath();

    const fuselageGeo = trackGeo(
      new THREE.ExtrudeGeometry(bodyShape, {
        depth: isValk ? 0.42 : 0.56,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.09,
        bevelSegments: 3,
      }),
    );
    fuselageGeo.rotateX(Math.PI / 2);
    fuselageGeo.translate(0, 0.24, 0.15);
    const fuselage = new THREE.Mesh(fuselageGeo, primaryMat);
    fuselage.castShadow = !isSoftwareGl;
    root.add(fuselage);

    const spineGeo = trackGeo(
      createExtrudedWing(
        [
          [-0.14, -1.55],
          [0.14, -1.55],
          [0.24, 1.75],
          [-0.24, 1.75],
        ],
        0.24,
        0.04,
      ),
    );
    const spine = new THREE.Mesh(spineGeo, secondaryMat);
    spine.position.set(0, 0.4, 0.15);
    root.add(spine);

    addSideIntakes(isValk ? 0.8 : 0.96, 0.0, 0.4, 0.9);
  } else if (config.hull === 'behemoth' || config.hull === 'phoenix') {
    const isPhoenix = config.hull === 'phoenix';
    const hullProfile = new THREE.Shape();
    const hw = isPhoenix ? 0.78 : 0.94;
    hullProfile.moveTo(0, -2.55);
    hullProfile.lineTo(hw * 0.72, -1.95);
    hullProfile.lineTo(hw, -0.45);
    hullProfile.lineTo(hw * 0.92, 1.85);
    hullProfile.lineTo(0, 2.15);
    hullProfile.lineTo(-hw * 0.92, 1.85);
    hullProfile.lineTo(-hw, -0.45);
    hullProfile.lineTo(-hw * 0.72, -1.95);
    hullProfile.closePath();

    const mainGeo = trackGeo(
      new THREE.ExtrudeGeometry(hullProfile, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.1,
        bevelSegments: 3,
      }),
    );
    mainGeo.rotateX(Math.PI / 2);
    mainGeo.translate(0, 0.36, 0.1);
    const mainBody = new THREE.Mesh(mainGeo, primaryMat);
    mainBody.castShadow = !isSoftwareGl;
    root.add(mainBody);

    for (const side of [-1, 1]) {
      const sponson = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.4, 2.65, 8, 14)),
        secondaryMat,
      );
      sponson.rotation.x = Math.PI / 2;
      sponson.position.set(side * (isPhoenix ? 0.98 : 1.15), -0.02, 0.15);
      sponson.castShadow = !isSoftwareGl;
      root.add(sponson);

      const intakeGlow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 12)), trimEmissiveMat);
      intakeGlow.rotation.x = Math.PI / 2;
      intakeGlow.position.set(side * (isPhoenix ? 0.98 : 1.15), -0.02, -1.25);
      root.add(intakeGlow);
    }

    const browGeo = trackGeo(
      createExtrudedWing(
        [
          [-0.68, -0.48],
          [0.68, -0.48],
          [0.54, 0.56],
          [-0.54, 0.56],
        ],
        0.18,
        0.05,
      ),
    );
    const brow = new THREE.Mesh(browGeo, accentMat);
    brow.position.set(0, 0.54, -1.55);
    root.add(brow);
  } else if (config.hull === 'spectre' || config.hull === 'interceptor_mk2') {
    const isStealth = config.hull === 'spectre';
    const lathePts = [
      new THREE.Vector2(0.0, 3.25),
      new THREE.Vector2(0.36, 2.15),
      new THREE.Vector2(0.84, 0.55),
      new THREE.Vector2(0.76, -1.55),
      new THREE.Vector2(0.0, -2.05),
    ];
    const fuselageGeo = trackGeo(new THREE.LatheGeometry(lathePts, isStealth ? 6 : 8));
    fuselageGeo.rotateX(-Math.PI / 2);
    fuselageGeo.scale(1.22, 0.54, 1.0);
    const fuselage = new THREE.Mesh(fuselageGeo, primaryMat);
    fuselage.castShadow = !isSoftwareGl;
    root.add(fuselage);

    addSideIntakes(0.76, 0.0, 0.25, 0.95);
  } else if (config.hull === 'nebula_cruiser' || config.hull === 'zenith_strikecraft') {
    const isZenith = config.hull === 'zenith_strikecraft';
    const coreHull = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(isZenith ? 0.56 : 0.72, 3.2, 10, 18)),
      primaryMat,
    );
    coreHull.rotation.x = Math.PI / 2;
    coreHull.scale.set(1.28, 0.75, 1.0);
    coreHull.castShadow = !isSoftwareGl;
    root.add(coreHull);

    const haloRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(isZenith ? 0.98 : 1.1, 0.085, 10, 32)),
      accentMat,
    );
    haloRing.position.set(0, 0.05, 0.85);
    root.add(haloRing);

    const haloGlow = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(isZenith ? 0.98 : 1.1, 0.03, 8, 32)),
      trimEmissiveMat,
    );
    haloGlow.position.set(0, 0.05, 0.85);
    root.add(haloGlow);

    const noseLance = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.34, 1.95, 10)),
      secondaryMat,
    );
    noseLance.rotation.x = -Math.PI / 2;
    noseLance.position.set(0, 0.0, -2.48);
    root.add(noseLance);
  } else if (config.hull === 'solar_sailor') {
    const lathePts = [
      new THREE.Vector2(0.0, 3.4),
      new THREE.Vector2(0.32, 2.2),
      new THREE.Vector2(0.68, 0.65),
      new THREE.Vector2(0.62, -1.75),
      new THREE.Vector2(0.0, -2.1),
    ];
    const fuselageGeo = trackGeo(new THREE.LatheGeometry(lathePts, 16));
    fuselageGeo.rotateX(-Math.PI / 2);
    fuselageGeo.scale(1.15, 0.78, 1.0);
    const fuselage = new THREE.Mesh(fuselageGeo, primaryMat);
    fuselage.castShadow = !isSoftwareGl;
    root.add(fuselage);

    // Twin sleek bow outrigger spars + golden astrolabe keel ring
    for (const side of [-1, 1]) {
      const spar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.05, 1.55, 8)), accentMat);
      spar.rotation.set(Math.PI * 0.48, 0, side * 0.16);
      spar.position.set(side * 0.44, 0.04, -1.78);
      root.add(spar);

      const bowNode = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), trimEmissiveMat);
      bowNode.position.set(side * 0.32, 0.08, -2.52);
      root.add(bowNode);
    }
    const bowRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.045, 8, 24)), accentMat);
    bowRing.position.set(0, 0.02, -1.72);
    root.add(bowRing);
  } else if (config.hull === 'hammerhead') {
    const core = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.6, 2.9, 8, 16)),
      primaryMat,
    );
    core.rotation.x = Math.PI / 2;
    core.scale.set(1.18, 0.72, 1.0);
    core.castShadow = !isSoftwareGl;
    root.add(core);

    // Broad Hammerhead T-prow bridge
    const prowGeo = trackGeo(
      createExtrudedWing(
        [
          [-1.55, -0.52],
          [1.55, -0.52],
          [1.22, 0.38],
          [-1.22, 0.38],
        ],
        0.44,
        0.08,
      ),
    );
    const prow = new THREE.Mesh(prowGeo, secondaryMat);
    prow.position.set(0, 0.22, -2.05);
    prow.castShadow = !isSoftwareGl;
    root.add(prow);

    const prowVisor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.1, 0.12)), trimEmissiveMat);
    prowVisor.position.set(0, 0.04, -2.55);
    root.add(prowVisor);

    addSideIntakes(0.86, 0.02, 0.45, 0.95);
  } else if (config.hull === 'razorwing') {
    // Split twin-needle prongs flanking glowing central lance
    const centerPod = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.56, 2.2, 8, 16)),
      primaryMat,
    );
    centerPod.rotation.x = Math.PI / 2;
    centerPod.scale.set(1.12, 0.72, 1.0);
    centerPod.castShadow = !isSoftwareGl;
    root.add(centerPod);

    const prongGeo = trackGeo(
      createExtrudedWing(
        [
          [0, -2.55],
          [0.24, -0.6],
          [0.22, 1.2],
          [-0.08, 1.2],
        ],
        0.26,
        0.04,
      ),
    );
    for (const side of [-1, 1]) {
      const prong = new THREE.Mesh(prongGeo, secondaryMat);
      prong.scale.x = side;
      prong.position.set(side * 0.46, 0.14, -0.45);
      prong.castShadow = !isSoftwareGl;
      root.add(prong);
    }

    const coreSpear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 2.2, 8)), trimEmissiveMat);
    coreSpear.rotation.x = -Math.PI / 2;
    coreSpear.position.set(0, 0.04, -2.15);
    root.add(coreSpear);
  } else if (config.hull === 'monolith_ark') {
    const lowerGeo = trackGeo(
      createExtrudedWing(
        [
          [-0.96, -2.2],
          [0.96, -2.2],
          [1.15, 1.65],
          [-1.15, 1.65],
        ],
        0.52,
        0.1,
      ),
    );
    const lowerDeck = new THREE.Mesh(lowerGeo, primaryMat);
    lowerDeck.position.set(0, 0.24, 0.15);
    lowerDeck.castShadow = !isSoftwareGl;
    root.add(lowerDeck);

    const upperGeo = trackGeo(
      createExtrudedWing(
        [
          [-0.58, -1.4],
          [0.58, -1.4],
          [0.72, 1.45],
          [-0.72, 1.45],
        ],
        0.34,
        0.07,
      ),
    );
    const upperDeck = new THREE.Mesh(upperGeo, secondaryMat);
    upperDeck.position.set(0, 0.52, 0.25);
    root.add(upperDeck);

    addSideIntakes(1.16, 0.02, 0.1, 1.0);
  } else {
    // Exotic Needle Sphere Pod
    const podGeo = trackGeo(new THREE.SphereGeometry(0.86, 24, 18));
    podGeo.scale(0.92, 0.92, 1.48);
    const pod = new THREE.Mesh(podGeo, primaryMat);
    pod.castShadow = !isSoftwareGl;
    root.add(pod);

    const needleGeo = trackGeo(new THREE.ConeGeometry(0.24, 2.95, 16));
    needleGeo.rotateX(-Math.PI / 2);
    const needle = new THREE.Mesh(needleGeo, accentMat);
    needle.position.set(0, 0, -2.25);
    needle.castShadow = !isSoftwareGl;
    root.add(needle);

    const sailGeo = trackGeo(
      createExtrudedWing(
        [
          [0, 0],
          [1.68, 0.42],
          [2.48, 2.15],
          [0.95, 2.25],
        ],
        0.09,
        0.035,
      ),
    );
    sailGeo.rotateZ(Math.PI / 2);
    const sail = new THREE.Mesh(sailGeo, secondaryMat);
    sail.position.set(0.04, 0.45, -0.4);
    root.add(sail);
  }

  // 1B. 3D NOSE ART EMBLEM DECALS ON FORWARD HULL
  if (config.noseArt !== 'none') {
    const isTallHull =
      config.hull === 'hauler' ||
      config.hull === 'behemoth' ||
      config.hull === 'phoenix' ||
      config.hull === 'monolith_ark';
    const noseY = isTallHull ? 0.54 : 0.31;
    if (config.noseArt === 'chevron') {
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.045, 0.78)), decalMat);
        leg.position.set(side * 0.2, noseY, -1.55);
        leg.rotation.y = side * 0.46;
        root.add(leg);
      }
    } else if (config.noseArt === 'stripe') {
      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.045, 1.7)), decalMat);
      stripe.position.set(0, noseY, -1.35);
      root.add(stripe);
    } else if (config.noseArt === 'star') {
      const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.25, 0)), decalMat);
      star.scale.set(1.25, 0.16, 1.25);
      star.position.set(0, noseY, -1.55);
      root.add(star);
    } else if (config.noseArt === 'twin_fang') {
      for (const side of [-1, 1]) {
        const fang = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.095, 0.96, 4)), decalMat);
        fang.rotation.x = -Math.PI / 2;
        fang.position.set(side * 0.24, noseY, -1.65);
        root.add(fang);
      }
    } else if (config.noseArt === 'atlas_crest') {
      const diamond = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.29, 0.29, 0.045, 4)), decalMat);
      diamond.position.set(0, noseY, -1.55);
      root.add(diamond);
      const innerOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 8)), trimEmissiveMat);
      innerOrb.scale.set(1, 0.45, 1);
      innerOrb.position.set(0, noseY + 0.02, -1.55);
      root.add(innerOrb);
    } else if (config.noseArt === 'nova_ring') {
      const nRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.25, 0.05, 8, 22)), decalMat);
      nRing.rotation.x = Math.PI / 2;
      nRing.position.set(0, noseY, -1.55);
      root.add(nRing);
    } else if (config.noseArt === 'viper_stripes') {
      for (const side of [-1, 1]) {
        const vStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.045, 1.55)), decalMat);
        vStripe.position.set(side * 0.16, noseY, -1.35);
        root.add(vStripe);
      }
    } else if (config.noseArt === 'shark_teeth') {
      for (let i = 0; i < 3; i++) {
        for (const side of [-1, 1]) {
          const tooth = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.075, 0.34, 4)), decalMat);
          tooth.rotation.set(-Math.PI / 2, side * 0.35, 0);
          tooth.position.set(side * (0.34 + i * 0.06), noseY - 0.1, -1.85 + i * 0.38);
          root.add(tooth);
        }
      }
    } else if (config.noseArt === 'phoenix_wings') {
      const wingCrestGeo = trackGeo(
        createExtrudedWing(
          [
            [0.04, 0.0],
            [0.48, 0.36],
            [0.36, 0.54],
            [0.04, 0.24],
          ],
          0.04,
          0.015,
        ),
      );
      for (const side of [-1, 1]) {
        const wCrest = new THREE.Mesh(wingCrestGeo, decalMat);
        wCrest.scale.x = side;
        wCrest.position.set(0, noseY + 0.02, -1.68);
        root.add(wCrest);
      }
    } else if (config.noseArt === 'solar_compass') {
      const outer = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.035, 8, 24)), decalMat);
      outer.rotation.x = Math.PI / 2;
      outer.position.set(0, noseY, -1.55);
      root.add(outer);
      for (const rot of [0, Math.PI / 2]) {
        const needleBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.04, 0.68)), trimEmissiveMat);
        needleBar.position.set(0, noseY + 0.015, -1.55);
        needleBar.rotation.y = rot;
        root.add(needleBar);
      }
    } else if (config.noseArt === 'cyber_grid') {
      for (const side of [-1, 1]) {
        const trace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.035, 1.55)), trimEmissiveMat);
        trace.position.set(side * 0.22, noseY, -1.42);
        trace.rotation.y = side * 0.1;
        root.add(trace);
      }
      const node = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 6)), decalMat);
      node.position.set(0, noseY + 0.01, -1.68);
      root.add(node);
    }
  }

  // 2. COCKPIT COAMING COLLAR, GLASS CANOPY, HOLOGRAPHIC HUD & PILOT SILHOUETTE
  const canopyFrameGeo = trackGeo(new THREE.TorusGeometry(0.46, 0.06, 10, 26));
  canopyFrameGeo.rotateX(Math.PI / 2);
  canopyFrameGeo.scale(0.96, 1.0, 1.9);
  const canopyFrame = new THREE.Mesh(canopyFrameGeo, darkFrameMat);
  canopyFrame.position.set(0, 0.35, -0.34);
  root.add(canopyFrame);

  const rollHoopGeo = trackGeo(new THREE.TorusGeometry(0.27, 0.038, 8, 18, Math.PI));
  const rollHoop = new THREE.Mesh(rollHoopGeo, accentMat);
  rollHoop.position.set(0, 0.39, -0.02);
  root.add(rollHoop);

  const canopyGeo = trackGeo(new THREE.SphereGeometry(0.47, 22, 14));
  canopyGeo.scale(0.88, 0.68, 1.85);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.41, -0.34);
  root.add(canopy);

  // Pilot helmet, shoulders & holographic HUD dash tucked inside canopy
  const shoulders = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.16, 0.22)), secondaryMat);
  shoulders.position.set(0, 0.28, -0.2);
  root.add(shoulders);

  const helmet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 14, 12)), secondaryMat);
  helmet.position.set(0, 0.43, -0.22);
  root.add(helmet);

  const visorRing = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
    accentMat,
  );
  visorRing.position.set(0, 0.43, -0.28);
  visorRing.rotation.x = -Math.PI / 2;
  root.add(visorRing);

  const dashGlow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.09, 0.04)),
    trimEmissiveMat,
  );
  dashGlow.position.set(0, 0.36, -0.72);
  dashGlow.rotation.x = -0.35;
  root.add(dashGlow);

  // 3. VENTRAL LANDING KEEL, INTAKE & COOLING CONDUITS
  const intakeGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.24, 1.5));
  const intake = new THREE.Mesh(intakeGeo, darkFrameMat);
  intake.position.set(0, -0.31, -0.55);
  root.add(intake);

  for (const side of [-1, 1]) {
    const skid = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.13, 0.1, 1.98)),
      darkFrameMat,
    );
    skid.position.set(side * 0.44, -0.48, 0.15);
    root.add(skid);

    const conduitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.56, 0.06, -0.7),
      new THREE.Vector3(side * 0.7, 0.1, 0.32),
      new THREE.Vector3(side * 0.48, 0.06, 1.68),
    ]);
    const conduitGeo = trackGeo(new THREE.TubeGeometry(conduitCurve, 14, 0.052, 8, false));
    const conduit = new THREE.Mesh(conduitGeo, accentMat);
    root.add(conduit);
  }

  // 4. SECONDARY READ: 16 WING ARCHITECTURES + LEADING EDGE TRIM + NAVIGATION BEACONS
  const beaconGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 8));
  if (config.wings === 'delta') {
    const wingGeo = trackGeo(
      createExtrudedWing(
        [
          [0.42, -0.92],
          [3.18, 1.15],
          [3.18, 1.88],
          [0.42, 1.48],
        ],
        0.11,
      ),
    );
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, secondaryMat);
      wing.scale.x = side;
      wing.position.set(0, 0.02, 0);
      wing.castShadow = !isSoftwareGl;
      root.add(wing);

      const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 0.04, 0.08)), trimEmissiveMat);
      strip.position.set(side * 1.78, 0.03, 0.14);
      strip.rotation.y = -side * 0.64;
      root.add(strip);

      const tip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.125, 1.3, 12)),
        accentMat,
      );
      tip.rotation.x = Math.PI / 2;
      tip.position.set(side * 3.12, 0.0, 1.35);
      root.add(tip);

      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 3.12, 0.0, 0.68);
      root.add(navLight);
    }
  } else if (config.wings === 'gull') {
    const innerGeo = trackGeo(
      createExtrudedWing(
        [
          [0.45, -0.4],
          [1.82, -0.1],
          [1.82, 1.1],
          [0.45, 1.2],
        ],
        0.11,
      ),
    );
    const outerGeo = trackGeo(
      createExtrudedWing(
        [
          [0, -0.1],
          [1.64, 0.7],
          [1.64, 1.34],
          [0, 1.12],
        ],
        0.095,
      ),
    );
    for (const side of [-1, 1]) {
      const inner = new THREE.Mesh(innerGeo, secondaryMat);
      inner.scale.x = side;
      inner.rotation.z = side * 0.24;
      inner.castShadow = !isSoftwareGl;
      root.add(inner);

      const outer = new THREE.Mesh(outerGeo, primaryMat);
      outer.scale.x = side;
      outer.position.set(side * 1.72, 0.41, 0);
      outer.rotation.z = -side * 0.32;
      outer.castShadow = !isSoftwareGl;
      root.add(outer);

      const knuckle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.18, 10)), accentMat);
      knuckle.rotation.x = Math.PI / 2;
      knuckle.position.set(side * 1.74, 0.39, 0.52);
      root.add(knuckle);

      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 3.16, -0.05, 1.0);
      root.add(navLight);
    }
  } else if (config.wings === 'halo') {
    const haloGeo = trackGeo(new THREE.TorusGeometry(2.12, 0.135, 12, 42));
    const halo = new THREE.Mesh(haloGeo, secondaryMat);
    halo.position.set(0, 0.05, 0.75);
    halo.castShadow = !isSoftwareGl;
    root.add(halo);

    const haloTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.12, 0.04, 8, 42)), trimEmissiveMat);
    haloTrim.position.set(0, 0.05, 0.75);
    root.add(haloTrim);

    const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.15, 0.14, 0.58)), darkFrameMat);
    strut.position.set(0, 0.05, 0.75);
    root.add(strut);

    for (const side of [-1, 1]) {
      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 2.12, 0.05, 0.75);
      root.add(navLight);
    }
  } else if (
    config.wings === 'canard' ||
    config.wings === 'swept_back' ||
    config.wings === 'vanguard_fin'
  ) {
    const isCanard = config.wings === 'canard';
    const isVanguard = config.wings === 'vanguard_fin';
    const bladeGeo = trackGeo(
      createExtrudedWing(
        isCanard
          ? [
              [0.45, 0.3],
              [2.88, -1.25],
              [2.88, -0.55],
              [0.45, 1.15],
            ]
          : [
              [0.45, -0.5],
              [3.18, 1.25],
              [2.82, 1.98],
              [0.45, 0.95],
            ],
        0.11,
      ),
    );
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(bladeGeo, secondaryMat);
      wing.scale.x = side;
      wing.rotation.z = isVanguard ? side * 0.28 : 0;
      wing.castShadow = !isSoftwareGl;
      root.add(wing);

      if (isCanard) {
        const foreCanard = new THREE.Mesh(
          trackGeo(
            createExtrudedWing(
              [
                [0.2, -0.25],
                [1.1, 0.15],
                [1.1, 0.45],
                [0.2, 0.25],
              ],
              0.065,
              0.02,
            ),
          ),
          accentMat,
        );
        foreCanard.scale.x = side;
        foreCanard.position.set(side * 0.42, 0.05, -1.25);
        root.add(foreCanard);
      }

      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 2.88, isVanguard ? 0.76 : 0.04, isCanard ? -0.9 : 1.45);
      root.add(navLight);
    }
  } else if (
    config.wings === 'foldable_x' ||
    config.wings === 'tri_fold' ||
    config.wings === 'scissor_wing'
  ) {
    const isScissor = config.wings === 'scissor_wing';
    const foilGeo = trackGeo(
      createExtrudedWing(
        isScissor
          ? [
              [0.42, -0.45],
              [3.05, -0.95],
              [3.05, -0.25],
              [0.42, 0.75],
            ]
          : [
              [0.42, -0.25],
              [2.98, 0.45],
              [2.98, 1.15],
              [0.42, 0.95],
            ],
        0.09,
      ),
    );
    const angles = config.wings === 'tri_fold' ? [0.38, 0.0, -0.52] : [0.32, -0.32];
    for (const side of [-1, 1]) {
      for (const tilt of angles) {
        const foil = new THREE.Mesh(foilGeo, tilt === 0 ? primaryMat : secondaryMat);
        foil.scale.x = side;
        foil.rotation.z = side * tilt;
        foil.castShadow = !isSoftwareGl;
        root.add(foil);
      }
      const cannon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.085, 1.55, 10)), accentMat);
      cannon.rotation.x = Math.PI / 2;
      cannon.position.set(side * 2.78, 0.76, isScissor ? -0.5 : 0.15);
      root.add(cannon);

      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 2.78, 0.76, isScissor ? -1.25 : -0.62);
      root.add(navLight);
    }
  } else if (config.wings === 'solar_sails') {
    const sparGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.062, 2.35, 8));
    const sailGeo = trackGeo(
      createExtrudedWing(
        [
          [0.48, -0.15],
          [2.45, -0.58],
          [2.65, 1.05],
          [0.48, 0.92],
        ],
        0.04,
        0.018,
      ),
    );
    for (const side of [-1, 1]) {
      for (const tilt of [0.38, -0.12]) {
        const sail = new THREE.Mesh(sailGeo, tilt > 0 ? accentMat : secondaryMat);
        sail.scale.x = side;
        sail.rotation.z = side * tilt;
        sail.castShadow = !isSoftwareGl;
        root.add(sail);

        const spar = new THREE.Mesh(sparGeo, darkFrameMat);
        spar.rotation.z = side * (tilt - Math.PI / 2);
        spar.position.set(
          side * (Math.cos(tilt) * 1.48),
          Math.sin(tilt) * 1.48,
          -0.25,
        );
        root.add(spar);
      }
      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * (Math.cos(0.38) * 2.52), Math.sin(0.38) * 2.52, -0.35);
      root.add(navLight);
    }
  } else if (config.wings === 'crescent_ring') {
    const crescentGeo = trackGeo(
      createExtrudedWing(
        [
          [0.42, -0.85],
          [1.85, -0.25],
          [2.95, 0.95],
          [3.15, 2.05],
          [2.25, 1.35],
          [1.25, 0.95],
          [0.42, 1.05],
        ],
        0.1,
        0.04,
      ),
    );
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(crescentGeo, secondaryMat);
      wing.scale.x = side;
      wing.castShadow = !isSoftwareGl;
      root.add(wing);

      const tipFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.65, 0.72)), accentMat);
      tipFin.position.set(side * 3.05, 0.26, 1.45);
      tipFin.rotation.z = -side * 0.22;
      root.add(tipFin);

      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 3.05, 0.56, 1.35);
      root.add(navLight);
    }
  } else if (
    config.wings === 'twin_boomer' ||
    config.wings === 'orbital_strut' ||
    config.wings === 'plasma_pylon' ||
    config.wings === 'quad_pylon'
  ) {
    const boomGeo = trackGeo(new THREE.CapsuleGeometry(0.28, 2.85, 8, 14));
    boomGeo.rotateX(Math.PI / 2);
    const spar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 0.14, 0.78)), darkFrameMat);
    spar.position.set(0, 0, 0.45);
    root.add(spar);

    const heights = config.wings === 'quad_pylon' ? [0.55, -0.45] : [0.04];
    for (const side of [-1, 1]) {
      for (const hy of heights) {
        const boom = new THREE.Mesh(boomGeo, secondaryMat);
        boom.position.set(side * (hy < 0 ? 1.85 : 2.15), hy, 0.15);
        boom.castShadow = !isSoftwareGl;
        root.add(boom);

        if (config.wings === 'plasma_pylon') {
          const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.065, 8, 20)), trimEmissiveMat);
          ring.position.set(side * 2.15, hy, 0.15);
          root.add(ring);
        } else {
          const capCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.9, 12)), accentMat);
          capCone.rotation.x = -Math.PI / 2;
          capCone.position.set(side * (hy < 0 ? 1.85 : 2.15), hy, -1.65);
          root.add(capCone);
        }
      }

      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 2.15, heights[0] + 0.12, -1.2);
      root.add(navLight);
    }
  } else {
    // Heavy armored cargo pylons (beveled instead of plain cube!)
    const pylonGeo = trackGeo(
      createExtrudedWing(
        [
          [-0.55, -1.18],
          [0.55, -1.18],
          [0.64, 1.18],
          [-0.64, 1.18],
        ],
        0.58,
        0.09,
      ),
    );
    const spar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.18, 0.95)), darkFrameMat);
    spar.position.set(0, 0, 0.3);
    root.add(spar);

    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(pylonGeo, secondaryMat);
      pylon.position.set(side * 1.75, 0.28, 0.35);
      pylon.castShadow = !isSoftwareGl;
      root.add(pylon);

      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.72, 1.85)), accentMat);
      stripe.position.set(side * 1.75, 0.02, 0.35);
      root.add(stripe);

      const navLight = new THREE.Mesh(beaconGeo, side < 0 ? navPortMat : navStarboardMat);
      navLight.position.set(side * 1.75, 0.04, -0.92);
      root.add(navLight);
    }
  }

  // 5. ACCENT DETAIL: OPTIONAL TWIN STABILIZER FINS
  if (config.twinFins) {
    const finGeo = trackGeo(
      createExtrudedWing(
        [
          [0, 0],
          [0.98, 0.45],
          [1.28, 1.28],
          [0.35, 1.28],
        ],
        0.075,
        0.03,
      ),
    );
    finGeo.rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(finGeo, accentMat);
      fin.position.set(side * 0.92, 0.18, 0.95);
      fin.rotation.z = -side * 0.22;
      root.add(fin);
    }
  }

  // 5B. TACTICAL & UTILITY MODULES (8 Attachment Options)
  if (config.attachment === 'twin_blasters') {
    const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.07, 1.95, 10));
    barrelGeo.rotateX(Math.PI / 2);
    const shroudGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.95, 10));
    shroudGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const shroud = new THREE.Mesh(shroudGeo, darkFrameMat);
      shroud.position.set(side * 1.38, -0.2, -0.25);
      root.add(shroud);

      const barrel = new THREE.Mesh(barrelGeo, accentMat);
      barrel.position.set(side * 1.38, -0.2, -0.82);
      root.add(barrel);

      const tipGlow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 10)), trimEmissiveMat);
      tipGlow.rotation.x = Math.PI / 2;
      tipGlow.position.set(side * 1.38, -0.2, -1.78);
      root.add(tipGlow);
    }
  } else if (config.attachment === 'radar_dish') {
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.11, 0.55, 10)), darkFrameMat);
    mast.position.set(0, 0.62, 0.72);
    root.add(mast);

    const dishPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.28, 0.06),
      new THREE.Vector2(0.58, 0.24),
    ];
    const dish = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(dishPts, 20)), secondaryMat);
    dish.position.set(0, 0.9, 0.72);
    dish.rotation.x = -0.45;
    root.add(dish);

    const feedHorn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), trimEmissiveMat);
    feedHorn.position.set(0, 1.12, 0.54);
    root.add(feedHorn);
  } else if (config.attachment === 'cargo_pods') {
    const podGeo = trackGeo(new THREE.CapsuleGeometry(0.24, 1.35, 8, 12));
    podGeo.rotateX(Math.PI / 2);
    const bandGeo = trackGeo(new THREE.TorusGeometry(0.255, 0.035, 8, 18));
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(podGeo, secondaryMat);
      pod.position.set(side * 1.15, -0.28, 0.35);
      root.add(pod);

      for (const bz of [-0.15, 0.85]) {
        const band = new THREE.Mesh(bandGeo, accentMat);
        band.position.set(side * 1.15, -0.28, bz);
        root.add(band);
      }
    }
  } else if (config.attachment === 'energy_ring') {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.32, 0.055, 10, 40)), secondaryMat);
    ring.position.set(0, 0.06, 1.48);
    root.add(ring);

    const glowArc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.24, 0.032, 8, 40)), trimEmissiveMat);
    glowArc.position.set(0, 0.06, 1.48);
    root.add(glowArc);

    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
      const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.78, 0.12)), darkFrameMat);
      strut.position.set(Math.cos(ang) * 0.88, 0.06 + Math.sin(ang) * 0.88, 1.48);
      strut.rotation.z = ang + Math.PI / 2;
      root.add(strut);
    }
  } else if (config.attachment === 'missile_racks') {
    const rackGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.28, 1.1));
    const headGeo = trackGeo(new THREE.ConeGeometry(0.06, 0.18, 8));
    headGeo.rotateX(-Math.PI / 2);
    for (const side of [-1, 1]) {
      const rack = new THREE.Mesh(rackGeo, darkFrameMat);
      rack.position.set(side * 1.48, -0.24, 0.3);
      root.add(rack);
      for (const mx of [-0.09, 0.09]) {
        for (const my of [-0.06, 0.06]) {
          const warhead = new THREE.Mesh(headGeo, accentMat);
          warhead.position.set(side * 1.48 + mx, -0.24 + my, -0.32);
          root.add(warhead);
        }
      }
    }
  } else if (config.attachment === 'solar_fins') {
    const panelGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.04, 1.45));
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(panelGeo, primaryMat);
      panel.position.set(side * 1.25, 0.52, 0.65);
      panel.rotation.z = side * 0.55;
      root.add(panel);

      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.055, 0.08)), accentMat);
      trim.position.set(side * 1.25, 0.52, -0.05);
      trim.rotation.z = side * 0.55;
      root.add(trim);
    }
  } else if (config.attachment === 'boost_tanks') {
    const tankGeo = trackGeo(new THREE.CapsuleGeometry(0.18, 1.85, 8, 14));
    tankGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const tank = new THREE.Mesh(tankGeo, primaryMat);
      tank.position.set(side * 0.85, 0.34, 0.72);
      root.add(tank);

      const gauge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.08, 0.95)), trimEmissiveMat);
      gauge.position.set(side * 0.85, 0.51, 0.72);
      root.add(gauge);
    }
  }

  // 6. MULTI-STAGE ENGINE NOZZLES, TURBINE PETALS, PLASMA RINGS & DUAL-CORE PLUMES
  const nozzlePts = [
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.41, 0.25),
    new THREE.Vector2(0.31, 0.64),
  ];
  const nozzleGeo = trackGeo(new THREE.LatheGeometry(nozzlePts, 18));
  nozzleGeo.rotateX(Math.PI / 2);

  const collarGeo = trackGeo(new THREE.TorusGeometry(0.35, 0.045, 8, 18));
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.045, 8, 18));
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.24, 1.72, 12));
  flameGeo.rotateX(Math.PI / 2);
  flameGeo.translate(0, 0, 0.84);

  const coreFlameGeo = trackGeo(new THREE.ConeGeometry(0.11, 1.15, 10));
  coreFlameGeo.rotateX(Math.PI / 2);
  coreFlameGeo.translate(0, 0, 0.56);

  const engineOffsets =
    config.hull === 'behemoth' ||
    config.hull === 'phoenix' ||
    config.hull === 'nebula_cruiser' ||
    config.hull === 'monolith_ark'
      ? [
          new THREE.Vector3(-0.85, 0.14, 2.02),
          new THREE.Vector3(0.85, 0.14, 2.02),
          new THREE.Vector3(-0.36, -0.14, 2.02),
          new THREE.Vector3(0.36, -0.14, 2.02),
        ]
      : config.hull === 'hauler' || config.hull === 'hammerhead'
        ? [new THREE.Vector3(-0.62, 0, 1.95), new THREE.Vector3(0.62, 0, 1.95)]
        : [new THREE.Vector3(-0.36, 0, 1.92), new THREE.Vector3(0.36, 0, 1.92)];

  for (const offset of engineOffsets) {
    const nozzle = new THREE.Mesh(nozzleGeo, darkFrameMat);
    nozzle.position.copy(offset);
    root.add(nozzle);

    const collar = new THREE.Mesh(collarGeo, accentMat);
    collar.position.set(offset.x, offset.y, offset.z + 0.28);
    root.add(collar);

    const coreRing = new THREE.Mesh(ringGeo, engineGlowMat);
    coreRing.position.set(offset.x, offset.y, offset.z + 0.58);
    root.add(coreRing);

    const flame = new THREE.Mesh(flameGeo, engineGlowMat);
    flame.position.set(offset.x, offset.y, offset.z + 0.36);
    root.add(flame);
    thrusterFlames.push(flame);

    const innerFlame = new THREE.Mesh(coreFlameGeo, flameCoreMat);
    innerFlame.position.set(offset.x, offset.y, offset.z + 0.38);
    root.add(innerFlame);
    thrusterFlames.push(innerFlame);
  }

  return {
    root,
    thrusterFlames,
    engineGlowMaterial: engineGlowMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export interface BuiltExplorer {
  root: THREE.Group;
  bodyRig: THREE.Group;
  upperBodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  pickaxeGroup: THREE.Group;
  pickaxeHeadMat: THREE.MeshStandardMaterial;
  jetpackFlames: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Brand-new composite 14-part stylized sci-fi astronaut explorer (Bob).
 * Oriented toward -Z (matching ship & camera forward direction), pivoted at bottom-center (y = 0).
 */
export function buildAstronautExplorer(
  isSoftwareGl: boolean,
  shadowTexture?: THREE.Texture,
): BuiltExplorer {
  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // Hierarchical upper-body & head pivots for realistic counter-twist, breathing, and look-around
  const upperBodyGroup = new THREE.Group();
  upperBodyGroup.position.set(0, 0.84, 0);
  bodyRig.add(upperBodyGroup);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, 0);
  upperBodyGroup.add(headGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const jetpackFlames: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Distinct PBR materials (>= 0.25 roughness/metalness contrast)
  const suitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.64,
      metalness: 0.08,
    }),
  );
  const slateArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.36,
      metalness: 0.74,
    }),
  );
  const missionOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.32,
      metalness: 0.42,
    }),
  );
  const visorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#fbbf24',
      emissive: '#92400e',
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const techGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 1.2,
      roughness: 0.2,
      metalness: 0.2,
    }),
  );
  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.85,
    }),
  );

  // Soft ground contact shadow disc at y = 0.03
  if (shadowTexture) {
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x050914,
        alphaMap: shadowTexture,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    const shadowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.62, 20)), shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.03;
    root.add(shadowDisc);
  }

  // 1. SCULPTED TORSO + ARMORED CHESTPLATE + UTILITY BELT
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.25, 0.24),
    new THREE.Vector2(0.33, 0.56),
    new THREE.Vector2(0.29, 0.74),
    new THREE.Vector2(0.0, 0.76),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoProfile, 14));
  torsoGeo.scale(1.04, 1.0, 0.78);
  const torso = new THREE.Mesh(torsoGeo, suitMat);
  torso.position.y = -0.12;
  torso.castShadow = !isSoftwareGl;
  upperBodyGroup.add(torso);

  // Armored chest harness (front -Z)
  const chestPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 0.32, 0.22)),
    slateArmorMat,
  );
  chestPlate.position.set(0, 0.4, -0.17);
  chestPlate.castShadow = !isSoftwareGl;
  upperBodyGroup.add(chestPlate);

  // Glowing chest telemetry core (facing -Z)
  const chestCore = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.085, 0)),
    techGlowMat,
  );
  chestCore.position.set(0, 0.41, -0.29);
  upperBodyGroup.add(chestCore);

  // Mission orange utility belt & hip pouches (stays on bodyRig pelvis)
  const belt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.26, 0.25, 0.12, 14)),
    slateArmorMat,
  );
  belt.scale.set(1.08, 1, 0.84);
  belt.position.y = 0.81;
  bodyRig.add(belt);

  const buckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.15, 0.11, 0.08)),
    missionOrangeMat,
  );
  buckle.position.set(0, 0.81, -0.22);
  bodyRig.add(buckle);

  // 2. NECK COLLAR + ARTICULATED HEAD GROUP (Helmet, dorsal crest, visor, comms antenna)
  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.21, 0.055, 8, 18)),
    missionOrangeMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.64;
  upperBodyGroup.add(collar);

  const helmet = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.275, 18, 14)),
    suitMat,
  );
  helmet.scale.set(0.98, 1.04, 1.06);
  helmet.position.set(0, 0.22, -0.02);
  helmet.castShadow = !isSoftwareGl;
  headGroup.add(helmet);

  const helmetCrest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.11, 0.36)),
    slateArmorMat,
  );
  helmetCrest.position.set(0, 0.48, 0.02);
  helmetCrest.rotation.x = 0.12;
  headGroup.add(helmetCrest);

  const rearBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.255, 0.032, 8, 18)),
    slateArmorMat,
  );
  rearBand.rotation.x = Math.PI / 2;
  rearBand.position.set(0, 0.22, -0.01);
  headGroup.add(rearBand);

  const rearHelmetLight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.045, 0.04)),
    techGlowMat,
  );
  rearHelmetLight.position.set(0, 0.22, 0.27);
  headGroup.add(rearHelmetLight);

  // Panoramic gold visor facing forward (-Z)
  const visor = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.238, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    visorMat,
  );
  visor.position.set(0, 0.22, -0.11);
  visor.rotation.x = -Math.PI / 2;
  headGroup.add(visor);

  const earGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 10));
  earGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, slateArmorMat);
    ear.position.set(side * 0.27, 0.22, -0.01);
    headGroup.add(ear);
  }

  const antennaMast = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.015, 0.022, 0.36, 6)),
    slateArmorMat,
  );
  antennaMast.position.set(-0.24, 0.44, 0.04);
  headGroup.add(antennaMast);

  const antennaTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.042, 8, 8)),
    techGlowMat,
  );
  antennaTip.position.set(-0.24, 0.63, 0.04);
  headGroup.add(antennaTip);

  // 3. EXO-JETPACK WITH OXYGEN HOSES, DUAL CANISTERS & THRUSTER FLAMES (+Z)
  const jetpack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.54, 0.22)),
    slateArmorMat,
  );
  jetpack.position.set(0, 0.34, 0.24);
  jetpack.castShadow = !isSoftwareGl;
  upperBodyGroup.add(jetpack);

  const packStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.07, 0.04)),
    techGlowMat,
  );
  packStripe.position.set(0, 0.48, 0.36);
  upperBodyGroup.add(packStripe);

  const canisterGeo = trackGeo(new THREE.CapsuleGeometry(0.072, 0.3, 4, 10));
  const jetNozzleGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.14, 10));
  const jetFlameGeo = trackGeo(new THREE.ConeGeometry(0.06, 0.36, 8));
  jetFlameGeo.rotateX(Math.PI);
  jetFlameGeo.translate(0, -0.18, 0);

  for (const side of [-1, 1]) {
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.64, 0.04),
      new THREE.Vector3(side * 0.24, 0.66, 0.16),
      new THREE.Vector3(side * 0.17, 0.52, 0.26),
    ]);
    const hose = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(hoseCurve, 8, 0.025, 6, false)),
      slateArmorMat,
    );
    upperBodyGroup.add(hose);

    const canister = new THREE.Mesh(canisterGeo, missionOrangeMat);
    canister.position.set(side * 0.16, 0.34, 0.31);
    upperBodyGroup.add(canister);

    const jNozzle = new THREE.Mesh(jetNozzleGeo, slateArmorMat);
    jNozzle.position.set(side * 0.16, 0.03, 0.31);
    upperBodyGroup.add(jNozzle);

    const jFlame = new THREE.Mesh(jetFlameGeo, flameMat);
    jFlame.position.set(side * 0.16, -0.01, 0.31);
    jFlame.scale.set(0.75, 0.38, 0.75);
    upperBodyGroup.add(jFlame);
    jetpackFlames.push(jFlame);
  }

  // 4. ARTICULATED ARMS + MINECRAFT-STYLE VOXEL PICKAXE (in right hand, angled -Z/+Y)
  const pauldronGeo = trackGeo(new THREE.SphereGeometry(0.13, 10, 8));
  const armSegGeo = trackGeo(new THREE.CapsuleGeometry(0.08, 0.34, 4, 8));
  const gloveGeo = trackGeo(new THREE.SphereGeometry(0.088, 8, 8));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 0.52, 0);
  leftArm.rotation.z = 0.14;
  const lPauldron = new THREE.Mesh(pauldronGeo, missionOrangeMat);
  const lSleeve = new THREE.Mesh(armSegGeo, suitMat);
  lSleeve.position.y = -0.22;
  const lGlove = new THREE.Mesh(gloveGeo, slateArmorMat);
  lGlove.position.y = -0.44;
  leftArm.add(lPauldron, lSleeve, lGlove);
  upperBodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 0.52, 0);
  rightArm.rotation.z = -0.14;
  const rPauldron = new THREE.Mesh(pauldronGeo, missionOrangeMat);
  const rSleeve = new THREE.Mesh(armSegGeo, suitMat);
  rSleeve.position.y = -0.22;
  const rGlove = new THREE.Mesh(gloveGeo, slateArmorMat);
  rGlove.position.y = -0.44;

  const pickaxeGroup = new THREE.Group();
  pickaxeGroup.position.set(0.03, -0.43, -0.08);
  pickaxeGroup.rotation.set(0.55, 0, -0.08);

  const pickaxeHandleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9a5b25',
      roughness: 0.85,
      metalness: 0.05,
    }),
  );
  const pickaxeHeadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.72,
    }),
  );

  // Voxel shaft held forward along -Z / +Y
  const handle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.068, 0.068, 0.78)),
    pickaxeHandleMat,
  );
  handle.position.set(0, 0, -0.34);
  handle.castShadow = !isSoftwareGl;

  const pommel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.095, 0.095, 0.095)),
    slateArmorMat,
  );
  pommel.position.set(0, 0, 0.05);

  const neckCollar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.11)),
    slateArmorMat,
  );
  neckCollar.position.set(0, 0, -0.68);

  // Classic stepped Minecraft-style arched pickaxe head perpendicular to shaft (along Y/Z plane)
  const headCenter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.085, 0.13, 0.13)),
    pickaxeHeadMat,
  );
  headCenter.position.set(0, 0, -0.74);

  const bladeTopMid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.11)),
    pickaxeHeadMat,
  );
  bladeTopMid.position.set(0, 0.14, -0.71);
  const bladeTopTip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.072, 0.15, 0.1)),
    pickaxeHeadMat,
  );
  bladeTopTip.position.set(0, 0.27, -0.63);

  const bladeBotMid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.11)),
    pickaxeHeadMat,
  );
  bladeBotMid.position.set(0, -0.14, -0.71);
  const bladeBotTip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.072, 0.15, 0.1)),
    pickaxeHeadMat,
  );
  bladeBotTip.position.set(0, -0.27, -0.63);

  pickaxeGroup.add(
    handle,
    pommel,
    neckCollar,
    headCenter,
    bladeTopMid,
    bladeTopTip,
    bladeBotMid,
    bladeBotTip,
  );

  rightArm.add(rPauldron, rSleeve, rGlove, pickaxeGroup);
  upperBodyGroup.add(rightArm);

  // 5. ARTICULATED LEGS + ARMOR PLATES + MAGNETIC MOON-BOOTS (Flush at y = 0!)
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.115, 0.34, 4, 8));
  const thighPlateGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.2, 0.14));
  const kneeGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.11, 0.16));
  const bootGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.18, 0.33));

  const buildLeg = (xOffset: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.74, 0);

    const legMesh = new THREE.Mesh(thighGeo, suitMat);
    legMesh.position.y = -0.28;
    legMesh.castShadow = !isSoftwareGl;

    const thighPlate = new THREE.Mesh(thighPlateGeo, slateArmorMat);
    thighPlate.position.set(Math.sign(xOffset) * 0.06, -0.18, 0);

    const kneePad = new THREE.Mesh(kneeGeo, missionOrangeMat);
    kneePad.position.set(0, -0.34, -0.06);

    const boot = new THREE.Mesh(bootGeo, slateArmorMat);
    boot.position.set(0, -0.65, -0.05);
    boot.castShadow = !isSoftwareGl;

    const sole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.05, 0.35)),
      missionOrangeMat,
    );
    sole.position.set(0, -0.715, -0.05);

    legPivot.add(legMesh, thighPlate, kneePad, boot, sole);
    bodyRig.add(legPivot);
    return legPivot;
  };

  const leftLeg = buildLeg(-0.155);
  const rightLeg = buildLeg(0.155);

  return {
    root,
    bodyRig,
    upperBodyGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    pickaxeGroup,
    pickaxeHeadMat,
    jetpackFlames,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
