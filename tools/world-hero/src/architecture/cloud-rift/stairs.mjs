import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);

export const STAIR_VIEWS = {
  'w5-keep-plinth': {
    eye: [-118, 164, -32],
    target: [-145, 148, -48],
    fov: 44,
  },
  'e6-abbey-plinth': {
    eye: [139, 202, -87],
    target: [165, 187, -101],
    fov: 44,
  },
};

const PLINTH_FLIGHTS = [
  {
    id: 'w5-keep-plinth',
    side: -1,
    from: 'w5',
    to: 'west keep masonry plinth',
    startY: 143,
    endY: 151,
    startZ: -40,
    endZ: -56,
    probeX: -135,
    steps: 15,
    treadWidth: 2.8,
    embed: 0.4,
  },
  {
    id: 'e6-abbey-plinth',
    side: 1,
    from: 'e6',
    to: 'abbey stone foundation',
    startY: 183,
    endY: 189,
    startZ: -94,
    endZ: -108,
    probeX: 154,
    steps: 12,
    treadWidth: 2.8,
    embed: 0.4,
  },
];

function collectSceneMeshes(scene) {
  scene.updateMatrixWorld(true);
  const wallMeshes = [];
  const pavingMeshes = [];
  const obstacleMeshes = [];

  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const name = (obj.name || '').toLowerCase();
    if (name.includes('level paving')) {
      pavingMeshes.push(obj);
    } else if (
      name.includes('masonry plinth') ||
      name.includes('stone foundation') ||
      name.includes('masonry platform') ||
      name.includes('curtain wall') ||
      name.includes('square tower') ||
      name.includes('hall body')
    ) {
      wallMeshes.push(obj);
      obstacleMeshes.push(obj);
    } else if (
      !name.includes('traveller') &&
      !name.includes('slit') &&
      !name.includes('window')
    ) {
      obstacleMeshes.push(obj);
    }
  });

  return { wallMeshes, pavingMeshes, obstacleMeshes };
}

function firstHit(raycaster, origin, dir, targets, maxDist = Infinity) {
  raycaster.set(origin, dir);
  raycaster.near = 0.05;
  raycaster.far = maxDist;
  const hits = raycaster.intersectObjects(targets, false);
  return hits.length > 0 ? hits[0] : null;
}

function hasSupportAt(raycaster, x, y, z, targets, maxDelta = 1.2) {
  const hit = firstHit(raycaster, new THREE.Vector3(x, y + 1.4, z), DOWN, targets, 1.4 + maxDelta);
  return Boolean(hit && Math.abs(hit.point.y - y) <= maxDelta);
}

function hasHeadroom(raycaster, x, y, z, obstacles, minClear = 3.2) {
  return !firstHit(raycaster, new THREE.Vector3(x, y + 0.25, z), UP, obstacles, minClear);
}

function evaluatePlinthFlight(spec, meshes, raycaster) {
  const {
    id,
    side,
    from,
    to,
    startY,
    endY,
    startZ,
    endZ,
    probeX,
    steps,
    treadWidth,
    embed,
  } = spec;

  const inwardX = side;
  const outwardX = -side;
  const inwardDir = new THREE.Vector3(inwardX, 0, 0);
  const rise = endY - startY;
  const run = Math.abs(endZ - startZ);
  const dirZ = Math.sign(endZ - startZ) || -1;
  const stepRise = rise / steps;

  let wallXSum = 0;
  let minWallX = Infinity;
  let maxWallX = -Infinity;

  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const z = startZ + (endZ - startZ) * t;
    const treadTopY = startY + stepRise * (i + 1);
    const probeY = Math.min(endY - 0.35, startY + stepRise * (i + 0.5));

    const hit = firstHit(
      raycaster,
      new THREE.Vector3(probeX, probeY, z),
      inwardDir,
      meshes.wallMeshes,
      36
    );
    if (!hit) return null;

    const hitX = hit.point.x;
    wallXSum += hitX;
    if (hitX < minWallX) minWallX = hitX;
    if (hitX > maxWallX) maxWallX = hitX;

    const innerClearX = hitX + outwardX * 0.25;
    const centerX = hitX + outwardX * (treadWidth - embed) * 0.5;
    const outerClearX = hitX + outwardX * (treadWidth - 0.25);

    if (
      !hasHeadroom(raycaster, innerClearX, treadTopY, z, meshes.obstacleMeshes, 3.2) ||
      !hasHeadroom(raycaster, centerX, treadTopY, z, meshes.obstacleMeshes, 3.2) ||
      !hasHeadroom(raycaster, outerClearX, treadTopY, z, meshes.obstacleMeshes, 3.2)
    ) {
      return null;
    }
  }

  if (maxWallX - minWallX > 0.6) return null;

  const wallX = wallXSum / steps;
  const innerX = wallX + inwardX * embed;
  const outerX = wallX + outwardX * treadWidth;
  const centerX = (innerX + outerX) * 0.5;
  const endLandingX = wallX + inwardX * 1.4;

  // Verify foot alignment on existing terrace paving at both tread edges.
  const footZ = startZ - dirZ * 0.6;
  if (
    !hasSupportAt(raycaster, wallX + outwardX * 0.35, startY, footZ, meshes.pavingMeshes, 1.2) ||
    !hasSupportAt(raycaster, outerX - outwardX * 0.35, startY, footZ, meshes.pavingMeshes, 1.2)
  ) {
    return null;
  }

  // Verify clear sideways egress ray from top tread onto usable foundation.
  const topExitZ = endZ - dirZ * (run / steps) * 0.5;
  const exitClear = !firstHit(
    raycaster,
    new THREE.Vector3(centerX, endY + 0.9, topExitZ),
    inwardDir,
    meshes.obstacleMeshes,
    treadWidth * 0.5 + 1.6
  );
  if (!exitClear) return null;

  if (
    !hasSupportAt(raycaster, endLandingX, endY, topExitZ, meshes.wallMeshes, 1.2) ||
    !hasSupportAt(raycaster, endLandingX, endY, endZ, meshes.wallMeshes, 1.2)
  ) {
    return null;
  }

  return {
    id,
    side,
    from,
    to,
    start: { x: centerX, y: startY, z: startZ },
    end: { x: endLandingX, y: endY, z: endZ },
    steps,
    rise,
    run,
    treadWidth,
    embed,
    wallX,
    innerX,
    outerX,
    dirZ,
  };
}

