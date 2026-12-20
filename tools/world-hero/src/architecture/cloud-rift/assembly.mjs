import {addCliffs} from './heights.mjs';
import {addFortresses} from './forts.mjs';
import {addSingleArch} from './arch.mjs';

export function addRiftArchitecture(scene, materials) {
  addCliffs(scene, materials.rock);
  addFortresses(scene, materials);
  return addSingleArch(scene, materials);
}
