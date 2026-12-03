const EXP_NAME = "copy_v1";
const STORAGE_KEY = "wq_exp_copy_v1";
const TOOL_NAME = "workstyle-quiz";

function makeSessionId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function resolveExperiment() {
  const params = new URLSearchParams(window.location.search);
  const forcedParam = (params.get("v") || "").toLowerCase();
  if (forcedParam === "full" || forcedParam === "short") {
    return { experiment: EXP_NAME, variant: forcedParam, forced: true };
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "full" || saved === "short") {
      return { experiment: EXP_NAME, variant: saved, forced: false };
    }
    const assigned = Math.random() < 0.5 ? "full" : "short";
    window.localStorage.setItem(STORAGE_KEY, assigned);
    return { experiment: EXP_NAME, variant: assigned, forced: false };
  } catch {
    return { experiment: EXP_NAME, variant: Math.random() < 0.5 ? "full" : "short", forced: false };
  }
}

export function createTracker(endpoint, exp) {
  let sessionId = makeSessionId();
  const device = () => (window.innerWidth <= 720 ? "mobile" : "desktop");

  function resetSession() {
    sessionId = makeSessionId();
  }

  function track(event, { step = null, durationMs = null, meta = null } = {}) {
    if (!endpoint) return;
    const payload = {
      tool: TOOL_NAME,
      experiment: exp.experiment,
      variant: exp.variant,
      event,
      session_id: sessionId,
      device: device(),
      step,
      duration_ms: durationMs,
      meta: exp.forced ? { ...(meta || {}), forced: 1 } : meta
    };

    try {
      const body = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        // text/plain avoids CORS preflight OPTIONS while Worker parses JSON body
        const blob = new Blob([body], { type: "text/plain;charset=UTF-8" });
        navigator.sendBeacon(endpoint, blob);
      } else {
        fetch(endpoint, {
          method: "POST",
          body,
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          keepalive: true,
          mode: "cors"
        }).catch(() => {});
      }
    } catch {
      // Never interrupt user interaction if telemetry fails
    }
  }

  return { track, resetSession };
}
