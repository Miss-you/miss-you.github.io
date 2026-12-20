import { createTour, type Tour, type TourPoint } from '../tour';
import type { AABB } from '../../templates';
import type { Point } from '../fortress-parts';
import type { CapeCastle, CapeChapter } from './site';

export type SideWalkId = keyof CapeCastle['serviceRoutes'];
export type WalkId = 'main' | SideWalkId;

export interface WalkSection {
  id: CapeChapter;
  start: number;
  tour: Tour;
}

export interface MainWalk {
  id: 'main';
  tour: Tour;
  duration: number;
  sections: WalkSection[];
}

export interface SideWalk {
  id: SideWalkId;
  tour: Tour;
  duration: number;
  label: string;
  description: string;
  look: CapeChapter;
  finishAt: Point;
}

export type CapeWalks = { main: MainWalk } & Record<SideWalkId, SideWalk>;

const SIDE_META: Record<SideWalkId, { label: string; description: string; look: CapeChapter }> = {
  kitchen: { label: '厨房通道', description: '从装卸廊转入厨房，门内靠墙设炉灶和备餐桌。', look: 'service' },
  archive: { label: '西崖档案通道', description: '沿礼拜堂外的西崖廊进档案塔，从低矮侧廊进入主殿。', look: 'court' },
  chancery: { label: '文书长廊', description: '从望台穿过北门，沿折廊进入上层档案室。', look: 'residence' },
};

function toPoints(route: readonly [number, number, number][]) {
  return route.map(([x, y, z]) => ({ x, y, z }));
}

function findSectionIndex(sections: readonly WalkSection[], time: number): number {
  const count = sections.length;
  if (count <= 1 || Number.isNaN(time) || time <= 0) return 0;
  if (time === Infinity) return count - 1;
  for (let i = count - 1; i >= 0; i -= 1) {
    if (time >= sections[i].start) return i;
  }
  return 0;
}

function stitchTour(sections: readonly WalkSection[], duration: number): Tour {
  return {
    duration,
    sample(time: number) {
      const clamped = Number.isNaN(time) ? 0 : Math.min(Math.max(time, 0), duration);
      const section = sections[findSectionIndex(sections, clamped)];
      const local = section.tour.sample(clamped - section.start);
      return {
        ...local,
        progress: duration > 0 ? clamped / duration : 1,
        finished: !Number.isNaN(time) && time >= duration,
      };
    },
  };
}

export function sectionAt(walk: MainWalk, time: number): number {
  return findSectionIndex(walk.sections, time);
}

export function makeWalks(castle: CapeCastle): CapeWalks {
  let duration = 0;
  const sections: WalkSection[] = castle.stages.map((stage) => {
    const tour = createTour(stage.route);
    const section: WalkSection = { id: stage.id, start: duration, tour };
    duration += tour.duration;
    return section;
  });

  const side = (id: SideWalkId): SideWalk => {
    const tour = createTour(toPoints(castle.serviceRoutes[id]));
    return { id, tour, duration: tour.duration, finishAt: castle.serviceViews[id], ...SIDE_META[id] };
  };

  return {
    main: { id: 'main', tour: stitchTour(sections, duration), duration, sections },
    kitchen: side('kitchen'),
    archive: side('archive'),
    chancery: side('chancery'),
  };
}

/** The camera glides up the slope while the visible figure lands on the actual treads. */
export function standingHeight({ x, y, z }: TourPoint, treads: readonly AABB[]) {
  let floor = y;
  for (const tread of treads) {
    if (x < tread.minX || x > tread.maxX || z < tread.minZ || z > tread.maxZ) continue;
    if (tread.maxY < floor || tread.maxY - y > 0.22) continue;
    floor = tread.maxY;
  }
  return floor;
}
