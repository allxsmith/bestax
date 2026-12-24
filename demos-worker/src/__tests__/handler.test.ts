import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import worker, { slugOf, type Env } from '../index.ts';

const DOMAIN = 'demos.example';
const HOTEL = `https://hotel.${DOMAIN}`;
const PAGES = 'https://hotel.a-project.pages.dev';
const env: Env = { DEMO_DOMAIN: DOMAIN, DEMO_PROJECT: 'a-project' };

/** What Pages answers next, and what the worker asked it for. */
let answer: Response;
let asked: { url: string; init: RequestInit }[];

beforeEach(() => {
  asked = [];
  answer = new Response('<div id="root"></div>', {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      etag: '"1"',
    },
  });
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    asked.push({ url, init });
    return answer;
  });
});
afterEach(() => vi.unstubAllGlobals());

// Node's Request and Response are structurally the webworker lib's.
const get = async (url: string, init: RequestInit = {}) =>
  (await worker.fetch(
    new Request(url, init) as never,
    env
  )) as unknown as Response;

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
  it("answers with its Pages branch's page, kept out of search engines", async () => {
    const response = await get(`${HOTEL}/rooms/12?from=home`);
    assert.deepEqual(
      asked.map(({ url }) => url),
      [`${PAGES}/rooms/12?from=home`]
    );
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '<div id="root"></div>');
    assert.equal(response.headers.get('etag'), '"1"');
    assert.equal(
      response.headers.get('cache-control'),
      'public, max-age=0, must-revalidate'
    );
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  });

  it("passes on the visitor's method and headers, and no cookie", async () => {
    await get(`${HOTEL}/`, {
      method: 'HEAD',
      headers: { 'if-none-match': '"1"', cookie: 'sid=1' },
    });
    const [{ init }] = asked;
    const sent = init.headers as Headers;
    assert.equal(init.method, 'HEAD');
    assert.equal(sent.get('if-none-match'), '"1"');
    assert.equal(sent.get('cookie'), null);
  });

  it("passes on Pages' own refusal", async () => {
    answer = new Response('Not found', { status: 404 });
    const response = await get(`${HOTEL}/`);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  });

  it("keeps a redirect on the visitor's address, and leaves one elsewhere", async () => {
    const moved = async (location: string) => {
      answer = new Response(null, { status: 308, headers: { location } });
      const response = await get(`${HOTEL}/about.html`);
      assert.equal(response.status, 308);
      return response.headers.get('location');
    };
    assert.equal(await moved('/about'), `${HOTEL}/about`);
    assert.equal(await moved(`${PAGES}/about?x=1`), `${HOTEL}/about?x=1`);
    assert.equal(await moved('https://bestax.io/'), 'https://bestax.io/');
    assert.equal(asked[0].init.redirect, 'manual');
  });

  it('lets a browser keep a file named by its hash, and no other', async () => {
    const cacheControl = async (path: string, type: string, status = 200) => {
      answer = new Response('x', {
        status,
        headers: { 'content-type': type, 'cache-control': 'from Pages' },
      });
      return (await get(`${HOTEL}${path}`)).headers.get('cache-control');
    };
    const js = 'application/javascript';
    const hashed = '/assets/index-AbC_12-x.js';
    assert.equal(
      await cacheControl(hashed, js),
      'public, max-age=31536000, immutable'
    );
    assert.equal(await cacheControl('/mockServiceWorker.js', js), 'from Pages');
    // The app, which Pages gives for a file the build lacks.
    assert.equal(
      await cacheControl(hashed, 'text/html; charset=utf-8'),
      'from Pages'
    );
    assert.equal(await cacheControl(hashed, js, 404), 'from Pages');
  });
});

describe('what is no demo', () => {
  afterEach(() => assert.deepEqual(asked, []));

  it('is a 404 on a host that names none', async () => {
    const response = await get(`https://a.hotel.${DOMAIN}/`);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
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
