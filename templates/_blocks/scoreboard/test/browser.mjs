/**
 * The scoreboard, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:scoreboard`):
 *
 *   head     the score reads with its teams, the winner alone wears the
 *            tag, a game still on has no winner, a game to come shows "vs"
 *            in the score's place, and the head mirrors round the score
 *   lines    the line score is a named table, a team heads each row, and
 *            the last column is the total, bold on a tint
 *   phone    a phone puts each mark over its name, keeps the mark alone in
 *            the line score, and the page doesn't pan sideways
 *   states   the hidden heading is there for a screen reader, names and
 *            facts link, and a game with no line score has no table
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = ['head', 'lines', 'phone', 'states'];

// Where a side's mark and words sit.
const side = (board, which) =>
  board.locator(`.league-scoreboard-side.is-${which}`).evaluate(element => {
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
      mark: box('.league-mark'),
      words: box('.league-scoreboard-words'),
      align: getComputedStyle(element).textAlign,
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
    const boards = desktop.locator('.league-scoreboard');
    await boards.first().waitFor();
    const [match, game, live, coming] = [0, 1, 2, 3].map(k => boards.nth(k));

    if (scenarios.includes('head')) {
      const record = recorder('head');
      const score = await match
        .locator('.league-scoreboard-score')
        .textContent();
      record(
        'the score reads with its teams',
        score.endsWith('Bag Dads 2, Slide Rules 1'),
        score
      );
      const home = await match.locator('.is-home').innerText();
      const away = await match.locator('.is-away').innerText();
      record(
        'the winner alone wears the tag',
        home.includes('Won') && !away.includes('Won'),
        `${home.replaceAll('\n', ' ')} / ${away.replaceAll('\n', ' ')}`
      );
      record(
        'the score has its label and its status under it',
        (await match.getByText('Games', { exact: true }).first().isVisible()) &&
          (await match.getByText('Final', { exact: true }).isVisible())
      );
      record(
        'a game still on shows its score and has no winner',
        (await live.locator('.league-scoreboard-score').count()) === 1 &&
          (await live.getByText('Won').count()) === 0 &&
          (await live.getByText('Live', { exact: true }).isVisible())
      );
      const head = await coming.locator('.league-scoreboard-head').innerText();
      record(
        'a game to come shows "vs" and its status, and no score',
        (await coming.locator('.league-scoreboard-score').count()) === 0 &&
          (await coming.getByText('vs', { exact: true }).isVisible()) &&
          head.includes('Tomorrow, 7:00 PM') &&
          !head.includes('Won'),
        head.replaceAll('\n', ' ')
      );
      const left = await side(match, 'home');
      const right = await side(match, 'away');
      const middle = await match
        .locator('.league-scoreboard-score')
        .evaluate(element => {
          const rect = element.getBoundingClientRect();
          return { left: rect.left, right: rect.right };
        });
      record(
        'the head mirrors round the score',
        left.mark.right <= left.words.left &&
          left.words.right <= middle.left &&
          middle.right <= right.words.left &&
          right.words.right <= right.mark.left &&
          left.align === 'start' &&
          right.align === 'end',
        `${left.align} / ${right.align}`
      );
      // Right to left, the whole head turns over: the marks stay outside, and
      // a name starts at the side its mark is on.
      const turned = await desktop.evaluate(() => {
        document.documentElement.dir = 'rtl';
        const head = document.querySelector('.league-scoreboard-head');
        const found = ['is-home', 'is-away'].map(name => {
          const box = head.querySelector(`.${name}`);
          const mark = box
            .querySelector('.league-mark')
            .getBoundingClientRect();
          const words = box
            .querySelector('.league-scoreboard-words')
            .getBoundingClientRect();
          return {
            markFirst: mark.left >= words.right,
            markLast: mark.right <= words.left,
            align: getComputedStyle(box).textAlign,
          };
        });
        document.documentElement.dir = '';
        return found;
      });
      record(
        'and turns over right to left, words and all',
        turned[0].markFirst &&
          turned[1].markLast &&
          turned[0].align === 'start' &&
          turned[1].align === 'end',
        JSON.stringify(turned)
      );
      const facts = await match
        .getByRole('list')
        .getByRole('listitem')
        .allInnerTexts();
      record(
        'the facts are a list',
        facts.length === 4 && facts[1].trim() === 'Clovermead Grange Hall',
        facts.map(fact => fact.trim()).join(' | ')
      );
    }

    if (scenarios.includes('lines')) {
      const record = recorder('lines');
      const table = desktop.getByRole('table', {
        name: 'Herons at Moose, by period',
      });
      const heads = await table.getByRole('rowheader').allInnerTexts();
      record(
        'a team heads each row by name',
        heads.map(head => head.trim().split('\n').pop()).join(',') ===
          'Kettle Bend Herons,Silverpine Moose',
        heads.join(',').replaceAll('\n', ' ')
      );
      const weights = await table
        .locator('tbody th .league-name-words > *')
        .evaluateAll(names =>
          names.map(name => Number(getComputedStyle(name).fontWeight))
        );
      record(
        'the row that won is heavier',
        weights[0] >= 600 && weights[1] < 600,
        weights.join(', ')
      );
      const last = await table
        .locator('tbody tr')
        .first()
        .evaluate(row => {
          const cells = [...row.querySelectorAll('td')];
          const style = cell => ({
            text: cell.textContent,
            tint: getComputedStyle(cell).backgroundColor,
            weight: Number(
              getComputedStyle(cell.firstElementChild ?? cell).fontWeight
            ),
          });
          return { first: style(cells[0]), total: style(cells.at(-1)) };
        });
      record(
        'the last column is the total, bold on a tint',
        last.total.text === '4' &&
          last.total.weight >= 700 &&
          last.first.weight < 700 &&
          last.total.tint !== last.first.tint,
        JSON.stringify(last)
      );
      const tinted = await table
        .locator('thead th')
        .last()
        .evaluate(cell => cell.classList.contains('league-scoreboard-total'));
      record("the total's heading is on the tint too", tinted);
    }

    if (scenarios.includes('states')) {
      const record = recorder('states');
      record(
        "a class of the template's joins the block's own",
        (await desktop.locator('.preview-live.league-scoreboard').count()) === 1
      );
      const title = desktop.getByRole('heading', {
        level: 1,
        name: 'Bag Dads against Slide Rules',
      });
      const size = await title.evaluate(element => {
        const rect = element.getBoundingClientRect();
        return Math.max(rect.width, rect.height);
      });
      record(
        'the hidden heading is there for a screen reader alone',
        size <= 1,
        `${size}px`
      );
      record(
        'a board without a title has no heading',
        (await game.getByRole('heading').count()) === 0
      );
      record(
        "a league's names link in the head",
        (await game
          .locator('.league-scoreboard-head')
          .getByRole('link', { name: 'Kettle Bend Herons' })
          .getAttribute('href')) === '#herons'
      );
      record(
        'a fact can link',
        (await game
          .getByRole('link', { name: 'Silverpine Ice Center, Sheet A' })
          .getAttribute('href')) === '#rinks'
      );
      record(
        'a game with no line score has no table',
        (await coming.getByRole('table').count()) === 0 &&
          (await live.getByRole('table').count()) === 1
      );
    }
    await desktop.close();

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const phone = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await phone.goto(url);
      const small = phone.locator('.league-scoreboard').first();
      await small.waitFor();
      const left = await side(small, 'home');
      const right = await side(small, 'away');
      record(
        'a phone puts each mark over its name, centered',
        left.mark.bottom <= left.words.top &&
          right.mark.bottom <= right.words.top &&
          left.align === 'center' &&
          right.align === 'center',
        `${left.align} / ${right.align}`
      );
      const row = small.getByRole('rowheader').first();
      record(
        'the line score keeps the mark alone, and still says the name',
        (await row
          .locator('.league-mark')
          .filter({ visible: true })
          .count()) === 1 &&
          (await row
            .locator('.league-name')
            .filter({ visible: true })
            .count()) === 0 &&
          (await row.innerText()).includes('Bag Dads'),
        (await row.innerText()).replaceAll('\n', ' ')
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
      const inside = await phone
        .locator('.league-scoreboard-head')
        .evaluateAll(heads =>
          heads.map(head => head.scrollWidth - head.clientWidth)
        );
      record(
        'every head fits its box',
        inside.every(over => over <= 0),
        inside.join(', ')
      );
      const tables = await phone
        .locator('.league-scoreboard-lines')
        .evaluateAll(all =>
          all.map(
            table =>
              table.parentElement.scrollWidth - table.parentElement.clientWidth
          )
        );
      record(
        'every line score fits its box',
        tables.every(over => over <= 0),
        tables.join(', ')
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
