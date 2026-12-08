import * as THREE from 'three';
import { createCloudTexture, createTriToneMaterial } from './materials';
import type { WorldPalette } from './palette';
import type { Waypoint } from './types';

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
  waypoints: Waypoint[];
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

function addStaircase(
  parent: THREE.Object3D,
  steps: number,
  stepW: number,
  stepH: number,
  stepD: number,
  startX: number,
  startY: number,
  startZ: number,
  dir: 'x+' | 'x-' | 'z+' | 'z-',
  mat: THREE.Material,
  disposables: Array<{ dispose(): void }>
): void {
  const geo = new THREE.BoxGeometry(stepW, stepH, stepD);
  disposables.push(geo);

  for (let i = 0; i < steps; i += 1) {
    const mesh = new THREE.Mesh(geo, mat);
    let x = startX;
    let z = startZ;
    if (dir === 'x+') x += i * stepW;
    if (dir === 'x-') x -= i * stepW;
    if (dir === 'z+') z += i * stepD;
    if (dir === 'z-') z -= i * stepD;
    const y = startY + i * stepH;
    mesh.position.set(x, y, z);
    parent.add(mesh);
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
    addBox(g, 0.13, pillarH, 0.13, cx, 0.24 + pillarH / 2, cz, stoneMat, disposables);
  }

  addBox(g, size * 0.96, 0.2, size * 0.96, 0, 0.24 + pillarH + 0.1, 0, stoneMat, disposables);
  addBox(g, size * 0.86, 0.12, size * 0.86, 0, 0.24 + pillarH + 0.26, 0, accentMat, disposables);

  const dome = new THREE.Mesh(domeGeo, accentMat);
  const domeScale = size * 0.68;
  dome.scale.set(domeScale, domeScale * 1.05, domeScale);
  dome.position.set(0, 0.24 + pillarH + 0.3, 0);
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
  const baseGeo = new THREE.BoxGeometry(0.62, 0.08, 0.62);
  const ringGeo = new THREE.RingGeometry(0.36, 0.48, 4);
  disposables.push(baseGeo, ringGeo);

  const mesh = new THREE.Mesh(baseGeo, plateMat.clone());
  mesh.position.set(x, y + 0.04, z);
  mesh.userData = { landmarkId: id };
  parent.add(mesh);

  const ring = new THREE.Mesh(ringGeo, ringMat.clone());
  ring.rotation.x = -Math.PI / 2;
  ring.rotation.z = Math.PI / 4;
  ring.position.set(x, y + 0.085, z);
  ring.userData = { landmarkId: id };
  parent.add(ring);

  return {
    id,
    mesh,
    ring,
    worldAnchor: new THREE.Vector3(x, y + 0.55, z),
    baseY: y + 0.04,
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

  const dressGeo = new THREE.ConeGeometry(0.18, 0.44, 12);
  const headGeo = new THREE.SphereGeometry(0.09, 12, 10);
  const hatGeo = new THREE.ConeGeometry(0.11, 0.34, 12);
  const legGeo = new THREE.CylinderGeometry(0.022, 0.018, 0.22, 6);
  disposables.push(dressGeo, headGeo, hatGeo, legGeo);

  const dress = new THREE.Mesh(dressGeo, bodyMat);
  dress.position.y = 0.38;
  body.add(dress);

  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 0.62;
  body.add(head);

  const hat = new THREE.Mesh(hatGeo, bodyMat);
  hat.position.set(0, 0.78, -0.02);
  hat.rotation.x = -0.18;
  body.add(hat);

  const leftLeg = new THREE.Mesh(legGeo, bodyMat);
  leftLeg.position.set(-0.055, 0.11, 0);
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bodyMat);
  rightLeg.position.set(0.055, 0.11, 0);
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

  // 1. Central Floating Citadel (Archives / Main Square)
  const citadel = new THREE.Group();
  root.add(citadel);
  addBox(citadel, 3.2, 1.35, 3.2, 0, 0.72, 0, stoneMat, disposables);
  addBox(citadel, 2.85, 1.25, 2.85, 0, 2.02, 0, stoneMat, disposables);
  // Slender sky-stilts descending beneath the floating citadel into clouds
  addFloatingStilts(
    citadel,
    [
      [-1.35, -1.35],
      [1.35, -1.35],
      [-1.35, 1.35],
      [1.35, 1.35],
      [0, 1.35],
      [1.35, 0],
    ],
    0.06,
    2.6,
    0.16,
    stoneMat,
    disposables
  );
  // Coral-pink cornice band with portholes
  addBox(citadel, 3.02, 0.36, 3.02, 0, 2.82, 0, accentMat, disposables);
  // Upper Courtyard Deck
  addBox(citadel, 2.75, 0.14, 2.75, 0, 3.07, 0, stoneMat, disposables);

  // Arched doorways
  addBox(citadel, 0.56, 0.95, 0.08, 0.35, 0.85, 1.62, windowMat, disposables);
  addBox(citadel, 0.08, 0.82, 0.5, 1.44, 1.95, 0.2, windowMat, disposables);

  const portholeGeo = new THREE.CircleGeometry(0.08, 12);
  disposables.push(portholeGeo);
  for (const offset of [-0.9, -0.3, 0.3, 0.9]) {
    const holeZ = new THREE.Mesh(portholeGeo, windowMat);
    holeZ.position.set(offset, 2.82, 1.52);
    citadel.add(holeZ);

    const holeX = new THREE.Mesh(portholeGeo, windowMat);
    holeX.rotation.y = Math.PI / 2;
    holeX.position.set(1.52, 2.82, offset);
    citadel.add(holeX);
  }

  // Front floating balcony + side staircase
  addBox(citadel, 1.35, 0.55, 1.1, -0.7, 1.12, 2.05, stoneMat, disposables);
  addFloatingStilts(
    citadel,
    [
      [-1.25, 2.45],
      [-0.15, 2.45],
    ],
    0.85,
    2.8,
    0.13,
    stoneMat,
    disposables
  );
  addStaircase(citadel, 9, 0.78, 0.18, 0.2, -1.65, 1.48, 1.4, 'z-', stoneMat, disposables);

  // 2. Tall Spire Tower (Knowledge Base /kb/) — Back-left corner with pink onion dome
  const spire = new THREE.Group();
  root.add(spire);
  for (const [sx, sz] of [
    [-1.45, -1.45],
    [-0.55, -1.45],
    [-1.45, -0.55],
    [-0.55, -0.55],
  ]) {
    addBox(spire, 0.16, 2.4, 0.16, sx, 4.2, sz, stoneMat, disposables);
  }
  addBox(spire, 1.12, 1.35, 1.12, -1.0, 5.95, -1.0, stoneMat, disposables);
  addBox(spire, 0.36, 0.72, 0.08, -1.0, 5.85, -0.43, windowMat, disposables);
  addBox(spire, 0.08, 0.72, 0.36, -0.43, 5.85, -1.0, windowMat, disposables);
  addBox(spire, 1.18, 0.26, 1.18, -1.0, 6.75, -1.0, accentMat, disposables);
  const spireDome = new THREE.Mesh(domeGeo, accentMat);
  spireDome.scale.set(0.86, 0.96, 0.86);
  spireDome.position.set(-1.0, 6.86, -1.0);
  spire.add(spireDome);

  // Monument Valley impossible-style upper bridge arm + long staircase
  addBox(spire, 0.72, 0.28, 2.3, -1.0, 5.15, 0.55, stoneMat, disposables);
  addBox(spire, 0.68, 2.1, 0.68, -1.0, 4.05, 1.35, stoneMat, disposables);
  addStaircase(spire, 8, 0.2, 0.19, 0.7, 0.65, 3.16, -0.95, 'x-', stoneMat, disposables);
  addBox(spire, 0.95, 0.26, 0.95, -1.0, 4.62, -0.95, stoneMat, disposables);

  // 3. Pink Rotatable Wheel Mechanism (prominently on the front +Z wall of Citadel)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0.35, 1.98, 1.54);
  root.add(wheelPivot);

  const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.36, 14);
  const spokeGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.18, 10);
  const knobGeo = new THREE.SphereGeometry(0.095, 10, 10);
  const wheelHitGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.45, 12);
  disposables.push(hubGeo, spokeGeo, knobGeo, wheelHitGeo);

  const hub = new THREE.Mesh(hubGeo, accentMat);
  hub.rotation.x = Math.PI / 2;
  wheelPivot.add(hub);

  const spoke1 = new THREE.Mesh(spokeGeo, accentMat);
  spoke1.position.z = 0.12;
  wheelPivot.add(spoke1);

  const spoke2 = new THREE.Mesh(spokeGeo, accentMat);
  spoke2.rotation.z = Math.PI / 2;
  spoke2.position.z = 0.12;
  wheelPivot.add(spoke2);

  for (const [kx, ky] of [
    [0, 0.59],
    [0, -0.59],
    [0.59, 0],
    [-0.59, 0],
  ]) {
    const knob = new THREE.Mesh(knobGeo, accentMat);
    knob.position.set(kx, ky, 0.12);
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

  // 4. Rotatable Bridge Assembly (Lab /lab/) — floating sky-column fading into clouds
  const bridgePivot = new THREE.Group();
  bridgePivot.position.set(2.25, 0, -0.2);
  root.add(bridgePivot);

  addBox(bridgePivot, 0.24, 5.2, 0.24, 0, 0.4, 0, stoneMat, disposables);
  addBox(bridgePivot, 0.88, 0.34, 0.88, 0, 2.95, 0, stoneMat, disposables);
  addBox(bridgePivot, 2.35, 0.24, 0.72, 0, 3.04, 0, stoneMat, disposables);
  addBox(bridgePivot, 0.14, 0.26, 0.76, -1.12, 3.04, 0, accentMat, disposables);
  addBox(bridgePivot, 0.14, 0.26, 0.76, 1.12, 3.04, 0, accentMat, disposables);

  // 5. East Floating Fortress (Tools /tools/) — Crenellated monument with twin pink domes & sky stilts
  const fortress = new THREE.Group();
  fortress.position.set(4.55, 0, -0.75);
  root.add(fortress);

  addBox(fortress, 2.6, 2.15, 2.5, 0, 1.12, 0, stoneMat, disposables);
  addBox(fortress, 2.2, 1.35, 2.1, 0.1, 2.85, -0.1, stoneMat, disposables);
  addFloatingStilts(
    fortress,
    [
      [-1.08, -1.02],
      [1.08, -1.02],
      [-1.08, 1.02],
      [1.08, 1.02],
    ],
    0.05,
    2.6,
    0.16,
    stoneMat,
    disposables
  );
  for (const wx of [-0.65, 0.0, 0.65]) {
    addBox(fortress, 0.24, 1.15, 0.08, wx, 1.08, 1.26, windowMat, disposables);
  }
  for (const wz of [-0.5, 0.3]) {
    addBox(fortress, 0.08, 0.9, 0.24, 1.31, 1.15, wz, windowMat, disposables);
  }
  for (let i = -2; i <= 2; i += 1) {
    addBox(fortress, 0.26, 0.24, 0.24, i * 0.45 + 0.1, 3.64, 0.88, stoneMat, disposables);
    addBox(fortress, 0.24, 0.24, 0.26, 1.08, 3.64, i * 0.42 - 0.1, stoneMat, disposables);
  }
  addDomePavilion(fortress, -0.72, 3.5, -0.72, 0.85, 0.88, stoneMat, accentMat, domeGeo, disposables);
  addDomePavilion(fortress, 0.75, 3.5, 0.62, 0.78, 0.76, stoneMat, accentMat, domeGeo, disposables);
  addStaircase(fortress, 7, 0.62, 0.18, 0.2, 0.75, 0.16, 1.32, 'z+', stoneMat, disposables);

  // 6. Floating Lower Sky-Walkway (Image 2 signature floating lower beam & slender arches)
  const lowerBeam = new THREE.Group();
  lowerBeam.position.set(1.5, -0.45, 2.55);
  root.add(lowerBeam);
  addBox(lowerBeam, 2.5, 0.32, 0.7, 0, 0, 0, stoneMat, disposables);
  addFloatingStilts(
    lowerBeam,
    [
      [-1.0, 0],
      [1.0, 0],
    ],
    -0.16,
    2.2,
    0.13,
    stoneMat,
    disposables
  );

  // 7. Distant Tall Stilt Arch (Right-back architectural echo)
  const backArch = new THREE.Group();
  backArch.position.set(1.9, 0, -2.9);
  root.add(backArch);
  addBox(backArch, 0.14, 5.0, 0.14, -0.45, 0.6, 0, stoneMat, disposables);
  addBox(backArch, 0.14, 5.0, 0.14, 0.45, 0.6, 0, stoneMat, disposables);
  addBox(backArch, 1.4, 0.34, 0.62, 0, 3.25, 0, stoneMat, disposables);
  addBox(backArch, 0.62, 1.7, 0.62, 0.4, 4.25, 0, stoneMat, disposables);

  // 8. Floating Sky Pavilion (1001 Nights /stories/) + slender stepping sky-bridge from front balcony
  const skyPavilion = new THREE.Group();
  root.add(skyPavilion);
  addDomePavilion(skyPavilion, -4.15, 0.55, 2.15, 1.25, 1.28, stoneMat, accentMat, domeGeo, disposables);
  addFloatingStilts(
    skyPavilion,
    [
      [-4.6, 1.7],
      [-3.7, 1.7],
      [-4.6, 2.6],
      [-3.7, 2.6],
    ],
    0.55,
    2.7,
    0.11,
    stoneMat,
    disposables
  );
  // Slender stepped sky-bridge connecting front balcony (-0.65, 1.42, 2.05) -> Sky Pavilion (-4.15, 0.79, 2.15)
  addStaircase(skyPavilion, 7, 0.36, -0.09, 0.52, -1.42, 1.32, 2.1, 'x-', stoneMat, disposables);
  addFloatingStilts(
    skyPavilion,
    [
      [-2.15, 2.1],
      [-3.05, 2.1],
    ],
    1.05,
    2.5,
    0.11,
    stoneMat,
    disposables
  );

  // 9. Landmark Interactive Glowing Plates
  const landmarks: LandmarkMeshRef[] = [
    addLandmarkPlate(root, 'archives', 0.25, 3.14, 0.25, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'kb', -1.0, 4.75, -0.95, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(bridgePivot, 'lab', 0.0, 3.16, 0.0, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'tools', 4.55, 3.53, -0.75, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'stories', -4.15, 0.79, 2.15, plateMat, plateHoverMat, disposables),
  ];
  landmarks[2].worldAnchor.set(2.25, 3.75, -0.2);

  // 10. Minimalist White Traveler & Closed Walking Loop
  const traveler = buildTraveler(travelerBodyMat, travelerHeadMat, disposables);
  root.add(traveler.root);

  const waypoints: Waypoint[] = [
    { pos: { x: 0.75, y: 3.14, z: 0.75 }, pause: 1.2 },
    { pos: { x: 0.75, y: 3.14, z: -0.95 }, pause: 0.3 },
    { pos: { x: -0.95, y: 4.75, z: -0.95 }, pause: 1.4 },
    { pos: { x: 0.75, y: 3.14, z: -0.95 }, pause: 0.2 },
    { pos: { x: -0.85, y: 3.14, z: 0.95 }, pause: 0.4 },
    { pos: { x: -1.65, y: 3.05, z: -0.15 }, pause: 0.2 },
    { pos: { x: -1.65, y: 1.48, z: 1.45 }, pause: 0.3 },
    { pos: { x: -0.65, y: 1.42, z: 2.05 }, pause: 1.3 },
    { pos: { x: -1.65, y: 1.48, z: 1.45 }, pause: 0.2 },
    { pos: { x: -1.65, y: 3.05, z: -0.15 }, pause: 0.2 },
    { pos: { x: -0.85, y: 3.14, z: 0.95 }, pause: 0.2 },
  ];

  // 11. Layered Painterly Clouds (drifting behind AND underneath the floating islands, Image 2 style)
  const clouds: CloudItem[] = [];
  const cloudSpecs: Array<[number, number, number, number, number]> = [
    // Upper sky backdrop clouds
    [-6.0, 6.4, -6.2, 6.0, 0.14],
    [1.6, 7.4, -7.4, 7.2, 0.11],
    [7.0, 5.2, -5.2, 5.6, 0.13],
    // Mid-air drifting wisps around the towers
    [-4.8, 3.0, -5.8, 5.2, 0.1],
    [5.8, 2.2, -5.4, 4.8, 0.12],
    // Lower cloud sea beneath the floating stilts
    [-2.4, -1.6, 2.8, 6.4, 0.09],
    [2.6, -1.8, 3.2, 6.8, 0.08],
    [-5.2, -1.2, 4.2, 5.2, 0.11],
    [5.6, -1.5, 1.6, 5.6, 0.1],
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
    waypoints,
    clouds,
    disposables,
  };
}
