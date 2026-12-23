# Moving generationoneict.com to the generation-one Worker

This is the step-by-step for pointing **generationoneict.com** at the `generation-one` Worker.
Nothing in this branch changes the live site. The domain config is only an example file, the
URL swap is a script that has not been run, and the redirect is off until a variable is set.

Dashboard wording comes from Cloudflare's docs, not from the dashboard itself. Any label that
could not be checked is marked **(label may differ)**.

## What is there today (checked 23 Dec 2026, read-only)

| Check | Result |
| --- | --- |
| https://generationoneict.com/ | 200, old build, title "Generation One 2026 \| Temple Baptist Church" |
| http://generationoneict.com/ | 200 over plain HTTP. The old site does **not** redirect HTTP to HTTPS |
| www.generationoneict.com | No DNS record (NXDOMAIN), and the connection fails |
| DNS zone | In Cloudflare (dakota / naya .ns.cloudflare.com). Apex: one proxied AAAA record `100::`, which is the placeholder for a Workers custom domain |
| HEAD https://generationoneict.com/.git/HEAD | 200, application/octet-stream. **/.git is exposed** by the old site (nothing else was fetched) |
| Worker serving the domain | Reported to be the old Worker `summer-sun-99db` (build 2ce1242). Not confirmed in the dashboard, because that needs a signed-in read |

## Choices made in this branch

- **Custom domains, not routes.** The apex is already attached as a Workers custom domain
  (the `100::` record). A custom domain makes the Worker the origin for the whole hostname and
  Cloudflare manages its DNS record and certificate. A route would need a proxied DNS record to
  exist first. The example config is in `docs/wrangler-routes.example.jsonc`. It is not read by
  wrangler and is not deployed.
- **Apex is canonical** (`https://generationoneict.com/`), which matches the old site's canonical.
  If `www` is added as a custom domain, `www` 301s to the apex once the redirect is on.
  **Jacob to confirm apex vs www.**
- **The redirect is off by default.** It only runs when the plain-text variable
  `CANONICAL_HOST` is set to `generationoneict.com`. Then:
  - `generation-one.jacobreese95.workers.dev/*` 301s to `https://generationoneict.com/*`, keeping the path and query. `/index.html` and `/index` go straight to `/`.
  - `www.generationoneict.com/*` 301s to the apex, keeping the path and query.
  - `/robots.txt` and `/sitemap.xml` are still served on workers.dev, so crawlers can read them there.
  - Requests to the domain itself are never redirected to another host, so there is no loop.
  - A value that is empty, has a scheme, is a workers.dev host, or starts with `www.` counts as off.
- **The URL swap** is `scripts/domain-swap.mjs`. It rewrites only the canonical, og:url, og:image,
  twitter:image, JSON-LD `url` and `logo`, the robots.txt `Sitemap:` line and the sitemap.xml `<loc>`.
  There is no twitter:url tag today. If one is added, the script rewrites it too. Titles, descriptions,
  the TBC and TBA links and the .ics UID stay as they are. The script is idempotent and has `--dry-run`.

## 1. Preconditions

1. `main` includes this branch and CI is green.
2. You can sign in to the Cloudflare account that holds the `generationoneict.com` zone and both Workers.
3. Note the current workers.dev deployment version (Workers & Pages > generation-one > Deployments **(label may differ)**) so you can roll back.
4. Decide apex vs www (this plan assumes apex).
5. Pick a quiet time. DNS and certificates usually settle within minutes, but allow for that.

## 2. Remove the domain from the old Worker

1. Cloudflare dashboard > **Compute (Workers)** > **Workers & Pages** **(label may differ)**.
2. Open **summer-sun-99db** > **Settings** > **Domains & Routes** **(label may differ)**.
3. Find `generationoneict.com`. Open its menu (**...**) and choose **Remove** **(label may differ)**. Confirm.
4. Check: `curl -sI https://generationoneict.com/` now fails or returns a Cloudflare error. That is expected until step 3.

## 3. Add the custom domain(s) to generation-one

