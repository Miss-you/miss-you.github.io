import type { Vec3 } from './types';

export interface WalkNode {
  id: string;
  pos: Vec3;
  landmarkId?: string;
}

export interface WalkEdge {
  from: string;
  to: string;
  requiresBridge?: boolean;
}

export interface WorldGraph {
  nodes: Record<string, WalkNode>;
  edges: WalkEdge[];
}

export function createWorldGraph(): WorldGraph {
  const nodes: Record<string, WalkNode> = {
    archives: { id: 'archives', pos: { x: 0.25, y: 3.14, z: 0.25 }, landmarkId: 'archives' },
    stair_top_n: { id: 'stair_top_n', pos: { x: 0.75, y: 3.14, z: -0.95 } },
    kb: { id: 'kb', pos: { x: -0.95, y: 4.75, z: -0.95 }, landmarkId: 'kb' },
    courtyard_sw: { id: 'courtyard_sw', pos: { x: -0.85, y: 3.14, z: 0.95 } },
    side_stair_top: { id: 'side_stair_top', pos: { x: -1.65, y: 3.05, z: -0.15 } },
    side_stair_bot: { id: 'side_stair_bot', pos: { x: -1.65, y: 1.48, z: 1.45 } },
    front_balcony: { id: 'front_balcony', pos: { x: -0.65, y: 1.42, z: 2.05 } },
    sky_bridge_mid: { id: 'sky_bridge_mid', pos: { x: -2.4, y: 1.12, z: 2.1 } },
    stories: { id: 'stories', pos: { x: -4.15, y: 0.79, z: 2.15 }, landmarkId: 'stories' },
    bridge_entry: { id: 'bridge_entry', pos: { x: 1.32, y: 3.14, z: -0.2 } },
    lab: { id: 'lab', pos: { x: 2.25, y: 3.16, z: -0.2 }, landmarkId: 'lab' },
    fortress_entry: { id: 'fortress_entry', pos: { x: 3.35, y: 3.53, z: -0.5 } },
    tools: { id: 'tools', pos: { x: 4.55, y: 3.53, z: -0.75 }, landmarkId: 'tools' },
  };

  const edges: WalkEdge[] = [
    { from: 'archives', to: 'stair_top_n' },
    { from: 'stair_top_n', to: 'kb' },
    { from: 'archives', to: 'courtyard_sw' },
    { from: 'courtyard_sw', to: 'side_stair_top' },
    { from: 'side_stair_top', to: 'side_stair_bot' },
    { from: 'side_stair_bot', to: 'front_balcony' },
    { from: 'front_balcony', to: 'sky_bridge_mid' },
    { from: 'sky_bridge_mid', to: 'stories' },
    { from: 'archives', to: 'bridge_entry' },
    { from: 'bridge_entry', to: 'lab', requiresBridge: true },
    { from: 'lab', to: 'fortress_entry', requiresBridge: true },
    { from: 'fortress_entry', to: 'tools', requiresBridge: true },
  ];

  return { nodes, edges };
}

/**
 * Shortest path search over the floating monument graph.
 * Respects whether the rotatable bridge is currently aligned (`bridgeConnected`).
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
  for (const id of Object.keys(graph.nodes)) {
    adjacency.set(id, []);
  }
  for (const edge of graph.edges) {
    if (edge.requiresBridge && !bridgeConnected) continue;
    adjacency.get(edge.from)?.push(edge.to);
    adjacency.get(edge.to)?.push(edge.from);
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
