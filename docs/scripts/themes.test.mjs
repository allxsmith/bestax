/**
 * The Themes section: the list in src/components/ThemeGallery/themes.mjs, the
 * stylesheets in static/themes/ and what the plugin makes of the two. People
 * copy these files into their apps, so what a theme's page says about it has
 * to be true of the file: the fonts it asks for, the template it credits, and
 * text that reads on every ground the theme draws.
 *
 * Contrast is measured on the theme's own colors. What a component does with
 * them, such as a hover shade, isn't covered here.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';
import {
  loadThemes,
  themeRoutes,
  themesSection,
  themeTexts,
} from '../plugins/theme-gallery.mjs';
import { pageToHost } from '../src/components/ShadowPreview/hostStyles.mjs';
import {
  contrast,
  themeBlocks,
  themeColors,
  themeValues,
} from '../src/components/ThemeGallery/theme-css.mjs';
import {
  THEMES,
  themeCssPath,
} from '../src/components/ThemeGallery/themes.mjs';

const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://bestax.io/';
const SCHEMES = ['light', 'dark'];

/** The least contrast its text has: WCAG's AA, or AAA for the one named for it. */
const textFloor = id => (id === 'high-contrast' ? 7 : 4.5);

const cssOf = id =>
  readFileSync(join(DOCS, 'static', themeCssPath(id)), 'utf8');

function libraryCss() {
  let path = null;
  try {
    path = createRequire(import.meta.url).resolve(
      '@allxsmith/bestax-bulma/dist/bestax.css'
    );
  } catch {
    // Left null: the assertion below says what to do.
  }
  assert.ok(
    path && existsSync(path),
    'bulma-ui/dist/bestax.css is absent, so the themes cannot be checked ' +
      'against it. Build first, or run `pnpm all`.'
  );
  return readFileSync(path, 'utf8');
}

describe('the list of themes', () => {
  it('has a stylesheet for each theme, and no stylesheet without one', () => {
    assert.deepEqual(
      readdirSync(join(DOCS, 'static', 'themes')).sort(),
      THEMES.map(({ id }) => `${id}.css`).sort()
    );
  });

  it('imports the fonts of every theme for the previews', () => {
    const fonts = readFileSync(
      join(DOCS, 'src/components/ThemeGallery/fonts.js'),
      'utf8'
    );
    const imported = [...fonts.matchAll(/^import '([^']+)';$/gm)].map(
      m => m[1]
    );
    assert.deepEqual(
      imported.sort(),
      [...new Set(THEMES.flatMap(theme => theme.fonts))].sort()
    );
  });

  it('has each font package in the docs, and each font from a listed one', () => {
    const { devDependencies, dependencies } = JSON.parse(
      readFileSync(join(DOCS, 'package.json'), 'utf8')
    );
    const installed = { ...devDependencies, ...dependencies };
    for (const { id, packages, fonts } of THEMES) {
      for (const name of packages) assert.ok(installed[name], `${id}: ${name}`);
      for (const font of fonts) {
        assert.ok(
          packages.some(name => font === name || font.startsWith(`${name}/`)),
          `${id}: no listed package has ${font}`
        );
      }
    }
  });
});

describe.each(THEMES)('$name', ({ id, name, packages, display }) => {
  const css = cssOf(id);

  it('says what it is and where it came from', () => {
    assert.ok(
      css.startsWith(
        `/* ${name}, a bestax theme. Import it after bestax.css.\n` +
          `   https://bestax.io/themes/${id} */\n`
      )
    );
  });

  it('is the same dark theme for the system setting as for a page that asks for it', () => {
    const { dark, systemDark } = themeBlocks(css);
    assert.deepEqual(systemDark, dark);
  });

  // A `var()` is worked out on the element that declares it, so a dark section
  // in a light page would keep the light value of one it only inherits.
  it('points again, in the dark block, at each value the block changes', () => {
    const { light, dark } = themeBlocks(css);
    for (const [variable, value] of Object.entries(light)) {
      const target = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
      if (target in dark) assert.ok(variable in dark, variable);
    }
  });

  it('sets only variables that the library reads', () => {
    const library = libraryCss();
    const set = [...css.matchAll(/^\s+(--[\w-]+):/gm)].map(m => m[1]);
    assert.deepEqual(
      [...new Set(set)].filter(variable => !library.includes(variable)),
      []
    );
  });

  it("draws a checkbox's tick and a slider's value in the fill's label color", () => {
    const rules = [
      ...css.matchAll(
        /^\.styled-checkbox(?:\.is-(\w+))?,\n\.checkbox-card(?:\.is-(\w+))?,\n\.slider(?:\.is-(\w+))? \{\n {2}--bulma-checkbox-check-color: var\(--bulma-(\w+)-invert\);\n {2}--bulma-checkbox-card-check-color: var\(--bulma-(\w+)-invert\);\n {2}--bulma-slider-output-color: var\(--bulma-(\w+)-invert\);\n\}/gm
      ),
    ];
    assert.equal(rules[0]?.[4], 'primary');
    for (const [, box = 'primary', card, slider, ...labels] of rules) {
      for (const color of [card ?? 'primary', slider ?? 'primary', ...labels]) {
        assert.equal(color, box);
      }
    }
  });

  it('names fonts that its packages hold', () => {
    const families = packages.flatMap(pkg => {
      const require = createRequire(join(DOCS, 'package.json'));
      const sheet = readFileSync(require.resolve(pkg), 'utf8');
      return [...sheet.matchAll(/font-family:\s*'([^']+)'/g)].map(m => m[1]);
    });
    assert.ok(families.includes(display), display);
    for (const [, family] of css.matchAll(/'([^']+)'(?=,\s)/g)) {
      assert.ok(families.includes(family), family);
    }
  });

  it.each(SCHEMES)('has text that reads on its grounds, %s', scheme => {
    const { page, grounds, text, strong, weak, colors } = themeColors(
      css,
      scheme
    );
    const floor = textFloor(id);
    const reads = (what, fore, back) => {
      const ratio = contrast(fore, back);
      assert.ok(ratio >= floor, `${what}: ${ratio.toFixed(2)}, under ${floor}`);
    };
    for (const [ground, back] of Object.entries({ page, ...grounds })) {
      reads(`text on ${ground}`, text, back);
      reads(`strong text on ${ground}`, strong, back);
      reads(`weak text on ${ground}`, weak, back);
      for (const [color, { onPage }] of Object.entries(colors)) {
        reads(`${color} text on ${ground}`, onPage, back);
      }
    }
    for (const [color, { solid, label }] of Object.entries(colors)) {
      reads(`the label of a ${color} button`, label, solid);
    }
    // A tick's color, and a slider value's, is the label of the color named on
    // the rule that wins: the one for its own color, or else primary's.
    for (const [color, { solid }] of Object.entries(colors)) {
      const own = css.includes(`\n.styled-checkbox.is-${color},`);
      const { label } = colors[own ? color : 'primary'];
      reads(`the tick or value on a ${color} fill`, label, solid);
    }
  });
});

