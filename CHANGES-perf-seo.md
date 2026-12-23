# perf/seo-redirects

Base: main 311d2bd (PR #31, visual regression baseline).

Performance and SEO pass. Lighthouse (mobile median 99 live, 98 local main; desktop 100) left no material
performance work, so this branch fixes the concrete SEO gaps found:

- `src/worker.mjs`: `/index.html` and `/index` (GET/HEAD) now redirect to `/` with **301 Moved Permanently**
  instead of the static-assets default **307 Temporary Redirect**. The query string is kept. Plain HTTP still
  gets the existing 301 to HTTPS first.
- `index.html`: the ministry bar's "Generation One" link pointed at `index.html`, which redirected. It now
  points at `./`, the canonical home URL, so the link no longer goes through a redirect. No visual change.
- `tests/worker.test.mjs`: 7 unit tests for the 301 behaviour.

Title, meta description, CSP, headers and cache rules are unchanged.
