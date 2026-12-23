/**
 * The search bar, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:search-bar`):
 *
 *   card    the card is a search landmark whose fields carry their labels, and
 *           a submit hands over every field's value
 *   band    the band's fields are named without visible labels, and Enter in
 *           a field searches
 *   phone   the band folds to one button that says what was searched for and
 *           opens the fields in a dialog, which a search closes
 *   fits    nothing pans sideways from a phone to a desktop
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['card', 'band', 'phone', 'fits'];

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
  const open = async (width, colorScheme = 'light') => {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      colorScheme,
    });
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  const fits = async (record, widths) => {
    for (const width of widths) {
      const page = await open(width);
      const over = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record(`nothing pans sideways at ${width}`, over <= 0, `${over}px`);
      await page.close();
    }
  };
  try {
    const status = page => page.getByRole('status').innerText();
    if (scenarios.includes('card')) {
      const record = recorder('card');
      const page = await open(1280);
      const card = page.getByRole('search', { name: 'Search jobs' }).first();
      record('the card is a search landmark', (await card.count()) === 1);
      const what = card.getByLabel('What');
      record(
        'its fields carry their labels',
        (await what.inputValue()) === 'designer' &&
          (await card.getByLabel('Where').inputValue()) === 'Sablewater' &&
          (await card.getByLabel('Distance').inputValue()) === '25'
      );
      await what.fill('researcher');
      await card.getByLabel('Distance').selectOption('5');
      await card.getByRole('button', { name: 'Search jobs' }).click();
      record(
        'a submit hands over every value',
        (await status(page)) === 'Searched for: researcher, Sablewater, 5',
        await status(page)
      );
      const list = await card.getByLabel('Where').getAttribute('list');
      const offered = list
        ? await page.locator(`[id="${list}"] option`).count()
        : 0;
      record('the town offers its suggestions', offered === 4, `${offered}`);
      await page.close();
    }
    if (scenarios.includes('band')) {
      const record = recorder('band');
      const page = await open(1280);
      const band = page.getByRole('search', { name: 'Search jobs' }).nth(1);
      const where = band.getByLabel('Where');
      record(
        'the fields are named with no label showing',
        (await where.count()) === 1 &&
          (await band.locator('label').count()) === 0
      );
      await where.fill('Brackenport');
      await where.press('Enter');
      record(
        'Enter in a field searches',
        (await status(page)) === 'Searched for: designer, Brackenport, 25',
        await status(page)
      );
      record(
        'the phone button is not shown',
        !(await page.getByRole('button', { name: /Change$/ }).isVisible())
      );
      await page.close();
    }
    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const page = await open(390);
      const change = page.getByRole('button', { name: /Change$/ });
      const name = await change.getAttribute('aria-label');
      record(
        'the band is one button that says what was searched for',
        name === 'Search jobs: designer, Sablewater · Within 25 miles. Change',
        name ?? ''
      );
      await change.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await dialog.getByLabel('What').fill('writer');
      await dialog.getByRole('button', { name: 'Search' }).click();
      await dialog.waitFor({ state: 'hidden' });
      record(
        'a search from the dialog closes it and searches',
        (await status(page)) === 'Searched for: writer, Sablewater, 25',
        await status(page)
      );
      const after = await change.getAttribute('aria-label');
      record('the button follows', /writer/.test(after ?? ''), after ?? '');
      await change.click();
      await dialog.getByLabel('What').fill('baker');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      const closed = await change.getAttribute('aria-label');
      record(
        'a dialog closed without a search leaves it as it was',
        closed === after,
        closed ?? ''
      );
      await page.close();
    }
    if (scenarios.includes('fits')) {
      await fits(recorder('fits'), [320, 390, 768, 1024, 1280]);
    }
  } finally {
    await browser.close();
  }
  return results;
}
