/**
 * The site's Prism themes (src/theme/CodeBlock/prismThemes.mjs, #2208). Every
 * code block on the site, static or live, draws its tokens in one of them, so
 * a color under 4.5:1 on the theme's background fails WCAG 1.4.3 in every
 * block with a token of that kind. These cases hold each color a token can
 * take in either theme to 4.5:1, check that the config gives the site these
 * themes, and check that a color the module moved kept its hue and
 * saturation, so a block still reads as Prism's theme.
 */
import assert from 'node:assert/strict';
import { themes } from 'prism-react-renderer';
import { describe, it } from 'vitest';

import { contrast } from '../../scripts/lib/templates.mjs';
import {
  darkCodeTheme,
  lightCodeTheme,
} from '../src/theme/CodeBlock/prismThemes.mjs';

/** `color`, written `#rrggbb`, from the `#rrggbb` or `rgb()` a theme uses. */
function hex(color) {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase();
  const rgb = /^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/.exec(color);
  assert.ok(
    rgb,
    `${color} is neither #rrggbb nor rgb(), so this test cannot measure ` +
      'it; a translucent color reads lighter than it is written'
  );
  return `#${rgb
    .slice(1)
    .map(c => Number(c).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Hue in degrees and saturation in percent, as HSL gives them. */
function hueAndSaturation(color) {
  const [r, g, b] = hex(color)
    .slice(1)
    .match(/../g)
    .map(part => parseInt(part, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  const lightness = (max + min) / 2;
  if (chroma === 0) return { hue: 0, saturation: 0 };
  let hue;
  if (max === r) hue = ((g - b) / chroma + 6) % 6;
  else if (max === g) hue = (b - r) / chroma + 2;
  else hue = (r - g) / chroma + 4;
  return {
    hue: hue * 60,
    saturation: (chroma / (1 - Math.abs(2 * lightness - 1))) * 100,
  };
}

const schemes = [
  { scheme: 'light', theme: lightCodeTheme, base: themes.github },
  { scheme: 'dark', theme: darkCodeTheme, base: themes.dracula },
];

describe.each(schemes)('the $scheme code theme', ({ theme, base }) => {
  const background = theme.plain.backgroundColor;

  // A token's color is its last type's that sets one, or the theme's text
  // color, so these are every color a token can be drawn in.
  const colors = [
    { types: ['plain'], color: theme.plain.color },
    ...theme.styles
      .filter(({ style }) => style.color)
      .map(({ types, style }) => ({ types, color: style.color })),
  ];

  it.each(colors)('draws $types at 4.5:1 or more', ({ types, color }) => {
    const ratio = contrast(hex(color), hex(background));
    assert.ok(
      ratio >= 4.5,
      `${types.join(', ')} in ${color} is ${ratio.toFixed(2)}:1 on ` +
        `${background}, short of WCAG 1.4.3's 4.5:1`
    );
  });

  it('fades no token', () => {
    const faded = theme.styles.filter(({ style }) => 'opacity' in style);
    assert.deepEqual(
      faded.map(({ types }) => types),
      [],
      'a faded token reads lighter than its color, and under 4.5:1 on a ' +
        'color that only just reaches it'
    );
  });

  it("keeps Prism's theme, with only lightness moved", () => {
    assert.deepEqual(theme.plain, base.plain);
    assert.deepEqual(
      theme.styles.map(({ types }) => types),
      base.styles.map(({ types }) => types)
    );
    theme.styles.forEach(({ types, style }, i) => {
      const was = base.styles[i].style.color;
      if (!style.color || style.color === was) return;
      const now = hueAndSaturation(style.color);
      const before = hueAndSaturation(was);
      // A step of one in a channel moves a color's hue and saturation a
      // little, so these allow for the rounding to a written color. Hue is
      // an angle, so 359° and 1° are two apart.
      const turn = Math.abs(now.hue - before.hue);
      assert.ok(
        Math.min(turn, 360 - turn) <= 1 &&
          Math.abs(now.saturation - before.saturation) <= 1,
        `${types.join(', ')} went from ${was} to ${style.color}, which ` +
          'changes its hue or saturation as well as its lightness'
      );
    });
  });
});

describe('the site config', () => {
  it('gives every code block these themes', async () => {
    const { default: config } = await import('../docusaurus.config.js');
    assert.equal(config.themeConfig.prism.theme, lightCodeTheme);
    assert.equal(config.themeConfig.prism.darkTheme, darkCodeTheme);
  });
});
