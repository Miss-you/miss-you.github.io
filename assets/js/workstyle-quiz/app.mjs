import { QUESTIONS } from "./data.mjs";
import { calculateResult } from "./scoring.mjs";

const state = {
  view: "landing", // landing | quiz | result
  index: 0,
  answers: Array(QUESTIONS.length).fill(null),
  result: null
};

const el = {
  landing: document.getElementById("view-landing"),
  quiz: document.getElementById("view-quiz"),
  result: document.getElementById("view-result"),
  btnStart: document.getElementById("btn-start"),
  qCounter: document.getElementById("q-counter"),
  qTopic: document.getElementById("q-topic"),
  progressWrap: document.getElementById("progress-bar-wrap"),
  progressFill: document.getElementById("progress-fill"),
  qTitle: document.getElementById("question-title"),
  optionsList: document.getElementById("options-list"),
  quizHint: document.getElementById("quiz-hint"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  resEmblem: document.getElementById("result-emblem"),
  resAvatar: document.getElementById("result-avatar"),
  resStage: document.getElementById("result-stage"),
  resTitle: document.getElementById("result-title"),
  resSubtitle: document.getElementById("result-subtitle"),
  resMotto: document.getElementById("result-motto"),
  resCatchphrase: document.getElementById("result-catchphrase"),
  resSummary: document.getElementById("result-summary"),
  resTags: document.getElementById("result-tags"),
  spectrumList: document.getElementById("spectrum-list"),
  resStrengths: document.getElementById("result-strengths"),
  resPitfalls: document.getElementById("result-pitfalls"),
  resReadings: document.getElementById("result-readings"),
  btnDownload: document.getElementById("btn-download"),
  btnCopy: document.getElementById("btn-copy"),
  btnRetake: document.getElementById("btn-retake"),
  actionStatus: document.getElementById("action-status")
};

function getQuizHint(idx) {
  if (idx <= 2) return "别按面试标准答，按你平时第一反应选";
  if (idx <= 5) return "快过半了，是不是已经想起某个熟悉的同事了？";
  if (idx <= 9) return "后半程，继续按平时怎么干就怎么选";
  if (idx === 10) return "倒数第二题，马上揭晓你的职场兵种";
  return "最后一题，明天复盘会见分晓";
}

function setView(view) {
  state.view = view;
  el.landing.hidden = view !== "landing";
  el.quiz.hidden = view !== "quiz";
  el.result.hidden = view !== "result";
}

function renderQuestion(focusHeading = true) {
  const q = QUESTIONS[state.index];
  const total = QUESTIONS.length;
  const numStr = String(state.index + 1).padStart(2, "0");
  const totalStr = String(total).padStart(2, "0");

  el.qCounter.textContent = `${numStr} / ${totalStr}`;
  el.qTopic.textContent = q.topic;
  el.progressWrap.setAttribute("aria-valuenow", String(state.index + 1));
  el.progressFill.style.width = `${((state.index + 1) / total) * 100}%`;
  el.qTitle.textContent = q.prompt;
  el.quizHint.textContent = getQuizHint(state.index);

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
  const isLast = state.index === total - 1;
  el.btnNext.innerHTML = isLast
    ? '揭晓我的兵种 <span aria-hidden="true">→</span>'
    : '下一题 <span aria-hidden="true">→</span>';
  el.btnNext.disabled = selected === null;

  if (focusHeading) {
    el.qTitle.focus({ preventScroll: true });
  }
}

function selectOption(optIdx) {
  state.answers[state.index] = optIdx;
  const buttons = el.optionsList.querySelectorAll(".option-btn");
  buttons.forEach((btn, i) => {
    btn.setAttribute("aria-checked", String(i === optIdx));
  });
  el.btnNext.disabled = false;
}

function renderResult() {
  const res = calculateResult(state.answers);
  state.result = res;
  const { archetype, spectrum } = res;

  el.resAvatar.src = archetype.image;
  el.resAvatar.alt = archetype.imageAlt;
  el.resStage.textContent = archetype.bestStage;
  el.resTitle.textContent = archetype.name;
  el.resSubtitle.textContent = archetype.english;
  el.resMotto.textContent = `“${archetype.motto}”`;
  el.resCatchphrase.textContent = archetype.catchphrase;
  el.resSummary.textContent = archetype.summary;

  el.resTags.innerHTML = "";
  for (const tag of archetype.tags) {
    const span = document.createElement("span");
    span.className = "result-tag";
    span.textContent = `# ${tag}`;
    el.resTags.appendChild(span);
  }

  el.spectrumList.innerHTML = "";
  for (const dim of spectrum) {
    const item = document.createElement("div");
    item.className = "spectrum-item";

    const labels = document.createElement("div");
    labels.className = "spectrum-labels";

    const left = document.createElement("span");
    left.className = `spectrum-pole${dim.lean === "left" ? " is-dominant" : ""}`;
    left.textContent = dim.leftLabel;

    const score = document.createElement("span");
    score.className = "spectrum-score";
    score.textContent = `${100 - dim.value}% / ${dim.value}%`;

    const right = document.createElement("span");
    right.className = `spectrum-pole${dim.lean === "right" ? " is-dominant" : ""}`;
    right.textContent = dim.rightLabel;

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
  for (const r of archetype.readings) {
    const li = document.createElement("li");
    const src = document.createElement("span");
    src.className = "reading-source";
    src.textContent = `[${r.source}]`;
    li.append(src, document.createTextNode(r.title));
    el.resReadings.appendChild(li);
  }

  el.actionStatus.textContent = "";
  setView("result");
  window.scrollTo({ top: 0, behavior: "smooth" });
  el.resTitle.focus({ preventScroll: true });
}

function measureWrappedLines(ctx, text, maxWidth, maxLines = 4) {
  const chars = Array.from(text);
  const lines = [];
  let line = "";
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      if (lines.length + 1 >= maxLines) {
        lines.push(line.slice(0, -1) + "…");
        return lines;
      }
      lines.push(line);
      line = chars[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrappedLines(ctx, lines, x, y, lineHeight) {
  let currentY = y;
  for (const l of lines) {
    ctx.fillText(l, x, currentY);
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

async function downloadCardPng() {
  if (!state.result) return;
  const { archetype, spectrum } = state.result;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";

  const palette = isDark
    ? {
        bg: "#1a1a1a",
        card: "#242424",
        subtle: "#2c2c29",
        border: "#44443e",
        text: "#e8e8e3",
        muted: "#b0b0a8",
        accent: "#eea086",
        accentSoft: "#3a2721"
      }
    : {
        bg: "#f4f3ee",
        card: "#ffffff",
        subtle: "#f8f8f4",
        border: "#d4d4cf",
        text: "#242422",
        muted: "#696963",
        accent: "#ac482e",
        accentSoft: "#f7eae5"
      };

  const avatarImg = await loadImage(archetype.image);

  const W = 1080;
  const pad = 56;
  const x = pad + 54;
  const innerW = W - x * 2;
  const avatarSize = 228;
  const leftColW = innerW - avatarSize - 32;
  const sans = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  const mono = 'ui-monospace, "SFMono-Regular", Consolas, monospace';

  // Measure dynamic text blocks first so card height stays balanced with zero huge gap
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");

  mctx.font = `600 26px ${sans}`;
  const mottoLines = measureWrappedLines(mctx, `“${archetype.motto}”`, innerW - 48, 2);
  const mottoBoxH = mottoLines.length * 38 + 34;

  mctx.font = `600 22px ${sans}`;
  const catchPrefix = "常见口头禅  ";
  const cpW = mctx.measureText(catchPrefix).width;
  mctx.font = `500 23px ${sans}`;
  const catchLines = measureWrappedLines(mctx, archetype.catchphrase, innerW - cpW, 2);
  const catchH = catchLines.length * 34;

  mctx.font = `400 24px ${sans}`;
  const pitLines = measureWrappedLines(mctx, archetype.pitfalls[0], innerW - 52, 4);
  const pitBoxH = pitLines.length * 36 + 72;

  // Header block height covers both left text column and right 228px penguin portrait
  const headerH = Math.max(avatarSize, 224);

  const contentHeight =
    52 + headerH +
    28 + mottoBoxH +
    30 + catchH +
    14 + 46 + 40 + // divider + spectrum header
    spectrum.length * 90 +
    6 + pitBoxH +
    26 + 36 + // tags row
    74 + // footer breathing room
    pad * 2;

  const H = Math.max(1180, Math.round(contentHeight));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Main card container
  ctx.fillStyle = palette.card;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 24);
  ctx.fill();
  ctx.stroke();

  const headerTop = pad + 52;

  // Right-side Penguin Portrait (clipped rounded square)
  const avatarX = x + innerW - avatarSize;
  const avatarY = headerTop;
  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(avatarX, avatarY, avatarSize, avatarSize, 22);
    ctx.clip();
    ctx.drawImage(avatarImg, avatarX, avatarY, avatarSize, avatarSize);
    ctx.restore();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(avatarX, avatarY, avatarSize, avatarSize, 22);
    ctx.stroke();
  }

  // Left-side Header Text Column (strictly within leftColW = 600px)
  let ly = headerTop + 18;
  ctx.fillStyle = palette.muted;
  ctx.font = `600 19px ${mono}`;
  ctx.fillText("WORKSTYLE QUIZ · 陆军还是海军", x, ly);

  ly += 76;
  ctx.fillStyle = palette.text;
  ctx.font = `700 62px ${sans}`;
  ctx.fillText(archetype.name, x, ly);

  ly += 38;
  ctx.fillStyle = palette.muted;
  ctx.font = `500 20px ${mono}`;
  ctx.fillText(archetype.english, x, ly);

  ly += 24;
  ctx.font = `600 19px ${sans}`;
  const pillW = Math.min(leftColW, ctx.measureText(archetype.bestStage).width + 32);
  ctx.fillStyle = palette.accentSoft;
  ctx.beginPath();
  ctx.roundRect(x, ly, pillW, 38, 19);
  ctx.fill();
  ctx.fillStyle = palette.accent;
  ctx.fillText(archetype.bestStage, x + 16, ly + 25);

  // Full-width Motto Box below header
  let y = headerTop + headerH + 28;
  ctx.fillStyle = palette.subtle;
  ctx.beginPath();
  ctx.roundRect(x, y, innerW, mottoBoxH, 10);
  ctx.fill();
  ctx.fillStyle = palette.accent;
  ctx.fillRect(x, y, 8, mottoBoxH);
  ctx.fillStyle = palette.text;
  ctx.font = `600 26px ${sans}`;
  drawWrappedLines(ctx, mottoLines, x + 26, y + 42, 38);

  y += mottoBoxH + 30;
  // Catchphrase line
  ctx.fillStyle = palette.accent;
  ctx.font = `600 22px ${sans}`;
  ctx.fillText(catchPrefix, x, y);
  ctx.fillStyle = palette.muted;
  ctx.font = `500 23px ${sans}`;
  y = drawWrappedLines(ctx, catchLines, x + cpW, y, 34);

  // Divider
  y += 14;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + innerW, y);
  ctx.stroke();

  y += 46;
  ctx.fillStyle = palette.muted;
  ctx.font = `600 22px ${mono}`;
  ctx.fillText("四维打法光谱", x, y);
  y += 40;

  for (const dim of spectrum) {
    ctx.font = `600 24px ${sans}`;
    ctx.fillStyle = dim.lean === "left" ? palette.accent : palette.text;
    ctx.fillText(dim.shortLeft, x, y);

    const scoreTxt = `${100 - dim.value}% / ${dim.value}%`;
    ctx.fillStyle = palette.muted;
    ctx.font = `600 20px ${mono}`;
    const sw = ctx.measureText(scoreTxt).width;
    ctx.fillText(scoreTxt, x + innerW / 2 - sw / 2, y);

    ctx.font = `600 24px ${sans}`;
    ctx.fillStyle = dim.lean === "right" ? palette.accent : palette.text;
    const rw = ctx.measureText(dim.shortRight).width;
    ctx.fillText(dim.shortRight, x + innerW - rw, y);

    y += 18;
    ctx.fillStyle = palette.subtle;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, innerW, 18, 9);
    ctx.fill();
    ctx.stroke();

    const centerX = x + innerW / 2;
    const markerX = x + (innerW * dim.value) / 100;
    const barStart = Math.min(centerX, markerX);
    const barW = Math.abs(markerX - centerX);
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.roundRect(barStart, y + 1, barW, 16, 8);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(markerX, y + 9, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.card;
    ctx.lineWidth = 3;
    ctx.stroke();

    y += 72;
  }

  // Pitfall highlight box
  y += 6;
  ctx.fillStyle = palette.subtle;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, innerW, pitBoxH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = `600 22px ${sans}`;
  ctx.fillText("换个阶段容易踩的坑", x + 26, y + 40);
  ctx.fillStyle = palette.text;
  ctx.font = `400 24px ${sans}`;
  drawWrappedLines(ctx, pitLines, x + 26, y + 80, 36);

  // Tags row
  y += pitBoxH + 26;
  ctx.font = `500 20px ${sans}`;
  let tagX = x;
  for (const tag of archetype.tags) {
    const label = `# ${tag}`;
    const tw = ctx.measureText(label).width + 26;
    ctx.fillStyle = palette.subtle;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(tagX, y, tw, 36, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.muted;
    ctx.fillText(label, tagX + 13, y + 25);
    tagX += tw + 12;
  }

  // Footer
  const footerY = H - pad - 38;
  ctx.fillStyle = palette.muted;
  ctx.font = `500 20px ${mono}`;
  ctx.fillText("测测你是陆军还是海军 → yousali.com/tools/workstyle-quiz/", x, footerY);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `职场作战风格-${archetype.name}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    el.actionStatus.textContent = "已保存 PNG 分享卡";
  }, "image/png");
}

async function copySummaryText() {
  if (!state.result) return;
  const { archetype, spectrum } = state.result;
  const stageDim = spectrum[0];
  const infDim = spectrum[2];
  const lines = [
    `测了个职场兵种测试，我居然是【${archetype.name}】：“${archetype.motto}”`,
    `口头禅：${archetype.catchphrase}`,
    `容易踩的坑：${archetype.pitfalls[0]}`,
    "",
    `打法光谱：${stageDim.shortLeft} ${100 - stageDim.value}% / ${stageDim.shortRight} ${stageDim.value}% · ${infDim.shortLeft} ${100 - infDim.value}% / ${infDim.shortRight} ${infDim.value}%`,
    `你们来测测看自己是守大盘的陆军，还是爱闯新坑的海军：https://yousali.com/tools/workstyle-quiz/`
  ];
  try {
    await navigator.clipboard.writeText(lines.join("\n"));
    el.actionStatus.textContent = "已复制，快去群里找搭子对线";
  } catch {
    el.actionStatus.textContent = "复制失败，请手动选中页面文字复制";
  }
}

function bindEvents() {
  el.btnStart.addEventListener("click", () => {
    state.index = 0;
    setView("quiz");
    renderQuestion(true);
  });

  el.btnPrev.addEventListener("click", () => {
    if (state.index === 0) {
      setView("landing");
      return;
    }
    state.index -= 1;
    renderQuestion(true);
  });

  el.btnNext.addEventListener("click", () => {
    if (state.answers[state.index] === null) return;
    if (state.index < QUESTIONS.length - 1) {
      state.index += 1;
      renderQuestion(true);
    } else {
      renderResult();
    }
  });

  el.btnDownload.addEventListener("click", downloadCardPng);
  el.btnCopy.addEventListener("click", copySummaryText);
  el.btnRetake.addEventListener("click", () => {
    state.answers = Array(QUESTIONS.length).fill(null);
    state.index = 0;
    state.result = null;
    setView("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.addEventListener("keydown", (e) => {
    if (state.view !== "quiz") return;
    const key = e.key.toLowerCase();
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    if (key in map) {
      e.preventDefault();
      selectOption(map[key]);
    } else if (key === "enter" && state.answers[state.index] !== null) {
      e.preventDefault();
      el.btnNext.click();
    }
  });
}

bindEvents();
