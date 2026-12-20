export function detectShareEnv(nav = {}) {
  const ua = String(nav?.userAgent || "");
  const platform = String(nav?.platform || "");
  const maxTouchPoints = Number(nav?.maxTouchPoints || 0);

  const isWeChat = /MicroMessenger|wxwork/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobile/i.test(ua);

  return { isWeChat, isIOS, isAndroid, isMobile };
}

export function resolvePosterModalState(
  env,
  { canCopyImgCapability = false, canNativeShareCapability = false } = {}
) {
  if (env.isWeChat) {
    if (env.isMobile) {
      return {
        showCopyImg: false,
        showNativeShare: false,
        nativeShareLabel: "",
        showDownload: false,
        tip: "长按下方海报 → 直接转发给群友或保存相册",
        actionStatus: "海报已生成，长按图片直接转发进群"
      };
    }
    return {
      showCopyImg: false,
      showNativeShare: false,
      nativeShareLabel: "",
      showDownload: false,
      tip: "右键下方海报 → 复制或保存图片",
      actionStatus: "海报已生成，右键图片复制或保存"
    };
  }

  if (env.isIOS) {
    if (canNativeShareCapability) {
      return {
        showCopyImg: false,
        showNativeShare: true,
        nativeShareLabel: "保存 / 分享海报",
        showDownload: false,
        tip: "长按海报保存，或点「保存 / 分享海报」存到相册 / 转发",
        actionStatus: "海报已生成，长按图片或点按钮保存分享"
      };
    }
    return {
      showCopyImg: false,
      showNativeShare: false,
      nativeShareLabel: "",
      showDownload: false,
      tip: "长按下方海报 → 存储到“照片”或转发好友",
      actionStatus: "海报已生成，长按图片保存到相册或转发"
    };
  }

  if (env.isMobile) {
    return {
      showCopyImg: false,
      showNativeShare: Boolean(canNativeShareCapability),
      nativeShareLabel: "调用系统分享",
      showDownload: true,
      tip: canNativeShareCapability
        ? "长按海报保存，或点下方按钮分享 / 下载 PNG"
        : "长按海报保存，或点下方按钮下载 PNG",
      actionStatus: "海报已生成，可分享或下载 PNG"
    };
  }

  return {
    showCopyImg: Boolean(canCopyImgCapability),
    showNativeShare: false,
    nativeShareLabel: "",
    showDownload: true,
    tip: canCopyImgCapability
      ? "点「复制图片发群」可直接粘贴到微信，或下载 PNG"
      : "点「下载 PNG」保存，或右键下方海报复制图片",
    actionStatus: "海报已生成，可复制或下载分享"
  };
}

export const POSTER_RIGHT_PANEL_BASE_H = 292;

export function computePosterFooterLayout({
  x = 0,
  innerW = 0,
  splitBottomY = 0,
  hasQr = true
} = {}) {
  if (!hasQr) {
    return { footerH: 74 };
  }
  const footerH = 244;
  const qrBox = 184;
  const qrPad = 10;
  const qrSize = qrBox - qrPad * 2;
  const qrX = x + innerW - qrBox;
  const qrY = splitBottomY + 30;
  return {
    footerH,
    qrBox,
    qrPad,
    qrSize,
    qrX,
    qrY,
    titleY: qrY + 64,
    subY: qrY + 106,
    urlY: qrY + 142
  };
}

export function traceRoundedRectPath(ctx, x, y, w, h, radii) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, radii);
    return;
  }
  const maxR = Math.max(0, Math.min(w, h) / 2);
  const clamp = (r) => Math.max(0, Math.min(Number(r) || 0, maxR));
  const [tl, tr, br, bl] = Array.isArray(radii)
    ? [clamp(radii[0]), clamp(radii[1]), clamp(radii[2]), clamp(radii[3])]
    : Array(4).fill(clamp(radii));
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

export function isSafeExternalUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function buildReadingListItem(doc, reading, { archetypeId = "", index = 0, onTrack } = {}) {
  const li = doc.createElement("li");
  const src = doc.createElement("span");
  src.className = "reading-source";
  src.textContent = `[${reading.source}]`;
  if (isSafeExternalUrl(reading.url)) {
    const a = doc.createElement("a");
    a.className = "reading-link";
    a.href = reading.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    const arrow = doc.createElement("span");
    arrow.className = "reading-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = " ↗";
    a.append(src, doc.createTextNode(reading.title), arrow);
    if (typeof onTrack === "function") {
      a.addEventListener("click", () => {
        onTrack({ source: reading.source, archetype: archetypeId, index });
      });
    }
    li.appendChild(a);
  } else {
    li.append(src, doc.createTextNode(reading.title));
  }
  return li;
}
