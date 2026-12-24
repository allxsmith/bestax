/**
 * The CV's entrance: the toggle slides down first, and the profile links come in
 * last and fast, with no timing of their own with reduced motion on.
 *
 * docs/scripts/part-browser-test.mjs (`browser-test cv`) runs it in Chromium
 * against a build of the project, and hands in Playwright and the build, so this
 * file imports nothing.
 */
/* global document, DOMMatrix, getComputedStyle, performance, requestAnimationFrame, window */

/**
 * Notes where each piece starts, and when it first shows after that, frame by
 * frame. Reveal's first render shows every piece before it hides them, and a
 * slow machine can paint that.
 */
const watch = () => {
  window.pieces = {};
  const look = () => {
    for (const name of ['cv-toggle', 'cv-name', 'cv-social']) {
      const piece = document.querySelector(`.${name}`);
      if (!piece) continue;
      const { opacity, transform } = getComputedStyle(piece);
      const seen = (window.pieces[name] ??= {});
      if (opacity === '0') seen.from = new DOMMatrix(transform).m42;
      else if ('from' in seen) seen.shown ??= performance.now();
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};

/** The delay and duration written on the profile links' row. */
const timings = page =>
  page.locator('.cv-social').evaluateAll(pieces =>
    pieces.map(({ style }) => ({
      delay: style.transitionDelay,
      duration: style.transitionDuration,
    }))
  );

const SCENARIOS = {
  async 'toggle-slides-down-first'({ browser, app, expect }) {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    await page.addInitScript(watch);
    await page.goto(`${app}/`);
    await page.waitForFunction(() => window.pieces['cv-social']?.shown);
    const pieces = await page.evaluate(() => window.pieces);
    const { 'cv-toggle': toggle, 'cv-name': name, 'cv-social': links } = pieces;
    expect('the toggle starts above its place', toggle.from < 0, pieces);
    expect('the profile links start below theirs', links.from > 0, pieces);
    expect(
      'the toggle shows no later than the name, and the links after both',
      toggle.shown <= name.shown && name.shown < links.shown,
      pieces
    );
    await page.close();
  },

  async 'last-piece-timing'({ browser, app, expect }) {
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
              document.querySelector('.cv-social').style.transitionDelay !==
              '900ms',
            null,
            { timeout: 2000 }
          )
          .catch(() => {});
      const found = await timings(page);
      if (reducedMotion === 'reduce')
        expect(
          "no timing of the links' own with reduced motion on",
          found.length === 1 &&
            found.every(
              ({ delay, duration }) => delay !== '900ms' && duration !== '500ms'
            ),
          found
        );
      else
        expect(
          "the links' own timing with motion on",
          found.length === 1 &&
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
