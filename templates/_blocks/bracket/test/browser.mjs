/**
 * The bracket, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:bracket`):
 *
 *   bracket  the rounds are named columns that halve, a winner says so and
 *            a loser is faint, an empty slot says what it waits for, a live
 *            match says so, and the lines meet the next match at its middle
 *   tablet   a bracket too wide for a tablet scrolls in its own named box,
 *            and the page doesn't pan sideways
 *   phone    a phone shows tabs, opens on the round it's given, changes
 *            round on a tab, keeps the champion, cuts a long name short, and
 *            the page doesn't pan sideways
 *   states   a league's names link, a score links where it's rendered, and
 *            a single match stands with no champion
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = ['bracket', 'tablet', 'phone', 'states'];

const middle = async card => {
  const box = await card.boundingBox();
  return box.y + box.height / 2;
};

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
    const quarters = desktop.getByRole('region', { name: 'Quarterfinals' });
    await quarters.waitFor();
    const semis = desktop.getByRole('region', {
      name: 'Semifinals',
      exact: true,
    });
    const final = desktop.getByRole('region', { name: 'Final', exact: true });

    if (scenarios.includes('bracket')) {
      const record = recorder('bracket');
      const counts = [
        await quarters.first().getByRole('listitem').count(),
        await semis.first().getByRole('listitem').count(),
        await final.first().getByRole('listitem').count(),
      ];
      record(
        'the rounds halve, each a named column',
        counts.join(',') === '4,2,1',
        counts.join(',')
      );
      record(
        'a round says when it is played',
        await quarters
          .first()
          .getByText('Monday, December 14, 7:00 PM · Clovermead Grange Hall')
          .isVisible()
      );
      const first = quarters.first().getByRole('listitem').first();
      const sides = first.locator('.league-bracket-slot');
      const words = (await sides.allInnerTexts()).map(text =>
        text.split('\n').join(' ')
      );
      record(
        'a winner says so, and a loser does not',
        words[0] === 'M1 BD Bag Dads 2 Winner' &&
          words[1] === 'G4 SA Sack Attack 0',
        words.join(' / ')
      );
      const looks = await sides.evaluateAll(rows =>
        rows.map(row => ({
          weight: getComputedStyle(row.querySelector('.league-bracket-name'))
            .fontWeight,
          mark: getComputedStyle(row.querySelector('.league-mark')).opacity,
          tinted: getComputedStyle(row).backgroundColor !== 'rgba(0, 0, 0, 0)',
        }))
      );
      record(
        'the winner is bold on a tinted row, the loser faint on a plain one',
        looks[0].weight === '700' &&
          looks[0].mark === '1' &&
          looks[0].tinted &&
          looks[1].weight === '400' &&
          looks[1].mark === '0.5' &&
          !looks[1].tinted,
        JSON.stringify(looks)
      );
      const waiting = final.first().getByText('Winner of semifinal 1');
      record(
        'an empty slot says what it waits for, in italics',
        (await waiting.evaluate(
          element => getComputedStyle(element).fontStyle
        )) === 'italic'
      );
      const live = (
        await semis.first().locator('.league-bracket-note').allTextContents()
      ).map(text => text.replace(/\s+/g, ' ').trim());
      record(
        'a live match says so, and only it',
        live[0] === 'Live Boards 1 & 2 · game 2' &&
          live[1] === 'Boards 3 & 4 · 7:00 PM',
        live.join(' / ')
      );
      const cards = round => round.first().locator('.league-bracket-card');
      const pair =
        ((await middle(cards(quarters).nth(0))) +
          (await middle(cards(quarters).nth(1)))) /
        2;
      const fed = await middle(cards(semis).nth(0));
      record(
        'a pair meets level with the middle of the match it feeds',
        Math.abs(pair - fed) <= 1,
        `${pair} against ${fed}`
      );
      const lines = await desktop.evaluate(() => {
        const line = (round, pseudo) => {
          const style = getComputedStyle(
            document
              .querySelectorAll('.league-bracket-round')
              [round].querySelector('.league-bracket-tie'),
            pseudo
          );
          return style.content === 'none'
            ? 'none'
            : `${style.borderTopWidth} ${style.borderRightWidth}`;
        };
        return [
          line(0, '::before'),
          line(0, '::after'),
          line(1, '::before'),
          line(2, '::after'),
        ];
      });
      record(
        'lines join the rounds, with none before the first or after the last',
        lines.join(',') === 'none,2px 2px,2px 0px,none',
        lines.join(',')
      );
      // A long note on the first match of the busiest round, which has no
      // spare room of its own.
      const long = await quarters.first().evaluate(round => {
        const tie = round.querySelector('.league-bracket-tie');
        const match = tie.querySelector('.league-bracket-match');
        const note = document.createElement('p');
        note.className = 'league-bracket-note is-size-7';
        note.textContent =
          'Saturday, November 28, 2:00 PM · Sheet B, by the far door · after overtime and a shootout';
        match.querySelector('.league-bracket-note')?.remove();
        match.prepend(note);
        const at = element => element.getBoundingClientRect();
        const cards = [...round.querySelectorAll('.league-bracket-card')].map(
          card => at(card).top + at(card).height / 2
        );
        return {
          lines: Math.round(
            at(note).height / parseFloat(getComputedStyle(note).lineHeight)
          ),
          room: at(note).top - at(round.firstElementChild).bottom,
          steps: cards.slice(1).map((card, k) => Math.round(card - cards[k])),
        };
      });
      const joined =
        ((await middle(cards(quarters).nth(0))) +
          (await middle(cards(quarters).nth(1)))) /
        2;
      const next = await middle(cards(semis).nth(0));
      record(
        "a long note stays under its round's date, and the lines still meet",
        long.lines > 1 &&
          long.room >= 0 &&
          new Set(long.steps).size === 1 &&
          Math.abs(joined - next) <= 1,
        `${JSON.stringify(long)}, ${joined} against ${next}`
      );
      record(
        'the champion has its column',
        (await desktop
          .getByRole('heading', { name: 'Champion', exact: true })
          .isVisible()) &&
          (await desktop
            .getByText('Fall champion')
            .filter({ visible: true })
            .count()) === 1
      );
      record(
        'the tabs wait for a phone',
        (await desktop.getByRole('tab').filter({ visible: true }).count()) === 0
      );
    }

    if (scenarios.includes('states')) {
      const record = recorder('states');
      const cup = desktop.getByRole('region', { name: 'Final', exact: true });
      record(
        "a league's names link",
        (await cup
          .nth(1)
          .getByRole('link', { name: 'Kettle Bend Herons' })
          .getAttribute('href')) === '#herons'
      );
      record(
        'a score links where it is rendered',
        (await cup
          .nth(1)
          .getByRole('link', { name: '3', exact: true })
          .getAttribute('href')) === '#game-cup-f'
      );
      record(
        "the champion's heading says its own words",
        await desktop
          .getByRole('heading', { name: 'Cup winner', exact: true })
          .isVisible()
      );
      const decider = desktop.getByRole('region', { name: 'Decider' });
      const alone = await decider.evaluate(
        round => round.parentElement.children.length
      );
      record(
        'a single match stands with no champion and no lines',
        (await decider.getByRole('listitem').count()) === 1 &&
          alone === 1 &&
          (await decider
            .getByRole('listitem')
            .evaluate(
              tie =>
                getComputedStyle(tie, '::after').content +
                getComputedStyle(tie, '::before').content
            )) === 'nonenone',
        `${alone} columns`
      );
    }

    if (scenarios.includes('bracket')) {
      const record = recorder('bracket');
      const turned = await desktop.evaluate(() => {
        document.documentElement.dir = 'rtl';
        const [one, two] = document.querySelectorAll('.league-bracket-round');
        const tie = round => round.querySelector('.league-bracket-tie');
        const after = getComputedStyle(tie(one), '::after');
        const before = getComputedStyle(tie(two), '::before');
        const caret = document.querySelector('.league-bracket-caret');
        return {
          order:
            one.getBoundingClientRect().left > two.getBoundingClientRect().left,
          after: [after.right, after.borderLeftWidth, after.borderRightWidth],
          before: before.left,
          width: [tie(one), tie(two)].map(
            element => `${element.getBoundingClientRect().width}px`
          ),
          caret: getComputedStyle(caret).transform,
        };
      });
      const level = (one, two) =>
        Math.abs(parseFloat(one) - parseFloat(two)) < 0.1;
      record(
        'right to left, the lines and the caret turn over',
        turned.order &&
          level(turned.after[0], turned.width[0]) &&
          turned.after[1] === '2px' &&
          turned.after[2] === '0px' &&
          level(turned.before, turned.width[1]) &&
          turned.caret === 'matrix(-1, 0, 0, 1, 0, 0)',
        JSON.stringify(turned)
      );
    }
    await desktop.close();

    if (scenarios.includes('tablet')) {
      const record = recorder('tablet');
      const tablet = await browser.newPage({
        viewport: { width: 800, height: 1000 },
      });
      await tablet.goto(url);
      const box = tablet.getByRole('region', { name: 'Fall playoffs bracket' });
      await box.waitFor();
      const starts = await box
        .locator('.league-bracket-matches')
        .evaluateAll(lists =>
          lists.map(list => Math.round(list.getBoundingClientRect().top))
        );
      const dates = await box
        .locator('.league-bracket-round > .block:first-child .title + *')
        .evaluateAll(all =>
          all.map(date => Math.round(date.getBoundingClientRect().height))
        );
      record(
        'the matches start level under a date of two lines',
        new Set(dates).size > 1 && new Set(starts).size === 1,
        `dates ${dates.join(', ')}, matches at ${starts.join(', ')}`
      );
      const wider = await tablet
        .locator('.league-bracket-match')
        .evaluateAll(matches =>
          matches
            .filter(match => match.querySelector('.league-bracket-note'))
            .map(match => {
              const note = match.querySelector('.league-bracket-note');
              return (
                note.getBoundingClientRect().right -
                match.getBoundingClientRect().right
              );
            })
        );
      record(
        'a note keeps to the width of its card',
        wider.length > 0 && wider.every(value => value <= 0.5),
        wider.join(', ')
      );
      const over = await box.evaluate(
        element => element.scrollWidth - element.clientWidth
      );
      record(
        'a bracket too wide scrolls in its own named box',
        over > 0 && (await box.getAttribute('tabindex')) === '0',
        `${over}px to scroll`
      );
      const pans = await tablet.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('the page does not pan sideways', pans <= 0, `${pans}px over`);
      const fits = await tablet
        .locator('.league-bracket')
        .nth(1)
        .locator('.scroll-area-viewport')
        .evaluate(element => element.scrollWidth - element.clientWidth);
      record('four teams fit a tablet', fits <= 0, `${fits}px over`);
      await tablet.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const phone = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await phone.goto(url);
      const tabs = phone.getByRole('tablist', {
        name: 'Fall playoffs bracket',
      });
      await tabs.waitFor();
      record(
        'a phone opens on the round it is given',
        (await tabs
          .getByRole('tab', { name: 'Semifinals' })
          .getAttribute('aria-selected')) === 'true' &&
          (await phone
            .getByRole('tabpanel', { name: 'Semifinals' })
            .first()
            .getByRole('listitem')
            .count()) === 2
      );
      record(
        'left out, it opens on the first',
        (await phone
          .getByRole('tablist', { name: 'Harvest Cup bracket' })
          .getByRole('tab', { name: 'Semifinals' })
          .getAttribute('aria-selected')) === 'true'
      );
      record(
        'the columns wait for a tablet',
        (await phone.getByRole('region').filter({ visible: true }).count()) ===
          0
      );
      await tabs.getByRole('tab', { name: 'Quarterfinals' }).click();
      const panel = phone.getByRole('tabpanel', { name: 'Quarterfinals' });
      record(
        'a tab changes the round',
        (await panel.getByRole('listitem').count()) === 4 &&
          (await panel.getByText('Sack Attack').isVisible()) &&
          !(await phone.getByText('Boards 3 & 4 · 7:00 PM').last().isVisible())
      );
      const clipped = await panel
        .locator('.league-bracket-name')
        .evaluateAll(
          names =>
            names.filter(name => name.scrollWidth > name.clientWidth).length
        );
      record('a long name is cut short', clipped === 1, `${clipped} names cut`);
      record(
        'the champion sits under the rounds, with its heading',
        (await phone
          .getByText('Fall champion')
          .filter({ visible: true })
          .count()) === 1 &&
          (await phone
            .getByRole('heading', { name: 'Champion', exact: true })
            .count()) === 1
      );
      const pans = await phone.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('the page does not pan sideways', pans <= 0, `${pans}px over`);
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
