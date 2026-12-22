# fix/bar-parity

Shared navy bar-label style for the ministry bar (approved by Jacob, specified by Design). Based on main e507958.

- `.ministry-bar a` label size: 1.05rem -> 15.2px (desktop); .9rem -> 14px at 860px and below.
- New `.ministry-bar a:hover` rule: underlines the label (offset 3px, thickness 2px). The anchor wraps the logo box and the label; the underline is drawn only under the label text.
- `.ministry-bar a:focus-visible`: outline stays 2px solid #fff; outline-offset 4px -> 2px; border-radius 6px -> 4px.
- Unchanged: label colour navy #0D1B40, bar background #7a8fac, boxes 240x80 desktop / 180x60 mobile, 860px breakpoint.
