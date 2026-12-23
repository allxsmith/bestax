/**
 * The gallery's coverage of bestax (#2706): the report, and the check that
 * fails when the gallery stops using a component it used or uses one its
 * baseline doesn't list, a flagship falls under its target, a manifest's
 * reason for leaving a component out has gone stale, a Uses rule names
 * nothing, an exception is in use after all, or the reader cannot read
 * every template.
 *
 * The first test is the check itself, run over the repo against the
 * committed baseline. The rest drive the functions with a small index, and
 * fixture repositories read through the reader, and break one thing at a
 * time.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, it } from 'vitest';
import {
  BASELINE,
  EXCEPTIONS,
  FLAGSHIP_TARGET,
  UNREAD,
  baselineText,
  checkCoverage,
  coverageProblems,
  coverageReport,
  galleryUsage,
  main,
  raiseBaseline,
  readBaseline,
  renderReport,
} from './template-coverage.mjs';
import {
  componentIndex,
  scanSources,
  usageOf,
} from './lib/template-imports.mjs';
import {
  PORT_MANIFEST,
  fixtureRepo,
  stage,
  writeFile,
  writeManifest,
} from './lib/template-fixture.mjs';
import { TAXONOMY } from './lib/templates.mjs';

const REPO = join(import.meta.dirname, '..');

const LIB = '@allxsmith/bestax-bulma';

const page = (name, category = 'components', kind = 'component') => ({
  name,
  kind,
  package: LIB,
  category,
  slug: `${category}/${name.toLowerCase()}`,
});

/** Ten library components, so a share is easy to read, and a helper. */
const NAMES = [
  'Box',
  'Button',
  'Card',
  'Hero',
  'Input',
  'Modal',
  'Navbar',
  'Table',
  'Tag',
  'Title',
];
const index = componentIndex({
  components: [
    ...NAMES.map(name => page(name, name === 'Input' ? 'form' : undefined)),
    page('useClipboard', 'helpers', 'helper'),
    {
      name: 'BarChart',
      kind: 'component',
      package: '@allxsmith/bestax-charts',
      category: 'charts',
      slug: 'charts/barchart',
    },
  ],
  documentedWith: { CardHeader: { component: 'Card', path: 'Card.Header' } },
});

/** No custom pieces, as customOf gives them. */
const NO_CUSTOM = {
  blocks: [],
  scenes: [],
  composites: [],
  styles: [],
  controls: [],
};

/** A template importing `names` from the library, as galleryUsage gives one. */
const template = (
  slug,
  names,
  { flagship = false, skips = {}, custom = NO_CUSTOM } = {}
) => ({
  slug,
  flagship,
  skips,
  usage: {
    ...usageOf(
      scanSources([
        ['src/App.tsx', `import { ${names.join(', ')} } from '${LIB}';`],
      ]),
      index,
      {}
    ),
    custom,
  },
});

const report = templates => coverageReport(templates, index);

/** The check's problems, against a baseline that matches by default. */
const problems = (templates, baseline) => {
  const found = report(templates);
  return coverageProblems(
    found,
    baseline ?? found.gallery.components,
    index,
    {}
  );
};

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/**
 * The repo's taxonomy with Uses rules the small index above can match: the
 * carousel value for Hero, and every other value for a package no template
 * imports.
 */
function taxonomy() {
  const real = JSON.parse(readFileSync(join(REPO, TAXONOMY), 'utf8'));
  for (const value of real.facets.find(facet => facet.id === 'uses').values) {
    value.from =
      value.id === 'carousel'
        ? { components: ['Hero'] }
        : { packages: ['none-such'] };
  }
  return real;
}

/**
 * A repository with two templates read through the reader, `a` a flagship
 * leaving Tag out, each file staged, and an untracked source file in `b`,
 * which the scan must not read.
 */
