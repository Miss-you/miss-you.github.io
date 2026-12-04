import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ARCHETYPES,
  DIMENSIONS,
  EASTER_ARCHETYPES,
  QUESTIONS
} from "../assets/js/workstyle-quiz/data.mjs";
import { QUESTIONS_FULL } from "../assets/js/workstyle-quiz/questions-full.mjs";
import {
  SECONDARY_MARGIN_THRESHOLD,
  calculateResult,
  detectEasterEgg
} from "../assets/js/workstyle-quiz/scoring.mjs";
import { isSafeExternalUrl } from "../assets/js/workstyle-quiz/share-env.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Helper: pick answers by 0-based option indices (12 questions).
// Tag map in QUESTIONS / QUESTIONS_FULL:
//   upward_radar:   Q2A(1:0), Q6A(5:0), Q8B(7:1), Q10A(9:0), Q11C(10:2 + upward_anchor)
//   stage_switcher: Q1A(0:0), Q3B(2:1), Q4C(3:2), Q9A(8:0),  Q12D(11:3 + switcher_anchor)

// Deterministic all-domain-ace trigger:
// Hits all 5 stage_switcher options (Q1A, Q3B, Q4C, Q9A, Q12D) + neutral other picks.
// Scores: stage=50, risk=50, execution=50, bet=67.
const ALL_DOMAIN_ACE_ANSWERS = [0, 2, 1, 2, 0, 1, 1, 0, 0, 1, 0, 3];

// Deterministic dixi-goose trigger:
// Hits all 5 upward_radar options (Q2A, Q6A, Q8B, Q10A, Q11C) + neutral other picks.
// Scores: stage=50, risk=50, execution=33 (<= 50), bet=17.
const DIXI_GOOSE_ANSWERS = [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 2, 0];

// Both gates satisfied simultaneously:
// Hits all 5 upward_radar AND all 5 stage_switcher, with Q5A(0) and Q7B(1).
// Scores: stage=50, risk=50, execution=33 (<= 50), bet=50.
const BOTH_GATES_ANSWERS = [0, 0, 1, 2, 0, 0, 1, 1, 0, 0, 2, 3];

test("scoring exports SECONDARY_MARGIN_THRESHOLD = 3 and detectEasterEgg helper", () => {
  assert.equal(SECONDARY_MARGIN_THRESHOLD, 3);
  assert.equal(typeof detectEasterEgg, "function");
});

test("QUESTIONS and QUESTIONS_FULL have 1:1 parity for weights and tags, with zero overlap between easter tags", () => {
  assert.equal(QUESTIONS.length, 12);
  assert.equal(QUESTIONS_FULL.length, QUESTIONS.length);

  for (let i = 0; i < QUESTIONS.length; i += 1) {
    const q = QUESTIONS[i];
    const qFull = QUESTIONS_FULL[i];
    assert.equal(qFull.id, q.id, `Question ${i + 1} id mismatch`);
    assert.equal(qFull.options.length, q.options.length, `Question ${i + 1} option count mismatch`);

    for (let j = 0; j < q.options.length; j += 1) {
      const opt = q.options[j];
      const optFull = qFull.options[j];
      assert.equal(optFull.label, opt.label, `Q${q.id} opt ${j} label mismatch`);
      assert.deepEqual(optFull.weights, opt.weights, `Q${q.id}${opt.label} weights mismatch`);
      assert.deepEqual(
        optFull.tags || [],
        opt.tags || [],
        `Q${q.id}${opt.label} tags mismatch`
      );

      const tags = new Set(opt.tags || []);
      assert.equal(
        tags.has("upward_radar") && tags.has("stage_switcher"),
        false,
        `Q${q.id}${opt.label} must not carry both upward_radar and stage_switcher`
      );
    }
  }
});

