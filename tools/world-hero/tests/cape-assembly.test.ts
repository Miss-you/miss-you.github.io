import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { eastBastion } from '../src/architecture/cape/east-bastion';
import { stageCamera } from '../src/architecture/cape/stage-camera';
import { createTour } from '../src/architecture/tour';
import { buildCapeCastle } from '../src/architecture/cape/site';
import type { CapeMaterials } from '../src/architecture/cape/stonework';
import { boxesOverlap3D } from '../src/tower';

const SEA_LEVEL = -11.8;

function makeMaterials(): CapeMaterials {
  const mat = () => new THREE.MeshBasicMaterial();
  return {
    stoneMat: mat(),
    accentMat: mat(),
    windowMat: mat(),
    rockMat: mat(),
    shaleMat: mat(),
    lichenMat: mat(),
    darkStone: mat(),
    timber: mat(),
    slate: mat(),
    greenSlate: mat(),
  };
}

function hitSlabAtZero(root: THREE.Object3D, x: number, z: number): boolean {
  const ray = new THREE.Raycaster(
    new THREE.Vector3(x, 0.26, z),
    new THREE.Vector3(0, -1, 0),
    0,
    0.5,
  );
  return ray.intersectObject(root, true).some((h) => Math.abs(h.point.y) <= 0.05);
}

