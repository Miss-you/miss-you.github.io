import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildWindwardFortress } from '../src/architecture/fortress';
import { CAMERAS, shotAt } from '../src/architecture/fortress-camera';
import { createTour } from '../src/architecture/tour';

const stone = new THREE.MeshBasicMaterial();
const materials = { stoneMat: stone, accentMat: stone, windowMat: stone };

it('preserves an open human-scale gate and provides an approach on both sides of the ravine', () => {
  const [approach, gate] = buildWindwardFortress(materials).stages;
  gate.group.updateMatrixWorld(true);
  for (const x of [-0.74, 0, 0.74]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 1.15, 9.85),
      new THREE.Vector3(0, 0, -1), 0, 4.25);
    expect(ray.intersectObject(gate.group, true)).toHaveLength(0);
  }
  const foot = approach.route[0];
  expect(approach.boxes.some(box => box.tag === 'terrace floor' && box.walkable &&
    box.minZ < foot.z && box.maxZ > foot.z)).toBe(true);
  expect(approach.boxes.filter(box => box.tag === 'viaduct bedrock footing')).toHaveLength(4);
});

it('keys the keep and courtyard ramparts into the terrain tiers', () => {
  const { stages } = buildWindwardFortress(materials);
  const court = stages[3].boxes;
  const keep = stages[4].boxes;
  const courtFloor = court.find(box => box.tag === 'terrace floor')!;
  const keepFloor = keep.find(box => box.tag === 'terrace floor')!;
  const keepPlinth = keep.find(box => box.tag === 'plinth' && box.maxX - box.minX > 3)!;
  expect(keepPlinth.maxZ).toBeCloseTo(courtFloor.minZ, 5);
  expect(keepPlinth.minZ).toBeCloseTo(keepFloor.maxZ, 5);
  for (const wall of court.filter(box => box.tag === 'curtain wall')) {
    expect(wall.minX).toBeGreaterThan(courtFloor.minX);
    expect(wall.maxX).toBeLessThanOrEqual(courtFloor.maxX);
  }
  expect(court.some(box => box.tag === 'gallery roof')).toBe(true);
});

it('keeps the traveler in frame during every shot on desktop and phone', () => {
  const { stages } = buildWindwardFortress(materials);
  expect(CAMERAS).toHaveLength(stages.length);
  for (const [index, stage] of stages.entries()) {
    const tour = createTour(stage.route);
    for (const time of [0, 0.2, 0.5, 0.8, 1]) {
      const sample = tour.sample(time * tour.duration);
      const { eye, target, span } = shotAt(index, time, sample.position);
      for (const aspect of [1.6, 0.72]) {
        const height = span * Math.max(1, 0.8 / aspect);
        const cam = new THREE.OrthographicCamera(-height * aspect / 2, height * aspect / 2,
          height / 2, -height / 2, 0.12, 160);
        cam.position.set(eye.x, eye.y, eye.z);
        cam.lookAt(target.x, target.y, target.z);
        cam.updateMatrixWorld();
        const { x, y, z } = sample.position;
        const projected = new THREE.Vector3(x, y + 0.45, z).project(cam);
        expect(Math.max(Math.abs(projected.x), Math.abs(projected.y), Math.abs(projected.z)),
          stage.id + ' at ' + time + ' with aspect ' + aspect).toBeLessThan(1);
      }
    }
  }
});

it('tours through an arcaded passage and a covered upper gatehouse', () => {
  const { stages } = buildWindwardFortress(materials);
  const court = stages[3];
  const watch = stages[5];
  const eastExit = court.route.find(point => Math.abs(point.x - 2.275) < 1e-6 && point.z > 2.8);
  expect(eastExit).toBeDefined();
  watch.group.updateMatrixWorld(true);
  const beam = new THREE.Raycaster(new THREE.Vector3(1.9, 5.5, -10.0), new THREE.Vector3(0, 1, 0), 0, 3);
  expect(beam.intersectObject(watch.group, true).some(hit => hit.object.name === 'upper gatehouse ceiling')).toBe(true);
});
