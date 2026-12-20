import type { CapeChapter } from './site';
import type { Tour } from '../tour';
import type { Point } from '../fortress-parts';
import { sectionAt, type MainWalk } from './walks';

const eyeHeight = 1.53;

const lookLift: Record<CapeChapter, number> = {
  bridge: 0.88, gate: 0.55, service: 0.09, climb: 0.18, court: 0.65, hall: 0.46, residence: 0.23, watch: 0.03,
};

export function walkCamera(tour: Tour, elapsed: number, chapter: CapeChapter,
  options: { finishAt?: Point; lift?: number } = {}) {
  const { finishAt, lift = lookLift[chapter] } = options;
  const time = Math.min(elapsed, tour.duration);
  const { position, heading } = tour.sample(time);
  const before = tour.sample(time - 0.48).position;
  const ahead = tour.sample(time + 1.85).position;
  const dx = ahead.x - before.x;
  const dz = ahead.z - before.z;
  const direction = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dx, dz) : heading;
  const settle = finishAt ? 1.7 : chapter === 'watch' ? 2.3 : 0;
  const amount = settle ? Math.max(0, Math.min(1, 1 - (tour.duration - time) / settle)) : 0;
  const blend = amount * amount * (3 - 2 * amount);
  const eye: Point = [position.x, position.y + eyeHeight, position.z];
  const goalYaw = finishAt ? Math.atan2(finishAt[0] - eye[0], finishAt[2] - eye[2]) : Math.PI * 0.83;
  const yaw = direction + shortestYaw(direction, goalYaw) * blend;
  const look = lift + (ahead.y - position.y) * 0.85;
  const goalPitch = finishAt ? finishAt[1] - eye[1] : look;
  const distance = finishAt && blend > 0
    ? 3.8 * (1 - blend) + Math.hypot(finishAt[0] - eye[0], finishAt[2] - eye[2]) * blend
    : 3.8;
  const target: Point = [
    eye[0] + Math.sin(yaw) * distance,
    eye[1] + look * (1 - blend) + goalPitch * blend,
    eye[2] + Math.cos(yaw) * distance,
  ];
  return { eye, target };
}

export function mainWalkCamera(walk: MainWalk, elapsed: number) {
  const chapter = walk.sections[sectionAt(walk, elapsed)].id;
  const window = 0.72;
  const previous = sectionAt(walk, elapsed - window);
  const next = sectionAt(walk, elapsed + window);
  if (previous === next) return walkCamera(walk.tour, elapsed, chapter);
  const seam = walk.sections[next].start;
  const t = Math.min(1, Math.max(0, (elapsed - seam + window) / (2 * window)));
  const blend = t * t * (3 - 2 * t);
  const start = lookLift[walk.sections[previous].id];
  const end = lookLift[walk.sections[next].id];
  return walkCamera(walk.tour, elapsed, chapter, { lift: start + (end - start) * blend });
}

function shortestYaw(from: number, to: number) {
  const difference = to - from;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}
