import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import worker, { isPlainHttp } from '../src/worker.mjs';

function makeAssets(status = 200, body = 'ok') {
  const calls = [];
  return {
    calls,
    ASSETS: {
      async fetch(req) {
        calls.push(req.url);
        return new Response(body, { status, headers: { 'X-From-Assets': '1' } });
      },
    },
  };
}

describe('HTTP -> HTTPS 301 redirect Worker', () => {
  it('redirects plain http:// root to https:// with 301', async () => {
    const { ASSETS, calls } = makeAssets();
    const res = await worker.fetch(new Request('http://generation-one.jacobreese95.workers.dev/'), { ASSETS });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generation-one.jacobreese95.workers.dev/');
    assert.equal(calls.length, 0);
  });

  it('preserves path and query string on http:// asset redirect', async () => {
    const { ASSETS, calls } = makeAssets();
    const res = await worker.fetch(
      new Request('http://generation-one.jacobreese95.workers.dev/css/styles.css?v=2&ref=test'),
      { ASSETS },
    );
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generation-one.jacobreese95.workers.dev/css/styles.css?v=2&ref=test');
    assert.equal(calls.length, 0);
  });

  it('redirects HEAD requests over plain http:// with 301', async () => {
    const { ASSETS } = makeAssets();
    const res = await worker.fetch(
      new Request('http://generation-one.jacobreese95.workers.dev/', { method: 'HEAD' }),
      { ASSETS },
    );
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generation-one.jacobreese95.workers.dev/');
  });

  it('passes https:// requests straight through to env.ASSETS.fetch', async () => {
    const { ASSETS, calls } = makeAssets(200, 'hello');
    const res = await worker.fetch(new Request('https://generation-one.jacobreese95.workers.dev/'), { ASSETS });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('X-From-Assets'), '1');
    assert.equal(await res.text(), 'hello');
    assert.deepEqual(calls, ['https://generation-one.jacobreese95.workers.dev/']);
  });

  it('honors CF-Visitor {"scheme":"http"} even if request.url is https:', async () => {
    const { ASSETS } = makeAssets();
    const req = new Request('https://generation-one.jacobreese95.workers.dev/index.html?x=1', {
      headers: { 'CF-Visitor': '{"scheme":"http"}' },
    });
    const res = await worker.fetch(req, { ASSETS });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generation-one.jacobreese95.workers.dev/index.html?x=1');
  });

  it('does not loop when CF-Visitor is https and X-Forwarded-Proto is spoofed as http', async () => {
    const { ASSETS, calls } = makeAssets();
    const req = new Request('https://generation-one.jacobreese95.workers.dev/', {
      headers: { 'CF-Visitor': '{"scheme":"https"}', 'X-Forwarded-Proto': 'http' },
    });
    assert.equal(isPlainHttp(req), false);
    const res = await worker.fetch(req, { ASSETS });
    assert.equal(res.status, 200);
    assert.equal(calls.length, 1);
  });

  it('redirects when CF-Visitor is absent and X-Forwarded-Proto is http', async () => {
    const { ASSETS } = makeAssets();
    const req = new Request('https://generation-one.jacobreese95.workers.dev/js/main.js', {
      headers: { 'X-Forwarded-Proto': 'http' },
    });
    const res = await worker.fetch(req, { ASSETS });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generation-one.jacobreese95.workers.dev/js/main.js');
  });

  it('ignores malformed CF-Visitor header safely', async () => {
    const { ASSETS } = makeAssets();
    const req = new Request('https://generation-one.jacobreese95.workers.dev/', {
      headers: { 'CF-Visitor': 'not-json' },
    });
    const res = await worker.fetch(req, { ASSETS });
    assert.equal(res.status, 200);
  });

  it('allows plain http:// on loopback during local dev unless headers simulate HTTP', async () => {
    const { ASSETS } = makeAssets();
    const localReq = new Request('http://127.0.0.1:8787/');
    assert.equal(isPlainHttp(localReq), false);
    const localRes = await worker.fetch(localReq, { ASSETS });
    assert.equal(localRes.status, 200);

    const simReq = new Request('http://127.0.0.1:8787/?a=1', { headers: { 'X-Forwarded-Proto': 'http' } });
    assert.equal(isPlainHttp(simReq), true);
    const simRes = await worker.fetch(simReq, { ASSETS });
    assert.equal(simRes.status, 301);
    assert.equal(simRes.headers.get('location'), 'https://127.0.0.1:8787/?a=1');
  });
});

