/**
 * The templates' screenshots, as lib/template-shots.mjs works them out (#2704):
 * which captures a template gets, how an image is named and found, the
 * index's shape and how a run merges into it, which templates a change
 * reaches, and which ones an index is behind on. The captures themselves
 * need a browser and the network, so docs/scripts/screenshot-template.mjs is
 * run by hand and in CI, not here.
 */
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { describe, it } from 'vitest';
import {
  CAPTURE_CODE,
  CaptureError,
  INDEX_VERSION,
  PAINTED_MIN,
  PAGE_VIEWER_UNLISTED,
  SIGN_IN_PART,
  SOURCE_CODE,
  VIEWPORTS,
  blankProblem,
  capturePlan,
  cardPage,
  cardSize,
  checkShotIndex,
  consoleProblem,
  drawnProblem,
  emptyIndex,
  emptyOutsideFrames,
  SIGN_IN_PAGE,
  mergeShotIndex,
  openSignedIn,
  paintedShare,
  quietNetwork,
  sentToSignIn,
  schemesOf,
  sha256,
  shotFile,
  shotFiles,
  shotUrl,
  signsIn,
  sourceHash,
  staleTemplates,
  templateEntry,
  touchedParts,
  touchedTemplates,
  untilDrawn,
  watchRequests,
} from './lib/template-shots.mjs';

const SOURCE = '0123456789abcdef';

/** A record as readTemplates gives one, with the fields the plan reads. */
const record = (slug, scheme, paths = ['/']) => ({
  slug,
  scheme,
  pages: paths.map((path, i) => ({ path, title: `Page ${i}` })),
});

const image = (slug, n, width = 720, height = 450) => ({
  file: `${slug}/${String(n).padStart(16, '0')}.webp`,
  width,
  height,
});

/** An entry with one capture of the home page. */
const entry = (slug, n = 1) =>
  templateEntry({ commit: 'a'.repeat(40), bestax: '5.88.0', source: SOURCE }, [
    {
      path: '/',
      viewport: 'desktop',
      scheme: 'light',
      full: image(slug, n, 1440, 900),
      card: image(slug, n + 1),
    },
  ]);

const index = (base, entries) => ({
  ...emptyIndex(base),
  templates: entries,
});

describe('schemesOf', () => {
  it('captures the schemes the manifest says the template shows', () => {
    assert.deepEqual(schemesOf(record('a', 'light')), ['light']);
    assert.deepEqual(schemesOf(record('a', 'dark')), ['dark']);
    assert.deepEqual(schemesOf(record('a', 'both')), ['light', 'dark']);
  });

  it('names the template and the fix for a scheme it has no captures for', () => {
    assert.throws(
      () => schemesOf(record('cafe', 'sepia')),
      /templates\/cafe has scheme "sepia", which SCHEMES .* add it/
    );
  });
});

