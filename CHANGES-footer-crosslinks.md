# feat/footer-crosslinks

Cross-link footer for the Generation One site, like the ministry links at the bottom of the Academy site. Branched from main b6165d2.

## What changed
- index.html: added a labelled nav, "Temple Baptist sites", inside the existing `footer.site-footer`, below the address and phone lines.
  - Temple Baptist Church: https://tbc-website.jacobreese95.workers.dev/
  - Generation One: plain text with `aria-current="page"`. It is the current page, so it is not a link.
  - Temple Baptist Academy: https://tbc-academy.jacobreese95.workers.dev
  - No church app link. The standing decision is that the app link appears only on the main TBC site.
- css/styles.css: new rules at the end of the file, in Gen One's look. Background is the footer's deep navy. There is a thin cyan divider and a cyan Poppins uppercase label. Links are Inter, cloud-white and underlined in cyan, and turn cyan on hover.
- The phone (316) 348-0260, the address with ZIP 67207, and the ministry bar are unchanged. No images were added.

## Placement
The nav sits inside the existing footer rather than as a separate block, so the page still ends with two blocks: the footer and the ministry bar. The ministry bar is the shared standard and was not touched.

## Accessibility
- The nav is named by its visible label through `aria-labelledby="footer-sites-label"`, so the name is "Temple Baptist sites".
- Contrast on the footer background #070E28:
  - Links (#F4F6FA): 17.6:1
  - Cyan label: 9.2:1
  - Current-page text (cloud-white at 72%): 9.3:1
  - Focus outline (cyan): 9.2:1
- Keyboard focus shows a 3px cyan outline with a 2px offset.
- Tap targets are 44px tall on desktop and 48px tall at 860px and below, where the links stack vertically.
- No horizontal scroll at 360, 390, 768, 860, 861 or 1280 (scrollWidth equals the viewport width).

## Tests
`npm test`: 4/4 checks pass. In Playwright, 6 tests passed and 1 was skipped; the skipped one is the after-event test, which waits for fix/after-event-state.
