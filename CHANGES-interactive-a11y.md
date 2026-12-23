# fix/interactive-a11y-hardening

Base: main `63af4e0` (PR #33).

Small interactive, progressive-enhancement and accessibility fixes found while auditing main, plus automated Playwright regression coverage for the site's keyboard, landmark and interactive behaviors:

- `index.html`: Save to Calendar (`#add-to-cal`) now has `href="generation-one-2026.ics"` instead of `href="#"`, so visitors without JavaScript still get the working calendar download instead of a dead anchor.
- `js/main.js`: clicking "Watch the 2-Min Story" now checks `prefers-reduced-motion: reduce` before scrolling (`behavior: 'auto'` when reduced motion is preferred, `'smooth'` otherwise), closing the last remaining reduced-motion gap.
- `js/ministry-bar.js`: updated the fallback ministry bar's "Generation One" link from `href="index.html"` to `href="./"` to match `index.html` (PR #32) and avoid a 301 redirect hop.
- `tests/interactive.spec.js`: adds 7 Playwright tests (1 worker) locking in:
  - skip link focus transfer to `#main` on `/` and `/404.html`
  - landmarks, single `<h1>`, heading order, labeled `<nav>` elements, and `rel="noopener noreferrer"` on all `target="_blank"` links on `/` and `/404.html`
  - mobile navigation menu at 390px (`aria-expanded`, `nav-open`, `nav-locked`, focus to first link, Tab/Shift+Tab focus trap, Escape return-focus, link click close, outside-click close)
  - video facade click-to-load (`youtube-nocookie.com` iframe with `title`) and reduced-motion scroll behavior
  - Save to Calendar behavior without JS (`.ics`), on desktop (Google Calendar with `noopener noreferrer`), and on iOS (`.ics`)

No visual changes; all 16 visual regression baselines pass unchanged. Title, meta description, CSP, headers and phone number are unchanged.
