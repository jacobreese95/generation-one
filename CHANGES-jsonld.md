# feat/jsonld

Base: main da6d91e (PR #27, print stylesheet, robots.txt and sitemap.xml).

Adds one schema.org JSON-LD block to the `<head>` of index.html, typed Organization:
- name Generation One
- url and logo on workers.dev
- description, the same sentence as site.webmanifest
- telephone +1-316-348-0260, the same format the main TBC site and the Academy use
- PostalAddress from the footer
- parentOrganization Temple Baptist Church, typed Organization as on the Academy site
  (schema.org `Church` is a subclass of Place, not Organization, so it does not fit `parentOrganization`)

No Event: the Sept 17-19, 2026 event is past.
No visible change. Title and meta description unchanged.
The block is `<script type="application/ld+json">`, a data block that browsers do not execute, so CSP script-src 'self' does not apply to it. Checked: 0 CSP violations.
