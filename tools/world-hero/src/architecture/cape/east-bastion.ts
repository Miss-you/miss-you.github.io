import * as THREE from 'three';
import { model, type ArchitectureModel } from '../primitives';
import { addStone, block, type CapeMaterials } from './stonework';

type Vec2 = readonly [number, number];

const FOOTPRINT: readonly Vec2[] = [
  [-3.03, 0],
  [3.05, 0],
  [1.16, -2.71],
  [-3.03, -4.07],
];

const EDGES: readonly (readonly [string, Vec2, Vec2, number])[] = [
  ['seaward', FOOTPRINT[1], FOOTPRINT[2], 3],
  ['north', FOOTPRINT[2], FOOTPRINT[3], 4],
  ['landward', FOOTPRINT[3], FOOTPRINT[0], 4],
];

function extrudePolygon(pts: readonly Vec2[], depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function orientedBox(
  part: ArchitectureModel,
  name: string,
  size: [number, number, number],
  pos: [number, number, number],
  rotY: number,
  mat: THREE.Material,
): void {
  const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
  geo.rotateY(rotY);
  addStone(part, name, geo, mat, pos);
}

function edgeFrame(p0: Vec2, p1: Vec2) {
  const dx = p1[0] - p0[0];
  const dz = p1[1] - p0[1];
  const len = Math.hypot(dx, dz);
  return { dx, dz, len, rotY: -Math.atan2(dz, dx), nx: -dz / len, nz: dx / len };
}

function apron(mats: CapeMaterials): ArchitectureModel {
  const court = model();
  const mesh = new THREE.Mesh(extrudePolygon(FOOTPRINT, 5), mats.stoneMat);
  mesh.name = 'angled bastion apron';
  mesh.position.y = -5;
  court.group.add(mesh);

  const edgeX = (z: number) => z > -2.71
    ? 3.05 + (1.16 - 3.05) * z / -2.71
    : 1.16 + (-3.03 - 1.16) * (z + 2.71) / (-4.07 + 2.71);
  // Keep each support rectangle inside the sloping edge it represents.
  const slices = 18;
  for (let i = 0; i < slices; i += 1) {
    const near = -4.07 * i / slices;
    const far = -4.07 * (i + 1) / slices;
    const maxX = edgeX(far);
    if (maxX <= -3.03 + 1e-5) continue;
    court.boxes.push({
      tag: 'bastion solid stone apron', minX: -3.03, maxX, minY: -5, maxY: 0, minZ: far, maxZ: near, walkable: true,
    });
  }
  const toe = FOOTPRINT.map(([x, z]): Vec2 => [x * 1.028, z * 1.027]);
  addStone(court, 'bastion battered plinth', extrudePolygon(toe, 0.79), mats.darkStone, [0, -5.74, 0.025]);
  return court;
}

export function eastBastion(mats: CapeMaterials): ArchitectureModel {
  const bastion = apron(mats);
  for (const [tag, a, b, bays] of EDGES) {
    const { dx, dz, len, rotY, nx, nz } = edgeFrame(a, b);
    const wallCenter: [number, number, number] = [a[0] + dx / 2 - nx * 0.21, 0.52, a[1] + dz / 2 - nz * 0.21];
    orientedBox(bastion, tag + ' bastion wall', [len, 1.04, 0.42], wallCenter, rotY, mats.stoneMat);
    orientedBox(bastion, tag + ' bastion coping', [len, 0.1, 0.48],
      [wallCenter[0], 1.09, wallCenter[2]], rotY, mats.accentMat);
    for (let i = 0; i < bays; i += 1) {
      const t = (i + 0.5) / bays;
      const x = a[0] + dx * t - nx * 0.21;
      const z = a[1] + dz * t - nz * 0.21;
      orientedBox(bastion, tag + ' bastion merlon', [len / bays * 0.54, 0.48, 0.38], [x, 1.38, z], rotY, mats.stoneMat);
    }
    for (let i = 1; i < bays; i += 1) {
      const t = i / bays;
      const x = a[0] + dx * t + nx * 0.05;
      const z = a[1] + dz * t + nz * 0.05;
      orientedBox(bastion, tag + ' bastion pilaster', [0.34, 6.45, 0.28], [x, -2.18, z], rotY, mats.darkStone);
      orientedBox(bastion, tag + ' bastion pilaster cap', [0.4, 0.12, 0.34], [x, 1.08, z], rotY, mats.accentMat);
    }
  }
  orientedBox(bastion, 'corner buttress', [0.42, 6.55, 0.42], [1.14, -2.2, -2.69], 0.65, mats.darkStone);

  // The sentry recess opens toward the terrace, with a narrow unglazed slot facing the coast.
  const x = 0.47, z = -2.15, yaw = -0.72;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const sentry = (name: string, size: [number, number, number], [a, y, b]: [number, number, number], mat: THREE.Material) =>
    orientedBox(bastion, name, size, [x + a * cos + b * sin, y, z - a * sin + b * cos], yaw, mat);
  sentry('sentry stone sill', [0.92, 0.98, 0.18], [0, 0.49, -0.41], mats.stoneMat);
  for (const sign of [-1, 1]) {
    sentry('sentry shelter flank', [0.18, 1.74, 0.80], [sign * 0.42, 0.87, 0.06], mats.stoneMat);
    sentry('sentry slit jamb', [0.32, 0.53, 0.18], [sign * 0.3, 1.245, -0.41], mats.stoneMat);
  }
  sentry('sentry architrave', [0.96, 0.24, 0.19], [0, 1.62, -0.41], mats.accentMat);
  const pitch = 0.14;
  const ridgeY = 1.92;
  const underside = (depth: number) => ridgeY - 0.065 / Math.cos(pitch) - depth * Math.tan(pitch);
  const profile = new THREE.Shape([
    new THREE.Vector2(-0.43, 1.69),
    new THREE.Vector2(0.47, 1.69),
    new THREE.Vector2(0.47, underside(0.47) + 0.01),
    new THREE.Vector2(-0.43, underside(-0.43) + 0.01),
  ]);
  for (const side of [-1, 1]) {
    const fascia = new THREE.ExtrudeGeometry(profile, { depth: 0.16, bevelEnabled: false });
    fascia.rotateY(-Math.PI / 2);
    fascia.translate(side * 0.42 + 0.08, 0, 0);
    fascia.rotateY(yaw);
    addStone(bastion, 'sentry pitched timber bearer', fascia, mats.timber, [x, 0, z]);
  }
  const lintel = underside(-0.37) - 1.73;
  sentry('sentry roof lintel', [0.9, lintel, 0.12], [0, 1.73 + lintel / 2, -0.40], mats.timber);
  const roof = new THREE.BoxGeometry(1.18, 0.13, 1.09);
  roof.rotateX(pitch);
  roof.rotateY(yaw);
  addStone(bastion, 'sentry low lead roof', roof, mats.greenSlate, [x, ridgeY, z]);
  block(bastion, 'bastion threshold course', [5.7, 0.06, 0.24], [0, -0.025, -0.15], mats.accentMat, true);
  return bastion;
}
