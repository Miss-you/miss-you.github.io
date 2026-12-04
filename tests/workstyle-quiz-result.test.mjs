import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { QUESTIONS } from "../assets/js/workstyle-quiz/data.mjs";
import { calculateResult } from "../assets/js/workstyle-quiz/scoring.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseCssTokens(css, selectorPattern) {
  const match = css.match(selectorPattern);
  assert.ok(match, `Expected CSS block matching ${selectorPattern}`);
  const tokens = {};
  for (const [, name, value] of match[1].matchAll(/(--[a-z-]+)\s*:\s*([^;]+);/g)) {
    tokens[name] = value.trim().toLowerCase();
  }
  return tokens;
}

test("calculateResult returns compact shortLeft/shortRight labels for all 4 spectrum axes", () => {
  const answers = Array(QUESTIONS.length).fill(0);
  const { spectrum } = calculateResult(answers, QUESTIONS);

  assert.equal(spectrum.length, 4);
  for (const dim of spectrum) {
    assert.ok(dim.shortLeft && dim.shortLeft.length <= 6, `shortLeft too long: ${dim.shortLeft}`);
    assert.ok(dim.shortRight && dim.shortRight.length <= 6, `shortRight too long: ${dim.shortRight}`);
  }
  assert.deepEqual(
    spectrum.map((d) => [d.shortLeft, d.shortRight]),
    [
      ["守大盘", "闯新坑"],
      ["先筑防线", "挥霍试错"],
      ["攒局借力", "亲自下场"],
      ["稳盘履约", "重注 10%"]
    ]
  );
});

test("result template uses two-column editorial structure, drops scroll-cue, and preserves feedback contract", () => {
  const html = fs.readFileSync(path.join(ROOT, "layouts/workstyle-quiz/single.html"), "utf8");

  assert.equal(html.includes("scroll-cue"), false, "scroll-cue should be removed");
  assert.match(html, /class="result-rail"/);
  assert.match(html, /class="result-report"/);
  assert.match(html, /class="report-section feedback-strip"/);
  assert.match(html, /id="feedback-thanks"/);

  for (const pair of [
    'data-fb-kind="readability" data-fb-value="smooth"',
    'data-fb-kind="readability" data-fb-value="tiring"',
    'data-fb-kind="accuracy" data-fb-value="accurate"',
    'data-fb-kind="accuracy" data-fb-value="off"'
  ]) {
    assert.ok(html.includes(pair), `Missing feedback button attributes: ${pair}`);
  }
});

test("app.mjs toggles is-result, uses short spectrum labels, and aligns canvas palette with CSS tokens", () => {
  const css = fs.readFileSync(path.join(ROOT, "assets/css/workstyle-quiz.css"), "utf8");
  const app = fs.readFileSync(path.join(ROOT, "assets/js/workstyle-quiz/app.mjs"), "utf8");

  assert.match(app, /workspaceEl\.classList\.toggle\("is-result",\s*view === "result"\)/);
  assert.match(app, /left\.textContent = dim\.shortLeft;/);
  assert.match(app, /right\.textContent = dim\.shortRight;/);

  const lightCss = parseCssTokens(css, /:root\s*\{([\s\S]*?)\n\}/);
  const darkCss = parseCssTokens(css, /\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/);

  const paletteMatch = app.match(/const palette = isDark\s*\?\s*\{([\s\S]*?)\}\s*:\s*\{([\s\S]*?)\};/);
  assert.ok(paletteMatch, "Expected light/dark palette object in downloadCardPng()");

  const parseJsObj = (block) => {
    const out = {};
    for (const [, k, v] of block.matchAll(/(\w+)\s*:\s*"([^"]+)"/g)) {
      out[k] = v.trim().toLowerCase();
    }
    return out;
  };

  const darkJs = parseJsObj(paletteMatch[1]);
  const lightJs = parseJsObj(paletteMatch[2]);

  const tokenMap = [
    ["bg", "--bg"],
    ["card", "--surface"],
    ["subtle", "--subtle"],
    ["border", "--border"],
    ["text", "--text"],
    ["muted", "--muted"],
    ["accent", "--accent"],
    ["accentSoft", "--accent-soft"]
  ];

  for (const [jsKey, cssKey] of tokenMap) {
    assert.equal(lightJs[jsKey], lightCss[cssKey], `Light palette mismatch for ${jsKey} vs ${cssKey}`);
    assert.equal(darkJs[jsKey], darkCss[cssKey], `Dark palette mismatch for ${jsKey} vs ${cssKey}`);
  }
});

test("result template and app.mjs wire easter-egg badges and secondary archetype hints", () => {
  const html = fs.readFileSync(path.join(ROOT, "layouts/workstyle-quiz/single.html"), "utf8");
  const app = fs.readFileSync(path.join(ROOT, "assets/js/workstyle-quiz/app.mjs"), "utf8");

  assert.match(html, /id="result-poster"/);
  assert.match(html, /id="result-easter-badge"/);
  assert.match(html, /id="result-secondary"/);

  for (const symbol of ["isEasterEgg", "easterKind", "secondaryArchetype", "rarityBadge"]) {
    assert.ok(app.includes(symbol), `Expected app.mjs to wire ${symbol}`);
  }
});
