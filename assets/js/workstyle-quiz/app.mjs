import { ALL_ARCHETYPES, ARCHETYPES, QUESTIONS } from "./data.mjs";
import { QUESTIONS_FULL } from "./questions-full.mjs";
import { calculateResult } from "./scoring.mjs";
import {
  POSTER_RIGHT_PANEL_BASE_H,
  buildReadingListItem,
  computePosterFooterLayout,
  detectShareEnv,
  resolvePosterModalState,
  traceRoundedRectPath
} from "./share-env.mjs";
import { createTracker, resolveExperiment } from "./telemetry.mjs";

const ARCHETYPE_BY_ID = Object.fromEntries(ALL_ARCHETYPES.map((a) => [a.id, a]));
const AUTO_ADVANCE_MS = 220;
const workspaceEl = document.getElementById("workspace");
const exp = resolveExperiment();
const ACTIVE_QUESTIONS = exp.variant === "full" ? QUESTIONS_FULL : QUESTIONS;
const tracker = createTracker(workspaceEl?.dataset.metricsEndpoint || "", exp);

const state = {
  view: "landing", // landing | quiz | result
  index: 0,
  answers: Array(ACTIVE_QUESTIONS.length).fill(null),
  result: null,
  quizStartedAt: 0,
  stepEnteredAt: 0,
  advanceTimer: null,
  sentFeedback: {},
  posterBlob: null,
  posterDataUrl: "",
  posterFilename: "",
  generatingPoster: false
};

const el = {
  landing: document.getElementById("view-landing"),
  quiz: document.getElementById("view-quiz"),
  result: document.getElementById("view-result"),
  methodDetails: document.getElementById("method-details"),
  btnStart: document.getElementById("btn-start"),
  qCounter: document.getElementById("q-counter"),
  qTopic: document.getElementById("q-topic"),
  progressWrap: document.getElementById("progress-bar-wrap"),
  progressFill: document.getElementById("progress-fill"),
  qTitle: document.getElementById("question-title"),
  optionsList: document.getElementById("options-list"),
  quizHint: document.getElementById("quiz-hint"),
  btnPrev: document.getElementById("btn-prev"),
  btnContinue: document.getElementById("btn-continue"),
  resPoster: document.getElementById("result-poster"),
  resEasterBadge: document.getElementById("result-easter-badge"),
  resSecondary: document.getElementById("result-secondary"),
  resAvatar: document.getElementById("result-avatar"),
  resBubble: document.getElementById("result-bubble"),
  resStage: document.getElementById("result-stage"),
  resTitle: document.getElementById("result-title"),
  resSubtitle: document.getElementById("result-subtitle"),
  resMotto: document.getElementById("result-motto"),
  resSummary: document.getElementById("result-summary"),
  resTags: document.getElementById("result-tags"),
  radarChart: document.getElementById("radar-chart"),
  spectrumList: document.getElementById("spectrum-list"),
  partnerAvatar: document.getElementById("partner-avatar"),
  partnerName: document.getElementById("partner-name"),
  partnerStage: document.getElementById("partner-stage"),
  partnerNote: document.getElementById("partner-note"),
  clashAvatar: document.getElementById("clash-avatar"),
  clashName: document.getElementById("clash-name"),
  clashStage: document.getElementById("clash-stage"),
  clashNote: document.getElementById("clash-note"),
  resStrengths: document.getElementById("result-strengths"),
  resPitfalls: document.getElementById("result-pitfalls"),
  resReadings: document.getElementById("result-readings"),
  btnDownload: document.getElementById("btn-download"),
  btnCopy: document.getElementById("btn-copy"),
  btnRetake: document.getElementById("btn-retake"),
  actionStatus: document.getElementById("action-status"),
  feedbackThanks: document.getElementById("feedback-thanks"),
  variantBadge: document.getElementById("variant-badge"),
  posterModal: document.getElementById("poster-modal"),
  posterBackdrop: document.getElementById("poster-modal-backdrop"),
  posterTip: document.getElementById("poster-modal-tip"),
  posterImg: document.getElementById("poster-preview-img"),
  posterStatus: document.getElementById("poster-modal-status"),
  btnPosterClose: document.getElementById("btn-poster-close"),
  btnPosterCopyImg: document.getElementById("btn-poster-copy-img"),
  btnPosterNativeShare: document.getElementById("btn-poster-native-share"),
  btnPosterDownload: document.getElementById("btn-poster-download")
};

function clearAdvanceTimer() {
  if (state.advanceTimer !== null) {
    window.clearTimeout(state.advanceTimer);
    state.advanceTimer = null;
  }
}

function getQuizHint(idx, total) {
  if (idx <= 2) return "按平时第一反应选，点选即进入下一题";
  if (idx < Math.floor(total / 2)) return "快过半了，是不是已经想起某个熟悉的同事了？";
  if (idx < total - 2) return "后半程，继续按平时怎么干就怎么选";
  if (idx === total - 2) return "倒数第二题，离揭晓只差一步";
  return "最后一题，选完直接揭晓你的职场兵种";
}

