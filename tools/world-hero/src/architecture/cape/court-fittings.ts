import * as THREE from 'three';
import { model, type ArchitectureModel } from '../primitives';
import { addStone, block, type CapeMaterials } from './stonework';

function hexCylinder(rTop: number, rBot: number, height: number): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, 6);
  geo.computeVertexNormals();
  return geo;
}

function addBench(
  part: ArchitectureModel,
  prefix: string,
  cx: number,
  cz: number,
  length: number,
  mats: CapeMaterials,
): void {
  const legOffset = length * 0.34;
  block(part, `${prefix}_leg_west`, [0.22, 0.2, 0.44], [cx - legOffset, 0.1, cz], mats.stoneMat);
  block(part, `${prefix}_leg_east`, [0.22, 0.2, 0.44], [cx + legOffset, 0.1, cz], mats.stoneMat);
  block(part, `${prefix}_seat`, [length, 0.06, 0.5], [cx, 0.23, cz], mats.timber);
}

function addPlantingTrough(
  part: ArchitectureModel,
  cx: number,
  cz: number,
  mats: CapeMaterials,
): void {
  block(part, 'trough_east_drain_base', [1.8, 0.05, 0.76], [cx, 0.025, cz], mats.shaleMat);
  block(part, 'trough_east_wall_north', [1.8, 0.22, 0.1], [cx, 0.16, cz - 0.33], mats.stoneMat);
  block(part, 'trough_east_wall_south', [1.8, 0.22, 0.1], [cx, 0.16, cz + 0.33], mats.stoneMat);
  block(part, 'trough_east_wall_west', [0.1, 0.22, 0.56], [cx - 0.85, 0.16, cz], mats.stoneMat);
  block(part, 'trough_east_wall_east', [0.1, 0.22, 0.56], [cx + 0.85, 0.16, cz], mats.stoneMat);
  block(part, 'trough_east_moss_bed', [1.6, 0.06, 0.56], [cx, 0.18, cz], mats.lichenMat);
}

export function courtFittings(mats: CapeMaterials): ArchitectureModel {
  const part = model();

  for (let row = 0; row < 6; row += 1) {
    for (let column = 0; column < 12; column += 1) {
      const x = (column - 5.5) * 0.8;
      const z = (row - 2.5) * 0.58;
      if (Math.abs(x) < 1.7 && Math.abs(z) < 1) continue;
      const edge = row === 0 || row === 5 || column === 0 || column === 11;
      const finish = edge ? mats.accentMat : (row + column) % 3 === 0 ? mats.darkStone : mats.stoneMat;
      block(part, 'courtyard dressed sett', [0.78, 0.023, 0.56], [x, 0.0115, z], finish, true);
    }
  }

  block(part, 'cistern_floor', [2.32, 0.04, 1.52], [0, 0.02, 0], mats.darkStone);
  block(part, 'cistern_curb_north', [2.68, 0.24, 0.18], [0, 0.12, -0.85], mats.stoneMat);
  block(part, 'cistern_curb_south', [2.68, 0.24, 0.18], [0, 0.12, 0.85], mats.stoneMat);
  block(part, 'cistern_curb_west', [0.18, 0.24, 1.52], [-1.25, 0.12, 0], mats.stoneMat);
  block(part, 'cistern_curb_east', [0.18, 0.24, 1.52], [1.25, 0.12, 0], mats.stoneMat);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b5d66,
    roughness: 0.18,
    metalness: 0.12,
  });
  block(part, 'cistern_water_pool', [2.3, 0.02, 1.5], [0, 0.14, 0], waterMat);

  addStone(part, 'cistern_pedestal_plinth', hexCylinder(0.42, 0.48, 0.16), mats.darkStone, [0, 0.1, 0]);
  addStone(part, 'cistern_pedestal_shaft', hexCylinder(0.28, 0.34, 0.28), mats.stoneMat, [0, 0.32, 0]);
  addStone(part, 'cistern_pedestal_cap', hexCylinder(0.36, 0.3, 0.08), mats.accentMat, [0, 0.5, 0]);

  addBench(part, 'bench_west', -3.875, 3.88, 1.76, mats);

  addBench(part, 'bench_east', 4.35, 2.55, 1.8, mats);
  addPlantingTrough(part, 4.35, 3.62, mats);

  return part;
}
