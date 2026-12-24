/**
 * The business KPIs dashboard, in Chromium against a build of it
 * (`browser-test business-kpis`): the rows hold the panels the column counts,
 * the payments that fail are flagged, a store, a channel and a currency
 * change every figure, the totals add up, and a phone's page fits it.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document */

export const SCENARIOS = ['page', 'filters', 'model', 'phone'];

/** The words of the panels' titles that are broken across two lines. */
const brokenWords = page =>
  page.locator('.dashboard-panel h3').evaluateAll(titles =>
    titles.flatMap(title => {
      const text = title.firstChild;
      return [...text.data.matchAll(/\S+/g)]
        .filter(({ 0: word, index }) => {
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + word.length);
          return range.getClientRects().length > 1;
        })
        .map(([word]) => word);
    })
  );

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  const errors = [];
  const open = async (path = '/', size = { width: 1280, height: 900 }) => {
    const context = await browser.newContext({
      viewport: size,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${app}${path}`);
    await page
      .locator('#payments')
      .getByText('paid, across the shop')
      .waitFor();
    return page;
  };
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  /** A panel's figures, from its Data tab. */
  const figures = async (page, title) => {
    await page.getByRole('button', { name: `${title} menu` }).click();
    await page.getByRole('menuitem', { name: 'Inspect the data' }).click();
    const rows = page.getByRole('dialog', { name: title }).getByRole('row');
    const text = await rows.allInnerTexts();
    await page.keyboard.press('Escape');
    return text.slice(1);
  };

  const choose = async (page, variable, option) => {
    await page
      .getByRole('button', { name: new RegExp(`^${variable}:`) })
      .click();
    await page.getByRole('menuitem', { name: option }).click();
  };

  const all = {
    async page() {
      const record = recorder('page');
      const page = await open();
      const rows = await page.locator('section[id]').evaluateAll(sections =>
        sections.map(section => ({
          id: section.id,
          count: section.textContent.match(/(\d+) panels?/)?.[1],
          panels: section.querySelectorAll('.dashboard-panel').length,
        }))
      );
      record(
        'each row holds as many panels as it says',
        rows.length === 3 &&
          rows.every(row => Number(row.count) === row.panels),
        rows.map(row => `${row.id} ${row.count}/${row.panels}`).join(', ')
      );
      record(
        'the payments that fail are pending, on their tile and in the list',
        (await page
          .locator('#payments')
          .getByText('Pending', { exact: true })
          .count()) === 1 &&
          (await page
            .locator('#alerts')
            .getByText('Pending', { exact: true })
            .count()) === 1
      );
      await choose(page, 'Currency', 'CAD');
      await page.waitForURL(/currency=CAD/);
      await page
        .getByRole('button', { name: 'Navigation', exact: true })
        .click();
      await page.setViewportSize({ width: 1024, height: 800 });
      await page.waitForTimeout(500);
      const past = await page
        .locator('.dashboard-line.is-tiles .dashboard-panel')
        .evaluateAll(tiles =>
          tiles.flatMap(tile =>
            [...tile.querySelectorAll('p')]
              .filter(text => {
                const words = document.createRange();
                words.selectNodeContents(text);
                return (
                  words.getBoundingClientRect().right >
                  tile.getBoundingClientRect().right - 8
                );
              })
              .map(text => text.textContent)
          )
        );
      record(
        'every figure fits its tile beside an open column',
        past.length === 0,
        past.join(', ')
      );
      await page.goto(app);
      await page.locator('#orders-hour svg.recharts-surface').first().waitFor();
      record(
        'the email is marked on the chart',
        (await page
          .locator('#orders-hour')
          .getByText('Winter sale email')
          .count()) === 1
      );
      await page.context().close();
    },

    async filters() {
      const record = recorder('filters');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const revenue = async () => {
        const rows = await figures(page, 'Revenue by channel');
        return rows
          .map(row => Number(row.trim().split('\t')[1]))
          .reduce((sum, value) => sum + value, 0);
      };
      const all = await revenue();
      await choose(page, 'Currency', 'CAD');
      await page.waitForURL(/currency=CAD/);
      const canadian = await revenue();
      record(
        'a currency changes what the money is written in, at its rate',
        Math.abs(canadian / all - 1.35) < 0.01,
        `${all} and ${canadian}`
      );
      await page.goto(`${app}/?channel=App`);
      await page
        .locator('#payments')
        .getByText('paid, across the shop')
        .waitFor();
      record(
        'a channel shows alone',
        (await figures(page, 'Revenue by channel')).length === 1
      );
      await page.goto(`${app}/?store=Osaka`);
      await page
        .locator('#payments')
        .getByText('paid, across the shop')
        .waitFor();
      const osaka = await revenue();
      record(
        'a store has its own part of the revenue',
        osaka < all * 0.25,
        `${osaka} of ${all}`
      );
      await page.context().close();
    },

    async model() {
      const record = recorder('model');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const steps = (await figures(page, 'Where checkouts stop')).map(row =>
        row.trim().split('\t')
      );
      const [, reached, on] = steps[steps.length - 1];
      const orders = Number(
        (
          await page
            .locator('#orders')
            .locator('p')
            .getByText(/^[\d,]+$/)
            .innerText()
        ).replaceAll(',', '')
      );
      record(
        'the last step of the checkout ends in the orders there are',
        Math.abs((Number(reached) * Number(on)) / 100 - orders) <=
          Math.max(2, orders * 0.01),
        `${reached} at ${on}% and ${orders}`
      );
      const title = page.locator('#today').getByRole('heading', { level: 2 });
      await page.getByRole('button', { name: /^Last 24 hours/ }).click();
      const range = page.getByRole('dialog');
      const to = range.getByLabel('To', { exact: true });
      await to.click();
      await to.press('ControlOrMeta+a');
      await to.pressSequentially('00:00');
      const apply = range.getByRole('button', { name: 'Apply the range' });
      await apply.focus();
      await apply.press('Enter');
      await page.getByRole('button', { name: 'Resume live' }).click();
      await page.getByRole('button', { name: 'Live', exact: true }).waitFor();
      record(
        "a live range of the visitor's own is still today's",
        (await title.innerText()).startsWith('Today'),
        await title.innerText()
      );
      await page.goto(app);
      await page.getByRole('button', { name: 'Step back one range' }).click();
      await page
        .locator('#today')
        .getByRole('heading', { name: /^[A-Z][a-z]{2} \d+/ })
        .first()
        .waitFor();
      const left = (await figures(page, 'Left in stock')).map(row =>
        Number(row.trim().split('\t')[1])
      );
      const sold = await figures(page, 'Best sellers');
      record(
        'a day back the row is dated, and the emptiest shelf was fuller',
        left[0] > 64 &&
          sold.every(row => Number(row.trim().split('\t')[1]) > 0),
        left.join(', ')
      );
      await page.goto(
        `${app}/?store=Osaka&channel=${encodeURIComponent('Phone orders')}`
      );
      await page
        .locator('#payments')
        .getByText('paid, across the shop')
        .waitFor();
      record(
        'a slice too small to compare fires nothing',
        (await page
          .locator('#alerts')
          .getByText('Firing', { exact: true })
          .count()) === 0
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open('/', { width: 390, height: 844 });
      await page.locator('#orders-hour svg.recharts-surface').first().waitFor();
      for (const width of [390, 360, 320]) {
        await page.setViewportSize({ width, height: 844 });
        // The charts redraw for the new width.
        await page.waitForTimeout(300);
        const widths = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        record(
          `the page is no wider than a ${width} px phone`,
          widths[0] <= widths[1],
          widths.join(' in ')
        );
        const cut = await page
          .locator('.dashboard-panel progress')
          .evaluateAll(bars =>
            bars
              .map(bar => bar.previousElementSibling?.firstElementChild)
              .filter(label => label && label.scrollWidth > label.clientWidth)
              .map(label => label.textContent)
          );
        record("and no bar's label is cut there", cut.length === 0, cut.join());
        const broken = await brokenWords(page);
        record(
          "and no panel's title breaks inside a word there",
          broken.length === 0,
          broken.join(', ')
        );
      }
      record('no page threw an error', errors.length === 0, errors.join('; '));
      await page.context().close();
    },
  };

  try {
    for (const scenario of scenarios) {
      try {
        await all[scenario]();
      } catch (error) {
        recorder(scenario)(
          'ran to its end',
          false,
          String(error).slice(0, 400)
        );
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
