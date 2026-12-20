import * as THREE from 'three';

/** Intersect the rock faces with sea level and feather a narrow ribbon on the water side. */
export function shoreBreakers(land: THREE.Object3D, rock: ReadonlySet<THREE.Material>, seaY: number) {
  const positions: number[] = [];
  const UVs: number[] = [];
  land.updateWorldMatrix(true, true);
  const vertex = new THREE.Vector3();
  land.traverse(object => {
    if (!(object instanceof THREE.Mesh) || Array.isArray(object.material) || !rock.has(object.material)) return;
    const vertices = object.geometry.getAttribute('position') as THREE.BufferAttribute;
    if (object.geometry.index) return;
    for (let i = 0; i < vertices.count; i += 3) {
      const face = [0, 1, 2].map(j => vertex.fromBufferAttribute(vertices, i + j).applyMatrix4(object.matrixWorld).clone());
      if (face.every(v => v.y > seaY) || face.every(v => v.y <= seaY)) continue;
      const hits: THREE.Vector3[] = [];
      for (let j = 0; j < 3; j += 1) {
        const a = face[j];
        const b = face[(j + 1) % 3];
        if ((a.y > seaY) === (b.y > seaY)) continue;
        hits.push(a.clone().lerp(b, (seaY - a.y) / (b.y - a.y)));
      }
      if (hits.length !== 2) continue;
      const normal = face[1].clone().sub(face[0]).cross(face[2].clone().sub(face[0]));
      normal.y = 0;
      normal.normalize();
      const [a, b] = hits;
      a.y = b.y = seaY + 0.018;
      const swell = 0.62 + 0.32 * Math.sin(a.x * 1.6 + b.z * 2.47);
      const c = a.clone().addScaledVector(normal, swell);
      const d = b.clone().addScaledVector(normal, swell);
      positions.push(...a.toArray(), ...b.toArray(), ...d.toArray(), ...a.toArray(), ...d.toArray(), ...c.toArray());
      UVs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { color: { value: new THREE.Color('#c3d3c8') } },
    vertexShader: `
      varying vec2 vFoam;
      varying vec2 vCoast;
      void main() {
        vFoam = uv;
        vCoast = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vFoam;
      varying vec2 vCoast;
      uniform vec3 color;
      void main() {
        float flow = sin(vCoast.x * 7.7 + vCoast.y * 3.9) * cos(vCoast.y * 8.2 - vCoast.x * 2.3);
        float edge = abs(vFoam.y - (.23 + .12 * flow));
        float opacity = (1. - smoothstep(.02, .34, edge)) * (.31 + .14 * flow);
        gl_FragColor = vec4(color, opacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const lace = new THREE.Mesh(geometry, material);
  return { lace, color: material.uniforms.color.value as THREE.Color };
}
