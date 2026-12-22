/**
 * The booking form in a real browser, against a build of its preview (an
 * invented salon), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:booking-form`). Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

/** Pick a reason, the second day the Calendar allows, and its first open time. */
async function pickVisit(page) {
  await page.getByText('A haircut').first().click();
  const days = page.locator(
    '[role="grid"] button:not([disabled]):not([aria-disabled="true"])'
  );
  await days.nth(1).click();
  const times = page.locator(
    '[aria-label="Open times"] button:not([disabled])'
  );
  await times.first().click();
  return (await times.first().textContent())?.trim();
}

const summary = page =>
  page.evaluate(() => {
    const heading = [...document.querySelectorAll('h2')].find(
      h => h.textContent === 'Your visit'
    );
    return heading?.closest('.card')?.textContent ?? '';
  });

const SCENARIOS = {
  // Before anything is picked, the summary says so and the button waits.
  async 'starts-empty'({ page, expect }) {
    expect(
      'empty summary',
      (await summary(page)).includes('Nothing picked yet')
    );
    expect(
      'request waits',
      await page
        .getByRole('button', { name: 'Request this visit' })
        .isDisabled()
    );
  },

  // Picking a reason, a day and a time fills the summary and frees the button.
  async 'picks-fill-the-summary'({ page, expect }) {
    const time = await pickVisit(page);
    const text = await summary(page);
    expect('reason in summary', text.includes('A haircut'), text);
    expect('time in summary', Boolean(time) && text.includes(time), {
      time,
      text,
    });
    expect(
      'request ready',
      await page.getByRole('button', { name: 'Request this visit' }).isEnabled()
    );
  },

  // An address has one @, and a domain with a dot after it.
  async 'an-email-has-one-at'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Avery');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    const email = page.getByLabel('Email');
    const send = page.getByRole('button', { name: 'Request this visit' });
    const done = page.locator('.notification[role="status"]');
    for (const typed of [
      'jordan@avery@example.com',
      'jordan@example.com@',
      'jordan@example',
    ]) {
      await email.fill(typed);
      await send.click();
      expect(
        `${typed} is refused`,
        (await done.count()) === 0 &&
          (await email.getAttribute('aria-invalid')) === 'true'
      );
    }
    await email.fill('jordan.avery+visits@mail.example.com');
    await send.click();
    expect('a longer one goes through', (await done.count()) === 1);
  },

  // A day's taken times can't be picked.
  async 'taken-times-are-disabled'({ page, expect }) {
    await pickVisit(page);
    const taken = await page
      .locator('[aria-label="Open times"] button[disabled]')
      .count();
    expect('some times taken', taken > 0, { taken });
  },

  // Requesting with no details names each missing one and moves focus to the first.
  async 'missing-details-are-named'({ page, expect }) {
    await pickVisit(page);
    // The fields the check asks for are marked required before anyone sends.
    const required = await page.evaluate(() =>
      [...document.querySelectorAll('form :required')].map(el =>
        el.labels?.[0]?.textContent?.trim()
      )
    );
    expect(
      'the needed fields are required',
      required.join() ===
        'First name,Last name,Email,Mobile phone,I have read the privacy notice',
      required
    );
    await page.getByRole('button', { name: 'Request this visit' }).click();
    const body = await page.locator('form').textContent();
    expect('first name asked for', body.includes('Enter your first name'));
    expect('email asked for', body.includes('Enter an email address'));
    expect('consent asked for', body.includes('Read the privacy notice'));
    const focused = await page.evaluate(() =>
      document.activeElement?.getAttribute('aria-invalid')
    );
    expect('focus on a field that needs fixing', focused === 'true', {
      focused,
    });
    expect('not booked', (await page.getByRole('status').count()) === 0);
  },

  // With only the privacy notice box left unticked, focus goes to the box,
  // which says it's the problem.
  async 'an-unticked-box-is-invalid'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Avery');
    await page.getByLabel('Email').fill('jordan@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByRole('button', { name: 'Request this visit' }).click();
    const focused = await page.evaluate(() => {
      const box = document.activeElement;
      const described = box?.getAttribute('aria-describedby');
      return {
        type: box?.getAttribute('type'),
        invalid: box?.getAttribute('aria-invalid'),
        message: described
          ? document.getElementById(described)?.textContent
          : null,
      };
    });
    expect(
      'focus on the box, marked invalid',
      focused.type === 'checkbox' && focused.invalid === 'true',
      focused
    );
    expect(
      'the box names its message',
      focused.message?.includes('Read the privacy notice'),
      focused
    );
    await page.getByText('I have read the privacy notice').click();
    const cleared = await page
      .waitForFunction(
        () => !document.querySelector('input[type="checkbox"][aria-invalid]'),
        null,
        { timeout: 2000 }
      )
      .then(
        () => true,
        () => false
      );
    expect('ticked, it is no longer invalid', cleared);
  },

  // A visit handed in from another page counts only while it can still be
  // booked: a day that has passed or a time that's taken is dropped, and a
  // free time on an open day is kept.
  async 'drops-a-stale-start'({ page, url, expect }) {
    const iso = day =>
      [
        day.getFullYear(),
        String(day.getMonth() + 1).padStart(2, '0'),
        String(day.getDate()).padStart(2, '0'),
      ].join('-');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const day = new Date();
    day.setDate(day.getDate() + 1);
    if (day.getDay() === 0) day.setDate(day.getDate() + 1);
    // The preview's morning is 9, 10 and 11, the one at index i taken when
    // (date + i) is a multiple of three: one of the three, every day.
    const morning = [0, 1, 2];
    const hour = i => `${String(9 + i).padStart(2, '0')}:00`;
    const label = i => `${9 + i}:00 AM`;
    const taken = morning.find(i => (day.getDate() + i) % 3 === 0);
    const free = morning.find(i => (day.getDate() + i) % 3 !== 0);
    const request = () =>
      page.getByRole('button', { name: 'Request this visit' });
    const open = async start => {
      await page.goto(`${url}?start=${start}`);
      await page.getByRole('heading', { name: 'Your visit' }).waitFor();
      await page.getByText('A haircut').first().click();
    };

    await open(`${iso(yesterday)}T10:00`);
    expect('a past day waits', await request().isDisabled());
    expect(
      'a past day is not in the summary',
      !(await summary(page)).includes('10:00 AM'),
      await summary(page)
    );

    await open(`${iso(day)}T${hour(taken)}`);
    expect('a taken time waits', await request().isDisabled());
    expect(
      'a taken time is not in the summary',
      !(await summary(page)).includes(label(taken)),
      await summary(page)
    );
    const takenButton = page.getByRole('button', {
      name: `${label(taken)}, taken`,
    });
    expect(
      'a taken time is not pressed',
      (await takenButton.getAttribute('aria-pressed')) !== 'true',
      await takenButton.getAttribute('aria-pressed')
    );

    await open(`${iso(day)}T${hour(free)}`);
    expect('a free time is kept', await request().isEnabled());
    expect(
      'a free time is in the summary',
      (await summary(page)).includes(label(free)),
      await summary(page)
    );
  },

  // A page left open keeps what was picked while the clock moves on, so the
  // form checks the day and time again when it's sent, drops what has gone,
  // and says so where the visitor's focus lands.
  async 'a-pick-the-clock-passed-is-dropped'({ page, url, expect }) {
    // The next Tuesday, which the salon is open on, as its first bookable day.
    const day = new Date();
    day.setDate(day.getDate() + 1);
    while (day.getDay() !== 2) day.setDate(day.getDate() + 1);
    const at = (hours, minutes, days = 0) => {
      const moment = new Date(day);
      moment.setDate(day.getDate() + days);
      moment.setHours(hours, minutes, 0, 0);
      return moment;
    };
    await page.clock.install({ time: at(8, 30) });
    await page.goto(url);
    await page.getByRole('heading', { name: 'Your visit' }).waitFor();
    await page.getByText('A haircut').first().click();
    await page
      .locator(
        '[role="grid"] button:not([disabled]):not([aria-disabled="true"])'
      )
      .first()
      .click();
    const times = page.locator(
      '[aria-label="Open times"] button:not([disabled])'
    );
    const picked = (await times.first().textContent())?.trim();
    await times.first().click();
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Avery');
    await page.getByLabel('Email').fill('jordan@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    const request = page.getByRole('button', { name: 'Request this visit' });
    // The page's own timers are the clock's, so wait on this side.
    const sent = async () => {
      await request.click();
      await page.waitForTimeout(300);
      return page.evaluate(() => document.activeElement?.textContent ?? '');
    };

    // Past noon, the morning time has gone by.
    await page.clock.setSystemTime(at(12, 30));
    let focused = await sent();
    expect('a time gone by is named', focused.includes('no longer open'), {
      focused,
    });
    expect('the time is dropped', await request.isDisabled());
    expect('not booked', (await page.getByRole('status').count()) === 0);
    expect(
      'and no longer offered',
      (await times.filter({ hasText: picked }).count()) === 0,
      picked
    );

    // Another time clears the word; past midnight, the day has gone by.
    await times.last().click();
    expect(
      'a new pick clears it',
      (await page.getByText('no longer open').count()) === 0
    );
    await page.clock.setSystemTime(at(0, 30, 1));
    focused = await sent();
    expect('a day gone by is named', focused.includes('has passed'), {
      focused,
    });
    expect(
      'the day is dropped',
      await page.getByText('Pick a day first').isVisible()
    );
    const sameDay = await page
      .locator(
        '[role="grid"] button:not([disabled]):not([aria-disabled="true"])'
      )
      .filter({ hasText: new RegExp(`^${day.getDate()}$`) })
      .count();
    expect('and no longer offered', sameDay === 0, { sameDay });
    expect('still not booked', (await page.getByRole('status').count()) === 0);
  },

  // With every detail in, the form hands the booking back.
  async 'books-with-details'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Avery');
    await page.getByLabel('Email').fill('jordan@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    await page.getByRole('button', { name: 'Request this visit' }).click();
    const status = await page.getByRole('status').textContent();
    expect(
      'booked',
      status.includes('Booked: A haircut') && status.includes('for Jordan'),
      status
    );
  },

  // The Calendar sits inside its step card at a phone's width and up: every
  // day, Saturday's column included, and both month arrows, with the card
  // inside the window.
  async 'the-calendar-fits-its-card'({ page, expect }) {
    for (const width of [320, 360, 390, 769, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      const fit = await page.evaluate(() => {
        const calendar = document
          .querySelector('[role="grid"]')
          .closest('.calendar');
        const box = el => el.getBoundingClientRect();
        const buttons = [...calendar.querySelectorAll('button')].map(box);
        return {
          window: document.documentElement.clientWidth,
          left: Math.min(...buttons.map(b => b.left)),
          right: Math.max(...buttons.map(b => b.right)),
          calendar: [box(calendar).left, box(calendar).right],
          card: [
            box(calendar.closest('.card')).left,
            box(calendar.closest('.card')).right,
          ],
        };
      });
      expect(
        `its days and arrows are inside it, ${width}`,
        fit.left >= fit.calendar[0] - 0.5 && fit.right <= fit.calendar[1] + 0.5,
        fit
      );
      expect(
        `it is inside its card, ${width}`,
        fit.calendar[0] >= fit.card[0] - 0.5 &&
          fit.calendar[1] <= fit.card[1] + 0.5,
        fit
      );
      expect(
        `its card is inside the window, ${width}`,
        fit.card[0] >= -0.5 && fit.card[1] <= fit.window + 0.5,
        fit
      );
    }
  },

  // Each choice of who to see reads whole in its field, the first and a long
  // name included, on a phone and in the half-width field from the desktop
  // up.
  async 'every-choice-of-who-reads-whole'({ page, expect }) {
    for (const width of [320, 360, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      const field = await page
        .getByLabel('Who would you like to see?')
        .evaluate(select => {
          const style = getComputedStyle(select);
          const text = document.createElement('canvas').getContext('2d');
          const fallback = text.font;
          // From the longhands: the shorthand reads empty while some of
          // the font's other longhands are set.
          text.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          return {
            measured: text.font !== fallback,
            room:
              select.clientWidth -
              parseFloat(style.paddingLeft) -
              parseFloat(style.paddingRight),
            options: [...select.options].map(option => ({
              text: option.text,
              width: text.measureText(option.text).width,
            })),
          };
        });
      expect(`measured in the field's font, ${width}`, field.measured);
      for (const option of field.options)
        expect(
          `"${option.text}" fits its field, ${width}`,
          option.width <= field.room,
          { option, room: field.room }
        );
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`booking-form: ${name}`);
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await page.goto(url);
        await page.getByRole('heading', { name: 'Your visit' }).waitFor();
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
