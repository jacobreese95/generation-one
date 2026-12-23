# Changes: fix/after-event-state

Branch: `fix/after-event-state`. Originally based on `origin/main` a5888a5; `origin/main` has since been merged in, most recently 1ae6731 (includes the merged fix/scale-bar and the QA suite). Not merged. No PR opened.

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
- Countdown: it never shows negative numbers or `0/00/00`. Once less than a minute remains before the start (Sept 17, 7:00 pm), the countdown block is hidden (`html.countdown-done`) instead of showing zeros. Before, it showed `0 Days 00 Hours 00 Mins` from the start onward.
- Meta Pixel: untouched. The `Lead` tracking on the Register buttons is unchanged and still fires when the buttons are visible (checked by clicking all three in the live state).

## Update: final section in the over state (Design request)

- With `html.event-over`, `css/styles.css` now also hides, in the final section only:
  - `html.event-over .final-cta .final-title` ("Be part of Generation One 2026");
  - `html.event-over .final-cta .final-sub` ("This generation won't reach itself. Register today, it's free...");
  - `html.event-over .final-cta #add-to-cal` ("Save to Calendar"), plus the now-empty `html.event-over .final-cta .cta-row`.
- The wrapped notice stays visible and is now the only content of the final section. Its bottom margin (36px, which spaced it from the buttons) is removed in the over state (`html.event-over .final-cta .event-over-notice { margin-bottom: 0; }`), so there is no empty gap below it. The section keeps its normal padding (104px/88px desktop, 72px/64px mobile), so the notice sits centred with even space above and below.
- The live state (`?event_state=live`) and the no-JS page are unchanged: the CTA copy, countdown/Register buttons and Save to Calendar still show.
- The hero still shows "Sept 17–19, 2026" in the over state; that was not part of this request.

## Placeholder wording (Jacob to confirm)

> Generation One 2026 has wrapped. Thanks to everyone who came!
> Questions? Call Temple Baptist Church at (316) 348-0260.

The phone number is the one already in the footer; the contact line links it as `tel:+13163480260`. No other copy was written and no next-event date was added, because Jacob hasn't decided whether the site moves to the next event or shows a recap.

## Known limits / left as is

- **JavaScript off:** the state classes are set by `js/main.js`, so with JS off the page shows what it shows today: the countdown with `--` placeholders and all Register buttons, and no notice.
- The hero still says "Sept 17–19, 2026" in the over state (no new copy was written). The final CTA copy is now hidden in the over state (see the update above).
- Between the start (Sept 17, 7:00 pm) and the end, the countdown is now hidden instead of showing 0/00/00. That window is already past, so no visitor sees a difference today.
- `?event_state=live` today shows the Register buttons but no countdown, because the start has passed and the countdown would otherwise be 0/00/00.

## Checks

- QA suite on the branch after merging `origin/main` 1ae6731: JS syntax PASS, HTML validation PASS, local links PASS, Playwright smoke 7/7 PASS (including "countdown shows numbers" with the pinned pre-event clock and the after-event-state test).
- Playwright (Chromium), 390px and 1280px:
  - default today (over): countdown hidden, notice shown, 0 of 3 Register links visible, final title, final sub and Save to Calendar hidden. The final section is 310px tall at 390px and 326px at 1280px, with the notice centred.
  - `?event_state=live` today, and with the clock set to Sept 1: 3 of 3 Register links visible, final title, final sub and Save to Calendar visible, notice hidden. With the Sept 1 clock the countdown shows 16/06/59.
  - JS off: countdown, 3 Register links, final title, final sub and Save to Calendar all shown, no notice.
  - No horizontal scroll and no page errors.
- Pixel: clicking each of the 3 Register buttons in the live state still calls `fbq('track', 'Lead', {content_name: 'Gen1 Registration Click'})`.

## Update: merged origin/main 63af4e0 (Dec 23, 2026)

- Merged `origin/main` 63af4e0 into this branch with a merge commit (no rebase).
- One conflict, in `css/styles.css`: main added the footer cross-links and later polish, a11y, print and
  forced-colors blocks where this branch had its after-event block. Resolved by keeping all of main's CSS and
  putting this branch's after-event rules after it. `index.html` and `js/main.js` merged automatically.
- a11y fixes to the notice, which only shows in the after-event state:
  - the contact line was 15px; now 16px
  - the phone link's tap area was 19px tall; now 44px (`inline-flex`, `min-height: 44px`)
  - contrast was already AA: headline 15.9:1, contact line 8.3:1, phone link 8.3:1
  - no inline styles or scripts
- The placeholder wording is unchanged: "Generation One 2026 has wrapped. Thanks to everyone who came! Questions? Call Temple Baptist Church at (316) 348-0260."
- The after-event smoke test runs on this branch (the notice exists, so it is no longer skipped): 16 Playwright tests pass, 0 skipped.
- Visual baselines unchanged: the visual tests load the page with the clock fixed at Sept 1, 2026 (live state), which looks the same as main.
