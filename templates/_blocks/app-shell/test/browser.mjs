/**
 * The app shell's behavior, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:app-shell`): the
 * current nav item follows the address, the burger folds the column to its
 * rail, Ctrl+K opens the palette and its pick navigates, and on a phone the
 * burger opens the drawer.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

export const SCENARIOS = ['desktop', 'phone'];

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
      });
  } finally {
    await browser.close();
  }
  return results;
}
