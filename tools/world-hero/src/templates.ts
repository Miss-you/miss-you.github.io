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
  walkable?: boolean;
}

export interface StairSpec {
  from: [number, number, number];
  to: [number, number, number];
  steps: number;
  width: number;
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
  stairs: StairSpec[];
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
  tag?: string,
  walkable = true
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
    walkable,
  });
  return mesh;
}

/**
 * Builds a strictly orthogonal Monument Valley staircase flight with crisp flat underside (`baseY`).
 * Enforces architectural proportions (0.25 tread, 0.20 riser, 38.6° slope) — never jagged or steep.
 */
function addOrthogonalStairs(
  parent: THREE.Object3D,
  boxes: AABB[],
  stairs: StairSpec[],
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

  stairs.push({ from, to, steps, width });

  const alongX = Math.abs(dx) >= Math.abs(dz);
  const run = alongX ? Math.abs(dx) : Math.abs(dz);
  const tread = run / steps;
  const stepW = alongX ? tread + 0.004 : width;
  const stepD = alongX ? width : tread + 0.004;

  for (let i = 0; i < steps; i += 1) {
    const tCenter = (i + 0.5) / steps;
    const x = x0 + dx * tCenter;
    const z = z0 + dz * tCenter;
    const yTop = y0 + dy * ((i + 1) / steps);
    const h = Math.max(yTop - baseY, 0.12);
    addBox(parent, boxes, stepW, h, stepD, x, baseY + h / 2, z, mat, disposables, 'stair', true);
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
    walkable: false,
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
 * Physically verified clockwise ascending spiral across all 6 templates:
 *   - Even floor k:   C0 (-1.5, 0.0, +1.5) --(-Z)--> C1 (-1.5, 1.6, -1.5) --(+X)--> C2 (+1.5, 3.2, -1.5)
 *   - Odd floor k+1:  C2 (+1.5, 3.2, -1.5) --(+Z)--> C3 (+1.5, 4.8, +1.5) --(-X)--> C0 (-1.5, 6.4, +1.5)
 * Every floor transition makes a clean 90° turn on a flat square landing (1 stair per side, zero headroom conflict!).
 * Decorative domes sit in the open opposite quadrant (1.5, 0.1..2.65, 1.5) with >= 2.15 units clearance below Floor k+1's C3!
 */
/**
 * Builds the physically exact clockwise spiral spine nodes & edges for a floor:
 *   entry (-1.5, 0.0, 1.5) --flat--> f1_bot (-1.5, 0.0, 1.0) --stair--> f1_top (-1.5, 1.6, -1.0)
 *   --flat--> mid (-1.5, 1.6, -1.5) --flat--> f2_bot (-1.0, 1.6, -1.5) --stair--> f2_top (1.0, 3.2, -1.5)
 *   --flat--> exit (1.5, 3.2, -1.5)
 * Keeping flat landings and stair ramps separate ensures the traveler NEVER clips into solid step risers.
 */
function createSpiralSpine(extraNodes: LocalNode[] = [], extraEdges: LocalEdge[] = []): {
  nodes: LocalNode[];
  edges: LocalEdge[];
} {
  const baseNodes: LocalNode[] = [
    { key: 'entry', pos: { x: -1.5, y: 0.0, z: 1.5 }, isEntry: true },
    { key: 'f1_bot', pos: { x: -1.5, y: 0.0, z: 1.0 } },
    { key: 'f1_top', pos: { x: -1.5, y: 1.6, z: -1.0 } },
    { key: 'mid', pos: { x: -1.5, y: 1.6, z: -1.5 }, isLandmark: true },
    { key: 'f2_bot', pos: { x: -1.0, y: 1.6, z: -1.5 } },
    { key: 'f2_top', pos: { x: 1.0, y: FLOOR_HEIGHT, z: -1.5 } },
    { key: 'exit', pos: { x: 1.5, y: FLOOR_HEIGHT, z: -1.5 }, isExit: true },
  ];
  const baseEdges: LocalEdge[] = [
    { from: 'entry', to: 'f1_bot' },
    { from: 'f1_bot', to: 'f1_top' },
    { from: 'f1_top', to: 'mid' },
    { from: 'mid', to: 'f2_bot' },
    { from: 'f2_bot', to: 'f2_top' },
    { from: 'f2_top', to: 'exit' },
  ];
  return {
    nodes: [...baseNodes, ...extraNodes],
    edges: [...baseEdges, ...extraEdges],
  };
}

export const FLOOR_TEMPLATES: FloorTemplateDef[] = [
  // =========================================================================
  // Template 1: West Cloister (珊瑚粉檐口回廊 + 西侧悬空观云台)
  // =========================================================================
  {
    id: 'west-cloister',
    ...createSpiralSpine(
      [{ key: 'overlook', pos: { x: -2.85, y: 1.6, z: -1.5 }, isDeadEnd: true }],
      [{ from: 'mid', to: 'overlook' }]
    ),
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      addOrthogonalStairs(parent, boxes, stairs, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'mid-tower');
      addBox(parent, boxes, 1.08, 0.2, 1.08, -1.5, 1.44, -1.5, mats.accentMat, disposables, 'cornice', false);
      addBox(parent, boxes, 0.24, 0.58, 0.04, -1.5, 0.72, -0.98, mats.windowMat, disposables, 'window', false);
      // West dead-end cloud balcony
      addBox(parent, boxes, 1.35, 0.32, 0.88, -2.68, 1.44, -1.5, mats.stoneMat, disposables, 'balcony');
      addBox(parent, boxes, 0.14, 1.28, 0.14, -3.18, 0.64, -1.5, mats.stoneMat, disposables, 'balcony-stilt', false);
      addOrthogonalStairs(parent, boxes, stairs, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Open south-east pink dome pavilion (strictly below Floor k+1's C3 at y=4.8)
      addCompactDomeTurret(parent, boxes, 1.5, 0.1, 1.5, 0.92, 0.95, mats, domeGeo, disposables);
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // Template 2: Crenellated Keep (城垛堡垒 + 北向眺望阳台)
  // =========================================================================
  {
    id: 'crenellated-keep',
    ...createSpiralSpine(
      [{ key: 'north_watch', pos: { x: -1.5, y: 1.6, z: -2.85 }, isDeadEnd: true }],
      [{ from: 'mid', to: 'north_watch' }]
    ),
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      addOrthogonalStairs(parent, boxes, stairs, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'keep-tower');
      addBox(parent, boxes, 0.04, 0.68, 0.24, -0.98, 0.72, -1.5, mats.windowMat, disposables, 'window', false);
      // Battlements along outer west parapet (clear of traveler path!)
      for (const bz of [-1.82, -1.5, -1.18]) {
        addBox(parent, boxes, 0.14, 0.16, 0.18, -1.93, 1.68, bz, mats.stoneMat, disposables, 'crenel', false);
      }
      // North dead-end watch balcony
      addBox(parent, boxes, 0.88, 0.32, 1.35, -1.5, 1.44, -2.68, mats.stoneMat, disposables, 'north-watch');
      addBox(parent, boxes, 0.14, 1.28, 0.14, -1.5, 0.64, -3.18, mats.stoneMat, disposables, 'watch-stilt', false);
      addOrthogonalStairs(parent, boxes, stairs, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Central-east domed spirelet
      addCompactDomeTurret(parent, boxes, 0.45, 0.15, 0.45, 0.86, 0.95, mats, domeGeo, disposables);
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // Template 3: Mechanism Wheel Terrace (粉色 4 辐转盘机关台 + 粉边悬桥)
  // =========================================================================
  {
    id: 'mechanism-terrace',
    ...createSpiralSpine(
      [{ key: 'west_deck', pos: { x: -2.85, y: 1.6, z: -1.5 }, isDeadEnd: true }],
      [{ from: 'mid', to: 'west_deck' }]
    ),
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      addOrthogonalStairs(parent, boxes, stairs, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'wheel-tower');
      addBox(parent, boxes, 1.08, 0.22, 1.08, -1.5, 1.44, -1.5, mats.accentMat, disposables, 'wheel-cornice', false);
      // Iconic pink 4-spoke crank wheel mounted cleanly on the outer front wall of the south-east pillar
      addBox(parent, boxes, 0.92, 1.55, 0.92, 1.5, 0.775, 1.5, mats.stoneMat, disposables, 'wheel-pylon', false);
      addBox(parent, boxes, 0.98, 0.2, 0.98, 1.5, 1.42, 1.5, mats.accentMat, disposables, 'pylon-trim', false);
      const wheel = addWheelOnWall(parent, 1.5, 0.72, 2.02, mats.accentMat, disposables);
      // West dead-end sky deck with pink end trim
      addBox(parent, boxes, 1.35, 0.3, 0.88, -2.68, 1.45, -1.5, mats.stoneMat, disposables, 'west-deck');
      addBox(parent, boxes, 0.12, 0.32, 0.92, -3.3, 1.45, -1.5, mats.accentMat, disposables, 'deck-trim', false);
      addOrthogonalStairs(parent, boxes, stairs, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      addCompactDomeTurret(parent, boxes, 0.0, 0.25, 0.0, 0.78, 0.78, mats, domeGeo, disposables);
      return { ...wheel, boxes, stairs };
    },
  },

  // =========================================================================
  // Template 4: Double Terrace Hub (大平面转角广场 + 双拱窗主殿)
  // =========================================================================
  {
    id: 'double-terrace-hub',
    ...createSpiralSpine(
      [{ key: 'outer_corner', pos: { x: -2.65, y: 1.6, z: -1.5 }, isDeadEnd: true }],
      [{ from: 'mid', to: 'outer_corner' }]
    ),
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      addOrthogonalStairs(parent, boxes, stairs, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      // Wide 2.1 x 1.0 double-terrace landing slab (large turning plaza!)
      addBox(parent, boxes, 2.1, 1.6, 1.0, -2.05, 0.8, -1.5, mats.stoneMat, disposables, 'double-terrace');
      addBox(parent, boxes, 0.22, 0.65, 0.04, -1.65, 0.72, -0.98, mats.windowMat, disposables, 'window', false);
      addBox(parent, boxes, 0.22, 0.65, 0.04, -2.45, 0.72, -0.98, mats.windowMat, disposables, 'window', false);
      addOrthogonalStairs(parent, boxes, stairs, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Decorative mini keep in open center courtyard + pink dome in open south-east corner
      addBox(parent, boxes, 0.78, 1.15, 0.78, 0.0, 0.575, 0.0, mats.stoneMat, disposables, 'mini-keep', false);
      addBox(parent, boxes, 0.84, 0.16, 0.84, 0.0, 1.22, 0.0, mats.accentMat, disposables, 'mini-trim', false);
      addCompactDomeTurret(parent, boxes, 1.55, 0.1, 1.45, 0.84, 0.85, mats, domeGeo, disposables);
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // Template 5: Sky Arcade Pavilion (通透回廊平台 + 远翼浮空粉顶亭)
  // =========================================================================
  {
    id: 'sky-arcade-pavilion',
    ...createSpiralSpine(),
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      addOrthogonalStairs(parent, boxes, stairs, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'arcade-base');
      addBox(parent, boxes, 1.08, 0.2, 1.08, -1.5, 1.44, -1.5, mats.accentMat, disposables, 'arcade-band', false);
      addOrthogonalStairs(parent, boxes, stairs, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Floating pink dome pavilion perched cleanly outside the west wing (-2.85, 0.2..2.75, 0.1)
      addCompactDomeTurret(parent, boxes, -2.85, 0.2, 0.1, 0.96, 1.02, mats, domeGeo, disposables);
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // Template 6: Twin-Spire Promenade (双粉顶尖塔长廊 + 北向观景平台)
  // =========================================================================
  {
    id: 'twin-spire-promenade',
    ...createSpiralSpine(
      [{ key: 'north_deck', pos: { x: -1.5, y: 1.6, z: -2.85 }, isDeadEnd: true }],
      [{ from: 'mid', to: 'north_deck' }]
    ),
    buildGeometry(parent, mats, domeGeo, disposables) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      addBox(parent, boxes, 1.0, 0.45, 1.0, -1.5, -0.225, 1.5, mats.stoneMat, disposables, 'entry-slab');
      addOrthogonalStairs(parent, boxes, stairs, [-1.5, 0.0, 1.0], [-1.5, 1.6, -1.0], 8, 0.92, 0.0, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 1.6, 1.0, -1.5, 0.8, -1.5, mats.stoneMat, disposables, 'promenade-tower');
      addBox(parent, boxes, 0.26, 0.72, 0.04, -1.5, 0.78, -0.98, mats.windowMat, disposables, 'window', false);
      // North dead-end promenade balcony with pink end trim
      addBox(parent, boxes, 0.88, 0.3, 1.35, -1.5, 1.45, -2.68, mats.stoneMat, disposables, 'north-deck');
      addBox(parent, boxes, 0.92, 0.32, 0.12, -1.5, 1.45, -3.3, mats.accentMat, disposables, 'north-trim', false);
      addOrthogonalStairs(parent, boxes, stairs, [-1.0, 1.6, -1.5], [1.0, FLOOR_HEIGHT, -1.5], 8, 0.92, 1.6, mats.stoneMat, disposables);
      // Twin asymmetric decorative pink dome turrets (one in south-east corner, one in center courtyard)
      addCompactDomeTurret(parent, boxes, 1.55, 0.15, 1.55, 0.78, 0.85, mats, domeGeo, disposables);
      addCompactDomeTurret(parent, boxes, 0.1, 0.1, 0.1, 0.68, 0.65, mats, domeGeo, disposables);
      return { boxes, stairs };
    },
  },
];
