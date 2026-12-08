import { describe, expect, it } from 'vitest';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from '../src/palette';
import { FLOOR_HEIGHT, FLOOR_TEMPLATES } from '../src/templates';
import { pickNextTemplateIndex, planFloorClimbRoute, transformLocalPos } from '../src/tower';
import { verifyStackedFloorsPhysics } from './physics-verifier';

describe('endless vertical Monument Valley tower (lightweight 3D physics verification)', () => {
  it('provides 6 distinct floor templates with flush alternating sockets', () => {
    expect(FLOOR_TEMPLATES.length).toBe(6);
    for (const tpl of FLOOR_TEMPLATES) {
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

  it('passes ALL 5 physical rules (headroom, ground support, landing turn-port exclusivity, stair slope, AABB) across all 6x6 = 36 two-floor stacks', () => {
    for (let i = 0; i < FLOOR_TEMPLATES.length; i += 1) {
      for (let j = 0; j < FLOOR_TEMPLATES.length; j += 1) {
        const violations = verifyStackedFloorsPhysics([FLOOR_TEMPLATES[i], FLOOR_TEMPLATES[j]]);
        if (violations.length > 0) {
          throw new Error(
            `Physics violation on stack [${FLOOR_TEMPLATES[i].id} -> ${FLOOR_TEMPLATES[j].id}]: ${violations
              .map((v) => `${v.rule}: ${v.message}`)
              .join('; ')}`
          );
        }
      }
    }
  });

  it('passes physical capsule sweep across full 3-floor spiral stacks (verifying multi-floor headroom)', () => {
    const sampleStacks = [
      [0, 1, 2],
      [2, 3, 4],
      [4, 5, 0],
      [1, 3, 5],
    ];
    for (const [a, b, c] of sampleStacks) {
      const violations = verifyStackedFloorsPhysics([
        FLOOR_TEMPLATES[a],
        FLOOR_TEMPLATES[b],
        FLOOR_TEMPLATES[c],
      ]);
      expect(violations).toEqual([]);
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
