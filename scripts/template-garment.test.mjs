/**
 * The garment scene, templates/_scenes/garment: a shop draws each product in
 * each of its colors by handing the scene a palette made from that color, so
 * the scene is held here to what that promises. A product stands off its
 * backdrop whatever its color, on a light backdrop and a dark one, and each
 * close view is its product's own picture, looking at a part that is there.
 * scripts/template-scenes.test.mjs holds every scene, this one included, to
 * the rest.
 */
import { strict as assert } from 'node:assert';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { beforeAll, describe, it } from 'vitest';

import {
  compileScenes,
  readScene,
  renderScene,
} from './lib/template-scenes.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const KINDS = Object.keys(readScene(REPO, 'garment').kinds);

/** A cloth near white, a mid one, a deep one and one near black. */
const COLORS = {
  oat: '#cdbd9f',
  clay: '#b5654a',
  forest: '#3f5a46',
  ink: '#1c2230',
};

/** A color's relative luminance, as WCAG works it out. */
function luminance(color) {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(color.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast between two colors, from 1 to 21. */
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** `over` at `opacity` on `under`, as one color. */
const blend = (over, under, opacity) =>
  `#${[1, 3, 5]
    .map(i =>
      Math.round(
        parseInt(over.slice(i, i + 2), 16) * opacity +
          parseInt(under.slice(i, i + 2), 16) * (1 - opacity)
      )
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;

/** The outline round a drawing's cloth: its color and how strong it is. */
function outline(svg) {
  const found =
    /fill="none" stroke="(#[0-9a-f]{6})" stroke-width="2.2" stroke-opacity="([\d.]+)"/.exec(
      svg
    );
  assert.ok(found, 'the cloth has an outline');
  return { color: found[1], opacity: Number(found[2]) };
}

describe('the garment scene', () => {
  let garmentPalette;
  beforeAll(async () => {
    const entry = join(compileScenes(REPO), 'garment', 'index.mjs');
    ({ garmentPalette } = await import(pathToFileURL(entry).href));
  });

  /**
   * How far the cloth, or failing that its outline, stands off the backdrop,
   * at the place it does so least. The backdrop runs through the field's
   * three colors from top to bottom, under a pool of the palette's pale that
   * is strongest behind the product, so each of those is measured.
   */
  async function standsOff(kind, color, dark) {
    const palette = garmentPalette(color, dark);
    const edge = outline(await renderScene(REPO, 'garment', { kind, palette }));
    const lit = dark ? 0.08 : 0.75;
    const backdrops = [
      ...palette.field,
      ...palette.field.map(field => blend(palette.pale, field, lit)),
    ];
    return Math.min(
      ...backdrops.map(backdrop =>
        Math.max(
          contrast(color, backdrop),
          contrast(blend(edge.color, backdrop, edge.opacity), backdrop)
        )
      )
    );
  }

  it('makes a palette whose cloth is the color it was given, on either backdrop', () => {
    const light = garmentPalette('#b5654a');
    const dark = garmentPalette('#b5654a', true);
    assert.equal(light.body[1], '#b5654a');
    assert.equal(dark.body[1], '#b5654a');
    assert.equal(light.dark, false);
    assert.equal(dark.dark, true);
    assert.ok(luminance(light.field[1]) > 0.7);
    assert.ok(luminance(dark.field[1]) < 0.05);
    for (const palette of [light, dark]) {
      const colors = [
        ...palette.field,
        ...palette.body,
        palette.glow,
        palette.warm,
        palette.pale,
        palette.ink,
      ];
      assert.deepEqual(
        colors.filter(color => !/^#[0-9a-f]{6}$/.test(color)),
        [],
        'every color is written #rrggbb, as a scene mixes them'
      );
    }
  });

  it('draws every kind so it stands off its backdrop, in a cloth of any depth', async () => {
    for (const kind of KINDS) {
      for (const [name, color] of Object.entries(COLORS)) {
        for (const dark of [false, true]) {
          const ratio = await standsOff(kind, color, dark);
          assert.ok(
            ratio >= 3,
            `${kind} in ${name} on a ${dark ? 'dark' : 'light'} backdrop: ` +
              `${ratio.toFixed(2)}:1`
          );
        }
      }
    }
  });

  it('holds that round the color wheel, where a hue is lighter or deeper than it looks', async () => {
    // Each sixth of the wheel and the hues between, at full strength, deepened
    // and tinted: a green is far lighter than a blue as strong.
    const wheel = [
      [255, 0, 0],
      [255, 128, 0],
      [255, 255, 0],
      [128, 255, 0],
      [0, 255, 0],
      [0, 255, 128],
      [0, 255, 255],
      [0, 128, 255],
      [0, 0, 255],
      [128, 0, 255],
      [255, 0, 255],
      [255, 0, 128],
    ];
    const hex = channels =>
      `#${channels.map(c => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
    const colors = wheel.flatMap(hue => [
      hex(hue),
      hex(hue.map(c => c * 0.8)),
      hex(hue.map(c => c * 0.5)),
      hex(hue.map(c => c + (255 - c) * 0.5)),
    ]);
    for (const color of colors) {
      for (const dark of [false, true]) {
        const ratio = await standsOff(undefined, color, dark);
        assert.ok(
          ratio >= 3,
          `${color} on a ${dark ? 'dark' : 'light'} backdrop: ${ratio.toFixed(2)}:1`
        );
      }
    }
  });

  it('holds that from white through every gray to black', async () => {
    for (let step = 0; step <= 16; step++) {
      const level = Math.min(255, step * 16)
        .toString(16)
        .padStart(2, '0');
      const color = `#${level}${level}${level}`;
      for (const dark of [false, true]) {
        const ratio = await standsOff(undefined, color, dark);
        assert.ok(
          ratio >= 3,
          `${color} on a ${dark ? 'dark' : 'light'} backdrop: ${ratio.toFixed(2)}:1`
        );
      }
    }
  });

  it('prints every number to two decimals in a product color too', async () => {
    for (const kind of KINDS) {
      for (const dark of [false, true]) {
        const svg = await renderScene(REPO, 'garment', {
          kind,
          palette: garmentPalette(COLORS.clay, dark),
          still: true,
        });
        assert.deepEqual(svg.match(/\d\.\d{3,}/g) ?? [], [], kind);
      }
    }
  });

  it('draws each close view as its product, grown until one part of it fills the frame', async () => {
    const products = KINDS.filter(kind => !/-(detail|cloth)$/.test(kind));
    assert.ok(products.length > 0);
    const palette = garmentPalette(COLORS.clay);
    const draw = kind =>
      renderScene(REPO, 'garment', { kind, palette, still: true });
    for (const product of products) {
      const whole = await draw(product);
      assert.ok(
        whole.includes('</defs><g>'),
        `${product} is placed by nothing`
      );
      const boxes = [];
      for (const view of ['detail', 'cloth']) {
        const kind = `${product}-${view}`;
        assert.ok(KINDS.includes(kind), `${kind} is a kind`);
        const close = await draw(kind);
        const placed =
          /<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)">/.exec(
            close
          );
        assert.ok(placed, `${kind} is placed by one transform`);
        // The same drawing inside it, under its own label.
        const strip = svg => svg.replace(/ aria-label="[^"]*"/, '');
        assert.equal(
          strip(close.replace(placed[0], '<g>')),
          strip(whole),
          kind
        );
        // The box it shows, in the picture's own 400 by 500.
        const zoom = Number(placed[3]);
        const x = -Number(placed[1]) / zoom;
        const y = -Number(placed[2]) / zoom;
        assert.ok(zoom > 1, `${kind} is closer than the whole picture`);
        assert.ok(
          x >= 0 && x + 400 / zoom <= 400,
          `${kind} stays inside the picture's sides`
        );
        assert.ok(
          y >= 0 && y + 500 / zoom <= 500,
          `${kind} stays inside its top and bottom`
        );
        boxes.push(placed[0]);
      }
      assert.notEqual(boxes[0], boxes[1], `${product}'s two views differ`);
    }
    assert.equal(KINDS.length, products.length * 3);
  });
});
