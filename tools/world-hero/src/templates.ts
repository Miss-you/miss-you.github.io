import * as THREE from 'three';
import type { Vec3 } from './types';

export const FLOOR_HEIGHT = 3.2;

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

export interface FloorTemplateDef {
  id: string;
  nodes: LocalNode[];
  edges: LocalEdge[];
  buildGeometry: (
    parent: THREE.Group,
    mats: TemplateMaterials,
    domeGeo: THREE.BufferGeometry,
    disposables: Array<{ dispose(): void }>
  ) => { wheelPivot?: THREE.Group; wheelHitbox?: THREE.Mesh };
}

export interface TemplateMaterials {
  stoneMat: THREE.Material;
  accentMat: THREE.Material;
  windowMat: THREE.Material;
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

function addStairFlight(
  parent: THREE.Object3D,
  from: [number, number, number],
  to: [number, number, number],
  steps: number,
  width: number,
  skirt: number,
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
  const stepW = alongX ? treadLen + 0.03 : width;
  const stepD = alongX ? width : treadLen + 0.03;

  for (let i = 0; i < steps; i += 1) {
    const t = (i + 0.5) / steps;
    const x = x0 + dx * t;
    const yTop = y0 + dy * ((i + 1) / steps);
    const z = z0 + dz * t;
    const h = skirt + Math.abs(dy / steps);
    addBox(parent, stepW, h, stepD, x, yTop - h / 2, z, mat, disposables);
  }
}

function addDomeTurret(
  parent: THREE.Object3D,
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
  addBox(g, size, 0.2, size, 0, 0.1, 0, mats.stoneMat, disposables);
  const half = size * 0.38;
  for (const [cx, cz] of [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ]) {
    addBox(g, 0.11, pillarH, 0.11, cx, 0.2 + pillarH / 2, cz, mats.stoneMat, disposables);
  }
  addBox(g, size * 0.94, 0.16, size * 0.94, 0, 0.2 + pillarH + 0.08, 0, mats.stoneMat, disposables);
  addBox(g, size * 0.84, 0.1, size * 0.84, 0, 0.2 + pillarH + 0.21, 0, mats.accentMat, disposables);
  const dome = new THREE.Mesh(domeGeo, mats.accentMat);
  const s = size * 0.66;
  dome.scale.set(s, s * 1.05, s);
  dome.position.set(0, 0.2 + pillarH + 0.24, 0);
  g.add(dome);
  parent.add(g);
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

  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.28, 12);
  const spokeGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.96, 8);
  const knobGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const hitGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.4, 10);
  disposables.push(hubGeo, spokeGeo, knobGeo, hitGeo);

  const hub = new THREE.Mesh(hubGeo, accentMat);
  hub.rotation.x = Math.PI / 2;
  wheelPivot.add(hub);

  const s1 = new THREE.Mesh(spokeGeo, accentMat);
  s1.position.z = 0.09;
  wheelPivot.add(s1);

  const s2 = new THREE.Mesh(spokeGeo, accentMat);
  s2.rotation.z = Math.PI / 2;
  s2.position.z = 0.09;
  wheelPivot.add(s2);

  for (const [kx, ky] of [
    [0, 0.48],
    [0, -0.48],
    [0.48, 0],
    [-0.48, 0],
  ]) {
    const knob = new THREE.Mesh(knobGeo, accentMat);
    knob.position.set(kx, ky, 0.09);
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
 * All 5 Monument Valley floor templates share standardized vertical sockets:
 *   entry = (-1.6, 0.0,  1.6)
 *   exit  = ( 1.6, 3.2, -1.6)
 * On odd floors, the tower manager flips X and Z (180° around Y) so the exit of floor k
 * connects flush to the entry of floor k+1, forming a centered endless vertical Monument Valley tower!
 */
export const FLOOR_TEMPLATES: FloorTemplateDef[] = [
  // =========================================================================
  // Template 1: Spiral Stone Courtyard (经典回廊石阶中庭 + 珊瑚粉檐口)
  // =========================================================================
  {
    id: 'spiral-courtyard',
    nodes: [
      { key: 'entry', pos: { x: -1.6, y: 0.0, z: 1.6 }, isEntry: true },
      { key: 'mid', pos: { x: -1.6, y: 1.6, z: -1.6 }, isLandmark: true },
      { key: 'overlook', pos: { x: -3.2, y: 1.6, z: -1.6 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.6, y: FLOOR_HEIGHT, z: -1.6 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'mid' },
      { from: 'mid', to: 'overlook' },
      { from: 'mid', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      // Entry landing
      addBox(parent, 1.15, 0.75, 1.15, -1.6, -0.375, 1.6, mats.stoneMat, disposables);
      // Flight 1 up along -Z
      addStairFlight(parent, [-1.6, 0.0, 1.05], [-1.6, 1.6, -1.05], 9, 0.92, 0.65, mats.stoneMat, disposables);
      // Mid landmark citadel with pink cornice & glowing windows
      addBox(parent, 1.45, 2.2, 1.45, -1.6, 0.5, -1.6, mats.stoneMat, disposables);
      addBox(parent, 1.52, 0.24, 1.52, -1.6, 1.38, -1.6, mats.accentMat, disposables);
      addBox(parent, 0.3, 0.68, 0.08, -1.6, 0.45, -0.86, mats.windowMat, disposables);
      addBox(parent, 0.08, 0.68, 0.3, -0.86, 0.45, -1.6, mats.windowMat, disposables);
      // Scenic dead-end cloud balcony jutting left
      addBox(parent, 1.25, 0.36, 0.85, -2.9, 1.42, -1.6, mats.stoneMat, disposables);
      addBox(parent, 0.14, 1.8, 0.14, -3.35, 0.4, -1.6, mats.stoneMat, disposables);
      // Flight 2 up along +X to exit
      addStairFlight(parent, [-0.9, 1.6, -1.6], [1.05, FLOOR_HEIGHT, -1.6], 9, 0.92, 0.7, mats.stoneMat, disposables);
      // Exit landing + decorative pink dome beside it
      addBox(parent, 1.15, 0.75, 1.15, 1.6, FLOOR_HEIGHT - 0.375, -1.6, mats.stoneMat, disposables);
      addDomeTurret(parent, -0.2, 0.2, 0.2, 0.95, 1.05, mats, domeGeo, disposables);
      return {};
    },
  },

  // =========================================================================
  // Template 2: Spire Cloister (尖顶高塔回廊 + 双岔路探索)
  // =========================================================================
  {
    id: 'spire-cloister',
    nodes: [
      { key: 'entry', pos: { x: -1.6, y: 0.0, z: 1.6 }, isEntry: true },
      { key: 'plaza', pos: { x: 1.6, y: 1.5, z: 1.6 }, isLandmark: true },
      { key: 'gazebo', pos: { x: 1.6, y: 1.5, z: 3.2 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.6, y: FLOOR_HEIGHT, z: -1.6 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'plaza' },
      { from: 'plaza', to: 'gazebo' },
      { from: 'plaza', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      addBox(parent, 1.15, 0.7, 1.15, -1.6, -0.35, 1.6, mats.stoneMat, disposables);
      // Flight 1 climbing along +X
      addStairFlight(parent, [-1.05, 0.0, 1.6], [1.0, 1.5, 1.6], 9, 0.92, 0.65, mats.stoneMat, disposables);
      // Central front plaza tower
      addBox(parent, 1.4, 2.3, 1.4, 1.6, 0.35, 1.6, mats.stoneMat, disposables);
      addBox(parent, 0.28, 0.78, 0.08, 1.6, 0.45, 2.31, mats.windowMat, disposables);
      addBox(parent, 0.08, 0.78, 0.28, 2.31, 0.45, 1.6, mats.windowMat, disposables);
      // Slender pink-dome gazebo jutting forward (curious dead-end!)
      addBox(parent, 0.76, 0.28, 0.85, 1.6, 1.36, 2.6, mats.stoneMat, disposables);
      addDomeTurret(parent, 1.6, 1.42, 3.25, 1.05, 1.0, mats, domeGeo, disposables);
      // Flight 2 climbing along -Z to exit
      addStairFlight(parent, [1.6, 1.5, 0.9], [1.6, FLOOR_HEIGHT, -1.05], 9, 0.92, 0.7, mats.stoneMat, disposables);
      // Exit terrace
      addBox(parent, 1.15, 0.75, 1.15, 1.6, FLOOR_HEIGHT - 0.375, -1.6, mats.stoneMat, disposables);
      // Tall slender spire rising behind center
      addBox(parent, 0.95, 2.8, 0.95, -0.5, 1.4, -0.6, mats.stoneMat, disposables);
      addBox(parent, 1.02, 0.2, 1.02, -0.5, 2.85, -0.6, mats.accentMat, disposables);
      const dome = new THREE.Mesh(domeGeo, mats.accentMat);
      dome.scale.set(0.7, 0.82, 0.7);
      dome.position.set(-0.5, 2.95, -0.6);
      parent.add(dome);
      return {};
    },
  },

  // =========================================================================
  // Template 3: Mechanism Wheel Bridge (粉色转盘机关台 + 错位悬桥)
  // =========================================================================
  {
    id: 'mechanism-bridge',
    nodes: [
      { key: 'entry', pos: { x: -1.6, y: 0.0, z: 1.6 }, isEntry: true },
      { key: 'hub', pos: { x: 0.0, y: 1.6, z: 1.6 }, isLandmark: true },
      { key: 'alt_left', pos: { x: 0.0, y: 1.6, z: -1.6 } },
      { key: 'exit', pos: { x: 1.6, y: FLOOR_HEIGHT, z: -1.6 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'hub' },
      { from: 'hub', to: 'alt_left' },
      { from: 'alt_left', to: 'exit' },
    ],
    buildGeometry(parent, mats, _domeGeo, disposables) {
      addBox(parent, 1.15, 0.7, 1.15, -1.6, -0.35, 1.6, mats.stoneMat, disposables);
      // Short steep climb to center wheel hub
      addStairFlight(parent, [-1.05, 0.0, 1.6], [-0.55, 1.6, 1.6], 7, 0.92, 0.65, mats.stoneMat, disposables);
      // Center mechanism tower + iconic pink 4-spoke crank wheel!
      addBox(parent, 1.4, 2.35, 1.4, 0.0, 0.42, 1.6, mats.stoneMat, disposables);
      addBox(parent, 1.46, 0.24, 1.46, 0.0, 1.42, 1.6, mats.accentMat, disposables);
      const wheel = addWheelOnWall(parent, 0.0, 0.65, 2.34, mats.accentMat, disposables);
      // Long floating sky-bridge running along -Z across empty clouds
      addBox(parent, 0.86, 0.34, 2.55, 0.0, 1.43, 0.0, mats.stoneMat, disposables);
      addBox(parent, 0.9, 0.36, 0.14, 0.0, 1.43, 0.9, mats.accentMat, disposables);
      addBox(parent, 0.9, 0.36, 0.14, 0.0, 1.43, -0.9, mats.accentMat, disposables);
      addBox(parent, 0.16, 2.4, 0.16, 0.0, 0.15, 0.0, mats.stoneMat, disposables);
      // Back terrace
      addBox(parent, 1.25, 0.85, 1.25, 0.0, 1.175, -1.6, mats.stoneMat, disposables);
      // Final climb to exit
      addStairFlight(parent, [0.55, 1.6, -1.6], [1.05, FLOOR_HEIGHT, -1.6], 7, 0.92, 0.7, mats.stoneMat, disposables);
      addBox(parent, 1.15, 0.75, 1.15, 1.6, FLOOR_HEIGHT - 0.375, -1.6, mats.stoneMat, disposables);
      return wheel;
    },
  },

  // =========================================================================
  // Template 4: Crenellated Bastion (城垛堡垒 + 双路分叉回廊)
  // =========================================================================
  {
    id: 'crenellated-bastion',
    nodes: [
      { key: 'entry', pos: { x: -1.6, y: 0.0, z: 1.6 }, isEntry: true },
      { key: 'west', pos: { x: -1.6, y: 1.1, z: 0.0 } },
      { key: 'center', pos: { x: 0.0, y: 2.1, z: 0.0 }, isLandmark: true },
      { key: 'south_watch', pos: { x: 0.0, y: 2.1, z: 1.6 }, isDeadEnd: true },
      { key: 'exit', pos: { x: 1.6, y: FLOOR_HEIGHT, z: -1.6 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'west' },
      { from: 'west', to: 'center' },
      { from: 'center', to: 'south_watch' },
      { from: 'center', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      addBox(parent, 1.15, 0.7, 1.15, -1.6, -0.35, 1.6, mats.stoneMat, disposables);
      addStairFlight(parent, [-1.6, 0.0, 1.05], [-1.6, 1.1, 0.5], 6, 0.9, 0.65, mats.stoneMat, disposables);
      addBox(parent, 1.15, 1.5, 1.15, -1.6, 0.35, 0.0, mats.stoneMat, disposables);
      addStairFlight(parent, [-1.05, 1.1, 0.0], [-0.55, 2.1, 0.0], 6, 0.9, 0.65, mats.stoneMat, disposables);
      // Central crenellated bastion
      addBox(parent, 1.65, 2.4, 1.65, 0.0, 0.9, 0.0, mats.stoneMat, disposables);
      for (let i = -1; i <= 1; i += 1) {
        addBox(parent, 0.24, 0.22, 0.2, i * 0.52, 2.21, 0.74, mats.stoneMat, disposables);
        addBox(parent, 0.2, 0.22, 0.24, 0.74, 2.21, i * 0.52, mats.stoneMat, disposables);
      }
      addBox(parent, 0.24, 0.85, 0.08, -0.32, 0.95, 0.84, mats.windowMat, disposables);
      addBox(parent, 0.24, 0.85, 0.08, 0.32, 0.95, 0.84, mats.windowMat, disposables);
      // Watch balcony (dead-end exploration)
      addBox(parent, 0.85, 0.34, 1.15, 0.0, 1.93, 1.35, mats.stoneMat, disposables);
      // Ascend to exit along +X then -Z
      addStairFlight(parent, [0.55, 2.1, -0.4], [1.45, FLOOR_HEIGHT, -1.3], 8, 0.92, 0.72, mats.stoneMat, disposables);
      addBox(parent, 1.2, 0.8, 1.2, 1.6, FLOOR_HEIGHT - 0.4, -1.6, mats.stoneMat, disposables);
      addDomeTurret(parent, 2.45, 1.85, -0.4, 0.86, 0.85, mats, domeGeo, disposables);
      return {};
    },
  },

  // =========================================================================
  // Template 5: Sky Pavilion Cascade (云端凉亭叠阶 + 宽阔长梯)
  // =========================================================================
  {
    id: 'sky-pavilion',
    nodes: [
      { key: 'entry', pos: { x: -1.6, y: 0.0, z: 1.6 }, isEntry: true },
      { key: 'pavilion', pos: { x: -1.6, y: 0.8, z: 0.0 }, isLandmark: true },
      { key: 'side_terrace', pos: { x: -3.0, y: 0.8, z: 0.0 }, isDeadEnd: true },
      { key: 'upper_turn', pos: { x: 0.2, y: 2.1, z: -1.6 } },
      { key: 'exit', pos: { x: 1.6, y: FLOOR_HEIGHT, z: -1.6 }, isExit: true },
    ],
    edges: [
      { from: 'entry', to: 'pavilion' },
      { from: 'pavilion', to: 'side_terrace' },
      { from: 'pavilion', to: 'upper_turn' },
      { from: 'upper_turn', to: 'exit' },
    ],
    buildGeometry(parent, mats, domeGeo, disposables) {
      addBox(parent, 1.15, 0.7, 1.15, -1.6, -0.35, 1.6, mats.stoneMat, disposables);
      addStairFlight(parent, [-1.6, 0.0, 1.05], [-1.6, 0.8, 0.5], 5, 0.92, 0.6, mats.stoneMat, disposables);
      // Open-air Sky Pavilion with pink onion dome (landmark sits right inside!)
      addDomeTurret(parent, -1.6, 0.56, 0.0, 1.26, 1.32, mats, domeGeo, disposables);
      // Floating side cloud terrace
      addBox(parent, 1.05, 0.3, 0.82, -2.75, 0.65, 0.0, mats.stoneMat, disposables);
      addBox(parent, 0.13, 1.9, 0.13, -3.1, -0.35, 0.0, mats.stoneMat, disposables);
      // Long grand sweeping climb across center to back-right
      addStairFlight(parent, [-1.0, 0.8, -0.5], [0.2, 2.1, -1.6], 9, 0.92, 0.68, mats.stoneMat, disposables);
      addBox(parent, 1.1, 0.75, 1.1, 0.2, 2.1 - 0.375, -1.6, mats.stoneMat, disposables);
      addStairFlight(parent, [0.65, 2.1, -1.6], [1.1, FLOOR_HEIGHT, -1.6], 6, 0.92, 0.7, mats.stoneMat, disposables);
      addBox(parent, 1.15, 0.75, 1.15, 1.6, FLOOR_HEIGHT - 0.375, -1.6, mats.stoneMat, disposables);
      return {};
    },
  },
];
