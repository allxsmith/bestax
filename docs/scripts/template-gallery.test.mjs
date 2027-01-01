/**
 * The template gallery: the pages plugins/templates.js adds and the data
 * each gets (plugins/template-gallery.mjs), and what the pages do with that
 * data in the browser (src/components/TemplateGallery/gallery.mjs): the
 * filters and their query string, the counts, the search, the sort, the
 * pages of results and the rails.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, describe, it, vi } from 'vitest';
import {
  PORT_MANIFEST,
  fixtureRepo,
  git,
  stage,
  writeFile,
  writeManifest,
  writePart,
} from '../../scripts/lib/template-fixture.mjs';
import { templateUsage } from '../../scripts/lib/template-imports.mjs';
import { CARD_PAGE, readTemplates } from '../../scripts/lib/templates.mjs';
import {
  checkDemoIndex,
  emptyDemoIndex,
} from '../../scripts/lib/template-demos.mjs';
import {
  checkShotIndex,
  emptyIndex,
  templateEntry,
} from '../../scripts/lib/template-shots.mjs';
import {
  COMPONENTS,
  DEMO_INDEX,
  SHOT_INDEX,
  buildGallery,
  customPiecesOf,
  demoOf,
  previewOf,
  readIndex,
  galleryProblems,
  labelsOf,
  lastUpdated,
  loadGallery,
  partsOf,
  relatedTo,
  rowOf,
} from '../plugins/template-gallery.mjs';
import {
  EMPTY_STATE,
  PAGE_SIZE,
  axisTiles,
  daysBefore,
  editDistance,
  facetCounts,
  filterFacets,
  filterRows,
  isFiltered,
  narrowestFilter,
  pageNumbers,
  paginate,
  parseQuery,
  rails,
  searchTest,
  searchWords,
  sortRows,
  toQuery,
  toggleValue,
  wordMatches,
} from '../src/components/TemplateGallery/gallery.mjs';
import {
  GALLERY,
  RESERVED_SLUGS,
} from '../src/components/TemplateGallery/paths.mjs';

const require = createRequire(import.meta.url);
const plugin = require('../plugins/templates.js');

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO = dirname(DOCS);

/**
 * A docs folder with no generated indexes, so a test reads none of the ones
 * a local capture or demo run leaves in docs/.
 */
const NO_INDEXES = { docs: mkdtempSync(join(tmpdir(), 'gallery-no-indexes-')) };

afterAll(() => rmSync(NO_INDEXES.docs, { recursive: true, force: true }));

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A fixture repo, removed after the test. */
function fixture(options) {
  const root = fixtureRepo(options);
  roots.push(root);
  return root;
}

/** A template in a fixture: its manifest and an App the scan can read. */
function addTemplate(root, slug, manifest) {
  writeManifest(root, slug, manifest);
  writeFile(
    root,
    `templates/${slug}/src/App.tsx`,
    "import { Card } from '@allxsmith/bestax-bulma';\n" +
      'export default function App() {\n  return <Card />;\n}\n'
  );
}

/* ---- the pages and their data ------------------------------------------- */