describe('signing in for a capture', () => {
  /**
   * A browser that serves `pages`, a map from a path to where a visitor
   * lands on it signed out and signed in, with what each step did.
   */
  function browser(pages) {
    const steps = [];
    let signedIn = false;
    const open = async url => {
      const { pathname } = new URL(url);
      const landed = new URL(
        pages[pathname][signedIn ? 'in' : 'out'],
        url
      ).toString();
      const at = new URL(landed);
      steps.push(`open ${pathname} -> ${at.pathname}${at.hash}`);
      return {
        page: {
          url: () => landed,
          close: async () => steps.push('close'),
        },
        check: () => steps.push('check'),
      };
    };
    const signIn = async page => {
      steps.push(`sign in at ${new URL(page.url()).pathname}`);
      signedIn = true;
    };
    return { open, signIn, steps };
  }
  const KIT = {
    '/': { out: '/', in: '/app' },
    '/sign-in': { out: '/sign-in', in: '/app' },
    '/app': { out: '/sign-in?next=%2Fapp', in: '/app/overview' },
    '/guide': { out: '/guide#start', in: '/guide#start' },
    '/settings': { out: '/sign-in', in: '/sign-in' },
  };
  const BASE = 'http://127.0.0.1:4000';

  it('signs in for a template that holds the auth kit, and not otherwise', () => {
    assert.equal(SIGN_IN_PART, 'block:auth-kit');
    assert.ok(signsIn({ parts: ['block:hero', 'block:auth-kit'] }));
    assert.ok(signsIn({ target: 'block:auth-kit', parts: [] }));
    assert.ok(!signsIn({ parts: ['block:hero'] }));
    assert.ok(!signsIn({ pages: [] }));
  });

  it('captures a page a signed-out visitor stays on as they see it', async () => {
    for (const path of ['/', '/sign-in', '/guide']) {
      const { open, signIn, steps } = browser(KIT);
      const { page } = await openSignedIn(open, `${BASE}${path}`, signIn);
      assert.equal(page.url(), new URL(KIT[path].out, BASE).toString());
      // One visit, signed out, whatever the page does to its own address.
      assert.equal(steps.length, 1, steps.join('\n'));
    }
  });

  it('signs in where a page sends a signed-out visitor to sign in, then opens it again', async () => {
    const { open, signIn, steps } = browser(KIT);
    const { page } = await openSignedIn(open, `${BASE}/app`, signIn);
    // Wherever the signed-in visitor lands, as long as it's not sign-in.
    assert.equal(page.url(), `${BASE}/app/overview`);
    assert.deepEqual(steps, [
      'open /app -> /sign-in',
      'sign in at /sign-in',
      'check',
      'close',
      'open /app -> /app/overview',
    ]);
  });

  it('leaves a template without the kit as it was: one visit, signed out', async () => {
    const { open, steps } = browser(KIT);
    const { page } = await openSignedIn(open, `${BASE}/app`, null);
    assert.equal(page.url(), `${BASE}/sign-in?next=%2Fapp`);
    assert.deepEqual(steps, ['open /app -> /sign-in']);
  });

  it('fails on a page that still sends its visitor to sign in once signed in', async () => {
    const { open, signIn } = browser(KIT);
    await assert.rejects(
      openSignedIn(open, `${BASE}/settings`, signIn),
      err =>
        err instanceof CaptureError &&
        /\/settings still sends the visitor to sign in after signing in as the kit's first demo account/.test(
          err.message
        )
    );
  });

  it("reads a visitor as sent to sign in by the kit's sign-in page alone", () => {
    assert.equal(SIGN_IN_PAGE, '/sign-in');
    assert.ok(sentToSignIn(`${BASE}/sign-in?next=%2Fapp`));
    assert.ok(sentToSignIn(`${BASE}/demo/sign-in`));
    assert.ok(!sentToSignIn(`${BASE}/app/overview`));
    assert.ok(!sentToSignIn(`${BASE}/#/sign-in`));
  });
});

// The warning itself, and a template that gives it, are in
// page-viewer.test.mjs, beside the viewer that writes it.
describe('consoleProblem', () => {
  const warning = `${PAGE_VIEWER_UNLISTED} the route /app/orders/:id`;

  it("fails a capture on the page viewer's warning about a route", () => {
    assert.equal(
      consoleProblem('warning', warning),
      `the page viewer warned: ${warning}`
    );
  });

  it('passes any other message, and the same words logged another way', () => {
    assert.equal(consoleProblem('warning', 'React Router: future flag'), null);
    assert.equal(consoleProblem('log', warning), null);
    assert.equal(consoleProblem('error', warning), null);
  });
});

describe('capturePlan', () => {
  it("puts the tall captures on the card's page, which the manifest names", () => {
    const shop = record('shop', 'light', ['/', '/app']);
    assert.equal(cardPage(shop), '/');
    const plan = capturePlan({ ...shop, card: '/app' });
    assert.equal(cardPage({ ...shop, card: '/app' }), '/app');
    assert.deepEqual(plan, [
      { path: '/', viewport: 'desktop', scheme: 'light' },
      { path: '/', viewport: 'phone', scheme: 'light' },
      { path: '/app', viewport: 'desktop', scheme: 'light' },
      { path: '/app', viewport: 'phone', scheme: 'light' },
      { path: '/app', viewport: 'tall', scheme: 'light' },
    ]);
  });

  it('captures only the viewports a record asks for', () => {
    const plan = capturePlan({
      ...record('block-hero', 'both', ['/']),
      viewports: ['desktop'],
    });
    assert.deepEqual(plan, [
      { path: '/', viewport: 'desktop', scheme: 'light' },
      { path: '/', viewport: 'desktop', scheme: 'dark' },
    ]);
  });

  it('captures every page at desktop and phone, and the home page tall', () => {
    const plan = capturePlan(record('shop', 'light', ['/', '/#/fruits']));
    assert.deepEqual(plan, [
      { path: '/', viewport: 'desktop', scheme: 'light' },
      { path: '/', viewport: 'phone', scheme: 'light' },
      { path: '/', viewport: 'tall', scheme: 'light' },
      { path: '/#/fruits', viewport: 'desktop', scheme: 'light' },
      { path: '/#/fruits', viewport: 'phone', scheme: 'light' },
    ]);
  });

  it('captures each page in both schemes when the template shows both', () => {
    const plan = capturePlan(record('cv', 'both', ['/', '/about']));
    assert.equal(plan.length, 10);
    assert.deepEqual(
      plan.filter(step => step.path === '/about'),
      [
        { path: '/about', viewport: 'desktop', scheme: 'light' },
        { path: '/about', viewport: 'desktop', scheme: 'dark' },
        { path: '/about', viewport: 'phone', scheme: 'light' },
        { path: '/about', viewport: 'phone', scheme: 'dark' },
      ]
    );
    assert.deepEqual(
      plan.filter(step => step.viewport === 'tall').map(step => step.scheme),
      ['light', 'dark']
    );
  });

  it('captures at the widths #2700 names', () => {
    assert.equal(VIEWPORTS.desktop.width, 1440);
    assert.equal(VIEWPORTS.phone.width, 390);
    assert.equal(VIEWPORTS.tall.width, VIEWPORTS.desktop.width);
  });
});

