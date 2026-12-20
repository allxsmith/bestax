/**
 * The call to action in a real browser, against a build of its preview (an
 * invented reading club), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:call-to-action`): with `art`, the picture takes the
 * icon's place, and the actions sit under the words, in a row from a tablet
 * up and stacked full width on a phone.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

/** The preview's call to action with art beside it, and an icon given too. */
const withArt = url => `${url}?with=art`;

/** Where an element sits on the page, by a selector. */
const box = (page, selector) => page.locator(selector).first().boundingBox();

const SCENARIOS = {
  // The art shows, and the icon tile the same call to action names doesn't:
  // the art takes its place.
  async 'art-takes-the-icons-place'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(withArt(url));
    await page.getByTestId('art').waitFor();
    expect('the art shows', await page.getByTestId('art').isVisible());
    const icons = await page.evaluate(
      () => document.querySelectorAll('.fa-envelope-open-text').length
    );
    expect('no icon tile beside it', icons === 0, icons);
    await page.close();
  },

  // From a tablet up the actions are a row under the words, starting where
  // the heading does. On a phone they stack, each as wide as the column,
  // under the picture and the words.
  async 'actions-sit-under-the-words'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(withArt(url));
    const heading = await box(page, 'h2');
    const join = await box(page, 'button:has-text("Join the club")');
    const how = await box(page, 'button:has-text("How it works")');
    expect('under the heading', join.y > heading.y + heading.height, {
      heading,
      join,
    });
    expect('starting where it does', Math.abs(join.x - heading.x) < 2, {
      heading,
      join,
    });
    expect('in a row', Math.abs(how.y - join.y) < 2 && how.x > join.x, {
      join,
      how,
    });
    await page.close();

    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await phone.goto(withArt(url));
    const art = await box(phone, '[data-testid="art"]');
    const title = await box(phone, 'h2');
    const first = await box(phone, 'button:has-text("Join the club")');
    const second = await box(phone, 'button:has-text("How it works")');
    expect('the picture above the words', art.y + art.height <= title.y, {
      art,
      title,
    });
    expect('stacked', second.y >= first.y + first.height, { first, second });
    expect(
      'full width',
      Math.abs(first.width - second.width) < 2 &&
        first.width >= title.width - 2,
      { first, second, title }
    );
    await phone.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`call-to-action: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await SCENARIOS[name]({ browser, url, expect });
      } catch (error) {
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