describe('the pages', () => {
  it('are the home, a page per carried kind and industry, and one per template', async () => {
    const { routes } = await loadGallery(REPO, NO_INDEXES);
    const { templates } = readTemplates(REPO);
    const paths = routes.map(route => route.path);
    assert.equal(new Set(paths).size, paths.length, 'no path twice');
    assert.equal(paths[0], GALLERY);
    for (const record of templates) {
      assert.ok(paths.includes(`${GALLERY}/${record.slug}`), record.slug);
      const [kind] = record.kind.split('/');
      assert.ok(paths.includes(`${GALLERY}/kind/${kind}`), record.kind);
      assert.ok(paths.includes(`${GALLERY}/kind/${record.kind}`), record.kind);
      for (const industry of record.industries) {
        assert.ok(paths.includes(`${GALLERY}/industry/${industry}`), industry);
      }
    }
    const carried = new Set(
      templates.flatMap(record => [record.kind, record.kind.split('/')[0]])
    );
    for (const path of paths.filter(p => p.startsWith(`${GALLERY}/kind/`))) {
      assert.ok(carried.has(path.slice(`${GALLERY}/kind/`.length)), path);
    }
    for (const route of routes) {
      const file = route.component.replace('@site/', '');
      assert.ok(existsSync(join(DOCS, `${file}.js`)), route.component);
    }
  });

  it('give the Blocks page its route once there is a part to show', async () => {
    const root = fixture();
    addTemplate(root, 'login');
    // A part with no project of its own has nothing to show.
    writePart(root, 'block:bare');
    stage(root);
    const none = await loadGallery(root, NO_INDEXES);
    assert.ok(!none.routes.some(route => route.path === `${GALLERY}/blocks`));
    assert.equal(none.routes[0].props.blocks, false);
    writePart(root, 'block:hero', {
      files: { 'preview/App.tsx': 'export default () => null;\n' },
    });
    stage(root);
    const { routes } = await loadGallery(root, NO_INDEXES);
    const blocks = routes.find(route => route.path === `${GALLERY}/blocks`);
    assert.equal(blocks.component, COMPONENTS.blocks);
    assert.deepEqual(
      blocks.props.blocks.map(part => part.id),
      ['block:hero']
    );
    assert.equal(routes[0].props.blocks, true);
  });

  it("list a template's custom pieces apart from its components", async () => {
    const root = fixture();
    writePart(root, 'block:hero', {
      fields: { title: 'Hero' },
      files: { 'preview/App.tsx': 'export default () => null;\n' },
    });
    writePart(root, 'block:bare', { fields: { title: 'Bare' } });
    writePart(root, 'scene:kit', { fields: { internal: true } });
    writePart(root, 'scene:sky', {
      fields: { title: 'Sky', scenes: ['kit'] },
      files: { 'preview/App.tsx': 'export default () => null;\n' },
    });
    addTemplate(root, 'login', {
      ...PORT_MANIFEST,
      blocks: ['hero', 'bare'],
      scenes: ['sky'],
    });
    writeFile(
      root,
      'templates/login/src/composites/Stars.tsx',
      'export const Stars = () => <button>Rate</button>;\n'
    );
    writeFile(root, 'templates/login/src/index.css', '.a { margin: 0; }\n');
    stage(root);
    const { routes } = await loadGallery(root, NO_INDEXES);
    const page = routes.find(route => route.path === `${GALLERY}/login`);
    const file = path =>
      `https://github.com/allxsmith/bestax/blob/main/templates/login/${path}`;
    assert.deepEqual(page.props.template.custom, [
      {
        key: 'blocks',
        label: 'Blocks',
        // Only a part with an entry on the Blocks page links to it.
        items: [
          { name: 'Bare' },
          { name: 'Hero', to: `${GALLERY}/blocks#block-hero` },
        ],
      },
      {
        key: 'scenes',
        label: 'Scenes',
        items: [{ name: 'Sky', to: `${GALLERY}/blocks#scene-sky` }],
      },
      {
        key: 'composites',
        label: 'Composites',
        items: [
          {
            name: 'src/composites/Stars.tsx',
            href: file('src/composites/Stars.tsx'),
          },
        ],
      },
      {
        key: 'styles',
        label: 'Custom styles',
        items: [
          {
            name: 'src/index.css',
            detail: '1 rule',
            href: file('src/index.css'),
          },
        ],
      },
      {
        key: 'controls',
        label: 'Hand-built controls',
        items: [{ name: '<button>', detail: '1 in src/composites/Stars.tsx' }],
      },
    ]);
    // The Blocks page names each entry's anchor.
    const blocks = routes.find(route => route.path === `${GALLERY}/blocks`);
    assert.deepEqual(
      blocks.props.blocks.map(part => part.slug),
      ['block-hero']
    );
    // A template with none lists no category.
    const none = {
      blocks: [],
      scenes: [],
      composites: [],
      styles: [],
      controls: [],
    };
    assert.deepEqual(customPiecesOf(none, 'login', new Map()), []);
  });

  it('give no page to a value no template carries', async () => {
    const root = fixture();
    addTemplate(root, 'login');
    stage(root);
    const { routes } = await loadGallery(root, NO_INDEXES);
    assert.deepEqual(
      routes.map(route => route.path),
      [
        GALLERY,
        `${GALLERY}/kind/app-screens`,
        `${GALLERY}/kind/app-screens/auth`,
        `${GALLERY}/login`,
      ]
    );
    assert.equal(routes[0].props.blocks, false);
  });

  it('open a landing page with its intro, its children and its rows', async () => {
    const root = fixture();
    addTemplate(root, 'login');
    addTemplate(root, 'shop', {
      ...PORT_MANIFEST,
      title: 'Shop',
      kind: 'store/storefront',
      industries: ['retail/grocery'],
    });
    stage(root);
    const { routes } = await loadGallery(root, NO_INDEXES);
    const page = path => routes.find(route => route.path === path);
    const store = page(`${GALLERY}/kind/store`);
    assert.equal(store.component, COMPONENTS.landing);
    const taxonomy = JSON.parse(
      readFileSync(join(REPO, 'templates/taxonomy.json'), 'utf8')
    );
    const intro = taxonomy.kinds.find(kind => kind.id === 'store').intro;
    assert.equal(store.props.intro, intro);
    assert.equal(store.props.parent, null);
    assert.deepEqual(store.props.children, [
      { value: 'store/storefront', label: 'Storefront', count: 1 },
    ]);
    assert.deepEqual(
      store.props.rows.map(row => row.slug),
      ['shop']
    );
    const storefront = page(`${GALLERY}/kind/store/storefront`);
    assert.deepEqual(storefront.props.parent, {
      value: 'store',
      label: 'Store',
    });
    assert.equal(storefront.props.label, 'Storefront');
    const grocery = page(`${GALLERY}/industry/retail/grocery`);
    assert.equal(grocery.props.axis, 'industry');
    assert.deepEqual(
      grocery.props.rows.map(row => row.slug),
      ['shop']
    );
  });

  it("hand a listing page each template's compact row, never its record", async () => {
    const { routes } = await loadGallery(REPO, NO_INDEXES);
    const home = routes[0];
    assert.equal(home.component, COMPONENTS.home);
    assert.match(home.props.today, /^\d{4}-\d{2}-\d{2}$/);
    const fields = [
      'slug',
      'title',
      'description',
      'kind',
      'industries',
      'facets',
      'featured',
      'added',
      'updated',
      'image',
      'tall',
      'words',
    ];
    for (const row of home.props.rows) {
      for (const field of Object.keys(row)) {
        assert.ok(fields.includes(field), `${row.slug}'s row has no ${field}`);
      }
      assert.ok(row.image.src && row.image.width && row.image.height);
    }
  });

  it("give a template's page its credit and links, but not the upstream's live site", async () => {
    const { routes } = await loadGallery(REPO, NO_INDEXES);
    const page = routes.find(route => route.path === `${GALLERY}/tropico`);
    assert.equal(page.component, COMPONENTS.template);
    const { template } = page.props;
    assert.equal(template.origin.type, 'ported');
    assert.ok(template.origin.copyright && template.origin.sourceSha);
    assert.ok(!('demo' in template.origin));
    const { demo } = readTemplates(REPO).templates.find(
      record => record.slug === 'tropico'
    ).origin;
    assert.ok(demo, 'the manifest names the live site');
    assert.ok(!JSON.stringify(page.props).includes(demo));
    assert.match(template.stackblitz, /^https:\/\/stackblitz\.com\//);
    assert.match(template.source, /templates\/tropico$/);
    assert.ok(template.pages.length > 1);
  });

  it('take the Uses facet and the components from the coverage scan', async () => {
    const { routes } = await loadGallery(REPO, NO_INDEXES);
    const { templates } = readTemplates(REPO);
    const home = routes[0].props;
    let components = 0;
    for (const record of templates) {
      const { uses, components: used } = await templateUsage(REPO, record.slug);
      const row = home.rows.find(r => r.slug === record.slug);
      assert.deepEqual(row.facets.uses ?? [], uses, record.slug);
      const page = routes.find(r => r.path === `${GALLERY}/${record.slug}`);
      assert.deepEqual(
        page.props.template.components.map(c => c.name),
        used.map(c => c.name)
      );
      for (const { name, page: api } of page.props.template.components) {
        components++;
        const file = join(DOCS, 'docs', 'api', api);
        const leaf = api.split('/').pop();
        assert.ok(
          existsSync(`${file}.md`) || existsSync(join(file, `${leaf}.md`)),
          `${name}'s API page, /docs/api/${api}`
        );
        assert.ok(row.words.split(' ').includes(name), `${name} is searched`);
      }
    }
    assert.ok(components > 0, 'the templates use components');
  });

  it('give each collection a page with its templates, and list them at home', async () => {
    const { routes } = await loadGallery(REPO, NO_INDEXES);
    const { collections } = readTemplates(REPO);
    assert.ok(collections.length > 0);
    for (const collection of collections) {
      const page = routes.find(
        route => route.path === `${GALLERY}/collections/${collection.id}`
      );
      assert.equal(page.component, COMPONENTS.collection);
      assert.equal(page.props.intro, collection.intro);
      assert.deepEqual(
        page.props.rows.map(row => row.slug).sort(),
        [...collection.templates].sort()
      );
    }
    assert.deepEqual(
      routes[0].props.collections,
      collections.map(({ id, title, description, templates }) => ({
        id,
        title,
        description,
        count: templates.length,
      }))
    );
  });

  it('hand every page the labels without the intros', async () => {
    const { labels } = await loadGallery(REPO, NO_INDEXES);
    assert.ok(!JSON.stringify(labels).includes('"intro"'));
    const store = labels.kinds.find(kind => kind.id === 'store');
    assert.ok(store.children.some(child => child.id === 'storefront'));
  });

  it('stop the build on a manifest that breaks its rules', async () => {
    const root = fixture();
    writeManifest(root, 'login', { ...PORT_MANIFEST, kind: 'nope' });
    stage(root);
    await assert.rejects(
      loadGallery(root, NO_INDEXES),
      /failed their checks:\n {2}templates\/login\/template\.json: `kind` is "nope"/
    );
  });

  it("name the reader's problems and the gallery's in one build", async () => {
    const root = fixture();
    addTemplate(root, 'login', { ...PORT_MANIFEST, kind: 'nope' });
    addTemplate(root, 'kind');
    stage(root);
    const error = await loadGallery(root).catch(err => err);
    assert.match(
      error.message,
      /templates\/login\/template\.json: `kind` is "nope"/
    );
    assert.match(error.message, /templates\/kind: \/templates\/kind is where/);
    assert.doesNotMatch(error.message, /test:scripts/);
  });

  it('stop the build on a slug a kind of page takes', async () => {
    const root = fixture();
    addTemplate(root, 'kind');
    stage(root);
    await assert.rejects(
      loadGallery(root, NO_INDEXES),
      /templates\/kind: \/templates\/kind is where/
    );
  });

  it('stop the build on a manifest that claims the accessibility scan', async () => {
    const root = fixture();
    addTemplate(root, 'login', {
      ...PORT_MANIFEST,
      accessibility: ['a11y-scan', 'rtl'],
    });
    stage(root);
    await assert.rejects(
      loadGallery(root, NO_INDEXES),
      /templates\/login\/template\.json: `accessibility` lists "a11y-scan", which only the scan/
    );
  });

  it("keep each kind of page's path in RESERVED_SLUGS", async () => {
    const { routes } = await loadGallery(REPO, NO_INDEXES);
    for (const route of routes) {
      if (route.component === COMPONENTS.template || route.path === GALLERY) {
        continue;
      }
      const word = route.path.slice(GALLERY.length + 1).split('/')[0];
      assert.ok(RESERVED_SLUGS.includes(word), route.path);
    }
  });

  it('refuse a facet whose id the query string keeps', () => {
    const taxonomy = {
      kinds: [],
      industries: [],
      facets: [{ id: 'sort', label: 'Sort', values: [] }],
    };
    assert.match(
      galleryProblems(taxonomy, []).join('\n'),
      /facet "sort" would share its query string key/
    );
    assert.deepEqual(
      galleryProblems({ ...taxonomy, facets: [{ id: 'style' }] }, []),
      []
    );
  });
});

describe('the plugin', () => {
  it('adds a route per page, sharing one labels module, with no global data', async () => {
    const instance = plugin({ siteDir: DOCS, baseUrl: '/' });
    assert.equal(instance.name, plugin.NAME);
    // The content the plugin loads, without the local indexes.
    const content = await plugin.loadTemplates(REPO, NO_INDEXES.docs);
    const created = new Map();
    const routes = [];
    const actions = {
      createData: async (name, text) => {
        created.set(name, text);
        return `/generated/${name}`;
      },
      addRoute: route => routes.push(route),
      setGlobalData: () => assert.fail('the gallery sets no global data'),
    };
    await instance.contentLoaded({ content, actions });
    assert.deepEqual([...created.keys()], ['labels.json']);
    assert.deepEqual(JSON.parse(created.get('labels.json')), content.labels);
    assert.deepEqual(
      routes,
      content.routes.map(route => ({
        path: route.path,
        component: route.component,
        modules: { labels: '/generated/labels.json' },
        props: route.props,
        exact: true,
      }))
    );
    assert.deepEqual(instance.getPathsToWatch(), [
      join(REPO, 'templates', '*.json'),
      join(REPO, 'templates', '*', 'template.json'),
      join(REPO, 'templates', '*', 'src', '**'),
      join(REPO, 'templates', '_*', '**'),
      join(DOCS, SHOT_INDEX),
      join(DOCS, DEMO_INDEX),
    ]);
  });

  it('puts the paths under the base URL', async () => {
    const instance = plugin({ siteDir: DOCS, baseUrl: '/site/' });
    const content = {
      labels: {},
      routes: [{ path: '/templates/x', component: 'c', props: {} }],
    };
    const routes = [];
    await instance.contentLoaded({
      content,
      actions: { createData: async () => 'l', addRoute: r => routes.push(r) },
    });
    assert.equal(routes[0].path, '/site/templates/x');
  });
});

describe('the build side', () => {
  const record = (slug, fields = {}) => ({
    slug,
    dir: `templates/${slug}`,
    title: slug,
    description: `${slug}.`,
    kind: 'store/storefront',
    industries: [],
    tags: [],
    featured: false,
    added: '2026-10-01',
    facets: { pages: ['one-page'], uses: [] },
    pages: [{ path: '/', title: 'Home' }],
    origin: { type: 'original', author: { name: 'bestax' } },
    ...fields,
  });

  it('leaves the empty fields out of a row, and takes in what a template uses', () => {
    const row = rowOf(record('a'), { updated: '2026-11-01' });
    assert.deepEqual(Object.keys(row).sort(), [
      'added',
      'description',
      'facets',
      'image',
      'kind',
      'slug',
      'title',
      'updated',
    ]);
    assert.deepEqual(row.facets, { pages: ['one-page'] });
    assert.equal(row.updated, '2026-11-01');
    assert.equal(rowOf(record('a')).updated, '2026-10-01');
    assert.equal(
      rowOf(record('a'), { updated: '2026-09-20' }).updated,
      '2026-10-01',
      'never before the day it was added'
    );
    const used = rowOf(record('a', { tags: ['shop'], featured: true }), {
      usage: { uses: ['charts'], components: [{ name: 'Card' }] },
    });
    assert.deepEqual(used.facets.uses, ['charts']);
    assert.equal(used.words, 'shop Card');
    assert.equal(used.featured, true);
  });

  it('relates templates by kind first, then industry, and not at all by nothing', () => {
    const me = record('me', { industries: ['retail/grocery'] });
    const others = [
      record('same-kind'),
      record('same-parent', { kind: 'store/cart' }),
      record('same-industry', {
        kind: 'blog/blog',
        industries: ['retail/grocery'],
      }),
      record('stranger', { kind: 'blog/blog' }),
    ];
    assert.deepEqual(
      relatedTo(me, [me, ...others]).map(r => r.slug),
      ['same-kind', 'same-parent', 'same-industry']
    );
    assert.deepEqual(
      relatedTo(me, [me, ...others], 1).map(r => r.slug),
      ['same-kind']
    );
  });

  it('builds the routes from records, with the usage the scan gives', () => {
    const taxonomy = JSON.parse(
      readFileSync(join(REPO, 'templates/taxonomy.json'), 'utf8')
    );
    const { routes } = buildGallery({
      taxonomy,
      templates: [record('a', { pages: [{ path: '/', title: 'Home' }] })],
      usage: new Map([
        [
          'a',
          { uses: [], components: [{ name: 'Card', page: 'components/card' }] },
        ],
      ]),
      updated: new Map(),
      today: '2026-12-01',
    });
    const page = routes.find(route => route.path === `${GALLERY}/a`);
    assert.deepEqual(page.props.template.components, [
      { name: 'Card', page: 'components/card' },
    ]);
    assert.deepEqual(page.props.related, []);
    assert.equal(page.props.template.scan, null, 'no scan, no result');
    assert.ok(!routes[0].props.rows[0].facets.accessibility);
    const scanned = buildGallery({
      taxonomy,
      templates: [
        record('a', {
          pages: [{ path: '/', title: 'Home' }],
          facets: { accessibility: ['rtl'] },
        }),
      ],
      usage: new Map(),
      updated: new Map(),
      scans: new Map([['a', true]]),
      today: '2026-12-01',
    }).routes;
    assert.deepEqual(scanned[0].props.rows[0].facets.accessibility, [
      'a11y-scan',
      'rtl',
    ]);
    assert.equal(
      scanned.find(route => route.path === `${GALLERY}/a`).props.template.scan,
      true
    );
    assert.deepEqual(labelsOf(taxonomy), labelsOf(taxonomy));
  });

  it('dates a template by the latest change to what its project is made of', () => {
    const taxonomy = JSON.parse(
      readFileSync(join(REPO, 'templates/taxonomy.json'), 'utf8')
    );
    const rowFor = (parts, updated) =>
      buildGallery({
        taxonomy,
        templates: [
          record('a', { pages: [{ path: '/', title: 'Home' }], parts }),
        ],
        usage: new Map(),
        updated: new Map(updated),
        today: '2026-12-01',
      }).routes[0].props.rows[0].updated;
    const dates = [
      ['templates/a', '2026-10-05'],
      ['templates/_base', '2026-10-09'],
      ['templates/_blocks/hero', '2026-11-02'],
      ['templates/_blocks/other', '2026-11-20'],
    ];
    assert.equal(rowFor(['block:hero'], dates), '2026-11-02');
    assert.equal(rowFor([], dates), '2026-10-09');
    assert.equal(
      rowFor(undefined, [['templates/a', '2026-10-05']]),
      '2026-10-05'
    );
  });
});

describe('the screenshots and demos', () => {
  const HEX = 'a'.repeat(16);
  const image = (slug, n, width, height) => ({
    file: `${slug}/${String(n).repeat(16).slice(0, 16)}.webp`,
    width,
    height,
  });
  const shot = (slug, path, viewport, scheme, n) => ({
    path,
    viewport,
    scheme,
    full: image(slug, n, 1440, 900),
    card: image(slug, n + 1, 720, 450),
  });
  const record = {
    slug: 'tropico',
    scheme: 'both',
    pages: [
      { path: '/', title: 'Home' },
      { path: '/#/fruits', title: 'Fruits' },
      { path: '/#/contact', title: 'Contact' },
    ],
  };
  const shots = {
    ...emptyIndex('/template-shots/'),
    templates: {
      tropico: templateEntry({ commit: 'c', bestax: '5.0.0', source: HEX }, [
        shot('tropico', '/', 'desktop', 'light', 1),
        shot('tropico', '/', 'desktop', 'dark', 3),
        shot('tropico', '/', 'phone', 'light', 5),
        shot('tropico', '/', 'tall', 'light', 7),
        shot('tropico', '/#/fruits', 'desktop', 'light', 2),
      ]),
    },
  };

  it('give the Blocks page each part, its capture and who uses it', () => {
    const parts = [
      {
        id: 'scene:sky',
        kind: 'scene',
        name: 'sky',
        title: 'Sky',
        description: 'A sky.',
      },
      {
        id: 'block:hero',
        kind: 'block',
        name: 'hero',
        title: 'Hero',
        description: 'A hero.',
      },
      {
        id: 'block:footer',
        kind: 'block',
        name: 'footer',
        title: 'Footer',
        description: 'A footer.',
      },
    ];
    const index = {
      ...shots,
      templates: {
        ...shots.templates,
        'block-hero': templateEntry(
          { commit: 'c', bestax: '5.0.0', source: HEX },
          [
            shot('block-hero', '/', 'desktop', 'light', 1),
            shot('block-hero', '/', 'desktop', 'dark', 3),
          ]
        ),
      },
    };
    assert.deepEqual(checkShotIndex(index), []);
    const records = [
      { slug: 'b', title: 'Bakery', parts: ['block:hero'] },
      { slug: 'a', title: 'Agency', parts: ['block:hero', 'scene:sky'] },
    ];
    const { blocks, scenes } = partsOf(parts, records, index);
    assert.deepEqual(
      blocks.map(part => part.id),
      ['block:footer', 'block:hero']
    );
    const hero = blocks[1];
    assert.equal(
      hero.preview.light.src,
      `/template-shots/${image('block-hero', 2, 1, 1).file}`
    );
    assert.equal(
      hero.preview.dark.src,
      `/template-shots/${image('block-hero', 4, 1, 1).file}`
    );
    assert.deepEqual(hero.templates, [
      { title: 'Agency', path: `${GALLERY}/a` },
      { title: 'Bakery', path: `${GALLERY}/b` },
    ]);
    assert.equal(blocks[0].preview, null);
    assert.deepEqual(blocks[0].templates, []);
    assert.deepEqual(
      scenes.map(part => part.id),
      ['scene:sky']
    );
    assert.equal(scenes[0].preview, null);
    // A scene's card shows the scene alone, where its preview has that page.
    const withCard = {
      ...index,
      templates: {
        ...index.templates,
        'scene-sky': templateEntry(
          { commit: 'c', bestax: '5.0.0', source: HEX },
          [
            shot('scene-sky', '/', 'desktop', 'light', 1),
            shot('scene-sky', '/', 'desktop', 'dark', 3),
            shot('scene-sky', CARD_PAGE, 'desktop', 'light', 5),
            shot('scene-sky', CARD_PAGE, 'desktop', 'dark', 7),
          ]
        ),
      },
    };
    assert.deepEqual(checkShotIndex(withCard), []);
    const sky = partsOf(parts, records, withCard).scenes[0];
    assert.equal(
      sky.preview.light.src,
      `/template-shots/${image('scene-sky', 6, 1, 1).file}`
    );
    assert.equal(
      sky.preview.dark.src,
      `/template-shots/${image('scene-sky', 8, 1, 1).file}`
    );
    // Without an index, no part has a capture.
    assert.equal(partsOf(parts, records).blocks[1].preview, null);
  });

  it('take each picture from the screenshot index', () => {
    assert.deepEqual(checkShotIndex(shots), []);
    const preview = previewOf(record, shots);
    const at = file => `/template-shots/${file}`;
    assert.equal(preview.card.src, at(image('tropico', 2, 1, 1).file));
    assert.deepEqual(preview.full, {
      src: at(image('tropico', 1, 1, 1).file),
      width: 1440,
      height: 900,
    });
    assert.equal(preview.tall.src, at(image('tropico', 8, 1, 1).file));
    assert.equal(
      preview.social.src,
      '/img/templates/tropico.jpg',
      'a link unfurls with the JPEG, which every site shows'
    );
    assert.deepEqual(
      preview.views.map(view => [view.viewport, view.scheme]),
      [
        ['desktop', 'light'],
        ['desktop', 'dark'],
        ['phone', 'light'],
      ]
    );
    assert.deepEqual(
      preview.pages.map(page => page.path),
      ['/', '/#/fruits'],
      'a page with no capture has no picture'
    );
  });

  it('take the card and the preview from the page the manifest names', () => {
    const preview = previewOf({ ...record, card: '/#/fruits' }, shots);
    assert.deepEqual(preview.page, { path: '/#/fruits', title: 'Fruits' });
    assert.deepEqual(previewOf(record, shots).page, {
      path: '/',
      title: 'Home',
    });
    const at = file => `/template-shots/${file}`;
    // The fruits page has a desktop capture in light only, and no tall one.
    assert.equal(preview.card.src, at(image('tropico', 3, 1, 1).file));
    assert.equal(preview.full.src, at(image('tropico', 2, 1, 1).file));
    assert.equal(preview.tall, null);
    assert.deepEqual(
      preview.views.map(view => [view.viewport, view.scheme]),
      [['desktop', 'light']]
    );
    assert.deepEqual(
      preview.pages.map(page => page.path),
      ['/', '/#/fruits']
    );
  });

  it("read only the index's own entries, so no slug finds an inherited one", () => {
    const preview = previewOf({ ...record, slug: 'constructor' }, shots);
    assert.equal(preview.card.src, '/img/templates/constructor.jpg');
    assert.deepEqual(preview.views, []);
  });

  it("fall back to the docs' screenshot for a template the index lacks", () => {
    for (const index of [null, { ...shots, templates: {} }]) {
      const preview = previewOf(record, index);
      assert.equal(preview.card.src, '/img/templates/tropico.jpg');
      assert.equal(preview.full, preview.card);
      assert.equal(preview.tall, null);
      assert.deepEqual(preview.views, []);
      assert.deepEqual(preview.pages, []);
    }
  });

  it("take each template's demo from the demo index, page by page", () => {
    const demos = {
      ...emptyDemoIndex(),
      templates: {
        tropico: { source: HEX, build: HEX, commit: 'c', bestax: '5.0.0' },
      },
    };
    assert.deepEqual(checkDemoIndex(demos), []);
    const demo = demoOf('tropico', demos);
    assert.equal(demo, 'https://templates.bestax.io/tropico/');
    assert.equal(demoOf('cv', demos), null);
    assert.equal(demoOf('tropico', null), null);
    const taxonomy = JSON.parse(
      readFileSync(join(REPO, 'templates/taxonomy.json'), 'utf8')
    );
    const { routes } = buildGallery({
      taxonomy,
      templates: [
        {
          ...record,
          dir: 'templates/tropico',
          title: 'Tropico',
          description: 'A shop.',
          kind: 'store/storefront',
          industries: [],
          tags: [],
          accessibility: [],
          featured: false,
          added: '2026-10-01',
          origin: { type: 'original', author: { name: 'bestax' } },
          facets: {},
        },
      ],
      usage: new Map(),
      updated: new Map(),
      shots,
      demos,
      today: '2026-12-01',
    });
    const page = routes.find(route => route.path === `${GALLERY}/tropico`);
    assert.equal(page.props.template.demo, demo);
    assert.deepEqual(
      page.props.template.pages.map(p => p.url),
      [demo, `${demo}#/fruits`, `${demo}#/contact`]
    );
    assert.equal(routes[0].props.rows[0].tall.width, 720);
  });

  it('read an index when the build has one, and leave out a bad one with a warning', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gallery-index-'));
    roots.push(dir);
    const file = join(dir, 'index.json');
    const warnings = [];
    const warn = text => warnings.push(text);
    assert.equal(readIndex(file, checkShotIndex, warn), null);
    writeFileSync(file, JSON.stringify(shots));
    assert.deepEqual(readIndex(file, checkShotIndex, warn), shots);
    assert.deepEqual(warnings, [], 'a good index or none warns of nothing');
    writeFileSync(file, JSON.stringify({ ...shots, version: 99 }));
    assert.equal(readIndex(file, checkShotIndex, warn), null);
    assert.match(
      warnings.pop(),
      /is not the index the gallery reads, so the gallery builds without it:\n {2}the index's version is 99/
    );
    writeFileSync(file, '{ not json');
    assert.equal(readIndex(file, checkShotIndex, warn), null);
    assert.match(warnings.pop(), /it is not valid JSON/);
    // A path the build can't read is no absence: it warns too.
    const under = join(file, 'index.json');
    assert.equal(readIndex(under, checkShotIndex, warn), null);
    assert.match(
      warnings.pop(),
      /can't be read, so the gallery builds without it/
    );
    assert.deepEqual(warnings, []);
  });

  it('build with the fallbacks when a fetched index is bad', async () => {
    const docs = mkdtempSync(join(tmpdir(), 'gallery-bad-index-'));
    roots.push(docs);
    mkdirSync(join(docs, dirname(SHOT_INDEX)), { recursive: true });
    writeFileSync(
      join(docs, SHOT_INDEX),
      JSON.stringify({ ...shots, version: 99 })
    );
    writeFileSync(join(docs, DEMO_INDEX), '{ not json');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { routes } = await loadGallery(REPO, { docs });
    assert.equal(warn.mock.calls.length, 2, 'one warning per bad index');
    const tropico = routes.find(route => route.path === `${GALLERY}/tropico`);
    assert.equal(
      tropico.props.template.preview.card.src,
      '/img/templates/tropico.jpg'
    );
    assert.equal(tropico.props.template.demo, null);
  });

  it('read both indexes from where the docs build keeps them', async () => {
    const docs = mkdtempSync(join(tmpdir(), 'gallery-docs-'));
    roots.push(docs);
    mkdirSync(join(docs, dirname(SHOT_INDEX)), { recursive: true });
    writeFileSync(
      join(docs, SHOT_INDEX),
      JSON.stringify({ ...emptyIndex('/template-shots/'), templates: {} })
    );
    writeFileSync(
      join(docs, DEMO_INDEX),
      JSON.stringify({
        ...emptyDemoIndex(),
        templates: {
          login: { source: HEX, build: HEX, commit: 'c', bestax: '5.0.0' },
        },
      })
    );
    const { routes } = await loadGallery(REPO, { docs });
    const login = routes.find(route => route.path === `${GALLERY}/login`);
    assert.equal(
      login.props.template.demo,
      'https://templates.bestax.io/login/'
    );
    const cv = routes.find(route => route.path === `${GALLERY}/cv`);
    assert.equal(cv.props.template.demo, null);
  });
});

