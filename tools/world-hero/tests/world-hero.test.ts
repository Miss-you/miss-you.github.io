import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from '../src/palette';
import { FLOOR_HEIGHT, FLOOR_TEMPLATES, type AABB } from '../src/templates';
import { pickNextTemplateIndex, planFloorClimbRoute, transformLocalPos } from '../src/tower';

function toWorldBox(box: AABB, floorIndex: number): AABB {
  const flipped = floorIndex % 2 === 1;
  const yOff = floorIndex * FLOOR_HEIGHT;
  return {
    minX: flipped ? -box.maxX : box.minX,
    maxX: flipped ? -box.minX : box.maxX,
    minY: box.minY + yOff,
    maxY: box.maxY + yOff,
    minZ: flipped ? -box.maxZ : box.minZ,
    maxZ: flipped ? -box.minZ : box.maxZ,
    tag: box.tag,
  };
}

function boxesOverlap(a: AABB, b: AABB, eps = 0.025): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minY < b.maxY - eps &&
    a.maxY > b.minY + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

describe('endless vertical Monument Valley tower (zero-clipping invariants)', () => {
  it('provides 6 distinct floor templates with strictly orthogonal edges and flush sockets', () => {
    expect(FLOOR_TEMPLATES.length).toBe(6);
    for (const tpl of FLOOR_TEMPLATES) {
      const nodeMap = new Map(tpl.nodes.map((n) => [n.key, n]));
      // Every edge must be strictly orthogonal (zero diagonal stairs!)
      for (const edge of tpl.edges) {
        const a = nodeMap.get(edge.from)!;
        const b = nodeMap.get(edge.to)!;
        const dx = Math.abs(b.pos.x - a.pos.x);
        const dz = Math.abs(b.pos.z - a.pos.z);
        expect(dx < 0.001 || dz < 0.001).toBe(true);
      }

      const entry = tpl.nodes.find((n) => n.isEntry)!;
      const exit = tpl.nodes.find((n) => n.isExit)!;
      const exit0 = transformLocalPos(exit.pos, 0);
      const entry1 = transformLocalPos(entry.pos, 1);
      expect(exit0.x).toBeCloseTo(entry1.x, 5);
      expect(exit0.y).toBeCloseTo(entry1.y, 5);
      expect(exit0.z).toBeCloseTo(entry1.z, 5);
      expect(exit0.y).toBeCloseTo(FLOOR_HEIGHT, 5);
    }
  });

  it('guarantees ZERO 3D AABB inter-floor clipping across all 6x6 = 36 stacked template pairs', () => {
    const dummyMat = new THREE.MeshBasicMaterial();
    const dummyDome = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const allLocalBoxes = FLOOR_TEMPLATES.map((tpl) => {
      const g = new THREE.Group();
      const disposables: Array<{ dispose(): void }> = [];
      const res = tpl.buildGeometry(
        g,
        { stoneMat: dummyMat, accentMat: dummyMat, windowMat: dummyMat },
        dummyDome,
        disposables
      );
      for (const d of disposables) d.dispose();
      return res.boxes;
    });
    dummyMat.dispose();
    dummyDome.dispose();

    for (let i = 0; i < FLOOR_TEMPLATES.length; i += 1) {
      const boxesFloor0 = allLocalBoxes[i].map((b) => toWorldBox(b, 0));
      for (let j = 0; j < FLOOR_TEMPLATES.length; j += 1) {
        const boxesFloor1 = allLocalBoxes[j].map((b) => toWorldBox(b, 1));
        for (const a of boxesFloor0) {
          for (const b of boxesFloor1) {
            if (boxesOverlap(a, b)) {
              throw new Error(
                `Inter-floor clipping between ${FLOOR_TEMPLATES[i].id} (${a.tag}) and ${FLOOR_TEMPLATES[j].id} (${b.tag})`
              );
            }
          }
        }
      }
    }
  });

  it('never picks the same template twice in a row', () => {
    for (let last = 0; last < FLOOR_TEMPLATES.length; last += 1) {
      for (const r of [0, 0.25, 0.5, 0.99]) {
        const next = pickNextTemplateIndex(last, FLOOR_TEMPLATES.length, () => r);
        expect(next).not.toBe(last);
      }
    }
  });

  it('explores curious dead-end branches randomly and always finishes at floor exit', () => {
    const west = FLOOR_TEMPLATES[0];
    const curiousRoute = planFloorClimbRoute(west, 0, () => 0.1);
    expect(curiousRoute.some((wp) => wp.nodeKey === 'overlook' && wp.pauseSeconds > 0)).toBe(true);
    expect(curiousRoute[curiousRoute.length - 1].nodeKey).toBe('exit');

    const directRoute = planFloorClimbRoute(west, 0, () => 0.9);
    expect(directRoute.some((wp) => wp.nodeKey === 'overlook')).toBe(false);
    expect(directRoute[directRoute.length - 1].nodeKey).toBe('exit');
  });
});

describe('palettes', () => {
  it('returns distinct light and dark palettes with valid hex colors', () => {
    const light = getPalette('light');
    const dark = getPalette('dark');
    expect(light).toEqual(DAY_PALETTE);
    expect(dark).toEqual(NIGHT_PALETTE);
    expect(light.skyMist).not.toEqual(dark.skyMist);
    expect(light.windowGlow).toBe(0);
    expect(dark.windowGlow).toBe(1);
  });
});
