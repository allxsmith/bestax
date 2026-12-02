// CodeBlock colors its tokens from Bulma's `*-on-scheme` colors and draws its
// line numbers in the text color, and each must read at 4.5:1, the ratio
// WCAG 1.4.3 asks of text, on the code's background and on every line
// background it draws: a highlighted, an added and a removed line. axe's
// color-contrast rule is off until #2188, so this is what holds them to it.
// The colors are resolved through the variables a whole published sheet
// declares in each scheme, the way a browser does, and measured. `extras.css`
// takes its colors from the app's Bulma, so it's measured with Bulma's own.
import { compileSheet } from '../../__tests__/compile-scss';
import { bulmaCss, rulesOf } from '../../__tests__/css-cascade';
import {
  contrast,
  schemesOf,
  substitute,
  varsOn,
  type Vars,
} from '../../__tests__/contrast';

const TEXT = [
  'line-number-color',
  'color',
  ...[
    'keyword',
    'string',
    'number',
    'comment',
    'function',
    'type',
    'property',
    'tag',
    'attribute',
    'operator',
    'punctuation',
    'variable',
  ].map(type => `token-${type}-color`),
];

const BACKGROUNDS = [
  'background',
  'highlight-background',
  'added-background',
  'removed-background',
];

describe.each([
  ['bestax.css', '', () => compileSheet('bestax.scss')],
  [
    'bestax-prefixed.css',
    'bestax-',
    () => compileSheet('versions/bestax-prefixed.scss'),
  ],
  [
    'extras.css on Bulma’s own colors',
    '',
    () => bulmaCss() + compileSheet('extras.scss'),
  ],
])('CodeBlock contrast in %s', (_name, prefix, sheet) => {
  let schemes: ReturnType<typeof schemesOf>;
  let own: Vars;
  // A hook keeps Vitest's 10s default rather than `testTimeout`, and a whole
  // sheet can take longer than that to compile on a loaded machine.
  beforeAll(() => {
    const { rules } = rulesOf(sheet());
    schemes = schemesOf(rules);
    // The variables the block declares on itself, over the page's.
    own = varsOn(rules, `.${prefix}code-block`);
  }, 30_000);

  it('declares every color it measures', () => {
    for (const name of [...TEXT, ...BACKGROUNDS]) {
      expect(own).toHaveProperty(`--bulma-code-block-${name}`);
    }
  });

  it('draws the code, its tokens and its line numbers at 4.5:1 on every line background, in both schemes', () => {
    const failures: string[] = [];
    for (const [scheme, page] of Object.entries(schemes)) {
      const vars = { ...page, ...own };
      for (const background of BACKGROUNDS) {
        for (const text of TEXT) {
          const ratio = contrast(
            substitute(`var(--bulma-code-block-${text})`, vars),
            substitute(`var(--bulma-code-block-${background})`, vars)
          );
          if (ratio < 4.5) {
            failures.push(
              `${scheme}, ${text} on ${background}: ${ratio.toFixed(2)}:1`
            );
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
