import * as THREE from 'three';
import type { AABB, CardinalDir, FloorTemplateDef } from './templates';
import type { Vec3 } from './types';

export interface ClimbWaypoint {
  floorIndex: number;
  nodeKey: string;
  pos: Vec3;
  pauseSeconds: number;
  pauseKind?: 'cliff' | 'bridge';
  triggersBridge?: boolean;
  isLandmark: boolean;
}

export interface FloorPlacement {
  floorIndex: number;
  templateIndex: number;
  anchorPos: Vec3;
  /** Counter-clockwise 90° steps around Y axis: 0, 1, 2, or 3 (matches THREE.Object3D.rotation.y = quarterTurns * PI/2) */
  quarterTurns: 0 | 1 | 2 | 3;
  exitPos: Vec3;
  exitDir: CardinalDir;
}

export function oppositeDir(dir: CardinalDir): CardinalDir {
  if (dir === '+X') return '-X';
  if (dir === '-X') return '+X';
  if (dir === '+Z') return '-Z';
  return '+Z';
}

export function rotateDir(dir: CardinalDir, quarterTurns: 0 | 1 | 2 | 3): CardinalDir {
  const order: CardinalDir[] = ['-Z', '-X', '+Z', '+X'];
  const idx = order.indexOf(dir);
  return order[(idx + quarterTurns) % 4];
}

export function transformPoint(pos: Vec3, anchor: Vec3, quarterTurns: 0 | 1 | 2 | 3): Vec3 {
  let rx = pos.x;
  let rz = pos.z;
  if (quarterTurns === 1) {
    rx = pos.z;
    rz = -pos.x;
  } else if (quarterTurns === 2) {
    rx = -pos.x;
    rz = -pos.z;
  } else if (quarterTurns === 3) {
    rx = -pos.z;
    rz = pos.x;
  }
  return {
    x: anchor.x + rx,
    y: anchor.y + pos.y,
    z: anchor.z + rz,
  };
}

export function transformBox(box: AABB, anchor: Vec3, quarterTurns: 0 | 1 | 2 | 3): AABB {
  const p0 = transformPoint({ x: box.minX, y: box.minY, z: box.minZ }, anchor, quarterTurns);
  const p1 = transformPoint({ x: box.maxX, y: box.maxY, z: box.maxZ }, anchor, quarterTurns);
  return {
    minX: Math.min(p0.x, p1.x),
    maxX: Math.max(p0.x, p1.x),
    minY: Math.min(p0.y, p1.y),
    maxY: Math.max(p0.y, p1.y),
    minZ: Math.min(p0.z, p1.z),
    maxZ: Math.max(p0.z, p1.z),
    tag: box.tag,
    walkable: box.walkable,
  };
}

export function boxesOverlap3D(a: AABB, b: AABB, eps = 0.025): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minY < b.maxY - eps &&
    a.maxY > b.minY + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

const localBoxCache = new WeakMap<FloorTemplateDef, AABB[]>();

export function getTemplateLocalBoxes(template: FloorTemplateDef): AABB[] {
  const cached = localBoxCache.get(template);
  if (cached) return cached;
  const dummyMat = new THREE.MeshBasicMaterial();
  const group = new THREE.Group();
  const disposables: Array<{ dispose(): void }> = [];
  const res = template.buildGeometry(
    group,
    { stoneMat: dummyMat, accentMat: dummyMat, windowMat: dummyMat },
    disposables,
    false
  );
  for (const d of disposables) d.dispose();
  dummyMat.dispose();
  localBoxCache.set(template, res.boxes);
  return res.boxes;
}

/**
 * Selects the next Möbius ribbon module + Y-rotation anchored flush to the previous module's exit socket.
 * Guarantees:
 *   - No 180° double-back over incoming stairs (R3)
 *   - Zero 3D AABB overlap with recent floors (R5)
 *   - Endless climb stays gracefully centered inside the horizontal viewport envelope
 *   - High archetype variety (avoids repeating recent templates)
 */
