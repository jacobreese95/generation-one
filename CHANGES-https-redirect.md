# fix/https-redirect

Base: main 480be3a (after PR #24 fix/image-formats).

- `src/worker.mjs`: tiny edge Worker entry that returns a `301` redirect from plain `http://` to the same `https://` URL (preserving path and query string), and forwards HTTPS requests to `env.ASSETS.fetch(request)`.
  - Checks `request.url` protocol, `CF-Visitor` JSON scheme, and `X-Forwarded-Proto` (with `CF-Visitor` taking precedence over `X-Forwarded-Proto` on HTTPS requests to prevent header-spoofed redirect loops).
  - Allows plain HTTP on loopback hosts (`localhost`, `127.0.0.1`, `[::1]`) during local dev unless HTTP is explicitly simulated via `CF-Visitor` or `X-Forwarded-Proto`.
- `wrangler.jsonc`: added `"main": "src/worker.mjs"`, `"binding": "ASSETS"`, and `"run_worker_first": true`.
- `.assetsignore`: added `src/` so `/src/worker.mjs` is never served as a public static asset (returns 404).
- `tests/worker.test.mjs`, `package.json`, `scripts/run-tests.mjs`: added 9 Node unit tests (`node --test`) wired into `npm test`.
- `_headers`: unchanged; verified byte-for-byte parity on `/`, CSS, JS, fonts, images, manifest, and 404 responses via `env.ASSETS.fetch(request)`.
