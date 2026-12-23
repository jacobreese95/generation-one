import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHash } from 'node:crypto';
import worker, { normalizePhone, normalizeEmail, normalizeName, sha256hex } from '../src/index.js';

const TOKEN = 'a'.repeat(64);
const SUB_ID = '3f2b8c1e-6d4a-4f7b-9e21-0c5a7d8e9f10';
const PERSON_ID = 'b0b0d8d2-48dc-426e-aaba-774936274c99';
const TICKET = '11111111-2222-4333-8444-555555555555';
const OTHER_TICKET = '99999999-8888-4777-8666-555555555555';
const META_TOKEN = 'META_SECRET_TOKEN_VALUE';

const PII = ['stewart@example.com', 'Stewart', 'Patterson', 'Stew', '3165550100', '3165550101', '316', '1990-01-02', 'Blue shirt', TOKEN, META_TOKEN];

const sha = (s) => createHash('sha256').update(s).digest('hex');

function payload(overrides = {}, segOverrides = {}) {
  return {
    type: 'form:submission:create',
    submission_id: SUB_ID,
    submission_data: [
      {
        first_name: { label: 'First Name', value: 'Stewart' },
        preferred_name: { label: 'Preferred Name', value: 'Stew' },
        last_name: { label: 'Last Name', value: 'Patterson' },
        birthday: { label: 'Date of Birth', value: '1990-01-02' },
        email: { label: 'Email Address', value: 'Stewart@Example.com ' },
        phone_number: { label: 'Phone', value: '(316) 555-0100' },
        mobile_number: { label: 'Mobile', value: '3165550101' },
        'formscustom_abc': { label: 'Shirt', value: 'Blue shirt', forms_custom_id: 'abc' },
        ticket_type_id: TICKET,
        ticket_id: 3,
        submission_status: 'a',
        person_id: PERSON_ID,
        ...segOverrides,
      },
    ],
    ...overrides,
  };
}

function env(overrides = {}) {
  return {
    META_PIXEL_ID: '877284301688229',
    META_API_VERSION: 'v27.0',
    GEN1_TICKET_TYPE_IDS: TICKET,
    ACTION_SOURCE: 'other',
    SEND_STATUSES: 'p,a',
    ELVANTO_VERIFY: 'false',
    META_CAPI_ACCESS_TOKEN: META_TOKEN,
    WEBHOOK_TOKEN: TOKEN,
    ...overrides,
  };
}

let logs;
let fetchMock;

function captureConsole() {
  logs = [];
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) {
    vi.spyOn(console, m).mockImplementation((...args) => logs.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')));
  }
}

async function call(opts = {}) {
  const {
    path = `/elvanto/${TOKEN}`,
    method = 'POST',
    body = payload(),
    rawBody,
    e = env(),
    headers = { 'Content-Type': 'application/json' },
  } = opts;
  const init = { method, headers };
  if (method !== 'GET' && method !== 'HEAD') init.body = rawBody !== undefined ? rawBody : JSON.stringify(body);
  const req = new Request('https://gen-one-capi.example' + path, init);
  const pending = [];
  const ctx = { waitUntil: (p) => pending.push(p), passThroughOnException() {} };
  const res = await worker.fetch(req, e, ctx);
  await Promise.all(pending);
  return res;
}

const metaCalls = () => fetchMock.mock.calls.filter(([u]) => String(u).includes('graph.facebook.com'));
const elvantoCalls = () => fetchMock.mock.calls.filter(([u]) => String(u).includes('api.elvanto.com'));
const sentBody = (i = 0) => JSON.parse(metaCalls()[i][1].body);
const allLogs = () => logs.join('\n');

function expectNoPii(extra = []) {
  const text = allLogs();
  for (const p of [...PII, ...extra]) expect(text).not.toContain(p);
}