test("EASTER_ARCHETYPES entries have valid https readings, regular partner/clash IDs, and existing static images", () => {
  assert.ok(EASTER_ARCHETYPES.length >= 2);
  const regularIds = new Set(ARCHETYPES.map((a) => a.id));

  for (const arch of EASTER_ARCHETYPES) {
    assert.equal(arch.isEasterEgg, true, `${arch.id}: isEasterEgg must be true`);
    assert.ok(
      arch.easterKind === "positive" || arch.easterKind === "negative",
      `${arch.id}: invalid easterKind ${arch.easterKind}`
    );

    assert.ok(
      regularIds.has(arch.bestPartner.id),
      `${arch.id}: bestPartner.id "${arch.bestPartner.id}" must exist in ARCHETYPES`
    );
    assert.ok(
      regularIds.has(arch.clashWith.id),
      `${arch.id}: clashWith.id "${arch.clashWith.id}" must exist in ARCHETYPES`
    );

    assert.ok(Array.isArray(arch.readings) && arch.readings.length > 0, `${arch.id}: readings missing`);
    for (const reading of arch.readings) {
      assert.equal(
        isSafeExternalUrl(reading.url),
        true,
        `${arch.id}: unsafe reading URL ${reading.url}`
      );
      assert.equal(
        new URL(reading.url).protocol,
        "https:",
        `${arch.id}: reading URL must use https: ${reading.url}`
      );
    }

    assert.ok(
      typeof arch.image === "string" && arch.image.startsWith("/"),
      `${arch.id}: image path must start with /`
    );
    const imgPath = path.join(ROOT, "static", arch.image.replace(/^\/+/, ""));
    assert.equal(
      fs.existsSync(imgPath),
      true,
      `${arch.id}: image file not found at ${imgPath}`
    );
  }
});

test("deterministic all-domain-ace trigger works on both QUESTIONS and QUESTIONS_FULL", () => {
  for (const [label, qs] of [
    ["QUESTIONS", QUESTIONS],
    ["QUESTIONS_FULL", QUESTIONS_FULL]
  ]) {
    const res = calculateResult(ALL_DOMAIN_ACE_ANSWERS, qs);
    assert.equal(res.archetype.id, "all-domain-ace", `${label}: expected all-domain-ace`);
    assert.equal(res.isEasterEgg, true, `${label}: expected isEasterEgg=true`);
    assert.equal(res.easterKind, "positive", `${label}: expected easterKind=positive`);
    assert.equal(res.secondaryArchetype, null, `${label}: expected secondaryArchetype=null`);
  }
});

test("deterministic dixi-goose trigger works on both QUESTIONS and QUESTIONS_FULL", () => {
  for (const [label, qs] of [
    ["QUESTIONS", QUESTIONS],
    ["QUESTIONS_FULL", QUESTIONS_FULL]
  ]) {
    const res = calculateResult(DIXI_GOOSE_ANSWERS, qs);
    assert.equal(res.archetype.id, "dixi-goose", `${label}: expected dixi-goose`);
    assert.equal(res.isEasterEgg, true, `${label}: expected isEasterEgg=true`);
    assert.equal(res.easterKind, "negative", `${label}: expected easterKind=negative`);
    assert.equal(res.secondaryArchetype, null, `${label}: expected secondaryArchetype=null`);
  }
});

test("dixi-goose boundary non-triggers: k-1 hits, missing anchor, and execution guardrail fail", () => {
  // 1. k-1 (3 upward_radar hits with anchor Q11C): drop Q2A and Q6A
  const kMinus1 = [...DIXI_GOOSE_ANSWERS];
  kMinus1[1] = 1; // Q2B (no upward_radar)
  kMinus1[5] = 1; // Q6B (no upward_radar)
  const r1 = calculateResult(kMinus1, QUESTIONS);
  assert.equal(r1.isEasterEgg, false, "3 upward_radar hits with anchor must not trigger");
  assert.notEqual(r1.archetype.id, "dixi-goose");

  // 2. Missing anchor (4 upward_radar hits without Q11C): drop Q11C
  const missingAnchor = [...DIXI_GOOSE_ANSWERS];
  missingAnchor[10] = 0; // Q11A (no upward_anchor)
  const r2 = calculateResult(missingAnchor, QUESTIONS);
  assert.equal(r2.isEasterEgg, false, "4 upward_radar hits without anchor must not trigger");
  assert.notEqual(r2.archetype.id, "dixi-goose");

  // 3. Execution guardrail fail (4 hits with anchor Q11C, but scores.execution > 50):
  // Hits: Q6A(5:0), Q8B(7:1, exec-2), Q10A(9:0, exec-2), Q11C(10:2)
  // Set Q1C(exec+2), Q2C(exec+2), Q7B(exec+2), Q9B(exec+2) => raw.execution = +4 => score 67 > 50
  const execFail = [2, 2, 0, 0, 0, 0, 1, 1, 1, 0, 2, 0];
  const r3 = calculateResult(execFail, QUESTIONS);
  assert.ok(r3.scores.execution > 50, `Expected execution > 50, got ${r3.scores.execution}`);
  assert.equal(r3.isEasterEgg, false, "execution > 50 must block dixi-goose");
  assert.notEqual(r3.archetype.id, "dixi-goose");
});

