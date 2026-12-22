/**
 * The results bar, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:results-bar`):
 *
 *   line   the count is a status that follows the list, with one job and
 *          many named apart, and the other line reads "Showing n of m"
 *   sort   the sort is a select named Sort, and the views a switch
 *   pager  the pages follow the list, and a filtered list starts at its first
 *   empty  nothing found shows the empty state, whose button clears the search
 *   phone  the views and the actions leave a phone, and nothing pans sideways
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['line', 'sort', 'pager', 'empty', 'phone'];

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
  const line = page =>
    page
      .getByRole('status')
      .first()
      .innerText()
      .then(text => text.replace(/\s+/g, ' ').trim());
  const rows = page => page.locator('.box strong').allInnerTexts();
  const search = page => page.getByRole('searchbox', { name: 'Search jobs' });
  try {
    if (scenarios.includes('line')) {
      const record = recorder('line');
      const page = await open(1280);
      record(
        'the count and what it is for',
        (await line(page)) === '8 jobs for designer',
        await line(page)
      );
      await search(page).fill('researcher');
      record(
        'one result takes the noun for one',
        (await line(page)) === '1 job for researcher',
        await line(page)
      );
      const showing = await page.getByRole('status').nth(1).innerText();
      record(
        'with a total the line reads Showing n of m',
        showing.trim() === 'Showing 2 of 8 projects in motion',
        showing
      );
      await page.close();
    }

    if (scenarios.includes('sort')) {
      const record = recorder('sort');
      const page = await open(1280);
      const sort = page.getByRole('combobox', { name: 'Sort' });
      await sort.selectOption('name');
      record(
        'the sort reorders the list',
        (await rows(page))[0] === 'Brand designer',
        (await rows(page)).join(' | ')
      );
      const views = page.getByRole('radiogroup', { name: 'View' });
      await views.getByRole('radio', { name: 'Grid' }).click();
      record(
        'the views are a switch',
        (await views
          .getByRole('radio', { name: 'Grid' })
          .getAttribute('aria-checked')) === 'true'
      );
      await page.close();
    }

    if (scenarios.includes('pager')) {
      const record = recorder('pager');
      const page = await open(1280);
      const pager = page.getByRole('navigation', { name: 'Pages of results' });
      record('four to a page', (await rows(page)).length === 4);
      await pager.getByRole('button', { name: /Next/ }).click();
      record(
        'Next shows the second page',
        (await rows(page))[0] === 'Motion designer',
        (await rows(page)).join(' | ')
      );
      await search(page).fill('');
      record(
        'a list of another length starts at its first page',
        (await rows(page))[0] === 'Senior product designer' &&
          (await pager.locator('[aria-current="page"]').innerText()).trim() ===
            '1'
      );
      await search(page).fill('designer');
      record(
        'and a list back at an old length doesn\u2019t go back to its old page',
        (await rows(page))[0] === 'Senior product designer',
        (await rows(page)).join(' | ')
      );
      await search(page).fill('lead');
      record('a single page draws no pager', (await pager.count()) === 0);
      await page.close();
    }

    if (scenarios.includes('empty')) {
      const record = recorder('empty');
      const page = await open(1280);
      await search(page).fill('zebra');
      record(
        'nothing found says so, in a heading',
        await page
          .getByRole('heading', { level: 2, name: 'No jobs match "zebra"' })
          .isVisible()
      );
      record(
        'and the count says none',
        (await line(page)) === '0 jobs for zebra'
      );
      await page.getByRole('button', { name: 'Clear search' }).click();
      record(
        'its button clears the search',
        (await search(page).inputValue()) === '' &&
          (await line(page)) === '11 jobs',
        await line(page)
      );
      record(
        'and puts focus in it',
        await search(page).evaluate(node => node === document.activeElement)
      );
      await page.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const page = await open(390);
      record(
        'the views and the actions leave a phone',
        !(await page.getByRole('radiogroup', { name: 'View' }).isVisible()) &&
          !(await page.getByRole('button', { name: 'Save search' }).isVisible())
      );
      record(
        'the sort stays',
        await page.getByRole('combobox', { name: 'Sort' }).isVisible()
      );
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 800 });
        const over = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        record(`nothing pans sideways at ${width}`, over <= 0, `${over}px`);
      }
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