describe('a root Theme on top', () => {
  it('wins over each block, since none weighs more than its `:root`', () => {
    for (const { id } of THEMES) {
      const roots = cssOf(id).match(
        /^ *(?::root|\[data-theme)[^{}]*(?= \{$)/gm
      );
      assert.deepEqual(
        roots.map(selector => selector.trim()),
        [
          ":root,\n[data-theme='light'],\n.theme-light",
          "[data-theme='dark'],\n.theme-dark",
          ":root:where(:not([data-theme='light'], .theme-light))",
        ],
        id
      );
    }
  });
});

describe('High Contrast', () => {
  const css = cssOf('high-contrast');

  it.each(SCHEMES)('has edges, fills and a focus ring over 7:1, %s', scheme => {
    const { page, grounds, border, colors } = themeColors(css, scheme);
    const value = themeValues(css, scheme);
    const ring = ['focus-h', 'focus-s', 'focus-l'].map(n =>
      parseFloat(value(n))
    );
    for (const back of [page, ...Object.values(grounds)]) {
      assert.ok(contrast(border, back) >= 7, 'the border');
      assert.ok(contrast(ring, back) >= 7, 'the focus ring');
    }
    for (const [color, { solid }] of Object.entries(colors)) {
      assert.ok(contrast(solid, page) >= 7, `a ${color} fill`);
    }
  });
});

describe('what the plugin makes of them', () => {
  const themes = loadThemes(join(DOCS, '..'));

  it('has a page for the section and one for each theme, in a ring', () => {
    const [home, ...pages] = themeRoutes(themes);
    assert.equal(home.path, '/themes');
    assert.deepEqual(
      pages.map(({ path }) => path),
      THEMES.map(({ id }) => `/themes/${id}`)
    );
    assert.equal(pages[0].props.previous.id, THEMES.at(-1).id);
    assert.equal(pages.at(-1).props.next.id, THEMES[0].id);
  });

  it('writes each theme as text, with the whole stylesheet in it', () => {
    const texts = themeTexts(themes, SITE);
    assert.deepEqual(
      texts.map(([path]) => path),
      THEMES.map(({ id }) => `themes/${id}.md`)
    );
    for (const [i, [, text]] of texts.entries()) {
      assert.ok(text.includes(themes[i].css.trimEnd()));
      assert.ok(text.includes(`import './${themes[i].id}.css';`));
    }
  });

  it('lists every theme for llms.txt', () => {
    const section = themesSection(themes, SITE);
    for (const { id, name } of THEMES) {
      assert.ok(section.includes(`[${name}](${SITE}themes/${id}.md)`));
    }
  });
});

describe('pageToHost', () => {
  it('keeps what each selector weighs, on the host', () => {
    assert.equal(
      pageToHost(
        ":root{--a:1}[data-theme='dark']{--a:2}[data-theme=light] p{}"
      ),
      ':host{--a:1}:host(:where([data-theme="dark"])){--a:2}' +
        ':host(:where([data-theme="light"])) p{}'
    );
  });

  it("drops the blocks for the reader's system, and no other query", () => {
    const query = '@media (min-width: 40rem) { .a { color: red } }';
    assert.equal(
      pageToHost(
        '@media (prefers-color-scheme: dark) { :root:where(:not([data-theme=light], .theme-light)) { --a: 2 } }' +
          '@media (prefers-color-scheme:light){:root{--a:1}}' +
          query
      ),
      query
    );
  });

  it('leaves no palette of the page in bestax.css or a theme', () => {
    for (const css of [libraryCss(), ...THEMES.map(({ id }) => cssOf(id))]) {
      const hosted = pageToHost(css.replace(/\/\*[\s\S]*?\*\//g, ''));
      assert.doesNotMatch(hosted, /:root/);
      assert.doesNotMatch(hosted, /prefers-color-scheme:[^)]*\)\s*\{\s*:host/);
    }
  });
});
