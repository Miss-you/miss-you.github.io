import type { Setpiece } from './citadel';
import {
  FlyingButtress, GroundedBase, LayeredFacade, MonumentArch, SpireCrown, ViaductBridge,
  masonry, model, stairStringer,
} from './primitives';
import {
  arcadedGallery, bastion, cliffTerrace, coveredPassage, installPart, rampart, type FortressMaterials, type Point,
} from './fortress-parts';

type Stage = Setpiece['stages'][number];

function stage(id: string, points: Point[]): Stage {
  return { ...model(), id, route: points.map(([x, y, z]) => ({ x, y, z })), stairs: [] };
}

function flight(part: Stage, mats: FortressMaterials, from: Point, to: Point, steps: number): void {
  const width = 1.52;
  part.stairs.push({ from, to, steps, width });
  const xyz = (i: number): Point => [
    from[0], from[1] + (to[1] - from[1]) * i / steps, from[2] + (to[2] - from[2]) * i / steps,
  ];
  const tread = (from[2] - to[2]) / steps;
  for (let i = 0; i < steps; i += 1) {
    const [x, , z] = xyz(i + 0.5);
    masonry(part, mats, 'stair', [width - (i % 2) * 0.004, 0.42, tread + 0.004],
      [x, xyz(i + 1)[1] - 0.21, z], 'stoneMat', true);
  }
  for (let i = 0; i < steps; i += 3) stairStringer(part, mats, xyz(i), xyz(Math.min(i + 3, steps)));
}