describe('lastUpdated', () => {
  const commit = (root, date, message) =>
    execFileSync(
      'git',
      [
        '-C',
        root,
        '-c',
        'user.name=t',
        '-c',
        'user.email=t@example.com',
        'commit',
        '--quiet',
        '-m',
        message,
      ],
      {
        env: {
          ...process.env,
          GIT_AUTHOR_DATE: `${date}T12:00:00Z`,
          GIT_COMMITTER_DATE: `${date}T12:00:00Z`,
        },
      }
    );

  it("reads each folder's last change, its manifest's included", () => {
    const root = fixture();
    commit(root, '2026-01-01', 'taxonomy');
    writeFile(root, 'templates/a/index.html', '<p>a</p>');
    writeFile(root, 'templates/b/index.html', '<p>b</p>');
    stage(root);
    commit(root, '2026-02-01', 'add');
    writeFile(root, 'templates/a/index.html', '<p>a2</p>');
    stage(root);
    commit(root, '2026-03-01', 'change a');
    writeManifest(root, 'b', { ...PORT_MANIFEST, tags: ['new'] });
    stage(root);
    commit(root, '2026-04-01', 'retag b');
    const dates = lastUpdated(root);
    assert.equal(dates.get('templates/a'), '2026-03-01');
    // The manifest names the packages and parts b ships, so it counts.
    assert.equal(dates.get('templates/b'), '2026-04-01');
  });

  it("reads a part's and the base's changes by their own folders", () => {
    const root = fixture();
    writeFile(root, 'templates/a/index.html', '<p>a</p>');
    stage(root);
    commit(root, '2026-02-01', 'add');
    writeFile(root, 'templates/_blocks/hero/src/index.tsx', 'x');
    writeFile(root, 'templates/_base/tsconfig.json', '{}');
    stage(root);
    commit(root, '2026-03-01', 'a block and the base');
    const dates = lastUpdated(root);
    assert.equal(dates.get('templates/_blocks/hero'), '2026-03-01');
    assert.equal(dates.get('templates/_base'), '2026-03-01');
    assert.equal(dates.get('templates/a'), '2026-02-01');
  });

  it("reads a file whose name is not ASCII as its folder's change", () => {
    const root = fixture();
    writeFile(root, 'templates/a/index.html', '<p>a</p>');
    stage(root);
    commit(root, '2026-02-01', 'add');
    writeFile(root, 'templates/a/café.txt', 'menu');
    stage(root);
    commit(root, '2026-03-01', 'add the menu');
    assert.equal(lastUpdated(root).get('templates/a'), '2026-03-01');
  });

  it('gives nothing in a shallow clone, which has no history to read', () => {
    const root = fixture();
    writeFile(root, 'templates/a/index.html', '<p>a</p>');
    stage(root);
    commit(root, '2026-02-01', 'add');
    writeFile(root, 'templates/a/index.html', '<p>a2</p>');
    stage(root);
    commit(root, '2026-03-01', 'change');
    const clone = mkdtempSync(join(tmpdir(), 'shallow-'));
    roots.push(clone);
    git(clone, 'clone', '--quiet', '--depth', '1', `file://${root}`, '.');
    assert.equal(lastUpdated(clone).size, 0);
  });
});

