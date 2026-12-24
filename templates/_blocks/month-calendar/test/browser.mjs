/**
 * The month calendar in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:month-calendar`):
 * the weeks a month fills, a longer event's bar in one straight line, the
 * days' words for a screen reader, the chips, the arrows, the events past a
 * day's room, and the phone's list.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = [
  'grid',
  'spans',
  'filter',
  'months',
  'more',
  'week',
  'days',
  'phone',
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
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    recorder('runner')(
      `the scenarios asked for exist: ${unknown.join(', ')}`,
      false
    );
    return results;
  }
  const browser = await playwright.chromium.launch();
  const open = async (width = 1280) => {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      locale: 'en-US',
      reducedMotion: 'reduce',
    });
    await page.goto(url);
    await page.getByRole('table').first().waitFor({ state: 'attached' });
    return page;
  };
  const day = (page, date) =>
    page.locator('td', { has: page.locator(`time[datetime="${date}"]`) });
  const steps = {
    async grid(page, record) {
      const rows = page.locator('tbody tr');
      record('December 2026 fills five weeks', (await rows.count()) === 5);
      const from = await page
        .locator('td time')
        .first()
        .getAttribute('datetime');
      const to = await page.locator('td time').last().getAttribute('datetime');
      record(
        'the weeks run from Sunday to Saturday, past the month at both ends',
        from === '2026-11-29' && to === '2027-01-02',
        `${from} to ${to}`
      );
      record(
        'one day is marked as today',
        (await page.locator('td[aria-current="date"]').count()) === 1 &&
          (await day(page, '2026-12-16').getAttribute('aria-current')) ===
            'date'
      );
      record(
        'a day says its date in words',
        /December 16/.test(await day(page, '2026-12-16').innerText())
      );
      record(
        'a moved and a canceled event say so in words',
        /Moved: Hand building, was 6:00 PM/.test(
          await day(page, '2026-12-16').textContent()
        ) &&
          /Canceled: Throwing big bowls/.test(
            await day(page, '2026-12-17').textContent()
          )
      );
    },
    async spans(page, record) {
      const bars = await page.evaluate(() =>
        ['2026-12-10', '2026-12-11', '2026-12-12'].map(date => {
          const cell = document
            .querySelector(`time[datetime="${date}"]`)
            .closest('td');
          const bar = [...cell.querySelectorAll('.month-calendar-event')].find(
            one => one.textContent.includes('Winter pot show')
          );
          const { top, left, right } = bar.getBoundingClientRect();
          return { top, left, right };
        })
      );
      record(
        'a bar keeps one line across its days',
        bars.every(bar => Math.abs(bar.top - bars[0].top) < 0.5),
        JSON.stringify(bars)
      );
      record(
        'and has no break between them',
        bars.slice(1).every((bar, k) => bar.left <= bars[k].right + 0.5),
        JSON.stringify(bars)
      );
      record(
        'every day of the bar names its event',
        /Winter pot show/.test(await day(page, '2026-12-15').textContent())
      );
      record(
        'a bar runs on into the next month',
        /Winter break/.test(await day(page, '2027-01-01').textContent()) &&
          !/Winter break/.test(await day(page, '2027-01-02').textContent())
      );
    },
    async filter(page, record) {
      const chip = page.getByRole('button', { name: 'Shows' });
      record(
        'every kind starts on show',
        (await chip.getAttribute('aria-pressed')) === 'true'
      );
      await chip.click();
      record(
        'a chip takes its kind off the month, and only its kind',
        (await page.locator('td', { hasText: 'Winter pot show' }).count()) ===
          0 &&
          (await page.locator('td', { hasText: 'Winter break' }).count()) > 0
      );
      await chip.click();
      record(
        'and puts it back',
        (await page.locator('td', { hasText: 'Winter pot show' }).count()) === 6
      );
    },
    async months(page, record) {
      await page.getByRole('button', { name: 'January', exact: true }).click();
      record(
        'the arrow, named for its month, goes to it',
        await page.getByRole('heading', { name: 'January 2027' }).isVisible()
      );
      record(
        'January 2027 fills six weeks',
        (await page.locator('tbody tr').count()) === 6
      );
      await page.getByRole('button', { name: 'Today' }).click();
      record(
        'Today comes back to the month with today in it',
        await page.getByRole('heading', { name: 'December 2026' }).isVisible()
      );
    },
    async more(page, record) {
      const cell = day(page, '2026-12-12');
      const button = cell.getByRole('button', { name: /on December 12/ });
      record(
        'a full day counts what it leaves out',
        (await button.innerText()) === '+2 more' &&
          (await button.getAttribute('aria-expanded')) === 'false',
        await button.innerText()
      );
      await button.click();
      record(
        'and shows it',
        (await cell.locator('.month-calendar-event').count()) === 5
      );
    },
    async week(page, record) {
      await page.getByRole('button', { name: 'January', exact: true }).click();
      const alone = day(page, '2027-01-06');
      record(
        "a day with room shows its event, whatever lane it's in",
        (await alone.getByRole('button', { name: /more/ }).count()) === 0 &&
          (await alone.locator('.month-calendar-event').count()) === 1
      );
      const visibly = date =>
        page.evaluate(at => {
          const cell = document
            .querySelector(`time[datetime="${at}"]`)
            .closest('td');
          return [...cell.querySelectorAll('.month-calendar-event')].map(bar =>
            [...bar.childNodes]
              .filter(node => !node.classList?.contains('is-sr-only'))
              .map(node => node.textContent)
              .join('')
          );
        }, date);
      record(
        'with its name on the first piece that shows',
        (await visibly('2027-01-06')).includes('Open studio') &&
          !(await visibly('2027-01-07')).includes('Open studio')
      );
      await day(page, '2027-01-05')
        .getByRole('button', { name: '+1 more on January 5' })
        .click();
      record(
        'and on its first day once the week is open',
        (await visibly('2027-01-05')).includes('Open studio') &&
          !(await visibly('2027-01-06')).includes('Open studio')
      );
      await page.goto(`${url}?locale=de`);
      record(
        "the week starts on the locale's day",
        (await page.locator('td time').first().getAttribute('datetime')) ===
          '2026-11-30' && (await page.getByText('Dezember 2026').count()) > 0
      );
      // Friday the 11th to Sunday the 13th.
      const shaded = () =>
        page.evaluate(() =>
          ['2026-12-11', '2026-12-12', '2026-12-13'].map(at =>
            document
              .querySelector(`time[datetime="${at}"]`)
              .closest('td')
              .classList.contains('is-weekend')
          )
        );
      const german = await shaded();
      await page.goto(`${url}?locale=ar-EG`);
      await page.locator('td time').first().waitFor();
      const egyptian = await shaded();
      record(
        "and its weekend is the locale's",
        german.join() === 'false,true,true' &&
          egyptian.join() === 'true,true,false',
        `${german} and ${egyptian}`
      );
    },
    async days(page, record) {
      const number = day(page, '2026-12-09').getByRole('button', {
        name: 'December 9',
      });
      await number.click();
      record(
        'a click on a day picks it, and only it',
        (await number.getAttribute('aria-pressed')) === 'true' &&
          (await page.locator('td.is-selected').count()) === 1
      );
      record(
        'an event with a page of its own links to it',
        (await day(page, '2026-12-02')
          .getByRole('link', { name: 'Glazing night' })
          .getAttribute('href')) === '/classes/glazing'
      );
      record(
        'a day says when and where its event is',
        /Glazing night, 6:00 PM, Kiln room/.test(
          await day(page, '2026-12-02').textContent()
        )
      );
    },
    async phone(page, record) {
      const list = page.getByRole('list', { name: 'December 2026' });
      record('a phone lists the month under it', await list.isVisible());
      const items = await list.getByRole('listitem').allInnerTexts();
      record(
        'with a longer event once, in order of its first day',
        items.length === 11 &&
          /Glazing night/.test(items[0]) &&
          /Winter break/.test(items[10]) &&
          /Through Friday, January 1/.test(items[10]),
        items[10]
      );
      const wide = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record(
        'a day names its events for a screen reader',
        /Potter.s talk, .*Raku firing/.test(
          await day(page, '2026-12-12')
            .locator('.month-calendar-dots')
            .textContent()
        )
      );
      record('and nothing pans sideways', wide <= 0, `${wide}px`);
      // A kind with a long name, such as a school's "Early release".
      const card = list.getByRole('listitem').first();
      const room = await card.evaluate(node => {
        const tag = node.querySelector('.tag');
        const was = tag.textContent;
        tag.textContent = 'Early release';
        const box = node.firstElementChild;
        box.style.width = '232px';
        const over =
          tag.getBoundingClientRect().right - box.getBoundingClientRect().right;
        const lower =
          tag.getBoundingClientRect().top -
          tag.previousElementSibling.getBoundingClientRect().bottom;
        box.style.width = '';
        tag.textContent = was;
        return { over, lower };
      });
      record(
        'a long tag goes under the words in a narrow card, and stays in it',
        room.over < 0 && room.lower >= 0,
        JSON.stringify(room)
      );
      record(
        'the pills stay off it',
        (await page.locator('.month-calendar-event:visible').count()) === 0
      );
      // Spaced letters stand in for a page whose titles are in a wide font.
      const heading = page.getByRole('heading', { name: /2026$/ });
      await heading.evaluate(node => {
        node.style.letterSpacing = '0.15em';
      });
      for (const [month, width] of [
        ['December', 320],
        ['December', 390],
        ['September', 320],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        if (month === 'September')
          for (const back of ['November', 'October', month])
            await page.getByRole('button', { name: back, exact: true }).click();
        const seen = await heading.evaluate(node => {
          const text = node.firstChild;
          const end = text.data.indexOf(' ');
          const word = document.createRange();
          word.setStart(text, 0);
          word.setEnd(text, end);
          return {
            word: text.data.slice(0, end),
            lines: word.getClientRects().length,
            over:
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          };
        });
        record(
          `${month} in wide letters stays whole at ${width}px, and on the page`,
          seen.word === month && seen.lines === 1 && seen.over <= 0,
          JSON.stringify(seen)
        );
      }
    },
  };
  try {
    for (const name of scenarios) {
      const record = recorder(name);
      const page = await open(name === 'phone' ? 390 : 1280);
      try {
        await steps[name](page, record);
      } catch (error) {
        record('a step threw', false, String(error?.message ?? error));
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
