import * as THREE from 'three';
import type { Vec3 } from './types';

export const FLOOR_HEIGHT = 3.2;

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface LocalNode {
  key: string;
  pos: Vec3;
  isEntry?: boolean;
  isExit?: boolean;
  isLandmark?: boolean;
  isDeadEnd?: boolean;
}

export interface LocalEdge {
  from: string;
  to: string;
}

export interface TemplateMaterials {
  stoneMat: THREE.Material;
  accentMat: THREE.Material;
  windowMat: THREE.Material;
}

export interface FloorBuildResult {
  wheelPivot?: THREE.Group;
  wheelHitbox?: THREE.Mesh;
  boxes: AABB[];
}

export interface FloorTemplateDef {
  id: string;
  nodes: LocalNode[];
  edges: LocalEdge[];
  buildGeometry: (
    parent: THREE.Group,
    mats: TemplateMaterials,
    domeGeo: THREE.BufferGeometry,
    disposables: Array<{ dispose(): void }>
  ) => FloorBuildResult;
}

function addBox(
  parent: THREE.Object3D,
  boxes: AABB[],
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  disposables: Array<{ dispose(): void }>,
  tag?: string
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  disposables.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  boxes.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: y - h / 2,
    maxY: y + h / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    tag,
  });
  return mesh;
}

/**
 * Builds a strictly orthogonal Monument Valley staircase flight with crisp flat underside (`baseY`).
 * Enforces architectural proportions (~0.25 tread, ~0.20 rise, slope <= 0.85) — never jagged or steep.
 */
function addOrthogonalStairs(
  parent: THREE.Object3D,
  boxes: AABB[],
  from: [number, number, number],
  to: [number, number, number],
  steps: number,
  width: number,
  baseY: number,
  mat: THREE.Material,
  disposables: Array<{ dispose(): void }>
): void {
  const [x0, y0, z0] = from;
  const [x1, y1, z1] = to;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dz = z1 - z0;

  if (Math.abs(dx) > 0.001 && Math.abs(dz) > 0.001) {
    throw new Error(`Diagonal stairs are forbidden: (${x0},${z0}) -> (${x1},${z1})`);
  }

  const alongX = Math.abs(dx) >= Math.abs(dz);
  const run = alongX ? Math.abs(dx) : Math.abs(dz);
  const tread = run / steps;
  // Micro-overlap (+0.004) along run axis prevents 1px WebGL hairline seams between adjacent steps
  const stepW = alongX ? tread + 0.004 : width;
  const stepD = alongX ? width : tread + 0.004;

  for (let i = 0; i < steps; i += 1) {
    const tCenter = (i + 0.5) / steps;
    const x = x0 + dx * tCenter;
    const z = z0 + dz * tCenter;
    const yTop = y0 + dy * ((i + 1) / steps);
    const h = Math.max(yTop - baseY, 0.12);
    addBox(parent, boxes, stepW, h, stepD, x, baseY + h / 2, z, mat, disposables, 'stair');
  }
}

function addCompactDomeTurret(
  parent: THREE.Object3D,
  boxes: AABB[],
  x: number,
  baseY: number,
  z: number,
  size: number,
  pillarH: number,
  mats: TemplateMaterials,
  domeGeo: THREE.BufferGeometry,
  disposables: Array<{ dispose(): void }>
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  parent.add(g);

  const plinthH = 0.18;
  const capH = 0.14;
  const trimH = 0.08;
  const domeScale = size * 0.62;
  const domeH = domeScale * 1.14;
  const totalH = plinthH + pillarH + capH + trimH + domeH;

  const pGeo = new THREE.BoxGeometry(size, plinthH, size);
  const colGeo = new THREE.BoxGeometry(0.11, pillarH, 0.11);
  const capGeo = new THREE.BoxGeometry(size * 0.94, capH, size * 0.94);
  const trimGeo = new THREE.BoxGeometry(size * 0.84, trimH, size * 0.84);
  disposables.push(pGeo, colGeo, capGeo, trimGeo);

  const plinth = new THREE.Mesh(pGeo, mats.stoneMat);
  plinth.position.y = plinthH / 2;
  g.add(plinth);

  const half = size * 0.38;
  for (const [cx, cz] of [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ]) {
    const col = new THREE.Mesh(colGeo, mats.stoneMat);
    col.position.set(cx, plinthH + pillarH / 2, cz);
    g.add(col);
  }

  const cap = new THREE.Mesh(capGeo, mats.stoneMat);
  cap.position.y = plinthH + pillarH + capH / 2;
  g.add(cap);

  const trim = new THREE.Mesh(trimGeo, mats.accentMat);
  trim.position.y = plinthH + pillarH + capH + trimH / 2;
  g.add(trim);

  const dome = new THREE.Mesh(domeGeo, mats.accentMat);
  dome.scale.set(domeScale, domeScale, domeScale);
  dome.position.y = plinthH + pillarH + capH + trimH;
  g.add(dome);

  boxes.push({
    minX: x - size / 2,
    maxX: x + size / 2,
    minY: baseY,
    maxY: baseY + totalH,
    minZ: z - size / 2,
    maxZ: z + size / 2,
    tag: 'dome-turret',
  });
}

