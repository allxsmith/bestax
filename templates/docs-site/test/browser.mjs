/**
 * Ferrylight's docs in a real browser, against a build of its project, by
 * docs/scripts/part-browser-test.mjs (`browser-test docs-site`): no page pans
 * sideways on a phone; a link to a part of the page goes to it, and Back
 * still returns to where the first page was left; the search finds code,
 * releases and the help page; a language picked on the home page is the one
 * its guide opens on; and the sidebar is a drawer on a phone.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PAGES = [
  '/',
  '/guides/quick-start',
  '/guides/install',
  '/guides/retries',
  '/guides/configuration',
  '/api/overview',
  '/api/queue-enqueue',
  '/api/job-options',
  '/cli',
  '/examples',
  '/releases',
  '/help',
  '/nowhere',
];

/** A page of the docs at this width, laid out. */
async function open(browser, url, path, width = 1280, height = 900) {
  const page = await browser.newPage({
    viewport: { width, height },
    reducedMotion: 'reduce',
  });
  await page.goto(new URL(path, url).href);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** How far a heading is from the top of the window, once scrolling stops. */
async function topOf(page, id) {
  await page.waitForTimeout(300);
  return page.evaluate(
    name => Math.round(document.getElementById(name).getBoundingClientRect().y),
    id
  );
}

const SCENARIOS = {
  async 'no-page-pans-on-a-phone'({ browser, url, expect }) {
    for (const width of [390, 360, 320]) {
      for (const path of PAGES) {
        const page = await open(browser, url, path, width);
        const past = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        const menu = await page.locator('header .navbar-burger').boundingBox();
        expect(
          `${path} fits at ${width}px, its menu on the screen`,
          past <= 0 && menu.x + menu.width <= width,
          { past, menu }
        );
        await page.close();
      }
    }
  },

  // The router keeps the first page's place under the name it gives a plain
  // heading link, so a jump to a heading could lose it.
  async 'a-link-to-a-part-goes-to-it'({ browser, url, expect }) {
    const page = await open(browser, url, '/', 1280, 600);
    const card = page.locator('main h3').getByRole('link', { name: 'Retries' });
    await card.scrollIntoViewIfNeeded();
    const left = await page.evaluate(() => window.scrollY);
    await card.click();
    await page.waitForURL('**/guides/retries');
    const contents = page.locator('.on-this-page nav').getByRole('link');
    // The address changes before the guide has rendered.
    await contents.nth(1).waitFor();
    const ids = await contents.evaluateAll(links =>
      links.map(link => link.getAttribute('href').slice(1))
    );
    for (const at of [1, 0, 1]) {
      await contents.nth(at).click();
      const y = await topOf(page, ids[at]);
      // Where the browser puts it itself, near the foot of a page included.
      const should = await page.evaluate(id => {
        const heading = document.getElementById(id);
        heading.scrollIntoView();
        return Math.round(heading.getBoundingClientRect().y);
      }, ids[at]);
      expect(`the page is at ${ids[at]}`, Math.abs(y - should) < 3, {
        y,
        should,
        left,
      });
    }
    await page.goBack();
    await page.goBack();
    await page.goBack();
    await page.goBack();
    await page.getByRole('heading', { name: 'Pick your language' }).waitFor();
    await page.waitForTimeout(300);
    const back = await page.evaluate(() => window.scrollY);
    expect(
      'and Back returns to where the first page was left',
      Math.abs(back - left) < 5,
      { back, left }
    );
    await page.close();
  },

  async 'the-search-reads-every-page'({ browser, url, expect }) {
    const page = await open(browser, url, '/guides/retries');
    await page.keyboard.press('ControlOrMeta+k');
    const dialog = page.getByRole('dialog', { name: 'Search docs' });
    const field = dialog.getByRole('combobox');
    for (const [query, title] of [
      ['testQueue', null],
      ['defineConfig', null],
      ['release notes', 'Release notes'],
      ['v2.x', 'v2.x'],
      ['uptime', 'Service status'],
      ['get help', 'Get help'],
    ]) {
      await field.fill(query);
      const results = dialog.getByRole('option');
      await page.waitForTimeout(150);
      const found = await results.allTextContents();
      expect(
        `"${query}" is found`,
        found.length > 0 && (!title || found.some(one => one.includes(title))),
        found
      );
    }
    for (const [question, title] of [
      ['how do I retry a failed job', 'job.retry()'],
      ['what is a dead letter queue?', 'Dead-letter queue'],
      ['what is a worker', 'worker'],
    ]) {
      await field.fill(question);
      await page.waitForTimeout(150);
      const found = await dialog.getByRole('option').allTextContents();
      expect(
        `the question "${question}" finds its page first`,
        Boolean(found[0]?.includes(title)),
        found
      );
    }
    await field.fill('uptime');
    await field.press('Enter');
    await page.waitForURL('**/help#status');
    await dialog.waitFor({ state: 'hidden' });
    expect('and choosing one goes there', (await topOf(page, 'status')) >= 0);
    await page.close();
  },

  async 'a-language-picked-at-home-opens-its-guide'({ browser, url, expect }) {
    for (const language of ['Go', 'Python', 'Node']) {
      const page = await open(browser, url, '/');
      await page.getByRole('link', { name: `${language} guide` }).click();
      await page.waitForURL('**/guides/install');
      expect(
        `${language} is the tab showing`,
        (await page
          .getByRole('tab', { name: language, exact: true })
          .first()
          .getAttribute('aria-selected')) === 'true'
      );
      await page.close();
    }
  },

  async 'the-sidebar-is-a-drawer-on-a-phone'({ browser, url, expect }) {
    const page = await open(browser, url, '/guides/retries', 390);
    const button = page.getByRole('button', {
      name: 'Concepts / Reliability',
      includeHidden: true,
    });
    const expanded = () => button.getAttribute('aria-expanded');
    expect('its button says it is shut', (await expanded()) === 'false');
    await button.click();
    const drawer = page.getByRole('navigation', { name: 'Docs' });
    await drawer.waitFor();
    expect('and then that it is open', (await expanded()) === 'true');
    await drawer.getByRole('link', { name: 'Queues' }).click();
    await page.getByRole('heading', { level: 1, name: 'Queues' }).waitFor();
    await drawer.waitFor({ state: 'hidden' });
    expect('a link in it goes there and closes it', true);
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`docs-site: ${name}`);
      const expect = (step, ok, detail) => {
        if (!ok)
          log?.(
            `  failed: ${step}${detail ? ` (${JSON.stringify(detail)})` : ''}`
          );
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      };
      try {
        await SCENARIOS[name]({ browser, url, expect });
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
