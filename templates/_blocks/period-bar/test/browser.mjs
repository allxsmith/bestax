/**
 * The period bar, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:period-bar`):
 *
 *   heading  the title is the page's one h1, under the dates it covers
 *   desktop  the filters are selects named by their labels, a change reaches
 *            the page, and the Filters button is out of the way
 *   phone    the selects fold into a Filters button that opens them in a
 *            modal, counts those set away from their default in its name,
 *            and Reset puts them back with focus still in the modal
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['heading', 'desktop', 'phone'];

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
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  try {
    if (scenarios.includes('heading')) {
      const record = recorder('heading');
      const page = await open(1280);
      const headings = await page.evaluate(() =>
        [...document.querySelectorAll('h1')].map(h => h.textContent)
      );
      record(
        'the title is the one h1',
        headings.join() === 'Sales',
        headings.join(', ')
      );
      const range = await page
        .locator('header', { has: page.getByRole('heading', { level: 1 }) })
        .innerText();
      record(
        'the dates and their tag sit over it',
        range.indexOf('Q4 · Oct 1 – Dec 31') < range.indexOf('Sales') &&
          range.includes('Week 11 of 13'),
        range.split('\n').slice(0, 3).join(' | ')
      );
      await page.close();
    }

    if (scenarios.includes('desktop')) {
      const record = recorder('desktop');
      const page = await open(1280);
      const region = page.getByRole('combobox', { name: 'Region' });
      record('Region is a select named by its label', await region.isVisible());
      await region.selectOption('north');
      record(
        'a change reaches the page',
        (await region.inputValue()) === 'north'
      );
      record(
        'the Filters button is hidden',
        !(await page.getByRole('button', { name: /^Filters/ }).isVisible())
      );
      await page.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const page = await open(390);
      record(
        'the selects are hidden on a phone',
        !(await page.getByRole('combobox', { name: 'Region' }).isVisible())
      );
      const button = page.getByRole('button', { name: /^Filters/ });
      record('the Filters button shows', await button.isVisible());
      record(
        'it is a plain button, which submits no form around the bar',
        (await button.getAttribute('type')) === 'button'
      );
      await button.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const types = await dialog
        .getByRole('button', { name: /^(Reset|Done)$/ })
        .evaluateAll(buttons => buttons.map(b => b.getAttribute('type')));
      record(
        'Reset and Done submit no form either',
        types.length === 2 && types.every(type => type === 'button'),
        types.join(', ')
      );
      const region = dialog.getByLabel('Region');
      record('the modal holds Region with its label', await region.isVisible());
      await region.selectOption('south');
      await dialog.getByRole('button', { name: 'Done' }).click();
      await dialog.waitFor({ state: 'hidden' });
      const named = await page
        .getByRole('button', { name: 'Filters, 1 set' })
        .count();
      record('its name counts the filter set', named === 1);
      await page.getByRole('button', { name: /^Filters/ }).click();
      // From the keyboard, the way focus can drop out of a modal: Reset
      // pressed with Enter, then where focus stands.
      await dialog.getByRole('button', { name: 'Reset' }).focus();
      await page.keyboard.press('Enter');
      record(
        'Reset puts Region back',
        (await dialog.getByLabel('Region').inputValue()) === 'all'
      );
      record(
        'focus stays in the modal after Reset',
        await dialog.evaluate(el => el.contains(document.activeElement))
      );
      await page.close();
    }
  } catch (error) {
    results.push({
      scenario: 'run',
      step: 'a step threw',
      ok: false,
      detail: String(error?.message ?? error),
    });
    log(`FAIL a step threw :: ${error?.message ?? error}`);
  } finally {
    await browser.close();
  }
  return results;
}
