import * as THREE from 'three';
import type { AABB, CardinalDir, FloorTemplateDef, StairSpec } from '../src/templates';
import {
  boxesOverlap3D,
  oppositeDir,
  planFloorClimbRoute,
  rotateDir,
  transformBox,
  type FloorPlacement,
} from '../src/tower';
import type { Vec3 } from '../src/types';

export interface PhysicsViolation {
  rule: string;
  message: string;
}

export interface TravelerCapsule {
  radius: number;
  footClearance: number;
  headHeight: number;
}

export const DEFAULT_TRAVELER_CAPSULE: TravelerCapsule = {
  radius: 0.19,
  // Standard CharacterController stepOffset clearance: riser (0.20) + radius * slope (0.19 * 0.80) = 0.352
  footClearance: 0.38,
  headHeight: 0.96,
};

function buildPlacedFloorWorldData(
  template: FloorTemplateDef,
  placement: FloorPlacement,
  includeEntrySlab: boolean
): { boxes: AABB[]; stairs: StairSpec[] } {
  const dummyMat = new THREE.MeshBasicMaterial();
  const group = new THREE.Group();
  const disposables: Array<{ dispose(): void }> = [];
  const res = template.buildGeometry(
    group,
    { stoneMat: dummyMat, accentMat: dummyMat, windowMat: dummyMat },
    disposables,
    includeEntrySlab
  );
  for (const d of disposables) d.dispose();
  dummyMat.dispose();

  return {
    boxes: res.boxes.map((b) => transformBox(b, placement.anchorPos, placement.quarterTurns)),
    stairs: res.stairs,
  };
}

function cardinalFromDelta(dx: number, dz: number): CardinalDir {
  if (Math.abs(dx) >= Math.abs(dz)) return dx >= 0 ? '+X' : '-X';
  return dz >= 0 ? '+Z' : '-Z';
}

/**
 * Lightweight verification-only 3D physics & architectural rules verifier (zero runtime cost).
 * Validates a sequence of Socket + Rotation placed Möbius ribbon modules against:
 *   Rule 1: Swept traveler capsule headroom & body collision across every segment (including all dead-ends)
 *   Rule 2: Continuous solid ground support beneath traveler's feet (no floating, no sinking)
 *   Rule 3: Socket + Rotation port exclusivity (no 180° double-back over incoming stairs)
 *   Rule 4: Stair geometry (strictly orthogonal, architectural slope <= 0.85, tread >= 0.22)
 *   Rule 5: Inter-floor solid AABB zero-clipping across all placed floors
 */