beforeEach(() => {
  captureConsole();
  fetchMock = vi.fn(async (url) => {
    if (String(url).includes('graph.facebook.com')) {
      return new Response(JSON.stringify({ events_received: 1, fbtrace_id: 'AbCdEf123' }), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('normalization and hashing', () => {
  it('sha256 matches known vector for test@example.com', async () => {
    expect(await sha256hex('test@example.com')).toBe(sha('test@example.com'));
    expect(await sha256hex('test@example.com')).toBe('973dfe463ec85785f5f95af5ba3906eedb2d931c24e69824a89ea65dba4e813b');
  });

  it('email is trimmed and lowercased', () => {
    expect(normalizeEmail('  Stewart@Example.COM ')).toBe('stewart@example.com');
    expect(normalizeEmail('')).toBe('');
    expect(normalizeEmail(false)).toBe('');
    expect(normalizeEmail('not-an-email')).toBe('');
  });

  it.each([
    ['3165550100', '13165550100'],
    ['13165550100', '13165550100'],
    ['(316) 555-0100', '13165550100'],
    ['+1 316-555-0100', '13165550100'],
    ['316.555.0100', '13165550100'],
    ['+44 20 7946 0958', '442079460958'],
    ['12345', ''],
    ['555-01', ''],
    ['abc', ''],
    ['', ''],
    ['1234567890123456', ''],
  ])('phone %s -> %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it('names are lowercased and trimmed', () => {
    expect(normalizeName('  Stewart ')).toBe('stewart');
    expect(normalizeName("O'Neil")).toBe('oneil');
  });
});

describe('routing and auth', () => {
  it('accepts POST with the correct token', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });
  });

  it('bad token returns 404 and sends nothing', async () => {
    const res = await call({ path: '/elvanto/' + 'b'.repeat(64) });
    expect(res.status).toBe(404);
    expect(metaCalls()).toHaveLength(0);
  });

  it('missing WEBHOOK_TOKEN secret refuses with 503', async () => {
    const res = await call({ e: env({ WEBHOOK_TOKEN: undefined }) });
    expect(res.status).toBe(503);
    expect(metaCalls()).toHaveLength(0);
  });

  it.each(['GET', 'PUT', 'DELETE'])('wrong method %s returns 404', async (method) => {
    const res = await call({ method });
    expect([404, 405]).toContain(res.status);
    expect(metaCalls()).toHaveLength(0);
  });

  it.each(['/', '/elvanto', '/elvanto/', '/webhook', `/elvanto/${TOKEN}/extra`])('other path %s returns 404', async (path) => {
    const res = await call({ path });
    expect(res.status).toBe(404);
  });
});

describe('request validation', () => {
  it('rejects a body over 64 KB (content-length)', async () => {
    const big = JSON.stringify(payload({ submission_data: [{ pad: 'x'.repeat(70 * 1024), ticket_type_id: TICKET }] }));
    const res = await call({ rawBody: big });
    expect(res.status).toBe(413);
    expect(metaCalls()).toHaveLength(0);
  });

  it('rejects a streamed body over 64 KB without content-length', async () => {
    const big = new TextEncoder().encode('x'.repeat(70 * 1024));
    const stream = new ReadableStream({ start(c) { c.enqueue(big); c.close(); } });
    const req = new Request(`https://gen-one-capi.example/elvanto/${TOKEN}`, { method: 'POST', body: stream, duplex: 'half' });
    const pending = [];
    const res = await worker.fetch(req, env(), { waitUntil: (p) => pending.push(p) });
    await Promise.all(pending);
    expect(res.status).toBe(413);
    expect(metaCalls()).toHaveLength(0);
  });

  it('rejects invalid JSON with 400', async () => {
    const res = await call({ rawBody: '{not json' });
    expect(res.status).toBe(400);
  });

  it('acknowledges and ignores other event types', async () => {
    const res = await call({ body: { type: 'person:create', person: {} } });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(0);
  });

  it('rejects a non-UUID submission_id', async () => {
    const res = await call({ body: payload({ submission_id: 'test-001' }) });
    expect(res.status).toBe(400);
    expect(metaCalls()).toHaveLength(0);
  });

  it('rejects missing submission_data', async () => {
    const res = await call({ body: { type: 'form:submission:create', submission_id: SUB_ID } });
    expect(res.status).toBe(400);
  });

  it('accepts submission_data as a single object', async () => {
    const p = payload();
    p.submission_data = p.submission_data[0];
    const res = await call({ body: p });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(1);
  });
});

describe('ticket type allowlist', () => {
  it('drops a non-allowlisted ticket type and logs the id only', async () => {
    const res = await call({ body: payload({}, { ticket_type_id: OTHER_TICKET }) });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain(`ticket_type_id not allowlisted: ${OTHER_TICKET}`);
    expectNoPii();
  });

  it('empty allowlist sends nothing and logs the ticket_type_id for discovery', async () => {
    const res = await call({ e: env({ GEN1_TICKET_TYPE_IDS: '' }) });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain(`ticket_type_id not allowlisted: ${TICKET}`);
    expect(allLogs()).toContain('dropped_allowlist_empty');
  });

  it('supports a comma-separated allowlist', async () => {
    await call({ e: env({ GEN1_TICKET_TYPE_IDS: ` ${OTHER_TICKET}, ${TICKET.toUpperCase()} ` }) });
    expect(metaCalls()).toHaveLength(1);
  });

  it('drops submissions with no ticket_type_id', async () => {
    await call({ body: payload({}, { ticket_type_id: undefined }) });
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('ticket_type_id not allowlisted: (none)');
  });
});

describe('Meta Conversions API payload', () => {
  it('sends the correct event for an allowlisted registration', async () => {
    const before = Math.floor(Date.now() / 1000);
    await call();
    expect(metaCalls()).toHaveLength(1);
    const [url, init] = metaCalls()[0];
    expect(url).toBe('https://graph.facebook.com/v27.0/877284301688229/events');
    expect(init.method).toBe('POST');
    const body = sentBody();
    expect(body.access_token).toBe(META_TOKEN);
    expect(body.test_event_code).toBeUndefined();
    expect(body.data).toHaveLength(1);
    const ev = body.data[0];
    expect(ev.event_name).toBe('CompleteRegistration');
    expect(ev.event_id).toBe('elvanto-' + SUB_ID);
    expect(ev.event_time).toBeGreaterThanOrEqual(before);
    expect(ev.action_source).toBe('other');
    expect(ev.event_source_url).toBe('https://generationoneict.com/');
    expect(ev.user_data).toEqual({
      em: [sha('stewart@example.com')],
      ph: [sha('13165550100')],
      fn: [sha('stewart')],
      ln: [sha('patterson')],
      external_id: [sha(PERSON_ID)],
      country: [sha('us')],
    });
    // preferred_name is not used
    expect(ev.user_data.fn).not.toEqual([sha('stew')]);
  });

  it('never sends birthday or custom fields', async () => {
    await call();
    const raw = metaCalls()[0][1].body;
    expect(raw).not.toContain('1990');
    expect(raw).not.toContain('Blue shirt');
    expect(Object.keys(sentBody().data[0].user_data).sort()).toEqual(['country', 'em', 'external_id', 'fn', 'ln', 'ph']);
  });

  it('falls back to mobile_number when phone_number is empty', async () => {
    await call({ body: payload({}, { phone_number: { label: 'Phone', value: '' } }) });
    expect(sentBody().data[0].user_data.ph).toEqual([sha('13165550101')]);
  });

  it('omits phone when it is junk', async () => {
    await call({ body: payload({}, { phone_number: { label: 'Phone', value: '555-01' }, mobile_number: { label: 'Mobile', value: false } }) });
    expect(sentBody().data[0].user_data.ph).toBeUndefined();
  });

  it('includes test_event_code when META_TEST_EVENT_CODE is set', async () => {
    await call({ e: env({ META_TEST_EVENT_CODE: 'TEST12345' }) });
    expect(sentBody().test_event_code).toBe('TEST12345');
  });

  it('uses ACTION_SOURCE from vars', async () => {
    await call({ e: env({ ACTION_SOURCE: 'website' }) });
    expect(sentBody().data[0].action_source).toBe('website');
  });

  it('falls back to action_source "other" when ACTION_SOURCE is unset', async () => {
    await call({ e: env({ ACTION_SOURCE: undefined }) });
    expect(sentBody().data[0].action_source).toBe('other');
  });

  it('does not send when the Meta token secret is missing', async () => {
    await call({ e: env({ META_CAPI_ACCESS_TOKEN: undefined }) });
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('dropped_missing_meta_config');
  });

  it('logs Meta errors with status and fbtrace_id only', async () => {
    fetchMock.mockImplementation(async () =>
      new Response(JSON.stringify({ error: { message: 'Invalid parameter for stewart@example.com', fbtrace_id: 'Trace999' } }), { status: 400 }),
    );
    await call();
    expect(allLogs()).toContain('meta_error');
    expect(allLogs()).toContain('Trace999');
    expectNoPii();
  });
});

describe('logging privacy', () => {
  it('never logs emails, phones, names, tokens, or birthday on success', async () => {
    await call();
    expect(allLogs()).toContain(SUB_ID);
    expect(allLogs()).toContain('sent');
    expect(allLogs()).toContain('AbCdEf123');
    expectNoPii();
  });

  it('never logs the URL token on a bad token request', async () => {
    await call({ path: '/elvanto/' + TOKEN.slice(0, 10) });
    expect(allLogs()).not.toContain(TOKEN.slice(0, 10));
  });
});

describe('ELVANTO_VERIFY', () => {
  const elvantoOk = (person) =>
    vi.fn(async (url) => {
      if (String(url).includes('api.elvanto.com')) {
        return new Response(JSON.stringify({ status: 'ok', person: [person] }), { status: 200 });
      }
      return new Response(JSON.stringify({ events_received: 1, fbtrace_id: 'V1' }), { status: 200 });
    });

  it('is off by default: no Elvanto API call', async () => {
    await call();
    expect(elvantoCalls()).toHaveLength(0);
  });

  it('uses email/phone/name from the Elvanto record when enabled', async () => {
    fetchMock = elvantoOk({
      id: PERSON_ID,
      firstname: 'Steven',
      preferred_name: 'Stevie',
      lastname: 'Patterson-Record',
      email: 'Record@Example.com',
      phone: '',
      mobile: '316-555-0199',
      birthday: '1990-01-02',
    });
    vi.stubGlobal('fetch', fetchMock);
    await call({
      e: env({ ELVANTO_VERIFY: 'true', ELVANTO_API_KEY: 'ELVANTO_KEY' }),
      body: payload({}, { email: { value: 'forged@example.com' } }),
    });
    expect(elvantoCalls()).toHaveLength(1);
    const [url, init] = elvantoCalls()[0];
    expect(url).toBe('https://api.elvanto.com/v1/people/getInfo.json');
    expect(init.headers.Authorization).toBe('Basic ' + btoa('ELVANTO_KEY:x'));
    expect(JSON.parse(init.body)).toEqual({ id: PERSON_ID });
    expect(sentBody().data[0].user_data).toEqual({
      em: [sha('record@example.com')],
      ph: [sha('13165550199')],
      fn: [sha('steven')],
      ln: [sha('patterson-record')],
      external_id: [sha(PERSON_ID)],
      country: [sha('us')],
    });
    expectNoPii(['record@example.com', 'forged@example.com', 'ELVANTO_KEY', 'Steven', '0199']);
  });

  it('does not send when the Elvanto lookup fails', async () => {
    fetchMock = vi.fn(async (url) => {
      if (String(url).includes('api.elvanto.com')) {
        return new Response(JSON.stringify({ status: 'fail', error: { code: 404 } }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const res = await call({ e: env({ ELVANTO_VERIFY: 'true', ELVANTO_API_KEY: 'ELVANTO_KEY' }) });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('dropped_elvanto_verify_failed');
  });

  it('does not send when enabled but ELVANTO_API_KEY is missing', async () => {
    await call({ e: env({ ELVANTO_VERIFY: 'true' }) });
    expect(elvantoCalls()).toHaveLength(0);
    expect(metaCalls()).toHaveLength(0);
  });

  it('does not send when person_id is missing', async () => {
    await call({ e: env({ ELVANTO_VERIFY: 'true', ELVANTO_API_KEY: 'ELVANTO_KEY' }), body: payload({}, { person_id: '' }) });
    expect(metaCalls()).toHaveLength(0);
  });
});

describe('submission_status filter', () => {
  it.each(['p', 'a', 'A'])('sends status %s', async (st) => {
    const res = await call({ body: payload({}, { submission_status: st }) });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(1);
  });

  it('skips declined (d) and logs the status', async () => {
    const res = await call({ body: payload({}, { submission_status: 'd' }) });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('status skipped: d');
    expect(allLogs()).toContain('dropped_status');
    expectNoPii();
  });

  it('skips a missing status', async () => {
    await call({ body: payload({}, { submission_status: undefined }) });
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('status skipped: (missing)');
  });

  it.each(['x', 'declined', ''])('skips unknown status %j', async (st) => {
    await call({ body: payload({}, { submission_status: st }) });
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('status skipped:');
  });

  it('defaults to p,a when SEND_STATUSES is unset', async () => {
    await call({ e: env({ SEND_STATUSES: undefined }), body: payload({}, { submission_status: 'd' }) });
    expect(metaCalls()).toHaveLength(0);
    await call({ e: env({ SEND_STATUSES: undefined }), body: payload({}, { submission_status: 'p' }) });
    expect(metaCalls()).toHaveLength(1);
  });

  it('SEND_STATUSES override: "p" skips approved', async () => {
    await call({ e: env({ SEND_STATUSES: 'p' }), body: payload({}, { submission_status: 'a' }) });
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('status skipped: a');
    await call({ e: env({ SEND_STATUSES: 'p' }), body: payload({}, { submission_status: 'p' }) });
    expect(metaCalls()).toHaveLength(1);
  });

  it('SEND_STATUSES override: "p,a,d" sends declined', async () => {
    await call({ e: env({ SEND_STATUSES: ' p, A , d ' }), body: payload({}, { submission_status: 'd' }) });
    expect(metaCalls()).toHaveLength(1);
  });

  it('status filter applies only after the ticket allowlist', async () => {
    await call({ body: payload({}, { ticket_type_id: OTHER_TICKET, submission_status: 'd' }) });
    expect(metaCalls()).toHaveLength(0);
    expect(allLogs()).toContain('dropped_not_allowlisted');
    expect(allLogs()).not.toContain('status skipped');
  });

  it('with several segments, sends the allowlisted one whose status qualifies', async () => {
    const p = payload();
    const declined = { ...p.submission_data[0], submission_status: 'd', email: { value: 'declined@example.com' } };
    p.submission_data = [declined, p.submission_data[0]];
    await call({ body: p });
    expect(metaCalls()).toHaveLength(1);
    expect(sentBody().data[0].user_data.em).toEqual([sha('stewart@example.com')]);
  });
});

describe('optional ELVANTO_SHARED_SECRET', () => {
  const SHARED = 'shared-secret-value-0123456789';
  const withSecret = () => env({ ELVANTO_SHARED_SECRET: SHARED });

  it('unset: unchanged behaviour, no header or query needed', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(1);
  });

  it('empty string counts as unset', async () => {
    const res = await call({ e: env({ ELVANTO_SHARED_SECRET: '' }) });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(1);
  });

  it('unset: a stray ?secret= or header is ignored', async () => {
    const res = await call({ path: `/elvanto/${TOKEN}?secret=whatever`, headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': 'whatever' } });
    expect(res.status).toBe(200);
  });

  it('set: matching X-Webhook-Secret header is accepted', async () => {
    const res = await call({ e: withSecret(), headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': SHARED } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });
    expect(metaCalls()).toHaveLength(1);
  });

  it('set: matching ?secret= query param is accepted', async () => {
    const res = await call({ e: withSecret(), path: `/elvanto/${TOKEN}?secret=${encodeURIComponent(SHARED)}` });
    expect(res.status).toBe(200);
    expect(metaCalls()).toHaveLength(1);
  });

  it('set: missing secret returns 401 and sends nothing', async () => {
    const res = await call({ e: withSecret() });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(metaCalls()).toHaveLength(0);
  });

  it('set: wrong header returns 401 and sends nothing', async () => {
    const res = await call({ e: withSecret(), headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': SHARED + 'x' } });
    expect(res.status).toBe(401);
    expect(metaCalls()).toHaveLength(0);
  });

  it('set: wrong ?secret= returns 401 and sends nothing', async () => {
    const res = await call({ e: withSecret(), path: `/elvanto/${TOKEN}?secret=nope` });
    expect(res.status).toBe(401);
    expect(metaCalls()).toHaveLength(0);
  });

  it('set: a wrong header is not rescued by a correct ?secret=', async () => {
    const res = await call({ e: withSecret(), path: `/elvanto/${TOKEN}?secret=${SHARED}`, headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': 'nope' } });
    expect(res.status).toBe(401);
  });

  it('set: the path token is still required (wrong path token stays 404)', async () => {
    const res = await call({ e: withSecret(), path: `/elvanto/${'b'.repeat(64)}?secret=${SHARED}` });
    expect(res.status).toBe(404);
    expect(metaCalls()).toHaveLength(0);
  });

  it('set: never logs the shared secret or the supplied value', async () => {
    await call({ e: withSecret(), path: `/elvanto/${TOKEN}?secret=wrong-guess-abc` });
    await call({ e: withSecret(), headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': SHARED } });
    expectNoPii([SHARED, 'wrong-guess-abc']);
  });
});
