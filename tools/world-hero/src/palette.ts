import type { ThemeMode } from './types';

export interface WorldPalette {
  name: string;
  skyTop: string;
  skyBottom: string;
  skyMist: string;
  stoneTop: string;
  stoneLight: string;
  stoneShadow: string;
  stoneDeep: string;
  accentTop: string;
  accentLight: string;
  accentShadow: string;
  windowColor: string;
  windowGlow: number;
  plateBase: string;
  plateGlow: string;
  cloud: string;
  cloudOpacity: number;
  travelerBody: string;
  travelerHead: string;
}

export const DAY_PALETTE: WorldPalette = {
  name: 'jade-sea',
  skyTop: '#2FAEA9',
  skyBottom: '#6FD9CE',
  skyMist: '#59CFC4',
  stoneTop: '#F9F3DF',
  stoneLight: '#E5D3B3',
  stoneShadow: '#988EC0',
  stoneDeep: '#6D6494',
  accentTop: '#F6A4BC',
  accentLight: '#E57D9B',
  accentShadow: '#B45D7E',
  windowColor: '#3B3154',
  windowGlow: 0.0,
  plateBase: '#F2B857',
  plateGlow: '#FFE4A3',
  cloud: '#ECFFFC',
  cloudOpacity: 0.46,
  travelerBody: '#FFFFFF',
  travelerHead: '#272335',
};

export const DAY_CHAPTERS: readonly WorldPalette[] = [
  DAY_PALETTE,
  {
    name: 'apricot-dusk',
    skyTop: '#C98374',
    skyBottom: '#EFC2A6',
    skyMist: '#E2AC93',
    stoneTop: '#FCF5EB',
    stoneLight: '#EAD7C6',
    stoneShadow: '#9A88A8',
    stoneDeep: '#6B5C7B',
    accentTop: '#76B3BC',
    accentLight: '#5493A1',
    accentShadow: '#3D6E7B',
    windowColor: '#3F2D45',
    windowGlow: 0.0,
    plateBase: '#F2B857',
    plateGlow: '#FFE4A3',
    cloud: '#FFF5EE',
    cloudOpacity: 0.44,
    travelerBody: '#FFFFFF',
    travelerHead: '#2C2233',
  },
  {
    name: 'lavender-mist',
    skyTop: '#6C6FA6',
    skyBottom: '#B5ABD6',
    skyMist: '#9891C4',
    stoneTop: '#F8F4F9',
    stoneLight: '#DED5E8',
    stoneShadow: '#8486B8',
    stoneDeep: '#5C5E8A',
    accentTop: '#F2AE96',
    accentLight: '#E08E77',
    accentShadow: '#B26958',
    windowColor: '#322F52',
    windowGlow: 0.0,
    plateBase: '#F2B857',
    plateGlow: '#FFE4A3',
    cloud: '#F5F2FF',
    cloudOpacity: 0.44,
    travelerBody: '#FFFFFF',
    travelerHead: '#25233A',
  },
  {
    name: 'rose-dawn',
    skyTop: '#7399BD',
    skyBottom: '#DFB6C4',
    skyMist: '#B7A9C3',
    stoneTop: '#FAF5ED',
    stoneLight: '#E7D8CD',
    stoneShadow: '#8B90B5',
    stoneDeep: '#61668B',
    accentTop: '#E595AE',
    accentLight: '#CE7391',
    accentShadow: '#9D506C',
    windowColor: '#352D48',
    windowGlow: 0.0,
    plateBase: '#F2B857',
    plateGlow: '#FFE4A3',
    cloud: '#FFF4F7',
    cloudOpacity: 0.45,
    travelerBody: '#FFFFFF',
    travelerHead: '#272335',
  },
];

export const NIGHT_PALETTE: WorldPalette = {
  name: 'midnight-ocean',
  skyTop: '#0D1B2E',
  skyBottom: '#1F3F5C',
  skyMist: '#18344E',
  stoneTop: '#95AECB',
  stoneLight: '#52678A',
  stoneShadow: '#2E3A5C',
  stoneDeep: '#1A233A',
  accentTop: '#D883A2',
  accentLight: '#A8587B',
  accentShadow: '#6F3453',
  windowColor: '#FFD685',
  windowGlow: 1.0,
  plateBase: '#F2B857',
  plateGlow: '#FFE7A8',
  cloud: '#6F98BA',
  cloudOpacity: 0.22,
  travelerBody: '#F4F7FF',
  travelerHead: '#15192B',
};

