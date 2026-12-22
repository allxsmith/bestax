/**
 * The ports' white labels read on their fills (#2727).
 *
 * Some of the ported templates put white text on a brand fill of the
 * original's that read under the 4.5:1 WCAG asks of text. Each fill was
 * deepened, close to the original's hue, until the label passes. This holds
 * each one there: it reads the rule from the template's stylesheet and
 * measures the text against every color of its fill, so a gradient passes
 * from end to end, in each state the rule list names. A port names its colors
 * once at the top of its stylesheet (#2745), so a `var()` is read back to the
 * color its `:root` gives it.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

/** What WCAG 2 asks of text under 24px, or under 19px bold. */
const AA = 4.5;

/**
 * Each spot: the template, what a visitor would call it, and the selectors of
 * its rules in `src/index.css`, one for each state. A rule's `background` or
 * `background-color` is its fill and its `color` its text. A state's rule
 * that sets no `color` takes `text`, the color it inherits.
 */
const SPOTS = [
  {
    template: 'coming-soon',
    name: 'the Notify me button',
    rules: [{ selector: '.button.is-info.is-medium' }],
  },
  {
    template: 'cv',
    name: 'the skip link',
    rules: [{ selector: '.skip-link' }],
  },
  {
    template: 'hotel',
    name: "the reception buttons' hover",
    rules: [{ selector: '.reception-item .button:hover' }],
  },
  {
    template: 'hotel',
    name: 'the newsletter button',
    rules: [{ selector: '.newsletter-form button' }],
  },
  {
    template: 'login',
    name: 'the Login button',
    rules: [
      { selector: '.button.is-info' },
      { selector: '.button.is-info:hover', text: 'var(--bulma-white)' },
      { selector: '.button.is-info:active', text: 'var(--bulma-white)' },
    ],
  },
  {
    template: 'tropico',
    name: 'the orange buttons',
    rules: [
      { selector: '.button.is-orange' },
      { selector: '.button.is-orange:hover' },
    ],
  },
];

const NAMED = { white: '#ffffff', black: '#000000' };

/** The colors of Bulma's own a rule may use, which no template redefines. */
const BULMA = { '--bulma-white': '#ffffff' };

/** `#rgb`, `#rrggbb` or a color's name, as `[r, g, b]` from 0 to 255. */
function rgb(color) {
  const hex = NAMED[color.toLowerCase()] ?? color;
  const digits = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex)?.[1];
  assert.ok(digits, `${color} is not a hex color or a name this test knows`);
  const six =
    digits.length === 3 ? [...digits].map(d => d + d).join('') : digits;
  return [0, 2, 4].map(i => parseInt(six.slice(i, i + 2), 16));
}

