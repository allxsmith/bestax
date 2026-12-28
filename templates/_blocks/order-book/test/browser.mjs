/**
 * The order book in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:order-book`). Each
 * scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

/**
 * Each pale tag and notice on the page once it is dark: its words, how light
 * its background is, and how its text reads on it.
 */
const paleOnDark = async page => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  return page.evaluate(() => {
    const light = color => {
      const [r, g, b] = color
        .match(/[\d.]+/g)
        .map(value => value / 255)
        .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return [
      ...document.querySelectorAll(':is(.tag, .notification).is-light'),
    ].map(node => {
      const { color, backgroundColor } = getComputedStyle(node);
      const [low, high] = [light(color), light(backgroundColor)].sort(
        (a, b) => a - b
      );
      return {
        text: node.textContent.trim().slice(0, 30),
        ground: light(backgroundColor),
        contrast: (high + 0.05) / (low + 0.05),
      };
    });
  });
};
/** Whether they include `words`, and are all dark and read there. */
const allDark = (found, words) =>
  found.some(({ text }) => text.includes(words)) &&
  found.every(({ ground, contrast }) => ground < 0.12 && contrast >= 4.5);

const SCENARIOS = {
  async 'its-side-tags-are-dark-on-a-dark-page'({ page, expect }) {
    const found = await paleOnDark(page);
    expect(
      'both are dark, and read',
      allDark(found, 'Asks') && allDark(found, 'Bids'),
      found
    );
  },

  // The book is a table a screen reader can walk: named columns, each level a
  // row headed by its price, asks over bids.
  async 'reads-as-a-table'({ page, expect }) {
    const table = page.getByRole('table');
    const heads = await table.getByRole('columnheader').allTextContents();
    expect('its columns are named', heads.join() === 'Price,Size,Total', heads);
    const rows = await table.getByRole('row').allTextContents();
    const asks = rows.findIndex(text => text.trim() === 'Asks');
    const last = rows.findIndex(text => text.includes('Last'));
    const bids = rows.findIndex(text => text.trim() === 'Bids');
    expect('asks, the last price, then bids', asks < last && last < bids, rows);
    expect('seven asks', last - asks === 8, { asks, last });
    expect('seven bids', rows.length - bids === 8, { bids, n: rows.length });
    expect(
      'the last price and the spread are written',
      rows[last].includes('4.562') && rows[last].includes('Spread 0.002'),
      rows[last]
    );
    expect(
      'the best ask sits just over the last price',
      rows[last - 1].startsWith('4.563'),
      rows[last - 1]
    );
    expect(
      'and the best bid just under it',
      rows[bids + 1].startsWith('4.561'),
      rows[bids + 1]
    );
    // A heading for a row group names every row to the group's end.
    const groups = await table.evaluate(book =>
      [...book.querySelectorAll('[scope="rowgroup"]')].map(
        heading => heading.closest('tbody').rows.length
      )
    );
    expect(
      "each side's heading covers its own rows",
      groups.join() === '8,8',
      groups
    );
  },

  // A deeper level draws a longer bar, in its side's color.
  async 'depth-draws-a-bar'({ page, expect }) {
    const stops = await page.getByRole('row').evaluateAll(rows =>
      rows
        .map(row => getComputedStyle(row).backgroundImage)
        .filter(image => image.includes('gradient'))
        .map(image => Number(/([\d.]+)%/.exec(image)?.[1]))
    );
    expect('each level has a bar', stops.length === 14, stops);
    const asks = stops.slice(0, 7);
    const bids = stops.slice(7);
    expect(
      'asks shorten toward the spread',
      asks.every((stop, k) => k === 0 || stop <= asks[k - 1]),
      asks
    );
    expect(
      'bids lengthen away from it',
      bids.every((stop, k) => k === 0 || stop >= bids[k - 1]),
      bids
    );
    expect('the deepest fills its share', Math.max(...stops) === 72, stops);
  },

  // With a ticket beside it, a price is a button that hands its level over.
  async 'a-price-can-be-picked'({ page, url, expect }) {
    await page.getByRole('button', { name: 'Asks, Price 4.563' }).click();
    expect(
      'the ask is handed back',
      (await page.getByRole('status').textContent()) ===
        'Picked the ask at 4.563'
    );
    await page
      .getByRole('button', { name: 'Bids, Price 4.561' })
      .press('Enter');
    expect(
      'and a bid, from the keyboard',
      (await page.getByRole('status').textContent()) ===
        'Picked the bid at 4.561'
    );
    await page.goto(`${url}?plain`);
    await page.getByRole('table').waitFor();
    expect(
      'without a ticket the prices are plain text',
      (await page.getByRole('table').getByRole('button').count()) === 0
    );
  },

  async 'fits-a-phone'({ page, expect }) {
    await page.setViewportSize({ width: 320, height: 700 });
    const [scroll, client] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect('the page does not pan sideways', scroll <= client, {
      scroll,
      client,
    });
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`order-book: ${name}`);
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      });
      const page = await context.newPage();
      // A failed check is said as it happens: the runner prints only a tally.
      const expect = (step, ok, detail) => {
        const result = {
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        };
        if (!result.ok) log?.(`  failed: ${step} ${result.detail ?? ''}`);
        results.push(result);
      };
      try {
        await page.goto(url);
        await page.getByRole('table').waitFor();
        await SCENARIOS[name]({ page, context, url, expect });
      } catch (error) {
        log?.(`  failed: ${String(error)}`);
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
