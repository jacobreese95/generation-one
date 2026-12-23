# fix/social-meta

Link previews and icons for Generation One. Based on main b0cdc29.

- Canonical, og:url and og:image now point to https://generation-one.jacobreese95.workers.dev/ instead of https://generationoneict.com/ (the old domain still serves the old Worker).
- Added og:site_name, og:locale, og:image:type, twitter:title, twitter:description, twitter:image, twitter:image:alt.
- Meta description no longer mentions September 17-19, 2026. It now uses the evergreen og:description already in the page.
- img/og-image.png rebuilt (1200x630, about 142 KB): existing logo, tagline "A Generation Called to Rise.", and "Young Adult Ministry · Temple Baptist Church · Wichita, KS" on navy. No dates or registration text.
- favicon.ico now holds 16/32/48 px of the Gen One icon mark (was 16x16 only). Added img/icons/apple-touch-icon.png (180), icon-192.png, icon-512.png, icon-maskable-512.png, site.webmanifest, and <meta name="theme-color" content="#0D1B40">.
- _headers: max-age=3600 for /favicon.ico and /site.webmanifest (icons under /img/ already covered by /img/*).
- scripts/make-social-assets.py regenerates the image and icons (scripts/ is not deployed).
