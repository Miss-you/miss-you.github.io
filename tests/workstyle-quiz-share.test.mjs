import test from "node:test";
import assert from "node:assert/strict";
import { ARCHETYPES } from "../assets/js/workstyle-quiz/data.mjs";
import {
  POSTER_RIGHT_PANEL_BASE_H,
  buildReadingListItem,
  computePosterFooterLayout,
  detectShareEnv,
  isSafeExternalUrl,
  resolvePosterModalState,
  traceRoundedRectPath
} from "../assets/js/workstyle-quiz/share-env.mjs";

test("detectShareEnv identifies iPhone, iPad, and iPadOS desktop mode", () => {
  const iphone = detectShareEnv({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    platform: "iPhone",
    maxTouchPoints: 5
  });
  assert.deepEqual(iphone, { isWeChat: false, isIOS: true, isAndroid: false, isMobile: true });

  const ipad = detectShareEnv({
    userAgent: "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
    platform: "iPad",
    maxTouchPoints: 5
  });
  assert.deepEqual(ipad, { isWeChat: false, isIOS: true, isAndroid: false, isMobile: true });

  const ipadDesktop = detectShareEnv({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    platform: "MacIntel",
    maxTouchPoints: 5
  });
  assert.deepEqual(ipadDesktop, { isWeChat: false, isIOS: true, isAndroid: false, isMobile: true });
});

test("detectShareEnv identifies Android Chrome, mobile WeChat, desktop WeChat, and desktop browsers", () => {
  const android = detectShareEnv({
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    platform: "Linux armv8l",
    maxTouchPoints: 5
  });
  assert.deepEqual(android, { isWeChat: false, isIOS: false, isAndroid: true, isMobile: true });

  const wechatIphone = detectShareEnv({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.48(0x1800302c)",
    platform: "iPhone",
    maxTouchPoints: 5
  });
  assert.deepEqual(wechatIphone, { isWeChat: true, isIOS: true, isAndroid: false, isMobile: true });

  const wechatAndroid = detectShareEnv({
    userAgent: "Mozilla/5.0 (Linux; Android 14; MI 14) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/116.0.0.0 Mobile Safari/537.36 MicroMessenger/8.0.48.2580",
    platform: "Linux armv8l",
    maxTouchPoints: 5
  });
  assert.deepEqual(wechatAndroid, { isWeChat: true, isIOS: false, isAndroid: true, isMobile: true });

  const wechatMac = detectShareEnv({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Safari/537.36 MicroMessenger/6.8.0(0x16080000) MacWechat/3.8.5(0x13080510)",
    platform: "MacIntel",
    maxTouchPoints: 0
  });
  assert.deepEqual(wechatMac, { isWeChat: true, isIOS: false, isAndroid: false, isMobile: false });

  const wechatWin = detectShareEnv({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36 MicroMessenger/7.0.20.1781 WindowsWechat(0x63090a13)",
    platform: "Win32",
    maxTouchPoints: 0
  });
  assert.deepEqual(wechatWin, { isWeChat: true, isIOS: false, isAndroid: false, isMobile: false });

  const desktopChrome = detectShareEnv({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    platform: "MacIntel",
    maxTouchPoints: 0
  });
  assert.deepEqual(desktopChrome, { isWeChat: false, isIOS: false, isAndroid: false, isMobile: false });

  const desktopSafari = detectShareEnv({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
    platform: "MacIntel",
    maxTouchPoints: 0
  });
  assert.deepEqual(desktopSafari, { isWeChat: false, isIOS: false, isAndroid: false, isMobile: false });
});

test("resolvePosterModalState for iOS non-WeChat", () => {
  const iosEnv = { isWeChat: false, isIOS: true, isAndroid: false, isMobile: true };

  const withShare = resolvePosterModalState(iosEnv, {
    canCopyImgCapability: true,
    canNativeShareCapability: true
  });
  assert.equal(withShare.showCopyImg, false);
  assert.equal(withShare.showNativeShare, true);
  assert.equal(withShare.nativeShareLabel, "保存 / 分享海报");
  assert.equal(withShare.showDownload, false);
  assert.match(withShare.tip, /长按/);
  assert.match(withShare.tip, /保存 \/ 分享海报/);

  const withoutShare = resolvePosterModalState(iosEnv, {
    canCopyImgCapability: true,
    canNativeShareCapability: false
  });
  assert.equal(withoutShare.showCopyImg, false);
  assert.equal(withoutShare.showNativeShare, false);
  assert.equal(withoutShare.showDownload, false);
  assert.match(withoutShare.tip, /长按/);
  assert.match(withoutShare.tip, /照片/);
});

