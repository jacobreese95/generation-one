# Changes: fix/type-scale

Branch: `fix/type-scale`, based on `origin/main` a5888a5 (includes the merged speed and accessibility work, PR #6). Not merged.

Source: design audit `/workspace/tbc-design-audit/improvements-2026-12-22/TOP5.md`, Generation One item 5, and the shared type scale in section 5.1 of the same file.

## Unused font removed
- IBM Plex Mono was requested in the Google Fonts link (`index.html`) and defined as `--font-mono` in `css/styles.css`, but nothing used it. A search of the HTML, CSS (including inline styles and every `font-family`), JS and the worker found no reference to `--font-mono`, `monospace` or "Plex" outside that definition.
- Removed IBM Plex Mono from the Google Fonts request and deleted the unused `--font-mono` variable. Poppins and Inter are unchanged.
- Google Fonts CSS: 25,162 B to 18,382 B uncompressed (6,780 B saved), 1,329 B to 1,069 B compressed (260 B saved). Browsers never downloaded the IBM Plex Mono font files, because unused fonts are not fetched, so the saving is the stylesheet.

## Section titles on the shared scale
- `.section-title` (the h2 headings of What to Expect, Stories and Schedule):
  - font-size: `clamp(1.55rem, 3vw, 2.2rem)` to `clamp(1.75rem, 3.5vw, 2.5rem)`
  - line-height: 1.25 to 1.1
- Rendered sizes: 24.8px to 28px at 360px and 390px; 35.2px to 40px at 1280px.
- Font (Poppins 600), weight, colour and letter-spacing are unchanged.
- Not changed: the closing h2 `.final-title` (already `clamp(1.9rem, 4vw, 2.7rem)`, larger than the section h2 size), the hero h1, and the card/schedule h3s (the audit's Gen One item names section titles only). The audit also mentions spacing; spacing was left alone to keep this change small.

## Checks
- No heading overflows and no horizontal scroll at 360px, 390px or 1280px.
- Hero screenshots are pixel-identical before and after at 390px and 1280px.
- QA suite (`origin/qa/test-suite` plus this branch's `index.html` and `css/styles.css`): JS syntax, HTML validation, local links and Playwright smoke all pass.
