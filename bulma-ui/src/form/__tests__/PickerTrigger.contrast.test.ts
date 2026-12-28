// The date and time pickers draw their launcher's icon in a soft gray in the
// light scheme and in the color of the field's left icon in the dark one. It
// must stand at 3:1, the ratio WCAG 1.4.11 asks of a control, on the field
// behind it. axe has no rule for that, so this is what holds it there. The
// colors are resolved through the variables a whole published sheet declares
// in each scheme, the way a browser does, and measured. `extras.css` takes
// its colors from the app's Bulma, so it's measured with Bulma's own.
import { compileSheet } from '../../__tests__/compile-scss';
import { bulmaCss, rulesOf } from '../../__tests__/css-cascade';
import {
  contrast,
  schemesOf,
  substitute,
  varsOn,
} from '../../__tests__/contrast';

const CONTAINERS = [
  'dateinput-container',
  'timeinput-container',
  'datetimeinput-container',
];

const FIELD =
  'hsl(var(--bulma-input-h), var(--bulma-input-s), calc(var(--bulma-input-background-l) + var(--bulma-input-background-l-delta)))';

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
])('picker launcher contrast in %s', (_name, prefix, sheet) => {
  let rules: CSSStyleRule[];
  let schemes: ReturnType<typeof schemesOf>;
  // A hook keeps Vitest's 10s default rather than `testTimeout`, and a whole
  // sheet can take longer than that to compile on a loaded machine.
  beforeAll(() => {
    rules = rulesOf(sheet()).rules;
    schemes = schemesOf(rules);
  }, 30_000);

  describe.each(CONTAINERS)('%s', container => {
    it.each(['light', 'dark'] as const)(
      'stands at 3:1 on the field in the %s scheme',
      scheme => {
        const vars = {
          ...schemes[scheme],
          ...varsOn(rules, `.${prefix}input`),
          ...varsOn(rules, `.${prefix}${container}`),
        };
        const icon = substitute('var(--bulma-picker-trigger-color)', vars);
        expect(contrast(icon, substitute(FIELD, vars))).toBeGreaterThanOrEqual(
          3
        );
      }
    );

    // An app can tint its field by moving the scheme's own lightness.
    it.each(['98%', '95%', '90%', '85%', '20%'])(
      'stands at 3:1 on the field of a theme at %s',
      lightness => {
        const vars = {
          ...(parseFloat(lightness) > 50 ? schemes.light : schemes.dark),
          ...varsOn(rules, `.${prefix}input`),
          ...varsOn(rules, `.${prefix}${container}`),
          '--bulma-scheme-main-l': lightness,
        };
        const icon = substitute('var(--bulma-picker-trigger-color)', vars);
        expect(contrast(icon, substitute(FIELD, vars))).toBeGreaterThanOrEqual(
          3
        );
      }
    );

    it.each(['light', 'dark'] as const)(
      'changes color on hover in the %s scheme',
      scheme => {
        const vars = {
          ...schemes[scheme],
          ...varsOn(rules, `.${prefix}input`),
          ...varsOn(rules, `.${prefix}${container}`),
        };
        const icon = substitute('var(--bulma-picker-trigger-color)', vars);
        const hover = substitute(
          'var(--bulma-picker-trigger-hover-color)',
          vars
        );
        expect(contrast(icon, hover)).toBeGreaterThan(1.25);
      }
    );

    it('sits quieter than the text on the light scheme’s field', () => {
      const vars = {
        ...schemes.light,
        ...varsOn(rules, `.${prefix}input`),
        ...varsOn(rules, `.${prefix}${container}`),
      };
      const field = substitute(FIELD, vars);
      const icon = substitute('var(--bulma-picker-trigger-color)', vars);
      const text = substitute('var(--bulma-text)', vars);
      expect(contrast(icon, field)).toBeLessThan(contrast(text, field));
    });

    it('draws the dark scheme’s icon like the one on the field’s left', () => {
      const vars = {
        ...schemes.dark,
        ...varsOn(rules, `.${prefix}input`),
        ...varsOn(rules, `.${prefix}${container}`),
      };
      const icon = substitute('var(--bulma-picker-trigger-color)', vars);
      const left = substitute('var(--bulma-input-icon-color)', vars);
      expect(contrast(icon, left)).toBeCloseTo(1, 2);
    });
  });
});
