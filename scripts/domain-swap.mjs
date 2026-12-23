#!/usr/bin/env node
// Swaps the site's own canonical URLs between workers.dev and generationoneict.com.
// See docs/domain-cutover.md. Only these fields change; titles, descriptions and the
// TBC / TBA links (tbc-website / tbc-academy workers.dev) are never touched.
//
//   node scripts/domain-swap.mjs --to-domain [--dry-run]
//   node scripts/domain-swap.mjs --to-workers-dev [--dry-run]
//
// Idempotent: running the same direction twice changes nothing the second time.
// Exit 0 = ok (changed or already in the target state), 1 = usage / file error,
// 2 = a field it expects was not found (nothing is written).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WORKERS_DEV = 'https://generation-one.jacobreese95.workers.dev';
export const DOMAIN = 'https://generationoneict.com';

// [file, description, regex with one capture group = the origin to swap]
export const FIELDS = [
  ['index.html', 'canonical', /<link rel="canonical" href="(https:\/\/[^/"]+)\/">/g],
  ['index.html', 'og:url', /<meta property="og:url" content="(https:\/\/[^/"]+)\/">/g],
  ['index.html', 'twitter:url', /<meta name="twitter:url" content="(https:\/\/[^/"]+)\/">/g],
  ['index.html', 'og:image', /<meta property="og:image" content="(https:\/\/[^/"]+)\/img\//g],
  ['index.html', 'twitter:image', /<meta name="twitter:image" content="(https:\/\/[^/"]+)\/img\//g],
  ['index.html', 'JSON-LD url', /"url": "(https:\/\/generation-one\.jacobreese95\.workers\.dev|https:\/\/generationoneict\.com)\/"/g],
  ['index.html', 'JSON-LD logo', /"logo": "(https:\/\/[^/"]+)\/img\//g],
  ['robots.txt', 'Sitemap', /^Sitemap: (https:\/\/[^/"\s]+)\/sitemap\.xml$/gm],
  ['sitemap.xml', '<loc>', /<loc>(https:\/\/[^/<]+)\//g],
];
// Fields that may be absent (twitter:url does not exist on the site today).
const OPTIONAL = new Set(['twitter:url']);

export function swapText(file, text, target) {
  const changes = [];
  const missing = [];
  let out = text;
  for (const [f, name, re] of FIELDS) {
    if (f !== file) continue;
    let found = 0;
    out = out.replace(re, (match, origin) => {
      found++;
      if (origin !== WORKERS_DEV && origin !== DOMAIN) return match;
      if (origin === target) return match;
      changes.push(name);
      return match.replace(origin, target);
    });
    if (found === 0 && !OPTIONAL.has(name)) missing.push(name);
  }
  return { out, changes, missing };
}

function main(argv) {
  const toDomain = argv.includes('--to-domain');
  const toWorkers = argv.includes('--to-workers-dev');
  const dryRun = argv.includes('--dry-run');
  const unknown = argv.filter((a) => !['--to-domain', '--to-workers-dev', '--dry-run'].includes(a));
  if (toDomain === toWorkers || unknown.length) {
    console.error('Usage: node scripts/domain-swap.mjs (--to-domain | --to-workers-dev) [--dry-run]');
    return 1;
  }
  const target = toDomain ? DOMAIN : WORKERS_DEV;
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const files = [...new Set(FIELDS.map((x) => x[0]))];
  const results = [];
  let bad = false;
  for (const file of files) {
    const p = path.join(root, file);
    if (!fs.existsSync(p)) { console.error('missing file: ' + file); return 1; }
    const text = fs.readFileSync(p, 'utf8');
    const r = swapText(file, text, target);
    if (r.missing.length) { bad = true; console.error(file + ': expected field(s) not found: ' + r.missing.join(', ')); }
    results.push({ file, p, text, ...r });
  }
  if (bad) { console.error('Nothing written.'); return 2; }
  for (const r of results) {
    const n = r.changes.length;
    console.log((dryRun ? '[dry-run] ' : '') + r.file + ': ' + (n ? n + ' field(s) -> ' + target + ' (' + r.changes.join(', ') + ')' : 'already on ' + target));
    if (!dryRun && r.out !== r.text) fs.writeFileSync(r.p, r.out);
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
