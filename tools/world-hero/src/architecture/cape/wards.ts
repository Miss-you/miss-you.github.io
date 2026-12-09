import * as THREE from 'three';
import { installPart, rampart } from '../fortress-parts';
import { model, type ArchitectureModel } from '../primitives';
import { addStone, block, pitchedRoof, wallWithOpenings, type Aperture, type CapeMaterials } from './stonework';

export function spiredTower(mats: CapeMaterials, radius: number, height: number, rise: number,
  finish = mats.slate): ArchitectureModel {
  const tower = model();
  const course = (name: string, top: number, bottom: number, h: number, y: number,
    material = mats.stoneMat) => {
    const drum = new THREE.CylinderGeometry(top, bottom, h, 10, 1, false, Math.PI / 10);
    const stone = drum.toNonIndexed();
    drum.dispose();
    stone.computeVertexNormals();
    addStone(tower, name, stone, material, [0, y, 0]);
  };
  course('tower battered footing', radius * 0.91, radius * 1.08, 0.76, 0.38, mats.darkStone);
  course('ten-sided tower masonry', radius * 0.83, radius * 0.95, height - 0.76, (height + 0.76) / 2);
  course('lower tower stringcourse', radius * 0.97, radius * 0.97, 0.19, height * 0.39, mats.accentMat);
  course('upper tower stringcourse', radius * 0.92, radius * 0.92, 0.19, height * 0.73, mats.accentMat);
  course('tower machicolation', radius * 1.035, radius * 0.85, 0.37, height + 0.185, mats.darkStone);
  course('tower crown masonry', radius * 1.035, radius * 1.035, 0.31, height + 0.525);
  for (let i = 0; i < 10; i += 1) {
    const angle = Math.PI * i / 5;
    const slit = new THREE.BoxGeometry(0.15, height * 0.126, 0.105);
    slit.rotateY(angle);
    if (i % 2 === 0) {
      addStone(tower, 'arrow slit shadow', slit, mats.windowMat,
        [Math.sin(angle) * radius * 0.878, height * 0.64, Math.cos(angle) * radius * 0.878]);
    } else {
      slit.dispose();
    }
    const corbel = new THREE.BoxGeometry(radius * 0.22, 0.38, radius * 0.2);
    corbel.rotateY(angle);
    addStone(tower, 'corbel stone', corbel, mats.accentMat,
      [Math.sin(angle) * radius * 0.91, height + 0.06, Math.cos(angle) * radius * 0.91]);
  }
  if (rise > 0) {
    const cone = new THREE.CylinderGeometry(0.09, radius * 1.12, rise, 10, 1, false, Math.PI / 10);
    addStone(tower, 'turret roof', cone, finish, [0, height + 0.68 + rise / 2, 0]);
    course('turret finial', 0.025, 0.065, 0.47, height + rise + 0.915, mats.accentMat);
  } else {
    for (let i = 0; i < 10; i += 1) {
      const angle = Math.PI * i / 5;
      const merlon = new THREE.BoxGeometry(radius * 0.27, 0.4, radius * 0.21);
      merlon.rotateY(angle);
      addStone(tower, 'parapet merlon', merlon, mats.stoneMat,
        [Math.sin(angle) * radius * 0.9, height + 0.88, Math.cos(angle) * radius * 0.9]);
    }
  }
  return tower;
}

export function gatehouse(mats: CapeMaterials): ArchitectureModel {
  const gate = model();
  const aperture = { x: 0, sill: 0, span: 2.36, spring: 3.08, rise: 1.32 };
  installPart(gate, wallWithOpenings(mats, 8.9, 6.0, 1.24, [aperture]), [0, 0, 1.72]);
  installPart(gate, wallWithOpenings(mats, 8.9, 5.4, 0.72, [aperture]), [0, 0, -1.77], 2);
  for (const side of [-1, 1]) {
    block(gate, 'gatehouse guard chamber', [2.43, 5.5, 3.25], [side * 2.64, 2.75, 0], mats.stoneMat);
    block(gate, 'guard chamber carved plinth', [2.56, 0.38, 3.4], [side * 2.66, 0.19, 0], mats.darkStone);
    installPart(gate, spiredTower(mats, side === -1 ? 1.62 : 1.35, side === -1 ? 7.9 : 6.58,
      side === -1 ? 2.65 : 0), [side * 3.26, 0, 2.48]);
  }
  block(gate, 'gate tunnel ceiling', [3.12, 0.35, 3.45], [0, 4.88, 0], mats.darkStone);
  installPart(gate, rampart(mats, 4.44, 0.76), [0, 6.0, 1.73]);
  block(gate, 'gatehouse horizontal cornice', [5.16, 0.23, 1.58], [0, 5.64, 1.87], mats.accentMat);
  for (const x of [-1.94, 1.98]) {
    block(gate, 'gatehouse arrow slit', [0.13, 0.82, 0.015], [x, 4.89, 2.347], mats.windowMat);
  }
  const cloth = new THREE.Shape([
    new THREE.Vector2(-0.47, 0), new THREE.Vector2(0.47, 0), new THREE.Vector2(0.47, -1.91),
    new THREE.Vector2(0, -1.55), new THREE.Vector2(-0.47, -1.91),
  ]);
  const flag = new THREE.ExtrudeGeometry(cloth, { depth: 0.045, bevelEnabled: false });
  for (const x of [-3.43, 3.57]) {
    addStone(gate, 'gate pennant', flag.clone(), mats.timber, [x, 6.20, 4.13]);
    block(gate, 'pennant rod', [1.18, 0.11, 0.10], [x, 6.21, 4.14], mats.accentMat);
  }
  flag.dispose();
  return gate;
}

