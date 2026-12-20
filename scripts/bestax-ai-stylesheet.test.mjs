/**
 * bestax-ai's own stylesheet (#2607): a built `bestax-ai.css`, a prefixed
 * build of it for an app whose ConfigProvider sets `classPrefix="bestax-"`,
 * and the Sass they're built from, beside bestax-bulma's. These hold the
 * package to what an app relies on: each stylesheet the exports map names is
 * built where the map points, the tarball `pnpm publish` packs carries the
 * stylesheets and their Sass, `sideEffects` keeps an import of either, the
 * prefixed build is the plain one with every class prefixed, and neither
 * repeats a keyframe bestax-bulma's stylesheet has (#2628).
 *
 * A check over the built sheets passes on whatever rules they hold, none
 * included, so the prefix is also checked on a fixture partial run through
 * the same build, one that loads bestax-bulma's Sass by its package path as
 * the kit's partials do. And each partial in `src/scss/ai` is built alone and
 * checked the same way, so a class left bare names its partial (#2614).
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { withoutCoverage } from './lib/without-coverage.mjs';
import { componentPartials } from './lib/scss-partials.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const PACKAGE = join(REPO, 'bestax-ai');
const NAME = '@allxsmith/bestax-ai';
const MANIFEST = join(PACKAGE, 'package.json');
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const { rollup } = createRequire(MANIFEST)('rollup');
const { STYLESHEETS, libraryScss, stylesheetBuilds } =
  await import('../bestax-ai/rollup.config.js');
// Vite is bulma-ui's dependency, not the root's, and the linker is isolated,
// so it is loaded from there, as the tree-shaking suite loads it.
const { createFilter } = await import(
  pathToFileURL(
    createRequire(join(REPO, 'bulma-ui', 'package.json')).resolve('vite')
  ).href
);

/** The prefix bestax-bulma's prefixed build gives every class. */
const PREFIX = 'bestax-';

/**
 * Asserted rather than skipped, like the other suites that read a build:
 * Vitest exits 0 on a skip.
 */
const requireBuilt = () =>
  assert.ok(
    existsSync(join(PACKAGE, 'dist')),
    'bestax-ai/dist is absent, so this suite cannot read the stylesheets it ' +
      'exists to check. Run `pnpm --filter @allxsmith/bestax-ai build` ' +
      'first, or the whole gate with `pnpm all`.'
  );

/** The file a subpath of the package resolves to, as an app resolves it. */
const resolveExport = subpath =>
  createRequire(MANIFEST).resolve(`${NAME}/${subpath}`);

/** Each export whose target is a stylesheet, as `[subpath, target]`. */
const stylesheetExports = Object.entries(manifest.exports)
  .filter(([, target]) => target.default?.endsWith('.css'))
  .map(([key, target]) => [key.slice('./'.length), target.default]);

/** Every file under a folder, relative to it, with `/` between parts. */
const filesUnder = dir =>
  readdirSync(dir, { recursive: true })
    .map(String)
    .filter(file => statSync(join(dir, file)).isFile())
    .map(file => file.split('\\').join('/'))
    .sort();

/**
 * A stylesheet bestax-bulma's build writes, read by its export as an app
 * reads it, asserted to be there like the kit's own.
 */
const libraryStylesheet = subpath => {
  const id = `@allxsmith/bestax-bulma/${subpath}`;
  let file;
  try {
    file = createRequire(MANIFEST).resolve(id);
  } catch {
    assert.fail(
      `${id} resolves to no file, so this suite cannot read the keyframes ` +
        'it holds the kit to. Run `pnpm --filter @allxsmith/bestax-bulma ' +
        'build` first, or the whole gate with `pnpm all`.'
    );
  }
  return readFileSync(file, 'utf8');
};

/**
 * The name of each `@keyframes` rule in a stylesheet, leaving out any a
 * comment names.
 */
