import * as THREE from 'three';
import { installPart } from '../fortress-parts';
import { model, type ArchitectureModel } from '../primitives';
import { addStone, block, wallWithOpenings, hipRoof, type CapeMaterials } from './stonework';

function hexFrustum(topRadius: number, bottomRadius: number, height: number): THREE.CylinderGeometry {
  const geometry = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 6);
  geometry.rotateY(Math.PI / 6);
  return geometry;
}

export function watchBeacon(mats: CapeMaterials): ArchitectureModel {
  const beacon = model();

  addStone(beacon, 'BeaconFooting', hexFrustum(1.3, 1.36, 0.96), mats.rockMat, [0, 0.48, 0]);
  addStone(beacon, 'PlinthWaterTable', hexFrustum(1.24, 1.32, 0.24), mats.shaleMat, [0, 1.08, 0]);
  addStone(beacon, 'LichenBaseBand', hexFrustum(1.22, 1.25, 0.18), mats.lichenMat, [0, 1.29, 0]);

  addStone(beacon, 'LowerShaft', hexFrustum(1.13, 1.22, 2.16), mats.stoneMat, [0, 2.46, 0]);
  addStone(beacon, 'MidStringCourse', hexFrustum(1.17, 1.18, 0.16), mats.darkStone, [0, 3.62, 0]);
  addStone(beacon, 'UpperShaft', hexFrustum(1.04, 1.13, 1.88), mats.stoneMat, [0, 4.64, 0]);

  const slitLevels: ReadonlyArray<[string, number, number]> = [
    ['Lower', 2.45, 0.98],
    ['Upper', 4.55, 0.91],
  ];
  for (const [tier, y, faceZ] of slitLevels) {
    for (const [dir, sign] of [['South', 1], ['North', -1]] as const) {
      block(beacon, `${tier}${dir}SlitFrame`, [0.34, 0.92, 0.12], [0, y, sign * faceZ], mats.darkStone);
      block(beacon, `${tier}${dir}SlitRecess`, [0.16, 0.72, 0.15], [0, y, sign * (faceZ + 0.02)], mats.windowMat);
    }
  }

  block(beacon, 'CorniceUnderBand', [2.32, 0.22, 2.32], [0, 5.69, 0], mats.darkStone);
  block(beacon, 'CorniceDeck', [2.66, 0.28, 2.66], [0, 5.94, 0], mats.stoneMat, true);
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      block(beacon, `CornerCorbel_${sx}_${sz}`, [0.28, 0.34, 0.28], [sx * 1.12, 5.64, sz * 1.12], mats.darkStone);
    }
  }

  // Square open four-sided signal chamber with unfilled arched apertures
  const chamberSide = 2.24;
  const chamberHeight = 1.62;
  const wallDepth = 0.28;
  const wallOffset = (chamberSide - wallDepth) / 2;
  const chamberOpening = [{ x: 0, sill: 0.34, span: 1.08, spring: 0.78, rise: 0.28, glazing: false }];
  const chamberSides: ReadonlyArray<[number, number, 0 | 1 | 2 | 3]> = [
    [0, wallOffset, 0],
    [-wallOffset, 0, 3],
    [0, -wallOffset, 2],
    [wallOffset, 0, 1],
  ];
  for (const [x, z, quarters] of chamberSides) {
    const wall = wallWithOpenings(mats, x ? chamberSide - 2 * wallDepth : chamberSide, chamberHeight, wallDepth, chamberOpening);
    installPart(beacon, wall, [x, 6.08, z], quarters);
  }

  block(beacon, 'BrazierPedestal', [0.64, 0.54, 0.64], [0, 6.35, 0], mats.darkStone);
  addStone(beacon, 'BrazierBasin', hexFrustum(0.42, 0.28, 0.26), mats.darkStone, [0, 6.75, 0]);
  addStone(beacon, 'BeaconLampCore', hexFrustum(0.18, 0.28, 0.26), mats.accentMat, [0, 7.01, 0]);

  block(beacon, 'EavesTimberPlate', [2.48, 0.14, 2.48], [0, 7.77, 0], mats.timber);
  const roof = hipRoof(mats, 2.66, 2.66, 0.96, mats.greenSlate);
  installPart(beacon, roof, [0, 7.84, 0], 0);
  block(beacon, 'RoofRidgeCap', [0.36, 0.14, 0.36], [0, 8.83, 0], mats.darkStone);
  addStone(beacon, 'BeaconFinial', hexFrustum(0.04, 0.12, 0.32), mats.accentMat, [0, 9.06, 0]);

  return beacon;
}