function gallery() {
  const root = fixtureRepo({ taxonomy: taxonomy() });
  roots.push(root);
  writeManifest(root, 'a', {
    ...PORT_MANIFEST,
    flagship: true,
    skips: { Tag: 'No labels.' },
  });
  writeFile(root, 'templates/a/src/App.tsx', `import { Box } from '${LIB}';`);
  writeManifest(root, 'b');
  writeFile(root, 'templates/b/src/App.tsx', `import { Hero } from '${LIB}';`);
  stage(root);
  writeFile(
    root,
    'templates/b/src/Draft.tsx',
    `import { Modal } from '${LIB}';`
  );
  return root;
}

describe('the gallery', () => {
  it('uses what its baseline lists, no more and no less', async () => {
    assert.deepEqual(await checkCoverage(), []);
  });

  it('has a baseline in the form --write writes, sorted and unique', () => {
    const names = readBaseline();
    assert.equal(readFileSync(BASELINE, 'utf8'), baselineText(names));
    const none = { gallery: { components: [] } };
    assert.deepEqual(raiseBaseline(names, none), names);
  });
});

describe('coverageReport', () => {
  it('gives each template and the gallery their share of the library', () => {
    const found = report([
      template('a', ['Box', 'CardHeader', 'useClipboard']),
      template('b', ['Box', 'Hero', 'Modal'], {
        flagship: true,
        skips: { Tag: 'No labels.' },
      }),
    ]);
    assert.deepEqual(found.library, [...NAMES].sort());
    assert.deepEqual(
      found.templates.map(({ slug, flagship, used, percent, skips }) => ({
        slug,
        flagship,
        used,
        percent,
        skips,
      })),
      [
        { slug: 'a', flagship: false, used: 2, percent: 20, skips: {} },
        {
          slug: 'b',
          flagship: true,
          used: 3,
          percent: 30,
          skips: { Tag: 'No labels.' },
        },
      ]
    );
    assert.deepEqual(
      found.templates[0].usage.helpers.map(helper => helper.name),
      ['useClipboard']
    );
    assert.deepEqual(found.gallery, {
      components: ['Box', 'Card', 'Hero', 'Modal'],
      used: 4,
      percent: 40,
      unused: ['Button', 'Input', 'Navbar', 'Table', 'Tag', 'Title'],
    });
  });

  it('lists a component of another package but counts only the library', () => {
    const found = report([
      {
        slug: 'a',
        flagship: false,
        skips: {},
        usage: usageOf(
          scanSources([
            [
              'src/App.tsx',
              `import { Box } from '${LIB}';\n` +
                "import { BarChart } from '@allxsmith/bestax-charts';",
            ],
          ]),
          index,
          {}
        ),
      },
    ]);
    assert.deepEqual(found.gallery.components, ['BarChart', 'Box']);
    assert.equal(found.gallery.used, 1);
    assert.equal(found.templates[0].used, 1);
  });

  it('gives a library with no component a share of 0', () => {
    const empty = coverageReport([], componentIndex({ components: [] }));
    assert.deepEqual(empty.gallery, {
      components: [],
      used: 0,
      percent: 0,
      unused: [],
    });
  });
});

