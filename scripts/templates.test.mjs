/**
 * The reader of templates/ (lib/templates.mjs): the taxonomy, each
 * template's manifest, the standalone project a template is, and the checks
 * that keep each one a complete project StackBlitz can open on its own,
 * crediting its upstream, with its docs screenshot (#1120, #1121, #2702).
 *
 * Every function takes a root, so most of this file builds a small fixture
 * repository (lib/template-fixture.mjs, with the repo's own taxonomy and
 * schemas) and breaks one thing at a time. A template is what git tracks,
 * as it is for the mirror's generator, so each fixture is a git repository
 * with its files staged. The first tests run the reader over the repo.
 */
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { afterEach, describe, it } from 'vitest';
import {
  BASE_DIR,
  BASE_PACKAGE,
  LOCAL_INSTALL_FILES,
  MANIFEST,
  MANIFEST_SCHEMA,
  TAXONOMY,
  TEMPLATES_DIR,
  TEMPLATES_REPO,
  TemplateError,
  bestaxRangeProblem,
  checkTemplates,
  devCommand,
  featuredFirst,
  importSpecifiers,
  importedPackage,
  isHttpsUrl,
  isRegistrySpecifier,
  listTemplateFiles,
  materializeTemplate,
  pageUrl,
  partDir,
  projectFiles,
  readTaxonomy,
  readTemplates,
  scriptCommands,
  sourceUrl,
  stackblitzUrl,
  taxonomyIndex,
  templatePaths,
  trackedTemplates,
} from './lib/templates.mjs';
import {
  PORT_MANIFEST,
  fixtureRepo,
  git,
  stage,
  writeBase,
  writeFile as write,
  writePart,
  writeManifest,
} from './lib/template-fixture.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));

/** The base's own package.json, which every fixture project starts from. */
const BASE = JSON.parse(
  readFileSync(join(REPO, BASE_DIR, BASE_PACKAGE), 'utf8')
);

/** The library's floor in the base, as a release: the fixture's version. */
const VERSION = BASE.dependencies['@allxsmith/bestax-bulma'].slice(1);

/** A port's manifest with the package its sources import beyond the base. */
const MANIFEST_DEPS = Object.freeze({
  ...PORT_MANIFEST,
  dependencies: { '@fortawesome/fontawesome-free': '^7.2.0' },
});

/** What a scaffold's sources import, so the dependency check has work. */
const SOURCES = {
  'src/main.tsx': [
    "import { StrictMode } from 'react';",
    "import { createRoot } from 'react-dom/client';",
    "import '@allxsmith/bestax-bulma/bestax.css';",
    "import '@fortawesome/fontawesome-free/css/all.min.css';",
    "import './index.css';",
    "import App from './App.tsx';",
    '',
  ].join('\n'),
  'src/App.tsx': [
    'import {',
    '  Button,',
    '  Section,',
    "} from '@allxsmith/bestax-bulma';",
    '',
    '/* Not an import: import x from "commented-out"; */',
    'export default function App() {',
    '  return null;',
    '}',
    '',
  ].join('\n'),
  'src/index.css': '',
};

const AUTH_KIT = 'block:auth-kit';
const AUTH_KIT_SHOWCASE = 'auth-kit-showcase';

/** The kit's pages a template may list, and what each shows of its own. */
const SHOWS_THE_TEMPLATE = {
  'sign-in': "the template's art, brand and tagline beside the form",
  'sign-up': "the template's art, brand and tagline beside the form",
  'account/security': "the template's app frame around the account pages",
};

/** The kit's pages its showcase leaves out, and what each needs to open. */
const NEEDS_A_FLOW = {
  'sign-up/verify': 'a sign-up under way',
  'sign-up/finish': 'a sign-up whose email is verified',
  'sign-in/two-factor': 'a sign-in waiting for its second factor',
  'sign-in/link/confirm': 'the link an email carries',
  'sso/authorize': 'a single sign-on under way',
  'sso/callback': 'a single sign-on under way',
  'reset-password': 'the link an email carries',
  'sign-in/unlock': 'the link an email carries',
  'email/undo': 'the link an email carries',
  invitation: 'the link an email carries',
  'invitation/joined': 'an invitation just accepted',
  'account-recovery/cancel': 'the link an email carries',
};

/** A TypeScript file, parsed. */
const parse = file =>
  ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  );

/**
 * The routes in a router's `file` that only send the visitor on, as
 * `loader: () => redirect('/app')`: `{ from, to }`, each a path. A redirect
 * whose address or condition is worked out in code isn't one.
 */
function plainRedirects(file) {
  const found = [];
  const visit = (node, parent) => {
    let at = parent;
    if (ts.isObjectLiteralExpression(node)) {
      const value = key =>
        node.properties.find(property => property.name?.getText() === key)
          ?.initializer;
      const path = value('path')?.text;
      if (path) at = posix.resolve(parent, path);
      const sent = value('loader')?.body;
      if (
        sent &&
        ts.isCallExpression(sent) &&
        sent.expression.getText() === 'redirect' &&
        ts.isStringLiteral(sent.arguments[0])
      ) {
        found.push({ from: at, to: sent.arguments[0].text });
      }
    }
    ts.forEachChild(node, child => visit(child, at));
  };
  visit(parse(file), '/');
  return found;
}

/**
 * Every page the auth kit brings, read from the routes in its routes.tsx
 * that `page()` gives a title: `{ list, path, title }`, `list` the array of
 * routes it is in.
 */
function authKitPages() {
  const file = join(REPO, partDir(AUTH_KIT), 'src/routes.tsx');
  const pages = [];
  const visit = (node, list) => {
    if (ts.isObjectLiteralExpression(node)) {
      const path = node.properties.find(
        property => property.name?.getText() === 'path'
      )?.initializer.text;
      const [title] = node.properties
        .filter(ts.isSpreadAssignment)
        .map(({ expression }) => expression)
        .filter(call => call.expression?.getText() === 'page')
        .map(call => call.arguments[0].text);
      if (path && title) pages.push({ list, path, title });
    }
    ts.forEachChild(node, child => visit(child, list));
  };
  for (const statement of parse(file).statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList
      .declarations) {
      if (/^(auth|account|error)Routes$/.test(name.getText())) {
        visit(initializer, name.getText());
      }
    }
  }
  return pages;
}

/**
 * Whether a template's `listed` page is the kit's `page`. The account pages
 * go wherever a template mounts them, and the kit's `*` answers any address
 * nothing else does, so its title says which page it is.
 */
const isKitPage = (listed, { list, path, title }) =>
  path === '*'
    ? listed.title === title
    : list === 'accountRoutes'
      ? listed.path.endsWith(`/${path}`)
      : listed.path === `/${path}`;

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A fixture repository, removed after the test. */
function repo(options) {
  const root = fixtureRepo(options);
  roots.push(root);
  return root;
}

/** A temporary folder, removed after the test. */
function scratch() {
  const dir = join(
    tmpdir(),
    `templates-out-${process.pid}-${roots.length}-${Date.now()}`
  );
  roots.push(dir);
  return dir;
}

/**
 * A template folder that passes, under `slug`, with `manifest`, and its
 * screenshot.
 */
