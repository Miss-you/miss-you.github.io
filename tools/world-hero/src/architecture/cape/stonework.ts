import * as THREE from 'three';
import type { TemplateMaterials } from '../../templates';
import { model, type ArchitectureModel } from '../primitives';
import type { Point } from '../fortress-parts';

export interface CapeMaterials extends TemplateMaterials {
  rockMat: THREE.Material;
  shaleMat: THREE.Material;
  lichenMat: THREE.Material;
  darkStone: THREE.Material;
  timber: THREE.Material;
  slate: THREE.Material;
  greenSlate: THREE.Material;
}

export interface Aperture {
  x: number;
  sill: number;
  span: number;
  spring: number;
  rise: number;
  glazing?: boolean;
}

type Pair = [number, number];

export function addStone(part: ArchitectureModel, name: string, geometry: THREE.BufferGeometry,
  material: THREE.Material, center: Point, walkable = false): void {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...center);
  part.group.add(mesh);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const [x, y, z] = center;
  part.boxes.push({
    minX: min.x + x, maxX: max.x + x, minY: min.y + y, maxY: max.y + y,
    minZ: min.z + z, maxZ: max.z + z, tag: name, walkable,
  });
}

export function block(part: ArchitectureModel, name: string, size: Point, center: Point,
  material: THREE.Material, walkable = false): void {
  addStone(part, name, new THREE.BoxGeometry(...size), material, center, walkable);
}

function crossSection(points: Pair[], thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

function pointedCurve(a: Aperture, scale = 1, lift = 0): Pair[] {
  return Array.from({ length: 11 }, (_, i) => {
    const t = (i - 5) / 5;
    return [
      a.x + t * a.span * scale / 2,
      a.sill + a.spring + lift + a.rise * (1 - Math.abs(t) ** 1.35),
    ];
  });
}

/** Use one visible wall with real apertures and separate collision ranges for its solid strips. */
export function wallWithOpenings(mats: CapeMaterials, length: number, height: number,
  depth: number, openings: Aperture[]): ArchitectureModel {
  const part = model();
  let previous = -length / 2;
  const solid = (tag: string, left: number, right: number, bottom: number, top: number) => {
    if (right - left <= 1e-6 || top - bottom <= 1e-6) return;
    part.boxes.push({
      tag, minX: left, maxX: right, minY: bottom, maxY: top, minZ: -depth / 2, maxZ: depth / 2, walkable: false,
    });
  };
  const outline: Pair[] = [[-length / 2, 0]];
  const holes: THREE.Path[] = [];
  for (const a of [...openings].sort((left, right) => left.x - right.x)) {
    const left = a.x - a.span / 2;
    const right = a.x + a.span / 2;
    if (left < previous || right > length / 2 || a.sill + a.spring + a.rise >= height) {
      throw new Error('Opening does not fit within the wall');
    }
    solid('facade bearing pier', previous, left, 0, height);
    solid('stone sill', left, right, 0, a.sill);

    const inside = pointedCurve(a);
    const outside = pointedCurve(a, 1 + 0.34 / a.span, 0.18);
    const aperture: Pair[] = [[left, a.sill], ...inside, [right, a.sill]];
    if (a.sill > 0) holes.push(new THREE.Path(aperture.map(([x, y]) => new THREE.Vector2(x, y))));
    else outline.push(...aperture);
    for (let i = 1; i < inside.length; i += 1) {
      const [x0, y0] = inside[i - 1];
      const [x1, y1] = inside[i];
      solid('arch spandrel', x0, x1, Math.min(y0, y1), height);
    }
    const trim = crossSection([...inside, ...outside.slice().reverse()], 0.12);
    addStone(part, 'carved voussoir', trim, mats.accentMat, [0, 0, depth / 2 + 0.06]);
    for (const x of [left - 0.085, right + 0.085]) {
      block(part, 'carved jamb', [0.17, a.spring, 0.12],
        [x, a.sill + a.spring / 2, depth / 2 + 0.06], mats.accentMat);
    }
    if (a.glazing) {
      const glass = crossSection(aperture, 0.046);
      addStone(part, 'window infill', glass, mats.windowMat, [0, 0, -depth * 0.25]);
      const mullions = a.span > 2.1 ? [-a.span * 0.226, a.span * 0.226] : [0];
      for (const x of mullions) {
        const tall = a.spring + a.rise * (x ? 0.56 : 0.79);
        block(part, 'window mullion', [0.067, tall, depth * 0.58],
          [a.x + x, a.sill + tall / 2, -depth * 0.21], mats.accentMat);
      }
      block(part, 'projecting sill', [a.span + 0.44, 0.14, 0.27],
        [a.x, a.sill - 0.075, depth / 2 + 0.04], mats.darkStone);
      block(part, 'inner reveal stool', [a.span + 0.22, 0.17, 0.26],
        [a.x, a.sill - 0.085, -depth / 2 + 0.045], mats.stoneMat);
      if (a.spring > 1.5) block(part, 'window transom', [a.span, 0.056, depth * 0.51],
        [a.x, a.sill + a.spring * 0.50, -depth * 0.22], mats.accentMat);
    }
    previous = right;
  }
  solid('facade bearing pier', previous, length / 2, 0, height);
  outline.push([length / 2, 0], [length / 2, height], [-length / 2, height]);
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes = holes;
  const wall = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  wall.translate(0, 0, -depth / 2);
  const surface = new THREE.Mesh(wall, mats.stoneMat);
  surface.name = 'apertured masonry wall';
  part.group.add(surface);
  return part;
}

export function pitchedRoof(mats: CapeMaterials, width: number, depth: number, rise: number,
  finish = mats.slate): ArchitectureModel {
  const part = model();
  part.group.name = 'pitched roof';
  const half = width / 2;
  const slope = Math.hypot(half, rise);
  const angle = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    const panel = new THREE.BoxGeometry(slope + 0.19, 0.18, depth + 0.3);
    panel.rotateZ(-side * angle);
    addStone(part, 'roof slope', panel, finish, [side * half / 2, rise / 2, 0]);

    for (let i = 1; i < 6; i += 1) {
      const t = i / 6;
      const seam = new THREE.BoxGeometry(0.05, 0.05, depth + 0.33);
      seam.rotateZ(-side * angle);
      addStone(part, 'slate seam', seam, mats.darkStone,
        [side * half * t, rise * (1 - t) + 0.105, 0]);
    }
    block(part, 'stone eave', [0.26, 0.21, depth + 0.47], [side * (half + 0.03), -0.03, 0], mats.accentMat);
  }
  const gable = (): THREE.ExtrudeGeometry => crossSection([[-half + 0.12, 0], [half - 0.12, 0],
    [0, rise - 0.12]], 0.24);
  for (const z of [-depth / 2 + 0.2, depth / 2 - 0.2]) {
    addStone(part, 'stone gable', gable(), mats.stoneMat, [0, 0, z]);
  }
  block(part, 'ridge cap', [0.19, 0.18, depth + 0.46], [0, rise + 0.04, 0], mats.darkStone);
  return part;
}

