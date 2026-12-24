/**
 * Serves the templates' live demos at subdomains of DEMO_DOMAIN (#3178):
 * <slug>.<DEMO_DOMAIN> is the branch <slug> of the Cloudflare Pages project
 * .github/workflows/template-previews.yml deploys the demos to. Pages takes no
 * wildcard custom domain, so this Worker stands in for one. It stores
 * nothing: Pages holds the files and decides every answer, down to the app a
 * router's address gets.
 */

export interface Env {
  /** The domain the demos are one level under. */
  DEMO_DOMAIN: string;
  /** The Pages project whose branches they are. */
  DEMO_PROJECT: string;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The files a build names by their content's hash, as Vite does. */
const HASHED = /^\/assets\/(?:.*\/)?[^/]+-[\w-]{8}\.\w+$/;

/** An answer of the Worker's own, which no search engine should keep. */
const plain = (
  status: number,
  text: string,
  headers: Record<string, string> = {}
): Response =>
  new Response(text, {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
      ...headers,
    },
  });

/** The slug a hostname names, or null for a host that is no demo's. */
export function slugOf(hostname: string, domain: string): string | null {
  if (!hostname.endsWith(`.${domain}`)) return null;
  const slug = hostname.slice(0, -domain.length - 1);
  return SLUG.test(slug) ? slug : null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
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

    const pages = new URL(url);
    pages.hostname = `${slug}.${env.DEMO_PROJECT}.pages.dev`;
    // The rest go along, so Pages answers a range or an If-None-Match itself.
    const sent = new Headers(request.headers);
    sent.delete('cookie');
    // `manual`, so a redirect reaches the browser and its address follows.
    const answer = await fetch(pages.href, {
      method: request.method,
      headers: sent,
      redirect: 'manual',
    });

    const response = new Response(answer.body, answer);
    // Pages sets it on a branch's address already; the gallery's own pages
    // are what a search should find, so it isn't left to Pages alone.
    response.headers.set('x-robots-tag', 'noindex');
    const location = answer.headers.get('location');
    if (location) {
      const to = new URL(location, pages);
      if (to.hostname === pages.hostname) to.hostname = url.hostname;
      response.headers.set('location', to.href);
    }
    // Pages has a browser ask again for every file. One named by its content
    // never changes, and each time it is asked for is a request of the free
    // plan's daily allowance. HTML there is the app, answering for a file the
    // build lacks.
    if (
      answer.status === 200 &&
      HASHED.test(url.pathname) &&
      !answer.headers.get('content-type')?.startsWith('text/html')
    ) {
      response.headers.set(
        'cache-control',
        'public, max-age=31536000, immutable'
      );
    }
    return response;
  },
};