function writeTemplate(root, slug = 'login', manifest = MANIFEST_DEPS) {
  const dir = `templates/${slug}`;
  for (const file of ['index.html', 'public/bestax.svg']) {
    write(root, `${dir}/${file}`, '');
  }
  for (const [file, content] of Object.entries(SOURCES)) {
    write(root, `${dir}/${file}`, content);
  }
  const { origin } = manifest;
  write(
    root,
    `${dir}/LICENSE`,
    `MIT License\n\n${origin.copyright}\n\nCopyright (c) Alex Smith\n`
  );
  write(
    root,
    `${dir}/README.md`,
    `Ported from ${origin.source} at ${origin.sourceSha}.\n\n` +
      `In this repository, run \`${devCommand(slug)}\`.\n`
  );
  writeManifest(root, slug, manifest);
  write(root, `docs/static/img/templates/${slug}.jpg`, '');
}

/**
 * A repository laid out like this one: bulma-ui's manifest, the taxonomy
 * and schemas, the base, and a passing template and screenshot for each
 * slug, all staged.
 */
function tree({ slugs = ['login'], version = VERSION, taxonomy } = {}) {
  const root = repo({ taxonomy });
  write(root, 'bulma-ui/package.json', JSON.stringify({ version }));
  writeBase(root);
  for (const slug of slugs) writeTemplate(root, slug);
  stage(root);
  return root;
}

/** The fixture with `login`'s manifest replaced, staged. */
function withManifest(manifest) {
  const root = tree();
  writeManifest(root, 'login', manifest);
  stage(root);
  return root;
}

/** The reader's problems for a fixture. */
const readProblems = root => readTemplates(root).problems;

/** Assert exactly one problem, matching `pattern`. */
function assertOne(problems, pattern) {
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0], pattern);
}

/** A copy of the repo's taxonomy, to change in a test. */
const taxonomyCopy = () =>
  JSON.parse(readFileSync(join(REPO, TAXONOMY), 'utf8'));

/** A regex literal with an @ in it that's tested, or kept in a constant. */
const AT_PATTERN =
  /\/((?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+)\/([a-z]*)(?=\s*(?:\.test\(|;))/g;

/** A refusal that asks only whether there's an @. */
const AT_ONLY =
  /!\s*[\w.?()[\]'"`]+\.includes\((['"`])@\1\)|\.indexOf\((['"`])@\2\)\s*(?:<\s*0|===?\s*-1)/;

/** Whether `source` checks an email in a way that takes a bad one. */
function looseEmail(source) {
  if (AT_ONLY.test(source)) return true;
  return [...source.matchAll(AT_PATTERN)].some(([, body, flags]) => {
    if (!body.includes('@')) return false;
    let pattern;
    try {
      pattern = new RegExp(body, flags.replace(/[gy]/g, ''));
    } catch {
      return false; // Slashes that weren't a regex.
    }
    return (
      pattern.test('ana@example.com') &&
      ['ana@reyes@example.com', 'ana@', 'ana@example'].some(bad =>
        pattern.test(bad)
      )
    );
  });
}

describe('looseEmail', () => {
  for (const source of [
    String.raw`/^\S+@\S+\.\S+$/.test(email)`,
    String.raw`/^[^\s@]+@\S+$/.test(email)`,
    String.raw`const EMAIL = /^.+@.+\..+$/i;`,
    '!/@/.test(email)',
    "!email?.includes('@')",
    "!email.trim().includes('@')",
    "!form['email'].includes('@')",
    "email.indexOf('@') < 0",
  ])
    it(`finds ${source}`, () => assert.equal(looseEmail(source), true));

  for (const source of [
    String.raw`/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)`,
    String.raw`/^(?!.*@.*@)\S+@\S+\.\S+$/.test(email)`,
    String.raw`/^[=+\-@\t\r]/.test(cell)`,
    "email.includes('@') ? 'Check the domain' : 'Add an @'",
    "import { Box } from '@allxsmith/bestax-bulma';",
  ])
    it(`passes ${source}`, () => assert.equal(looseEmail(source), false));
});

describe('the repo', () => {
  it('holds every template, manifest and screenshot to the rules', () => {
    assert.deepEqual(checkTemplates(REPO), []);
  });

  it('reads a record for every template folder', () => {
    const { templates, problems } = readTemplates(REPO);
    assert.deepEqual(problems, []);
    assert.deepEqual(
      templates.map(t => t.slug),
      templatePaths(trackedTemplates(REPO)).slugs
    );
  });

  it('keeps the name the demo owner had before out of templates/', () => {
    // The auth kit's mock looks for the owner's first address in a returning
    // visitor's browser, so the address is the one place the name may stay.
    const FIRST_ADDRESS = 'avery.okonjo@example.com';
    const uses = trackedTemplates(REPO).flatMap(path => [
      ...(/(?<![a-z])avery/i.test(path) ? [path] : []),
      ...readFileSync(join(REPO, path), 'utf8')
        .split('\n')
        .flatMap((line, i) =>
          /(?<![a-z])avery/i.test(line.replaceAll(FIRST_ADDRESS, ''))
            ? [`${path}:${i + 1}`]
            : []
        ),
    ]);
    assert.deepEqual(
      uses,
      [],
      'the signed-in demo person is Casey Miller, and anyone else takes ' +
        'another plain name, as templates/CLAUDE.md says'
    );
  });

  it("lists the auth kit's own pages in its showcase, and elsewhere only the ones a template makes its own", () => {
    const kit = authKitPages();
    for (const list of ['authRoutes', 'accountRoutes', 'errorRoutes']) {
      assert.ok(
        kit.some(page => page.list === list),
        `no page read from ${list} in the kit's routes.tsx`
      );
    }
    const paths = kit.map(page => page.path);
    for (const path of Object.keys({ ...SHOWS_THE_TEMPLATE, ...NEEDS_A_FLOW }))
      assert.ok(paths.includes(path), `the kit has no page at ${path}`);

    const { templates } = readTemplates(REPO);
    const showcase = templates.find(t => t.slug === AUTH_KIT_SHOWCASE);
    assert.deepEqual(
      kit
        .filter(page => !showcase.pages.some(listed => isKitPage(listed, page)))
        .map(page => page.path)
        .sort(),
      Object.keys(NEEDS_A_FLOW).sort(),
      `${AUTH_KIT_SHOWCASE} lists every page of the kit but the ones ` +
        'NEEDS_A_FLOW names, as templates/CLAUDE.md says'
    );
    assert.deepEqual(
      templates
        .filter(t => t !== showcase && t.parts.includes(AUTH_KIT))
        .flatMap(t =>
          t.pages
            .filter(listed =>
              kit.some(
                page =>
                  !Object.hasOwn(SHOWS_THE_TEMPLATE, page.path) &&
                  isKitPage(listed, page)
              )
            )
            .map(listed => `${t.slug} ${listed.path}`)
        ),
      [],
      "these are the kit's own pages, which its showcase lists: leave them " +
        "out of the template's pages, as templates/CLAUDE.md says, or name " +
        'one the template makes its own in SHOWS_THE_TEMPLATE'
    );
  });

  it('lists a page that only redirects, or the page it opens, but not both', () => {
    const redirects = readTemplates(REPO).templates.flatMap(
      ({ slug, pages }) => {
        const file = join(REPO, TEMPLATES_DIR, slug, 'src/App.tsx');
        if (!existsSync(file)) return [];
        return plainRedirects(file).map(({ from, to }) => ({
          route: `${slug} ${from} -> ${to}`,
          both: [from, to].every(path =>
            pages.some(page => page.path === path)
          ),
        }));
      }
    );
    assert.ok(redirects.length > 0, 'no redirect read from any src/App.tsx');
    assert.deepEqual(
      redirects.filter(({ both }) => both).map(({ route }) => route),
      [],
      'both ends are in `pages`, so the gallery shows the same page twice: ' +
        'list the first alone, under the name of the page it opens, as ' +
        'templates/CLAUDE.md says'
    );
  });

  it('checks an email for one @ and a domain with a dot', () => {
    const found = git(REPO, 'ls-files', '-z', '--', 'templates')
      .split('\0')
      .filter(path => /\.[cm]?[jt]sx?$/.test(path))
      .filter(path => looseEmail(readFileSync(join(REPO, path), 'utf8')));
    assert.deepEqual(
      found,
      [],
      `${found.join(', ')}: the email check takes "ana@reyes@example.com", "ana@" or ` +
        String.raw`"ana@example". Use /^[^\s@]+@[^\s@]+\.[^\s@]+$/ instead. ` +
        "To pick a message for an address already refused, write includes('@') with no !."
    );
  });

  it('ignores what a local install writes, in its root .gitignore', () => {
    // The root file, not a template's own, which ships to the mirror.
    for (const name of LOCAL_INSTALL_FILES) {
      const path = `templates/any-template/${name}`;
      const [source] = git(REPO, 'check-ignore', '--verbose', path).split(':');
      assert.equal(source, '.gitignore', `${path} is ignored at the root`);
    }
  });

  it('links to no bare #, which goes to the top and not to a section', () => {
    const bare = trackedTemplates(REPO)
      .filter(path => /\.(?:[jt]sx?|html)$/.test(path))
      .flatMap(path =>
        readFileSync(join(REPO, path), 'utf8')
          .split('\n')
          .flatMap((line, i) =>
            /\b(?:href|to)\s*[=:]\s*\{?\s*["'`]#["'`]/.test(line)
              ? [`${path}:${i + 1}`]
              : []
          )
      );
    assert.deepEqual(
      bare,
      [],
      'link to a section or a page, and leave the href off until there is one'
    );
  });
});

