/**
 * The standings, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:standings`):
 *
 *   table    the table is named, its rows count places from `start`, each
 *            team heads its row, the sorted column says so, and the cut line
 *            sits under the place it's given
 *   phone    a phone keeps only the columns marked for it, shows every name
 *            whole on two lines at most, and the page doesn't pan sideways; a narrower one
 *            scrolls the table before a name is lost
 *   states   a league's names link, and an empty table shows what it's given
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = ['table', 'phone', 'states'];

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
    const desktop = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await desktop.goto(url);
    const table = desktop.getByRole('table', {
      name: 'Millwheel Division standings',
    });
    await table.waitFor();

    if (scenarios.includes('table')) {
      const record = recorder('table');
      const heads = await table.getByRole('rowheader').allInnerTexts();
      record(
        'each team heads its row, in order',
        heads.length === 6 &&
          heads[0].includes('Bag Dads') &&
          heads[5].includes('The Drop Shots'),
        heads.map(head => head.split('\n')[1]).join(', ')
      );
      const rows = await table.getByRole('row').allInnerTexts();
      record(
        'the cut line sits under the fourth place',
        rows[5].trim().toUpperCase() === 'PLAYOFF LINE' &&
          rows[4].includes('Airmail Carriers'),
        rows[5].trim()
      );
      record(
        'the sorted column says so',
        (await table
          .getByRole('columnheader', { name: 'Wins', exact: true })
          .getAttribute('aria-sort')) === 'descending'
      );
      record(
        'a heading reads as what it stands for',
        (await table
          .getByRole('columnheader', { name: 'Points difference', exact: true })
          .count()) === 1
      );
      record(
        'the last results show on a desktop',
        await table
          .getByRole('img', { name: 'Last 5: won, lost, won, won, won' })
          .isVisible()
      );
      const rest = desktop.getByRole('table', {
        name: 'The rest of the division',
      });
      record(
        'a column can run the other way',
        (await rest
          .getByRole('columnheader', { name: 'Losses', exact: true })
          .getAttribute('aria-sort')) === 'ascending'
      );
      const places = await rest.locator('tbody td:first-child').allInnerTexts();
      record(
        'a table that carries on counts from its start',
        places.join(',') === '5,6',
        places.join(',')
      );
      record(
        'a table with no results yet has no column for them',
        (await rest.getByRole('columnheader').allInnerTexts()).every(
          text => !text.includes('Last 5')
        )
      );
      const cut = await desktop
        .getByRole('table', { name: 'Under 12 standings' })
        .getByRole('row')
        .nth(3)
        .innerText();
      record(
        'the cut line says its own words',
        cut.trim().toUpperCase() === 'CUP LINE',
        cut.trim()
      );
    }

    if (scenarios.includes('states')) {
      const record = recorder('states');
      record(
        "a league's names link",
        (await desktop
          .getByRole('link', { name: 'Kettle Bend Herons' })
          .getAttribute('href')) === '#herons'
      );
      record(
        'an empty table shows what it is given',
        await desktop.getByText('No games yet').isVisible()
      );
    }
    await desktop.close();

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const phone = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await phone.goto(url);
      const small = phone.getByRole('table', {
        name: 'Millwheel Division standings',
      });
      await small.waitFor();
      const shown = await small
        .getByRole('columnheader')
        .filter({ visible: true })
        .allInnerTexts();
      record(
        'a phone keeps the columns marked for it',
        shown.map(text => text.split('\n')[0]).join(' ') === '# Team W L +/-',
        shown.map(text => text.split('\n')[0]).join(' ')
      );
      for (const name of ['Millwheel Division', 'Under 12']) {
        const names = await phone
          .getByRole('table', { name: `${name} standings` })
          .locator('.league-name-words > :first-child')
          .evaluateAll(all =>
            all.map(node => {
              const range = document.createRange();
              range.selectNodeContents(node);
              const words = range.getBoundingClientRect();
              const cell = node.closest('th').getBoundingClientRect();
              return {
                name: node.textContent,
                whole:
                  node.scrollWidth <= node.clientWidth &&
                  words.right <= cell.right,
                lines: Math.round(
                  words.height / parseFloat(getComputedStyle(node).lineHeight)
                ),
              };
            })
          );
        record(
          `${name}: every team's name is whole, on two lines at most`,
          names.length > 0 &&
            names.every(({ whole, lines }) => whole && lines <= 2),
          names
            .map(one => `${one.name} ${one.whole ? one.lines : 'cut'}`)
            .join(', ')
        );
      }
      const edges = async () => {
        const [first, last] = await small
          .getByRole('columnheader')
          .filter({ visible: true })
          .evaluateAll(heads => [
            getComputedStyle(heads[0]).paddingLeft,
            getComputedStyle(heads.at(-1)).paddingRight,
          ]);
        return { even: first === last, both: `${first} and ${last}` };
      };
      const onPhone = await edges();
      record(
        'the last figures sit as far from the edge as the places',
        onPhone.even,
        onPhone.both
      );
      await phone.setViewportSize({ width: 900, height: 844 });
      const onTablet = await edges();
      record('and so they do on a tablet', onTablet.even, onTablet.both);
      await phone.setViewportSize({ width: 390, height: 844 });
      const pans = await phone.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('the page does not pan sideways', pans <= 0, `${pans}px over`);
      const scrolls = await small.evaluate(
        element =>
          element.parentElement.scrollWidth - element.parentElement.clientWidth
      );
      record('the table fits its box', scrolls <= 0, `${scrolls}px over`);
      await phone.setViewportSize({ width: 320, height: 640 });
      const narrow = phone.getByRole('table', { name: 'Under 12 standings' });
      const room = await narrow
        .locator('.league-name-words')
        .first()
        .evaluate(words => Math.round(words.getBoundingClientRect().width));
      record(
        'the narrowest phone keeps room for a name',
        room >= 40,
        `${room}px`
      );
      const wide = await phone.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record(
        'there the table scrolls in its box, not the page',
        wide <= 0,
        `${wide}px over`
      );
      await phone.close();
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
