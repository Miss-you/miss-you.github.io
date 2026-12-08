import * as THREE from 'three';
import { createCloudTexture, createTriToneMaterial } from './materials';
import type { WorldPalette } from './palette';

export interface LandmarkMeshRef {
  id: string;
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  worldAnchor: THREE.Vector3;
  baseY: number;
}

export interface CloudItem {
  sprite: THREE.Sprite;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  driftRange: number;
  phase: number;
}

export interface TravelerRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
}

export interface MonumentSceneRefs {
  root: THREE.Group;
  stoneMat: THREE.ShaderMaterial;
  accentMat: THREE.ShaderMaterial;
  windowMat: THREE.MeshBasicMaterial;
  cloudMat: THREE.SpriteMaterial;
  travelerBodyMat: THREE.MeshBasicMaterial;
  travelerHeadMat: THREE.MeshBasicMaterial;
  plateMat: THREE.MeshBasicMaterial;
  plateHoverMat: THREE.MeshBasicMaterial;
  wheelPivot: THREE.Group;
  wheelHitbox: THREE.Mesh;
  bridgePivot: THREE.Group;
  landmarks: LandmarkMeshRef[];
  traveler: TravelerRig;
  clouds: CloudItem[];
  disposables: Array<{ dispose(): void }>;
}

function createOnionDomeGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.62, 0.16),
    new THREE.Vector2(0.56, 0.38),
    new THREE.Vector2(0.36, 0.62),
    new THREE.Vector2(0.14, 0.84),
    new THREE.Vector2(0.03, 1.02),
    new THREE.Vector2(0.0, 1.14),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  disposables: Array<{ dispose(): void }>
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  disposables.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/**
 * Builds an ascending staircase flight between two 3D points along X or Z,
 * with solid stepped underside skirt so it reads as Monument Valley stone masonry.
 */
function addAscendingFlight(
  parent: THREE.Object3D,
  from: [number, number, number],
  to: [number, number, number],
  steps: number,
  width: number,
  skirtDepth: number,
  mat: THREE.Material,
  disposables: Array<{ dispose(): void }>
): void {
  const [x0, y0, z0] = from;
  const [x1, y1, z1] = to;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dz = z1 - z0;
  const alongX = Math.abs(dx) >= Math.abs(dz);
  const treadLen = (alongX ? Math.abs(dx) : Math.abs(dz)) / steps;
  const stepW = alongX ? treadLen + 0.02 : width;
  const stepD = alongX ? width : treadLen + 0.02;

  for (let i = 0; i < steps; i += 1) {
    const t = (i + 0.5) / steps;
    const x = x0 + dx * t;
    const yTop = y0 + dy * ((i + 1) / steps);
    const z = z0 + dz * t;
    const h = skirtDepth + Math.abs(dy / steps);
    addBox(parent, stepW, h, stepD, x, yTop - h / 2, z, mat, disposables);
  }
}

function addFloatingStilts(
  parent: THREE.Object3D,
  positions: Array<[number, number]>,
  topY: number,
  length: number,
  thickness: number,
  mat: THREE.Material,
  disposables: Array<{ dispose(): void }>
): void {
  for (const [sx, sz] of positions) {
    addBox(parent, thickness, length, thickness, sx, topY - length / 2, sz, mat, disposables);
  }
}

function addDomePavilion(
  parent: THREE.Object3D,
  x: number,
  baseY: number,
  z: number,
  size: number,
  pillarH: number,
  stoneMat: THREE.Material,
  accentMat: THREE.Material,
  domeGeo: THREE.BufferGeometry,
  disposables: Array<{ dispose(): void }>
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  addBox(g, size, 0.24, size, 0, 0.12, 0, stoneMat, disposables);

  const half = size * 0.4;
  for (const [cx, cz] of [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ]) {
    addBox(g, 0.12, pillarH, 0.12, cx, 0.24 + pillarH / 2, cz, stoneMat, disposables);
  }

  addBox(g, size * 0.96, 0.18, size * 0.96, 0, 0.24 + pillarH + 0.09, 0, stoneMat, disposables);
  addBox(g, size * 0.86, 0.12, size * 0.86, 0, 0.24 + pillarH + 0.24, 0, accentMat, disposables);

  const dome = new THREE.Mesh(domeGeo, accentMat);
  const domeScale = size * 0.68;
  dome.scale.set(domeScale, domeScale * 1.05, domeScale);
  dome.position.set(0, 0.24 + pillarH + 0.28, 0);
  g.add(dome);

  parent.add(g);
}