function setView(view) {
  clearAdvanceTimer();
  state.view = view;
  el.landing.hidden = view !== "landing";
  el.quiz.hidden = view !== "quiz";
  el.result.hidden = view !== "result";
  if (workspaceEl) {
    workspaceEl.classList.toggle("is-result", view === "result");
  }
  if (el.methodDetails) {
    el.methodDetails.hidden = view === "quiz";
  }
}

function renderQuestion(focusHeading = true) {
  clearAdvanceTimer();
  const q = ACTIVE_QUESTIONS[state.index];
  const total = ACTIVE_QUESTIONS.length;
  const numStr = String(state.index + 1).padStart(2, "0");
  const totalStr = String(total).padStart(2, "0");
  state.stepEnteredAt = Date.now();

  el.qCounter.textContent = `${numStr} / ${totalStr}`;
  el.qTopic.textContent = q.topic;
  el.progressWrap.setAttribute("aria-valuemax", String(total));
  el.progressWrap.setAttribute("aria-valuenow", String(state.index + 1));
  el.progressFill.style.width = `${((state.index + 1) / total) * 100}%`;
  el.qTitle.textContent = q.prompt;
  el.quizHint.textContent = getQuizHint(state.index, total);

  el.optionsList.innerHTML = "";
  const selected = state.answers[state.index];

  q.options.forEach((opt, optIdx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-btn";
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(selected === optIdx));

    const letter = document.createElement("span");
    letter.className = "option-letter";
    letter.textContent = opt.label;

    const text = document.createElement("span");
    text.className = "option-text";
    text.textContent = opt.text;

    btn.append(letter, text);
    btn.addEventListener("click", () => selectOption(optIdx));
    el.optionsList.appendChild(btn);
  });

  el.btnPrev.textContent = state.index === 0 ? "← 返回首页" : "← 上一题";
  if (el.btnContinue) {
    const isLast = state.index === total - 1;
    el.btnContinue.hidden = selected === null;
    el.btnContinue.innerHTML = isLast
      ? '查看结果 <span aria-hidden="true">→</span>'
      : '继续 <span aria-hidden="true">→</span>';
  }

  if (focusHeading) {
    el.qTitle.focus({ preventScroll: true });
  }
}

function advanceCurrentQuestion(expectedIndex = state.index) {
  clearAdvanceTimer();
  if (state.view !== "quiz" || state.index !== expectedIndex) return;
  if (state.answers[state.index] === null) return;
  const stepMs = state.stepEnteredAt ? Date.now() - state.stepEnteredAt : null;
  if (state.index < ACTIVE_QUESTIONS.length - 1) {
    state.index += 1;
    renderQuestion(true);
    tracker.track("quiz_step", { step: state.index + 1, durationMs: stepMs });
  } else {
    tracker.track("quiz_step", { step: ACTIVE_QUESTIONS.length + 1, durationMs: stepMs });
    renderResult();
  }
}

function selectOption(optIdx) {
  if (state.view !== "quiz") return;
  const currentIdx = state.index;
  const q = ACTIVE_QUESTIONS[currentIdx];
  if (!q || optIdx < 0 || optIdx >= q.options.length) return;

  clearAdvanceTimer();
  state.answers[currentIdx] = optIdx;
  const buttons = el.optionsList.querySelectorAll(".option-btn");
  buttons.forEach((btn, i) => {
    btn.setAttribute("aria-checked", String(i === optIdx));
  });

  state.advanceTimer = window.setTimeout(() => {
    state.advanceTimer = null;
    advanceCurrentQuestion(currentIdx);
  }, AUTO_ADVANCE_MS);
}

