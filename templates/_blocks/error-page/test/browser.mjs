/**
 * The error page, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:error-page`):
 *
 *   page     it fills the window under its bar, its words are a main
 *            landmark with the heading the page asked for, and the tag
 *            says what happened
 *   desktop  the scene's panel sits beside the words and is as tall as
 *            they are, at least 480px, and `reversed` puts it on the right
 *   phone    the panel is a short band over the words, each way out takes
 *            the full width, and the page doesn't pan
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['page', 'desktop', 'phone'];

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
  const open = async width => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  const box = locator => locator.first().boundingBox();

  try {
    if (scenarios.includes('page')) {
      const record = recorder('page');
      const page = await open(1280);
      const first = page.locator('.error-page').first();
      const size = await box(first);
      record(
        'the page is at least as tall as the window',
        size.height >= 900,
        `${size.height}`
      );
      const main = first.getByRole('main');
      record(
        "its words are the page's one main landmark",
        (await main.count()) === 1 &&
          (await page.getByRole('main').count()) === 1
      );
      record(
        'the heading is the h1 the page asked for',
        (await main.getByRole('heading', { level: 1 }).textContent()) ===
          'This page drifted out of range'
      );
      record(
        'the tag says what happened',
        await main.getByText('Error 404', { exact: true }).isVisible()
      );
      const bar = await box(page.getByRole('navigation', { name: 'Site' }));
      const words = await box(main);
      record(
        'the bar sits over the words',
        bar.y + bar.height <= words.y + 1,
        `${bar.y + bar.height} / ${words.y}`
      );
      record(
        'a second page takes an h2',
        (await page.getByRole('heading', { level: 2 }).textContent()) ===
          'You’re offline'
      );
      await page.close();
    }

    if (scenarios.includes('desktop')) {
      const record = recorder('desktop');
      const page = await open(1280);
      const art = await box(page.locator('.error-page-art'));
      const title = await box(page.getByRole('heading', { level: 1 }));
      record(
        'the scene is beside the words, on the left',
        art.x + art.width <= title.x,
        `${art.x + art.width} / ${title.x}`
      );
      record(
        'the panel is at least 480px tall',
        art.height >= 480,
        `${art.height}`
      );
      const fill = await box(page.locator('[data-art]'));
      record(
        'the scene fills its panel',
        Math.abs(fill.width - art.width) < 1 &&
          Math.abs(fill.height - art.height) < 1,
        `${fill.width}x${fill.height} in ${art.width}x${art.height}`
      );
      const column = await box(
        page.locator('.error-page').first().locator('.column').nth(1)
      );
      record(
        'the panel is as tall as the words beside it',
        art.height >= column.height - 30,
        `${art.height} / ${column.height}`
      );
      const second = await box(page.locator('.error-page-art').nth(1));
      const offline = await box(page.getByRole('heading', { level: 2 }));
      record(
        '`reversed` puts the scene on the right',
        second.x > offline.x + 300,
        `${second.x} / ${offline.x}`
      );
      await page.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const page = await open(390);
      const art = await box(page.locator('.error-page-art'));
      const title = await box(page.getByRole('heading', { level: 1 }));
      record(
        'the panel is a 200px band over the words',
        art.height === 200 && art.y + art.height <= title.y,
        `${art.height}`
      );
      const button = await box(
        page.getByRole('button', { name: 'Go to the dashboard' })
      );
      const back = await box(page.getByRole('button', { name: 'Go back' }));
      record(
        'each way out takes the full width, one under the other',
        button.width > 300 && back.y >= button.y + button.height,
        `${button.width}`
      );
      const [scroll, client] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      record("the page doesn't pan", scroll <= client, `${scroll} / ${client}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
