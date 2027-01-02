/**
 * Spannerwick in Chromium and WebKit, against a build of it
 * (`browser-test plumber`): the pipe and its price by keyboard, a booking with
 * everything that can stop one, a visit and its change of time, and pages that
 * fit at each width.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

/* global document, window */

export const SCENARIOS = [
  'price',
  'book',
  'diary',
  'full',
  'lookup',
  'visit',
  'widths',
];

const PAGES = [
  '/',
  '/water-everywhere',
  '/book',
  '/visit/posy',
  '/said',
  '/who',
  '/no',
];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const root = url.replace(/\/$/, '');

  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    // Safari's Tab stops at fields alone, unless Option is down with it.
    const TAB = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    const errors = [];
    const recorder =
      scenario =>
      (step, ok, detail = '') => {
        const name = `${engine}: ${step}`;
        results.push({ scenario, step: name, ok, detail });
        log(
          `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${name}${detail ? ` :: ${detail}` : ''}`
        );
      };
    const open = async (path = '/', options = {}) => {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: 'reduce',
        ...options,
      });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(`${path}: ${error.message}`));
      page.on('console', message => {
        // The server answers a deep address with the page and a 404, as a host
        // with no rewrites does.
        if (message.type() === 'error' && !/404/.test(message.text()))
          errors.push(`${path}: ${message.text()}`);
      });
      await page.goto(`${root}${path}`);
      await page.locator('main h1').waitFor();
      return page;
    };
    const focused = page =>
      page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    /** Presses Tab until the control whose name starts like this has the focus. */
    const tabTo = async (page, name) => {
      for (let i = 0; i < 40; i += 1) {
        await page.keyboard.press(TAB);
        const at = await page.evaluate(() => {
          const control = document.activeElement;
          return (
            control?.getAttribute('aria-label') ||
            control?.labels?.[0]?.textContent ||
            control?.textContent ||
            ''
          ).trim();
        });
        if (at.startsWith(name)) return true;
      }
      throw new Error(`Tab never reached “${name}”`);
    };
    const pipe = page =>
      page.getByRole('list', { name: 'What it costs' }).getByRole('listitem');
    /** Presses a card, whose own input is hidden under it. */
    const press = input => input.locator('xpath=..').click();
    const job = (page, name) => page.getByRole('checkbox', { name });
    const fillIn = async (page, town = 'Harrowmede') => {
      await page.getByLabel('Your name').fill('Posy Marchbank');
      await page.getByLabel('Phone').fill('555-0178');
      await page.getByLabel('Address').fill('14 Tallow Street');
      await page.getByLabel('Town').selectOption(town);
    };
    const bookIt = page =>
      page.getByRole('button', { name: 'Book it', exact: true });
    const time = (page, day, name) =>
      page
        .getByRole('group', { name: day })
        .getByRole('radio', { name: new RegExp(`^${name}`) });

    const all = {
      async price() {
        const record = recorder('price');
        const page = await open();
        const last = async () => (await pipe(page).allTextContents()).at(-1);
        record('starts with a price', (await last()) === 'In all, $143.');

        await tabTo(page, 'A faucet outside');
        await page.keyboard.press('Space');
        const all = await last();
        const said = await page
          .getByRole('status')
          .filter({ hasText: 'In all' })
          .textContent();
        record(
          'a job picked with the keyboard changes the price, and it is said',
          all === 'In all, $311.' && said?.includes('In all, $311'),
          `${all} ${said}`
        );

        // Every dollar is as long as any other: each length's pieces, added
        // up, against the price written on it.
        const dollars = await page.evaluate(() => {
          const lengths = [];
          let run = 0;
          for (const piece of document.querySelectorAll('.pipe .piece')) {
            run += Number(piece.querySelector('rect').getAttribute('width'));
            lengths.push(piece.querySelector('.figure')?.textContent);
            if (!piece.querySelector('.collar')) continue;
            const price = lengths.find(Boolean);
            lengths.splice(0, lengths.length, {
              price,
              dollar: run / Number(price.slice(1)),
            });
            window.found = [...(window.found ?? []), lengths.pop()];
            run = 0;
          }
          return window.found.map(({ dollar }) => dollar);
        });
        record(
          'each length is as long as what it costs',
          dollars.length > 4 &&
            dollars.every(dollar => Math.abs(dollar - dollars[0]) < 0.01),
          dollars.map(dollar => dollar.toFixed(2)).join(' ')
        );

        for (const name of [
          'A dripping faucet',
          'A cold radiator',
          'A faucet outside',
        ])
          await press(job(page, name));
        const none = await pipe(page).allTextContents();
        record(
          'with nothing picked, it is what coming out costs',
          none.length === 2 && none[1] === 'In all, $45.',
          none.join(' ')
        );
        await page.context().close();
      },

      async book() {
        const record = recorder('book');
        const page = await open();
        await press(job(page, 'A cold radiator'));
        await page.getByRole('link', { name: 'Book a visit' }).last().click();
        const visit = page.getByRole('region', { name: 'Your visit' });
        await time(page, 'Today', '3 to 5 PM').waitFor({ state: 'attached' });
        record(
          'the price comes along, and the soonest time is picked',
          (await visit.textContent()).includes('$103') &&
            (await time(page, 'Today', '3 to 5 PM').isChecked())
        );

        await bookIt(page).click();
        await page.getByText('Tell us who to ask for').waitFor();
        record(
          'an empty form says what is missing, and goes to the first field',
          await page
            .getByLabel('Your name')
            .evaluate(field => field === document.activeElement)
        );

        await fillIn(page, 'Quillstow');
        await bookIt(page).click();
        const quillstow = page.getByText(/We’re in Quillstow on/);
        await quillstow.waitFor();
        record('a town we reach on other days says which', true);
        await press(time(page, 'Tomorrow', '8 to 10'));
        await quillstow.waitFor({ state: 'hidden' });
        record('and one of those days clears it', true);
        await press(time(page, 'Monday', '8 to 10'));
        await quillstow.waitFor();
        await page.getByLabel('Town').selectOption('Harrowmede');
        await quillstow.waitFor({ state: 'hidden' });
        record('and so does another town', true);
        await page.getByLabel('Town').selectOption('Upper Brindle');
        await page.getByText(/only go to Upper Brindle for/).waitFor();
        record('a town for emergencies only says to call', true);

        await page.getByLabel('Town').selectOption('Harrowmede');
        await press(time(page, 'Monday', '10 to noon'));
        await bookIt(page).click();
        await page.getByText(/just taken/).waitFor();
        record(
          'a time that has gone is said where the focus is, and another is picked',
          (await time(page, 'Monday', '10 to noon').count()) === 0 &&
            (await time(page, 'Today', '3 to 5 PM').isChecked()) &&
            (await focused(page)).startsWith('Somebody has just taken'),
          await focused(page)
        );

        await press(time(page, 'Tomorrow', '1 to 3'));
        await bookIt(page).focus();
        await page.keyboard.press('Enter');
        await page.getByRole('heading', { name: /tomorrow, 1 to 3/ }).waitFor();
        const booked = await page.locator('main').textContent();
        record(
          'the focus goes to the new page’s heading',
          /is coming/.test(await focused(page)),
          await focused(page)
        );
        record(
          'the booking opens its own page, with the address and the price',
          ['14 Tallow Street', '$103', 'Odile'].every(each =>
            booked.includes(each)
          )
        );

        const bare = await open();
        for (const name of ['A dripping faucet', 'A cold radiator'])
          await press(job(bare, name));
        await bare.getByRole('link', { name: 'Book a visit' }).last().click();
        await bare.getByLabel('What’s wrong?').waitFor();
        await fillIn(bare);
        await bookIt(bare).click();
        await bare.getByText('Tell us what’s wrong').waitFor();
        record('with no job picked, it asks what is wrong', true);
        await page.context().close();
        await bare.context().close();
      },

      async diary() {
        const record = recorder('diary');
        const page = await open();
        // The mock's diary waits 300 ms to answer, so it fails where that does.
        await page.evaluate(() => {
          const wait = window.setTimeout.bind(window);
          window.isDown = true;
          window.setTimeout = (done, ms, ...rest) => {
            if (window.isDown && ms === 300) throw new Error('No answer');
            return wait(done, ms, ...rest);
          };
        });
        await page.getByRole('link', { name: 'Book a visit' }).first().click();
        const told = page
          .getByRole('alert')
          .filter({ hasText: 'We can’t see our diary' });
        const isNew = async () => {
          await page
            .locator('[role="alert"]:not([data-told])', {
              hasText: 'We can’t see our diary',
            })
            .waitFor();
          return (await told.count()) === 1;
        };
        record('a diary that doesn’t answer is told', await isNew());
        await told.evaluate(one => one.setAttribute('data-told', ''));
        await tabTo(page, 'Try again');
        await page.keyboard.press('Enter');
        record('and told again when it fails again', await isNew());
        record(
          'with the focus still on the button',
          (await focused(page)) === 'Try again',
          await focused(page)
        );

        await fillIn(page);
        await bookIt(page).click();
        const noTime = page.getByText(/We need a time/);
        await noTime.waitFor();
        await bookIt(page).focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() =>
          document.activeElement?.textContent.startsWith('We need a time')
        );
        record('booking with no time is told each time', true);

        await page.evaluate(() => {
          window.isDown = false;
        });
        await tabTo(page, 'Try again');
        await page.keyboard.press('Enter');
        await time(page, 'Today', '3 to 5 PM').waitFor({ state: 'attached' });
        await page.waitForFunction(
          () => document.activeElement?.type === 'radio'
        );
        record('once it answers, the focus goes to the times', true);
        await page.context().close();

        /** Keeps the diary from answering until `window.answer` is called. */
        const holdDiary = each =>
          each.evaluate(() => {
            const wait = window.setTimeout.bind(window);
            window.setTimeout = (done, ms, ...rest) => {
              if (ms !== 300) return wait(done, ms, ...rest);
              window.answer = done;
              return 0;
            };
          });
        const early = await open();
        await holdDiary(early);
        await early.getByRole('link', { name: 'Book a visit' }).first().click();
        await fillIn(early);
        await bookIt(early).focus();
        await early.keyboard.press('Enter');
        await early.getByText('Looking in the diary').waitFor();
        await early.evaluate(() => window.answer());
        await time(early, 'Today', '3 to 5 PM').waitFor({ state: 'attached' });
        record(
          'booking before it has answered leaves the focus on the button',
          (await focused(early)) === 'Book it',
          await focused(early)
        );
        await early.context().close();

        const late = await open();
        await holdDiary(late);
        await late.getByRole('link', { name: 'Book a visit' }).first().click();
        await fillIn(late);
        await late.getByLabel('Your name').fill('');
        await bookIt(late).click();
        await late.getByText('Tell us who to ask for').waitFor();
        await late.keyboard.type('Posy');
        await late.evaluate(() =>
          window.answer(Promise.reject(new Error('No answer')))
        );
        await late
          .getByRole('alert')
          .filter({ hasText: 'We can’t see our diary' })
          .waitFor();
        await late.keyboard.type(' Marchbank');
        record(
          'and a diary that fails after that leaves somebody typing',
          (await late.getByLabel('Your name').inputValue()) ===
            'Posy Marchbank',
          await late.getByLabel('Your name').inputValue()
        );
        await late.context().close();

        const kept = await open();
        await kept.getByRole('link', { name: 'Book a visit' }).first().click();
        await fillIn(kept, 'Quillstow');
        await press(time(kept, 'Monday', '8 to 10'));
        await kept.getByRole('link', { name: 'Prices' }).first().click();
        await kept.getByRole('heading', { name: /what it costs/ }).waitFor();
        await holdDiary(kept);
        await kept.getByRole('link', { name: 'Book a visit' }).first().click();
        await kept.getByText('Looking in the diary').waitFor();
        await bookIt(kept).click();
        await kept.evaluate(() => {
          window.answer();
          window.answer = null;
        });
        await time(kept, 'Monday', '8 to 10').waitFor({ state: 'attached' });
        await bookIt(kept).click();
        await kept.getByText(/We’re in Quillstow on/).waitFor();
        record('a time kept from before waits for the diary too', true);

        await kept.getByLabel('Town').selectOption('Harrowmede');
        await press(time(kept, 'Monday', '10 to noon'));
        await bookIt(kept).click();
        await kept.waitForFunction(() => window.answer);
        await kept.evaluate(() =>
          window.answer(Promise.reject(new Error('No answer')))
        );
        await kept.getByText(/can’t see the others right now/).waitFor();
        record(
          'a time that has gone, with no diary to pick another from, is told',
          (await kept.getByRole('radio').count()) === 0 &&
            (await kept.getByRole('button', { name: 'Try again' }).count()) ===
              1,
          await focused(kept)
        );
        await kept.context().close();
      },

      async full() {
        const record = recorder('full');
        // The demo's diary never fills up, so the built code is made to say so.
        const context = await browser.newContext({
          viewport: { width: 1280, height: 900 },
          reducedMotion: 'reduce',
        });
        const answer = /(times\(\)\{return await [\w$]+\(300\),)([\w$]+)/;
        let isMade = false;
        await context.route('**/*.js', async route => {
          const response = await route.fetch();
          const body = await response.text();
          if (answer.test(body)) isMade = true;
          await route.fulfill({
            response,
            body: body.replace(answer, '$1window.isFull?[]:$2'),
          });
        });
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(`full: ${error.message}`));
        await page.goto(`${root}/`);
        await page.getByRole('link', { name: 'Book a visit' }).first().click();
        await press(time(page, 'Monday', '10 to noon'));
        if (!isMade) throw new Error('The diary isn’t in the build');
        await fillIn(page);
        await page.evaluate(() => {
          window.isFull = true;
        });
        await bookIt(page).click();
        const isAt = words =>
          page.waitForFunction(
            start => document.activeElement?.textContent.startsWith(start),
            words
          );
        await isAt('Somebody has just taken that time, and we have no other');
        record('the last time going is said where the focus is', true);
        for (const times of ['once', 'twice']) {
          await bookIt(page).focus();
          await page.keyboard.press('Enter');
          await isAt('We need a time');
          record(`booking ${times} with none left is told`, true);
        }

        await page.evaluate(() => {
          const wait = window.setTimeout.bind(window);
          window.isDown = true;
          window.setTimeout = (done, ms, ...rest) => {
            if (window.isDown && ms === 300) throw new Error('No answer');
            return wait(done, ms, ...rest);
          };
        });
        await page.getByRole('link', { name: 'Who we are' }).first().click();
        await page.getByRole('link', { name: 'Book a visit' }).first().click();
        await tabTo(page, 'Try again');
        await page.evaluate(() => {
          window.isDown = false;
        });
        await page.keyboard.press('Enter');
        await isAt('Every time we have is taken');
        record('a retry that finds no times puts the focus on that', true);
        await context.close();
      },

      async lookup() {
        const record = recorder('lookup');
        const page = await open('/who');
        // The mock takes 200 ms to find a visit, so it fails where that does.
        await page.evaluate(() => {
          const wait = window.setTimeout.bind(window);
          window.isDown = true;
          window.setTimeout = (done, ms, ...rest) => {
            if (window.isDown && ms === 200) throw new Error('No answer');
            return wait(done, ms, ...rest);
          };
          // The router's own way to go to a page with no link to it here.
          window.history.pushState(null, '', '/visit/posy');
          window.dispatchEvent(new window.PopStateEvent('popstate'));
        });
        const words = 'We can’t see your visit right now.';
        const told = page.getByRole('alert').filter({ hasText: words });
        const isNew = async () => {
          await page
            .locator('[role="alert"]:not([data-told])', { hasText: words })
            .waitFor({ state: 'attached' });
          return (await told.count()) === 1;
        };
        record('a visit that can’t be found right now is told', await isNew());
        await told.evaluate(one => one.setAttribute('data-told', ''));
        await tabTo(page, 'Try again');
        await page.keyboard.press('Enter');
        record('and told again when it fails again', await isNew());
        await page.evaluate(() => {
          window.isDown = false;
        });
        await page.keyboard.press('Enter');
        await page.getByRole('heading', { name: /two stops away/ }).waitFor();
        await page.waitForFunction(
          () => document.activeElement?.tagName === 'H1'
        );
        record('once it’s there, the focus goes to its heading', true);

        // Straight from one visit to another, so nothing of the first is left.
        await page.evaluate(() => {
          window.isDown = true;
          window.history.pushState(null, '', '/visit/nobody');
          window.dispatchEvent(new window.PopStateEvent('popstate'));
        });
        await isNew();
        await tabTo(page, 'Try again');
        await page.evaluate(() => {
          window.isDown = false;
        });
        await page.keyboard.press('Enter');
        await page.waitForFunction(() =>
          document.activeElement?.textContent.startsWith('We can’t find that')
        );
        record('and when there’s no such visit, to the words for that', true);
        await page.context().close();
      },

      async visit() {
        const record = recorder('visit');
        const page = await open('/visit/posy');
        const heading = page.locator('main h1');
        await page.getByRole('heading', { name: /two stops away/ }).waitFor();
        record(
          'says how far off the van is, from its round',
          (await heading.textContent()) ===
            'Odile is two stops away, and about 40 minutes',
          await heading.textContent()
        );
        record(
          'and what to do before, one line for each job',
          (await page.getByRole('checkbox').count()) === 2
        );

        await tabTo(page, 'Change the time');
        await page.keyboard.press('Enter');
        const dialog = page.getByRole('dialog', { name: 'Change the time' });
        await time(dialog, 'Tomorrow', '8 to 10').waitFor({
          state: 'attached',
        });
        record(
          'the time can’t move until one is picked',
          await dialog.getByRole('button', { name: 'Move it' }).isDisabled()
        );
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        record(
          'Escape leaves it, and the focus goes back',
          (await focused(page)) === 'Change the time',
          await focused(page)
        );

        await page.keyboard.press('Enter');
        await press(time(dialog, 'Monday', '10 to noon'));
        await dialog.getByRole('button', { name: 'Move it' }).focus();
        await page.keyboard.press('Enter');
        await dialog.getByText(/hasn’t moved/).waitFor();
        record(
          'a time that has gone leaves the visit alone, with the focus on that',
          /just taken/.test(await focused(page)),
          await focused(page)
        );

        await press(time(dialog, 'Tomorrow', '8 to 10'));
        await dialog.getByRole('button', { name: 'Move it' }).click();
        await page
          .getByRole('heading', { name: 'Kit is coming tomorrow, 8 to 10 AM' })
          .waitFor();
        await dialog.waitFor({ state: 'hidden' });
        record(
          'another time moves the visit, and the focus is kept',
          (await focused(page)) === 'Change the time',
          await focused(page)
        );

        // Booked where we go on two days of the week, it only moves to those.
        const away = await open('/who');
        await away
          .getByRole('link', { name: 'Free tomorrow, 8 to 10' })
          .click();
        await time(away, 'Tomorrow', '8 to 10').waitFor({ state: 'attached' });
        record(
          'a plumber’s next free time opens the booking on it',
          await time(away, 'Tomorrow', '8 to 10').isChecked()
        );
        await fillIn(away, 'Quillstow');
        await away
          .getByRole('navigation', { name: 'Main' })
          .getByRole('link', { name: 'Prices' })
          .click();
        await away.getByRole('link', { name: 'Book a visit' }).last().click();
        await time(away, 'Tomorrow', '8 to 10').waitFor({ state: 'attached' });
        record(
          'a look at the prices keeps what was typed',
          (await away.getByLabel('Address').inputValue()) ===
            '14 Tallow Street' &&
            (await time(away, 'Tomorrow', '8 to 10').isChecked())
        );
        await bookIt(away).click();
        await away
          .getByRole('heading', { name: /tomorrow, 8 to 10/ })
          .waitFor();
        await away.getByRole('button', { name: 'Change the time' }).click();
        await time(away, 'Tomorrow', '1 to 3').waitFor({ state: 'attached' });
        record(
          'a visit only moves to a day we go to its town',
          (await away.getByRole('group', { name: 'Monday' }).count()) === 0
        );
        await away.context().close();

        await page.goto(`${root}/visit/nobody`);
        await page
          .getByRole('heading', { name: 'We can’t find that visit' })
          .waitFor();
        record('an address with no visit says so', true);
        await page.context().close();
      },

      async widths() {
        const record = recorder('widths');
        for (const width of [1440, 1024, 820, 390, 320]) {
          const page = await open('/', { viewport: { width, height: 844 } });
          const wide = [];
          for (const path of PAGES) {
            await page.goto(`${root}${path}`);
            await page.locator('main h1').waitFor();
            await page.waitForTimeout(300);
            const over = await page.evaluate(
              () => document.documentElement.scrollWidth - window.innerWidth
            );
            if (over > 0) wide.push(`${path} by ${over}`);
          }
          record(`every page fits ${width}`, !wide.length, wide.join(', '));
          await page.context().close();
        }
        const still = await open();
        const moving = await still.evaluate(
          () =>
            document
              .getAnimations()
              .filter(animation => animation.playState === 'running').length
        );
        record('nothing moves under reduced motion', moving === 0, `${moving}`);
        await still.context().close();
      },
    };

    for (const scenario of scenarios) {
      try {
        await all[scenario]();
      } catch (error) {
        recorder(scenario)('ran to its end', false, error.message);
      }
    }
    recorder('errors')('no errors', errors.length === 0, errors.join(' | '));
    await browser.close();
  }
  return results;
}
