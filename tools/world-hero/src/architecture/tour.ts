export interface TourPoint {
  x: number;
  y: number;
  z: number;
}

export interface TourSample {
  position: TourPoint;
  progress: number;
  heading: number;
  finished: boolean;
}

export interface Tour {
  readonly duration: number;
  sample(seconds: number): TourSample;
}

const TOUR_SPEED = 1.15;
const DUPLICATE_EPSILON = 1e-9;
const HORIZONTAL_EPSILON_SQ = 1e-12;

function clonePoint(point: TourPoint): TourPoint {
  return { x: point.x, y: point.y, z: point.z };
}

function horizontalYaw(dx: number, dz: number): number | null {
  if (dx * dx + dz * dz <= HORIZONTAL_EPSILON_SQ) {
    return null;
  }
  // Three.js Y-up yaw where 0 radians faces +Z.
  return Math.atan2(dx, dz);
}

export function createTour(points: readonly TourPoint[]): Tour {
  // Consecutive duplicates are removed so every segment has strictly positive length.
  const waypoints: TourPoint[] = [];
  for (const point of points) {
    const prev = waypoints[waypoints.length - 1];
    if (
      prev === undefined ||
      Math.hypot(point.x - prev.x, point.y - prev.y, point.z - prev.z) > DUPLICATE_EPSILON
    ) {
      waypoints.push(clonePoint(point));
    }
  }

  if (waypoints.length <= 1) {
    const anchor = waypoints[0] ?? { x: 0, y: 0, z: 0 };
    return {
      duration: 0,
      sample(): TourSample {
        return {
          position: clonePoint(anchor),
          progress: 1,
          heading: 0,
          finished: true,
        };
      },
    };
  }

  const segmentCount = waypoints.length - 1;
  // Strictly increasing cumulative arc lengths; cumulativeLengths[0] === 0.
  const cumulativeLengths = new Array<number>(waypoints.length);
  const rawHeadings = new Array<number | null>(segmentCount);
  cumulativeLengths[0] = 0;

  let firstHorizontalHeading = 0;
  let foundHorizontalHeading = false;

  for (let i = 0; i < segmentCount; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;

    cumulativeLengths[i + 1] = cumulativeLengths[i] + Math.hypot(dx, dy, dz);

    const yaw = horizontalYaw(dx, dz);
    rawHeadings[i] = yaw;
    if (!foundHorizontalHeading && yaw !== null) {
      firstHorizontalHeading = yaw;
      foundHorizontalHeading = true;
    }
  }

  // Vertical-only segments inherit the nearest prior horizontal heading (or first horizontal heading).
  const segmentHeadings = new Array<number>(segmentCount);
  let lastHeading = firstHorizontalHeading;
  for (let i = 0; i < segmentCount; i++) {
    const yaw = rawHeadings[i];
    if (yaw !== null) {
      lastHeading = yaw;
    }
    segmentHeadings[i] = lastHeading;
  }

  const totalLength = cumulativeLengths[segmentCount];
  const duration = totalLength / TOUR_SPEED;
  const finalWaypoint = waypoints[segmentCount];
  const finalHeading = segmentHeadings[segmentCount - 1];

  return {
    duration,
    sample(seconds: number): TourSample {
      // Non-finite NaN / -Infinity and negative times clamp to 0; +Infinity clamps to duration.
      const clampedTime =
        Number.isNaN(seconds) || seconds <= 0
          ? 0
          : seconds >= duration
            ? duration
            : seconds;

      // Retain final overlook and arrival heading instead of wrapping.
      if (clampedTime >= duration) {
        return {
          position: clonePoint(finalWaypoint),
          progress: 1,
          heading: finalHeading,
          finished: true,
        };
      }

      const distance = clampedTime * TOUR_SPEED;

      // Invariant: cumulativeLengths[low] <= distance < cumulativeLengths[low + 1].
      let low = 0;
      let high = segmentCount - 1;
      while (low < high) {
        const mid = (low + high + 1) >>> 1;
        if (cumulativeLengths[mid] <= distance) {
          low = mid;
        } else {
          high = mid - 1;
        }
      }

      const segStart = cumulativeLengths[low];
      const segLength = cumulativeLengths[low + 1] - segStart;
      const t = Math.min(1, Math.max(0, (distance - segStart) / segLength));

      const a = waypoints[low];
      const b = waypoints[low + 1];

      return {
        position: {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: a.z + (b.z - a.z) * t,
        },
        progress: Math.min(1, distance / totalLength),
        heading: segmentHeadings[low],
        finished: false,
      };
    },
  };
}
