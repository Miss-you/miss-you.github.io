import { MeshStandardMaterial, ShaderMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { createGallery } from '../src/architecture/cape/gallery';

describe('Cape Bastion appearance editions', () => {
  it('keeps the original stone and the mist edition on separate materials', () => {
    const original = createGallery();
    const mist = createGallery(true);
    original.illuminate(false);
    expect(original.mats.stoneMat).toBeInstanceOf(MeshStandardMaterial);
    expect(mist.mats.stoneMat).toBeInstanceOf(ShaderMaterial);
    expect(mist.mats.windowMat).toBeInstanceOf(MeshStandardMaterial);
    const shader = (mist.mats.stoneMat as ShaderMaterial).fragmentShader;
    expect(shader).toContain('(vWorldPos.y - uCameraFocusY) * 0.58');
    expect(shader).toContain('smoothstep(4.2, 8.0, relY) * 0.16');
    mist.illuminate(true);
    expect(original.mats.windowMat.emissiveIntensity).toBe(0.15);
  });

  it('restores day colors on the same surfaces after switching to dusk', () => {
    const mist = createGallery(true);
    const roof = mist.mats.slate as ShaderMaterial;
    mist.illuminate(false);
    const stone = mist.mats.stoneMat as ShaderMaterial;
    const daylight = roof.uniforms.uTopColor.value.clone();
    expect(daylight.getHSL({ h: 0, s: 0, l: 0 }).l)
      .toBeLessThan(stone.uniforms.uTopColor.value.getHSL({ h: 0, s: 0, l: 0 }).l);
    mist.illuminate(true);
    expect(roof.uniforms.uTopColor.value.equals(daylight)).toBe(false);
    expect(mist.mats.windowMat.emissiveIntensity).toBeGreaterThan(0.25);
    mist.illuminate(false);
    expect(mist.mats.slate).toBe(roof);
    expect(roof.uniforms.uTopColor.value.equals(daylight)).toBe(true);
  });
});