describe('coverageProblems', () => {
  it('passes a gallery that uses what the baseline lists', () => {
    assert.deepEqual(problems([template('a', ['Box', 'Card'])]), []);
  });

  it('fails when the gallery uses a component the baseline is missing', () => {
    assert.deepEqual(problems([template('a', ['Box', 'Card'])], ['Box']), [
      'the gallery uses Card, which scripts/template-coverage.json does not ' +
        'list yet; run `pnpm gen:template-coverage` and commit what it writes',
    ]);
  });

  it('fails when the gallery stops using a component it used', () => {
    assert.deepEqual(problems([template('a', ['Box'])], ['Box', 'Card']), [
      'no template uses Card now, and the gallery did ' +
        '(scripts/template-coverage.json); use it in a template again, or, ' +
        'to drop it on purpose, take it out of that file and say why in the ' +
        'PR',
    ]);
  });

  it('fails a baseline name that is no component', () => {
    assert.deepEqual(
      problems(
        [template('a', ['Box', 'useClipboard'])],
        ['Box', 'useClipboard']
      ),
      [
        'scripts/template-coverage.json lists useClipboard, which no API ' +
          'page documents as a component now; take it out of that file',
      ]
    );
  });

  it('fails a flagship under its target, and passes one at it', () => {
    const enough = Math.ceil((FLAGSHIP_TARGET / 100) * NAMES.length);
    const at = template('at', NAMES.slice(0, enough), { flagship: true });
    const under = template('under', NAMES.slice(0, enough - 1), {
      flagship: true,
    });
    const ordinary = template('ordinary', ['Box']);
    assert.deepEqual(problems([at, ordinary]), []);
    assert.deepEqual(problems([under]), [
      `templates/under is a flagship and uses ${enough - 1} of the library's ` +
        `${NAMES.length} components (${Math.floor(
          ((enough - 1) * 100) / NAMES.length
        )}%), under the ${FLAGSHIP_TARGET}% a flagship aims for; ` +
        '`node scripts/template-coverage.mjs` lists the ones it leaves out',
    ]);
  });

  it('fails a reason for leaving out what is no component, or is used, or has no reason', () => {
    const manifest = 'templates/a/template.json';
    assert.deepEqual(
      problems([
        template('a', ['Box'], {
          skips: {
            Tag: 'A page with nothing to label.',
            Crad: 'A typo.',
            BarChart: 'Another package.',
            Box: 'Stale.',
            Title: ' ',
          },
        }),
      ]),
      [
        `${manifest} gives a reason for leaving out Crad, which is no ` +
          `component of ${LIB}; name one as its API page is titled`,
        `${manifest} gives a reason for leaving out BarChart, which is no ` +
          `component of ${LIB}; name one as its API page is titled`,
        `${manifest} gives a reason for leaving out Box, which the template ` +
          'uses; drop the reason',
        `${manifest} leaves out Title with no reason; say why in a sentence`,
      ]
    );
  });

  it('passes an exception no template uses', () => {
    const exceptions = { Tag: 'Nothing to label.' };
    assert.deepEqual(
      coverageProblems(
        report([template('a', ['Box'])]),
        ['Box'],
        index,
        {},
        exceptions
      ),
      []
    );
  });

  it('fails an exception a template uses, that is no component, or has no reason', () => {
    const listing = 'EXCEPTIONS in scripts/template-coverage.mjs lists';
    assert.deepEqual(
      coverageProblems(
        report([template('a', ['Box', 'Card'])]),
        ['Box', 'Card'],
        index,
        {},
        {
          Card: 'In use after all.',
          Crad: 'A typo.',
          BarChart: 'Another package.',
          Title: ' ',
        }
      ),
      [
        `${listing} Card, which a template uses; take it out`,
        `${listing} Crad, which is no component of ${LIB}; name one as its ` +
          'API page is titled',
        `${listing} BarChart, which is no component of ${LIB}; name one as ` +
          'its API page is titled',
        `${listing} Title with no reason; say why in a sentence`,
      ]
    );
  });

  it('fails a Uses rule that names nothing', () => {
    assert.deepEqual(
      coverageProblems(report([]), [], index, {
        typo: { components: ['Crad'] },
      }),
      [
        'the Uses value "typo" in templates/taxonomy.json names the ' +
          'component Crad, which no API page documents; name the component ' +
          'as its page is titled',
      ]
    );
  });
});

describe('raiseBaseline', () => {
  it('adds what the gallery uses now and keeps what it dropped', () => {
    assert.deepEqual(
      raiseBaseline(['Title', 'Box'], report([template('a', ['Hero', 'Box'])])),
      ['Box', 'Hero', 'Title']
    );
  });
});

