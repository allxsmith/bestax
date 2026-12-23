/**
 * The phone frame, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:device-frame`):
 *
 *   sizes   a screen fills its glass at every width, and its pieces keep
 *           their places in it
 *   rtl     right to left, a screen still lies on its glass
 *   picture each phone is one named image, and Tab goes past what's in it
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['sizes', 'rtl', 'picture'];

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

    if (scenarios.includes('rtl')) {
      const record = recorder('rtl');
      for (const dir of ['ltr', 'rtl']) {
        const off = await page.evaluate(to => {
          document.documentElement.dir = to;
          return [...document.querySelectorAll('.device-frame')].flatMap(
            frame => {
              const box = part =>
                frame.querySelector(part).getBoundingClientRect();
              const glass = box('.device-frame-glass');
              const screen = box('.device-frame-screen');
              return [screen.left - glass.left, screen.right - glass.right];
            }
          );
        }, dir);
        record(
          `the screen lies on its glass, ${dir}`,
          off.length === 6 && off.every(by => Math.abs(by) < 1),
          off.map(by => by.toFixed(1)).join()
        );
      }
      await page.evaluate(() =>
        document.documentElement.removeAttribute('dir')
      );
    }

    if (scenarios.includes('picture')) {
      const record = recorder('picture');
      record(
        'each phone is an image with a name',
        (await page.getByRole('img', { name: /^An app's list/ }).count()) === 3
      );
      // Chromium's own tree, since a role query still finds what is inert.
      const session = await page.context().newCDPSession(page);
      const { nodes } = await session.send('Accessibility.getFullAXTree');
      const offered = nodes.filter(node => !node.ignored);
      const named = name => offered.filter(node => node.name?.value === name);
      record(
        'nothing in one is offered to assistive tech',
        offered.some(node => /^An app's list/.test(node.name?.value)) &&
          named('Done for today').length === 0,
        `${named('Done for today').length} found`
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
