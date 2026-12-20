/**
 * The app shell's behavior, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:app-shell`): the
 * current nav item follows the address, the burger folds the column to its
 * rail, Ctrl+K opens the palette and its pick navigates, and on a phone the
 * burger opens the drawer. At /fill, an app's own column content, a page that
 * fills the frame, an aside beside it, and a fold the page holds.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['desktop', 'phone', 'fill'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const record = (scenario, step, ok, detail = '') => {
    results.push({ scenario, step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  // Each scenario keeps its own failures, so one that throws still lets the
  // next run.
  const guarded = async (scenario, steps) => {
    try {
      await steps();
    } catch (error) {
      record(scenario, 'a step threw', false, String(error?.message ?? error));
    }
  };
  try {
    if (scenarios.includes('desktop'))
      await guarded('desktop', async () => {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 800 },
        });
        await page.goto(`${app}/orders?status=open`);
        const open = page.getByRole('link', { name: /^Open/ });
        const all = page.getByRole('link', { name: /^All orders/ });
        record(
          'desktop',
          'the view in the address is the current item, and its list is not',
          (await open.getAttribute('aria-current')) === 'page' &&
            (await all.getAttribute('aria-current')) === null
        );

        await page.goto(`${app}/orders?page=2&status=open`);
        record(
          'desktop',
          'the view stays current with more in the query',
          (await open.getAttribute('aria-current')) === 'page'
        );

        // The nav lists All orders before New order, under it.
        const created = page.getByRole('link', { name: /^New order/ });
        await page.goto(`${app}/orders/new`);
        record(
          'desktop',
          'a page under a list is current over the list listed before it',
          (await created.getAttribute('aria-current')) === 'page' &&
            (await all.getAttribute('aria-current')) === null
        );
        await page.goto(`${app}/orders/1041`);
        record(
          'desktop',
          "the list is current on a page under it the nav doesn't list",
          (await all.getAttribute('aria-current')) === 'page'
        );

        const burger = page.locator('.navbar-burger').first();
        await burger.click();
        const labelHidden = await page
          .getByText('Orders', { exact: true })
          .first()
          .isHidden();
        record(
          'desktop',
          'the burger folds the column to its rail',
          labelHidden
        );
        await burger.click();

        await page.locator('body').click({ position: { x: 900, y: 600 } });
        await page.keyboard.press('Control+k');
        const dialog = page.getByRole('dialog');
        await dialog.waitFor();
        await page.keyboard.type('General');
        await page.keyboard.press('Enter');
        await page.waitForURL(u => u.pathname === '/settings');
        record(
          'desktop',
          'Ctrl+K opens the palette, and its pick navigates',
          true
        );

        await page.close();
      });
    if (scenarios.includes('phone'))
      await guarded('phone', async () => {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        await page.goto(`${app}/`);
        const link = page.getByRole('link', { name: /^General/ });
        const before = await link.isVisible();
        await page.locator('.navbar-burger').first().click();
        await link.waitFor({ state: 'visible' });
        record('phone', 'the burger opens the nav as a drawer', !before);
        await page.keyboard.press('Escape');
        await link.waitFor({ state: 'hidden' });
        record('phone', 'Escape closes the drawer', true);
        await page.close();

        // A long title in the header ends where the header does, and the
        // page doesn't pan sideways.
        const fill = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        await fill.goto(`${app}/fill`);
        await fill.locator('header').first().waitFor();
        const widths = await fill.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        record(
          'phone',
          "a long title in the header doesn't widen the page",
          widths[0] <= widths[1],
          `scroll ${widths[0]}, client ${widths[1]}`
        );
        await fill.close();
      });
    if (scenarios.includes('fill'))
      await guarded('fill', async () => {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 800 },
        });
        await page.goto(`${app}/fill`);
        const nav = page.getByRole('navigation', { name: 'Chats' });
        await nav.waitFor();
        record(
          'fill',
          "the column holds the app's own content, under its own name",
          (await nav.getByText("A column of the app's own").isVisible()) &&
            (await page.getByRole('link', { name: /^Dashboard/ }).count()) === 0
        );

        const main = page.locator('main');
        const sections = await main.locator('.section').count();
        const header = await page.locator('header').first().boundingBox();
        const box = await main.boundingBox();
        const scroll = await page.evaluate(
          () => document.documentElement.scrollHeight
        );
        record(
          'fill',
          'the page fills the frame under the header, and the document does not scroll',
          sections === 0 &&
            Math.abs(box.height - (800 - header.height)) <= 1 &&
            scroll <= 800,
          `sections ${sections}, main ${box.height}, header ${header.height}, scroll ${scroll}`
        );

        const aside = page.getByRole('complementary', { name: 'Side panel' });
        const asideBox = await aside.boundingBox();
        record(
          'fill',
          'the aside sits beside the page',
          asideBox !== null && asideBox.x >= box.x + box.width - 1,
          asideBox
            ? `aside at ${asideBox.x}, page ends ${box.x + box.width}`
            : 'no aside'
        );

        await page.getByRole('button', { name: 'Fold the column' }).click();
        await page.locator('nav.is-rail').waitFor();
        record(
          'fill',
          "the page's own state folds the column to its rail",
          await nav.getByText("A column of the app's own").isHidden()
        );

        await page.locator('.navbar-burger').first().click();
        await page.getByRole('button', { name: 'Fold the column' }).waitFor();
        record(
          'fill',
          'the burger asks the page, which holds the fold, to open it again',
          (await page.locator('nav.is-rail').count()) === 0
        );

        await page.getByRole('button', { name: 'Close the aside' }).click();
        record(
          'fill',
          'the page takes the aside away',
          (await aside.count()) === 0
        );
        await page.close();
      });
  } finally {
    await browser.close();
  }
  return results;
}
