/**
 * The live data block, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:live-data`): the
 * first render is the same on every load, the clock moves the figures on,
 * the Live switch stops it, a tick by hand moves them while it's stopped, and
 * a reload keeps what the switch was left at.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global window */

export const SCENARIOS = ['ticks'];

export async function run({ playwright, url, log = console.log }) {
  const results = [];
  const record = (step, ok, detail = '') => {
    results.push({ scenario: 'ticks', step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [ticks] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  // The preview's clock ticks every 1.5 seconds.
  const tick = 1500;
  const figure = page =>
    page.locator('.stat').nth(2).locator('dd').first().innerText();
  const series = page => page.locator('.tags').innerText();
  try {
    const page = await browser.newPage();
    await page.goto(app);
    const first = await series(page);
    await page.goto(app);
    record(
      'the first render is the same on every load',
      (await series(page)) === first,
      first
    );

    await page.waitForTimeout(tick * 2.5);
    const ticked = Number(await figure(page));
    record('the clock moves the figures on', ticked >= 2, String(ticked));

    const live = page.getByRole('button', { name: /Live/ });
    await live.click();
    record(
      'the switch is up once paused',
      (await live.getAttribute('aria-pressed')) === 'false'
    );
    const paused = await figure(page);
    await page.waitForTimeout(tick * 2.5);
    record(
      'nothing moves while paused',
      (await figure(page)) === paused,
      paused
    );

    await page.getByRole('button', { name: 'Tick once' }).click();
    record(
      'a tick by hand moves the figures on while paused',
      Number(await figure(page)) === Number(paused) + 1,
      await figure(page)
    );
    await page.waitForTimeout(tick * 2.5);
    record(
      'and the clock stays stopped after it',
      Number(await figure(page)) === Number(paused) + 1
    );

    await page.reload();
    await page.waitForTimeout(tick * 2.5);
    record(
      'a reload stays paused',
      (await live.getAttribute('aria-pressed')) === 'false' &&
        Number(await figure(page)) === 0,
      await figure(page)
    );

    const kept = await page.evaluate(() => Object.keys(window.localStorage));
    record(
      "the choice is kept under the app's own path",
      kept.includes('live-switch:/'),
      kept.join(', ')
    );

    await live.click();
    await page.waitForTimeout(tick * 2.5);
    record('it moves again once restarted', Number(await figure(page)) > 0);
    await page.reload();
    record(
      'and a reload keeps it going',
      (await live.getAttribute('aria-pressed')) === 'true'
    );
    await page.close();
  } catch (error) {
    record('a step threw', false, String(error?.message ?? error));
  } finally {
    await browser.close();
  }
  return results;
}
