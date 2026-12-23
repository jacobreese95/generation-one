# fix/security-headers (Security finding D-3)

Base: main 304ab08 (after PR #21 social-meta).

- `_headers`: new site-wide `/*` block with security headers modelled on TBC-Academy's `_headers`
  (CSP, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options DENY, HSTS max-age=31536000).
  The existing cache rules (/css/*, /js/*, /img/*, /fonts/*, /favicon.ico, /site.webmanifest) are unchanged.
- `index.html`: the inline `js` flag script and the inline Meta Pixel bootstrap moved to
  `js/js-flag.js` and `js/meta-pixel.js`; the three inline `onclick` Lead handlers removed
  (now a click listener in `js/meta-pixel.js`); the noscript Pixel image's inline style replaced by
  class `pixel-noscript` plus `alt=""`.
- `css/styles.css`: `.pixel-noscript { display: none; }`.
- No visual change.
