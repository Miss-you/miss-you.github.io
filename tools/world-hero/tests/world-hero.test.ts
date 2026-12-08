import { describe, expect, it } from 'vitest';
import { createTriToneMaterial } from '../src/materials';
import { DAY_CHAPTERS, DAY_PALETTE, NIGHT_CHAPTERS, NIGHT_PALETTE, getPalette, sampleChapterPalette } from '../src/palette';
import { FLOOR_TEMPLATES } from '../src/templates';
import {
  boxesOverlap3D,
  getTemplateLocalBoxes,
  oppositeDir,
  pickNextFloorPlacement,
  planFloorClimbRoute,
  pruneDetourWhenBridgeConnected,
  rotateDir,
  transformBox,
  transformPoint,
  type FloorPlacement,
} from '../src/tower';
import { verifyPlacedTowerPhysics } from './physics-verifier';

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('endless Möbius ribbon Monument Valley tower (Socket + Rotation & R1-R5 physics)', () => {
  it('provides 6 distinct sculptural archetypes (O, S, L, U, Z, Arch) with zero floating pavilions', () => {
    expect(FLOOR_TEMPLATES.map((t) => t.id)).toEqual([
      'golden-o-ring',
      'golden-s-ribbon',
      'golden-l-colonnade',
      'grand-u-terrace',
      'wheel-z-bridge',
      'arch-sanctuary',
    ]);
    for (const tpl of FLOOR_TEMPLATES) {
      const boxes = getTemplateLocalBoxes(tpl);
      expect(boxes.some((b) => b.tag?.includes('dome'))).toBe(false);
    }

    // Every archetype starts centered symmetrically around (0, 0) when picked as Floor 0
    for (let idx = 0; idx < FLOOR_TEMPLATES.length; idx += 1) {
      const starter = pickNextFloorPlacement(
        FLOOR_TEMPLATES,
        0,
        null,
        [],
        [],
        () => (idx + 0.1) / FLOOR_TEMPLATES.length
      );
      expect(starter.templateIndex).toBe(idx);
      const worldBoxes = getTemplateLocalBoxes(FLOOR_TEMPLATES[idx]).map((b) =>
        transformBox(b, starter.anchorPos, starter.quarterTurns)
      );
      const maxAbs = worldBoxes.reduce(
        (m, b) => Math.max(m, Math.abs(b.minX), Math.abs(b.maxX), Math.abs(b.minZ), Math.abs(b.maxZ)),
        0
      );
      expect(maxAbs).toBeLessThanOrEqual(3.5);
    }
  });

  it('passes R1, R2, R4 individually for every template across all 4 rotations (0°, 90°, 180°, 270°)', () => {
    const turns: Array<0 | 1 | 2 | 3> = [0, 1, 2, 3];
    for (let idx = 0; idx < FLOOR_TEMPLATES.length; idx += 1) {
      const tpl = FLOOR_TEMPLATES[idx];
      const exitNode = tpl.nodes.find((n) => n.isExit)!;
      for (const q of turns) {
        const anchor = { x: 0, y: 0, z: 0 };
        const placement: FloorPlacement = {
          floorIndex: 0,
          templateIndex: idx,
          anchorPos: anchor,
          quarterTurns: q,
          exitPos: transformPoint(exitNode.pos, anchor, q),
          exitDir: rotateDir(tpl.exitDir, q),
        };
        const violations = verifyPlacedTowerPhysics(FLOOR_TEMPLATES, [placement]);
        if (violations.length > 0) {
          throw new Error(
            `Single template violation (${tpl.id}, rot=${q * 90}°): ${violations
              .map((v) => `${v.rule}: ${v.message}`)
              .join('; ')}`
          );
        }
      }
    }
  });

  it('passes ALL 5 physical rules (R1-R5) across 20 seeded 8-floor random Socket + Rotation climbs (160 chained modules)', () => {
    let totalModules = 0;
    const seenTemplates = new Set<number>();

    for (let seed = 1; seed <= 20; seed += 1) {
      const rng = createSeededRng(seed * 7919);
      const placements: FloorPlacement[] = [];
      const recentIds: number[] = [];
      const worldBoxesByFloor: Array<ReturnType<typeof getTemplateLocalBoxes>> = [];

      for (let f = 0; f < 8; f += 1) {
        const prev = placements[placements.length - 1] ?? null;
        const recentBoxes = worldBoxesByFloor.slice(-2).flat();
        const placement = pickNextFloorPlacement(
          FLOOR_TEMPLATES,
          f,
          prev,
          recentIds,
          recentBoxes,
          rng
        );
        placements.push(placement);
        seenTemplates.add(placement.templateIndex);
        recentIds.push(placement.templateIndex);
        if (recentIds.length > 2) recentIds.shift();

        const localBoxes = getTemplateLocalBoxes(FLOOR_TEMPLATES[placement.templateIndex]);
        worldBoxesByFloor.push(
          localBoxes.map((b) => transformBox(b, placement.anchorPos, placement.quarterTurns))
        );
        totalModules += 1;
      }

      const violations = verifyPlacedTowerPhysics(FLOOR_TEMPLATES, placements);
      if (violations.length > 0) {
        const chain = placements.map((p) => `${FLOOR_TEMPLATES[p.templateIndex].id}@${p.quarterTurns * 90}°`).join(' -> ');
        throw new Error(
          `Seed ${seed} climb [${chain}] failed: ${violations.map((v) => `${v.rule}: ${v.message}`).join('; ')}`
        );
      }
    }

    expect(totalModules).toBe(160);
    // Confirm all 5 archetypes (O, S, L, U, Z) are actively exercised
    expect(seenTemplates.size).toBe(FLOOR_TEMPLATES.length);
  });

  it('verifies ALL 432 legal 2-floor Socket+Rotation transitions and a 60-floor endless climb stress test', () => {
    const turns: Array<0 | 1 | 2 | 3> = [0, 1, 2, 3];
    let legalPairs = 0;
    let nonClippingPairs = 0;

    for (let a = 0; a < FLOOR_TEMPLATES.length; a += 1) {
      const tplA = FLOOR_TEMPLATES[a];
      const exitA = tplA.nodes.find((n) => n.isExit)!;
      const boxesALocal = getTemplateLocalBoxes(tplA);

      for (const qA of turns) {
        const anchorA = { x: 0, y: 0, z: 0 };
        const placeA: FloorPlacement = {
          floorIndex: 0,
          templateIndex: a,
          anchorPos: anchorA,
          quarterTurns: qA,
          exitPos: transformPoint(exitA.pos, anchorA, qA),
          exitDir: rotateDir(tplA.exitDir, qA),
        };
        const boxesAWorld = boxesALocal.map((b) => transformBox(b, anchorA, qA));

        for (let b = 0; b < FLOOR_TEMPLATES.length; b += 1) {
          const tplB = FLOOR_TEMPLATES[b];
          const exitB = tplB.nodes.find((n) => n.isExit)!;
          const boxesBLocal = getTemplateLocalBoxes(tplB);

          for (const qB of turns) {
            if (rotateDir(tplB.entryDir, qB) === oppositeDir(placeA.exitDir)) continue;
            legalPairs += 1;

            const boxesBWorld = boxesBLocal.map((box) => transformBox(box, placeA.exitPos, qB));
            const clips = boxesBWorld.some((wb) =>
              boxesAWorld.some((ra) => boxesOverlap3D(wb, ra, 0.025))
            );
            if (clips) continue;
            nonClippingPairs += 1;

            const placeB: FloorPlacement = {
              floorIndex: 1,
              templateIndex: b,
              anchorPos: { ...placeA.exitPos },
              quarterTurns: qB,
              exitPos: transformPoint(exitB.pos, placeA.exitPos, qB),
              exitDir: rotateDir(tplB.exitDir, qB),
            };
            const violations = verifyPlacedTowerPhysics(FLOOR_TEMPLATES, [placeA, placeB]);
            if (violations.length > 0) {
              throw new Error(
                `2-floor transition [${tplA.id}@${qA * 90}° -> ${tplB.id}@${qB * 90}°] failed: ${violations
                  .map((v) => `${v.rule}: ${v.message}`)
                  .join('; ')}`
              );
            }
          }
        }
      }
    }

    expect(legalPairs).toBe(432);
    expect(nonClippingPairs).toBeGreaterThan(280);

    // 60-floor endless climb stress test: never dead-ends and stays inside horizontal envelope
    const rng = createSeededRng(20261208);
    const placements: FloorPlacement[] = [];
    const recentIds: number[] = [];
    const worldBoxesByFloor: Array<ReturnType<typeof getTemplateLocalBoxes>> = [];
    for (let f = 0; f < 60; f += 1) {
      const prev = placements[placements.length - 1] ?? null;
      const recentBoxes = worldBoxesByFloor.slice(-2).flat();
      const placement = pickNextFloorPlacement(
        FLOOR_TEMPLATES,
        f,
        prev,
        recentIds,
        recentBoxes,
        rng
      );
      placements.push(placement);
      recentIds.push(placement.templateIndex);
      if (recentIds.length > 2) recentIds.shift();
      const localBoxes = getTemplateLocalBoxes(FLOOR_TEMPLATES[placement.templateIndex]);
      worldBoxesByFloor.push(
        localBoxes.map((box) => transformBox(box, placement.anchorPos, placement.quarterTurns))
      );
      expect(Math.hypot(placement.exitPos.x, placement.exitPos.z)).toBeLessThanOrEqual(4.5);
    }
    expect(verifyPlacedTowerPhysics(FLOOR_TEMPLATES, placements)).toEqual([]);
  });

  it('explores curious dead-end branches randomly and always finishes at floor exit', () => {
    const oRing = FLOOR_TEMPLATES[0];
    const exitNode = oRing.nodes.find((n) => n.isExit)!;
    const placement: FloorPlacement = {
      floorIndex: 0,
      templateIndex: 0,
      anchorPos: { x: 0, y: 0, z: 0 },
      quarterTurns: 0,
      exitPos: exitNode.pos,
      exitDir: oRing.exitDir,
    };

    const curiousRoute = planFloorClimbRoute(oRing, placement, () => 0.1);
    expect(curiousRoute.some((wp) => wp.nodeKey === 'atrium_balcony' && wp.pauseSeconds > 0)).toBe(true);
    expect(curiousRoute[curiousRoute.length - 1].nodeKey).toBe('exit');

    const directRoute = planFloorClimbRoute(oRing, placement, () => 0.9);
    expect(directRoute.some((wp) => wp.nodeKey === 'atrium_balcony')).toBe(false);
    expect(directRoute[directRoute.length - 1].nodeKey).toBe('exit');

    // Multi-hop ascending false stair cliff detour & exact backtrack sequence on golden-l-colonnade
    const lColonnade = FLOOR_TEMPLATES.find((t) => t.id === 'golden-l-colonnade')!;
    const lExit = lColonnade.nodes.find((n) => n.isExit)!;
    const lRoute = planFloorClimbRoute(
      lColonnade,
      {
        floorIndex: 0,
        templateIndex: 2,
        anchorPos: { x: 0, y: 0, z: 0 },
        quarterTurns: 0,
        exitPos: lExit.pos,
        exitDir: lColonnade.exitDir,
      },
      () => 0.1
    );
    const lKeys = lRoute.map((wp) => wp.nodeKey);
    expect(lKeys.join('->')).toContain('mid->false_bot->false_top->cliff_tip->false_top->false_bot->mid');
    expect(lRoute.some((wp) => wp.nodeKey === 'cliff_tip' && wp.pauseKind === 'cliff')).toBe(true);
    expect(lRoute[lRoute.length - 1].nodeKey).toBe('exit');

    // 2-segment wrong-turn corridor on golden-s-ribbon
    const sRibbon = FLOOR_TEMPLATES.find((t) => t.id === 'golden-s-ribbon')!;
    const sExit = sRibbon.nodes.find((n) => n.isExit)!;
    const sRoute = planFloorClimbRoute(
      sRibbon,
      {
        floorIndex: 0,
        templateIndex: 1,
        anchorPos: { x: 0, y: 0, z: 0 },
        quarterTurns: 0,
        exitPos: sExit.pos,
        exitDir: sRibbon.exitDir,
      },
      () => 0.1
    );
    expect(sRoute.map((wp) => wp.nodeKey).join('->')).toContain(
      'turn1->wrong_turn->wrong_cliff->wrong_turn->turn1'
    );

    // Drawbridge trigger waypoint on wheel-z-bridge (both with detour and without detour, zero consecutive duplicates)
    const wheelZ = FLOOR_TEMPLATES.find((t) => t.id === 'wheel-z-bridge')!;
    const zExit = wheelZ.nodes.find((n) => n.isExit)!;
    for (const r of [0.1, 0.9]) {
      const zRoute = planFloorClimbRoute(
        wheelZ,
        {
          floorIndex: 0,
          templateIndex: 4,
          anchorPos: { x: 0, y: 0, z: 0 },
          quarterTurns: 0,
          exitPos: zExit.pos,
          exitDir: wheelZ.exitDir,
        },
        () => r
      );
      expect(zRoute.some((wp) => wp.triggersBridge && wp.pauseKind === 'bridge')).toBe(true);
      for (let i = 1; i < zRoute.length; i += 1) {
        expect(
          zRoute[i].floorIndex === zRoute[i - 1].floorIndex &&
            zRoute[i].nodeKey === zRoute[i - 1].nodeKey
        ).toBe(false);
      }
    }

    // Phase D: when visitor manually lowers the drawbridge ahead of time, route takes direct shortcut with zero pause
    const zPlacement: FloorPlacement = {
      floorIndex: 0,
      templateIndex: 4,
      anchorPos: { x: 0, y: 0, z: 0 },
      quarterTurns: 0,
      exitPos: zExit.pos,
      exitDir: wheelZ.exitDir,
    };
    const shortcutRoute = planFloorClimbRoute(wheelZ, zPlacement, () => 0.1, false, true);
    expect(shortcutRoute.some((wp) => wp.nodeKey === 'north_deck')).toBe(false);
    expect(shortcutRoute.every((wp) => !wp.triggersBridge && !wp.pauseKind && wp.pauseSeconds === 0)).toBe(true);

    // Live pruning: unstarted detour (both before junction and approaching junction at index 0) is collapsed cleanly
    const queuedWithDetour = planFloorClimbRoute(wheelZ, zPlacement, () => 0.1, false, false);
    const prunedBeforeDetour = pruneDetourWhenBridgeConnected(queuedWithDetour, 0);
    expect(prunedBeforeDetour.some((wp) => wp.nodeKey === 'north_deck')).toBe(false);
    expect(prunedBeforeDetour.every((wp) => !wp.triggersBridge && !wp.pauseKind && wp.pauseSeconds === 0)).toBe(true);

    const firstMidIdx = queuedWithDetour.findIndex((wp) => wp.nodeKey === 'mid');
    const prunedApproachingMid = pruneDetourWhenBridgeConnected(queuedWithDetour.slice(firstMidIdx), 0);
    expect(prunedApproachingMid[0].nodeKey).toBe('mid');
    expect(prunedApproachingMid.some((wp) => wp.nodeKey === 'north_deck')).toBe(false);
    expect(prunedApproachingMid.every((wp) => !wp.triggersBridge && !wp.pauseKind && wp.pauseSeconds === 0)).toBe(true);

    // Active in-progress detour is NOT teleported
    const midDetourStart = queuedWithDetour.findIndex((wp) => wp.nodeKey === 'north_deck');
    const activeDetourQueue = queuedWithDetour.slice(midDetourStart);
    const prunedDuringDetour = pruneDetourWhenBridgeConnected(activeDetourQueue, 0);
    expect(prunedDuringDetour[0].nodeKey).toBe('north_deck');
    expect(prunedDuringDetour.some((wp) => wp.triggersBridge)).toBe(false);
  });
});

