import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildCapeCastle } from '../src/architecture/cape/site';
import { createTour } from '../src/architecture/tour';
import { makeWalks, sectionAt, standingHeight } from '../src/architecture/cape/walks';
import { mainWalkCamera, walkCamera } from '../src/architecture/cape/walk-camera';
import type { CapeMaterials } from '../src/architecture/cape/stonework';
import type { CardinalDir, FloorTemplateDef } from '../src/templates';
import type { FloorPlacement } from '../src/tower';
import { DEFAULT_TRAVELER_CAPSULE, verifyPlacedTowerPhysics } from './physics-verifier';

const material = new THREE.MeshBasicMaterial();
const mats: CapeMaterials = {
  stoneMat: material, accentMat: material, windowMat: material, darkStone: material, timber: material,
  rockMat: material, shaleMat: material, lichenMat: material, slate: material, greenSlate: material,
};

it('assembles each functional area before checking the continuous visitor route', () => {
  const { stages } = buildCapeCastle(mats);
  expect(stages.map(stage => stage.id)).toEqual([
    'bridge', 'gate', 'service', 'climb', 'court', 'hall', 'residence', 'watch',
  ]);
  const templates: FloorTemplateDef[] = [];
  const placements: FloorPlacement[] = [];
  const cardinal = (dx: number, dz: number): CardinalDir =>
    Math.abs(dx) > Math.abs(dz) ? dx > 0 ? '+X' : '-X' : dz > 0 ? '+Z' : '-Z';

  for (const [index, { id, route, boxes, stairs }] of stages.entries()) {
    const anchor = route[0];
    const last = route[route.length - 1];
    const previous = route[route.length - 2];
    const local = (x: number, y: number, z: number): [number, number, number] =>
      [x - anchor.x, y - anchor.y, z - anchor.z];
    const nodes = route.map(({ x, y, z }, i) => ({
      key: !i ? 'entry' : i === route.length - 1 ? 'exit' : String(i),
      pos: { x: x - anchor.x, y: y - anchor.y, z: z - anchor.z },
    }));
    const entryDir = cardinal(route[1].x - anchor.x, route[1].z - anchor.z);
    const exitDir = cardinal(last.x - previous.x, last.z - previous.z);
    templates.push({
      id, nodes, entryDir, exitDir, rise: last.y - anchor.y,
      edges: nodes.slice(1).map(({ key }, i) => ({ from: nodes[i].key, to: key })),
      buildGeometry: () => ({
        boxes: boxes.map(box => ({ ...box,
          minX: box.minX - anchor.x, maxX: box.maxX - anchor.x,
          minY: box.minY - anchor.y, maxY: box.maxY - anchor.y,
          minZ: box.minZ - anchor.z, maxZ: box.maxZ - anchor.z,
        })),
        stairs: stairs.map(stair => ({ ...stair, from: local(...stair.from), to: local(...stair.to) })),
      }),
    });
    placements.push({
      floorIndex: index, templateIndex: index, anchorPos: anchor, exitPos: last, exitDir, quarterTurns: 0,
    });
  }
  const walkingHeight = { ...DEFAULT_TRAVELER_CAPSULE, headHeight: 1.59 };
  expect([...new Set(verifyPlacedTowerPhysics(templates, placements, walkingHeight).map(v => v.message))]).toEqual([]);
});

it('defines two separate wards and a roofed great hall actually crossed by the route', () => {
  const { stages, pieces } = buildCapeCastle(mats);
  const inspected = new Set(pieces.map(piece => piece.id));
  for (const id of ['gate', 'service', 'court', 'hall', 'chapel', 'residence', 'watch', 'archive'] as const) {
    expect(inspected.has(id)).toBe(true);
  }
  const lower = stages[1].route[0];
  const upper = stages[4].route[0];
  const watchRoute = stages[7].route;
  const end = watchRoute[watchRoute.length - 1];
  expect(upper.y - lower.y).toBeGreaterThanOrEqual(3);
  expect(end.y - upper.y).toBeGreaterThanOrEqual(3.5);
  const hall = stages[5];
  expect(hall.route.some(point => point.z < -12.5 && point.x < 2)).toBe(true);
  hall.group.updateMatrixWorld(true);
  const inside = hall.route.find(point => point.z < -12.5 && point.x < 2)!;
  const beam = new THREE.Raycaster(new THREE.Vector3(inside.x, inside.y + 0.7, inside.z),
    new THREE.Vector3(0, 1, 0), 0, 18);
  expect(beam.intersectObject(hall.group, true).some(hit => hit.object.name === 'roof slope' ||
    hit.object.name === 'hall cornice deck')).toBe(true);
});

