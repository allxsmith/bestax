/**
 * The booking form in a real browser, against a build of its preview (an
 * invented salon), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:booking-form`). Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

/** Whether no status region in `where` says `text` in the time it takes to. */
async function staysQuiet(where, text) {
  await new Promise(done => setTimeout(done, 400));
  return !(await where.getByRole('status').filter({ hasText: text }).count());
}

/** Leaves `field` with `bad` in it, and fills it with `good` before a word is said, as a browser fills a form. */
const leaveThenFill = async (field, bad, good) => {
  // Lets the last line go, so it can't pass for a new one.
  await field.page().waitForTimeout(1200);
  await field.evaluate(
    (input, texts) => {
      const put = text => {
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(input),
          'value'
        ).set.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      input.focus();
      put(texts[0]);
      input.blur();
      put(texts[1]);
    },
    [bad, good]
  );
};

/** Whether a status region in `where` comes to say `text`, and is then cleared. */
async function saidAloud(where, text) {
  const line = where.getByRole('status').filter({ hasText: text });
  try {
    await line.first().waitFor({ state: 'attached', timeout: 3000 });
    await line.first().waitFor({ state: 'detached', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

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

/**
 * Presses a button as a mouse does, near its top edge, and says how far the
 * page moved it between the press and the release. A line that comes as a
 * field is left would move it, and the click with it is lost.
 */
async function pressAndMeasure(button) {
  const page = button.page();
  await button.scrollIntoViewIfNeeded();
  const top = () =>
    button.evaluate(
      node =>
        node.getBoundingClientRect().top + document.scrollingElement.scrollTop
    );
  const before = await top();
  const box = await button.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 4);
  await page.mouse.down();
  await page.waitForTimeout(200);
  const moved = Math.round((await top()) - before);
  await page.mouse.up();
  return moved;
}

/** What a field reads, once it does or a second has gone: a DateInput writes a day out a moment after taking it. */
async function settled(field, want) {
  for (let i = 0; i < 20 && (await field.inputValue()) !== want; i++)
    await field.page().waitForTimeout(50);
  return field.inputValue();
}

/** The preview's word that the booking went through. The form has a status of its own. */
const booked = page => page.locator('.notification[role="status"]');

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

  // A finished step's badge is the scheme's soft success color, in both
  // schemes, with a tick that reads on it, and the props that set it don't
  // land in the HTML as attributes of their own. What it says is text beside
  // it, read with the step's title, since a plain span can't carry a label.
  async 'a-finished-step-is-green'({ page, expect }) {
    await page.getByText('A haircut').first().click();
    const badge = page.locator('legend .tag').first();
    await badge.locator('.icon').waitFor();
    const room = await badge.evaluate(node => {
      const [box, tick] = [node, node.querySelector('.icon')].map(part =>
        part.getBoundingClientRect()
      );
      return [tick.left - box.left, box.right - tick.right];
    });
    expect('its tick is in the middle', Math.abs(room[0] - room[1]) < 1, room);
    for (const name of [/^Step 1, done What/, /^Step 2 /])
      expect(
        `a step's group is named by its badge and title, ${name}`,
        (await page.getByRole('group', { name }).count()) === 1
      );
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      const seen = await badge.evaluate(node => {
        // An icon eases into the new scheme's color, so skip to its end.
        for (const easing of node.getAnimations({ subtree: true }))
          easing.finish();
        const probe = document.createElement('i');
        probe.style.background = 'var(--bulma-success-soft)';
        document.body.append(probe);
        const soft = getComputedStyle(probe).backgroundColor;
        probe.remove();
        const back = getComputedStyle(node).backgroundColor;
        const tick = getComputedStyle(node.querySelector('.icon')).color;
        // WCAG's contrast ratio.
        const light = color => {
          const [r, g, b] = color
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map(part => part / 255)
            .map(c =>
              c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
            );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const [low, high] = [light(back), light(tick)].sort((x, y) => x - y);
        return {
          back,
          soft,
          tick,
          contrast: (high + 0.05) / (low + 0.05),
          attributes: node.getAttributeNames(),
        };
      });
      expect(`it is soft green, ${colorScheme}`, seen.back === seen.soft, seen);
      expect(
        `its tick reads on it, ${colorScheme}`,
        seen.contrast >= 4.5,
        seen
      );
      expect(
        `no prop is left in the HTML, ${colorScheme}`,
        seen.attributes.every(name => ['class', 'aria-hidden'].includes(name)),
        seen.attributes
      );
    }
  },

  // An address has one @, and a domain with a dot after it.
  async 'an-email-has-one-at'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Merritt');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    const email = page.getByLabel('Email');
    const send = page.getByRole('button', { name: 'Request this visit' });
    const done = page.locator('.notification[role="status"]');
    for (const typed of [
      'jordan@merritt@example.com',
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
    await email.fill('jordan.merritt+visits@mail.example.com');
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
    expect('not booked', (await booked(page).count()) === 0);
  },

  // Enter sends the form from the field itself, which keeps the focus it has,
  // so what's wrong is said each time.
  async 'enter-says-the-problem-each-time'({ page, expect }) {
    await pickVisit(page);
    const first = page.getByLabel('First name');
    await first.focus();
    const region = page.locator('form [role="status"]');
    expect(
      'the region is there, with nothing to say',
      (await region.count()) === 1 && (await region.textContent()) === ''
    );
    for (const time of ['first', 'second']) {
      await page.keyboard.press('Enter');
      const said = await region
        .getByText('Enter your first name')
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(
          () => true,
          () => false
        );
      expect(`the ${time} Enter says it`, said);
      expect(
        `the ${time} Enter leaves focus there`,
        await first.evaluate(input => input === document.activeElement)
      );
      // It's cleared once read, so the next one is new.
      await region
        .getByText('Enter your first name')
        .waitFor({ state: 'detached', timeout: 5000 })
        .catch(() => {});
    }
  },

  // A press on the button moves focus to the field, which reads its problem
  // out, so the region doesn't say it a second time.
  async 'a-press-says-the-problem-once'({ page, expect }) {
    await pickVisit(page);
    await page.evaluate(() => {
      const region = document.querySelector('form [role="status"]');
      const heard = (window.heard = []);
      new window.MutationObserver(() => {
        if (region.textContent) heard.push(region.textContent);
      }).observe(region, { childList: true, subtree: true });
    });
    await page.getByRole('button', { name: 'Request this visit' }).click();
    // Longer than the region waits before it speaks.
    await page.waitForTimeout(600);
    expect(
      'focus goes to the field',
      await page
        .getByLabel('First name')
        .evaluate(input => input === document.activeElement)
    );
    const heard = await page.evaluate(() => window.heard);
    expect('and the region stays quiet', heard.length === 0, heard);
  },

  // With only the privacy notice box left unticked, focus goes to the box,
  // which says it's the problem.
  async 'an-unticked-box-is-invalid'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Merritt');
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
    await page.getByLabel('Last name').fill('Merritt');
    await page.getByLabel('Email').fill('jordan@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    const request = page.getByRole('button', { name: 'Request this visit' });
    // The page's own timers are the clock's, so wait on this side.
    const sent = async want => {
      await request.click();
      let focused = '';
      for (let i = 0; i < 40 && !focused.includes(want); i++) {
        await page.waitForTimeout(50);
        focused = await page.evaluate(
          () => document.activeElement?.textContent ?? ''
        );
      }
      return focused;
    };

    // Past noon, the morning time has gone by.
    await page.clock.setSystemTime(at(12, 30));
    let focused = await sent('no longer open');
    expect('a time gone by is named', focused.includes('no longer open'), {
      focused,
    });
    expect('the time is dropped', await request.isDisabled());
    expect('not booked', (await booked(page).count()) === 0);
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
    focused = await sent('has passed');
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
    expect('still not booked', (await booked(page).count()) === 0);
  },

  // With every detail in, the form hands the booking back.
  async 'books-with-details'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Merritt');
    await page.getByLabel('Email').fill('jordan@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    await page.getByRole('button', { name: 'Request this visit' }).click();
    const status = await booked(page).textContent();
    expect(
      'booked',
      status.includes('Booked: A haircut') && status.includes('for Jordan'),
      status
    );
  },

  // The birthday is optional and reads MM/DD/YYYY however it gets there:
  // typed, picked from its calendar, or filled in by the browser. The
  // booking keeps it as YYYY-MM-DD.
  async 'a-birthday-goes-with-the-booking'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Merritt');
    await page.getByLabel('Email').fill('jordan@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    const birthday = page.getByRole('combobox', { name: 'Date of birth' });
    const calendar = page.getByRole('dialog', { name: 'Choose date' });
    const type = async (text, want = text) => {
      await birthday.fill('');
      await page.keyboard.type(text);
      // Past the calendar's button, out of the field as a whole.
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      return settled(birthday, want);
    };
    const problem = () =>
      birthday.evaluate(
        input =>
          document.getElementById(input.getAttribute('aria-describedby'))
            ?.textContent ?? ''
      );
    await birthday.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    expect(
      'passing through leaves it empty',
      (await birthday.inputValue()) === '' && !(await calendar.count()),
      await birthday.inputValue()
    );
    // As a browser fills a saved birthday in: the whole field, unfocused.
    const fillIn = saved =>
      birthday.evaluate((input, text) => {
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(input),
          'value'
        ).set.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, saved);
    const send = page.getByRole('button', { name: 'Request this visit' });
    await fillIn('30/11/1988');
    await send.click();
    const unread = await problem();
    expect(
      "a saved birthday that isn't read is said",
      unread === "“30/11/1988” isn't a date. Use MM/DD/YYYY",
      unread
    );
    await birthday.fill('');
    await page.getByLabel('Mobile phone').focus();
    await fillIn('1988-11-30');
    await settled(birthday, '11/30/1988');
    expect(
      'a saved birthday is read',
      (await birthday.inputValue()) === '11/30/1988',
      await birthday.inputValue()
    );
    await page.getByRole('button', { name: 'Choose date' }).click();
    await calendar.waitFor();
    await calendar.getByText('15', { exact: true }).click();
    const pick = await settled(birthday, '11/15/1988');
    expect('a picked day is read', pick === '11/15/1988', pick);
    const leap = await type('02292000', '02/29/2000');
    expect('a leap day is read', leap === '02/29/2000', leap);
    await type('');
    await page.getByLabel('Mobile phone').click();
    expect(
      'it can be emptied again',
      (await birthday.inputValue()) === '' &&
        (await problem()) === 'Optional, as MM/DD/YYYY',
      { value: await birthday.inputValue(), says: await problem() }
    );
    // Half a date isn't one, nor is a day to come, and neither goes with the
    // booking or is left out of it without a word. At this width nothing
    // beside the field is tall enough to hide a line it grows by.
    await page.setViewportSize({ width: 800, height: 900 });
    await birthday.fill('0517');
    let moved = await pressAndMeasure(send);
    expect('leaving a bad date keeps the button still', moved === 0, moved);
    const half = await problem();
    expect(
      'half a date is said',
      half === "“0517” isn't a date. Use MM/DD/YYYY" &&
        (await birthday.evaluate(input => document.activeElement === input)),
      half
    );
    await birthday.fill('30/11/1988');
    await page.getByLabel('Mobile phone').focus();
    expect(
      'a bad date is said aloud as the field is left',
      (await saidAloud(page, "“30/11/1988” isn't a date")) &&
        (await birthday.getAttribute('aria-invalid')) === 'true'
    );
    // The focus goes to the first name, which says nothing of the date.
    // Lets the last line go, so it can't pass for this one.
    await page.waitForTimeout(1200);
    await page.getByLabel('First name').fill('');
    await birthday.fill('30/11/1988');
    await send.click();
    expect(
      'a send that stops elsewhere still says it',
      await saidAloud(page, "“30/11/1988” isn't a date")
    );
    await page.getByLabel('First name').fill('Jordan');
    await leaveThenFill(birthday, '30/11/1988', '1988-11-30');
    expect(
      'a birthday filled in at once leaves nothing to say',
      await staysQuiet(page, "“30/11/1988” isn't a date")
    );
    await type('11/30/1988');
    expect(
      'and a good one clears the mark',
      (await birthday.getAttribute('aria-invalid')) === null
    );
    await type('01/01/2999');
    await send.click();
    const early = await problem();
    expect(
      'a day to come is said',
      early === 'Enter a day before today',
      early
    );
    const typed = await type('05/17/1990');
    expect('a typed day is read', typed === '05/17/1990', typed);
    await birthday.fill('05/17/1990');
    moved = await pressAndMeasure(send);
    expect('and so does leaving a good one', moved === 0, moved);
    const status = await booked(page).textContent();
    expect('the booking has it', status.includes('born 1990-05-17'), status);
  },

  // A phone gets the same field, where a birthday decades back is typed whole
  // and shown whole, with the calendar shut.
  async 'a-phone-types-a-birthday'({ page, url, expect }) {
    for (const width of [390, 320]) {
      const context = await page
        .context()
        .browser()
        .newContext({
          viewport: { width, height: 844 },
          hasTouch: true,
          isMobile: true,
        });
      try {
        const phone = await context.newPage();
        await phone.goto(url);
        const birthday = phone.getByLabel('Date of birth');
        await birthday.tap();
        expect(
          `no browser date field, and no calendar in the way, ${width}`,
          (await birthday.getAttribute('type')) === 'text' &&
            (await phone.getByRole('dialog').count()) === 0
        );
        await phone.keyboard.type('05/17/1957');
        await phone.getByLabel('Mobile phone').tap();
        const [value, text, room] = await birthday.evaluate(input => [
          input.value,
          input.scrollWidth,
          input.clientWidth,
        ]);
        expect(
          `a birthday decades back is typed and shown whole, ${width}`,
          value === '05/17/1957' && text <= room,
          { value, text, room }
        );
      } finally {
        await context.close();
      }
    }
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
