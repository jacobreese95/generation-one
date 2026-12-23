# gen-one-capi: Elvanto registration webhook → Meta Conversions API

A small, standalone Cloudflare Worker. When someone submits a Generation One
registration form in Elvanto, Elvanto sends a webhook here, and this Worker
reports a **CompleteRegistration** event to Meta through the **Conversions API**
(server-side), for Meta Pixel `877284301688229`.

It is separate from the static site Worker `generation-one` (configured by the
repo root `wrangler.jsonc`). The root `.assetsignore` excludes `workers/`, so
nothing in this folder is ever published as a site file.

> Status: code on branch `feat/gen-one-capi`. **Not deployed.** Nothing is
> deployed, and no Cloudflare resources or secrets are created, until Jacob
> gives the go.

## Files

| File | Purpose |
|---|---|
| `src/index.js` | The Worker (replaces the old `elvanto-webhook.js`, moved with `git mv`) |
| `wrangler.jsonc` | Worker `gen-one-capi`, `workers_dev: true`, `preview_urls: false`, plain vars |
| `test/worker.test.js` | vitest tests (Node environment, mocked `fetch`) |
| `package.json` | `npm test`, `npm run dry-run` |

## How a request flows

1. Elvanto POSTs to `/elvanto/<WEBHOOK_TOKEN>?token=<ELVANTO_WEBHOOK_SECRET>`.
2. The Worker checks the path token, the required shared secret (`?token=` or the
   `X-Webhook-Secret` header), the per-isolate rate limit, the method, the body
   size (max 64 KB) and the payload shape.
3. It answers Elvanto right away with `200 {"received":true}`.
4. In the background (`ctx.waitUntil`) it checks the ticket-type allowlist, optionally verifies the person in Elvanto, and sends the event to Meta.

## Security model

- **Elvanto webhooks cannot be signed.** Elvanto's webhook settings are only a
  Payload URL, the event types and an enable toggle. There is no secret or HMAC
  header. So the shared secret is the URL itself: only
  `POST /elvanto/<WEBHOOK_TOKEN>` (plus the required `?token=` secret below) is
  accepted, and the token is compared in
  constant time (SHA-256 of both values, then a byte-by-byte compare).
- A wrong token, a wrong method, or any other path gets `404`. If the
  `WEBHOOK_TOKEN` secret is not set, the Worker refuses with `503`.
- Treat the full webhook URL as a password. Anyone who has it can post to it.
  If it leaks, generate a new token, update the secret, and update the URL in Elvanto.
