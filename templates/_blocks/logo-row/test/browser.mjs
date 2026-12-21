/**
 * The logo row in a real browser, against a build of its preview (an
 * invented book club's readers), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:logo-row`): each wordmark reads as one unit, its
 * icon, a gap and its name, with a wrapped name going on under itself
 * rather than under the icon; below the desktop breakpoint each column's
 * icons line up, and from it up each wordmark is centered in its cell.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, NodeFilter */

const PHONES = [320, 360, 375, 390, 414, 768];

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const SLACK = 1;

/** The least room between an icon's glyph and its name, in pixels. */
const GAP = 4;

/**
 * Each wordmark: its cell, its glyph, the line boxes of its name, and the
 * whole wordmark's box.
 */
const measure = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('.fixed-grid .cell')].map(cell => {
      const mark = cell.querySelector('.icon-text');
      const walker = document.createTreeWalker(mark, NodeFilter.SHOW_TEXT);
      let text = walker.nextNode();
      while (
        text &&
        (text.parentElement.closest('.icon') || !text.textContent.trim())
      )
        text = walker.nextNode();
      const range = document.createRange();
      range.selectNodeContents(text);
      const rect = el => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      };
      return {
        name: text.textContent.trim(),
        cell: rect(cell),
        mark: rect(mark),
        glyph: rect(mark.querySelector('.icon > i')),
        lines: [...range.getClientRects()].map(r => ({
          left: r.left,
          top: r.top,
          bottom: r.bottom,
        })),
      };
    })
  );

/** The preview at this width, laid out. */
async function open(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url);
  await page.locator('.fixed-grid .icon-text').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const SCENARIOS = {
  // The icon, a gap, then the name, on the icon's line, with a wrapped name
  // starting each line where its first one starts.
  async 'a-wordmark-is-one-unit'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await open(browser, url, width);
      const marks = await measure(page);
      if (width === 320)
        expect(
          'the preview has a name that wraps at 320',
          marks.some(m => m.lines.length > 1),
          marks.map(m => m.name)
        );
      for (const m of marks) {
        const [first] = m.lines;
        expect(
          `${m.name} starts on its icon's line, ${width}`,
          first.top < m.glyph.bottom && first.bottom > m.glyph.top,
          { glyph: m.glyph, first }
        );
        expect(
          `${m.name} keeps a gap after its icon, ${width}`,
          first.left - m.glyph.right >= GAP,
          { glyph: m.glyph.right, name: first.left }
        );
        expect(
          `${m.name} wraps under itself, ${width}`,
          m.lines.every(line => Math.abs(line.left - first.left) <= SLACK),
          m.lines.map(line => line.left)
        );
      }
      await page.close();
    }
  },

  // From 390 a name of two short words keeps to one line, at a phone's
  // smaller size, where it broke one word to a line.
  async 'short-names-keep-their-line'({ browser, url, expect }) {
    for (const width of [390, 414, 768]) {
      const page = await open(browser, url, width);
      const short = (await measure(page)).filter(m =>
        m.name.split(' ').every(word => word.length <= 8)
      );
      expect(`the preview has short names, ${width}`, short.length >= 3, short);
      for (const m of short)
        expect(
          `${m.name} is one line, ${width}`,
          m.lines.length === 1,
          m.lines.length
        );
      await page.close();
    }
  },

  // Each wordmark stays inside its cell, a long word included, so none runs
  // into the next one or past the page.
  async 'a-wordmark-keeps-to-its-cell'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await open(browser, url, width);
      for (const m of await measure(page))
        expect(
          `${m.name} stays inside its cell, ${width}`,
          m.mark.left >= m.cell.left - SLACK &&
            m.mark.right <= m.cell.right + SLACK,
          { mark: m.mark, cell: m.cell }
        );
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(`the page keeps its width, ${width}`, scrollWidth <= clientWidth, {
        scrollWidth,
        clientWidth,
      });
      await page.close();
    }
  },

  // Below the desktop breakpoint each wordmark starts at its column's left
  // edge, so the icons in a column line up, in two columns or three.
  async 'a-column-lines-up'({ browser, url, expect }) {
    for (const width of [...PHONES, 800, 900]) {
      const page = await open(browser, url, width);
      const columns = new Map();
      for (const m of await measure(page)) {
        const key = Math.round(m.cell.left);
        columns.set(key, [...(columns.get(key) ?? []), m]);
      }
      expect(
        `two or three columns, ${width}`,
        columns.size === 2 || columns.size === 3,
        [...columns.keys()]
      );
      for (const marks of columns.values()) {
        const lefts = marks.map(m => m.glyph.left);
        expect(
          `${marks.map(m => m.name).join(', ')} line up their icons, ${width}`,
          lefts.every(left => Math.abs(left - lefts[0]) <= SLACK),
          lefts
        );
      }
      await page.close();
    }
  },

  // From the desktop breakpoint up each wordmark sits in the middle of its
  // cell, three to a row or six.
  async 'centered-from-a-desktop-up'({ browser, url, expect }) {
    for (const width of [1024, 1100, 1280]) {
      const page = await open(browser, url, width);
      for (const m of await measure(page)) {
        const middle = (m.mark.left + m.mark.right) / 2;
        const cell = (m.cell.left + m.cell.right) / 2;
        expect(
          `${m.name} is centered in its cell, ${width}`,
          Math.abs(middle - cell) <= SLACK,
          { middle, cell }
        );
      }
      await page.close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`logo-row: ${name}`);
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