describe('cardSize', () => {
  it('halves a capture each way, rounded', () => {
    assert.deepEqual(cardSize({ width: 1440, height: 900 }), {
      width: 720,
      height: 450,
    });
    assert.deepEqual(cardSize({ width: 1440, height: 3465 }), {
      width: 720,
      height: 1733,
    });
  });
});

describe('shotFile and shotUrl', () => {
  it('names an image by its content, under its template', () => {
    const bytes = Buffer.from('an image');
    assert.equal(
      shotFile('hotel', bytes),
      `hotel/${sha256(bytes).slice(0, 16)}.webp`
    );
    assert.equal(shotFile('hotel', bytes), shotFile('hotel', bytes));
    assert.notEqual(
      shotFile('hotel', bytes),
      shotFile('hotel', Buffer.from('another'))
    );
  });

  it('finds an image at the index base, a site path or a URL', () => {
    const shot = image('hotel', 1);
    assert.equal(
      shotUrl(emptyIndex('/template-shots/'), shot),
      `/template-shots/${shot.file}`
    );
    assert.equal(
      shotUrl(emptyIndex('https://shots.example.com/'), shot),
      `https://shots.example.com/${shot.file}`
    );
  });
});

describe('templateEntry', () => {
  it('nests each capture by page, viewport and scheme, in plan order', () => {
    const shots = capturePlan(record('cv', 'both', ['/', '/about'])).map(
      (step, i) => ({
        ...step,
        full: image('cv', i * 2),
        card: image('cv', i * 2 + 1),
      })
    );
    const built = templateEntry(
      { commit: 'abc', bestax: '5.88.0', source: SOURCE },
      shots
    );
    assert.equal(built.commit, 'abc');
    assert.equal(built.bestax, '5.88.0');
    assert.equal(built.source, SOURCE);
    assert.deepEqual(Object.keys(built.pages), ['/', '/about']);
    assert.deepEqual(Object.keys(built.pages['/']), [
      'desktop',
      'phone',
      'tall',
    ]);
    assert.deepEqual(Object.keys(built.pages['/about']), ['desktop', 'phone']);
    assert.deepEqual(built.pages['/about'].phone.dark, {
      card: image('cv', 19),
      full: image('cv', 18),
    });
  });
});

describe('checkShotIndex', () => {
  const good = () => index('/template-shots/', { hotel: entry('hotel') });

  it('passes an index this module writes', () => {
    assert.deepEqual(checkShotIndex(good()), []);
    assert.deepEqual(
      checkShotIndex(index('https://shots.example.com/', {})),
      []
    );
  });

  it('refuses what is not an index', () => {
    assert.deepEqual(checkShotIndex([]), ['the index is not a JSON object']);
    assert.deepEqual(checkShotIndex({ version: INDEX_VERSION, base: '/x/' }), [
      'the index has no `templates` object',
    ]);
  });

  it('refuses another version', () => {
    assert.match(
      checkShotIndex({ ...good(), version: 2 }).join('\n'),
      /version is 2, not 1/
    );
  });

  for (const base of [
    'template-shots/',
    '/template-shots',
    '//cdn.example.com/',
    'http://shots.example.com/',
    'not a url/',
    '/shots/#x/',
    '/shots/?v=1/',
    'https://cdn.example.com/shots/?v=1/',
    'https://cdn.example.com/shots/#x/',
    'https:shots/',
    'https:/shots/',
    'https://bad host/',
    42,
  ]) {
    it(`refuses ${JSON.stringify(base)} for a base`, () => {
      assert.match(checkShotIndex({ ...good(), base }).join('\n'), /base/);
    });
  }

  it('names each part of a template entry that is wrong', () => {
    const broken = good();
    broken.templates['Not A Slug'] = entry('hotel');
    broken.templates.cafe = { commit: 'x', bestax: 'y' };
    broken.templates.cv = { ...entry('cv'), commit: 1 };
    broken.templates.rent = { ...entry('rent'), source: 'ABCDEF' };
    const pages = broken.templates.hotel.pages;
    pages['no-slash'] = {};
    pages['/bad'] = 'nope';
    pages['/views'] = { watch: {}, phone: [] };
    pages['/schemes'] = { desktop: { sepia: {}, dark: 'x' } };
    pages['/'].desktop.light.card = {
      file: 'cv/0000000000000001.webp',
      width: 0,
      height: 1.5,
    };
    delete pages['/'].desktop.light.full;
    assert.deepEqual(checkShotIndex(broken), [
      'templates.hotel.pages["/"].desktop.light.full is not an object',
      'templates.hotel.pages["/"].desktop.light.card.file is not "hotel/<16 hex>.webp"',
      'templates.hotel.pages["/"].desktop.light.card.width is not a whole number of pixels',
      'templates.hotel.pages["/"].desktop.light.card.height is not a whole number of pixels',
      'templates.hotel.pages["no-slash"]: a page\'s path starts with "/"',
      'templates.hotel.pages["/bad"] is not an object',
      'templates.hotel.pages["/views"].watch: "watch" is no viewport',
      'templates.hotel.pages["/views"].phone is not an object',
      'templates.hotel.pages["/schemes"].desktop.sepia: "sepia" is no color scheme',
      'templates.hotel.pages["/schemes"].desktop.dark is not an object',
      'templates.Not A Slug: "Not A Slug" is not a template\'s slug',
      'templates.cafe has no `pages` object',
      'templates.cv.commit is not a string',
      'templates.rent.source is not 16 hex digits',
    ]);
  });
});