test("all-domain-ace boundary non-triggers: k-1 hits, missing anchor, and stage/risk guardrail fails", () => {
  // 1. k-1 (3 stage_switcher hits with anchor Q12D): drop Q1A and Q3B
  const kMinus1 = [...ALL_DOMAIN_ACE_ANSWERS];
  kMinus1[0] = 1; // Q1B
  kMinus1[2] = 0; // Q3A
  const r1 = calculateResult(kMinus1, QUESTIONS);
  assert.equal(r1.isEasterEgg, false, "3 stage_switcher hits with anchor must not trigger");
  assert.notEqual(r1.archetype.id, "all-domain-ace");

  // 2. Missing anchor (4 stage_switcher hits without Q12D): drop Q12D
  const missingAnchor = [...ALL_DOMAIN_ACE_ANSWERS];
  missingAnchor[11] = 0; // Q12A
  const r2 = calculateResult(missingAnchor, QUESTIONS);
  assert.equal(r2.isEasterEgg, false, "4 stage_switcher hits without anchor must not trigger");
  assert.notEqual(r2.archetype.id, "all-domain-ace");

  // 3. stage < 33 guardrail fail (4 hits: Q3B, Q4C, Q9A, Q12D; stage = 17, risk = 50)
  const stageLow = [1, 3, 1, 2, 0, 1, 1, 1, 0, 1, 0, 3];
  const r3 = calculateResult(stageLow, QUESTIONS);
  assert.ok(r3.scores.stage < 33, `Expected stage < 33, got ${r3.scores.stage}`);
  assert.ok(r3.scores.risk >= 25 && r3.scores.risk <= 75, `Expected risk in [25,75], got ${r3.scores.risk}`);
  assert.equal(r3.isEasterEgg, false, "stage < 33 must block all-domain-ace");

  // 4. stage > 75 guardrail fail (4 hits: Q1A, Q3B, Q9A, Q12D; stage = 100, risk = 50)
  const stageHigh = [0, 1, 1, 1, 1, 2, 1, 0, 0, 1, 0, 3];
  const r4 = calculateResult(stageHigh, QUESTIONS);
  assert.ok(r4.scores.stage > 75, `Expected stage > 75, got ${r4.scores.stage}`);
  assert.ok(r4.scores.risk >= 25 && r4.scores.risk <= 75, `Expected risk in [25,75], got ${r4.scores.risk}`);
  assert.equal(r4.isEasterEgg, false, "stage > 75 must block all-domain-ace");

  // 5. risk < 25 guardrail fail (4 hits: Q1A, Q4C, Q9A, Q12D; stage = 50, risk = 0)
  const riskLow = [0, 1, 0, 2, 1, 1, 0, 0, 0, 1, 1, 3];
  const r5 = calculateResult(riskLow, QUESTIONS);
  assert.ok(r5.scores.stage >= 33 && r5.scores.stage <= 75, `Expected stage in [33,75], got ${r5.scores.stage}`);
  assert.ok(r5.scores.risk < 25, `Expected risk < 25, got ${r5.scores.risk}`);
  assert.equal(r5.isEasterEgg, false, "risk < 25 must block all-domain-ace");

  // 6. risk > 75 guardrail fail (4 hits: Q1A, Q3B, Q9A, Q12D; stage = 50, risk = 83)
  const riskHigh = [0, 3, 1, 3, 0, 2, 1, 3, 0, 1, 0, 3];
  const r6 = calculateResult(riskHigh, QUESTIONS);
  assert.ok(r6.scores.stage >= 33 && r6.scores.stage <= 75, `Expected stage in [33,75], got ${r6.scores.stage}`);
  assert.ok(r6.scores.risk > 75, `Expected risk > 75, got ${r6.scores.risk}`);
  assert.equal(r6.isEasterEgg, false, "risk > 75 must block all-domain-ace");
});

