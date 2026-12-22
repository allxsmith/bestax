/**
 * The phone frame, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:device-frame`):
 *
 *   sizes   a screen fills its glass at every width, and its pieces keep
 *           their places in it
 *   picture each phone is one named image, and Tab goes past what's in it
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['sizes', 'picture'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    await page.locator('.device-frame').first().waitFor();

    if (scenarios.includes('sizes')) {
      const record = recorder('sizes');
      const phones = await page.evaluate(() =>
        [...document.querySelectorAll('.device-frame')].map(frame => {
          const box = part => part.getBoundingClientRect();
          const glass = box(frame.querySelector('.device-frame-glass'));
          const screen = box(frame.querySelector('.device-frame-screen'));
          const button = box(frame.querySelector('button'));
          return {
            width: box(frame).width,
            gapX: Math.abs(screen.width - glass.width),
            gapY: Math.abs(screen.height - glass.height),
            buttonAt: (button.top - glass.top) / glass.height,
          };
        })
      );
      record(
        'each phone is as wide as it was asked to be',
        phones.map(phone => Math.round(phone.width)).join() === '320,270,180',
        phones.map(phone => phone.width).join()
      );
      record(
        'the screen fills the glass',
        phones.every(phone => phone.gapX < 1 && phone.gapY < 1),
        JSON.stringify(phones)
      );
      const at = phones.map(phone => phone.buttonAt);
      record(
        'its button sits at the same place in each',
        Math.max(...at) - Math.min(...at) < 0.01,
        at.map(share => share.toFixed(3)).join()
      );
    }

    if (scenarios.includes('picture')) {
      const record = recorder('picture');
      record(
        'each phone is an image with a name',
        (await page.getByRole('img', { name: /^An app's list/ }).count()) === 3
      );
      record(
        'nothing in one is offered to assistive tech',
        (await page.getByRole('button', { name: 'Done for today' }).count()) ===
          0
      );
      await page.keyboard.press('Tab');
      record(
        'Tab goes past them',
        await page.evaluate(
          () => !document.activeElement.closest('.device-frame')
        )
      );
    }
  } finally {
    await browser.close();
  }
  return results;
}