export function pickNextFloorPlacement(
  templates: FloorTemplateDef[],
  floorIndex: number,
  prevPlacement: FloorPlacement | null,
  recentTemplateIndices: number[],
  recentWorldBoxes: AABB[],
  rng: () => number = Math.random
): FloorPlacement {
  if (templates.length === 0) {
    throw new Error('templates must not be empty');
  }
  if (!prevPlacement) {
    // Center Floor 0 horizontally around (0, 0) using its actual local geometry bounds so every archetype frames cleanly
    const templateIndex = Math.floor(rng() * templates.length) % templates.length;
    const tpl = templates[templateIndex];
    const localBoxes = getTemplateLocalBoxes(tpl);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const b of localBoxes) {
      if (b.minX < minX) minX = b.minX;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.minZ < minZ) minZ = b.minZ;
      if (b.maxZ > maxZ) maxZ = b.maxZ;
    }
    const anchorPos: Vec3 = {
      x: -((minX + maxX) / 2),
      y: 0,
      z: -((minZ + maxZ) / 2),
    };
    const quarterTurns: 0 | 1 | 2 | 3 = 0;
    const exitNode = tpl.nodes.find((n) => n.isExit)!;
    return {
      floorIndex,
      templateIndex,
      anchorPos,
      quarterTurns,
      exitPos: transformPoint(exitNode.pos, anchorPos, quarterTurns),
      exitDir: rotateDir(tpl.exitDir, quarterTurns),
    };
  }

  interface Candidate {
    placement: FloorPlacement;
    isFresh: boolean;
    maxAbsCoord: number;
    exitRadius: number;
  }

  const allValid: Candidate[] = [];
  const forbiddenDir = oppositeDir(prevPlacement.exitDir);
  const turns: Array<0 | 1 | 2 | 3> = [0, 1, 2, 3];

  for (let tIdx = 0; tIdx < templates.length; tIdx += 1) {
    const tpl = templates[tIdx];
    const exitNode = tpl.nodes.find((n) => n.isExit)!;
    const localBoxes = getTemplateLocalBoxes(tpl);

    for (const q of turns) {
      const worldEntryDir = rotateDir(tpl.entryDir, q);
      if (worldEntryDir === forbiddenDir) continue;

      const worldBoxes = localBoxes.map((b) => transformBox(b, prevPlacement.exitPos, q));

      // Check R5 AABB collision against recent floors
      let clips = false;
      for (const wb of worldBoxes) {
        for (const rb of recentWorldBoxes) {
          if (boxesOverlap3D(wb, rb, 0.025)) {
            clips = true;
            break;
          }
        }
        if (clips) break;
      }
      if (clips) continue;

      let maxAbsCoord = 0;
      for (const wb of worldBoxes) {
        maxAbsCoord = Math.max(
          maxAbsCoord,
          Math.abs(wb.minX),
          Math.abs(wb.maxX),
          Math.abs(wb.minZ),
          Math.abs(wb.maxZ)
        );
      }

      const exitPos = transformPoint(exitNode.pos, prevPlacement.exitPos, q);
      const exitDir = rotateDir(tpl.exitDir, q);
      const exitRadius = Math.hypot(exitPos.x, exitPos.z);

      allValid.push({
        placement: {
          floorIndex,
          templateIndex: tIdx,
          anchorPos: { ...prevPlacement.exitPos },
          quarterTurns: q,
          exitPos,
          exitDir,
        },
        isFresh: !recentTemplateIndices.includes(tIdx),
        maxAbsCoord,
        exitRadius,
      });
    }
  }

  // Prefer fresh templates whose full world geometry stays inside the ~9x9 horizontal viewport envelope
  const insideFresh = allValid.filter(
    (c) => c.isFresh && c.maxAbsCoord <= 4.6 && c.exitRadius <= 3.1
  );
  const insideAny = allValid.filter((c) => c.maxAbsCoord <= 5.0 && c.exitRadius <= 3.5);
  const pool =
    insideFresh.length > 0
      ? insideFresh
      : insideAny.length > 0
        ? insideAny
        : allValid.sort((a, b) => a.exitRadius - b.exitRadius).slice(0, 3);

  if (pool.length === 0) {
    throw new Error(`No valid non-overlapping placement found at floor ${floorIndex}`);
  }

  const pick = Math.floor(rng() * pool.length);
  return pool[Math.min(pick, pool.length - 1)].placement;
}

/**
 * Plans a curious explorer route from a placed module's `entry` to `exit`,
 * randomly detouring onto scenic dead-end balconies/prows before continuing upward.
 */
