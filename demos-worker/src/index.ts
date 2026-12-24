/**
 * Serves the templates' live demos (#3178): <slug>.<DEMO_DOMAIN>/<path> is
 * the object <slug>/<path> of a private R2 bucket that
 * .github/workflows/template-previews.yml fills. It answers as Cloudflare
 * Pages, which served the demos before, does for a single-page app: a folder
 * is its index.html, and a page the build has no file for is the app's own
 * index.html, for its router to read.
 */

import type { Context, Env } from './types.ts';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The files a build names by their content's hash, as Vite does. */
const HASHED = /^\/assets\/(?:.*\/)?[^/]+-[\w-]{8}\.\w+$/;

/** An R2 upload guesses at types, so they are given here, by extension. */
const TYPES: Record<string, string> = {
  avif: 'image/avif',
  css: 'text/css; charset=utf-8',
  gif: 'image/gif',
  html: 'text/html; charset=utf-8',
  ico: 'image/x-icon',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json',
  mjs: 'text/javascript; charset=utf-8',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  pdf: 'application/pdf',
  png: 'image/png',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  txt: 'text/plain; charset=utf-8',
  wasm: 'application/wasm',
  webm: 'video/webm',
  webmanifest: 'application/manifest+json',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
  xml: 'application/xml',
};

/**
 * On every answer. `noindex` keeps search engines on the gallery's pages, as
 * Pages did for a preview; the other two are the ones Pages sets.
 */
const COMMON = {
  'x-robots-tag': 'noindex',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

const plain = (
  status: number,
  text: string,
  headers: Record<string, string> = {}
): Response =>
  new Response(text, {
    status,
    headers: {
      ...COMMON,
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });

/** The slug a hostname names, or null for a host that is no demo's. */
export function slugOf(hostname: string, domain: string): string | null {
  if (!hostname.endsWith(`.${domain}`)) return null;
  const slug = hostname.slice(0, -domain.length - 1);
  return SLUG.test(slug) ? slug : null;
}

/** The headers a build's file is served with, `path` being its own. */
function headersFor(path: string, etag: string): Record<string, string> {
  const extension = /\.(\w+)$/.exec(path)?.[1].toLowerCase() ?? '';
  return {
    ...COMMON,
    'content-type': TYPES[extension] ?? 'application/octet-stream',
    etag,
    // A minute at the edge for a file whose name a new build reuses, which
    // is as long as a deploy takes to show.
    'cache-control': HASHED.test(path)
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=0, s-maxage=60, must-revalidate',
  };
}

/**
 * The answer for one file of a demo, from the edge's cache or else the
 * bucket, or null when the demo has no such file. The cache's key is the
 * file's own address, never the visitor's, so a query string or a page the
 * app routes doesn't store the same file again. The visitor's headers go with
 * it, so the cache answers a range or an If-None-Match itself.
 */
async function serve(
  request: Request,
  env: Env,
  ctx: Context,
  slug: string,
  path: string
): Promise<Response | null> {
  const cache = (caches as unknown as { default: Cache }).default;
  const address = `https://${slug}.${env.DEMO_DOMAIN}${encodeURI(path)}`;
  const cached = await cache.match(
    new Request(address, { headers: request.headers })
  );
  if (cached) return cached;
  const object = await env.DEMOS.get(`${slug}${path}`);
  if (!object) return null;
  const response = new Response(object.body, {
    headers: headersFor(path, object.httpEtag),
  });
  ctx.waitUntil(cache.put(address, response.clone()));
  return response;
}

async function answer(
  request: Request,
  env: Env,
  ctx: Context
): Promise<Response> {
  const url = new URL(request.url);
  const slug = slugOf(url.hostname, env.DEMO_DOMAIN);
  if (!slug) return plain(404, 'No demo is served here.');
  // A demo's mock API is a service worker, which only a secure page can have.
  if (url.protocol === 'http:') {
    url.protocol = 'https:';
    return plain(301, '', { location: url.href });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return plain(405, 'Method not allowed.', { allow: 'GET, HEAD' });
  }
  let path: string;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    return plain(400, 'Bad address.');
  }
  if (path.endsWith('/')) path += 'index.html';
  const file = await serve(request, env, ctx, slug, path);
  if (file) return file;
  // Only a page gets the app: a script or a picture the build lacks is a 404,
  // not HTML the browser would try to read as one.
  const page = request.headers.get('accept')?.includes('text/html')
    ? await serve(request, env, ctx, slug, '/index.html')
    : null;
  return page ?? plain(404, 'This demo has no such file.');
}

export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    const response = await answer(request, env, ctx);
    return request.method === 'HEAD' ? new Response(null, response) : response;
  },
};