function rhythm(length: number, count: number, sill: number, span: number, spring: number, rise: number): Aperture[] {
  return Array.from({ length: count }, (_, i) => ({
    x: ((i + 0.5) / count - 0.5) * length, sill, span, spring, rise, glazing: true,
  }));
}

/** A roofed stone range with deep windows and an unbroken bearing wall behind its roof. */
export function storiedRange(mats: CapeMaterials, width: number, depth: number, wall: number, pitch: number,
  sideWindows: number, finish = mats.slate, serviceDoor = false): ArchitectureModel {
  const range = model();
  for (const direction of [-1, 1]) {
    installPart(range, wallWithOpenings(mats, width, wall, 0.45,
      rhythm(width * 0.83, 2, wall * 0.36, 0.64, wall * 0.27, 0.33)),
    [0, 0, direction * (depth / 2 - 0.225)], direction < 0 ? 2 : 0);
    const spacing = (depth - 0.9) * 0.89;
    const sideLights = rhythm(spacing, sideWindows, wall * 0.44, 0.68, wall * 0.27, 0.30);
    const sideOpenings = serviceDoor && direction > 0 ? [
      ...sideLights.filter(window => Math.abs(window.x) > 1),
      { x: -0.04, sill: 0, span: 1.36, spring: 2.10, rise: 0.54 },
    ] : sideLights;
    installPart(range, wallWithOpenings(mats, depth - 0.9, wall, 0.45, sideOpenings),
      [direction * (width / 2 - 0.225), 0, 0], direction < 0 ? 3 : 1);
  }
  if (serviceDoor) {
    block(range, 'kitchen stone floor', [width - 0.9, 0.02, depth - 0.9], [0, 0.01, 0], mats.darkStone, true);
  } else {
    block(range, 'storied masonry footing', [width + 0.065, 0.26, depth + 0.071], [0, 0.13, 0], mats.darkStone);
  }
  block(range, 'storied range cornice', [width + 0.3, 0.18, depth + 0.25], [0, wall - 0.01, 0], mats.accentMat);
  installPart(range, pitchedRoof(mats, width + 0.43, depth + 0.16, pitch, finish), [0, wall + 0.08, 0]);
  return range;
}

export function serviceWing(mats: CapeMaterials): ArchitectureModel {
  const wing = model();
  installPart(wing, storiedRange(mats, 4.06, 6.0, 4.08, 2.23, 3, mats.greenSlate, true), [0, 0, 0]);
  installPart(wing, storiedRange(mats, 2.91, 1.78, 3.03, 1.55, 1), [-0.42, 0, 3.82], 2);
  block(wing, 'raised kitchen hearth', [0.64, 0.31, 1.61], [-1.61, 0.155, -0.93], mats.darkStone);
  block(wing, 'back hearth mantel', [0.55, 0.18, 1.84], [-1.71, 1.66, -0.93], mats.accentMat);
  for (const z of [-1.71, -0.12]) {
    block(wing, 'hearth jamb', [0.48, 1.56, 0.25], [-1.68, 0.78, z], mats.darkStone);
  }
  block(wing, 'kitchen preparation table', [0.59, 0.18, 1.12], [0.74, 0.73, 1.81], mats.timber);
  for (const z of [1.42, 2.2]) {
    block(wing, 'preparation table frame', [0.43, 0.64, 0.13], [0.74, 0.32, z], mats.timber);
  }
  block(wing, 'kitchen chimney', [0.48, 2.06, 0.57], [-1.03, 5.19, -1.03], mats.darkStone);
  block(wing, 'chimney capping', [0.72, 0.21, 0.78], [-1.03, 6.325, -1.03], mats.stoneMat);
  block(wing, 'service loggia ceiling', [1.67, 0.32, 5.67], [2.46, 2.58, 0.07], mats.timber);
  for (const z of [-2.51, -0.76, 1.03, 2.65]) {
    block(wing, 'service loggia post', [0.22, 2.42, 0.25], [3.16, 1.21, z], mats.stoneMat);
    block(wing, 'service post base', [0.32, 0.24, 0.36], [3.16, 0.12, z], mats.darkStone);
  }
  const cargo = [[-0.53, 0.24], [0.04, 0.32], [0.40, 0.13]];
  for (const [z, h] of cargo) block(wing, 'service troughs', [0.42, h * 2, 0.42], [3.65, h, z + 0.85], mats.timber);
  return wing;
}

export function residence(mats: CapeMaterials): ArchitectureModel {
  const wing = model();
  installPart(wing, storiedRange(mats, 3.5, 3.9, 4.9, 2.3, 2), [1.3, 0, -3.58]);
  installPart(wing, storiedRange(mats, 4.2, 5.44, 3.55, 1.94, 3, mats.greenSlate), [2.01, 0, 2.76]);
  block(wing, 'residence loggia tie beam', [1.97, 0.30, 6.45], [-1.02, 2.80, -0.3], mats.timber);
  for (const z of [-3.40, -1.95, 0.26, 1.84, 2.68]) {
    block(wing, 'residence gallery post', [0.23, 2.66, 0.24], [-1.88, 1.33, z], mats.accentMat);
  }
  block(wing, 'residence roofed passage', [4.92, 0.31, 1.55], [1.32, 2.74, -0.82], mats.slate);
  for (const x of [0.43, 3.48]) {
    block(wing, 'residence passage pier', [0.26, 2.59, 0.26], [x, 1.295, -0.19], mats.accentMat);
  }
  return wing;
}
