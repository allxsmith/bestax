/**
 * The demos' permanent host, as lib/demo-host.mjs lays it out (#3178): how a
 * demo's folder is made and copied, what a run builds, which Worker holds
 * what, and that no Worker is ever given something Cloudflare bills. The
 * builds and the deploy are docs/scripts/{publish,deploy}-demos.mjs.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';
import {
  DEPLOY_MARK,
  FILE_LIST,
  HOME,
  HOST_INDEX_URL,
  MOVED,
  PUBLISH_CODE,
  SPLITS,
  WORKER_FILES,
  copyDemo,
  demoFiles,
  demoHash,
  emptyIndex,
  handedProblems,
  hostSource,
  hostedDemo,
  hostedDemoUrl,
  indexAfter,
  movedProblems,
  pageFiles,
  prefixOf,
  publishPlan,
  readIndex,
  topFiles,
  waitsFor,
  workerConfig,
  workerName,
} from './lib/demo-host.mjs';
import { demoSlugProblem } from './lib/template-demos.mjs';
import { templatePaths, trackedTemplates } from './lib/templates.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const { slugs } = templatePaths(trackedTemplates(REPO));

const RECORD = {
  slug: 'crm',
  title: 'CRM',
  description: 'Deals.',
  pages: [
    { path: '/', title: 'Home' },
    { path: '/deals', title: 'Deals' },
    { path: '/deals?view=board#top', title: 'Board' },
    { path: '/deals/7/', title: 'A deal' },
  ],
};
const BUILD = [
  {
    path: 'index.html',
    content: Buffer.from(
      '<html><head></head><body><div id="root"></div></body></html>'
    ),
  },
  { path: 'assets/a b.js', content: Buffer.from('1') },
];
const text = ({ content }) => content.toString('utf8');
const find = (files, path) => files.find(file => file.path === path);

const entry = (n = 1) => ({
  source: String(n).padStart(16, '0'),
  build: String(n + 1).padStart(16, '0'),
  commit: 'a'.repeat(40),
  bestax: '5.88.0',
});
const indexOf = templates => ({ ...emptyIndex(), templates });

describe('a Worker of demos', () => {
  const configs = [null, ...new Set(slugs.map(slug => prefixOf(slug)))].map(
    prefix => workerConfig(prefix, '/files')
  );

  it('names files and routes, and nothing that runs or is billed', () => {
    for (const config of configs) {
      assert.deepEqual(Object.keys(config).sort(), [
        'assets',
        'compatibility_date',
        'name',
        'preview_urls',
        'routes',
        'workers_dev',
      ]);
      assert.deepEqual(Object.keys(config.assets).sort(), [
        'directory',
        'html_handling',
        'not_found_handling',
      ]);
      assert.equal(config.workers_dev, false);
      assert.equal(config.preview_urls, false);
    }
  });

  it("answers for its letter's paths, and the first one for the rest", () => {
    const routes = prefix =>
      workerConfig(prefix, '/files').routes.map(({ pattern }) => pattern);
    assert.deepEqual(routes('a'), ['templates.bestax.io/a*']);
    assert.deepEqual(routes(null), [
      'templates.bestax.io/*',
      'templates.bestax.io/demos.json',
    ]);
    assert.ok(
      configs.every(({ routes }) =>
        routes.every(({ zone_name }) => zone_name === 'bestax.io')
      )
    );
    assert.equal(workerName(null), HOME);
    assert.equal(workerName('co'), 'bestax-templates-co');
    assert.equal(new Set(configs.map(({ name }) => name)).size, configs.length);
  });

  it('holds a demo by its first letter, or the longest split it starts with', () => {
    assert.equal(prefixOf('crm'), 'c');
    assert.equal(prefixOf('comettrail', ['co', 'com', 's']), 'com');
    assert.equal(prefixOf('crm', ['co', 'com']), 'c');
    assert.equal(hostedDemo('crm'), 'https://templates.bestax.io/crm/');
    assert.equal(HOST_INDEX_URL, 'https://templates.bestax.io/demos.json');
    // The Worker for the host's root has no prefix to be mistaken for.
    assert.ok(SPLITS.every(prefix => /^[a-z0-9][a-z0-9-]+$/.test(prefix)));
  });

  it('has its own page for no demo, and stays out of search results', () => {
    const top = topFiles('a');
    assert.deepEqual(Object.keys(top), ['404.html', '_headers']);
    assert.match(top['404.html'], /href="https:\/\/bestax\.io\/templates"/);
    assert.match(top._headers, /^\/\*\n {2}X-Robots-Tag: noindex\n$/);
    assert.equal(
      topFiles(null)._redirects,
      '/ https://bestax.io/templates 302\n'
    );
  });
});

describe('an address that was published', () => {
  it('goes on to the one that replaced it, from its own Worker', () => {
    const moved = { gym: 'fitness', gone: null, crm: 'sales' };
    assert.equal(
      topFiles('g', moved)._redirects,
      '/gym /fitness/ 301\n/gym/* /fitness/:splat 301\n'
    );
    assert.equal(topFiles('f', moved)._redirects, undefined);
    assert.deepEqual(movedProblems(['fitness', 'sales'], moved), []);
    assert.deepEqual(movedProblems(['gym', 'sales'], moved), [
      '"gym" is a template, so it hasn\'t moved',
      '"gym" moved to "fitness", which is no template',
    ]);
  });

  it('is accounted for in this checkout', () => {
    assert.deepEqual(movedProblems(slugs, MOVED), []);
  });
});

describe("a demo's files", () => {
  it('are its build, with its links, a page for each address and the list', () => {
    const files = demoFiles(BUILD, RECORD);
    assert.deepEqual(files.map(({ path }) => path).sort(), [
      '404.html',
      'assets/a b.js',
      'deals.html',
      'deals/7.html',
      FILE_LIST,
      'index.html',
    ]);
    const html = text(find(files, 'index.html'));
    assert.match(html, /href="https:\/\/bestax\.io\/templates\/crm\.md"/);
    assert.equal(text(find(files, 'deals/7.html')), html);
    assert.deepEqual(JSON.parse(text(find(files, FILE_LIST))), {
      html,
      pages: ['404.html', 'deals.html', 'deals/7.html', 'index.html'],
      files: ['assets/a b.js'],
    });
  });

  it("refuse a build without its page, or with a file that's the demo's", () => {
    assert.throws(() => demoFiles(BUILD.slice(1), RECORD), /no index\.html/);
    for (const path of ['404.html', 'deals.html', FILE_LIST]) {
      const build = [...BUILD, { path, content: Buffer.from('x') }];
      assert.throws(
        () => demoFiles(build, RECORD),
        new RegExp(`has a ${path}`)
      );
    }
  });

  it('give every template a page each address answers from', () => {
    for (const slug of slugs) {
      const { pages } = JSON.parse(
        readFileSync(join(REPO, 'templates', slug, 'template.json'), 'utf8')
      );
      for (const file of pageFiles({ pages })) {
        assert.match(file, /^[\w.-]+(?:\/[\w.-]+)*\.html$/, slug);
      }
    }
  });
});

describe('a copy of a live demo', () => {
  const files = demoFiles(BUILD, RECORD);
  const at = { ...entry(), build: demoHash(files) };
  /** Reads `files` as the host serves them, with `changed` in their place. */
  const reader = (changed = {}) => {
    const asked = [];
    const read = async path => {
      asked.push(path);
      return path in changed ? changed[path] : find(files, path).content;
    };
    return { asked, read };
  };
  const copy = changed => copyDemo(at, reader(changed).read);

  it('is every file it lists, without asking for a page', async () => {
    const { asked, read } = reader();
    const copied = await copyDemo(at, read);
    assert.equal(demoHash(copied), at.build);
    assert.deepEqual(
      copied.map(({ path }) => path).sort(),
      files.map(({ path }) => path).sort()
    );
    assert.deepEqual(asked, [FILE_LIST, 'assets/a b.js']);
  });

  it('is refused when a file is missing or not the one the index has', async () => {
    assert.equal(await copy({ [FILE_LIST]: null }), null);
    assert.equal(await copy({ 'assets/a b.js': null }), null);
    assert.equal(await copy({ 'assets/a b.js': Buffer.from('2') }), null);
  });

  it('is refused when its list is none, or leaves its folder', async () => {
    for (const list of [
      'nothing',
      'null',
      '{"html":1,"pages":[],"files":[]}',
      '{"html":"","pages":[],"files":{}}',
      ...['../x', '/x', 'a/../../x', 'a//b', 'a\\\\b', './x', ''].map(
        path => `{"html":"","pages":["${path}"],"files":[]}`
      ),
      '{"html":"","pages":[],"files":["../x"]}',
      '{"html":"","pages":[],"files":[7]}',
    ]) {
      const { asked, read } = reader({ [FILE_LIST]: Buffer.from(list) });
      assert.equal(await copyDemo(at, read), null, list);
      assert.deepEqual(asked, [FILE_LIST], list);
    }
  });
});

