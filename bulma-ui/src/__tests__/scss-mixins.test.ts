// The extras' mixins come in two modules (#2628). `mixins-only` holds the
// `extras-*` mixins and breakpoints and writes no CSS, so Sass outside the
// library that loads it for a mixin carries none of the library's keyframes. `mixins` forwards all of it and writes the
// `extras-*` keyframes, as it did before the split, so Sass that loads
// `mixins` gets what it always got.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import * as sass from 'sass';

const SCSS = path.resolve(__dirname, '../scss');
const PACKAGE = path.resolve(__dirname, '../..');

const compile = (source: string, options: sass.StringOptions<'sync'> = {}) =>
  sass.compileString(source, {
    loadPaths: [SCSS],
    quietDeps: true,
    logger: sass.Logger.silent,
    ...options,
  }).css;

/** The names of `module`'s members of one kind, as Sass lists them. */
const members = (module: string, kind: 'mixins' | 'variables') =>
  compile(
    `@use 'sass:map';\n@use 'sass:meta';\n@use '${module}';\n` +
      `.names { names: map.keys(meta.module-${kind}('${module}')); }`
  ).match(/names: (.*);/)![1];

const keyframes = (css: string) =>
  Array.from(css.matchAll(/@keyframes ([\w-]+)/g), match => match[1]);

describe('the mixins modules', () => {
  it('mixins-only writes no CSS', () => {
    expect(compile("@use 'mixins-only';")).toBe('');
  });

  it('mixins writes the extras keyframes, as it did before mixins-only', () => {
    expect(keyframes(compile("@use 'mixins';"))).toEqual([
      'extras-spin',
      'extras-fade-in',
      'extras-fade-out',
      'extras-slide-down',
      'extras-slide-up',
      'extras-slide-left',
      'extras-slide-right',
    ]);
  });

  it('mixins gives every mixin and variable that mixins-only holds', () => {
    for (const kind of ['mixins', 'variables'] as const) {
      const only = members('mixins-only', kind);
      expect(only).toMatch(/extras-/);
      expect(members('mixins', kind)).toBe(only);
    }
  });

  it('writes the same rules from either module where a mixin is included', () => {
    const probe = `
      .sr { @include extras-sr-only; }
      .focus:focus-visible { @include extras-focus-outline; }
      .move { @include extras-transition(opacity); }
      .spin { @include extras-loading-animation; }
      .wide { @include extras-desktop { display: flex; } }
    `;
    const fromOnly = compile(`@use 'mixins-only' as *;${probe}`);
    const fromMixins = compile(`@use 'mixins' as *;${probe}`);
    expect(keyframes(fromOnly)).toEqual([]);
    expect(fromMixins.endsWith(fromOnly)).toBe(true);
  });

  it('loads through the package exports an app imports it by', () => {
    // An app's Sass names it `pkg:@allxsmith/bestax-bulma/scss/mixins-only`,
    // which Sass's Node package importer resolves through the package's
    // exports from the app's node_modules.
    const app = fs.mkdtempSync(path.join(os.tmpdir(), 'bestax-mixins-'));
    try {
      const scope = path.join(app, 'node_modules', '@allxsmith');
      fs.mkdirSync(scope, { recursive: true });
      fs.symlinkSync(PACKAGE, path.join(scope, 'bestax-bulma'), 'junction');
      const css = compile(
        "@use 'pkg:@allxsmith/bestax-bulma/scss/mixins-only' as *;\n" +
          '.sr { @include extras-sr-only; }',
        {
          importers: [new sass.NodePackageImporter(app)],
          url: pathToFileURL(path.join(app, 'app.scss')),
        }
      );
      expect(css).toContain('.sr {');
      expect(keyframes(css)).toEqual([]);
    } finally {
      fs.rmSync(app, { recursive: true, force: true });
    }
  });
});