test("mutual exclusion priority: satisfying both easter gates resolves to dixi-goose", () => {
  const res = calculateResult(BOTH_GATES_ANSWERS, QUESTIONS);
  assert.ok(res.scores.execution <= 50, `Expected execution <= 50, got ${res.scores.execution}`);
  assert.ok(res.scores.stage >= 33 && res.scores.stage <= 75);
  assert.ok(res.scores.risk >= 25 && res.scores.risk <= 75);
  assert.equal(res.archetype.id, "dixi-goose");
  assert.equal(res.isEasterEgg, true);
  assert.equal(res.easterKind, "negative");
  assert.equal(res.secondaryArchetype, null);
});

test("all 6 regular archetypes are deterministically reachable and boundary-hybrid yields distinct secondaryArchetype", () => {
  // Deterministic paths targeting each regular archetype centroid without triggering easter eggs.
  const regularPaths = {
    "heavy-infantry": [1, 3, 0, 2, 2, 1, 0, 2, 3, 3, 1, 0],
    "ocean-fleet": [3, 1, 1, 0, 3, 2, 2, 3, 2, 1, 3, 1],
    amphibious: [3, 1, 1, 0, 1, 1, 2, 1, 3, 3, 0, 2],
    "staff-architect": [1, 3, 0, 3, 0, 3, 0, 2, 0, 2, 1, 1],
    "spec-ops": [0, 2, 1, 0, 3, 2, 1, 3, 2, 1, 3, 1],
    "bastion-keeper": [2, 3, 0, 2, 2, 1, 3, 0, 1, 3, 1, 0]
  };

  for (const [expectedId, answers] of Object.entries(regularPaths)) {
    const res = calculateResult(answers, QUESTIONS);
    assert.equal(res.isEasterEgg, false, `${expectedId}: must not trigger easter egg`);
    assert.equal(res.easterKind, null, `${expectedId}: easterKind must be null`);
    assert.equal(res.archetype.id, expectedId, `Expected ${expectedId}, got ${res.archetype.id}`);
  }

  // Boundary-hybrid path yielding { stage: 50, risk: 50, execution: 50, bet: 50 } without easter eggs:
  // staff-architect dist ≈ 38.47, ocean-fleet dist ≈ 38.52 (diff ≈ 0.05 <= 3)
  const hybridAnswers = [1, 2, 0, 0, 0, 2, 0, 3, 1, 2, 0, 0];
  const hybrid = calculateResult(hybridAnswers, QUESTIONS);
  assert.deepEqual(hybrid.scores, { stage: 50, risk: 50, execution: 50, bet: 50 });
  assert.equal(hybrid.isEasterEgg, false);
  assert.ok(hybrid.secondaryArchetype, "Expected non-null secondaryArchetype on boundary hybrid");
  assert.notEqual(
    hybrid.secondaryArchetype.id,
    hybrid.archetype.id,
    "secondaryArchetype must be distinct from primary archetype"
  );
});