function renderRadarSvg(scores) {
  const cx = 200;
  const cy = 142;
  const r = 86;
  const axes = [
    { key: "stage", label: "闯新坑", dx: 0, dy: -1, tx: cx, ty: 26, anchor: "middle" },
    { key: "risk", label: "挥霍试错", dx: 1, dy: 0, tx: cx + r + 12, ty: cy + 4, anchor: "start" },
    { key: "execution", label: "亲自下场", dx: 0, dy: 1, tx: cx, ty: cy + r + 26, anchor: "middle" },
    { key: "bet", label: "重注 10%", dx: -1, dy: 0, tx: cx - r - 12, ty: cy + 4, anchor: "end" }
  ];

  const rings = [0.25, 0.5, 0.75, 1]
    .map((scale) => {
      const pts = axes.map((a) => `${cx + a.dx * r * scale},${cy + a.dy * r * scale}`).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="var(--border)" stroke-width="${scale === 1 ? 1.5 : 1}" stroke-dasharray="${scale === 1 ? "" : "3 3"}"/>`;
    })
    .join("");

  const spokes = axes
    .map((a) => `<line x1="${cx}" y1="${cy}" x2="${cx + a.dx * r}" y2="${cy + a.dy * r}" stroke="var(--border)" stroke-width="1"/>`)
    .join("");

  const dataCoords = axes.map((a) => {
    const v = Math.max(14, scores[a.key]) / 100;
    return { x: cx + a.dx * r * v, y: cy + a.dy * r * v, val: scores[a.key] };
  });

  const dataPts = dataCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const dots = dataCoords
    .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>`)
    .join("");

  const labels = axes
    .map((a) => {
      const val = scores[a.key];
      return `<text x="${a.tx}" y="${a.ty}" text-anchor="${a.anchor}" fill="var(--text)" font-size="12" font-weight="600">${a.label} <tspan fill="var(--accent)" font-family="var(--mono)">${val}%</tspan></text>`;
    })
    .join("");

  return `<svg viewBox="0 0 400 284" xmlns="http://www.w3.org/2000/svg">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border)" stroke-width="1" stroke-opacity="0.45"/>
    ${rings}
    ${spokes}
    <polygon points="${dataPts}" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>
    ${dots}
    ${labels}
  </svg>`;
}

function renderResult() {
  const res = calculateResult(state.answers, ACTIVE_QUESTIONS);
  state.result = res;
  const { archetype, secondaryArchetype, isEasterEgg, easterKind, scores, spectrum } = res;
  const totalMs = state.quizStartedAt ? Date.now() - state.quizStartedAt : null;
  tracker.track("quiz_complete", {
    step: ACTIVE_QUESTIONS.length,
    durationMs: totalMs,
    meta: {
      archetype: archetype.id,
      is_easter_egg: isEasterEgg ? 1 : 0,
      ...(secondaryArchetype ? { secondary: secondaryArchetype.id } : {})
    }
  });

  if (el.resPoster) {
    if (isEasterEgg && easterKind) {
      el.resPoster.dataset.easter = easterKind;
    } else {
      delete el.resPoster.dataset.easter;
    }
  }
  if (el.resEasterBadge) {
    if (isEasterEgg) {
      el.resEasterBadge.hidden = false;
      el.resEasterBadge.textContent = `${archetype.rarityBadge} · ${archetype.rarityHint}`;
    } else {
      el.resEasterBadge.hidden = true;
      el.resEasterBadge.textContent = "";
    }
  }
  if (el.resSecondary) {
    if (!isEasterEgg && secondaryArchetype) {
      el.resSecondary.hidden = false;
      el.resSecondary.textContent = `边界兼修：${secondaryArchetype.name}`;
    } else {
      el.resSecondary.hidden = true;
      el.resSecondary.textContent = "";
    }
  }

  el.resAvatar.src = archetype.image;
  el.resAvatar.alt = archetype.imageAlt;
  el.resBubble.textContent = `“${archetype.bubble}”`;
  el.resStage.textContent = archetype.bestStage;
  el.resTitle.textContent = archetype.name;
  el.resSubtitle.textContent = archetype.english;
  el.resMotto.textContent = `“${archetype.motto}”`;
  el.resSummary.textContent = archetype.summary;

  el.resTags.innerHTML = "";
  for (const tag of archetype.tags) {
    const span = document.createElement("span");
    span.className = "result-tag";
    span.textContent = `# ${tag}`;
    el.resTags.appendChild(span);
  }

  el.radarChart.innerHTML = renderRadarSvg(scores);

  el.spectrumList.innerHTML = "";
  for (const dim of spectrum) {
    const item = document.createElement("div");
    item.className = "spectrum-item";

    const labels = document.createElement("div");
    labels.className = "spectrum-labels";

    const left = document.createElement("span");
    left.className = `spectrum-pole${dim.lean === "left" ? " is-dominant" : ""}`;
    left.textContent = dim.shortLeft;

    const score = document.createElement("span");
    score.className = "spectrum-score";
    score.textContent = `${100 - dim.value}% / ${dim.value}%`;

    const right = document.createElement("span");
    right.className = `spectrum-pole spectrum-pole--right${dim.lean === "right" ? " is-dominant" : ""}`;
    right.textContent = dim.shortRight;

    labels.append(left, score, right);

    const track = document.createElement("div");
    track.className = "spectrum-track";

    const center = document.createElement("div");
    center.className = "spectrum-center";

    const bar = document.createElement("div");
    bar.className = "spectrum-bar";
    const start = Math.min(50, dim.value);
    const width = Math.abs(dim.value - 50);
    bar.style.left = `${start}%`;
    bar.style.width = `${width}%`;

    const marker = document.createElement("div");
    marker.className = "spectrum-marker";
    marker.style.left = `${dim.value}%`;

    track.append(center, bar, marker);

    const desc = document.createElement("p");
    desc.className = "spectrum-desc";
    desc.textContent = dim.desc;

    item.append(labels, track, desc);
    el.spectrumList.appendChild(item);
  }

  // Compatibility cards
  const partner = ARCHETYPE_BY_ID[archetype.bestPartner.id];
  const clash = ARCHETYPE_BY_ID[archetype.clashWith.id];
  if (partner) {
    el.partnerAvatar.src = partner.image;
    el.partnerAvatar.alt = partner.name;
    el.partnerName.textContent = partner.name;
    el.partnerStage.textContent = partner.bestStage.replace("最适配：", "");
    el.partnerNote.textContent = archetype.bestPartner.note;
  }
  if (clash) {
    el.clashAvatar.src = clash.image;
    el.clashAvatar.alt = clash.name;
    el.clashName.textContent = clash.name;
    el.clashStage.textContent = clash.bestStage.replace("最适配：", "");
    el.clashNote.textContent = archetype.clashWith.note;
  }

  el.resStrengths.innerHTML = "";
  for (const s of archetype.strengths) {
    const li = document.createElement("li");
    li.textContent = s;
    el.resStrengths.appendChild(li);
  }

  el.resPitfalls.innerHTML = "";
  for (const p of archetype.pitfalls) {
    const li = document.createElement("li");
    li.textContent = p;
    el.resPitfalls.appendChild(li);
  }

  el.resReadings.innerHTML = "";
  for (const [index, r] of archetype.readings.entries()) {
    const li = buildReadingListItem(document, r, {
      archetypeId: archetype.id,
      index,
      onTrack: (meta) => tracker.track("quiz_reading_click", { meta })
    });
    el.resReadings.appendChild(li);
  }

  el.actionStatus.textContent = "";
  setView("result");
  window.scrollTo({ top: 0, behavior: "smooth" });
  el.resTitle.focus({ preventScroll: true });
}

function measureWrappedLines(ctx, text, maxWidth, maxLines = 4) {
  const chars = Array.from(text);
  const noLineStart = new Set(["，", "。", "、", "；", "：", "！", "？", "》", "”", "」", "）"]);
  const lines = [];
  let line = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0 && !noLineStart.has(ch)) {
      if (lines.length + 1 >= maxLines) {
        lines.push(line.slice(0, -1) + "…");
        return lines;
      }
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrappedLines(ctx, lines, x, y, lineHeight, centered = false) {
  let currentY = y;
  for (const l of lines) {
    if (centered) {
      const w = ctx.measureText(l).width;
      ctx.fillText(l, x - w / 2, currentY);
    } else {
      ctx.fillText(l, x, currentY);
    }
    currentY += lineHeight;
  }
  return currentY;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCanvasRadar(ctx, cx, cy, r, scores, palette, sans) {
  const axes = [
    { key: "stage", label: "闯新坑", dx: 0, dy: -1, ox: 0, oy: -16, align: "center" },
    { key: "risk", label: "挥霍试错", dx: 1, dy: 0, ox: 12, oy: 6, align: "left" },
    { key: "execution", label: "亲自下场", dx: 0, dy: 1, ox: 0, oy: 26, align: "center" },
    { key: "bet", label: "重注 10%", dx: -1, dy: 0, ox: -12, oy: 6, align: "right" }
  ];

  // Outer subtle circle
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Concentric diamonds
  for (const scale of [0.25, 0.5, 0.75, 1]) {
    ctx.beginPath();
    axes.forEach((a, i) => {
      const px = cx + a.dx * r * scale;
      const py = cy + a.dy * r * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = scale === 1 ? 2 : 1;
    ctx.stroke();
  }

  // Spokes
  for (const a of axes) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + a.dx * r, cy + a.dy * r);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Data polygon
  const pts = axes.map((a) => {
    const v = Math.max(14, scores[a.key]) / 100;
    return { x: cx + a.dx * r * v, y: cy + a.dy * r * v };
  });
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = 0.24;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = palette.accent;
    ctx.fill();
    ctx.strokeStyle = palette.card;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Labels
  ctx.font = `600 19px ${sans}`;
  ctx.fillStyle = palette.text;
  ctx.textAlign = "center";
  for (const a of axes) {
    ctx.textAlign = a.align;
    ctx.fillText(`${a.label}`, cx + a.dx * r + a.ox, cy + a.dy * r + a.oy);
  }
  ctx.textAlign = "left";
}

async function downloadCardPng() {
  if (!state.result || state.generatingPoster) return;
  state.generatingPoster = true;
  if (el.btnDownload) el.btnDownload.disabled = true;
  try {
    const { archetype, isEasterEgg, easterKind, scores, spectrum } = state.result;
    const partner = ARCHETYPE_BY_ID[archetype.bestPartner.id];
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    const palette = isDark
      ? {
          bg: "#171716",
          card: "#20201e",
          subtle: "#292926",
          border: "#33332f",
          text: "#ecece6",
          muted: "#a8a8a0",
          accent: "#eea086",
          accentSoft: "#36251f"
        }
      : {
          bg: "#f4f3ee",
          card: "#ffffff",
          subtle: "#f7f6f1",
          border: "#e1e0d9",
          text: "#1e1e1c",
          muted: "#696963",
          accent: "#ac482e",
          accentSoft: "#f6ebe6"
        };

    const easterTheme = isEasterEgg
      ? easterKind === "negative"
        ? isDark
          ? { border: "#fb7185", badgeBg: "#321620", badgeText: "#fda4af", badgeStroke: "#fb7185" }
          : { border: "#be123c", badgeBg: "#fff1f2", badgeText: "#9f1239", badgeStroke: "#e11d48" }
        : isDark
          ? { border: "#f59e0b", badgeBg: "#2b2414", badgeText: "#fde68a", badgeStroke: "#f59e0b" }
          : { border: "#b45309", badgeBg: "#e6f4f7", badgeText: "#0f4c5c", badgeStroke: "#b45309" }
      : null;

    const [avatarImg, qrImg] = await Promise.all([
      loadImage(archetype.image),
      loadImage("/assets/workstyle-quiz/qr-quiz.png")
    ]);

    const W = 1080;
    const pad = 52;
    const x = pad + 54;
    const innerW = W - x * 2;
    const sans = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    const mono = 'ui-monospace, "SFMono-Regular", Consolas, monospace';

    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");

    mctx.font = `700 28px ${sans}`;
    const mottoLines = measureWrappedLines(mctx, `“${archetype.motto}”`, innerW - 64, 2);
    const mottoBoxH = mottoLines.length * 40 + 36;

    mctx.font = `400 22px ${sans}`;
    const pitLines = measureWrappedLines(mctx, archetype.pitfalls[0], 470, 3);
    const rightPanelH = POSTER_RIGHT_PANEL_BASE_H + pitLines.length * 32;
    const splitBoxH = Math.max(330, rightPanelH);

    const artSize = 500;
    const easterExtraH = isEasterEgg ? 56 : 0;
    const { footerH } = computePosterFooterLayout({ hasQr: Boolean(qrImg) });
    const H = Math.round(
      pad * 2 +
      56 + // eyebrow
      easterExtraH +
      82 + // title
      36 + // english
      52 + // stage pill
      34 + artSize +
      28 + mottoBoxH +
      24 + 40 + // tags
      28 + splitBoxH +
      footerH
    );

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Outer Poster Card
    ctx.fillStyle = palette.card;
    ctx.strokeStyle = easterTheme ? easterTheme.border : palette.border;
    ctx.lineWidth = easterTheme ? 3 : 2;
    traceRoundedRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, 28);
    ctx.fill();
    ctx.stroke();

    let y = pad + 56;
    ctx.textAlign = "center";

    // Eyebrow
    ctx.fillStyle = palette.muted;
    ctx.font = `600 20px ${mono}`;
    ctx.fillText("WORKSTYLE QUIZ · 陆军还是海军", W / 2, y);

    // Easter Egg Badge Pill
    if (isEasterEgg && easterTheme) {
      y += 18;
      const badgeText = `${archetype.rarityBadge} · ${archetype.rarityHint}`;
      ctx.font = `600 19px ${mono}`;
      const badgeW = Math.min(innerW, ctx.measureText(badgeText).width + 44);
      const badgeH = 38;
      ctx.fillStyle = easterTheme.badgeBg;
      ctx.strokeStyle = easterTheme.badgeStroke;
      ctx.lineWidth = 1.8;
      traceRoundedRectPath(ctx, W / 2 - badgeW / 2, y, badgeW, badgeH, 19);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = easterTheme.badgeText;
      ctx.fillText(badgeText, W / 2, y + 26);
      y += badgeH;
    }

    // Big Title
    y += 80;
    ctx.fillStyle = palette.text;
    ctx.font = `700 68px ${sans}`;
    ctx.fillText(archetype.name, W / 2, y);

    // English Subtitle
    y += 38;
    ctx.fillStyle = palette.muted;
    ctx.font = `500 21px ${mono}`;
    ctx.fillText(archetype.english, W / 2, y);

    // Stage Pill
    y += 20;
    ctx.font = `600 21px ${sans}`;
    const pillW = Math.min(innerW, ctx.measureText(archetype.bestStage).width + 40);
    ctx.fillStyle = palette.accentSoft;
    traceRoundedRectPath(ctx, W / 2 - pillW / 2, y, pillW, 42, 21);
    ctx.fill();
    ctx.fillStyle = palette.accent;
    ctx.fillText(archetype.bestStage, W / 2, y + 29);

    // BIG Centered Penguin Illustration
    y += 70;
    const artX = W / 2 - artSize / 2;
    if (avatarImg) {
      ctx.save();
      traceRoundedRectPath(ctx, artX, y, artSize, artSize, 28);
      ctx.clip();
      ctx.drawImage(avatarImg, artX, y, artSize, artSize);
      ctx.restore();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2.5;
      traceRoundedRectPath(ctx, artX, y, artSize, artSize, 28);
      ctx.stroke();
    }

    // Comic Speech Bubble overlapping top-right of big penguin
    ctx.font = `700 24px ${sans}`;
    const bubbleText = `“${archetype.bubble}”`;
    const bubbleW = Math.min(420, ctx.measureText(bubbleText).width + 44);
    const bubbleX = artX + artSize - bubbleW + 24;
    const bubbleY = y - 18;
    ctx.fillStyle = palette.text;
    traceRoundedRectPath(ctx, bubbleX, bubbleY, bubbleW, 54, [24, 24, 24, 6]);
    ctx.fill();
    ctx.fillStyle = palette.card;
    ctx.textAlign = "center";
    ctx.fillText(bubbleText, bubbleX + bubbleW / 2, bubbleY + 35);

    // Motto Box
    y += artSize + 28;
    ctx.fillStyle = palette.subtle;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    traceRoundedRectPath(ctx, x, y, innerW, mottoBoxH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = palette.text;
    ctx.font = `700 28px ${sans}`;
    drawWrappedLines(ctx, mottoLines, W / 2, y + 46, 40, true);

    // Centered Tags Row
    y += mottoBoxH + 22;
    ctx.font = `600 20px ${sans}`;
    const tagWidths = archetype.tags.map((t) => ctx.measureText(`# ${t}`).width + 32);
    const totalTagW = tagWidths.reduce((a, b) => a + b, 0) + (archetype.tags.length - 1) * 14;
    let tagX = W / 2 - totalTagW / 2;
    archetype.tags.forEach((t, i) => {
      ctx.fillStyle = palette.accentSoft;
      traceRoundedRectPath(ctx, tagX, y, tagWidths[i], 38, 19);
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillText(`# ${t}`, tagX + 16, y + 26);
      tagX += tagWidths[i] + 14;
    });

    // Bottom Split Card: Left = 4-Axis Radar Chart, Right = Scores + Partner + Pitfall
    y += 62;
    ctx.fillStyle = palette.subtle;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    traceRoundedRectPath(ctx, x, y, innerW, splitBoxH, 18);
    ctx.fill();
    ctx.stroke();

    // Left Radar
    drawCanvasRadar(ctx, x + 184, y + splitBoxH / 2, 102, scores, palette, sans);

    // Vertical divider
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 364, y + 26);
    ctx.lineTo(x + 364, y + splitBoxH - 26);
    ctx.stroke();

    // Right column details
    const rx = x + 392;
    let ry = y + 44;
    ctx.fillStyle = palette.accent;
    ctx.font = `600 20px ${mono}`;
    ctx.fillText("四维属性", rx, ry);

    ry += 36;
    ctx.font = `600 21px ${sans}`;
    for (const dim of spectrum) {
      ctx.fillStyle = palette.text;
      ctx.fillText(`${dim.shortLeft} ${100 - dim.value}%  ·  ${dim.shortRight} ${dim.value}%`, rx, ry);
      ry += 32;
    }

    if (partner) {
      ry += 12;
      ctx.fillStyle = palette.muted;
      ctx.font = `600 20px ${sans}`;
      ctx.fillText(`最佳拍档：${partner.name}`, rx, ry);
      ry += 34;
    }

    ctx.fillStyle = palette.accent;
    ctx.font = `600 20px ${sans}`;
    ctx.fillText("容易踩的坑", rx, ry);
    ry += 32;
    ctx.fillStyle = palette.text;
    ctx.font = `400 22px ${sans}`;
    drawWrappedLines(ctx, pitLines, rx, ry, 32, false);

    // Footer with Offline QR Code for WeChat Group Sharing
    if (qrImg) {
      const footer = computePosterFooterLayout({
        x,
        innerW,
        splitBottomY: y + splitBoxH,
        hasQr: true
      });

      ctx.textAlign = "left";
      ctx.fillStyle = palette.text;
      ctx.font = `700 28px ${sans}`;
      ctx.fillText("长按扫码，测测你该上船还是守土", x, footer.titleY);
      ctx.fillStyle = palette.muted;
      ctx.font = `500 22px ${sans}`;
      ctx.fillText("陆军守盘 vs 海军上船", x, footer.subY);
      ctx.font = `500 20px ${mono}`;
      ctx.fillText("yousali.com/tools/workstyle-quiz/", x, footer.urlY);

      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.5;
      traceRoundedRectPath(ctx, footer.qrX, footer.qrY, footer.qrBox, footer.qrBox, 16);
      ctx.fill();
      ctx.stroke();
      ctx.drawImage(
        qrImg,
        footer.qrX + footer.qrPad,
        footer.qrY + footer.qrPad,
        footer.qrSize,
        footer.qrSize
      );
    } else {
      const footerY = H - pad - 34;
      ctx.textAlign = "center";
      ctx.fillStyle = palette.muted;
      ctx.font = `500 20px ${mono}`;
      ctx.fillText("测测你是陆军还是海军 → yousali.com/tools/workstyle-quiz/", W / 2, footerY);
    }

    const filename = isEasterEgg
      ? `职场作战风格-隐藏款-${archetype.name}.png`
      : `职场作战风格-${archetype.name}.png`;
    const dataUrl = canvas.toDataURL("image/png");
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

    state.posterDataUrl = dataUrl;
    state.posterBlob = blob;
    state.posterFilename = filename;

    openPosterModal(archetype.id);
  } catch {
    el.actionStatus.textContent = "海报生成失败，请稍后重试";
  } finally {
    state.generatingPoster = false;
    if (el.btnDownload) el.btnDownload.disabled = false;
  }
}

function openPosterModal(archetypeId) {
  if (!el.posterModal || !state.posterDataUrl) return;
  const env = detectShareEnv(navigator);

  el.posterImg.src = state.posterDataUrl;
  el.posterStatus.textContent = "";

  const canCopyImgCapability =
    Boolean(state.posterBlob) &&
    Boolean(navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof window.ClipboardItem !== "undefined");

  let canNativeShareCapability = false;
  if (
    !env.isWeChat &&
    env.isMobile &&
    state.posterBlob &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  ) {
    try {
      const f = new File([state.posterBlob], state.posterFilename, { type: "image/png" });
      canNativeShareCapability = navigator.canShare({ files: [f] });
    } catch {
      canNativeShareCapability = false;
    }
  }

  const modalState = resolvePosterModalState(env, {
    canCopyImgCapability,
    canNativeShareCapability
  });

  el.posterTip.textContent = modalState.tip;
  el.btnPosterCopyImg.hidden = !modalState.showCopyImg;
  el.btnPosterNativeShare.hidden = !modalState.showNativeShare;
  if (modalState.nativeShareLabel) {
    el.btnPosterNativeShare.textContent = modalState.nativeShareLabel;
  }
  el.btnPosterDownload.hidden = !modalState.showDownload;

  el.posterModal.hidden = false;
  document.body.style.overflow = "hidden";
  el.actionStatus.textContent = modalState.actionStatus;
  tracker.track("quiz_share", { meta: { action: "open_poster", archetype: archetypeId } });
}

function closePosterModal() {
  if (!el.posterModal || el.posterModal.hidden) return;
  el.posterModal.hidden = true;
  document.body.style.overflow = "";
}

function triggerPosterDownload() {
  if (!state.posterBlob && !state.posterDataUrl) return;
  const url = state.posterBlob ? URL.createObjectURL(state.posterBlob) : state.posterDataUrl;
  const a = document.createElement("a");
  a.href = url;
  a.download = state.posterFilename || "职场作战风格海报.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (state.posterBlob) {
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  el.posterStatus.textContent = "已触发下载 PNG 海报";
  if (state.result) {
    tracker.track("quiz_share", { meta: { action: "download", archetype: state.result.archetype.id } });
  }
}

async function copyPosterImage() {
  if (!state.posterBlob || !navigator.clipboard || typeof window.ClipboardItem === "undefined") return;
  try {
    await navigator.clipboard.write([new window.ClipboardItem({ "image/png": state.posterBlob })]);
    el.posterStatus.textContent = "已复制图片，去微信群直接粘贴即可";
    if (state.result) {
      tracker.track("quiz_share", { meta: { action: "copy_image", archetype: state.result.archetype.id } });
    }
  } catch {
    el.posterStatus.textContent = "当前浏览器不支持直接复制图片，请右键图片复制或下载 PNG";
  }
}

async function nativeSharePoster() {
  if (!state.posterBlob || typeof navigator.share !== "function") return;
  try {
    const file = new File([state.posterBlob], state.posterFilename, { type: "image/png" });
    await navigator.share({ files: [file] });
    el.posterStatus.textContent = "已调起系统分享";
    if (state.result) {
      tracker.track("quiz_share", { meta: { action: "native_share", archetype: state.result.archetype.id } });
    }
  } catch (err) {
    if (err && err.name !== "AbortError") {
      el.posterStatus.textContent = "系统分享未完成，请直接长按上方海报保存";
    }
  }
}

function fallbackCopyText(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.top = "-9999px";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    ta.remove();
  }
  return copied;
}

async function copySummaryText() {
  if (!state.result) return;
  const { archetype, secondaryArchetype, isEasterEgg, spectrum } = state.result;
  const partner = ARCHETYPE_BY_ID[archetype.bestPartner.id];
  const stageDim = spectrum[0];
  const infDim = spectrum[2];
  const firstLine =
    isEasterEgg && archetype.shareHook
      ? archetype.shareHook
      : !isEasterEgg && secondaryArchetype
        ? `测了个职场兵种测试，我居然是【${archetype.name}】(兼修【${secondaryArchetype.name}】)：“${archetype.motto}”`
        : `测了个职场兵种测试，我居然是【${archetype.name}】：“${archetype.motto}”`;
  const lines = [
    firstLine,
    `口头禅：${archetype.catchphrase}`,
    `容易踩的坑：${archetype.pitfalls[0]}`,
    partner ? `最佳拍档：【${partner.name}】` : "",
    "",
    `打法光谱：${stageDim.shortLeft} ${100 - stageDim.value}% / ${stageDim.shortRight} ${stageDim.value}% · ${infDim.shortLeft} ${100 - infDim.value}% / ${infDim.shortRight} ${infDim.value}%`,
    `你们来测测看自己是守大盘的陆军，还是爱闯新坑的海军：https://yousali.com/tools/workstyle-quiz/`
  ].filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""));

  const text = lines.join("\n");
  let copied = false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }
  if (!copied) {
    copied = fallbackCopyText(text);
  }
  if (copied) {
    el.actionStatus.textContent = "已复制，快去群里找搭子对线";
    tracker.track("quiz_share", { meta: { action: "copy", archetype: archetype.id } });
  } else {
    el.actionStatus.textContent = "复制失败，请手动选中页面文字复制";
  }
}

