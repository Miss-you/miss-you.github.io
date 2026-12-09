// arch.mjs
import * as THREE from 'three';

// Exact segmental circular intrados:
// Springings at (-112, 21) and (112, 21), crown soffit at (0, 85).
// Formula: y(x) = ARCH_CY + sqrt(max(0, ARCH_R^2 - x^2)), where ARCH_R = 130, ARCH_CY = -45.
const ARCH_R = 130;
const ARCH_CY = -45;
const HALF_SPAN = 112;
const DECK_HALF_LEN = 129;
const ROOT_HALF_LEN = 148;
const BARREL_HALF_W = 7.1;
const DECK_HALF_W = 8.2;
const DECK_TOP_Y = 96.0;
const CAMBER_RISE = 4.0; // Crest rises 4.0 units at x = 0; horizontal tangent at x = ±129
const DECK_THICK = 0.65;
const DECK_BOT_Y = DECK_TOP_Y - DECK_THICK; // 95.35
const BARREL_TOP_Y = 95.38;
const ROOT_TOP_Y = 91.5;
const ROOT_BOT_Y = 4.0;
const ARCH_SEGMENTS = 96;
const DECK_SEGMENTS = 96;

export function bridgeProfile(x) {
  const clampedX = Math.max(-ARCH_R, Math.min(ARCH_R, x));
  return ARCH_CY + Math.sqrt(Math.max(0, ARCH_R * ARCH_R - clampedX * clampedX));
}

export function deckHeightAt(x) {
  const u = Math.min(1, Math.abs(x) / DECK_HALF_LEN);
  return DECK_TOP_Y + CAMBER_RISE * 0.5 * (1 + Math.cos(Math.PI * u));
}

function camberOffsetAt(x) {
  return deckHeightAt(x) - DECK_TOP_Y;
}

