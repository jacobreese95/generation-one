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