function extrudeProfileAlongX(shape, width, minX, startY, startZ, dirZ) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.rotateY(dirZ < 0 ? Math.PI / 2 : -Math.PI / 2);
  if (dirZ > 0) geo.translate(width, 0, 0);
  geo.translate(minX, startY, startZ);
  return geo;
}

function buildFlightGeometry(scene, m, flight) {
  const group = new THREE.Group();
  group.name = `stair flight ${flight.id}`;

  const bodyMat = m.stone || m.road;
  const railMat = m.lightStone || m.stone;
  const postMat = m.stone || railMat;

  const { steps, rise, run, innerX, outerX, start, dirZ, side } = flight;
  const outwardX = -side;
  const stepU = run / steps;
  const stepV = rise / steps;

  // Single stepped masonry solid resting on the terrace floor and embedded into the plinth wall.
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(0, 0);
  for (let i = 0; i < steps; i++) {
    bodyShape.lineTo(i * stepU, (i + 1) * stepV);
    bodyShape.lineTo((i + 1) * stepU, (i + 1) * stepV);
  }
  bodyShape.lineTo(run, 0);
  bodyShape.closePath();

  const bodyMinX = Math.min(innerX, outerX);
  const bodyWidth = Math.abs(outerX - innerX);
  const bodyMesh = new THREE.Mesh(
    extrudeProfileAlongX(bodyShape, bodyWidth, bodyMinX, start.y, start.z, dirZ),
    bodyMat
  );
  bodyMesh.name = `${flight.id} stepped masonry`;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Continuous outer sloped parapet leaving the top inner sideways egress completely open.
  const railW = 0.3;
  const railH = 0.92;
  const railOutset = 0.04;
  const railCenterX = outerX - outwardX * (railW * 0.5 - railOutset);
  const railMinX = railCenterX - railW * 0.5;

  const railShape = new THREE.Shape();
  railShape.moveTo(0, 0);
  railShape.lineTo(0, stepV + railH);
  railShape.lineTo(run, rise + railH);
  railShape.lineTo(run, rise - 0.1);
  railShape.lineTo(0, -0.05);
  railShape.closePath();

  const railMesh = new THREE.Mesh(
    extrudeProfileAlongX(railShape, railW, railMinX, start.y, start.z, dirZ),
    railMat
  );
  railMesh.name = `${flight.id} outer parapet`;
  railMesh.castShadow = true;
  railMesh.receiveShadow = true;
  group.add(railMesh);

  // Foot and head newel posts anchoring the continuous outer parapet.
  const postW = 0.44;
  const footPostH = stepV + railH + 0.22;
  const footPost = new THREE.Mesh(new THREE.BoxGeometry(postW, footPostH, postW), postMat);
  footPost.name = `${flight.id} foot newel`;
  footPost.position.set(railCenterX, start.y + footPostH * 0.5, start.z + dirZ * (postW * 0.5));
  footPost.castShadow = true;
  footPost.receiveShadow = true;
  group.add(footPost);

  const headPostH = railH + 0.32;
  const headPost = new THREE.Mesh(new THREE.BoxGeometry(postW, headPostH, postW), postMat);
  headPost.name = `${flight.id} head newel`;
  headPost.position.set(
    railCenterX,
    start.y + rise + headPostH * 0.5 - 0.1,
    start.z + dirZ * (run - postW * 0.5)
  );
  headPost.castShadow = true;
  headPost.receiveShadow = true;
  group.add(headPost);

  // Low head return parapet cap closing the straight-ahead drop at the top tread while leaving inward egress clear.
  const headCapD = railW;
  const headCapH = railH;
  const headCapMinX = Math.min(innerX, railCenterX);
  const headCapMaxX = Math.max(innerX, railCenterX);
  const headCapW = headCapMaxX - headCapMinX;
  const headCap = new THREE.Mesh(
    new THREE.BoxGeometry(headCapW, headCapH, headCapD),
    railMat
  );
  headCap.name = `${flight.id} head return parapet`;
  headCap.position.set(
    (headCapMinX + headCapMaxX) * 0.5,
    start.y + rise + headCapH * 0.5,
    start.z + dirZ * (run - headCapD * 0.5)
  );
  headCap.castShadow = true;
  headCap.receiveShadow = true;
  group.add(headCap);

  scene.add(group);
  return group;
}

export function addCliffStairs(scene, m) {
  const meshes = collectSceneMeshes(scene);
  const raycaster = new THREE.Raycaster();
  const flights = [];

  for (const spec of PLINTH_FLIGHTS) {
    const verified = evaluatePlinthFlight(spec, meshes, raycaster);
    if (!verified) continue;
    buildFlightGeometry(scene, m, verified);
    flights.push({
      id: verified.id,
      from: verified.from,
      to: verified.to,
      start: verified.start,
      end: verified.end,
      steps: verified.steps,
      rise: verified.rise,
      run: verified.run,
      treadWidth: verified.treadWidth,
    });
  }

  return { flights };
}
