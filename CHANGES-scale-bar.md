# Changes: fix/scale-bar

Branch: `fix/scale-bar`, based on `origin/main` 63a6693 (includes QA's `qa/test-suite`, PR #9). Not merged, no PR opened.

Source: Design Consistency Bot's remaining Generation One items, relayed by the TBC Web Orchestrator on Dec 22, 2026.

## 1. What to Expect card text
- `.expect-card h3`: `15px` to `1.25rem` (20px).
- `.expect-card p`: `13.5px` to `1rem` (16px).
- Removed the `@media (max-width: 860px)` override `.expect-card h3 { font-size: 16px; }`, which would otherwise have kept the card headings at 16px on phones and tablets. The card headings are now 20px at every width.
- The matching `@media (max-width: 860px)` rule already set `.expect-card p` to 16px, so card body text changes only above 860px (13.5px to 16px).

## 2. Content width and gutters
- `.wrap`: `max-width: 1100px` to `1120px`; `padding: 0 24px` to `padding-inline: 20px`.
- The `@media (max-width: 600px)` rule already used 20px gutters.
- The `@media (max-width: 380px)` rule used 16px gutters; changed to 20px so the 20px gutter holds at 360px.

## 3. Ministry bar Academy eagle
- Desktop: `.ministry-logo-tba` `72px` x `72px` (90%) to `80px` x `80px` (100% of the 80px box).
- Mobile: `54px` x `54px` to `60px` x `60px` (100% of the 60px box).
- Logo boxes stay 240x80 desktop and 180x60 mobile, `object-fit: contain`.
- No filter changes: the existing bar silhouette filter and the header `.brand-logo` white filter are untouched.

## 4. Ministry bar breakpoint
- The bar's mobile media query moved from `@media (max-width: 640px)` to `@media (max-width: 760px)`. At 760px the bar now uses the mobile sizes; at 761px it uses desktop sizes.

## 5. Alt text
- Ministry bar logos in `index.html` and in the `js/ministry-bar.js` fallback: `alt="Temple Baptist Church"`, `alt="Generation One"`, `alt="Temple Baptist Academy"` to `alt=""`. The visible labels (Church, Generation One, Academy) name the links.
- Header logo: `alt="Generation One"` to `alt=""`. The link keeps `aria-label="Generation One 2026"`.
- Accessible names, before to after: bar links "Temple Baptist Church Church" / "Generation One Generation One" / "Temple Baptist Academy Academy" to "Church" / "Generation One" / "Academy". Header link stays "Generation One 2026".

## Checks (Playwright, Chromium)
| Width | Horizontal scroll | Bar box / eagle (before -> after) | Bar rows (before -> after) | Card h3 / p (before -> after) | Gutter (before -> after) |
|---|---|---|---|---|---|
| 360 | none | 180x60 / 54 -> 60 | 3 -> 3 | 16/16 -> 20/16 | 16 -> 20 |
| 390 | none | 180x60 / 54 -> 60 | 3 -> 3 | 16/16 -> 20/16 | 20 -> 20 |
| 760 | none | 240x80 / 72 -> 180x60 / 60 | 2 -> 1 | 16/16 -> 20/16 | 24 -> 20 |
| 761 | none | 240x80 / 72 -> 80 | 2 -> 2 | 16/16 -> 20/16 | 24 -> 20 |
| 1280 | none | 240x80 / 72 -> 80 | 1 -> 1 | 15/13.5 -> 20/16 | 24 -> 20 |

QA suite (`npm ci && npx playwright install chromium && npm test`): JS syntax, HTML validation, local links and Playwright smoke (6 tests) all pass.

Screenshots: `/workspace/tbc-orchestrator/reports/gen-one-scalebar/` (`before-*`, `after-*` for the What to Expect section, the ministry bar and the full page at each width, plus `compare-*-expect.png`).

## Notes
- At 761px the three 240px desktop boxes plus gaps do not fit, so the Academy item wraps to a second row, as it did before. Between 761px and about 800px the bar is two rows.
