# fix/redirect-security-headers

Base: main e2d29f8 (PR #32).

- `.gitignore`: ignores `.wrangler/` (local wrangler dev state), as requested after PR #32.
- `src/worker.mjs`: the 301 responses the Worker builds itself (plain HTTP to HTTPS, and `/index.html` or
  `/index` to `/`) now carry the six security headers from the `/*` rule in `_headers`, with the same values:
  Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Frame-Options and
  Strict-Transport-Security. `_headers` is applied by static assets, so responses built by the Worker never
  received them. Status codes and Location targets are unchanged.
- `tests/worker.test.mjs`: 6 unit tests, including one that reads `_headers` and fails if the values drift apart,
  and one that checks asset responses come back exactly as static assets returned them.
- Asset responses are untouched. The CSP policy text is unchanged; it is only copied onto the redirects.