export function planFloorClimbRoute(
  template: FloorTemplateDef,
  placement: FloorPlacement,
  rng: () => number = Math.random,
  exploreAllDeadEnds = false,
  bridgeAlreadyConnected = false
): ClimbWaypoint[] {
  const nodeMap = new Map(template.nodes.map((n) => [n.key, n]));
  const adj = new Map<string, string[]>();
  for (const n of template.nodes) adj.set(n.key, []);
  for (const e of template.edges) {
    adj.get(e.from)?.push(e.to);
    adj.get(e.to)?.push(e.from);
  }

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

  const spineSet = new Set(spine);

  /** Collects the full linear dead-end chain starting from a branch neighbor off a spine node. */
  const collectBranchChain = (spineKey: string, firstBranchKey: string): string[] => {
    const chain: string[] = [firstBranchKey];
    const visited = new Set<string>([spineKey, firstBranchKey]);
    let cur = firstBranchKey;
    while (true) {
      const next = (adj.get(cur) ?? []).find(
        (nKey) => !visited.has(nKey) && !spineSet.has(nKey) && nodeMap.get(nKey)?.isDeadEnd
      );
      if (!next) break;
      visited.add(next);
      chain.push(next);
      cur = next;
    }
    return chain;
  };

  const pushBranchDetour = (junctionKey: string, firstBranchKey: string): void => {
    const chain = collectBranchChain(junctionKey, firstBranchKey);
    const junctionNode = nodeMap.get(junctionKey)!;
    // Walk out along the entire dead-end branch (can include multi-hop stairs & wrong turns)
    for (let b = 0; b < chain.length; b += 1) {
      const bKey = chain[b];
      const bNode = nodeMap.get(bKey)!;
      const isTip = b === chain.length - 1;
      route.push({
        floorIndex: placement.floorIndex,
        nodeKey: bKey,
        pos: transformPoint(bNode.pos, placement.anchorPos, placement.quarterTurns),
        pauseSeconds: isTip ? (bNode.isCliffTip ? 1.05 : 0.75) : 0,
        pauseKind: isTip ? 'cliff' : undefined,
        isLandmark: false,
      });
    }
    // Backtrack step-by-step from the cliff tip back to the spine junction
    for (let b = chain.length - 2; b >= 0; b -= 1) {
      const bKey = chain[b];
      const bNode = nodeMap.get(bKey)!;
      route.push({
        floorIndex: placement.floorIndex,
        nodeKey: bKey,
        pos: transformPoint(bNode.pos, placement.anchorPos, placement.quarterTurns),
        pauseSeconds: 0,
        isLandmark: false,
      });
    }
    route.push({
      floorIndex: placement.floorIndex,
      nodeKey: junctionKey,
      pos: transformPoint(junctionNode.pos, placement.anchorPos, placement.quarterTurns),
      pauseSeconds: 0,
      isLandmark: Boolean(junctionNode.isLandmark),
    });
  };

  const route: ClimbWaypoint[] = [];
  for (let i = 0; i < spine.length; i += 1) {
    const key = spine[i];
    const node = nodeMap.get(key);
    if (!node) continue;

    // Skip duplicating `entry` on floor > 0 because previous floor's `exit` is at the exact same world pos
    if (!(i === 0 && placement.floorIndex > 0)) {
      route.push({
        floorIndex: placement.floorIndex,
        nodeKey: key,
        pos: transformPoint(node.pos, placement.anchorPos, placement.quarterTurns),
        pauseSeconds: 0,
        isLandmark: Boolean(node.isLandmark),
      });
    }

    const deadEnds = (adj.get(key) ?? []).filter((nKey) => !spineSet.has(nKey) && nodeMap.get(nKey)?.isDeadEnd);
    if (exploreAllDeadEnds) {
      for (const sideKey of deadEnds) {
        pushBranchDetour(key, sideKey);
      }
    } else if (deadEnds.length > 0 && !(node.triggersBridge && bridgeAlreadyConnected) && rng() < 0.62) {
      const sideKey = deadEnds[Math.floor(rng() * deadEnds.length)];
      pushBranchDetour(key, sideKey);
    }

    // Annotate the trailing junction waypoint in place (no duplicate consecutive waypoint!)
    if (node.triggersBridge && !bridgeAlreadyConnected) {
      const last = route[route.length - 1];
      if (last && last.floorIndex === placement.floorIndex && last.nodeKey === key) {
        last.pauseSeconds = 0.9;
        last.pauseKind = 'bridge';
        last.triggersBridge = true;
      } else {
        route.push({
          floorIndex: placement.floorIndex,
          nodeKey: key,
          pos: transformPoint(node.pos, placement.anchorPos, placement.quarterTurns),
          pauseSeconds: 0.9,
          pauseKind: 'bridge',
          triggersBridge: true,
          isLandmark: Boolean(node.isLandmark),
        });
      }
    }
  }

  return route;
}

/**
 * Safely prunes an upcoming drawbridge pause and unstarted dead-end detour on `floorIndex`
 * when a visitor manually lowers the drawbridge ahead of the traveler.
 * Never alters an active in-progress detour segment (index 0) so the traveler never teleports.
 */
export function pruneDetourWhenBridgeConnected(
  queue: ClimbWaypoint[],
  floorIndex: number
): ClimbWaypoint[] {
  if (queue.length === 0) return queue;
  // Find the bridge junction waypoint for this floor in the remaining queue
  const bridgeIdx = queue.findIndex((wp) => wp.floorIndex === floorIndex && wp.triggersBridge);
  if (bridgeIdx === -1) return queue;

  const firstMidIdx = queue.findIndex(
    (wp, idx) => idx <= bridgeIdx && wp.floorIndex === floorIndex && wp.nodeKey === queue[bridgeIdx].nodeKey
  );

  // If the traveler hasn't entered the detour yet (firstMidIdx > 0 or firstMidIdx === bridgeIdx),
  // collapse `firstMidIdx..bridgeIdx` into a single smooth pass-through junction with zero pause!
  const result: ClimbWaypoint[] = [];
  for (let i = 0; i < queue.length; i += 1) {
    if (firstMidIdx > 0 && i > firstMidIdx && i <= bridgeIdx) {
      continue;
    }
    if (i === firstMidIdx && firstMidIdx > 0) {
      result.push({
        ...queue[i],
        pauseSeconds: 0,
        pauseKind: undefined,
        triggersBridge: false,
      });
      continue;
    }
    if (i === bridgeIdx) {
      result.push({
        ...queue[i],
        pauseSeconds: 0,
        pauseKind: undefined,
        triggersBridge: false,
      });
      continue;
    }
    result.push(queue[i]);
  }
  return result;
}