function addLandmarkPlate(
  parent: THREE.Object3D,
  id: string,
  x: number,
  y: number,
  z: number,
  plateMat: THREE.MeshBasicMaterial,
  ringMat: THREE.MeshBasicMaterial,
  disposables: Array<{ dispose(): void }>
): LandmarkMeshRef {
  const baseGeo = new THREE.BoxGeometry(0.64, 0.07, 0.64);
  const ringGeo = new THREE.RingGeometry(0.38, 0.5, 4);
  disposables.push(baseGeo, ringGeo);

  const mesh = new THREE.Mesh(baseGeo, plateMat.clone());
  mesh.position.set(x, y + 0.035, z);
  mesh.userData = { landmarkId: id };
  parent.add(mesh);

  const ring = new THREE.Mesh(ringGeo, ringMat.clone());
  ring.rotation.x = -Math.PI / 2;
  ring.rotation.z = Math.PI / 4;
  ring.position.set(x, y + 0.08, z);
  ring.userData = { landmarkId: id };
  parent.add(ring);

  return {
    id,
    mesh,
    ring,
    worldAnchor: new THREE.Vector3(x, y + 0.55, z),
    baseY: y + 0.035,
  };
}

function buildTraveler(
  bodyMat: THREE.MeshBasicMaterial,
  headMat: THREE.MeshBasicMaterial,
  disposables: Array<{ dispose(): void }>
): TravelerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const dressGeo = new THREE.ConeGeometry(0.19, 0.46, 12);
  const headGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const hatGeo = new THREE.ConeGeometry(0.115, 0.36, 12);
  const legGeo = new THREE.CylinderGeometry(0.023, 0.019, 0.23, 6);
  disposables.push(dressGeo, headGeo, hatGeo, legGeo);

  const dress = new THREE.Mesh(dressGeo, bodyMat);
  dress.position.y = 0.39;
  body.add(dress);

  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 0.64;
  body.add(head);

  const hat = new THREE.Mesh(hatGeo, bodyMat);
  hat.position.set(0, 0.8, -0.02);
  hat.rotation.x = -0.18;
  body.add(hat);

  const leftLeg = new THREE.Mesh(legGeo, bodyMat);
  leftLeg.position.set(-0.055, 0.115, 0);
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bodyMat);
  rightLeg.position.set(0.055, 0.115, 0);
  body.add(rightLeg);

  return { root, body, leftLeg, rightLeg };
}

