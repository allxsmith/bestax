/**
 * The reservation form in a real browser, against a build of its preview
 * (an invented bistro, shut on Mondays with every Saturday full), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:reservation-form`).
 * Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, window */

/** Widths from a narrow phone to a desktop. */
const WIDTHS = [320, 360, 390, 769, 1024];

/** The preview's seats, by title. */
const SEATS = ['Dining room', 'By the window', 'The garden'];

const reserve = page =>
  page.getByRole('button', { name: 'Reserve this table' });

const summary = page =>
  page.evaluate(() => {
    const heading = [...document.querySelectorAll('h2')].find(
      h => h.textContent === 'Your table'
    );
    return heading?.closest('.card')?.textContent ?? '';
  });

/** The next day after today that falls on `weekday` (0 is Sunday), as YYYY-MM-DD. */
function next(weekday) {
  const day = new Date();
  day.setDate(day.getDate() + 1);
  while (day.getDay() !== weekday) day.setDate(day.getDate() + 1);
  return [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, '0'),
    String(day.getDate()).padStart(2, '0'),
  ].join('-');
}

/** Pick an open Tuesday, its first free time, and the dining room. */
async function pickTable(page, url) {
  await page.goto(`${url}?day=${next(2)}`);
  const times = page.locator(
    '[aria-label="Open tables"] button:not([disabled])'
  );
  await times.first().click();
  const time = (await times.first().textContent())?.trim();
  await page.getByText('Dining room').first().click();
  return time;
}

