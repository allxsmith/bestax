/**
 * The KPI tile in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:kpi-tile`): the
 * tiles in a row are one height, with what goes under the figure at the
 * foot, so a row's sparklines or progress bars end on one line, and their
 * figures start level. On a phone, two tiles to a row, the Live tag takes a
 * line of its own under the figure so the label keeps its line; from a
 * tablet up it sits on the label's line, beside the label alone.
 *
 * The preview lays the tiles out as a dashboard does, two to a row on a
 * phone, with a row holding a tile with an icon and a Live one, each with a
 * progress bar at its foot. Each check asserts the row it needs is there, so
 * none passes with nothing to compare.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, NodeFilter */

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };
const SIZES = { phone: PHONE, desktop: DESKTOP };

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/**
 * Every tile on the page, measured, in rows by its top edge: its height,
 * where its foot (what goes under the figure) ends, where its figure starts,
 * its label's lines and the Live tags it shows.
 */
const measureRows = page =>
  page.evaluate(() => {
    const visible = el => el.getClientRects().length > 0;
    // The label's words, its first text, and the line boxes they take.
    const words = label => {
      const text = document
        .createTreeWalker(label, NodeFilter.SHOW_TEXT)
        .nextNode();
      const range = document.createRange();
      range.selectNodeContents(text);
      const rects = [...range.getClientRects()];
      return {
        text: text.textContent,
        top: rects[0].top,
        lines: new Set(rects.map(rect => Math.round(rect.top))).size,
      };
    };
    const tiles = [...document.querySelectorAll('.cell > .box')].map(tile => {
      const box = tile.getBoundingClientRect();
      const stat = tile.querySelector('.stat');
      const foot =
        tile.lastElementChild === stat ? null : tile.lastElementChild;
      const name = words(tile.querySelector('.stat-label'));
      const value = tile.querySelector('.stat-value').getBoundingClientRect();
      const tags = [...tile.querySelectorAll('.tag')]
        .filter(visible)
        .map(tag => tag.getBoundingClientRect());
      return {
        label: name.text,
        top: Math.round(box.top),
        height: box.height,
        footBottom: foot ? foot.getBoundingClientRect().bottom : null,
        valueTop: value.top,
        valueBottom: value.bottom,
        valueWidth: value.width,
        contentWidth:
          tile.clientWidth -
          parseFloat(getComputedStyle(tile).paddingLeft) -
          parseFloat(getComputedStyle(tile).paddingRight),
        labelTop: name.top,
        labelLines: name.lines,
        tags: tags.map(t => ({ top: t.top, bottom: t.bottom })),
      };
    });
    const rows = new Map();
    for (const tile of tiles) {
      const row = rows.get(tile.top) ?? [];
      row.push(tile);
      rows.set(tile.top, row);
    }
    return [...rows.values()];
  });

/** A page at this size, in the preview, laid out. */
async function open(browser, url, size) {
  const page = await browser.newPage({ viewport: SIZES[size] });
  await page.goto(url);
  await page.locator('.cell > .box').first().waitFor();
  return page;
}

const SCENARIOS = {
  // The tiles in a row are one height, and where two of them have something
  // at the foot, the feet end on one line, whatever the tiles say above.
  async 'a-row-is-one-height'({ browser, url, expect }) {
    for (const size of ['phone', 'desktop']) {
      const page = await open(browser, url, size);
      const rows = await measureRows(page);
      const paired = rows.filter(
        row => row.filter(tile => tile.footBottom !== null).length >= 2
      );
      expect(
        `the preview has a row with two feet to compare, ${size}`,
        size === 'desktop' || paired.length > 0,
        rows.map(row => row.map(tile => tile.label))
      );
      for (const row of rows.filter(r => r.length > 1)) {
        const names = row.map(tile => tile.label).join(', ');
        const heights = row.map(tile => tile.height);
        expect(
          `${names} are one height, ${size}`,
          heights.every(h => level(h, heights[0])),
          heights
        );
        const feet = row
          .map(tile => tile.footBottom)
          .filter(bottom => bottom !== null);
        expect(
          `their feet end on one line, ${size}`,
          feet.every(bottom => level(bottom, feet[0])),
          feet
        );
      }
      await page.close();
    }
  },

  // A row's figures start level: the icon and the Live tag are one height
  // beside the label, and on a phone neither one is there.
  async 'figures-start-level'({ browser, url, expect }) {
    for (const size of ['phone', 'desktop']) {
      const page = await open(browser, url, size);
      const rows = await measureRows(page);
      const withLive = rows.filter(row =>
        row.some(tile => tile.label === 'Members online')
      );
      expect(
        `the Live tile shares a row, ${size}`,
        withLive.length === 1 && withLive[0].length > 1,
        rows.map(row => row.map(tile => tile.label))
      );
      for (const row of rows.filter(r => r.length > 1)) {
        const tops = row.map(tile => tile.valueTop);
        expect(
          `${row.map(tile => tile.label).join(', ')} start their figures level, ${size}`,
          tops.every(top => level(top, tops[0])),
          tops
        );
      }
      await page.close();
    }
  },

  // The label keeps to one line. On a phone the Live tag is the one under
  // the figure; from a tablet up it is the one on the label's line.
  async 'the-label-keeps-its-line'({ browser, url, expect }) {
    for (const size of ['phone', 'desktop']) {
      const page = await open(browser, url, size);
      const tiles = (await measureRows(page)).flat();
      for (const tile of tiles)
        expect(
          `${tile.label} is one line, ${size}`,
          tile.labelLines === 1,
          tile.labelLines
        );
      const live = tiles.find(tile => tile.label === 'Members online');
      expect(
        `the Live tile shows one Live tag, ${size}`,
        live?.tags.length === 1,
        live?.tags
      );
      const [tag] = live?.tags ?? [];
      if (tag)
        expect(
          size === 'phone'
            ? 'on a phone it sits under the figure'
            : "from a tablet up it sits on the label's line",
          size === 'phone'
            ? tag.top >= live.valueBottom - 1
            : tag.bottom <= live.valueTop + 1 && tag.bottom > live.labelTop,
          {
            tag,
            label: live.labelTop,
            value: [live.valueTop, live.valueBottom],
          }
        );
      await page.close();
    }
  },

  // From a tablet up, the icon sits beside the label alone, so the figure
  // and the notes under it have the tile's whole width.
  async 'the-figure-has-the-width'({ browser, url, expect }) {
    const page = await open(browser, url, 'desktop');
    for (const tile of (await measureRows(page)).flat())
      expect(
        `${tile.label}'s figure has the tile's width`,
        level(tile.valueWidth, tile.contentWidth),
        { value: tile.valueWidth, tile: tile.contentWidth }
      );
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`kpi-tile: ${name}`);
      const expect = (step, ok, detail) => {
        if (!ok)
          log?.(
            `  failed: ${step}${detail ? ` (${JSON.stringify(detail)})` : ''}`
          );
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      };
      try {
        await SCENARIOS[name]({ browser, url, expect });
      } catch (error) {
        log?.(`  failed: runs (${String(error).split('\n')[0]})`);
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
