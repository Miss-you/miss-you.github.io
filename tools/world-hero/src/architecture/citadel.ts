import type { StairSpec, TemplateMaterials } from '../templates';
import { transformBox } from '../tower';
import type { Vec3 } from '../types';
import {
  FlyingButtress, GroundedBase, LayeredFacade, MonumentArch, SpireCrown, ViaductBridge,
  masonry, model, stairStringer, type ArchitectureModel,
} from './primitives';

interface SetpieceStage extends ArchitectureModel {
  id: string;
  route: Vec3[];
  stairs: StairSpec[];
}

export interface Setpiece {
  stages: readonly SetpieceStage[];
}

type Point = [number, number, number];

function stage(id: string, route: Point[]): SetpieceStage {
  return { ...model(), id, route: route.map(([x, y, z]) => ({ x, y, z })), stairs: [] };
}

function place(target: ArchitectureModel, part: ArchitectureModel, [x, y, z]: Point,
  quarterTurns: 0 | 1 | 2 | 3 = 0): void {
  part.group.position.set(x, y, z);
  part.group.rotation.y = quarterTurns * Math.PI / 2;
  target.group.add(part.group);
  target.boxes.push(...part.boxes.map(box => transformBox(box, { x, y, z }, quarterTurns)));
}

function stairs(target: SetpieceStage, mats: TemplateMaterials, from: Point, to: Point,
  steps: number, width = 1.16): void {
  target.stairs.push({ from, to, steps, width });
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const alongX = dz === 0;
  const tread = Math.hypot(dx, dz) / steps;
  for (let i = 0; i < steps; i += 1) {
    const center = (i + 0.5) / steps;
    // Keep the overlapping stair seams off the same lateral planes.
    const stepWidth = width - (i % 2) * 0.003;
    masonry(target, mats, 'stair', [alongX ? tread + 0.004 : stepWidth, 0.42, alongX ? stepWidth : tread + 0.004],
      [from[0] + dx * center, from[1] + dy * (i + 1) / steps - 0.21, from[2] + dz * center],
      'stoneMat', true);
  }

  // Short convex segments keep collision bounds below the sloping tour.
  const point = (fraction: number): Point =>
    [from[0] + dx * fraction, from[1] + dy * fraction, from[2] + dz * fraction];
  for (let i = 0; i < steps; i += 3) {
    stairStringer(target, mats, point(i / steps), point(Math.min(i + 3, steps) / steps));
  }
}

export function buildCloudCitadel(mats: TemplateMaterials): Setpiece {
  const turn: Point = [7.05, 0, 1.5];
  const lowerStair: Point = [7.05, 0, 0.78];
  const upperStair: Point = [7.05, 2.4, -3.18];
  const lowerReturn: Point = [5.75, 2.4, -3.83];
  const upperReturn: Point = [3.12, 3.92, -3.83];
  const crownSocket: Point = [0.68, 3.92, -3.83];
  const base = stage('Base', [[0, 0, 5.6], [0, 0, 2.8], [0, 0, 1.5], turn]);
  const body = stage('Body', [turn, lowerStair, upperStair, [7.05, 2.4, -3.83],
    lowerReturn, upperReturn, crownSocket]);
  const crown = stage('Crown', [crownSocket, [0.68, 3.92, -2.49], [0.68, 3.92, -1.1]]);

  place(base, GroundedBase(mats, 6, 6), [0, -0.3, 0]);
  masonry(base, mats, 'base terrace', [6, 0.3, 6], [0, -0.15, 0], 'stoneMat', true);
  place(base, GroundedBase(mats, 2.02, 3, 5.5), [0, -0.3, 4.5]);
  masonry(base, mats, 'gate approach', [2.02, 0.3, 3], [0, -0.15, 4.5], 'stoneMat', true);
  place(base, MonumentArch(mats), [0, 0, 2.8]);
  place(base, ViaductBridge(mats, 2.55, 2, 1.82), [5.55, 0, 1.5]);

  for (const [x, z] of [[-2.73, 2.67], [2.72, 2.68], [-2.73, -2.62], [2.88, -2.65]]) {
    masonry(base, mats, 'terrace pilaster', [0.45, 2.9, 0.55], [x, -1.45, z]);
    masonry(base, mats, 'terrace pilaster cap', [0.49, 0.2, 0.6], [x, 0.1, z], 'accentMat');
  }
  masonry(base, mats, 'left terrace wall', [0.22, 0.62, 4.73], [-2.79, 0.31, 0]);
  masonry(base, mats, 'front terrace wall', [1.0, 0.52, 0.18], [2.1, 0.26, 2.85]);
  masonry(base, mats, 'front terrace wall', [1.0, 0.52, 0.18], [-2.1, 0.26, 2.85]);

  place(body, LayeredFacade(mats), [-0.55, 0, -0.8]);
  place(body, FlyingButtress(mats), [-1.92, 0, -0.75], 2);
  place(body, GroundedBase(mats, 1.0, 1.2, 6.3), [-3.5, 0, -0.75]);
  for (const z of [-2.11, -1.32]) {
    place(body, FlyingButtress(mats), [0.78, 0, z]);
  }

  stairs(body, mats, lowerStair, upperStair, 14);
  masonry(body, mats, 'stair landing', [1.43, 0.26, 1.3], [7.05, 2.27, -3.83], 'stoneMat', true);
  masonry(body, mats, 'landing pier', [1.08, 6.4, 1.0], [7.05, -1.06, -3.83]);
  masonry(body, mats, 'return landing', [0.6, 0.26, 1.16], [6.05, 2.27, -3.83], 'stoneMat', true);
  masonry(body, mats, 'return beam', [0.42, 0.31, 0.75], [6.55, 2.2, -3.83]);
  stairs(body, mats, lowerReturn, upperReturn, 10);
  masonry(body, mats, 'crown stair landing', [3.04, 0.26, 1.36], [1.6, 3.79, -3.83], 'stoneMat', true);
  masonry(body, mats, 'upper landing pier', [1.8, 8.83, 1.22], [2.18, -0.755, -3.83]);
  masonry(body, mats, 'stair halfway pier', [0.68, 4.26, 0.67], [7.05, -1.24, -1.27]);
  masonry(body, mats, 'return halfway pier', [0.55, 6.6, 0.7], [4.45, -0.48, -3.83]);

  masonry(crown, mats, 'lookout threshold', [1.2, 0.24, 0.66], [0.68, 3.8, -2.82], 'stoneMat', true);
  place(crown, SpireCrown(mats, 0.92), [-1.1, 3.92, -0.6]);
  for (const z of [-2.2, 0.62]) {
    masonry(crown, mats, 'lookout finial base', [0.37, 0.38, 0.37], [0.96, 4.11, z]);
    masonry(crown, mats, 'lookout finial cap', [0.24, 0.28, 0.24], [0.96, 4.44, z], 'accentMat');
  }
  return { stages: [base, body, crown] };
}
