// Generation One: Elvanto form-submission webhook -> Meta Conversions API.
// Deployed as its own Cloudflare Worker "gen-one-capi" (see ../wrangler.jsonc and ../README.md).
// Logs contain only submission_id, ticket_type_id, a decision, and Meta's HTTP status / fbtrace_id.

const MAX_BODY_BYTES = 64 * 1024;

// Per-isolate fixed-window burst limit (from the Security bot's proposal). Counts only
// requests that passed both secret checks, so unauthenticated traffic cannot use it up.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;
let rateWindowStart = 0;
let rateWindowCount = 0;

export function resetRateLimitForTests() {
  rateWindowStart = 0;
  rateWindowCount = 0;
}

function checkRateLimit(nowMs) {
  if (nowMs - rateWindowStart >= RATE_LIMIT_WINDOW_MS) {
    rateWindowStart = nowMs;
    rateWindowCount = 0;
  }
  rateWindowCount += 1;
  return rateWindowCount <= RATE_LIMIT_MAX_REQUESTS;
}

// Shared secret from the X-Webhook-Secret header (manual curl tests only; Elvanto cannot
// send custom headers) or the ?token= query parameter (what Elvanto uses). Header wins.
function providedWebhookSecret(request, url) {
  const header = request.headers.get('X-Webhook-Secret');
  if (header) return header;
  return url.searchParams.get('token') || '';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROUTE_RE = /^\/elvanto\/([^/]+)\/?$/;
const EVENT_SOURCE_URL = 'https://generationoneict.com/';
const ELVANTO_GETINFO_URL = 'https://api.elvanto.com/v1/people/getInfo.json';
const DEFAULT_API_VERSION = 'v27.0';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const log = (entry) => console.log(JSON.stringify(entry));

export function isUuid(v) {
  return typeof v === 'string' && UUID_RE.test(v);
}

export async function sha256hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Compare fixed-length SHA-256 digests so the comparison time does not depend on the token.
export async function tokensMatch(given, expected) {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(given)),
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export function normalizeEmail(v) {
  if (typeof v !== 'string') return '';
  const e = v.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : '';
}

// Meta wants digits with country code, no leading zeros, no symbols.
// 10 digits -> assume US and prefix 1. 11 digits starting with 1 -> keep.
// 11 digits not starting with 1, or 12-15 digits -> keep as is. Anything else -> omit.
export function normalizePhone(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  let d = String(v).replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 10) d = '1' + d;
  if (d.length === 11 && d.startsWith('1')) return d;
  if (d.length >= 11 && d.length <= 15) return d;
  return '';
}

