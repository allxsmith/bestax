/**
 * Tropico's pages in Chromium, Firefox and WebKit, against a build of its
 * project, by docs/scripts/part-browser-test.mjs (`browser-test tropico`). Each
 * browser restores a page's place in its own way, so each one is tried: a link
 * opens a page at its top, and Back, Forward and a reload return to where each
 * page was left, including two visits to the same page. The page viewer's own
 * way of opening the home page is tried too.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global window, document, requestAnimationFrame */

const SCENARIOS = {
  async 'back-returns-to-the-place'({ page, url, expect }) {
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
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  for (const type of ['chromium', 'firefox', 'webkit']) {
    const browser = await playwright[type].launch();
    try {
      for (const name of Object.keys(SCENARIOS)) {
        if (scenarios.length && !scenarios.includes(name)) continue;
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
        const page = await browser.newPage({
          viewport: { width: 1000, height: 500 },
        });
        try {
          await SCENARIOS[name]({ page, url, expect });
        } catch (error) {
          expect('runs', false, String(error));
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