describe('mergeShotIndex', () => {
  it('replaces what the run captured and keeps the rest', () => {
    const previous = index('/s/', { cv: entry('cv'), hotel: entry('hotel') });
    const fresh = entry('hotel', 7);
    const merged = mergeShotIndex(
      previous,
      { hotel: fresh },
      ['hotel', 'cv'],
      '/s/'
    );
    assert.deepEqual(merged, index('/s/', { cv: entry('cv'), hotel: fresh }));
    assert.deepEqual(Object.keys(merged.templates), ['cv', 'hotel']);
  });

  it('drops a template the checkout no longer has', () => {
    const previous = index('/s/', { cv: entry('cv'), gone: entry('gone') });
    assert.deepEqual(
      Object.keys(mergeShotIndex(previous, {}, ['cv'], '/s/').templates),
      ['cv']
    );
  });

  it('starts a new index when there is none', () => {
    assert.deepEqual(
      mergeShotIndex(null, { cv: entry('cv') }, ['cv', 'hotel'], '/s/'),
      index('/s/', { cv: entry('cv') })
    );
  });

  it('keeps the entries of commits the checkout does not reach', () => {
    const previous = index('/s/', {
      cv: entry('cv'),
      hotel: entry('hotel'),
      added: entry('added'),
    });
    const merged = mergeShotIndex(
      previous,
      { cv: entry('cv', 7), hotel: entry('hotel', 7) },
      ['cv', 'hotel'],
      '/s/',
      new Set(['hotel', 'added', 'unknown'])
    );
    assert.deepEqual(
      merged,
      index('/s/', {
        added: entry('added'),
        cv: entry('cv', 7),
        hotel: entry('hotel'),
      })
    );
  });

  it('keeps nothing newer from an index it moves away from', () => {
    const previous = index('/s/', { added: entry('added') });
    assert.deepEqual(
      mergeShotIndex(null, {}, ['cv'], '/t/', new Set(['added'])),
      index('/t/', {})
    );
    assert.throws(
      () => mergeShotIndex(previous, {}, ['cv'], '/t/', new Set(['added'])),
      /keeps the images of added at \/s\//
    );
  });

  it('refuses to keep images at another base, and moves all at once', () => {
    const previous = index('/s/', { cv: entry('cv'), hotel: entry('hotel') });
    const url = 'https://shots.example.com/';
    assert.throws(
      () =>
        mergeShotIndex(
          previous,
          { hotel: entry('hotel') },
          ['cv', 'hotel'],
          url
        ),
      /keeps the images of cv at \/s\/, and this run writes to https:\/\/shots\.example\.com\/; capture every template \(--all\)/
    );
    const moved = mergeShotIndex(
      previous,
      { cv: entry('cv'), hotel: entry('hotel') },
      ['cv', 'hotel'],
      url
    );
    assert.equal(moved.base, url);
  });
});