/* ---- the browser side ---------------------------------------------------- */

const LABELS = {
  kinds: [
    {
      id: 'store',
      label: 'Store',
      description: 'A shop.',
      children: [
        { id: 'storefront', label: 'Storefront', description: 'Shop.' },
        { id: 'cart', label: 'Cart and checkout', description: 'Pay.' },
      ],
    },
    {
      id: 'event',
      label: 'Event and invitation',
      description: 'An event.',
      children: [{ id: 'wedding', label: 'Wedding', description: 'Vows.' }],
    },
    { id: 'blog', label: 'Blog', description: 'Posts.', children: [] },
  ],
  industries: [
    {
      id: 'retail',
      label: 'Retail',
      description: 'Shops.',
      children: [
        { id: 'grocery', label: 'Grocery', description: 'Food.' },
        { id: 'fashion', label: 'Fashion', description: 'Clothes.' },
      ],
    },
  ],
  facets: [
    {
      id: 'scheme',
      label: 'Color scheme',
      description: 'Schemes.',
      values: [
        { id: 'light', label: 'Light', description: 'Light.' },
        { id: 'dark', label: 'Dark', description: 'Dark.' },
      ],
    },
    {
      id: 'level',
      label: 'Level',
      description: 'Levels.',
      values: [
        { id: 'starter', label: 'Starter', description: 'One screen.' },
        { id: 'complete', label: 'Complete', description: 'A site.' },
      ],
    },
    {
      id: 'uses',
      label: 'Uses',
      description: 'Uses.',
      values: [{ id: 'charts', label: 'bestax-charts', description: 'C.' }],
    },
  ],
};

