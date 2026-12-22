/**
 * The data table panel, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:data-table-panel`):
 * a view's tab narrows the rows, selecting rows shows the bar of actions and
 * its count, a search that matches nothing shows the panel's own message,
 * and the range under the table follows the rows to a page. On a phone the
 * page numbers keep to one row, from the first page to the last.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['panel'];

export async function run({ playwright, url, log = console.log }) {
  const results = [];
  const record = (step, ok, detail = '') => {
    results.push({ scenario: 'panel', step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [panel] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(app);
    const range = () =>
      page.getByText(/^Showing \d+ to \d+ of [\d,]+ orders$/).innerText();
    record(
      'the range names the rows shown',
      (await range()) === 'Showing 1 to 8 of 1,040 orders',
      await range()
    );

    await page.getByRole('link', { name: /^Refunded/ }).click();
    const statuses = await page
      .locator('tbody tr td:nth-child(4)')
      .allInnerTexts();
    record(
      "a view's tab narrows the rows to it",
      statuses.length > 0 && statuses.every(text => text.trim() === 'Refunded'),
      statuses.join(', ')
    );
    record(
      'the tab of the view shown is the current one',
      (await page
        .getByRole('link', { name: /^Refunded/ })
        .getAttribute('aria-current')) === 'true'
    );
    await page.getByRole('link', { name: /^All/ }).click();

    await page.evaluate(() => {
      const boxes = document.querySelectorAll('tbody input[type=checkbox]');
      boxes[0].click();
      boxes[2].click();
    });
    const bar = page.getByText('2 selected');
    record(
      'selecting rows shows the bar with its count',
      await bar.isVisible()
    );
    await page.getByRole('button', { name: 'Clear the selection' }).click();
    record('clearing the selection takes the bar away', await bar.isHidden());

    await page.evaluate(() => {
      const boxes = document.querySelectorAll('tbody input[type=checkbox]');
      boxes[0].click();
      boxes[2].click();
    });
    await bar.waitFor();
    await page.getByRole('link', { name: /^Refunded/ }).click();
    record(
      'a new view clears the selection, so no bulk action reaches hidden rows',
      await page
        .getByText(/^\d+ selected$/)
        .waitFor({ state: 'hidden', timeout: 3000 })
        .then(
          () => true,
          () => false
        )
    );
    await page.getByRole('link', { name: /^All/ }).click();

    await page.getByRole('searchbox', { name: 'Search orders' }).fill('zzz');
    await page.getByText('No orders match').waitFor();
    record('a search that matches nothing shows the panel’s message', true);
    await page.getByRole('searchbox', { name: 'Search orders' }).fill('');

    await page
      .getByRole('combobox', { name: 'Rows to a page' })
      .selectOption('16');
    record(
      'the range follows the rows to a page',
      (await range()) === 'Showing 1 to 16 of 1,040 orders',
      await range()
    );
    await page.close();

    // On a phone the pager shows fewer numbers round the current page, so
    // they keep to one row rather than leave the last one alone under them:
    // on the first page, on one in the middle, which has a gap each side, and
    // near the end, where the numbers are at their widest.
    for (const width of [320, 360, 375]) {
      const phone = await browser.newPage({
        viewport: { width, height: 800 },
      });
      await phone.goto(app);
      const pager = phone.getByRole('navigation', { name: /pages$/ });
      // The pager names only the pages round the current one, and the last.
      const press = async (name, times = 1) => {
        for (let k = 0; k < times; k += 1)
          await pager.getByRole('button', { name }).click();
      };
      const pages = {
        1: async () => {},
        10: () => press(/^Next/, 9),
        128: async () => {
          await press(/ 130$/);
          await press(/^Prev/, 2);
        },
      };
      for (const [number, goTo] of Object.entries(pages)) {
        await goTo();
        const current = await pager.locator('[aria-current=page]').innerText();
        const tops = await pager.evaluate(nav =>
          [...nav.querySelectorAll('.pagination-list > li')].map(item =>
            Math.round(item.getBoundingClientRect().top)
          )
        );
        record(
          `at ${width}, the page numbers are one row on page ${number}`,
          current === number && tops.length > 1 && new Set(tops).size === 1,
          JSON.stringify({ current, tops })
        );
      }
      await phone.close();
    }
  } catch (error) {
    record('a step threw', false, String(error?.message ?? error));
  } finally {
    await browser.close();
  }
  return results;
}
