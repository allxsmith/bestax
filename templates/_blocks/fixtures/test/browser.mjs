/**
 * The fixtures, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:fixtures`):
 *
 *   list     a day's list is named by its heading, a played game says who
 *            won and draws the loser lighter, a tie marks nobody, and a game
 *            to come shows the word between its teams or its status
 *   row      from a desktop up a fixture is one row with the home team's
 *            mark nearest the score, and a stacked list stacks anyway
 *   phone    a phone stacks each fixture and the page doesn't pan sideways,
 *            and a tablet shows every name whole
 *   states   names, scores and venues link where the template says, a day
 *            with no games shows what it's given, and a day off is its head
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = ['list', 'row', 'phone', 'states'];

const QUARTERS = 'Quarterfinals · Monday, December 14';

// Where a fixture's pieces sit: each one's box, by its class.
const boxes = item =>
  item.evaluate(element => {
    const box = selector => {
      const rect = element.querySelector(selector).getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      };
    };
    return {
      when: box('.league-fixture-when'),
      homeMark: box('.is-home .league-mark'),
      homeName: box('.is-home .league-fixture-name'),
      score: box('.league-fixture-score'),
      away: box('.is-away'),
      venue: box('.league-fixture-venue'),
    };
  });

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
    const quarters = desktop.getByRole('list', { name: QUARTERS });
    await quarters.waitFor();
    const weight = locator =>
      locator.evaluate(element => Number(getComputedStyle(element).fontWeight));

    if (scenarios.includes('list')) {
      const record = recorder('list');
      const games = quarters.getByRole('listitem');
      record(
        'a day lists its games under its heading',
        (await games.count()) === 4 &&
          (await desktop
            .getByRole('heading', { level: 2, name: QUARTERS })
            .count()) === 1
      );
      const second = games.nth(1);
      const home = await second.locator('.is-home').textContent();
      const away = await second.locator('.is-away').textContent();
      record(
        'a played game says who won',
        away.endsWith('Woodchucks, won') && home.endsWith('Hole Patrol'),
        `${home} / ${away}`
      );
      const winner = await weight(
        second.locator('.is-away .league-fixture-name')
      );
      const loser = await weight(
        second.locator('.is-home .league-fixture-name')
      );
      record(
        'the winner is heavier than the loser',
        winner >= 600 && loser < 600,
        `${winner} against ${loser}`
      );
      const score = await second.locator('.league-fixture-score').textContent();
      record(
        'a score reads with its teams, under its status',
        score.includes('Hole Patrol 1, Woodchucks 2') &&
          score.endsWith('Final'),
        score
      );
      record(
        'a late game carries its warning',
        await games.nth(3).getByText('after a snow delay').isVisible()
      );
      const tie = desktop
        .getByRole('list', { name: 'Saturday, December 12' })
        .getByRole('listitem')
        .nth(2);
      const tied = await tie
        .locator('.league-fixture-name')
        .evaluateAll(names =>
          names.map(name => Number(getComputedStyle(name).fontWeight))
        );
      record(
        'a tie marks nobody',
        tied.every(value => value < 600) &&
          !(await tie.textContent()).includes('won'),
        tied.join(', ')
      );
      const coming = desktop
        .getByRole('list', { name: 'Playoffs · Thursday, December 17' })
        .getByRole('listitem')
        .first();
      const between = await coming.locator('.league-fixture-score').innerText();
      const both = await coming
        .locator('.league-fixture-name')
        .evaluateAll(names =>
          names.map(name => Number(getComputedStyle(name).fontWeight))
        );
      record(
        'a game to come has "vs" between two semibold names',
        between.trim() === 'vs' && both.every(value => value >= 600),
        `${between.trim()} ${both.join(', ')}`
      );
      const weekend = desktop
        .getByRole('list', { name: 'This weekend' })
        .getByRole('listitem');
      const word = await weekend
        .first()
        .locator('.league-fixture-score')
        .innerText();
      const status = await weekend
        .nth(2)
        .locator('.league-fixture-score')
        .innerText();
      record(
        "a league's own word, and a status in its place",
        word.trim() === 'at' && status.trim() === 'Postponed',
        `${word.trim()} / ${status.trim()}`
      );
    }

    if (scenarios.includes('row')) {
      const record = recorder('row');
      const row = await boxes(quarters.getByRole('listitem').first());
      record(
        'a fixture is one row from a desktop up',
        row.when.right <= row.homeName.left &&
          row.away.right <= row.venue.left &&
          row.venue.top < row.away.bottom,
        JSON.stringify(row.venue)
      );
      record(
        "the home team's mark is nearest the score",
        row.homeName.right <= row.homeMark.left &&
          row.homeMark.right <= row.score.left
      );
      const centers = await quarters
        .locator('.league-fixture-score')
        .evaluateAll(cells =>
          cells.map(cell => {
            const rect = cell.getBoundingClientRect();
            return Math.round(rect.left + rect.width / 2);
          })
        );
      record(
        'every score sits under the one above',
        new Set(centers).size === 1,
        centers.join(', ')
      );
      const stacked = await boxes(
        desktop
          .getByRole('list', { name: 'This weekend' })
          .getByRole('listitem')
          .first()
      );
      record(
        "a class of the template's joins the block's own",
        (await desktop
          .locator('.preview-weekend.league-fixtures.is-stacked')
          .count()) === 1
      );
      record(
        'a stacked list stacks at a desktop width',
        stacked.venue.top >= stacked.away.bottom &&
          stacked.homeMark.right <= stacked.homeName.left,
        JSON.stringify(stacked.venue)
      );
      // The list's own width decides, not the window's.
      const list = desktop.locator('.league-fixtures', { has: quarters });
      await list.evaluate(box => (box.style.width = '560px'));
      const narrow = await boxes(quarters.getByRole('listitem').first());
      const cut = await quarters
        .locator('.league-fixture-name')
        .evaluateAll(names =>
          names
            .filter(name => name.scrollWidth > name.clientWidth)
            .map(name => name.textContent)
        );
      record(
        'a list in a narrow column stacks on its own, its names whole',
        narrow.venue.top >= narrow.away.bottom && !cut.length,
        cut.join(', ')
      );
      await list.evaluate(box => (box.style.width = ''));
    }

    if (scenarios.includes('states')) {
      const record = recorder('states');
      const results = desktop.getByRole('list', {
        name: 'Saturday, December 12',
      });
      record(
        "a league's names link",
        (await results
          .getByRole('link', { name: 'Kettle Bend Herons', exact: true })
          .getAttribute('href')) === '#herons'
      );
      record(
        'a score links to its game',
        (await results
          .getByRole('link', {
            name: 'Silverpine Moose 3, Kettle Bend Herons 4',
          })
          .getAttribute('href')) === '#g38'
      );
      record(
        'a venue links',
        (await results
          .getByRole('link', { name: 'Rimeford Memorial Arena' })
          .getAttribute('href')) === '#rinks'
      );
      record(
        'without a render prop a venue is plain text',
        (await quarters.getByRole('link').count()) === 0 &&
          (await quarters.getByText('Clovermead Grange Hall').count()) === 4
      );
      record(
        'a day with no games shows what it is given',
        (await desktop.getByText('No games', { exact: true }).isVisible()) &&
          (await desktop
            .getByRole('list', { name: 'Sunday, December 20' })
            .count()) === 0
      );
      record(
        'a day off is its head alone',
        (await desktop
          .getByRole('heading', { level: 3, name: 'December 27 to 29' })
          .isVisible()) &&
          (await desktop
            .getByText('Every team plays the Holiday Cup')
            .isVisible()) &&
          (await desktop
            .getByRole('list', { name: 'December 27 to 29' })
            .count()) === 0
      );
    }
    await desktop.close();

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const phone = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await phone.goto(url);
      const small = phone.getByRole('list', { name: QUARTERS });
      await small.waitFor();
      const row = await boxes(small.getByRole('listitem').first());
      record(
        'a phone stacks a fixture',
        row.when.bottom <= row.homeName.top &&
          row.homeName.bottom <= row.away.top &&
          row.away.bottom <= row.venue.top,
        JSON.stringify(row.venue)
      );
      record(
        'the score sits beside both teams, the mark before the name',
        row.score.left >= row.homeName.right &&
          row.score.top <= row.homeName.bottom &&
          row.score.bottom >= row.away.top &&
          row.homeMark.right <= row.homeName.left
      );
      for (const scheme of ['light', 'dark']) {
        await phone.emulateMedia({ colorScheme: scheme });
        const pans = await phone.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        record(
          `the page does not pan sideways (${scheme})`,
          pans <= 0,
          `${pans}px over`
        );
      }
      for (const width of [769, 1024]) {
        await phone.setViewportSize({ width, height: 900 });
        const cut = await phone
          .getByRole('list', { name: QUARTERS })
          .locator('.league-fixture-name')
          .evaluateAll(names =>
            names
              .filter(name => name.scrollWidth > name.clientWidth)
              .map(name => name.textContent)
          );
        record(
          `every name is whole at ${width}px`,
          cut.length === 0,
          cut.join(', ')
        );
      }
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
