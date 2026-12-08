import type { Vec3, Waypoint } from './types';

export interface PathSample {
  pos: Vec3;
  yaw: number;
  walking: boolean;
  stepPhase: number;
}

export interface ClosedWalkPath {
  readonly totalDuration: number;
  sample(timeSeconds: number): PathSample;
}

function distance3(a: Vec3, b: Vec3): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  return Math.hypot(dx, dy, dz);
}

/**
 * Builds a closed loop walk path with optional scenic pauses at waypoints.
 * Pure math (no Three.js dependency) so movement logic can be unit-tested directly.
 */
export function createClosedWalkPath(waypoints: Waypoint[], speed = 1.65): ClosedWalkPath {
  if (waypoints.length < 2) {
    throw new Error('Closed walk path requires at least 2 waypoints');
  }
  if (speed <= 0) {
    throw new Error('Walk speed must be positive');
  }

  interface Segment {
    from: Vec3;
    to: Vec3;
    yaw: number;
    walkDuration: number;
    pauseDuration: number;
    startTime: number;
    endTime: number;
  }

  const segments: Segment[] = [];
  let cursor = 0;

  for (let i = 0; i < waypoints.length; i += 1) {
    const current = waypoints[i];
    const next = waypoints[(i + 1) % waypoints.length];
    const dist = distance3(current.pos, next.pos);
    const walkDuration = Math.max(dist / speed, 0.001);
    const pauseDuration = Math.max(current.pause ?? 0, 0);
    const yaw = Math.atan2(next.pos.x - current.pos.x, next.pos.z - current.pos.z);

    segments.push({
      from: current.pos,
      to: next.pos,
      yaw,
      walkDuration,
      pauseDuration,
      startTime: cursor,
      endTime: cursor + pauseDuration + walkDuration,
    });
    cursor += pauseDuration + walkDuration;
  }

  const totalDuration = cursor;

  return {
    totalDuration,
    sample(timeSeconds: number): PathSample {
      const wrapped = ((timeSeconds % totalDuration) + totalDuration) % totalDuration;
      for (const seg of segments) {
        if (wrapped <= seg.endTime) {
          const local = wrapped - seg.startTime;
          if (local < seg.pauseDuration) {
            return {
              pos: { ...seg.from },
              yaw: seg.yaw,
              walking: false,
              stepPhase: 0,
            };
          }
          const t = Math.min(Math.max((local - seg.pauseDuration) / seg.walkDuration, 0), 1);
          return {
            pos: {
              x: seg.from.x + (seg.to.x - seg.from.x) * t,
              y: seg.from.y + (seg.to.y - seg.from.y) * t,
              z: seg.from.z + (seg.to.z - seg.from.z) * t,
            },
            yaw: seg.yaw,
            walking: true,
            stepPhase: (local - seg.pauseDuration) * 8.5,
          };
        }
      }

      const first = segments[0];
      return {
        pos: { ...first.from },
        yaw: first.yaw,
        walking: false,
        stepPhase: 0,
      };
    },
  };
}
