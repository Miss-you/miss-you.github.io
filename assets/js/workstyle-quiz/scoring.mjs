import { ARCHETYPES, DIMENSIONS, QUESTIONS } from "./data.mjs";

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
    archetype: best,
    scores,
    spectrum
  };
}