describe('palettes', () => {
  it('returns distinct light and dark palettes with valid hex colors', () => {
    const light = getPalette('light');
    const dark = getPalette('dark');
    expect(light).toEqual(DAY_PALETTE);
    expect(dark).toEqual(NIGHT_PALETTE);
    expect(light.skyMist).not.toEqual(dark.skyMist);
    expect(light.windowGlow).toBe(0);
    expect(dark.windowGlow).toBe(1);

    const mat = createTriToneMaterial(
      light.stoneTop,
      light.stoneLight,
      light.stoneShadow,
      light.stoneDeep,
      light.skyTop,
      light.skyBottom
    );
    expect(mat.uniforms.uMistTopColor.value.getHexString()).not.toBe(
      mat.uniforms.uMistBottomColor.value.getHexString()
    );
    mat.dispose();
  });

  it('cycles smoothly across 4 curated day and night chapter palettes by climb altitude', () => {
    expect(DAY_CHAPTERS.length).toBe(4);
    expect(NIGHT_CHAPTERS.length).toBe(4);
    const hexPattern = /^#[0-9A-Fa-f]{6}$/;
    const colorKeys = [
      'skyTop',
      'skyBottom',
      'skyMist',
      'stoneTop',
      'stoneLight',
      'stoneShadow',
      'stoneDeep',
      'accentTop',
      'accentLight',
      'accentShadow',
      'windowColor',
      'plateBase',
      'plateGlow',
      'cloud',
      'travelerBody',
      'travelerHead',
    ] as const;
    for (const ch of [...DAY_CHAPTERS, ...NIGHT_CHAPTERS]) {
      for (const k of colorKeys) {
        expect(ch[k]).toMatch(hexPattern);
      }
      expect(ch.cloudOpacity).toBeGreaterThanOrEqual(0);
      expect(ch.cloudOpacity).toBeLessThanOrEqual(1);
    }

    const start = sampleChapterPalette('light', 0, 20);
    expect(start.from.name).toBe('jade-sea');
    expect(start.mix).toBe(0);

    // 35% hold plateau (altitude = 7 of 20)
    const holdPlateau = sampleChapterPalette('light', 7, 20);
    expect(holdPlateau.from.name).toBe('jade-sea');
    expect(holdPlateau.mix).toBe(0);

    // Negative & non-finite clamping
    expect(sampleChapterPalette('light', -10, 20).mix).toBe(0);
    expect(sampleChapterPalette('light', Number.NaN, 0).from.name).toBe('jade-sea');

    const midTransition = sampleChapterPalette('light', 14, 20);
    expect(midTransition.from.name).toBe('jade-sea');
    expect(midTransition.to.name).toBe('apricot-dusk');
    expect(midTransition.mix).toBeGreaterThan(0);
    expect(midTransition.mix).toBeLessThan(1);

    // Wrap-around transition (rose-dawn -> jade-sea)
    const wrapTransition = sampleChapterPalette('light', 74, 20);
    expect(wrapTransition.from.name).toBe('rose-dawn');
    expect(wrapTransition.to.name).toBe('jade-sea');
    expect(wrapTransition.mix).toBeGreaterThan(0);

    const wrapped = sampleChapterPalette('dark', 80, 20);
    expect(wrapped.from.name).toBe('midnight-ocean');
    expect(wrapped.mix).toBe(0);
  });
});