const FACETS = filterFacets(LABELS);

const row = (slug, fields = {}) => ({
  slug,
  title: slug[0].toUpperCase() + slug.slice(1),
  description: `The ${slug} template.`,
  kind: 'store/storefront',
  facets: { scheme: ['light'], level: ['complete'] },
  added: '2026-10-01',
  updated: '2026-10-01',
  image: { src: `/img/${slug}.jpg`, width: 16, height: 10 },
  ...fields,
});

const ROWS = [
  row('tropico', {
    industries: ['retail/grocery'],
    words: 'shop testimonials Carousel',
    added: '2026-10-20',
    updated: '2026-11-15',
  }),
  row('boutique', {
    industries: ['retail/fashion'],
    facets: { scheme: ['dark'], level: ['complete'], uses: ['charts'] },
    added: '2026-11-25',
  }),
  row('checkout', {
    kind: 'store/cart',
    facets: { scheme: ['light', 'dark'], level: ['starter'] },
    featured: true,
    added: '2026-09-01',
  }),
  row('wedding', {
    kind: 'event/wedding',
    facets: { scheme: ['light'], level: ['starter'] },
    added: '2026-11-30',
  }),
];

const state = (fields = {}) => ({ ...EMPTY_STATE, ...fields });
const slugs = rows => rows.map(r => r.slug);
const INDEX = searchWords(ROWS, LABELS);
const everything = () => true;