describe('what a demo is built from', () => {
  const files = [{ path: 'a', mode: 0o644, content: Buffer.from('1') }];

  it('is its project, what its page says and the publishing code', () => {
    const source = hostSource(files, RECORD, ['code']);
    assert.match(source, /^[0-9a-f]{16}$/);
    assert.equal(
      hostSource(files, { ...RECORD, level: 'x' }, ['code']),
      source
    );
    for (const other of [
      hostSource([], RECORD, ['code']),
      hostSource(files, { ...RECORD, title: 'Sales' }, ['code']),
      hostSource(files, { ...RECORD, pages: [] }, ['code']),
      hostSource(files, RECORD, ['code 2']),
    ]) {
      assert.notEqual(other, source);
    }
  });

  it('names code that is there', () => {
    for (const path of PUBLISH_CODE)
      assert.ok(existsSync(join(REPO, path)), path);
  });
});

describe('what a run does', () => {
  const sources = {
    agency: entry(1).source,
    app: entry(2).source,
    crm: entry(3).source,
  };
  const live = indexOf({ agency: entry(1), app: entry(2), crm: entry(3) });

  it('builds what changed and copies the rest of its Worker', () => {
    assert.deepEqual(publishPlan({ ...sources, app: 'x' }, live), {
      build: ['app'],
      copy: ['agency'],
      prefixes: ['a'],
      lost: [],
    });
    assert.deepEqual(publishPlan({ ...sources, gym: 'x' }, live).build, [
      'gym',
    ]);
    assert.deepEqual(publishPlan(sources, live).prefixes, []);
  });

  it('builds everything when asked to, or without an index', () => {
    const everything = {
      build: ['agency', 'app', 'crm'],
      copy: [],
      prefixes: ['a', 'c'],
      lost: [],
    };
    assert.deepEqual(publishPlan(sources, live, { all: true }), everything);
    assert.deepEqual(publishPlan(sources, null), everything);
  });

  it("stops at a published demo that's gone without a word", () => {
    const left = { agency: sources.agency, app: sources.app };
    assert.deepEqual(publishPlan(left, live).lost, ['crm']);
    assert.deepEqual(publishPlan(left, live, { moved: { crm: 'app' } }), {
      build: [],
      copy: [],
      prefixes: ['c'],
      lost: [],
    });
  });

  it('puts a split letter in both its Workers', () => {
    const plan = publishPlan(sources, live, { all: true, splits: ['ap'] });
    assert.deepEqual(plan.prefixes, ['a', 'ap', 'c']);
  });
});