function makeCamberedBox(length, height, width, segX = DECK_SEGMENTS, xOffset = 0) {
  const geo = new THREE.BoxGeometry(length, height, width, segX, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    pos.setY(i, pos.getY(i) + camberOffsetAt(vx + xOffset));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export function addSingleArch(scene, m) {
  const group = new THREE.Group();
  group.name = 'single arch bridge';
  const { stone: matWall, road: matBase, lightStone: matTrim, darkStone: matShadow } = m;

  const springAngle = Math.asin(HALF_SPAN / ARCH_R);

  // 1. Primary continuous single solid structural barrel + rock-anchored abutment roots
  // Intrados stays fixed; spandrel crown top follows the cambered causeway profile
  const barrelShape = new THREE.Shape();
  barrelShape.moveTo(-ROOT_HALF_LEN, ROOT_TOP_Y);
  for (let i = 0; i <= DECK_SEGMENTS; i++) {
    const x = -DECK_HALF_LEN + (i / DECK_SEGMENTS) * (DECK_HALF_LEN * 2);
    barrelShape.lineTo(x, BARREL_TOP_Y + camberOffsetAt(x));
  }
  barrelShape.lineTo(ROOT_HALF_LEN, ROOT_TOP_Y);
  barrelShape.lineTo(ROOT_HALF_LEN, ROOT_BOT_Y);
  barrelShape.lineTo(120, ROOT_BOT_Y);
  barrelShape.lineTo(HALF_SPAN, bridgeProfile(HALF_SPAN));

  for (let i = 1; i <= ARCH_SEGMENTS; i++) {
    const t = i / ARCH_SEGMENTS;
    const angle = springAngle - t * (2 * springAngle);
    const x = ARCH_R * Math.sin(angle);
    const y = ARCH_CY + ARCH_R * Math.cos(angle);
    barrelShape.lineTo(x, y);
  }

  barrelShape.lineTo(-120, ROOT_BOT_Y);
  barrelShape.lineTo(-ROOT_HALF_LEN, ROOT_BOT_Y);
  barrelShape.closePath();

  const barrelGeo = new THREE.ExtrudeGeometry(barrelShape, {
    depth: BARREL_HALF_W * 2,
    bevelEnabled: false,
    curveSegments: 1,
  });
  barrelGeo.translate(0, 0, -BARREL_HALF_W);
  barrelGeo.computeVertexNormals();

  const barrelMesh = new THREE.Mesh(barrelGeo, matWall);
  barrelMesh.name = 'single arch structural barrel';
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  group.add(barrelMesh);

  // 2. Subdivided cambered walkable stone deck (y = 96.0 at x = ±129, rising to 100.0 at x = 0)
  const deckGeo = makeCamberedBox(DECK_HALF_LEN * 2, DECK_THICK, DECK_HALF_W * 2);
  const deckMesh = new THREE.Mesh(deckGeo, matBase);
  deckMesh.name = 'walkable_stone_deck';
  deckMesh.position.set(0, DECK_BOT_Y + DECK_THICK * 0.5, 0);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // 3. Sweeping continuous archivolt ring, trim molding, and minimal keystone on both faces
  const ringInnerR = ARCH_R;
  const ringOuterR = ARCH_R + 3.45;
  const trimInnerR = ARCH_R + 3.42;
  const trimOuterR = ARCH_R + 4.18;
  const corniceBotY = 95.05;

  const makeArcBandShape = (rIn, rOut, yClearance) => {
    const shape = new THREE.Shape();
    for (let i = 0; i <= ARCH_SEGMENTS; i++) {
      const a = -springAngle + (i / ARCH_SEGMENTS) * (2 * springAngle);
      const x = rIn * Math.sin(a);
      const y = ARCH_CY + rIn * Math.cos(a);
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = ARCH_SEGMENTS; i >= 0; i--) {
      const a = -springAngle + (i / ARCH_SEGMENTS) * (2 * springAngle);
      const x = rOut * Math.sin(a);
      const yCap = corniceBotY + camberOffsetAt(x) - yClearance;
      const y = Math.min(yCap, ARCH_CY + rOut * Math.cos(a));
      shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  };

  const archivoltShape = makeArcBandShape(ringInnerR, ringOuterR, 0.12);
  const archivoltTrimShape = makeArcBandShape(trimInnerR, trimOuterR, 0.08);

  const keystoneHalfAngle = 0.022;
  const keyTopX = (ARCH_R + 5.1) * Math.sin(keystoneHalfAngle * 1.35);
  const keyTopCap = corniceBotY + camberOffsetAt(keyTopX) - 0.02;
  const keystoneShape = new THREE.Shape();
  keystoneShape.moveTo((ARCH_R - 0.15) * Math.sin(-keystoneHalfAngle), ARCH_CY + (ARCH_R - 0.15) * Math.cos(-keystoneHalfAngle));
  keystoneShape.lineTo((ARCH_R - 0.15) * Math.sin(keystoneHalfAngle), ARCH_CY + (ARCH_R - 0.15) * Math.cos(keystoneHalfAngle));
  keystoneShape.lineTo(keyTopX, Math.min(keyTopCap, ARCH_CY + (ARCH_R + 5.1) * Math.cos(keystoneHalfAngle * 1.35)));
  keystoneShape.lineTo(-keyTopX, Math.min(keyTopCap, ARCH_CY + (ARCH_R + 5.1) * Math.cos(-keystoneHalfAngle * 1.35)));
  keystoneShape.closePath();

  for (const side of [-1, 1]) {
    const sTag = side > 0 ? 's' : 'n';

    const ringDepth = 0.58;
    const ringGeo = new THREE.ExtrudeGeometry(archivoltShape, { depth: ringDepth, bevelEnabled: false });
    ringGeo.translate(0, 0, side > 0 ? BARREL_HALF_W - 0.05 : -(BARREL_HALF_W - 0.05 + ringDepth));
    const ringMesh = new THREE.Mesh(ringGeo, matBase);
    ringMesh.name = `arch_archivolt_${sTag}`;
    ringMesh.castShadow = true;
    ringMesh.receiveShadow = true;
    group.add(ringMesh);

    const trimDepth = 0.72;
    const trimGeo = new THREE.ExtrudeGeometry(archivoltTrimShape, { depth: trimDepth, bevelEnabled: false });
    trimGeo.translate(0, 0, side > 0 ? BARREL_HALF_W - 0.05 : -(BARREL_HALF_W - 0.05 + trimDepth));
    const trimMesh = new THREE.Mesh(trimGeo, matTrim);
    trimMesh.name = `arch_archivolt_trim_${sTag}`;
    trimMesh.castShadow = true;
    trimMesh.receiveShadow = true;
    group.add(trimMesh);

    const keyDepth = 0.92;
    const keyGeo = new THREE.ExtrudeGeometry(keystoneShape, { depth: keyDepth, bevelEnabled: false });
    keyGeo.translate(0, 0, side > 0 ? BARREL_HALF_W - 0.05 : -(BARREL_HALF_W - 0.05 + keyDepth));
    const keyMesh = new THREE.Mesh(keyGeo, matTrim);
    keyMesh.name = `arch_keystone_${sTag}`;
    keyMesh.castShadow = true;
    keyMesh.receiveShadow = true;
    group.add(keyMesh);

    // 4. Cambered shadow throat & overhanging continuous cornice separating crown from barrel
    const throatH = 0.45;
    const throatW = 0.52;
    const throatGeo = makeCamberedBox(DECK_HALF_LEN * 2, throatH, throatW);
    const throatMesh = new THREE.Mesh(throatGeo, matShadow);
    throatMesh.name = `deck_shadow_throat_${sTag}`;
    throatMesh.position.set(0, corniceBotY - throatH * 0.5, side * (BARREL_HALF_W - 0.05 + throatW * 0.5));
    group.add(throatMesh);

    const corniceH = 0.38;
    const corniceW = 1.34;
    const corniceGeo = makeCamberedBox(DECK_HALF_LEN * 2, corniceH, corniceW);
    const corniceMesh = new THREE.Mesh(corniceGeo, matTrim);
    corniceMesh.name = `deck_cornice_${sTag}`;
    corniceMesh.position.set(0, corniceBotY + corniceH * 0.5, side * (BARREL_HALF_W - 0.05 + corniceW * 0.5));
    corniceMesh.castShadow = true;
    corniceMesh.receiveShadow = true;
    group.add(corniceMesh);

    // Subtle rhythmic stone corbel brackets rising in sync with camber
    const corbelCount = 29;
    const corbelSpan = 108;
    const corbelGeo = new THREE.BoxGeometry(0.9, 0.58, 0.72);
    for (let i = 0; i < corbelCount; i++) {
      const cx = -corbelSpan + (i / (corbelCount - 1)) * (corbelSpan * 2);
      const corbel = new THREE.Mesh(corbelGeo, matTrim);
      corbel.position.set(cx, corniceBotY + camberOffsetAt(cx) - 0.29, side * (BARREL_HALF_W + 0.34));
      corbel.castShadow = true;
      corbel.receiveShadow = true;
      group.add(corbel);
    }

    // 5. Cambered raised pedestrian curb ledges (central roadway z = -6.35 to +6.35 follows deckHeightAt)
    const curbH = 0.2;
    const curbW = 1.1;
    const curbGeo = makeCamberedBox(DECK_HALF_LEN * 2, curbH, curbW);
    const curbMesh = new THREE.Mesh(curbGeo, matTrim);
    curbMesh.name = `walkway_curb_${sTag}`;
    curbMesh.position.set(0, DECK_TOP_Y + curbH * 0.5 - 0.02, side * (6.35 + curbW * 0.5));
    curbMesh.receiveShadow = true;
    group.add(curbMesh);

    // 6. Cambered continuous stone parapets + overhanging coping rail
    const parapetH = 1.27;
    const parapetW = 0.7;
    const parapetCenterZ = side * (DECK_HALF_W - parapetW * 0.5 - 0.08);
    const parapetGeo = makeCamberedBox(DECK_HALF_LEN * 2, parapetH, parapetW);
    const parapetMesh = new THREE.Mesh(parapetGeo, matWall);
    parapetMesh.name = `parapet_wall_${sTag}`;
    parapetMesh.position.set(0, DECK_TOP_Y + parapetH * 0.5 - 0.02, parapetCenterZ);
    parapetMesh.castShadow = true;
    parapetMesh.receiveShadow = true;
    group.add(parapetMesh);

    const copingH = 0.28;
    const copingW = 0.94;
    const copingGeo = makeCamberedBox(DECK_HALF_LEN * 2 + 0.16, copingH, copingW);
    const copingMesh = new THREE.Mesh(copingGeo, matTrim);
    copingMesh.name = `parapet_coping_${sTag}`;
    copingMesh.position.set(0, DECK_TOP_Y + parapetH + copingH * 0.5 - 0.02, parapetCenterZ);
    copingMesh.castShadow = true;
    copingMesh.receiveShadow = true;
    group.add(copingMesh);

    // Quiet low-relief parapet rhythm posts at center and quarter spans, synced to camber
    const postGeo = new THREE.BoxGeometry(2.2, parapetH + 0.14, parapetW + 0.2);
    const postCapGeo = new THREE.BoxGeometry(2.55, 0.3, copingW + 0.14);
    for (const px of [-56, 0, 56]) {
      const dy = camberOffsetAt(px);
      const post = new THREE.Mesh(postGeo, matBase);
      post.position.set(px, DECK_TOP_Y + dy + (parapetH + 0.14) * 0.5 - 0.02, parapetCenterZ);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);

      const postCap = new THREE.Mesh(postCapGeo, matTrim);
      postCap.position.set(px, DECK_TOP_Y + dy + parapetH + 0.14 + 0.13, parapetCenterZ);
      postCap.castShadow = true;
      postCap.receiveShadow = true;
      group.add(postCap);
    }
  }

  // 7. Ramped gateway shoulders inset to both ends (x = ±111 to ±129) + battered cliff-rooted abutment buttresses
  for (const end of [-1, 1]) {
    const eTag = end > 0 ? 'e' : 'w';
    for (const side of [-1, 1]) {
      const sTag = side > 0 ? 's' : 'n';

      // Ramped masonry shoulder rising smoothly from cambered parapet height to gateway pier
      const shoulderShape = new THREE.Shape();
      const xRampStart = end * 111.0;
      const xPierStart = end * 123.5;
      const xPierEnd = end * DECK_HALF_LEN;
      const yLow = deckHeightAt(xRampStart) + 1.25;
      const yHigh = DECK_TOP_Y + 3.45;

      const baseSegs = 8;
      for (let i = 0; i <= baseSegs; i++) {
        const bx = xRampStart + (i / baseSegs) * (xPierEnd - xRampStart);
        const by = deckHeightAt(bx) - 0.02;
        if (i === 0) shoulderShape.moveTo(bx, by);
        else shoulderShape.lineTo(bx, by);
      }
      shoulderShape.lineTo(xPierEnd, yHigh);
      shoulderShape.lineTo(xPierStart, yHigh);
      shoulderShape.lineTo(xRampStart, yLow);
      shoulderShape.closePath();

      const shoulderDepth = 1.01;
      const shoulderGeo = new THREE.ExtrudeGeometry(shoulderShape, { depth: shoulderDepth, bevelEnabled: false });
      const zShoulder = side > 0 ? DECK_HALF_W - 0.95 : -(DECK_HALF_W - 0.95 + shoulderDepth);
      shoulderGeo.translate(0, 0, zShoulder);

      const shoulderMesh = new THREE.Mesh(shoulderGeo, matWall);
      shoulderMesh.name = `gateway_shoulder_${eTag}_${sTag}`;
      shoulderMesh.castShadow = true;
      shoulderMesh.receiveShadow = true;
      group.add(shoulderMesh);

      // Sloped stone cap along the ramped shoulder
      const capThick = 0.32;
      const capShape = new THREE.Shape();
      capShape.moveTo(xRampStart, yLow - 0.02);
      capShape.lineTo(xPierStart, yHigh - 0.02);
      capShape.lineTo(xPierEnd + end * 0.15, yHigh - 0.02);
      capShape.lineTo(xPierEnd + end * 0.15, yHigh + capThick);
      capShape.lineTo(xPierStart - end * 0.12, yHigh + capThick);
      capShape.lineTo(xRampStart, yLow + capThick);
      capShape.closePath();

      const capDepth = 1.21;
      const capGeo = new THREE.ExtrudeGeometry(capShape, { depth: capDepth, bevelEnabled: false });
      const zCap = side > 0 ? DECK_HALF_W - 1.05 : -(DECK_HALF_W - 1.05 + capDepth);
      capGeo.translate(0, 0, zCap);

      const capMesh = new THREE.Mesh(capGeo, matTrim);
      capMesh.name = `gateway_shoulder_cap_${eTag}_${sTag}`;
      capMesh.castShadow = true;
      capMesh.receiveShadow = true;
      group.add(capMesh);

      // Tapered abutment root buttress anchoring the springings into the fixed cliff rock (strictly within x = ±148)
      const buttressShape = new THREE.Shape();
      const xInner = 113.5;
      const xOuter = ROOT_HALF_LEN;
      const xButtressTop = end * (DECK_HALF_LEN - 1.5);
      buttressShape.moveTo(end * xInner, 21.5);
      buttressShape.lineTo(end * xOuter, ROOT_BOT_Y);
      buttressShape.lineTo(end * xOuter, ROOT_TOP_Y - 1.2);
      buttressShape.lineTo(xButtressTop, corniceBotY + camberOffsetAt(xButtressTop) - 0.48);
      buttressShape.lineTo(end * xInner, 30.0);
      buttressShape.closePath();

      const buttressDepth = 1.5;
      const buttressGeo = new THREE.ExtrudeGeometry(buttressShape, { depth: buttressDepth, bevelEnabled: false });
      const zOff = side > 0 ? BARREL_HALF_W - 0.05 : -(BARREL_HALF_W - 0.05 + buttressDepth);
      buttressGeo.translate(0, 0, zOff);

      const buttressMesh = new THREE.Mesh(buttressGeo, matBase);
      buttressMesh.name = `abutment_root_buttress_${eTag}_${sTag}`;
      buttressMesh.castShadow = true;
      buttressMesh.receiveShadow = true;
      group.add(buttressMesh);
    }
  }

  scene.add(group);
  return group;
}
