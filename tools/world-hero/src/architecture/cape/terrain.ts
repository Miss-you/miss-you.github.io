import * as THREE from 'three';
import { installPart } from '../fortress-parts';
import { model, type ArchitectureModel } from '../primitives';
import { addStone, block, type CapeMaterials } from './stonework';

type Rim = [x: number, z: number, y: number];

interface Layer {
  scale: number;
  height: number;
  x: number;
  z: number;
  fracture: number;
}

const cliffRim: Rim[] = [
  [-10.3, 15.9, -2.65], [-6.5, 15.1, -2.7], [-0.9, 16.3, -3.85], [4.9, 15.95, -4.4],
  [8.8, 14.05, -3.1], [12.3, 12.4, -2.4], [14.1, 8.1, -1.95], [13.4, 4.05, -0.6],
  [21.3, 0.25, -0.45], [21.5, -5.3, 0.35], [20.0, -10.4, -0.05],
  [17.2, -15.85, 0.85], [16.1, -21.45, 0.6], [15.6, -25.8, 1.45], [13.6, -29.3, 1.2],
  [9.1, -31.3, 0.8], [4.04, -31.6, 1.6], [-1.35, -28.85, 0.8], [-7.1, -27.8, 0.3],
  [-12.8, -25.9, 0.45], [-14.6, -22.3, 0.2], [-14.0, -16.95, 0.3],
  [-15.5, -12.8, -0.35], [-14.2, -7.5, -0.5], [-14.9, -4.6, -1.4],
  [-14.4, -0.6, -2.2], [-15.2, 2.4, -3.2], [-12.2, 7.1, -3.65],
  [-14.1, 9.9, -3.55], [-13.8, 13.35, -3.55],
];

const cliffLayers: Layer[] = [
  { scale: 1, height: 0, x: 0, z: 0, fracture: 0 },
  { scale: 1.05, height: -2.35, x: -0.21, z: 0.29, fracture: 0.72 },
  { scale: 0.98, height: -5.30, x: 0.79, z: 0.18, fracture: 1.38 },
  { scale: 1.18, height: -7.25, x: -0.59, z: -0.98, fracture: 1.1 },
  { scale: 1.14, height: -10.64, x: 0.08, z: -0.72, fracture: 0.83 },
  { scale: 1.23, height: -14.2, x: 0.19, z: -0.79, fracture: 0.37 },
];

function slateRock(mats: CapeMaterials, name: string, rim: Rim[], layers: Layer[],
  [cx, cz]: [number, number], baseY?: number): ArchitectureModel {
  const rock = model();
  const ring = layers.map((layer, level) => rim.map(([x, z, y], index) => {
    const split = Math.sin(index * 73.917 + level * 7.23) * layer.fracture;
    return new THREE.Vector3(
      cx + (x - cx) * layer.scale + layer.x + split * 0.62,
      (baseY === undefined ? y * (1 - level / layers.length * 0.73) : baseY + y) + layer.height + split,
      cz + (z - cz) * layer.scale + layer.z + split * 0.46,
    );
  }));
  const faces = Array.from({ length: 3 }, () => [] as number[]);
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, material: number) =>
    faces[material].push(...a.toArray(), ...b.toArray(), ...c.toArray());
  for (let j = 1; j < ring.length; j += 1) {
    const top = ring[j - 1];
    const next = ring[j];
    for (let a = 0; a < rim.length; a += 1) {
      const b = (a + 1) % rim.length;
      const seam = (a * 17 + j * 27) % 19;
      const faceTone = j === 2 && seam > 3 ? 1 : j < 3 && seam < 7 ? 2 : 0;
      if ((a + j) % 2 === 0) {
        face(top[a], next[a], top[b], faceTone);
        face(top[b], next[a], next[b], seam < 2 ? 2 : faceTone);
      } else {
        face(top[a], next[a], next[b], faceTone);
        face(top[a], next[b], top[b], seam === 3 ? 1 : faceTone);
      }
    }
  }
  const outline = ring[0].map(p => new THREE.Vector2(p.x, p.z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) {
    face(ring[0][a], ring[0][c], ring[0][b], 2);
  }
  const bed = ring[ring.length - 1];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(bed.map(p => new THREE.Vector2(p.x, p.z)), [])) {
    face(bed[a], bed[b], bed[c], 1);
  }
  for (const [index, material] of [mats.rockMat, mats.shaleMat, mats.lichenMat].entries()) {
    if (!faces[index].length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(faces[index], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(faces[index].length * 2 / 3), 2));
    geometry.computeVertexNormals();
    addStone(rock, name, geometry, material, [0, 0, 0]);
  }
  return rock;
}

