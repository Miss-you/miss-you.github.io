import * as THREE from 'three';
import { installPart, type Point } from '../fortress-parts';
import { model, type ArchitectureModel } from '../primitives';
import { addStone, block, pitchedRoof, wallWithOpenings, type CapeMaterials } from './stonework';

export function beam(part: ArchitectureModel, name: string, A: Point, B: Point, breadth: number, depth: number,
  material: THREE.Material): void {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B);
  const span = b.clone().sub(a);
  const geometry = new THREE.BoxGeometry(breadth, span.length(), depth);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize()));
  addStone(part, name, geometry, material, a.lerp(b, 0.5).toArray());
}

export function hammerbeamTruss(mats: CapeMaterials, width: number, eave: number, rise: number): ArchitectureModel {
  const frame = model();
  const half = width / 2;
  const arm = half * 0.57;
  const eaves = eave - 0.34;
  for (const side of [-1, 1]) {
    const foot = side * half;
    const knee = side * arm;
    block(frame, 'wall corbel for roof frame', [0.69, 0.65, 0.67], [foot, eaves - 1.82, 0], mats.accentMat);
    block(frame, 'hammerbeam shoe', [0.23, 1.67, 0.26], [foot, eaves - 0.78, 0], mats.timber);
    beam(frame, 'hammerbeam bracket', [foot, eaves - 1.53, 0], [knee, eaves + 0.07, 0], 0.19, 0.21, mats.timber);
    beam(frame, 'hammerbeam', [foot, eaves + 0.14, 0], [knee, eaves + 0.14, 0], 0.24, 0.30, mats.timber);
    beam(frame, 'main roof rafter', [foot, eaves, 0], [0, eave + rise - 0.46, 0], 0.23, 0.26, mats.timber);
    beam(frame, 'short weight-bearing post', [knee, eaves + 0.09, 0], [knee, eave + rise * 0.42, 0], 0.21, 0.23, mats.timber);
    beam(frame, 'diagonal collar brace', [knee, eave + rise * 0.42 - 0.55, 0], [side * 1.23, eave + rise * 0.63, 0],
        0.17, 0.19, mats.timber);
  }
  beam(frame, 'upper collar beam', [-half * 0.41, eave + rise * 0.55, 0],
    [half * 0.41, eave + rise * 0.55, 0], 0.19, 0.25, mats.timber);
  return frame;
}

export function crowsteps(mats: CapeMaterials, width: number, rise: number): ArchitectureModel {
  const gable = model();
  const count = 7;
  const step = width / (2 * count);
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i += 1) {
      const x = side * ((i + 0.5) * step);
      const y = rise * (1 - i / count);
      const extent = rise / count + 0.24;
      block(gable, 'weathered gable shoulder', [step + 0.018, extent, 0.39], [x, y - extent / 2 + 0.12, 0], mats.stoneMat);
      block(gable, 'gable capstone', [step + 0.09, 0.14, 0.47], [x, y + 0.095, 0.01], mats.accentMat);
    }
  }
  block(gable, 'gable apex plinth', [0.39, 0.22, 0.44], [0, rise + 0.24, 0.02], mats.accentMat);
  addStone(gable, 'carved hall finial', new THREE.ConeGeometry(0.17, 0.52, 4, 1),
    mats.stoneMat, [0, rise + 0.52, 0.02]);
  return gable;
}

export function eyebrowDormer(mats: CapeMaterials): ArchitectureModel {
  const rooflet = model();
  installPart(rooflet, wallWithOpenings(mats, 1.38, 1.38, 0.24,
    [{ x: 0, span: 0.47, sill: 0.25, spring: 0.67, rise: 0.29, glazing: true }]), [0, 0, 0.33]);
  for (const side of [-1, 1]) {
    block(rooflet, 'dormer cheek', [0.16, 1.38, 1.43], [side * 0.625, 0.69, -0.39], mats.darkStone);
  }
  block(rooflet, 'dormer sandstone sash', [1.53, 0.11, 0.45], [0, 1.36, 0.23], mats.accentMat);
  installPart(rooflet, pitchedRoof(mats, 1.64, 1.68, 0.69), [0, 1.39, -0.42]);
  return rooflet;
}

export function councilFurniture(mats: CapeMaterials): ArchitectureModel {
  const room = model();
  for (const x of [-2.66, 2.66]) {
    for (const z of [-0.06, 1.93]) {
      block(room, 'banqueting table', [2.42, 0.18, 0.73], [x, 0.64, z], mats.timber);
      for (const leg of [-0.88, 0.88]) {
        block(room, 'table trestle', [0.16, 0.51, 0.51], [x + leg, 0.255, z], mats.darkStone);
      }
      for (const offset of [-0.62, 0.62]) {
        block(room, 'banqueting bench', [2.07, 0.14, 0.29], [x, 0.30, z + offset], mats.timber);
        for (const leg of [-0.71, 0.71]) {
          block(room, 'bench legs', [0.14, 0.237, 0.22], [x + leg, 0.117, z + offset], mats.darkStone);
        }
      }
      for (const offset of [-0.71, -0.16, 0.63]) {
        addStone(room, 'setting platter', new THREE.CylinderGeometry(0.115, 0.088, 0.028, 9),
          mats.accentMat, [x + offset, 0.743, z + 0.16]);
      }
    }
  }
  block(room, 'ceremonial dais', [5.47, 0.24, 1.22], [0, 0.12, -3.51], mats.darkStone);
  block(room, 'high table', [3.72, 0.21, 0.58], [0, 0.97, -3.43], mats.timber);
  for (const x of [-1.1, 0, 1.1]) {
    block(room, 'council chair back', [0.56, 0.77, 0.11], [x, 1.02, -3.99], mats.timber);
    block(room, 'high-table trestle', [0.28, 0.57, 0.49], [x, 0.555, -3.43], mats.darkStone);
  }
  block(room, 'central mosaic stripe', [0.48, 0.016, 7.85], [0, 0.008, 0], mats.darkStone);
  for (let i = 0; i < 16; i += 1) {
    const tile = new THREE.BoxGeometry(0.15, 0.018, 0.15);
    tile.rotateY(Math.PI / 4);
    addStone(room, 'sandstone mosaic lozenge', tile, mats.accentMat, [0, 0.021, (i - 7.5) * 0.44]);
  }
  return room;
}