describe('404 responses are not cached for an hour', () => {
  function assetsWith(status, cacheControl, body = 'body') {
    return {
      ASSETS: {
        async fetch() {
          return new Response(body, {
            status,
            headers: {
              'Cache-Control': cacheControl,
              'Content-Type': 'text/html; charset=utf-8',
              'X-Frame-Options': 'DENY',
            },
          });
        },
      },
    };
  }

  it('replaces max-age=3600 on a 404 under /img/ with max-age=0, must-revalidate', async () => {
    const res = await worker.fetch(
      new Request('https://generation-one.jacobreese95.workers.dev/img/nope.png'),
      assetsWith(404, 'public, max-age=3600', '<title>Page not found | Generation One</title>'),
    );
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
    assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(await res.text(), '<title>Page not found | Generation One</title>');
  });

  it('keeps max-age=0, must-revalidate on a 404 outside the asset folders', async () => {
    const res = await worker.fetch(
      new Request('https://generation-one.jacobreese95.workers.dev/no-such-page'),
      assetsWith(404, 'public, max-age=0, must-revalidate'),
    );
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  });

  it('leaves Cache-Control on 200 asset responses unchanged', async () => {
    const res = await worker.fetch(
      new Request('https://generation-one.jacobreese95.workers.dev/img/logo/gen-one-logo-160.png'),
      assetsWith(200, 'public, max-age=3600'),
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'public, max-age=3600');
  });

  it('leaves 200 and 304 HTML responses unchanged', async () => {
    const ok = await worker.fetch(new Request('https://generation-one.jacobreese95.workers.dev/'), assetsWith(200, 'public, max-age=0, must-revalidate'));
    assert.equal(ok.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
    const notModified = await worker.fetch(new Request('https://generation-one.jacobreese95.workers.dev/css/styles.css'), assetsWith(304, 'public, max-age=3600', null));
    assert.equal(notModified.status, 304);
    assert.equal(notModified.headers.get('cache-control'), 'public, max-age=3600');
  });

  it('still redirects plain HTTP before looking at assets', async () => {
    const res = await worker.fetch(
      new Request('http://generation-one.jacobreese95.workers.dev/img/nope.png'),
      assetsWith(404, 'public, max-age=3600'),
    );
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://generation-one.jacobreese95.workers.dev/img/nope.png');
  });
});

describe('Permanent redirect of /index.html and /index to /', () => {
  const origin = 'https://generation-one.jacobreese95.workers.dev';
  for (const path of ['/index.html', '/index']) {
    it(`redirects ${path} to / with 301 without asking assets`, async () => {
      const { ASSETS, calls } = makeAssets();
      const res = await worker.fetch(new Request(origin + path), { ASSETS });
      assert.equal(res.status, 301);
      assert.equal(res.headers.get('location'), origin + '/');
      assert.equal(calls.length, 0);
    });
  }

  it('keeps the query string', async () => {
    const { ASSETS } = makeAssets();
    const res = await worker.fetch(new Request(origin + '/index.html?utm_source=x&b=2'), { ASSETS });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), origin + '/?utm_source=x&b=2');
  });

  it('redirects HEAD requests too', async () => {
    const { ASSETS } = makeAssets();
    const res = await worker.fetch(new Request(origin + '/index', { method: 'HEAD' }), { ASSETS });
    assert.equal(res.status, 301);
  });

  it('sends plain HTTP /index.html to https:// /index.html first, then the https request gets the 301 to /', async () => {
    const { ASSETS } = makeAssets();
    const res = await worker.fetch(new Request('http://generation-one.jacobreese95.workers.dev/index.html'), { ASSETS });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), origin + '/index.html');
  });

  it('leaves /, /404.html and other paths to assets', async () => {
    for (const path of ['/', '/404.html', '/index.htm', '/Index.html', '/css/index.html']) {
      const { ASSETS, calls } = makeAssets();
      const res = await worker.fetch(new Request(origin + path), { ASSETS });
      assert.equal(res.status, 200, path);
      assert.equal(calls.length, 1, path);
    }
  });

  it('does not redirect POST to /index.html', async () => {
    const { ASSETS, calls } = makeAssets();
    const res = await worker.fetch(new Request(origin + '/index.html', { method: 'POST' }), { ASSETS });
    assert.equal(res.status, 200);
    assert.equal(calls.length, 1);
  });
});

