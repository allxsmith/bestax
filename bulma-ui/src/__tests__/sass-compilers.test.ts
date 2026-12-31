/**
 * @vitest-environment node
 */
// compile-scss.ts compiles whole published stylesheets with `sass-embedded`,
// and it says why. The build compiles with `sass`, so this holds the two to
// one version, and those suites to the CSS that ships.
import path from 'path';
import * as js from 'sass';
import * as v1 from 'sass-v1';
import { LOAD_PATHS, SCSS, compileSheet, sass } from './compile-scss';

/** The version a package's `info` gives after `name`. */
const version = (info: string, name: string) =>
  new RegExp(`^${name}\\t(\\S+)`, 'm').exec(info)?.[1];

it('compiles with the Sass version the build uses', () => {
  expect(version(js.info, 'dart-sass')).toMatch(/^\d+\.\d+\.\d+/);
  expect(version(sass.info, 'sass-embedded')).toBe(
    version(js.info, 'dart-sass')
  );
});

// An app that builds from our Sass brings its own compiler, and many are still
// on Sass 1, so the sources have to give it the same CSS. The two print
// different spaces around `/` and `*`, which mean nothing where they do.
describe('Sass 1', () => {
  const spaced = (css: string) => css.replace(/\s*([*/])\s*/g, '$1');

  it('is a different major from the one the build uses', () => {
    expect(version(v1.info, 'dart-sass')).toMatch(/^1\./);
    expect(version(js.info, 'dart-sass')).not.toMatch(/^1\./);
  });

  it.each(['bestax.scss', 'extras.scss', 'versions/bestax-prefixed.scss'])(
    'compiles %s to the same CSS',
    sheet => {
      const { css } = v1.compile(path.join(SCSS, sheet), {
        loadPaths: LOAD_PATHS,
        logger: v1.Logger.silent,
      });
      // Compared as a boolean: a diff of two whole stylesheets is unreadable.
      expect(spaced(css) === spaced(compileSheet(sheet))).toBe(true);
    }
  );
});
