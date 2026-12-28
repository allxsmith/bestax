// `_skiplink.scss` keeps a SkipLink out of sight until it's focused or
// pressed, in the plain build and a prefixed one. These compile the partial
// and read its rules as text.
import * as sass from 'sass';
import path from 'path';

const SCSS = path.resolve(__dirname, '../../scss');
const NODE_MODULES = path.resolve(__dirname, '../../../../node_modules');

/** Each rule the partial writes, by its selector. */
function rulesOf(prefix: string) {
  const { css } = sass.compileString(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'elements/skiplink';`,
    {
      loadPaths: [SCSS, NODE_MODULES],
      quietDeps: true,
      logger: sass.Logger.silent,
    }
  );
  const rules: Record<string, Record<string, string>> = {};
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules[selector.replace(/\s+/g, ' ').trim()] = Object.fromEntries(
      body
        .split(';')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const at = line.indexOf(':');
          return [line.slice(0, at), line.slice(at + 1).trim()];
        })
    );
  }
  return rules;
}

describe.each(['', 'bestax-'])('SkipLink styles, prefix "%s"', prefix => {
  const rules = rulesOf(prefix);
  const link = `.${prefix}skip-link-anchor`;
  const shown = `${link}:focus, ${link}:active`;

  it('writes rules for its own class alone', () => {
    // Not `.skip-link`, which sites write for links of their own.
    expect(Object.keys(rules)).toEqual([link, shown]);
  });

  it('registers its colors, offset and padding', () => {
    expect(rules[link]).toMatchObject({
      '--bulma-skip-link-background': 'var(--bulma-scheme-main)',
      '--bulma-skip-link-color': 'var(--bulma-link-text)',
      '--bulma-skip-link-offset': '0.5rem',
      '--bulma-skip-link-padding': '0.5em 1em',
    });
  });

  it('hides it at rest in a way the keyboard can still reach', () => {
    expect(rules[link]).toMatchObject({
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      transition: 'none',
    });
    expect(rules[link]).not.toHaveProperty('display');
    expect(rules[link]).not.toHaveProperty('visibility');
  });

  it('shows it while focused or pressed, above a fixed navbar, with a ring', () => {
    expect(rules[shown]).toMatchObject({
      position: 'fixed',
      'inset-block-start': 'var(--bulma-skip-link-offset)',
      'inset-inline-start': 'var(--bulma-skip-link-offset)',
      width: 'auto',
      height: 'auto',
      'max-inline-size': 'calc(100% - 2 * var(--bulma-skip-link-offset))',
      padding: 'var(--bulma-skip-link-padding)',
      clip: 'auto',
      'white-space': 'normal',
      'background-color': 'var(--bulma-skip-link-background)',
      color: 'var(--bulma-skip-link-color)',
      outline: expect.stringMatching(/^2px solid /),
    });
    // Bulma's `$navbar-fixed-z`.
    expect(Number(rules[shown]['z-index'])).toBeGreaterThan(30);
  });
});
