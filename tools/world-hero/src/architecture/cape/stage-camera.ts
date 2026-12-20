import { chapters, type Shot } from './viewpoints';
import type { CapeChapter } from './site';

type Vec3 = [number, number, number];

interface StageTrack {
  start: Shot;
  end: Shot;
}

const stageTracks: Record<CapeChapter, StageTrack> = {
  bridge: {
    start: chapters.bridge.shot,
    end: { eye: [14, 15, 43], target: [0.7, 5.4, 3.5], height: 34 },
  },
  gate: {
    start: chapters.gate.shot,
    end: { eye: [20, 25, 0.7], target: [0.0, 3.1, 10.2], height: 21 },
  },
  service: {
    start: { eye: [31.6, 16.5, 8.3], target: [-7.9, 2.1, 8.3], height: 15.5 },
    end: { eye: [28.5, 23.1, 8.3], target: [-7.9, 2.4, 8.3], height: 14 },
  },
  climb: {
    start: chapters.climb.shot,
    end: { eye: [-39, 24, 17], target: [-9.5, 4.2, 0.2], height: 16.5 },
  },
  court: {
    start: { eye: [-2, 34.8, 28.3], target: [-2.0, 7.8, -3.9], height: 26 },
    end: { eye: [-2, 40, 23.1], target: [-1.2, 8.0, -5.5], height: 24 },
  },
  hall: {
    start: { eye: [3.44, 6.22, -9.05], target: [-0.12, 6.34, -15.8], height: 13, interior: true },
    end: { eye: [2.4, 6.5, -10.85], target: [1.8, 6.2, -14.2], height: 12.2, interior: true },
  },
  residence: {
    start: { eye: [18.6, 32.3, -39.1], target: [10.3, 5.3, -8], height: 24 },
    end: { eye: [17.3, 37.5, -34.1], target: [10.3, 5.6, -8.5], height: 22 },
  },
  watch: {
    start: { eye: [45, 22, -25], target: [8.1, 7.2, -23.7], height: 23 },
    end: { eye: [34, 38, -26], target: [8.1, 8.5, -23.7], height: 21 },
  },
};

function clamp01(value: number): number {
  return Number.isNaN(value) ? 0 : Math.min(1, Math.max(0, value));
}

function smoothstep(t: number): number {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function stageCamera(chapter: CapeChapter, progress: number): Shot {
  const { start, end } = stageTracks[chapter];
  const t = smoothstep(progress);
  const shot: Shot = {
    eye: lerpVec3(start.eye, end.eye, t),
    target: lerpVec3(start.target, end.target, t),
    height: lerp(start.height, end.height, t),
  };
  if (start.interior) {
    shot.interior = true;
  }
  return shot;
}
