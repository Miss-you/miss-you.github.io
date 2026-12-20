export interface Point {
  x: number;
  y: number;
  z: number;
}

export interface Shot {
  eye: Point;
  target: Point;
  span: number;
}

export interface CameraPreset {
  readonly id: string;
  readonly eye0: Point;
  readonly eye1: Point;
  readonly target0: Point;
  readonly target1: Point;
  readonly span0: number;
  readonly span1: number;
  readonly follow: number;
  readonly followMax: number;
}

export const CAMERAS: readonly CameraPreset[] = [
  {
    id: 'bridge-reveal',
    eye0: { x: -16.0, y: 12.0, z: 33.0 },
    eye1: { x: -13.0, y: 11.0, z: 29.0 },
    target0: { x: 0.0, y: 2.5, z: 6.0 },
    target1: { x: 0.0, y: 2.8, z: 4.0 },
    span0: 26.0,
    span1: 23.0,
    follow: 0.2,
    followMax: 1.8,
  },
  {
    id: 'gate-approach',
    eye0: { x: 3.2, y: 5.2, z: 20.5 },
    eye1: { x: 5.3, y: 6.0, z: 18.0 },
    target0: { x: 0.8, y: 3.4, z: 6.8 },
    target1: { x: 2.8, y: 3.2, z: 5.4 },
    span0: 15.0,
    span1: 14.0,
    follow: 0.25,
    followMax: 1.5,
  },
  {
    id: 'east-cliff',
    eye0: { x: 23.5, y: 7.5, z: 9.5 },
    eye1: { x: 24.5, y: 9.5, z: 1.5 },
    target0: { x: 7.4, y: 1.8, z: 3.4 },
    target1: { x: 6.8, y: 3.2, z: -0.6 },
    span0: 16.0,
    span1: 15.0,
    follow: 0.25,
    followMax: 1.5,
  },
  {
    id: 'terrace-court',
    eye0: { x: 16.5, y: 16.5, z: 12.5 },
    eye1: { x: 12.5, y: 17.5, z: 11.0 },
    target0: { x: 2.2, y: 3.0, z: -1.5 },
    target1: { x: -1.6, y: 3.2, z: -3.8 },
    span0: 18.0,
    span1: 17.5,
    follow: 0.22,
    followMax: 1.6,
  },
  {
    id: 'west-keep',
    eye0: { x: -21.5, y: 12.0, z: -14.5 },
    eye1: { x: -18.5, y: 14.5, z: -19.5 },
    target0: { x: -3.2, y: 4.5, z: -7.2 },
    target1: { x: -0.2, y: 6.2, z: -10.4 },
    span0: 19.0,
    span1: 18.0,
    follow: 0.22,
    followMax: 1.6,
  },
  {
    id: 'summit-overview',
    eye0: { x: 11.5, y: 18.5, z: -23.5 },
    eye1: { x: 21.5, y: 23.5, z: -27.5 },
    target0: { x: 1.5, y: 4.0, z: -4.5 },
    target1: { x: 0.5, y: 1.8, z: 3.1 },
    span0: 21.0,
    span1: 35.0,
    follow: 0.16,
    followMax: 1.4,
  },
] as const;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const smooth = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpPoint = (a: Point, b: Point, t: number): Point => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  z: lerp(a.z, b.z, t),
});

export function shotAt(index: number, progress: number, visitor: Point): Shot {
  const preset = CAMERAS[clamp(Math.floor(index), 0, CAMERAS.length - 1)];
  const t = smooth(clamp(progress, 0, 1));
  const eye = lerpPoint(preset.eye0, preset.eye1, t);
  const base = lerpPoint(preset.target0, preset.target1, t);

  const dx = (visitor.x - base.x) * preset.follow;
  const dy = (visitor.y - base.y) * preset.follow * 0.5;
  const dz = (visitor.z - base.z) * preset.follow;
  const len = Math.hypot(dx, dy, dz);
  const scale = len > preset.followMax ? preset.followMax / len : 1;

  return {
    eye,
    target: { x: base.x + dx * scale, y: base.y + dy * scale, z: base.z + dz * scale },
    span: lerp(preset.span0, preset.span1, t),
  };
}
