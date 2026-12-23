/**
 * Browser checks of the rental site's links: the menu's go to their sections,
 * and one whose page isn't there yet leaves the visitor where they are. Run
 * from the repo root:
 *
 *   pnpm --filter @allxsmith/bestax-docs browser-test rent [scenario]
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const SCENARIOS = {
  async 'the-menu-goes-to-sections'({ browser, app, expect }) {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      for (const [label, id] of [
        ['Apartments', 'browse'],
        ['Houses', 'browse'],
        ['Post a listing', 'landlords'],
      ]) {
        await page.goto(`${app}/`);
        const burger = page.locator('.navbar-burger');
        if (await burger.isVisible()) await burger.click();
        await page
          .locator('.navbar')
          .getByRole('link', { name: label })
          .click();
        // At the top of the window, or as near as the page's end lets it.
        const off = () =>
          page.evaluate(section => {
            const root = document.documentElement;
            const left = root.scrollHeight - root.clientHeight - window.scrollY;
            const { top } = document
              .getElementById(section)
              .getBoundingClientRect();
            return window.scrollY > 0 ? Math.min(Math.abs(top), left) : top;
          }, id);
        for (let i = 0; i < 40 && (await off()) > 2; i++)
          await page.waitForTimeout(50);
        expect(
          `${label} goes to its section, ${width}`,
          (await off()) <= 2,
          await off()
        );
        expect(
          `and leaves the menu closed, ${width}`,
          (await page.locator('.navbar-menu.is-active').count()) === 0
        );
      }
      await page.close();
    }
  },

  async 'a-link-with-no-page-yet-stays-put'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(`${app}/`);
    for (const text of [
      'Rental Rates in Detroit',
      'Rentals in Seattle',
      'About us',
      'Terms of use',
    ]) {
      const link = page.getByText(text, { exact: true });
      await link.scrollIntoViewIfNeeded();
      const before = await page.evaluate(() => window.scrollY);
      await link.click();
      await page.waitForTimeout(200);
      const after = await page.evaluate(() => window.scrollY);
      expect(`${text} stays put`, before > 0 && after === before, {
        before,
        after,
      });
    }
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const app = url.replace(/\/$/, '');
  const names = scenarios.length ? scenarios : Object.keys(SCENARIOS);
  const unknown = names.filter(name => !SCENARIOS[name]);
  if (unknown.length)
    throw new Error(
      `no scenario ${unknown.join(', ')}; there is ${Object.keys(SCENARIOS).join(', ')}`
    );
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of names) {
      log?.(`rent: ${name}`);
      const expect = (step, ok, detail) => {
        if (!ok) log?.(`  failed: ${step} (${JSON.stringify(detail)})`);
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      };
      try {
        await SCENARIOS[name]({ browser, app, expect });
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
