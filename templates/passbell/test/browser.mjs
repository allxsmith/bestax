/**
 * Passbell in Chromium and WebKit, against a build of its project
 * (`browser-test passbell`): an order goes from the till to the kitchen and out
 * to a table, something late moves the rest back, a bill is paid, shared and
 * discounted, what runs out can't be sold, two tabs stay in step, what the
 * browser kept is checked before it's used, the keyboard gets everywhere, and
 * no page scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 820, 1440];
const PAGES = [
  '/',
  '/till',
  '/till/table-7/add/cheese',
  '/kitchen',
  '/tables',
  '/pay/table-10',
  '/pay/table-3/split',
  '/menu',
  '/today',
  '/today/drawer',
  '/nowhere',
];

async function open(browser, url, path = '/', { stored, ...options } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...options,
  });
  const page = await context.newPage();
  if (stored)
    await page.addInitScript(([key, text]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, text);
    }, stored);
  await page.goto(at(url, path));
  await page.locator('h1').first().waitFor({ state: 'attached' });
  return page;
}
const at = (url, path) => `${url.replace(/\/$/, '')}${path}`;

/** Whether it holds within a few seconds: the page follows a change a moment later. */
async function until(check) {
  for (let tries = 0; tries < 80; tries += 1) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}
const shows = locator =>
  locator
    .first()
    .waitFor({ timeout: 8000 })
    .then(
      () => true,
      () => false
    );
const focused = locator =>
  until(() => locator.evaluate(node => node === document.activeElement));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const menu = (page, name) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });
const titled = (page, name) =>
  shows(page.getByRole('heading', { level: 1, name, exact: true }));
const said = (page, text) => shows(page.getByText(text, { exact: true }));
const pick = (page, name) =>
  page.getByRole('radio', { name, exact: true }).press('Space');
/** A key on the till, whose name has its price in it. */
const key = (page, name) =>
  page.locator('.key').filter({ hasText: name }).first();
const ticket = page => page.locator('.ticket');
const has = (locator, text) =>
  until(async () => (await locator.innerText()).includes(text));

