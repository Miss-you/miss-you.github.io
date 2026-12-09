import * as THREE from 'three';
import { createTriToneMaterial, type TriToneUniforms } from '../../materials';
import type { CapeMaterials } from './stonework';

const SOLID_SLOTS = [
  'stoneMat', 'accentMat', 'rockMat', 'shaleMat', 'lichenMat',
  'darkStone', 'timber', 'slate', 'greenSlate',
] as const;

type SolidSlot = typeof SOLID_SLOTS[number];
type TriToneHex = readonly [top: string, light: string, shadow: string, deep: string];

interface MistAtmosphere {
  readonly mistTop: string;
  readonly mistBottom: string;
  readonly waterDeep: string;
  readonly waterPale: string;
}

interface MistPalette {
  readonly solids: Readonly<Record<SolidSlot, TriToneHex>>;
  readonly window: { readonly color: string; readonly emissive: string; readonly intensity: number };
  readonly atmosphere: MistAtmosphere;
}

const CAMERA_FOCUS_Y = -3.1;

const PALETTES: Readonly<{ day: MistPalette; night: MistPalette }> = {
  day: {
    solids: {
      stoneMat:   ['#eee8d6', '#cdc4ac', '#8995a5', '#5f6b7d'],
      accentMat:  ['#ead9b0', '#d5be8a', '#9c8f73', '#6e6452'],
      rockMat:    ['#9ea9b2', '#828e99', '#5e6b78', '#404b57'],
      shaleMat:   ['#7d8791', '#646e78', '#49535e', '#323a44'],
      lichenMat:  ['#98a189', '#7d8870', '#5a6656', '#3f4a40'],
      darkStone:  ['#b7b0a0', '#968f80', '#676e7a', '#484f5a'],
      timber:     ['#8c7a6b', '#726154', '#524741', '#3a322f'],
      slate:      ['#5c7288', '#44586e', '#2e3f54', '#1f2c3d'],
      greenSlate: ['#56756d', '#3f5c55', '#2a423e', '#1c2f2c'],
    },
    window: { color: '#566d78', emissive: '#28363e', intensity: 0.15 },
    atmosphere: {
      mistTop: '#c4d2db',
      mistBottom: '#e5dfd2',
      waterDeep: '#7d9399',
      waterPale: '#9eaeb0',
    },
  },
  night: {
    solids: {
      stoneMat:   ['#8d9db2', '#6f8097', '#4e5e75', '#344154'],
      accentMat:  ['#a89d86', '#897e6b', '#605a52', '#433f3b'],
      rockMat:    ['#606e7e', '#4c5969', '#364150', '#232c38'],
      shaleMat:   ['#4f5a68', '#3e4855', '#2c3440', '#1d232c'],
      lichenMat:  ['#5b6b64', '#485651', '#333f3d', '#222b2b'],
      darkStone:  ['#727e90', '#5a6678', '#3f4a5b', '#2a3340'],
      timber:     ['#5e5552', '#4a4342', '#353133', '#242124'],
      slate:      ['#3d5066', '#2d3e52', '#1f2d3e', '#141e2b'],
      greenSlate: ['#39534f', '#2a413e', '#1d302f', '#132121'],
    },
    window: { color: '#3b4a58', emissive: '#f2b866', intensity: 1.35 },
    atmosphere: {
      mistTop: '#243244',
      mistBottom: '#3e4f63',
      waterDeep: '#22313d',
      waterPale: '#384c59',
    },
  },
};

function makeCastleTriTone([top, light, shadow, deep]: TriToneHex, atmo: MistAtmosphere): THREE.ShaderMaterial {
  const mat = createTriToneMaterial(top, light, shadow, deep, atmo.mistTop, atmo.mistBottom);
  const height = 'vWorldPos.y - uCameraFocusY';
  const upperMist = 'smoothstep(4.2, 8.0, relY) * 0.58';
  const fragment = mat.fragmentShader;
  if (!fragment.includes(height) || !fragment.includes(upperMist)) {
    throw new Error('Update the cape mist profile to match the shared TriTone shader.');
  }

  // Spread the height-based mist over the cape instead of the smaller tower.
  mat.fragmentShader = fragment
    .replace(height, `(${height}) * 0.58`)
    .replace(upperMist, 'smoothstep(4.2, 8.0, relY) * 0.16');
  (mat.uniforms as TriToneUniforms).uCameraFocusY.value = CAMERA_FOCUS_Y;
  return mat;
}

export function createMistLook() {
  const { solids, window: win, atmosphere } = PALETTES.day;
  const solidMats = Object.fromEntries(
    SOLID_SLOTS.map(slot => [slot, makeCastleTriTone(solids[slot], atmosphere)]),
  ) as Record<SolidSlot, THREE.ShaderMaterial>;
  const mats = {
    ...solidMats,
    windowMat: new THREE.MeshStandardMaterial({
      color: win.color,
      emissive: win.emissive,
      emissiveIntensity: win.intensity,
      roughness: 0.35,
      metalness: 0.15,
    }),
  } satisfies CapeMaterials;

  function setLight(night: boolean): MistAtmosphere {
    const palette = night ? PALETTES.night : PALETTES.day;
    const { mistTop, mistBottom } = palette.atmosphere;

    for (const slot of SOLID_SLOTS) {
      const [top, light, shadow, deep] = palette.solids[slot];
      const u = mats[slot].uniforms as TriToneUniforms;
      u.uTopColor.value.set(top);
      u.uLightColor.value.set(light);
      u.uShadowColor.value.set(shadow);
      u.uDeepColor.value.set(deep);
      u.uMistTopColor.value.set(mistTop);
      u.uMistBottomColor.value.set(mistBottom);
    }

    mats.windowMat.color.set(palette.window.color);
    mats.windowMat.emissive.set(palette.window.emissive);
    mats.windowMat.emissiveIntensity = palette.window.intensity;
    return palette.atmosphere;
  }

  return { mats, setLight };
}
