/**
 * The Templates page's data: what plugins/templates.js hands the page from
 * the repo's templates, and the chips src/components/TemplatesPage/chips.js builds
 * from it, with each chip's swatch readable on every background it sits on.
 */
import assert from 'node:assert/strict';
import { existsSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, it } from 'vitest';
import {
  PORT_MANIFEST,
  fixtureRepo,
  stage,
  writeManifest,
} from '../../scripts/lib/template-fixture.mjs';
import {
  featuredFirst,
  readTemplates,
  sourceUrl,
  stackblitzUrl,
} from '../../scripts/lib/templates.mjs';
import {
  PALETTE,
  SWATCH_BACKGROUNDS,
  buildChips,
  filterTemplates,
} from '../src/components/TemplatesPage/chips.js';

const require = createRequire(import.meta.url);
const plugin = require('../plugins/templates.js');

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO = dirname(DOCS);

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** WCAG contrast ratio between two `#rrggbb` colors. */
function contrast(a, b) {
  const luminance = hex => {
    const [r, g, bl] = hex
      .slice(1)
      .match(/../g)
      .map(part => parseInt(part, 16) / 255)
      .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('the plugin', () => {
  it("hands the page every template, in the gallery's order", async () => {
    const data = await plugin.loadTemplates(REPO);
    const { templates } = readTemplates(REPO);
    assert.deepEqual(
      data.templates.map(t => t.slug),
      featuredFirst(templates).map(t => t.slug)
    );
    for (const card of data.templates) {
      assert.equal(card.stackblitz, stackblitzUrl(card.slug));
      assert.equal(card.code, sourceUrl(card.slug));
      assert.ok(card.title && card.description && card.kind, card.slug);
      assert.ok(card.origin.author.name, card.slug);
      assert.ok(Array.isArray(card.facets.pages), card.slug);
    }
  });

  it('hands over labels and descriptions, without the intros', async () => {
    const { taxonomy } = await plugin.loadTemplates(REPO);
    assert.ok(taxonomy.kinds.length > 0);
    assert.ok(!JSON.stringify(taxonomy).includes('"intro"'));
    const store = taxonomy.kinds.find(kind => kind.id === 'store');
    assert.equal(store.label, 'Store');
    assert.ok(store.children.some(child => child.id === 'storefront'));
    const scheme = taxonomy.facets.find(facet => facet.id === 'scheme');
    assert.ok(scheme.values.some(value => value.id === 'both'));
  });

  it('stops the build on a manifest that breaks its rules', async () => {
    const root = fixtureRepo();
    roots.push(root);
    writeManifest(root, 'login', { ...PORT_MANIFEST, kind: 'nope' });
    stage(root);
    await assert.rejects(
      plugin.loadTemplates(root),
      /failed their checks:\n {2}templates\/login\/template\.json: `kind` is "nope"/
    );
  });

  it('adds the /templates route with its data, and no global data', async () => {
    const instance = plugin({ siteDir: DOCS, baseUrl: '/' });
    assert.equal(instance.name, plugin.NAME);
    const content = await instance.loadContent();
    const created = new Map();
    const routes = [];
    const actions = {
      createData: async (name, text) => {
        created.set(name, text);
        return `/generated/${name}`;
      },
      addRoute: route => routes.push(route),
      setGlobalData: () => assert.fail('the card list is no global data'),
    };
    await instance.contentLoaded({ content, actions });
    assert.deepEqual(JSON.parse(created.get('templates.json')), content);
    assert.deepEqual(routes, [
      {
        path: '/templates',
        component: plugin.PAGE,
        modules: { data: '/generated/templates.json' },
        exact: true,
      },
    ]);
    assert.ok(
      existsSync(join(DOCS, 'src/components/TemplatesPage/index.js')),
      'the route component exists'
    );
    assert.deepEqual(instance.getPathsToWatch(), [
      join(REPO, 'templates', '*.json'),
      join(REPO, 'templates', '*', 'template.json'),
      join(REPO, 'templates', '*', 'package.json'),
    ]);
  });
});

describe('the chips', () => {
  it('each have a swatch readable on every background', () => {
    for (const color of PALETTE) {
      assert.match(color, /^#[0-9a-f]{6}$/);
      for (const background of SWATCH_BACKGROUNDS) {
        const ratio = contrast(color, background);
        assert.ok(
          ratio >= 3,
          `${color} has ${ratio.toFixed(2)}:1 against ${background}`
        );
      }
    }
    assert.equal(new Set(PALETTE).size, PALETTE.length);
  });

  it('come from the data: featured, kinds, multi-page and dark mode', async () => {
    const { taxonomy, templates } = await plugin.loadTemplates(REPO);
    const chips = buildChips(taxonomy, templates);
    const ids = chips.map(chip => chip.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const chip of chips) {
      assert.ok(templates.some(chip.test), `${chip.id} matches a template`);
      assert.ok(chip.label && chip.description && chip.color, chip.id);
    }
    for (const template of templates) {
      const kind = template.kind.split('/')[0];
      assert.ok(chips.find(chip => chip.id === kind).test(template));
    }
    assert.deepEqual(ids.slice(0, 1), ['featured']);
    assert.ok(ids.includes('multi-page') && ids.includes('dark-mode'));
  });

  it('leave out what no template has, and color in order', () => {
    const taxonomy = {
      kinds: [
        { id: 'store', label: 'Store', description: 'A shop.', children: [] },
        { id: 'blog', label: 'Blog', description: 'Posts.', children: [] },
      ],
      facets: [],
    };
    const template = {
      kind: 'store/storefront',
      featured: false,
      facets: { pages: ['one-page'], scheme: ['light'] },
    };
    const chips = buildChips(taxonomy, [template]);
    assert.deepEqual(
      chips.map(chip => [chip.id, chip.color]),
      [['store', PALETTE[0]]]
    );
    const dark = buildChips(taxonomy, [
      { ...template, facets: { pages: ['multi-page'], scheme: ['dark'] } },
    ]);
    assert.deepEqual(
      dark.map(chip => [chip.id, chip.label]),
      [
        ['store', 'Store'],
        ['multi-page', 'Multi-page'],
        ['dark-mode', 'Dark mode'],
      ]
    );
  });

  it('filter by search and by any or all of the picked chips', async () => {
    const { taxonomy, templates } = await plugin.loadTemplates(REPO);
    const chips = buildChips(taxonomy, templates);
    const slugs = options =>
      filterTemplates(templates, chips, {
        picked: [],
        operator: 'OR',
        name: '',
        ...options,
      }).map(t => t.slug);
    assert.equal(slugs({}).length, templates.length);
    assert.deepEqual(slugs({ name: ' TROPICO ' }), ['tropico']);
    // A tag is for search: no description says "language-picker".
    assert.deepEqual(slugs({ name: 'language-picker' }), ['login']);
    assert.deepEqual(slugs({ name: 'restylianos' }).sort(), [
      'tropico',
      'wedding-planner',
    ]);
    assert.deepEqual(slugs({ picked: ['store', 'featured'] }).sort(), [
      'login',
      'tropico',
    ]);
    assert.deepEqual(
      slugs({ picked: ['store', 'multi-page'], operator: 'AND' }),
      ['tropico']
    );
    assert.deepEqual(
      slugs({ picked: ['store', 'featured'], operator: 'AND' }),
      []
    );
  });
});
