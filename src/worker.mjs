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

export default {
  async fetch(request, env) {
    if (isPlainHttp(request)) {
      const target = new URL(request.url);
      target.protocol = 'https:';
      return Response.redirect(target.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
