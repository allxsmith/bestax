/**
 * Two quick taps on a button don't zoom the page. The browser decides that from
 * the button's `touch-action`, so this reads it off each one.
 *
 * With reduced motion on, nothing in the entrance eases, as the page opens or
 * when it's resized.
 *
 * docs/scripts/part-browser-test.mjs (`browser-test coming-soon`) runs it in
 * Chromium against a build of the project, and hands in Playwright and the
 * build, so this file imports nothing.
 */
/* global document, getComputedStyle, window */

/** Longer than the 1ms the stylesheet leaves with reduced motion on. */
const EASES = 50;

/** Notes each transition that starts on one of Reveal's pieces, and its time. */
const watch = () => {
  window.eased = [];
  document.addEventListener('transitionrun', ({ target, propertyName }) => {
    if (!target.closest('.reveal')) return;
    const running = target
      .getAnimations()
      .find(({ transitionProperty }) => transitionProperty === propertyName);
    window.eased.push({
      piece: target.className,
      property: propertyName,
      duration: running?.effect.getTiming().duration ?? 0,
    });
  });
};

const SCENARIOS = {
  async 'double-tap-does-not-zoom'({ browser, app, expect }) {
    const page = await browser.newPage({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    await page.goto(`${app}/`);
    const notify = page.getByRole('button', { name: 'Notify me' });
    await notify.waitFor();
    const found = await page.locator('.button').evaluateAll(buttons =>
      buttons.map(button => ({
        name: button.getAttribute('aria-label') ?? button.textContent,
        touchAction: getComputedStyle(button).touchAction,
      }))
    );
    expect(
      'the page has its Notify me and social buttons',
      found.length > 1 && found.some(({ name }) => name === 'Notify me'),
      found
    );
    expect(
      'no button lets a double tap zoom the page',
      found.every(({ touchAction }) => touchAction === 'manipulation'),
      found
    );
    await page.close();
  },

  async 'reduced-motion-eases-nothing'({ browser, app, expect }) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({
        reducedMotion,
        viewport: { width: 1200, height: 800 },
      });
      await page.addInitScript(watch);
      // The transitions since the last look, once the page has had time to
      // start them.
      const eased = async () => {
        await page.waitForTimeout(400);
        const found = await page.evaluate(() => window.eased.splice(0));
        return found.filter(({ duration }) => duration > EASES);
      };
      await page.goto(`${app}/`);
      await page.locator('.reveal .soon-notify').waitFor();
      const opened = await eased();
      if (reducedMotion === 'no-preference') {
        expect('with motion on, the entrance eases', opened.length > 0, opened);
        await page.close();
        continue;
      }
      expect('nothing eases as the page opens', !opened.length, opened);
      await page.setViewportSize({ width: 390, height: 844 });
      const resized = await eased();
      expect('nothing eases on a resize', !resized.length, resized);
      await page.close();
    }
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
      log?.(`coming-soon: ${name}`);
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
