/**
 * The service health dashboard, in Chromium against a build of it
 * (`browser-test service-health`): the rows hold the panels the column
 * counts, the broken release fires and shows on its charts, the variables
 * narrow every panel, the totals add up, and a phone's page fits it.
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
    await page.locator('#availability').getByText('Over 30 days').waitFor();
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
      await page
        .locator('#calls')
        .getByRole('button', { name: /Dependencies/ })
        .click();
      const rows = await page.locator('section[id]').evaluateAll(sections =>
        sections.map(section => ({
          id: section.id,
          count: section.textContent.match(/(\d+) panels?/)?.[1],
          panels: section.querySelectorAll('.dashboard-panel').length,
        }))
      );
      record(
        'each row holds as many panels as it says',
        rows.length === 4 &&
          rows.every(row => Number(row.count) === row.panels),
        rows.map(row => `${row.id} ${row.count}/${row.panels}`).join(', ')
      );
      const first = page.locator('#every-service tbody tr').first();
      record(
        'the service the release broke comes first, and fires',
        (await first.innerText()).includes('checkout-api') &&
          (await first.getByRole('img', { name: 'Failing' }).count()) === 1 &&
          (await page.locator('#services').getByText('1 firing').count()) > 0,
        (await first.innerText()).replace(/\s+/g, ' ')
      );
      record(
        'the release is marked on the error chart',
        (await page
          .locator('#error-rate')
          .getByText('checkout-api 2.31')
          .count()) === 1
      );
      await page.context().close();
    },

    async filters() {
      const record = recorder('filters');
      const page = await open();
      record(
        'a time over a thousand has its comma',
        (await page.locator('#every-service').getByText('1,600 ms').count()) ===
          1
      );
      await choose(page, 'Service', 'search');
      await page.waitForURL(/service=search/);
      // By their state, since each trend has a table of its own.
      const services = page
        .locator('#every-service')
        .getByRole('img', { name: /^(Healthy|Watch|Failing)$/ });
      await services.nth(1).waitFor({ state: 'detached' });
      await page
        .locator('#calls')
        .getByRole('button', { name: /Dependencies/ })
        .click();
      const calls = await page.locator('#what-calls tbody tr').allInnerTexts();
      record(
        'a service shows the calls it makes and the ones made to it',
        calls.length === 2 && calls.every(call => call.includes('search')),
        calls.map(call => call.replace(/\s+/g, ' ')).join(' | ')
      );
      record(
        "the release isn't on another service's chart",
        (await page
          .locator('#error-rate')
          .getByText('checkout-api 2.31')
          .count()) === 0
      );
      await page.goto(`${app}/?env=staging`);
      await page.locator('#availability').getByText('Over 30 days').waitFor();
      record(
        'staging never had the release, so nothing fails there',
        (await page
          .locator('#every-service')
          .getByRole('img', { name: 'Failing' })
          .count()) === 0
      );
      for (const region of ['us-east', 'eu-west', 'ap-south']) {
        await page.goto(`${app}/?env=staging&region=${region}`);
        await page.locator('#availability').getByText('Over 30 days').waitFor();
        record(
          `every service is healthy in ${region}'s staging`,
          (await page
            .locator('#every-service')
            .getByRole('img', { name: 'Healthy' })
            .count()) === 7
        );
      }
      // A share over 100% is a missed goal, which turns the tile red.
      const spent = [];
      for (const env of ['production', 'staging'])
        for (const service of [
          'storefront',
          'checkout-api',
          'accounts',
          'search',
          'catalog',
          'payments',
          'images',
        ]) {
          await page.goto(`${app}/?env=${env}&service=${service}`);
          const note = await page
            .locator('#availability')
            .getByText('Over 30 days')
            .innerText();
          spent.push([service, Number(/with (\d+)%/.exec(note)?.[1])]);
        }
      record(
        'each service on its own meets the goal over 30 days',
        spent.every(([, share]) => share > 0 && share <= 100),
        spent.map(([name, share]) => `${name} ${share}%`).join(', ')
      );
      await page.goto(`${app}/?env=staging&region=ap-south&service=images`);
      await page.locator('#availability').getByText('Over 30 days').waitFor();
      const few = await figures(page, 'Failed requests by status');
      record(
        "a quiet service's failures aren't rounded to nothing",
        few.every(row => /0\.0*[1-9]/.test(row)),
        few[0]
      );
      await page.context().close();
    },

    async model() {
      const record = recorder('model');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const last = row => row.trim().split(/\s+/);
      const services = await figures(page, 'Every service, worst first');
      const rate = services.reduce((sum, row) => sum + Number(last(row)[1]), 0);
      const cells = (await figures(page, 'Latency, every request')).slice(-8);
      const bucketed = cells.reduce(
        (sum, row) => sum + Number(last(row).pop()),
        0
      );
      record(
        "the heat map's buckets add up to the services' requests",
        services.length === 7 && Math.abs(bucketed - rate) < rate * 0.01,
        `${bucketed} and ${Math.round(rate)}`
      );
      await page
        .locator('#calls')
        .getByRole('button', { name: /Dependencies/ })
        .click();
      const served = Object.fromEntries(
        services.map(row => [last(row)[0], Number(last(row)[1])])
      );
      const called = {};
      for (const row of await figures(page, 'What calls what')) {
        const [, to, calls] = last(row);
        called[to] = (called[to] ?? 0) + Number(calls);
      }
      record(
        'no service is called more than it serves',
        Object.keys(called).length > 0 &&
          Object.entries(called).every(([to, calls]) => calls <= served[to]),
        JSON.stringify(called)
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open('/', { width: 390, height: 844 });
      await page.locator('#error-rate svg.recharts-surface').first().waitFor();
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
        const broken = await brokenWords(page);
        const alerts = await page
          .locator('.dashboard-line.is-tiles .dashboard-panel.is-firing')
          .count();
        record(
          `and no panel's title breaks inside a word there, beside an alert`,
          broken.length === 0 && alerts > 0,
          `${broken.join(', ')} (${alerts} firing)`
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