describe('shotFiles', () => {
  it('lists every image an index names, once, sorted', () => {
    const shared = templateEntry({ commit: 'a', bestax: 'b', source: SOURCE }, [
      {
        path: '/',
        viewport: 'phone',
        scheme: 'dark',
        full: image('cv', 9),
        card: image('cv', 9),
      },
    ]);
    assert.deepEqual(
      shotFiles(index('/s/', { hotel: entry('hotel'), cv: shared })),
      [image('cv', 9).file, image('hotel', 1).file, image('hotel', 2).file]
    );
  });

  it('reads the sizes the index check reads, and nothing beside them', () => {
    const noted = entry('hotel');
    noted.pages['/'].desktop.light.note = null;
    assert.deepEqual(checkShotIndex(index('/s/', { hotel: noted })), []);
    assert.deepEqual(shotFiles(index('/s/', { hotel: noted })), [
      image('hotel', 1).file,
      image('hotel', 2).file,
    ]);
  });
});

describe('sourceHash', () => {
  const file = (path, content, mode = 0o644) => ({
    path,
    content: Buffer.from(content),
    mode,
  });
  const files = [file('src/App.tsx', 'app'), file('index.html', 'page')];
  const plan = capturePlan(record('cv', 'light'));

  it('is 16 hex digits, whatever order the files come in', () => {
    assert.match(sourceHash(files, plan), /^[0-9a-f]{16}$/);
    assert.equal(
      sourceHash(files, plan),
      sourceHash([...files].reverse(), plan)
    );
  });

  it('changes with a file, its path, its mode, or the plan', () => {
    const base = sourceHash(files, plan);
    for (const changed of [
      [file('src/App.tsx', 'app!'), files[1]],
      [file('src/Main.tsx', 'app'), files[1]],
      [file('src/App.tsx', 'app', 0o755), files[1]],
      [files[0]],
    ]) {
      assert.notEqual(sourceHash(changed, plan), base);
    }
    assert.notEqual(sourceHash(files, capturePlan(record('cv', 'both'))), base);
  });

  it('tells one file from two that join to the same bytes', () => {
    assert.notEqual(
      sourceHash([file('a', 'xy')], plan),
      sourceHash([file('a', 'x'), file('b', 'y')], plan)
    );
  });
});

describe('touchedParts', () => {
  const ids = ['block:kit', 'scene:sky', 'block:viewer'];
  const all = ['block:kit', 'block:viewer', 'scene:sky'];
  // The viewer's project holds the kit, so a change to the kit reaches it.
  const holds = {
    'block:kit': ['block:kit'],
    'block:viewer': ['block:kit', 'block:viewer'],
    'scene:sky': ['scene:sky'],
  };
  const needs = id => holds[id];

  it('reaches a part from its own folder, and from a part it needs', () => {
    assert.deepEqual(
      touchedParts(['templates/_blocks/kit/src/index.ts'], ids, needs),
      ['block:kit', 'block:viewer']
    );
    assert.deepEqual(
      touchedParts(['templates/_scenes/sky/preview/App.tsx'], ids, needs),
      ['scene:sky']
    );
  });

  it('reaches none from a change outside the parts, or to a template', () => {
    assert.deepEqual(
      touchedParts(
        ['templates/cv/src/App.tsx', 'templates/taxonomy.json', 'README.md'],
        ids,
        needs
      ),
      []
    );
  });

  it('reaches one whose parts are not known from any part', () => {
    const unknown = id => (id === 'scene:sky' ? null : holds[id]);
    assert.deepEqual(
      touchedParts(['templates/_blocks/kit/block.json'], ids, unknown),
      all
    );
    // With no `needs`, no part's holdings are known.
    assert.deepEqual(
      touchedParts(['templates/_blocks/kit/block.json'], ids),
      all
    );
  });

  it("reaches every part from the reader, the base, a shared folder, or the tool's code", () => {
    for (const path of [
      ...SOURCE_CODE,
      'templates/_base/tsconfig.json',
      'templates/_other/x.json',
    ]) {
      assert.deepEqual(touchedParts([path], ids, needs), all);
    }
    assert.deepEqual(
      touchedParts(['docs/scripts/runner.mjs'], ids, needs, [
        'docs/scripts/runner.mjs',
      ]),
      all
    );
    assert.deepEqual(touchedParts(['docs/scripts/runner.mjs'], ids, needs), []);
  });
});

