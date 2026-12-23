/**
 * Type-check every live example in the docs, the way a reader's new app would.
 *
 * A `tsx live` or `jsx live` fence runs on the site through react-live, which
 * strips types without checking them, so an example can pass a prop a
 * component does not take, or start state as `useState(null)` and hand the
 * setter to a typed callback, and still render. The ESLint pass in
 * eslint-plugin-docs.test.mjs reads the same fences, but it checks the
 * plugin's rules, not the types. This compiles each fence as its own `.tsx`
 * module against the library's build, with the compiler options of the app
 * `npm create bestax -t vite-ts` scaffolds, read from that template, and
 * fails on any error. A `jsx` fence compiles as `.tsx` too, since the site
 * renders it the same way, so it is held to the same types.
 *
 * Each fence is read the way the site runs it. The live editor drops a live
 * fence's `import` and `export default` lines (`stripModuleLines`, in
 * `docs/src/theme/CodeBlock/sandbox/moduleLines.mjs`), and react-live wraps
 * what is left in `return (…)`, so
 * the fence is one expression: an element or a function. The module here
 * drops the same lines, with the same `moduleLineMask`, and exports that
 * expression. An `import type` line
 * stays, since the site drops it only because types do not run, and it is how
 * an example names a library type. Every other name comes from what the site
 * puts in scope (`docs/src/theme/CodeBlock/scope.js`): `React`, every export
 * of the library and of each package in `EXTRA_PACKAGES`
 * (`docs/src/theme/CodeBlock/sandbox/packages.mjs`, the charts and the AI
 * kit), the names a package's `peerNames` take from a peer (Recharts'
 * `ReferenceLine`, say, typed from `recharts`), and the names listed in
 * `docs/src/theme/CodeBlock/sandbox/scope-names.mjs`, which the header here
 * binds too. A fence that uses something else, such as a bare `useRef`, fails
 * here as it would on the page. Each of those packages is read from its build
 * as the library is, and resolved the way an app that installed it resolves
 * it.
 *
 * Because the fence's own value imports are dropped, a missing or extra name
 * in one is not caught. Unused locals are, as the template's
 * `noUnusedLocals` would catch them in a reader's app.
 *
 * `notypecheck` in the info string (```` ```tsx live notypecheck ````) exempts
 * one fence that is wrong on purpose. It holds only while the fence still has
 * a type error, so the marker goes when the mistake does, the way `nolint`
 * works for the ESLint pass.
 *
 * A second check compiles each fence the way its StackBlitz and CodeSandbox
 * buttons write it: the `App.tsx` that `toExampleModule` in
 * `docs/src/theme/CodeBlock/sandbox/example.mjs` makes, with only the imports
 * the fence uses. The first check already holds the fence's own code to the
 * types, so an error here is the converter's: an import it missed reports as
 * a missing name and one it should not have written as unused. A fence using
 * a docs-only name is skipped, since the page shows it no sandbox buttons, and
 * so is a `notypecheck` fence.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';
import { fenceSpans, splitLines } from './lib/api-page.mjs';
import { appCompilerOptions } from './lib/template-tsconfig.mjs';
import { withoutCoverage } from './lib/without-coverage.mjs';
import { toExampleModule } from '../docs/src/theme/CodeBlock/sandbox/example.mjs';
import { moduleLineMask } from '../docs/src/theme/CodeBlock/sandbox/moduleLines.mjs';
import {
  EXTRA_PACKAGES,
  exportClashes,
  peerScopeNames,
} from '../docs/src/theme/CodeBlock/sandbox/packages.mjs';
import {
  DOCS_ONLY_NAMES,
  REACT_SCOPE_NAMES,
} from '../docs/src/theme/CodeBlock/sandbox/scope-names.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const LIBRARY = '@allxsmith/bestax-bulma';
const LIBRARY_DIR = join(REPO, 'bulma-ui');
const CHARTS = '@allxsmith/bestax-charts';
/** The declarations a package's `exports` give an app's import. */
const typesOf = dir => join(REPO, dir, 'dist', 'types', 'index.d.ts');
/**
 * The declarations of a peer that a package's `peerNames` take names from,
 * read from the copy the first package naming it installs. The peer's entry
 * is resolved and its manifest found above it, since a package with an
 * `exports` map need not export its `package.json`.
 */
