# fix/bar-polish

Ministry bar polish from Design's live check. Based on main 0bedbe3.

- `.ministry-bar a`: added `line-height: 1.2` to match the main TBC site (was the inherited normal, about 1.6).
- The bar gap of 1.5rem 1rem (24px 16px) moved out of the max-width 860px rule into a new max-width 760px rule, to match Main and App. From 761px to 860px the bar now keeps the 2.5rem (40px) gap.
- Unchanged: Inter font, colours, logo boxes, padding, and the other 860px bar rules (14px labels, 180x60 boxes).
