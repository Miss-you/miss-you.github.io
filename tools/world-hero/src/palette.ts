import type { ThemeMode } from './types';

export interface WorldPalette {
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

export const NIGHT_PALETTE: WorldPalette = {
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

export function getPalette(mode: ThemeMode): WorldPalette {
  return mode === 'dark' ? NIGHT_PALETTE : DAY_PALETTE;
}
