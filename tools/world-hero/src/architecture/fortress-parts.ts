import * as THREE from 'three';
import type { TemplateMaterials } from '../templates';
import { transformBox } from '../tower';
import { masonry, model, MonumentArch, type ArchitectureModel } from './primitives';

export type Point = [number, number, number];
export type FortressMaterials = TemplateMaterials & { rockMat?: THREE.Material };

export function installPart(target: ArchitectureModel, part: ArchitectureModel, [x, y, z]: Point,
  quarterTurns: 0 | 1 | 2 | 3 = 0, scale = 1): void {
  part.group.position.set(x, y, z);
  part.group.rotation.y = quarterTurns * Math.PI / 2;
  part.group.scale.setScalar(scale);
  target.group.add(part.group);
  for (const box of part.boxes) {
    target.boxes.push(transformBox({
      ...box, minX: box.minX * scale, maxX: box.maxX * scale,
      minY: box.minY * scale, maxY: box.maxY * scale,
      minZ: box.minZ * scale, maxZ: box.maxZ * scale,
    }, { x, y, z }, quarterTurns));
  }
}

function solid(part: ArchitectureModel, geometry: THREE.BufferGeometry, mat: THREE.Material,
  name: string, [x, y, z]: Point): void {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  part.group.add(mesh);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  part.boxes.push({
    minX: x + min.x, maxX: x + max.x, minY: y + min.y, maxY: y + max.y,
    minZ: z + min.z, maxZ: z + max.z, walkable: false, tag: name,
  });
}

/** An irregular bearing mass topped by a continuous, separately testable terrace. */
export function cliffTerrace(mats: FortressMaterials, width: number, depth: number, drop: number): ArchitectureModel {
  const part = model();
  const w = width / 2, d = depth / 2;
  const corners = [
    [-w + 0.28, -d], [w - 0.55, -d], [w, -d + 0.47], [w, d - 0.62],
    [w - 0.34, d], [-w + 0.63, d], [-w, d - 0.4], [-w, -d + 0.75],
  ];
  const shape = new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, z)));
  const rock = new THREE.ExtrudeGeometry(shape, { depth: drop - 0.28, bevelEnabled: false });
  rock.rotateX(Math.PI / 2);
  const vertex = rock.attributes.position;
  for (let i = 0; i < vertex.count; i += 1) {
    if (vertex.getY(i) < -0.1) {
      const x = vertex.getX(i), z = vertex.getZ(i);
      vertex.setX(i, x * (0.74 + 0.09 * Math.sin(z * 2)));
      vertex.setZ(i, z * (0.81 + 0.06 * Math.cos(x * 2)));
    }
  }
  rock.computeVertexNormals();
  solid(part, rock, mats.rockMat ?? mats.stoneMat, 'cliff stratum', [0, -0.28, 0]);
  masonry(part, mats, 'terrace floor', [width, 0.28, depth], [0, -0.14, 0], 'stoneMat', true);
  return part;
}

export function rampart(mats: TemplateMaterials, width: number, height: number): ArchitectureModel {
  const part = model();
  masonry(part, mats, 'curtain wall', [width, height, 0.8], [0, height / 2, 0]);
  masonry(part, mats, 'rampart coping', [width, 0.18, 1.04], [0, height + 0.09, 0], 'accentMat');
  const count = Math.max(2, Math.ceil(width / 0.89));
  const spacing = width / count;
  for (let i = 0; i < count; i += 1) {
    const x = (i + 0.5) * spacing - width / 2;
    masonry(part, mats, 'battlement', [spacing * 0.52, 0.4, 0.66], [x, height + 0.38, 0]);
    if (i % 3 === 1) {
      masonry(part, mats, 'curtain wall pier', [0.32, height - 0.15, 0.24], [x, (height - 0.15) / 2, 0.52]);
    }
  }
  return part;
}

export function bastion(mats: TemplateMaterials, radius: number, height: number): ArchitectureModel {
  const part = model();
  const course = (name: string, top: number, bottom: number, size: number, y: number, metal = false) => {
    solid(part, new THREE.CylinderGeometry(top, bottom, size, 8, 1, false, Math.PI / 8),
      metal ? mats.accentMat : mats.stoneMat, name, [0, y, 0]);
  };
  course('bastion footing', radius * 0.92, radius, 0.54, 0.27);
  course('octagonal tower', radius * 0.82, radius * 0.92, height - 0.54, (height + 0.54) / 2);
  course('tower corbel', radius * 0.98, radius * 0.82, 0.22, height + 0.11, true);
  course('tower deck', radius * 0.98, radius * 0.98, 0.25, height + 0.345);
  for (let i = 0; i < 8; i += 1) {
    const angle = Math.PI * i / 4;
    const edge = radius * 0.76;
    masonry(part, mats, 'tower merlon', [radius * 0.32, 0.37, radius * 0.32],
      [Math.sin(angle) * edge, height + 0.655, Math.cos(angle) * edge]);
  }
  return part;
}

export function arcadedGallery(mats: TemplateMaterials, bays: number): ArchitectureModel {
  const part = model();
  const pitch = 2.15;
  for (let i = 0; i < bays; i += 1) {
    installPart(part, MonumentArch(mats), [(i + 0.5 - bays / 2) * pitch, 0, 0], 0, 0.65);
  }
  masonry(part, mats, 'gallery roof', [pitch * bays + 0.2, 0.22, 1.36], [0, 2.625, 0]);
  masonry(part, mats, 'gallery cornice', [pitch * bays + 0.32, 0.12, 1.48], [0, 2.795, 0], 'accentMat');
  return part;
}

export function coveredPassage(mats: TemplateMaterials, width: number, depth: number): ArchitectureModel {
  const part = model();
  const height = 2.62;
  masonry(part, mats, 'upper gatehouse wall', [0.22, height, depth], [0.11 - width / 2, height / 2, 0]);
  for (const side of [-1, 1]) {
    const z = side * (depth / 2 - 0.14);
    masonry(part, mats, 'upper gatehouse column', [0.27, height, 0.28], [width / 2 - 0.135, height / 2, z]);
  }
  masonry(part, mats, 'upper gatehouse ceiling', [width, 0.24, depth], [0, height + 0.12, 0]);
  masonry(part, mats, 'upper gatehouse eave', [width + 0.18, 0.15, depth + 0.11],
    [0, height + 0.315, 0], 'accentMat');
  return part;
}
