import * as THREE from 'three';

const CFG = {width: 2.6, embed: 0.65};

function buildRouteGeometry(route, treadMat, curbMat = treadMat) {
  const group = new THREE.Group();
  group.name = `rear_link_${route.start.id}_${route.end.id}`;
  group.userData.isTerraceLink = true;
  group.userData.isRearLink = true;

  const side = route.support.side;
  const count = route.steps.length;
  const openRailSteps=new Set(route.support.openRailSteps || []);
  const treadW = CFG.width + CFG.embed;

  // Unit-depth base geometries scaled per step for variable-slope continuity
  const treadGeo = new THREE.BoxGeometry(treadW, 0.50, 1);
  const curbGeo = new THREE.BoxGeometry(0.22, 0.75, 1);
  const treads = new THREE.InstancedMesh(treadGeo, treadMat, count);
  const curbs = new THREE.InstancedMesh(curbGeo, curbMat, count-openRailSteps.size);
  treads.castShadow = treads.receiveShadow = true;
  curbs.castShadow = curbs.receiveShadow = true;
  treads.userData.isTerraceLink = true;
  treads.userData.isRearLink = true;
  curbs.userData.isTerraceLink = true;
  curbs.userData.isRearLink = true;

  const dummy = new THREE.Object3D();
  let curbIndex=0;
  for (let i = 0; i < count; i++) {
    const s = route.steps[i];
    const prevGap = i > 0 ? Math.abs(s.z - route.steps[i - 1].z) : 0;
    const nextGap = i < count - 1 ? Math.abs(route.steps[i + 1].z - s.z) : 0;
    const zLen = Math.max(0.95, Math.max(prevGap, nextGap, s.depth) + 0.10);

    dummy.position.set(s.wallX - side * (CFG.width - CFG.embed) * 0.5, s.y - 0.25, s.z);
    dummy.scale.set(1, 1, zLen);
    dummy.updateMatrix();
    treads.setMatrixAt(i, dummy.matrix);

    if(openRailSteps.has(i))continue;
    dummy.position.set(s.wallX - side * (CFG.width - 0.11), s.y + 0.35, s.z);
    dummy.scale.set(1, 1, zLen);
    dummy.updateMatrix();
    curbs.setMatrixAt(curbIndex, dummy.matrix);
    curbIndex++;
  }

  treads.instanceMatrix.needsUpdate = true;
  curbs.instanceMatrix.needsUpdate = true;
  group.add(treads, curbs);
  return group;
}

export function addVerifiedRearLinks(scene, m = {}, routes = []) {
  const stoneMat =
    m.stone ||
    m.rock ||
    new THREE.MeshStandardMaterial({ color: 0x7c768e, roughness: 0.92 });

  const treadMat = m.road || m.darkStone || stoneMat;
  const curbMat = m.lightStone || stoneMat;

  const root = new THREE.Group();
  root.name = 'rear_terrace_links';
  root.userData.isTerraceLink = true;
  root.userData.isRearLink = true;

  const validRoutes = routes.filter((r) => r && r.steps && r.steps.length);
  for (const route of validRoutes) {
    root.add(buildRouteGeometry(route, treadMat, curbMat));
  }

  if (validRoutes.length) scene.add(root);

  return {
    routes: validRoutes,
  };
}
