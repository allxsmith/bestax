/**
 * Clackbox in Chromium and WebKit, against a build of its project
 * (`browser-test agent-control-room`): an answer clears its signal everywhere
 * and can be taken back, the levers say what they would have done, the forms
 * refuse what can't be saved, the figures agree from page to page, the
 * keyboard reaches everything and keeps its place, and no page scrolls
 * sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const WIDTHS = [320, 390, 820, 1440];
const PAGES = [
  '/',
  '/waiting',
  '/waiting/refunds',
  '/waiting/prices',
  '/waiting/stock',
  '/waiting/catalog',
  '/runs/website',
  '/runs/refunds',
  '/runs/parcels',
  '/runs/reviews',
  '/agents',
  '/agents/refunds',
  '/agents/new',
  '/looking-back',
  '/log',
  '/log?show=you&agent=reviews',
  '/house-rules',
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
const number = text => Number(text.replace(/[^\d.]/g, ''));
const main = page => page.getByRole('main');
const nav = page => page.getByRole('navigation', { name: 'Main' });
/** Moves between pages with the bar, so the morning isn't started over. */
const go = async (page, name) => {
  await nav(page)
    .getByRole('link', { name, exact: typeof name === 'string' })
    .click();
};
const title = page => page.getByRole('heading', { level: 1 }).innerText();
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

  async 'an-answer-clears-and-comes-back'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'it says who needs you',
      /Two agents need an answer\.\s+One is stuck\./.test(await title(page))
    );
    await button(main(page), 'Yes, refund').click();
    expect(
      'the headline counts one fewer',
      await until(async () =>
        /^One agent needs an answer\./.test(await title(page))
      )
    );
    expect('it is said', await said(page, 'Refunds has your answer'));
    expect(
      'the bar counts one fewer',
      await until(async () =>
        (await nav(page).textContent()).includes('2, 2 agents')
      )
    );
    const undo = button(main(page), 'Undo');
    expect('the focus goes to Undo', await focused(undo));
    await page.keyboard.press('Enter');
    expect(
      'Undo puts the question back',
      await until(async () => /^Two agents/.test(await title(page)))
    );
    expect(
      'and gives the focus back',
      await focused(button(main(page), 'Yes, refund'))
    );
    await go(page, 'Log');
    const first = page.getByRole('row').nth(1);
    expect(
      'the log has it',
      await until(async () =>
        (await first.innerText()).includes('took it back')
      )
    );
    await page.context().close();
  },

  async 'every-question-answered'({ browser, url, expect }) {
    const page = await open(browser, url);
    await button(main(page), 'Skip that test').click();
    await button(main(page), 'Yes, refund').click();
    await button(main(page), 'Yes, Monday').click();
    expect(
      'nobody needs you',
      await until(async () => (await title(page)) === 'Nobody needs you.')
    );
    await go(page, /^Waiting for you/);
    expect(
      'the answered ones stay',
      await shows(main(page).getByText('Answered').first())
    );
    expect(
      'there is a way on',
      await shows(link(main(page), 'Back to the line'))
    );
    await page.context().close();
  },

  async 'another-amount'({ browser, url, expect }) {
    const page = await open(browser, url, '/waiting/refunds');
    await button(page, 'Another amount').click();
    const field = page.getByLabel('Amount to refund');
    expect('the field takes the focus', await focused(field));
    await field.fill('90');
    await field.press('Enter');
    expect(
      'more than they paid is refused, with why',
      (await shows(page.getByText('it can’t be more than that'))) &&
        (await field.getAttribute('aria-invalid')) === 'true'
    );
    await button(page, 'Cancel').click();
    expect(
      'Cancel gives the focus back',
      await focused(button(page, 'Another amount'))
    );
    await button(page, 'Another amount').click();
    await field.fill('40.50');
    await field.press('Enter');
    expect(
      'less is allowed, and what goes out says how much',
      (await shows(page.getByText('It has your answer.'))) &&
        (await main(page).innerText()).includes('I’ve sent $40.50 back')
    );
    await page.context().close();
  },

  async 'the-wording-can-change'({ browser, url, expect }) {
    const page = await open(browser, url, '/waiting/refunds');
    await button(page, 'Change the wording').click();
    const area = page.getByRole('textbox', { name: 'What it will send' });
    expect('the words take the focus', await focused(area));
    await area.fill('Hello Orla, the money is on its way.');
    await button(page, 'Done changing it').click();
    expect(
      'the focus comes back',
      await focused(button(page, 'Change the wording'))
    );
    await button(page, 'Yes, refund $86.40').click();
    await shows(page.getByText('It has your answer.'));
    expect(
      'your words went',
      (await main(page).innerText()).includes('the money is on its way')
    );
    await page.context().close();
  },

  async 'answers-hold-together'({ browser, url, expect }) {
    // The letter names the money that goes, reworded or not.
    const page = await open(browser, url, '/waiting/refunds');
    await button(main(page), 'Change the wording').click();
    const letter = page.getByLabel('What it will send');
    await letter.pressSequentially('Hi again. ');
    await button(main(page), 'Done changing it').click();
    await button(main(page), 'Another amount').click();
    await page.getByLabel('Amount to refund').fill('40');
    await page.keyboard.press('Enter');
    expect(
      'a reworded letter names the smaller refund',
      (await shows(main(page).getByText(/sent \$40\.00 back/))) &&
        (await main(page)
          .getByText(/sent \$86\.40 back/)
          .count()) === 0
    );
    await page.context().close();

    // Two things told, two taken back.
    const run = await open(browser, url, '/runs/website');
    await button(main(run), 'Stop it').click();
    await shows(run.getByText('It has stopped'));
    await button(main(run), 'Try again').click();
    await shows(run.getByText('It’s on its way'));
    await button(main(run), 'Undo').click();
    expect(
      'one Undo stops it again',
      await shows(run.getByText('It has stopped'))
    );
    await button(main(run), 'Undo').click();
    expect(
      'a second asks what it should do again',
      await shows(run.getByRole('heading', { name: 'What should it do?' }))
    );
    // Answered and then stopped, its question stays on the day's list.
    await main(run).locator('form button[type=submit]').click();
    await button(main(run), 'Stop it').click();
    await button(main(run), 'Try again').click();
    await shows(run.getByText('It’s on its way'));
    await go(run, /^Waiting for you/);
    expect(
      'an answered question outlasts a stop and another try',
      await shows(
        main(run)
          .getByRole('link', { name: /^Website/ })
          .first()
      )
    );
    await run.context().close();

    // One stopped before its question comes to it again.
    const ahead = await open(browser, url, '/runs/bills');
    await button(main(ahead), 'Stop it').click();
    await shows(ahead.getByText('It has stopped'));
    await go(ahead, 'The line');
    expect(
      'a stopped agent’s question isn’t ahead any more',
      await shows(ahead.getByText(/need you until about 11:20 AM/))
    );
    await ahead.goBack();
    await button(main(ahead), 'Try again').click();
    expect(
      'trying again keeps the focus on a button',
      await focused(button(main(ahead), 'Stop it'))
    );
    await go(ahead, 'The line');
    expect(
      'and its question is ahead again',
      await shows(ahead.getByText(/need you until about 10:52 AM/))
    );
    await ahead.context().close();

    // A paused agent's question waits.
    const paused = await open(browser, url, '/agents/refunds');
    await button(main(paused), 'Pause it').click();
    await said(paused, 'paused');
    await go(paused, 'The line');
    await main(paused)
      .getByRole('link', { name: /^Refunds/ })
      .first()
      .click();
    await button(main(paused), 'Let it run again').click();
    expect(
      'it asks again once it may run',
      await shows(button(main(paused), 'Yes, refund $86.40'))
    );
    await paused.context().close();

    // Without the ten minutes there's no Undo, and the focus still stays.
    const rules = await open(browser, url, '/house-rules');
    await rules.getByText('Ten minutes to change your mind').click();
    await button(main(rules), 'Save the rules').click();
    expect(
      'the rules say they are saved',
      await shows(rules.getByText('Saved.', { exact: true }))
    );
    await go(rules, 'The line');
    await button(main(rules), 'Yes, refund').focus();
    await rules.keyboard.press('Enter');
    await shows(main(rules).getByText('On its way'));
    expect(
      'the focus stays in the card',
      await until(() =>
        rules.evaluate(() =>
          document.activeElement?.textContent.includes('Refund $86.40')
        )
      )
    );
    await rules.context().close();
  },

  async 'a-stuck-run-goes-on'({ browser, url, expect }) {
    const page = await open(browser, url, '/runs/website');
    await button(page, 'Skip the test and carry on').waitFor();
    await page.getByRole('button', { name: /^Read the request/ }).click();
    expect('the step is in the address', /step=1/.test(page.url()));
    await page.getByText('Tell it something', { exact: true }).click();
    await main(page).locator('form button[type=submit]').click();
    const note = page.getByRole('textbox', { name: 'Your note' });
    expect(
      'an empty note is refused and takes the focus',
      (await shows(page.getByText('Write what it should know first'))) &&
        (await focused(note))
    );
    await note.fill('The rounding is known. Leave it.');
    await main(page).locator('form button[type=submit]').click();
    expect('it goes on', await shows(page.getByText('It’s on its way')));
    expect('with the focus on Undo', await focused(button(main(page), 'Undo')));
    await button(main(page), 'Undo').click();
    expect(
      'and comes back stuck',
      await shows(page.getByRole('heading', { name: 'What should it do?' }))
    );
    await button(main(page), 'Stop it').click();
    expect('it can be stopped', await shows(page.getByText('It has stopped')));
    await button(main(page), 'Try again').click();
    expect(
      'and told to try again, which keeps the focus on the page’s buttons',
      (await shows(page.getByText('It’s on its way'))) &&
        (await focused(button(main(page), 'Undo')))
    );
    await page.context().close();
  },

  async 'levers-and-last-week'({ browser, url, expect }) {
    const page = await open(browser, url, '/agents/refunds');
    const tryOut = page.locator('.try-out');
    await tryOut.waitFor();
    expect(
      'it says what last week would have been',
      (await tryOut.innerText()).includes('stopped for you 15 times'),
      await tryOut.innerText()
    );
    const lever = page.getByRole('radiogroup', {
      name: 'Refund $50 to $80',
      exact: true,
    });
    await lever.getByRole('radio', { name: 'Ask me' }).focus();
    await page.keyboard.press('ArrowLeft');
    expect(
      'the arrows pull a lever, and the sum is done again',
      await until(async () =>
        (await tryOut.innerText()).includes('stopped for you 5 times')
      )
    );
    // By keyboard, since Safari gives a button no focus when it's clicked.
    await button(tryOut, 'See the 5').focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    expect(
      'the list has as many',
      (await shows(dialog)) &&
        (await dialog.getByRole('listitem').count()) === 5
    );
    await page.keyboard.press('Escape');
    expect(
      'closing gives the focus back',
      await focused(button(tryOut, 'See the 5'))
    );
    expect(
      'it says there is something to save',
      await shows(page.getByText('You have changes to save.'))
    );
    await button(page, 'Save Refunds').click();
    expect('it is saved and said', await said(page, 'Saved. Refunds works'));
    await go(page, 'Log');
    expect(
      'the log says which lever',
      await shows(page.getByText('Does alone: refund $50 to $80'))
    );
    await page.context().close();
  },

  async 'a-new-agent'({ browser, url, expect }) {
    const page = await open(browser, url, '/agents/new');
    await button(page, 'Add this agent').click();
    const name = page.getByLabel('Name', { exact: true });
    expect(
      'an empty form is refused, from its first field',
      (await shows(page.getByText('Give it a name'))) && (await focused(name))
    );
    await name.fill('Returns');
    await page.getByLabel('What it’s for, in a line').fill('Checks in returns');
    await page
      .getByLabel('What it should do')
      .fill('Check each parcel that comes back against its order.');
    await page.getByRole('checkbox', { name: 'Payments' }).check();
    expect(
      'a tool brings its levers',
      await shows(page.locator('.lever').first())
    );
    await page.getByRole('checkbox', { name: 'Payments' }).uncheck();
    expect(
      'and takes them with it',
      await until(async () => (await page.locator('.lever').count()) === 0)
    );
    await page.getByRole('checkbox', { name: 'Payments' }).check();
    await page.getByLabel('Most it can cost a day').fill('lots');
    await button(page, 'Add this agent').click();
    expect(
      'a limit that is no amount is refused',
      await shows(page.getByText('Type an amount in dollars, like 4 or 4.50'))
    );
    await page.getByLabel('Most it can cost a day').fill('3');
    await button(page, 'Add this agent').click();
    await page.waitForURL(/\/agents$/);
    expect('it is on the timetable', await shows(link(main(page), 'Returns')));
    await link(main(page), 'Returns').click();
    await page.waitForURL(/\/agents\/returns$/);
    expect(
      'it asks about everything at first',
      await shows(page.getByText('For its first 20 runs it asks'))
    );
    await page.context().close();
  },

  async 'an-empty-day-still-draws'({ browser, url, expect }) {
    // The scripted day has no such gaps, so these take its figures away as the
    // page loads, by the names its build keeps.
    const without = async (path, name, swap) => {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      let isSwapped = false;
      await page.route(/\/assets\/.*\.js$/, async route => {
        const response = await route.fetch();
        const was = await response.text();
        const body = swap(was);
        isSwapped ||= body !== was;
        await route.fulfill({ response, body });
      });
      await page.goto(`${url.replace(/\/$/, '')}${path}`);
      await page.getByRole('heading', { level: 1 }).waitFor();
      expect(`the page loads without ${name}`, isSwapped);
      return page;
    };

    const quiet = await without('/looking-back?days=week', 'questions', code =>
      code.replace(/asks:(\w+\.asks\.filter\()/, 'asks:!0?[]:$1')
    );
    const words = await main(quiet).innerText();
    expect(
      'dates with no question say so',
      words.includes('Nobody asked you anything') &&
        !/NaN|Infinity|undefined/.test(words),
      words.slice(0, 120)
    );
    expect(
      'and other dates can still be picked',
      await shows(quiet.getByLabel('Dates', { exact: true }))
    );
    await quiet.context().close();

    const early = await without('/runs/website', 'steps', code =>
      code.replaceAll('steps:[', 'steps:!0?[]:[')
    );
    expect(
      'a run with no steps has just set off',
      (await title(early)) === 'Website has just set off',
      await title(early)
    );
    await early.context().close();
  },

  async 'the-hours-hold'({ browser, url, expect }) {
    const page = await open(browser, url, '/agents/reviews');
    const type = async (name, text) => {
      // Key by key, as the field takes a time a part at a time.
      const field = page.getByLabel(name, { exact: true });
      await field.click();
      await field.press('ControlOrMeta+a');
      await field.pressSequentially(text);
      await field.press('Enter');
      await page.getByLabel('Name', { exact: true }).click();
    };
    const save = button(main(page), 'Save Reviews');
    const saved = main(page).getByText('Saved.', { exact: true });

    // Only the time of day counts, not the date the control puts on it.
    await type('Stops by', '10:45 AM');
    await save.click();
    expect(
      'it can’t stop before it starts',
      await shows(page.getByText('It has to stop after it starts'))
    );
    expect('a refused save isn’t called saved', (await saved.count()) === 0);
    await type('Stops by', '2:00 PM');
    await type('Starts', '1:15 PM');
    await save.click();
    expect('the next one is', await shows(saved));
    await page.getByLabel('Most it can cost a day').fill('lots');
    await save.click();
    await shows(page.getByText('Type an amount in dollars, like 4 or 4.50'));
    expect('until one is refused again', (await saved.count()) === 0);
    await page.getByLabel('Most it can cost a day').fill('$2.00');
    expect('putting it back leaves it saved', await shows(saved));

    await go(page, 'Agents');
    expect(
      'an agent that hasn’t set off goes by its new start',
      await shows(main(page).getByText('Starts 1:15').first())
    );
    await page.context().close();
  },

  async 'pause-stop-and-hold'({ browser, url, expect }) {
    const page = await open(browser, url, '/agents/mail');
    await button(page, 'Pause it').click();
    expect('a paused agent can go on', await shows(button(page, 'Let it run')));
    await button(page, 'Let it run').click();
    await shows(button(page, 'Pause it'));
    await go(page, 'The line');
    await button(main(page), 'Hold every agent').click();
    expect(
      'every agent is held',
      await until(async () => (await title(page)) === 'Every agent is held.')
    );
    expect('and it is said', await said(page, 'Every agent is held.'));
    await go(page, 'House rules');
    await main(page)
      .getByRole('button', { name: /go on|Let/ })
      .click();
    await go(page, 'The line');
    expect(
      'and let go again',
      await until(async () => /^Two agents/.test(await title(page)))
    );
    await page.context().close();
  },

  async 'house-rules-hold'({ browser, url, expect }) {
    const page = await open(browser, url, '/house-rules');
    await page.getByLabel('Most they can cost a day').fill('5');
    await button(page, 'Save the rules').click();
    expect(
      'less than is spent already is refused',
      await until(
        async () =>
          (await page
            .getByLabel('Most they can cost a day')
            .getAttribute('aria-invalid')) === 'true'
      )
    );
    await page.getByLabel('Most they can cost a day').fill('50');
    await page
      .getByText('Ten minutes to change your mind', { exact: true })
      .click();
    await button(page, 'Save the rules').click();
    await go(page, 'The line');
    expect(
      'the limit is on the front page',
      await shows(page.getByText('of the $50 a day'))
    );
    await button(main(page), 'Yes, refund').click();
    await shows(page.getByText('On its way'));
    expect(
      'and an answer can’t be taken back',
      (await button(main(page), 'Undo').count()) === 0
    );
    await page.context().close();
  },

  async 'the-figures-agree'({ browser, url, expect }) {
    const page = await open(browser, url);
    const spent = number(await page.locator('.big-figure').innerText());
    const parts = (await page.locator('.spending dd').allInnerTexts()).map(
      number
    );
    const sum = parts.reduce((total, each) => total + each, 0);
    expect(
      'the spending is its parts',
      Math.abs(spent - sum) < 0.001,
      `${spent} ${sum}`
    );
    await go(page, 'Agents');
    await page.locator('td.is-today strong').first().waitFor();
    const each = (await page.locator('td.is-today strong').allInnerTexts()).map(
      number
    );
    const all = each.reduce((total, cost) => total + cost, 0);
    expect(
      'and the agents’ own',
      Math.abs(spent - all) < 0.001,
      `${spent} ${all}`
    );
    await go(page, 'Looking back');
    const rows = page.locator('.asks-bar .figure');
    await rows.first().waitFor();
    const answers = await rows.allInnerTexts();
    const yes = answers.reduce(
      (n, text) => n + number(text.split('yes')[0]),
      0
    );
    const no = answers.reduce(
      (n, text) => n + (text.includes('no') ? number(text.split(',')[1]) : 0),
      0
    );
    const head = await title(page);
    expect(
      'the headline is the rows’ share',
      head.includes(String(Math.round((yes / (yes + no)) * 100))),
      `${yes} yes, ${no} no, ${head}`
    );
    await page.context().close();
  },

  async 'a-habit-becomes-a-lever'({ browser, url, expect }) {
    const page = await open(browser, url, '/looking-back?days=week');
    expect(
      'the offer says how far back it counts, whatever dates are picked',
      await shows(page.getByText(/41 asked and 41 allowed since .*February 9/))
    );
    await button(page, 'Let it do those alone').click();
    expect('the focus goes to Undo', await focused(button(main(page), 'Undo')));
    await go(page, 'Agents');
    await link(main(page), 'Refunds').click();
    expect(
      'the lever is pulled',
      await until(
        async () =>
          (await page
            .getByRole('radiogroup', { name: 'Refund $50 to $80', exact: true })
            .getByRole('radio', { name: 'Alone' })
            .getAttribute('aria-checked')) === 'true'
      )
    );
    await page.context().close();
  },

  async 'the-log-narrows-and-saves'({ browser, url, expect }) {
    const page = await open(browser, url, '/log');
    await page.getByRole('radio', { name: 'You decided' }).click();
    await page.getByLabel('Agent', { exact: true }).selectOption('refunds');
    await page.waitForURL(/show=you.*agent=refunds|agent=refunds.*show=you/);
    const names = await page
      .locator('tbody tr td:nth-child(2)')
      .allInnerTexts();
    expect(
      'only what you said to Refunds is left',
      names.length > 0 && names.every(name => name === 'Refunds'),
      names.join()
    );
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Save as CSV').click(),
    ]);
    expect(
      'it saves as a file',
      file.suggestedFilename() === 'log-2027-03-09.csv'
    );
    await page.getByLabel('Agent', { exact: true }).selectOption('reviews');
    expect(
      'nothing there has a way back',
      await shows(button(page, 'Show everything'))
    );
    await button(page, 'Show everything').click();
    expect(
      'to all of it',
      await until(async () => (await page.locator('tbody tr').count()) === 10)
    );
    await page.context().close();
  },

  async 'search-and-menu'({ browser, url, expect }) {
    const page = await open(browser, url);
    await button(page, 'Search').click();
    const box = page.getByRole('combobox');
    expect('search takes the focus', await focused(box));
    await box.fill('stock');
    await page.keyboard.press('Enter');
    expect(
      'and goes to what was found',
      await until(() => /stock/.test(page.url()))
    );
    await page.context().close();

    const phone = await open(browser, url, '/', {
      viewport: { width: 390, height: 844 },
    });
    await button(phone, 'Menu').click();
    const pages = phone.getByRole('navigation', { name: 'Pages' });
    await link(pages, 'Agents').click();
    expect(
      'the menu opens a page and closes',
      (await until(async () => (await title(phone)) === 'The timetable')) &&
        (await until(async () => !(await pages.isVisible())))
    );
    await phone.context().close();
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
