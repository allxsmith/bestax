/**
 * The templates as text (plugins/template-text.mjs): what each one's `.md`
 * holds, the blocks', the section of llms.txt that links them, and the files
 * plugins/templates.js writes into the build.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, it } from 'vitest';
import {
  PORT_MANIFEST,
  fixtureRepo,
  stage,
  writeBase,
  writeFile,
  writeManifest,
  writePart,
} from '../../scripts/lib/template-fixture.mjs';
import {
  readTemplates,
  trackedTemplates,
} from '../../scripts/lib/templates.mjs';
import {
  MAX_CODE,
  bestaxImports,
  blockText,
  firstPages,
  readingOrder,
  siteOf,
  templateText,
  templateTexts,
  templatesSection,
} from '../plugins/template-text.mjs';

const require = createRequire(import.meta.url);
const plugin = require('../plugins/templates.js');

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO = dirname(DOCS);
const SITE = 'https://bestax.io/';

const temps = [];
afterEach(() => {
  for (const dir of temps.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

/** What the texts of the repo at `root` are written from. */
function sourceOf(root) {
  const tracked = trackedTemplates(root);
  const { templates, shared, problems } = readTemplates(root, { tracked });
  assert.deepEqual(problems, []);
  return { templates, parts: shared.parts, tracked };
}

/** A fixture with a ported template, `inn`, which holds the block `hero`. */
function inn() {
  const root = fixtureRepo();
  temps.push(root);
  writeBase(root);
  writePart(root, 'block:color-scheme');
  writePart(root, 'block:page-viewer');
  writePart(root, 'block:hero', {
    fields: { title: 'Hero', blocks: ['color-scheme'] },
    files: {
      'src/index.tsx':
        "import { Hero } from '@allxsmith/bestax-bulma';\nexport { Hero };\n",
      'src/words.ts': "export const words = 'Hello';\n",
      'preview/App.tsx': 'export default () => null;\n',
    },
  });
  writeManifest(root, 'inn', {
    ...PORT_MANIFEST,
    title: 'Inn',
    description: 'An inn.',
    blocks: ['hero'],
  });
  const files = {
    LICENSE: 'MIT License\n\nCopyright (c) 2018 Aldi Duzha\n',
    'src/main.tsx':
      "import './index.css';\nimport App from './App.tsx';\nrender(<App />);\n",
    'src/index.css': '.inn { color: red; }\n',
    'src/App.tsx':
      "import { Hero } from './blocks/hero';\n" +
      "import { rooms } from './rooms';\n" +
      'export default () => <Hero>{rooms}</Hero>;\n',
    'src/rooms.ts': "export const rooms = ['Blue'];\n",
    'public/logo.svg': '<svg />',
    'test/browser.mjs': 'export {};\n',
  };
  for (const [path, text] of Object.entries(files)) {
    writeFile(root, `templates/inn/${path}`, text);
  }
  stage(root);
  return root;
}

describe('readingOrder', () => {
  const order = files =>
    readingOrder(new Map(Object.entries(files)), 'src/main.tsx');

  it('reads each file and then what it imports, the stylesheets last', () => {
    assert.deepEqual(
      order({
        'src/App.tsx':
          "import Home from './pages/Home';\nimport About from './pages/About';",
        'src/index.css': '',
        'src/main.tsx': "import './index.css';\nimport App from './App.tsx';",
        'src/pages/About.tsx': "import { Card } from '../composites';",
        'src/pages/Home.tsx':
          "import { Card } from '../composites';\nimport { rows } from '../rows';",
        'src/composites/index.ts': "export { Card } from './Card';",
        'src/composites/Card.tsx': "import '../pages/Home';",
        'src/rows.ts': '',
        'src/Unused.tsx': '',
      }),
      [
        'src/main.tsx',
        'src/App.tsx',
        'src/pages/Home.tsx',
        'src/composites/index.ts',
        'src/composites/Card.tsx',
        'src/rows.ts',
        'src/pages/About.tsx',
        'src/Unused.tsx',
        'src/index.css',
      ]
    );
  });

  it('follows a page the router loads when it opens', () => {
    assert.deepEqual(
      order({
        'src/A.tsx': '',
        'src/main.tsx': "const Z = lazy(() => import('./Z'));",
        'src/Z.tsx': '',
      }),
      ['src/main.tsx', 'src/Z.tsx', 'src/A.tsx']
    );
  });
});

