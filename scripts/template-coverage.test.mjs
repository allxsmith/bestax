/**
 * The gallery's coverage of bestax (#2706): the report, and the check that
 * fails only when the gallery stops using a component it used, a flagship
 * falls under its target, a manifest's reason for leaving a component out
 * has gone stale, or a Uses rule names nothing.
 *
 * The first test is the check itself, run over the repo against the
 * committed baseline. The rest drive the functions with a small index and
 * fixture templates, and break one thing at a time.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, it } from 'vitest';
import {
  BASELINE,
  FLAGSHIP_TARGET,
  baselineText,
  coverageProblems,
  coverageReport,
  galleryTemplates,
  main,
  raiseBaseline,
  readBaseline,
  renderReport,
} from './template-coverage.mjs';
import { componentIndex, readComponentIndex } from './lib/template-imports.mjs';

const LIB = '@allxsmith/bestax-bulma';

const page = (name, category = 'components', kind = 'component') => ({
  name,
  kind,
  package: LIB,
  category,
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
    },
  ],
  documentedWith: { CardHeader: { component: 'Card', path: 'Card.Header' } },
});

/** A template importing `names` from the library, with `manifest`. */
const template = (slug, names, manifest = {}) => ({
  slug,
  manifest,
  sources: [['src/App.tsx', `import { ${names.join(', ')} } from '${LIB}';`]],
});

const report = templates => coverageReport(templates, index, {});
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

function write(root, path, content) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const git = (root, ...args) =>
  execFileSync('git', ['-c', 'init.defaultBranch=main', '-C', root, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

/**
 * A repository with two templates, each file staged, and an untracked
 * source file in one, which the scan must not read.
 */
function fixtureRepo() {
  const root = mkdtempSync(join(tmpdir(), 'template-coverage-'));
  roots.push(root);
  write(root, 'templates/CLAUDE.md', 'guide');
  write(root, 'templates/a/src/App.tsx', `import { Box } from '${LIB}';`);
  write(root, 'templates/a/README.md', `import { Tag } from '${LIB}';`);
  write(root, 'templates/b/src/App.tsx', `import { Hero } from '${LIB}';`);
  git(root, 'init', '-q');
  git(root, 'add', '--all');
  write(root, 'templates/b/src/Draft.tsx', `import { Modal } from '${LIB}';`);
  return root;
}

describe('the gallery', () => {
  it('uses what its baseline lists, no more and no less', () => {
    const real = readComponentIndex();
    const found = coverageReport(galleryTemplates(), real);
    assert.deepEqual(coverageProblems(found, readBaseline(), real), []);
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
    assert.deepEqual(found.templates[0].usage.helpers, ['useClipboard']);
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
        sources: [
          [
            'src/App.tsx',
            `import { Box } from '${LIB}';\n` +
              "import { BarChart } from '@allxsmith/bestax-charts';",
          ],
        ],
      },
    ]);
    assert.deepEqual(found.gallery.components, ['BarChart', 'Box']);
    assert.equal(found.gallery.used, 1);
    assert.equal(found.templates[0].used, 1);
    assert.equal(found.templates[0].flagship, false);
  });

  it('gives the Uses values its rules hold', () => {
    const found = coverageReport([template('a', ['Input'])], index, {
      forms: { from: { categories: ['form'] } },
    });
    assert.deepEqual(found.templates[0].usage.uses, ['forms']);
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

  it('fails a Uses rule that names nothing', () => {
    assert.deepEqual(
      coverageProblems(report([]), [], index, {
        typo: { from: { components: ['Crad'] } },
      }),
      [
        'the Uses value "typo" names the component Crad, which no API page ' +
          'documents; name the component as its page is titled',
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
    ]) {
      assert.ok(text.split('\n').includes(line), `missing: ${line}\n${text}`);
    }
  });
});

describe('galleryTemplates', () => {
  it('reads each template as git tracks it', () => {
    const root = fixtureRepo();
    assert.deepEqual(galleryTemplates(root), [
      {
        slug: 'a',
        manifest: {},
        sources: [['src/App.tsx', `import { Box } from '${LIB}';`]],
      },
      {
        slug: 'b',
        manifest: {},
        sources: [['src/App.tsx', `import { Hero } from '${LIB}';`]],
      },
    ]);
  });
});

describe('main', () => {
  const sink = () => {
    let text = '';
    return { write: chunk => (text += chunk), text: () => text };
  };

  it('prints the report', () => {
    const root = fixtureRepo();
    const out = sink();
    main([], { root, index, out });
    assert.match(out.text(), /^# Template coverage\n/);
    assert.match(out.text(), /The gallery uses 2 of the 10 components/);
  });

  it('adds what the gallery uses to the baseline with --write', () => {
    const root = fixtureRepo();
    const baseline = join(root, 'baseline.json');
    writeFileSync(baseline, baselineText(['Title']));
    const out = sink();
    main(['--write'], { root, baseline, index, out });
    assert.deepEqual(readBaseline(baseline), ['Box', 'Hero', 'Title']);
    assert.match(out.text(), /\(3 components the gallery uses\)\n$/);
  });
});