const shoreRim: Rim[] = [
  [-2.4, 28.8, 0.15], [4.8, 28.5, -0.27], [8.7, 30.0, 0.0], [11.3, 31.7, 0.23],
  [10.7, 35.7, -0.2], [8.3, 38.5, 0.16], [3.1, 40.5, 0.03], [-0.3, 38.8, -0.2],
  [-5.9, 36.99, 0.13], [-7.9, 33.3, -0.1], [-5.9, 30.89, -0.2],
].reverse() as Rim[];

const shoreLayers: Layer[] = [
  { scale: 1, height: 0, x: 0, z: 0, fracture: 0 },
  { scale: 0.98, height: -0.97, x: -0.09, z: -0.65, fracture: 0.39 },
  { scale: 1.2, height: -4.6, x: -0.54, z: 0.04, fracture: 0.87 },
  { scale: 1.35, height: -6.0, x: -0.45, z: 0.44, fracture: 1.05 },
  { scale: 1.40, height: -10.8, x: 0.04, z: 0.7, fracture: 0.7 },
  { scale: 1.54, height: -13.7, x: 0.53, z: 1.2, fracture: 0.38 },
];

function channelBedrock(mats: CapeMaterials): ArchitectureModel {
  const channelRim: Rim[] = [
    [0.25, 14.6, -0.02],
    [0.2, 22.2, 0.03],
    [0.35, 29.7, -0.03],
    [2.8, 29.65, 0.02],
    [5.25, 29.6, -0.02],
    [5.3, 22.0, 0.03],
    [5.15, 14.7, -0.03],
    [2.7, 14.65, 0.02],
  ];
  const channelLayers: Layer[] = [
    { scale: 1, height: 0, x: 0, z: 0, fracture: 0.04 },
    { scale: 1.06, height: -0.62, x: 0.04, z: -0.05, fracture: 0.06 },
    { scale: 1.12, height: -1.3, x: -0.03, z: 0.04, fracture: 0.05 },
  ];
  return slateRock(
    mats,
    'submerged channel bedrock',
    channelRim,
    channelLayers,
    [2.75, 22.15],
    -12.0,
  );
}

function promontory(mats: CapeMaterials): ArchitectureModel {
  const rock = slateRock(mats, 'fractured coastal bedrock', cliffRim, cliffLayers, [0.4, -7]);
  installPart(rock, slateRock(mats, 'seaward approach rock', shoreRim, shoreLayers, [2.2, 34.2], -1.15), [0, 0, 0]);
  installPart(rock, channelBedrock(mats), [0, 0, 0]);
  for (const [x, z, w, d, h, yaw] of [
    [-18.1, 5, 4.22, 6.2, 5.6, 0.12], [-23, -5.7, 2.5, 2.9, 3.71, -0.07],
    [19.45, -18.6, 5.3, 7.2, 4.78, 0.53], [19.8, 1.55, 4.96, 3.6, 3.51, 0.22],
    [13.5, 31.0, 4.2, 5.8, 5.22, 0.71], [-11.3, 21.6, 4.5, 3.5, 4.9, 0.28],
    [-17.8, 19.6, 1.3, 2.0, 2.2, 0.49], [13.4, -35.2, 3.2, 3.6, 3.9, -0.17],
  ]) {
    const localRim: Rim[] = Array.from({ length: 7 }, (_, i) => {
      const t = yaw - 2 * Math.PI * i / 7;
      const scale = 0.84 + 0.19 * Math.sin(i * 2.3 + w);
      return [x + w * Math.cos(t) * scale / 2, z + d * Math.sin(t) * scale / 2, h * 0.14 * Math.cos(i * 2.11)];
    });
    const layers = shoreLayers.slice(0, 4).map(layer => ({
      ...layer, height: layer.height * h / 5.8, fracture: layer.fracture * w / 8,
    }));
    installPart(rock, slateRock(mats, 'detached tidal stack', localRim, layers, [x, z], -12.55 + h), [0, 0, 0]);
  }
  return rock;
}