describe('the query string', () => {
  it('holds a state, leaving the defaults out and keeping `/` readable', () => {
    const picked = state({
      q: 'fruit shop',
      sort: 'newest',
      page: 2,
      filters: { kind: ['store/storefront', 'event'], scheme: ['dark'] },
    });
    const query = toQuery(picked, FACETS);
    assert.equal(
      query,
      '?q=fruit%20shop&kind=store/storefront&kind=event&scheme=dark&sort=newest&page=2'
    );
    assert.deepEqual(parseQuery(query, FACETS), {
      ...picked,
      filters: { kind: ['store/storefront', 'event'], scheme: ['dark'] },
    });
    assert.equal(toQuery(EMPTY_STATE, FACETS), '');
  });

  it('keeps the filters in the panel order whatever order the link gives', () => {
    const parsed = parseQuery('?scheme=dark&kind=event&kind=store', FACETS);
    assert.deepEqual(parsed.filters, {
      kind: ['store', 'event'],
      scheme: ['dark'],
    });
  });

  it('drops what it does not know, so an old link still opens', () => {
    assert.deepEqual(
      parseQuery('?kind=nope&scheme=dark&sort=popular&page=0&tags=x', FACETS),
      state({ filters: { scheme: ['dark'] } })
    );
    assert.equal(parseQuery('?page=abc', FACETS).page, 1);
    assert.equal(parseQuery('?page=3', FACETS).page, 3);
    assert.equal(parseQuery('?sort=title', FACETS).sort, 'title');
  });

  it('reads the plus a form writes for a space', () => {
    assert.equal(parseQuery('?q=fruit+shop', FACETS).q, 'fruit shop');
  });

  it('leaves out the filters a landing page omits', () => {
    const facets = filterFacets(LABELS, { omit: ['kind'] });
    assert.ok(!facets.some(facet => facet.id === 'kind'));
    assert.deepEqual(parseQuery('?kind=store', facets).filters, {});
  });

  it('starts over on page 1 when a value is picked or dropped', () => {
    const picked = toggleValue(state({ page: 3 }), 'scheme', 'dark');
    assert.deepEqual(picked, state({ filters: { scheme: ['dark'] } }));
    assert.deepEqual(toggleValue(picked, 'scheme', 'dark'), state());
    assert.ok(isFiltered(picked));
    assert.deepEqual(
      toggleValue(toggleValue(picked, 'scheme', 'light'), 'scheme', 'dark')
        .filters,
      { scheme: ['light'] },
      'unpicking one value keeps the others'
    );
    assert.ok(!isFiltered(state({ sort: 'title', page: 2 })));
    assert.ok(isFiltered(state({ q: 'x' })));
    assert.ok(!isFiltered(state({ q: '  ' })));
  });
});

