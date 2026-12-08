import type { ThemeMode } from './types';

export interface WorldPalette {
  skyTop: string;
  skyBottom: string;
  water: string;
  waterReflection: string;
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
  lilyPad: string;
  lilyPadEdge: string;
  lotus: string;
  cloud: string;
  cloudOpacity: number;
  travelerBody: string;
  travelerHead: string;
  sparkle: string;
}

export const DAY_PALETTE: WorldPalette = {
  skyTop: '#35AEA8',
  skyBottom: '#6FD3C9',
  water: '#3EB8B1',
  waterReflection: '#2E8D93',
  stoneTop: '#F5EEDB',
  stoneLight: '#DCC9A8',
  stoneShadow: '#9B90BA',
  stoneDeep: '#6D628E',
  accentTop: '#F8A4BC',
  accentLight: '#EA7A9A',
  accentShadow: '#B9587A',
  windowColor: '#3A3251',
  windowGlow: 0.0,
  plateBase: '#F2B857',
  plateGlow: '#FFE39C',
  lilyPad: '#87BF5F',
  lilyPadEdge: '#689C46',
  lotus: '#F7B7CC',
  cloud: '#E8FAF8',
  cloudOpacity: 0.34,
  travelerBody: '#FFFFFF',
  travelerHead: '#272335',
  sparkle: '#E7FFF9',
};

export const NIGHT_PALETTE: WorldPalette = {
  skyTop: '#0E1C30',
  skyBottom: '#1F3E59',
  water: '#163047',
  waterReflection: '#0D1E30',
  stoneTop: '#8BA4C7',
  stoneLight: '#4D6182',
  stoneShadow: '#2B3654',
  stoneDeep: '#1A2238',
  accentTop: '#D883A2',
  accentLight: '#A8587B',
  accentShadow: '#6F3453',
  windowColor: '#FFD685',
  windowGlow: 1.0,
  plateBase: '#F2B857',
  plateGlow: '#FFE7A8',
  lilyPad: '#336154',
  lilyPadEdge: '#21423B',
  lotus: '#C983A1',
  cloud: '#6F98BA',
  cloudOpacity: 0.16,
  travelerBody: '#F4F7FF',
  travelerHead: '#15192B',
  sparkle: '#A8DCFF',
};

export function getPalette(mode: ThemeMode): WorldPalette {
  return mode === 'dark' ? NIGHT_PALETTE : DAY_PALETTE;
}
