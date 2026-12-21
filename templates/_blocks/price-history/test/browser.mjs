/**
 * The price history in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:price-history`). Each
 * scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const chart = page =>
  page.getByRole('figure', { name: 'Brightmoth price in demo dollars' });

const SCENARIOS = {
  // The chart is named, and its data is there for a screen reader as a table.
  async 'the-chart-is-named-and-has-its-table'({ page, expect }) {
    expect(
      'the chart is a figure with a name',
      (await chart(page).count()) > 0
    );
    const rows = await page.locator('table tbody tr').count();
    expect('its table has a row a candle', rows === 48, rows);
    const head = await page.locator('table thead').textContent();
    expect(
      'with open, high, low, close and volume',
      ['Open', 'High', 'Low', 'Close', 'Volume'].every(word =>
        head.includes(word)
      ),
      head
    );
  },

  // The figure is the latest close, with its change over the range.
  async 'the-figure-is-the-latest-close'({ page, expect }) {
    const cells = await page
      .locator('table tbody tr')
      .last()
      .locator('th, td')
      .allTextContents();
    const figure = await page.locator('p.title').textContent();
    expect('the last row closes at the figure', cells.includes(figure), {
      cells,
      figure,
    });
    expect(
      'the change says which way',
      (await page.getByRole('img', { name: /^(Up|Down)$/ }).count()) === 1
    );
  },

  // The switch is a radio group, and another range draws other candles.
  async 'the-range-switches'({ page, expect }) {
    const group = page.getByRole('radiogroup', { name: 'Range' });
    await group.getByText('1h', { exact: true }).click();
    await page.waitForFunction(
      () => document.querySelectorAll('table tbody tr').length === 24
    );
    expect('an hour a candle, a day of them', true);
    expect(
      'the note follows',
      await page.getByText('Candles of 1h, with volume').isVisible()
    );
  },

  // The candles keep to their own pane, over the volume bars' one.
  async 'candles-sit-over-the-volume'({ page, expect }) {
    const ticks = await page
      .locator('.recharts-yAxis .recharts-cartesian-axis-tick-value')
      .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().y));
    const plot = await page
      .locator('.recharts-cartesian-grid')
      .first()
      .evaluate(node => {
        const box = node.getBoundingClientRect();
        return { top: box.y, height: box.height };
      });
    const lowest = Math.max(...ticks);
    expect(
      'the price axis stops above the volume pane',
      lowest < plot.top + plot.height * 0.85,
      { lowest, plot }
    );
  },

  // The same points as a line.
  async 'draws-a-line'({ page, url, expect }) {
    await page.goto(`${url}?type=line`);
    await chart(page).first().waitFor();
    const head = await page.locator('table thead').textContent();
    expect('the table holds the price alone', head.includes('Price'), head);
    expect('and no candle columns', !head.includes('High'), head);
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
      log?.(`price-history: ${name}`);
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
        await page.locator('table').first().waitFor();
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
