import { installPart, type Point } from '../fortress-parts';
import { model, type ArchitectureModel } from '../primitives';
import { block, hipRoof, leanRoof, wallWithOpenings, type Aperture, type CapeMaterials } from './stonework';

function lodgingWindows(width: number, height: number, story: number): Aperture[] {
  const positions = width > 4 ? [-1.35, 0, 1.35] : [-0.77, 0.77];
  return positions.map((x, i) => ({
    x, sill: story > 0 ? 0.48 : 0.78, span: story > 0 ? 0.68 : 0.54,
    spring: height * 0.45, rise: i === 1 ? 0.18 : 0.11, glazing: true,
  }));
}

function lodging(mats: CapeMaterials, width: number, depth: number, stories: number[],
  entry: boolean): ArchitectureModel {
  const house = model();
  const wall = 0.41;
  let eave = 0;
  for (const [i, height] of stories.entries()) {
    for (const side of [-1, 1]) {
      installPart(house, wallWithOpenings(mats, width, height, wall, lodgingWindows(width, height, i)),
        [0, eave, side * (depth / 2 - wall / 2)], side > 0 ? 0 : 2);
      const gate = [{ x: 0, sill: 0, span: 1.48, spring: 2.05, rise: 0.56 }];
      const bays = entry && i === 0 && side < 0 ? gate : lodgingWindows(depth - wall * 2, height, i);
      installPart(house, wallWithOpenings(mats, depth - wall * 2, height, wall, bays),
        [side * (width / 2 - wall / 2), eave, 0], side > 0 ? 1 : 3);
    }
    eave += height;
    block(house, 'lodging floor ledge', [width + 0.14, 0.14, depth + 0.12], [0, eave, 0],
      i === stories.length - 1 ? mats.accentMat : mats.darkStone);
  }
  return house;
}

export function arcadedCanopy(mats: CapeMaterials, length: number, bays: number, projection: number): ArchitectureModel {
  const arcade = model();
  const height = 2.63;
  const spacing = length / bays;
  const openings = Array.from({ length: bays }, (_, i): Aperture => ({
    x: (i + 0.5) * spacing - length / 2, sill: 0, span: spacing - 0.38, spring: 1.98, rise: 0.39,
  }));
  installPart(arcade, wallWithOpenings(mats, length, height, 0.27, openings), [0, 0, projection / 2 - 0.135]);
  for (const x of [-length / 2 + 0.16, length / 2 - 0.16]) {
    block(arcade, 'deep arcade end post', [0.32, height, 0.37], [x, height / 2, -projection / 2 + 0.14], mats.stoneMat);
  }
  block(arcade, 'vault spring beam', [length + 0.12, 0.20, projection - 0.19], [0, height + 0.04, 0], mats.timber);
  installPart(arcade, leanRoof(mats, projection + 0.26, length + 0.25, 0.56, mats.slate), [0, height + 0.16, 0], 3);
  return arcade;
}

export function outerLodgings(mats: CapeMaterials): ArchitectureModel {
  const wing = model();
  const courtHouse = lodging(mats, 4.5, 4.79, [3.18, 2.73], true);
  installPart(courtHouse, leanRoof(mats, 4.85, 5.14, 1.36, mats.greenSlate), [0, 5.99, 0]);
  installPart(wing, courtHouse, [0.09, 0, 2.94]);

  const hostelry = lodging(mats, 4.64, 5.26, [3.53, 2.72, 2.43], true);
  installPart(hostelry, hipRoof(mats, 5.13, 5.70, 2.22), [0, 8.78, 0]);
  for (const [x, z] of [[-1.7, -1.74], [1.23, 0.86]]) {
    block(hostelry, 'lodging alternating chimney', [0.44, 1.74, 0.63], [x, 10.21, z], mats.stoneMat);
    block(hostelry, 'deep chimney hood', [0.62, 0.17, 0.82], [x, 11.08, z], mats.darkStone);
  }
  installPart(wing, hostelry, [0.25, 0, -3.47]);

  installPart(wing, arcadedCanopy(mats, 6.45, 4, 1.36), [-2.6, 0, 0.25], 3);
  block(wing, 'covered passage crossbeam', [3.91, 0.26, 1.59], [0.2, 2.71, -0.34], mats.timber);
  block(wing, 'covered passage lead cap', [4.12, 0.16, 1.75], [0.2, 2.94, -0.34], mats.slate);
  return wing;
}

export function lowerStable(mats: CapeMaterials): ArchitectureModel {
  const stable = model();
  const width = 5.31, depth = 3.38, eave = 3.08, wall = 0.31;
  for (const sign of [-1, 1]) {
    installPart(stable, wallWithOpenings(mats, width, eave, wall,
      sign < 0 ? [{ x: -0.63, sill: 0, span: 1.77, spring: 2.1, rise: 0.54 }]
        : lodgingWindows(width, eave, 0)), [0, 0, sign * (depth / 2 - wall / 2)], sign < 0 ? 2 : 0);
    installPart(stable, wallWithOpenings(mats, depth - wall * 2, eave, wall,
      [{ x: 0, sill: 1.2, span: 0.62, spring: 1.13, rise: 0.28, glazing: true }]),
    [sign * (width / 2 - wall / 2), 0, 0], sign > 0 ? 1 : 3);
  }
  installPart(stable, leanRoof(mats, depth + 0.32, width + 0.25, 1.29, mats.slate),
    [0, eave, 0], 1);
  for (const [x, z] of [[-2.04, -2.43], [0.87, -2.43], [2.31, -2.43]]) {
    block(stable, 'stable coach shelter post', [0.2, 2.32, 0.23], [x, 1.16, z], mats.timber);
  }
  block(stable, 'stable coach shelter', [4.92, 0.22, 1.22], [0.16, 2.32, -1.91], mats.greenSlate);
  const trough: Point = [1.43, 0.24, -2.09];
  block(stable, 'stable stone drinking trough', [0.76, 0.48, 0.34], trough, mats.darkStone);
  return stable;
}