function peerTypesOf(peer) {
  const { dir } = EXTRA_PACKAGES.find(({ peerNames = {} }) =>
    Object.hasOwn(peerNames, peer)
  );
  let at = dirname(
    createRequire(join(REPO, dir, 'package.json')).resolve(peer)
  );
  for (;;) {
    const manifest = join(at, 'package.json');
    if (existsSync(manifest)) {
      const { name, types, typings } = JSON.parse(
        readFileSync(manifest, 'utf8')
      );
      if (name === peer) {
        assert.ok(
          types ?? typings,
          `${peer}'s package.json names no types, so the fences using its ` +
            'names cannot be type-checked'
        );
        return join(at, types ?? typings);
      }
    }
    assert.notEqual(
      dirname(at),
      at,
      `no package.json for ${peer} above its entry`
    );
    at = dirname(at);
  }
}
const ROOT = 'docs/docs';
const OPT_OUT = 'notypecheck';
/**
 * The site renders a fence of any language live once `live` is in its info
 * string. These are the languages the ESLint pass reads as examples.
 */
const LIVE_LANGS = new Set(['jsx', 'tsx']);
/** Where scope.js imports the docs-only components from. */
const DOCS_ONLY_MODULE = join(
  REPO,
  'docs/src/components/SkillExamples/index.js'
);
/** "Declared but never read" and "all imports in a declaration are unused". */
const UNUSED = new Set([6133, 6192]);
/** A docs page's address, as the sandbox buttons pass one. */
const SANDBOX_PAGE = 'https://bestax.io/docs/';

/**
 * The compiler options the vite-ts template compiles `src/` with, changed
 * only where this harness is not that app.
 */
function fenceCompilerOptions() {
  return {
    ...appCompilerOptions(),
    // The template's `vite/client` resolves from a scaffold's own install, not
    // from the template in this repo, and it declares only asset imports, a
    // kind of import no fence keeps.
    types: [],
    // The docs-only `ProfileCard` the live scope binds is a `.jsx` file.
    allowJs: true,
    // The modules sit in the library's directory, which depends on none of
    // EXTRA_PACKAGES, so each one's name is pointed at the declarations its
    // `exports` give an app. Their own imports then resolve from that
    // package, to the same library and React declarations as the module's.
    // A peer the scope takes names from is pointed at the copy its package
    // installs, which the package's own declarations read too.
    paths: Object.fromEntries([
      ...EXTRA_PACKAGES.map(({ name, dir }) => [name, [typesOf(dir)]]),
      ...Object.keys(peerScopeNames()).map(peer => [peer, [peerTypesOf(peer)]]),
    ]),
  };
}

