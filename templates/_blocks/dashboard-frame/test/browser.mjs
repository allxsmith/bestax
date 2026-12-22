/**
 * The dashboard frame, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:dashboard-frame`):
 * the column's row links, the search going to a panel in a folded row and
 * switching the host, the host kept in the address, and the bell.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document */

export const SCENARIOS = ['desktop', 'phone'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  const open = async (size, path = '/') => {
    const context = await browser.newContext({
      viewport: size,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(`${app}${path}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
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
  const heading = page => page.getByRole('heading', { level: 1 }).innerText();
  const top = (page, id) =>
    page
      .locator(`#${id}`)
      .evaluate(element => element.getBoundingClientRect().top);

  const all = {
    async desktop() {
      const record = recorder('desktop');
      const page = await open({ width: 1280, height: 800 });
      const nav = page.getByRole('navigation', { name: 'Rows' });
      record(
        'the column links to every row',
        (await nav.locator('a[href^="#"]').count()) === 3
      );

      const search = async text => {
        await page.keyboard.press('Control+k');
        const field = page.getByRole('combobox');
        await field.fill(text);
        await page.getByRole('option').first().waitFor();
        await page.keyboard.press('Enter');
        await field.waitFor({ state: 'detached' });
      };
      record(
        'a folded row has no panels on the page',
        (await page.locator('#traffic').count()) === 0
      );
      await search('Traffic');
      await page.locator('#traffic').waitFor();
      const landed = await top(page, 'traffic');
      record(
        'the search opens the row a panel is in and goes to it',
        landed >= 0 && landed < 800,
        `top ${landed}`
      );

      await search('web-02');
      // The address changes a moment before the page draws the host.
      const switched = await page
        .getByRole('heading', { level: 1, name: 'Host web-02' })
        .waitFor()
        .then(
          () => true,
          () => false
        );
      record(
        'the search switches the host, which the address keeps',
        switched && page.url().includes('host=web-02'),
        page.url()
      );
      await page.reload();
      await page.getByRole('heading', { level: 1 }).waitFor();
      record(
        'the host is there after a reload',
        (await heading(page)) === 'Host web-02'
      );
      await page.goto(`${app}/?host=nothing`);
      await page.getByRole('heading', { level: 1 }).waitFor();
      record(
        'an address naming no host falls back to the first',
        (await heading(page)) === 'Host web-01'
      );

      await page.getByRole('button', { name: 'Notifications, 1 new' }).click();
      record(
        'the bell lists the alert that is firing',
        (await page.getByText('Firing for 14 min').count()) === 1
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open({ width: 390, height: 844 });
      record(
        'the page is no wider than the phone',
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        )
      );
      await page.setViewportSize({ width: 320, height: 700 });
      const fit = await page.locator('.app-shell-brand').evaluate(node => ({
        name: node.querySelector('strong').getBoundingClientRect().right,
        edge: node.getBoundingClientRect().right,
      }));
      record(
        "the app's name shows whole on the narrowest phone",
        fit.name <= fit.edge,
        JSON.stringify(fit)
      );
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
