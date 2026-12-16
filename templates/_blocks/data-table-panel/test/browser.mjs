/**
 * The data table panel, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:data-table-panel`):
 * a view's tab narrows the rows, selecting rows shows the bar of actions and
 * its count, a search that matches nothing shows the panel's own message,
 * and the range under the table follows the rows to a page.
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
      page.getByText(/^Showing \d+ to \d+ of \d+ orders$/).innerText();
    record(
      'the range names the rows shown',
      (await range()) === 'Showing 1 to 8 of 42 orders',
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
      (await range()) === 'Showing 1 to 16 of 42 orders',
      await range()
    );
    await page.close();
  } catch (error) {
    record('a step threw', false, String(error?.message ?? error));
  } finally {
    await browser.close();
  }
  return results;
}
