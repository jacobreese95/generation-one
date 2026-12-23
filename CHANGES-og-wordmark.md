# fix/og-wordmark

Share image only. Based on main 304ab08.

- img/og-image.png: the "GENERATION ONE" wordmark is now white instead of dark blue (about #003288). Before, it was about 1.4:1 against the navy background; white is about 16:1. The hexagon "1" icon keeps its brand colours. Size stays 1200x630; file is 135,603 B.
- scripts/make-social-assets.py paints the wordmark white (from x=282 in the source logo, between the icon and the wordmark) before rendering, so the image is reproducible.
- Unchanged: site logos, page, text, icons, favicon, _headers.
