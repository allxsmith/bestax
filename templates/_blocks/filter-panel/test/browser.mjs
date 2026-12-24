/**
 * The filter panel, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:filter-panel`):
 *
 *   column  beside the results on a desktop: each facet is a group named by
 *           its title, a choice narrows the list and the other facets'
 *           counts, the tags take a filter off, and Clear all takes them all
 *   held    Enter held down on a tag takes off that filter and no other
 *   sheet   below a desktop the column is gone and the Filters button, which
 *           counts what is set, opens the same facets in a dialog whose
 *           button says how many results there are
 *   bar     segments with counts, a facet under its button, the rest behind
 *           More filters, and a search; on a phone the segments are a select
 *   address values read from an address that no facet takes count as not set
 *   fits    no width pans sideways
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['column', 'held', 'sheet', 'bar', 'address', 'fits'];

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
  const jobsCount = page =>
    page
      .getByRole('status')
      .filter({ hasText: 'jobs' })
      .innerText()
      .then(text => text.trim());
  const homesCount = page =>
    page
      .getByRole('status')
      .filter({ hasText: 'homes' })
      .innerText()
      .then(text => text.trim());
  try {
    if (scenarios.includes('column')) {
      const record = recorder('column');
      const page = await open(1280);
      const panel = page.getByRole('complementary', { name: 'Filters' });
      record('the column shows on a desktop', await panel.isVisible());
      const groups = await panel
        .getByRole('group')
        .evaluateAll(all =>
          all.map(group => group.querySelector('legend')?.textContent ?? '')
        );
      record(
        'each facet is a group named by its title',
        groups.length === 6 && groups[0] === 'Work place',
        groups.join(' | ')
      );
      record(
        'the page opens with two set',
        (await jobsCount(page)) === '8 of 12 jobs',
        await jobsCount(page)
      );
      const remote = panel.getByRole('checkbox', { name: /^Remote/ });
      record(
        'a choice is named with its count',
        (await remote.getAttribute('aria-label')) === 'Remote, 4'
      );
      await panel
        .getByRole('radio', { name: /^Senior/ })
        .dispatchEvent('click');
      record(
        'a choice narrows the list',
        (await jobsCount(page)) === '2 of 12 jobs',
        await jobsCount(page)
      );
      record(
        'and the counts of the other facets',
        (await remote.getAttribute('aria-label')) === 'Remote, 1',
        (await remote.getAttribute('aria-label')) ?? ''
      );
      const pay = panel.getByRole('slider', { name: 'Pay' });
      await pay.focus();
      await page.keyboard.press('End');
      record(
        'the range says its value beside its title',
        (await panel.getByText('$160k a year or more').count()) === 1
      );
      await page.keyboard.press('Home');
      const tags = page.getByRole('list', { name: 'Filters set' });
      const labels = await tags.getByRole('listitem').allInnerTexts();
      record(
        'a tag for each filter set, then Clear all',
        labels.map(label => label.trim()).join(' | ') ===
          'Hybrid | On site | Senior | Clear all',
        labels.join(' | ')
      );
      await tags.getByRole('button', { name: 'Remove Senior' }).focus();
      await page.keyboard.press('Enter');
      record(
        'a tag takes its filter off',
        (await jobsCount(page)) === '8 of 12 jobs' &&
          (await panel.getByRole('radio', { name: /^Any level/ }).isChecked())
      );
      const focused = () =>
        page.evaluate(() => {
          const el = document.activeElement;
          return el?.getAttribute('aria-label') ?? el?.textContent ?? '';
        });
      record(
        'focus moves to the button after it',
        (await focused()).trim() === 'Clear all',
        await focused()
      );
      await tags.getByRole('button', { name: 'Remove Hybrid' }).focus();
      await page.keyboard.press('Enter');
      record(
        'or to the tag that takes its place',
        (await focused()).trim() === 'Remove On site',
        await focused()
      );
      await page.keyboard.press('Enter');
      record(
        'the last tag leaves focus on a line that says none are set',
        (await focused()).trim() === 'No filters set' &&
          (await jobsCount(page)) === '12 of 12 jobs',
        await focused()
      );
      await panel
        .getByText(/^Remote/)
        .first()
        .click();
      const more = panel.getByRole('button', { name: 'Show 4 more' });
      record(
        'a long facet folds its last choices',
        (await more.getAttribute('aria-expanded')) === 'false' &&
          (await panel.getByRole('checkbox', { name: /^Data/ }).count()) === 0
      );
      await more.click();
      record(
        'and shows them on request',
        (await panel.getByRole('checkbox', { name: /^Data/ }).count()) === 1
      );
      await panel.getByRole('button', { name: 'Clear all' }).click();
      record(
        'Clear all takes every filter off',
        (await jobsCount(page)) === '12 of 12 jobs' &&
          (await tags.count()) === 0
      );
      record(
        'the Filters button is hidden on a desktop',
        !(await page.getByRole('button', { name: /^Filters/ }).isVisible())
      );
      await page.close();
    }

    if (scenarios.includes('held')) {
      const record = recorder('held');
      const page = await open(1280);
      const tags = page.getByRole('list', { name: 'Filters set' });
      const left = async () =>
        (await tags.getByRole('listitem').allInnerTexts())
          .map(label => label.trim())
          .join(' | ');
      await page
        .getByRole('radio', { name: /^Senior/ })
        .first()
        .dispatchEvent('click');
      // The key repeats once focus has moved to the button that follows.
      const hold = async name => {
        await tags.getByRole('button', { name }).focus();
        for (let down = 0; down < 3; down += 1) {
          await page.keyboard.down('Enter');
          await page.waitForTimeout(100);
        }
        await page.keyboard.up('Enter');
      };
      await hold('Remove Senior');
      record(
        "held on the last tag, Enter doesn't press Clear all",
        (await left()) === 'Hybrid | On site | Clear all',
        await left()
      );
      await hold('Remove Hybrid');
      record(
        'held on a tag, it leaves the one that takes its place',
        (await left()) === 'On site | Clear all',
        await left()
      );
      await page.close();
    }

    if (scenarios.includes('sheet')) {
      const record = recorder('sheet');
      const page = await open(390);
      record(
        'the column is gone on a phone',
        !(await page
          .getByRole('complementary', { name: 'Filters' })
          .isVisible())
      );
      const button = page.getByRole('button', { name: /^Filters/ });
      record(
        'the Filters button counts what is set',
        (await button.getAttribute('aria-label')) === 'Filters, 2 set' &&
          (await button.innerText()).replace(/\s+/g, ' ').trim() ===
            'Filters 2',
        await button.innerText()
      );
      record(
        'it is a plain button',
        (await button.getAttribute('type')) === 'button'
      );
      await button.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      record(
        'the sheet holds the facets',
        (await dialog.getByRole('group').count()) === 6
      );
      await dialog
        .getByRole('checkbox', { name: /^Remote/ })
        .dispatchEvent('click');
      record(
        'its button says how many results a change leaves',
        await dialog.getByRole('button', { name: 'Show 12 jobs' }).isVisible()
      );
      await dialog.getByRole('button', { name: 'Clear all' }).focus();
      await page.keyboard.press('Enter');
      record(
        'Clear all empties the facets',
        !(await dialog.getByRole('checkbox', { name: /^Remote/ }).isChecked())
      );
      record(
        'focus stays in the sheet after it',
        await dialog.evaluate(el => el.contains(document.activeElement))
      );
      await dialog.getByRole('button', { name: /^Show \d+ (jobs|of)/ }).click();
      await dialog.waitFor({ state: 'hidden' });
      record(
        'closing leaves the list as filtered',
        (await jobsCount(page)) === '12 of 12 jobs'
      );
      await page.close();
    }

    if (scenarios.includes('bar')) {
      const record = recorder('bar');
      const page = await open(1280);
      const bar = page.getByRole('group', { name: 'Filter the homes' });
      const segments = bar.getByRole('radiogroup', { name: 'Buy or rent' });
      const names = await segments.getByRole('radio').allInnerTexts();
      record(
        'the segments carry their counts',
        names.map(name => name.replace(/\s+/g, ' ').trim()).join(' | ') ===
          'All 8 | For sale 6 | For rent 2',
        names.join(' | ')
      );
      await segments.getByRole('radio', { name: /^For rent/ }).click();
      record(
        'a segment narrows the grid',
        (await homesCount(page)) === 'Showing 2 of 8 homes',
        await homesCount(page)
      );
      await segments.getByRole('radio', { name: /^All/ }).click();
      await bar.getByRole('button', { name: 'Bedrooms' }).click();
      const popover = page.getByRole('dialog', { name: 'Bedrooms' });
      await popover.getByRole('radio', { name: '4+' }).dispatchEvent('click');
      record(
        'a facet opens under its button and filters',
        (await homesCount(page)) === 'Showing 1 of 8 homes',
        await homesCount(page)
      );
      await page.keyboard.press('Escape');
      record(
        'the button then says what is set',
        await bar.getByRole('button', { name: '4+' }).isVisible()
      );
      const more = bar.getByRole('button', { name: /^More filters/ });
      record(
        'More filters counts what is set behind it',
        (await more.innerText()).replace(/\s+/g, ' ').trim() ===
          'More filters 1',
        await more.innerText()
      );
      await more.click();
      const dialog = page.getByRole('dialog', { name: 'More filters' });
      await dialog.waitFor();
      const inside = await dialog
        .getByRole('group')
        .evaluateAll(all =>
          all.map(
            group => group.querySelector('legend')?.firstChild?.textContent
          )
        );
      record(
        'it holds every facet but the bar\u2019s segments',
        inside.join(' | ') === 'Price | Bedrooms | Home type | Outside',
        inside.join(' | ')
      );
      await dialog.getByRole('button', { name: 'Clear all' }).click();
      await dialog
        .getByRole('checkbox', { name: 'Condo' })
        .dispatchEvent('click');
      await dialog.getByRole('button', { name: /^Show \d+ (jobs|of)/ }).click();
      await dialog.waitFor({ state: 'hidden' });
      record(
        'a card filters',
        (await homesCount(page)) === 'Showing 2 of 8 homes',
        await homesCount(page)
      );
      await bar
        .getByRole('searchbox', { name: 'Search by street' })
        .fill('quay');
      record(
        'the search narrows it further',
        (await homesCount(page)) === 'Showing 1 of 8 homes',
        await homesCount(page)
      );
      await page.close();

      const phone = await open(390);
      const phoneBar = phone.getByRole('group', { name: 'Filter the homes' });
      const select = phoneBar.getByRole('combobox', { name: 'Buy or rent' });
      record(
        'on a phone the segments are a select',
        (await select.isVisible()) &&
          !(await phoneBar
            .getByRole('radiogroup', { name: 'Buy or rent' })
            .isVisible())
      );
      await select.selectOption('rent');
      record(
        'which filters the same',
        (await homesCount(phone)) === 'Showing 2 of 8 homes'
      );
      record(
        'and the facets under buttons wait behind More filters',
        !(await phoneBar.getByRole('button', { name: 'Price' }).isVisible()) &&
          (await phoneBar
            .getByRole('button', { name: /^More filters/ })
            .isVisible())
      );
      await phone.close();
    }

    if (scenarios.includes('address')) {
      const record = recorder('address');
      const page = await browser.newPage({
        viewport: { width: 1280, height: 800 },
      });
      // The preview reads its homes' values from `?homes=`, as a page that
      // keeps its filters in its address would.
      const others = { beds: 'nine', kind: ['castle'], garden: 1 };
      for (const [name, bad] of [
        ['values no facet takes', { price: [200], ...others }],
        ['a range past its bounds', { price: [900, 950] }],
      ]) {
        await page.goto(
          `${url}?homes=${encodeURIComponent(JSON.stringify(bad))}`
        );
        await page.getByRole('heading', { level: 1 }).waitFor();
        record(
          `${name} filter nothing`,
          (await homesCount(page)) === 'Showing 8 of 8 homes',
          await homesCount(page)
        );
      }
      const bar = page.getByRole('group', { name: 'Filter the homes' });
      record(
        'and set no button',
        (await bar.getByRole('button', { name: 'Price' }).isVisible()) &&
          (await bar.getByRole('button', { name: 'Bedrooms' }).isVisible()) &&
          (await bar.getByRole('button', { name: 'More filters' }).isVisible())
      );
      await page.close();
    }

    if (scenarios.includes('fits')) {
      const record = recorder('fits');
      for (const width of [320, 390, 768, 1024, 1280]) {
        const page = await open(width);
        const over = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        record(`nothing pans sideways at ${width}`, over <= 0, `${over}px`);
        await page.close();
      }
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