describe('the index', () => {
  it('gives a demo its address, and a template without one none', () => {
    const live = indexOf({ crm: entry() });
    assert.equal(hostedDemoUrl(live, 'crm'), hostedDemo('crm'));
    assert.equal(hostedDemoUrl(live, 'cv'), null);
    assert.equal(hostedDemoUrl(live, 'constructor'), null);
    assert.equal(hostedDemoUrl(null, 'crm'), null);
  });

  it('is read back only as one this host has', () => {
    const live = indexOf({ crm: entry() });
    assert.deepEqual(readIndex(JSON.stringify(live)), live);
    assert.equal(readIndex('<h1>No demo here</h1>'), null);
    assert.equal(readIndex('{}'), null);
    const other = { ...live, project: 'bestax-demos' };
    assert.equal(readIndex(JSON.stringify(other)), null);
  });
});

describe('the index after a Worker failed', () => {
  const sourcesOf = ({ templates }, slugs) =>
    Object.fromEntries(slugs.map(slug => [slug, templates[slug].source]));

  it('has the demos that Worker still serves, to be built again', () => {
    const live = indexOf({ agency: entry(1), crm: entry(2) });
    const index = indexOf({ agency: entry(5), crm: entry(6), cv: entry(7) });
    const after = indexAfter(index, live, ['c', null]);
    assert.deepEqual(after.templates.agency, entry(5));
    assert.equal(after.templates.crm.build, entry(2).build);
    assert.ok(!Object.hasOwn(after.templates, 'cv'));
    assert.deepEqual(readIndex(JSON.stringify(after)), after);
    // Built again whatever its source is by then, the old one too.
    for (const from of [
      index,
      { templates: { ...index.templates, ...live.templates } },
    ]) {
      const plan = publishPlan(
        { ...sourcesOf(index, ['agency']), ...sourcesOf(from, ['crm', 'cv']) },
        after
      );
      assert.deepEqual(plan.build, ['crm', 'cv']);
    }
  });

  it("still has a removed template's, though no other has its letter", () => {
    const live = indexOf({ admin: entry(1), quiz: entry(2) });
    const index = indexOf({ admin: entry(1) });
    const after = indexAfter(index, live, ['q']);
    const plan = publishPlan(sourcesOf(index, ['admin']), after, {
      moved: { quiz: 'admin' },
    });
    assert.deepEqual([plan.prefixes, plan.lost], [['q'], []]);
    assert.deepEqual(indexAfter(index, live, []), index);
  });
});

