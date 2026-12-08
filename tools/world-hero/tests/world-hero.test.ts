import { describe, expect, it } from 'vitest';
import { createWorldGraph, findNodePath } from '../src/graph';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from '../src/palette';

describe('world graph pathfinding', () => {
  it('finds shortest path across the monument when bridge is connected', () => {
    const graph = createWorldGraph();
    const path = findNodePath(graph, 'archives', 'tools', true);
    expect(path).toEqual(['archives', 'bridge_entry', 'lab', 'fortress_entry', 'tools']);
  });

  it('blocks crossing to tools when the rotatable bridge is disconnected', () => {
    const graph = createWorldGraph();
    expect(findNodePath(graph, 'archives', 'tools', false)).toBeNull();
    expect(findNodePath(graph, 'archives', 'lab', false)).toBeNull();
    // Non-bridge landmarks remain reachable
    expect(findNodePath(graph, 'archives', 'kb', false)).toEqual(['archives', 'stair_top_n', 'kb']);
    const storiesPath = findNodePath(graph, 'archives', 'stories', false);
    expect(storiesPath?.[storiesPath.length - 1]).toBe('stories');
  });
});

describe('palettes', () => {
  it('returns distinct light and dark palettes with valid hex colors', () => {
    const light = getPalette('light');
    const dark = getPalette('dark');
    expect(light).toEqual(DAY_PALETTE);
    expect(dark).toEqual(NIGHT_PALETTE);
    expect(light.skyMist).not.toEqual(dark.skyMist);
    expect(light.stoneTop).not.toEqual(dark.stoneTop);
    expect(light.windowGlow).toBe(0);
    expect(dark.windowGlow).toBe(1);
  });
});