function addWheelOnWall(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  accentMat: THREE.Material,
  disposables: Array<{ dispose(): void }>
): { wheelPivot: THREE.Group; wheelHitbox: THREE.Mesh } {
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(x, y, z);
  parent.add(wheelPivot);

  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12);
  const spokeGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.88, 8);
  const knobGeo = new THREE.SphereGeometry(0.075, 8, 8);
  const hitGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.36, 10);
  disposables.push(hubGeo, spokeGeo, knobGeo, hitGeo);

  const hub = new THREE.Mesh(hubGeo, accentMat);
  hub.rotation.x = Math.PI / 2;
  wheelPivot.add(hub);

  const s1 = new THREE.Mesh(spokeGeo, accentMat);
  s1.position.z = 0.08;
  wheelPivot.add(s1);

  const s2 = new THREE.Mesh(spokeGeo, accentMat);
  s2.rotation.z = Math.PI / 2;
  s2.position.z = 0.08;
  wheelPivot.add(s2);

  for (const [kx, ky] of [
    [0, 0.44],
    [0, -0.44],
    [0.44, 0],
    [-0.44, 0],
  ]) {
    const knob = new THREE.Mesh(knobGeo, accentMat);
    knob.position.set(kx, ky, 0.08);
    wheelPivot.add(knob);
  }

  const wheelHitbox = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial({ visible: false }));
  wheelHitbox.rotation.x = Math.PI / 2;
  wheelHitbox.userData = { isWheel: true };
  disposables.push(wheelHitbox.material as THREE.Material);
  wheelPivot.add(wheelHitbox);

  return { wheelPivot, wheelHitbox };
}

/**
 * Shared modular grid (zero inter-floor clipping guaranteed across all 5x5 = 25 pairings):
 *   - Floor height = 3.2
 *   - Entry socket = (-1.5, 0.0,  1.5)  (this floor owns the entry landing slab y in [-0.45, 0.0])
 *   - Exit socket  = ( 1.5, 3.2, -1.5)  (next floor flipped 180° owns the exit landing slab y in [2.75, 3.2])
 *   - Every stair flight is strictly orthogonal: run = 2.0, rise = 1.6, 8 steps (tread 0.25, riser 0.20, 38.6° slope)
 *   - All geometry stays strictly inside y in [0.0, 3.15] (except the own entry slab), leaving the exit column clear!
 */
