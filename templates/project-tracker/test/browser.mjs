/**
 * Tallshelf in Chromium and WebKit, against a build of its project
 * (`browser-test project-tracker`): what doesn't fit can be moved and put back,
 * a book moves between the piles by key, by drag and by button, a typed line
 * becomes something to do, the pages agree with each other, and no page
 * scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const WIDTHS = [320, 390, 820, 1100, 1440];
const PAGES = [
  '/',
  '/piles',
  '/list',
  '/list?only=stuck',
  '/timeline',
  '/calendar',
  '/things/18',
  '/things/12',
  '/next',
  '/mine',
  '/going',
  '/going?shelf=all',
  '/things/999',
  '/nowhere',
];

async function open(browser, url, path = '/', options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...options,
  });
  const page = await context.newPage();
  await page.goto(`${url.replace(/\/$/, '')}${path}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

/** Whether it holds within a few seconds. */
async function until(check) {
  for (let tries = 0; tries < 50; tries += 1) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}
const focused = locator =>
  until(() => locator.evaluate(node => node === document.activeElement));
const shows = locator =>
  locator.waitFor({ timeout: 5000 }).then(
    () => true,
    () => false
  );
const button = (within, name) =>
  within.getByRole('button', { name, exact: true });
const link = (within, name) => within.getByRole('link', { name, exact: true });
/** Ticks a box the way a pointer does, on what is drawn for it. */
const tick = (within, name) =>
  within
    .locator('label', { has: within.page().getByLabel(name, { exact: true }) })
    .click();
const main = page => page.getByRole('main');
const nav = page => page.getByRole('navigation', { name: 'Main' });
/** Moves between pages with the bar, so the morning isn't started over. */
const go = async (page, name) => {
  await nav(page)
    .getByRole('link', { name, exact: typeof name === 'string' })
    .click();
};
const title = async page =>
  (await page.getByRole('heading', { level: 1 }).innerText()).replace(
    /\s+/g,
    ' '
  );
/** What the pages said to screen readers last. */
const said = (page, text) =>
  until(async () =>
    (await page.getByRole('status').allInnerTexts()).some(each =>
      each.includes(text)
    )
  );

