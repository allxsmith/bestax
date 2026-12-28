/**
 * The KPI tile in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:kpi-tile`): the
 * tiles in a row are one height, with what goes under the figure at the
 * foot, so a row's sparklines or progress bars end on one line, and their
 * figures start level. A figure keeps to one line inside its tile at every
 * width, taking a smaller size where the tile is narrower than it. On a phone, two tiles to a row, the Live tag takes a
 * line of its own under the figure so the label keeps its line; from a
 * tablet up it sits on the label's line, beside the label alone, and
 * assistive tech hears "Live" once, from the note, at every width.
 *
 * The preview lays the tiles out as a dashboard does, two to a row on a
 * phone and three from a tablet up, with a tile with an icon and a Live one
 * sharing a row at every width, each with a progress bar at its foot. Each
 * check asserts the row it needs is there, so none passes with nothing to
 * compare.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, NodeFilter, requestAnimationFrame */

const SIZES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1000 },
  desktop: { width: 1280, height: 800 },
};

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/**
 * Every tile on the page, measured, in rows by its top edge: its height,
 * where its foot (the progress bar or chart under the figure) ends, where
 * its figure starts, its label's lines, the Live tags a sighted visitor sees
 * and those assistive tech reads, and the size of its icon's glyph.
 */
const measureRows = page =>
  page.evaluate(() => {
    // Drawn on the page: a screen-reader-only copy is a box of a hundredth
    // of an em that clips what's in it, so the element and every box around
    // it have a width to speak of.
    const seen = el => {
      if (el.getClientRects().length === 0) return false;
      for (let n = el; n; n = n.parentElement)
        if (n.getBoundingClientRect().width <= 1) return false;
      return true;
    };
    // In the accessibility tree: not inside display: none or aria-hidden.
    const read = el => {
      for (let n = el; n; n = n.parentElement)
        if (
          n.getAttribute('aria-hidden') === 'true' ||
          getComputedStyle(n).display === 'none'
        )
          return false;
      return true;
    };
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
      const foot = tile.querySelector('progress, figure.chart');
      const name = words(tile.querySelector('.stat-label'));
      const value = tile.querySelector('.stat-value').getBoundingClientRect();
      const tags = [...tile.querySelectorAll('.tag')];
      const glyph = tile.querySelector('.icon > i');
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
        tags: tags.filter(seen).map(tag => {
          const rect = tag.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom };
        }),
        tagsRead: tags
          .filter(read)
          .map(tag => Boolean(tag.closest('.stat-description'))),
        glyphSize: glyph ? parseFloat(getComputedStyle(glyph).fontSize) : null,
        tileFontSize: parseFloat(getComputedStyle(tile).fontSize),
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

/** The Live tile, which the preview has one of. */
const liveTile = rows =>
  rows.flat().find(tile => tile.label === 'Members online');

const SCENARIOS = {
  // isLight alone would leave the Live tag pale there.
  async 'the-live-tag-is-dark-on-a-dark-page'({ browser, url, expect }) {
    const page = await open(browser, url, 'desktop');
    await page.emulateMedia({ colorScheme: 'dark' });
    const lightness = await page
      .locator('.tag', { hasText: 'Live' })
      .first()
      .evaluate(tag => {
        const [r, g, b] = getComputedStyle(tag)
          .backgroundColor.match(/[\d.]+/g)
          .map(value => value / 255);
        return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
      });
    expect('its background is dark', lightness < 0.3, lightness);
    await page.close();
  },

  // The tiles in a row are one height, and where two of them have something
  // at the foot, the feet end on one line, whatever the tiles say above.
  async 'a-row-is-one-height'({ browser, url, expect }) {
    for (const size of ['phone', 'tablet', 'desktop']) {
      const page = await open(browser, url, size);
      const rows = await measureRows(page);
      expect(
        `the preview has a row with two feet to compare, ${size}`,
        rows.some(
          row => row.filter(tile => tile.footBottom !== null).length >= 2
        ),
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

  // The label keeps to one line. On a phone the Live tag a visitor sees is
  // the one under the figure; from a tablet up it is the one on the label's
  // line.
  async 'the-label-keeps-its-line'({ browser, url, expect }) {
    for (const size of ['phone', 'desktop']) {
      const page = await open(browser, url, size);
      const rows = await measureRows(page);
      for (const tile of rows.flat())
        expect(
          `${tile.label} is one line, ${size}`,
          tile.labelLines === 1,
          tile.labelLines
        );
      const live = liveTile(rows);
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

  // Assistive tech hears "Live" once, in the note under the figure, at every
  // width, rather than in the label's term on a wide screen and the note on a
  // phone.
  async 'live-is-read-once'({ browser, url, expect }) {
    for (const size of ['phone', 'desktop']) {
      const page = await open(browser, url, size);
      const live = liveTile(await measureRows(page));
      expect(
        `one Live tag is read, in the note, ${size}`,
        live?.tagsRead.length === 1 && live.tagsRead[0],
        live?.tagsRead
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

  // A figure keeps to one line inside its tile, never breaking mid-number,
  // at every width from the narrowest phone, where two tiles share a row, to
  // a laptop. It does so by taking a smaller size, never by widening its
  // tile: each tile stays inside its cell and the page inside the window.
  // The preview's compact figure needs a smaller size on a phone.
  async 'the-figure-keeps-its-line'({ browser, url, expect }) {
    for (const width of [320, 360, 390, 768, 1024]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      await page.locator('.cell > .box').first().waitFor();
      const { figures, tiles, scroll } = await page.evaluate(() => ({
        figures: [...document.querySelectorAll('.stat-value')]
          .filter(value => value.textContent.trim() !== '')
          .map(value => {
            const text = document.createRange();
            text.selectNodeContents(value);
            // The lines the figure's words take, from its text alone, since
            // a box round them has a top of its own.
            const tops = [];
            const words = document.createTreeWalker(
              value,
              NodeFilter.SHOW_TEXT
            );
            for (let node = words.nextNode(); node; node = words.nextNode()) {
              const part = document.createRange();
              part.selectNodeContents(node);
              for (const rect of part.getClientRects())
                tops.push(Math.round(rect.top));
            }
            return {
              text: value.textContent.trim(),
              lines: new Set(tops).size,
              needs: text.getBoundingClientRect().width,
              room: value.clientWidth,
              size: parseFloat(getComputedStyle(value).fontSize),
            };
          }),
        tiles: [...document.querySelectorAll('.cell > .box')].map(tile => ({
          end: tile.getBoundingClientRect().right,
          cell: tile.parentElement.getBoundingClientRect().right,
        })),
        scroll: [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ],
      }));
      for (const figure of figures)
        expect(
          `${figure.text} is one line inside its tile, ${width}`,
          figure.lines === 1 && figure.needs <= figure.room + 0.5,
          figure
        );
      expect(
        `each tile stays inside its cell, and the page inside the window, ${width}`,
        tiles.every(tile => tile.end <= tile.cell + 0.5) &&
          scroll[0] <= scroll[1],
        { tiles, scroll }
      );
      if (width === 320) {
        const compact = figures.find(figure => figure.text === '$10.62M');
        const fits = figures.find(figure => figure.text === '1,284');
        expect(
          'at 320, $10.62M takes a smaller size than a figure that fits',
          compact && fits && compact.size < fits.size,
          { compact, fits }
        );
      }
      await page.close();
    }
    // In cells whose content sets their floor, as an unsized Bulma column's
    // does, a long figure still takes no more than its cell's share: the
    // preview's grid, given tracks that grow to their content, keeps them
    // one width.
    const page = await browser.newPage({
      viewport: { width: 320, height: 900 },
    });
    await page.goto(url);
    await page.locator('.cell > .box').first().waitFor();
    const cells = await page.evaluate(async () => {
      const grid = document.querySelector('.grid');
      grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
      await new Promise(done => requestAnimationFrame(done));
      return [...grid.querySelectorAll(':scope > .cell')].map(cell =>
        Math.round(cell.getBoundingClientRect().width)
      );
    });
    expect(
      'in cells that grow to their content, every cell keeps its share',
      cells.length > 1 && new Set(cells).size === 1,
      cells
    );
    await page.close();
  },

  // A figure too long to fit even at its smallest wraps, and fills its room
  // whatever its text, so shorter text changes no box's size. The tile still
  // fits it again: text that fits at a smaller size goes back to one line.
  async 'a-wrapped-figure-fits-again'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 900 },
    });
    await page.goto(url);
    await page.locator('.cell > .box').first().waitFor();
    const measured = await page.evaluate(async () => {
      const settled = () =>
        new Promise(done =>
          requestAnimationFrame(() => requestAnimationFrame(done))
        );
      const value = [...document.querySelectorAll('.stat-value')].find(
        figure => figure.textContent.trim() === '1,284'
      );
      const words = value?.querySelector('span');
      if (!words) return null;
      const lines = () => {
        const range = document.createRange();
        range.selectNodeContents(words);
        return new Set(
          [...range.getClientRects()].map(rect => Math.round(rect.top))
        ).size;
      };
      const natural = parseFloat(getComputedStyle(value).fontSize);
      const room = value.clientWidth;
      // A digit's width at the figure's size, from the figure that fits.
      words.textContent = '0000';
      await settled();
      const digit = words.getBoundingClientRect().width / 4;
      // Well past the room: too long for the smallest size it takes, so it
      // wraps, onto two lines.
      words.textContent = '0'.repeat(Math.floor((room * 1.9) / digit));
      await settled();
      const wrapped = lines();
      // A fifth past the room at most: two lines at its size, in the same
      // box, and one line at a size the tile allows.
      words.textContent = '0'.repeat(Math.floor((room * 1.2) / digit));
      await settled();
      return {
        room,
        digit,
        natural,
        wrapped,
        lines: lines(),
        needs: words.getBoundingClientRect().width,
        size: parseFloat(getComputedStyle(value).fontSize),
        smallest:
          0.875 *
          parseFloat(getComputedStyle(document.documentElement).fontSize),
      };
    });
    expect(
      'a figure well past its room wraps onto two lines',
      measured && measured.wrapped === 2,
      measured
    );
    expect(
      'shorter text that fits at a smaller size is one line again',
      measured &&
        measured.lines === 1 &&
        measured.needs <= measured.room + 0.5 &&
        measured.size < measured.natural &&
        measured.size >= measured.smallest - 0.1,
      measured
    );
    await page.close();
  },

  // Money to the cent stays whole on a phone in a tile that gives no `size`,
  // as a portfolio's does, where the figure starts at Stat's own, larger size.
  // Text a reader enlarges stays enlarged: with the page's text at twice its
  // size, the figure is never smaller than twice the smallest.
  async 'money-to-the-cent-is-whole'({ browser, url, expect }) {
    for (const width of [320, 360, 390])
      for (const enlarged of [1, 2]) {
        const page = await browser.newPage({
          viewport: { width, height: 900 },
        });
        await page.goto(url);
        await page.locator('.cell > .box').first().waitFor();
        const figures = await page.evaluate(async times => {
          document.documentElement.style.fontSize = `${times * 100}%`;
          const values = [...document.querySelectorAll('.stat-value')].filter(
            value => value.textContent.trim() !== ''
          );
          for (const value of values) {
            value.closest('.stat').classList.remove('is-small');
            value.querySelector('span').textContent = '$12,904.55';
          }
          await new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          );
          return values.map(value => {
            const range = document.createRange();
            range.selectNodeContents(value.querySelector('span').firstChild);
            return {
              lines: range.getClientRects().length,
              needs: range.getBoundingClientRect().width,
              room: value.clientWidth,
              size: parseFloat(getComputedStyle(value).fontSize),
              label: parseFloat(
                getComputedStyle(value.closest('.stat').firstElementChild)
                  .fontSize
              ),
            };
          });
        }, enlarged);
        expect(`the preview has figures, ${width}`, figures.length > 0);
        if (enlarged === 1)
          expect(
            `$12,904.55 is one line inside its tile, ${width}`,
            figures.every(f => f.lines === 1 && f.needs <= f.room + 0.5),
            figures
          );
        expect(
          `and larger than its label, text at ${enlarged * 100}%, ${width}`,
          figures.every(f => f.size > f.label && f.size >= 14 * enlarged - 0.1),
          figures
        );
        await page.close();
      }
  },

  // The icon's glyph is drawn at the tile's own size, not the label's
  // smaller one it sits beside.
  async 'the-icon-keeps-its-size'({ browser, url, expect }) {
    const page = await open(browser, url, 'desktop');
    const tiles = (await measureRows(page))
      .flat()
      .filter(tile => tile.glyphSize !== null);
    expect('the preview has icons', tiles.length > 0);
    for (const tile of tiles)
      expect(
        `${tile.label}'s icon is the tile's size`,
        level(tile.glyphSize, tile.tileFontSize),
        { glyph: tile.glyphSize, tile: tile.tileFontSize }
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
