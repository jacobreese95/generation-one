# fix/405-allow-header

Base: main f8f25b2 (PR #34).

- `src/worker.mjs`: when static assets returns 405 (Method Not Allowed) without an `Allow` header, the Worker
  adds `Allow: GET, HEAD`. RFC 9110 section 15.5.6 says a 405 response MUST include `Allow` listing the methods
  the resource supports. The site only serves GET and HEAD.
- Live today, POST, OPTIONS and DELETE on `/`, `/index.html`, missing pages and `/css/styles.css` return 405
  with no `Allow` header. Local `wrangler dev` already adds `Allow`, so the difference only shows in production.
- `tests/worker.test.mjs`: 7 unit tests (POST, PUT, DELETE, OPTIONS, PATCH get `Allow: GET, HEAD`; an existing
  `Allow` is kept; 200, 304 and 404 responses get no `Allow`, and the 404 cache rule still applies).
- GET/HEAD responses, redirects, 404s, status codes, CSP and other headers are unchanged. No site files changed.