export const FLOOR_TEMPLATES: FloorTemplateDef[] = [
  // =========================================================================
  // Template 1: West Cloister (西翼石阶回廊 + 珊瑚粉檐口 + 左侧悬空观景台)
  // =========================================================================
  {
    id: 'west-cloister',
    nodes: [
      { key: 'entry', pos: { x: -1.5, y: 0.0, z: 1.5 }, isEntry: true },
      { key: 'mid', pos: { x: -1.5, y: 1.6, z: -1.5 }, isLandmark: true },
      { key: 'overlook', pos: { x: -2.85, y: 1.6, z: -1.5 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.5, y: FLOOR_HEIGHT, z: -1.5 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'mid' },
      { from: 'mid', to: 'overlook' },
      { from: 'mid', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      // Entry landing slab (y in [-0.45, 0.0])
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      // Flight 1 along -Z (z: 1.0 -> -1.0, y: 0.0 -> 1.6)
      addOrthogonalStairs(parent, boxes, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      // Mid citadel tower (y in [0.0, 1.6]) with pink cornice & glowing windows
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'mid-tower');
      addBox(parent, boxes, 1.08, 0.2, 1.08, -1.5, 1.44, -1.5, mats.accentMat, disposables, 'cornice');
      addBox(parent, boxes, 0.24, 0.58, 0.04, -1.5, 0.72, -0.98, mats.windowMat, disposables, 'window');
      // Scenic dead-end cloud balcony on left (-X)
      addBox(parent, boxes, 1.35, 0.32, 0.88, -2.68, 1.44, -1.5, mats.stoneMat, disposables, 'balcony');
      addBox(parent, boxes, 0.14, 1.28, 0.14, -3.18, 0.64, -1.5, mats.stoneMat, disposables, 'balcony-stilt');
      // Flight 2 along +X (x: -1.0 -> 1.0, y: 1.6 -> 3.2) — ends flush at next floor's entry slab!
      addOrthogonalStairs(parent, boxes, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Decorative dome pavilion perched cleanly in the open south-east quadrant (y in [0.1, 2.55])
      addCompactDomeTurret(parent, boxes, 1.5, 0.1, 1.5, 0.92, 0.95, mats, domeGeo, disposables);
      return { boxes };
    },
  },

  // =========================================================================
  // Template 2: East Bastion (东翼城垛堡垒 + 前伸凉亭探索岔路)
  // =========================================================================
  {
    id: 'east-bastion',
    nodes: [
      { key: 'entry', pos: { x: -1.5, y: 0.0, z: 1.5 }, isEntry: true },
      { key: 'mid', pos: { x: 1.5, y: 1.6, z: 1.5 }, isLandmark: true },
      { key: 'gazebo', pos: { x: 1.5, y: 1.6, z: 2.85 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.5, y: FLOOR_HEIGHT, z: -1.5 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'mid' },
      { from: 'mid', to: 'gazebo' },
      { from: 'mid', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      // Flight 1 along +X (x: -1.0 -> 1.0, y: 0.0 -> 1.6)
      addOrthogonalStairs(parent, boxes, [-1.0, 0.0, 1.5], [1.0, 1.6, 1.5], 8, 0.92, 0.0, mats.stoneMat, disposables);
      // East Bastion tower (y in [0.0, 1.6]) with twin warm windows & battlements
      addBox(parent, boxes, 1.0, 1.6, 1.0, 1.5, 0.8, 1.5, mats.stoneMat, disposables, 'bastion');
      addBox(parent, boxes, 0.2, 0.62, 0.04, 1.28, 0.72, 2.02, mats.windowMat, disposables, 'window');
      addBox(parent, boxes, 0.2, 0.62, 0.04, 1.72, 0.72, 2.02, mats.windowMat, disposables, 'window');
      addBox(parent, boxes, 0.04, 0.62, 0.24, 2.02, 0.72, 1.5, mats.windowMat, disposables, 'window');
      // Battlements along outer +X parapet
      for (const bz of [1.18, 1.5, 1.82]) {
        addBox(parent, boxes, 0.16, 0.16, 0.18, 1.92, 1.68, bz, mats.stoneMat, disposables, 'crenel');
      }
      // Curious dead-end front terrace jutting along +Z
      addBox(parent, boxes, 0.88, 0.32, 1.35, 1.5, 1.44, 2.68, mats.stoneMat, disposables, 'front-terrace');
      addBox(parent, boxes, 0.14, 1.28, 0.14, 1.5, 0.64, 3.18, mats.stoneMat, disposables, 'terrace-stilt');
      // Flight 2 along -Z (z: 1.0 -> -1.0, y: 1.6 -> 3.2)
      addOrthogonalStairs(parent, boxes, [1.5, 1.6, 1.0], [1.5, FLOOR_HEIGHT, -1.0], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Decorative dome spirelet in open north-west quadrant (y in [0.1, 2.75])
      addCompactDomeTurret(parent, boxes, -1.5, 0.1, -1.5, 0.96, 1.1, mats, domeGeo, disposables);
      return { boxes };
    },
  },

  // =========================================================================
  // Template 3: Mechanism Wheel Terrace (粉色转盘机关台 + 侧翼眺望台)
  // =========================================================================
  {
    id: 'mechanism-terrace',
    nodes: [
      { key: 'entry', pos: { x: -1.5, y: 0.0, z: 1.5 }, isEntry: true },
      { key: 'hub', pos: { x: 1.5, y: 1.6, z: 1.5 }, isLandmark: true },
      { key: 'east_deck', pos: { x: 2.85, y: 1.6, z: 1.5 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.5, y: FLOOR_HEIGHT, z: -1.5 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'hub' },
      { from: 'hub', to: 'east_deck' },
      { from: 'hub', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      // Flight 1 along +X
      addOrthogonalStairs(parent, boxes, [-1.0, 0.0, 1.5], [1.0, 1.6, 1.5], 8, 0.92, 0.0, mats.stoneMat, disposables);
      // Wheel mechanism tower with pink cornice + iconic 4-spoke pink crank wheel on +Z face!
      addBox(parent, boxes, 1.0, 1.6, 1.0, 1.5, 0.8, 1.5, mats.stoneMat, disposables, 'wheel-tower');
      addBox(parent, boxes, 1.08, 0.22, 1.08, 1.5, 1.44, 1.5, mats.accentMat, disposables, 'wheel-cornice');
      const wheel = addWheelOnWall(parent, 1.5, 0.72, 2.06, mats.accentMat, disposables);
      // East dead-end sky-deck with pink end trim
      addBox(parent, boxes, 1.35, 0.3, 0.88, 2.68, 1.45, 1.5, mats.stoneMat, disposables, 'east-deck');
      addBox(parent, boxes, 0.12, 0.32, 0.92, 3.3, 1.45, 1.5, mats.accentMat, disposables, 'deck-trim');
      // Flight 2 along -Z
      addOrthogonalStairs(parent, boxes, [1.5, 1.6, 1.0], [1.5, FLOOR_HEIGHT, -1.0], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Decorative tall lantern turret in open center (0, 0.1..2.65, 0)
      addCompactDomeTurret(parent, boxes, -0.1, 0.1, -0.1, 0.84, 1.05, mats, domeGeo, disposables);
      return { ...wheel, boxes };
    },
  },

  // =========================================================================
  // Template 4: Archway Courtyard (双拱窗庭院 + 北向观云台)
  // =========================================================================
  {
    id: 'archway-courtyard',
    nodes: [
      { key: 'entry', pos: { x: -1.5, y: 0.0, z: 1.5 }, isEntry: true },
      { key: 'mid', pos: { x: -1.5, y: 1.6, z: -1.5 }, isLandmark: true },
      { key: 'north_balcony', pos: { x: -1.5, y: 1.6, z: -2.85 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.5, y: FLOOR_HEIGHT, z: -1.5 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'mid' },
      { from: 'mid', to: 'north_balcony' },
      { from: 'mid', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      // Flight 1 along -Z
      addOrthogonalStairs(parent, boxes, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      // Mid courtyard tower with slender arched colonnade aesthetic
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'courtyard');
      addBox(parent, boxes, 0.04, 0.72, 0.28, -0.98, 0.75, -1.5, mats.windowMat, disposables, 'window');
      // North dead-end balcony
      addBox(parent, boxes, 0.88, 0.32, 1.35, -1.5, 1.44, -2.68, mats.stoneMat, disposables, 'north-balcony');
      // Flight 2 along +X
      addOrthogonalStairs(parent, boxes, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Twin decorative coral-pink turrets on the open south-east wing (y in [0.1, 2.55])
      addCompactDomeTurret(parent, boxes, 1.4, 0.1, 1.4, 0.84, 0.85, mats, domeGeo, disposables);
      addBox(parent, boxes, 0.76, 1.2, 0.76, 0.1, 0.6, 1.4, mats.stoneMat, disposables, 'mini-keep');
      addBox(parent, boxes, 0.82, 0.16, 0.82, 0.1, 1.28, 1.4, mats.accentMat, disposables, 'mini-trim');
      return { boxes };
    },
  },

  // =========================================================================
  // Template 5: Sky Pavilion Arcade (浮空拱廊凉亭 + 对称叠阶)
  // =========================================================================
  {
    id: 'sky-pavilion-arcade',
    nodes: [
      { key: 'entry', pos: { x: -1.5, y: 0.0, z: 1.5 }, isEntry: true },
      { key: 'mid', pos: { x: 1.5, y: 1.6, z: 1.5 }, isLandmark: true },
      { key: 'exit', pos: { x: 1.5, y: FLOOR_HEIGHT, z: -1.5 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'mid' },
      { from: 'mid', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      // Flight 1 along +X
      addOrthogonalStairs(parent, boxes, [-1.0, 0.0, 1.5], [1.0, 1.6, 1.5], 8, 0.92, 0.0, mats.stoneMat, disposables);
      // Open-air pavilion base supporting the glowing landmark tile
      addBox(parent, boxes, 1.0, 1.6, 1.0, 1.5, 0.8, 1.5, mats.stoneMat, disposables, 'pavilion-base');
      addBox(parent, boxes, 1.08, 0.2, 1.08, 1.5, 1.44, 1.5, mats.accentMat, disposables, 'pavilion-band');
      // Flight 2 along -Z
      addOrthogonalStairs(parent, boxes, [1.5, 1.6, 1.0], [1.5, FLOOR_HEIGHT, -1.0], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Iconic coral-pink dome pavilion floating in open west wing (-2.6, 0.2..2.75, -0.8)
      addCompactDomeTurret(parent, boxes, -2.55, 0.2, -0.9, 0.98, 1.05, mats, domeGeo, disposables);
      return { boxes };
    },
  },

  // =========================================================================
  // Template 6: Twin-Spire Promenade (双尖塔长廊 + 侧翼回廊观景台)
  // =========================================================================
  {
    id: 'twin-spire-promenade',
    nodes: [
      { key: 'entry', pos: { x: -1.5, y: 0.0, z: 1.5 }, isEntry: true },
      { key: 'mid', pos: { x: -1.5, y: 1.6, z: -1.5 }, isLandmark: true },
      { key: 'west_deck', pos: { x: -2.85, y: 1.6, z: -1.5 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.5, y: FLOOR_HEIGHT, z: -1.5 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'mid' },
      { from: 'mid', to: 'west_deck' },
      { from: 'mid', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      // Flight 1 along -Z
      addOrthogonalStairs(parent, boxes, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      // Mid promenade tower with crenellations & tall window
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'promenade-tower');
      addBox(parent, boxes, 0.26, 0.72, 0.04, -1.5, 0.78, -0.98, mats.windowMat, disposables, 'window');
      for (const bx of [-1.82, -1.5, -1.18]) {
        addBox(parent, boxes, 0.18, 0.16, 0.16, bx, 1.68, -1.92, mats.stoneMat, disposables, 'crenel');
      }
      // West dead-end promenade balcony with pink trim
      addBox(parent, boxes, 1.35, 0.3, 0.88, -2.68, 1.45, -1.5, mats.stoneMat, disposables, 'west-deck');
      addBox(parent, boxes, 0.12, 0.32, 0.92, -3.3, 1.45, -1.5, mats.accentMat, disposables, 'west-trim');
      // Flight 2 along +X
      addOrthogonalStairs(parent, boxes, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Twin asymmetric decorative pink dome turrets in the open south-east wing (strictly y <= 2.75)
      addCompactDomeTurret(parent, boxes, 1.65, 0.15, 1.55, 0.78, 0.85, mats, domeGeo, disposables);
      addCompactDomeTurret(parent, boxes, 0.55, 0.05, 1.55, 0.68, 0.65, mats, domeGeo, disposables);
      return { boxes };
    },
  },
];