describe('firstPages', () => {
  const pages = (app, ...files) =>
    [
      ...firstPages(
        new Map([['src/App.tsx', app], ...files.map(file => [file, ''])])
      ),
    ].sort();

  it("finds the index routes' components, whatever they are called", () => {
    const app = `
      import { redirect } from 'react-router';
      import { Markets } from './pages/Markets.tsx';
      import { Today, todayLoader } from './pages/Today';
      import { Rules } from './pages/Rules';
      const routes = [
        { index: true, loader: () => redirect('/app') },
        { index: true, Component: Markets },
        { path: 'rules', Component: Rules },
        {
          path: '/',
          Component: Today,
          loader: todayLoader,
        },
      ];`.replace(/^ {6}/gm, '');
    assert.deepEqual(
      pages(
        app,
        'src/pages/Markets.tsx',
        'src/pages/Rules.tsx',
        'src/pages/Today.tsx'
      ),
      ['src/pages/Markets.tsx', 'src/pages/Today.tsx']
    );
  });

  it('follows the redirects of an app whose index routes show nothing', () => {
    const app = `
      import { redirect } from 'react-router';
      import { AppLayout } from './AppLayout';
      import { Inbox } from './pages/Inbox';
      import { Labels, LabelSettings } from './pages/Labels';
      import { Rules } from './pages/Rules';
      const routes = [
        { index: true, loader: () => redirect('/app/inbox') },
        { index: true, loader: () => redirect('/nowhere') },
        {
          path: 'app',
          Component: AppLayout,
          children: [
            { path: 'inbox', Component: Inbox, children: [] },
            { path: 'labels', children: [{ path: ':id', Component: Rules }] },
            {
              path: 'settings',
              children: [
                {
                  index: true,
                  loader: () => redirect('/app/settings/labels'),
                },
                { path: 'labels', Component: LabelSettings },
              ],
            },
          ],
        },
      ];`.replace(/^ {6}/gm, '');
    const files = [
      'src/AppLayout.tsx',
      'src/pages/Inbox.tsx',
      'src/pages/Labels.tsx',
      'src/pages/Rules.tsx',
    ];
    assert.deepEqual(pages(app, ...files), [
      'src/pages/Inbox.tsx',
      'src/pages/Labels.tsx',
    ]);
    // An index route that shows a page is enough on its own.
    assert.deepEqual(
      pages(
        `${app}\nroutes.push({ index: true, Component: Rules });`,
        ...files
      ),
      ['src/pages/Rules.tsx']
    );
  });

  it('finds none without routes', () => {
    assert.deepEqual(
      pages("import { Hero } from './Hero';", 'src/Hero.tsx'),
      []
    );
    assert.deepEqual([...firstPages(new Map())], []);
  });
});

describe('bestaxImports', () => {
  it('counts the names a file takes from the bestax packages, once each', () => {
    assert.equal(
      bestaxImports(
        "import { useState } from 'react';\n" +
          'import {\n  Box,\n  Card as Panel,\n  type BoxProps,\n' +
          "} from '@allxsmith/bestax-bulma';\n" +
          "import { Box, LineChart } from '@allxsmith/bestax-charts';\n" +
          "import type { CardProps } from '@allxsmith/bestax-bulma';\n"
      ),
      3
    );
  });
});

