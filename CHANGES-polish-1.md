# Changes: fix/polish-1

Branch: fix/polish-1, cut from origin/main b6165d2. Not merged, no PR.
Update: origin/main moved to 512f4ff (PR #14, footer cross-links) while this branch was in progress. main was merged into the branch. The only conflict was that both branches appended CSS at the end of css/styles.css; it was resolved by keeping main's footer block unchanged, followed by the polish block. The branch now merges cleanly into 512f4ff.
Scope: small performance, accessibility and tap-target polish that needs no content or design decisions.
Only css/styles.css changed (one block appended at the end). No HTML, JS, wording, content, phone numbers, Meta Pixel, event/registration logic, ministry bar or footer changes. The footer was left alone so feat/footer-crosslinks merges cleanly.

## Changes

1. Keyboard focus on the hero and final-CTA buttons. .btn-primary and .btn-ghost (including "Save to Calendar") only had the browser's default focus outline (auto 1px). They now use the same 2px :focus-visible outline as the header: cyan #1EC4E8 for the ghost buttons, cloud white #F4F6FA for the cyan primary buttons (cyan on cyan would be hard to see). Visible only on keyboard focus.
2. Countdown label contrast. .cd-label went from rgba(244,246,250,.45) to .5, the same cloud-white tint. Contrast on the countdown tiles goes from about 4.2:1 to about 4.8:1 (AA needs 4.5:1).
3. Mobile header logo tap target (860px and below). The logo link was 26-33px tall. .brand now stretches to the full header height (73px at 360px, 83px at 390-860px) with 6px side padding offset by negative margin. The logo and header height do not move.
4. Desktop nav link tap targets (861px and up). The "What to Expect", "Stories" and "Schedule" links were 17px tall. They are now 44px tall click areas. The text does not move and the header height (111px) is unchanged.
5. Reduced motion. The existing reduced-motion rule only covered the scroll reveal and smooth scrolling. Hover and UI transitions (buttons, nav CTA, menu icon, play button) still animated. Under prefers-reduced-motion: reduce, transitions and animations are now effectively off, and the hover lift on buttons and cards is removed. No change for users without that setting.

## Measurements

Lighthouse 13.9.1. Live site = main b6165d2 (live index.html is identical to b6165d2). Local before/after served with scripts/static-server.mjs. The box was heavily loaded (load average 40-67) during the local runs, which inflates TBT, so LCP and CLS are the reliable comparison.

| Metric | Live (median of 3) | Local before (median of 5) | Local after (median of 5) |
|---|---|---|---|
| Mobile performance | 92 (97/92/92) | 82 | 95 |
| Mobile accessibility | 96 | 96 | 96 |
| Mobile LCP | 2.6 s | 1.59 s | 1.60 s |
| Mobile CLS | 0.030 | 0.030 | 0.030 |
| Mobile TBT | 220 ms | 703 ms | 230 ms |
| Desktop performance | 100 | 94 | 100 |
| Desktop accessibility | 96 | 96 | 96 |
| Desktop LCP | 0.5 s | 0.44 s | 0.44 s |
| Desktop CLS | 0.019 | 0.019 | 0.019 |
| Desktop TBT | 10 ms | 203 ms | 7 ms |
| axe violations (360-1280) | 1 rule, 3 nodes (ministry bar labels) | same | same |

Horizontal scroll: none at 360, 390, 414, 768, 860, 861 or 1280, before and after.
Tap targets under 44px: before, the header logo on mobile (26-33px) and the desktop nav links (17px) and header Register (38.8px). After, only the desktop header Register button (38.8px) is left; it passes the WCAG 2.2 AA minimum of 24px.
Section spacing (vertical rhythm) is unchanged; see "Left for a decision".

## Left for a decision (not changed)
- Register button contrast (Design/Jacob): white text on the cyan gradient (#1EC4E8 to #60D8F2) is about 1.7-2.1:1. This affects the header Register and both "Register Now" buttons. axe can't evaluate gradients, so it isn't in the axe count. Navy #0D1B40 text would be about 8:1, but that changes the button look.
- "fan favorite" tag: #2B6FD4 on its tinted background is about 4.05:1 at 10.5px (needs 4.5:1).
- Ministry bar labels: white on #7a8fac is 3.3:1. This is Design's call; reported only.
- Ministry bar links: keyboard focus uses the browser default outline. Not changed, to avoid restyling the bar.
- Desktop header Register button: 38.8px tall. Making it 44px would make the pill visibly taller.
- Mobile section rhythm (Design): on mobile the gaps between sections are 128px (Expect to Stories), 112px (Stories to Schedule) and 136px (Schedule to final CTA), because .section-light is 48px top / 64px bottom. Evening this out is a design choice.
- Render-blocking Google Fonts CSS: Lighthouse estimates about 780 ms. Loading it asynchronously risks a bigger font-swap layout shift (CLS 0.03 today comes from the font swap). Self-hosting the fonts is an option.
- Cache headers: all assets are served with Cache-Control: public, max-age=0, must-revalidate plus ETag. A _headers file works for Workers static assets (tested with wrangler dev 4.177: rules applied, _headers itself returns 404). But CSS, JS and image names are not fingerprinted, so a long max-age could serve stale files after a deploy. A short max-age is possible; Lighthouse did not flag the site's own files.
- Unused files in the repo: img/Genna.png, img/Mackinzie.png, img/Tyler.png (about 3.8 MB total) and img/generation_one_logo_modified-440.* are not referenced by the page. They don't affect visitors' page speed.
- Footer: not touched because of feat/footer-crosslinks (now merged to main as 512f4ff). No footer issues were found. The new footer cross-links are 44px tall on desktop and 48px on mobile.
