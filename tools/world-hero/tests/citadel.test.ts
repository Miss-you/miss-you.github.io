import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { primitiveCatalog } from '../src/architecture/primitives';
import { buildCloudCitadel } from '../src/architecture/citadel';
import { buildWindwardFortress } from '../src/architecture/fortress';
import { createTour } from '../src/architecture/tour';
import type { CardinalDir, FloorTemplateDef } from '../src/templates';
import type { FloorPlacement } from '../src/tower';
import { verifyPlacedTowerPhysics } from './physics-verifier';

const material = new THREE.MeshBasicMaterial();
const materials = { stoneMat: material, accentMat: material, windowMat: material };

interface Face {
  mesh: string;
  points: THREE.Vector3[];
  normal: THREE.Vector3;
}

function meshFaces(mesh: THREE.Mesh): Face[] {
  const positions = mesh.geometry.getAttribute('position');
  const indices = mesh.geometry.index;
  const faces: Face[] = [];
  for (let i = 0; i < (indices?.count ?? positions.count); i += 3) {
    const points = [i, i + 1, i + 2].map(index => new THREE.Vector3()
      .fromBufferAttribute(positions, indices ? indices.getX(index) : index)
      .applyMatrix4(mesh.matrixWorld));
    const normal = THREE.Triangle.getNormal(points[0], points[1], points[2], new THREE.Vector3());
    faces.push({ mesh: mesh.name, points, normal });
  }
  return faces;
}

function overlapsOnSameSurface(a: Face, b: Face): boolean {
  const epsilon = 1e-5;
  if (a.normal.dot(b.normal) < 1 - epsilon || b.points.some(point =>
    Math.abs(a.normal.dot(point) - a.normal.dot(a.points[0])) > epsilon)) return false;

  // For coplanar triangles, test both sets of in-plane edge normals.
  for (const { points } of [a, b]) {
    for (let i = 0; i < 3; i += 1) {
      const axis = points[(i + 1) % 3].clone().sub(points[i]).cross(a.normal).normalize();
      const projectedA = a.points.map(point => axis.dot(point));
      const projectedB = b.points.map(point => axis.dot(point));
      if (Math.min(Math.max(...projectedA), Math.max(...projectedB)) -
          Math.max(Math.min(...projectedA), Math.min(...projectedB)) < epsilon) return false;
    }
  }
  return true;
}

describe('architectural primitives', () => {
  it('builds six bounded studies with real, finite per-piece mesh bounds', () => {
    expect(Object.keys(primitiveCatalog)).toEqual([
      'GroundedBase', 'MonumentArch', 'FlyingButtress', 'ViaductBridge', 'LayeredFacade', 'SpireCrown',
    ]);
    for (const build of Object.values(primitiveCatalog)) {
      const study = build(materials);
      expect(study.group.children).toHaveLength(study.boxes.length);
      const bounds = new THREE.Box3().setFromObject(study.group, true);
      expect(bounds.isEmpty()).toBe(false);
      expect(bounds.min.y).toBeCloseTo(Math.min(...study.boxes.map(box => box.minY)), 5);
      expect(bounds.max.y).toBeCloseTo(Math.max(...study.boxes.map(box => box.maxY)), 5);
      const boxes = study.boxes.map(box => [box.minX, box.maxX, box.minY, box.maxY, box.minZ, box.maxZ].join(','));
      expect(new Set(boxes).size).toBe(boxes.length);
    }
  });

  it('avoids overlapping coplanar faces between separate meshes in each study', () => {
    for (const [name, build] of Object.entries(primitiveCatalog)) {
      const { group } = build(materials);
      group.updateMatrixWorld(true);
      const meshes = group.children.filter((object): object is THREE.Mesh => object instanceof THREE.Mesh);
      const faces = meshes.map(meshFaces);
      for (let i = 0; i < faces.length; i += 1) {
        for (const other of faces.slice(i + 1)) {
          for (const first of faces[i]) {
            for (const second of other) {
              expect(overlapsOnSameSurface(first, second), name + ' / ' + first.mesh + ' / ' + second.mesh).toBe(false);
            }
          }
        }
      }
    }
  });

  it('keeps the gate clear, anchors the base and uses open bays under a walkable deck', () => {
    const gate = primitiveCatalog.MonumentArch(materials);
    const base = new THREE.Box3().setFromObject(primitiveCatalog.GroundedBase(materials).group);
    const keep = new THREE.Box3().setFromObject(primitiveCatalog.LayeredFacade(materials).group);
    const bridge = primitiveCatalog.ViaductBridge(materials);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 2.25, 4), new THREE.Vector3(0, 0, -1));
    gate.group.updateMatrixWorld(true);
    expect(ray.intersectObject(gate.group, true)).toHaveLength(0);
    ray.ray.origin.y = 3.25;
    expect(ray.intersectObject(gate.group, true).length).toBeGreaterThan(0);
    expect(base.max.y - base.min.y).toBeGreaterThanOrEqual(5);
    expect(base.max.y - base.min.y).toBeLessThanOrEqual(8);
    expect(keep.max.y - keep.min.y).toBeGreaterThanOrEqual(3.6);
    expect(bridge.boxes.some(box => box.walkable && box.maxX - box.minX >= 2)).toBe(true);
    bridge.group.updateMatrixWorld(true);
    ray.ray.origin.set(-0.8, -1, 4);
    expect(ray.intersectObject(bridge.group, true)).toHaveLength(0);
  });
});

