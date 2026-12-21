# Changes: fix/gen-one-audit

Local branch `fix/gen-one-audit` in `/workspace/gen1-fixes`, based on `main` @ `ab51977`. **Not pushed** (the `gh` CLI on the box is not logged in).
Line numbers below refer to the files on this branch after all commits. Prepared Monday Dec 21, 2026 (CT).

## Commits

| Commit | Change |
|---|---|
| `69b14b8` | Fix ZIP code: 67202 -> 67207 in footer, calendar link and .ics |
| `f04a862` | Optimize images: serve resized WebP with JPEG/PNG fallbacks via `<picture>`, add width/height |
| `330173a` | Add Open Graph / Twitter card meta tags and canonical link |
| `78f954d` | Make generation-one-2026.ics RFC 5545-valid |
| `045d51d` | Accessibility: fix Schedule heading order (h2 -> h4 became h2 -> h3) |
| `70a5078` | Performance: lazy-load and async-decode below-the-fold testimonial images |
| (this file) | Add CHANGES-fix-gen-one-audit.md |

## 1. ZIP code 67202 -> 67207 (commit `69b14b8`)
- `index.html:331`: footer address
- `js/main.js:45`: Google Calendar link location
- `generation-one-2026.ics`: LOCATION line (line 32 after the .ics rewrite)

## 2. Images (commit `f04a862`)
New files (Pillow, LANCZOS resize):
- `img/generation_one_logo_modified-440.webp` and `img/generation_one_logo_modified-440.png`: 440x248. The nav logo renders at 100 px tall (about 178 px wide; 64 px tall at <=380 px), so 2x is about 356 px wide. The ministry bar renders it at up to 220 px wide, so 440 px covers 2x of the largest use.
- `img/{Tyler,Mackinzie,Genna}-96.webp` and `img/{Tyler,Mackinzie,Genna}-96.jpg`: short side 96 px (about 2x the 44x44 px display).

Markup:
- `index.html:47-50`: nav logo wrapped in `<picture>` (WebP source + PNG fallback), `width="440" height="248"`. Not lazy, because it is above the fold.
- `index.html:191-194`, `:204-207`, `:217-220`: testimonial avatars wrapped in `<picture>` (WebP source + JPEG fallback) with width/height.
- The original `img/*.png` files are kept unchanged, so the ministry bar's reference to `img/generation_one_logo_modified.png` (`index.html` ministry bar and `js/ministry-bar.js:11`) still works.

| Image | Before | After WebP | After fallback |
|---|---|---|---|
| Nav logo `generation_one_logo_modified.png` (1672x941) | 823,391 B | 18,542 B (`-440.webp`) | 35,287 B (`-440.png`) |
| `Tyler.png` (1054x1066) | 1,021,246 B | 2,100 B (96x97) | 2,961 B (JPEG) |
| `Mackinzie.png` (1090x1036) | 1,065,174 B | 2,054 B (101x96) | 3,007 B (JPEG) |
| `Genna.png` (1634x1548) | 1,726,318 B | 1,770 B (101x96) | 2,795 B (JPEG) |
| **Four images total** | **4,636,129 B** | **24,466 B** | **44,050 B** |

### Total page weight (same-origin files the page loads: HTML, CSS, JS, favicon, images)
| | Bytes | Approx. |
|---|---|---|
| Before (`main`) | 4,678,037 | 4.68 MB |
| After, WebP-capable browser | 891,214 | 0.89 MB |
| After, fallback (no WebP) | 910,798 | 0.91 MB |

**Caveat:** 823,391 B of the "after" weight is the unchanged full-size logo that the ministry bar still loads (`img/generation_one_logo_modified.png`, shown at 220x220). The ministry bar was out of scope, so it was not touched. Without that file, the page's same-origin weight drops from 3,854,646 B to 67,823 B (WebP). Pointing the ministry bar logo at the 440 px version would remove most of the rest. The two external ministry-bar logos from raw.githubusercontent.com (about 100 KB and 468 KB) are not counted. `img/og-image.png` is only fetched by social crawlers.