test("resolvePosterModalState for Android non-WeChat", () => {
  const androidEnv = { isWeChat: false, isIOS: false, isAndroid: true, isMobile: true };

  const withShare = resolvePosterModalState(androidEnv, {
    canCopyImgCapability: true,
    canNativeShareCapability: true
  });
  assert.equal(withShare.showCopyImg, false);
  assert.equal(withShare.showNativeShare, true);
  assert.equal(withShare.nativeShareLabel, "调用系统分享");
  assert.equal(withShare.showDownload, true);

  const withoutShare = resolvePosterModalState(androidEnv, {
    canCopyImgCapability: true,
    canNativeShareCapability: false
  });
  assert.equal(withoutShare.showCopyImg, false);
  assert.equal(withoutShare.showNativeShare, false);
  assert.equal(withoutShare.nativeShareLabel, "调用系统分享");
  assert.equal(withoutShare.showDownload, true);
});

test("resolvePosterModalState for mobile and desktop WeChat", () => {
  const mobileWeChat = resolvePosterModalState(
    { isWeChat: true, isIOS: true, isAndroid: false, isMobile: true },
    { canCopyImgCapability: true, canNativeShareCapability: true }
  );
  assert.equal(mobileWeChat.showCopyImg, false);
  assert.equal(mobileWeChat.showNativeShare, false);
  assert.equal(mobileWeChat.showDownload, false);
  assert.equal(mobileWeChat.tip, "长按下方海报 → 直接转发给群友或保存相册");

  const desktopWeChat = resolvePosterModalState(
    { isWeChat: true, isIOS: false, isAndroid: false, isMobile: false },
    { canCopyImgCapability: true, canNativeShareCapability: true }
  );
  assert.equal(desktopWeChat.showCopyImg, false);
  assert.equal(desktopWeChat.showNativeShare, false);
  assert.equal(desktopWeChat.showDownload, false);
  assert.equal(desktopWeChat.tip, "右键下方海报 → 复制或保存图片");
  assert.equal(desktopWeChat.tip.includes("长按"), false);
  assert.equal(desktopWeChat.actionStatus.includes("长按"), false);
});

test("resolvePosterModalState for desktop non-WeChat", () => {
  const desktopEnv = { isWeChat: false, isIOS: false, isAndroid: false, isMobile: false };

  const withCopy = resolvePosterModalState(desktopEnv, {
    canCopyImgCapability: true,
    canNativeShareCapability: true
  });
  assert.equal(withCopy.showCopyImg, true);
  assert.equal(withCopy.showNativeShare, false);
  assert.equal(withCopy.showDownload, true);

  const withoutCopy = resolvePosterModalState(desktopEnv, {
    canCopyImgCapability: false,
    canNativeShareCapability: true
  });
  assert.equal(withoutCopy.showCopyImg, false);
  assert.equal(withoutCopy.showNativeShare, false);
  assert.equal(withoutCopy.showDownload, true);
});

test("computePosterFooterLayout sizes QR footer and keeps text/QR within bounds", () => {
  const x = 106;
  const innerW = 868;
  const splitBottomY = 1400;
  const layout = computePosterFooterLayout({ x, innerW, splitBottomY, hasQr: true });

  assert.equal(layout.footerH, 244);
  assert.equal(layout.qrBox, 184);
  assert.equal(layout.qrPad, 10);
  assert.equal(layout.qrSize, 164);
  assert.ok(layout.qrSize <= 240 && layout.qrSize > 100);
  assert.ok(splitBottomY + layout.footerH - (layout.qrY + layout.qrBox) >= 28);
  assert.ok(layout.qrX - x >= 660);
  assert.ok(layout.titleY >= layout.qrY && layout.titleY <= layout.qrY + layout.qrBox);
  assert.ok(layout.subY > layout.titleY && layout.subY <= layout.qrY + layout.qrBox);
  assert.ok(layout.urlY > layout.subY && layout.urlY <= layout.qrY + layout.qrBox);
});

test("computePosterFooterLayout without QR and right panel base height", () => {
  const noQr = computePosterFooterLayout({ x: 106, innerW: 868, splitBottomY: 1400, hasQr: false });
  assert.equal(noQr.footerH, 74);
  assert.equal(POSTER_RIGHT_PANEL_BASE_H, 292);
});

test("traceRoundedRectPath uses native ctx.roundRect when available", () => {
  const calls = [];
  const ctx = {
    beginPath: () => calls.push(["beginPath"]),
    roundRect: (x, y, w, h, radii) => calls.push(["roundRect", x, y, w, h, radii])
  };

  traceRoundedRectPath(ctx, 10, 20, 200, 100, 16);
  assert.deepEqual(calls, [
    ["beginPath"],
    ["roundRect", 10, 20, 200, 100, 16]
  ]);
});

