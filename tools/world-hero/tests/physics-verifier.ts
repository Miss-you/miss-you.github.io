import * as THREE from 'three';
import { FLOOR_HEIGHT, type AABB, type FloorTemplateDef, type StairSpec } from '../src/templates';
import { planFloorClimbRoute, transformLocalPos } from '../src/tower';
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

export function toWorldBox(box: AABB, floorIndex: number): AABB {
  const flipped = floorIndex % 2 === 1;
  const yOff = floorIndex * FLOOR_HEIGHT;
  return {
    minX: flipped ? -box.maxX : box.minX,
    maxX: flipped ? -box.minX : box.maxX,
    minY: box.minY + yOff,
    maxY: box.maxY + yOff,
    minZ: flipped ? -box.maxZ : box.minZ,
    maxZ: flipped ? -box.minZ : box.maxZ,
    tag: box.tag,
    walkable: box.walkable,
  };
}

export function boxesOverlap(a: AABB, b: AABB, eps = 0.02): boolean {
  return (
    a.minX < b.maxX - eps &&
    a.maxX > b.minX + eps &&
    a.minY < b.maxY - eps &&
    a.maxY > b.minY + eps &&
    a.minZ < b.maxZ - eps &&
    a.maxZ > b.minZ + eps
  );
}

function buildFloorWorldBoxes(template: FloorTemplateDef, floorIndex: number): {
  boxes: AABB[];
  stairs: StairSpec[];
} {
  const dummyMat = new THREE.MeshBasicMaterial();
  const dummyDome = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const group = new THREE.Group();
  const disposables: Array<{ dispose(): void }> = [];
  const res = template.buildGeometry(
    group,
    { stoneMat: dummyMat, accentMat: dummyMat, windowMat: dummyMat },
    dummyDome,
    disposables
  );
  for (const d of disposables) d.dispose();
  dummyMat.dispose();
  dummyDome.dispose();

  return {
    boxes: res.boxes.map((b) => toWorldBox(b, floorIndex)),
    stairs: res.stairs,
  };
}

function directionFromDelta(dx: number, dz: number): '+X' | '-X' | '+Z' | '-Z' {
  if (Math.abs(dx) >= Math.abs(dz)) return dx >= 0 ? '+X' : '-X';
  return dz >= 0 ? '+Z' : '-Z';
}

function oppositeDir(dir: '+X' | '-X' | '+Z' | '-Z'): '+X' | '-X' | '+Z' | '-Z' {
  if (dir === '+X') return '-X';
  if (dir === '-X') return '+X';
  if (dir === '+Z') return '-Z';
  return '+Z';
}

/**
 * Lightweight verification-only 3D physics & architectural rules verifier (zero runtime cost).
 * Validates:
 *   Rule 1: Swept traveler capsule headroom & body collision across every segment of the stacked tower
 *   Rule 2: Continuous solid ground support beneath traveler's feet (no floating, no sinking)
 *   Rule 3: Landing port exclusivity & no doubling back over incoming stairs (1 stair per landing side)
 *   Rule 4: Stair geometry (strictly orthogonal, architectural slope <= 0.85, tread >= 0.22)
 *   Rule 5: Inter-floor solid AABB zero-clipping
 */
export function verifyStackedFloorsPhysics(
  templates: FloorTemplateDef[],
  capsule: TravelerCapsule = DEFAULT_TRAVELER_CAPSULE
): PhysicsViolation[] {
  const violations: PhysicsViolation[] = [];
  const floorData = templates.map((tpl, idx) => ({
    tpl,
    floorIndex: idx,
    ...buildFloorWorldBoxes(tpl, idx),
  }));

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
          message: `Floor ${f.floorIndex} (${f.tpl.id}) has diagonal stair`,
        });
      }
      const run = Math.max(dx, dz);
      const tread = run / stair.steps;
      const slope = dy / Math.max(run, 0.001);
      if (slope > 0.85) {
        violations.push({
          rule: 'R4-STAIR-SLOPE',
          message: `Floor ${f.floorIndex} (${f.tpl.id}) stair slope ${slope.toFixed(2)} exceeds 0.85`,
        });
      }
      if (tread < 0.22) {
        violations.push({
          rule: 'R4-STAIR-TREAD',
          message: `Floor ${f.floorIndex} (${f.tpl.id}) tread ${tread.toFixed(2)} < 0.22`,
        });
      }
    }
  }

  // Rule 5: Inter-floor solid AABB overlap
  for (let i = 0; i < floorData.length - 1; i += 1) {
    for (const a of floorData[i].boxes) {
      for (const b of floorData[i + 1].boxes) {
        if (boxesOverlap(a, b, 0.025)) {
          violations.push({
            rule: 'R5-INTERFLOOR-AABB',
            message: `Floor ${i} (${floorData[i].tpl.id}:${a.tag}) clips Floor ${i + 1} (${floorData[i + 1].tpl.id}:${b.tag})`,
          });
        }
      }
    }
  }

  // Rule 3: Connector landing port exclusivity (arriving stair & departing stair cannot share the same side!)
  for (let i = 0; i < floorData.length - 1; i += 1) {
    const prev = floorData[i];
    const next = floorData[i + 1];
    const prevEdgeToExit = prev.tpl.edges.find((e) => e.to === 'exit' || e.from === 'exit');
    const nextEdgeFromEntry = next.tpl.edges.find((e) => e.from === 'entry' || e.to === 'entry');
    if (prevEdgeToExit && nextEdgeFromEntry) {
      const prevNodeMap = new Map(prev.tpl.nodes.map((n) => [n.key, n]));
      const nextNodeMap = new Map(next.tpl.nodes.map((n) => [n.key, n]));
      const prevOtherKey = prevEdgeToExit.to === 'exit' ? prevEdgeToExit.from : prevEdgeToExit.to;
      const nextOtherKey = nextEdgeFromEntry.from === 'entry' ? nextEdgeFromEntry.to : nextEdgeFromEntry.from;

      const prevOther = transformLocalPos(prevNodeMap.get(prevOtherKey)!.pos, i);
      const prevExit = transformLocalPos(prevNodeMap.get('exit')!.pos, i);
      const nextEntry = transformLocalPos(nextNodeMap.get('entry')!.pos, i + 1);
      const nextOther = transformLocalPos(nextNodeMap.get(nextOtherKey)!.pos, i + 1);

      const incomingSide = oppositeDir(directionFromDelta(prevExit.x - prevOther.x, prevExit.z - prevOther.z));
      const outgoingSide = directionFromDelta(nextOther.x - nextEntry.x, nextOther.z - nextEntry.z);

      if (incomingSide === outgoingSide) {
        violations.push({
          rule: 'R3-LANDING-PORT-CONFLICT',
          message: `Connector at Floor ${i}->${i + 1} (${prev.tpl.id}->${next.tpl.id}) doubles back over ${incomingSide} side (blocks headroom!)`,
        });
      }
    }
  }

  // Rule 1 & Rule 2: Step-by-step physical capsule sweep along ALL routes (including dead-end detours!)
  const waypoints: Vec3[] = [];
  for (let i = 0; i < templates.length; i += 1) {
    // Pass rng = () => 0.0 to force exploring every dead-end branch too!
    const route = planFloorClimbRoute(templates[i], i, () => 0.0);
    for (const wp of route) {
      // The very last floor's `exit` slab belongs to the unspawned floor `templates.length`
      if (i === templates.length - 1 && wp.nodeKey === 'exit') continue;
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
        if (boxesOverlap(bodyBox, solid, 0.03)) {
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