export function buildWindwardFortress(mats: FortressMaterials): Setpiece {
  const threshold: Point = [0, 0, 9.72];
  const gateExit: Point = [3.6, 0, 5.5];
  const lowerFoot: Point = [7.8, 0, 4.7];
  const lowerTop: Point = [7.8, 2.6, -0.2];
  const courtEntry: Point = [7.28, 2.6, -1.05];
  const courtExit: Point = [-3.9, 2.6, -4.8];
  const upperFoot: Point = [-3.9, 2.6, -6.3];
  const upperTop: Point = [-3.9, 5.1, -10.6];
  const watchEntry: Point = [1.9, 5.1, -11.45];
  const approach = stage('approach', [[0, 0, 22], [0, 0, 19], [0, 0, 14.5], threshold]);
  const gate = stage('gate', [threshold, [0, 0, 7.65], [0, 0, 5.5], gateExit]);
  const cliff = stage('cliff', [gateExit, [7.8, 0, 5.5], lowerFoot, lowerTop, [7.8, 2.6, -1.05], courtEntry]);
  const court = stage('court', [courtEntry, [2.275, 2.6, -1.05], [2.275, 2.6, 3.04],
    [-2.025, 2.6, 3.04], [-2.025, 2.6, -4.8], courtExit]);
  const keep = stage('keep', [courtExit, upperFoot, upperTop, [-3.9, 5.1, -11.45], watchEntry]);
  const watch = stage('watch', [watchEntry, [1.9, 5.1, -8.9], [1.9, 5.1, -7.8], [5.4, 5.1, -7.8]]);

  installPart(approach, ViaductBridge(mats, 3, 3), [0, 0, 14.5], 1);
  installPart(approach, cliffTerrace(mats, 4.8, 4.25, 9.1), [0, 0, 21.125]);
  masonry(approach, mats, 'bridge threshold', [1.72, 0.28, 0.28], [0, -0.14, 9.86], 'stoneMat', true);
  for (const z of [10, 13, 16, 19]) {
    masonry(approach, mats, 'viaduct bedrock footing', [1.18, 3.48, 0.54], [0, -7.56, z]);
  }

  installPart(gate, cliffTerrace(mats, 12.6, 6.12, 8.7), [0, 0, 6.66]);
  installPart(gate, MonumentArch(mats), [0, 0, 7.65]);
  masonry(gate, mats, 'gatehouse linteled roof', [3.25, 0.25, 1.78], [0, 4.0, 7.65]);
  for (const side of [-1, 1]) {
    installPart(gate, rampart(mats, 3.72, 3.58), [side * 3.52, 0, 7.65]);
    installPart(gate, bastion(mats, 1.03, side === -1 ? 5.25 : 4.65), [side * 1.89, 0, 7.92]);
    installPart(gate, bastion(mats, 0.73, 3.9), [side * 5.44, 0, 7.65]);
  }

  installPart(cliff, cliffTerrace(mats, 2.26, 1.65, 8.15), [7.43, 0, 5.525]);
  flight(cliff, mats, lowerFoot, lowerTop, 15);
  installPart(cliff, GroundedBase(mats, 0.86, 0.69, 8.3), [7.8, 0.98, 2.28]);
  installPart(cliff, cliffTerrace(mats, 1.59, 1.62, 9.68), [7.815, 2.6, -1.01]);
  for (let i = 0; i < 8; i += 1) {
    masonry(cliff, mats, 'cliff stair rail', [0.16, 0.5, 0.6], [8.57, 0.31 + i * 0.325, 4.38 - i * 0.61]);
  }

  installPart(court, cliffTerrace(mats, 14.24, 9.8, 10.9), [-0.1, 2.6, -1.4]);
  installPart(court, arcadedGallery(mats, 4), [-0.95, 2.6, 2.38]);
  installPart(court, rampart(mats, 7.8, 3.65), [-6.66, 2.6, -1.15], 1);
  installPart(court, rampart(mats, 4.19, 1.45), [4.92, 2.6, 3.05]);
  for (const [x, z, radius, height] of [[-6.1, -5.37, 0.92, 4.35], [-6.15, 2.46, 0.88, 5.1],
    [6.25, 2.65, 0.68, 2.9], [6.24, -5.38, 0.68, 2.8]]) {
    installPart(court, bastion(mats, radius, height), [x, 2.6, z]);
  }
  installPart(court, FlyingButtress(mats), [-4.94, 2.6, 0.59], 2, 0.89);
  installPart(court, FlyingButtress(mats), [-4.94, 2.6, -2.28], 2, 0.89);
  installPart(court, LayeredFacade(mats), [-4.64, 2.6, -0.6], 1, 0.88);
  for (const z of [-3.3, 1.32]) {
    masonry(court, mats, 'courtyard border', [7.2, 0.02, 0.05], [-0.66, 2.61, z], 'accentMat');
  }
  for (const x of [-4.24, 2.92]) {
    masonry(court, mats, 'courtyard border', [0.05, 0.02, 4.6], [x, 2.61, -0.99], 'accentMat');
  }
  masonry(court, mats, 'court dais', [3.05, 0.25, 1.62], [-0.24, 2.725, 0.05], 'accentMat');
  masonry(court, mats, 'court centerpiece', [0.72, 0.8, 0.72], [-0.24, 3.25, 0.05]);

  flight(keep, mats, upperFoot, upperTop, 14);
  installPart(keep, GroundedBase(mats, 0.93, 0.81, 10), [-3.9, 3.44, -8.75]);
  installPart(keep, cliffTerrace(mats, 10.2, 2.58, 13.75), [-0.55, 5.1, -11.89]);
  installPart(keep, GroundedBase(mats, 3.48, 4.3, 12), [-1.37, 2.6, -8.45]);
  installPart(keep, LayeredFacade(mats), [-1.37, 2.6, -8.42]);
  installPart(keep, SpireCrown(mats, 1.03), [-1.52, 6.52, -8.42]);
  installPart(keep, GroundedBase(mats, 1.95, 2.15, 12), [-6.27, 2.6, -8.85]);
  installPart(keep, bastion(mats, 0.98, 6.05), [-6.27, 2.6, -8.85]);
  installPart(keep, FlyingButtress(mats), [-5.82, 2.6, -8.85], 2, 0.8);
  installPart(keep, rampart(mats, 8.4, 1.05), [-0.6, 5.1, -12.76]);

  installPart(watch, cliffTerrace(mats, 5.74, 3.75, 14), [3.36, 5.1, -8.725]);
  installPart(watch, coveredPassage(mats, 2.46, 0.96), [1.9, 5.1, -10.04]);
  installPart(watch, MonumentArch(mats), [2.02, 5.1, -8.92]);
  installPart(watch, rampart(mats, 4.21, 0.76), [3.88, 5.1, -7.06]);
  installPart(watch, bastion(mats, 0.73, 3.55), [5.41, 5.1, -9.78]);
  masonry(watch, mats, 'overlook parapet', [0.24, 0.61, 1.21], [6.06, 5.405, -7.75]);
  return { stages: [approach, gate, cliff, court, keep, watch] };
}
