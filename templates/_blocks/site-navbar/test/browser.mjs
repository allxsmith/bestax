/**
 * The site navbar in a real browser, against a build of its preview (an
 * invented bookshop), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:site-navbar`): the current page is marked, and on a
 * phone the burger opens the menu and a link followed from it closes it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

const SCENARIOS = {
  // The page the address names is marked for screen readers; a link to a
  // section of a page never is.
  async 'marks-the-current-page'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(url);
    const current = page.locator('nav a[aria-current="page"]');
    expect(
      'one current page',
      (await current.count()) === 1,
      await current.count()
    );
    expect(
      'it is Shop',
      (await current.first().textContent())?.trim() === 'Shop'
    );
    await page.getByRole('link', { name: 'Events' }).first().click();
    await page
      .locator('nav a[aria-current="page"]', { hasText: 'Events' })
      .waitFor({ timeout: 3000 })
      .catch(() => {});
    expect(
      'Events after following it',
      (await current.first().textContent())?.trim() === 'Events'
    );
    await page.close();
  },

  // On a phone the burger opens the menu, and following a link closes it.
  async 'burger-opens-and-closes'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await page.goto(url);
    const burger = page.getByRole('button', { name: 'menu' });
    expect(
      'starts closed',
      (await burger.getAttribute('aria-expanded')) === 'false'
    );
    await burger.click();
    expect('opens', (await burger.getAttribute('aria-expanded')) === 'true');
    await page.getByRole('link', { name: 'About' }).click();
    expect(
      'closes after a link',
      (await burger.getAttribute('aria-expanded')) === 'false'
    );
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`site-navbar: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await SCENARIOS[name]({ browser, url, expect });
      } catch (error) {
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
