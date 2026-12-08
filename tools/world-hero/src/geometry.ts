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

export interface LilyItem {
  group: THREE.Group;
  baseY: number;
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
  waterMat: THREE.MeshBasicMaterial;
  reflectionMat: THREE.MeshBasicMaterial;
  lilyMat: THREE.MeshBasicMaterial;
  lotusMat: THREE.MeshBasicMaterial;
  sparkleMat: THREE.MeshBasicMaterial;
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
  lilies: LilyItem[];
  sparkles: THREE.Mesh[];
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

function addWaterReflection(
  parent: THREE.Object3D,
  w: number,
  length: number,
  x: number,
  z: number,
  mat: THREE.Material,
  disposables: Array<{ dispose(): void }>
): void {
  // In an isometric camera at (+1, +y, +1), "straight down on screen" on y=0 runs along (+1, 0, +1).
  const geo = new THREE.PlaneGeometry(w, length);
  disposables.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = -Math.PI / 4;
  const offset = length * 0.36;
  mesh.position.set(x + offset, 0.015, z + offset);
  parent.add(mesh);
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

  // Plinth
  addBox(g, size, 0.24, size, 0, 0.12, 0, stoneMat, disposables);

  // 4 slender corner pillars
  const half = size * 0.4;
  const corners: Array<[number, number]> = [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ];
  for (const [cx, cz] of corners) {
    addBox(g, 0.13, pillarH, 0.13, cx, 0.24 + pillarH / 2, cz, stoneMat, disposables);
  }

  // Upper cornice cap
  addBox(g, size * 0.96, 0.2, size * 0.96, 0, 0.24 + pillarH + 0.1, 0, stoneMat, disposables);
  addBox(g, size * 0.86, 0.12, size * 0.86, 0, 0.24 + pillarH + 0.26, 0, accentMat, disposables);

  // Pink onion dome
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

  // Flared white tunic (Ida-inspired minimalist silhouette)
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
    palette.water
  );
  const accentMat = createTriToneMaterial(
    palette.accentTop,
    palette.accentLight,
    palette.accentShadow,
    palette.stoneDeep,
    palette.water
  );
  const windowMat = new THREE.MeshBasicMaterial({ color: palette.windowColor });
  const waterMat = new THREE.MeshBasicMaterial({ color: palette.water });
  const reflectionMat = new THREE.MeshBasicMaterial({
    color: palette.waterReflection,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const lilyMat = new THREE.MeshBasicMaterial({ color: palette.lilyPad });
  const lotusMat = new THREE.MeshBasicMaterial({ color: palette.lotus });
  const sparkleMat = new THREE.MeshBasicMaterial({
    color: palette.sparkle,
    transparent: true,
    opacity: 0.75,
  });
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
    waterMat,
    reflectionMat,
    lilyMat,
    lotusMat,
    sparkleMat,
    travelerBodyMat,
    travelerHeadMat,
    plateMat,
    plateHoverMat,
    cloudMat
  );
  if (cloudTexture) disposables.push(cloudTexture);

  const domeGeo = createOnionDomeGeometry();
  disposables.push(domeGeo);

  // 1. Calm Water Plane
  const waterGeo = new THREE.PlaneGeometry(46, 46);
  disposables.push(waterGeo);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0;
  root.add(waterMesh);

  // Water Reflections (stretched straight down on screen from major foundations)
  addWaterReflection(root, 3.0, 4.6, -0.2, 0.1, reflectionMat, disposables);
  addWaterReflection(root, 2.8, 4.2, 4.2, -0.6, reflectionMat, disposables);
  addWaterReflection(root, 1.3, 2.4, -4.3, 2.2, reflectionMat, disposables);
  addWaterReflection(root, 1.2, 2.8, 2.1, -2.5, reflectionMat, disposables);

  // 2. Central Citadel (Archives / Main Square)
  const citadel = new THREE.Group();
  root.add(citadel);
  // Lower submerged plinth + colonnade stilts
  addBox(citadel, 3.2, 1.4, 3.2, 0, 0.7, 0, stoneMat, disposables);
  // Mid body
  addBox(citadel, 2.85, 1.25, 2.85, 0, 2.02, 0, stoneMat, disposables);
  // Iconic Coral-Pink Cornice Band with portholes
  addBox(citadel, 3.02, 0.36, 3.02, 0, 2.82, 0, accentMat, disposables);
  // Upper Courtyard Deck
  addBox(citadel, 2.75, 0.14, 2.75, 0, 3.07, 0, stoneMat, disposables);

  // Decorative recessed arched doorway on front-right (+Z) and front-left (+X)
  addBox(citadel, 0.56, 0.95, 0.08, 0.35, 0.85, 1.62, windowMat, disposables);
  addBox(citadel, 0.08, 0.82, 0.5, 1.44, 1.95, 0.2, windowMat, disposables);

  // Porthole accents along pink cornice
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

  // Front lower terrace + side staircase leading up to courtyard
  addBox(citadel, 1.35, 1.4, 1.1, -0.7, 0.7, 2.05, stoneMat, disposables);
  addStaircase(citadel, 9, 0.78, 0.18, 0.2, -1.65, 1.48, 1.4, 'z-', stoneMat, disposables);

  // 3. Tall Spire Tower (Knowledge Base /kb/) — Back-left corner with pink onion dome
  const spire = new THREE.Group();
  root.add(spire);
  // 4 tall slender stilts rising from courtyard
  for (const [sx, sz] of [
    [-1.45, -1.45],
    [-0.55, -1.45],
    [-1.45, -0.55],
    [-0.55, -0.55],
  ]) {
    addBox(spire, 0.16, 2.4, 0.16, sx, 4.2, sz, stoneMat, disposables);
  }
  // Upper Spire Chamber
  addBox(spire, 1.12, 1.35, 1.12, -1.0, 5.95, -1.0, stoneMat, disposables);
  addBox(spire, 0.36, 0.72, 0.08, -1.0, 5.85, -0.43, windowMat, disposables);
  addBox(spire, 0.08, 0.72, 0.36, -0.43, 5.85, -1.0, windowMat, disposables);
  // Pink Crown & Onion Dome
  addBox(spire, 1.18, 0.26, 1.18, -1.0, 6.75, -1.0, accentMat, disposables);
  const spireDome = new THREE.Mesh(domeGeo, accentMat);
  spireDome.scale.set(0.86, 0.96, 0.86);
  spireDome.position.set(-1.0, 6.86, -1.0);
  spire.add(spireDome);

  // Monument Valley impossible-style upper bridge arm extending from spire over courtyard
  addBox(spire, 0.72, 0.28, 2.3, -1.0, 5.15, 0.55, stoneMat, disposables);
  addBox(spire, 0.68, 2.1, 0.68, -1.0, 4.05, 1.35, stoneMat, disposables);
  // Connecting high staircase up from courtyard toward spire
  addStaircase(spire, 8, 0.2, 0.19, 0.7, 0.65, 3.16, -0.95, 'x-', stoneMat, disposables);
  addBox(spire, 0.95, 0.26, 0.95, -1.0, 4.62, -0.95, stoneMat, disposables);

  // 4. Pink Rotatable Wheel Mechanism (mounted prominently on the front-facing +Z wall of Citadel)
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

  // 5. Rotatable Bridge Assembly (Lab /lab/) — turns 90 deg when wheel is spun!
  const bridgePivot = new THREE.Group();
  bridgePivot.position.set(2.25, 0, -0.2);
  root.add(bridgePivot);

  // Central slender column rising from water
  addBox(bridgePivot, 0.24, 3.0, 0.24, 0, 1.5, 0, stoneMat, disposables);
  addBox(bridgePivot, 0.88, 0.34, 0.88, 0, 2.95, 0, stoneMat, disposables);
  // Movable walkway span (bridges Citadel <-> East Fortress when rotated to 0)
  addBox(bridgePivot, 2.35, 0.24, 0.72, 0, 3.04, 0, stoneMat, disposables);
  // Subtle pink end-trim on movable bridge
  addBox(bridgePivot, 0.14, 0.26, 0.76, -1.12, 3.04, 0, accentMat, disposables);
  addBox(bridgePivot, 0.14, 0.26, 0.76, 1.12, 3.04, 0, accentMat, disposables);

  // 6. East Terraced Fortress (Tools /tools/) — Right-side crenellated monument with twin pink domes
  const fortress = new THREE.Group();
  fortress.position.set(4.55, 0, -0.75);
  root.add(fortress);

  addBox(fortress, 2.6, 2.2, 2.5, 0, 1.1, 0, stoneMat, disposables);
  addBox(fortress, 2.2, 1.35, 2.1, 0.1, 2.85, -0.1, stoneMat, disposables);
  // Tall narrow arched windows (lit warmly at night)
  for (const wx of [-0.65, 0.0, 0.65]) {
    addBox(fortress, 0.24, 1.15, 0.08, wx, 1.05, 1.26, windowMat, disposables);
  }
  for (const wz of [-0.5, 0.3]) {
    addBox(fortress, 0.08, 0.9, 0.24, 1.31, 1.15, wz, windowMat, disposables);
  }
  // Crenellations along upper parapet
  for (let i = -2; i <= 2; i += 1) {
    addBox(fortress, 0.26, 0.24, 0.24, i * 0.45 + 0.1, 3.64, 0.88, stoneMat, disposables);
    addBox(fortress, 0.24, 0.24, 0.26, 1.08, 3.64, i * 0.42 - 0.1, stoneMat, disposables);
  }
  // Twin coral-pink dome turrets
  addDomePavilion(fortress, -0.72, 3.5, -0.72, 0.85, 0.88, stoneMat, accentMat, domeGeo, disposables);
  addDomePavilion(fortress, 0.75, 3.5, 0.62, 0.78, 0.76, stoneMat, accentMat, domeGeo, disposables);
  // Exterior stepped stairs descending to water terrace
  addStaircase(fortress, 7, 0.62, 0.18, 0.2, 0.75, 0.16, 1.32, 'z+', stoneMat, disposables);

  // 7. Distant Tall Stilt Arch (Right-back architectural echo from Image 1)
  const backArch = new THREE.Group();
  backArch.position.set(1.9, 0, -2.9);
  root.add(backArch);
  addBox(backArch, 0.14, 3.1, 0.14, -0.45, 1.55, 0, stoneMat, disposables);
  addBox(backArch, 0.14, 3.1, 0.14, 0.45, 1.55, 0, stoneMat, disposables);
  addBox(backArch, 1.4, 0.34, 0.62, 0, 3.25, 0, stoneMat, disposables);
  addBox(backArch, 0.62, 1.7, 0.62, 0.4, 4.25, 0, stoneMat, disposables);

  // 8. Waterfront Gazebo (1001 Nights /stories/) — Left foreground delicate pavilion
  addDomePavilion(root, -4.25, 0.04, 2.25, 1.25, 1.28, stoneMat, accentMat, domeGeo, disposables);

  // 9. Landmark Interactive Glowing Plates
  const landmarks: LandmarkMeshRef[] = [
    addLandmarkPlate(root, 'archives', 0.25, 3.14, 0.25, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'kb', -1.0, 4.75, -0.95, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(bridgePivot, 'lab', 0.0, 3.16, 0.0, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'tools', 4.55, 3.53, -0.75, plateMat, plateHoverMat, disposables),
    addLandmarkPlate(root, 'stories', -4.25, 0.28, 2.25, plateMat, plateHoverMat, disposables),
  ];

  // Update anchor for `lab` to world space (matches bridgePivot position)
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

  // 11. Floating Lily Pads & Pink Lotus Blooms on the Water
  const lilies: LilyItem[] = [];
  const padGeo = new THREE.CircleGeometry(0.32, 16, 0.18, Math.PI * 1.85);
  const petalGeo = new THREE.ConeGeometry(0.09, 0.24, 5);
  disposables.push(padGeo, petalGeo);

  const lilyPositions: Array<[number, number, number, boolean]> = [
    [-2.7, 2.9, 1.0, true],
    [-3.3, 1.2, 0.85, false],
    [-2.2, 3.9, 0.78, false],
    [-5.4, 3.1, 0.92, false],
    [-1.4, 4.3, 1.05, false],
    [0.8, 3.8, 0.95, true],
    [1.9, 3.2, 0.8, false],
    [3.1, 2.8, 0.9, false],
    [5.8, 1.8, 0.95, true],
    [4.4, -3.5, 0.85, false],
    [3.3, -4.2, 0.72, false],
    [-3.5, -2.6, 0.88, false],
  ];

  const count = compact ? 7 : lilyPositions.length;
  for (let i = 0; i < count; i += 1) {
    const [lx, lz, scale, hasLotus] = lilyPositions[i];
    const group = new THREE.Group();
    group.position.set(lx, 0.03, lz);

    const pad = new THREE.Mesh(padGeo, lilyMat);
    pad.rotation.x = -Math.PI / 2;
    pad.rotation.z = i * 1.3;
    pad.scale.setScalar(scale);
    group.add(pad);

    if (hasLotus) {
      for (let p = 0; p < 5; p += 1) {
        const petal = new THREE.Mesh(petalGeo, lotusMat);
        const angle = (p / 5) * Math.PI * 2;
        petal.position.set(Math.cos(angle) * 0.08, 0.1, Math.sin(angle) * 0.08);
        petal.rotation.z = -Math.cos(angle) * 0.65;
        petal.rotation.x = Math.sin(angle) * 0.65;
        group.add(petal);
      }
    }

    root.add(group);
    lilies.push({ group, baseY: 0.03, phase: i * 0.9 });
  }

  // 12. Subtle Diamond Water Sparkles
  const sparkles: THREE.Mesh[] = [];
  const sparkleGeo = new THREE.PlaneGeometry(0.18, 0.18);
  disposables.push(sparkleGeo);
  const sparkleCoords: Array<[number, number]> = [
    [-2.4, 4.6],
    [-0.9, 3.7],
    [1.6, 2.3],
    [2.7, 1.9],
    [-3.8, 3.6],
    [0.2, 4.9],
  ];
  for (const [sx, sz] of sparkleCoords) {
    const sp = new THREE.Mesh(sparkleGeo, sparkleMat);
    sp.rotation.x = -Math.PI / 2;
    sp.rotation.z = Math.PI / 4;
    sp.position.set(sx, 0.025, sz);
    root.add(sp);
    sparkles.push(sp);
  }

  // 13. Soft Painterly Clouds Drifting Behind the Architecture
  const clouds: CloudItem[] = [];
  const cloudSpecs: Array<[number, number, number, number, number]> = [
    [-6.2, 6.2, -5.8, 5.4, 0.14],
    [1.4, 7.6, -7.2, 6.2, 0.1],
    [6.5, 5.4, -4.8, 4.8, 0.12],
    [-3.5, 3.6, -6.5, 4.4, 0.09],
  ];
  const cloudCount = compact ? 2 : cloudSpecs.length;
  for (let i = 0; i < cloudCount; i += 1) {
    const [cx, cy, cz, scale, speed] = cloudSpecs[i];
    const sprite = new THREE.Sprite(cloudMat);
    sprite.position.set(cx, cy, cz);
    sprite.scale.set(scale * 1.45, scale * 0.9, 1);
    root.add(sprite);
    clouds.push({
      sprite,
      baseX: cx,
      baseY: cy,
      baseZ: cz,
      speed,
      driftRange: 1.2,
      phase: i * 1.7,
    });
  }

  return {
    root,
    stoneMat,
    accentMat,
    windowMat,
    waterMat,
    reflectionMat,
    lilyMat,
    lotusMat,
    sparkleMat,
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
    lilies,
    sparkles,
    disposables,
  };
}
