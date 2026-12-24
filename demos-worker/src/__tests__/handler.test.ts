import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'vitest';
import worker, { slugOf } from '../index.ts';
import type { Env } from '../types.ts';

const DOMAIN = 'demos.example';
const HOTEL = `https://hotel.${DOMAIN}`;

/** The bucket's objects, by key, and every key the worker asked it for. */
let objects: Record<string, string>;
let asked: string[];
/** What the edge's cache holds, by address. */
let cached: Map<string, Response>;

beforeEach(() => {
  objects = {
    'hotel/index.html': '<div id="root"></div>',
    'hotel/mockServiceWorker.js': 'self',
    'hotel/assets/index-AbC_12-x.js': 'app',
    'hotel/assets/a photo.svg': '<svg/>',
    'cv/index.html': 'cv',
  };
  asked = [];
  cached = new Map();
  // Node has no edge cache. This one stores what it is given, whole, where
  // Cloudflare's also expires it and answers ranges.
  Object.assign(globalThis, {
    caches: {
      default: {
        match: async (request: Request) => cached.get(request.url)?.clone(),
        put: async (address: string, response: Response) => {
          cached.set(new URL(address).href, response);
        },
      },
    },
  });
});

const env: Env = {
  DEMO_DOMAIN: DOMAIN,
  DEMOS: {
    get: async key => {
      asked.push(key);
      if (!Object.hasOwn(objects, key)) return null;
      return {
        body: new Response(objects[key]).body as never,
        httpEtag: `"${key}"`,
      };
    },
  },
};

// Node's Request and Response are structurally the webworker lib's.
async function get(url: string, init: RequestInit = {}): Promise<Response> {
  const waits: Promise<unknown>[] = [];
  const response = await worker.fetch(new Request(url, init) as never, env, {
    waitUntil: promise => waits.push(promise),
  });
  await Promise.all(waits);
  return response as unknown as Response;
}

const page = { headers: { accept: 'text/html,application/xhtml+xml' } };

describe('slugOf', () => {
  it('takes one label under the domain, and only a slug', () => {
    assert.equal(slugOf(`coming-soon.${DOMAIN}`, DOMAIN), 'coming-soon');
    for (const host of [
      DOMAIN,
      `a.hotel.${DOMAIN}`,
      `-hotel.${DOMAIN}`,
      `hotel.${DOMAIN}.example`,
      `hotel-${DOMAIN}`,
    ]) {
      assert.equal(slugOf(host, DOMAIN), null, host);
    }
  });
});

describe('a demo', () => {
  it('serves its page at the root, kept out of search engines', async () => {
    const response = await get(`${HOTEL}/`);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), objects['hotel/index.html']);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
    assert.equal(
      response.headers.get('content-type'),
      'text/html; charset=utf-8'
    );
    assert.equal(
      response.headers.get('cache-control'),
      'public, max-age=0, s-maxage=60, must-revalidate'
    );
  });

  it('serves each host its own files', async () => {
    assert.equal(await (await get(`https://cv.${DOMAIN}/`)).text(), 'cv');
    assert.equal((await get(`https://rent.${DOMAIN}/`, page)).status, 404);
  });

  it('keeps a file named by its hash for good, and no other', async () => {
    const cacheControl = async (path: string) =>
      (await get(`${HOTEL}${path}`)).headers.get('cache-control');
    assert.equal(
      await cacheControl('/assets/index-AbC_12-x.js'),
      'public, max-age=31536000, immutable'
    );
    assert.match(
      (await cacheControl('/mockServiceWorker.js')) ?? '',
      /max-age=0/
    );
  });

  it('reads an encoded path, and refuses a broken one', async () => {
    const photo = await get(`${HOTEL}/assets/a%20photo.svg`);
    assert.equal(await photo.text(), '<svg/>');
    assert.equal(photo.headers.get('content-type'), 'image/svg+xml');
    assert.equal((await get(`${HOTEL}/%E0%A4%A`)).status, 400);
  });

  it("gives the app a page it routes, and nothing else it doesn't have", async () => {
    const routed = await get(`${HOTEL}/rooms/12?from=home`, page);
    assert.equal(routed.status, 200);
    assert.equal(await routed.text(), objects['hotel/index.html']);
    const script = await get(`${HOTEL}/assets/gone-AbCdEfGh.js`);
    assert.equal(script.status, 404);
    assert.equal(script.headers.get('x-robots-tag'), 'noindex');
    assert.equal(script.headers.get('cache-control'), 'no-store');
  });

  it("answers from the edge's cache, one entry a file", async () => {
    await get(`${HOTEL}/`, page);
    await get(`${HOTEL}/?utm_source=x`, page);
    assert.deepEqual(asked, ['hotel/index.html']);
    assert.deepEqual([...cached.keys()], [`${HOTEL}/index.html`]);
  });

  it('answers HEAD with the headers alone', async () => {
    const response = await get(`${HOTEL}/`, { method: 'HEAD' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('etag'), '"hotel/index.html"');
    assert.equal(await response.text(), '');
  });
});

describe('what is no demo', () => {
  it('is a 404 on a host that names none', async () => {
    assert.equal((await get(`https://a.hotel.${DOMAIN}/`)).status, 404);
    assert.deepEqual(asked, []);
  });

  it('moves http to https, path and query kept', async () => {
    const response = await get(`http://hotel.${DOMAIN}/rooms?x=1`);
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), `${HOTEL}/rooms?x=1`);
  });

  it('refuses to be written to', async () => {
    const response = await get(`${HOTEL}/`, { method: 'POST' });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET, HEAD');
  });
});