const keyframeNames = css =>
  [
    ...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@keyframes\s+([\w-]+)/g),
  ].map(([, name]) => name);

/**
 * The same for a partial, whose `//` comments end at the line's end. Only
 * here: a built sheet can hold `//` in a URL, with rules after it on the line.
 */
const partialKeyframeNames = scss =>
  keyframeNames(scss.replace(/\/\/.*$/gm, ''));

/** The CSS a built stylesheet holds, without its source map comment. */
const withoutMapComment = css =>
  css.replace(/\/\*# sourceMappingURL=[^*]*\*\/\s*$/, '');

/**
 * Where the prefixed build is more than the plain one with each class
 * prefixed: a class without the prefix in the prefixed sheet, which an app
 * with the prefix never renders, and any other difference between the sheets
 * once the prefix is taken off.
 *
 * @param {string} plain
 * @param {string} prefixed
 * @returns {string[]}
 */
function prefixProblems(plain, prefixed) {
  const problems = [];
  // Comments and quoted strings go first, so a class named in one isn't
  // read as a selector's.
  const code = prefixed
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"[^"]*"|'[^']*'/g, '""');
  for (const [, selector] of code.matchAll(/([^{};]+)\{/g)) {
    const trimmed = selector.trim();
    if (trimmed.startsWith('@')) continue;
    for (const [, name] of trimmed.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
      if (!name.startsWith(PREFIX)) problems.push(`.${name} in ${trimmed}`);
    }
  }
  const unprefixed = withoutMapComment(prefixed).split(`.${PREFIX}`).join('.');
  if (unprefixed !== withoutMapComment(plain)) {
    problems.push(
      'the prefixed sheet differs from the plain one by more than the prefix'
    );
  }
  return problems;
}

describe("bestax-ai's stylesheets", () => {
  it('are each named by the exports map, where the build writes them', () => {
    assert.deepEqual(
      stylesheetExports.map(([, target]) => target).sort(),
      Object.values(STYLESHEETS)
        .map(sheet => `./dist/${sheet}`)
        .sort(),
      'the exports map and STYLESHEETS in bestax-ai/rollup.config.js name ' +
        'different stylesheets, so a build ships without its path or a path ' +
        'points at nothing.'
    );
    requireBuilt();
    for (const [subpath, target] of stylesheetExports) {
      const file = resolveExport(subpath);
      assert.equal(relative(PACKAGE, file), target.slice('./'.length));
      assert.ok(
        existsSync(file) && statSync(file).size > 0,
        `${NAME}/${subpath} resolves to ${target}, which the build did not ` +
          'write, or wrote empty. rollup-plugin-scss writes no file for empty ' +
          'CSS, which is what the comment at the top of bestax-ai.scss is for.'
      );
    }
  });

  it('come with the Sass they are built from', () => {
    assert.equal(
      relative(PACKAGE, resolveExport('scss')),
      join('src', 'scss', 'bestax-ai.scss')
    );
    for (const entry of Object.keys(STYLESHEETS)) {
      assert.ok(
        existsSync(resolveExport(`scss/${entry}`)),
        `${NAME}/scss/${entry} resolves to no file`
      );
    }
  });

  it('are kept by a bundler as side effects, and no JS module is', () => {
    // Read as Rollup's node resolver reads the field, which Vite's follows: a
    // pattern with no `/` matches at any depth, and each is a glob from the
    // package's folder. A file it matches has side effects, so an import of
    // it is kept even though nothing uses what it exports.
    const patterns = [manifest.sideEffects]
      .flat()
      .filter(pattern => typeof pattern === 'string')
      .map(pattern => (pattern.includes('/') ? pattern : `**/${pattern}`));
    const filter = createFilter(patterns, null, { resolve: PACKAGE });
    const kept = path => patterns.length > 0 && filter(join(PACKAGE, path));
    const sheets = [
      ...stylesheetExports.map(([, target]) => target.slice('./'.length)),
      ...filesUnder(join(PACKAGE, 'src', 'scss')).map(
        file => `src/scss/${file}`
      ),
    ];
    assert.deepEqual(
      sheets.filter(path => !kept(path)),
      [],
      'sideEffects in bestax-ai/package.json lets a bundler drop an import ' +
        'of these, so an app importing the stylesheet would get no styles.'
    );
    for (const module of ['dist/index.esm.js', 'dist/esm/ai/Markdown.js']) {
      assert.equal(
        kept(module),
        false,
        `sideEffects marks ${module}, so a bundler keeps it in an app that ` +
          'does not use it.'
      );
    }
  });

  it('are in the tarball, with their Sass and no other source', () => {
    requireBuilt();
    const packed = spawnSync('pnpm', ['pack', '--dry-run', '--json'], {
      cwd: PACKAGE,
      encoding: 'utf8',
      env: withoutCoverage(),
    });
    assert.equal(packed.status, 0, packed.stderr);
    const listing = JSON.parse(packed.stdout.slice(packed.stdout.indexOf('{')));
    const files = new Set(listing.files.map(({ path }) => path));

    const expected = [
      ...stylesheetExports.map(([, target]) => target.slice('./'.length)),
      ...filesUnder(join(PACKAGE, 'src', 'scss')).map(
        file => `src/scss/${file}`
      ),
    ];
    assert.deepEqual(
      expected.filter(file => !files.has(file)),
      [],
      'the tarball leaves these out: check `files` in bestax-ai/package.json'
    );
    assert.deepEqual(
      [...files].filter(
        file => file.startsWith('src/') && !file.startsWith('src/scss/')
      ),
      [],
      'the tarball carries source beyond the Sass'
    );
  });

  it('prefix every class the plain build has, in the prefixed build', () => {
    requireBuilt();
    const [plain, prefixed] = Object.values(STYLESHEETS).map(sheet =>
      readFileSync(join(PACKAGE, 'dist', sheet), 'utf8')
    );
    assert.deepEqual(prefixProblems(plain, prefixed), []);
  });

  it("keep the kit's own keyframes and repeat none of bestax-bulma's", () => {
    requireBuilt();
    // An app loads bestax-bulma's stylesheet first, so a copy of one of its
    // keyframes here only adds bytes, and an older kit's copy overrides a
    // newer library's under the same name.
    const library = new Set(
      ['bestax.css', 'versions/bestax-prefixed.css'].flatMap(sheet =>
        keyframeNames(libraryStylesheet(sheet))
      )
    );
    const scss = join(PACKAGE, 'src', 'scss');
    const own = filesUnder(scss).flatMap(file =>
      partialKeyframeNames(readFileSync(join(scss, file), 'utf8'))
    );
    for (const sheet of Object.values(STYLESHEETS)) {
      const names = keyframeNames(
        readFileSync(join(PACKAGE, 'dist', sheet), 'utf8')
      );
      assert.deepEqual(
        names.filter(name => library.has(name)),
        [],
        `${sheet} repeats these keyframes of bestax-bulma's stylesheet, so a ` +
          'partial loads Sass of the library that writes them, such as ' +
          '`scss/mixins`. For the mixins alone, load `scss/mixins-only`.'
      );
      assert.deepEqual(
        own.filter(name => !names.includes(name)),
        [],
        `${sheet} is missing keyframes the kit's partials write`
      );
    }
  });
});

describe('the prefixed build, on a fixture partial', () => {
  let root;
  let plain;
  let prefixed;

  beforeAll(async () => {
    // A copy of the package's Sass with one partial added, registered the way
    // a component's is, and built by the package's own stylesheet builds.
    root = mkdtempSync(join(tmpdir(), 'bestax-ai-stylesheet-'));
    cpSync(join(PACKAGE, 'src', 'scss'), join(root, 'src', 'scss'), {
      recursive: true,
    });
    writeFileSync(
      join(root, 'src', 'scss', 'ai', '_fixture.scss'),
      [
        "@use 'bulma/sass/utilities/initial-variables' as iv;",
        "@use 'bulma/sass/utilities/css-variables' as cv;",
        "@use '@allxsmith/bestax-bulma/scss/mixins-only' as *;",
        "@use '@allxsmith/bestax-bulma/scss/color-classes' as *;",
        '.#{iv.$class-prefix}fixture {',
        "  @include cv.register-vars(('fixture-gap': 0.5rem));",
        "  gap: cv.getVar('fixture-gap');",
        '  &:focus-visible { @include extras-focus-outline; }',
        "  &.#{iv.$class-prefix}is-active { color: cv.getVar('link'); }",
        '  &-part:not(#{extras-color-classes()}) {',
        "    color: cv.getVar('text');",
        '  }',
        '}',
        '',
      ].join('\n')
    );
    appendFileSync(
      join(root, 'src', 'scss', 'ai', '_index.scss'),
      "@use 'fixture';\n"
    );
    for (const config of stylesheetBuilds(root)) {
      const bundle = await rollup(config);
      try {
        await bundle.write(config.output);
      } finally {
        await bundle.close();
      }
    }
    [plain, prefixed] = Object.values(STYLESHEETS).map(sheet =>
      readFileSync(join(root, 'dist', sheet), 'utf8')
    );
  });

  afterAll(() => {
    if (root) rmSync(root, { recursive: true, force: true });
  });

  it("builds the partial's rules into both sheets", () => {
    assert.match(plain, /\.fixture\{--bulma-fixture-gap:/);
    assert.match(prefixed, /\.bestax-fixture\{--bulma-fixture-gap:/);
    // bestax-bulma's Sass reads Bulma's class prefix too, so it has to load
    // the same Bulma the kit's entry point configures, or its classes stay
    // bare in the prefixed build.
    assert.match(prefixed, /\.bestax-fixture-part:not\(\.bestax-is-white,/);
  });

  it('prefixes every class the plain build has, and changes nothing else', () => {
    assert.deepEqual(prefixProblems(plain, prefixed), []);
  });
});

describe("the build's loader for bestax-bulma's Sass", () => {
  const LIBRARY_SCSS = dirname(
    createRequire(MANIFEST).resolve('@allxsmith/bestax-bulma/scss')
  );

  it('maps a partial to the path its exports map gives it', () => {
    assert.deepEqual(libraryScss('@allxsmith/bestax-bulma/scss/mixins-only'), {
      file: join(LIBRARY_SCSS, 'mixins-only'),
    });
    assert.deepEqual(
      libraryScss('@allxsmith/bestax-bulma/scss/components/collapse'),
      { file: join(LIBRARY_SCSS, 'components', 'collapse') }
    );
    // Where Sass finds the partial from that path, so a map that moves its
    // Sass can't leave the loader pointing at an old folder.
    for (const [url, partial] of [
      ['mixins-only', '_mixins-only.scss'],
      ['components/collapse', 'components/_collapse.scss'],
    ]) {
      const { file } = libraryScss(`@allxsmith/bestax-bulma/scss/${url}`);
      assert.ok(
        existsSync(join(dirname(file), partial.split('/').at(-1))),
        `${url} maps to ${file}, with no ${partial} beside it`
      );
    }
  });

  it('resolves a path the exports map names outright through it', () => {
    assert.deepEqual(libraryScss('@allxsmith/bestax-bulma/scss'), {
      file: join(LIBRARY_SCSS, 'extras.scss'),
    });
    assert.deepEqual(libraryScss('@allxsmith/bestax-bulma/scss/bestax'), {
      file: join(LIBRARY_SCSS, 'bestax.scss'),
    });
  });

  it('leaves anything else to Sass', () => {
    for (const url of [
      'bulma/sass/utilities/initial-variables',
      'ai/index',
      '@allxsmith/bestax-bulma/scssx',
      '@allxsmith/bestax-bulma',
    ]) {
      assert.equal(libraryScss(url), null, url);
    }
  });
});

describe('the prefix check', () => {
  it('finds a class left without the prefix, nested ones included', () => {
    assert.deepEqual(
      prefixProblems(
        '.a{color:red}.a .b{color:blue}',
        '.bestax-a{color:red}.bestax-a .b{color:blue}'
      ),
      ['.b in .bestax-a .b']
    );
  });

  it('finds a difference beyond the prefix', () => {
    assert.deepEqual(prefixProblems('.a{color:red}', '.bestax-a{color:blue}'), [
      'the prefixed sheet differs from the plain one by more than the prefix',
    ]);
  });

  it('reads no class out of a comment or a string', () => {
    assert.deepEqual(
      prefixProblems(
        '/*! .a */.x[title=".y"]{color:red}',
        '/*! .a */.bestax-x[title=".y"]{color:red}'
      ),
      []
    );
  });
});

/**
 * The plain and prefixed sheets the package's own builds make from a copy of
 * its Sass whose `ai/_index.scss` is `index`, with `files` added to `ai/`.
 *
 * @param {{ index: string, files?: Record<string, string> }} copy
 * @returns {Promise<[string, string]>}
 */
async function buildCopy({ index, files = {} }) {
  const root = mkdtempSync(join(tmpdir(), 'bestax-ai-partial-'));
  try {
    const ai = join(root, 'src', 'scss', 'ai');
    cpSync(join(PACKAGE, 'src', 'scss'), join(root, 'src', 'scss'), {
      recursive: true,
    });
    for (const [file, src] of Object.entries(files)) {
      writeFileSync(join(ai, file), src);
    }
    writeFileSync(join(ai, '_index.scss'), index);
    for (const config of stylesheetBuilds(root)) {
      const bundle = await rollup(config);
      try {
        await bundle.write(config.output);
      } finally {
        await bundle.close();
      }
    }
    return Object.values(STYLESHEETS).map(sheet =>
      readFileSync(join(root, 'dist', sheet), 'utf8')
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/**
 * What `prefixProblems` finds in the sheets built from one partial of
 * `src/scss/ai` alone, each led by the partial's path from the repo.
 *
 * @param {{ file: string, rel: string }} partial
 * @param {Record<string, string>} [files] partials to add to the copy first
 */
async function partialPrefixProblems({ file, rel }, files) {
  const name = file.replace(/^_/, '').replace(/\.scss$/, '');
  const [plain, prefixed] = await buildCopy({
    index: `@use '${name}';\n`,
    files,
  });
  return prefixProblems(plain, prefixed).map(problem => `${rel}: ${problem}`);
}

describe('each partial of the kit, built alone', () => {
  const KIT = 'bestax-ai/src/scss/ai';

  it('prefixes every class the plain build has, and changes nothing else', async () => {
    // Each partial the folder holds. With none, it checks nothing and
    // passes, as an empty `_index.scss` should.
    const problems = [];
    for (const partial of componentPartials({ folders: [KIT] })) {
      problems.push(...(await partialPrefixProblems(partial)));
    }
    assert.deepEqual(problems, []);
  });

  it('names the partial a bare class is in', async () => {
    const fixture = [
      "@use 'bulma/sass/utilities/initial-variables' as iv;",
      "@use '@allxsmith/bestax-bulma/scss/mixins-only' as *;",
      '.#{iv.$class-prefix}fixture {',
      '  &:focus-visible { @include extras-focus-outline; }',
      '  .bare { color: inherit; }',
      '}',
      '',
    ].join('\n');
    assert.deepEqual(
      await partialPrefixProblems(
        { file: '_fixture.scss', rel: `${KIT}/_fixture.scss` },
        { '_fixture.scss': fixture }
      ),
      [`${KIT}/_fixture.scss: .bare in .bestax-fixture .bare`]
    );
  });
});