describe('cape castle massing assembly', () => {
  const site = buildCapeCastle(makeMaterials());

  it('has no AABB overlap between stages separated by 3 or more indices', () => {
    const { stages } = site;
    const overlaps: string[] = [];
    for (const [i, stage] of stages.entries()) {
      for (const far of stages.slice(i + 3)) {
        for (const a of stage.boxes) {
          for (const b of far.boxes) {
            if (boxesOverlap3D(a, b, 0.025)) overlaps.push(`${stage.id}:${a.tag} / ${far.id}:${b.tag}`);
          }
        }
      }
    }
    expect(overlaps).toEqual([]);
  });

  it('builds one backing for the archive stair turret in the site and the isolated model', () => {
    const backing = 'archive stair turret backing';
    const siteBoxes = site.stages.flatMap(stage => stage.boxes.filter(box => box.tag === backing));
    const archive = site.pieces.find(piece => piece.id === 'archive')!;
    const meshes: THREE.Object3D[] = [];
    archive.group.traverse(node => {
      if (node.name === backing) meshes.push(node);
    });

    expect(siteBoxes).toHaveLength(1);
    expect(meshes).toHaveLength(1);
  });

  it('keeps the kitchen doorway level with the visitor route', () => {
    const service = site.stages.find(stage => stage.id === 'service')!;
    const [, , insideDoor] = site.serviceRoutes.kitchen;
    const [x, y, z] = insideDoor;
    const floor = service.boxes.find(box => box.tag === 'kitchen stone floor' &&
      x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ)!;

    expect(floor.maxY).toBeCloseTo(y, 1);
    expect(floor.walkable).toBe(true);
  });

  it('keeps the ground-floor archive racks clear of the stair turret', () => {
    const boxes = site.stages.flatMap(stage => stage.boxes);
    const turret = boxes.filter(box => box.tag === 'archive stair turret backing' || box.tag === 'turret stone arris');
    const rack = boxes.filter(box => box.tag?.startsWith('arch_g_rack_'));

    expect(turret.length).toBeGreaterThan(0);
    expect(rack.length).toBeGreaterThan(0);
    expect(rack.filter(box => turret.some(stone => boxesOverlap3D(box, stone)))).toEqual([]);
  });

  it('seats all four bridge piers on submerged rock', () => {
    const bridge = site.stages.find((s) => s.id === 'bridge')!;
    const footings = bridge.boxes.filter((b) => b.tag === 'bridge footing');
    const piers = bridge.boxes.filter((b) => b.tag === 'bridge pier');

    expect(footings).toHaveLength(4);
    expect(piers).toHaveLength(footings.length);

    site.landform.updateMatrixWorld(true);
    for (const footing of footings) {
      expect(footing.minY).toBeLessThan(SEA_LEVEL);
      const centerX = (footing.minX + footing.maxX) / 2;
      const centerZ = (footing.minZ + footing.maxZ) / 2;
      for (const x of [footing.minX + 0.08, centerX, footing.maxX - 0.08]) {
        for (const z of [footing.minZ + 0.08, centerZ, footing.maxZ - 0.08]) {
          const ray = new THREE.Raycaster(
            new THREE.Vector3(x, SEA_LEVEL, z), new THREE.Vector3(0, -1, 0),
          );
          const carriesFooting = ray.intersectObject(site.landform, true).some(
            hit => hit.point.y > footing.minY + 0.04 && hit.point.y < SEA_LEVEL - 0.04,
          );
          expect(carriesFooting, `bridge bearing above (${x.toFixed(2)}, ${z.toFixed(2)})`).toBe(true);
        }
      }
    }

    for (const p of piers) {
      const support = footings.find(
        (f) =>
          p.minX < f.maxX && p.maxX > f.minX &&
          p.minZ < f.maxZ && p.maxZ > f.minZ &&
          Math.abs(p.minY - f.maxY) <= 0.05,
      );
      expect(support, `pier [${p.minX},${p.maxX}] missing supporting footing`).toBeDefined();
    }
  });

  it('verifies east bastion apron slab silhouette and all 17 support strip centers', () => {
    const bastion = eastBastion(makeMaterials());
    bastion.group.updateMatrixWorld(true);

    expect(hitSlabAtZero(bastion.group, 2.6, -0.35)).toBe(true);
    expect(hitSlabAtZero(bastion.group, 2.6, -2.6)).toBe(false);

    const outsideWalkable = bastion.boxes.some(
      (b) => b.walkable && 2.6 >= b.minX && 2.6 <= b.maxX && -2.6 >= b.minZ && -2.6 <= b.maxZ,
    );
    expect(outsideWalkable).toBe(false);

    const eastWing = site.pieces.find(piece => piece.id === 'residence')!;
    const installedApron = eastWing.group.getObjectByName('angled bastion apron');
    expect(installedApron).toBeDefined();
    const at = installedApron!.getWorldPosition(new THREE.Vector3());
    expect(at.x).toBeCloseTo(17.6);
    expect(at.y).toBeCloseTo(-1.8);
    expect(at.z).toBeCloseTo(-14.12);

    const strips = bastion.boxes.filter((b) => b.tag === 'bastion solid stone apron');
    expect(strips).toHaveLength(17);
    for (const s of strips) {
      expect(hitSlabAtZero(bastion.group, (s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2)).toBe(true);
    }
  });
});

it('keeps the traveler visible as the camera turns past the taller wings', () => {
  const { stages, landform } = buildCapeCastle(makeMaterials());
  const scene = new THREE.Group().add(landform, ...stages.map(stage => stage.group));
  scene.updateMatrixWorld(true);
  const thresholds = { service: 12, residence: 9, watch: 12 } as const;
  for (const id of Object.keys(thresholds) as (keyof typeof thresholds)[]) {
    const stage = stages.find(candidate => candidate.id === id)!;
    const tour = createTour(stage.route);
    let seen = 0;
    for (let i = 0; i <= 12; i += 1) {
      const progress = i / 12;
      const { x, y, z } = tour.sample(tour.duration * progress).position;
      const figure = new THREE.Vector3(x, y + 0.63, z);
      const shot = stageCamera(id, progress);
      const { eye, target, height } = shot;
      const view = new THREE.OrthographicCamera(-height * 0.78, height * 0.78, height / 2, -height / 2, 0.1, 150);
      view.position.set(...eye);
      view.lookAt(...target);
      view.updateMatrixWorld();
      const direction = view.getWorldDirection(new THREE.Vector3());
      const depth = figure.clone().sub(view.position).dot(direction);
      const ray = new THREE.Raycaster(figure.clone().addScaledVector(direction, -depth), direction, 0.1, depth - 0.11);
      const projected = figure.clone().project(view);
      if (Math.abs(projected.x) <= 0.92 && Math.abs(projected.y) <= 0.92 && !ray.intersectObject(scene, true).length) seen += 1;
    }
    expect(seen, id).toBeGreaterThanOrEqual(thresholds[id]);
  }
});

it('carries the exposed corners of the archive, seaward wall and watch down to the rock', () => {
  const materials = makeMaterials();
  for (const surface of Object.values(materials)) surface.side = THREE.DoubleSide;
  const { stages, landform } = buildCapeCastle(materials);
  landform.updateMatrixWorld(true);
  stages.forEach(stage => stage.group.updateMatrixWorld(true));
  const bearings = [
    ['hall', -10.35, 3.2, -13.31],
    ['residence', 20.46, 3.2, -13.89],
    ['residence', 20.30, 3.2, -14.38],
    ['residence', 18.75, 3.2, -16.81],
    ['watch', 14.68, 6.8, -29.65],
  ] as const;
  const unsupported = bearings.flatMap(([ward, x, y, z]) => {
    const stage = stages.find(area => area.id === ward)!;
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y - 0.005, z), new THREE.Vector3(0, -1, 0));
    const rock = ray.intersectObject(landform, true).find(hit => hit.object.name === 'fractured coastal bedrock');
    const bottom = ray.intersectObject(stage.group, true).pop();
    return rock && bottom && bottom.point.y <= rock.point.y ? [] : [`${ward} at (${x}, ${z})`];
  });
  expect(unsupported).toEqual([]);
});
