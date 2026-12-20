import * as THREE from 'three';
import { installPart, rampart, type Point } from '../fortress-parts';
import { FlyingButtress, model, type ArchitectureModel } from '../primitives';
import { roseWindow } from './rose-window';
import { spiredTower } from './wards';
import { apse, bellTower } from './chapel-fittings';
import { watchBeacon } from './beacon-tower';
import { councilFurniture, crowsteps, eyebrowDormer, hammerbeamTruss } from './hall-fittings';
import { block, pitchedRoof, wallWithOpenings, type Aperture, type CapeMaterials } from './stonework';

export const HALL_WIDTH = 11.6;
export const HALL_DEPTH = 9.3;
export const HALL_ENTRY_X = 0;
export const HALL_EAST_DOOR_Z = -1.2;

function setRose(part: ArchitectureModel, mats: CapeMaterials, radius: number, [x, y, z]: Point): void {
  const window = roseWindow(radius, mats.accentMat, mats.windowMat);
  window.position.set(x, y, z);
  window.name = 'rose window';
  part.group.add(window);
  const { min, max } = new THREE.Box3().setFromObject(window);
  part.boxes.push({
    minX: min.x, maxX: max.x, minY: min.y, maxY: max.y, minZ: min.z, maxZ: max.z,
    walkable: false, tag: window.name,
  });
}

function upperWindows(points: readonly number[], span: number, spring: number): Aperture[] {
  return points.map(x => ({ x, span, sill: 0.82, spring, rise: 0.92, glazing: true }));
}

export function greatHall(mats: CapeMaterials): ArchitectureModel {
  const hall = model();
  const halfWidth = HALL_WIDTH / 2;
  const halfDepth = HALL_DEPTH / 2;
  const thickness = 0.62;
  const low = 4.45;
  const high = 4.68;
  const eave = low + high;
  const raisedPortal = { x: HALL_ENTRY_X, sill: 0, span: 2.74, spring: 2.86, rise: 1.13 };
  const sideWindows = [-3.65, 3.65].map(x => ({ x, sill: 0.68, span: 1.27, spring: 1.96, rise: 0.92, glazing: true }));
  installPart(hall, wallWithOpenings(mats, HALL_WIDTH, low, thickness, [raisedPortal, ...sideWindows]), [0, 0, halfDepth - thickness / 2]);
  installPart(hall, wallWithOpenings(mats, HALL_WIDTH, high, thickness, [
    ...upperWindows([-3.45, 3.45], 1.42, 2.15),
    { x: 0, sill: 0.42, span: 2.55, spring: 2.85, rise: 1.08, glazing: true },
  ]),
    [0, low, halfDepth - thickness / 2]);
  const sideLength = HALL_DEPTH - thickness * 2;
  const lowerSide = [
    { x: -2.58, sill: 0.88, span: 0.95, spring: 2.25, rise: 0.75, glazing: true },
    { x: -0.59, sill: 0.88, span: 0.71, spring: 2.25, rise: 0.75, glazing: true },
    { x: 3.08, sill: 0.88, span: 0.86, spring: 2.25, rise: 0.75, glazing: true },
  ];
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 3 : 1;
    const exits = sign > 0
      ? [{ x: -HALL_EAST_DOOR_Z, sill: 0, span: 2.2, spring: 2.62, rise: 1.1 }]
      : [{ x: -2.32, sill: 0, span: 1.85, spring: 2.26, rise: 0.72 }];
    const lower = sign > 0 ? lowerSide : lowerSide.slice(1);
    installPart(hall, wallWithOpenings(mats, sideLength, low, thickness, [...lower, ...exits]),
      [sign * (halfWidth - thickness / 2), 0, 0], side);
    installPart(hall, wallWithOpenings(mats, sideLength, high, thickness, upperWindows([-2.93, 0, 2.93], 1.48, 2.8)),
      [sign * (halfWidth - thickness / 2), low, 0], side);
    block(hall, 'hall sandstone band', [0.31, 0.23, HALL_DEPTH + 0.11],
      [sign * (halfWidth + 0.03), low + 0.05, 0], mats.accentMat);
  }
  installPart(hall, wallWithOpenings(mats, HALL_WIDTH, eave, thickness, upperWindows([-3.5, 0, 3.5], 1.42, 3.05)
    .map(window => ({ ...window, sill: 3.8 }))), [0, 0, -halfDepth + thickness / 2], 2);

  const rise = 5.33;
  block(hall, 'front hall sandstone band', [HALL_WIDTH + 0.14, 0.22, 0.31],
    [0, low + 0.05, halfDepth + 0.025], mats.accentMat);
  for (const side of [-1, 1]) {
    block(hall, 'long hall eave corbel', [0.46, 0.32, HALL_DEPTH + 0.35],
      [side * (halfWidth - 0.055), eave + 0.065, 0], mats.accentMat);
    block(hall, 'hall gable base band', [HALL_WIDTH + 0.48, 0.31, 0.44],
      [0, eave + 0.07, side * (halfDepth - 0.025)], mats.accentMat);
  }
  installPart(hall, pitchedRoof(mats, HALL_WIDTH + 0.80, HALL_DEPTH + 0.55, rise), [0, eave + 0.225, 0]);
  installPart(hall, crowsteps(mats, HALL_WIDTH + 0.56, rise + 0.13), [0, eave + 0.21, halfDepth + 0.32]);
  for (const z of [-2.79, 1.82]) {
    installPart(hall, eyebrowDormer(mats), [3.97, eave + 1.67, z], 1);
  }
  installPart(hall, eyebrowDormer(mats), [-3.97, eave + 1.67, 0.32], 3);
  for (const z of [-3.15, -1.15, 0.85, 2.85]) {
    installPart(hall, hammerbeamTruss(mats, HALL_WIDTH - 1.02, eave, rise), [0, 0, z]);
  }
  installPart(hall, councilFurniture(mats), [0, 0, 0]);
  return hall;
}

