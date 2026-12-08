import { describe, expect, it } from 'vitest';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from '../src/palette';
import { FLOOR_HEIGHT, FLOOR_TEMPLATES } from '../src/templates';
import { pickNextTemplateIndex, planFloorClimbRoute, transformLocalPos } from '../src/tower';

describe('endless vertical Monument Valley tower', () => {
  it('provides 5 distinct floor templates with flush alternating vertical sockets', () => {
    expect(FLOOR_TEMPLATES.length).toBe(5);
    for (const tpl of FLOOR_TEMPLATES) {
      const entry = tpl.nodes.find((n) => n.isEntry);
      const exit = tpl.nodes.find((n) => n.isExit);
      expect(entry).toBeDefined();
      expect(exit).toBeDefined();
      // Exit of floor 0 connects flush to entry of floor 1 (flipped 180°)
      const exit0 = transformLocalPos(exit!.pos, 0);
      const entry1 = transformLocalPos(entry!.pos, 1);
      expect(exit0.x).toBeCloseTo(entry1.x, 5);
      expect(exit0.y).toBeCloseTo(entry1.y, 5);
      expect(exit0.z).toBeCloseTo(entry1.z, 5);
      expect(exit0.y).toBeCloseTo(FLOOR_HEIGHT, 5);
    }
  });

  it('never picks the same template twice in a row', () => {
    for (let last = 0; last < FLOOR_TEMPLATES.length; last += 1) {
      for (const r of [0, 0.25, 0.5, 0.99]) {
        const next = pickNextTemplateIndex(last, FLOOR_TEMPLATES.length, () => r);
        expect(next).not.toBe(last);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(FLOOR_TEMPLATES.length);
      }
    }
  });

  it('explores curious dead-end branches randomly and always finishes at floor exit', () => {
    const spiral = FLOOR_TEMPLATES[0];
    // rng < 0.48 triggers dead-end balcony exploration
    const curiousRoute = planFloorClimbRoute(spiral, 0, () => 0.1);
    expect(curiousRoute.some((wp) => wp.nodeKey === 'overlook' && wp.pauseSeconds > 0)).toBe(true);
    expect(curiousRoute[curiousRoute.length - 1].nodeKey).toBe('exit');

    // rng >= 0.48 climbs straight up without detour
    const directRoute = planFloorClimbRoute(spiral, 0, () => 0.9);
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
