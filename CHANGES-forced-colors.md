# fix/forced-colors

Base: main 98e1ca6 (PR #29, accessibility parity).

Adds one `@media (forced-colors: active)` block at the end of css/styles.css, for Windows High Contrast and other forced-colors modes.

Before, in forced-colors mode:
- The header logo and the ministry bar logos disappeared. They are white because of `filter: brightness(0) invert(1)`, and filters still apply when the background becomes the forced canvas colour. On a light high-contrast theme they were white on white.
- The mobile menu icon disappeared, because its bars are drawn with a white background.
- The Register buttons lost their gradient fill and had no border, so they looked like plain text.

After:
- Logos are drawn as a dark silhouette on light high-contrast themes and a light silhouette on dark ones (`prefers-color-scheme: dark`).
- The menu bars use `CanvasText`.
- Buttons get a `ButtonText` border with `ButtonFace` background and `ButtonText` text.
- Cards, countdown tiles, the video frame, the header, the open menu panel and the ministry bar get visible system-colour borders.

Only css/styles.css changed. Normal colours, the navy and cyan brand, HTML, CSP and headers are unchanged.
