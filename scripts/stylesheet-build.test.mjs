/**
 * The build of a stylesheet, `stylesheetBuild` in bulma-ui/rollup.config.js,
 * which bestax-ai builds with too. A build that writes no stylesheet and still
 * passes would publish a package whose exports point at nothing, so these hold
 * it to failing instead, and hold bulma-ui's dist to every stylesheet its
 * exports map names. bestax-ai-stylesheet.test.mjs does the same for the kit.
 */
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, it } from 'vitest';
import { stylesheetBuild } from '../bulma-ui/rollup.config.js';

const PACKAGE = join(
  dirname(dirname(fileURLToPath(import.meta.url))),
  'bulma-ui'
);
const MANIFEST = join(PACKAGE, 'package.json');
const { rollup } = createRequire(MANIFEST)('rollup');

describe("bulma-ui's stylesheets", () => {
  const targets = [
    ...new Set(
      Object.values(JSON.parse(readFileSync(MANIFEST, 'utf8')).exports)
        .map(target => target.default)
        .filter(target => target?.endsWith('.css'))
    ),
  ];

  it('are each written where the exports map points, with their source map', () => {
    assert.ok(
      existsSync(join(PACKAGE, 'dist')),
      'bulma-ui/dist is absent. Run `pnpm --filter @allxsmith/bestax-bulma ' +
        'build` first, or the whole gate with `pnpm all`.'
    );
    assert.ok(targets.length > 0, 'the exports map names no stylesheet');
    // A target with a `*` stands for each ready-made theme, on its own and
    // for the prefixed builds.
    const themes = readdirSync(join(PACKAGE, 'src/themes'))
      .filter(file => file.endsWith('.css'))
      .map(file => file.replace(/\.css$/, ''));
    assert.ok(themes.length > 0, 'there is no theme');
    const files = targets.flatMap(target =>
      target.includes('*')
        ? themes.flatMap(id =>
            [id, `prefixed/${id}`].map(name => target.replaceAll('*', name))
          )
        : [target]
    );
    for (const file of files) {
      const css = readFileSync(join(PACKAGE, file), 'utf8');
      assert.match(css, /\{[^}]+\}/, `${file} holds no rules`);
      assert.ok(existsSync(join(PACKAGE, `${file}.map`)), `${file} has no map`);
    }
  });
});

describe('a theme in code and its stylesheet', () => {
  const themes = Object.values(createRequire(MANIFEST)('./dist/themes.cjs'));
  const sheet = file =>
    readFileSync(join(PACKAGE, 'dist/themes', file), 'utf8').split(
      '\n\n/*# sourceMappingURL'
    )[0];

  it.each(themes)('$id: hold the same rules', ({ id, css }) => {
    assert.equal(css, sheet(`${id}.css`));
  });

  // `Theme` puts a prefix in as it renders, and the build in the file.
  it.each(themes)('$id: take the prefix in the same places', ({ id, css }) => {
    const prefixed = sheet(`prefixed/${id}.css`);
    assert.equal(
      prefixed,
      css
        .replace(/\.(?=[a-z])/g, '.bestax-')
        .replaceAll('[data-theme', '[data-bestax-theme')
    );
    assert.match(prefixed, /\.bestax-slider/);
  });
});

describe('stylesheetBuild', () => {
  let root;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'bestax-stylesheet-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  /** Builds `source` as a Sass entry point and lists what the build wrote. */
  const build = async source => {
    const entry = join(root, 'entry.scss');
    writeFileSync(entry, source);
    const config = stylesheetBuild(entry, join(root, 'dist', 'sheet.css'), {
      loadPaths: [root],
      watch: [root],
    });
    const bundle = await rollup(config);
    try {
      await bundle.write(config.output);
    } finally {
      await bundle.close();
    }
    return readdirSync(join(root, 'dist')).sort();
  };

  it('writes the stylesheet, compressed, with its source map', async () => {
    assert.deepEqual(await build('.a {\n  color: red;\n}\n'), [
      'sheet.css',
      'sheet.css.map',
      'sheet.js',
    ]);
    assert.equal(
      readFileSync(join(root, 'dist', 'sheet.css'), 'utf8'),
      '.a{color:red}\n\n/*# sourceMappingURL=sheet.css.map */'
    );
    const map = JSON.parse(
      readFileSync(join(root, 'dist', 'sheet.css.map'), 'utf8')
    );
    assert.equal(map.file, 'sheet.css');
    assert.equal(map.sources.length, 1);
  });

  it('fails on a Sass error', async () => {
    await assert.rejects(
      build('.a { color: $missing; }'),
      /Undefined variable/
    );
    assert.ok(!existsSync(join(root, 'dist')));
  });

  it('fails when the Sass compiles to nothing', async () => {
    await assert.rejects(build('$unused: 1;\n'), /empty stylesheet/);
    assert.ok(!existsSync(join(root, 'dist')));
  });
});