describe('renderReport', () => {
  it('writes the share, each template, and what no template uses', () => {
    const text = renderReport(
      report([
        template('a', ['Box', 'useClipboard']),
        template('b', NAMES.slice(0, 9), {
          flagship: true,
          skips: { Title: 'No headings.' },
          custom: {
            blocks: ['hero'],
            scenes: ['key-shield', 'scene-kit'],
            composites: ['src/composites/Stars.tsx'],
            styles: [
              { path: 'src/index.css', rules: 12 },
              { path: 'src/print.css', rules: 1 },
            ],
            controls: [
              {
                element: 'button',
                count: 2,
                files: ['src/A.tsx', 'src/B.tsx'],
              },
              { element: 'a', count: 1, files: ['src/A.tsx'] },
            ],
          },
        }),
      ])
    );
    for (const line of [
      'The gallery uses 9 of the 10 components in `@allxsmith/bestax-bulma` (90%).',
      '| a | 1 | 10% | none |',
      '| b (flagship) | 9 | 90% | none |',
      'Title',
      '- Helpers: useClipboard',
      '- Left out on purpose: Title (No headings.)',
      '- Left out on purpose: none',
      '- Custom pieces:',
      '  - Blocks: none',
      '  - Blocks: hero',
      '  - Scenes: key-shield, scene-kit',
      '  - Composites: src/composites/Stars.tsx',
      '  - Custom styles: src/index.css (12 rules), src/print.css (1 rule)',
      '  - Hand-built controls: <button> (2, in src/A.tsx, src/B.tsx), <a> as a button (1, in src/A.tsx)',
      '  - Hand-built controls: none',
    ]) {
      assert.ok(text.split('\n').includes(line), `missing: ${line}\n${text}`);
    }
  });
});

describe('renderReport with exceptions', () => {
  const section = (text, title) =>
    text.split(`## ${title}\n\n`)[1].split('\n')[0];

  it('lists an exception with its reason, apart from the unused', () => {
    const text = renderReport(report([template('a', NAMES.slice(0, 8))]), {
      Tag: 'Nothing to label.',
      Box: 'In use, so the check fails it.',
    });
    assert.equal(section(text, 'Components no template uses'), 'Title');
    assert.equal(
      section(text, 'Components no template is expected to use'),
      'Tag (Nothing to label.)'
    );
  });
});

describe('galleryUsage', () => {
  it('reads each template through the reader, with its manifest', async () => {
    const root = gallery();
    const found = await galleryUsage(root, { index });
    assert.deepEqual(found.problems, []);
    assert.deepEqual(Object.keys(found.rules), [
      'charts',
      'ai',
      'forms',
      'carousel',
      'modal',
      'data-table',
      'map',
    ]);
    assert.deepEqual(
      found.templates.map(({ slug, flagship, skips, usage }) => ({
        slug,
        flagship,
        skips,
        components: usage.components.map(component => component.name),
      })),
      [
        {
          slug: 'a',
          flagship: true,
          skips: { Tag: 'No labels.' },
          components: ['Box'],
        },
        { slug: 'b', flagship: false, skips: {}, components: ['Hero'] },
      ]
    );
    assert.deepEqual(found.templates[1].usage.uses, ['carousel']);
  });
});