export function terrace(mats: CapeMaterials, width: number, depth: number, drop: number,
  walkable = true): ArchitectureModel {
  const part = model();
  const slab = 0.32;
  const w = width / 2, d = depth / 2;
  const outline = new THREE.Shape([
    [-w + 0.68, -d], [w - 0.71, -d], [w, -d + 0.55], [w, d - 0.62],
    [w - 0.9, d], [-w + 0.45, d], [-w, d - 0.39], [-w, -d + 0.71],
  ].map(([x, z]) => new THREE.Vector2(x, z)));
  const rock = new THREE.ExtrudeGeometry(outline, { depth: drop - slab, bevelEnabled: false });
  rock.rotateX(Math.PI / 2);
  const positions = rock.attributes.position;
  for (let i = 0; i < positions.count; i += 1) {
    if (positions.getY(i) < -0.1) {
      const x = positions.getX(i), z = positions.getZ(i);
      positions.setX(i, x * (0.83 + Math.cos(z) * 0.075));
      positions.setZ(i, z * (0.85 + Math.sin(x) * 0.07));
    }
  }
  rock.computeVertexNormals();
  addStone(part, 'cape bedrock', rock, mats.rockMat, [0, -slab, 0]);
  block(part, 'paved terrace', [width, slab, depth], [0, -slab / 2, 0], mats.stoneMat, walkable);
  return part;
}

export function hipRoof(mats: CapeMaterials, width: number, depth: number, rise: number,
  finish = mats.slate): ArchitectureModel {
  const part = model();
  const [w, d] = [width / 2, depth / 2];
  const ridge = Math.max(0.04, Math.abs(w - d));
  const x = width >= depth ? ridge : 0;
  const z = width >= depth ? 0 : ridge;
  const corner: Point[] = [[-w, 0, d], [w, 0, d], [w, 0, -d], [-w, 0, -d]];
  const points = [...corner, [-x, rise, -z], [x, rise, z]];
  const faces = width >= depth
    ? [[0, 1, 5], [0, 5, 4], [1, 2, 5], [2, 3, 4], [2, 4, 5], [3, 0, 4]]
    : [[0, 1, 5], [1, 2, 4], [1, 4, 5], [2, 3, 4], [3, 0, 5], [3, 5, 4]];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(faces.flatMap(triangle => triangle.flatMap(id => points[id])), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(faces.length * 6), 2));
  geometry.computeVertexNormals();
  addStone(part, 'hipped lead roof', geometry, finish, [0, 0, 0]);
  block(part, 'hipped roof ridge cap', [x * 2 + 0.13, 0.11, z * 2 + 0.13], [0, rise + 0.02, 0], mats.darkStone);
  return part;
}

export function leanRoof(mats: CapeMaterials, width: number, depth: number, rise: number,
  finish = mats.slate): ArchitectureModel {
  const part = model();
  const angle = Math.atan2(rise, width);
  const slope = new THREE.BoxGeometry(Math.hypot(rise, width), 0.16, depth + 0.09);
  slope.rotateZ(angle);
  addStone(part, 'asymmetric roof slope', slope, finish, [0, rise / 2, 0]);
  for (const side of [-1, 1]) {
    const gable = crossSection([[-width / 2, 0], [width / 2, 0], [width / 2, rise]], 0.18);
    addStone(part, 'pent roof end infill', gable, mats.stoneMat, [0, 0, side * (depth / 2 - 0.14)]);
  }
  block(part, 'pent roof fascia', [0.16, 0.24, depth + 0.13], [width / 2 - 0.03, rise - 0.06, 0], mats.darkStone);
  return part;
}
