import type { CapeChapter, CapePieceId } from './site';

type Vector = [number, number, number];

export interface Shot {
  eye: Vector;
  target: Vector;
  height: number;
  interior?: boolean;
}

export const views = {
  approach: { eye: [37, 29, 55], target: [1.4, 1.35, 3.2], height: 54.25 },
  plan: { eye: [0, 75, 1.61], target: [0, 0, 1.6], height: 79 },
  bridge: { eye: [-25, 12.8, 56], target: [0, 6, -3], height: 39 },
  coast: { eye: [-54, 28, -38], target: [0, 2, 1.1], height: 50.75 },
} satisfies Record<string, Shot>;

export const chapters: Record<CapeChapter, { label: string; description: string; shot: Shot }> = {
  bridge: {
    label: '跨海飞桥',
    description: '飞桥把目光引向关楼，主殿藏在关楼背后，只露出屋脊和钟塔。',
    shot: { eye: [18, 10, 49], target: [0.7, 5.2, 2], height: 37 },
  },
  gate: {
    label: '关楼入城',
    description: '两座塔夹住唯一入口。穿过门洞，向左就是供给院。',
    shot: { eye: [20, 9, 28], target: [1.8, 2.3, 10.5], height: 17 },
  },
  service: {
    label: '供给下院',
    description: '厨房、储屋和装卸廊设在低处，货物在进城后就能卸下。',
    shot: { eye: [-25, 13, 20], target: [-7.9, 2.1, 8.3], height: 13.5 },
  },
  climb: {
    label: '贴崖登阶',
    description: '石阶沿西侧山岩抬升，把关楼后的低院接到礼仪上院。',
    shot: { eye: [-34, 17, 11], target: [-9.5, 2.8, 0.8], height: 15.5 },
  },
  court: {
    label: '上院与礼拜堂',
    description: '从礼拜堂前廊进入上院，绕过蓄水池，才转向主殿正门。',
    shot: { eye: [18, 22, 19], target: [-2.0, 7.8, -3.9], height: 26 },
  },
  hall: {
    label: '主殿内部',
    description: '长桌分列中轴，尽端设礼台。参观路线穿过大厅，再从东门走向居住翼。',
    shot: { eye: [3.44, 6.22, -8.97], target: [-0.12, 6.34, -15.8], height: 13, interior: true },
  },
  residence: {
    label: '居住东翼',
    description: '内外两重居住楼错开，为主殿侧门、带顶走廊和北侧登高留出通道。',
    shot: { eye: [32, 18, -2], target: [10.3, 5.3, -8], height: 22 },
  },
  watch: {
    label: '登上望台',
    description: '最后一段石阶通往高处。低矮垛墙保留了面向海面的视野。',
    shot: { eye: [25, 22, -41], target: [8.1, 7.5, -23.7], height: 20 },
  },
};

export const pieces: Record<CapePieceId, { label: string; use: string; description: string; angle: Vector }> = {
  gate: { label: '城门与守卫塔', use: '入口与守卫', description: '深门洞对准桥面，高低两座塔守住狭窄入口。', angle: [1, .63, 2.7] },
  service: { label: '厨房与储屋', use: '卸货与供给', description: '厨房的烟囱和贴近下院的装卸廊把后勤区的尺度压得较低。', angle: [2, 1.3, 2.1] },
  chapel: { label: '礼拜堂和钟塔', use: '礼拜与报时', description: '偏置的钟塔高于主殿屋脊，侧向开放的前廊借给上院动线。', angle: [1.6, 1.1, 2.4] },
  court: { label: '上院与蓄水池', use: '集散与蓄水', description: '蓄水池压在院落一侧，留出入口之间的空地。', angle: [1.8, 2.6, -2.2] },
  hall: { label: '主殿', use: '宴饮与仪式', description: '正门通向礼台，西门接档案塔，东门出到居住翼。木梁架支起阶梯山墙后的长屋脊。', angle: [1.6, .95, 2.5] },
  residence: { label: '居住翼', use: '起居与通行', description: '单坡屋和四坡高楼围成两条带廊通道。靠外的一列把城堡轮廓往东拉开。', angle: [-2.4, 1.2, 2.1] },
  archive: { label: '档案塔和文书廊', use: '文书与储藏', description: '西侧方塔保管账册，后方横向的文书廊接住主殿与海岸高台之间的高差。', angle: [-2, 1.4, -2.4] },
  watch: { label: '海岸望台', use: '观察海面', description: '两个端塔之间留出连贯平台，低垛墙之上可以远望。', angle: [1.9, 1.8, 2.4] },
};