export const NIGHT_CHAPTERS: readonly WorldPalette[] = [
  NIGHT_PALETTE,
  {
    name: 'indigo-observatory',
    skyTop: '#14132E',
    skyBottom: '#2F2C59',
    skyMist: '#232147',
    stoneTop: '#A1A6D1',
    stoneLight: '#5C6191',
    stoneShadow: '#353761',
    stoneDeep: '#1F203E',
    accentTop: '#E09A89',
    accentLight: '#B67264',
    accentShadow: '#7D4A42',
    windowColor: '#FFD685',
    windowGlow: 1.0,
    plateBase: '#F2B857',
    plateGlow: '#FFE7A8',
    cloud: '#8287BA',
    cloudOpacity: 0.22,
    travelerBody: '#F4F7FF',
    travelerHead: '#15192B',
  },
  {
    name: 'emerald-abyss',
    skyTop: '#0B2229',
    skyBottom: '#1B464E',
    skyMist: '#14383F',
    stoneTop: '#8FB9B8',
    stoneLight: '#4C777A',
    stoneShadow: '#294952',
    stoneDeep: '#172E36',
    accentTop: '#DE92A8',
    accentLight: '#B0677D',
    accentShadow: '#784154',
    windowColor: '#FFD685',
    windowGlow: 1.0,
    plateBase: '#F2B857',
    plateGlow: '#FFE7A8',
    cloud: '#6FA3A6',
    cloudOpacity: 0.22,
    travelerBody: '#F4F7FF',
    travelerHead: '#15192B',
  },
  {
    name: 'velvet-plum',
    skyTop: '#20132A',
    skyBottom: '#3E264B',
    skyMist: '#311E3D',
    stoneTop: '#B19EC2',
    stoneLight: '#6B5982',
    stoneShadow: '#3F3254',
    stoneDeep: '#251C36',
    accentTop: '#7FB7BE',
    accentLight: '#578E96',
    accentShadow: '#39626A',
    windowColor: '#FFD685',
    windowGlow: 1.0,
    plateBase: '#F2B857',
    plateGlow: '#FFE7A8',
    cloud: '#927BA6',
    cloudOpacity: 0.22,
    travelerBody: '#F4F7FF',
    travelerHead: '#15192B',
  },
];

export interface ChapterPaletteSample {
  from: WorldPalette;
  to: WorldPalette;
  /** Smoothstepped blend factor in [0, 1] between `from` and `to` */
  mix: number;
}

/**
 * Samples the active Monument Valley chapter palette pair for a given climb altitude.
 * Chapters linger peacefully and glide smoothly into the next every `chapterSpan` vertical units (~6-7 floors).
 */
export function sampleChapterPalette(
  mode: ThemeMode,
  altitude: number,
  chapterSpan = 20
): ChapterPaletteSample {
  const chapters = mode === 'dark' ? NIGHT_CHAPTERS : DAY_CHAPTERS;
  const span = Number.isFinite(chapterSpan) ? Math.max(chapterSpan, 1) : 20;
  const clampedAlt = Number.isFinite(altitude) ? Math.max(altitude, 0) : 0;
  const progress = clampedAlt / span;
  const idx = Math.floor(progress) % chapters.length;
  const nextIdx = (idx + 1) % chapters.length;
  const frac = progress - Math.floor(progress);
  // Hold the current chapter for the first 35% of the span, then smoothstep into the next
  const rawT = Math.max(0, Math.min(1, (frac - 0.35) / 0.65));
  const mix = rawT * rawT * (3 - 2 * rawT);
  return {
    from: chapters[idx],
    to: chapters[nextIdx],
    mix,
  };
}

export function getPalette(mode: ThemeMode): WorldPalette {
  return mode === 'dark' ? NIGHT_PALETTE : DAY_PALETTE;
}
