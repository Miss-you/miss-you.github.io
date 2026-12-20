import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { wallWithOpenings, pitchedRoof, terrace, type CapeMaterials } from '../src/architecture/cape/stonework';

const material = new THREE.MeshBasicMaterial();
const mats: CapeMaterials = {
  stoneMat: material, accentMat: material, windowMat: material,
  darkStone: material, timber: material, rockMat: material, shaleMat: material, lichenMat: material, slate: material, greenSlate: material,
};

function ray(part: { group: THREE.Group }, x: number, y: number, z = 6) {
  part.group.updateMatrixWorld(true);
  return new THREE.Raycaster(new THREE.Vector3(x, y, z),
    new THREE.Vector3(0, 0, -1), 0, z + 2).intersectObject(part.group, true);
}

describe('wall with openings', () => {
  const make = () => wallWithOpenings(mats, 10, 7, 0.8, [
    { x: -1.5, sill: 0, span: 2.2, spring: 2.4, rise: 1.05 },
    { x: 2.1, sill: 2.2, span: 1.1, spring: 1.8, rise: 0.95, glazing: true },
  ]);

  it('has a traversable pointed portal with support on both sides', () => {
    const part = make();
    for (const x of [-2.3, -1.5, -0.7]) expect(ray(part, x, 0.95)).toHaveLength(0);
    expect(ray(part, -1.5, 3.66).length).toBeGreaterThan(0);
    expect(ray(part, -3.4, 1.3).length).toBeGreaterThan(0);
    expect(ray(part, -0.16, 1.3).length).toBeGreaterThan(0);
  });

  it('keeps the glazing visibly recessed from the surrounding stone', () => {
    const part = make();
    const pane = ray(part, 2.1, 3.2).find(hit => hit.object.name === 'window infill');
    const stone = ray(part, 1.2, 3.2)[0];
    expect(pane).toBeDefined();
    expect(pane!.point.z).toBeLessThan(stone.point.z - 0.3);
  });
});

it('retains independent roofs with an actual sloped ridge and coplanar support at the eaves', () => {
  const part = pitchedRoof(mats, 7.4, 9.2, 3.6);
  const box = new THREE.Box3().setFromObject(part.group);
  expect(box.max.y).toBeGreaterThan(3.5);
  expect(box.min.y).toBeGreaterThan(-0.2);
  expect(part.boxes.some(bounds => bounds.tag === 'roof slope')).toBe(true);
});

it('provides continuous walkable support and real cliff mass below the top deck', () => {
  const part = terrace(mats, 13, 9, 7.8);
  const floor = part.boxes.find(b => b.walkable)!;
  const rock = part.boxes.find(b => b.tag === 'cape bedrock')!;
  expect(floor.maxY).toBeCloseTo(0);
  expect(rock.maxY).toBeCloseTo(floor.minY);
  expect(rock.minY).toBeCloseTo(-7.8, 5);
});