describe('a Worker waits', () => {
  const ready = slug => slug !== 'app';
  const up = slug => slug === 'fitness';

  it('for each of its own demos', () => {
    const slugs = ['agency', 'app', 'crm'];
    assert.deepEqual(waitsFor('a', slugs, { ready, up }), ['app']);
    assert.deepEqual(waitsFor('c', slugs, { ready, up }), []);
  });

  it('for the demo an address of its moved to', () => {
    const moved = {
      gym: 'fitness',
      garden: 'shop',
      gone: null,
      grid: 'gallery',
    };
    assert.deepEqual(waitsFor('g', [], { ready, up, moved }), ['shop']);
    assert.deepEqual(waitsFor('a', [], { ready, up, moved }), []);
  });
});

describe('what the build hands to the deploy', () => {
  const demo = [
    { path: 'index.html', content: Buffer.from('<p>') },
    { path: 'assets/a.js', content: Buffer.from('1') },
  ];
  const crm = { ...entry(), build: demoHash(demo) };
  const index = indexOf({ crm, gym: entry() });
  const file = (path, text = '') => ({ path, content: Buffer.from(text) });
  const good = [
    file('demos.json'),
    file(`c/${DEPLOY_MARK}`),
    ...demo.map(({ path, content }) => ({ path: `c/crm/${path}`, content })),
    file(`z/${DEPLOY_MARK}`),
    file('live.json'),
  ];

  it('is every demo of each Worker, as the index has it', () => {
    assert.deepEqual(handedProblems(good, index), []);
    assert.deepEqual(handedProblems([...good].reverse(), index), []);
  });

  it('is refused without an index, or with a file of any other kind', () => {
    assert.equal(
      handedProblems(good, null)[0],
      'demos.json is not a demo index'
    );
    for (const path of [
      'wrangler.json',
      'c/_headers',
      'c/_redirects',
      'c/404.html',
      'a/crm/index.html',
      'c/CRM/index.html',
      'c/../x/index.html',
      `cc/${DEPLOY_MARK}`,
      `-/${DEPLOY_MARK}`,
      `c/${DEPLOY_MARK}/x`,
    ]) {
      const problems = handedProblems([...good, file(path)], index);
      assert.deepEqual(problems, [`"${path}" is no demo's file`]);
    }
  });

  it("is refused when a demo is missing, or isn't the index's", () => {
    assert.deepEqual(handedProblems(good.slice(0, 2), index), [
      'crm is in the index and missing from its Worker',
    ]);
    const others = "crm's files aren't the ones the index has";
    assert.deepEqual(handedProblems(good.slice(0, 3), index), [others]);
    assert.deepEqual(handedProblems(good, indexOf({ gym: entry() })), [others]);
  });

  it('is refused when a Worker would hold too many files', () => {
    const many = count => {
      const files = Array.from({ length: count }, (_, i) => file(`${i}.js`));
      return handedProblems(
        files.map(({ path, content }) => ({ path: `c/crm/${path}`, content })),
        indexOf({ crm: { ...entry(), build: demoHash(files) } })
      );
    };
    assert.deepEqual(many(WORKER_FILES - 2), []);
    assert.match(
      many(WORKER_FILES - 1).join(),
      /bestax-templates-c Worker would hold 20001 files/
    );
  });

  it('marks a Worker with a name no demo can have', () => {
    assert.ok(demoSlugProblem(DEPLOY_MARK));
  });
});