describe('touchedTemplates', () => {
  const slugs = ['tropico', 'cv', 'hotel'];
  const all = ['cv', 'hotel', 'tropico'];

  it('finds the templates whose files a change touched', () => {
    assert.deepEqual(
      touchedTemplates(
        [
          'templates/tropico/src/App.tsx',
          'templates/cv/template.json',
          'templates/tropico/public/x.svg',
        ],
        slugs
      ),
      { slugs: ['cv', 'tropico'], recapture: false }
    );
  });

  it('leaves out a template the checkout no longer has', () => {
    assert.deepEqual(touchedTemplates(['templates/gone/README.md'], slugs), {
      slugs: [],
      recapture: false,
    });
  });

  it('reaches no template from a change outside them', () => {
    assert.deepEqual(
      touchedTemplates(
        ['templates/taxonomy.json', 'templates/CLAUDE.md', 'docs/README.md'],
        slugs
      ),
      { slugs: [], recapture: false }
    );
  });

  it('makes every template a candidate from a shared folder or the reader', () => {
    for (const path of ['templates/_blocks/hero/Hero.tsx', ...SOURCE_CODE]) {
      assert.deepEqual(touchedTemplates([path], slugs), {
        slugs: all,
        recapture: false,
      });
    }
  });

  it('reaches the templates that hold a block or scene a change touched', () => {
    const held = {
      tropico: ['block:hero', 'scene:sky'],
      cv: ['block:hero'],
      hotel: [],
    };
    const partsOf = slug => held[slug];
    assert.deepEqual(
      touchedTemplates(['templates/_blocks/hero/src/Hero.tsx'], slugs, partsOf),
      { slugs: ['cv', 'tropico'], recapture: false }
    );
    assert.deepEqual(
      touchedTemplates(
        ['templates/_scenes/sky/block.json', 'templates/hotel/README.md'],
        slugs,
        partsOf
      ),
      { slugs: ['hotel', 'tropico'], recapture: false }
    );
    // A template whose parts aren't known, as one failing its checks, is
    // reached by a change to any part, and by nothing else it doesn't hold.
    const unknown = slug => (slug === 'hotel' ? null : held[slug]);
    assert.deepEqual(
      touchedTemplates(['templates/_scenes/sky/src/index.tsx'], slugs, unknown),
      { slugs: ['hotel', 'tropico'], recapture: false }
    );
    assert.deepEqual(
      touchedTemplates(['templates/cv/src/App.tsx'], slugs, unknown),
      { slugs: ['cv'], recapture: false }
    );
  });

  it('reaches every template from the base or another shared folder', () => {
    const partsOf = () => [];
    for (const path of [
      'templates/_base/tsconfig.json',
      'templates/_blocks/README.md',
      'templates/_other/x.json',
    ]) {
      assert.deepEqual(touchedTemplates([path], slugs, partsOf), {
        slugs: all,
        recapture: false,
      });
    }
  });

  it('recaptures every template when the capture code changes', () => {
    for (const path of CAPTURE_CODE) {
      assert.deepEqual(
        touchedTemplates(['templates/cv/README.md', path], slugs),
        { slugs: all, recapture: true }
      );
    }
  });
});

describe('staleTemplates', () => {
  const OTHER = 'fedcba9876543210';
  const sources = new Map([
    ['tropico', SOURCE],
    ['block-hero', SOURCE],
    ['cv', SOURCE],
  ]);
  const recorded = (source = SOURCE) => ({
    ...entry('x'),
    source,
  });

  it('finds a template, block or scene the index lacks', () => {
    assert.deepEqual(
      staleTemplates(sources, { tropico: recorded(), cv: recorded() }),
      ['block-hero']
    );
  });

  it('finds one whose entry records another source, and leaves one that records the same', () => {
    assert.deepEqual(
      staleTemplates(sources, {
        tropico: recorded(OTHER),
        'block-hero': recorded(),
        cv: recorded(),
      }),
      ['tropico']
    );
  });

  it('finds every one, sorted, when there is no index', () => {
    assert.deepEqual(staleTemplates(sources), ['block-hero', 'cv', 'tropico']);
    assert.deepEqual(staleTemplates(new Map(), undefined, new Set()), []);
  });

  it('leaves an entry from a commit the checkout does not reach, which the merge keeps', () => {
    const entries = { tropico: recorded(OTHER), cv: recorded(OTHER) };
    assert.deepEqual(
      staleTemplates(sources, entries, new Set(['tropico', 'block-hero'])),
      // block-hero has no entry to keep, so it is still missing.
      ['block-hero', 'cv']
    );
  });

  it('names only the templates the checkout has', () => {
    assert.deepEqual(
      staleTemplates(new Map([['cv', SOURCE]]), {
        cv: recorded(),
        gone: recorded(OTHER),
      }),
      []
    );
  });

  it("reads an entry's source alone, so it compares the demo index the same way", () => {
    const demo = source => ({
      source,
      build: OTHER,
      commit: 'a'.repeat(40),
      bestax: '5.88.0',
    });
    assert.deepEqual(
      staleTemplates(
        new Map([
          ['tropico', SOURCE],
          ['cv', SOURCE],
        ]),
        {
          tropico: demo(SOURCE),
          cv: demo(OTHER),
        }
      ),
      ['cv']
    );
  });

  it('catches up on a template only a cancelled run would have captured', () => {
    // The index as it stood, a push that added the restaurant whose run was
    // cancelled while it waited, then a push to hotel whose run captures.
    const before = { cv: recorded(), hotel: recorded() };
    const now = new Map([
      ['cv', SOURCE],
      ['hotel', OTHER],
      ['restaurant', SOURCE],
    ]);
    const reached = touchedTemplates(
      ['templates/hotel/src/App.tsx'],
      [...now.keys()]
    ).slugs;
    assert.deepEqual(reached, ['hotel']);
    assert.deepEqual(staleTemplates(now, before), ['hotel', 'restaurant']);
  });
});

