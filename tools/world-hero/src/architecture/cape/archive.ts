import { installPart, rampart } from '../fortress-parts';
import { archiveFurniture, clerksFurniture } from './archive-fittings';
import { model, type ArchitectureModel } from '../primitives';
import { block, hipRoof, wallWithOpenings, type Aperture, type CapeMaterials } from './stonework';

function dressedCourses(part: ArchitectureModel, mats: CapeMaterials, width: number, depth: number, height: number) {
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      for (let i = 0; i < Math.floor(height / 0.56); i += 1) {
        const wide = (i + (x === z ? 0 : 1)) % 2 === 0;
        const dx = wide ? 0.62 : 0.35;
        const dz = wide ? 0.36 : 0.61;
        block(part, 'alternating ashlar quoin', [dx, 0.52, dz],
          [x * (width / 2 + 0.085 - dx / 2), 0.52 + i * 0.56, z * (depth / 2 + 0.085 - dz / 2)], mats.accentMat);
      }
    }
  }
}

export function archiveKeep(mats: CapeMaterials): ArchitectureModel {
  const keep = model();
  const width = 4.8, depth = 5.8;
  const thickness = 0.45;
  const story = [3.58, 3.38, 3.03, 2.4];
  const widths = [0.52, 0.77, 0.91, 0.60];
  let level = 0;
  for (const [i, tall] of story.entries()) {
    for (const sign of [-1, 1]) {
      const windows = (xs: number[]): Aperture[] => xs.map(x => ({
        x, span: widths[i], sill: 0.72, spring: tall * 0.46, rise: 0.41, glazing: true,
      }));
      const door = (x: number): Aperture => ({ x, span: 1.41, sill: 0, spring: 2.05, rise: 0.63 });
      let terminals = windows(i % 2 === 0 ? [-0.91, 1.04] : [0.12]);
      if (i === 0 && sign > 0) terminals = [door(0.15)];
      if (i === 1 && sign < 0) terminals = [door(-0.65)];
      installPart(keep, wallWithOpenings(mats, width, tall, thickness, terminals),
        [0, level, sign * (depth / 2 - thickness / 2)], sign > 0 ? 0 : 2);
      const sideWindows = i === 0 && sign > 0
        ? [{ x: -0.55, span: 1.74, sill: 0, spring: 2.08, rise: 0.71 }]
        : windows(sign > 0 || i === 3 ? [-1.26, 1.04] : [-1.15, 0.02, 1.19]);
      installPart(keep, wallWithOpenings(mats, depth - 2 * thickness, tall, thickness, sideWindows),
      [sign * (width / 2 - thickness / 2), level, 0], sign > 0 ? 1 : 3);
    }
    level += tall;
    block(keep, 'archive floor diaphragm', [width + 0.105, 0.16, depth + 0.105], [0, level - 0.175, 0], mats.darkStone);
    block(keep, 'archive timber floor', [width - 0.08, 0.09, depth - 0.08], [0, level - 0.046, 0], mats.timber, true);
  }
  dressedCourses(keep, mats, width, depth, level - 0.35);
  block(keep, 'archive corbelled crown', [width + 0.68, 0.26, depth + 0.67], [0, level + 0.18, 0], mats.accentMat);
  for (const sign of [-1, 1]) {
    installPart(keep, rampart(mats, width + 0.17, 0.57), [0, level + 0.3, sign * (depth / 2 - 0.10)]);
    installPart(keep, rampart(mats, depth - 1.05, 0.57), [sign * (width / 2 - 0.10), level + 0.3, 0], 1);
  }

  const stair = model();
  const tower = 1.74;
  const tall = level + 0.91;
  for (const sign of [-1, 1]) {
    const slit: Aperture = { x: 0, span: 0.39, sill: 0.65, spring: 0.79, rise: 0.31, glazing: true };
    const upper = 2.58;
    const low = tall - upper;
    block(stair, 'archive stair turret backing', [tower - 0.19, low, tower - 0.19], [0, low / 2, 0], mats.stoneMat);
    installPart(stair, wallWithOpenings(mats, tower, upper, 0.23, [slit]),
      [0, low, sign * (tower / 2 - 0.115)], sign > 0 ? 0 : 2);
    installPart(stair, wallWithOpenings(mats, tower - 0.46, upper, 0.23, [slit]),
      [sign * (tower / 2 - 0.115), low, 0], sign > 0 ? 1 : 3);
    block(stair, 'turret stone arris', [0.18, low, 0.18], [sign * 0.75, low / 2, 0.75], mats.accentMat);
  }
  block(stair, 'stair turret lead flashing', [2.04, 0.20, 2.04], [0, tall + 0.05, 0], mats.darkStone);
  installPart(stair, hipRoof(mats, 2.08, 2.08, 0.93), [0, tall + 0.13, 0]);
  installPart(keep, stair, [-1.83, 0, -2.64]);
  installPart(keep, archiveFurniture(mats), [0, 0, 0]);
  return keep;
}

