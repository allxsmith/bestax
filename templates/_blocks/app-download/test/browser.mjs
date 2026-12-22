/**
 * The download pieces, in Chromium against a build of the preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:app-download`):
 *
 *   stores  each is a button named by its phone and its store, in words
 *           with no logo, and says it was picked
 *   code    scanned, it opens the address it was given
 *   link    an address that isn't whole is refused and focus stays on it, a
 *           refused email keeps the form, and a sent one takes its place
 *           with focus on it
 *   phone   nothing pans at 320, and the error stands clear of its field
 *
 * The runner hands in Playwright and the build, so this file imports only
 * Node's own modules, and takes the QR decoder from the build's packages.
 */
/* global document */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCENARIOS = ['stores', 'code', 'link', 'phone'];

/**
 * What a code on the page opens: the modules its SVG draws, made into pixels
 * and read by the qr package's own decoder, from the build's packages.
 */
async function scan(code, dist) {
  const size = Number((await code.getAttribute('viewBox')).split(' ')[2]);
  const drawn = await code.locator('path').getAttribute('d');
  const scale = 4;
  const width = size * scale;
  const data = new Uint8Array(width * width * 4).fill(255);
  for (const [, x, y] of drawn.matchAll(/M(\d+) (\d+)/g))
    for (let at = 0; at < scale * scale; at += 1) {
      const row = Number(y) * scale + Math.floor(at / scale);
      const pixel = (row * width + Number(x) * scale + (at % scale)) * 4;
      data.fill(0, pixel, pixel + 3);
    }
  const { default: decode } = await import(
    pathToFileURL(join(dist, '..', 'node_modules', 'qr', 'decode.js')).href
  );
  return decode({ width, height: width, data });
}

export async function run({
  playwright,
  url,
  dist,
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

  try {
    if (scenarios.includes('stores')) {
      const record = recorder('stores');
      const page = await open(1280);
      const store = page
        .getByRole('button', { name: 'For iPhone App Store' })
        .first();
      record('a store is named with its phone', (await store.count()) === 1);
      record(
        'no store shows an icon or a picture',
        (await page.locator('.app-download-store :is(i, svg, img)').count()) ===
          0
      );
      await store.click();
      record(
        'picking one is handed on',
        await page.getByText('This would open the App Store.').isVisible()
      );
    }

    if (scenarios.includes('code')) {
      const record = recorder('code');
      const page = await open(1280);
      const code = page.getByRole('img', { name: /QR code/ });
      record('it is a named image', await code.isVisible());
      const opens = await scan(code, dist);
      record('scanned, it opens this page', opens === page.url(), opens);
      // The margin a scanner needs, in modules, on each of the code's sides.
      const margins = await code.evaluate(svg => {
        const side = svg.viewBox.baseVal.width;
        const drawn = svg.querySelector('path').getBBox();
        return [
          drawn.x,
          drawn.y,
          side - drawn.x - drawn.width,
          side - drawn.y - drawn.height,
        ];
      });
      record(
        'it has four modules of white around it',
        margins.every(margin => margin === 4),
        margins.join(' ')
      );
    }

    if (scenarios.includes('link')) {
      const record = recorder('link');
      const page = await open(1280);
      const field = page.getByLabel('Your email');
      const button = page.getByRole('button', { name: 'Send link' });
      const focused = locator =>
        locator.evaluate(part => part === document.activeElement);
      await field.fill('june@');
      await button.click();
      record(
        'an address with no domain is refused',
        await page.getByText('Enter a whole email address').isVisible()
      );
      record('focus is on the field', await focused(field));
      // The same refusal is a new line, or a screen reader says it once only.
      await page.getByRole('alert').evaluate(el => {
        el.dataset.said = 'yes';
      });
      await field.press('Enter');
      record(
        'refused again, it is said again',
        (await page.getByRole('alert').isVisible()) &&
          (await page.getByRole('alert').getAttribute('data-said')) === null
      );
      await field.fill('refused@example.com');
      record(
        'typing takes the error away',
        (await page.getByRole('alert').count()) === 0
      );
      await button.click();
      await page.getByText('That didn’t go').waitFor();
      record(
        'a refused email keeps the address',
        (await field.inputValue()) === 'refused@example.com'
      );
      await field.fill(' june@example.com ');
      await button.click();
      // Typed while the link is on its way, which the thanks don't repeat.
      await field.fill('july@example.com');
      const sent = page.getByText('Link sent to june@example.com');
      await sent.waitFor();
      record(
        'the thanks take focus',
        await page.evaluate(() =>
          document.activeElement.textContent.startsWith('Link sent')
        )
      );
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const page = await open(320);
      await page.getByRole('button', { name: 'Send link' }).click();
      const problem = await page.getByRole('alert').boundingBox();
      const field = await page.getByLabel('Your email').boundingBox();
      record(
        'the error stands clear of its field',
        problem.y - (field.y + field.height) >= 4,
        `${problem.y - (field.y + field.height)}`
      );
      const over = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record("the page doesn't pan", over <= 0, `${over}`);
    }
  } finally {
    await browser.close();
  }
  return results;
}
