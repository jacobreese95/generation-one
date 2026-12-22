# Changes: fix/polish-2

Branch: fix/polish-2, cut from origin/main 4b0d2f2 (includes polish-1). Not merged, no PR.
fix/after-event-state, generationoneict.com, the CAPI worker, the Meta Pixel and all wording/content are untouched.

## 1. Register buttons: navy text
- Header Register (.nav-cta) and both "Register Now" buttons (.btn-primary): text changed from #fff to navy #0D1B40.
- Both "Register Now" buttons (cyan gradient #1EC4E8 to #60D8F2): contrast went from about 1.7-2.0:1 to 8.46-9.64:1 (normal), and 8.46-9.56:1 on hover. Passes AA.
- Header Register (gradient #1EC4E8 to #2B6FD4): before, white text was 2.43:1 at the cyan end and 4.10:1 at the blue end.
  After, navy text is 6.92:1 at the cyan end, but only 4.10:1 at the blue (right) end, where the text ends. About 17% of the text width is under 4.5:1.
  On hover (brightness 1.1) the minimum is 4.88:1.
  So the header Register does NOT fully reach 4.5:1 with navy text, because its gradient ends in the darker blue #2B6FD4.
  Not changed further, because fixing it means changing the header button's gradient (a design decision). Options: end the header gradient in a lighter blue (for example #1E8FE0, where navy is about 4.9:1), or use the same cyan gradient as the "Register Now" buttons.
- Focus rings, checked:
  - "Register Now": white #F4F6FA ring, 3px outside the button, on the dark hero/final background. Kept, because it sits on the dark background, not on the cyan.
  - Header Register: cyan #1EC4E8 ring, 3px outside the button, on the dark header. Kept; it is clearly visible against the dark header.
  - Hover states: text unchanged on hover; contrast listed above.

## 2. "fan favorite" tag
- Color #2B6FD4 to #1A3468 (--slate-mid). Font size 10.5px to 11.5px. Background unchanged (rgba(43,111,212,.1) on #F7F9FC).
- Contrast about 4.05:1 before, about 10.1:1 after.

## 3. Ministry bar labels and focus ring
- Labels: #FFFFFF to #0D1B40 on the #7a8fac background. Contrast 3.31:1 before, 5.09:1 after. This is the smallest change that passes: only the label color changes.
- Focus: bar links had only the browser default outline. They now get a 2px white ring with 4px offset. White on #7a8fac is 3.31:1 (meets the 3:1 non-text minimum); cyan on #7a8fac would be only 1.59:1, so white was used.
- Unchanged: box sizes 240x80 / 180x60, the #7a8fac background, the white-silhouette logo filters, and the 860px breakpoint.
- Cross-site consistency: the Main site, Church App and Academy bars use the same shared bar standard with white labels. They would need the same label color and focus ring to stay consistent. Not done here.

## 5. Mobile section gaps (860px and below)
Measured from the bottom of one section's content to the next section's label/title, at 360-860px:
- Before: Expect to Stories 128px, Stories to Schedule 112px, Schedule to final CTA 136px.
- After: 128px, 128px, 128px. Schedule top padding 48 to 64px; final CTA top padding 72 to 64px.
- Desktop (861px and up): unchanged (176 / 144 / 192px).

## 6. Self-hosted fonts
- Removed the Google Fonts stylesheet link and the two preconnects.
- Added fonts/ with latin-subset woff2 files, copied unchanged from Google Fonts:
  - inter-latin-var.woff2 (Inter variable, weights 400-700), 48,368 B
  - poppins-400.woff2, poppins-600.woff2, poppins-400-italic.woff2, poppins-500-italic.woff2
- Faces kept are only the ones the page uses (checked with computed styles at 390 and 1280): Inter 400/500/600/700, Poppins 400, 600, 400 italic, 500 italic. Poppins 500, 700 and 600 italic were requested from Google before but never used.
- @font-face rules with font-display: swap are at the top of css/styles.css.
- Preload, with crossorigin: fonts/poppins-600.woff2 (h1) and fonts/inter-latin-var.woff2 (body and header text above the fold).
- Licenses: both fonts are SIL Open Font License 1.1. fonts/LICENSE.txt is a short note; the full license texts are in fonts/OFL-Poppins.txt and fonts/OFL-Inter.txt.
- Checked in the browser: the loaded faces are Inter 400-700, Poppins 400, 600, 400 italic and 500 italic.
- Render-blocking time and CLS before/after: not measured. The Lighthouse runs failed or stalled because the box was overloaded (load average over 100), and further Lighthouse runs were stopped on instruction.

## 7. _headers
- Added _headers at the root: Cache-Control: public, max-age=3600 for /css/*, /js/*, /img/* and /fonts/*. HTML keeps the default public, max-age=0, must-revalidate.
- Checked with wrangler dev 4.177: "Parsed 4 valid header rules". /css/styles.css, /js/*.js, /img/*.webp and /fonts/*.woff2 return max-age=3600. / returns max-age=0, must-revalidate. /_headers returns 404.
- .assetsignore does not exclude _headers. It did not exclude package.json, package-lock.json, playwright.config.js, qa.config.json, .htmlvalidate.json, .htmlvalidateignore, scripts/ or tests/, which were publicly served (200 on the live site and in wrangler dev). These were added to .assetsignore and now return 404 in wrangler dev.

## 8. Unused images deleted
- Deleted img/Genna.png (1,726,318 B), img/Mackinzie.png (1,065,174 B), img/Tyler.png (1,021,246 B), img/generation_one_logo_modified-440.png (35,287 B) and img/generation_one_logo_modified-440.webp (18,542 B).
- rg result: no references in index.html, css/, js/, workers/, wrangler.jsonc, tests/, scripts/ or config files.
- Only old changelog files mention them (CHANGES-fix-gen-one-audit.md, CHANGES-speed-a11y.md, CHANGES-polish-1.md). Those are historical notes, not uses.
- The page uses img/Tyler-96.*, img/Mackinzie-96.* and img/Genna-96.*, which are kept.

## Checks
- axe-core, at 360, 390, 414, 768, 860, 861 and 1280: before, 1 rule / 3 nodes (ministry bar labels). After, 0 violations.
- Horizontal scroll: none at any of those widths, before or after.
- Lighthouse: not measured for this branch (see item 6).
