/**
 * Two quick taps on a button don't zoom the page. The browser decides that from
 * the button's `touch-action`, so this reads it off each one.
 *
 * docs/scripts/part-browser-test.mjs (`browser-test coming-soon`) runs it in
 * Chromium against a build of the project, and hands in Playwright and the
 * build, so this file imports nothing.
 */
/* global getComputedStyle */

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