describe('checkCoverage', () => {
  it('checks a gallery the reader reads in full against its baseline', async () => {
    const root = gallery();
    const baseline = join(root, 'baseline.json');
    writeFileSync(baseline, baselineText(['Box', 'Hero']));
    assert.deepEqual(
      await checkCoverage(root, { baseline, index, exceptions: {} }),
      [
        "templates/a is a flagship and uses 1 of the library's 10 components " +
          `(10%), under the ${FLAGSHIP_TARGET}% a flagship aims for; ` +
          '`node scripts/template-coverage.mjs` lists the ones it leaves out',
      ]
    );
    writeFileSync(baseline, baselineText(['Box']));
    assert.match(
      (await checkCoverage(root, { baseline, index, exceptions: {} }))[0],
      /^the gallery uses Hero, which /
    );
  });

  it("holds the gallery to the exceptions, the repo's own by default", async () => {
    const root = gallery();
    const baseline = join(root, 'baseline.json');
    writeFileSync(baseline, baselineText(['Box', 'Hero']));
    const inUse = await checkCoverage(root, {
      baseline,
      index,
      exceptions: { Hero: 'In use after all.' },
    });
    assert.match(inUse[0], /lists Hero, which a template uses; take it out$/);
    // The small index has none of the repo's own, so each is reported.
    const byDefault = await checkCoverage(root, { baseline, index });
    for (const name of Object.keys(EXCEPTIONS)) {
      assert.ok(
        byDefault.some(problem => problem.includes(`lists ${name}, `)),
        name
      );
    }
  });

  it('stops at one line when the reader cannot read a manifest', async () => {
    const root = gallery();
    writeManifest(root, 'c', '{ not json');
    stage(root);
    assert.deepEqual(await checkCoverage(root, { index }), [UNREAD]);
    const found = await galleryUsage(root, { index });
    assert.deepEqual(found.templates, []);
    assert.equal(found.problems.length, 1);
  });

  it('reads a skip only by its API page title, as the schema holds it', async () => {
    const root = gallery();
    writeManifest(root, 'a', {
      ...PORT_MANIFEST,
      skips: { 'Card.Header': 'A part, not a page.' },
    });
    stage(root);
    const found = await galleryUsage(root, { index });
    assert.equal(found.problems.length, 1);
    assert.match(found.problems[0], /^templates\/a\/template\.json: .*skips/);
  });

  it('stops at one line when a project file cannot be read', async () => {
    const root = gallery();
    rmSync(join(root, 'templates', 'b', 'src', 'App.tsx'));
    assert.deepEqual(await checkCoverage(root, { index }), [UNREAD]);
    const found = await galleryUsage(root, { index });
    assert.deepEqual(found.templates, []);
    assert.deepEqual(found.problems, [
      'templates/b/src/App.tsx is tracked but missing on disk',
    ]);
  });
});

describe('the script', () => {
  it('prints the report for the repo when run', () => {
    const text = execFileSync(
      process.execPath,
      [join(REPO, 'scripts', 'template-coverage.mjs')],
      { encoding: 'utf8' }
    );
    assert.match(text, /^# Template coverage\n\nThe gallery uses \d+ of the /);
  });
});

describe('main', () => {
  const sink = () => {
    let text = '';
    return { write: chunk => (text += chunk), text: () => text };
  };

  it('prints the report', async () => {
    const root = gallery();
    const out = sink();
    await main([], { root, index, out });
    assert.match(out.text(), /^# Template coverage\n/);
    assert.match(out.text(), /The gallery uses 2 of the 10 components/);
    assert.match(out.text(), /\| a \(flagship\) \| 1 \| 10% \| none \|/);
    assert.match(out.text(), /\| b \| 1 \| 10% \| carousel \|/);
  });

  it('refuses to report or write when the reader cannot read every template', async () => {
    const root = gallery();
    writeManifest(root, 'c', '{ not json');
    stage(root);
    const baseline = join(root, 'baseline.json');
    writeFileSync(baseline, baselineText(['Title']));
    for (const argv of [[], ['--write']]) {
      await assert.rejects(main(argv, { root, baseline, index, out: sink() }), {
        message: new RegExp(
          `^${UNREAD.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:\n  templates/c/`
        ),
      });
    }
    assert.deepEqual(readBaseline(baseline), ['Title']);
  });

  it('adds what the gallery uses to the baseline with --write', async () => {
    const root = gallery();
    const baseline = join(root, 'baseline.json');
    writeFileSync(baseline, baselineText(['Title']));
    const out = sink();
    await main(['--write'], { root, baseline, index, out });
    assert.deepEqual(readBaseline(baseline), ['Box', 'Hero', 'Title']);
    assert.match(out.text(), /\(3 components the gallery uses\)\n$/);
  });
});