const SCENARIOS = {
  async 'every-page-keeps-its-width'({ browser, url, expect }) {
    for (const width of WIDTHS)
      for (const path of PAGES) {
        const page = await open(browser, url, path, {
          viewport: { width, height: 900 },
        });
        await page.waitForTimeout(200);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        const heads = await page.getByRole('heading', { level: 1 }).count();
        expect(
          `${path} fits ${width}, with one main heading`,
          over <= 0 && heads === 1,
          `over by ${over}, ${heads} headings`
        );
        await page.context().close();
      }
  },

  async 'what-does-not-fit-moves-and-comes-back'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'it says what has to come off',
      (await title(page)) === 'It won’t all fit. Seven days have to come off.'
    );
    await button(main(page), 'Move all three').click();
    expect(
      'it fits once they’re moved',
      await until(async () => /^It all fits/.test(await title(page)))
    );
    expect('it is said', await said(page, 'this one fits'));
    await go(page, 'Next shelf');
    expect(
      'the next shelf has them',
      await shows(main(page).getByText('29 days on it so far, and room for 13'))
    );
    await go(page, 'Our work');
    await link(main(page), 'See the next shelf').waitFor();
    await page.context().close();

    const again = await open(browser, url);
    await button(main(again), 'Move all three').click();
    await button(main(again), 'Put them back').click();
    expect(
      'and they can be put back',
      await until(async () => /^It won’t all fit/.test(await title(again)))
    );
    await again.context().close();
  },

  async 'a-book-opens-and-starts'({ browser, url, expect }) {
    const page = await open(browser, url);
    const book = main(page).getByRole('button', {
      name: /^Order the case glass, 1 day, Casey, not started, was due Friday/,
    });
    await book.focus();
    await page.keyboard.press('Enter');
    const start = button(page, 'Start: Order the case glass').last();
    expect('the book says what comes next', await shows(start));
    await start.click();
    expect(
      'it is in hand',
      await said(page, 'Order the case glass is in hand')
    );
    await page.keyboard.press('Escape');
    await main(page)
      .getByRole('button', {
        name: /^Order the case glass, 1 day, Casey, in hand/,
      })
      .click();
    await button(page, 'Open').click();
    expect(
      'and opens as a page of its own',
      await until(async () => (await title(page)) === 'Order the case glass')
    );
    await button(main(page), 'It’s done').click();
    expect(
      'finishing it frees what waited for it',
      await until(
        async () =>
          !(await main(page).getByText('One thing waits for it').count())
      )
    );
    await page.context().close();
  },

  async 'a-book-moves-by-key'({ browser, url, expect }) {
    const page = await open(browser, url, '/piles');
    const book = () =>
      main(page).getByRole('button', { name: /^Record the boat builders/ });
    const pile = name => page.getByRole('list', { name, exact: true });
    await book().focus();
    await page.keyboard.press('m');
    expect('it says what was picked up', await said(page, 'Picked up Record'));
    await page.keyboard.press('ArrowRight');
    expect(
      'an arrow takes it to the next pile, with the focus',
      (await until(
        async () =>
          (await pile('Being checked')
            .getByRole('button', { name: /^Record the boat/ })
            .count()) === 1
      )) && (await focused(book()))
    );
    await page.keyboard.press('/');
    await page.getByRole('combobox').fill('no such thing');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Escape');
    await until(async () => !(await page.getByRole('combobox').count()));
    expect(
      'a box over the piles has its own keys',
      (await pile('Being checked')
        .getByRole('button', { name: /^Record the boat/ })
        .count()) === 1
    );
    await page.keyboard.press('Escape');
    expect(
      'Escape leaves it where it was',
      await until(
        async () =>
          (await pile('In hand')
            .getByRole('button', { name: /^Record the boat/ })
            .count()) === 1
      )
    );
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect(
      'Enter puts it down, at the bottom',
      await said(page, '“Being checked”, 1st of 2 from the bottom')
    );
    expect('and it keeps the focus', await focused(book()));
    const names = await pile('Being checked')
      .getByRole('button')
      .evaluateAll(all => all.map(each => each.dataset.thing));
    expect('the pile has it last', names.join() === '21,25', names.join());
    await page.context().close();
  },

  async 'a-book-moves-by-drag'({ browser, url, expect }) {
    const page = await open(browser, url, '/piles');
    const book = main(page).getByRole('button', { name: /^Draw the poster/ });
    const pile = page.getByRole('list', { name: 'Done', exact: true });
    await book.dragTo(pile, { targetPosition: { x: 100, y: 20 } });
    expect(
      'dropped on a pile, it stays there',
      await until(
        async () =>
          (await pile
            .getByRole('button', { name: /^Draw the poster/ })
            .count()) === 1
      )
    );
    expect(
      'and its days are counted there',
      await shows(main(page).getByText('11 days, 5 things'))
    );
    await page.context().close();
  },

  async 'a-book-moves-by-button-on-a-phone'({ browser, url, expect }) {
    const page = await open(browser, url, '/piles', {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    await main(page)
      .getByRole('button', { name: /^Plan the lighting/ })
      .click();
    await button(page, 'Pick it up').click();
    const hand = page.getByRole('region', { name: 'In your hand' });
    expect('it’s in the hand', await shows(hand));
    await button(hand, 'Being checked').click();
    await button(hand, 'Put it down').click();
    expect(
      'it’s put down in the pile that shows',
      (await until(async () => !(await hand.count()))) &&
        (await shows(
          page
            .getByRole('list', { name: 'Being checked', exact: true })
            .getByRole('button', { name: /^Plan the lighting/ })
        ))
    );
    await page.context().close();
  },

  async 'a-line-becomes-a-book'({ browser, url, expect }) {
    const page = await open(browser, url);
    await page.keyboard.press('n');
    const box = page.getByRole('combobox');
    await box.fill('Varnish the oars 2 days Tobiah by Jun 2');
    const option = page.getByRole('option').first();
    const words = await option.innerText();
    expect(
      'it reads the size, the person and the day',
      [
        'Varnish the oars',
        '2 days',
        'Tobiah Renn',
        'Wednesday, June 2',
        'The hall',
      ].every(each => words.includes(each)),
      words
    );
    await box.press('Enter');
    expect(
      'Enter adds it and opens it',
      await until(async () => (await title(page)) === 'Varnish the oars')
    );
    await go(page, 'Next shelf');
    expect(
      'it’s on the next shelf',
      await shows(main(page).getByText('24 days on it so far'))
    );

    await page.keyboard.press('/');
    await box.fill('Oil the hinges');
    await box.press('ArrowDown');
    await until(async () => (await page.getByRole('option').count()) > 0);
    const add = page.getByRole('option', { name: /^Add “Oil the hinges”/ });
    await add.click({ modifiers: [] });
    expect(
      'with no date, it waits to be planned',
      await until(
        async () =>
          (await title(page)) === 'Oil the hinges' &&
          (await main(page).getByText('Waiting to be planned').count()) === 1
      )
    );

    await page.keyboard.press('/');
    await box.fill('Count the rivets 0 days');
    expect(
      'a size that can’t be is left in the name',
      await until(async () =>
        /Add “Count the rivets 0 days”/.test(
          await page.getByRole('listbox').innerText()
        )
      )
    );
    await box.press('Escape');

    await page.keyboard.press('/');
    await box.fill('Sweep up 1 day by Friday');
    await box.press('Shift+Enter');
    expect(
      'Shift and Enter adds it and stays open',
      (await said(page, 'Sweep up is added')) &&
        (await until(async () => (await box.inputValue()) === '')) &&
        (await focused(box))
    );
    await box.press('Escape');
    await page.keyboard.press('/');
    await box.fill('crane');
    await page.getByRole('option', { name: /^Book the crane/ }).click();
    expect(
      'a word finds what’s there',
      await until(async () => (await title(page)) === 'Book the crane')
    );
    await page.context().close();
  },

  async 'the-list-narrows-and-ticks'({ browser, url, expect }) {
    const page = await open(browser, url, '/list');
    const rows = () => page.locator('tbody tr').count();
    expect('it lists what’s left', (await rows()) === 14);
    await button(main(page), 'Late or stuck').click();
    expect(
      'a view narrows it, in the address too',
      (await until(async () => (await rows()) === 6)) &&
        page.url().includes('only=stuck')
    );
    await button(main(page), 'Left to do').click();
    await button(main(page), 'Filter').click();
    await page.getByLabel('Who', { exact: true }).selectOption('dov');
    await page.keyboard.press('Escape');
    await until(async () => (await rows()) === 3);
    await button(main(page), 'Save this view').click();
    await page.getByLabel('What to call it').fill('Dov’s');
    await page.keyboard.press('Enter');
    const own = button(main(page), 'Dov’s');
    expect('a view can be saved', await shows(own));
    await page.goto(`${url.replace(/\/$/, '')}/list`);
    await own.click();
    expect(
      'and is there the next time',
      await until(async () => (await rows()) === 3)
    );
    await button(main(page), 'Forget this view').click();
    expect(
      'until it’s forgotten',
      await until(async () => !(await own.count()) && (await rows()) === 14)
    );
    await tick(main(page), 'Mark Draw the poster done');
    const undo = button(main(page), 'Undo');
    expect(
      'a tick takes it off and the focus goes to Undo',
      (await until(async () => (await rows()) === 13)) && (await focused(undo))
    );
    await button(main(page), 'Filter').click();
    const part = page.getByLabel('Part of', { exact: true });
    await part.focus();
    await part.selectOption('words');
    await until(() => page.url().includes('area='));
    expect('a filter keeps the focus after a tick', await focused(part));
    await part.selectOption('');
    await page.keyboard.press('Escape');
    await undo.click();
    expect('Undo puts it back', await until(async () => (await rows()) === 14));
    const due = page.getByRole('columnheader', { name: 'Due' });
    await due.getByRole('button').click();
    expect(
      'the dates can be turned round',
      await until(
        async () =>
          (await due.getAttribute('aria-sort')) === 'descending' &&
          /May 21/.test(await page.locator('tbody tr').first().innerText())
      )
    );
    await page.context().close();
  },

  async 'the-pages-agree'({ browser, url, expect }) {
    const page = await open(browser, url);
    await button(main(page), 'Start: Get the budget signed').click();
    await said(page, 'in hand');
    await go(page, 'How it’s going');
    expect(
      'it starts two days behind',
      await until(async () =>
        /^Two days behind, and catching up/.test(await title(page))
      )
    );
    await go(page, 'My work');
    await tick(main(page), 'Mark Order the case glass done');
    expect(
      'the next thing takes the headline',
      await until(
        async () =>
          (await title(page)) === 'Morning, Casey. Get the budget signed.'
      )
    );
    await go(page, 'How it’s going');
    expect(
      'the day is counted today',
      await shows(main(page).getByText('20 days of work done so far today'))
    );
    expect(
      'and it no longer holds anything up',
      !(await main(page).getByText('Order the case glass').count()) ||
        !(await main(page)
          .getByText('Needs first: Order the case glass')
          .count())
    );
    await page.context().close();
  },

  async 'one-thing-can-be-changed'({ browser, url, expect }) {
    const page = await open(browser, url, '/things/18');
    await tick(main(page), 'Mark the floor');
    await page.getByLabel('Say something').fill('Friday is clear.');
    await page.keyboard.press('Enter');
    expect(
      'what’s said shows',
      await shows(main(page).getByText('Friday is clear.'))
    );
    expect(
      'the tick stays',
      await page.getByLabel('Mark the floor').isChecked()
    );
    await page.getByRole('button', { name: 'More to do with it' }).click();
    await page.getByRole('menuitem', { name: 'Change it' }).click();
    const days = page.getByLabel('Days it takes');
    await days.fill('none');
    await button(page, 'Save').click();
    expect(
      'a size that isn’t days is refused',
      (await shows(page.getByText('Type whole days, from 1 to 20'))) &&
        (await focused(days))
    );
    await days.fill('3');
    await button(page, 'Save').click();
    expect(
      'a good one is saved, and written down',
      await shows(main(page).getByText('Size went from 4 days to 3, by Casey'))
    );
    await page.getByRole('button', { name: 'Hand it over' }).click();
    await page.getByRole('menuitem', { name: 'Saoirse Lunt' }).click();
    expect(
      'it can be handed over',
      await shows(main(page).getByText('Handed to Saoirse, by Casey'))
    );
    await go(page, 'Our work');
    expect(
      'the shelf has one day less',
      await until(async () =>
        /^It won’t all fit. Six days/.test(await title(page))
      )
    );
    await page.context().close();
  },

  async 'planning-keeps-its-place'({ browser, url, expect }) {
    const page = await open(browser, url, '/next');
    const later = button(main(page), 'Later: Rope-tying table');
    await later.focus();
    await page.keyboard.press('Enter');
    expect(
      'it’s one later, with the focus still on it',
      (await said(page, 'Rope-tying table is later, number 2 of 5')) &&
        (await focused(later))
    );
    await button(main(page), 'Put on: Rope-tying table').focus();
    await page.keyboard.press('Enter');
    expect(
      'put on, it’s counted',
      await shows(main(page).getByText('25 days on it so far'))
    );
    expect(
      'and the focus stays in the list',
      await until(() =>
        page.evaluate(() => Boolean(document.activeElement?.closest('.plan')))
      )
    );
    await page.context().close();
  },

  async 'the-calendar-moves'({ browser, url, expect }) {
    const page = await open(browser, url, '/calendar');
    expect(
      'it starts with this shelf',
      (await title(page)) === 'May 10 to June 6'
    );
    const on = button(main(page), 'A week later');
    await on.click();
    expect(
      'it goes on a week',
      await until(async () => (await title(page)) === 'May 17 to June 13')
    );
    expect('and ends with the opening', await on.isDisabled());
    await page.context().close();

    const phone = await open(browser, url, '/calendar', {
      viewport: { width: 390, height: 844 },
    });
    await button(phone, 'Friday, May 21, 5 things').click();
    expect(
      'a day on a phone goes to its list',
      await focused(phone.getByRole('region', { name: 'Friday, May 21' }))
    );
    await phone.context().close();
  },

  async 'the-keys-work-and-turn-off'({ browser, url, expect }) {
    const page = await open(browser, url, '/list');
    await page.keyboard.press('j');
    await page.keyboard.press('j');
    expect(
      'J goes down the list',
      await focused(link(main(page), 'Get the budget signed'))
    );
    await page.keyboard.press('d');
    expect('D counts a day', await said(page, 'Get the budget signed is done'));
    await page.keyboard.press('g');
    await page.keyboard.press('p');
    expect(
      'G and P go to the piles',
      await until(() => /\/piles$/.test(page.url()))
    );
    await page.keyboard.press('?');
    const keys = page.getByRole('dialog', { name: 'Every shortcut' });
    expect('a question mark lists them', await shows(keys));
    await tick(keys, 'Use these keys');
    await page.keyboard.press('Escape');
    await until(async () => !(await keys.isVisible()));
    await page.keyboard.press('/');
    await page.waitForTimeout(300);
    expect(
      'and they can be turned off',
      (await page.getByRole('combobox').count()) === 0
    );
    await page.context().close();
  },

  async 'the-menu-on-a-phone'({ browser, url, expect }) {
    const phone = await open(browser, url, '/', {
      viewport: { width: 390, height: 844 },
    });
    await button(phone, 'Menu').click();
    const pages = phone.getByRole('navigation', { name: 'Pages' });
    await link(pages, 'My work').click();
    expect(
      'the menu opens a page and closes',
      (await until(async () => /^Morning, Casey/.test(await title(phone)))) &&
        (await until(async () => !(await pages.isVisible())))
    );
    await phone.context().close();
  },

  async 'a-full-next-shelf-shows-everything'({ browser, url, expect }) {
    const page = await open(browser, url);
    await button(page, 'Move all three').click();
    await button(page, 'Put them back').waitFor();
    expect(
      'moving them leaves the focus by what it did',
      await focused(page.getByRole('heading', { name: 'It fits now' }))
    );
    await go(page, 'Next shelf');
    const put = main(page).getByRole('button', { name: /^Put on: / });
    await put.first().waitFor();
    for (let left = await put.count(); left > 0; left -= 1) {
      await put.first().click();
      await until(async () => (await put.count()) === left - 1);
    }
    await page.keyboard.press('n');
    await page
      .getByRole('combobox')
      .fill('Build the signs 5 days by Jun 2 Casey');
    await page.keyboard.press('Shift+Enter');
    await until(
      async () => (await page.getByRole('combobox').inputValue()) === ''
    );
    await page.getByRole('combobox').press('Escape');
    expect(
      'it says how much is too many',
      /too many/.test(await main(page).innerText())
    );
    expect(
      'and what doesn’t fit can be opened',
      await shows(
        page
          .getByRole('list', { name: 'What doesn’t fit' })
          .getByRole('button')
          .first()
      )
    );
    await page.context().close();
  },

  async 'putting-back-keeps-the-days'({ browser, url, expect }) {
    const page = await open(browser, url, '/things/18');
    await page.getByRole('button', { name: 'More to do with it' }).click();
    await page.getByRole('menuitem', { name: 'Change it' }).click();
    await page.getByLabel('Days it takes').fill('6');
    await button(page, 'Save').click();
    await go(page, 'Our work');
    await button(page, 'Move all four').click();
    await button(page, 'Put them back').click();
    await button(page, 'Move all four').waitFor();
    await link(main(page), 'Labels in large print').first().click();
    expect(
      'a thing put back is due when it was',
      await shows(main(page).getByText('Thursday, May 20'))
    );

    await page.getByRole('button', { name: 'More to do with it' }).click();
    await page.getByRole('menuitem', { name: 'Change it' }).click();
    const due = page.getByLabel('Due', { exact: true });
    await due.press('ControlOrMeta+a');
    await due.pressSequentially('06312027');
    await page.keyboard.press('Tab');
    expect(
      'a day there isn’t is refused, and it’s said',
      (await shows(page.getByText('Type a day like 06/12/2027').first())) &&
        (await due.getAttribute('aria-invalid')) === 'true' &&
        (await said(page, 'Type a day like 06/12/2027'))
    );
    await button(page, 'Save').click();
    expect('and nothing is saved', await focused(due));
    await due.press('ControlOrMeta+a');
    await due.pressSequentially('06122027');
    await page.keyboard.press('Tab');
    await button(page, 'Save').click();
    expect(
      'due on the opening day, it’s on the last shelf',
      await shows(main(page).getByText('Last shelf', { exact: true }))
    );
    await page.getByRole('button', { name: 'More to do with it' }).click();
    await page.getByRole('menuitem', { name: 'Change it' }).click();
    await due.press('ControlOrMeta+a');
    await due.pressSequentially('06202027');
    await page.keyboard.press('Tab');
    await button(page, 'Save').click();
    await shows(main(page).getByText('Sunday, June 20'));
    await go(page, 'Next shelf');
    expect(
      'due after every shelf, it waits for one',
      await shows(button(main(page), 'Put on: Labels in large print'))
    );
    await page.context().close();
  },

  async 'putting-right-what-was-done'({ browser, url, expect }) {
    const page = await open(browser, url, '/things/10');
    await page.getByRole('button', { name: 'More to do with it' }).click();
    await page.getByRole('menuitem', { name: 'Change it' }).click();
    await page.getByLabel('What', { exact: true }).fill('Wall words');
    await page.getByLabel('Days it takes').fill('6');
    await button(page, 'Save').click();
    await until(async () => (await title(page)) === 'Wall words');
    await go(page, 'How it’s going');
    expect(
      'a size put right is work already done, not today’s',
      await shows(main(page).getByText('21 days of work done by Friday night.'))
    );
    expect(
      'and the finished list has its new name',
      (await main(page).getByText('Wall words').count()) === 1 &&
        (await main(page).getByText('Write the wall text').count()) === 0
    );
    await page.goBack();
    await page.getByRole('button', { name: 'More to do with it' }).click();
    await page.getByRole('menuitem', { name: /Not started/ }).click();
    await go(page, 'How it’s going');
    expect(
      'taken back, its days are off the chart too',
      (await shows(
        main(page).getByText('15 days of work done by Friday night.')
      )) && (await shows(main(page).getByText('Done, 15')))
    );
    await page.context().close();
  },

  async 'a-book-moves-by-button-on-a-tablet'({ browser, url, expect }) {
    const page = await open(browser, url, '/piles', {
      viewport: { width: 1100, height: 800 },
      hasTouch: true,
    });
    await main(page)
      .getByRole('button', { name: /^Plan the lighting/ })
      .click();
    await button(page, 'Pick it up').click();
    const hand = page.getByRole('region', { name: 'In your hand' });
    await button(hand, 'Being checked').click();
    await button(hand, 'Put it down').click();
    expect(
      'it can be put down without a key',
      await shows(
        page
          .getByRole('list', { name: 'Being checked', exact: true })
          .getByRole('button', { name: /^Plan the lighting/ })
      )
    );
    await page.context().close();
  },

  async 'the-keys-mind-where-they-are'({ browser, url, expect }) {
    const page = await open(browser, url, '/piles');
    await page.keyboard.press('j');
    await page.keyboard.press('g');
    await page.keyboard.press('m');
    expect(
      'G and M goes to my work from a book in a pile',
      await until(async () => (await title(page)).startsWith('Morning, Casey'))
    );
    await go(page, 'Next shelf');
    await link(main(page), 'Rope-tying table').focus();
    await page.keyboard.press('m');
    expect(
      'M on a book that isn’t in a pile says why',
      (await shows(
        page.getByText(/Rope-tying table” isn’t on the first shelf/)
      )) && page.url().endsWith('/next')
    );
    await page.goBack();
    await link(main(page), 'Fit the nine cases').focus();
    await page.keyboard.down('d');
    for (let times = 0; times < 5; times += 1) await page.keyboard.down('d');
    await page.keyboard.up('d');
    expect(
      'D held down counts one day',
      (await shows(main(page).getByText('4 days, 1 done'))) &&
        (await main(page)
          .getByText(/4 days, [23] done/)
          .count()) === 0
    );
    await page.keyboard.press('n');
    const box = page.getByRole('combobox');
    await box.fill('Paint the doors');
    await page.getByRole('option', { name: /^Paint the hall floor/ }).waitFor();
    await box.press('Shift+Enter');
    expect(
      'Shift and Enter adds the line, whatever is picked',
      (await said(page, 'Paint the doors is added')) && (await focused(box))
    );
    await box.fill('Send the invoice by May 14');
    expect(
      'a day just gone is this year’s',
      await until(async () =>
        (await page.getByRole('option').first().innerText()).includes(
          'Friday, May 14'
        )
      )
    );
    await box.press('Escape');
    await go(page, 'Our work');
    await link(nav(page), 'Our work').waitFor();
    await link(
      page.getByRole('navigation', { name: 'Ways to see the work' }),
      'List'
    ).click();
    await tick(main(page), 'Mark Order the case glass done');
    await focused(button(main(page), 'Undo'));
    await page.keyboard.press('Enter');
    expect(
      'undone, its row has the focus',
      await focused(link(main(page), 'Order the case glass'))
    );
    await page.context().close();
  },

  async 'the-odd-ones'({ browser, url, expect }) {
    const page = await open(browser, url, '/things/18');
    const edit = async () => {
      await page.getByRole('button', { name: 'More to do with it' }).click();
      await page.getByRole('menuitem', { name: 'Change it' }).click();
    };
    const due = page.getByLabel('Due', { exact: true });
    const type = async text => {
      await due.press('ControlOrMeta+a');
      await due.pressSequentially(text);
      await page.keyboard.press('Tab');
    };
    await edit();
    await type('06/12/0099');
    expect(
      'a year of two figures is refused',
      await until(
        async () => (await due.getAttribute('aria-invalid')) === 'true'
      )
    );
    await button(page, 'Choose date').click();
    await page.getByRole('gridcell', { name: '21', exact: true }).click();
    expect(
      'and a day picked from the calendar clears that',
      await until(async () => !(await due.getAttribute('aria-invalid')))
    );
    await type('05072027');
    await button(page, 'Save').click();
    await shows(main(page).getByText('Friday, May 7'));
    await go(page, 'Our work');
    const ways = page.getByRole('navigation', {
      name: 'Ways to see the work',
    });
    await link(ways, 'Timeline').click();
    expect(
      'due before the timeline starts, its bar says when',
      await shows(main(page).getByText('Fit the nine cases, May 7'))
    );
    await link(ways, 'Calendar').click();
    await button(main(page), 'A week earlier').click();
    expect(
      'and the calendar goes back to it',
      await shows(main(page).getByRole('link', { name: /^Fit the nine cases/ }))
    );

    await page.keyboard.press('n');
    const box = page.getByRole('combobox');
    await box.fill('Varnish the oars by Friday 2 days');
    expect(
      'a day’s name can come before the size',
      await until(async () =>
        /2 days[^]*Friday, May 21/.test(
          await page.getByRole('option').first().innerText()
        )
      )
    );
    await box.press('Escape');

    await link(ways, 'List').click();
    await page
      .getByRole('columnheader', { name: 'Due' })
      .getByRole('button')
      .click();
    await page.setViewportSize({ width: 800, height: 900 });
    expect(
      'a narrow list keeps the order that was picked',
      await until(async () =>
        /May 21/.test(
          await main(page).locator('li[data-thing]').first().innerText()
        )
      )
    );
    await page.context().close();

    // Three days of the cradles are done, whatever pile they're in.
    const undone = await open(browser, url, '/things/15');
    await undone.getByRole('button', { name: 'More to do with it' }).click();
    await undone.getByRole('menuitem', { name: /Not started/ }).click();
    await go(undone, 'How it’s going');
    const lead = main(undone).getByText('19 days of work done');
    const before = await shows(lead);
    await go(undone, 'Our work');
    await link(
      undone.getByRole('navigation', { name: 'Ways to see the work' }),
      'List'
    ).click();
    await tick(main(undone), 'Mark Build nine cradles done');
    await button(main(undone), 'Undo').click();
    await said(undone, 'isn’t done after all');
    await go(undone, 'How it’s going');
    expect(
      'taking back a tick leaves the days that were done',
      before && (await shows(lead))
    );
    await undone.context().close();

    const piles = await open(browser, url, '/piles');
    const book = piles.locator('.piles [data-thing="18"]');
    await book.focus();
    await piles.keyboard.press('m');
    await piles.keyboard.press('ArrowRight');
    await piles.context().setOffline(true);
    await piles.keyboard.press('Enter');
    await shows(piles.getByText('That didn’t go through.').first());
    const hand = piles.getByRole('region', { name: 'In your hand' });
    expect('a book that didn’t go stays in the hand', await shows(hand));
    await piles.context().setOffline(false);
    await piles.keyboard.press('Enter');
    expect(
      'and goes down on a second try',
      (await until(async () => !(await hand.count()))) &&
        (await said(piles, 'Fit the nine cases is in “In hand”'))
    );
    await piles.keyboard.press('?');
    const keys = piles.getByRole('dialog', { name: 'Every shortcut' });
    await tick(keys, 'Use these keys');
    await piles.keyboard.press('Escape');
    await until(async () => !(await keys.isVisible()));
    await book.focus();
    await piles.keyboard.press('m');
    await piles.waitForTimeout(300);
    expect('with the keys off, M picks nothing up', !(await hand.count()));
    await piles.context().close();

    const next = await open(browser, url, '/next');
    await next.keyboard.press('n');
    const line = next.getByRole('combobox');
    for (let n = 1; n <= 24; n += 1) {
      await line.fill(`Errand number ${n} 2 days by Jun 2`);
      await line.press('Shift+Enter');
      await until(async () => (await line.inputValue()) === '');
      await said(next, `Errand number ${n} is added`);
    }
    await line.press('Escape');
    const off = main(next).getByRole('list', { name: 'What doesn’t fit' });
    await off.waitFor();
    expect(
      'a tall stack of what doesn’t fit stays under the page’s head',
      await off.evaluate(
        list =>
          list.getBoundingClientRect().top >
          document.querySelector('.shelf').getBoundingClientRect().top - 40
      )
    );
    await next.context().close();
  },

  async 'a-slow-server'({ browser, url, expect }) {
    /** Holds back every answer from here on, for `free` to let go by turn. */
    const hold = page =>
      page.evaluate(() => {
        window.held = [];
        window.holdService = () =>
          new Promise(resolve => window.held.push(resolve));
      });
    const sent = (page, many) =>
      until(() => page.evaluate(least => window.held.length >= least, many));
    const free = async (page, turn) => {
      await sent(page, turn + 1);
      await page.evaluate(at => window.held[at](), turn);
    };

    const page = await open(browser, url, '/next');
    await page.keyboard.press('n');
    const box = page.getByRole('combobox');
    await box.waitFor();
    await hold(page);
    const add = async line => {
      await box.fill(line);
      await box.press('Shift+Enter');
    };
    // Each line sent is an answer held, and so is the board read after it.
    await add('Oil the hinges');
    await add('Hang the bell');
    await free(page, 0);
    await free(page, 2);
    await said(page, 'Oil the hinges is added');
    await add('Hang the bell');
    await page.waitForTimeout(300);
    expect(
      'a line on its way isn’t sent again once another has landed',
      (await page.evaluate(() => window.held.length)) === 3
    );
    await free(page, 1);
    await free(page, 3);
    await said(page, 'Hang the bell is added');

    await add('Fetch the ladder');
    await sent(page, 5);
    await box.fill('Count the chairs');
    await page.context().setOffline(true);
    await free(page, 4);
    const back = name => page.getByRole('option', { name, exact: true });
    expect(
      'a line that didn’t go waits under the one in its place',
      (await shows(back('Fetch the ladder'))) &&
        (await box.inputValue()) === 'Count the chairs'
    );
    await page.context().setOffline(false);
    await back('Fetch the ladder').click();
    expect(
      'chosen, it’s back, and the other line waits instead',
      (await until(
        async () => (await box.inputValue()) === 'Fetch the ladder'
      )) && (await shows(back('Count the chairs')))
    );
    await box.press('Shift+Enter');
    await sent(page, 6);
    await back('Count the chairs').click();
    expect(
      'one can be chosen while another is on its way',
      await until(async () => (await box.inputValue()) === 'Count the chairs')
    );
    await free(page, 5);
    await free(page, 6);
    await said(page, 'Fetch the ladder is added');

    await box.fill('Sweep the yard 1 day');
    await box.press('Enter');
    await sent(page, 8);
    await box.fill('Wash the sails');
    await free(page, 7);
    await free(page, 8);
    await said(page, 'Sweep the yard is added');
    expect(
      'nobody is moved on from a newer line',
      /\/next$/.test(page.url()) &&
        (await box.inputValue()) === 'Wash the sails'
    );

    await add('Fix the gate');
    await sent(page, 10);
    await box.fill('Wash the sails');
    await page.context().setOffline(true);
    await free(page, 9);
    await shows(back('Fix the gate'));
    await page.context().setOffline(false);
    await add('Fix the gate');
    await free(page, 10);
    await free(page, 11);
    await said(page, 'Fix the gate is added');
    expect(
      'a line typed again and sent doesn’t wait any more',
      (await until(async () => (await box.inputValue()) === '')) &&
        (await back('Fix the gate').count()) === 0
    );
    await page.context().close();

    const thing = await open(browser, url, '/things/18');
    const words = thing.getByLabel('Say something');
    await words.fill('On my way');
    await hold(thing);
    await words.press('Enter');
    await sent(thing, 1);
    await words.fill('And bring tape');
    await thing.evaluate(() => {
      window.holdService = undefined;
      for (const go of window.held) go();
    });
    await said(thing, 'in the talk');
    await thing.waitForTimeout(200);
    expect(
      'what’s written while a comment is on its way stays',
      (await words.inputValue()) === 'And bring tape'
    );
    await thing.context().close();
  },

  async 'no-network-is-said'({ browser, url, expect }) {
    // The stand-in service answers after a moment, and not without a network.
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.isOffline = true;
      const real = Object.getOwnPropertyDescriptor(
        Navigator.prototype,
        'onLine'
      );
      Object.defineProperty(Navigator.prototype, 'onLine', {
        get() {
          return window.isOffline ? false : real.get.call(this);
        },
      });
      const wait = window.setTimeout;
      window.held = [];
      window.setTimeout = (run, after, ...rest) =>
        after === 120 && window.held
          ? window.held.push(run)
          : wait(run, after, ...rest);
    });
    const letGo = () =>
      page.evaluate(() => {
        const held = window.held;
        window.held = null;
        for (const run of held) run();
      });
    const hold = () =>
      page.evaluate(() => {
        window.held = [];
      });
    const offline = isOffline =>
      page.evaluate(is => {
        window.isOffline = is;
      }, isOffline);

    await page.goto(url);
    expect(
      'while the shelf is on its way, something says so',
      await shows(main(page).getByLabel('Getting the shelf'))
    );
    await letGo();
    expect(
      'a shelf that can’t be reached says so',
      await until(
        async () =>
          (await page.getByRole('heading', { level: 1 }).count()) === 1 &&
          (await title(page)) === 'The shelf can’t be reached'
      )
    );
    await offline(false);
    await button(page, 'Try again').click();
    expect(
      'trying again brings the shelf',
      await until(async () => (await title(page)).startsWith('It won’t all'))
    );

    await offline(true);
    await button(page, 'Move all three').click();
    expect(
      'a change that fails says nothing has changed',
      await shows(page.getByText('That didn’t go through.'))
    );
    expect(
      'and the shelf is as it was',
      (await title(page)).startsWith('It won’t all') &&
        (await button(page, 'Move all three').isVisible())
    );

    await hold();
    await link(main(page), 'Order the case glass').first().click();
    await page.getByRole('heading', { level: 1 }).waitFor();
    expect(
      'while what’s inside a book is on its way, something says so',
      await shows(main(page).getByLabel('Opening it'))
    );
    await letGo();
    expect(
      'a book whose inside can’t be reached says so',
      await shows(button(main(page), 'Try again'))
    );
    await offline(false);
    await button(main(page), 'Try again').click();
    expect(
      'trying again opens it',
      await shows(main(page).getByText('What’s happened to it'))
    );
    await context.close();
  },

  async 'the-keyboard-reaches-the-page'({ browser, url, expect }) {
    const page = await open(browser, url);
    await link(page, 'Skip to the page').focus();
    await page.keyboard.press('Enter');
    expect('the skip link goes to the page', await focused(main(page)));
    const bare = await page.evaluate(() =>
      [...document.querySelectorAll('button, a[href], input, select, textarea')]
        .filter(
          node =>
            !node.closest('[aria-hidden="true"]') &&
            !node.labels?.length &&
            !(
              node.getAttribute('aria-label') ||
              node.getAttribute('aria-labelledby') ||
              node.textContent.trim()
            )
        )
        .map(node => node.outerHTML.slice(0, 120))
    );
    expect('everything to press has a name', bare.length === 0, bare.join());
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios, log }) {
  const results = [];
  const names = scenarios ?? Object.keys(SCENARIOS);
  for (const name of names)
    if (!SCENARIOS[name]) throw new Error(`There's no scenario "${name}"`);
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const name of names) {
        const expect = (step, ok, detail = '') => {
          results.push({
            scenario: name,
            step: `${engine}: ${step}`,
            ok,
            detail,
          });
          log(
            `${ok ? 'ok  ' : 'FAIL'} ${engine} ${name}: ${step}${ok || !detail ? '' : ` (${detail})`}`
          );
        };
        try {
          await SCENARIOS[name]({ browser, url, expect });
        } catch (error) {
          expect('runs to its end', false, error.message.split('\n')[0]);
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
