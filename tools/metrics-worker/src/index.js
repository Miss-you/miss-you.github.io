const ALLOWED_ORIGINS = new Set([
  "https://yousali.com",
  "https://www.yousali.com",
  "http://localhost:1319",
  "http://127.0.0.1:1319"
]);

const MAX_BODY_BYTES = 2048;

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://yousali.com";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return new Response("ok", { status: 200, headers });
    }

    if (url.pathname !== "/v1/event" || request.method !== "POST") {
      return new Response("Not Found", { status: 404, headers });
    }

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return new Response("Forbidden Origin", { status: 403, headers });
    }

    let rawText = "";
    try {
      rawText = await request.text();
    } catch {
      return new Response("Bad Request", { status: 400, headers });
    }

    if (!rawText || rawText.length > MAX_BODY_BYTES) {
      return new Response("Payload Too Large", { status: 413, headers });
    }

    let body;
    try {
      body = JSON.parse(rawText);
    } catch {
      return new Response("Invalid JSON", { status: 400, headers });
    }

    const tool = cleanStr(body.tool, 48);
    const event = cleanStr(body.event, 48);
    const sessionId = cleanStr(body.session_id, 64);
    if (!tool || !event || !sessionId) {
      return new Response("Missing Required Fields", { status: 400, headers });
    }

    const experiment = cleanStr(body.experiment, 48);
    const variant = cleanStr(body.variant, 32);
    const device = cleanStr(body.device, 16);
    const step = cleanInt(body.step, 0, 100);
    const durationMs = cleanInt(body.duration_ms, 0, 3600000);

    let metaJson = null;
    if (body.meta && typeof body.meta === "object" && !Array.isArray(body.meta)) {
      const serialized = JSON.stringify(body.meta);
      if (serialized.length <= 512) metaJson = serialized;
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