/** WCAG 2's relative luminance. */
function luminance(color) {
  const [r, g, b] = rgb(color).map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2's contrast ratio of two colors. */
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * The declarations of the one rule a stylesheet gives exactly `selector`.
 * `nested: false` passes over the rules inside an at-rule, such as a `:root`
 * for reduced motion.
 */
function declarations(css, selector, { nested = true } = {}) {
  let sheet = css.replace(/\/\*[\s\S]*?\*\//g, '');
  if (!nested)
    sheet = sheet.replace(/@[^{};]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
    ([, selectors]) => selectors.trim() === selector
  );
  assert.equal(rules.length, 1, `one rule for exactly ${selector}`);
  return Object.fromEntries(
    rules[0][2]
      .split(';')
      .map(line => line.split(':'))
      .filter(parts => parts.length > 1)
      .map(([property, ...value]) => [
        property.trim(),
        value.join(':').replace('!important', '').trim(),
      ])
  );
}

/**
 * `value` with each `var(--name)` replaced by what the stylesheet's `:root`
 * gives that name, or by Bulma's color. A name neither gives stays as it is,
 * so `colorsOf` refuses it.
 */
function resolve(value, css) {
  if (!/var\(/.test(value)) return value;
  const root = declarations(css, ':root', { nested: false });
  const seen = new Set();
  let out = value;
  for (let m; (m = /var\(\s*(--[\w-]+)\s*\)/.exec(out));) {
    const [use, name] = m;
    const to = root[name] ?? BULMA[name];
    if (to === undefined || seen.has(name)) return out;
    if (/var\(/.test(to)) seen.add(name);
    out = out.replaceAll(use, to);
  }
  return out;
}

const COLOR = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|\b(?:white|black)\b/gi;

/**
 * Every color a fill names: one for a plain color, each stop of a gradient.
 * A fill that holds anything this can't measure, such as `rgb()`, a variable
 * or another color's name, throws, so a stop is never passed over unmeasured.
 */
function colorsOf(value) {
  const rest = value
    .replace(COLOR, '')
    .replace(/linear-gradient|-?[\d.]+(?:deg|%)|[(),\s]/g, '');
  assert.equal(
    rest,
    '',
    `"${value}" holds "${rest}", which this test can't measure. ` +
      'Write each color of the fill as hex.'
  );
  return value.match(COLOR) ?? [];
}

describe('contrast', () => {
  it('measures the ratios WCAG gives', () => {
    assert.equal(contrast('#fff', '#000'), 21);
    assert.equal(contrast('white', '#ffffff'), 1);
    // #767676 is the lightest grey that passes on white.
    assert.ok(contrast('#767676', '#fff') >= AA);
    assert.ok(contrast('#777777', '#fff') < AA);
  });

  it('reads every color of a fill, and refuses one it cannot measure', () => {
    assert.deepEqual(colorsOf('#fff'), ['#fff']);
    assert.deepEqual(
      colorsOf('linear-gradient(135deg, #b06105 0%, white 100%)'),
      ['#b06105', 'white']
    );
    assert.throws(
      () => colorsOf('linear-gradient(135deg, rgb(245 158 11) 0%, #92400e)'),
      /can't measure/
    );
    assert.throws(() => colorsOf('var(--brand)'), /can't measure/);
    assert.throws(() => colorsOf('orange'), /can't measure/);
  });

  it("reads a named color back to what the stylesheet's :root gives it", () => {
    const css = `
      :root { --amber: #b06105; --brand: var(--amber); --loop: var(--loop); }
      @media (prefers-reduced-motion: reduce) { :root { --amber: #fff; } }`;
    assert.equal(resolve('#fff', css), '#fff');
    assert.equal(
      resolve('linear-gradient(135deg, var(--brand) 0%, #92400e)', css),
      'linear-gradient(135deg, #b06105 0%, #92400e)'
    );
    assert.equal(resolve('var(--bulma-white)', css), '#ffffff');
    assert.throws(() => colorsOf(resolve('var(--gone)', css)), /can't measure/);
    assert.throws(() => colorsOf(resolve('var(--loop)', css)), /can't measure/);
  });

  it('fails the fills the originals had', () => {
    assert.ok(contrast('#fff', '#f59e0b') < AA);
    assert.ok(contrast('#fff', '#667eea') < AA);
    assert.ok(contrast('#fff', '#ff470f') < AA);
    assert.ok(contrast('#fff', '#fc5d35') < AA);
    assert.ok(contrast('#fff', '#03b2e3') < AA);
    assert.ok(contrast('#fff', '#d77b5d') < AA);
  });
});

describe("the ports' white labels", () => {
  for (const { template, name, rules } of SPOTS) {
    it(`${template}, ${name}: ${AA}:1 or better across the fill`, () => {
      const css = readFileSync(
        join(REPO, 'templates', template, 'src/index.css'),
        'utf8'
      );
      for (const { selector, text } of rules) {
        const rule = declarations(css, selector);
        const named = rule.background ?? rule['background-color'];
        const fill = named && resolve(named, css);
        const color = rule.color ?? text;
        const label = color && resolve(color, css);
        assert.ok(fill && label, `${selector} names a fill and a text color`);
        const fills = colorsOf(fill);
        assert.ok(fills.length > 0, `${selector}'s fill names a color`);
        for (const stop of fills) {
          const ratio = contrast(label, stop);
          assert.ok(
            ratio >= AA,
            `templates/${template}/src/index.css: ${selector} puts ${label} on ${stop}, ` +
              `which reads at ${ratio.toFixed(2)}:1, under ${AA}:1. Deepen the fill.`
          );
        }
      }
    });
  }
});