describe('emptyOutsideFrames', () => {
  const ORIGIN = 'http://127.0.0.1:4000';
  const main = { parentFrame: () => null };
  const inner = { parentFrame: () => main };

  /** What becomes of a request once emptyOutsideFrames has set up a page. */
  const answer = async (address, frame, isNavigation) => {
    let matches;
    let handle;
    await emptyOutsideFrames(
      { route: async (...args) => ([matches, handle] = args) },
      ORIGIN
    );
    if (!matches(new URL(address))) return 'untouched';
    return handle({
      request: () => ({
        frame: () => frame,
        isNavigationRequest: () => isNavigation,
      }),
      fulfill: response => response,
      fallback: () => 'loaded',
    });
  };

  it('opens an empty page in a frame that opens another site', async () => {
    assert.deepEqual(
      await answer('https://maps.example.com/embed', inner, true),
      { contentType: 'text/html', body: '' }
    );
  });

  it("loads the template's own images and fonts from another host", async () => {
    const font = 'https://fonts.example.com/inter.woff2';
    assert.equal(await answer(font, main, false), 'loaded');
  });

  it('loads the page itself, whatever its address', async () => {
    assert.equal(await answer('https://example.com/', main, true), 'loaded');
  });

  it("leaves the build's own pages and data addresses alone", async () => {
    assert.equal(await answer(`${ORIGIN}/demo`, inner, true), 'untouched');
    assert.equal(await answer('data:text/html,hi', inner, true), 'untouched');
  });
});

/**
 * A page as drawnProblem reads one: elements by tag, a loading state by the
 * attribute that says so, and text. `size` is a box's width and height.
 */
const el = (tag, children = [], { loading, size = 100, hidden } = {}) => ({
  nodeType: 1,
  childNodes: children.map(child =>
    typeof child === 'string' ? { nodeType: 3, data: child } : child
  ),
  matches: selector =>
    selector
      .split(', ')
      .some(one => one === tag || (loading && one === loading)),
  getBoundingClientRect: () => ({ width: size, height: size }),
  checkVisibility: () => !hidden,
});
const SPINNER = '[role="progressbar"]:not([aria-valuenow])';
const spinner = () => el('span', [], { loading: SPINNER });
const showing = (...children) => ({ body: el('body', children) });

describe('drawnProblem', () => {
  const nothing = /shows nothing/;
  const loading = /only its loading state/;

  it('takes a page with text, an image or a control as drawn', () => {
    assert.equal(drawnProblem(showing(el('div', [el('p', ['Hi'])]))), null);
    assert.equal(drawnProblem(showing(el('div', [el('img')]))), null);
    assert.equal(drawnProblem(showing(el('button'))), null);
  });

  it('refuses a page that is only a loading state, however it says so', () => {
    for (const mark of [
      SPINNER,
      'progress:not([value])',
      '[aria-busy="true"]',
    ]) {
      const part = el('div', [el('p', ['Loading'])], { loading: mark });
      assert.match(drawnProblem(showing(el('div', [part]))), loading);
    }
  });

  it('takes a page that draws around a loading state as drawn', () => {
    assert.equal(drawnProblem(showing(spinner(), el('p', ['Hi']))), null);
  });

  it('refuses an empty page, and one with nothing a visitor sees', () => {
    assert.match(drawnProblem(showing(el('div', ['\n  ']))), nothing);
    assert.match(drawnProblem(showing(el('script', ['go()']))), nothing);
    assert.match(
      drawnProblem(showing(el('p', ['For a reader'], { size: 1 }))),
      nothing
    );
    assert.match(
      drawnProblem(showing(el('p', ['Later'], { hidden: true }))),
      nothing
    );
  });
});