function resetFeedbackUI() {
  state.sentFeedback = {};
  document.querySelectorAll(".fb-btn").forEach((btn) => btn.classList.remove("is-picked"));
  if (el.feedbackThanks) {
    el.feedbackThanks.textContent = "不采集你的答题选项，只统计整体顺手程度";
  }
}

function bindEvents() {
  if (el.variantBadge) {
    el.variantBadge.textContent = `YDD / QUIZ · v:${exp.variant}`;
  }
  tracker.track("quiz_view");

  el.btnStart.addEventListener("click", () => {
    clearAdvanceTimer();
    state.index = 0;
    state.quizStartedAt = Date.now();
    tracker.track("quiz_start");
    setView("quiz");
    renderQuestion(true);
    tracker.track("quiz_step", { step: 1, durationMs: 0 });
  });

  el.btnPrev.addEventListener("click", () => {
    clearAdvanceTimer();
    if (state.index === 0) {
      setView("landing");
      return;
    }
    state.index -= 1;
    renderQuestion(true);
  });

  el.btnContinue?.addEventListener("click", () => {
    advanceCurrentQuestion(state.index);
  });

  el.btnDownload.addEventListener("click", downloadCardPng);
  el.btnPosterClose?.addEventListener("click", closePosterModal);
  el.posterBackdrop?.addEventListener("click", closePosterModal);
  el.btnPosterDownload?.addEventListener("click", triggerPosterDownload);
  el.btnPosterCopyImg?.addEventListener("click", copyPosterImage);
  el.btnPosterNativeShare?.addEventListener("click", nativeSharePoster);
  el.btnCopy.addEventListener("click", copySummaryText);
  el.btnRetake.addEventListener("click", () => {
    state.answers = Array(ACTIVE_QUESTIONS.length).fill(null);
    state.index = 0;
    state.result = null;
    state.quizStartedAt = 0;
    if (el.resPoster) {
      delete el.resPoster.dataset.easter;
    }
    if (el.resEasterBadge) {
      el.resEasterBadge.hidden = true;
      el.resEasterBadge.textContent = "";
    }
    if (el.resSecondary) {
      el.resSecondary.hidden = true;
      el.resSecondary.textContent = "";
    }
    resetFeedbackUI();
    tracker.resetSession();
    setView("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.querySelectorAll(".fb-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kind = btn.dataset.fbKind;
      const value = btn.dataset.fbValue;
      if (!kind || !value) return;
      document
        .querySelectorAll(`.fb-btn[data-fb-kind="${kind}"]`)
        .forEach((b) => b.classList.toggle("is-picked", b === btn));
      if (state.sentFeedback[kind] !== value) {
        state.sentFeedback[kind] = value;
        tracker.track("quiz_feedback", { meta: { kind, value } });
      }
      if (el.feedbackThanks) {
        el.feedbackThanks.textContent = "收到，感谢帮我调题！";
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && el.posterModal && !el.posterModal.hidden) {
      closePosterModal();
      return;
    }
    if (state.view !== "quiz") return;
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    if (key in map) {
      e.preventDefault();
      selectOption(map[key]);
    } else if (
      key === "enter" &&
      state.answers[state.index] !== null &&
      !(e.target instanceof Element && e.target.closest("button, a, summary, input, textarea, select"))
    ) {
      e.preventDefault();
      advanceCurrentQuestion(state.index);
    }
  });
}

bindEvents();
