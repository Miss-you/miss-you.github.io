import * as THREE from 'three';
import { createCloudTexture } from '../../materials';

export function coastalAir(seaLevel: number) {
  const shore = new THREE.Group();
  const clouds = new THREE.Group();
  const haze = new THREE.MeshBasicMaterial({ color: '#7e9390' });
  const cloudMap = createCloudTexture();
  const vapour = new THREE.SpriteMaterial({ color: '#eee7ce', map: cloudMap, transparent: true, opacity: 0.27, depthWrite: false });
  const ridge = new THREE.CylinderGeometry(0.59, 1, 1, 7, 1, false, Math.PI / 7);
  for (const [x, z, w, d, h, yaw] of [
    [-67, -138, 43, 24, 6.2, 0.32], [-49, -132, 37, 19, 3.9, 0.72],
    [23, -152, 31, 15, 3.9, 2.12], [36, -149, 42, 23, 7.6, 0.9],
    [57, -151, 39, 14, 5.8, 1.92], [117, -60, 21, 34, 4.5, 2.65],
    [119, -32, 22, 38, 7.03, 0.27], [-108, 6, 20, 32, 5.22, 0.2],
    [-108, 29, 26, 43, 7.64, 1.8], [79, 116, 35, 21, 5.32, 2.4],
    [42, 139, 40, 21, 4.66, 1.8],
  ]) {
    const island = new THREE.Mesh(ridge, haze);
    island.scale.set(w, h, d);
    island.position.set(x, seaLevel + h / 2 - 0.94, z);
    island.rotation.y = yaw;
    shore.add(island);
  }
  if (cloudMap) for (const [x, y, z, w, h] of [
    [-58, 8.8, -137, 65, 8.0], [20, 21.4, -149, 72, 9.8], [47, 5.3, -157, 69, 7.2],
    [106, 15.6, -59, 73, 10.1], [115, 1.5, 2, 63, 7.2],
    [-110, 6.5, 27, 79, 12.9], [-123, 22, -38, 48, 8.5],
    [-38, 13.2, 137, 76, 10.0], [21, 5.6, 143, 59, 9.4],
  ]) {
    const strip = new THREE.Sprite(vapour);
    strip.position.set(x, y, z);
    strip.scale.set(w, h, 1);
    clouds.add(strip);
  }

  function palette(night: boolean) {
    haze.color.set(night ? '#4c697f' : '#839690');
    vapour.color.set(night ? '#6d829e' : '#f0e8cd');
    vapour.opacity = night ? 0.21 : 0.36;
  }

  return { shore, clouds, palette };
}
