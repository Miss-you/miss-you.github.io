import { describe, expect, it } from 'vitest';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from '../src/palette';
import { createClosedWalkPath } from '../src/path';

describe('createClosedWalkPath', () => {
  it('interpolates linearly along segments and wraps seamlessly', () => {
    const path = createClosedWalkPath(
      [
        { pos: { x: 0, y: 0, z: 0 } },
        { pos: { x: 4, y: 0, z: 0 } },
        { pos: { x: 4, y: 0, z: 4 } },
      ],
      2
    );

    expect(path.totalDuration).toBeGreaterThan(5);

    const start = path.sample(0);
    expect(start.pos.x).toBeCloseTo(0, 4);
    expect(start.pos.z).toBeCloseTo(0, 4);
    expect(start.walking).toBe(true);

    const midFirst = path.sample(1);
    expect(midFirst.pos.x).toBeCloseTo(2, 4);
    expect(midFirst.pos.z).toBeCloseTo(0, 4);

    const wrapped = path.sample(path.totalDuration);
    expect(wrapped.pos.x).toBeCloseTo(start.pos.x, 4);
    expect(wrapped.pos.z).toBeCloseTo(start.pos.z, 4);
  });

  it('honors scenic pause durations at waypoints', () => {
    const path = createClosedWalkPath(
      [
        { pos: { x: 0, y: 1, z: 0 }, pause: 1.5 },
        { pos: { x: 2, y: 1, z: 0 } },
      ],
      2
    );

    const paused = path.sample(0.75);
    expect(paused.walking).toBe(false);
    expect(paused.pos).toEqual({ x: 0, y: 1, z: 0 });

    const moving = path.sample(2.0);
    expect(moving.walking).toBe(true);
    expect(moving.pos.x).toBeCloseTo(1, 4);
  });
});

describe('palettes', () => {
  it('returns distinct light and dark palettes with valid hex colors', () => {
    const light = getPalette('light');
    const dark = getPalette('dark');
    expect(light).toEqual(DAY_PALETTE);
    expect(dark).toEqual(NIGHT_PALETTE);
    expect(light.water).not.toEqual(dark.water);
    expect(light.stoneTop).not.toEqual(dark.stoneTop);
    expect(light.windowGlow).toBe(0);
    expect(dark.windowGlow).toBe(1);
  });
});