/** The clerk gallery joins the archive to the rear bastion and fills the base below the raised watch. */
export function chancery(mats: CapeMaterials): ArchitectureModel {
  const office = model();
  const width = 10.19, depth = 4.72, base = 3.58, height = 4.06;
  const top = base + height;
  const wall = 0.49;
  const openings = (xs: number[], span: number): Aperture[] => xs.map(x => ({
    x, span, sill: 0.75, spring: 1.91, rise: 0.62, glazing: true,
  }));
  block(office, 'clerks gallery undercroft', [width, base, depth], [0, base / 2, 0], mats.stoneMat, true);
  for (const side of [-1, 1]) {
    const door = (x: number): Aperture => ({ x, span: 1.58, sill: 0, spring: 2.45, rise: 0.61 });
    const longOpenings = side > 0 ? openings([-3.4, -1.18, 1.22, 3.48], 1.21)
      : [door(-3.2), ...openings([-1.18, 1.22, 3.48], 1.21)];
    const endOpenings = side > 0 ? openings([-0.83, 0.92], 0.70) : [...openings([-0.83], 0.70), door(0.87)];
    installPart(office, wallWithOpenings(mats, width, height, wall, longOpenings),
      [0, base, side * (depth / 2 - wall / 2)], side > 0 ? 0 : 2);
    installPart(office, wallWithOpenings(mats, depth - 2 * wall, height, wall, endOpenings),
      [side * (width / 2 - wall / 2), base, 0], side > 0 ? 1 : 3);
    if (side > 0) {
      block(office, 'undercroft stone drip', [width + 0.11, 0.14, 0.18], [0, base - 0.1, depth / 2], mats.accentMat);
    } else {
      block(office, 'undercroft stone drip', [7.19, 0.14, 0.18], [-1.50, base - 0.1, -depth / 2], mats.accentMat);
      block(office, 'undercroft stone drip', [0.89, 0.14, 0.18], [4.66, base - 0.1, -depth / 2], mats.accentMat);
    }
  }
  for (const x of [-4.81, -2.33, 0.03, 1.98, 4.84]) {
    block(office, 'undercroft rib', [0.34, base, 0.29], [x, base / 2, -depth / 2 - 0.03], mats.darkStone);
  }
  block(office, 'clerks gallery cornice', [width + 0.27, 0.18, depth + 0.29], [0, top, 0], mats.accentMat);
  installPart(office, hipRoof(mats, width + 0.45, depth + 0.45, 2.28, mats.greenSlate), [0, top + 0.09, 0]);
  const chimney = 1.33;
  block(office, 'chancery hearth chimney', [0.46, chimney, 0.57], [-2.5, top + 1.77 + chimney / 2, 0.45], mats.stoneMat);
  block(office, 'chancery chimney crown', [0.64, 0.19, 0.72], [-2.5, top + 1.77 + chimney, 0.45], mats.accentMat);
  installPart(office, clerksFurniture(mats), [0, base, 0]);
  return office;
}
