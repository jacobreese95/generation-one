import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { swapText, WORKERS_DEV, DOMAIN } from '../scripts/domain-swap.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const FILES = ['index.html', 'robots.txt', 'sitemap.xml'];

function diffLines(a, b) {
  const A = a.split('\n'), B = b.split('\n');
  assert.equal(A.length, B.length, 'line count changed');
  const out = [];
  A.forEach((line, i) => { if (line !== B[i]) out.push([line, B[i]]); });
  return out;
}

describe('domain-swap: exactly the expected URLs change', () => {
  it('to-domain changes the 8 expected lines and nothing else', () => {
    const expected = {
      'index.html': [
        ['  <link rel="canonical" href="' + WORKERS_DEV + '/">', '  <link rel="canonical" href="' + DOMAIN + '/">'],
        ['    "url": "' + WORKERS_DEV + '/",', '    "url": "' + DOMAIN + '/",'],
        ['    "logo": "' + WORKERS_DEV + '/img/logo/gen-one-logo-320.png",', '    "logo": "' + DOMAIN + '/img/logo/gen-one-logo-320.png",'],
        ['  <meta property="og:url" content="' + WORKERS_DEV + '/">', '  <meta property="og:url" content="' + DOMAIN + '/">'],
        ['  <meta property="og:image" content="' + WORKERS_DEV + '/img/og-image.png">', '  <meta property="og:image" content="' + DOMAIN + '/img/og-image.png">'],
        ['  <meta name="twitter:image" content="' + WORKERS_DEV + '/img/og-image.png">', '  <meta name="twitter:image" content="' + DOMAIN + '/img/og-image.png">'],
      ],
      'robots.txt': [['Sitemap: ' + WORKERS_DEV + '/sitemap.xml', 'Sitemap: ' + DOMAIN + '/sitemap.xml']],
      'sitemap.xml': [['  <url><loc>' + WORKERS_DEV + '/</loc></url>', '  <url><loc>' + DOMAIN + '/</loc></url>']],
    };
    for (const f of FILES) {
      const before = read(f);
      // main is on workers.dev today; if a later commit swapped, swap back first for this test.
      const base = swapText(f, before, WORKERS_DEV).out;
      const { out, missing } = swapText(f, base, DOMAIN);
      assert.deepEqual(missing, [], f + ' missing fields');
      assert.deepEqual(diffLines(base, out), expected[f], f);
    }
  });

  it('leaves the TBC and TBA workers.dev links, title, description and .ics UID alone', () => {
    for (const f of [...FILES, '404.html', 'js/ministry-bar.js', 'generation-one-2026.ics']) {
      const before = read(f);
      const after = swapText(f, before, DOMAIN).out;
      const keep = (s) => s.split('\n').filter((l) => /tbc-website|tbc-academy|<title>|name="description"|og:title|og:description|twitter:title|twitter:description|^UID:|until the domain moves/.test(l));
      assert.deepEqual(keep(after), keep(before), f);
    }
  });

  it('is idempotent in both directions and round-trips byte for byte', () => {
    for (const f of FILES) {
      const orig = read(f);
      const dom = swapText(f, orig, DOMAIN).out;
      assert.equal(swapText(f, dom, DOMAIN).out, dom);
      const back = swapText(f, dom, WORKERS_DEV).out;
      assert.equal(swapText(f, back, WORKERS_DEV).out, back);
      assert.equal(back, swapText(f, orig, WORKERS_DEV).out);
    }
  });

  it('rewrites twitter:url if it is ever added', () => {
    const html = '<meta name="twitter:url" content="' + WORKERS_DEV + '/">';
    assert.equal(swapText('index.html', html, DOMAIN).out, '<meta name="twitter:url" content="' + DOMAIN + '/">');
  });

  it('reports a missing expected field', () => {
    const r = swapText('robots.txt', 'User-agent: *\nAllow: /\n', DOMAIN);
    assert.deepEqual(r.missing, ['Sitemap']);
  });
});

describe('domain-swap CLI', () => {
  const run = (...args) => spawnSync(process.execPath, ['scripts/domain-swap.mjs', ...args], { cwd: root, encoding: 'utf8' });
  it('rejects missing or conflicting directions', () => {
    assert.equal(run().status, 1);
    assert.equal(run('--to-domain', '--to-workers-dev').status, 1);
    assert.equal(run('--bogus').status, 1);
  });
  it('--dry-run writes nothing, and the current direction is a no-op', () => {
    const before = FILES.map(read);
    const d = run('--to-domain', '--dry-run');
    assert.equal(d.status, 0, d.stderr);
    assert.match(d.stdout, /\[dry-run\]/);
    assert.deepEqual(FILES.map(read), before);
    const same = run('--to-workers-dev');
    assert.equal(same.status, 0, same.stderr);
    assert.deepEqual(FILES.map(read), before);
  });
});