describe('a tree of templates', () => {
  it('passes with nothing in it', () => {
    const root = tree({ slugs: [] });
    assert.deepEqual(checkTemplates(root), []);
    assert.deepEqual(readTemplates(root).templates, []);
  });

  it('passes with a complete template', () => {
    assert.deepEqual(checkTemplates(tree()), []);
  });

  it('reports a folder with no manifest', () => {
    const root = tree();
    rmSync(join(root, `templates/login/${MANIFEST}`));
    stage(root);
    assertOne(
      readProblems(root),
      /templates\/login\/ has no template\.json that git tracks; write one/
    );
    assert.deepEqual(readTemplates(root).templates, []);
  });

  it('reports a folder whose name is not a slug, and skips one of _', () => {
    const root = tree();
    write(root, 'templates/Stray/index.html', '');
    writePart(root, 'block:hero');
    stage(root);
    assertOne(
      readProblems(root),
      /templates\/Stray\/ is not a template's name/
    );
  });

  it('reports a missing screenshot, and one that belongs to nothing', () => {
    const root = tree();
    rmSync(join(root, 'docs/static/img/templates/login.jpg'));
    write(root, 'docs/static/img/templates/gone.jpg', '');
    const problems = checkTemplates(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(problems[0], /no docs\/static\/img\/templates\/login\.jpg/);
    assert.match(problems[1], /gone\.jpg belongs to no template/);
  });

  it('reads what git tracks, as the mirror does, and nothing else', () => {
    const root = tree();
    // None of this is tracked, so none of it is a template's yet: a folder
    // being drafted, a local install's lockfile, an image not yet added.
    writeTemplate(root, 'draft');
    rmSync(join(root, 'docs/static/img/templates/draft.jpg'));
    write(root, 'templates/login/package-lock.json', '{}');
    write(root, 'templates/login/public/hero.jpg', '');
    assert.deepEqual(checkTemplates(root), []);
    assert.ok(!listTemplateFiles(root, 'login').includes('public/hero.jpg'));
  });

  it('splits the listing into templates the way the generator does', () => {
    const { slugs, files } = templatePaths([
      'templates/CLAUDE.md',
      'templates/taxonomy.json',
      'templates/eslint.config.js',
      'templates/login/src/App.tsx',
      'templates/hotel/index.html',
      'templates/_blocks/hero/Hero.tsx',
    ]);
    assert.deepEqual(slugs, ['hotel', 'login']);
    assert.deepEqual(
      files.map(f => [f.path, f.source]),
      [
        ['hotel/index.html', 'templates/hotel/index.html'],
        ['login/src/App.tsx', 'templates/login/src/App.tsx'],
      ]
    );
  });
});

describe('a manifest', () => {
  it('becomes a record with the optional fields filled in', () => {
    const [record] = readTemplates(tree()).templates;
    assert.equal(record.slug, 'login');
    assert.equal(record.dir, 'templates/login');
    assert.equal(record.$schema, undefined);
    assert.equal(record.title, 'Login');
    assert.deepEqual(record.industries, []);
    assert.deepEqual(record.tags, []);
    assert.deepEqual(record.accessibility, []);
    assert.deepEqual(record.skips, {});
    assert.equal(record.featured, false);
    assert.equal(record.flagship, false);
    assert.deepEqual(record.origin, PORT_MANIFEST.origin);
  });

  it("gives every facet's values, in the taxonomy's order", () => {
    const [record] = readTemplates(
      withManifest({
        ...PORT_MANIFEST,
        style: ['glass', 'minimal'],
        accessibility: ['rtl'],
        pages: [
          { path: '/', title: 'Home' },
          { path: '/#/about', title: 'About' },
        ],
      })
    ).templates;
    assert.deepEqual(record.facets, {
      pages: ['multi-page'],
      style: ['glass', 'minimal'],
      scheme: ['light'],
      layout: ['full-bleed-hero'],
      stack: ['vite', 'typescript'],
      accessibility: ['rtl'],
      origin: ['ported'],
      level: ['starter'],
    });
    assert.deepEqual(
      Object.keys(record.facets),
      taxonomyCopy()
        .facets.map(facet => facet.id)
        .filter(id => id !== 'uses')
    );
  });

  it('reads the Stack facet from the package.json it ships', () => {
    const stackOf = (manifest, base = BASE) => {
      const root = tree({ slugs: [] });
      writeTemplate(root, 'login', manifest);
      write(root, `${BASE_DIR}/${BASE_PACKAGE}`, JSON.stringify(base));
      stage(root);
      return readTemplates(root).templates[0].facets.stack;
    };
    assert.deepEqual(stackOf(MANIFEST_DEPS), ['vite', 'typescript']);
    const devDependencies = without(BASE.devDependencies, 'typescript');
    assert.deepEqual(
      stackOf(
        {
          ...MANIFEST_DEPS,
          dependencies: { ...MANIFEST_DEPS.dependencies, next: '^16.0.0' },
        },
        { ...BASE, devDependencies }
      ),
      ['vite', 'next', 'javascript']
    );
    // A base with files and no package.json writes no project, so the
    // template has no record until the base is fixed.
    const root = tree();
    git(root, 'rm', '--quiet', '--force', `${BASE_DIR}/${BASE_PACKAGE}`);
    const broken = readTemplates(root);
    assert.deepEqual(broken.templates, []);
    assert.ok(
      broken.problems.some(p => /_base\/package\.json is not tracked/.test(p)),
      broken.problems.join('\n')
    );
  });

  it('names a generated value the taxonomy lacks', () => {
    const taxonomy = taxonomyCopy();
    const stack = taxonomy.facets.find(facet => facet.id === 'stack');
    stack.values = stack.values.filter(value => value.id !== 'vite');
    const { problems, templates } = readTemplates(tree({ taxonomy }));
    assertOne(
      problems,
      /facet "stack" has no value "vite", which templates\/login has; add it/
    );
    assert.deepEqual(templates, []);
  });

  it('is held to its schema, naming the field and what it is for', () => {
    const { origin, ...rest } = PORT_MANIFEST;
    const problems = readProblems(
      withManifest({
        ...rest,
        origin: { ...origin, sourceSha: 'abc1234' },
        license: 'GPL-3.0',
        extra: true,
      })
    );
    assert.equal(problems.length, 3, problems.join('\n'));
    assert.ok(
      problems.every(p => p.startsWith('templates/login/template.json: ')),
      problems.join('\n')
    );
    assert.ok(problems.some(p => /`origin\.sourceSha` is "abc1234"/.test(p)));
    assert.ok(
      problems.some(p => /`license` is "GPL-3\.0", not one of MIT/.test(p))
    );
    assert.ok(problems.some(p => /unknown field `extra`/.test(p)));
    assert.deepEqual(readTemplates(withManifest({ ...rest })).templates, []);
  });

  it("needs a port's upstream credit, and not an original's", () => {
    const { type, author } = PORT_MANIFEST.origin;
    const bare = { type, author };
    const port = readProblems(withManifest({ ...PORT_MANIFEST, origin: bare }));
    assert.equal(port.length, 4, port.join('\n'));
    for (const field of ['source', 'sourceSha', 'demo', 'copyright']) {
      assert.ok(
        port.some(p => p.includes(`\`origin\` needs \`${field}\``)),
        field
      );
    }
    const original = {
      ...PORT_MANIFEST,
      origin: { type: 'original', author: { name: 'bestax' } },
    };
    assert.deepEqual(readProblems(withManifest(original)), []);
  });

  it('names only values the taxonomy lists', () => {
    const problems = readProblems(
      withManifest({
        ...PORT_MANIFEST,
        kind: 'app-screens/nope',
        industries: ['technology/quantum'],
        style: ['shiny'],
        origin: { ...PORT_MANIFEST.origin, type: 'borrowed' },
      })
    );
    assert.equal(problems.length, 4, problems.join('\n'));
    assert.match(
      problems[0],
      /`kind` is "app-screens\/nope", which templates\/taxonomy\.json does not list/
    );
    assert.match(problems[1], /an industry is "technology\/quantum"/);
    assert.match(problems[2], /`style` \(the Style facet\) is "shiny"/);
    assert.match(
      problems[3],
      /`origin\.type` \(the Origin facet\) is "borrowed"/
    );
  });

  it("names one of its pages as its card's, or none", () => {
    const pages = [
      { path: '/', title: 'Sign in' },
      { path: '/app', title: 'Overview' },
    ];
    assert.deepEqual(
      readProblems(withManifest({ ...PORT_MANIFEST, pages, card: '/app' })),
      []
    );
    assertOne(
      readProblems(withManifest({ ...PORT_MANIFEST, pages, card: '/admin' })),
      /`card` is "\/admin", which `pages` does not list; name one of its paths/
    );
    assertOne(
      readProblems(withManifest({ ...PORT_MANIFEST, pages, card: 7 })),
      /`card` must be a string/
    );
  });

  it('lists each page once, the home page first', () => {
    const home = { path: '/', title: 'Home' };
    assertOne(
      readProblems(
        withManifest({
          ...PORT_MANIFEST,
          pages: [home, { ...home, title: 'Again' }],
        })
      ),
      /`pages` lists "\/", which opens the same page as "\/"/
    );
    // Two spellings of one address are one page; a hash is a page of its own.
    assertOne(
      readProblems(
        withManifest({
          ...PORT_MANIFEST,
          pages: [
            home,
            { path: '/#/fruits', title: 'Fruits' },
            { path: '/.', title: 'Home again' },
          ],
        })
      ),
      /`pages` lists "\/\.", which opens the same page as "\/"/
    );
    assertOne(
      readProblems(
        withManifest({
          ...PORT_MANIFEST,
          pages: [{ path: '/about', title: 'About' }],
        })
      ),
      /`pages\[0\]\.path` must be "\/"/
    );
  });

  it('keeps every page inside the template', () => {
    for (const path of [
      '//elsewhere',
      '/../rent',
      '/a/../../b',
      '/x?y=1',
      '/\\\\evil.example/x',
      '/..\\rent',
      '/%2e%2e/rent',
    ]) {
      assertOne(
        readProblems(
          withManifest({
            ...PORT_MANIFEST,
            pages: [...PORT_MANIFEST.pages, { path, title: 'Out' }],
          })
        ),
        /`pages\[1\]\.path` is .*, which does not match/
      );
    }
    const inside = ['/services', '/a/b', '/#/fruits', '/a..b'].map(path => ({
      path,
      title: path,
    }));
    assert.deepEqual(
      readProblems(
        withManifest({
          ...PORT_MANIFEST,
          pages: [...PORT_MANIFEST.pages, ...inside],
        })
      ),
      []
    );
  });

  it('must be JSON in a regular file', () => {
    assertOne(
      readProblems(withManifest('{')),
      /template\.json is not valid JSON/
    );
    const root = tree();
    rmSync(join(root, `templates/login/${MANIFEST}`));
    mkdirSync(join(root, `templates/login/${MANIFEST}`));
    assertOne(
      readProblems(root),
      /template\.json is tracked but not a regular file/
    );
    rmSync(join(root, `templates/login/${MANIFEST}`), { recursive: true });
    assertOne(
      readProblems(root),
      /template\.json is tracked but missing on disk/
    );
  });
});

describe('the taxonomy', () => {
  it('is read and checked on its own', () => {
    const { taxonomy, problems } = readTaxonomy(REPO);
    assert.deepEqual(problems, []);
    const index = taxonomyIndex(taxonomy);
    assert.equal(index.kinds.get('store').label, 'Store');
    assert.equal(index.kinds.get('store/storefront').label, 'Storefront');
    assert.equal(index.industries.get('food/hotel').label, 'Hotel');
    assert.equal(
      index.facets.get('scheme').values.get('both').label,
      'Light and dark'
    );
  });

  it('is held to its schema', () => {
    const taxonomy = taxonomyCopy();
    taxonomy.kinds[0].label = 'x'.repeat(41);
    delete taxonomy.facets[0].description;
    const { taxonomy: read, problems } = readTaxonomy(tree({ taxonomy }));
    assert.equal(read, null);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.ok(problems.every(p => p.startsWith(`${TAXONOMY}: `)));
  });

  it('gives every value a label with something to read', () => {
    const taxonomy = taxonomyCopy();
    taxonomy.kinds[0].label = ' ';
    taxonomy.facets[0].values[0].label = 'One page ';
    const problems = readTaxonomy(tree({ taxonomy })).problems;
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.ok(
      problems.every(p => /\.label` is .*, which does not match/.test(p))
    );
  });

  it('lists each id once at each level', () => {
    const taxonomy = taxonomyCopy();
    taxonomy.kinds.push(taxonomy.kinds[0]);
    taxonomy.industries[0].children.push(taxonomy.industries[0].children[0]);
    taxonomy.facets[1].values.push(taxonomy.facets[1].values[0]);
    taxonomy.facets.push(taxonomy.facets[0]);
    const problems = readTaxonomy(tree({ taxonomy })).problems;
    assert.equal(problems.length, 4, problems.join('\n'));
    assert.ok(
      problems.every(p => /twice$/.test(p)),
      problems.join('\n')
    );
  });

  it('says where each facet comes from', () => {
    const facet = (id, source) => ({
      id,
      label: id,
      description: 'A facet.',
      values: [{ id: 'a', label: 'A', description: 'A value.' }],
      ...source,
    });
    const taxonomy = taxonomyCopy();
    taxonomy.facets.push(
      facet('both-ways', { field: 'style', generated: true }),
      facet('neither'),
      facet('nobody-makes', { generated: true }),
      facet('no-field', { field: 'colour' })
    );
    const problems = readTaxonomy(tree({ taxonomy })).problems;
    assert.equal(problems.length, 4, problems.join('\n'));
    assert.match(problems[0], /"both-ways" needs either `field`/);
    assert.match(problems[1], /"neither" needs either `field`/);
    assert.match(problems[2], /"nobody-makes" is generated, and no tool/);
    assert.match(
      problems[3],
      /"no-field" reads `colour`, which templates\/template\.schema\.json does not/
    );
  });

  it('gives an intro to every kind and industry a template carries', () => {
    const taxonomy = taxonomyCopy();
    const screens = taxonomy.kinds.find(kind => kind.id === 'app-screens');
    delete screens.intro;
    delete screens.children.find(child => child.id === 'auth').intro;
    const root = tree({ taxonomy, slugs: ['login', 'signin', 'other'] });
    writeManifest(root, 'other', {
      ...PORT_MANIFEST,
      kind: 'store/storefront',
    });
    stage(root);
    const { problems, templates } = readTemplates(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(
      problems[0],
      /kinds "app-screens" has no `intro`, and templates\/login, templates\/signin carry it/
    );
    assert.match(problems[1], /kinds "app-screens\/auth" has no `intro`/);
    // The templates that carry it keep no record, and the others do.
    assert.deepEqual(
      templates.map(t => t.slug),
      ['other']
    );
    // The same value with no template carrying it needs none.
    assert.deepEqual(readProblems(tree({ taxonomy, slugs: [] })), []);
  });

  it('must be tracked, as must both schemas', () => {
    const root = tree();
    git(root, 'rm', '--cached', '--quiet', TAXONOMY);
    assertOne(readProblems(root), /taxonomy\.json is not tracked by git/);
    const schemaless = tree();
    git(schemaless, 'rm', '--cached', '--quiet', MANIFEST_SCHEMA);
    assertOne(
      readProblems(schemaless),
      /template\.schema\.json is not tracked by git/
    );
  });

  it('refuses a schema that uses a keyword the checker does not read', () => {
    const root = tree();
    const file = 'templates/template.schema.json';
    const schema = JSON.parse(readFileSync(join(root, file), 'utf8'));
    schema.properties.title.oneOf = [];
    write(root, file, JSON.stringify(schema));
    assertOne(readProblems(root), /template\.schema\.json: .* uses `oneOf`/);
  });
});

describe('a template as a project', () => {
  it("is the base's files and its own, less the manifest", () => {
    const root = tree();
    const files = listTemplateFiles(root, 'login');
    for (const file of ['tsconfig.json', 'vite.config.ts', '.gitignore']) {
      assert.ok(files.includes(file), file);
    }
    assert.ok(files.includes('package.json'));
    assert.ok(files.includes('src/App.tsx'));
    assert.ok(!files.includes(MANIFEST));
    assert.ok(!files.some(file => file.startsWith('preview/')));
    assert.deepEqual(files, [...files].sort());
  });

  it("writes a package.json from the base's and the manifest's", async () => {
    const root = tree();
    write(root, 'templates/login/bin/run.sh', '#!/bin/sh\n', 0o755);
    stage(root);
    const files = await projectFiles(root, 'login');
    const byPath = Object.fromEntries(files.map(f => [f.path, f]));
    assert.equal(byPath['bin/run.sh'].mode, 0o755);
    assert.equal(byPath['package.json'].mode, 0o644);
    const pkg = JSON.parse(byPath['package.json'].content.toString());
    assert.equal(pkg.name, 'login');
    assert.deepEqual(pkg.scripts, BASE.scripts);
    assert.deepEqual(pkg.dependencies, {
      ...BASE.dependencies,
      ...MANIFEST_DEPS.dependencies,
    });
    assert.equal(byPath[MANIFEST], undefined);
    assert.equal(byPath['pnpm-workspace.yaml'], undefined);
  });

  it('refuses a link, a missing file, a directory and an unknown slug', async () => {
    const root = tree();
    symlinkSync('/etc/hosts', join(root, 'templates/login/public/hosts'));
    stage(root);
    rmSync(join(root, 'templates/login/index.html'));
    rmSync(join(root, 'templates/login/src/index.css'));
    mkdirSync(join(root, 'templates/login/src/index.css'));
    const err = await projectFiles(root, 'login').catch(e => e);
    assert.ok(err instanceof TemplateError);
    assert.equal(err.problems.length, 3, err.message);
    assert.match(
      err.message,
      /templates\/login\/index\.html is tracked but missing/
    );
    assert.match(
      err.message,
      /templates\/login\/public\/hosts is a symbolic link/
    );
    assert.match(
      err.message,
      /templates\/login\/src\/index\.css is tracked but not a regular/
    );
    const none = await projectFiles(root, 'nope').catch(e => e);
    assert.match(none.message, /templates\/nope\/ holds no file git tracks/);
  });

  it('materializes into an empty folder, as it reads', async () => {
    const root = tree();
    write(root, 'templates/login/bin/run.sh', '#!/bin/sh\n', 0o755);
    stage(root);
    const out = scratch();
    const written = await materializeTemplate(root, 'login', out);
    assert.deepEqual(written, listTemplateFiles(root, 'login'));
    for (const { path, content, mode } of await projectFiles(root, 'login')) {
      const file = join(out, path);
      assert.ok(readFileSync(file).equals(content), path);
      assert.equal(statSync(file).mode & 0o777, mode, path);
    }
    assert.ok(!existsSync(join(out, MANIFEST)));
    const again = await materializeTemplate(root, 'login', out).catch(e => e);
    assert.match(again.message, /is not empty/);
    assert.ok(readdirSync(out).length > 0);
    const file = join(out, 'package.json');
    const into = await materializeTemplate(root, 'login', file).catch(e => e);
    assert.equal(into.code, 'ENOTDIR');
  });

  it('materializes the real templates as they ship', async () => {
    const out = scratch();
    const written = await materializeTemplate(REPO, 'tropico', out);
    assert.ok(written.includes('package.json'));
    assert.ok(!written.includes(MANIFEST));
  });

  it('refuses a manifest it cannot read', async () => {
    const root = tree();
    write(root, `templates/login/${MANIFEST}`, '{');
    const err = await projectFiles(root, 'login').catch(e => e);
    assert.ok(err instanceof TemplateError);
    assert.match(err.message, /template\.json is not valid JSON/);
  });
});

describe("the repo's templates on the base", () => {
  // The ports shipped create-bestax's vite-ts scaffold's configs, byte for
  // byte, before the base took them over, and a template is still that
  // scaffold: so the base's are the scaffold's, and every port ships them.
  const SCAFFOLD = join(REPO, 'create-bestax', 'templates', 'vite-ts');
  const CONFIGS = {
    '.gitignore': '_gitignore',
    'tsconfig.json': 'tsconfig.json',
    'tsconfig.app.json': 'tsconfig.app.json',
    'tsconfig.node.json': 'tsconfig.node.json',
    'vite.config.ts': 'vite.config.ts',
  };

  it("holds the base's configs to the vite-ts scaffold's, byte for byte", () => {
    for (const [file, scaffold] of Object.entries(CONFIGS)) {
      assert.ok(
        readFileSync(join(REPO, BASE_DIR, file)).equals(
          readFileSync(join(SCAFFOLD, scaffold))
        ),
        `${BASE_DIR}/${file} differs from the vite-ts scaffold's ${scaffold}`
      );
    }
  });

  it("ships them in every template, from the base or a part's root", async () => {
    const tracked = trackedTemplates(REPO);
    // The parts each template holds, those its parts need included.
    const partsOf = new Map(
      readTemplates(REPO, { tracked }).templates.map(t => [t.slug, t.parts])
    );
    for (const slug of templatePaths(tracked).slugs) {
      const files = await projectFiles(REPO, slug, { tracked });
      for (const file of Object.keys(CONFIGS)) {
        const shipped = files.find(f => f.path === file);
        // A part may bring its own in its root/, as the auth kit brings a
        // vite.config.ts, and then a template that holds it ships that one.
        // Only a part it holds: another part's would be a stray copy.
        const sources = [
          join(BASE_DIR, file),
          ...(partsOf.get(slug) ?? [])
            .map(id => `${partDir(id)}/root/${file}`)
            .filter(path => tracked.includes(path)),
        ];
        assert.ok(
          sources.some(source =>
            shipped?.content.equals(readFileSync(join(REPO, source)))
          ),
          `${slug} ships the base's ${file}, or a part's that replaces it`
        );
        assert.ok(
          !tracked.includes(`templates/${slug}/${file}`),
          `templates/${slug} keeps no copy of ${file}`
        );
      }
    }
  });
});

describe("the repo's templates and parts on React Router", () => {
  it("keep scroll places with the scroll-memory block, not the router's ScrollRestoration", () => {
    const BLOCK = 'templates/_blocks/scroll-memory/';
    const own = trackedTemplates(REPO)
      .filter(path => /\.[jt]sx?$/.test(path) && !path.startsWith(BLOCK))
      .filter(path =>
        /\bScrollRestoration\b/.test(readFileSync(join(REPO, path), 'utf8'))
      );
    assert.deepEqual(own, []);
  });

  it('render ScrollMemory in every template on React Router but a one-page dashboard', () => {
    const tracked = trackedTemplates(REPO);
    const without = readTemplates(REPO, { tracked })
      // A dashboard on the dashboard-frame block is one page, and Back and
      // Forward between its rows work without the block. With it, its search
      // goes to the top of the page: a panel's address, `#disk/space`, names
      // no element, and the frame brings the panel into view itself.
      .templates.filter(({ parts }) => !parts.includes('block:dashboard-frame'))
      .map(({ slug }) => slug)
      .filter(slug => {
        const source = tracked
          .filter(path => path.startsWith(`templates/${slug}/src/`))
          .filter(path => /\.[jt]sx?$/.test(path))
          .map(path => readFileSync(join(REPO, path), 'utf8'))
          .join('\n');
        return (
          /from 'react-router(?:\/dom)?'/.test(source) &&
          !source.includes('<ScrollMemory')
        );
      });
    assert.deepEqual(without, []);
  });
});

describe('addresses', () => {
  it('opens a template in StackBlitz from the mirror', () => {
    assert.equal(
      stackblitzUrl('login'),
      `https://stackblitz.com/github/${TEMPLATES_REPO}/tree/main/login?file=src/App.tsx`
    );
    assert.match(TEMPLATES_REPO, /^allxsmith\/[a-z-]+$/);
    assert.equal(
      sourceUrl('login'),
      'https://github.com/allxsmith/bestax/tree/main/templates/login'
    );
  });

  it('resolves a page under the base a template is served at', () => {
    for (const base of [
      'https://demo.bestax.io/tropico/',
      'https://demo.bestax.io/tropico',
    ]) {
      assert.equal(pageUrl(base, '/'), 'https://demo.bestax.io/tropico/');
      assert.equal(
        pageUrl(base, '/#/fruits'),
        'https://demo.bestax.io/tropico/#/fruits'
      );
      assert.equal(
        pageUrl(base, '/services'),
        'https://demo.bestax.io/tropico/services'
      );
    }
    assert.equal(
      pageUrl('http://127.0.0.1:4173/', '/book'),
      'http://127.0.0.1:4173/book'
    );
  });

  it('refuses a page that would resolve outside the template', () => {
    const base = 'https://demo.bestax.io/tropico/';
    for (const path of ['/..\\rent', '/%2e%2e/rent', '/a/../../rent']) {
      assert.throws(
        () => pageUrl(base, path),
        err =>
          err instanceof TemplateError &&
          /outside https:\/\/demo\.bestax\.io\/tropico\//.test(err.message),
        path
      );
    }
  });

  it('reads a path as a path, never as a scheme or a host', () => {
    const base = 'https://demo.bestax.io/tropico/';
    assert.equal(
      pageUrl(base, '/docs:api'),
      'https://demo.bestax.io/tropico/docs:api'
    );
    for (const path of ['//evil.example/x', '/\\\\evil.example']) {
      assert.ok(pageUrl(base, path).startsWith(base), path);
    }
  });

  it('orders the gallery featured first, then by title', () => {
    const t = (title, featured) => ({ title, featured });
    assert.deepEqual(
      featuredFirst([
        t('Rent'),
        t('Login', true),
        t('CV', false),
        t('Hotel'),
      ]).map(x => x.title),
      ['Login', 'CV', 'Hotel', 'Rent']
    );
  });
});

/**
 * The problems of the fixture with its base's package.json changed by
 * `change`, which takes the repo's and returns the fixture's.
 */
function withBase(change) {
  const root = tree();
  write(root, `${BASE_DIR}/${BASE_PACKAGE}`, JSON.stringify(change(BASE)));
  stage(root);
  return checkTemplates(root);
}

/** The problems of the fixture with `login`'s manifest replaced. */
const withOwn = manifest => checkTemplates(withManifest(manifest));

/** `object` without `key`. */
const without = (object, key) =>
  Object.fromEntries(Object.entries(object).filter(([k]) => k !== key));

describe('a template folder', () => {
  it('needs every project file, as git tracks it', () => {
    const root = tree();
    git(root, 'rm', '--quiet', '--force', `${BASE_DIR}/vite.config.ts`);
    rmSync(join(root, 'templates/login/public'), { recursive: true });
    stage(root);
    const problems = checkTemplates(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(problems[0], /missing public\/ in the project it ships/);
    assert.match(problems[1], /missing vite\.config\.ts in the project/);
  });

  it('refuses a tracked file that is gone, a link, or a directory', () => {
    const root = tree();
    symlinkSync('/etc/hosts', join(root, 'templates/login/public/hosts'));
    stage(root);
    rmSync(join(root, 'templates/login/index.html'));
    rmSync(join(root, 'templates/login/src/index.css'));
    mkdirSync(join(root, 'templates/login/src/index.css'));
    const problems = checkTemplates(root);
    assert.equal(problems.length, 3, problems.join('\n'));
    assert.match(problems[0], /index\.html is tracked but missing on disk/);
    assert.match(problems[1], /public\/hosts is a symbolic link/);
    assert.match(problems[2], /src\/index\.css is tracked but not a regular/);
  });

  it('refuses a tracked lockfile and ESLint config', () => {
    const root = tree();
    write(root, 'templates/login/package-lock.json', '{}');
    write(root, 'templates/login/eslint.config.js', '');
    stage(root);
    const problems = checkTemplates(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.ok(problems.some(p => /eslint\.config\.js; ESLint/.test(p)));
    assert.ok(problems.some(p => /package-lock\.json; a project/.test(p)));
  });

  it('refuses what a local pnpm install writes, when it is forced in', () => {
    const root = tree();
    // The root .gitignore's rules, so `git add` skips them as it does here.
    write(
      root,
      '.gitignore',
      LOCAL_INSTALL_FILES.map(name => `templates/*/${name}\n`).join('')
    );
    write(root, 'templates/login/pnpm-lock.yaml', 'lockfileVersion: 9\n');
    write(root, 'templates/login/pnpm-workspace.yaml', 'packages: []\n');
    stage(root);
    assert.deepEqual(
      checkTemplates(root),
      [],
      'ignored, so not a template file'
    );
    git(root, 'add', '--force', 'templates/login');
    const problems = checkTemplates(root);
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.ok(problems.some(p => /pnpm-lock\.yaml; a project/.test(p)));
    assert.ok(
      problems.some(p => /carries pnpm-workspace\.yaml, which a local/.test(p))
    );
  });

  it('keeps no package.json, base file or part of its own', () => {
    const root = tree();
    write(root, 'templates/login/package.json', '{}');
    write(root, 'templates/login/tsconfig.json', '{}');
    write(root, 'templates/login/src/blocks/hero/index.tsx', '');
    write(root, 'templates/login/src/scenes/sky/index.tsx', '');
    stage(root);
    const problems = checkTemplates(root);
    assert.equal(problems.length, 4, problems.join('\n'));
    assert.match(
      problems[0],
      /login\/package\.json: a template's package\.json is written from .*move its packages into template\.json/
    );
    assert.match(
      problems[1],
      /login\/src\/blocks\/hero\/index\.tsx: src\/blocks\/ is written from templates\/_blocks\/, so name the block in template\.json's `blocks`/
    );
    assert.match(
      problems[2],
      /login\/src\/scenes\/sky\/index\.tsx: .*name the scene in template\.json's `scenes`/
    );
    assert.match(
      problems[3],
      /login\/tsconfig\.json: every template takes tsconfig\.json from templates\/_base\/tsconfig\.json, so delete the template's copy/
    );
    assert.deepEqual(readTemplates(root).templates, []);
  });

  it('ships a package.json that is private and keeps its scripts', () => {
    assertOne(
      withBase(b => ({ ...b, private: false })),
      /"private": true/
    );
    assertOne(
      withBase(b => ({ ...b, scripts: { dev: 'vite', build: 'vite' } })),
      /package\.json templates\/login ships needs a "preview" script/
    );
  });

  it('drops the lint script and the lint packages', () => {
    const problems = withBase(b => ({
      ...b,
      scripts: { ...b.scripts, lint: 'eslint .' },
      devDependencies: { ...b.devDependencies, eslint: '^10.0.0' },
    }));
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(problems[0], /keeps the scaffold's "lint" script/);
    assert.match(problems[1], /keeps the lint package eslint/);
  });

  it('takes registry ranges only', () => {
    for (const spec of ['workspace:^', 'catalog:', 'link:../x', 'file:../x']) {
      const problems = withBase(b => ({
        ...b,
        devDependencies: { ...b.devDependencies, vite: spec },
      }));
      assert.equal(problems.length, 1, problems.join('\n'));
      assert.ok(
        problems[0].includes(`devDependencies.vite is "${spec}"`),
        problems[0]
      );
    }
  });

  it('drops bulma', () => {
    assertOne(
      withOwn({
        ...MANIFEST_DEPS,
        dependencies: { ...MANIFEST_DEPS.dependencies, bulma: '^1.0.4' },
      }),
      /still depends on bulma/
    );
  });

  it('depends on a bestax range that installs a published release', () => {
    const missing = withBase(b => ({
      ...b,
      dependencies: without(b.dependencies, '@allxsmith/bestax-bulma'),
    }));
    assert.ok(
      missing.some(p => /must depend on @allxsmith\/bestax-bulma/.test(p)),
      missing.join('\n')
    );
    const withRange = range =>
      withOwn({
        ...MANIFEST_DEPS,
        dependencies: {
          ...MANIFEST_DEPS.dependencies,
          '@allxsmith/bestax-bulma': range,
        },
      });
    // A floor below the base's merges to the base's, and one above wins.
    const [major] = VERSION.split('.');
    assert.deepEqual(withRange(`^${major}.0.0`), []);
    assertOne(withRange(`^${major}.999.0`), /newer than/);
    assertOne(
      withRange(`^${Number(major) - 1}.0.0`),
      /two ranges merge only as carets on one major/
    );
  });

  it("carries the upstream's copyright line and names its source", () => {
    const root = tree();
    write(root, 'templates/login/LICENSE', 'MIT License\n');
    write(root, 'templates/login/README.md', 'A port.\n');
    const problems = checkTemplates(root);
    assert.equal(problems.length, 4, problems.join('\n'));
    assert.match(problems[0], /LICENSE does not carry .*Aldi Duzha/);
    assert.match(problems[1], /does not name the upstream repository/);
    assert.match(problems[2], /does not name the upstream commit/);
    assert.match(problems[3], /does not name `pnpm --filter/);
  });

  it("names the command docs' package runs a template with", () => {
    const docs = JSON.parse(
      readFileSync(join(REPO, 'docs/package.json'), 'utf8')
    );
    assert.equal(
      devCommand('login'),
      `pnpm --filter ${docs.name} template dev login`
    );
    assert.match(docs.scripts.template, /\btemplate-run\.mjs$/);
  });

  it('names the command that runs it inside this repository', () => {
    const root = tree();
    const readme = 'templates/login/README.md';
    const credit = `Ported from ${PORT_MANIFEST.origin.source} at ${PORT_MANIFEST.origin.sourceSha}.\n`;
    write(root, readme, credit);
    assertOne(
      checkTemplates(root),
      /README\.md does not name `pnpm --filter @allxsmith\/bestax-docs template dev login`/
    );
    // Another template's command is not this one's, though it starts with it.
    for (const other of ['cv', 'login-form']) {
      write(root, readme, `${credit}Run \`${devCommand(other)}\`.\n`);
      assertOne(checkTemplates(root), /does not name .*template dev login`/);
    }
    // A line may break inside it.
    write(
      root,
      readme,
      `${credit}Run\n\`pnpm --filter @allxsmith/bestax-docs\ntemplate dev login\`.\n`
    );
    assert.deepEqual(checkTemplates(root), []);
    // The install it replaced has nothing to install in the folder.
    write(
      root,
      readme,
      `${credit}Run \`${devCommand('login')}\`, or ` +
        '`pnpm install --ignore-workspace`.\n'
    );
    assertOne(
      checkTemplates(root),
      /names --ignore-workspace, but the folder has no package\.json/
    );
  });
});

describe('the packages a template needs', () => {
  it('include a runtime package its sources import', () => {
    assertOne(
      withBase(b => ({ ...b, dependencies: without(b.dependencies, 'react') })),
      /does not declare react, and templates\/login\/src\/main\.tsx imports 'react'/
    );
  });

  it('include a package only a stylesheet import names', () => {
    assertOne(
      withOwn(PORT_MANIFEST),
      /does not declare @fortawesome\/fontawesome-free, and .*'@fortawesome\/fontawesome-free\/css\/all\.min\.css'/
    );
  });

  it('include the build tools its scripts run', () => {
    assertOne(
      withBase(b => ({
        ...b,
        devDependencies: without(b.devDependencies, 'typescript'),
      })),
      /does not declare typescript, and the "build" script runs tsc/
    );
  });

  it('include the plugin the Vite config imports', () => {
    assertOne(
      withBase(b => ({
        ...b,
        devDependencies: without(b.devDependencies, '@vitejs/plugin-react'),
      })),
      /does not declare @vitejs\/plugin-react, and templates\/_base\/vite\.config\.ts imports/
    );
  });

  it('refuse a command no row maps to a package', () => {
    assertOne(
      withBase(b => ({ ...b, scripts: { ...b.scripts, dev: 'npx vite' } })),
      /"dev" script runs npx, which no row in SCRIPT_BINARIES/
    );
  });

  it('are read from imports, without comments, paths or builtins', () => {
    assert.deepEqual(
      importSpecifiers(
        [
          "import a from 'a';",
          'import {',
          '  b,',
          "} from '@scope/b/sub';",
          "import './side.css';",
          "import type { C } from 'c';",
          "export * from 'd';",
          "export { e } from 'e/deep';",
          "const f = await import('f');",
          "/* import g from 'g'; */",
          'const notAnImport = \'import h from "h"\';',
        ].join('\n')
      ),
      ['a', '@scope/b/sub', './side.css', 'c', 'd', 'e/deep', 'f']
    );
    assert.equal(importedPackage('@scope/b/sub'), '@scope/b');
    assert.equal(importedPackage('e/deep'), 'e');
    for (const specifier of [
      './x',
      '/vite.svg',
      'node:fs',
      'fs',
      'virtual:x',
    ]) {
      assert.equal(importedPackage(specifier), null, specifier);
    }
  });

  it('are read from scripts command by command', () => {
    assert.deepEqual(scriptCommands('tsc -b && vite build'), ['tsc', 'vite']);
    assert.deepEqual(scriptCommands('NODE_ENV=production vite build'), [
      'vite',
    ]);
    assert.deepEqual(scriptCommands('vite; tsc || vite | vite'), [
      'vite',
      'tsc',
      'vite',
      'vite',
    ]);
  });
});

describe('bestaxRangeProblem', () => {
  it('takes a floor at or below the current release, in its major', () => {
    assert.equal(bestaxRangeProblem('^5.0.0', '5.34.3'), null);
    assert.equal(bestaxRangeProblem('^5.34.3', '5.34.3'), null);
  });

  it('refuses a floor newer than the current release', () => {
    assert.match(bestaxRangeProblem('^5.34.4', '5.34.3'), /newer than/);
    assert.match(bestaxRangeProblem('^6.0.0', '5.34.3'), /newer than/);
  });

  it('tolerates one major behind, and refuses two or more', () => {
    // The release commit that raises the major is gated by no PR, so the
    // templates sweep onto it in a later change rather than all going red.
    assert.equal(bestaxRangeProblem('^5.34.3', '6.0.0'), null);
    assert.equal(bestaxRangeProblem('^5.0.0', '6.2.1'), null);
    assert.match(bestaxRangeProblem('^4.9.9', '6.0.0'), /two or more majors/);
    assert.match(bestaxRangeProblem('^1.0.0', '6.0.0'), /two or more majors/);
  });

  it('reads only a caret range', () => {
    for (const range of ['~5.0.0', '5.0.0', '^5', '>=5', undefined]) {
      assert.match(
        bestaxRangeProblem(range, '5.34.3'),
        /give it a caret range, \^5\.34\.3/,
        String(range)
      );
    }
  });
});

describe('specifiers and URLs', () => {
  it('takes a range or a tag as a registry specifier', () => {
    for (const spec of ['^1.2.3', '>=1 <2', '1.x', 'latest', '*']) {
      assert.ok(isRegistrySpecifier(spec), spec);
    }
    for (const spec of [
      'workspace:*',
      'npm:react@19',
      'git+https://github.com/a/b.git',
      'github:a/b',
      'a/b',
      './local',
      '',
      undefined,
    ]) {
      assert.ok(!isRegistrySpecifier(spec), String(spec));
    }
  });

  it('takes absolute https URLs only', () => {
    assert.ok(isHttpsUrl('https://github.com/aldi'));
    for (const url of ['http://a.b', 'https://', 'not a url', 7]) {
      assert.ok(!isHttpsUrl(url), String(url));
    }
  });
});