## 3. Meta / social tags (commit `330173a`)
- `index.html:8`: `<link rel="canonical" href="https://generationoneict.com/">`
- `index.html:9-16`: og:title, og:description, og:type=website, og:url, og:image (`https://generationoneict.com/img/og-image.png`), plus og:image:width/height/alt
- `index.html:17`: `<meta name="twitter:card" content="summary_large_image">`
- New `img/og-image.png`: 1200x630, 115,964 B (< 200 KB). The existing logo, trimmed to its content, is centered on navy #0D1B40.
- og:description: "Generation One is the young adult ministry of Temple Baptist Church in Wichita, KS: challenging preaching, powerful worship, practical ministry training, and meaningful fellowship." It is based on the existing "What to Expect" copy and adds no dates. The existing `<meta name="description">` (line 7) is unchanged.

## 4. Calendar file (commit `78f954d`)
`generation-one-2026.ics`:
- CRLF line endings (it used LF)
- `UID:generation-one-2026@generationoneict.com` and `DTSTAMP:20261221T174600Z`
- `BEGIN:VTIMEZONE` / `TZID:America/Chicago` block (CDT/CST rules), and `DTSTART;TZID=America/Chicago:20260917T190000` / `DTEND;TZID=America/Chicago:20260919T210000`
- Lines longer than 75 octets (DESCRIPTION, URL) are folded
- Event times are unchanged: Sep 17, 2026 7:00 PM to Sep 19, 2026 9:00 PM Central
- Validated with Python `icalendar` 7.3.3: parses cleanly, no bare LF, max line length 75 octets, DTSTART/DTEND resolve to America/Chicago (-05:00, CDT)

## 5. Accessibility: heading order (commit `045d51d`)
- `index.html:243`, `:254`, `:265`: Schedule day titles changed from `<h4>` to `<h3>`, so they follow the section `<h2>` at line 233.
- `css/styles.css:550`: selector `.schedule-detail h4` renamed to `.schedule-detail h3`. The global reset zeroes margins, so the look is identical. Headless Chrome screenshots of `main` and this branch (desktop 1366 px and mobile 375 px) differ only at the logo, the avatars, and the footer ZIP.

## 6. Performance (commit `70a5078`)
- `index.html:193`, `:206`, `:219`: `loading="lazy" decoding="async"` on the three below-the-fold testimonial images.
- Font preconnects (`index.html:19-20`, including `crossorigin` on gstatic) and `display=swap` on the fonts URL (`index.html:21`) were **already present** on `main`, so no change was needed.
- The ministry bar logo is also below the fold, but it was left alone because the ministry bar is out of scope.

## Verification
- Served with `python3 -m http.server` on port 8766. Every same-origin asset referenced by `index.html`, `css/styles.css`, and the JS returned **200**: css/styles.css, js/main.js, js/ministry-bar.js, favicon.ico, the 8 new image files, img/generation_one_logo_modified.png, img/og-image.png, generation-one-2026.ics, and the original testimonial PNGs. All in-page `#` anchors resolve.
- `git diff main` touches only index.html, css/styles.css, js/main.js (ZIP only), generation-one-2026.ics, and new img/ files. functions/api/ is unchanged. js/ministry-bar.js changed only for the Academy logo (see below). TBA.pngcolor.png was removed later as an unused duplicate.
- Patch: `/workspace/gen1-fixes/fix-gen-one-audit.patch` (`git format-patch main --stdout`).

## Not changed (pending decisions)
- **Expired countdown:** it shows 0 / 00 / 00 now that the Sep 17-19, 2026 conference is over (`index.html` countdown block, `js/main.js:5-29`).
- **Closed Elvanto Register CTAs:** `index.html:44`, `:83`, `:295` (line numbers on `main`; now :58, :97, :318 on this branch). The form says it is not accepting registrations.
- **Post-conference content direction:** Jacob decided Generation One stays its own separate site. The year-round content plan is still open.
- **Cross-links and ministry bar:** the bar links to the church and the Academy through `htmlpreview.github.io` URLs. This waits on the canonical church URL and Academy hosting.
- **White-on-cyan button contrast (1.67-2.08:1):** fixing it is a brand decision.
- **HTTP -> HTTPS and www redirects:** these are Cloudflare settings.
- **Mobile nav hidden at <=760px:** `css/styles.css` hides `.nav-links` with no menu replacement.

