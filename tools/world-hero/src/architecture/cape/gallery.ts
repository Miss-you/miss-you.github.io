import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMistLook } from './mist-look';
import type { CapeMaterials } from './stonework';

const colors = {
  stoneMat: '#c7b39d',
  accentMat: '#ead0a8',
  rockMat: '#746b63',
  shaleMat: '#56575b',
  lichenMat: '#646a50',
  darkStone: '#816f5e',
  timber: '#613e32',
  slate: '#43556d',
  greenSlate: '#496a61',
  windowMat: '#59767f',
} as const;

function wornStone(color: string, scale: number, wash: number, courses = false) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.91 });
  material.customProgramCacheKey = () => 'cape-weathered-masonry';
  material.onBeforeCompile = shader => {
    shader.uniforms.capeGrain = { value: new THREE.Vector3(scale, wash, Number(courses)) };
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec3 vCapeStone;\nvarying vec3 vCapeStoneNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCapeStone = position;\nvCapeStoneNormal = normal;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec3 vCapeStone;
      varying vec3 vCapeStoneNormal;
      uniform vec3 capeGrain;
      float capeNoise(vec3 p) {
        vec3 a = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        vec4 z = vec4(a.z, a.z, a.z, a.z);
        vec4 q = vec4(0., 1., 107., 108.) + a.x + a.y * 107.;
        vec4 lo = fract(sin(q + z * 47.) * 15362.138);
        vec4 hi = fract(sin(q + (z + 1.) * 47.) * 15362.138);
        vec4 m = mix(lo, hi, f.z);
        return mix(mix(m.x, m.y, f.x), mix(m.z, m.w, f.x), f.y);
      }
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 capeP = vCapeStone * capeGrain.x;
      float w = capeNoise(capeP * .62);
      float fine = capeNoise(capeP * 4.8);
      float strata = sin(capeP.y * 12. + 2.9 * w);
      float wash = (w - .48) * capeGrain.y + (fine - .5) * .075 + strata * .018;
      vec3 n = normalize(vCapeStoneNormal);
      float side = 1. - smoothstep(.16, .55, abs(n.y));
      vec2 plane = vec2(dot(vCapeStone.xz, normalize(vec2(-n.z, n.x) + vec2(.001))), vCapeStone.y);
      vec2 brick = plane * vec2(1.13, 2.29);
      brick.x += mod(floor(brick.y), 2.) * .5;
      vec2 fleck = vec2(capeNoise(vec3(brick * 3.6, 11.)), fine) - .5;
      vec2 brickUV = abs(fract(brick + fleck * .024) - .5);
      vec2 filterWidth = max(fwidth(brick), vec2(.002));
      vec2 gaps = smoothstep(vec2(.465, .449) - filterWidth, vec2(.5) + filterWidth, brickUV);
      float joints = max(gaps.x, gaps.y) * (1. - smoothstep(.11, .48, length(filterWidth)));
      float variation = capeNoise(vec3(floor(brick), 2.21)) - .5;
      diffuseColor.rgb *= 1.0 + wash + side * capeGrain.z * (variation * .097 - joints * .16);
    `);
  };
  return material;
}

export function exhibitMaterials() {
  return {
    stoneMat: wornStone(colors.stoneMat, 1.35, 0.16, true),
    accentMat: wornStone(colors.accentMat, 1.75, 0.12),
    rockMat: wornStone(colors.rockMat, 0.78, 0.41),
    shaleMat: wornStone(colors.shaleMat, 0.88, 0.41),
    lichenMat: wornStone(colors.lichenMat, 0.86, 0.36),
    darkStone: wornStone(colors.darkStone, 1.68, 0.24, true),
    timber: wornStone(colors.timber, 3.7, 0.29),
    slate: wornStone(colors.slate, 2.4, 0.24),
    greenSlate: wornStone(colors.greenSlate, 1.9, 0.28),
    windowMat: new THREE.MeshStandardMaterial({ color: colors.windowMat, roughness: 0.37, metalness: 0.13 }),
  } satisfies CapeMaterials;
}

/** Bake world transforms and pack solids per material. Each ward can still be isolated by the gallery. */
export function packMeshes(root: THREE.Object3D, includeTerrainSupport = true): THREE.Group {
  root.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh) || Array.isArray(object.material)) return;
    if (!includeTerrainSupport && (object.name === 'cape bedrock' || object.name === 'battered foundation')) return;
    const source = object.geometry as THREE.BufferGeometry;
    const mesh = (source.index === null ? source.clone() : source.toNonIndexed()).applyMatrix4(object.matrixWorld);
    for (const attribute of Object.keys(mesh.attributes)) {
      if (!['position', 'normal', 'uv'].includes(attribute)) mesh.deleteAttribute(attribute);
    }
    const batch = batches.get(object.material) ?? [];
    batch.push(mesh);
    batches.set(object.material, batch);
  });
  for (const [material, geometries] of batches) {
    const geometry = mergeGeometries(geometries);
    for (const part of geometries) part.dispose();
    if (!geometry) throw new Error('Could not pack exhibit geometry');
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

export function travelerFigure() {
  const figure = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: '#d08042', roughness: 0.92 });
  const cape = new THREE.MeshStandardMaterial({ color: '#aa493c', roughness: 0.84 });
  const boot = new THREE.MeshStandardMaterial({ color: '#302b31', roughness: 0.82 });
  const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.52, 8), cape);
  cloak.position.y = 0.38;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 8), brass);
  head.position.y = 0.69;
  const feet = [-0.06, 0.06].map(x => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.13), boot);
    foot.position.set(x, 0.075, 0.022);
    return foot;
  });
  figure.add(cloak, head, ...feet);
  const contact = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14),
    new THREE.MeshBasicMaterial({ color: '#303029', opacity: 0.16, transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.scale.set(1, 0.72, 1);
  contact.position.y = 0.018;
  figure.add(contact);
  return { figure, feet };
}

export function createGallery(mist = false) {
  const scene = new THREE.Scene();
  const look = mist ? createMistLook() : undefined;
  const mats = look?.mats ?? exhibitMaterials();
  const fill = new THREE.HemisphereLight('#ede6da', '#8b9183', 2.1);
  const sun = new THREE.DirectionalLight('#ffdbab', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const shadow = sun.shadow.camera;
  shadow.left = shadow.bottom = -38;
  shadow.right = shadow.top = 38;
  shadow.near = 10;
  shadow.far = 134;
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.032;
  sun.shadow.radius = 3;
  scene.add(fill, sun);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { deep: { value: new THREE.Color() }, pale: { value: new THREE.Color() } },
    vertexShader: `
      varying vec2 vWater;
      void main() {
        vWater = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vWater;
      uniform vec3 deep;
      uniform vec3 pale;
      void main() {
        float d = length(vWater * vec2(.82, 1.));
        float haze = smoothstep(37., 142., d);
        vec2 w = vWater * vec2(.122, .83);
        float swell = sin(w.x * 3.5 + .22 * w.y) * .55 + cos(w.y * .62 - w.x) * .45;
        float bands = sin(w.y * 4.4 + swell * 1.8) * sin(w.y * 1.7 - w.x * 3.8);
        float crosswind = sin(w.y * 7.79 + 1.9 * w.x + swell) * cos(w.x * 2.9 + w.y * .8);
        float wavelet = smoothstep(.22, .91, bands + .31 * crosswind);
        float fade = (1. - haze) * (1. - smoothstep(.20, .65, fwidth(w.y)));
        float glint = .013 * bands + .051 * wavelet;
        vec3 tint = mix(deep, pale, haze * .95 + (.075 + glint) * fade);
        gl_FragColor = vec4(tint, 1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -11.80;
  scene.add(water);
  const fog = new THREE.FogExp2('#b4bec2', 0.006);
  scene.fog = fog;

  function illuminate(night: boolean) {
    fill.color.set(night ? '#a4bfdc' : '#eee5d6');
    fill.groundColor.set(night ? '#314967' : '#8c9789');
    fill.intensity = night ? 1.52 : 1.61;
    sun.color.set(night ? '#aac8fc' : '#ffd9ac');
    const position: [number, number, number] = night ? [25, 48, 22] : [-52, 36, 25];
    sun.position.set(...position);
    sun.intensity = night ? 1.7 : 2.82;
    if (look) {
      const atmosphere = look.setLight(night);
      fog.color.set(atmosphere.mistTop);
      waterMat.uniforms.deep.value.set(atmosphere.waterDeep);
      waterMat.uniforms.pale.value.set(atmosphere.waterPale);
      return;
    }
    fog.color.set(night ? '#5c7087' : '#b3c1bc');
    waterMat.uniforms.deep.value.set(night ? '#294760' : '#547e8d');
    waterMat.uniforms.pale.value.set(night ? '#506982' : '#b2bfb6');
    mats.windowMat.color.set(night ? '#dda563' : colors.windowMat);
    mats.windowMat.emissive.set(night ? '#e99045' : '#8ba6ba');
    mats.windowMat.emissiveIntensity = night ? 0.58 : 0.15;
  }
  return { scene, mats, water, illuminate };
}