const SCENARIOS = {
  // Before anything is picked, the summary says so and the button waits.
  async 'starts-empty'({ page, url, expect }) {
    await page.goto(url);
    expect(
      'empty summary',
      (await summary(page)).includes('Nothing picked yet')
    );
    expect('reserve waits', await reserve(page).isDisabled());
  },

  // A day, a time and a seat fill the summary, show the promise and free the button.
  async 'picks-fill-the-summary'({ page, url, expect }) {
    const time = await pickTable(page, url);
    const text = await summary(page);
    expect('party', text.includes('2 guests'), text);
    expect('time', Boolean(time) && text.includes(time), { time, text });
    expect('seat', text.includes('Dining room'), text);
    expect('promise', text.includes('No deposit'), text);
    expect('reserve ready', await reserve(page).isEnabled());
  },

  // A seat that is closed can't be picked.
  async 'a-closed-seat-is-disabled'({ page, url, expect }) {
    await page.goto(url);
    expect(
      'garden disabled',
      await page.getByRole('radio', { name: /The garden/ }).isDisabled()
    );
  },

  // Reserving with no details lists every problem, names each field and
  // moves focus to the first.
  async 'missing-details-are-named'({ page, url, expect }) {
    await pickTable(page, url);
    // The fields the check asks for are marked required before anyone sends.
    const required = await page.evaluate(() =>
      [...document.querySelectorAll('form :required')].map(el =>
        el.type === 'checkbox' ? 'policy' : el.labels?.[0]?.textContent?.trim()
      )
    );
    expect(
      'the needed fields are required',
      required.join() === 'First name,Last name,Email,Mobile phone,policy',
      required
    );
    await reserve(page).click();
    const alert = (await page.getByRole('alert').textContent()) ?? '';
    expect('five things', alert.includes('Five things need a look'), alert);
    expect(
      'policy asked for',
      alert.includes('Read the booking policy'),
      alert
    );
    const body = (await page.locator('form').textContent()) ?? '';
    expect('first name asked for', body.includes('Enter your first name'));
    expect(
      'summary says so',
      (await summary(page)).includes('Five things need a look in your details')
    );
    const focused = await page.evaluate(() =>
      document.activeElement?.getAttribute('aria-invalid')
    );
    expect('focus on a field that needs fixing', focused === 'true', {
      focused,
    });
    expect('not reserved', (await page.getByRole('status').count()) === 0);
  },

  // Enter in the first field that needs fixing keeps the focus there, so the
  // list has to be a new alert each time to be read out.
  async 'the-same-problems-are-read-out-again'({ page, url, expect }) {
    await pickTable(page, url);
    await page.evaluate(() => {
      window.alerts = 0;
      new window.MutationObserver(changes => {
        for (const { addedNodes } of changes)
          for (const node of addedNodes)
            if (node.nodeType === 1 && node.closest('[role="alert"]'))
              window.alerts += 1;
      }).observe(document.body, { childList: true, subtree: true });
    });
    const name = page.getByLabel('First name');
    for (const times of [1, 2]) {
      await name.press('Enter');
      const read = await page
        .waitForFunction(least => window.alerts >= least, times, {
          timeout: 5000,
        })
        .then(
          () => true,
          () => false
        );
      expect(`read out ${times === 1 ? 'once' : 'twice'}`, read);
    }
  },

  // A full day shows the template's waitlist and holds the button.
  async 'a-full-day-offers-the-waitlist'({ page, url, expect }) {
    await page.goto(`${url}?day=${next(6)}`);
    expect(
      'waitlist',
      await page.getByRole('button', { name: 'Join the waitlist' }).isVisible()
    );
    expect('summary says full', (await summary(page)).includes('Fully booked'));
    await page.getByText('Dining room').first().click();
    expect('reserve waits', await reserve(page).isDisabled());
  },

  // Section 1 is done once the party, day and time are, before any seat.
  async 'section-one-done-before-a-seat'({ page, url, expect }) {
    await page.goto(`${url}?day=${next(2)}`);
    await page
      .locator('[aria-label="Open tables"] button:not([disabled])')
      .first()
      .click();
    expect('step 1 done', await page.getByLabel('Step 1, done').isVisible());
    expect(
      'step 2 not done',
      await page.getByLabel('Step 2', { exact: true }).isVisible()
    );
  },

  // A table offered on a full day moves the form there, keeping the party.
  async 'a-full-day-picks-another-table-in-place'({ page, url, expect }) {
    await page.goto(`${url}?day=${next(6)}`);
    await page.getByRole('radio', { name: '4', exact: true }).click();
    await page.getByRole('button', { name: /^Sunday at/ }).click();
    const text = await summary(page);
    expect('party kept', text.includes('4 guests'), text);
    expect('moved to Sunday', text.includes('Sunday'), text);
    expect(
      'a time picked',
      !text.includes('Pick a time') && !text.includes('Fully booked'),
      text
    );
  },

  // A seat the party outgrows can't be picked, and a seat picked before the
  // party grew drops out of the summary.
  async 'a-seat-too-small-for-the-party'({ page, url, expect }) {
    await page.goto(url);
    await page.getByText('By the window').first().click();
    expect('fits two', (await summary(page)).includes('By the window'));
    await page.getByRole('radio', { name: '3', exact: true }).click();
    expect(
      'disabled for three',
      await page.getByRole('radio', { name: /By the window/ }).isDisabled()
    );
    expect('says why', await page.getByText('Up to 2 guests').isVisible());
    expect(
      'out of the summary',
      !(await summary(page)).includes('By the window'),
      await summary(page)
    );
  },

  // The waitlist's button doesn't send the reservation form.
  async 'the-waitlist-does-not-send-the-form'({ page, url, expect }) {
    await page.goto(`${url}?day=${next(6)}`);
    await page.getByRole('button', { name: 'Join the waitlist' }).click();
    expect('no problems shown', (await page.getByRole('alert').count()) === 0);
  },

  // A party too big for the form sees the template's word in place of the Calendar.
  async 'a-big-party-is-sent-elsewhere'({ page, url, expect }) {
    await page.goto(url);
    await page.getByRole('radio', { name: '7+' }).click();
    expect(
      'big party box',
      await page.getByText('For seven or more').isVisible()
    );
    expect('no calendar', (await page.locator('[role="grid"]').count()) === 0);
    expect('reserve waits', await reserve(page).isDisabled());
  },

  // A table picked on a page left open past its time is dropped when the
  // form is sent, and the form says so, through the day picker it shares
  // with the booking form.
  async 'a-table-the-clock-passed-is-dropped'({ page, url, expect }) {
    const [year, month, date] = next(2).split('-').map(Number);
    await page.clock.install({ time: new Date(year, month - 1, date, 15, 0) });
    await pickTable(page, url);
    await page.getByLabel('First name').fill('Robin');
    await page.getByLabel('Last name').fill('Hale');
    await page.getByLabel('Email').fill('robin@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-2200');
    await page.getByText('I agree to the booking policy').click();
    // Past the last table of the night.
    await page.clock.setSystemTime(new Date(year, month - 1, date, 21, 30));
    await reserve(page).click();
    // The page's own timers are the clock's, so wait on this side.
    await page.waitForTimeout(300);
    const focused = await page.evaluate(
      () => document.activeElement?.textContent ?? ''
    );
    expect('a table gone by is named', focused.includes('no longer open'), {
      focused,
    });
    expect('the time is dropped', await reserve(page).isDisabled());
    const statuses = await page.getByRole('status').allTextContents();
    expect(
      'not reserved',
      !statuses.some(text => text.includes('Reserved')),
      statuses
    );
    // The Calendar coming back after a big party's word leaves focus where
    // the guest put it, though the word is still there.
    await page.getByRole('radio', { name: '7+' }).click();
    await page.getByRole('radio', { name: '2', exact: true }).click();
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({
      focused: document.activeElement?.textContent ?? '',
      shown: document.body.textContent?.includes('no longer open'),
    }));
    expect(
      'focus stays on the party',
      !after.focused.includes('no longer open') && after.shown,
      after
    );
  },

  // With every detail in, the reservation goes to the template.
  async 'reserves-with-details'({ page, url, expect }) {
    await pickTable(page, url);
    await page.getByLabel('First name').fill('Robin');
    await page.getByLabel('Last name').fill('Hale');
    await page.getByLabel('Email').fill('robin@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-2200');
    await page.getByRole('button', { name: 'Gluten-free' }).click();
    await page.getByText('I agree to the booking policy').click();
    await reserve(page).click();
    const status = (await page.getByRole('status').first().textContent()) ?? '';
    expect(
      'reserved',
      status.includes('a table for 2') && status.includes('Robin'),
      status
    );
  },

  // On a phone and up, the seats stay inside their step card and the page
  // is no wider than the window, and each seat's title keeps one line, with
  // a tag that doesn't fit beside it on a line under it: the closed seat's,
  // and, for a party of 3, the small one's "Up to 2 guests".
  async 'the-seats-fit-their-card'({ page, url, expect }) {
    await page.goto(url);
    await reserve(page).waitFor();
    for (const [width, party] of [
      ...WIDTHS.map(width => [width, '2']),
      [320, '3'],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await page
        .getByRole('radiogroup', { name: 'Guests' })
        .getByRole('radio', { name: party, exact: true })
        .click();
      const fit = await page.evaluate(names => {
        // Where the step card's content ends: its right edge less its
        // padding, which nothing in it should reach into.
        const contentEdge = el => {
          const content = el.closest('.card-content');
          return (
            content.getBoundingClientRect().right -
            parseFloat(getComputedStyle(content).paddingRight)
          );
        };
        const lines = el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set(
            [...range.getClientRects()].map(rect => Math.round(rect.top))
          ).size;
        };
        const seats = [...document.querySelectorAll('label')].filter(label =>
          label.querySelector('input[type="radio"][name$="-seat"]')
        );
        return {
          window: document.documentElement.clientWidth,
          page: document.documentElement.scrollWidth,
          card: contentEdge(seats[0]),
          right: Math.max(...seats.map(s => s.getBoundingClientRect().right)),
          titles: seats.flatMap(seat =>
            [...seat.querySelectorAll('span')]
              .filter(
                span =>
                  !span.children.length &&
                  names.includes(span.textContent.trim())
              )
              .map(span => ({ title: span.textContent, lines: lines(span) }))
          ),
        };
      }, SEATS);
      expect(
        `the page is as wide as the window, ${width}`,
        fit.page <= fit.window,
        fit
      );
      expect(
        `the seats are inside their card, ${width}, party of ${party}`,
        fit.right <= fit.card + 0.5,
        fit
      );
      expect(
        `every seat's title is there, ${width}, party of ${party}`,
        fit.titles.length === SEATS.length,
        fit.titles
      );
      for (const { title, lines } of fit.titles)
        expect(
          `${title} is one line, ${width}, party of ${party}`,
          lines === 1,
          lines
        );
    }
  },

  // The default party sizes take one row inside their card at every width,
  // and a longer list (`?max=10`) wraps inside it rather than running past.
  async 'the-guests-keep-one-row'({ page, url, expect }) {
    for (const [query, oneRow] of [
      ['', true],
      ['?max=10', false],
    ]) {
      await page.goto(`${url}${query}`);
      await reserve(page).waitFor();
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const row = await page
          .getByRole('radiogroup', { name: 'Guests' })
          .evaluate(group => {
            const segments = [...group.querySelectorAll('[role="radio"]')].map(
              segment => segment.getBoundingClientRect()
            );
            const content = group.closest('.card-content');
            return {
              count: segments.length,
              rows: new Set(segments.map(s => Math.round(s.top))).size,
              right: Math.max(...segments.map(s => s.right)),
              card:
                content.getBoundingClientRect().right -
                parseFloat(getComputedStyle(content).paddingRight),
              page: document.documentElement.scrollWidth,
              window: document.documentElement.clientWidth,
            };
          });
        const name = `${query || 'default'}, ${width}`;
        expect(`the choices, ${name}`, row.count > 1, row);
        if (oneRow) expect(`one row, ${name}`, row.rows === 1, row);
        // Segments overlap their neighbours' borders by a pixel, so a full
        // row that wraps can end that pixel past the edge.
        expect(`inside the card, ${name}`, row.right <= row.card + 1.5, row);
        expect(`the page fits, ${name}`, row.page <= row.window, row);
      }
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`reservation-form: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      try {
        await SCENARIOS[name]({ page, url, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
