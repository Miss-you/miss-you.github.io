import { describe, expect, it } from 'vitest';
import { createWorldGraph, findNodePath, getAutonomousNextNodes } from '../src/graph';
import { DAY_PALETTE, NIGHT_PALETTE, getPalette } from '../src/palette';

describe('Penrose endless ascending world graph', () => {
  it('forms a true isometric Penrose seam where seam_top - archives = k * (1, 1, 1)', () => {
    const graph = createWorldGraph();
    const a = graph.nodes.archives.pos;
    const aPrime = graph.nodes.seam_top.pos;
    const dx = aPrime.x - a.x;
    const dy = aPrime.y - a.y;
    const dz = aPrime.z - a.z;
    expect(dx).toBeGreaterThan(0);
    expect(dx).toBeCloseTo(dy, 5);
    expect(dy).toBeCloseTo(dz, 5);
    expect(graph.nodes.seam_top.seamTargetId).toBe('archives');
  });

  it('keeps every main Penrose flight climbing upward and loops back via seam wrap', () => {
    const graph = createWorldGraph();
    const loop = ['archives', 'kb', 'tools', 'lab', 'seam_top'];
    for (let i = 0; i < loop.length - 1; i += 1) {
      expect(graph.nodes[loop[i + 1]].pos.y).toBeGreaterThan(graph.nodes[loop[i]].pos.y);
    }
    const wrapPath = findNodePath(graph, 'lab', 'kb', true);
    expect(wrapPath).toEqual(['lab', 'seam_top', 'archives', 'kb']);
  });

  it('blocks crossing to Sky Pavilion when the rotatable bridge is disconnected', () => {
    const graph = createWorldGraph();
    expect(findNodePath(graph, 'archives', 'stories', false)).toBeNull();
    expect(findNodePath(graph, 'archives', 'stories', true)?.[0]).toBe('archives');
    expect(getAutonomousNextNodes(graph, 'kb', 'archives', true)).toContain('tools');
    expect(getAutonomousNextNodes(graph, 'kb', 'archives', true)).toContain('kb_overlook');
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
