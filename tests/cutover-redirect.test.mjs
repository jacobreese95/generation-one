import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker, { canonicalHost } from '../src/worker.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WD = 'generation-one.jacobreese95.workers.dev';
const ON = { CANONICAL_HOST: 'generationoneict.com' };
const SECURITY = ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'x-frame-options', 'strict-transport-security'];

function assets() {
  const calls = [];
  return { calls, ASSETS: { async fetch(req) { calls.push(req.url); return new Response('page', { status: 200, headers: { 'X-From-Assets': '1' } }); } } };
}
const get = (url, env, method = 'GET') => {
  const a = assets();
  return worker.fetch(new Request(url, { method }), { ...a, ...env }).then((res) => ({ res, calls: a.calls }));
};

describe('cutover redirects: off by default', () => {
  for (const env of [undefined, {}, { CANONICAL_HOST: '' }, { CANONICAL_HOST: '  ' }, { CANONICAL_HOST: WD }, { CANONICAL_HOST: 'https://generationoneict.com' }, { CANONICAL_HOST: 'www.generationoneict.com' }]) {
    it('serves workers.dev and www unchanged with env ' + JSON.stringify(env), async () => {
      for (const url of ['https://' + WD + '/', 'https://' + WD + '/css/styles.css?v=1', 'https://www.generationoneict.com/about?x=1']) {
        const { res, calls } = await get(url, env);
        assert.equal(res.status, 200, url);
        assert.deepEqual(calls, [url]);
      }
    });
  }
  it('canonicalHost is null unless CANONICAL_HOST is a bare apex domain', () => {
    assert.equal(canonicalHost(ON), 'generationoneict.com');
    assert.equal(canonicalHost({ CANONICAL_HOST: 'GenerationOneICT.com' }), 'generationoneict.com');
    for (const v of [undefined, '', 'https://generationoneict.com', 'generationoneict.com/', 'generationoneict.com:443', WD, 'www.generationoneict.com', 'localhost']) {
      assert.equal(canonicalHost({ CANONICAL_HOST: v }), null, String(v));
    }
  });
  it('wrangler.jsonc does not set CANONICAL_HOST and has no active routes', () => {
    const cfg = fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8');
    assert.doesNotMatch(cfg, /CANONICAL_HOST/);
    assert.doesNotMatch(cfg, /^\s*"routes"/m);
    assert.match(cfg, /"workers_dev":\s*true/);
  });
});

describe('cutover redirects: on', () => {
  it('301s workers.dev to the domain, keeping path and query, with the security headers', async () => {
    for (const [url, loc] of [
      ['https://' + WD + '/', 'https://generationoneict.com/'],
      ['https://' + WD + '/about?a=1&b=two', 'https://generationoneict.com/about?a=1&b=two'],
      ['https://' + WD + '/no-such-page', 'https://generationoneict.com/no-such-page'],
      ['http://' + WD + '/x?y=2', 'https://generationoneict.com/x?y=2'],
      ['https://' + WD + '/index.html?a=1', 'https://generationoneict.com/?a=1'],
    ]) {
      for (const method of ['GET', 'HEAD']) {
        const { res, calls } = await get(url, ON, method);
        assert.equal(res.status, 301, method + ' ' + url);
        assert.equal(res.headers.get('location'), loc);
        assert.deepEqual(calls, []);
        for (const h of SECURITY) assert.ok(res.headers.get(h), h + ' missing');
      }
    }
  });

  it('leaves /robots.txt and /sitemap.xml on workers.dev', async () => {
    for (const p of ['/robots.txt', '/sitemap.xml']) {
      const { res, calls } = await get('https://' + WD + p, ON);
      assert.equal(res.status, 200, p);
      assert.deepEqual(calls, ['https://' + WD + p]);
    }
  });

  it('does not redirect POST or other methods', async () => {
    const { res } = await get('https://' + WD + '/', ON, 'POST');
    assert.notEqual(res.status, 301);
  });

  it('never loops: the domain itself is served, not redirected', async () => {
    for (const url of ['https://generationoneict.com/', 'https://generationoneict.com/about?x=1', 'https://generationoneict.com/robots.txt']) {
      const { res, calls } = await get(url, ON);
      assert.equal(res.status, 200, url);
      assert.deepEqual(calls, [url]);
    }
  });

  it('www goes to the apex with path and query (apex is canonical)', async () => {
    const { res } = await get('https://www.generationoneict.com/events?ref=fb', ON);
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generationoneict.com/events?ref=fb');
    for (const h of SECURITY) assert.ok(res.headers.get(h), h);
    const http = await get('http://www.generationoneict.com/events?ref=fb', ON);
    assert.equal(http.res.status, 301);
    assert.equal(http.res.headers.get('location'), 'https://generationoneict.com/events?ref=fb');
  });

  it('plain http on the domain still goes to https on the same host first', async () => {
    const { res } = await get('http://generationoneict.com/a?b=1', ON);
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generationoneict.com/a?b=1');
  });

  it('existing workers.dev behaviour is unchanged when off: /index.html 301 and http 301', async () => {
    const a = await get('https://' + WD + '/index.html?a=1', {});
    assert.equal(a.res.status, 301);
    assert.equal(a.res.headers.get('location'), 'https://' + WD + '/?a=1');
    const b = await get('http://' + WD + '/?a=1', {});
    assert.equal(b.res.status, 301);
    assert.equal(b.res.headers.get('location'), 'https://' + WD + '/?a=1');
  });
});
