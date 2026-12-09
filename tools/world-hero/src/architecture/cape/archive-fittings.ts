import { model, type ArchitectureModel } from '../primitives';
import { block, type CapeMaterials } from './stonework';

const UPPER_Y = 3.58;

function addDesk(
  part: ArchitectureModel,
  id: string,
  x: number,
  z: number,
  y0: number,
  w: number,
  d: number,
  mats: CapeMaterials,
  slopeDir: 1 | -1 = 1,
): void {
  block(part, `${id}_top`, [w, 0.04, d], [x, y0 + 0.39, z], mats.timber);
  const legOff = w * 0.5 - 0.06;
  block(part, `${id}_leg_l`, [0.06, 0.37, d - 0.08], [x - legOff, y0 + 0.185, z], mats.timber);
  block(part, `${id}_leg_r`, [0.06, 0.37, d - 0.08], [x + legOff, y0 + 0.185, z], mats.timber);
  block(part, `${id}_rail`, [w - 0.18, 0.05, 0.05], [x, y0 + 0.14, z], mats.timber);
  block(
    part,
    `${id}_ledger`,
    [0.24, 0.03, 0.18],
    [x - 0.12, y0 + 0.425, z + slopeDir * 0.04],
    mats.stoneMat,
  );
  block(
    part,
    `${id}_ink`,
    [0.06, 0.04, 0.06],
    [x + 0.24, y0 + 0.43, z - slopeDir * 0.08],
    mats.darkStone,
  );
}

function addBench(
  part: ArchitectureModel,
  id: string,
  x: number,
  z: number,
  y0: number,
  w: number,
  mats: CapeMaterials,
): void {
  block(part, `${id}_seat`, [w, 0.04, 0.22], [x, y0 + 0.23, z], mats.timber);
  const legOff = w * 0.5 - 0.08;
  block(part, `${id}_leg_l`, [0.05, 0.21, 0.18], [x - legOff, y0 + 0.105, z], mats.timber);
  block(part, `${id}_leg_r`, [0.05, 0.21, 0.18], [x + legOff, y0 + 0.105, z], mats.timber);
}

function addRollRack(
  part: ArchitectureModel,
  id: string,
  x: number,
  z: number,
  y0: number,
  w: number,
  d: number,
  h: number,
  mats: CapeMaterials,
): void {
  const sideOff = w * 0.5 - 0.03;
  block(part, `${id}_side_l`, [0.06, h, d], [x - sideOff, y0 + h * 0.5, z], mats.timber);
  block(part, `${id}_side_r`, [0.06, h, d], [x + sideOff, y0 + h * 0.5, z], mats.timber);
  block(part, `${id}_cap`, [w, 0.05, d], [x, y0 + h - 0.025, z], mats.timber);
  const shelfYs = [0.22, 0.56, 0.9];
  const rollMats = [mats.stoneMat, mats.slate, mats.greenSlate];
  shelfYs.forEach((sy, i) => {
    block(part, `${id}_sh_${i}`, [w - 0.12, 0.035, d - 0.04], [x, y0 + sy, z], mats.timber);
    block(
      part,
      `${id}_rolls_${i}`,
      [w - 0.24, 0.11, d - 0.1],
      [x, y0 + sy + 0.0725, z],
      rollMats[i % rollMats.length],
    );
  });
}

function addChest(
  part: ArchitectureModel,
  id: string,
  x: number,
  z: number,
  y0: number,
  w: number,
  d: number,
  mats: CapeMaterials,
  claspDir: 1 | -1 = 1,
): void {
  block(part, `${id}_body`, [w, 0.28, d], [x, y0 + 0.14, z], mats.timber);
  block(part, `${id}_lid`, [w + 0.04, 0.05, d + 0.04], [x, y0 + 0.305, z], mats.slate);
  block(
    part,
    `${id}_clasp`,
    [0.08, 0.06, 0.03],
    [x, y0 + 0.27, z + claspDir * (d * 0.5 + 0.015)],
    mats.accentMat,
  );
}

export function archiveFurniture(mats: CapeMaterials): ArchitectureModel {
  const part = model();
  addRollRack(part, 'arch_g_rack_w', -0.37, -2.18, 0, 1.1, 0.38, 1.18, mats);
  addRollRack(part, 'arch_g_rack_e', 0.95, -2.18, 0, 1.4, 0.38, 1.18, mats);
  addDesk(part, 'arch_g_desk', 0.72, -1.05, 0, 1.15, 0.54, mats, 1);
  addBench(part, 'arch_g_bench', 0.72, -0.52, 0, 0.92, mats);
  addChest(part, 'arch_g_chest', -1.25, 1.65, 0, 0.82, 0.44, mats, -1);

  addRollRack(part, 'arch_u_rack_s', 0, 2.18, UPPER_Y, 2.2, 0.38, 1.24, mats);
  addDesk(part, 'arch_u_desk', 0.45, 0.25, UPPER_Y, 1.2, 0.54, mats, -1);
  addBench(part, 'arch_u_bench', 0.45, 0.78, UPPER_Y, 0.92, mats);
  addChest(part, 'arch_u_chest', -1.25, -0.85, UPPER_Y, 0.78, 0.44, mats, 1);
  return part;
}

export function clerksFurniture(mats: CapeMaterials): ArchitectureModel {
  const part = model();
  addRollRack(part, 'clk_rack_w', -2.2, -1.52, 0, 1.8, 0.36, 1.22, mats);
  addRollRack(part, 'clk_rack_e', 0.4, -1.52, 0, 1.8, 0.36, 1.22, mats);
  [-3.1, -1.2, 0.7].forEach((x, i) => {
    addDesk(part, `clk_desk_${i}`, x, -0.62, 0, 1.25, 0.54, mats, 1);
    addBench(part, `clk_bench_${i}`, x, -0.05, 0, 0.96, mats);
  });
  addChest(part, 'clk_chest', 2.15, -0.65, 0, 0.78, 0.44, mats, 1);
  return part;
}
