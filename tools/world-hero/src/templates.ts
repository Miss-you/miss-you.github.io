import * as THREE from 'three';
import type { Vec3 } from './types';

export type CardinalDir = '+X' | '-X' | '+Z' | '-Z';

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
  /** Marks a dead-end tip where the traveler pauses, looks around, and turns back */
  isCliffTip?: boolean;
  /** Marks a node right before a drawbridge that triggers auto-healing when reached */
  triggersBridge?: boolean;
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
  bridgePivot?: THREE.Group;
  bridgeAnchor?: Vec3;
  boxes: AABB[];
  stairs: StairSpec[];
}

export interface FloorTemplateDef {
  id: string;
  /** Outgoing direction from local entry (0, 0, 0) */
  entryDir: CardinalDir;
  /** Arrival direction into local exit */
  exitDir: CardinalDir;
  /** Total vertical rise of this module */
  rise: number;
  nodes: LocalNode[];
  edges: LocalEdge[];
  buildGeometry: (
    parent: THREE.Group,
    mats: TemplateMaterials,
    disposables: Array<{ dispose(): void }>,
    includeEntrySlab?: boolean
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
 * Builds a crisp, slender Monument Valley floating ribbon staircase (0.25 tread, 0.20 riser, 38.6° slope).
 * Uses a uniform ribbon thickness (0.42) instead of heavy solid wedges so the silhouette stays light and airy.
 */
function addRibbonStairs(
  parent: THREE.Object3D,
  boxes: AABB[],
  stairs: StairSpec[],
  from: [number, number, number],
  to: [number, number, number],
  steps: number,
  width: number,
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
  const ribbonThickness = 0.42;

  for (let i = 0; i < steps; i += 1) {
    const tCenter = (i + 0.5) / steps;
    const x = x0 + dx * tCenter;
    const z = z0 + dz * tCenter;
    const yTop = y0 + dy * ((i + 1) / steps);
    addBox(
      parent,
      boxes,
      stepW,
      ribbonThickness,
      stepD,
      x,
      yTop - ribbonThickness / 2,
      z,
      mat,
      disposables,
      'stair',
      true
    );
  }
}

/**
 * Builds an airy hollow Monument Valley colonnade pier (top slab + 4 slender pillars + thin plinth)
 * so sky mist shines through instead of heavy opaque cubes.
 */
function addColonnadePier(
  parent: THREE.Object3D,
  boxes: AABB[],
  x: number,
  topY: number,
  z: number,
  height: number,
  mats: TemplateMaterials,
  disposables: Array<{ dispose(): void }>,
  withAccentBand = false
): void {
  const slabH = 0.34;
  addBox(parent, boxes, 1.0, slabH, 1.0, x, topY - slabH / 2, z, mats.stoneMat, disposables, 'pier-slab', true);
  if (withAccentBand) {
    addBox(parent, boxes, 1.06, 0.14, 1.06, x, topY - slabH + 0.08, z, mats.accentMat, disposables, 'pier-band', false);
  }
  const pillarH = Math.max(height - slabH - 0.16, 0.3);
  const baseY = topY - slabH - pillarH;
  const offset = 0.36;
  for (const [ox, oz] of [
    [-offset, -offset],
    [offset, -offset],
    [-offset, offset],
    [offset, offset],
  ]) {
    addBox(
      parent,
      boxes,
      0.13,
      pillarH,
      0.13,
      x + ox,
      baseY + pillarH / 2,
      z + oz,
      mats.stoneMat,
      disposables,
      'colonnade-pillar',
      false
    );
  }
  addBox(parent, boxes, 0.94, 0.16, 0.94, x, baseY - 0.08, z, mats.stoneMat, disposables, 'pier-plinth', false);
}

function addWheelOnWall(
  parent: THREE.Object3D,
  boxes: AABB[],
  x: number,
  y: number,
  z: number,
  accentMat: THREE.Material,
  disposables: Array<{ dispose(): void }>,
  facingYRot = 0
): { wheelPivot: THREE.Group; wheelHitbox: THREE.Mesh } {
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(x, y, z);
  wheelPivot.rotation.y = facingYRot;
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

  // Register crank wheel AABB so R1/R5 physics verification covers it
  const alongXFace = Math.abs(Math.sin(facingYRot)) > 0.5;
  const halfX = alongXFace ? 0.16 : 0.48;
  const halfZ = alongXFace ? 0.48 : 0.16;
  boxes.push({
    minX: x - halfX,
    maxX: x + halfX,
    minY: y - 0.48,
    maxY: y + 0.48,
    minZ: z - halfZ,
    maxZ: z + halfZ,
    tag: 'crank-wheel',
    walkable: false,
  });

  return { wheelPivot, wheelHitbox };
}

/**
 * 5 Golden-Ratio Architectural Ribbon Archetypes (O / S / L / U / Z) — pure Monument Valley geometry.
 * Every module begins at local `entry = (0, 0, 0)` leaving along `-Z` and connects via Socket + Y-Rotation.
 * No disconnected floating pavilions: every element is structurally unified with the Möbius path.
 */
export const FLOOR_TEMPLATES: FloorTemplateDef[] = [
  // =========================================================================
  // 1. O-Ring Atrium (O 形镂空中庭回廊 — 3 面 270° 环绕，6:6:6 匀称跃层)
  // =========================================================================
  {
    id: 'golden-o-ring',
    entryDir: '-Z',
    exitDir: '+Z',
    rise: 3.6,
    nodes: [
      { key: 'entry', pos: { x: 0.0, y: 0.0, z: 0.0 }, isEntry: true },
      { key: 's1_bot', pos: { x: 0.0, y: 0.0, z: -0.5 } },
      { key: 's1_top', pos: { x: 0.0, y: 1.2, z: -2.0 } },
      { key: 'c1', pos: { x: 0.0, y: 1.2, z: -2.5 } },
      { key: 's2_bot', pos: { x: 0.5, y: 1.2, z: -2.5 } },
      { key: 's2_top', pos: { x: 2.0, y: 2.4, z: -2.5 } },
      { key: 'mid', pos: { x: 2.5, y: 2.4, z: -2.5 }, isLandmark: true },
      { key: 's3_bot', pos: { x: 2.5, y: 2.4, z: -2.0 } },
      { key: 's3_top', pos: { x: 2.5, y: 3.6, z: -0.5 } },
      { key: 'exit', pos: { x: 2.5, y: 3.6, z: 0.0 }, isExit: true },
      { key: 'atrium_balcony', pos: { x: -1.3, y: 1.2, z: -2.5 }, isDeadEnd: true },
    ],
    edges: [
      { from: 'entry', to: 's1_bot' },
      { from: 's1_bot', to: 's1_top' },
      { from: 's1_top', to: 'c1' },
      { from: 'c1', to: 's2_bot' },
      { from: 's2_bot', to: 's2_top' },
      { from: 's2_top', to: 'mid' },
      { from: 'mid', to: 's3_bot' },
      { from: 's3_bot', to: 's3_top' },
      { from: 's3_top', to: 'exit' },
      { from: 'c1', to: 'atrium_balcony' },
    ],
    buildGeometry(parent, mats, disposables, includeEntrySlab = false) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      if (includeEntrySlab) {
        addBox(parent, boxes, 1.0, 0.36, 1.0, 0.0, -0.18, 0.0, mats.stoneMat, disposables, 'entry-slab');
      }
      addRibbonStairs(parent, boxes, stairs, [0.0, 0.0, -0.5], [0.0, 1.2, -2.0], 6, 0.92, mats.stoneMat, disposables);
      addColonnadePier(parent, boxes, 0.0, 1.2, -2.5, 1.25, mats, disposables, false);
      // Slender cantilevered west lookout off corner 1
      addBox(parent, boxes, 1.3, 0.32, 0.88, -1.15, 1.04, -2.5, mats.stoneMat, disposables, 'atrium-balcony');
      addBox(parent, boxes, 0.12, 0.34, 0.92, -1.75, 1.04, -2.5, mats.accentMat, disposables, 'balcony-trim', false);
      addRibbonStairs(parent, boxes, stairs, [0.5, 1.2, -2.5], [2.0, 2.4, -2.5], 6, 0.92, mats.stoneMat, disposables);
      addColonnadePier(parent, boxes, 2.5, 2.4, -2.5, 1.4, mats, disposables, true);
      addRibbonStairs(parent, boxes, stairs, [2.5, 2.4, -2.0], [2.5, 3.6, -0.5], 6, 0.92, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.36, 1.0, 2.5, 3.42, 0.0, mats.stoneMat, disposables, 'exit-slab');
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // 2. S-Ribbon Cascade (S 形黄金比例蛇形折梯 — 5:8 斐波那契阶梯 + 2.0 黄金天桥)
  // =========================================================================
  {
    id: 'golden-s-ribbon',
    entryDir: '-Z',
    exitDir: '-Z',
    rise: 2.6,
    nodes: [
      { key: 'entry', pos: { x: 0.0, y: 0.0, z: 0.0 }, isEntry: true },
      { key: 's1_bot', pos: { x: 0.0, y: 0.0, z: -0.5 } },
      { key: 's1_top', pos: { x: 0.0, y: 1.0, z: -1.75 } },
      { key: 'turn1', pos: { x: 0.0, y: 1.0, z: -2.25 } },
      { key: 'mid', pos: { x: 2.0, y: 1.0, z: -2.25 }, isLandmark: true },
      { key: 's2_bot', pos: { x: 2.0, y: 1.0, z: -2.75 } },
      { key: 's2_top', pos: { x: 2.0, y: 2.6, z: -4.75 } },
      { key: 'exit', pos: { x: 2.0, y: 2.6, z: -5.25 }, isExit: true },
      { key: 's_wing', pos: { x: 3.25, y: 1.0, z: -2.25 }, isDeadEnd: true, isCliffTip: true },
      { key: 'wrong_turn', pos: { x: -1.5, y: 1.0, z: -2.25 }, isDeadEnd: true },
      { key: 'wrong_cliff', pos: { x: -1.5, y: 1.0, z: -3.5 }, isDeadEnd: true, isCliffTip: true },
    ],
    edges: [
      { from: 'entry', to: 's1_bot' },
      { from: 's1_bot', to: 's1_top' },
      { from: 's1_top', to: 'turn1' },
      { from: 'turn1', to: 'mid' },
      { from: 'mid', to: 's2_bot' },
      { from: 's2_bot', to: 's2_top' },
      { from: 's2_top', to: 'exit' },
      { from: 'mid', to: 's_wing' },
      { from: 'turn1', to: 'wrong_turn' },
      { from: 'wrong_turn', to: 'wrong_cliff' },
    ],
    buildGeometry(parent, mats, disposables, includeEntrySlab = false) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      if (includeEntrySlab) {
        addBox(parent, boxes, 1.0, 0.36, 1.0, 0.0, -0.18, 0.0, mats.stoneMat, disposables, 'entry-slab');
      }
      // 5 steps (1.25 run, 1.0 rise) -> golden ratio 5:8 with second flight!
      addRibbonStairs(parent, boxes, stairs, [0.0, 0.0, -0.5], [0.0, 1.0, -1.75], 5, 0.92, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.36, 1.0, 0.0, 0.82, -2.25, mats.stoneMat, disposables, 'turn1-slab');
      // 2-segment L-shaped wrong-turn corridor off turn1 (-X then -Z to a floating cliff edge)
      addBox(parent, boxes, 1.5, 0.34, 0.9, -1.25, 0.83, -2.25, mats.stoneMat, disposables, 'wrong-bridge');
      addBox(parent, boxes, 0.9, 0.34, 1.35, -1.5, 0.83, -3.375, mats.stoneMat, disposables, 'wrong-spur');
      addBox(parent, boxes, 0.94, 0.36, 0.12, -1.5, 0.83, -4.06, mats.accentMat, disposables, 'wrong-trim', false);
      // Slender golden-ratio bridge flush between turn1 (maxX=0.50) and mid (minX=1.50)
      addBox(parent, boxes, 1.0, 0.34, 0.92, 1.0, 0.83, -2.25, mats.stoneMat, disposables, 's-bridge');
      addColonnadePier(parent, boxes, 2.0, 1.0, -2.25, 1.15, mats, disposables, true);
      // Side cantilevered viewing deck flush with mid (maxX=2.50)
      addBox(parent, boxes, 1.25, 0.32, 0.88, 3.125, 0.84, -2.25, mats.stoneMat, disposables, 's-wing');
      // 8 steps (2.0 run, 1.6 rise) continuing -Z to form graceful S-inflection
      addRibbonStairs(parent, boxes, stairs, [2.0, 1.0, -2.75], [2.0, 2.6, -4.75], 8, 0.92, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.36, 1.0, 2.0, 2.42, -5.25, mats.stoneMat, disposables, 'exit-slab');
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // 3. L-Colonnade (L 形黄金比例大回廊 — 5:8 黄金比例 + 镂空拱廊主殿)
  // =========================================================================
  {
    id: 'golden-l-colonnade',
    entryDir: '-Z',
    exitDir: '+X',
    rise: 2.6,
    nodes: [
      { key: 'entry', pos: { x: 0.0, y: 0.0, z: 0.0 }, isEntry: true },
      { key: 's1_bot', pos: { x: 0.0, y: 0.0, z: -0.5 } },
      { key: 's1_top', pos: { x: 0.0, y: 1.0, z: -1.75 } },
      { key: 'mid', pos: { x: 0.0, y: 1.0, z: -3.0 }, isLandmark: true },
      { key: 's2_bot', pos: { x: 0.5, y: 1.0, z: -3.0 } },
      { key: 's2_top', pos: { x: 2.5, y: 2.6, z: -3.0 } },
      { key: 'exit', pos: { x: 3.0, y: 2.6, z: -3.0 }, isExit: true },
      { key: 'false_bot', pos: { x: -0.5, y: 1.0, z: -3.0 }, isDeadEnd: true },
      { key: 'false_top', pos: { x: -1.5, y: 1.8, z: -3.0 }, isDeadEnd: true },
      { key: 'cliff_tip', pos: { x: -2.0, y: 1.8, z: -3.0 }, isDeadEnd: true, isCliffTip: true },
    ],
    edges: [
      { from: 'entry', to: 's1_bot' },
      { from: 's1_bot', to: 's1_top' },
      { from: 's1_top', to: 'mid' },
      { from: 'mid', to: 's2_bot' },
      { from: 's2_bot', to: 's2_top' },
      { from: 's2_top', to: 'exit' },
      { from: 'mid', to: 'false_bot' },
      { from: 'false_bot', to: 'false_top' },
      { from: 'false_top', to: 'cliff_tip' },
    ],
    buildGeometry(parent, mats, disposables, includeEntrySlab = false) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      if (includeEntrySlab) {
        addBox(parent, boxes, 1.0, 0.36, 1.0, 0.0, -0.18, 0.0, mats.stoneMat, disposables, 'entry-slab');
      }
      addRibbonStairs(parent, boxes, stairs, [0.0, 0.0, -0.5], [0.0, 1.0, -1.75], 5, 0.92, mats.stoneMat, disposables);
      // Upper skywalk flush between flight 1 (-1.75) and golden corner colonnade (-2.50)
      addBox(parent, boxes, 0.94, 0.34, 0.75, 0.0, 0.83, -2.125, mats.stoneMat, disposables, 'l-skywalk');
      addColonnadePier(parent, boxes, 0.0, 1.0, -3.0, 1.35, mats, disposables, true);
      // Ascending 4-step false staircase leading to a dead-end sky cliff precipice!
      addRibbonStairs(parent, boxes, stairs, [-0.5, 1.0, -3.0], [-1.5, 1.8, -3.0], 4, 0.9, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.34, 0.92, -2.0, 1.63, -3.0, mats.stoneMat, disposables, 'cliff-tip');
      addBox(parent, boxes, 0.12, 0.36, 0.96, -2.52, 1.63, -3.0, mats.accentMat, disposables, 'cliff-trim', false);
      addRibbonStairs(parent, boxes, stairs, [0.5, 1.0, -3.0], [2.5, 2.6, -3.0], 8, 0.92, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.36, 1.0, 3.0, 2.42, -3.0, mats.stoneMat, disposables, 'exit-slab');
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // 4. Grand U-Terrace (U 形大平面双梯回转广场 — 2.5 宽大平台各半接梯)
  // =========================================================================
  {
    id: 'grand-u-terrace',
    entryDir: '-Z',
    exitDir: '+Z',
    rise: 3.2,
    nodes: [
      { key: 'entry', pos: { x: 0.0, y: 0.0, z: 0.0 }, isEntry: true },
      { key: 's1_bot', pos: { x: 0.0, y: 0.0, z: -0.5 } },
      { key: 's1_top', pos: { x: 0.0, y: 1.6, z: -2.5 } },
      { key: 'u_left', pos: { x: 0.0, y: 1.6, z: -3.0 } },
      { key: 'mid', pos: { x: 1.5, y: 1.6, z: -3.0 }, isLandmark: true },
      { key: 's2_bot', pos: { x: 1.5, y: 1.6, z: -2.5 } },
      { key: 's2_top', pos: { x: 1.5, y: 3.2, z: -0.5 } },
      { key: 'exit', pos: { x: 1.5, y: 3.2, z: 0.0 }, isExit: true },
      { key: 'north_prow', pos: { x: 0.75, y: 1.6, z: -4.15 }, isDeadEnd: true },
    ],
    edges: [
      { from: 'entry', to: 's1_bot' },
      { from: 's1_bot', to: 's1_top' },
      { from: 's1_top', to: 'u_left' },
      { from: 'u_left', to: 'mid' },
      { from: 'mid', to: 's2_bot' },
      { from: 's2_bot', to: 's2_top' },
      { from: 's2_top', to: 'exit' },
      { from: 'u_left', to: 'north_prow' },
    ],
    buildGeometry(parent, mats, disposables, includeEntrySlab = false) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      if (includeEntrySlab) {
        addBox(parent, boxes, 1.0, 0.36, 1.0, 0.0, -0.18, 0.0, mats.stoneMat, disposables, 'entry-slab');
      }
      addRibbonStairs(parent, boxes, stairs, [0.0, 0.0, -0.5], [0.0, 1.6, -2.5], 8, 0.92, mats.stoneMat, disposables);
      // Grand 2.5 x 1.0 double-wide U-turn terrace: left half receives Flight 1, right half launches Flight 2
      addBox(parent, boxes, 2.5, 0.38, 1.0, 0.75, 1.41, -3.0, mats.stoneMat, disposables, 'grand-u-slab');
      addBox(parent, boxes, 2.56, 0.12, 1.06, 0.75, 1.24, -3.0, mats.accentMat, disposables, 'u-trim', false);
      // Twin slender architectural piers with dark Monument Valley windows under the grand terrace
      addBox(parent, boxes, 0.72, 1.15, 0.72, 0.0, 0.62, -3.0, mats.stoneMat, disposables, 'u-pier-l', false);
      addBox(parent, boxes, 0.18, 0.52, 0.04, 0.0, 0.65, -2.62, mats.windowMat, disposables, 'window', false);
      addBox(parent, boxes, 0.72, 1.15, 0.72, 1.5, 0.62, -3.0, mats.stoneMat, disposables, 'u-pier-r', false);
      addBox(parent, boxes, 0.18, 0.52, 0.04, 1.5, 0.65, -2.62, mats.windowMat, disposables, 'window', false);
      // Cantilevered north prow lookout flush with grand-u-slab (minZ=-3.50)
      addBox(parent, boxes, 1.5, 0.32, 1.15, 0.75, 1.44, -4.075, mats.stoneMat, disposables, 'north-prow');
      addRibbonStairs(parent, boxes, stairs, [1.5, 1.6, -2.5], [1.5, 3.2, -0.5], 8, 0.92, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.36, 1.0, 1.5, 3.02, 0.0, mats.stoneMat, disposables, 'exit-slab');
      return { boxes, stairs };
    },
  },

  // =========================================================================
  // 5. Wheel Z-Bridge (左旋机关悬桥 — 8:5 黄金比例 + 桥墩一体粉色 4 辐转盘)
  // =========================================================================
  {
    id: 'wheel-z-bridge',
    entryDir: '-Z',
    exitDir: '-X',
    rise: 2.6,
    nodes: [
      { key: 'entry', pos: { x: 0.0, y: 0.0, z: 0.0 }, isEntry: true },
      { key: 's1_bot', pos: { x: 0.0, y: 0.0, z: -0.5 } },
      { key: 's1_top', pos: { x: 0.0, y: 1.6, z: -2.5 } },
      { key: 'mid', pos: { x: 0.0, y: 1.6, z: -3.0 }, isLandmark: true, triggersBridge: true },
      { key: 's2_bot', pos: { x: -1.5, y: 1.6, z: -3.0 } },
      { key: 's2_top', pos: { x: -2.75, y: 2.6, z: -3.0 } },
      { key: 'exit', pos: { x: -3.25, y: 2.6, z: -3.0 }, isExit: true },
      { key: 'north_deck', pos: { x: 0.0, y: 1.6, z: -4.25 }, isDeadEnd: true, isCliffTip: true },
    ],
    edges: [
      { from: 'entry', to: 's1_bot' },
      { from: 's1_bot', to: 's1_top' },
      { from: 's1_top', to: 'mid' },
      { from: 'mid', to: 's2_bot' },
      { from: 's2_bot', to: 's2_top' },
      { from: 's2_top', to: 'exit' },
      { from: 'mid', to: 'north_deck' },
    ],
    buildGeometry(parent, mats, disposables, includeEntrySlab = false) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      if (includeEntrySlab) {
        addBox(parent, boxes, 1.0, 0.36, 1.0, 0.0, -0.18, 0.0, mats.stoneMat, disposables, 'entry-slab');
      }
      // 8 steps (2.0 run, 1.6 rise) -> golden ratio 8:5 with second flight!
      addRibbonStairs(parent, boxes, stairs, [0.0, 0.0, -0.5], [0.0, 1.6, -2.5], 8, 0.92, mats.stoneMat, disposables);
      // Structural wheel tower at corner (0, 1.6, -3.0) with pink 4-spoke crank wheel on open +X outer face
      addBox(parent, boxes, 1.0, 1.45, 1.0, 0.0, 0.875, -3.0, mats.stoneMat, disposables, 'wheel-tower');
      addBox(parent, boxes, 1.08, 0.16, 1.08, 0.0, 1.44, -3.0, mats.accentMat, disposables, 'wheel-cornice', false);
      const wheel = addWheelOnWall(parent, boxes, 0.56, 0.82, -3.0, mats.accentMat, disposables, Math.PI / 2);
      // North dead-end sky deck flush with wheel-tower (minZ=-3.50)
      addBox(parent, boxes, 0.88, 0.32, 1.25, 0.0, 1.44, -4.125, mats.stoneMat, disposables, 'north-deck');
      addBox(parent, boxes, 0.92, 0.34, 0.12, 0.0, 1.44, -4.74, mats.accentMat, disposables, 'deck-trim', false);
      // Animated hinged drawbridge spanning x ∈ [-1.50, -0.50]; starts raised and lowers smoothly when triggered
      const bridgePivot = new THREE.Group();
      bridgePivot.position.set(-0.5, 1.43, -3.0);
      parent.add(bridgePivot);
      const bridgeDeckGeo = new THREE.BoxGeometry(1.0, 0.34, 0.92);
      const bridgeEdgeGeo = new THREE.BoxGeometry(0.1, 0.36, 0.96);
      disposables.push(bridgeDeckGeo, bridgeEdgeGeo);
      const bridgeDeck = new THREE.Mesh(bridgeDeckGeo, mats.stoneMat);
      bridgeDeck.position.set(-0.5, 0, 0);
      bridgeDeck.userData = { isDrawbridge: true };
      bridgePivot.add(bridgeDeck);
      const bridgeEdge = new THREE.Mesh(bridgeEdgeGeo, mats.accentMat);
      bridgeEdge.position.set(-0.96, 0, 0);
      bridgeEdge.userData = { isDrawbridge: true };
      bridgePivot.add(bridgeEdge);
      // Register connected drawbridge AABB so R1/R2/R5 verify full walkable continuity
      boxes.push({
        minX: -1.5,
        maxX: -0.5,
        minY: 1.26,
        maxY: 1.6,
        minZ: -3.46,
        maxZ: -2.54,
        tag: 'z-bridge',
        walkable: true,
      });
      addRibbonStairs(parent, boxes, stairs, [-1.5, 1.6, -3.0], [-2.75, 2.6, -3.0], 5, 0.92, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.36, 1.0, -3.25, 2.42, -3.0, mats.stoneMat, disposables, 'exit-slab');
      return { ...wheel, bridgePivot, bridgeAnchor: { x: -1.0, y: 1.6, z: -3.0 }, boxes, stairs };
    },
  },

  // =========================================================================
  // 6. Arch Sanctuary (高耸凯旋拱门主殿 — 6:10 黄金比例双飞梯 + 穿行纪念碑高门)
  // =========================================================================
  {
    id: 'arch-sanctuary',
    entryDir: '-Z',
    exitDir: '+X',
    rise: 3.2,
    nodes: [
      { key: 'entry', pos: { x: 0.0, y: 0.0, z: 0.0 }, isEntry: true },
      { key: 's1_bot', pos: { x: 0.0, y: 0.0, z: -0.5 } },
      { key: 's1_top', pos: { x: 0.0, y: 1.2, z: -2.0 } },
      { key: 'mid', pos: { x: 0.0, y: 1.2, z: -2.5 }, isLandmark: true },
      { key: 's2_bot', pos: { x: 0.5, y: 1.2, z: -2.5 } },
      { key: 's2_top', pos: { x: 3.0, y: 3.2, z: -2.5 } },
      { key: 'exit', pos: { x: 3.5, y: 3.2, z: -2.5 }, isExit: true },
      { key: 'arch_balcony', pos: { x: 0.0, y: 1.2, z: -3.75 }, isDeadEnd: true, isCliffTip: true },
    ],
    edges: [
      { from: 'entry', to: 's1_bot' },
      { from: 's1_bot', to: 's1_top' },
      { from: 's1_top', to: 'mid' },
      { from: 'mid', to: 's2_bot' },
      { from: 's2_bot', to: 's2_top' },
      { from: 's2_top', to: 'exit' },
      { from: 'mid', to: 'arch_balcony' },
    ],
    buildGeometry(parent, mats, disposables, includeEntrySlab = false) {
      const boxes: AABB[] = [];
      const stairs: StairSpec[] = [];
      if (includeEntrySlab) {
        addBox(parent, boxes, 1.0, 0.36, 1.0, 0.0, -0.18, 0.0, mats.stoneMat, disposables, 'entry-slab');
      }
      // 6 steps (1.5 run, 1.2 rise) -> 6:10 = 1.67 ≈ φ golden ratio with upper flight!
      addRibbonStairs(parent, boxes, stairs, [0.0, 0.0, -0.5], [0.0, 1.2, -2.0], 6, 0.92, mats.stoneMat, disposables);
      // Monumental walk-through triumphal arch framing the landmark plaza (1.75 headroom >> 0.96 capsule)
      addColonnadePier(parent, boxes, 0.0, 1.2, -2.5, 1.35, mats, disposables, false);
      // Tall outer arch columns straddling the +X exit portal at x = 0.42, z = -2.5 ± 0.42 (clear of traveler radius 0.19)
      addBox(parent, boxes, 0.16, 1.85, 0.16, 0.42, 2.125, -2.92, mats.stoneMat, disposables, 'arch-col-n', false);
      addBox(parent, boxes, 0.16, 1.85, 0.16, 0.42, 2.125, -2.08, mats.stoneMat, disposables, 'arch-col-s', false);
      // Tall sculpted lintel crown + coral frieze band (y = 3.05..3.45, dramatic vertical silhouette!)
      addBox(parent, boxes, 0.24, 0.28, 1.08, 0.42, 3.19, -2.5, mats.stoneMat, disposables, 'arch-lintel', false);
      addBox(parent, boxes, 0.28, 0.12, 1.12, 0.42, 3.39, -2.5, mats.accentMat, disposables, 'arch-crown', false);
      // North cantilevered cliff balcony flush with mid (minZ = -3.0)
      addBox(parent, boxes, 0.88, 0.32, 1.25, 0.0, 1.04, -3.625, mats.stoneMat, disposables, 'arch-balcony');
      addBox(parent, boxes, 0.92, 0.34, 0.12, 0.0, 1.04, -4.25, mats.accentMat, disposables, 'arch-balcony-trim', false);
      // Dramatic 10-step soaring ribbon flight (2.5 run, 2.0 rise)
      addRibbonStairs(parent, boxes, stairs, [0.5, 1.2, -2.5], [3.0, 3.2, -2.5], 10, 0.92, mats.stoneMat, disposables);
      addBox(parent, boxes, 1.0, 0.36, 1.0, 3.5, 3.02, -2.5, mats.stoneMat, disposables, 'exit-slab');
      return { boxes, stairs };
    },
  },
];
