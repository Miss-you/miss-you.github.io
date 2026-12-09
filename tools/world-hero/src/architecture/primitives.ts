import * as THREE from 'three';
import type { AABB, TemplateMaterials } from '../templates';

export interface ArchitectureModel {
  group: THREE.Group;
  boxes: AABB[];
}

type Point = [number, number, number];
type Point2 = [number, number];
type MaterialRole = keyof TemplateMaterials;

export function model(): ArchitectureModel {
  return { group: new THREE.Group(), boxes: [] };
}

function solid(target: ArchitectureModel, name: string, geometry: THREE.BufferGeometry,
  material: THREE.Material, center: Point, walkable = false): void {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...center);
  target.group.add(mesh);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const [x, y, z] = center;
  target.boxes.push({
    minX: min.x + x, maxX: max.x + x,
    minY: min.y + y, maxY: max.y + y,
    minZ: min.z + z, maxZ: max.z + z, tag: name, walkable,
  });
}

export function masonry(target: ArchitectureModel, mats: TemplateMaterials, name: string,
  size: Point, center: Point, role: MaterialRole = 'stoneMat', walkable = false): void {
  solid(target, name, new THREE.BoxGeometry(...size), mats[role], center, walkable);
}

function prism(target: ArchitectureModel, name: string, section: Point2[], depth: number,
  material: THREE.Material, origin: Point, rotation = 0): void {
  const shape = new THREE.Shape(section.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateY(rotation);
  solid(target, name, geometry, material, origin);
}

export function stairStringer(target: ArchitectureModel, mats: TemplateMaterials, from: Point, to: Point): void {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const run = Math.hypot(dx, dz);
  const rise = to[1] - from[1];
  const angle = Math.atan2(-dz, dx);
  prism(target, 'stair stringer', [[0, -0.49], [run, rise - 0.49],
    [run, rise - 0.24], [0, -0.24]], 0.7, mats.stoneMat, from, angle);
}

function taper(width: number, depth: number, height: number, top: number, bottom: number): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(width, height, depth).toNonIndexed();
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i += 1) {
    const scale = positions.getY(i) > 0 ? top : bottom;
    positions.setX(i, positions.getX(i) * scale);
    positions.setZ(i, positions.getZ(i) * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function GroundedBase(mats: TemplateMaterials, width = 4.4, depth = 3.5, height = 6.6): ArchitectureModel {
  const target = model();
  masonry(target, mats, 'plinth', [width, 0.34, depth], [0, -0.17, 0]);
  solid(target, 'battered foundation', taper(width, depth, height - 0.34, 0.96, 0.66),
    mats.stoneMat, [0, -(height + 0.34) / 2, 0]);
  return target;
}

function archCourse(target: ArchitectureModel, mats: TemplateMaterials, name: string,
  center: Point, span: number, rise: number, faceDepth: number, thickness: number, trim: boolean): void {
  const profile = (i: number, outer: number): Point2 => {
    const angle = Math.PI * i / 8;
    return [(span / 2 + outer) * Math.cos(angle), (rise + outer) * Math.sin(angle)];
  };
  for (let i = 0; i < 8; i += 1) {
    const section = [profile(i, 0), profile(i + 1, 0), profile(i + 1, thickness), profile(i, thickness)];
    prism(target, name, section, faceDepth, mats.stoneMat, center);
    if (trim) {
      prism(target, 'reveal', [profile(i, 0), profile(i + 1, 0),
        profile(i + 1, 0.095), profile(i, 0.095)], 0.045, mats.windowMat,
      [center[0], center[1], center[2] + faceDepth / 2 + 0.0225]);
    }
  }
}

export function MonumentArch(mats: TemplateMaterials): ArchitectureModel {
  const target = model();
  const spring = 2.28;
  const span = 1.72;
  const thickness = 0.48;
  for (const side of [-1, 1]) {
    const x = side * (span + thickness) / 2;
    masonry(target, mats, 'gate jamb', [thickness, spring, 1.18], [x, spring / 2, 0]);
    masonry(target, mats, 'recess edge', [0.095, spring, 0.045],
      [side * (span / 2 + 0.0475), spring / 2, 0.6125], 'windowMat');
    masonry(target, mats, 'jamb shoulder', [0.27, 1.68, 1.28], [side * 1.475, 0.84, 0]);
  }
  archCourse(target, mats, 'gate voussoir', [0, spring, 0], span, 0.76, 1.18, thickness, true);
  masonry(target, mats, 'gate keystone', [0.48, 0.35, 1.12], [0, 3.695, 0], 'accentMat');
  return target;
}

export function FlyingButtress(mats: TemplateMaterials): ArchitectureModel {
  const target = model();
  masonry(target, mats, 'buttress footing', [0.82, 0.29, 0.83], [1.45, 0.145, 0]);
  masonry(target, mats, 'buttress pier', [0.58, 2.44, 0.62], [1.45, 1.51, 0]);
  prism(target, 'folded flying brace', [[-0.18, 3.48], [0.65, 2.89], [1.16, 1.72],
    [1.16, 2.36], [0.91, 3.15], [-0.18, 3.89]], 0.42, mats.stoneMat, [0, 0, 0]);
  masonry(target, mats, 'pinnacle collar', [0.69, 0.17, 0.72], [1.45, 2.815, 0]);
  solid(target, 'pinnacle', taper(0.51, 0.56, 1.18, 0.035, 1),
    mats.stoneMat, [1.45, 3.49, 0]);
  return target;
}

export function ViaductBridge(mats: TemplateMaterials, bayWidth = 3, bays = 2, sideExitWidth = 0): ArchitectureModel {
  const target = model();
  const span = bayWidth * bays;
  masonry(target, mats, 'bridge deck', [span, 0.28, 1.44], [0, -0.14, 0], 'stoneMat', true);
  for (let i = 0; i <= bays; i += 1) {
    const x = -span / 2 + i * bayWidth;
    masonry(target, mats, 'bridge pier', [0.52, 4.08, 1.18], [x, -3.78, 0]);
    masonry(target, mats, 'pier head', [0.46, 1.46, 1.12], [x, -1.01, 0]);
  }
  for (let i = 0; i < bays; i += 1) {
    const x = -span / 2 + (i + 0.5) * bayWidth;
    archCourse(target, mats, 'bridge voussoir', [x, -1.71, 0], bayWidth - 0.52, 1.18, 1.18, 0.25, false);
  }
  masonry(target, mats, 'bridge parapet', [span - 0.04, 0.21, 0.12], [0, 0.105, 0.65]);
  masonry(target, mats, 'bridge parapet', [span - 0.04 - sideExitWidth, 0.21, 0.12],
    [-sideExitWidth / 2, 0.105, -0.65]);
  return target;
}

export function LayeredFacade(mats: TemplateMaterials): ArchitectureModel {
  const target = model();
  const width = 3;
  const floor = 0.18;
  const head = 3.5;
  masonry(target, mats, 'keep core', [width, head, 2.6], [0, head / 2, -0.2]);
  masonry(target, mats, 'window plinth', [width, floor, 0.4], [0, floor / 2, 1.3]);
  for (let i = 0; i < 5; i += 1) {
    masonry(target, mats, 'wall between windows', [0.3, head - floor, 0.4],
      [(i - 2) * 0.675, (head + floor) / 2, 1.3]);
  }
  for (let i = 0; i < 4; i += 1) {
    const x = (i - 1.5) * 0.675;
    masonry(target, mats, 'deep slit', [0.374, 2.63, 0.018], [x, 1.835, 1.109], 'windowMat');
    masonry(target, mats, 'window sill', [0.375, 0.34, 0.4], [x, 0.35, 1.3]);
    masonry(target, mats, 'window lintel', [0.375, 0.35, 0.4], [x, 3.325, 1.3]);
  }
  masonry(target, mats, 'cornice', [3.24, 0.17, 3.24], [0, 3.585, 0], 'accentMat');
  masonry(target, mats, 'roof ledge', [3.38, 0.25, 3.38], [0, 3.795, 0], 'stoneMat', true);
  return target;
}

export function SpireCrown(mats: TemplateMaterials, scale = 1): ArchitectureModel {
  const target = model();
  const step = (name: string, size: Point, height: number, role: MaterialRole = 'stoneMat') =>
    masonry(target, mats, name, [size[0] * scale, size[1] * scale, size[2] * scale], [0, height * scale, 0], role);
  step('crown plinth', [2.1, 0.28, 2.1], 0.14);
  step('first setback', [1.78, 0.62, 1.78], 0.59);
  step('second setback', [1.37, 0.63, 1.37], 1.215);
  step('belfry', [1.01, 1.15, 1.01], 2.105);
  step('belfry cornice', [1.19, 0.14, 1.19], 2.75, 'accentMat');
  solid(target, 'spire', taper(1.12 * scale, 1.12 * scale, 2.45 * scale, 0.015, 1),
    mats.stoneMat, [0, 4.045 * scale, 0]);
  return target;
}

export const primitiveCatalog = { GroundedBase, MonumentArch, FlyingButtress, ViaductBridge, LayeredFacade, SpireCrown };