1. **Workers & Pages** > **generation-one** > **Settings** > **Domains & Routes** > **Add** > **Custom domain** **(label may differ)**.
2. Enter `generationoneict.com` and confirm. Cloudflare recreates the proxied DNS record and certificate.
3. Optional, recommended so www visitors are not lost: **Add** > **Custom domain** > `www.generationoneict.com`.
   Once the redirect is on (step 4), www 301s to the apex.
4. Wait until the domain shows as **Active** **(label may differ)**, then run the checks in step 6.
   At this point the domain serves the new site, but its canonical URLs still say workers.dev until step 5.

## 4. Turn on the workers.dev redirect

1. **generation-one** > **Settings** > **Variables and Secrets** **(label may differ)** > **Add**.
2. Type **Text** (not Secret), name `CANONICAL_HOST`, value `generationoneict.com`. Save and deploy **(label may differ)**.
3. Check: `curl -sI https://generation-one.jacobreese95.workers.dev/` returns `301` with `location: https://generationoneict.com/`.

## 5. Swap the canonical URLs

On a new branch from `main`:

```sh
git switch -c chore/domain-swap
node scripts/domain-swap.mjs --to-domain --dry-run   # lists the 8 fields it would change
node scripts/domain-swap.mjs --to-domain
git diff                                            # only those 8 lines should change
npm test
git commit -am "Point canonical, og:url, JSON-LD, robots and sitemap at generationoneict.com"
git push -u origin chore/domain-swap
```

Open a pull request, wait for CI, merge, and let the deploy finish.

## 6. Verify

```sh
curl -sI https://generationoneict.com/                     # 200
curl -sI http://generationoneict.com/                      # 301 -> https://generationoneict.com/
curl -sI https://www.generationoneict.com/x?y=1            # 301 -> https://generationoneict.com/x?y=1 (if www was added)
curl -sI https://generation-one.jacobreese95.workers.dev/a?b=1   # 301 -> https://generationoneict.com/a?b=1
curl -sI https://generation-one.jacobreese95.workers.dev/robots.txt   # 200
curl -s  https://generationoneict.com/ | grep -E 'rel="canonical"|og:url'   # https://generationoneict.com/
curl -s  https://generationoneict.com/robots.txt           # Sitemap: https://generationoneict.com/sitemap.xml
curl -s  https://generationoneict.com/sitemap.xml          # <loc>https://generationoneict.com/</loc>
curl -sI https://generationoneict.com/no-such-page         # 404
curl -sI -X POST https://generationoneict.com/             # 405, Allow: GET, HEAD
curl -sI https://generationoneict.com/.git/HEAD            # 404 (no longer exposed)
```

Every response should still carry the security headers (CSP, X-Content-Type-Options,
Referrer-Policy, Permissions-Policy, X-Frame-Options, Strict-Transport-Security).

## 7. Link previews and search

- **Facebook / Meta:** open the Sharing Debugger (https://developers.facebook.com/tools/debug/),
  enter `https://generationoneict.com/` and click **Scrape Again** so Meta picks up the new og:url and og:image.
  If the Meta Pixel is set up for the domain, check in Meta Events Manager that generationoneict.com is an allowed domain.
- **Google Search Console:** add a Domain property for `generationoneict.com` if there isn't one.
  Submit `https://generationoneict.com/sitemap.xml`. Use URL Inspection on the home page and
  **Request indexing**. Old workers.dev URLs will drop out as Google follows the 301s.
  Leave the workers.dev redirect in place for months.

## 8. Rollback

1. Remove `CANONICAL_HOST` from generation-one (or clear its value). workers.dev serves normally again.
2. If the URL swap was merged, run `node scripts/domain-swap.mjs --to-workers-dev` on a branch, test, and merge.
3. Remove the custom domain(s) from generation-one (Settings > Domains & Routes > Remove).
4. To put the old site back, re-add `generationoneict.com` as a custom domain on summer-sun-99db.
   Only do this before step 9, and remember that the old site exposes /.git.

## 9. Afterwards: delete the old Worker

Once the domain has served the new site correctly for a few days, delete `summer-sun-99db`
(Workers & Pages > summer-sun-99db > Settings > Delete **(label may differ)**). It exposes `/.git`,
so it should not stay deployed, even with no domain attached, because its workers.dev URL may still serve it.
Check first that nothing else (routes, cron triggers, other domains) uses it.
