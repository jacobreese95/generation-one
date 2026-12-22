# Changes — fix/mobile-layout

Branch: `fix/mobile-layout`, based on `origin/main` (187be30). Not merged.

## Mobile navigation (below 860px)
- Added a hamburger button (`.nav-toggle`, 44x44) with `aria-controls="nav-menu"`, `aria-expanded` and `aria-label="Menu"`.
- The button opens a dropdown panel holding the three section links (What to Expect, Stories, Schedule). The Register button stays visible in the header bar.
- The menu closes on a second press of the button, on Esc, when a link is clicked, when the header Register button is used, when focus moves out of the header, and when the viewport grows past 860px.
- On open, focus moves to the first link. On Esc, focus returns to the button. While open, Tab cycles between the button and the links.
- While the menu is open, `body.nav-locked { overflow: hidden }` stops the page behind it from scrolling.
- Script: new `js/nav.js` (loaded with `defer`). A one-line inline script in `<head>` adds the `js` class to `<html>` before first paint.
- Without JavaScript: the toggle stays hidden and the section links stay visible on their own row under the logo and Register button. The old rule that hid `.nav-links` below 760px is removed.
- Visible cyan focus outlines (`:focus-visible`) on the toggle, nav links, Register button and brand logo.

## Mobile layout (360–860px)
- Header logo is 72px tall below 860px and 56px below 380px, so the logo, Register button and toggle fit on one row down to 360px.
- Below 860px: the header Register button and section links are at least 44px tall, and the hero/final buttons are at least 48px tall with 16px text.
- Body text is at least 16px below 860px: card paragraphs, schedule details, section subtitles and the footer address. Card and schedule headings are 16–17px.
- Section padding is tightened on small screens (hero top, sections, final CTA), and side padding is 20px below 600px and 16px below 380px.
- Below 600px the hero and final CTA buttons stack full width (max 340px), and the countdown units can shrink so they stay on one row.
- The hero headline scales down slightly below 600px so it never overflows.
- Anchor scroll offset is reduced to match the shorter mobile header.

## Unchanged on purpose
- Desktop at 1280px renders pixel-identical to main.
- Ministry bar standard (box sizes, #7a8fac background, white silhouettes, label sizes) is untouched.
- The header logo's white filter (`.brand-logo`) is untouched; that is Jacob's call.
- Register links, countdown logic, wording and content are untouched.
