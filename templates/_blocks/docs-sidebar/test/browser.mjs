/**
 * The docs sidebar in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:docs-sidebar`).
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PHONES = [320, 360, 390, 414];

const folder = page => page.getByRole('button', { name: 'Forecasts' });
const link = (page, name) =>
  page.locator('.docs-sidebar').getByRole('link', { name });
/** Waits for the page to be on show, which a click only starts. */
const at = (page, name) => page.locator('h1', { hasText: name }).waitFor();
const next = page => page.locator('.content a').last();

const SCENARIOS = {
  async 'the-page-on-show-is-marked-and-filled-in-primary'({ page, expect }) {
    const current = page.locator('.docs-sidebar [aria-current="page"]');
    expect('one page is current', (await current.count()) === 1);
    const look = await current.evaluate(el => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--bulma-primary)';
      document.body.append(probe);
      const primary = getComputedStyle(probe).color;
      probe.remove();
      return {
        text: el.textContent,
        fill: getComputedStyle(el).backgroundColor,
        primary,
      };
    });
    expect('it is the page', look.text === 'Tide tables', look);
    expect('it takes primary', look.fill === look.primary, look);
    await link(page, 'Install').click();
    await at(page, 'Install');
    expect(
      'it follows the address',
      (await current.textContent()) === 'Install'
    );
    expect(
      'and the heading does too',
      (await page.locator('h1').textContent()) === 'Install'
    );
  },

  async 'a-folder-opens-for-its-page-and-stays-as-it-is-left'({
    page,
    expect,
  }) {
    const open = () => folder(page).getAttribute('aria-expanded');
    expect('open on one of its pages', (await open()) === 'true');
    await folder(page).click();
    expect('a press closes it', (await open()) === 'false');
    expect('and its pages go', (await link(page, 'Storm surge').count()) === 0);
    await folder(page).press('Enter');
    expect('Enter opens it', (await open()) === 'true');
    await link(page, 'Install').click();
    await at(page, 'Install');
    expect('it stays open on another page', (await open()) === 'true');
    await folder(page).click();
    // To its first page by the links on the page, not by the sidebar.
    await next(page).click();
    await at(page, 'Stations');
    await next(page).click();
    await at(page, 'Tide tables');
    expect('arriving at its page opens it', (await open()) === 'true');
    await folder(page).click();
    await next(page).click();
    await at(page, 'Storm surge');
    expect('and so does the next of its pages', (await open()) === 'true');
  },

  async 'the-order-gives-the-pages-around'({ page, expect }) {
    const words = await page.locator('.content').textContent();
    expect(
      'a folder’s pages are in the order',
      words.includes('Stations') && words.includes('Storm surge'),
      words
    );
    await link(page, 'API').click();
    await at(page, 'API');
    expect(
      'the last page has nothing after it',
      (await page.locator('.content').textContent()).includes('it comes last')
    );
  },

  async 'no-sideways-scroll-on-a-phone'({ page, expect }) {
    for (const width of PHONES) {
      await page.setViewportSize({ width, height: 800 });
      const at = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(`no sideways scroll at ${width}`, at.scroll <= at.client, at);
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`docs-sidebar: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      try {
        await page.goto(url);
        await SCENARIOS[name]({ page, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
