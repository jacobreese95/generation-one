# CHANGES: accessibility parity with TBC-APP PR #71 (branch fix/a11y-parity)

All changes are in `css/styles.css`, in a block appended at the end. No HTML changed,
so `<head>`, the title, the meta description and the JSON-LD block are untouched.
No inline styles; the CSP is unchanged.

- Text size: every visible text element is now at least 16px at every width. Raised:
  nav links (desktop), nav Register button, hero eyebrow, buttons, section labels,
  stories sub-line, testimonial names, schedule day/date/title/detail, "fan favorite"
  tag, logistics small labels, countdown labels, footer address, footer sites label
  and links, and the ministry bar labels (15.2px, 14px at <=860px).
- Tap targets: desktop nav Register button now at least 44px tall; header logo link
  at least 44px tall on every page (the 404 page logo was 33px / 26px on mobile).
- Contrast: countdown labels .5 -> .62 white; "In Their Words" label cyan #1EC4E8 ->
  #60D8F2; stories sub-line .62 -> .72 white; gradient text end #2B6FD4 -> #1E8FE0.
- Brand navy #0D1B40 and cyan #1EC4E8 unchanged.
