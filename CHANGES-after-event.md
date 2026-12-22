# Changes: fix/after-event-state

Branch: `fix/after-event-state`, based on `origin/main` a5888a5 (includes the merged mobile layout and speed/a11y work). Not merged. No PR opened.

Addresses design audit item 1 for Generation One (`/workspace/tbc-design-audit/improvements-2026-12-22/TOP5.md`): the site still promotes Sept 17–19, 2026 and the countdown sits at 0.

## What changed

- `js/main.js`: one event end constant, `EVENT_END = new Date('2026-09-20T00:00:00-05:00')`, which is the end of Saturday, Sept 19, 2026 in America/Chicago (midnight Central Daylight Time, UTC-5). A comment next to it explains how to change it for the next event. The old countdown target (the Sept 17, 7:00 pm start) is kept as `EVENT_START`.
- After `EVENT_END`, `js/main.js` adds `event-over` to `<html>` (otherwise `event-live`).
- With `html.event-over`, `css/styles.css`:
  - hides the countdown block (`#countdown`);
  - hides every Register button/link: the header `.nav-cta` (which the mobile nav keeps visible), the hero "Register Now" and the final-CTA "Register Now". The selector also covers any `a[href*="elvanto.net/form/"]`;
  - shows a small neutral notice in the countdown's place.
- `index.html`: the notice is added right after the countdown in the final CTA section. It is hidden by default.
- QA override: `?event_state=live` forces the live state and `?event_state=over` forces the after-event state. Any other value is ignored.
- Countdown: it never shows negative numbers or `0/00/00`. Once less than a minute remains before the start (Sept 17, 7:00 pm), the countdown block is hidden (`html.countdown-done`) instead of showing zeros. Before, it showed `0 Days 00 Hours 00 Mins` from the start until... indefinitely.
- Meta Pixel: untouched. The `Lead` tracking on the Register buttons is unchanged and still fires when the buttons are visible (checked by clicking all three in the live state).

## Placeholder wording (Jacob to confirm)

> Generation One 2026 has wrapped. Thanks to everyone who came!
> Questions? Call Temple Baptist Church at (316) 348-0260.

The phone number is the one already in the footer; the contact line links it as `tel:+13163480260`. No other copy was written and no next-event date was added, because Jacob hasn't decided whether the site moves to the next event or shows a recap.

## Known limits / left as is

- **JavaScript off:** the state classes are set by `js/main.js`, so with JS off the page shows what it shows today: the countdown with `--` placeholders and all Register buttons, and no notice.
- The rest of the 2026 promotion is unchanged, as instructed (no new copy): the hero still says "Sept 17–19, 2026", and the final CTA still says "Be part of Generation One 2026" and "Register today, it's free...". Those lines now sit above the "wrapped" notice.
- "Save to Calendar" (final CTA) is still shown after the event. It was not in scope; Jacob may want it hidden too.
- Between the start (Sept 17, 7:00 pm) and the end, the countdown is now hidden instead of showing 0/00/00. That window is already past, so no visitor sees a difference today.
- `?event_state=live` today shows the Register buttons but no countdown, because the start has passed and the countdown would otherwise be 0/00/00.

## Checks

- Playwright (Chromium), 390px and 1280px: default today = `event-over`, countdown hidden, notice shown, 0 of 3 Register links visible (header included, also with the mobile menu open). `?event_state=over` same. `?event_state=live`: 3 of 3 Register links visible, notice hidden. No horizontal scroll, no page errors. With JS off: countdown and 3 Register links shown, no notice.
- Clock simulation (America/Chicago): Sept 1 shows 16/06/59 and the live state; 1 min and 30 s before the start the countdown is hidden (no 0/00/00); during the event the countdown is hidden and Register shown; 1 min before the end still live; at midnight Sept 20 the over state applies. Same result with the browser set to Tokyo time.
- Pixel: clicking each of the 3 Register buttons in the live state calls `fbq('track', 'Lead', {content_name: 'Gen1 Registration Click'})`.
- QA suite (`origin/qa/test-suite` 26ded9d + this branch's site files): JS syntax PASS, HTML validation PASS, local links PASS, Playwright smoke: 5 passed, 1 failed: "countdown shows numbers (js/main.js ran)". Expected: today the default is the over state, where the countdown is hidden and keeps `--`. The test was not changed.
