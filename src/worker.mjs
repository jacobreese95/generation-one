// Generation One edge Worker: redirect plain HTTP -> HTTPS (301) and serve static assets.
// Static assets live in the repo root (excluding src/ and build files via .assetsignore).

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function parseCfVisitorScheme(header) {
  if (!header) return null;
  try {
    const parsed = JSON.parse(header);
    return typeof parsed?.scheme === 'string' ? parsed.scheme.toLowerCase() : null;
  } catch {
    return null;
  }
}

export function isPlainHttp(request) {
  const url = new URL(request.url);
  const cfScheme = parseCfVisitorScheme(request.headers.get('cf-visitor'));
  const xfp = (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();

  if (LOOPBACK_HOSTS.has(url.hostname)) {
    // Allow plain HTTP on loopback during local dev unless the caller explicitly simulates HTTP via headers.
    return cfScheme === 'http' || xfp === 'http';
  }

  if (url.protocol === 'http:') return true;
  if (cfScheme !== null) return cfScheme === 'http';
  return xfp === 'http';
}

// Security headers for the redirects this Worker generates itself. _headers rules are applied by
// static assets, so responses the Worker builds never get them. Values match the /* rule in _headers.
const REDIRECT_SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' https://connect.facebook.net; style-src 'self'; font-src 'self'; img-src 'self' data: https://www.facebook.com; connect-src 'self' https://www.facebook.com https://connect.facebook.net; manifest-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000',
};

// Canonical domain for the cutover redirects, or null when the redirects are off.
// Off unless CANONICAL_HOST is a bare domain name (no scheme, port or path) and not a workers.dev host.
const CANONICAL_EXEMPT_PATHS = new Set(['/robots.txt', '/sitemap.xml']);
const HOSTNAME_RE = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

function canonicalPath(url) {
  return (url.pathname === '/index.html' || url.pathname === '/index' ? '/' : url.pathname) + url.search;
}

export function canonicalHost(env) {
  const raw = env && typeof env.CANONICAL_HOST === 'string' ? env.CANONICAL_HOST.trim().toLowerCase() : '';
  if (!raw || !HOSTNAME_RE.test(raw) || raw.endsWith('.workers.dev') || raw.startsWith('www.')) return null;
  return raw;
}

function redirect(location, status) {
  return new Response(null, { status, headers: { Location: location, ...REDIRECT_SECURITY_HEADERS } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Domain cutover (docs/domain-cutover.md). Both redirects are OFF unless the CANONICAL_HOST
    // variable is set to the domain, so merging this file changes nothing on workers.dev.
    const canonical = canonicalHost(env);
    if (canonical) {
      const host = url.hostname.toLowerCase();
      const readable = request.method === 'GET' || request.method === 'HEAD';
      // Runs before the plain-HTTP check, so http://www or http://workers.dev reach the
      // https domain in one 301. /index.html and /index go straight to the domain's /.
      if (readable && host === 'www.' + canonical) {
        return redirect('https://' + canonical + canonicalPath(url), 301);
      }
      // generation-one.jacobreese95.workers.dev -> https://<domain>, keeping path and query.
      // /robots.txt and /sitemap.xml stay on workers.dev so crawlers can still read them there
      // (after the swap they point at the domain anyway). The loop guard: only workers.dev hosts
      // are redirected, never the domain itself, and never when CANONICAL_HOST is a workers.dev host.
      if (readable && host.endsWith('.workers.dev') && !CANONICAL_EXEMPT_PATHS.has(url.pathname)) {
        return redirect('https://' + canonical + canonicalPath(url), 301);
      }
    }

    if (isPlainHttp(request)) {
      const target = new URL(request.url);
      target.protocol = 'https:';
      return redirect(target.toString(), 301);
    }

    // /index.html and /index are the home page under other names. Static assets answers them with a
    // temporary 307 to /, which tells search engines the move may be undone. Answer with a permanent
    // 301 instead, keeping the query string. Plain HTTP is already handled above with one 301 to https.

    if ((request.method === 'GET' || request.method === 'HEAD') && (url.pathname === '/index.html' || url.pathname === '/index')) {
      return redirect(new URL('/' + url.search, url).toString(), 301);
    }

    const response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      // Missing paths under /img/, /css/, /js/ and /fonts/ match those folders' _headers rules,
      // so their 404 (the branded 404 page) was cached for an hour. Other 404s are not cached.
      // Serve every 404 with the same no-cache policy; 200 responses keep their headers.
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    if (response.status === 405 && !response.headers.has('Allow')) {
      // Static assets answers methods other than GET and HEAD (POST, PUT, DELETE, OPTIONS, ...) with
      // 405 but no Allow header. RFC 9110 section 15.5.6 says a 405 response MUST include Allow
      // listing the supported methods. The site is read-only, so that is GET and HEAD.
      const headers = new Headers(response.headers);
      headers.set('Allow', 'GET, HEAD');
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    return response;
  },
};
