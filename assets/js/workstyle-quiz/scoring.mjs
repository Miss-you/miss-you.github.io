import { ARCHETYPES, DIMENSIONS, EASTER_ARCHETYPES, QUESTIONS } from "./data.mjs";

const EASTER_BY_ID = new Map(EASTER_ARCHETYPES.map((arch) => [arch.id, arch]));

export const SECONDARY_MARGIN_THRESHOLD = 3;

export function detectEasterEgg(answers, questions, scores) {
  let upwardRadar = 0;
  let upwardAnchor = 0;
  let stageSwitcher = 0;
  let switcherAnchor = 0;

  questions.forEach((q, idx) => {
    const choiceIndex = answers[idx];
    const opt = q.options[choiceIndex];
    if (!opt || !Array.isArray(opt.tags)) return;
    for (const tag of opt.tags) {
      if (tag === "upward_radar") upwardRadar += 1;
      else if (tag === "upward_anchor") upwardAnchor += 1;
      else if (tag === "stage_switcher") stageSwitcher += 1;
      else if (tag === "switcher_anchor") switcherAnchor += 1;
    }
  });

  if (upwardRadar >= 4 && upwardAnchor >= 1 && scores.execution <= 50) {
    return EASTER_BY_ID.get("dixi-goose") || null;
  }

  if (
    stageSwitcher >= 4 &&
    switcherAnchor >= 1 &&
    scores.stage >= 33 &&
    scores.stage <= 75 &&
    scores.risk >= 25 &&
    scores.risk <= 75
  ) {
    return EASTER_BY_ID.get("all-domain-ace") || null;
  }

  return null;
}

function getDimensionBounds(questions) {
  const bounds = {};
  for (const dim of DIMENSIONS) {
    bounds[dim.id] = { min: 0, max: 0 };
  }
  for (const q of questions) {
    for (const dim of DIMENSIONS) {
      let qMin = Infinity;
      let qMax = -Infinity;
      for (const opt of q.options) {
        const w = opt.weights[dim.id] || 0;
        if (w < qMin) qMin = w;
        if (w > qMax) qMax = w;
      }
      bounds[dim.id].min += qMin;
      bounds[dim.id].max += qMax;
    }
  }
  return bounds;
}

export function calculateResult(answers, questions = QUESTIONS) {
  const bounds = getDimensionBounds(questions);
  const raw = {};
  for (const dim of DIMENSIONS) raw[dim.id] = 0;

  questions.forEach((q, idx) => {
    const choiceIndex = answers[idx];
    const opt = q.options[choiceIndex];
    if (!opt) return;
    for (const [key, val] of Object.entries(opt.weights)) {
      raw[key] += val;
    }
  });

  const scores = {};
  for (const dim of DIMENSIONS) {
    const { min, max } = bounds[dim.id];
    const ratio = max === min ? 0.5 : (raw[dim.id] - min) / (max - min);
    scores[dim.id] = Math.round(Math.max(0, Math.min(100, ratio * 100)));
  }

  let best = null;
  let bestDist = Infinity;
  let second = null;
  let secondDist = Infinity;

  for (const arch of ARCHETYPES) {
    let sumSq = 0;
    for (const dim of DIMENSIONS) {
      const diff = scores[dim.id] - arch.centroid[dim.id];
      sumSq += diff * diff;
    }
    const dist = Math.sqrt(sumSq);
    if (dist < bestDist) {
      second = best;
      secondDist = bestDist;
      best = arch;
      bestDist = dist;
    } else if (dist < secondDist) {
      second = arch;
      secondDist = dist;
    }
  }

  const easter = detectEasterEgg(answers, questions, scores);

  const spectrum = DIMENSIONS.map((dim) => {
    const value = scores[dim.id];
    let lean = "balanced";
    let desc = dim.midDesc;
    if (value <= 42) {
      lean = "left";
      desc = dim.leftDesc;
    } else if (value >= 58) {
      lean = "right";
      desc = dim.rightDesc;
    }
    return { ...dim, value, lean, desc };
  });

  return {
    archetype: easter || best,
    secondaryArchetype:
      !easter && second && secondDist - bestDist <= SECONDARY_MARGIN_THRESHOLD
        ? second
        : null,
    isEasterEgg: Boolean(easter),
    easterKind: easter ? easter.easterKind : null,
    scores,
    spectrum
  };
}