describe("a template's text", () => {
  it('holds its links, its blocks, its code and its license', async () => {
    const root = inn();
    const source = sourceOf(root);
    const usage = new Map([
      ['inn', { components: [{ name: 'Hero', page: 'layout/hero' }] }],
    ]);
    const texts = await templateTexts(root, { ...source, usage }, SITE);
    const text = texts.get('/templates/inn.md');
    for (const part of [
      '# Inn\n\n> An inn.\n',
      '- Its page in the gallery: https://bestax.io/templates/inn\n',
      '- The whole project: https://github.com/allxsmith/bestax/tree/main/templates/inn\n',
      "- Ported to bestax from Aldi Duzha's https://github.com/aldi/bulma-login-template\n",
      '[Hero](https://bestax.io/docs/api/layout/hero.md)',
      '- [Hero](https://bestax.io/templates/blocks/hero.md): The hero block.\n',
      '### src/main.tsx\n\n```tsx\n',
      '### src/index.css\n\n```css\n.inn { color: red; }\n```\n',
      // Data is linked rather than shown.
      '- [src/rooms.ts](https://raw.githubusercontent.com/allxsmith/bestax/main/templates/inn/src/rooms.ts)\n',
      '## License\n\n```text\nMIT License\n\nCopyright (c) 2018 Aldi Duzha\n```\n',
    ]) {
      assert.ok(text.includes(part), `${part}\nis not in\n${text}`);
    }
    // Neither what is not code nor what a visitor's project leaves out.
    assert.doesNotMatch(text, /### src\/rooms|logo\.svg|browser\.mjs/);
  });

  it('credits no upstream for a template of our own', () => {
    const text = templateText(
      {
        slug: 'crm',
        dir: 'templates/crm',
        title: 'CRM',
        description: 'A CRM.',
        license: 'MIT',
        origin: { type: 'original', author: { name: 'bestax' } },
        parts: [],
      },
      {
        site: SITE,
        parts: new Map(),
        sources: new Map([['src/main.tsx', 'x']]),
        license: 'MIT',
      }
    );
    assert.doesNotMatch(text, /Ported/);
  });

  it('links the code that does not fit, and still shows the entry', () => {
    const sources = new Map([
      ['src/index.ts', "export * from './Big';\nexport * from './Small';"],
      ['src/Big.tsx', 'b'.repeat(200)],
      ['src/Small.tsx', 'small'],
    ]);
    const block = {
      name: 'x',
      dir: 'templates/_blocks/x',
      title: 'X',
      description: 'An x.',
      blocks: [],
    };
    const options = { site: SITE, parts: new Map(), sources };
    const text = blockText(block, { ...options, max: 100 });
    assert.match(text, /### src\/index\.ts\n/);
    assert.match(text, /### src\/Small\.tsx\n/);
    assert.doesNotMatch(text, /### src\/Big/);
    assert.match(
      text,
      /- \[src\/Big\.tsx\]\(https:\/\/raw\.githubusercontent\.com\/allxsmith\/bestax\/main\/templates\/_blocks\/x\/src\/Big\.tsx\)/
    );
    assert.match(blockText(block, { ...options, max: 1 }), /### src\/index/);
  });

  it('gives the room to the layouts, the first page, then what uses bestax most', () => {
    const uses = (names, length) =>
      `import { ${names} } from '@allxsmith/bestax-bulma';\n`.padEnd(length);
    const sources = new Map([
      ['src/main.tsx', "import App from './App';"],
      [
        'src/App.tsx',
        "import { Start } from './pages/Start';\nconst r = { index: true, Component: Start };",
      ],
      ['src/Layout.tsx', 'l'.repeat(100)],
      ['src/pages/About.tsx', uses('Box', 100)],
      ['src/pages/Start.tsx', 'h'.repeat(100)],
      ['src/pages/Shop.tsx', uses('Box, Card, Tag', 100)],
    ]);
    const text = templateText(
      {
        slug: 'shop',
        dir: 'templates/shop',
        title: 'Shop',
        description: 'A shop.',
        license: 'MIT',
        origin: { type: 'original', author: { name: 'bestax' } },
        parts: [],
      },
      { site: SITE, parts: new Map(), sources, license: 'MIT', max: 450 }
    );
    assert.deepEqual(
      [...text.matchAll(/^### src\/(\S+)/gm)].map(([, path]) => path),
      ['main.tsx', 'App.tsx', 'pages/Start.tsx', 'Layout.tsx', 'pages/Shop.tsx']
    );
    assert.match(text, /- \[src\/pages\/About\.tsx\]\(/);
  });

  it('fences code that holds a fence of its own', () => {
    const text = blockText(
      {
        name: 'x',
        dir: 'templates/_blocks/x',
        title: 'X',
        description: 'An x.',
        blocks: [],
      },
      {
        site: SITE,
        parts: new Map(),
        sources: new Map([['src/index.tsx', 'const md = `\n````tsx\n`;']]),
      }
    );
    assert.ok(text.includes('`````tsx\nconst md'), text);
  });
});

describe("a block's text", () => {
  it('names its folder, the templates that hold it and the blocks it uses', async () => {
    const root = inn();
    const texts = await templateTexts(root, sourceOf(root), SITE);
    const text = texts.get('/templates/blocks/hero.md');
    for (const part of [
      '# Hero\n',
      '- Its folder: https://github.com/allxsmith/bestax/tree/main/templates/_blocks/hero\n',
      '`src/blocks/hero/`',
      '[Inn](https://bestax.io/templates/inn.md)',
      '(https://bestax.io/templates/blocks/color-scheme.md)',
      '### src/index.tsx\n',
      '- [src/words.ts](',
    ]) {
      assert.ok(text.includes(part), `${part}\nis not in\n${text}`);
    }
    assert.doesNotMatch(text, /preview/);
    assert.match(
      texts.get('/templates/blocks.md'),
      /- \[Hero\]\(https:\/\/bestax\.io\/templates\/blocks\/hero\.md\): /
    );
  });
});

describe('the section of llms.txt', () => {
  it('is a heading and a list, a line per template and one for the blocks', () => {
    const section = templatesSection(sourceOf(inn()), SITE);
    assert.deepEqual(section.split('\n').slice(0, 3), [
      '## Templates, each with its source code',
      '',
      '- [Inn](https://bestax.io/templates/inn.md): An inn.',
    ]);
    assert.match(
      section,
      /\n- \[Template blocks\]\(https:\/\/bestax\.io\/templates\/blocks\.md\): [^\n]+$/
    );
  });

  it('is left out when there are no templates', () => {
    const none = { templates: [], parts: new Map() };
    assert.equal(templatesSection(none, SITE), '');
  });
});

describe('the templates here', () => {
  it('each have a text, which the section links', async () => {
    const source = sourceOf(REPO);
    const texts = await templateTexts(REPO, source, SITE);
    for (const { slug } of source.templates) {
      assert.ok(texts.has(`/templates/${slug}.md`), slug);
    }
    const links = [...texts.values(), templatesSection(source, SITE)].flatMap(
      text =>
        [...text.matchAll(/\]\(https:\/\/bestax\.io(\/templates\/[^)]+)\)/g)]
          .map(([, path]) => path)
          .filter(path => path.endsWith('.md'))
    );
    assert.ok(links.length > source.templates.length);
    for (const path of links) assert.ok(texts.has(path), path);
  });

  it('show the first pages of each one with routes', async () => {
    const source = sourceOf(REPO);
    const texts = await templateTexts(REPO, source, SITE);
    for (const { slug, dir } of source.templates) {
      const files = source.tracked
        .filter(path => path.startsWith(`${dir}/src/`) && path.endsWith('.tsx'))
        .map(path => path.slice(dir.length + 1));
      const read = file => readFileSync(join(REPO, dir, file), 'utf8');
      const sources = new Map(files.map(file => [file, read(file)]));
      const first = [...firstPages(sources)];
      if (/createBrowserRouter/.test(sources.get('src/App.tsx'))) {
        assert.ok(first.length > 0, `${slug}: no first page found`);
      }
      const text = texts.get(`/templates/${slug}.md`);
      for (const file of first) {
        assert.ok(text.includes(`### ${file}\n`), `${slug}: ${file}`);
      }
    }
  });

  it("carry a port's upstream notice, and no generated marker", async () => {
    const source = sourceOf(REPO);
    const texts = await templateTexts(REPO, source, SITE);
    const ports = source.templates.filter(
      ({ origin }) => origin.type === 'ported'
    );
    assert.ok(ports.length > 0);
    for (const { slug, origin } of ports) {
      const text = texts.get(`/templates/${slug}.md`);
      assert.ok(text.includes(origin.copyright), slug);
      assert.ok(text.includes('The above copyright notice'), slug);
    }
    for (const [path, text] of texts) {
      assert.ok(!text.includes('bestax:generated'), path);
      // The code's share is limited, so a text stays near it.
      assert.ok(text.length < MAX_CODE * 1.5, `${path}: ${text.length}`);
    }
  });
});

describe('the plugin', () => {
  it('writes each text beside its page, once the site is built', async () => {
    const root = inn();
    const outDir = join(root, 'build');
    const siteConfig = { url: 'https://example.com', baseUrl: '/site/' };
    await plugin({
      siteDir: join(root, 'docs'),
      baseUrl: siteConfig.baseUrl,
    }).postBuild({ content: { source: sourceOf(root) }, outDir, siteConfig });
    const read = path => readFileSync(join(outDir, 'templates', path), 'utf8');
    assert.match(
      read('inn.md'),
      /https:\/\/example\.com\/site\/templates\/inn/
    );
    assert.match(read('blocks/hero.md'), /^# Hero\n/);
    assert.match(read('blocks.md'), /^# Template blocks\n/);
    assert.equal(siteOf(siteConfig), 'https://example.com/site/');
  });

  it('gets what the texts are written from with the pages', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'template-text-'));
    temps.push(outDir);
    const { source } = await plugin.loadTemplates(REPO, outDir);
    const texts = await templateTexts(REPO, source, SITE);
    // The components come from the coverage scan, by way of `usage`.
    assert.match(
      texts.get('/templates/crm.md'),
      /## Bestax components it uses\n\n\[[^\]]+\]\(https:\/\/bestax\.io\/docs\/api\/[^)]+\.md\)/
    );
  });
});