it('joins the kitchen, archive and chancery to courts, hall and watch through real doors', () => {
  const { stages, serviceRoutes } = buildCapeCastle(mats);
  const boxes = stages.flatMap(stage => stage.boxes);
  for (const [id, route] of Object.entries(serviceRoutes)) {
    const nodes = route.map(([x, y, z], i) => ({
      key: !i ? 'entry' : i === route.length - 1 ? 'exit' : String(i), pos: { x, y, z },
    }));
    const edges = nodes.slice(1).map(({ key }, i) => ({ from: nodes[i].key, to: key }));
    const arrival = nodes[nodes.length - 1].pos;
    const entryDir = id === 'kitchen' ? '+Z' : '-X';
    const exitDir = id === 'archive' ? '+X' : '+Z';
    const origin = { x: 0, y: 0, z: 0 };
    const template: FloorTemplateDef = {
      id, nodes, edges, entryDir, exitDir, rise: arrival.y, buildGeometry: () => ({ boxes, stairs: [] }),
    };
    const placement: FloorPlacement = {
      floorIndex: 0, templateIndex: 0, anchorPos: origin, exitPos: arrival, exitDir, quarterTurns: 0,
    };
    expect([...new Set(verifyPlacedTowerPhysics([template], [placement], { ...DEFAULT_TRAVELER_CAPSULE, headHeight: 1.59 }).map(v => v.message))]).toEqual([]);
  }
});

it('keeps the camera on the walk and holds the final seaward gaze after playback ends', () => {
  const { stages } = buildCapeCastle(mats);
  const walk = createTour(stages.flatMap(stage => stage.route));
  let elapsed = 0;
  for (const stage of stages) {
    const local = createTour(stage.route);
    for (const offset of [0, local.duration / 2, local.duration]) {
      const { position } = walk.sample(elapsed + offset);
      const { eye, target } = walkCamera(walk, elapsed + offset, stage.id);
      expect(eye[0]).toBeCloseTo(position.x);
      expect(eye[1] - position.y).toBeCloseTo(1.53);
      expect(eye[2]).toBeCloseTo(position.z);
      expect(Math.hypot(target[0] - eye[0], target[2] - eye[2])).toBeCloseTo(3.8);
    }
    elapsed += local.duration;
  }
  const stop = walkCamera(walk, walk.duration, 'watch');
  expect(walkCamera(walk, walk.duration + 2, 'watch')).toEqual(stop);
  expect(stop.target[2]).toBeLessThan(stop.eye[2] - 3.1);
});

it('shares one clock between section seams and first-person playback and gives each side route its own endpoints', () => {
  const castle = buildCapeCastle(mats);
  const walks = makeWalks(castle);
  const { main } = walks;
  expect(sectionAt(main, -1)).toBe(0);
  expect(sectionAt(main, Number.NaN)).toBe(0);
  expect(sectionAt(main, Infinity)).toBe(main.sections.length - 1);
  expect(main.tour.duration).toBe(main.duration);
  for (const [i, s] of main.sections.entries()) {
    expect(sectionAt(main, s.start)).toBe(i);
    expect(main.tour.sample(s.start).position).toEqual(castle.stages[i].route[0]);
    const before = mainWalkCamera(main, s.start - 0.005);
    const after = mainWalkCamera(main, s.start + 0.005);
    expect(Math.abs((before.target[1] - before.eye[1]) - (after.target[1] - after.eye[1]))).toBeLessThan(0.035);
  }
  for (const id of ['kitchen', 'archive', 'chancery'] as const) {
    const branch = walks[id];
    const route = castle.serviceRoutes[id];
    const end = route[route.length - 1];
    expect(branch.duration).toBeGreaterThan(0);
    expect(branch.tour.sample(Infinity)).toMatchObject({
      finished: true, position: { x: end[0], y: end[1], z: end[2] },
    });
  }
});

it('plants the traveler on each visible step while keeping the walking camera on the smooth grade', () => {
  const { stages } = buildCapeCastle(mats);
  for (const stage of stages.filter(part => part.stairs.length)) {
    const treads = stage.boxes.filter(box => box.tag === 'cape stair tread');
    const [flight] = stage.stairs;
    const tour = createTour([flight.from, flight.to].map(([x, y, z]) => ({ x, y, z })));
    for (let i = 0; i < flight.steps; i += 1) {
      const { position } = tour.sample((i + 0.5) * tour.duration / flight.steps);
      expect(standingHeight(position, treads)).toBeCloseTo(treads[i].maxY);
      expect(standingHeight(position, treads)).toBeGreaterThan(position.y);
    }
  }
});