/** The live fences in one markdown source, with their opening line index. */
export function liveFences(src) {
  const { lines } = splitLines(src);
  const out = [];
  for (const { open, close } of fenceSpans(lines)) {
    const [lang, ...meta] = lines[open]
      .replace(/^ {0,3}(`{3,}|~{3,})/, '')
      .trim()
      .split(/\s+/);
    if (!LIVE_LANGS.has(lang) || !meta.includes('live')) continue;
    out.push({
      open,
      body: lines.slice(open + 1, close),
      optOut: meta.includes(OPT_OUT),
    });
  }
  return out;
}

/**
 * One fence as a module. The header binds the site's scope; the body keeps
 * every line where it was, so a diagnostic's line maps straight back to the
 * page. Returns the source and how many header lines precede the body.
 */
function asModule(body, { libraryNames, packageNames, docsOnlyModule }) {
  const header = [
    `import React, { ${REACT_SCOPE_NAMES.join(', ')} } from 'react';`,
    `import { ${libraryNames.join(', ')} } from '${LIBRARY}';`,
    // A package with nothing exported yet, as the AI kit started, binds
    // nothing and needs no line.
    ...Object.entries(packageNames)
      .filter(([, names]) => names.length > 0)
      .map(([name, names]) => `import { ${names.join(', ')} } from '${name}';`),
    `import { ${DOCS_ONLY_NAMES.join(', ')} } from ${JSON.stringify(docsOnlyModule)};`,
  ];
  const dropped = moduleLineMask(body);
  const lines = body.map((line, i) => {
    if (line.trim().startsWith('import type ')) return line;
    return dropped[i] ? '' : line;
  });
  const code = lines.map((line, i) =>
    line.trim() && !line.trim().startsWith('import type ') ? i : -1
  );
  const first = code.find(i => i >= 0);
  const last = code.findLast(i => i >= 0);
  if (first !== undefined) {
    lines[first] = `export default (${lines[first]}`;
    // The paren closes on the last code line because react-live's wrapper
    // closes it there too. A fence that ends in a `//` comment swallows it in
    // both, so the preview fails on the page and this reports the comment line.
    lines[last] = `${lines[last].replace(/;\s*$/, '')});`;
  }
  return {
    source: [...header, ...lines].join('\n'),
    headerLines: header.length,
  };
}

/** The runtime exports of a package's CommonJS build that a module can name. */
function exportNames(dir) {
  const built = createRequire(join(dir, 'package.json'))(
    join(dir, 'dist', 'index.cjs')
  );
  return Object.keys(built).filter(name => /^[A-Za-z_$][\w$]*$/.test(name));
}

/** Everything a check needs, built once. */
function loadTools() {
  const types = join(LIBRARY_DIR, 'dist', 'types', 'index.d.ts');
  assert.ok(
    existsSync(types),
    'bulma-ui/dist is absent, so the docs examples cannot be type-checked ' +
      'against the library. Build first, or run `pnpm all`.'
  );
  for (const { name, dir } of EXTRA_PACKAGES) {
    assert.ok(
      existsSync(typesOf(dir)),
      `${dir}/dist is absent, so the docs examples cannot be type-checked ` +
        `against ${name}. Build first, or run \`pnpm all\`.`
    );
  }
  return {
    options: fenceCompilerOptions(),
    libraryNames: exportNames(LIBRARY_DIR),
    // Each package's exports, then each peer's names, as scope.js orders
    // its `packageExports`.
    packageNames: {
      ...Object.fromEntries(
        EXTRA_PACKAGES.map(({ name, dir }) => [
          name,
          exportNames(join(REPO, dir)),
        ])
      ),
      ...peerScopeNames(),
    },
    docsOnlyModule: DOCS_ONLY_MODULE,
  };
}

const CHILD = join(REPO, 'scripts', 'lib', 'typecheck-modules-child.mjs');

/**
 * One program over in-memory modules, keyed by file name, each module's
 * `source` served as that file. Returns the problems with the program as a
 * whole, and each module's diagnostics as `{ line, code, text }`, line from 0.
 *
 * The checker runs in a child with coverage off: under this suite's coverage
 * it runs about three times slower, and it is TypeScript's code, not this
 * repo's. typecheck-modules-child.mjs says more.
 */
function typecheck(options, modules) {
  const run = spawnSync(process.execPath, [CHILD], {
    input: JSON.stringify({
      options,
      modules: [...modules].map(([name, { source }]) => [name, source]),
    }),
    env: withoutCoverage(),
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  assert.equal(
    run.status,
    0,
    `the type-check child failed:\n${run.stderr || run.error}`
  );
  const { compiler, files } = JSON.parse(run.stdout);
  return {
    problems: compiler.map(text => `compiler: ${text}`),
    files: new Map(Object.entries(files)),
  };
}

/** A module path for one fence, in the library's directory. */
function modulePath(prefix, file, fence) {
  return join(
    LIBRARY_DIR,
    '.docs-fences',
    `${prefix}${file.replace(/[^\w]/g, '_')}_L${fence.open + 1}.tsx`
  );
}

/**
 * Type-check the live fences of every page given, in one program, and return
 * one line per problem. Pages are `{ file, src }`; the modules sit in the
 * library's directory so its own name and its React types resolve as they do
 * for an app that installed it.
 */
export function checkPages(pages, tools) {
  const { options } = tools;
  const modules = new Map();
  for (const { file, src } of pages) {
    for (const fence of liveFences(src)) {
      modules.set(modulePath('', file, fence), {
        file,
        fence,
        ...asModule(fence.body, tools),
      });
    }
  }

  const { problems, files } = typecheck(options, modules);
  // The header imports the whole scope, and most of it goes unused, so an
  // unused-import report there is expected. Anything else on the header means
  // a name did not bind, such as a docs-only component after a move, and
  // every fence using it would type it `any`. The header is the same in every
  // module, so each such report is kept once.
  const scope = new Set();
  for (const [name, { file, fence, headerLines }] of modules) {
    const found = [];
    for (const { line, code, text } of files.get(name)) {
      if (line >= headerLines) found.push({ line, code, text });
      else if (!UNUSED.has(code)) scope.add(`scope: TS${code} ${text}`);
    }
    if (fence.optOut) {
      if (found.length === 0) {
        problems.push(
          `${file}:${fence.open + 1}: the live fence is marked \`${OPT_OUT}\` ` +
            'and type-checks. Remove the marker so the fence is checked again.'
        );
      }
      continue;
    }
    for (const d of found) {
      // Body line i is markdown line open + 2 + i, counting from 1.
      const line = fence.open + 2 + d.line - headerLines;
      problems.push(`${file}:${line}: TS${d.code} ${d.text}`);
    }
  }
  problems.push(...scope);
  return problems;
}

/**
 * Type-check every live fence as its sandbox buttons would write it, and
 * return one line per problem, naming the fence's opening line and the line
 * of the generated `App.tsx`. Nothing is exempt: the converter writes every
 * import, so an unused one is its mistake too.
 */
export function checkSandboxes(pages, tools) {
  const { options } = tools;
  const modules = new Map();
  for (const { file, src } of pages) {
    for (const fence of liveFences(src)) {
      if (fence.optOut) continue;
      const example = toExampleModule(fence.body.join('\n'), {
        libraryExports: tools.libraryNames,
        packageExports: tools.packageNames,
        reactNames: REACT_SCOPE_NAMES,
        docsOnlyNames: DOCS_ONLY_NAMES,
        // A page address, as the buttons pass one, so the module checked is
        // the one a sandbox gets, its site images pointed at the site.
        sourceUrl: SANDBOX_PAGE,
      });
      if (!example) continue;
      modules.set(modulePath('sandbox_', file, fence), {
        file,
        fence,
        source: example.source,
      });
    }
  }

  const { problems, files } = typecheck(options, modules);
  for (const [name, { file, fence }] of modules) {
    for (const { line, code, text } of files.get(name)) {
      problems.push(
        `${file}:${fence.open + 1}: App.tsx line ${line + 1}: TS${code} ${text}`
      );
    }
  }
  return problems;
}

/**
 * The names a fence's single-line imports from `source` bind, a comment
 * after one allowed, as the live editor reads them. An aliased name binds
 * its alias, so `ReferenceLine as Trend` does not import `ReferenceLine`.
 */
function importedFrom(body, source) {
  const names = new Set();
  for (const line of body) {
    const match = line.match(
      /^\s*import\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\2\s*;?\s*(?:\/\/.*)?$/
    );
    if (match && match[3] === source) {
      for (const name of match[1].split(',')) {
        const [imported, local] = name.trim().split(/\s+as\s+/);
        if (imported) names.add(local ?? imported);
      }
    }
  }
  return names;
}

/**
 * The names a live fence takes from a peer's `peerNames` without importing
 * them from that peer, one line per name. The site binds them bare, so the
 * fence renders and type-checks either way, but a reader who copies it, or
 * an agent reading the LLM docs or the MCP index, needs the import.
 */
export function unimportedPeerNames(pages, tools) {
  const peers = Object.keys(peerScopeNames());
  const problems = [];
  for (const { file, src } of pages) {
    for (const fence of liveFences(src)) {
      if (fence.optOut) continue;
      const example = toExampleModule(fence.body.join('\n'), {
        libraryExports: tools.libraryNames,
        packageExports: tools.packageNames,
        reactNames: REACT_SCOPE_NAMES,
        docsOnlyNames: DOCS_ONLY_NAMES,
      });
      if (!example) continue;
      for (const peer of peers) {
        const imported = importedFrom(fence.body, peer);
        for (const name of example.packageImports[peer] ?? []) {
          if (!imported.has(name)) {
            problems.push(
              `${file}:${fence.open + 1}: uses ${name} without ` +
                `\`import { ${name} } from '${peer}';\` at its top`
            );
          }
        }
      }
    }
  }
  return problems;
}

/** Every markdown page under the docs root, in a stable order. */
function docsPages() {
  const out = [];
  const visit = dir => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0
    );
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (/\.mdx?$/.test(entry.name)) {
        out.push({
          file: relative(REPO, path).split(sep).join('/'),
          src: readFileSync(path, 'utf8'),
        });
      }
    }
  };
  visit(join(REPO, ROOT));
  return out;
}

/** A page holding one live fence, for the checks on the checker itself. */
const page = (file, body, info = 'tsx live') => ({
  file,
  src: ['# Page', '', `\`\`\`${info}`, body, '```', ''].join('\n'),
});

const FIXTURES = [
  page('fixture/wrong-prop.md', '<Button outlined>Go</Button>'),
  page('fixture/jsx-live.md', '<Button outlined>Go</Button>', 'jsx live'),
  page('fixture/jsx-static.md', '<Button outlined>Go</Button>', 'jsx'),
  page(
    'fixture/untyped-state.md',
    [
      'function example() {',
      '  const [date, setDate] = useState(null);',
      '  return <DateInput value={date} onChange={setDate} />;',
      '}',
    ].join('\n')
  ),
  page(
    'fixture/out-of-scope.md',
    [
      'function example() {',
      '  const ref = useRef(null);',
      '  return <Box ref={ref} />;',
      '}',
    ].join('\n')
  ),
  page(
    'fixture/imports.md',
    [
      "import { Box } from 'some-other-library';",
      `import type { TaginputTag } from '${LIBRARY}';`,
      '',
      'function example() {',
      "  const [tags, setTags] = useState<TaginputTag[]>(['React']);",
      '  return (',
      '    <Box>',
      '      <Taginput value={tags} onChange={setTags} />',
      '    </Box>',
      '  );',
      '}',
    ].join('\n')
  ),
  page(
    'fixture/imports-key.md',
    [
      'function example() {',
      "  const rows = [{ partner: 'B', imp: 141 }].map(row => ({",
      '    partner: row.partner,',
      '    imports: -row.missing,',
      '  }));',
      '  return <Box>{rows.length}</Box>;',
      '}',
    ].join('\n')
  ),
  page(
    'fixture/template-import.md',
    [
      'function example() {',
      '  const snippet = `',
      "import { Box } from 'bestax-bulma';\`;",
      '  return <Box>{snippet}</Box>;',
      '}',
    ].join('\n')
  ),
  page(
    'fixture/trailing-comment.md',
    ['<Button color="primary">', '  Go', '</Button>', '// a note'].join('\n')
  ),
  page('fixture/scope-only.md', '<ProfileCard name="Ada" />;'),
  page(
    'fixture/chart.md',
    [
      `import { BarChart } from '${CHARTS}';`,
      `import type { ChartRow } from '${CHARTS}';`,
      '',
      'function example() {',
      "  const data: ChartRow[] = [{ month: 'Jan', sales: 4 }];",
      '  return (',
      '    <Box>',
      '      <BarChart',
      '        label="Sales"',
      '        data={data}',
      '        dataKey="month"',
      "        series={[{ name: 'sales', color: 'primary' }]}",
      '      />',
      '    </Box>',
      '  );',
      '}',
    ].join('\n')
  ),
  page(
    'fixture/chart-wrong-prop.md',
    '<BarChart data={[]} dataKey="month" series={[]} />'
  ),
  page(
    'fixture/chart-children.md',
    [
      "import { ReferenceLine } from 'recharts';",
      '',
      '<LineChart',
      '  label="Sales"',
      "  data={[{ month: 'Jan', sales: 4 }]}",
      '  dataKey="month"',
      "  series={[{ name: 'sales' }]}",
      '>',
      '  <ReferenceLine y={3} label="Target" />',
      '</LineChart>',
    ].join('\n')
  ),
  page(
    'fixture/chart-children-commented.md',
    [
      "import { ReferenceLine } from 'recharts'; // the target",
      '',
      '<LineChart label="Sales" data={[]} dataKey="month" series={[]}>',
      '  <ReferenceLine y={3} />',
      '</LineChart>',
    ].join('\n')
  ),
  page(
    'fixture/chart-children-aliased.md',
    [
      "import { ReferenceLine as Target } from 'recharts';",
      '',
      '<LineChart label="Sales" data={[]} dataKey="month" series={[]}>',
      '  <ReferenceLine y={3} />',
      '</LineChart>',
    ].join('\n')
  ),
  page(
    'fixture/chart-children-wrong-prop.md',
    [
      '<LineChart label="Sales" data={[]} dataKey="month" series={[]}>',
      '  <ReferenceLine wobble />',
      '</LineChart>',
    ].join('\n')
  ),
  page(
    'fixture/marked-and-wrong.md',
    '<Button outlined>Go</Button>',
    `tsx live ${OPT_OUT}`
  ),
  page(
    'fixture/marked-and-fine.md',
    '<Button isOutlined>Go</Button>',
    `tsx live ${OPT_OUT}`
  ),
];

describe('the docs live examples type-check', () => {
  const tools = loadTools();
  const pages = docsPages();
  const problems = checkPages([...pages, ...FIXTURES], tools);
  const about = file => problems.filter(p => p.startsWith(`${file}:`));

  it('binds the library exports the site puts in scope', () => {
    assert.ok(
      tools.libraryNames.includes('Box') &&
        tools.libraryNames.includes('useBulmaClasses'),
      'the library exports read from the build look wrong'
    );
  });

  it("binds each other package's exports beside them, under names of their own", () => {
    assert.deepEqual(Object.keys(tools.packageNames), [
      ...EXTRA_PACKAGES.map(({ name }) => name),
      ...Object.keys(peerScopeNames()),
    ]);
    assert.ok(
      tools.packageNames[CHARTS].includes('BarChart'),
      'the chart exports read from the build look wrong'
    );
    // scope.js spreads every package into one scope and stops the site's
    // build on a clash; this says so before the build does.
    assert.deepEqual(
      exportClashes({ [LIBRARY]: tools.libraryNames, ...tools.packageNames }),
      [],
      'two packages export one name, so a live example could use only one ' +
        'of them'
    );
  });

  it('type-checks a chart fence against the charts build, its imports or none', () => {
    assert.deepEqual(about('fixture/chart.md'), []);
    // `label` is required, which only the charts' own types know.
    assert.match(
      about('fixture/chart-wrong-prop.md').join('\n'),
      /^fixture\/chart-wrong-prop\.md:4: TS2741 .*'label'/
    );
  });

  it("types a Recharts element in a chart's children from recharts", () => {
    assert.deepEqual(about('fixture/chart-children.md'), []);
    // A prop ReferenceLine does not take fails, so its type is Recharts' own
    // rather than `any`.
    assert.match(
      about('fixture/chart-children-wrong-prop.md').join('\n'),
      /^fixture\/chart-children-wrong-prop\.md:5: TS\d+ .*'wobble'/
    );
  });

  it('finds live examples under docs/docs', () => {
    const count = pages.reduce((n, p) => n + liveFences(p.src).length, 0);
    assert.ok(count > 0, 'no live fences found under docs/docs');
  });

  it('reports a prop the component does not take, at its page line', () => {
    const [problem, ...rest] = about('fixture/wrong-prop.md');
    assert.equal(rest.length, 0);
    assert.match(problem, /^fixture\/wrong-prop\.md:4: TS\d+ /);
  });

  it('checks a jsx live fence the same way, and no fence that is not live', () => {
    const tsx = about('fixture/wrong-prop.md');
    assert.equal(tsx.length, 1);
    assert.deepEqual(about('fixture/jsx-live.md'), [
      tsx[0].replace('wrong-prop.md', 'jsx-live.md'),
    ]);
    assert.deepEqual(about('fixture/jsx-static.md'), []);
  });

  it('reports state too narrow for the callback it feeds', () => {
    assert.match(about('fixture/untyped-state.md').join('\n'), /:6: TS2322 /);
  });

  it('reports a name the site does not put in scope', () => {
    assert.match(
      about('fixture/out-of-scope.md').join('\n'),
      /:5: TS2304 Cannot find name 'useRef'/
    );
  });

  it('reports a fence whose last line is a comment, as its preview fails', () => {
    assert.deepEqual(about('fixture/trailing-comment.md'), [
      "fixture/trailing-comment.md:7: TS1005 ')' expected.",
    ]);
  });

  it('drops value imports as the site does and keeps import type', () => {
    assert.deepEqual(about('fixture/imports.md'), []);
  });

  it('reads a line that starts with a name like imports, as the site does', () => {
    // The page draws a row's `imports:` key (#2652), so its error is reported.
    const found = about('fixture/imports-key.md');
    assert.equal(found.length, 1, found.join('\n'));
    assert.match(
      found[0],
      /^fixture\/imports-key\.md:7: TS2339 Property 'missing' /
    );
  });

  it('keeps an import line inside a template literal (#2673)', () => {
    assert.deepEqual(about('fixture/template-import.md'), []);
  });

  it('binds the docs-only components, as the live scope does', () => {
    assert.deepEqual(about('fixture/scope-only.md'), []);
    assert.deepEqual(
      problems.filter(p => p.startsWith('scope:')),
      [],
      'A name the site puts in scope no longer binds here, so every fence ' +
        'using it goes unchecked. Point the header at where it lives now.'
    );
  });

  it('reports a scope name that stops binding, once', () => {
    const moved = join(dirname(DOCS_ONLY_MODULE), 'Moved.js');
    const found = checkPages(
      [
        page('fixture/uses-it.md', '<ProfileCard name="Ada" />'),
        page('fixture/does-not.md', '<Box>Go</Box>'),
      ],
      { ...tools, docsOnlyModule: moved }
    );
    assert.equal(found.length, 1, found.join('\n'));
    assert.match(found[0], /^scope: TS2307 Cannot find module '.*Moved\.js'/);
  });

  it(`holds a \`${OPT_OUT}\` fence only while it has an error`, () => {
    assert.deepEqual(about('fixture/marked-and-wrong.md'), []);
    assert.deepEqual(about('fixture/marked-and-fine.md'), [
      `fixture/marked-and-fine.md:3: the live fence is marked \`${OPT_OUT}\` ` +
        'and type-checks. Remove the marker so the fence is checked again.',
    ]);
  });

  it('every live example under docs/docs type-checks', () => {
    assert.deepEqual(
      problems.filter(p => !p.startsWith('fixture/')),
      [],
      'Fix the example so it compiles in a new vite-ts scaffold. One that ' +
        `is wrong on purpose takes \`${OPT_OUT}\` in its info string.`
    );
  });
});

describe('every live example converts into a sandbox App.tsx that type-checks', () => {
  const tools = loadTools();
  const pages = docsPages();
  const problems = checkSandboxes([...pages, ...FIXTURES], tools);
  const about = file => problems.filter(p => p.startsWith(`${file}:`));

  it('writes exactly the imports a fence uses, type imports included', () => {
    assert.deepEqual(about('fixture/imports.md'), []);
    assert.deepEqual(about('fixture/jsx-live.md').length, 1);
  });

  it('imports a chart from the charts package, which then resolves', () => {
    assert.deepEqual(about('fixture/chart.md'), []);
  });

  it("imports a chart's Recharts children from recharts, which then resolve", () => {
    assert.deepEqual(about('fixture/chart-children.md'), []);
  });
  it('skips a docs-only example and a notypecheck one', () => {
    assert.deepEqual(about('fixture/scope-only.md'), []);
    assert.deepEqual(about('fixture/marked-and-wrong.md'), []);
  });

  it('reports what the converter gets wrong, at the fence', () => {
    const found = checkSandboxes(
      [page('fixture/bogus.md', '<Box><Bogus /></Box>')],
      { ...tools, libraryNames: [...tools.libraryNames, 'Bogus'] }
    );
    assert.equal(found.length, 1, found.join('\n'));
    // The module opens with the line naming its page and a blank one, as a
    // sandbox's does, so the import is its third line.
    assert.match(
      found[0],
      /^fixture\/bogus\.md:3: App\.tsx line 3: TS2305 .*'Bogus'/
    );
  });

  it('every live example under docs/docs opens in a sandbox without a type error', () => {
    assert.deepEqual(
      problems.filter(p => !p.startsWith('fixture/')),
      [],
      'The sandbox converter (docs/src/theme/CodeBlock/sandbox/example.mjs) ' +
        'wrote a module that does not compile, for a fence that does. Fix ' +
        'the converter, not the fence.'
    );
  });
});

describe('a live example shows the import of each Recharts element it uses', () => {
  const tools = loadTools();
  const pages = docsPages();
  const problems = unimportedPeerNames([...pages, ...FIXTURES], tools);
  const about = file => problems.filter(p => p.startsWith(`${file}:`));

  it('passes a fence that imports its Recharts children, and names one that does not', () => {
    assert.deepEqual(about('fixture/chart-children.md'), []);
    assert.deepEqual(about('fixture/chart-children-wrong-prop.md'), [
      'fixture/chart-children-wrong-prop.md:3: uses ReferenceLine without ' +
        "`import { ReferenceLine } from 'recharts';` at its top",
    ]);
  });

  it('reads an import with a comment after it, and an alias as its own name', () => {
    assert.deepEqual(about('fixture/chart-children-commented.md'), []);
    // The alias binds `Target`, so a reader's copy has no `ReferenceLine`.
    assert.deepEqual(about('fixture/chart-children-aliased.md'), [
      'fixture/chart-children-aliased.md:3: uses ReferenceLine without ' +
        "`import { ReferenceLine } from 'recharts';` at its top",
    ]);
  });

  it('every live example under docs/docs imports the Recharts elements it uses', () => {
    assert.deepEqual(
      problems.filter(p => !p.startsWith('fixture/')),
      [],
      'A live example passes a Recharts element without showing its import ' +
        '(docs/CLAUDE.md, "The charts gallery"). Add the import line to the fence.'
    );
  });
});