export function buildMonumentScene(palette: WorldPalette, compact = false): MonumentSceneRefs {
  const disposables: Array<{ dispose(): void }> = [];
  const root = new THREE.Group();

  const stoneMat = createTriToneMaterial(
    palette.stoneTop,
    palette.stoneLight,
    palette.stoneShadow,
    palette.stoneDeep,
    palette.skyMist
  );
  const accentMat = createTriToneMaterial(
    palette.accentTop,
    palette.accentLight,
    palette.accentShadow,
    palette.stoneDeep,
    palette.skyMist
  );
  const windowMat = new THREE.MeshBasicMaterial({ color: palette.windowColor });
  const travelerBodyMat = new THREE.MeshBasicMaterial({ color: palette.travelerBody });
  const travelerHeadMat = new THREE.MeshBasicMaterial({ color: palette.travelerHead });
  const plateMat = new THREE.MeshBasicMaterial({ color: palette.plateBase });
  const plateHoverMat = new THREE.MeshBasicMaterial({
    color: palette.plateGlow,
    transparent: true,
    opacity: 0.85,
  });

  const cloudTexture = createCloudTexture();
  const cloudMat = new THREE.SpriteMaterial({
    map: cloudTexture ?? undefined,
    color: palette.cloud,
    transparent: true,
    opacity: palette.cloudOpacity,
    depthWrite: false,
  });

  disposables.push(
    stoneMat,
    accentMat,
    windowMat,
    travelerBodyMat,
    travelerHeadMat,
    plateMat,
    plateHoverMat,
    cloudMat
  );
  if (cloudTexture) disposables.push(cloudTexture);

  const domeGeo = createOnionDomeGeometry();
  disposables.push(domeGeo);

  // =========================================================================
  // 1. PENROSE / MÖBIUS ENDLESS ASCENDING STAIRCASE LOOP
  //    A (-2.2, 0.00,  2.2) -> B (-2.2, 0.55, -2.2) -> C (2.2, 1.10, -2.2)
  // -> D ( 2.2, 1.65,  4.2) -> A' (-0.2, 2.00, 4.2)  [A' === A on screen!]
  // =========================================================================

  // Corner A Landing (Archives)
  addBox(root, 1.15, 0.85, 1.15, -2.2, -0.425, 2.2, stoneMat, disposables);
  addFloatingStilts(
    root,
    [
      [-2.65, 1.75],
      [-1.75, 1.75],
      [-2.65, 2.65],
      [-1.75, 2.65],
    ],
    -0.85,
    2.4,
    0.13,
    stoneMat,
    disposables
  );

  // Flight 1: A -> B (climbing upward along -Z)
  addAscendingFlight(root, [-2.2, 0.0, 1.62], [-2.2, 0.55, -1.62], 10, 0.96, 0.65, stoneMat, disposables);
  addFloatingStilts(
    root,
    [
      [-2.2, 0.4],
      [-2.2, -0.7],
    ],
    -0.4,
    2.6,
    0.13,
    stoneMat,
    disposables
  );

  // Corner B Terrace (Knowledge Spire /kb/) + Tall Crowned Tower + Upper Cloud Overlook Branch
  addBox(root, 1.3, 1.35, 1.3, -2.2, 0.55 - 0.675, -2.2, stoneMat, disposables);
  addBox(root, 1.36, 0.24, 1.36, -2.2, 0.42, -2.2, accentMat, disposables);
  // Spire backdrop tower standing just behind Corner B
  addBox(root, 1.15, 2.6, 1.15, -2.2, 1.85, -3.45, stoneMat, disposables);
  addBox(root, 0.34, 0.72, 0.08, -2.2, 1.95, -2.86, windowMat, disposables);
  addBox(root, 0.08, 0.72, 0.34, -1.61, 1.95, -3.45, windowMat, disposables);
  addBox(root, 1.22, 0.24, 1.22, -2.2, 3.25, -3.45, accentMat, disposables);
  const spireDome = new THREE.Mesh(domeGeo, accentMat);
  spireDome.scale.set(0.86, 0.96, 0.86);
  spireDome.position.set(-2.2, 3.36, -3.45);
  root.add(spireDome);

  // Scenic Upper Overlook Branch climbing left from Corner B
  addAscendingFlight(root, [-2.85, 0.55, -2.2], [-3.55, 1.25, -2.2], 5, 0.8, 0.5, stoneMat, disposables);
  addBox(root, 0.95, 0.55, 0.95, -3.95, 1.25 - 0.275, -2.2, stoneMat, disposables);
  addFloatingStilts(root, [[-3.95, -2.2]], 0.7, 3.4, 0.12, stoneMat, disposables);

  // Flight 2: B -> C (climbing upward along +X)
  addAscendingFlight(root, [-1.55, 0.55, -2.2], [1.55, 1.1, -2.2], 10, 0.96, 0.7, stoneMat, disposables);
  addFloatingStilts(
    root,
    [
      [-0.5, -2.2],
      [0.6, -2.2],
    ],
    0.1,
    3.0,
    0.13,
    stoneMat,
    disposables
  );

  // Corner C Terrace (East Workshop /tools/) + Crenellated Twin-Dome Fortress
  addBox(root, 1.5, 1.85, 1.5, 2.2, 1.1 - 0.925, -2.2, stoneMat, disposables);
  addBox(root, 0.08, 0.85, 0.28, 2.96, 0.35, -2.45, windowMat, disposables);
  addBox(root, 0.08, 0.85, 0.28, 2.96, 0.35, -1.95, windowMat, disposables);
  addFloatingStilts(
    root,
    [
      [1.6, -2.8],
      [2.8, -2.8],
      [2.8, -1.6],
    ],
    -0.75,
    2.5,
    0.14,
    stoneMat,
    disposables
  );
  // Decorative crenellated turret perched beside Corner C
  addBox(root, 1.25, 1.5, 1.25, 3.45, 1.35, -2.2, stoneMat, disposables);
  for (let i = -1; i <= 1; i += 1) {
    addBox(root, 0.24, 0.2, 0.22, 3.45 + i * 0.42, 2.2, -1.62, stoneMat, disposables);
    addBox(root, 0.22, 0.2, 0.24, 4.02, 2.2, -2.2 + i * 0.42, stoneMat, disposables);
  }
  addDomePavilion(root, 3.45, 2.1, -2.2, 0.88, 0.78, stoneMat, accentMat, domeGeo, disposables);

  // Flight 3: C -> D (climbing upward along +Z)
  addAscendingFlight(root, [2.2, 1.1, -1.45], [2.2, 1.65, 3.55], 14, 0.96, 0.75, stoneMat, disposables);
  addFloatingStilts(
    root,
    [
      [2.2, -0.2],
      [2.2, 1.1],
      [2.2, 2.4],
    ],
    0.6,
    3.4,
    0.13,
    stoneMat,
    disposables
  );

  // Corner D Terrace (Lab Mechanism /lab/) + Iconic Pink Cornice & Windows
  addBox(root, 1.4, 2.2, 1.4, 2.2, 1.65 - 1.1, 4.2, stoneMat, disposables);
  addBox(root, 1.46, 0.26, 1.46, 2.2, 1.42, 4.2, accentMat, disposables);
  addBox(root, 0.32, 0.75, 0.08, 2.2, 0.65, 4.91, windowMat, disposables);
  addBox(root, 0.08, 0.75, 0.32, 2.91, 0.65, 4.2, windowMat, disposables);
  addFloatingStilts(
    root,
    [
      [1.65, 3.65],
      [2.75, 3.65],
      [1.65, 4.75],
      [2.75, 4.75],
    ],
    -0.55,
    2.6,
    0.14,
    stoneMat,
    disposables
  );

  // Flight 4: D -> A' (climbing upward along -X, closing the Escher optical illusion at A' === A!)
  addAscendingFlight(root, [1.5, 1.65, 4.2], [0.22, 2.0, 4.2], 6, 0.96, 0.68, stoneMat, disposables);
  // Seamless top landing cap at A' = (-0.2, 2.0, 4.2) — projects pixel-for-pixel onto Corner A!
  addBox(root, 0.96, 0.55, 0.96, -0.2, 2.0 - 0.275, 4.2, stoneMat, disposables);

  // =========================================================================
  // 2. CENTRAL FLOATING CITADEL SANCTUARY (inside the Penrose Ring)
  // =========================================================================
  const sanctuary = new THREE.Group();
  root.add(sanctuary);
  addBox(sanctuary, 1.75, 1.45, 1.75, 0.0, 0.1, 0.6, stoneMat, disposables);
  addBox(sanctuary, 1.82, 0.22, 1.82, 0.0, 0.92, 0.6, accentMat, disposables);
  addBox(sanctuary, 0.36, 0.68, 0.08, 0.0, 0.15, 1.48, windowMat, disposables);
  addBox(sanctuary, 0.08, 0.68, 0.36, 0.88, 0.15, 0.6, windowMat, disposables);
  addDomePavilion(sanctuary, 0.0, 1.03, 0.6, 1.02, 0.92, stoneMat, accentMat, domeGeo, disposables);
  addFloatingStilts(
    sanctuary,
    [
      [-0.72, -0.12],
      [0.72, -0.12],
      [-0.72, 1.32],
      [0.72, 1.32],
    ],
    -0.62,
    2.6,
    0.13,
    stoneMat,
    disposables
  );

  // =========================================================================
  // 3. PINK 4-SPOKE CRANK WHEEL (mounted on front +Z face of Corner D)
  // =========================================================================
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.85, 0.92, 4.96);
  root.add(wheelPivot);

  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.32, 14);
  const spokeGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.06, 10);
  const knobGeo = new THREE.SphereGeometry(0.088, 10, 10);
  const wheelHitGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.45, 12);
  disposables.push(hubGeo, spokeGeo, knobGeo, wheelHitGeo);

  const hub = new THREE.Mesh(hubGeo, accentMat);
  hub.rotation.x = Math.PI / 2;
  wheelPivot.add(hub);

  const spoke1 = new THREE.Mesh(spokeGeo, accentMat);
  spoke1.position.z = 0.11;
  wheelPivot.add(spoke1);

  const spoke2 = new THREE.Mesh(spokeGeo, accentMat);
  spoke2.rotation.z = Math.PI / 2;
  spoke2.position.z = 0.11;
  wheelPivot.add(spoke2);

  for (const [kx, ky] of [
    [0, 0.53],
    [0, -0.53],
    [0.53, 0],
    [-0.53, 0],
  ]) {
    const knob = new THREE.Mesh(knobGeo, accentMat);
    knob.position.set(kx, ky, 0.11);
    wheelPivot.add(knob);
  }

  const wheelHitbox = new THREE.Mesh(
    wheelHitGeo,
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wheelHitbox.rotation.x = Math.PI / 2;
  wheelHitbox.userData = { isWheel: true };
  disposables.push(wheelHitbox.material as THREE.Material);
  wheelPivot.add(wheelHitbox);

  // =========================================================================
  // 4. ROTATABLE SKY-BRIDGE + FLOATING SKY PAVILION (1001 Nights /stories/)
  // =========================================================================
  const bridgePivot = new THREE.Group();
  bridgePivot.position.set(-1.55, 0, 4.2);
  root.add(bridgePivot);

  addBox(bridgePivot, 0.18, 4.2, 0.18, 0, -0.1, 0, stoneMat, disposables);
  addBox(bridgePivot, 1.95, 0.24, 0.72, 0, 2.02, 0, stoneMat, disposables);
  addBox(bridgePivot, 0.14, 0.26, 0.76, -0.92, 2.02, 0, accentMat, disposables);
  addBox(bridgePivot, 0.14, 0.26, 0.76, 0.92, 2.02, 0, accentMat, disposables);

  // Floating Sky Pavilion at (-3.1, 2.2, 4.2)
  addDomePavilion(root, -3.1, 1.96, 4.2, 1.18, 1.12, stoneMat, accentMat, domeGeo, disposables);
  addFloatingStilts(
    root,
    [
      [-3.52, 3.78],
      [-2.68, 3.78],
      [-3.52, 4.62],
      [-2.68, 4.62],
    ],
    1.96,
    4.0,
    0.11,
    stoneMat,
    disposables
  );

  // =========================================================================
  // 5. INTERACTIVE GLOWING LANDMARK PLATES
  // =========================================================================
  const landmarks: LandmarkMeshRef[] = [
    addLandmarkPlate(root, 'archives', -0.2, 2.0, 4.2, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'kb', -2.2, 0.55, -2.2, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'tools', 2.2, 1.1, -2.2, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'lab', 2.2, 1.65, 4.2, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'stories', -3.1, 2.2, 4.2, plateMat, plateHoverMat, disposables),
  ];

  // =========================================================================
  // 6. MINIMALIST WHITE TRAVELER
  // =========================================================================
  const traveler = buildTraveler(travelerBodyMat, travelerHeadMat, disposables);
  root.add(traveler.root);

  // =========================================================================
  // 7. SOFT PAINTERLY CLOUD SEA (behind & underneath the Penrose monument)
  // =========================================================================
  const clouds: CloudItem[] = [];
  const cloudSpecs: Array<[number, number, number, number, number]> = [
    [-6.5, 4.8, -5.8, 6.2, 0.13],
    [1.8, 5.8, -6.8, 7.0, 0.1],
    [6.8, 3.6, -4.6, 5.6, 0.12],
    [-4.8, 1.8, -5.2, 5.2, 0.09],
    [5.8, 0.6, -4.2, 4.8, 0.11],
    [-2.5, -2.2, 2.6, 6.6, 0.08],
    [2.8, -2.4, 3.4, 6.8, 0.08],
    [-5.0, -1.6, 4.8, 5.4, 0.1],
  ];
  const cloudCount = compact ? 5 : cloudSpecs.length;
  for (let i = 0; i < cloudCount; i += 1) {
    const [cx, cy, cz, scale, speed] = cloudSpecs[i];
    const sprite = new THREE.Sprite(cloudMat);
    sprite.position.set(cx, cy, cz);
    sprite.scale.set(scale * 1.55, scale * 0.85, 1);
    root.add(sprite);
    clouds.push({
      sprite,
      baseX: cx,
      baseY: cy,
      baseZ: cz,
      speed,
      driftRange: 1.45,
      phase: i * 1.35,
    });
  }

  return {
    root,
    stoneMat,
    accentMat,
    windowMat,
    cloudMat,
    travelerBodyMat,
    travelerHeadMat,
    plateMat,
    plateHoverMat,
    wheelPivot,
    wheelHitbox,
    bridgePivot,
    landmarks,
    traveler,
    clouds,
    disposables,
  };
}
