// The blur's radius is a share of the mark's size, which jsdom can't lay out
// to check. These compile the kit's real Sass, both builds, and read the
// rules: each size sets the variable the blur's keyframes read.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The little of Sass's API these use. */
interface Sass {
  compile(path: string, options: Record<string, unknown>): { css: string };
  Logger: { silent: unknown };
}

const PACKAGE = join(__dirname, '..', '..', '..');
const SCSS = join(PACKAGE, 'src', 'scss');
const fromPackage = createRequire(join(PACKAGE, 'package.json'));
// Sass is bulma-ui's dev dependency, as in ChatEntry.styles.test.tsx.
const sass = createRequire(join(PACKAGE, '..', 'bulma-ui', 'package.json'))(
  'sass'
) as Sass;

const LIBRARY = '@allxsmith/bestax-bulma/scss/';
const libraryScss = {
  findFileUrl(url: string) {
    if (!url.startsWith(LIBRARY)) return null;
    const root = dirname(fromPackage.resolve('@allxsmith/bestax-bulma/scss'));
    return pathToFileURL(join(root, url.slice(LIBRARY.length)));
  },
};

const compile = (entry: string) =>
  sass.compile(join(SCSS, entry), {
    loadPaths: [SCSS, join(PACKAGE, 'node_modules')],
    importers: [libraryScss],
    quietDeps: true,
    logger: sass.Logger.silent,
  }).css;

/** The declarations of the rule with exactly this selector. */
const rule = (css: string, selector: string) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const found = new RegExp(`(?:^|})\\s*${escaped}\\s*{([^}]*)}`, 'm').exec(css);
  return found ? found[1] : null;
};

const BUILDS = [
  ['plain', 'bestax-ai.scss', ''],
  ['prefixed', 'versions/bestax-ai-prefixed.scss', 'bestax-'],
] as const;

describe.each(BUILDS)('ThinkingMark in the %s build', (_, entry, prefix) => {
  let css: string;
  beforeAll(() => {
    css = compile(entry);
  });

  it('draws the box from the size variable', () => {
    const box = css
      .split('}')
      .find(
        part =>
          part.includes(`.${prefix}thinking-mark {`) &&
          part.includes('block-size')
      );
    expect(box).toContain('block-size: var(--bulma-thinking-mark-size)');
    expect(box).toContain('inline-size: var(--bulma-thinking-mark-size)');
  });

  it.each(['small', 'medium', 'large'])(
    'sets the size variable for %s, so the blur’s radius follows the size',
    size => {
      expect(
        rule(css, `.${prefix}thinking-mark.${prefix}is-${size}`)
      ).toContain(
        `--bulma-thinking-mark-size: var(--bulma-thinking-mark-size-${size})`
      );
    }
  );

  it('works the blur’s radius out from the size variable', () => {
    const keyframes = css.slice(css.indexOf('@keyframes thinking-mark-blur'));
    expect(keyframes.slice(0, keyframes.indexOf('@keyframes', 1))).toContain(
      'blur(calc(var(--bulma-thinking-mark-size) * var(--bulma-thinking-mark-blur-amount)))'
    );
  });
});
