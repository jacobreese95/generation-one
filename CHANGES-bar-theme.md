# fix/bar-theme

Gen One themed ministry bar (Jacob, Dec 22, 2026). Based on main cfd0b9b. Overrides the shared #7a8fac bar colour for Gen One only.

- Bar background #7a8fac -> navy #0D1B40 (--ink-navy).
- 2px cyan #1EC4E8 top rule on the bar, because the bar sits directly below the deep navy #070E28 footer and the two navies are only 1.13:1 apart.
- Labels navy #0D1B40 -> white #fff (16.83:1 on the bar).
- Hover underline colour cyan #1EC4E8 (8.11:1); offset 3px and thickness 2px unchanged.
- Focus ring white -> cyan #1EC4E8 (8.11:1); 2px width, 2px offset, 4px radius unchanged.
- Logo boxes stay transparent, so they show the navy bar; white silhouettes are 16.83:1.
- Unchanged: label size, weight, case, letter-spacing, line-height, gaps, padding, box sizes, 860/760 breakpoints, fonts.