it.each([
  ['cloud citadel', buildCloudCitadel, ['Base', 'Body', 'Crown']],
  ['windward fortress', buildWindwardFortress, ['approach', 'gate', 'cliff', 'court', 'keep', 'watch']],
] as const)('verifies the %s route and geometry against R1–R5', (_, build, ids) => {
  const { stages } = build(materials);
  const templates: FloorTemplateDef[] = [];
  const placements: FloorPlacement[] = [];
  const cardinal = (dx: number, dz: number): CardinalDir =>
    Math.abs(dx) > Math.abs(dz) ? dx > 0 ? '+X' : '-X' : dz > 0 ? '+Z' : '-Z';

  expect(stages.map(stage => stage.id)).toEqual(ids);
  for (const [index, stage] of stages.entries()) {
    const route = stage.route;
    const anchor = route[0];
    const end = route[route.length - 1];
    const local = (x: number, y: number, z: number): [number, number, number] =>
      [x - anchor.x, y - anchor.y, z - anchor.z];
    const nodes = route.map(({ x, y, z }, i) => ({
      key: i === 0 ? 'entry' : i === route.length - 1 ? 'exit' : String(i),
      pos: { x: x - anchor.x, y: y - anchor.y, z: z - anchor.z },
    }));
    const entryDir = cardinal(route[1].x - anchor.x, route[1].z - anchor.z);
    const previous = route[route.length - 2];
    const exitDir = cardinal(end.x - previous.x, end.z - previous.z);
    templates.push({
      id: stage.id, rise: end.y - anchor.y, entryDir, exitDir, nodes,
      edges: nodes.slice(1).map(({ key }, i) => ({ from: nodes[i].key, to: key })),
      buildGeometry: () => ({
        boxes: stage.boxes.map(box => ({
          ...box, minX: box.minX - anchor.x, maxX: box.maxX - anchor.x,
          minY: box.minY - anchor.y, maxY: box.maxY - anchor.y,
          minZ: box.minZ - anchor.z, maxZ: box.maxZ - anchor.z,
        })),
        stairs: stage.stairs.map(stair => ({ ...stair, from: local(...stair.from), to: local(...stair.to) })),
      }),
    });
    placements.push({
      floorIndex: index, templateIndex: index, anchorPos: anchor, exitPos: end, exitDir, quarterTurns: 0,
    });
  }
  expect(verifyPlacedTowerPhysics(templates, placements)).toEqual([]);
});

