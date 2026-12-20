import type { Point } from '../fortress-parts';
import { model, type ArchitectureModel } from '../primitives';
import { block, type CapeMaterials } from './stonework';

export function flightParapet(
  mats: CapeMaterials,
  from: Point,
  to: Point,
  steps: number,
  width: number,
  side: -1 | 1,
): ArchitectureModel {
  const part = model();
  const [x0, y0, z0] = from;
  const [x1, y1, z1] = to;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const alongZ = Math.abs(dz) >= Math.abs(dx);
  const run = alongZ ? Math.abs(dz) : Math.abs(dx);
  const dir = (alongZ ? dz : dx) >= 0 ? 1 : -1;
  const startAxis = alongZ ? z0 : x0;
  const crossPos = (alongZ ? (x0 + x1) / 2 : (z0 + z1) / 2) + side * (width / 2 - 0.12);

  const jointClearance = 0.2;
  const span = run - jointClearance * 2;
  if (span <= 0) return part;
  const segCount = Math.max(4, Math.min(Math.max(4, steps), Math.ceil(span / 0.55)));
  const segLen = span / segCount;
  const wallT = 0.28;
  const copingT = 0.32;
  const pierT = 0.34;
  const copingH = 0.09;
  const skirtDepth = 0.42;
  const maxAboveGrade = 0.82;

  const gradeAt = (dist: number): number => y0 + ((y1 - y0) * dist) / Math.max(run, 1e-4);
  const place = (
    name: string,
    len: number,
    h: number,
    thick: number,
    axisCenter: number,
    baseY: number,
    mat: CapeMaterials[keyof CapeMaterials],
  ): void => {
    const size: Point = alongZ ? [thick, h, len] : [len, h, thick];
    const y = baseY + h / 2;
    const pos: Point = alongZ ? [crossPos, y, axisCenter] : [axisCenter, y, crossPos];
    block(part, name, size, pos, mat);
  };

  for (let i = 0; i < segCount; i++) {
    const d0 = jointClearance + i * segLen;
    const d1 = d0 + segLen;
    const axisCenter = startAxis + dir * ((d0 + d1) / 2);
    const lowGrade = Math.min(gradeAt(d0), gradeAt(d1));
    const baseY = lowGrade - skirtDepth;
    const topY = lowGrade + maxAboveGrade;
    const bodyH = topY - copingH - baseY;

    place('stair parapet wall', segLen, bodyH, wallT, axisCenter, baseY, mats.stoneMat);
    place('stair parapet coping', segLen, copingH, copingT, axisCenter, topY - copingH, mats.accentMat);

    const isPier = i === 0 || i === segCount - 1 || (segCount >= 7 && i === Math.floor(segCount / 2));
    if (isPier) {
      const pierLen = Math.min(0.32, segLen * 0.6);
      const pierTop = lowGrade + maxAboveGrade + 0.02;
      const pierBase = baseY - 0.012;
      place('stair parapet pier', pierLen, pierTop - copingH - pierBase, pierT, axisCenter, pierBase, mats.stoneMat);
      place('stair parapet pier cap', pierLen, copingH, pierT, axisCenter, pierTop - copingH, mats.accentMat);
    }
  }

  return part;
}
