import { FLOOR_HEIGHT, type FloorTemplateDef } from './templates';
import type { Vec3 } from './types';

export interface ClimbWaypoint {
  floorIndex: number;
  nodeKey: string;
  pos: Vec3;
  pauseSeconds: number;
  isLandmark: boolean;
}

export function pickNextTemplateIndex(
  lastIndex: number,
  templateCount: number,
  rng: () => number = Math.random
): number {
  if (templateCount <= 1) return 0;
  const candidates: number[] = [];
  for (let i = 0; i < templateCount; i += 1) {
    if (i !== lastIndex) candidates.push(i);
  }
  const pick = Math.floor(rng() * candidates.length);
  return candidates[Math.min(pick, candidates.length - 1)];
}

export function transformLocalPos(pos: Vec3, floorIndex: number): Vec3 {
  const flipped = floorIndex % 2 === 1;
  return {
    x: flipped ? -pos.x : pos.x,
    y: pos.y + floorIndex * FLOOR_HEIGHT,
    z: flipped ? -pos.z : pos.z,
  };
}

/**
 * Plans a curious explorer route from a floor's `entry` to `exit`:
 * climbs upward through the floor's main nodes, and randomly detours onto
 * scenic dead-end balconies/pavilions (pausing briefly to look around before
 * turning back and continuing the endless climb).
 */
export function planFloorClimbRoute(
  template: FloorTemplateDef,
  floorIndex: number,
  rng: () => number = Math.random
): ClimbWaypoint[] {
  const nodeMap = new Map(template.nodes.map((n) => [n.key, n]));
  const adj = new Map<string, string[]>();
  for (const n of template.nodes) adj.set(n.key, []);
  for (const e of template.edges) {
    adj.get(e.from)?.push(e.to);
    adj.get(e.to)?.push(e.from);
  }

  // Shortest main spine from entry -> exit
  const queue: string[] = ['entry'];
  const parent = new Map<string, string | null>([['entry', null]]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === 'exit') break;
    for (const next of adj.get(cur) ?? []) {
      if (!parent.has(next)) {
        parent.set(next, cur);
        queue.push(next);
      }
    }
  }

  const spine: string[] = [];
  let cursor: string | null = 'exit';
  while (cursor !== null) {
    spine.push(cursor);
    cursor = parent.get(cursor) ?? null;
  }
  spine.reverse();

  const route: ClimbWaypoint[] = [];
  for (let i = 0; i < spine.length; i += 1) {
    const key = spine[i];
    const node = nodeMap.get(key);
    if (!node) continue;

    // Skip duplicating `entry` on floor > 0 because previous floor's `exit` is at the exact same position
    if (!(i === 0 && floorIndex > 0)) {
      route.push({
        floorIndex,
        nodeKey: key,
        pos: transformLocalPos(node.pos, floorIndex),
        pauseSeconds: 0,
        isLandmark: Boolean(node.isLandmark),
      });
    }

    // Check if this spine node has a curious side dead-end branch
    const deadEnds = (adj.get(key) ?? []).filter((nKey) => nodeMap.get(nKey)?.isDeadEnd);
    if (deadEnds.length > 0 && rng() < 0.48) {
      const sideKey = deadEnds[Math.floor(rng() * deadEnds.length)];
      const sideNode = nodeMap.get(sideKey)!;
      // Walk out to the balcony/pavilion, pause briefly to look around, then turn back!
      route.push({
        floorIndex,
        nodeKey: sideKey,
        pos: transformLocalPos(sideNode.pos, floorIndex),
        pauseSeconds: 0.75,
        isLandmark: false,
      });
      route.push({
        floorIndex,
        nodeKey: key,
        pos: transformLocalPos(node.pos, floorIndex),
        pauseSeconds: 0,
        isLandmark: Boolean(node.isLandmark),
      });
    }
  }

  return route;
}