function batter(mats: CapeMaterials, foot: number, top: number, tall: number, thickness: number) {
  const part = model();
  const shape = new THREE.Shape([
    [-foot / 2, 0], [foot / 2, 0], [top / 2, tall], [-top / 2, tall],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geom.translate(0, 0, -thickness / 2);
  addStone(part, 'retaining buttress shaft', geom, mats.darkStone, [0, 0, 0]);
  block(part, 'retaining buttress cap', [top + 0.15, 0.27, thickness + 0.14], [0, tall, 0], mats.stoneMat);
  return part;
}

function retainingCourse(foundation: ArchitectureModel, mats: CapeMaterials, span: number,
  bottom: number, top: number, [x, z]: [number, number], turns: 0 | 1 | 2 | 3, bays: number) {
  const run = model();
  const tall = top - bottom;
  block(run, 'retaining wall stonework', [span, tall, 0.72], [0, tall / 2, 0], mats.darkStone);
  block(run, 'retaining wall plinth', [span + 0.18, 0.29, 0.97], [0, 0.26, 0.14], mats.shaleMat);
  block(run, 'retaining wall stringcourse', [span + 0.12, 0.18, 0.91], [0, tall * 0.68, 0.18], mats.stoneMat);
  block(run, 'retaining wall cornice', [span + 0.12, 0.2, 0.88], [0, tall - 0.13, 0.14], mats.stoneMat);
  for (let i = 0; i < bays; i += 1) {
    const pierX = ((i + 0.4) / (bays - 0.25) - 0.5) * span;
    installPart(run, batter(mats, 0.87, 0.44, tall - 0.36, 0.67), [pierX, 0, 0.47]);
  }
  installPart(foundation, run, [x, bottom, z], turns);
}

function windsweptPines(site: ArchitectureModel, mats: CapeMaterials) {
  const ray = new THREE.Raycaster();
  site.group.updateMatrixWorld(true);
  const footing = site.group.children.slice();
  for (const [x, z, h, lean] of [
    [-4.58, 34.82, 1.89, -0.29], [-3.73, 35.66, 1.23, -0.18], [-5.14, 35.73, 1.44, -0.21],
    [-6.45, 33.40, 1.09, -0.14], [10.2, 34.78, 1.25, -0.18], [9.75, 35.18, 0.87, -0.12],
    [-14.43, 0.78, 1.79, -0.24], [-15.14, 1.71, 1.37, -0.28], [-15.34, -2.22, 1.16, -0.2],
    [20.73, -1.84, 1.76, 0.2], [21.24, -1.06, 1.02, 0.12],
    [17.11, -21.39, 1.29, 0.11], [17.28, -22.81, 1.45, 0.20], [-11.95, -24.85, 1.70, -0.16],
  ]) {
    ray.set(new THREE.Vector3(x, 0.6, z), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObjects(footing, true)[0];
    if (!hit || hit.point.y < -8.7 || (hit.face?.normal.y ?? 0) < 0.41) continue;
    const ground = hit.point.y;
    const trunk = new THREE.CylinderGeometry(0.037, 0.071, h * 0.68, 5);
    trunk.rotateZ(-lean);
    addStone(site, 'shore pine trunk', trunk, mats.timber, [x + lean / 2, ground + h * 0.32, z]);
    for (const [i, section] of [0.58, 0.78, 0.97].entries()) {
      const crown = new THREE.ConeGeometry(h * (0.26 - i * 0.048), h * (0.58 - i * 0.04), 5, 1, false, i * 0.44);
      crown.rotateZ(-lean);
      addStone(site, 'short coastal pine needles', crown, i === 1 ? mats.greenSlate : mats.lichenMat,
        [x + lean * section, ground + h * section, z]);
    }
  }
}

export function capeFoundation(mats: CapeMaterials): ArchitectureModel {
  const foundation = promontory(mats);
  windsweptPines(foundation, mats);
  retainingCourse(foundation, mats, 9.72, -4.7, -0.32, [-7.56, 15.34], 0, 4);
  retainingCourse(foundation, mats, 4.2, -4.30, -0.32, [9.47, 12.87], 0, 2);
  retainingCourse(foundation, mats, 12.1, -2.0, 2.86, [-1.79, 3.92], 0, 5);
  retainingCourse(foundation, mats, 13.93, -3.5, 2.86, [20.66, -6.24], 1, 6);
  retainingCourse(foundation, mats, 5.92, -2.91, 2.86, [17.61, 1.53], 0, 3);
  retainingCourse(foundation, mats, 13.0, -1.4, 6.45, [7.74, -25.50], 0, 6);
  retainingCourse(foundation, mats, 12.5, -1.2, 6.45, [7.60, -29.71], 2, 5);
  return foundation;
}
