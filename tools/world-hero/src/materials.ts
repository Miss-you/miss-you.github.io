import * as THREE from 'three';

export interface TriToneUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTopColor: THREE.IUniform<THREE.Color>;
  uLightColor: THREE.IUniform<THREE.Color>;
  uShadowColor: THREE.IUniform<THREE.Color>;
  uDeepColor: THREE.IUniform<THREE.Color>;
  uMistColor: THREE.IUniform<THREE.Color>;
}

const VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uTopColor;
uniform vec3 uLightColor;
uniform vec3 uShadowColor;
uniform vec3 uDeepColor;
uniform vec3 uMistColor;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;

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

  // Subtle sunlit elevation lift
  float heightFactor = clamp((vWorldPos.y + 1.0) / 8.5, 0.0, 1.0);
  baseColor = mix(baseColor * 0.94, baseColor * 1.04, heightFactor);

  // Soft sky-mist fade on deep underside columns so floating structures dissolve into clouds below
  float mistFade = 1.0 - smoothstep(-2.4, 0.35, vWorldPos.y);
  vec3 finalColor = mix(baseColor, uMistColor, mistFade * 0.82);

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export function createTriToneMaterial(
  topHex: string,
  lightHex: string,
  shadowHex: string,
  deepHex: string,
  mistHex: string
): THREE.ShaderMaterial {
  const uniforms: TriToneUniforms = {
    uTopColor: { value: new THREE.Color(topHex) },
    uLightColor: { value: new THREE.Color(lightHex) },
    uShadowColor: { value: new THREE.Color(shadowHex) },
    uDeepColor: { value: new THREE.Color(deepHex) },
    uMistColor: { value: new THREE.Color(mistHex) },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });
}

/**
 * Generates a soft painterly cloud sprite texture procedurally on an offscreen canvas.
 */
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
