import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../tools/metrics-worker/src/index.js';

function createMockEnv(overrides = {}) {
  const rows = [];
  const env = {
    DB: {
      prepare() {
        return {
          bind(...args) {
            return {
              async run() {
                rows.push(args);
                return { success: true };
              },
            };
          },
        };
      },
    },
    ...overrides,
  };
  return { env, rows };
}

function makeRequest(body, { origin = 'https://yousali.me', method = 'POST', path = '/v1/event', headers = {} } = {}) {
  const reqHeaders = new Headers(headers);
  if (origin !== null) reqHeaders.set('Origin', origin);
  return new Request(`https://metrics.yousali.me${path}`, {
    method,
    headers: reqHeaders,
    body: body === undefined ? undefined : body,
  });
}

const VALID_PAYLOAD = {
  tool: 'workstyle-quiz',
  experiment: 'copy_v1',
  variant: 'full',
  event: 'quiz_view',
  session_id: '550e8400-e29b-41d4-a716-446655440000',
  device: 'desktop',
  step: 1,
  duration_ms: 1200,
  meta: { forced: 1 },
};

test('metrics-worker accepts valid event and sets security headers', async () => {
  const { env, rows } = createMockEnv();
  const res = await worker.fetch(makeRequest(JSON.stringify(VALID_PAYLOAD)), env);
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://yousali.me');
  assert.equal(rows.length, 1);
  assert.equal(rows[0][0], 'workstyle-quiz');
  assert.equal(rows[0][3], 'quiz_view');
});

test('metrics-worker rejects missing or disallowed Origin by default', async () => {
  const { env, rows } = createMockEnv();
  const noOrigin = await worker.fetch(makeRequest(JSON.stringify(VALID_PAYLOAD), { origin: null }), env);
  assert.equal(noOrigin.status, 403);

  const localOrigin = await worker.fetch(makeRequest(JSON.stringify(VALID_PAYLOAD), { origin: 'http://localhost:1319' }), env);
  assert.equal(localOrigin.status, 403);

  const { env: devEnv } = createMockEnv({ ALLOW_LOCAL_ORIGINS: '1' });
  const localAllowed = await worker.fetch(makeRequest(JSON.stringify(VALID_PAYLOAD), { origin: 'http://localhost:1319' }), devEnv);
  assert.equal(localAllowed.status, 204);
  assert.equal(rows.length, 0);
});

test('metrics-worker rejects null, array, and primitive JSON payloads with 400', async () => {
  const { env } = createMockEnv();
  for (const raw of ['null', '[]', '"hello"', '123', 'true']) {
    const res = await worker.fetch(makeRequest(raw), env);
    assert.equal(res.status, 400, `expected 400 for ${raw}`);
  }
});

test('metrics-worker enforces UTF-8 byte limit on body', async () => {
  const { env } = createMockEnv();
  // 800 CJK chars = 2400 UTF-8 bytes (> 2048), even though JS .length < 2048
  const cjkPayload = JSON.stringify({ ...VALID_PAYLOAD, meta: { note: '测'.repeat(800) } });
  assert.ok(cjkPayload.length < 2048);
  assert.ok(Buffer.byteLength(cjkPayload, 'utf8') > 2048);
  const res = await worker.fetch(makeRequest(cjkPayload), env);
  assert.equal(res.status, 413);
});

test('metrics-worker rejects unknown tool, event, device, or malformed session_id', async () => {
  const { env } = createMockEnv();
  const cases = [
    { ...VALID_PAYLOAD, tool: 'unknown-tool' },
    { ...VALID_PAYLOAD, event: 'arbitrary_event' },
    { ...VALID_PAYLOAD, device: 'smartfridge' },
    { ...VALID_PAYLOAD, session_id: 'bad' },
    { ...VALID_PAYLOAD, experiment: 'bad exp!' },
  ];
  for (const payload of cases) {
    const res = await worker.fetch(makeRequest(JSON.stringify(payload)), env);
    assert.equal(res.status, 400);
  }
});

test('metrics-worker enforces optional RATE_LIMITER binding', async () => {
  const { env } = createMockEnv({
    RATE_LIMITER: {
      async limit() {
        return { success: false };
      },
    },
  });
  const res = await worker.fetch(makeRequest(JSON.stringify(VALID_PAYLOAD)), env);
  assert.equal(res.status, 429);
});

test('metrics-worker supports both blog hosts during migration', async () => {
  for (const origin of ['https://www.yousali.me', 'https://yousali.com', 'https://www.yousali.com']) {
    const { env } = createMockEnv();
    const res = await worker.fetch(makeRequest(JSON.stringify(VALID_PAYLOAD), { origin }), env);
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), origin);
  }
});
