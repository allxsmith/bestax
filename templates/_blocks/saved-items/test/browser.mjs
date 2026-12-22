/**
 * Saved items, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:saved-items`):
 *
 *   toggle    a save button is a circle, keeps its name and flips
 *             aria-pressed, and the count in the navbar link follows
 *   follow    a plain click on the count goes through the page's router, and
 *             one that asks for a new tab is left to the browser
 *   kept      what is saved is still saved after a reload, and Clear empties it
 *   tabs      a save starts from what another tab just stored, and holds
 *             when storage refuses it
 *   searches  a saved search's alerts switch is named for it and flips, and
 *             its remove button takes it off the list
 *   fits      nothing pans sideways from a phone to a desktop
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, location */

export const SCENARIOS = [
  'toggle',
  'follow',
  'kept',
  'tabs',
  'searches',
  'fits',
];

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
    const save = (page, job) =>
      page.getByRole('button', { name: `Save ${job}`, exact: true });
    const count = page =>
      page
        .getByRole('link', { name: /^Saved jobs, / })
        .getAttribute('aria-label');
    if (scenarios.includes('toggle')) {
      const record = recorder('toggle');
      const page = await open(1280);
      record(
        'the first job starts saved',
        (await save(page, 'Senior product designer').getAttribute(
          'aria-pressed'
        )) === 'true' && (await count(page)) === 'Saved jobs, 1',
        (await count(page)) ?? ''
      );
      const brand = save(page, 'Brand designer');
      const box = await brand.boundingBox();
      record(
        'the button is a circle',
        Math.abs(box.width - box.height) < 1,
        `${box.width} by ${box.height}`
      );
      await brand.click();
      record(
        'saving flips aria-pressed and keeps the name',
        (await brand.getAttribute('aria-pressed')) === 'true'
      );
      record(
        'the count follows',
        (await count(page)) === 'Saved jobs, 2',
        (await count(page)) ?? ''
      );
      await brand.click();
      record(
        'saving again takes it off',
        (await brand.getAttribute('aria-pressed')) === 'false' &&
          (await count(page)) === 'Saved jobs, 1'
      );
      await page.close();
    }
    if (scenarios.includes('follow')) {
      const record = recorder('follow');
      const page = await open(1280);
      const link = page.getByRole('link', { name: /^Saved jobs, / });
      await link.click();
      record(
        "a plain click is the router's",
        await page.evaluate(
          () => document.activeElement?.id === 'saved' && !location.hash
        )
      );
      // Read after the link's own handler, then stopped, so no tab opens.
      await page.evaluate(() => {
        document.addEventListener('click', event => {
          document.body.dataset.left = String(!event.defaultPrevented);
          event.preventDefault();
        });
      });
      await link.click({ modifiers: ['ControlOrMeta'] });
      record(
        "a click for a new tab is the browser's",
        (await page.evaluate(() => document.body.dataset.left)) === 'true'
      );
      await page.close();
    }
    if (scenarios.includes('kept')) {
      const record = recorder('kept');
      const page = await open(1280);
      await save(page, 'UX researcher').click();
      await page.reload();
      await page.getByRole('heading', { level: 1 }).waitFor();
      record(
        'a reload keeps what was saved',
        (await save(page, 'UX researcher').getAttribute('aria-pressed')) ===
          'true' && (await count(page)) === 'Saved jobs, 2',
        (await count(page)) ?? ''
      );
      await page.getByRole('button', { name: 'Clear them' }).click();
      record(
        'Clear empties it',
        (await count(page)) === 'Saved jobs, 0' &&
          (await page.locator('[aria-pressed="true"]').count()) === 0
      );
      await page.reload();
      await page.getByRole('heading', { level: 1 }).waitFor();
      record(
        'and an emptied store stays empty, not back at its start',
        (await count(page)) === 'Saved jobs, 0',
        (await count(page)) ?? ''
      );
      await page.close();
    }
    if (scenarios.includes('tabs')) {
      const record = recorder('tabs');
      const page = await open(1280);
      const stored = () =>
        page.evaluate(() => localStorage.getItem('saved-items-preview'));
      // Written with no event, as another tab's change is until it arrives.
      await page.evaluate(() =>
        localStorage.setItem('saved-items-preview', '["Brand designer"]')
      );
      await save(page, 'UX researcher').click();
      record(
        'a save keeps what another tab saved a moment ago',
        (await stored()) === '["Brand designer","UX researcher"]',
        (await stored()) ?? ''
      );
      await page.evaluate(() => localStorage.removeItem('saved-items-preview'));
      await save(page, 'Senior product designer').click();
      record(
        "and doesn't bring back what one cleared",
        (await stored()) === '["Senior product designer"]',
        (await stored()) ?? ''
      );
      await page.evaluate(() => {
        Storage.prototype.setItem = () => {
          throw new Error('full');
        };
      });
      await save(page, 'Brand designer').click();
      await save(page, 'UX researcher').click();
      record(
        'with storage full, each save stays on the page',
        (await count(page)) === 'Saved jobs, 3',
        (await count(page)) ?? ''
      );
      await page.close();
    }
    if (scenarios.includes('searches')) {
      const record = recorder('searches');
      const page = await open(1280);
      const alerts = page.getByRole('checkbox', {
        name: 'Email alerts for Remote research',
      });
      record(
        'the switch is named for its search and starts off',
        (await alerts.count()) === 1 && !(await alerts.isChecked())
      );
      await alerts.dispatchEvent('click');
      record('it flips', await alerts.isChecked());
      // Held down, Enter repeats once focus has moved to the next button.
      await page
        .getByRole('button', { name: 'Remove the search Remote research' })
        .focus();
      for (let down = 0; down < 3; down += 1) {
        await page.keyboard.down('Enter');
        await page.waitForTimeout(100);
      }
      await page.keyboard.up('Enter');
      const left = await page.getByRole('checkbox').count();
      record(
        'Enter held on remove takes one search off',
        left === 1,
        `${left}`
      );
      const focused = () =>
        page.evaluate(() => {
          const node = document.activeElement;
          return node?.getAttribute('aria-label') ?? node?.id ?? '';
        });
      record(
        'focus goes to the button of the search beside it',
        (await focused()) === 'Remove the search Designer near Sablewater',
        await focused()
      );
      await page
        .getByRole('button', { name: /^Remove the search Designer/ })
        .click();
      record(
        'and to the heading once the last is gone',
        (await focused()) === 'searches',
        await focused()
      );
      await page.close();
    }
    if (scenarios.includes('fits')) {
      await fits(recorder('fits'), [320, 390, 768, 1280]);
    }
  } finally {
    await browser.close();
  }
  return results;
}