describe('Worker-generated redirects carry the security headers from _headers', () => {
  const origin = 'https://generation-one.jacobreese95.workers.dev';
  const expected = {
    'content-security-policy': "default-src 'self'; script-src 'self' https://connect.facebook.net; style-src 'self'; font-src 'self'; img-src 'self' data: https://www.facebook.com; connect-src 'self' https://www.facebook.com https://connect.facebook.net; manifest-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'x-frame-options': 'DENY',
    'strict-transport-security': 'max-age=31536000',
  };

  function checkHeaders(res) {
    for (const [name, value] of Object.entries(expected)) assert.equal(res.headers.get(name), value, name);
  }

  it('matches the /* rule in _headers exactly', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL('../_headers', import.meta.url), 'utf8');
    const lines = text.split('\n');
    const start = lines.findIndex((l) => l.trim() === '/*');
    const fromFile = {};
    for (const l of lines.slice(start + 1)) {
      if (!/^\s+\S/.test(l)) break;
      const i = l.indexOf(':');
      fromFile[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
    }
    assert.deepEqual(fromFile, expected);
  });

  it('adds them to the http -> https 301', async () => {
    const { ASSETS } = makeAssets();
    const res = await worker.fetch(new Request('http://generation-one.jacobreese95.workers.dev/?a=1'), { ASSETS });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), origin + '/?a=1');
    checkHeaders(res);
  });

  for (const path of ['/index.html', '/index?x=2']) {
    it(`adds them to the ${path} -> / 301`, async () => {
      const { ASSETS } = makeAssets();
      const res = await worker.fetch(new Request(origin + path), { ASSETS });
      assert.equal(res.status, 301);
      assert.equal(res.headers.get('location'), origin + '/' + (path.includes('?') ? '?x=2' : ''));
      checkHeaders(res);
    });
  }

  it('adds them to HEAD redirects too', async () => {
    const { ASSETS } = makeAssets();
    const res = await worker.fetch(new Request(origin + '/index.html', { method: 'HEAD' }), { ASSETS });
    assert.equal(res.status, 301);
    checkHeaders(res);
  });

  it('leaves asset responses exactly as assets returned them', async () => {
    const assetHeaders = { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=0, must-revalidate', 'X-From-Assets': '1' };
    const env = { ASSETS: { async fetch() { return new Response('page', { status: 200, headers: assetHeaders }); } } };
    const res = await worker.fetch(new Request(origin + '/'), env);
    assert.equal(res.status, 200);
    assert.deepEqual([...res.headers].sort(), Object.entries(assetHeaders).map(([k, v]) => [k.toLowerCase(), v]).sort());
    assert.equal(await res.text(), 'page');
  });
});

describe('405 responses include an Allow header', () => {
  const origin = 'https://generation-one.jacobreese95.workers.dev';
  function assets405(extra = {}) {
    return { ASSETS: { async fetch() { return new Response(null, { status: 405, headers: { 'X-From-Assets': '1', ...extra } }); } } };
  }

  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH']) {
    it(`adds Allow: GET, HEAD to a 405 for ${method}`, async () => {
      const res = await worker.fetch(new Request(origin + '/', { method }), assets405());
      assert.equal(res.status, 405);
      assert.equal(res.headers.get('allow'), 'GET, HEAD');
      assert.equal(res.headers.get('x-from-assets'), '1');
    });
  }

  it('keeps an Allow header that assets already set', async () => {
    const res = await worker.fetch(new Request(origin + '/', { method: 'POST' }), assets405({ Allow: 'GET' }));
    assert.equal(res.headers.get('allow'), 'GET');
  });

  it('does not add Allow to 200, 304 or 404 responses', async () => {
    for (const status of [200, 304]) {
      const res = await worker.fetch(new Request(origin + '/'), { ASSETS: { async fetch() { return new Response(status === 304 ? null : 'ok', { status }); } } });
      assert.equal(res.headers.has('allow'), false, String(status));
    }
    const res404 = await worker.fetch(new Request(origin + '/nope'), { ASSETS: { async fetch() { return new Response('nf', { status: 404 }); } } });
    assert.equal(res404.status, 404);
    assert.equal(res404.headers.has('allow'), false);
    assert.equal(res404.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  });
});