test("traceRoundedRectPath falls back to standard path ops for scalar, tuple, and oversized radii", () => {
  const makeMockCtx = () => {
    const calls = [];
    return {
      calls,
      beginPath: () => calls.push(["beginPath"]),
      moveTo: (...args) => calls.push(["moveTo", ...args]),
      lineTo: (...args) => calls.push(["lineTo", ...args]),
      quadraticCurveTo: (...args) => calls.push(["quadraticCurveTo", ...args]),
      closePath: () => calls.push(["closePath"])
    };
  };

  const scalarCtx = makeMockCtx();
  traceRoundedRectPath(scalarCtx, 10, 20, 100, 60, 16);
  assert.equal(scalarCtx.calls[0][0], "beginPath");
  assert.deepEqual(scalarCtx.calls[1], ["moveTo", 26, 20]);
  assert.equal(scalarCtx.calls.filter((c) => c[0] === "quadraticCurveTo").length, 4);
  assert.equal(scalarCtx.calls.at(-1)[0], "closePath");

  const tupleCtx = makeMockCtx();
  traceRoundedRectPath(tupleCtx, 0, 0, 100, 50, [16, 16, 16, 4]);
  assert.deepEqual(tupleCtx.calls[1], ["moveTo", 16, 0]);
  assert.deepEqual(tupleCtx.calls[6], ["lineTo", 4, 50]);
  assert.deepEqual(tupleCtx.calls[7], ["quadraticCurveTo", 0, 50, 0, 46]);
  assert.equal(tupleCtx.calls.at(-1)[0], "closePath");

  const clampedCtx = makeMockCtx();
  traceRoundedRectPath(clampedCtx, 0, 0, 100, 40, 999);
  assert.deepEqual(clampedCtx.calls[1], ["moveTo", 20, 0]);
  assert.deepEqual(clampedCtx.calls[2], ["lineTo", 80, 0]);
  assert.deepEqual(clampedCtx.calls[3], ["quadraticCurveTo", 100, 0, 100, 20]);
  assert.equal(clampedCtx.calls.at(-1)[0], "closePath");
});

test("isSafeExternalUrl accepts http/https and rejects unsafe protocols", () => {
  assert.equal(isSafeExternalUrl("https://paulgraham.com/ds.html"), true);
  assert.equal(isSafeExternalUrl("http://example.com/a"), true);
  assert.equal(isSafeExternalUrl("javascript:alert(1)"), false);
  assert.equal(isSafeExternalUrl("data:text/html,hi"), false);
  assert.equal(isSafeExternalUrl("//example.com/a"), false);
  assert.equal(isSafeExternalUrl("   "), false);
  assert.equal(isSafeExternalUrl(""), false);
  assert.equal(isSafeExternalUrl(undefined), false);
  assert.equal(isSafeExternalUrl(null), false);
  assert.equal(isSafeExternalUrl("not-a-url"), false);
});

test("buildReadingListItem renders safe link with telemetry and falls back to plain text", () => {
  const makeDoc = () => ({
    createElement(tag) {
      const attrs = {};
      const listeners = {};
      const children = [];
      return {
        tagName: tag.toUpperCase(),
        attrs,
        children,
        className: "",
        textContent: "",
        setAttribute(k, v) { attrs[k] = v; },
        append(...nodes) { children.push(...nodes); },
        appendChild(node) { children.push(node); },
        addEventListener(ev, fn) { listeners[ev] = fn; },
        trigger(ev) { listeners[ev]?.(); }
      };
    },
    createTextNode(text) {
      return { nodeType: 3, textContent: text };
    }
  });

  const tracked = [];
  const li = buildReadingListItem(
    makeDoc(),
    { source: "课代表立正", title: "《AI 原生思维》", url: "https://www.youtube.com/watch?v=3ddMhzWgMgs" },
    { archetypeId: "heavy-infantry", index: 1, onTrack: (meta) => tracked.push(meta) }
  );
  assert.equal(li.children.length, 1);
  const link = li.children[0];
  assert.equal(link.tagName, "A");
  assert.equal(link.href, "https://www.youtube.com/watch?v=3ddMhzWgMgs");
  assert.equal(link.target, "_blank");
  assert.equal(link.rel, "noopener noreferrer");
  assert.equal(link.children[0].textContent, "[课代表立正]");
  assert.equal(link.children[1].textContent, "《AI 原生思维》");
  assert.equal(link.children[2].textContent, " ↗");
  assert.equal(link.children[2].attrs["aria-hidden"], "true");
  link.trigger("click");
  assert.deepEqual(tracked, [{ source: "课代表立正", archetype: "heavy-infantry", index: 1 }]);

  const fallbackLi = buildReadingListItem(
    makeDoc(),
    { source: "Bezos", title: "单向门", url: "javascript:alert(1)" },
    { archetypeId: "heavy-infantry", index: 2, onTrack: (meta) => tracked.push(meta) }
  );
  assert.equal(fallbackLi.children.length, 2);
  assert.equal(fallbackLi.children[0].tagName, "SPAN");
  assert.equal(fallbackLi.children[1].textContent, "单向门");
});

test("every workstyle-quiz reading entry has a valid https URL", () => {
  let count = 0;
  for (const archetype of ARCHETYPES) {
    assert.ok(Array.isArray(archetype.readings) && archetype.readings.length > 0);
    for (const reading of archetype.readings) {
      assert.equal(isSafeExternalUrl(reading.url), true, `${archetype.id}: ${reading.title}`);
      assert.equal(new URL(reading.url).protocol, "https:");
      count += 1;
    }
  }
  assert.equal(count, 18);
});