describe('the filters', () => {
  it('narrow to a child picked under its parent, and widen back', () => {
    const parent = toggleValue(state(), 'kind', 'store');
    const child = toggleValue(parent, 'kind', 'store/cart');
    assert.deepEqual(child.filters, { kind: ['store/cart'] });
    assert.deepEqual(slugs(filterRows(ROWS, child, FACETS, everything)), [
      'checkout',
    ]);
    const sibling = toggleValue(child, 'kind', 'store/storefront');
    assert.deepEqual(sibling.filters, {
      kind: ['store/cart', 'store/storefront'],
    });
    assert.deepEqual(toggleValue(sibling, 'kind', 'store').filters, {
      kind: ['store'],
    });
    const other = toggleValue(child, 'kind', 'event');
    assert.deepEqual(other.filters, { kind: ['store/cart', 'event'] });
  });

  it('add up within a filter and narrow across filters', () => {
    const shown = filters =>
      slugs(filterRows(ROWS, state({ filters }), FACETS, everything));
    assert.deepEqual(shown({ scheme: ['dark'] }), ['boutique', 'checkout']);
    assert.deepEqual(shown({ scheme: ['dark', 'light'] }).length, 4);
    assert.deepEqual(shown({ scheme: ['dark'], level: ['starter'] }), [
      'checkout',
    ]);
  });

  it('let a parent value cover its children', () => {
    const shown = filters =>
      slugs(filterRows(ROWS, state({ filters }), FACETS, everything));
    assert.deepEqual(shown({ kind: ['store'] }), [
      'tropico',
      'boutique',
      'checkout',
    ]);
    assert.deepEqual(shown({ kind: ['store/cart'] }), ['checkout']);
    assert.deepEqual(shown({ industry: ['retail'] }), ['tropico', 'boutique']);
  });

  it("count each value with every other filter applied, but not the value's own", () => {
    const counts = facetCounts(
      ROWS,
      state({ filters: { scheme: ['dark'], kind: ['store'] } }),
      FACETS,
      everything
    );
    // Store's dark templates are boutique and checkout.
    assert.deepEqual(counts.level, { complete: 1, starter: 1 });
    // Every store template, whatever its scheme.
    assert.deepEqual(counts.scheme, { light: 2, dark: 2 });
    // Kind counts take the scheme filter, not the kind filter.
    assert.deepEqual(counts.kind, {
      store: 2,
      'store/storefront': 1,
      'store/cart': 1,
    });
    assert.equal(
      counts.kind.event,
      undefined,
      'a value with none has no count'
    );
  });

  it('count a parent once, however many of its children a template has', () => {
    const rows = [
      row('both', { industries: ['retail/grocery', 'retail/fashion'] }),
    ];
    const counts = facetCounts(rows, state(), FACETS, everything);
    assert.deepEqual(counts.industry, {
      retail: 1,
      'retail/grocery': 1,
      'retail/fashion': 1,
    });
  });
});

