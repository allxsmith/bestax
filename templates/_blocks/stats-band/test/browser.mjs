/**
 * The stats band in a real browser, against a build of its preview (an
 * invented bookshop's figures on each of the band's two tones), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:stats-band`):
 * every figure keeps to one line at every width, a figure of two words
 * included, and the captions in a row start level.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const WIDTHS = [320, 360, 375, 390, 414, 768, 800, 820, 1024, 1100, 1280];

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/** Each figure in each band: its words, its lines, and its row and caption. */
const measure = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('section[aria-label]')].map(band =>
      [...band.querySelectorAll('.cell')].map(cell => {
        const figure = cell.querySelector('p.title');
        const range = document.createRange();
        range.selectNodeContents(figure);
        const lines = new Set(
          [...range.getClientRects()].map(r => Math.round(r.top))
        ).size;
        return {
          value: figure.textContent.trim(),
          lines,
          row: Math.round(cell.getBoundingClientRect().top + window.scrollY),
          caption: figure.nextElementSibling.getBoundingClientRect().top,
        };
      })
    )
  );

/** The preview at this width, laid out. */
async function open(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url);
  await page.locator('section[aria-label] p.title').first().waitFor();
  return page;
}

const SCENARIOS = {
  // A figure is one line at every width, beside neighbors that are too.
  async 'a-figure-keeps-its-line'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await open(browser, url, width);
      const bands = await measure(page);
      expect(
        `the preview has both bands with a figure of two words, ${width}`,
        bands.length === 2 &&
          bands.every(figures => figures.some(f => f.value.includes(' '))),
        bands
      );
      for (const figure of bands.flat())
        expect(
          `${figure.value} is one line, ${width}`,
          figure.lines === 1,
          figure.lines
        );
      await page.close();
    }
  },

  // The captions under the figures in a row start level.
  async 'captions-in-a-row-line-up'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await open(browser, url, width);
      for (const figures of await measure(page)) {
        const rows = new Map();
        for (const figure of figures)
          rows.set(figure.row, [...(rows.get(figure.row) ?? []), figure]);
        for (const row of rows.values()) {
          const tops = row.map(f => f.caption);
          expect(
            `${row.map(f => f.value).join(', ')} start their captions level, ${width}`,
            tops.every(top => level(top, tops[0])),
            tops
          );
        }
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
      log?.(`stats-band: ${name}`);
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
