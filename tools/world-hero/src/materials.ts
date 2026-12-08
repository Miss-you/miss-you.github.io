import * as THREE from 'three';

export interface TriToneUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTopColor: THREE.IUniform<THREE.Color>;
  uLightColor: THREE.IUniform<THREE.Color>;
  uShadowColor: THREE.IUniform<THREE.Color>;
  uDeepColor: THREE.IUniform<THREE.Color>;
  uWaterTint: THREE.IUniform<THREE.Color>;
  uEmissive: THREE.IUniform<THREE.Color>;
  uEmissiveStrength: THREE.IUniform<number>;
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
uniform vec3 uWaterTint;
uniform vec3 uEmissive;
uniform float uEmissiveStrength;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  vec3 n = normalize(vWorldNormal);

  // Monument Valley tri-tone directional shading:
  // +Y = sunlit warm top, +X/+Z = light sandstone wall, -X/-Z = cool lavender shadow wall
  float upWeight = smoothstep(0.35, 0.8, n.y);
  float downWeight = smoothstep(-0.2, -0.75, n.y);

  // Isometric camera sits along (+1, +0.8, +1), so visible vertical walls are +Z (left-facing on screen) and +X (right-facing on screen).
  // Give +Z walls warm sunlit sandstone and +X walls cool lavender-taupe shadow for crisp Monument Valley tri-tone separation.
  float warmAxis = dot(normalize(vec2(n.x, n.z) + vec2(0.0001)), normalize(vec2(-0.72, 0.72)));
  float sideLightMix = smoothstep(-0.35, 0.35, warmAxis);

  vec3 sideColor = mix(uShadowColor, uLightColor, sideLightMix);
  vec3 baseColor = mix(sideColor, uTopColor, upWeight);
  baseColor = mix(baseColor, uDeepColor, downWeight * 0.72);

  // Subtle height warmth: slightly brighter higher up, gently grounded near water
  float heightFactor = clamp((vWorldPos.y + 0.5) / 8.5, 0.0, 1.0);
  baseColor = mix(baseColor * 0.94, baseColor * 1.04, heightFactor);

  // Gentle teal bounce near the water line (y ~ 0)
  float waterBounce = 1.0 - smoothstep(-0.2, 1.8, vWorldPos.y);
  baseColor = mix(baseColor, uWaterTint, waterBounce * 0.14);

  vec3 finalColor = baseColor + uEmissive * uEmissiveStrength;
  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export function createTriToneMaterial(
  topHex: string,
  lightHex: string,
  shadowHex: string,
  deepHex: string,
  waterTintHex: string
): THREE.ShaderMaterial {
  const uniforms: TriToneUniforms = {
    uTopColor: { value: new THREE.Color(topHex) },
    uLightColor: { value: new THREE.Color(lightHex) },
    uShadowColor: { value: new THREE.Color(shadowHex) },
    uDeepColor: { value: new THREE.Color(deepHex) },
    uWaterTint: { value: new THREE.Color(waterTintHex) },
    uEmissive: { value: new THREE.Color('#000000') },
    uEmissiveStrength: { value: 0 },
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
    { x: 128, y: 132, r: 78, a: 0.55 },
    { x: 86, y: 142, r: 58, a: 0.45 },
    { x: 170, y: 140, r: 60, a: 0.45 },
    { x: 112, y: 112, r: 54, a: 0.4 },
    { x: 148, y: 116, r: 50, a: 0.38 },
  ];

  for (const puff of puffs) {
    const grad = ctx.createRadialGradient(puff.x, puff.y, puff.r * 0.1, puff.x, puff.y, puff.r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${puff.a})`);
    grad.addColorStop(0.55, `rgba(255, 255, 255, ${puff.a * 0.45})`);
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