export function chapel(mats: CapeMaterials): ArchitectureModel {
  const shrine = model();
  const width = 4.92, depth = 6.08, wall = 6.85;
  const entrance = [{ x: 0, sill: 0, span: 1.42, spring: 2.2, rise: 0.72 }];
  installPart(shrine, wallWithOpenings(mats, width, wall, 0.52, entrance), [0, 0, depth / 2 - 0.26]);
  installPart(shrine, wallWithOpenings(mats, width, wall, 0.52, upperWindows([0], 1.45, 2.2)),
    [0, 0, -depth / 2 + 0.26], 2);
  for (const side of [-1, 1]) {
    installPart(shrine, wallWithOpenings(mats, depth - 1.04, wall, 0.52, upperWindows([-1.45, 1.45], 1.16, 2.55)
      .map(item => ({ ...item, sill: 1.70 }))), [side * (width / 2 - 0.26), 0, 0], side === -1 ? 3 : 1);
  }
  setRose(shrine, mats, 0.96, [0, 4.64, depth / 2 + 0.03]);

  // Open sides allow the approach to turn through the fore-porch without entering the chapel aisle.
  block(shrine, 'chapel porch canopy', [4.04, 0.25, 1.58], [0, 2.85, depth / 2 + 0.79], mats.darkStone);
  block(shrine, 'chapel porch eave', [4.23, 0.15, 1.77], [0, 3.05, depth / 2 + 0.82], mats.accentMat);
  for (const x of [-1.85, 1.85]) {
    block(shrine, 'chapel porch column', [0.24, 2.725, 0.25], [x, 1.3625, depth / 2 + 1.45], mats.accentMat);
  }
  block(shrine, 'chapel roof cornice', [width + 0.4, 0.25, depth + 0.36], [0, wall + 0.05, 0], mats.accentMat);
  installPart(shrine, pitchedRoof(mats, width + 0.58, depth + 0.4, 4.18, mats.greenSlate), [0, wall + 0.175, 0]);
  for (const z of [-1.15, 0.8]) installPart(shrine, FlyingButtress(mats), [-width / 2 + 0.07, 0, z], 2, 0.97);
  installPart(shrine, apse(mats), [-0.48, 0, -4.36]);
  installPart(shrine, bellTower(mats), [-1.87, 0, -1.42]);
  return shrine;
}

export function watchCrown(mats: CapeMaterials): ArchitectureModel {
  const watch = model();
  installPart(watch, rampart(mats, 11.8, 1.34), [0, 0, -1.54], 2);
  installPart(watch, spiredTower(mats, 1.17, 4.23, 0), [-4.72, 0, -1.48]);
  installPart(watch, watchBeacon(mats), [5.11, 0, -1.51]);
  for (const x of [-4.44, -1.92, 0.60, 3.12]) {
    block(watch, 'watch flag floor', [1.98, 0.028, 1.64], [x, 0.014, 0], mats.darkStone);
  }
  return watch;
}
