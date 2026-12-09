import type { Group } from 'three';
import type { Setpiece } from '../citadel';
import { installPart, rampart, type Point } from '../fortress-parts';
import {
  FlyingButtress, GroundedBase, ViaductBridge, model, stairStringer, type ArchitectureModel,
} from '../primitives';
import { chapel, greatHall, HALL_DEPTH, HALL_EAST_DOOR_Z, HALL_WIDTH, watchCrown } from './ceremonial';
import { courtFittings } from './court-fittings';
import { eastBastion } from './east-bastion';
import { archiveKeep, chancery } from './archive';
import { block, terrace, wallWithOpenings, type CapeMaterials } from './stonework';
import { gatehouse, residence, serviceWing, spiredTower } from './wards';
import { capeFoundation } from './terrain';
import { flightParapet } from './flight-parapet';
import { lowerStable, outerLodgings } from './lodgings';

export type CapeChapter = 'bridge' | 'gate' | 'service' | 'climb' | 'court' | 'hall' | 'residence' | 'watch';
type Stage = Setpiece['stages'][number] & { id: CapeChapter };
export type CapePieceId = 'gate' | 'service' | 'court' | 'hall' | 'chapel' | 'residence' | 'watch' | 'archive';

export interface CapePiece {
  id: CapePieceId;
  group: Group;
}

export interface CapeCastle extends Setpiece {
  stages: Stage[];
  pieces: CapePiece[];
  landform: Group;
  serviceRoutes: { kitchen: Point[]; archive: Point[]; chancery: Point[] };
  serviceViews: Record<keyof CapeCastle['serviceRoutes'], Point>;
}

function stage(id: CapeChapter, route: Point[]): Stage {
  return { ...model(), id, route: route.map(([x, y, z]) => ({ x, y, z })), stairs: [] };
}

function flight(stage: Stage, mats: CapeMaterials, from: Point, to: Point, steps: number, width: number, outer: -1 | 1): void {
  stage.stairs.push({ from, to, steps, width });
  const tread = Math.hypot(to[0] - from[0], to[2] - from[2]) / steps;
  const alongX = from[2] === to[2];
  const point = (i: number): Point => [
    from[0] + (to[0] - from[0]) * i / steps,
    from[1] + (to[1] - from[1]) * i / steps,
    from[2] + (to[2] - from[2]) * i / steps,
  ];
  for (let i = 0; i < steps; i += 1) {
    const [x, , z] = point(i + 0.5);
    const breadth = width - (i % 2) * 0.003;
    block(stage, 'cape stair tread', [alongX ? tread + 0.004 : breadth, 0.42, alongX ? breadth : tread + 0.004],
      [x, point(i + 1)[1] - 0.21, z], mats.stoneMat, true);
  }
  for (let i = 0; i < steps; i += 2) stairStringer(stage, mats, point(i), point(Math.min(steps, i + 2)));
  for (const f of [0.2, 0.52, 0.83]) {
    const [x, y, z] = point(steps * f);
    const top = y - 0.39;
    block(stage, 'stair bearing pier', [0.66, top + 4.0, 0.61],
      [x, (top - 4.0) / 2, z], mats.darkStone);
  }
  installPart(stage, flightParapet(mats, from, to, steps, width, outer), [0, 0, 0]);
}

