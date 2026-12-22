# Changes: fix/speed-a11y

Branch: `fix/speed-a11y`, based on `origin/main` 8975f05 (includes the merged mobile layout). Not merged.

## Header logo
- The header logo did not actually load the 823 KB `img/generation_one_logo_modified.png` on main. Since the audit branch it has loaded `img/generation_one_logo_modified-440.webp` (18.5 KB), with the `-440.png` as fallback.
- It now uses `img/logo/gen-one-logo-160.png` (1x) and `img/logo/gen-one-logo-320.png` (2x) through `srcset`, with `width="504" height="160"` and `fetchpriority="high"`. Both files were already on main, so nothing was copied.
- Those files are trimmed, so the CSS height is reduced to about 46% of the old values (100 to 46px, 72 to 33px, 56 to 26px). This keeps the logo artwork the same size on screen. The header bar keeps its old height through extra padding on `.nav-wrap`.
- The white filter `.brand-logo { filter: brightness(0) invert(1); }` is unchanged.
- Removed `img/generation_one_logo_modified.png` (823,391 B). No page, stylesheet or script referenced it any more; only the old audit changelog mentions it. `img/generation_one_logo_modified-440.*` are now unused but kept.

## YouTube click-to-load
- The YouTube iframe is replaced by a poster (local copies of the i.ytimg.com thumbnail: `img/video-poster-800.webp`, `img/video-poster-1280.webp`, `img/video-poster-800.jpg` fallback) with a play button.
- The poster is a link to the YouTube watch page with the accessible name "Play video: Generation One 2026 Official Promo". It works with Enter and shows a visible focus outline.
- On click or Enter, `js/main.js` swaps in `https://www.youtube-nocookie.com/embed/P7Zjhh2nW6w?autoplay=1&rel=0` and moves focus to it. "Watch the 2-Min Story" still scrolls to the video and now starts it the same way. Ctrl/Cmd-click still opens YouTube.
- Without JavaScript, a `<noscript>` youtube-nocookie iframe is shown instead.
- Same video ID `P7Zjhh2nW6w`. The deprecated `frameborder` attribute is gone.
- The video frame no longer uses the scroll-reveal fade. The poster is now the LCP element, and the fade delayed it by about 1 s. The poster also has `fetchpriority="high"`.

## Fonts and LCP
- Preconnects to `fonts.googleapis.com` and `fonts.gstatic.com`, and `display=swap`, were already in place. No change needed.
- There is no hero image. The LCP element was the hero text before, and is now the video poster, which has `fetchpriority="high"`. No preload was added.

## Accessibility
- Added a "Skip to main content" link to `#main`, visible on keyboard focus.
- Wrapped the hero through the final CTA in `<main id="main" tabindex="-1">`. The header nav, footer and ministry bar stay outside it.
- Small labels on mobile (860px and below) are now 13px: eyebrow (was 11), section labels (11), day labels (10.5), logistics labels (10.5), countdown labels (10), testimonial names (11.5). Desktop sizes are unchanged.
- Contrast: footer address `rgba(244,246,250,.38)` to `.55` (3.33:1 to about 5.8:1). Testimonial names `rgba(244,246,250,.5)` to `.7` (about 3.3:1 to about 4.9:1 on the lightest part of the section gradient). Both are lighter tints of the same text color.

## Measurements
Local `python3 -m http.server`, headless Chromium. Page weight is same-origin bytes loaded after scrolling the full page, as in the earlier audit. Lighthouse 13.9.1, median of 3 runs.

| Metric | Before (main 8975f05) | After |
|---|---|---|
| Same-origin page weight, 390px 1x | 122,554 B | 128,784 B |
| Same-origin page weight, 390px 2x | 181,507 B | 187,737 B |
| Same-origin page weight, 1280px | 122,554 B | 142,978 B |
| Total transferred incl. third parties, 390px (Lighthouse) | about 1.62 MB | about 0.44 MB |
| YouTube requests before play | 11 | 0 |
| Lighthouse mobile performance (median) | 82 (77 / 96 / 82) | 92 (95 / 91 / 92) |
| Lighthouse mobile LCP (median) | 2.41 s | 1.59 s |
| Lighthouse mobile accessibility | 94 | 96 |
| Lighthouse desktop performance / accessibility | 99 / 94 | 100 / 96 |
| axe violations, 390px and 1280px | 5 rules, 30-31 nodes | 2 rules, 4 nodes |

Same-origin weight went up slightly because the local poster (19-33 KB) replaced nothing local. The YouTube player it replaces was about 1.4 MB of third-party data.

Remaining axe findings, both in the shared ministry bar:
- The labels (white on #7a8fac) have 3.3:1 contrast.
- The Gen One logo's alt text repeats the visible "Generation One" label.
