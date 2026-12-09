import * as THREE from 'three';

export function roseWindow(
  radius: number,
  frame: THREE.Material,
  glass: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const r = radius;
  const dark = new THREE.MeshStandardMaterial({ color: 0x111218, roughness: 0.95 });

  const back = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, r * 0.03, 24), dark);
  back.rotation.x = Math.PI / 2;
  back.position.z = r * 0.015;
  g.add(back);

  const outer = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, r * 0.085, 8, 32), frame);
  outer.position.z = r * 0.09;
  const subRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.84, r * 0.03, 6, 32), frame);
  subRing.position.z = r * 0.075;
  const hub = new THREE.Mesh(new THREE.TorusGeometry(r * 0.22, r * 0.038, 6, 16), frame);
  hub.position.z = r * 0.09;
  const centerGlass = new THREE.Mesh(new THREE.CircleGeometry(r * 0.19, 16), glass);
  centerGlass.position.z = r * 0.045;
  g.add(outer, subRing, hub, centerGlass);

  const spokeGeo = new THREE.CylinderGeometry(r * 0.02, r * 0.028, r * 0.62, 6);
  const archGeo = new THREE.TorusGeometry(r * 0.145, r * 0.022, 6, 10, Math.PI);
  const oculusGeo = new THREE.TorusGeometry(r * 0.095, r * 0.02, 6, 12);
  const roundelGlassGeo = new THREE.CircleGeometry(r * 0.078, 12);
  const petalShape = new THREE.Shape()
    .moveTo(0, r * 0.13)
    .quadraticCurveTo(r * 0.075, 0, 0, -r * 0.13)
    .quadraticCurveTo(-r * 0.075, 0, 0, r * 0.13);
  const petalGeo = new THREE.ShapeGeometry(petalShape, 6);

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const mid = a + Math.PI / 8;

    const spoke = new THREE.Mesh(spokeGeo, frame);
    spoke.position.set(Math.cos(a) * r * 0.53, Math.sin(a) * r * 0.53, r * 0.075);
    spoke.rotation.z = a - Math.PI / 2;

    const arch = new THREE.Mesh(archGeo, frame);
    arch.position.set(Math.cos(mid) * r * 0.5, Math.sin(mid) * r * 0.5, r * 0.08);
    arch.rotation.z = mid - Math.PI / 2;

    const oculus = new THREE.Mesh(oculusGeo, frame);
    oculus.position.set(Math.cos(mid) * r * 0.72, Math.sin(mid) * r * 0.72, r * 0.082);

    const roundel = new THREE.Mesh(roundelGlassGeo, glass);
    roundel.position.set(Math.cos(mid) * r * 0.72, Math.sin(mid) * r * 0.72, r * 0.048);

    const petal = new THREE.Mesh(petalGeo, glass);
    petal.position.set(Math.cos(mid) * r * 0.43, Math.sin(mid) * r * 0.43, r * 0.048);
    petal.rotation.z = mid - Math.PI / 2;

    g.add(spoke, arch, oculus, roundel, petal);
  }

  return g;
}
