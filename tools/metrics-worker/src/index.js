const PROD_ALLOWED_ORIGINS = [
  "https://yousali.me",
  "https://www.yousali.me",
  "https://yousali.com",
  "https://www.yousali.com"
];

const LOCAL_ALLOWED_ORIGINS = [
  "http://localhost:1319",
  "http://127.0.0.1:1319"
];

const MAX_BODY_BYTES = 2048;
const MAX_META_BYTES = 512;

const ALLOWED_EVENTS_BY_TOOL = {
  "workstyle-quiz": new Set([
    "quiz_view",
    "quiz_start",
    "quiz_step",
    "quiz_complete",
    "quiz_share",
    "quiz_feedback",
    "quiz_reading_click"
  ])
};

const ALLOWED_DEVICES = new Set(["", "mobile", "desktop"]);
const SLUG_RE = /^[a-z0-9_-]*$/;
const SESSION_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function getAllowedOrigins(env) {
  const origins = new Set(PROD_ALLOWED_ORIGINS);
  if (env?.ALLOW_LOCAL_ORIGINS === "1") {
    for (const origin of LOCAL_ALLOWED_ORIGINS) {
      origins.add(origin);
    }
  }
  return origins;
}

function responseHeaders(origin, allowedOrigins) {
  const allow = allowedOrigins.has(origin) ? origin : PROD_ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  };
}

function cleanStr(val, maxLen) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function cleanInt(val, min, max) {
  if (typeof val !== "number" || !Number.isFinite(val)) return null;
  const n = Math.round(val);
  if (n < min || n > max) return null;
  return n;
}

async function readBodyWithByteLimit(request, maxBytes) {
  const contentLength = request.headers.get("Content-Length");
  if (contentLength !== null) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { status: 413, text: "" };
    }
  }

  if (!request.body) {
    return { status: 400, text: "" };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return { status: 413, text: "" };
      }
      chunks.push(value);
    }
  } catch {
    return { status: 400, text: "" };
  }

  if (totalBytes === 0) {
    return { status: 400, text: "" };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { status: 200, text: textDecoder.decode(merged) };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowedOrigins = getAllowedOrigins(env);
    const headers = responseHeaders(origin, allowedOrigins);

    if (request.method === "OPTIONS") {
      if (origin && !allowedOrigins.has(origin)) {
        return new Response("Forbidden Origin", { status: 403, headers });
      }
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return new Response("ok", { status: 200, headers });
    }

    if (url.pathname !== "/v1/event" || request.method !== "POST") {
      return new Response("Not Found", { status: 404, headers });
    }

    if (!origin || !allowedOrigins.has(origin)) {
      return new Response("Forbidden Origin", { status: 403, headers });
    }

    if (env?.RATE_LIMITER && typeof env.RATE_LIMITER.limit === "function") {
      const key = request.headers.get("CF-Connecting-IP") || "anonymous";
      const { success } = await env.RATE_LIMITER.limit({ key });
      if (!success) {
        return new Response("Too Many Requests", { status: 429, headers });
      }
    }

    const bodyResult = await readBodyWithByteLimit(request, MAX_BODY_BYTES);
    if (bodyResult.status === 413) {
      return new Response("Payload Too Large", { status: 413, headers });
    }
    if (bodyResult.status !== 200) {
      return new Response("Bad Request", { status: 400, headers });
    }

    let body;
    try {
      body = JSON.parse(bodyResult.text);
    } catch {
      return new Response("Invalid JSON", { status: 400, headers });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return new Response("Invalid JSON Object", { status: 400, headers });
    }

    const tool = cleanStr(body.tool, 48);
    const event = cleanStr(body.event, 48);
    const sessionId = cleanStr(body.session_id, 64);
    if (!tool || !event || !sessionId) {
      return new Response("Missing Required Fields", { status: 400, headers });
    }

    const allowedEvents = ALLOWED_EVENTS_BY_TOOL[tool];
    if (!allowedEvents || !allowedEvents.has(event)) {
      return new Response("Invalid Tool or Event", { status: 400, headers });
    }

    if (!SESSION_ID_RE.test(sessionId)) {
      return new Response("Invalid Session ID", { status: 400, headers });
    }

    const experiment = cleanStr(body.experiment, 48);
    const variant = cleanStr(body.variant, 32);
    const device = cleanStr(body.device, 16);
    if (!SLUG_RE.test(experiment) || !SLUG_RE.test(variant) || !ALLOWED_DEVICES.has(device)) {
      return new Response("Invalid Field Value", { status: 400, headers });
    }

    const step = cleanInt(body.step, 0, 100);
    const durationMs = cleanInt(body.duration_ms, 0, 3600000);

    let metaJson = null;
    if (body.meta && typeof body.meta === "object" && !Array.isArray(body.meta)) {
      const serialized = JSON.stringify(body.meta);
      if (textEncoder.encode(serialized).byteLength <= MAX_META_BYTES) {
        metaJson = serialized;
      }
    }

    try {
      await env.DB.prepare(
        `INSERT INTO tool_events
          (tool, experiment, variant, event, session_id, device, step, duration_ms, meta_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(tool, experiment, variant, event, sessionId, device, step, durationMs, metaJson)
        .run();
    } catch {
      return new Response("Storage Error", { status: 500, headers });
    }

    return new Response(null, { status: 204, headers });
  }
};