export function normalizeName(v) {
  if (typeof v !== 'string') return '';
  return v
    .trim()
    .toLowerCase()
    .replace(/[.,'"\u2019]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Elvanto fields are {"label": ..., "value": ...}; tolerate a bare value too.
function fieldValue(f) {
  if (f && typeof f === 'object' && !Array.isArray(f)) return f.value;
  return f;
}

function str(v) {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  return '';
}

export function segmentsOf(submissionData) {
  if (Array.isArray(submissionData)) return submissionData.filter((s) => s && typeof s === 'object');
  if (submissionData && typeof submissionData === 'object') return [submissionData];
  return [];
}

export function parseList(v) {
  return String(v || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function parseAllowlist(v) {
  return String(v || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

// Pull only the fields we are allowed to send. Birthday and custom fields are never read.
export function extractFields(seg) {
  const phone = str(fieldValue(seg.phone_number)) || str(fieldValue(seg.mobile_number));
  return {
    email: str(fieldValue(seg.email)),
    phone,
    firstName: str(fieldValue(seg.first_name)),
    lastName: str(fieldValue(seg.last_name)),
    personId: str(seg.person_id),
  };
}

export async function buildUserData(fields) {
  const ud = {};
  const em = normalizeEmail(fields.email);
  if (em) ud.em = [await sha256hex(em)];
  const ph = normalizePhone(fields.phone);
  if (ph) ud.ph = [await sha256hex(ph)];
  const fn = normalizeName(fields.firstName);
  if (fn) ud.fn = [await sha256hex(fn)];
  const ln = normalizeName(fields.lastName);
  if (ln) ud.ln = [await sha256hex(ln)];
  if (isUuid(fields.personId)) ud.external_id = [await sha256hex(fields.personId.trim().toLowerCase())];
  ud.country = [await sha256hex('us')];
  return ud;
}

export function buildEvent(submissionId, userData, env, now = Date.now()) {
  return {
    event_name: 'CompleteRegistration',
    event_time: Math.floor(now / 1000),
    event_id: 'elvanto-' + submissionId,
    action_source: env.ACTION_SOURCE || 'other',
    event_source_url: EVENT_SOURCE_URL,
    user_data: userData,
  };
}

async function lookupElvantoPerson(personId, apiKey) {
  if (!isUuid(personId) || !apiKey) return null;
  try {
    const res = await fetch(ELVANTO_GETINFO_URL, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + btoa(apiKey + ':x'),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ id: personId }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.status !== 'ok') return null;
    const p = Array.isArray(data.person) ? data.person[0] : data.person;
    if (!p || typeof p !== 'object') return null;
    return {
      email: str(p.email),
      phone: str(p.phone) || str(p.mobile),
      firstName: str(p.firstname),
      lastName: str(p.lastname),
      personId: str(p.id) || personId,
    };
  } catch {
    return null;
  }
}

async function sendToMeta(payload, env, submissionId) {
  const version = env.META_API_VERSION || DEFAULT_API_VERSION;
  const url = `https://graph.facebook.com/${version}/${env.META_PIXEL_ID}/events`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    let fbtrace_id;
    let events_received;
    try {
      const body = await res.json();
      fbtrace_id = body?.fbtrace_id ?? body?.error?.fbtrace_id;
      events_received = body?.events_received;
    } catch {
      // Non-JSON response; status is still logged.
    }
    log({
      submission_id: submissionId,
      decision: res.ok ? 'sent' : 'meta_error',
      meta_status: res.status,
      ...(fbtrace_id ? { fbtrace_id } : {}),
      ...(events_received !== undefined ? { events_received } : {}),
    });
  } catch {
    log({ submission_id: submissionId, decision: 'meta_fetch_failed' });
  }
}

// Runs after the 200 is returned to Elvanto.
export async function processSubmission(body, env) {
  const submissionId = body.submission_id;
  const segments = segmentsOf(body.submission_data);
  const allowlist = parseAllowlist(env.GEN1_TICKET_TYPE_IDS);

  const ticketIds = segments
    .map((s) => str(s.ticket_type_id).trim())
    .filter(Boolean);
  const ticketMatches = segments.filter((s) => allowlist.includes(str(s.ticket_type_id).trim().toLowerCase()));

  if (!ticketMatches.length) {
    const ids = ticketIds.length ? ticketIds : ['(none)'];
    for (const id of ids) {
      // Ticket type ids are not personal data; logging them lets Jacob fill GEN1_TICKET_TYPE_IDS.
      console.log(`ticket_type_id not allowlisted: ${id}`);
    }
    log({
      submission_id: submissionId,
      decision: allowlist.length ? 'dropped_not_allowlisted' : 'dropped_allowlist_empty',
    });
    return;
  }

  // Status filter: only send registrations whose submission_status is listed in
  // SEND_STATUSES (default "p,a" = pending, approved). Declined ("d"), missing and
  // unknown values are skipped.
  const sendStatuses = parseList(env.SEND_STATUSES);
  const allowedStatuses = sendStatuses.length ? sendStatuses : parseList('p,a');
  const statusOf = (seg) => str(fieldValue(seg.submission_status)).trim().toLowerCase();
  const match = ticketMatches.find((s) => allowedStatuses.includes(statusOf(s)));

  if (!match) {
    for (const seg of ticketMatches) {
      const v = statusOf(seg);
      // Status codes are not personal data. Only short code-like values are echoed.
      console.log(`status skipped: ${/^[a-z0-9_-]{1,16}$/.test(v) ? v : v ? '(unrecognized)' : '(missing)'}`);
    }
    log({ submission_id: submissionId, decision: 'dropped_status' });
    return;
  }

  if (!env.META_CAPI_ACCESS_TOKEN || !env.META_PIXEL_ID) {
    log({ submission_id: submissionId, decision: 'dropped_missing_meta_config' });
    return;
  }

  let fields = extractFields(match);

  if (String(env.ELVANTO_VERIFY || '').toLowerCase() === 'true') {
    const verified = await lookupElvantoPerson(fields.personId, env.ELVANTO_API_KEY);
    if (!verified) {
      log({ submission_id: submissionId, decision: 'dropped_elvanto_verify_failed' });
      return;
    }
    fields = verified;
  }

  const userData = await buildUserData(fields);
  const payload = { data: [buildEvent(submissionId, userData, env)], access_token: env.META_CAPI_ACCESS_TOKEN };
  if (env.META_TEST_EVENT_CODE) payload.test_event_code = env.META_TEST_EVENT_CODE;

  await sendToMeta(payload, env, submissionId);
}

async function readBodyCapped(request) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return { tooLarge: true };
  if (!request.body) return { text: '' };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      try { await reader.cancel(); } catch {}
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
  return { text: new TextDecoder().decode(buf) };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const m = ROUTE_RE.exec(url.pathname);
    if (!m) return json({ error: 'not_found' }, 404);

    const expected = env.WEBHOOK_TOKEN;
    if (!expected) return json({ error: 'not_configured' }, 503);

    let given;
    try { given = decodeURIComponent(m[1]); } catch { return json({ error: 'not_found' }, 404); }
    if (!(await tokensMatch(given, expected))) return json({ error: 'not_found' }, 404);

    // Required shared secret (Security bot proposal): fail closed with 503 when
    // ELVANTO_WEBHOOK_SECRET is unset, and 401 when ?token= / X-Webhook-Secret is
    // missing or wrong. Compared in constant time. Nothing is sent to Meta on failure.
    const webhookSecret = typeof env.ELVANTO_WEBHOOK_SECRET === 'string' ? env.ELVANTO_WEBHOOK_SECRET : '';
    if (!webhookSecret) return json({ error: 'not_configured' }, 503);
    const suppliedSecret = providedWebhookSecret(request, url);
    if (!suppliedSecret || !(await tokensMatch(suppliedSecret, webhookSecret))) {
      return json({ error: 'unauthorized' }, 401);
    }

    if (!checkRateLimit(Date.now())) return json({ error: 'rate_limited' }, 429);

    if (request.method !== 'POST') return json({ error: 'not_found' }, 404);

    const read = await readBodyCapped(request);
    if (read.tooLarge) return json({ error: 'payload_too_large' }, 413);

    let body;
    try { body = JSON.parse(read.text); } catch { return json({ error: 'invalid_json' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'invalid_payload' }, 400);

    if (body.type !== 'form:submission:create') {
      log({ decision: 'ignored_other_event_type' });
      return json({ received: true, ignored: true });
    }

    const sd = body.submission_data;
    const sdOk = sd && typeof sd === 'object';
    if (!isUuid(body.submission_id) || !sdOk) return json({ error: 'invalid_payload' }, 400);

    const task = processSubmission(body, env).catch(() =>
      log({ submission_id: body.submission_id, decision: 'processing_error' }),
    );
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(task);
    else await task;

    return json({ received: true });
  },
};
