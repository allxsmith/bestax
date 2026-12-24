/**
 * The hotel's gallery on a phone: its heading keeps clear of the screen's edges.
 * The pictures run edge to edge, as the original's do.
 *
 * docs/scripts/part-browser-test.mjs (`browser-test hotel`) runs it in
 * Chromium against a build of the project, and hands in Playwright and the
 * build, so this file imports nothing.
 */
/* global document, NodeFilter, window */

const PHONES = [320, 390];

/** The least room, in pixels, between the words and either edge of the screen. */
const ROOM = 16;

/** Where the outermost words and buttons in `selector` start and end. */
const reach = (page, selector) =>
  page.evaluate(selector => {
    const rects = [];
    for (const part of document.querySelectorAll(selector)) {
      const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        rects.push(...range.getClientRects());
      }
      const buttons = part.matches('.button')
        ? [part]
        : part.querySelectorAll('.button');
      rects.push(...[...buttons].map(button => button.getBoundingClientRect()));
    }
    const shown = rects.filter(rect => rect.width > 0 && rect.height > 0);
    return {
      parts: shown.length,
      left: Math.min(...shown.map(rect => rect.left)),
      right: window.innerWidth - Math.max(...shown.map(rect => rect.right)),
    };
  }, selector);

const SCENARIOS = {
  async 'gallery-heading-clears-the-edges'({ browser, app, expect }) {
    for (const width of PHONES) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      await page.goto(`${app}/`);
      await page.locator('#hotel-gallery .title').first().waitFor();
      const found = await reach(page, '#hotel-gallery .title');
      expect(
        `the gallery's heading keeps its margin, ${width}`,
        found.parts > 0 && found.left >= ROOM && found.right >= ROOM,
        found
      );
      await page.close();
    }
  },

  async 'home-goes-back-to-the-top'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 400 },
      reducedMotion: 'reduce',
    });
    await page.goto(`${app}/`);
    await page.locator('#contact-us').waitFor();
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForFunction(() => window.scrollY > 0);
    await page
      .getByRole('link', { name: 'Home', exact: true })
      .evaluate(link => link.click());
    const at = () => page.evaluate(() => window.scrollY);
    for (let i = 0; i < 60 && (await at()) > 0; i++)
      await page.waitForTimeout(50);
    expect('Home goes to the top', (await at()) === 0, await at());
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
      log?.(`hotel: ${name}`);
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