test("exact 4^12 DP distribution matches target easter-egg and regular archetype bands", () => {
  const TOTAL = 4 ** QUESTIONS.length;
  assert.equal(TOTAL, 16_777_216);

  // Pack state into 24-bit integer:
  // sIdx(0..12), rIdx(0..12), eIdx(0..12), bIdx(0..12), ur(0..4), ua(0..1), ss(0..4), sa(0..1)
  const OFFSET = 6; // raw = (idx - 6) * 2
  const pack = (s, r, e, b, ur, ua, ss, sa) =>
    (((((((s << 4) | r) << 4) | e) << 4) | b) << 8) |
    (ur << 5) |
    (ua << 4) |
    (ss << 1) |
    sa;

  let dp = new Map([[pack(OFFSET, OFFSET, OFFSET, OFFSET, 0, 0, 0, 0), 1]]);

  for (const q of QUESTIONS) {
    const next = new Map();
    const opts = q.options.map((opt) => {
      const tags = opt.tags || [];
      return {
        ds: (opt.weights.stage || 0) / 2,
        dr: (opt.weights.risk || 0) / 2,
        de: (opt.weights.execution || 0) / 2,
        db: (opt.weights.bet || 0) / 2,
        dur: tags.includes("upward_radar") ? 1 : 0,
        dua: tags.includes("upward_anchor") ? 1 : 0,
        dss: tags.includes("stage_switcher") ? 1 : 0,
        dsa: tags.includes("switcher_anchor") ? 1 : 0
      };
    });

    for (const [key, count] of dp) {
      const sa = key & 1;
      const ss = (key >> 1) & 7;
      const ua = (key >> 4) & 1;
      const ur = (key >> 5) & 7;
      const b = (key >> 8) & 15;
      const e = (key >> 12) & 15;
      const r = (key >> 16) & 15;
      const s = (key >> 20) & 15;

      for (const o of opts) {
        const nk = pack(
          s + o.ds,
          r + o.dr,
          e + o.de,
          b + o.db,
          Math.min(4, ur + o.dur),
          Math.min(1, ua + o.dua),
          Math.min(4, ss + o.dss),
          Math.min(1, sa + o.dsa)
        );
        next.set(nk, (next.get(nk) || 0) + count);
      }
    }
    dp = next;
  }

  const counts = {};
  for (const arch of ARCHETYPES) counts[arch.id] = 0;
  for (const arch of EASTER_ARCHETYPES) counts[arch.id] = 0;

  // Use synthetic questions carrying just the tag counts to exercise detectEasterEgg directly
  // on every terminal state, ensuring DP cannot drift from scoring.mjs.
  const toScore = (idx) => Math.round(((idx - OFFSET) * 2 + 12) / 24 * 100);
  let totalChecked = 0;

  for (const [key, count] of dp) {
    totalChecked += count;
    const sa = key & 1;
    const ss = (key >> 1) & 7;
    const ua = (key >> 4) & 1;
    const ur = (key >> 5) & 7;
    const b = (key >> 8) & 15;
    const e = (key >> 12) & 15;
    const r = (key >> 16) & 15;
    const s = (key >> 20) & 15;

    const scores = {
      stage: toScore(s),
      risk: toScore(r),
      execution: toScore(e),
      bet: toScore(b)
    };

    const syntheticQs = [];
    const syntheticAns = [];
    for (let i = 0; i < ur; i += 1) {
      syntheticQs.push({
        options: [{ tags: i === 0 && ua ? ["upward_radar", "upward_anchor"] : ["upward_radar"] }]
      });
      syntheticAns.push(0);
    }
    for (let i = 0; i < ss; i += 1) {
      syntheticQs.push({
        options: [{ tags: i === 0 && sa ? ["stage_switcher", "switcher_anchor"] : ["stage_switcher"] }]
      });
      syntheticAns.push(0);
    }

    const easter = detectEasterEgg(syntheticAns, syntheticQs, scores);
    if (easter) {
      counts[easter.id] += count;
      continue;
    }

    let best = ARCHETYPES[0];
    let bestDist = Infinity;
    for (const arch of ARCHETYPES) {
      let sumSq = 0;
      for (const dim of DIMENSIONS) {
        const diff = scores[dim.id] - arch.centroid[dim.id];
        sumSq += diff * diff;
      }
      const dist = Math.sqrt(sumSq);
      if (dist < bestDist) {
        bestDist = dist;
        best = arch;
      }
    }
    counts[best.id] += count;
  }

  assert.equal(totalChecked, TOTAL, "DP total count must equal 4^12");

  const pct = (id) => (counts[id] / TOTAL) * 100;
  const dixiPct = pct("dixi-goose");
  const acePct = pct("all-domain-ace");
  const regularTotalPct = ARCHETYPES.reduce((acc, a) => acc + pct(a.id), 0);

  assert.ok(
    dixiPct >= 0.8 && dixiPct <= 1.5,
    `dixi-goose ${dixiPct.toFixed(4)}% outside [0.8%, 1.5%]`
  );
  assert.ok(
    acePct >= 0.4 && acePct <= 1.2,
    `all-domain-ace ${acePct.toFixed(4)}% outside [0.4%, 1.2%]`
  );
  assert.ok(
    regularTotalPct >= 97.5,
    `combined regular 6 ${regularTotalPct.toFixed(4)}% below 97.5%`
  );

  for (const arch of ARCHETYPES) {
    const p = pct(arch.id);
    assert.ok(
      p >= 13 && p <= 20,
      `${arch.id} ${p.toFixed(4)}% outside [13%, 20%]`
    );
  }
});
