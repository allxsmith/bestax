/**
 * The listing map, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:listing-map`):
 *
 *   pick    a pin is named for its listing, picking it shows its card and
 *           lets the last one go, and Escape puts the card away
 *   gather  close pins gather into one that says how many, and pressing it
 *           zooms in until they part
 *   stacked where pins can't part, each has its turn, and focus stays on
 *           the map when one is let go
 *   zoom    the zoom buttons stop at each end, and the middle stays put
 *   list    a listing picked outside the map comes into view
 *   fits    the page never pans sideways, the map covers its frame, and no
 *           card runs out of it
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['pick', 'gather', 'stacked', 'zoom', 'list', 'fits'];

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
  const open = async (width, hash = '') => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(url + hash);
    await page.locator('.listing-map-pin').first().waitFor();
    return page;
  };
  const card = page => page.locator('.listing-map-card');
  /** Whether a pin's middle lies inside the map's frame. */
  const inView = (page, name) =>
    page.getByRole('button', { name }).evaluate(pin => {
      const at = pin.getBoundingClientRect();
      const frame = pin.closest('.listing-map').getBoundingClientRect();
      const x = at.left + at.width / 2;
      const y = at.top + at.height / 2;
      return (
        x > frame.left && x < frame.right && y > frame.top && y < frame.bottom
      );
    });

  if (scenarios.includes('pick')) {
    const check = recorder('pick');
    const page = await open(1280);
    const kiln = page.getByRole('button', { name: '$489k, 7 Kilnworks Row' });
    await kiln.click();
    check(
      'the pin says it is picked',
      (await kiln.getAttribute('aria-pressed')) === 'true'
    );
    check(
      'its card takes the place of the last one',
      /7 Kilnworks Row/.test(await card(page).textContent()) &&
        (await page.locator('[aria-pressed="true"]').count()) === 1
    );
    await kiln.press('Escape');
    check('Escape puts the card away', (await card(page).count()) === 0);
    await page.close();
  }

  if (scenarios.includes('gather')) {
    const check = recorder('gather');
    const page = await open(1280);
    const group = page.getByRole('button', { name: /listings here/ });
    check(
      'three close homes are one pin',
      (await group.count()) === 1 && (await group.textContent()) === '+3'
    );
    for (let press = 0; press < 3 && (await group.count()) > 0; press += 1) {
      await group.first().click();
    }
    check(
      'zooming in parts them',
      (await group.count()) === 0 &&
        (await page.getByRole('button', { name: /Ridgeview/ }).count()) === 3
    );
    check(
      'and they are in view',
      await inView(page, '$559k, 22 Ridgeview Road')
    );
    await page.close();
  }

  if (scenarios.includes('stacked')) {
    const check = recorder('stacked');
    const page = await open(1280, '#stacked');
    const more = page.getByRole('button', { name: 'Zoom in', exact: true });
    while ((await more.getAttribute('aria-disabled')) !== 'true') {
      await more.click();
    }
    const group = page.getByRole('button', { name: /listings here/ });
    const focused = () =>
      page.evaluate(
        () => document.activeElement?.getAttribute('aria-label') ?? ''
      );
    const seen = [];
    let named = true;
    for (let press = 0; press < 3; press += 1) {
      const name = (await group.getAttribute('aria-label')).split('Show ')[1];
      await group.focus();
      await page.keyboard.press('Enter');
      const shown = await card(page).textContent();
      named &&= shown.includes(name);
      seen.push(name);
    }
    check(
      'each press picks the next of three',
      new Set(seen).size === 3,
      seen.join(' | ')
    );
    check('and the button says which', named);
    await card(page).getByRole('button', { name: 'Save' }).focus();
    await page.keyboard.press('Escape');
    check(
      'Escape in the card gives focus to the pins it came from',
      (await card(page).count()) === 0 && /listings here/.test(await focused()),
      await focused()
    );
    await group.focus();
    await page.keyboard.press('Enter');
    await page.locator('.listing-map-pin[aria-pressed="true"]').focus();
    await page.keyboard.press('Enter');
    check(
      'and so does pressing a picked pin again',
      (await card(page).count()) === 0 && /listings here/.test(await focused()),
      await focused()
    );
    await page.close();
  }

  if (scenarios.includes('zoom')) {
    const check = recorder('zoom');
    const page = await open(1280);
    const more = page.getByRole('button', { name: 'Zoom in', exact: true });
    const less = page.getByRole('button', { name: 'Zoom out', exact: true });
    const spent = async button =>
      (await button.getAttribute('aria-disabled')) === 'true';
    check('it opens at the whole town', await spent(less));
    await more.click();
    check(
      'the picked home stays in view',
      await inView(page, '$649k, 14 Tidemark Lane')
    );
    await more.focus();
    for (let press = 0; press < 9 && !(await spent(more)); press += 1) {
      await page.keyboard.press('Enter');
    }
    check('zooming in stops', await spent(more));
    check(
      'and the button keeps focus',
      await more.evaluate(node => node === document.activeElement)
    );
    check(
      'the drawing has a name',
      (await page.getByRole('img', { name: /^A drawn town/ }).count()) === 1
    );
    await page.close();
  }

  if (scenarios.includes('list')) {
    const check = recorder('list');
    const page = await open(390);
    await page.getByRole('button', { name: 'Show 31 Orchard Rise' }).click();
    await page.waitForTimeout(100);
    check(
      'its pin comes into view',
      await inView(page, '$825k, 31 Orchard Rise')
    );
    check(
      'its card shows',
      /31 Orchard Rise/.test(await card(page).textContent())
    );
    await page.close();
  }

  if (scenarios.includes('fits')) {
    const check = recorder('fits');
    for (const width of [320, 390, 768, 1280]) {
      const page = await open(width);
      const found = await page.evaluate(() => {
        const box = selector =>
          document.querySelector(selector).getBoundingClientRect();
        const frame = box('.listing-map');
        const canvas = box('.listing-map-canvas');
        const card = box('.listing-map-card');
        return {
          pans:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
          covers:
            canvas.width >= frame.width - 1 &&
            canvas.height >= frame.height - 1,
          held: card.left >= frame.left && card.right <= frame.right,
          clear: (() => {
            const pin = box('[aria-pressed="true"]');
            return (
              pin.right <= card.left ||
              pin.left >= card.right ||
              pin.bottom <= card.top
            );
          })(),
        };
      });
      check(
        `nothing pans sideways at ${width}`,
        found.pans <= 0,
        `${found.pans}px`
      );
      check(`the map covers its frame at ${width}`, found.covers);
      check(`the card stays inside at ${width}`, found.held);
      check(`and clear of its pin at ${width}`, found.clear);
      await page.close();
    }
  }

  await browser.close();
  return results;
}
