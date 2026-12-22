# Academy link in the ministry bar (branch `fix/academy-link`)

Design audit item 4 (Gen One) from `improvements-2026-12-22/TOP5.md`. Based on `origin/main` a5888a5.

## Changes
- `index.html` (ministry bar) and `js/ministry-bar.js` (fallback bar): the Academy link changed from
  `https://htmlpreview.github.io/?https://github.com/jacobreese95/TBC-Academy/blob/main/index.html`
  to `https://tbc-academy.jacobreese95.workers.dev`. That URL returns HTTP 200 and serves the Temple Baptist Academy homepage ("Temple Baptist Academy | Wichita").
- The Church link stays `https://tbc-website.jacobreese95.workers.dev/`. No church app link was added.

## Eagle size: no change needed
The eagle already matches the main church site's canonical bar:
- Main (`TBC-Website/js/ministry-bar.js`): `.ministry-logo-academy img { width: 90%; height: 90% }`, which renders a 216x72 element. With `object-fit: contain` the square eagle is drawn at 72x72 on desktop and 54x54 on mobile.
- Gen One (`css/styles.css` `.ministry-logo-tba`): 72x72 on desktop and 54x54 on mobile (90% of the 80px / 60px box).
- Measured eagle artwork in screenshots: 55x60 px on desktop and 40x44 px on mobile, the same on both sites.
- Boxes stay 240x80 / 180x60 on #7a8fac, logos are white silhouettes, and the local logo files are unchanged.
