# fix/print-robots

Base: main 8f52971 (PR #26, branded 404).

## Print stylesheet (css/styles.css, inside @media print only)

Browsers drop background colours when printing unless "Background graphics" is turned on.
The dark sections (hero, stories, final CTA, footer, ministry bar) then printed as near-white
text on white paper, and the gradient headline "Called to Rise." disappeared.

The print rules switch to dark ink on white:
- backgrounds off on the dark sections
- light text recoloured to navy #0D1B40 or ink #1A2B45
- gradient text printed as solid navy
- header logo shown in its own colours
- ministry bar logos printed as black silhouettes (the Church wordmark and Academy eagle files are white artwork)
- decorative glows, grain, wave divider, skip link and menu toggle hidden
- scroll-reveal sections forced visible
- cards and rows kept from splitting across pages

Screen rendering is unchanged.

## robots.txt and sitemap.xml

- robots.txt: `User-agent: *`, `Allow: /`, and `Sitemap: https://generation-one.jacobreese95.workers.dev/sitemap.xml`.
- sitemap.xml: one URL, the canonical home page `https://generation-one.jacobreese95.workers.dev/`.
- Same pattern as the main TBC site.
- Note: live, /robots.txt currently returns Cloudflare's managed robots.txt (content-signals comments only). Once this deploys, the repo file replaces it.

## 404 cache headers (src/worker.mjs)

Missing paths under /img/, /css/, /js/ and /fonts/ matched those folders' _headers rules,
so their 404 responses carried `Cache-Control: public, max-age=3600`.
The worker now serves every 404 with `public, max-age=0, must-revalidate`, the same as other 404s.
200 and 304 responses are returned unchanged. Covered by 5 unit tests.
