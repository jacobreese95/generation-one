# Testing — generation-one (Generation One conference page)

Lightweight QA suite for this static site. It adds test and CI infrastructure only;
it does not change any site code.

## Quick start

```bash
npm ci
npx playwright install --with-deps chromium   # once per machine
npm test
```

`npm test` runs every check below in order and prints a PASS/FAIL summary. It exits
non-zero if any check fails. Later checks still run when an earlier one fails.

| Check | Command | What it does |
|---|---|---|
| JS syntax | `npm run test:syntax` | `node --check` on every `.js`, `.mjs`, `.cjs` file (skips `node_modules`) |
| HTML validation | `npm run test:html` | `html-validate "**/*.html"` with the tuned config in `.htmlvalidate.json` |
| Local links/assets | `npm run test:links` | Every local `href`, `src`, `poster`, `srcset`, meta-refresh target, CSS `url()`/`@import`, and URL-type field in JSON (`src`, `url`, `featurePhoto`, ...) must resolve to a file, case-sensitively |
| External links (opt-in) | `npm run test:links:external` | Same, plus requests every external `http(s)` URL and fails on HTTP >= 400 or network errors. Not part of `npm test`, so CI does not depend on third-party sites |
| Smoke tests | `npm run test:smoke` | Playwright (Chromium) against a local static server (`scripts/static-server.mjs`) |

## Smoke tests

`tests/smoke-pages.js` opens every HTML page in the repo and checks:

- HTTP 200 from the local server, and the file is a real HTML document;
- no uncaught JavaScript exceptions and no `console.error` messages;
- no failed **local** requests (for example a missing image or script, HTTP 404).

Failed **external** requests (Google Fonts, YouTube, Firebase, ...) are recorded as
test annotations but do not fail the run. Redirects are recorded as annotations.
Service workers are blocked so each run sees fresh files.

`tests/smoke.spec.js` adds site-specific checks for key elements and navigation:

- landing page shows the nav, hero headline, the `#expect`, `#stories`, `#schedule` and `#register` sections, the countdown, footer and ministry bar;
- the `#expect`, `#stories` and `#schedule` nav links jump to their sections;
- the countdown is filled in by `js/main.js`.

The Cloudflare Worker `workers/capi/elvanto-webhook.js` (moved from `functions/api/` on main) (ES module) is covered by the JS syntax check.

## HTML validation config

`.htmlvalidate.json` extends `html-validate:recommended` and changes these rules.
Style-only and formatting rules are turned off or downgraded to warnings. Rules for
structural, correctness and accessibility errors stay at error level.

| Rule | Change | Why |
|---|---|---|
| `no-inline-style` | off | Style preference; inline `style=""` is valid HTML |
| `no-trailing-whitespace` | off | Formatting only |
| `tel-non-breaking` | off | Typographic preference for phone numbers |
| `no-autoplay` | off | UX preference; the muted looping hero video is intentional |
| `unique-landmark` | off | Repeated landmarks without labels are an authoring preference here; landmark presence is still checked by other rules |
| `no-deprecated-attr` | warn | Deprecated but still valid attributes (for example `frameborder`) |
| `void-style` | off | Self-closing void tags (`<link/>`) are a formatting choice |
| `attribute-empty-style` | off | `crossorigin=""` vs `crossorigin` is a formatting choice |
| `no-implicit-button-type` | warn | Best practice; only matters inside `<form>` |
| `no-implicit-input-type` | warn | Best practice; `<input>` defaults to `text` |

`.htmlvalidateignore` keeps `node_modules/` and Playwright output folders out of the scan.

Rules kept at error level include `no-raw-characters` (raw `&`), `element-permitted-content`,
`parser-error`, `element-required-attributes`, `aria-label-misuse`, `dialog-name`,
`empty-heading`, and duplicate IDs.

## Configuration

`qa.config.json`:

- `siteRoot`: folder served as the web root (and base for root-relative `/...` links).
- `port`: local port for the smoke-test server (override with `QA_PORT`).
- `linkIgnore`: optional list of regexes for local references to skip.

## CI

`.github/workflows/test.yml` (workflow name **Tests**, job id `test`, job name `test`)
runs on every pull request and every push to any branch:
`npm ci` → `npx playwright install --with-deps chromium` → `npm test`.

The status check name GitHub shows is **`test`** (workflow "Tests").

## Known failures on `main` when this suite was added (re-checked on origin/main a10d4c8)

- `index.html:36`: `<img>` (Meta Pixel `<noscript>` fallback) is inside `<head>` (element-permitted-content).
- `index.html:300`: `aria-label` on a `<div>` with no role (aria-label-misuse).
- warning only: `index.html:108`: deprecated `frameborder` on the YouTube `<iframe>`.

## Visual regression baseline (test/visual-baseline)

`tests/visual.spec.js` compares screenshots of the home page and the 404 page with committed baselines in
`tests/visual.spec.js-snapshots/`. It runs as part of `npm test` and in the Tests CI workflow.

- Pages: home (`/`) and 404 (`/404.html`, served by the test static server).
- Widths: 1280x900 and 390x844.
- Modes: normal colours, and forced-colors (Windows High Contrast) with the light theme.
- Each test captures the top of the page, plus the bottom when the page scrolls. There are 16 baselines.
- Why viewport shots: Chromium drops forced-colors rendering in full-page captures.
- Stability:
  - the clock is fixed at 2026-09-01 12:00 CT, so the countdown shows fixed numbers
  - `reducedMotion: "reduce"` and `animations: "disabled"`
  - third-party requests (Meta Pixel) are answered locally
  - any `iframe` is masked
  - `deviceScaleFactor: 1`
  - `maxDiffPixelRatio: 0.001`
  - Chromium is launched with `--disable-lcd-text` (grayscale text antialiasing). Without it, CI drew coloured
    subpixel fringes on text in forced-colors mode that this machine did not, and those baselines failed in CI.
- Playwright runs with 1 worker, locally and in CI.

The baselines are Linux screenshots (`-linux.png`) from Playwright 1.66.1 Chromium. CI runs on ubuntu-latest with the same Playwright version.

When a visual change is intended, update the baselines on Linux and commit them:

```bash
npx playwright test visual --update-snapshots --workers=1
```

Review the changed PNGs before committing. On failure, the expected, actual and diff images are written to `test-results/`.
