import type { Vec3 } from './types';

export interface WalkNode {
  id: string;
  pos: Vec3;
  landmarkId?: string;
  /**
   * Seamless optical-illusion portal: arriving at this node warps instantaneously
   * to `seamTargetId` (which projects to the exact same 2D pixel in isometric view),
   * creating an endless Escher/Penrose ascending staircase loop.
   */
  seamTargetId?: string;
}

export interface WalkEdge {
  from: string;
  to: string;
  /** Directed climbing edge for autonomous endless ascent (still traversable both ways on user click if bidirectional). */
  oneWayAscent?: boolean;
  requiresBridge?: boolean;
}

export interface WorldGraph {
  nodes: Record<string, WalkNode>;
  edges: WalkEdge[];
}

/**
 * Penrose / Escher endless ascending staircase geometry in isometric (1, 1, 1) projection:
 *   A  = (-2.2, 0.00,  2.2)
 *   A' = (-0.2, 2.00,  4.2) = A + (2.0, 2.0, 2.0)  -> exact same screen pixel as A!
 *
 * Every flight climbs upward (+Y):
 *   A (0.00) -> B (0.55) -> C (1.10) -> D (1.65) -> A' (2.00) ==seam==> A (0.00)
 */
export function createWorldGraph(): WorldGraph {
  const nodes: Record<string, WalkNode> = {
    archives: { id: 'archives', pos: { x: -2.2, y: 0.0, z: 2.2 }, landmarkId: 'archives' },
    kb: { id: 'kb', pos: { x: -2.2, y: 0.55, z: -2.2 }, landmarkId: 'kb' },
    kb_overlook: { id: 'kb_overlook', pos: { x: -3.9, y: 1.25, z: -2.2 } },
    tools: { id: 'tools', pos: { x: 2.2, y: 1.1, z: -2.2 }, landmarkId: 'tools' },
    lab: { id: 'lab', pos: { x: 2.2, y: 1.65, z: 4.2 }, landmarkId: 'lab' },
    seam_top: { id: 'seam_top', pos: { x: -0.2, y: 2.0, z: 4.2 }, seamTargetId: 'archives' },
    stories_bridge: { id: 'stories_bridge', pos: { x: -1.5, y: 2.05, z: 4.2 } },
    stories: { id: 'stories', pos: { x: -3.1, y: 2.2, z: 4.2 }, landmarkId: 'stories' },
  };

  const edges: WalkEdge[] = [
    // Main Penrose endless ascending loop (all 4 flights climb upward)
    { from: 'archives', to: 'kb', oneWayAscent: true },
    { from: 'kb', to: 'tools', oneWayAscent: true },
    { from: 'tools', to: 'lab', oneWayAscent: true },
    { from: 'lab', to: 'seam_top', oneWayAscent: true },

    // Scenic upper overlook branch off Knowledge Spire
    { from: 'kb', to: 'kb_overlook' },

    // Rotatable sky-bridge branch off top seam terrace -> Floating Sky Pavilion (stories)
    { from: 'seam_top', to: 'stories_bridge', requiresBridge: true },
    { from: 'stories_bridge', to: 'stories', requiresBridge: true },
  ];

  return { nodes, edges };
}

/**
 * Returns valid outgoing neighbors for autonomous continuous climbing.
 * Prefers upward Penrose edges and occasionally includes scenic branches.
 */
export function getAutonomousNextNodes(
  graph: WorldGraph,
  currentId: string,
  prevId: string | null,
  bridgeConnected: boolean
): string[] {
  const results: string[] = [];
  for (const edge of graph.edges) {
    if (edge.requiresBridge && !bridgeConnected) continue;
    if (edge.from === currentId) {
      results.push(edge.to);
    } else if (!edge.oneWayAscent && edge.to === currentId) {
      results.push(edge.from);
    }
  }
  // Avoid immediately bouncing back unless it's a dead-end overlook
  if (results.length > 1 && prevId) {
    const filtered = results.filter((id) => id !== prevId);
    if (filtered.length > 0) return filtered;
  }
  return results;
}

/**
 * Shortest directed path over the Penrose climbing graph (including zero-cost seam wrap).
 */
export function findNodePath(
  graph: WorldGraph,
  startId: string,
  goalId: string,
  bridgeConnected: boolean
): string[] | null {
  if (!graph.nodes[startId] || !graph.nodes[goalId]) return null;
  if (startId === goalId) return [startId];

  const adjacency = new Map<string, string[]>();
  for (const [id, node] of Object.entries(graph.nodes)) {
    const list: string[] = [];
    if (node.seamTargetId) list.push(node.seamTargetId);
    adjacency.set(id, list);
  }
  for (const edge of graph.edges) {
    if (edge.requiresBridge && !bridgeConnected) continue;
    adjacency.get(edge.from)?.push(edge.to);
    if (!edge.oneWayAscent) {
      adjacency.get(edge.to)?.push(edge.from);
    }
  }

  const queue: string[] = [startId];
  const parent = new Map<string, string | null>([[startId, null]]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === goalId) {
      const result: string[] = [];
      let cursor: string | null = goalId;
      while (cursor !== null) {
        result.push(cursor);
        cursor = parent.get(cursor) ?? null;
      }
      result.reverse();
      return result;
    }
    for (const neighbor of adjacency.get(current) ?? []) {
      if (!parent.has(neighbor)) {
        parent.set(neighbor, current);
        queue.push(neighbor);
      }
    }
  }

  return null;
}
