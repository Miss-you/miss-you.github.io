import * as THREE from 'three';

export interface TriToneUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTopColor: THREE.IUniform<THREE.Color>;
  uLightColor: THREE.IUniform<THREE.Color>;
  uShadowColor: THREE.IUniform<THREE.Color>;
  uDeepColor: THREE.IUniform<THREE.Color>;
  uMistTopColor: THREE.IUniform<THREE.Color>;
  uMistBottomColor: THREE.IUniform<THREE.Color>;
  uCameraFocusY: THREE.IUniform<number>;
}

const VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec2 vUv;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uTopColor;
uniform vec3 uLightColor;
uniform vec3 uShadowColor;
uniform vec3 uDeepColor;
uniform vec3 uMistTopColor;
uniform vec3 uMistBottomColor;
uniform float uCameraFocusY;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec2 vUv;

void main() {
  vec3 n = normalize(vWorldNormal);

  // Monument Valley tri-tone directional shading:
  // +Y = sunlit ivory top, +Z = warm sandstone wall, +X = cool lavender-periwinkle shadow wall
  float upWeight = smoothstep(0.35, 0.8, n.y);
  float downWeight = smoothstep(-0.2, -0.75, n.y);

  float warmAxis = dot(normalize(vec2(n.x, n.z) + vec2(0.0001)), normalize(vec2(-0.72, 0.72)));
  float sideLightMix = smoothstep(-0.35, 0.35, warmAxis);

  vec3 sideColor = mix(uShadowColor, uLightColor, sideLightMix);
  vec3 baseColor = mix(sideColor, uTopColor, upWeight);
  baseColor = mix(baseColor, uDeepColor, downWeight * 0.68);

  // Lightweight procedural Contact AO (zero ShadowMap overhead):
  // Subtle darkening under top slab lips & base seams on vertical walls, plus crisp edge bevel on tops
  float isSide = (1.0 - upWeight) * (1.0 - downWeight);
  float topLipAO = smoothstep(0.82, 1.0, vUv.y) * 0.095;
  float baseSeamAO = (1.0 - smoothstep(0.0, 0.14, vUv.y)) * 0.065;
  float sideAO = 1.0 - isSide * (topLipAO + baseSeamAO);

  float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float topBevel = 1.0 - upWeight * (1.0 - smoothstep(0.0, 0.075, edgeDist)) * 0.045;
  baseColor *= sideAO * topBevel;

  // Elevation lift relative to camera focus so lighting stays consistent as the traveler climbs endlessly
  float relY = vWorldPos.y - uCameraFocusY;
  float heightFactor = clamp((relY + 4.0) / 9.0, 0.0, 1.0);
  baseColor = mix(baseColor * 0.94, baseColor * 1.05, heightFactor);

  // Dual-stop atmospheric mist: lower floors melt into warm horizon clouds, upper floors emerge from cool sky top
  float lowerMist = 1.0 - smoothstep(-6.2, -2.2, relY);
  float upperMist = smoothstep(4.2, 8.0, relY) * 0.58;
  float mistAmount = clamp(max(lowerMist * 0.88, upperMist), 0.0, 0.92);
  vec3 mistColor = mix(uMistBottomColor, uMistTopColor, smoothstep(-3.0, 4.5, relY));

  vec3 finalColor = mix(baseColor, mistColor, mistAmount);
  gl_FragColor = vec4(finalColor, 1.0);
  #include <colorspace_fragment>
}
`;

export function createTriToneMaterial(
  topHex: string,
  lightHex: string,
  shadowHex: string,
  deepHex: string,
  mistTopHex: string,
  mistBottomHex: string
): THREE.ShaderMaterial {
  const uniforms: TriToneUniforms = {
    uTopColor: { value: new THREE.Color(topHex) },
    uLightColor: { value: new THREE.Color(lightHex) },
    uShadowColor: { value: new THREE.Color(shadowHex) },
    uDeepColor: { value: new THREE.Color(deepHex) },
    uMistTopColor: { value: new THREE.Color(mistTopHex) },
    uMistBottomColor: { value: new THREE.Color(mistBottomHex) },
    uCameraFocusY: { value: 1.6 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });
}

export function createCloudTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  const puffs = [
    { x: 128, y: 132, r: 80, a: 0.58 },
    { x: 82, y: 142, r: 60, a: 0.48 },
    { x: 174, y: 140, r: 62, a: 0.48 },
    { x: 110, y: 108, r: 56, a: 0.42 },
    { x: 152, y: 112, r: 52, a: 0.4 },
  ];

  for (const puff of puffs) {
    const grad = ctx.createRadialGradient(puff.x, puff.y, puff.r * 0.08, puff.x, puff.y, puff.r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${puff.a})`);
    grad.addColorStop(0.55, `rgba(255, 255, 255, ${puff.a * 0.42})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}