describe('waiting for a page', () => {
  /** A DevTools session, whose events the test sends. */
  const session = () => {
    const client = new EventEmitter();
    client.sent = [];
    client.send = async method => client.sent.push(method);
    client.start = (requestId, url) =>
      client.emit('Network.requestWillBeSent', { requestId, request: { url } });
    return client;
  };

  it('is held by a request until it ends, one way or the other', async () => {
    for (const end of ['Network.loadingFinished', 'Network.loadingFailed']) {
      const client = session();
      const network = await watchRequests(client);
      assert.deepEqual(client.sent, ['Network.enable']);
      client.start('1', '/api/demo/accounts');
      let ended = false;
      setTimeout(() => {
        ended = true;
        client.emit(end, { requestId: '1' });
      }, 120);
      await quietNetwork(network, { quiet: 10, most: 5000 });
      assert.ok(ended);
    }
  });

  it('fails on a request that never ends, naming it', async () => {
    const client = session();
    const network = await watchRequests(client);
    client.start('1', '/api/demo/accounts');
    await assert.rejects(
      quietNetwork(network, { quiet: 10, most: 60 }),
      err =>
        err instanceof CaptureError &&
        /never finished: \/api\/demo\/accounts/.test(err.message)
    );
  });

  it('fails on a page that never stops asking', async () => {
    const network = await watchRequests(session());
    await assert.rejects(
      quietNetwork(network, { quiet: 60_000, most: 10 }),
      /never stopped making requests/
    );
  });

  /**
   * A page that goes from its spinner to its content by `drawsAfter`, in
   * real time with no request open, as a slow computation does, or once the
   * clock is moved on.
   */
  const slowPage = ({ drawsAfter = Infinity, onSettle = false } = {}) => {
    const steps = [];
    const opened = Date.now();
    let settled = false;
    const isDrawn = () =>
      Date.now() - opened >= drawsAfter || (onSettle && settled);
    return {
      steps,
      page: {
        evaluate: async look =>
          look(showing(isDrawn() ? el('h1', ['Sign in']) : spinner())),
      },
      quiet: async () => steps.push('quiet'),
      settle: async () => {
        settled = true;
        steps.push(isDrawn() ? 'settle, drawn' : 'settle, loading');
      },
    };
  };

  it('waits out a slow computation, then moves the clock on once', async () => {
    const { page, steps, ...waits } = slowPage({ drawsAfter: 120 });
    await untilDrawn(page, { ...waits, most: 5000 });
    // The network again once it has drawn, for what drawing asked for.
    assert.deepEqual(steps, ['quiet', 'quiet', 'settle, drawn', 'quiet']);
  });

  it('gives an app that draws from a timer its timer', async () => {
    const { page, steps, ...waits } = slowPage({ onSettle: true });
    await untilDrawn(page, { ...waits, most: 20 });
    // Once to draw, then all of it again for the page that drew.
    const turn = ['quiet', 'quiet', 'settle, drawn', 'quiet'];
    assert.deepEqual(steps, [...turn, ...turn]);
  });

  it('takes a page that draws only as the clock moves on again', async () => {
    let turns = 0;
    await untilDrawn(
      {
        evaluate: async look =>
          look(showing(turns === 2 ? el('h1', ['Sign in']) : spinner())),
      },
      {
        quiet: async () => {},
        settle: async () => (turns += 1),
        most: 20,
      }
    );
    assert.equal(turns, 2);
  });

  it('fails on a page a timer sends back to its loading state', async () => {
    let isDrawn = true;
    await assert.rejects(
      untilDrawn(
        {
          evaluate: async look =>
            look(showing(isDrawn ? el('h1', ['Sign in']) : spinner())),
        },
        {
          quiet: async () => {},
          settle: async () => (isDrawn = false),
          most: 20,
        }
      ),
      /loading state/
    );
  });

  it('fails on a page that never leaves its loading state', async () => {
    const { page, ...waits } = slowPage();
    await assert.rejects(
      untilDrawn(page, { ...waits, most: 20 }),
      err => err instanceof CaptureError && /loading state/.test(err.message)
    );
  });
});

describe('a blank picture', () => {
  const WHITE = 0xffffffff;
  const picture = (painted, color) => {
    const pixels = new Uint32Array(100_000).fill(WHITE);
    pixels.fill(color, 500, 500 + painted);
    return pixels;
  };

  it('is one with next to nothing painted on its commonest color', () => {
    // A spinner alone, as the gallery once published.
    const spinnerAlone = paintedShare(picture(14, 0xffdbdbdb));
    assert.equal(spinnerAlone, 14 / 100_000);
    assert.match(blankProblem(spinnerAlone), /all but blank: 0\.014%/);
    assert.match(blankProblem(paintedShare(picture(0, 0))), /all but blank/);
  });

  it('is not a sparse page', () => {
    assert.equal(blankProblem(paintedShare(picture(660, 0xff000000))), null);
    assert.equal(blankProblem(PAINTED_MIN), null);
  });

  it('takes no notice of a shade a visitor would not see', () => {
    assert.equal(paintedShare(picture(5000, 0xfff8f8f8)), 0);
  });
});
