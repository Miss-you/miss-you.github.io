import * as THREE from 'three';
import { installPart, rampart } from '../fortress-parts';
import { model, type ArchitectureModel } from '../primitives';
import { addStone, block, hipRoof, wallWithOpenings, type CapeMaterials } from './stonework';

function bell(mats: CapeMaterials): ArchitectureModel {
  const chamber = model();
  const profile = [
    [0.029, 0.55], [0.159, 0.515], [0.214, 0.41], [0.24, 0.28], [0.255, 0.16],
    [0.33, 0.09], [0.366, 0.072], [0.367, 0.022], [0.306, 0.021],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  addStone(chamber, 'cast bell', new THREE.LatheGeometry(profile, 16), mats.accentMat, [0, 0.11, 0]);
  addStone(chamber, 'bell clapper', new THREE.SphereGeometry(0.072, 10, 6), mats.timber, [0, 0.1, 0]);
  block(chamber, 'bell headstock', [1.43, 0.19, 0.19], [0, 0.76, 0], mats.timber);
  return chamber;
}

export function bellTower(mats: CapeMaterials): ArchitectureModel {
  const tower = model();
  const base = 2.13, thickness = 0.24;
  const lower = 9.55;
  for (const side of [-1, 1]) {
    const lowerWindow = [{ x: 0.04, span: 0.38, sill: 5.4, spring: 1.67, rise: 0.68, glazing: true }];
    installPart(tower, wallWithOpenings(mats, base, lower, thickness, lowerWindow),
      [0, 0, side * (base / 2 - thickness / 2)], side > 0 ? 0 : 2);
    installPart(tower, wallWithOpenings(mats, base - 2 * thickness, lower, thickness, lowerWindow),
      [side * (base / 2 - thickness / 2), 0, 0], side > 0 ? 1 : 3);
  }
  block(tower, 'bell shaft weathering ledge', [2.26, 0.18, 2.26], [0, 5.08, 0], mats.accentMat);
  block(tower, 'bell shaft chamber sill', [2.52, 0.26, 2.52], [0, lower + 0.09, 0], mats.accentMat);
  const chamber = 2.1;
  const chamberTall = 2.94;
  const opening = [{ x: 0, span: 1.34, sill: 0.15, spring: 1.83, rise: 0.53 }];
  for (const side of [-1, 1]) {
    installPart(tower, wallWithOpenings(mats, chamber, chamberTall, thickness, opening),
      [0, lower + 0.22, side * (chamber / 2 - thickness / 2)], side > 0 ? 0 : 2);
    installPart(tower, wallWithOpenings(mats, chamber - 2 * thickness, chamberTall, thickness, opening),
      [side * (chamber / 2 - thickness / 2), lower + 0.22, 0], side > 0 ? 1 : 3);
  }
  installPart(tower, bell(mats), [0, lower + 1.05, 0]);
  const eave = lower + chamberTall + 0.22;
  block(tower, 'belfry pierced cornice', [2.48, 0.25, 2.48], [0, eave + 0.09, 0], mats.darkStone);
  for (const side of [-1, 1]) {
    installPart(tower, rampart(mats, 2.27, 0.22), [0, eave + 0.22, side * 0.89], side > 0 ? 0 : 2);
    installPart(tower, rampart(mats, 1.11, 0.22), [side * 0.9, eave + 0.22, 0], side > 0 ? 1 : 3);
  }
  addStone(tower, 'octagonal bell spire foot', new THREE.CylinderGeometry(0.75, 1.07, 0.66, 8, 1, false, Math.PI / 8),
    mats.greenSlate, [0, eave + 0.63, 0]);
  addStone(tower, 'bell spire needle', new THREE.CylinderGeometry(0.045, 0.76, 4.51, 8, 1, false, Math.PI / 8),
    mats.greenSlate, [0, eave + 3.205, 0]);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      addStone(tower, 'bell chamber corner pinnacle', new THREE.ConeGeometry(0.16, 1.02, 4),
        mats.accentMat, [0.98 * x, eave + 0.8, 0.98 * z]);
    }
  }
  block(tower, 'bell spire finial standard', [0.066, 0.57, 0.067], [0, eave + 5.72, 0], mats.accentMat);
  block(tower, 'bell spire finial arm', [0.36, 0.064, 0.067], [0, eave + 5.79, 0], mats.accentMat);
  return tower;
}

export function apse(mats: CapeMaterials): ArchitectureModel {
  const apse = model();
  const width = 3.54, depth = 2.79, wall = 4.88, thickness = 0.38;
  installPart(apse, wallWithOpenings(mats, width, wall, thickness,
    [{ x: 0, span: 1.23, sill: 1.15, spring: 2.35, rise: 0.79, glazing: true }]),
  [0, 0, -depth / 2 + thickness / 2], 2);
  for (const side of [-1, 1]) {
    installPart(apse, wallWithOpenings(mats, depth - 0.38, wall, thickness,
      [{ x: 0.06, span: 0.97, sill: 1.26, spring: 2.21, rise: 0.70, glazing: true }]),
    [side * (width / 2 - thickness / 2), 0, 0.19], side > 0 ? 1 : 3);
    block(apse, 'chancel angle pier', [0.34, wall - 0.66, 0.33],
      [side * 1.74, (wall - 0.66) / 2, -depth / 2 + 0.045], mats.accentMat);
  }
  block(apse, 'chancel cornice', [width + 0.19, 0.15, depth + 0.22], [0, wall + 0.045, 0], mats.accentMat);
  installPart(apse, hipRoof(mats, width + 0.33, depth + 0.33, 1.41, mats.greenSlate), [0, wall + 0.12, 0]);
  block(apse, 'chancel foundation stone', [2.64, 3.8, 2.98], [-0.68, -1.89, 0], mats.darkStone);
  return apse;
}