export function verifyPlacedTowerPhysics(
  templates: FloorTemplateDef[],
  placements: FloorPlacement[],
  capsule: TravelerCapsule = DEFAULT_TRAVELER_CAPSULE
): PhysicsViolation[] {
  const violations: PhysicsViolation[] = [];
  const floorData = placements.map((placement, idx) => {
    const tpl = templates[placement.templateIndex];
    return {
      tpl,
      placement,
      ...buildPlacedFloorWorldData(tpl, placement, idx === 0),
    };
  });

  const allBoxes = floorData.flatMap((f) => f.boxes);
  const walkableBoxes = allBoxes.filter((b) => b.walkable !== false);

  // Rule 4: Stair geometry & orthogonal edges
  for (const f of floorData) {
    for (const stair of f.stairs) {
      const dx = Math.abs(stair.to[0] - stair.from[0]);
      const dy = Math.abs(stair.to[1] - stair.from[1]);
      const dz = Math.abs(stair.to[2] - stair.from[2]);
      if (dx > 0.001 && dz > 0.001) {
        violations.push({
          rule: 'R4-ORTHOGONAL-STAIR',
          message: `Floor ${f.placement.floorIndex} (${f.tpl.id}) has diagonal stair`,
        });
      }
      const run = Math.max(dx, dz);
      const tread = run / stair.steps;
      const slope = dy / Math.max(run, 0.001);
      if (slope > 0.85) {
        violations.push({
          rule: 'R4-STAIR-SLOPE',
          message: `Floor ${f.placement.floorIndex} (${f.tpl.id}) stair slope ${slope.toFixed(2)} exceeds 0.85`,
        });
      }
      if (tread < 0.22) {
        violations.push({
          rule: 'R4-STAIR-TREAD',
          message: `Floor ${f.placement.floorIndex} (${f.tpl.id}) tread ${tread.toFixed(2)} < 0.22`,
        });
      }
    }
  }

  // Rule 5: Inter-floor solid AABB overlap (check every floor against subsequent 2 floors)
  for (let i = 0; i < floorData.length; i += 1) {
    for (let j = i + 1; j < Math.min(floorData.length, i + 3); j += 1) {
      for (const a of floorData[i].boxes) {
        for (const b of floorData[j].boxes) {
          if (boxesOverlap3D(a, b, 0.025)) {
            violations.push({
              rule: 'R5-INTERFLOOR-AABB',
              message: `Floor ${i} (${floorData[i].tpl.id}:${a.tag}) clips Floor ${j} (${floorData[j].tpl.id}:${b.tag})`,
            });
          }
        }
      }
    }
  }

  // Rule 3: Template socket metadata consistency + Socket + Rotation port exclusivity & flush continuity
  for (const f of floorData) {
    const nodeMap = new Map(f.tpl.nodes.map((n) => [n.key, n]));
    const entryNode = nodeMap.get('entry');
    const exitNode = nodeMap.get('exit');
    const entryEdge = f.tpl.edges.find((e) => e.from === 'entry' || e.to === 'entry');
    const exitEdge = f.tpl.edges.find((e) => e.to === 'exit' || e.from === 'exit');
    if (entryNode && entryEdge) {
      const nextKey = entryEdge.from === 'entry' ? entryEdge.to : entryEdge.from;
      const nextNode = nodeMap.get(nextKey);
      if (nextNode) {
        const actualEntryDir = cardinalFromDelta(nextNode.pos.x - entryNode.pos.x, nextNode.pos.z - entryNode.pos.z);
        if (actualEntryDir !== f.tpl.entryDir) {
          violations.push({
            rule: 'R3-METADATA-MISMATCH',
            message: `${f.tpl.id} entryDir=${f.tpl.entryDir} disagrees with graph edge ${actualEntryDir}`,
          });
        }
      }
    }
    if (exitNode && exitEdge) {
      const prevKey = exitEdge.to === 'exit' ? exitEdge.from : exitEdge.to;
      const prevNode = nodeMap.get(prevKey);
      if (prevNode) {
        const actualExitDir = cardinalFromDelta(exitNode.pos.x - prevNode.pos.x, exitNode.pos.z - prevNode.pos.z);
        if (actualExitDir !== f.tpl.exitDir) {
          violations.push({
            rule: 'R3-METADATA-MISMATCH',
            message: `${f.tpl.id} exitDir=${f.tpl.exitDir} disagrees with graph edge ${actualExitDir}`,
          });
        }
      }
      if (Math.abs(exitNode.pos.y - f.tpl.rise) > 0.001) {
        violations.push({
          rule: 'R3-METADATA-MISMATCH',
          message: `${f.tpl.id} rise=${f.tpl.rise} disagrees with exit.y=${exitNode.pos.y}`,
        });
      }
    }
  }

  for (let i = 0; i < floorData.length - 1; i += 1) {
    const prev = floorData[i];
    const next = floorData[i + 1];
    const gap = Math.hypot(
      prev.placement.exitPos.x - next.placement.anchorPos.x,
      prev.placement.exitPos.y - next.placement.anchorPos.y,
      prev.placement.exitPos.z - next.placement.anchorPos.z
    );
    if (gap > 0.001) {
      violations.push({
        rule: 'R3-SOCKET-DISCONTINUITY',
        message: `Floor ${i}->${i + 1} socket gap ${gap.toFixed(4)}`,
      });
    }
    const nextEntryDir = rotateDir(next.tpl.entryDir, next.placement.quarterTurns);
    if (nextEntryDir === oppositeDir(prev.placement.exitDir)) {
      violations.push({
        rule: 'R3-LANDING-PORT-CONFLICT',
        message: `Connector Floor ${i}->${i + 1} (${prev.tpl.id}->${next.tpl.id}) doubles back over ${prev.placement.exitDir}`,
      });
    }
  }

  // Rule 1 & Rule 2: Step-by-step physical capsule sweep along ALL routes (including all dead-end branches!)
  const waypoints: Vec3[] = [];
  for (let i = 0; i < floorData.length; i += 1) {
    const route = planFloorClimbRoute(floorData[i].tpl, floorData[i].placement, () => 0.0, true);
    for (const wp of route) {
      waypoints.push(wp.pos);
    }
  }

  for (let s = 0; s < waypoints.length - 1; s += 1) {
    const p0 = waypoints[s];
    const p1 = waypoints[s + 1];
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z);
    const samples = Math.max(Math.ceil(dist / 0.1), 2);

    for (let k = 0; k <= samples; k += 1) {
      const t = k / samples;
      const x = p0.x + (p1.x - p0.x) * t;
      const y = p0.y + (p1.y - p0.y) * t;
      const z = p0.z + (p1.z - p0.z) * t;

      // Rule 1: Capsule body/headroom collision check
      const bodyBox: AABB = {
        minX: x - capsule.radius,
        maxX: x + capsule.radius,
        minY: y + capsule.footClearance,
        maxY: y + capsule.headHeight,
        minZ: z - capsule.radius,
        maxZ: z + capsule.radius,
      };
      for (const solid of allBoxes) {
        if (boxesOverlap3D(bodyBox, solid, 0.03)) {
          violations.push({
            rule: 'R1-CAPSULE-COLLISION',
            message: `Traveler at (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}) collides with ${solid.tag ?? 'box'} y=[${solid.minY.toFixed(2)},${solid.maxY.toFixed(2)}]`,
          });
          return violations;
        }
      }

      // Rule 2: Ground support continuity check (downward foot probe)
      let supported = false;
      for (const floorBox of walkableBoxes) {
        if (
          x >= floorBox.minX - 0.08 &&
          x <= floorBox.maxX + 0.08 &&
          z >= floorBox.minZ - 0.08 &&
          z <= floorBox.maxZ + 0.08 &&
          floorBox.maxY >= y - 0.24 &&
          floorBox.maxY <= y + 0.22
        ) {
          supported = true;
          break;
        }
      }
      if (!supported) {
        violations.push({
          rule: 'R2-NO-GROUND-SUPPORT',
          message: `Traveler has no ground support at (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`,
        });
        return violations;
      }
    }
  }

  return violations;
}