export function buildCapeCastle(mats: CapeMaterials): CapeCastle {
  const gateX = 2.7;
  const hallAnchor: Point = [0.6, 3.2, -13.05];
  const [hallX, upperY, hallZ] = hallAnchor;
  const footingMats = { ...mats, stoneMat: mats.darkStone };
  const hallCrossingZ = hallZ + HALL_EAST_DOOR_Z;
  const gateMouth: Point = [gateX, 0, 15.75];
  const serviceEnter: Point = [-4.90, 0, 8.6];
  const serviceExit: Point = [-11.65, 0, 6.21];
  const stairFoot: Point = [-11.65, 0, 4.0];
  const stairTop: Point = [-11.65, 3.2, -0.85];
  const courtEnter: Point = [-10.58, 3.2, -0.95];
  const hallEnter: Point = [hallX, upperY, hallZ + HALL_DEPTH / 2 + 0.05];
  const hallExit: Point = [hallX + HALL_WIDTH / 2 + 0.9, upperY, hallCrossingZ];
  const watchFoot: Point = [13.59, 3.2, -19.1];
  const watchTop: Point = [13.59, 6.8, -25.42];

  const bridge = stage('bridge', [[gateX, 0, 31.8], [gateX, 0, 28.55], [gateX, 0, 22.15], gateMouth]);
  const gate = stage('gate', [gateMouth, [gateX, 0, 11.35], [gateX, 0, 8.6], serviceEnter]);
  const service = stage('service', [serviceEnter, [-6.31, 0, 8.6], [-6.31, 0, 6.21], serviceExit]);
  const climb = stage('climb', [serviceExit, stairFoot, stairTop, [-11.65, 3.2, -0.95], courtEnter]);
  const court = stage('court', [courtEnter, [-7.47, 3.2, -0.95], [-5.22, 3.2, -0.95],
    [-5.22, 3.2, 1.05], [-2.48, 3.2, 1.05], [-2.48, 3.2, -4.3], [hallX, 3.2, -4.3], hallEnter]);
  const hall = stage('hall', [hallEnter, [hallX, upperY, -10.3], [hallX, upperY, hallCrossingZ], hallExit]);
  const residenceStage = stage('residence', [hallExit, [8.80, upperY, hallCrossingZ], [8.80, 3.2, -6.4],
    [13.59, 3.2, -6.4], watchFoot]);
  const watch = stage('watch', [watchFoot, watchTop, [13.59, 6.8, -26.65], [4.55, 6.8, -26.65], [4.25, 6.8, -27.65]]);
  const pieces: CapePiece[] = [];
  const register = (ward: Stage, id: CapePieceId, structure: ArchitectureModel, position: Point) => {
    structure.group.name = id;
    installPart(ward, structure, position);
    pieces.push({ id, group: structure.group });
  };

  installPart(bridge, ViaductBridge(mats, 8 / 3, 3), [gateX, 0, 22.15], 1, 1.5);
  installPart(bridge, terrace(mats, 11.4, 6.0, 1.55), [2.98, 0, 31.55]);
  block(bridge, 'shore bridge joint', [2.3, 0.42, 0.4], [gateX, -0.21, 28.35], mats.stoneMat, true);
  block(bridge, 'gate bridge joint', [2.3, 0.42, 0.4], [gateX, -0.21, 15.95], mats.stoneMat, true);
  for (const z of [16.15, 20.15, 24.15, 28.15]) {
    block(bridge, 'bridge footing', [1.71, 3.5, 0.74], [gateX, -10.45, z], mats.darkStone);
  }

  installPart(gate, terrace(mats, 25.45, 11.75, 4.05), [-0.225, 0, 9.875]);
  register(gate, 'gate', gatehouse(mats), [gateX, 0, 11.35]);
  installPart(gate, lowerStable(mats), [8.7, 0, 7.11]);
  installPart(gate, rampart(mats, 10.5, 3.6), [-6.84, 0, 15.19]);
  installPart(gate, rampart(mats, 4.42, 3.2), [9.34, 0, 12.71]);
  installPart(gate, rampart(mats, 5.5, 2.8), [11.83, 0, 9.96], 1);
  installPart(gate, spiredTower(mats, 0.80, 5.12, 1.75, mats.greenSlate), [-12.01, 0, 14.88]);
  installPart(gate, spiredTower(mats, 0.89, 4.66, 0), [11.72, 0, 12.72]);
  for (const offset of [-0.88, 0.88]) {
    block(gate, 'causeway paving border', [0.055, 0.02, 6.95], [gateX + offset, 0.01, 12.28], mats.darkStone);
  }

  register(service, 'service', serviceWing(mats), [-8.81, 0, 9.68]);
  installPart(service, rampart(mats, 5.35, 2.97), [-11.72, 0, 9.77], 1);

  flight(climb, mats, stairFoot, stairTop, 17, 1.58, -1);
  installPart(climb, terrace(mats, 2.21, 1.23, 7.18), [-11.405, 3.2, -1.465]);
  block(climb, 'cliff walkway curb', [0.18, 0.39, 1.11], [-12.42, 3.395, -1.48], mats.darkStone);

  register(court, 'chapel', chapel(mats), [-7.49, 3.2, -4.40]);
  const upperWard = courtFittings(mats);
  installPart(upperWard, terrace(mats, 17.2, 12.35, 7.28), [-1.75, 0, -0.445]);
  installPart(upperWard, rampart(mats, 13.86, 1.83), [-2.22, 0, 5.30]);
  installPart(upperWard, spiredTower(mats, 0.76, 4.24, 1.39), [5.70, 0, 4.83]);
  installPart(upperWard, rampart(mats, 4.0, 1.78), [-10.06, 0, 3.33], 1);
  register(court, 'court', upperWard, [0.05, 3.2, -1.73]);
  for (const x of [-1.55, 2.83]) {
    block(court, 'court procession seams', [0.085, 0.025, 4.68], [x, 3.2125, -5.65], mats.darkStone);
  }

  installPart(hall, terrace(mats, 14.2, 9.70, 7.29), [-0.2, 3.2, -13.2]);
  register(hall, 'hall', greatHall(mats), hallAnchor);
  for (const z of [-11.06, -12.97]) {
    installPart(hall, FlyingButtress(mats), [-4.99, 3.2, z], 2, 1.17);
  }
  const offices = model();
  installPart(offices, archiveKeep(mats), [-5.22, 0, 2.68]);
  installPart(offices, chancery(mats), [3.85, 0, -3.5]);
  const linkZ = 3.23;
  for (const offset of [-1.04, 1.04]) {
    block(offices, 'archive link bearing wall', [1.52, 3.5, 0.21], [-2.08, 1.75, linkZ + offset], mats.stoneMat);
  }
  block(offices, 'archive link lead roof', [1.62, 0.23, 2.47], [-2.08, 3.61, linkZ], mats.slate);
  block(offices, 'archive link stone threshold', [1.68, 0.30, 2.1], [-2.08, -0.15, linkZ], mats.stoneMat, true);
  block(offices, 'office foundation toe', [5.78, 4.60, 6.85], [-5.22, -2.34, 2.68], mats.darkStone);
  block(offices, 'archive walking floor', [4.8, 0.16, 5.8], [-5.22, -0.08, 2.68], mats.stoneMat, true);
  installPart(offices, terrace(mats, 1.93, 9.43, 3.49), [-8.30, 0, 11.81]);
  installPart(offices, terrace(mats, 4.8, 2.19, 3.49), [-6.83, 0, 6.46]);
  installPart(offices, rampart(mats, 9.41, 0.84), [-9.21, 0, 11.83], 1);
  installPart(offices, rampart(mats, 2.12, 0.87), [-9.15, 0, 6.28], 1);
  for (const z of [8.41, 11.24, 14.05]) {
    block(offices, 'archive access stair buttress', [0.54, 3.95, 0.45], [-9.13, -1.98, z], mats.darkStone);
  }
  block(offices, 'chancery foundation toe', [10.37, 3.80, 4.94], [3.85, -1.9, -3.5], mats.darkStone);
  // The bent upper gallery joins the archive door to the west end of the chancery.
  const dogleg = model();
  block(dogleg, 'archive gallery foundation', [1.89, 5.24, 2.87], [-4.57, 0.70, -1.48], mats.darkStone);
  block(dogleg, 'archive gallery deck', [1.93, 0.28, 2.46], [-4.57, 3.44, -1.43], mats.stoneMat, true);
  block(dogleg, 'turn in the clerk gallery', [2.61, 0.28, 1.47], [-2.44, 3.44, -2.63], mats.stoneMat, true);
  const arch = [{ x: 0, sill: 0, span: 1.48, spring: 2.20, rise: 0.69 }];
  installPart(dogleg, wallWithOpenings(mats, 2.75, 3.45, 0.48, arch), [-2.48, 0, -2.64]);
  for (const side of [-1, 1]) {
    block(dogleg, 'gallery timber post', [0.16, 2.44, 0.2], [-4.57 + side * 0.8, 4.8, -1.58], mats.timber);
  }
  block(dogleg, 'archive gallery lead roof', [1.95, 0.21, 2.75], [-4.57, 6.06, -1.43], mats.greenSlate);
  block(dogleg, 'chancery dogleg roof', [2.63, 0.21, 1.62], [-2.44, 6.06, -2.63], mats.greenSlate);
  installPart(offices, dogleg, [0, 0, 0]);
  register(hall, 'archive', offices, [-3.85, 3.2, -18.6]);

  installPart(residenceStage, terrace(mats, 7.7, 22.4, 7.25), [10.75, 3.2, -7.9]);
  const lodgings = residence(mats);
  installPart(lodgings, outerLodgings(mats), [7.53, 0, -1.17]);
  installPart(lodgings, eastBastion(mats), [7.5, 0, -8.54]);
  installPart(lodgings, GroundedBase(footingMats, 2.8, 2.7, 10.6), [10.23, -0.25, -8.62]);
  installPart(lodgings, GroundedBase(footingMats, 2.6, 2.7, 10.7), [8.60, -0.25, -11.14]);
  register(residenceStage, 'residence', lodgings, [10.10, 3.2, -5.58]);
  installPart(residenceStage, terrace(mats, 6.18, 15.6, 6.04), [17.62, 3.2, -6.32]);
  installPart(residenceStage, rampart(mats, 15.12, 1.44), [20.60, 3.2, -6.35], 1);
  installPart(residenceStage, rampart(mats, 5.92, 1.37), [17.61, 3.2, 1.15]);
  installPart(residenceStage, spiredTower(mats, 0.96, 5.3, 1.81, mats.greenSlate), [19.96, 3.2, 1.10]);
  installPart(residenceStage, GroundedBase(mats, 1.79, 1.75, 5.8), [19.96, 3.2, 1.10]);

  flight(watch, mats, watchFoot, watchTop, 19, 1.61, 1);
  const lookout = watchCrown(mats);
  installPart(lookout, terrace(mats, 16.28, 4.34, 5.92), [-0.15, 0, -0.19]);
  installPart(lookout, GroundedBase(footingMats, 2.4, 2.7, 12.1), [6.98, -0.2, -1.48]);
  installPart(lookout, rampart(mats, 5.72, 1.06), [-0.5, 0, 1.66]);
  register(watch, 'watch', lookout, [7.40, 6.8, -27.40]);
  block(watch, 'clerk passage pavement', [1.96, 0.27, 0.99], [3.20, 6.655, -24.952], mats.stoneMat, true);
  for (const side of [-1, 1]) {
    block(watch, 'clerk passage parapet', [0.16, 0.58, 0.8], [3.2 + side * 0.87, 7.08, -25.02], mats.stoneMat);
  }
  return {
    stages: [bridge, gate, service, climb, court, hall, residenceStage, watch],
    pieces,
    landform: capeFoundation(mats).group,
    serviceRoutes: {
      kitchen: [[-6.31, 0, 8.6], [-6.31, 0, 9.72], [-7.72, 0, 9.72], [-7.72, 0, 10.46]],
      archive: [[-11.65, 3.2, -0.95], [-12.12, 3.2, -1.24], [-12.12, 3.2, -11.37],
        [-8.92, 3.2, -11.37], [-8.92, 3.2, -15.37], [-3.82, 3.2, -15.37]],
      chancery: [[5.25, 6.8, -26.65], [3.2, 6.8, -26.65], [3.2, 6.78, -23.8],
        [3.2, 6.78, -21.23], [-8.42, 6.78, -21.23], [-8.42, 6.78, -17.96]],
    },
    serviceViews: {
      kitchen: [-10.18, 1.12, 8.86],
      archive: [hallX + 0.85, 4.42, hallZ - 2.68],
      chancery: [-8.79, 7.58, -14.08],
    },
  };
}
