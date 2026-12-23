/**
 * The timing of the CV's last pieces: the toggle and the profile links come in
 * late and fast, and carry no timing of their own with reduced motion on.
 *
 * docs/scripts/part-browser-test.mjs (`browser-test cv`) runs it in Chromium
 * against a build of the project, and hands in Playwright and the build, so this
 * file imports nothing.
 */
/* global document */

/** The delay and duration written on each of the last pieces. */
const timings = page =>
  page.locator('.cv-toggle, .cv-social').evaluateAll(pieces =>
    pieces.map(({ style }) => ({
      delay: style.transitionDelay,
      duration: style.transitionDuration,
    }))
  );

const SCENARIOS = {
  async 'last-pieces-timing'({ browser, app, expect }) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      await page.goto(`${app}/`);
      await page.locator('.cv-social.is-revealed').waitFor();
      // The first render doesn't know the preference yet, so wait for the timing
      // to go. If it never does, the check below says so.
      if (reducedMotion === 'reduce')
        await page
          .waitForFunction(
            () =>
              [...document.querySelectorAll('.cv-toggle, .cv-social')].every(
                ({ style }) => style.transitionDelay !== '900ms'
              ),
            null,
            { timeout: 2000 }
          )
          .catch(() => {});
      const found = await timings(page);
      if (reducedMotion === 'reduce')
        expect(
          'no timing of their own with reduced motion on',
          found.length === 2 &&
            found.every(
              ({ delay, duration }) => delay !== '900ms' && duration !== '500ms'
            ),
          found
        );
      else
        expect(
          'their own timing with motion on',
          found.length === 2 &&
            found.every(
              ({ delay, duration }) => delay === '900ms' && duration === '500ms'
            ),
          found
        );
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
      log?.(`cv: ${name}`);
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