it('supports exterior stair runs and limits the crown landing cantilever', () => {
  const { stages } = buildCloudCitadel(materials);
  const { boxes, stairs } = stages[1];
  const stringers = boxes.filter(box => box.tag === 'stair stringer');
  const landings = [...stages[0].boxes, ...boxes].filter(box => box.walkable && box.tag !== 'stair');
  expect(stairs).toHaveLength(2);
  for (const { from, to } of stairs) {
    const alongX = from[2] === to[2];
    const start = alongX ? from[0] : from[2];
    const end = alongX ? to[0] : to[2];
    const beams = stringers.filter(box => alongX
      ? box.minZ < from[2] && box.maxZ > from[2]
      : box.minX < from[0] && box.maxX > from[0]);
    const spans = beams.map(box => alongX ? [box.minX, box.maxX] : [box.minZ, box.maxZ])
      .sort((a, b) => a[0] - b[0]);
    expect(spans.length).toBeGreaterThan(0);
    expect(spans[0][0]).toBeCloseTo(Math.min(start, end), 5);
    expect(spans[spans.length - 1][1]).toBeCloseTo(Math.max(start, end), 5);
    for (let i = 1; i < spans.length; i += 1) expect(spans[i][0]).toBeCloseTo(spans[i - 1][1], 5);
    for (const [x, y, z] of [from, to]) {
      const beam = beams.find(box => alongX
        ? Math.min(Math.abs(box.minX - x), Math.abs(box.maxX - x)) < 1e-5
        : Math.min(Math.abs(box.minZ - z), Math.abs(box.maxZ - z)) < 1e-5)!;
      expect(landings.some(box => Math.abs(box.maxY - y) < 1e-5 &&
        box.minX <= x + 1e-5 && box.maxX >= x - 1e-5 &&
        box.minZ <= z + 1e-5 && box.maxZ >= z - 1e-5 &&
        Math.min(box.maxY, beam.maxY) - Math.max(box.minY, beam.minY) > 0.01)).toBe(true);
    }
  }
  const landing = boxes.find(box => box.tag === 'crown stair landing')!;
  const bearing = boxes.find(box => box.tag === 'upper landing pier')!;
  expect(bearing.maxY).toBeCloseTo(landing.minY, 5);
  expect(Math.max(bearing.minX - landing.minX, landing.maxX - bearing.maxX)).toBeLessThanOrEqual(1.25);
});

it('ties each viaduct pier through the arch springline to the deck', () => {
  const { boxes } = primitiveCatalog.ViaductBridge(materials);
  const deck = boxes.find(box => box.walkable)!;
  const piers = boxes.filter(box => box.tag === 'bridge pier');
  expect(piers).toHaveLength(3);
  for (const pier of piers) {
    expect(boxes.some(box =>
      Math.abs(box.minY - pier.maxY) < 1e-5 &&
      Math.abs(box.maxY - deck.minY) < 1e-5 &&
      Math.min(box.maxX, pier.maxX) - Math.max(box.minX, pier.minX) >= 0.35 &&
      Math.min(box.maxZ, pier.maxZ) - Math.max(box.minZ, pier.minZ) >= 0.8
    )).toBe(true);
  }
});

it('leaves an open bridge exit to the exterior stair at foot level', () => {
  const { stages } = buildCloudCitadel(materials);
  const [foot, stair] = stages[1].route;
  const direction = new THREE.Vector3(stair.x - foot.x, 0, stair.z - foot.z);
  const ray = new THREE.Raycaster(new THREE.Vector3(foot.x, foot.y + 0.1, foot.z),
    direction.clone().normalize(), 0, direction.length());
  stages[0].group.updateMatrixWorld(true);
  expect(ray.intersectObject(stages[0].group, true)).toHaveLength(0);
});

it('traverses the exact waypoints at a steady speed and holds at the overlook', () => {
  const tour = createTour([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }, { x: 3, y: 0, z: 4 }]);
  expect(tour.sample(tour.duration * (4 / 7)).position.z).toBeCloseTo(4, 9);
  expect(tour.sample(tour.duration * 2)).toMatchObject({
    finished: true, progress: 1, position: { x: 3, y: 0, z: 4 },
  });
});