const SCENARIOS = {
  async order({ browser, url, check }) {
    const page = await open(browser, url);
    await check.now('both screens open on an order to send', async () =>
      Boolean(
        (await said(page, 'Table 7, not sent yet')) &&
        (await said(page, 'Ready about 12:46'))
      )
    );
    await check.now('a key with no choices goes straight on', async () => {
      await key(page, 'Coffee').click();
      return has(ticket(page), '$56.75');
    });
    await check.now('and leaves the focus by the keys', async () =>
      page.evaluate(() => document.activeElement?.closest('.ticket') === null)
    );
    await check.now('sending it tells the kitchen', async () => {
      await button(page, 'Send to the kitchen').click();
      return (
        (await said(page, 'Table 7, sent just now')) &&
        (await said(page, 'The kitchen has it.')) &&
        focused(ticket(page).getByRole('heading', { name: 'Table 7' }))
      );
    });
    await check.now('and the kitchen’s dial has it', async () => {
      await menu(page, 'Kitchen').click();
      return shows(page.getByRole('img', { name: /Table 7 at 12:46/ }));
    });
    await check.now('a reload keeps it', async () => {
      await page.reload();
      return titled(
        page,
        'Seven orders to finish. Table 6 is waiting on its fries.'
      );
    });
    await check.now('starting over puts it back', async () => {
      await button(page, 'Start the demo over').click();
      return titled(
        page,
        'Six orders to finish. Table 6 is waiting on its fries.'
      );
    });
    await page.context().close();
  },

  async options({ browser, url, check }) {
    const page = await open(browser, url, '/till/table-1');
    await check.now('a key with choices opens them', async () => {
      await key(page, 'Grilled cheese').click();
      return titled(page, 'Grilled cheese');
    });
    await check.now('the price follows what’s added', async () => {
      await pick(page, 'Brown');
      await page.getByRole('checkbox', { name: 'Ham' }).press('Space');
      await button(page, 'One more').click();
      return (await said(page, '2 at $10.00')) && (await said(page, '$20.00'));
    });
    await check.now('and it goes on the order as picked', async () => {
      await page.getByLabel('A note for the kitchen').fill('Cut in four');
      await button(page, 'Add to Table 1').click();
      const line = page.locator('.lines li').first();
      return (await has(line, 'Add ham, $1.50')) && has(line, 'Cut in four');
    });
    await check.now('its name opens it again, as it was', async () => {
      await page.getByRole('link', { name: 'Grilled cheese' }).click();
      await titled(page, 'Grilled cheese');
      return (
        (await page
          .getByRole('radio', { name: 'Brown', exact: true })
          .isChecked()) &&
        (await page.getByRole('checkbox', { name: 'Ham' }).isChecked()) &&
        (await page.getByLabel('How many?').inputValue()) === '2'
      );
    });
    await check.now('a change takes the line’s place', async () => {
      await button(page, 'One less').click();
      await button(page, 'Save the change').click();
      return (
        (await has(ticket(page), '$10.00')) &&
        (await page.locator('.lines li').count()) === 1
      );
    });
    await check.now('taking off the last leaves the focus there', async () => {
      await page.getByRole('button', { name: /^Take off/ }).press('Enter');
      return (
        (await shows(page.getByText(/^Nothing yet\./))) &&
        focused(ticket(page).getByRole('heading', { name: 'Table 1' }))
      );
    });
    await page.context().close();
  },

  async kitchen({ browser, url, check }) {
    const page = await open(browser, url, '/kitchen');
    const rows = page.locator('.cooking li');
    await check.now(
      'done takes it off, and the next has the focus',
      async () => {
        await button(page, 'Fries for Table 6: done').press('Enter');
        return (
          (await titled(page, 'Five orders to finish.')) &&
          focused(button(page, 'Chicken plate for To go, Bea: done'))
        );
      }
    );
    await check.now('Undo puts it back', async () => {
      await button(page, 'Undo').click();
      return until(async () => (await rows.count()) === 6);
    });
    await check.now('something late moves the rest back', async () => {
      const minute = button(page, 'Let a minute go by');
      for (let minutes = 0; minutes < 5; minutes += 1) await minute.click();
      return shows(page.getByRole('img', { name: /Table 9 at 12:36/ }));
    });
    await check.now('and the till says the new time', async () => {
      await menu(page, 'Tables').click();
      await page.getByRole('link', { name: /^Table 9/ }).click();
      return (
        (await said(page, 'Ready about 12:36')) &&
        said(page, 'It was 12:33. The kitchen is running behind.')
      );
    });
    await page.context().close();
  },

  async pay({ browser, url, check }) {
    const page = await open(browser, url, '/pay/table-10');
    await check.now('the next note up is picked, with the change', async () =>
      Boolean(
        (await titled(page, 'Table 10 owes $41.00')) &&
        (await has(page.locator('.give-back'), '$9.00')) &&
        (await said(page, 'One $5 and four $1s.'))
      )
    );
    const paid = button(page, 'Paid, and close the table');
    await check.now('too little can’t be taken', async () => {
      await pick(page, 'Other');
      await page.getByLabel('How much?').fill('40');
      return (
        (await said(page, 'That’s $1.00 too little')) &&
        (await paid.isDisabled())
      );
    });
    await check.now('another amount has its own change', async () => {
      await page.getByLabel('How much?').fill('41.25');
      return said(page, 'One quarter.');
    });
    await check.now('paying closes the table', async () => {
      await paid.click();
      return (
        (await titled(page, 'One table wants to pay')) &&
        shows(page.getByRole('link', { name: /^Table 10 Free/ }))
      );
    });
    await check.now('and the day has the money', async () => {
      await menu(page, 'Today').click();
      return titled(page, '$1,073.90 so far today');
    });
    await check.now('in the drawer too, since it was cash', async () => {
      await page.getByRole('link', { name: 'Count it' }).click();
      return titled(page, 'The drawer is $43.00 short');
    });
    await page.context().close();
  },

  async twice({ browser, url, check }) {
    const page = await open(browser, url, '/pay/table-10');
    await check.now(
      'a bill can’t be paid twice from another page',
      async () => {
        await pick(page, 'Card');
        await button(page, 'Ask for $41.00').click();
        await page.getByRole('link', { name: 'Split it' }).click();
        return (
          (await button(page, 'First: Cash').isDisabled()) &&
          (await titled(page, 'Table 10 has paid'))
        );
      }
    );
    await check.now('nor does it take you off the page you went to', async () =>
      page.url().endsWith('/pay/table-10/split')
    );
    await check.now('more can be paid for later, by everybody', async () => {
      await page.goto(at(url, '/pay/table-4/split'));
      await titled(page, 'Two people, $15.75 each');
      await button(page, 'First: Cash').click();
      await button(page, 'Second: Cash').click();
      await shows(page.getByText(/^Everybody has paid\./));
      await page.goto(at(url, '/till/table-4'));
      await key(page, 'Coffee').click();
      await button(page, 'Send to the kitchen').click();
      await page.getByRole('link', { name: 'Pay', exact: true }).click();
      await page.getByRole('link', { name: 'Split it' }).click();
      return (
        (await titled(page, 'Two people, $1.37 each')) &&
        shows(page.getByText(/^\$31\.50 is paid already\./))
      );
    });
    await page.context().close();
    const other = await open(browser, url, '/pay/table-4/split');
    await check.now('and by somebody who had nothing before', async () => {
      await pick(other, 'By what they had');
      const whose = other.getByRole('combobox', { name: /^Who had/ });
      await shows(whose.first());
      for (const each of await whose.all()) await each.selectOption('First');
      await button(other, 'First: Cash').click();
      await shows(other.getByText(/^Everybody has paid\./));
      await other.goto(at(url, '/till/table-4'));
      await key(other, 'Coffee').click();
      await button(other, 'Send to the kitchen').click();
      await other.goto(at(url, '/pay/table-4/split'));
      const shares = other.locator('.shares li');
      return (await has(shares.nth(0), '$1.38')) && has(shares.nth(1), '$1.37');
    });
    await other.context().close();
  },

  async split({ browser, url, check }) {
    const page = await open(browser, url, '/pay/table-3/split');
    await check.now('it’s shared evenly, the first paying the cent', async () =>
      Boolean(
        (await titled(page, 'Three people, $9.08 each')) &&
        (await has(page.locator('.shares'), '$9.09'))
      )
    );
    await check.now('by what they had follows who had what', async () => {
      await pick(page, 'By what they had');
      await page
        .getByRole('combobox', { name: 'Who had Fish sandwich' })
        .selectOption('Second');
      // Fries, a coffee and the sandwich with pickles are everybody's.
      return has(page.locator('.shares li').nth(1), '$16.75');
    });
    await check.now('one pays, and the focus goes to the next', async () => {
      await pick(page, 'Evenly');
      await button(page, 'First: Cash').press('Enter');
      return (
        (await said(page, 'Paid in cash')) &&
        (await has(page.locator('.still-to-pay'), '$18.16')) &&
        focused(button(page, 'Second: Cash'))
      );
    });
    await check.now('the card machine answers in its time', async () => {
      await button(page, 'Second: Card').click();
      return (
        (await said(page, 'Paid by card')) &&
        has(page.locator('.still-to-pay'), '$9.08')
      );
    });
    await check.now('the last one closes the table', async () => {
      await button(page, 'Third: Cash').press('Enter');
      const back = page.getByRole('link', { name: 'Back to the tables' });
      const isThere =
        (await shows(back)) &&
        (await focused(back)) &&
        (await shows(page.getByText(/^Everybody has paid\./)));
      await back.click();
      return (
        isThere && shows(page.getByRole('link', { name: /^Table 3 Free/ }))
      );
    });
    await page.context().close();
  },

  async discount({ browser, url, check }) {
    const page = await open(browser, url, '/till');
    const dialog = page.getByRole('dialog');
    await check.now('a discount is on the bill at once', async () => {
      await button(page, 'Discount').press('Enter');
      await dialog.getByRole('radio', { name: /^Neighbors/ }).press('Space');
      await button(dialog, 'Done').click();
      return (
        (await has(ticket(page), '-$5.40')) &&
        (await has(ticket(page), '$48.60')) &&
        focused(button(page, 'Discount'))
      );
    });
    await check.now('and comes along to the bill and the split', async () => {
      await button(page, 'Send to the kitchen').click();
      await page.getByRole('link', { name: 'Pay', exact: true }).click();
      const owes = await titled(page, 'Table 7 owes $48.60');
      await page.getByRole('link', { name: 'Split it' }).click();
      return owes && titled(page, 'Three people, $16.20 each');
    });
    await page.context().close();
  },

  async stock({ browser, url, check }) {
    const page = await open(browser, url, '/menu');
    const dialog = page.getByRole('dialog');
    await check.now('something runs out', async () => {
      await button(page, 'Fries: Plenty. Change').press('Enter');
      await dialog.getByRole('radio', { name: 'Run out' }).press('Space');
      await button(dialog, 'Save').click();
      return shows(button(page, 'Fries: Run out. Change'));
    });
    await check.now('and the till won’t sell it', async () => {
      await menu(page, 'Till').click();
      return key(page, 'Fries').isDisabled();
    });
    await check.now('nor send what was already rung up', async () => {
      await button(page, 'Send to the kitchen').click();
      return shows(page.getByText('Fries: none left, so nothing is sent.'));
    });
    await check.now('nor open its options and add it', async () => {
      await page.goto(at(url, '/till/table-1/add/pie'));
      return button(page, 'Run out').isDisabled();
    });
    await check.now('no more than are left can be rung up', async () => {
      await page.goto(at(url, '/till/table-1'));
      for (let more = 0; more < 4; more += 1) {
        await key(page, 'Chicken plate').click();
        await button(page, 'Add to Table 1').click();
        await has(ticket(page), `$${14 * (more + 1)}.00`);
      }
      return until(() => key(page, 'Chicken plate').isDisabled());
    });
    await page.context().close();
  },

  async day({ browser, url, check }) {
    const page = await open(browser, url, '/today');
    const dialog = page.getByRole('dialog');
    await check.now('money back needs a reason', async () => {
      await button(page, 'Give money back').press('Enter');
      await dialog.getByLabel('What for?').fill('One coffee, Table 4');
      await dialog.getByLabel('How much?').fill('2.75');
      await button(dialog, 'Give it back').click();
      return focused(dialog.getByLabel('Why?'));
    });
    await check.now('and is on the list with one', async () => {
      await dialog.getByLabel('Why?').fill('It was cold');
      await page.keyboard.press('Enter');
      return has(page.locator('.given'), '-$2.75');
    });
    await check.now('the drawer’s title follows the count', async () => {
      await page.getByRole('link', { name: 'Count it' }).click();
      const over = await titled(page, 'The drawer is $0.75 over');
      await page.getByLabel('$1', { exact: true }).fill('31');
      return over && titled(page, 'The drawer is $0.25 short');
    });
    await check.now('a count that isn’t one is refused', async () => {
      await page.getByLabel('Dimes').fill('lots');
      await button(page, 'Save the count').click();
      return (
        (await said(page, 'A whole number, up to 9999')) &&
        focused(page.getByLabel('Dimes'))
      );
    });
    await check.now('and a good one is kept', async () => {
      await page.getByLabel('Dimes').fill('12');
      await button(page, 'Save the count').click();
      return (
        (await shows(page.getByText(/Counted at 12:24\.$/))) &&
        shows(page.getByRole('link', { name: 'Count it again' }))
      );
    });
    await page.context().close();
  },

  async togo({ browser, url, check }) {
    const page = await open(browser, url, '/tables');
    const dialog = page.getByRole('dialog');
    await check.now('an order to go needs a name', async () => {
      await button(page, 'New order to go').press('Enter');
      await button(dialog, 'Start the order').click();
      return said(dialog, 'Ask what name to call out');
    });
    await check.now('and opens on the till under it', async () => {
      await dialog.getByLabel('What name is it for?').fill('Table 4');
      await page.keyboard.press('Enter');
      return shows(
        ticket(page).getByRole('heading', { name: 'To go, Table 4' })
      );
    });
    await check.now('it’s on the list, and can be cancelled', async () => {
      await menu(page, 'Tables').click();
      await page
        .getByRole('link', { name: /^To go, Table 4 Nothing on it yet/ })
        .click();
      await button(page, 'Cancel this order').click();
      await shows(page.getByRole('link', { name: /^To go, Bea/ }));
      return (
        (await page.getByRole('link', { name: /^To go, Table 4/ }).count()) ===
        0
      );
    });
    await check.now('the till moves on from one that’s gone', async () => {
      await button(page, 'New order to go').click();
      await dialog.getByLabel('What name is it for?').fill('Ann');
      await page.keyboard.press('Enter');
      await key(page, 'Lemonade').click();
      await button(page, 'Send to the kitchen').click();
      await menu(page, 'Kitchen').click();
      const minute = button(page, 'Let a minute go by');
      const done = button(page, 'Lemonade for To go, Ann: done');
      // Hers waits for the drinks that are on.
      await button(page, '2 Lemonades for To go, Bea: done').click();
      for (let more = 0; more < 20 && !(await done.isVisible()); more += 1)
        await minute.click();
      await done.click();
      await menu(page, 'Tables').click();
      await page.getByRole('link', { name: /^To go, Ann/ }).click();
      await button(page, 'Paid, and close the table').click();
      await menu(page, 'Till').click();
      return shows(ticket(page).getByRole('heading', { name: 'Table 1' }));
    });
    await check.now('a place there isn’t says so', async () => {
      await page.goto(at(url, '/pay/table-99'));
      return titled(page, 'Nothing here');
    });
    await page.context().close();
  },

  async tabs({ browser, url, check }) {
    const till = await open(browser, url, '/till');
    const kitchen = await till.context().newPage();
    await kitchen.goto(at(url, '/kitchen'));
    await check.now('the kitchen’s tab hears of an order', async () => {
      await button(till, 'Send to the kitchen').click();
      return titled(
        kitchen,
        'Seven orders to finish. Table 6 is waiting on its fries.'
      );
    });
    await check.now('and the till’s of the time it is', async () => {
      await button(kitchen, 'Let a minute go by').click();
      return shows(till.getByText('Wednesday, 12:25 PM'));
    });
    await till.context().close();
  },

  async stored({ browser, url, check }) {
    for (const [name, stored] of [
      ['words that aren’t JSON', ['passbell-till', 'the till']],
      ['another shape', ['passbell-kitchen', '{"now":744}']],
      [
        'something not on the menu',
        [
          'passbell-kitchen',
          JSON.stringify({
            now: 744,
            left: {},
            orders: [
              {
                no: 1,
                tab: 'x',
                name: 'Table 1',
                sentAt: 744,
                told: 750,
                due: 750,
                lines: [],
                jobs: [
                  {
                    item: 'swan',
                    count: 1,
                    spot: 0,
                    from: 744,
                    to: 750,
                    isOn: true,
                    isDone: false,
                  },
                ],
              },
            ],
          }),
        ],
      ],
    ]) {
      const page = await open(browser, url, '/', { stored });
      await check.now(`${name}: lunch opens as it first was`, () =>
        said(page, 'Ready about 12:46')
      );
      await page.context().close();
    }
  },

  async keyboard({ browser, url, check, engine }) {
    const page = await open(browser, url, '/tables');
    // Safari's Tab stops at links only with Option held down.
    const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    await check.now('the first stop skips to the page', async () => {
      await page.keyboard.press(tab);
      const skip = page.getByRole('link', { name: 'Skip to the page' });
      const first = await focused(skip);
      await page.keyboard.press('Enter');
      return first && focused(page.locator('#main'));
    });
    await check.now('a dialog opens, closes and gives it back', async () => {
      await button(page, 'New order to go').focus();
      await page.keyboard.press('Enter');
      const opened = await shows(page.getByRole('dialog'));
      await page.keyboard.press('Escape');
      return opened && focused(button(page, 'New order to go'));
    });
    await check.now('the arrows go along the notes', async () => {
      await page.goto(at(url, '/pay/table-10'));
      await page.getByRole('radio', { name: '$50' }).press('ArrowRight');
      return has(page.locator('.give-back'), '$19.00');
    });
    await page.context().close();
  },

  async layout({ browser, url, check }) {
    for (const width of WIDTHS)
      for (const colorScheme of ['light', 'dark']) {
        const wide = [];
        const problems = [];
        for (const path of PAGES) {
          const page = await open(browser, url, path, {
            viewport: { width, height: 800 },
            colorScheme,
          });
          page.on('pageerror', error => problems.push(error.message));
          await page.evaluate(() => document.fonts.ready);
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          );
          if (over > 0) wide.push(`${path} by ${over}`);
          problems.push(
            ...(await page.evaluate(() =>
              [...document.querySelectorAll('button, a')]
                .filter(
                  each =>
                    !each.textContent.trim() && !each.getAttribute('aria-label')
                )
                .map(each => each.outerHTML.slice(0, 80))
            ))
          );
          if ((await page.locator('h1').count()) !== 1)
            problems.push(`${path} has no one h1`);
          await page.context().close();
        }
        check.result(
          `${width} ${colorScheme}: nothing scrolls sideways`,
          wide.length === 0,
          wide.join(', ')
        );
        check.result(
          `${width} ${colorScheme}: one h1 each, every control named`,
          problems.length === 0,
          problems.join(', ')
        );
      }
    // The tags round the dial, as the minutes go by and orders bunch up.
    for (const width of [320, 1440]) {
      const page = await open(browser, url, '/kitchen', {
        viewport: { width, height: 900 },
      });
      const faults = [];
      for (let minute = 0; minute < 15; minute += 1) {
        faults.push(
          ...(await page.evaluate(now => {
            const boxes = [
              ...document.querySelectorAll('.kitchen-dial .dial-tag rect'),
            ].map(each => each.getBoundingClientRect());
            const face = document
              .querySelector('.kitchen-dial .dial-face')
              .getBoundingClientRect();
            const middle = face.left + face.width / 2;
            const center = face.top + face.height / 2;
            const nearest = (from, to, point) =>
              Math.max(from, Math.min(to, point));
            return [
              boxes.some((a, index) =>
                boxes
                  .slice(index + 1)
                  .some(
                    b =>
                      a.left < b.right &&
                      b.left < a.right &&
                      a.top < b.bottom &&
                      b.top < a.bottom
                  )
              ) && `${now}: two tags meet`,
              boxes.some(
                each =>
                  Math.hypot(
                    nearest(each.left, each.right, middle) - middle,
                    nearest(each.top, each.bottom, center) - center
                  ) <
                  face.width / 2 - 0.5
              ) && `${now}: a tag is on the dial`,
              boxes.some(
                each => each.left < 0 || each.right > window.innerWidth
              ) && `${now}: a tag is off the screen`,
            ].filter(Boolean);
          }, minute))
        );
        await button(page, 'Let a minute go by').click();
      }
      check.result(
        `${width}: the dial’s tags keep apart and off it`,
        faults.length === 0,
        faults.join(', ')
      );
      await page.context().close();
    }
    const page = await open(browser, url);
    await check.now('nothing moves for who asks for less motion', () =>
      page.evaluate(() =>
        getComputedStyle(document.querySelector('.button'))
          .transitionDuration.split(',')
          .every(each => parseFloat(each) === 0)
      )
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios, log }) {
  const results = [];
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const [name, scenario] of Object.entries(SCENARIOS)) {
        if (scenarios && !scenarios.includes(name)) continue;
        const result = (step, ok, detail = '') => {
          results.push({ scenario: `${engine} ${name}`, step, ok, detail });
          log?.(`${ok ? 'ok  ' : 'FAIL'} ${engine} ${name}: ${step} ${detail}`);
        };
        const now = async (step, test) => {
          try {
            result(step, Boolean(await test()));
          } catch (error) {
            result(step, false, error.message.split('\n')[0]);
          }
        };
        try {
          await scenario({ browser, url, engine, check: { now, result } });
        } catch (error) {
          result('runs to its end', false, error.message.split('\n')[0]);
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
