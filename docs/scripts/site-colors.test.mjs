/**
 * The site's own text colors on the surfaces Infima, Docusaurus's CSS, paints
 * under them (#2207). Each color is read from `src/css/custom.css`, and each
 * surface from Infima's stylesheet as the docs build loads it, so a
 * Docusaurus upgrade that moves a surface is checked against the new one.
 * Every pair must reach 4.5:1, WCAG 1.4.3's minimum for text this size.
 *
 * Each stylesheet is read as its top-level rules, skipping at-rules such as
 * `@media`, with no cascade of its own: a case lists the elements from the one
 * it checks out to the root, each with the rules that reach it, the most
 * specific first. A custom property resolves on the element that declares it,
 * as the browser resolves it, and its value is what the elements inside
 * inherit.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const MINIMUM = 4.5;

/** The declarations of each top-level style rule in a stylesheet, by selector. */
function rulesOf(css) {
  const rules = new Map();
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  let start = 0;
  let prelude = '';
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '{') {
      if (depth === 0) {
        prelude = source.slice(start, i).trim();
        start = i + 1;
      }
      depth++;
    } else if (source[i] === '}') {
      depth--;
      if (depth === 0) {
        if (!prelude.startsWith('@')) {
          addRule(rules, prelude, source.slice(start, i));
        }
        start = i + 1;
      }
    } else if (source[i] === ';' && depth === 0) {
      start = i + 1; // An at-rule with no block, such as @import.
    }
  }
  return rules;
}

function addRule(rules, selectors, body) {
  const declarations = {};
  for (const declaration of body.split(';')) {
    const colon = declaration.indexOf(':');
    if (colon > 0) {
      declarations[declaration.slice(0, colon).trim()] = declaration
        .slice(colon + 1)
        .trim();
    }
  }
  for (const selector of selectors.split(',')) {
    const key = selector.trim().replace(/\s+/g, ' ');
    rules.set(key, { ...rules.get(key), ...declarations });
  }
}

/** Infima's stylesheet, found the way `@docusaurus/theme-classic` finds it. */
function infimaCss() {
  const docs = createRequire(new URL('../package.json', import.meta.url));
  const preset = createRequire(
    docs.resolve('@docusaurus/preset-classic/package.json')
  );
  const theme = createRequire(
    preset.resolve('@docusaurus/theme-classic/package.json')
  );
  return readFileSync(
    theme.resolve('infima/dist/css/default/default.css'),
    'utf8'
  );
}

const site = rulesOf(
  readFileSync(new URL('../src/css/custom.css', import.meta.url), 'utf8')
);
const infima = rulesOf(infimaCss());

/** The rules that set custom properties on the page's root, in each scheme. */
const ROOT = {
  light: [site.get(':root'), infima.get(':root')],
  dark: [
    infima.get("html[data-theme='dark']"),
    site.get("[data-theme='dark']"),
    site.get(':root'),
    infima.get(':root'),
  ],
};

/**
 * `value` with every `var()` in it replaced, as the first of `elements` sees
 * it. Each `var()` is looked up on the innermost element that declares it, and
 * its own value is resolved there.
 */
function resolve(value, elements) {
  return value.replace(
    /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*?)\s*)?\)/g,
    (_, name, fallback) => {
      for (const [index, rules] of elements.entries()) {
        const declared = rules.find(rule => rule?.[name] !== undefined);
        if (declared) return resolve(declared[name], elements.slice(index));
      }
      if (fallback !== undefined) return resolve(fallback, elements);
      throw new Error(`${name} is declared by none of its rules`);
    }
  );
}

/** A custom property's color, as the first of `elements` inherits it. */
const property = (name, elements) => resolve(`var(${name})`, elements);

/** `#rgb`, `#rrggbb`, `rgb()` or `rgba()` as [r, g, b, alpha]. */
function parseColor(color) {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color)?.[1];
  if (hex) {
    const digits =
      hex.length === 3
        ? [...hex].map(digit => digit + digit)
        : hex.match(/../g);
    return [...digits.map(pair => parseInt(pair, 16)), 1];
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(color)?.[1];
  if (rgb) {
    const [r, g, b, alpha = 1] = rgb
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    return [r, g, b, alpha];
  }
  throw new Error(`Cannot read the color ${color}`);
}

/** Paints `layers` over `bottom`, in order, `bottom` being opaque. */
function composite(bottom, ...layers) {
  const base = parseColor(bottom);
  if (base[3] < 1) {
    throw new Error(`${bottom} lets what is under it show through`);
  }
  return layers
    .map(parseColor)
    .reduce(
      (under, [r, g, b, alpha]) => [
        r * alpha + under[0] * (1 - alpha),
        g * alpha + under[1] * (1 - alpha),
        b * alpha + under[2] * (1 - alpha),
        1,
      ],
      base
    );
}

const luminance = ([r, g, b]) => {
  const linear = channel => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

/** WCAG's contrast ratio of a text color on a painted surface. */
function contrast(text, surface) {
  const [a, b] = [luminance(parseColor(text)), luminance(surface)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe('the footer', () => {
  for (const scheme of ['light', 'dark']) {
    const elements = [
      [site.get('.footer--dark'), infima.get('.footer--dark')],
      ROOT[scheme],
    ];
    const surface = composite(
      property('--ifm-footer-background-color', elements)
    );

    for (const name of [
      '--ifm-link-color',
      '--ifm-link-hover-color',
      '--ifm-footer-link-hover-color',
    ]) {
      it(`gives its links ${name} at 4.5:1 or more, ${scheme}`, () => {
        expect(
          contrast(property(name, elements), surface)
        ).toBeGreaterThanOrEqual(MINIMUM);
      });
    }
  }
});

describe('the dark scheme', () => {
  const elements = [ROOT.dark];
  const page = property('--ifm-background-color', elements);
  const navbar = property('--ifm-navbar-background-color', elements);
  const menuActive = property('--ifm-menu-color-background-active', elements);

  const cases = [
    {
      text: '--ifm-menu-color-active',
      on: 'the active sidebar item',
      surface: composite(page, menuActive),
    },
    {
      text: '--ifm-menu-color-active',
      on: "the narrow screen's menu",
      surface: composite(navbar, menuActive),
    },
    {
      text: '--ifm-breadcrumb-color-active',
      on: 'the active breadcrumb',
      surface: composite(
        page,
        property('--ifm-breadcrumb-item-background-active', elements)
      ),
    },
    {
      // Infima colors the navbar's active link with its hover color too.
      text: '--ifm-navbar-link-hover-color',
      on: 'the navbar',
      surface: composite(navbar),
    },
  ];
  for (const { text, on, surface } of cases) {
    it(`reaches 4.5:1 with ${text} on ${on}`, () => {
      expect(
        contrast(property(text, elements), surface)
      ).toBeGreaterThanOrEqual(MINIMUM);
    });
  }

  it('reaches 4.5:1 with linked code on its chip', () => {
    const rule = site.get("[data-theme='dark'] .markdown a:not(.alert a) code");
    expect(rule?.color, 'custom.css colors linked code').toBeDefined();
    const chip = composite(page, property('--ifm-code-background', elements));
    expect(
      contrast(resolve(rule.color, elements), chip)
    ).toBeGreaterThanOrEqual(MINIMUM);
  });
});