## Notes
- The live site still serves the Jul 20 build (`2ce1242`), which has no ministry bar. Nothing here changes deployment.
- Local commits use the author "Generation One Web Dev <gen-one-web-dev@local>" because no git identity is configured on the box.

## Academy logo in the ministry bar (added Dec 21, 2026, Jacob's logo decision)

- The Academy link in the ministry bar (`index.html:339`, `js/ministry-bar.js:12`) now uses the white-eagle TBA mark hosted locally at `img/logo/tba-eagle-256.png`, with `tba-eagle-512.png` for 2x screens. It no longer hotlinks `raw.githubusercontent.com/.../TBC-Website/main/TBA.png`. The source files come from the Design Consistency Bot's `/workspace/tbc-logo-assets/tba/`.
- The eagle stays in the compact spot, per the logo guidance. The round seal is the Academy's primary logo and isn't used in the bar.
- Removed `TBA.pngcolor.png`, an unused duplicate of the Academy's `TBA-color.png`.
- Not changed: the Church logo is still hotlinked from raw.githubusercontent.com, and the bar's links still use htmlpreview URLs. Both wait on the cross-link and canonical-URL decisions.

## Ministry bar standard (added Dec 21, 2026)

Applies the shared ministry bar standard from the Design Consistency Bot (`/workspace/tbc-logo-assets/README.md` and `bar-preview.png`), with the later instruction to show all three logos as white silhouettes in the bar.

- **Logos, hosted locally in `img/logo/`:** new `tbc-wordmark-160.png`, `tbc-wordmark-320.png`, `gen-one-logo-160.png` and `gen-one-logo-320.png`, plus the existing `tba-eagle-256.png` and `tba-eagle-512.png`. Each uses `srcset` 1x/2x. The Church logo is no longer hotlinked from `raw.githubusercontent.com`. The bar no longer loads `img/generation_one_logo_modified.png` (823,391 B), and nothing else on the page references that file.
- **Layout:** each logo sits in a `.ministry-logo` box, 240x80 on desktop and 180x60 at widths of 640 px or less. Images use `object-fit: contain`, the background is `#7a8fac`, and the label sits below each logo. On a 390 px screen the three items stack vertically.
- **Sizing:** the Church wordmark fills its box. Generation One is scaled to 94% (`transform: scale(.94)`). The eagle is drawn at 90% of the box height (72 px desktop, 54 px mobile), following the README. On desktop the artwork measures about 62-64 px tall for all three.
- **Colour:** `filter: brightness(0) invert(1)` is applied only to `.ministry-bar .ministry-logo img`. The round TBA seal is not used anywhere on the site.
- **Files:** `index.html` (bar markup, inline styles removed), `css/styles.css` (new `.ministry-bar` rules), `js/ministry-bar.js` (fallback markup updated to match; it does nothing while the inline bar exists).
- **Not changed:** the Academy link still uses its `htmlpreview.github.io` URL until Academy hosting is up. No church app link was added. The header logo still uses its own existing white filter (`css/styles.css` `.brand-logo`).
- **Page weight** (same-origin bytes loaded by the page, measured in headless Chromium, 1x DPR, lazy images loaded by scrolling): 907,436 B before, 114,213 B after, a drop of 793,223 B. At 2x DPR it went from 933,268 B to 173,166 B. The hotlinked Church logo (100,115 B) is also no longer fetched.
- **Screenshots:** `/workspace/tbc-orchestrator/reports/gen-one-bar-desktop.png` (1280 px) and `gen-one-bar-mobile.png` (390 px).

## Ministry bar Church link

- The bar's Church link now points to the live church site, https://tbc-website.jacobreese95.workers.dev/, in `index.html` and `js/ministry-bar.js`. This is the interim URL until the main domain moves in July 2027. The Academy link stays on htmlpreview until its hosting is up.