- **Required shared secret (`ELVANTO_WEBHOOK_SECRET`).** Reconciled from the
  Security bot's proposal (`security/elvanto-webhook-auth` at `83c7072`) and the
  earlier optional `ELVANTO_SHARED_SECRET` check on this branch. There is now one
  secret check:
  - Name: `ELVANTO_WEBHOOK_SECRET` (Security's name). `ELVANTO_SHARED_SECRET` is
    no longer read.
  - Where it is read: the `X-Webhook-Secret` header if present (manual curl tests
    only), otherwise the `?token=` query parameter. Elvanto webhooks cannot send
    custom headers, so Elvanto uses the query form. The earlier `?secret=`
    parameter is not accepted.
  - If the secret is unset or empty, the Worker **fails closed** with
    `503 {"error":"not_configured"}` (Security's behaviour), so it never accepts
    unauthenticated posts by accident.
  - If the secret is missing or wrong, the Worker returns
    `401 {"error":"unauthorized"}` and sends nothing to Meta. The comparison is
    constant time (SHA-256 of both values, then a byte-by-byte compare).
  - The path token is still required and is checked first: a wrong path token
    gets `404` whatever the shared secret is. A request must pass both.
  - **Rate limit** (from Security's proposal): at most 60 authenticated requests
    per 60 seconds per Worker isolate; further ones get `429`. Requests that fail
    either secret check are not counted, so strangers cannot use up the limit.
    It is a burst guard, not a global limit.
  Elvanto Payload URL:
  `https://gen-one-capi.jacobreese95.workers.dev/elvanto/<WEBHOOK_TOKEN>?token=<ELVANTO_WEBHOOK_SECRET>`.
  Set it with `npx wrangler secret put ELVANTO_WEBHOOK_SECRET`. Query strings
  can end up in request logs, which is one reason the path token is kept too.
  Note: Security's proposal answered non-POST requests with `405`; this Worker
  keeps its existing `404` for non-POST requests so the endpoint stays hidden.
- Only `form:submission:create` is processed. Other event types get `200` and are ignored.
- `submission_id` must be a UUID.
- **Ticket-type allowlist:** Elvanto's payload does not say which form was
  submitted. Other forms in the same Elvanto account would also fire this
  webhook. The Worker sends an event only when a segment's `ticket_type_id` is
  listed in `GEN1_TICKET_TYPE_IDS`. While that list is empty it sends nothing and
  logs `ticket_type_id not allowlisted: <id>`, so the Gen One ids can be read
  from the logs after the first test registration.
- **Status filter:** a registration is sent only when its `submission_status`
  is listed in `SEND_STATUSES` (default `p,a`: pending and approved). Declined
  registrations (`d`), and any missing or unknown status, are skipped and logged
  as `status skipped: <value>` (`(missing)` when absent). The status check runs
  after the ticket-type allowlist.
- Bodies over 64 KB are rejected with `413`.
- **Optional `ELVANTO_VERIFY`** (off by default) adds a check that the
  registration really exists in Elvanto. See below.

## Data sent to Meta

One event per accepted submission:

| Field | Value |
|---|---|
| `event_name` | `CompleteRegistration` |
| `event_time` | now (Unix seconds) |
| `event_id` | `elvanto-<submission_id>` |
| `action_source` | `ACTION_SOURCE` var (default `other`) |
| `event_source_url` | `https://generationoneict.com/` |
| `user_data.em` | email, trimmed and lowercased, SHA-256 |
| `user_data.ph` | phone digits only, SHA-256. 10 digits → `1` added in front; 11 digits starting with `1` → kept; other 11–15 digit numbers → kept; anything else → omitted. Uses `phone_number`, or `mobile_number` if phone is empty |
| `user_data.fn` / `ln` | `first_name` (not `preferred_name`) and `last_name`, trimmed, lowercased, punctuation removed, SHA-256 |
| `user_data.external_id` | Elvanto `person_id` (lowercased), SHA-256 |
| `user_data.country` | `us`, SHA-256 |
| `test_event_code` | only when `META_TEST_EVENT_CODE` is set |

**Never sent:** birthday/date of birth, preferred name, custom form fields
(`formscustom_*`), ticket ids, submission status. Nothing is sent in plain text
except the event metadata above. The Meta access token goes in the JSON body,
not the URL.

Posted to `https://graph.facebook.com/<META_API_VERSION>/<META_PIXEL_ID>/events`.
`META_API_VERSION` is `v27.0`, the latest Graph API version (released Nov 4, 2026).
The old code used `v20.0`, which Meta retired on Sep 24, 2026.

### Phone fix

The old code always added `1` in front of the phone digits, so a number already
stored as `13165550100` became `113165550100`. The rules above fix that.

## Deduplication

- The browser Meta Pixel on the site sends only **PageView** and **Lead** (the
  Register button click). The actual registration happens on Elvanto's hosted
  form, where our Pixel does not run. So the server's **CompleteRegistration**
  never duplicates a browser event.
- If Elvanto retries the same webhook, the same `submission_id` produces the same
  `event_id` (`elvanto-<submission_id>`), and Meta deduplicates events with the
  same name and `event_id`.

## Logging

Logs hold only `submission_id`, a `decision`, ticket type ids (not personal
data), and Meta's HTTP status, `fbtrace_id` and `events_received`. They never
hold emails, phones, names, birthdays, tokens or Meta's error text.
View them with `npx wrangler tail` from this folder (after deploy).

## Configuration

Plain vars (in `wrangler.jsonc`):

| Var | Default | Notes |
|---|---|---|
| `META_PIXEL_ID` | `877284301688229` | |
| `META_API_VERSION` | `v27.0` | Change here when Meta retires a version |
| `GEN1_TICKET_TYPE_IDS` | `""` | Comma-separated Gen One ticket type UUIDs. Empty = send nothing |
| `ACTION_SOURCE` | `other` | See the action_source note below |
| `SEND_STATUSES` | `p,a` | Comma-separated `submission_status` values that are sent. `d` = declined is skipped |
| `ELVANTO_VERIFY` | `false` | `"true"` turns on the Elvanto lookup |
| `META_TEST_EVENT_CODE` | unset | Optional. Set only while testing |

Secrets (never stored in the repo):

| Secret | Required | Purpose |
|---|---|---|
| `META_CAPI_ACCESS_TOKEN` | yes | Lets the Worker send events to the pixel |
| `WEBHOOK_TOKEN` | yes | The secret path token in the webhook URL |
| `ELVANTO_WEBHOOK_SECRET` | yes | The shared secret Elvanto sends as `?token=` (fail closed with `503` if unset) |
| `ELVANTO_API_KEY` | only if `ELVANTO_VERIFY` is `true` | Elvanto API key for `people/getInfo` |

## Jacob's setup steps (only after your go)

### 1. Meta access token
Meta **Events Manager → Data sources →** pixel `877284301688229` **→ Settings →
Conversions API → Generate access token**. Copy it somewhere safe. Don't paste it
into the repo or chat.

### 2. Webhook token
On any machine with OpenSSL:

```bash
openssl rand -hex 32
```

Keep this value. It becomes part of the Elvanto webhook URL.

### 3. Deploy and set secrets
From `workers/capi/`:

```bash
npm install
npx wrangler deploy
npx wrangler secret put META_CAPI_ACCESS_TOKEN
npx wrangler secret put WEBHOOK_TOKEN
npx wrangler secret put ELVANTO_WEBHOOK_SECRET
# only if turning on ELVANTO_VERIFY:
# npx wrangler secret put ELVANTO_API_KEY
```

Or in the Cloudflare dashboard: **Workers & Pages → gen-one-capi → Settings →
Variables and Secrets → Add → Secret**.

The Worker URL will be `https://gen-one-capi.jacobreese95.workers.dev`.
Deploying this Worker does not touch the site Worker or the generationoneict.com domain.

### 4. Test with Meta Test Events (before Elvanto is connected)
1. In Events Manager, open the pixel **→ Test events** and copy the test event code (for example `TEST12345`).
2. Set it temporarily as a Worker variable: dashboard **gen-one-capi → Settings → Variables and Secrets → Add → Text**, name `META_TEST_EVENT_CODE` (a secret with the same name also works). Events sent with this code show only in Test Events.
3. Temporarily add the synthetic ticket type used below (`11111111-2222-4333-8444-555555555555`) to `GEN1_TICKET_TYPE_IDS`. Otherwise the Worker drops it and only logs its id.
4. Send a synthetic payload with curl (no real person's data):

```bash
curl -i -X POST "https://gen-one-capi.jacobreese95.workers.dev/elvanto/<WEBHOOK_TOKEN>?token=<ELVANTO_WEBHOOK_SECRET>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "form:submission:create",
    "submission_id": "3f2b8c1e-6d4a-4f7b-9e21-0c5a7d8e9f10",
    "submission_data": [{
      "first_name": {"label": "First Name", "value": "Test"},
      "last_name": {"label": "Last Name", "value": "Person"},
      "email": {"label": "Email Address", "value": "test@example.com"},
      "phone_number": {"label": "Phone", "value": "(316) 555-0100"},
      "ticket_type_id": "11111111-2222-4333-8444-555555555555",
      "person_id": "b0b0d8d2-48dc-426e-aaba-774936274c99"
    }]
  }'
```

Expected: `HTTP 200` and `{"received":true}`. Check **Test events** for a
server `CompleteRegistration`. A wrong token should return `404`.

5. `ACTION_SOURCE` defaults to `other`. After Jacob's deploy go, compare `website` and `other` in Test Events (see note below) and keep whichever Meta accepts without warnings.

### 5. Elvanto webhook
In Elvanto: **Settings → Developers → Webhooks → Add**
- Payload URL: `https://gen-one-capi.jacobreese95.workers.dev/elvanto/<WEBHOOK_TOKEN>?token=<ELVANTO_WEBHOOK_SECRET>`
- Event: **Form submission created** (`form:submission:create`)
- Enable it and save.

### 6. Find the Gen One ticket_type_ids
`GEN1_TICKET_TYPE_IDS` starts empty, so nothing is sent yet. Submit one test
registration on a Gen One event form (or a temporary test form with the same
ticket types), then run `npx wrangler tail` in `workers/capi/`. The log shows
`ticket_type_id not allowlisted: <uuid>`. Put those UUIDs (comma-separated) in
`GEN1_TICKET_TYPE_IDS` and redeploy. The Gen One registration form is closed
right now, so this needs a test form or a short reopening.

### 7. Go live
Remove `META_TEST_EVENT_CODE` (delete the var/secret and redeploy) so events
count as real conversions. Confirm real registrations appear in Events Manager
as server `CompleteRegistration` events.

## action_source note

Meta expects `client_user_agent` in `user_data` when `action_source` is
`website`. Elvanto's webhook does not include the registrant's browser user
agent, so this Worker does not send one. The default is therefore `"other"`,
which does not require a user agent. The comparison of `"website"` and
`"other"` in Test Events happens after Jacob gives the go to deploy; set
`ACTION_SOURCE` to whichever Meta accepts cleanly.

## ELVANTO_VERIFY flag

With `ELVANTO_VERIFY` = `"true"`, the Worker looks up the submission's
`person_id` with Elvanto API v1:
`POST https://api.elvanto.com/v1/people/getInfo.json`, HTTP Basic auth with the
API key as the username and any password. If the person exists, it uses the
email, phone/mobile, first name and last name **from the Elvanto record** instead
of the webhook body. If the lookup fails, or `person_id` or `ELVANTO_API_KEY` is
missing, nothing is sent. That blocks forged posts from someone who has the
webhook URL.

It is **off by default** because Elvanto API keys are account-wide and give full
access to the account's data. Turn it on only if Jacob accepts storing that key
as a Worker secret. A least-privilege OAuth app would be the safer long-term
option.

## Development

```bash
cd workers/capi
npm install
npm test                                   # vitest
npx wrangler deploy --dry-run --outdir /tmp/gen1-capi-dry   # bundles only, no deploy
```