describe('the search', () => {
  const found = query => slugs(ROWS.filter(searchTest(query, INDEX)));

  it('reads titles, descriptions, kinds, industries, tags and components', () => {
    assert.deepEqual(found('tropico'), ['tropico']);
    assert.deepEqual(found('wedding'), ['wedding']);
    assert.deepEqual(found('grocery'), ['tropico']);
    assert.deepEqual(found('testimonials'), ['tropico']);
    assert.deepEqual(found('carousel'), ['tropico']);
    assert.deepEqual(found('Cart and checkout').sort(), ['checkout']);
    assert.equal(found('').length, ROWS.length);
  });

  it('needs every word to find something', () => {
    assert.deepEqual(found('store fashion'), ['boutique']);
    assert.deepEqual(found('store vows'), []);
  });

  it('finds the start of a word and forgives a typo or two', () => {
    assert.deepEqual(found('tropi'), ['tropico']);
    assert.deepEqual(found('tropicp'), ['tropico']);
    assert.deepEqual(found('wedidng'), ['wedding']);
    assert.deepEqual(found('testimonails'), ['tropico']);
    assert.deepEqual(found('TROPICO'), ['tropico']);
  });

  it('holds a short word to its letters', () => {
    assert.equal(wordMatches('cv', 'cs'), false);
    assert.equal(wordMatches('cart', 'card'), true);
    assert.equal(wordMatches('bog', 'blog'), false);
  });

  it('counts a swap of two letters as one edit', () => {
    assert.equal(editDistance('wedidng', 'wedding', 2), 1);
    assert.equal(editDistance('abc', 'abc', 1), 0);
    assert.equal(editDistance('kitten', 'sitting', 3), 3);
    assert.equal(editDistance('a', 'abcd', 1), 2, 'plainly too far');
  });
});

describe('the results', () => {
  it('sort by featured, newest, recently updated or title', () => {
    assert.deepEqual(slugs(sortRows(ROWS, 'featured')), [
      'checkout',
      'boutique',
      'tropico',
      'wedding',
    ]);
    assert.deepEqual(slugs(sortRows(ROWS, 'newest')), [
      'wedding',
      'boutique',
      'tropico',
      'checkout',
    ]);
    assert.deepEqual(slugs(sortRows(ROWS, 'updated'))[0], 'tropico');
    assert.deepEqual(slugs(sortRows(ROWS, 'title')), [
      'boutique',
      'checkout',
      'tropico',
      'wedding',
    ]);
    assert.deepEqual(sortRows(ROWS, 'nope'), sortRows(ROWS, 'featured'));
  });

  it('come a page at a time, held to the pages there are', () => {
    const many = Array.from({ length: PAGE_SIZE * 2 + 5 }, (_, i) =>
      row(`t${i}`)
    );
    assert.deepEqual(
      { ...paginate(many, 1), items: paginate(many, 1).items.length },
      { items: PAGE_SIZE, page: 1, pages: 3 }
    );
    assert.equal(paginate(many, 3).items.length, 5);
    assert.equal(paginate(many, 9).page, 3);
    assert.deepEqual(paginate([], 1), { items: [], page: 1, pages: 1 });
  });

  it('number the pages around the current one, with a gap for the rest', () => {
    assert.deepEqual(pageNumbers(1, 1), [1]);
    assert.deepEqual(pageNumbers(1, 3), [1, 2, 3]);
    assert.deepEqual(pageNumbers(5, 10), [1, null, 4, 5, 6, null, 10]);
    assert.deepEqual(pageNumbers(3, 10), [1, 2, 3, 4, null, 10]);
    assert.deepEqual(pageNumbers(10, 10), [1, null, 9, 10]);
  });

  it('suggest dropping the filter that brings back the most', () => {
    const stuck = state({
      filters: { kind: ['event'], scheme: ['dark'] },
    });
    assert.equal(filterRows(ROWS, stuck, FACETS, everything).length, 0);
    const best = narrowestFilter(ROWS, stuck, FACETS, INDEX);
    assert.equal(best.label, 'Kind: Event and invitation');
    assert.equal(best.count, 2);
    assert.deepEqual(best.state, state({ filters: { scheme: ['dark'] } }));
    const searched = narrowestFilter(
      ROWS,
      state({ q: 'zzzz', filters: { kind: ['event'] } }),
      FACETS,
      INDEX
    );
    assert.equal(searched.facetId, null);
    assert.equal(searched.label, 'Search: zzzz');
    assert.equal(
      narrowestFilter(
        ROWS,
        state({ q: 'zzzz', filters: { kind: ['blog'] } }),
        FACETS,
        INDEX
      ),
      null
    );
  });
});

describe('the home page', () => {
  it('shows the rails that have templates, sorted for their list', () => {
    const shown = rails(ROWS, { today: '2026-12-10' });
    assert.deepEqual(
      shown.map(rail => [rail.id, slugs(rail.rows), rail.count]),
      [
        ['featured', ['checkout'], 1],
        ['new', ['wedding', 'boutique'], 2],
        ['starters', ['checkout', 'wedding'], 2],
        ['charts', ['boutique'], 1],
      ]
    );
    assert.equal(daysBefore('2026-03-01', 1), '2026-02-28');
  });

  it("tiles only the kinds a template is, with each one's count", () => {
    assert.deepEqual(
      axisTiles(ROWS, LABELS, 'kinds').map(tile => [tile.id, tile.count]),
      [
        ['store', 3],
        ['event', 1],
      ]
    );
  });
});
