/**
 * Tropico's pages in Chromium, Firefox and WebKit, against a build of its
 * project, by docs/scripts/part-browser-test.mjs (`browser-test tropico`):
 *
 * - A link opens a page at its top, and Back, Forward and a reload return to
 *   where each page was left, including two visits to the same page. Each
 *   browser restores a page's place in its own way, so each one is tried. The
 *   page viewer's own way of opening the home page is tried too.
 * - On a phone, the opening's heading, text and buttons keep clear of the
 *   screen's edges.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global window, document, requestAnimationFrame, NodeFilter */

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
  async 'back-returns-to-the-place'({ open, url, expect }) {
    const page = await open({ viewport: { width: 1000, height: 500 } });
    /** Where the window is, once it has kept still for a few frames. */
    const place = () =>
      page.evaluate(async () => {
        const frame = () => new Promise(done => requestAnimationFrame(done));
        let last = window.scrollY;
        for (let still = 0; still < 8;) {
          await frame();
          still = window.scrollY === last ? still + 1 : 0;
          last = window.scrollY;
        }
        return Math.round(last);
      });
    const check = async (step, wanted, hash) => {
      const at = await place();
      const on = new URL(page.url()).hash;
      expect(step, Math.abs(at - wanted) <= 2 && on === hash, { at, on });
    };
    const leaveAt = async y => {
      await page.evaluate(top => window.scrollTo(0, top), y);
      await place();
    };
    // Pressed where it is, since a mouse would scroll to it first.
    const follow = hash =>
      page.evaluate(
        to => document.querySelector(`a[href="${to}"]`).click(),
        hash
      );

    await page.goto(url);
    await page.locator('main').waitFor();
    await leaveAt(600);
    await follow('#/fruits');
    await check('a link opens a page at its top', 0, '#/fruits');
    await leaveAt(250);
    await follow('#/services');
    await check('and so does the next', 0, '#/services');
    await leaveAt(150);
    await follow('#/fruits');
    await check('and a page seen before', 0, '#/fruits');
    await leaveAt(90);
    await follow('#/fruits');
    await check('a link to the page on show stays put', 90, '#/fruits');

    await page.goBack();
    await check('Back returns to the place', 150, '#/services');
    await page.goBack();
    await check('and to the first visit to a page', 250, '#/fruits');
    await page.goBack();
    await check('and to the page the tab opened at', 600, '');
    await page.goForward();
    await check('Forward returns to the place', 250, '#/fruits');
    await page.reload();
    await page.locator('main').waitFor();
    await check('a reload stays at the place', 250, '#/fruits');
    await page.goBack();
    await check('and Back still works after it', 600, '');

    // The page viewer opens the home page by changing the address itself.
    // By keyboard, since Playwright's WebKit misplaces the mouse after a reload.
    await follow('#/fruits');
    await place();
    await leaveAt(250);
    await page
      .getByRole('button', { name: 'Pages and demo tools' })
      .press('Enter');
    await page
      .getByRole('navigation', { name: 'Pages' })
      .getByRole('link', { name: /Home/ })
      .press('Enter');
    await page
      .getByRole('button', { name: 'Close', exact: true })
      .press('Enter');
    await check('the page viewer opens the home page at its top', 0, '');
    expect(
      'and shows it',
      await page.getByLabel('Welcome', { exact: true }).isVisible()
    );
    await page.goBack();
    await check('and Back returns from there', 250, '#/fruits');
  },

  async 'opening-clears-the-edges'({ open, url, expect }) {
    const words =
      '.tropico-opening .carousel-item:first-child .column:first-child';
    for (const width of PHONES) {
      const page = await open({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      await page.goto(url);
      await page.locator(words).first().waitFor();
      const found = await reach(page, words);
      expect(
        `the opening keeps its margin, ${width}`,
        found.parts > 0 && found.left >= ROOM && found.right >= ROOM,
        found
      );
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const names = scenarios.length ? scenarios : Object.keys(SCENARIOS);
  const unknown = names.filter(name => !SCENARIOS[name]);
  if (unknown.length) {
    throw new Error(
      `no scenario ${unknown.join(', ')}; there is ${Object.keys(SCENARIOS).join(', ')}`
    );
  }
  const results = [];
  for (const type of ['chromium', 'firefox', 'webkit']) {
    const browser = await playwright[type].launch();
    try {
      for (const name of names) {
        log?.(`tropico: ${name} in ${type}`);
        const expect = (step, ok, detail) => {
          if (!ok) log?.(`  failed: ${step} (${JSON.stringify(detail)})`);
          results.push({
            scenario: name,
            step: `${step} in ${type}`,
            ok: Boolean(ok),
            detail: ok ? undefined : JSON.stringify(detail),
          });
        };
        const pages = [];
        /** A new page with `options`, closed once the scenario is over. */
        const open = async options => {
          const page = await browser.newPage(options);
          pages.push(page);
          return page;
        };
        try {
          await SCENARIOS[name]({ open, url, expect });
        } catch (error) {
          expect('runs', false, String(error));
        } finally {
          for (const page of pages) await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
