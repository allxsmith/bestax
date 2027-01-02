/**
 * Trestleby in Chromium and WebKit, against a build of its project
 * (`browser-test trestleby`): somebody goes from applying to the chair with
 * everybody else answered first, a move doesn't end a wait, notes stay shut
 * until your own are in, a day off and a change get their yes, two tabs stay in
 * step, what the browser kept is checked before it's used, the keyboard gets
 * everywhere, and no page scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const WIDTHS = [320, 390, 820, 1440];
const BAKER = '/hiring/night-baker';
const PAGES = [
  '/',
  BAKER,
  `${BAKER}/hester-quaye`,
  `${BAKER}/hester-quaye/notes/cormac-fell`,
  '/people',
  '/people/wendeline-park',
  '/people/joss-ibarra/first-week',
  '/time-off',
  '/numbers',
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
const link = (page, name) => page.getByRole('link', { name, exact: true });
const menu = (page, name) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });
const titled = (page, name) =>
  shows(page.getByRole('heading', { level: 1, name, exact: true }));
const said = (page, text) => shows(page.getByText(text, { exact: true }));
const pick = (group, name) =>
  group.getByRole('radio', { name, exact: true }).press('Space');
const has = (locator, text) =>
  until(async () => (await locator.innerText()).includes(text));
const stage = (page, name) =>
  page.locator('.stage').filter({
    has: page.getByRole('heading', { level: 2, name, exact: true }),
  });
/** Writes in the dialog that's open and sends it. */
async function write(page, words, send) {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').last().fill(words);
  await button(dialog, send).click();
  await dialog.waitFor({ state: 'hidden' });
}

const SCENARIOS = {
  async table({ browser, url, check }) {
    const page = await open(browser, url);
    const title = 'Three empty chairs, and 14 people waiting for your answer';
    await check.now('the morning opens on who’s waiting', () =>
      titled(page, title)
    );
    await check.now('the table is there in words too', async () =>
      Boolean(
        (await has(
          page.getByRole('main'),
          'Trial shift: Hester Quaye. Waiting 4 days.'
        )) && (await has(page.getByRole('main'), 'Linus Abbott (back monday)'))
      )
    );
    await check.now('and its picture adds no stops to the keyboard', () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.long-table a')].every(
          each => each.tabIndex === -1
        )
      )
    );
    await check.now('everybody who waits can be listed', async () => {
      const rows = page.locator('.waited li');
      const few = await rows.count();
      await button(page, 'All 14').press('Enter');
      return few === 8 && until(async () => (await rows.count()) === 14);
    });
    await check.now('a face on the path opens whoever it is', async () => {
      await page.locator('.long-table .dot').first().click();
      return shows(page.getByRole('heading', { name: 'What’s next?' }));
    });
    await page.context().close();
  },

  async moving({ browser, url, check }) {
    const page = await open(browser, url, BAKER);
    await check.now('nobody is moved before they’ve been read', async () => {
      await button(page, 'Move Amos Drury').press('Enter');
      const item = page.getByRole('menuitem', { name: /^Move to Talk/ });
      await shows(item);
      const isOff = await item.isDisabled();
      await page.keyboard.press('Escape');
      return isOff;
    });
    await check.now('reading them is opening them', async () => {
      await link(page, 'Read it: Amos Drury').click();
      await titled(page, 'Amos Drury');
      await link(page, 'Night baker').click();
      await button(page, 'Move Amos Drury').press('Enter');
      await page.getByRole('menuitem', { name: 'Move to Talk' }).click();
      return has(stage(page, 'Talk'), 'Amos Drury');
    });
    await check.now('a move tells them nothing, so the wait goes on', () =>
      has(
        stage(page, 'Talk').locator('li').filter({ hasText: 'Amos Drury' }),
        'Waiting 8 days'
      )
    );
    await check.now('and the focus goes along with the card', () =>
      focused(button(page, 'Move Amos Drury'))
    );
    await check.now('a card can be dragged', async () => {
      await page
        .locator('.path-person')
        .filter({ hasText: 'Gideon Marsh' })
        .dragTo(stage(page, 'Trial shift'));
      return has(stage(page, 'Trial shift'), 'Gideon Marsh');
    });
    await check.now(
      'but not to an offer without two people’s notes',
      async () => {
        await page
          .locator('.path-person')
          .filter({ hasText: 'Ivo Tremlett' })
          .dragTo(stage(page, 'Offer'));
        return (
          (await shows(page.getByText(/^Ivo Tremlett can’t go there\./))) &&
          has(stage(page, 'Trial shift'), 'Ivo Tremlett')
        );
      }
    );
    await check.now('a reload keeps it', async () => {
      await page.reload();
      return has(stage(page, 'Talk'), 'Amos Drury');
    });
    await check.now('whoever has an offer stays at that step', async () => {
      await page.locator('.job-tabs a[href$="/shop-lead"]').click();
      await button(page, 'Move Patience Merrow').press('Enter');
      const steps = page.getByRole('menuitem', { name: /^Move to/ });
      await shows(steps.first());
      const areOff = await steps.evaluateAll(
        all => all.length === 3 && all.every(({ disabled }) => disabled)
      );
      await page.keyboard.press('Escape');
      await page
        .locator('.path-person')
        .filter({ hasText: 'Patience Merrow' })
        .dragTo(stage(page, 'Talk'));
      return (
        areOff &&
        (await shows(
          page.getByText(
            'Patience Merrow can’t go there. Already has an offer.'
          )
        )) &&
        has(stage(page, 'Offer'), 'Patience Merrow')
      );
    });
    await check.now('and nobody else gets one for that chair', async () => {
      await page.goto(at(url, '/hiring/shop-lead/odessa-vane'));
      return (
        (await shows(
          page.getByText(/^Patience has an offer for this chair/)
        )) && button(page, 'Write an offer').isDisabled()
      );
    });
    await page.context().close();
  },

  async applying({ browser, url, check }) {
    const page = await open(browser, url, BAKER);
    const dialog = page.getByRole('dialog');
    await check.now('whoever walks in needs a name', async () => {
      await button(page, 'Add someone').press('Enter');
      await button(dialog, 'Add to the path').click();
      return (
        (await said(dialog, 'Ask for a name')) &&
        focused(dialog.getByLabel('Name'))
      );
    });
    await check.now('and goes to the end of the line', async () => {
      await dialog.getByLabel('Name').fill('Odd Name');
      await button(dialog, 'Add to the path').click();
      const last = stage(page, 'New').locator('li').last();
      return (await has(last, 'Odd Name')) && has(last, 'Came today');
    });
    await check.now('they’re asked in with words of your own', async () => {
      await link(page, 'Read it: Odd Name').click();
      await button(page, 'Ask them in to talk').click();
      await button(dialog, 'Send it to Odd').click();
      const isAsked = await said(dialog, 'Write them a line first');
      await write(page, 'Come and meet us on Friday?', 'Send it to Odd');
      return (
        isAsked &&
        titled(page, 'Odd Name') &&
        shows(page.getByText('Has a talk on Friday at 2 PM.'))
      );
    });
    await page.context().close();
  },

  async notes({ browser, url, check }) {
    const page = await open(browser, url, '/hiring/shop-lead/mabel-fenwick');
    await check.now('others’ notes are shut until yours are in', async () =>
      Boolean(
        (await shows(
          page.getByText(/^Gethin has written\. You’ll see it once/)
        )) && (await page.locator('.said').count()) === 0
      )
    );
    await check.now('the form asks for all three', async () => {
      await link(page, 'Write yours').click();
      await titled(page, 'Your notes on the talk');
      await button(page, 'Send your notes').click();
      return until(
        async () =>
          (await page
            .getByText('Pick the nearest one', { exact: true })
            .count()) === 3
      );
    });
    await check.now('and then they open, yours among them', async () => {
      for (const part of await page.locator('.notes-part').all())
        await pick(part, 'Mostly');
      await button(page, 'Send your notes').click();
      return (
        (await titled(page, 'Mabel Fenwick')) &&
        until(async () => (await page.locator('.said').count()) === 6)
      );
    });
    await check.now('there’s no second go', async () => {
      await page.goto(
        at(url, '/hiring/shop-lead/mabel-fenwick/notes/casey-miller')
      );
      return titled(page, 'Nobody sits here');
    });
    await check.now('a reminder keeps the focus by it', async () => {
      await page.goto(at(url, `${BAKER}/hester-quaye`));
      await button(page, 'Remind him').press('Enter');
      return (
        (await shows(link(page, 'See Cormac’s form'))) &&
        until(() =>
          page.evaluate(() => document.activeElement !== document.body)
        )
      );
    });
    await page.context().close();
  },

  async another({ browser, url, check }) {
    const page = await open(browser, url, `${BAKER}/ivo-tremlett`);
    const dialog = page.getByRole('dialog');
    await check.now('another day starts from the one that’s set', async () => {
      await button(page, 'Change the day').press('Enter');
      return (
        (await shows(dialog.getByText(/^With Cormac and Dagmar\./))) &&
        (await dialog.getByLabel('Day').inputValue()) === '2027-02-10'
      );
    });
    await check.now('whoever is away that day isn’t there', async () => {
      await page.goto(at(url, `${BAKER}/hester-quaye`));
      await button(page, 'Ask her back').click();
      const isBoth = await shows(dialog.getByText(/^With Dagmar and Fionn\./));
      await dialog.getByLabel('Day').fill('2027-02-20');
      return isBoth && shows(dialog.getByText(/^With Dagmar and Priscilla\./));
    });
    await check.now('and what was written stays', async () => {
      await write(page, 'Could you come again?', 'Send it to Hester');
      return (
        (await shows(
          page.getByText('Has a trial shift on February 20 at 10 PM.')
        )) && (await page.locator('.said').count()) === 6
      );
    });
    await page.context().close();
  },

  async chair({ browser, url, check }) {
    const page = await open(browser, url, `${BAKER}/hester-quaye`);
    const dialog = page.getByRole('dialog');
    await check.now(
      'an offer needs a day to answer by, and words',
      async () => {
        await button(page, 'Write an offer').press('Enter');
        await dialog.getByLabel('Answer by').fill('2027-03-20');
        await dialog
          .getByRole('textbox')
          .last()
          .fill('We’d love you to join us.');
        await button(dialog, 'Send the offer').click();
        const isLate = await said(
          dialog,
          'They need to answer before they start'
        );
        await dialog.getByLabel('Answer by').fill('2027-02-17');
        await button(dialog, 'Send the offer').click();
        return (
          isLate &&
          shows(page.getByText('Has your offer, and answers by February 17.'))
        );
      }
    );
    await check.now('the focus stays by what’s next', () =>
      focused(page.locator('.next'))
    );
    await check.now('a yes doesn’t fill the chair yet', async () => {
      await button(page, 'She said yes').press('Enter');
      return (
        (await shows(
          page.getByText(/^Eight people are still on this path\./)
        )) && (await button(page, 'Give Hester the chair').count()) === 0
      );
    });
    await check.now('whoever wasn’t read isn’t offered a no', () =>
      shows(button(page, 'Write to these 3'))
    );
    await check.now('everybody else hears first', async () => {
      await button(page, 'Write to these 3').click();
      await write(page, 'The chair is taken. Thank you.', 'Send it to all 3');
      for (const name of [
        'amos-drury',
        'beatriz-lowell',
        'callum-yates',
        'delphine-moss',
        'ezra-pike',
      ]) {
        await page.goto(at(url, `${BAKER}/${name}`));
        await button(page, 'Say no, kindly').click();
        const first = (await page.locator('h1').innerText()).split(' ')[0];
        await write(
          page,
          'The chair is taken. Thank you.',
          `Send it to ${first}`
        );
      }
      await page.goto(at(url, `${BAKER}/hester-quaye`));
      return shows(button(page, 'Give Hester the chair'));
    });
    await check.now('and then the chair has a name', async () => {
      await button(page, 'Give Hester the chair').press('Enter');
      await shows(page.getByText('Said yes, and has a chair.'));
      const isHeld = await page.evaluate(
        () => document.activeElement !== document.body
      );
      await menu(page, 'The table').click();
      return (
        isHeld &&
        titled(
          page,
          'Two empty chairs, and eight people waiting for your answer'
        )
      );
    });
    await check.now('she’s among everyone, with a first week', async () => {
      await menu(page, 'People').click();
      await page.getByRole('link', { name: /Hester Quaye/ }).click();
      await link(page, 'Hester’s first week').click();
      return titled(page, 'Hester starts on March 1');
    });
    await check.now('starting over puts it all back', async () => {
      await button(page, 'Start the demo over').click();
      await menu(page, 'The table').click();
      return titled(
        page,
        'Three empty chairs, and 14 people waiting for your answer'
      );
    });
    await page.context().close();
  },

  async people({ browser, url, check }) {
    const page = await open(browser, url, '/people/wendeline-park');
    const dialog = page.getByRole('dialog');
    await check.now('a yes hands a change on', async () => {
      await button(page, 'Say yes').press('Enter');
      return (
        (await shows(
          page.getByRole('heading', { name: 'A change waiting for Ludlow' })
        )) && focused(page.locator('.change'))
      );
    });
    await check.now('another can be asked for', async () => {
      await button(page, 'Change something').click();
      await button(dialog, 'Ask Ludlow for a yes').click();
      const isAsked = await said(dialog, 'Say what it should be');
      await dialog.getByLabel('After').fill('Lead driver');
      await dialog.getByLabel('Why?').fill('She runs the rounds already.');
      await button(dialog, 'Ask Ludlow for a yes').click();
      return isAsked && said(page, 'Lead driver');
    });
    await check.now('a job well done is ticked off', async () => {
      await page.goto(at(url, '/people/joss-ibarra/first-week'));
      await button(page, 'Nudge Gethin').press('Enter');
      const isNudged = await focused(button(page, 'Gethin has been nudged'));
      await page
        .getByRole('checkbox', { name: /^Tell the shops/ })
        .press('Space');
      return (
        isNudged &&
        shows(
          page.getByText(
            '4 of 12 things are done. Everything before Monday is ready.'
          )
        )
      );
    });
    await check.now('a second nudge goes to the next one', async () => {
      await page.goto(at(url, '/people'));
      await button(page, 'Add someone').click();
      await dialog.getByLabel('Name').fill('Odd Name');
      await dialog.getByLabel('Job').fill('Counter');
      await button(dialog, 'Pull up a chair').click();
      await page.getByRole('link', { name: /Odd Name/ }).click();
      await link(page, 'Odd’s first week').click();
      await button(page, 'Nudge Odd').press('Enter');
      return focused(button(page, 'Nudge Gethin'));
    });
    await check.now('somebody new gets a seat', async () => {
      await page.goto(at(url, '/people'));
      await button(page, 'Add someone').click();
      await dialog.getByLabel('Name').fill('Dagmar Vesey');
      await dialog.getByLabel('Job').fill('Counter');
      await button(dialog, 'Pull up a chair').click();
      return (
        (await titled(page, '23 people, and three starting soon')) &&
        (await page.getByRole('link', { name: /Dagmar Vesey/ }).count()) === 2
      );
    });
    await page.context().close();
  },

  async days({ browser, url, check }) {
    const page = await open(browser, url, '/time-off');
    await check.now(
      'the swap is asked about, and nothing is settled',
      async () => {
        await button(page, 'Ask about the swap').press('Enter');
        await write(page, 'Could you do the 20th?', 'Send it to Rasmus');
        return (
          (await shows(page.getByText(/^You’ve asked about the swap\./))) &&
          (await titled(page, 'Bronwen wants Saturday the 20th off')) &&
          focused(page.locator('.asked'))
        );
      }
    );
    await check.now('a yes takes the day', async () => {
      await button(page, 'Say yes').press('Enter');
      return (
        (await titled(page, 'Nobody is waiting for a day off')) &&
        (await focused(page.locator('.weeks'))) &&
        (await page.getByText('Asked for', { exact: true }).count()) === 0
      );
    });
    await check.now(
      'on a phone, the days not listed are spoken for',
      async () => {
        await page.setViewportSize({ width: 390, height: 844 });
        const rows = page.locator('.weeks-list li');
        const isSaid = await shows(
          page.getByText('All eight are in on the other days.')
        );
        // Twelve working days, and everybody is in on each one left out.
        return isSaid && (await rows.count()) === 6;
      }
    );
    await check.now('and it comes off what’s left', async () => {
      await page.goto(at(url, '/people/bronwen-ketley'));
      return has(page.locator('.days-left'), '11 of 20');
    });
    await page.context().close();
  },

  async numbers({ browser, url, check }) {
    const page = await open(browser, url, '/numbers');
    await check.now('the page says what the charts do', async () =>
      Boolean(
        (await titled(page, 'A chair stays empty for about 30 days')) &&
        (await shows(
          page.getByRole('heading', { name: 'Where the last 20 heard of you' })
        ))
      )
    );
    await check.now(
      'each chart has its figures in a table',
      async () => (await page.locator('table').count()) >= 2
    );
    await page.context().close();
  },

  async tabs({ browser, url, check }) {
    const one = await open(browser, url, '/time-off');
    const other = await one.context().newPage();
    await other.goto(at(url, '/people/bronwen-ketley'));
    await check.now('another tab hears of a yes', async () => {
      await has(other.locator('.days-left'), '12 of 20');
      await button(one, 'Say yes').click();
      return has(other.locator('.days-left'), '11 of 20');
    });
    await one.context().close();
  },

  async stored({ browser, url, check }) {
    for (const [name, text] of [
      ['words that aren’t JSON', 'the office'],
      ['another shape', '{"people":[]}'],
      ['an office from before', '{"from":"x","value":{"people":[]}}'],
    ]) {
      const page = await open(browser, url, '/', {
        stored: ['trestleby-office', text],
      });
      await check.now(`${name}: the morning opens as it first was`, () =>
        titled(
          page,
          'Three empty chairs, and 14 people waiting for your answer'
        )
      );
      await page.context().close();
    }
  },

  async keyboard({ browser, url, check, engine }) {
    const page = await open(browser, url);
    // Safari's Tab stops at links only with Option held down.
    const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    await check.now('the first stop skips to the page', async () => {
      await page.keyboard.press(tab);
      const skip = page.getByRole('link', { name: 'Skip to the page' });
      const first = await focused(skip);
      await page.keyboard.press('Enter');
      return first && focused(page.locator('#main'));
    });
    await check.now('somebody is found by their name', async () => {
      await button(page, 'Find someone').press('Enter');
      await page.getByRole('combobox').fill('wendel');
      await shows(page.getByRole('option', { name: /Wendeline Park/ }));
      await page.keyboard.press('Enter');
      return titled(page, 'Wendeline Park');
    });
    await check.now('a dialog closes and gives the focus back', async () => {
      await button(page, 'Write to her').press('Enter');
      const opened = await shows(page.getByRole('dialog'));
      await page.keyboard.press('Escape');
      return opened && focused(button(page, 'Write to her'));
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await check.now(
      'the phone’s menu opens, and closes on the way',
      async () => {
        await button(page, 'Menu').press('Enter');
        await menu(page, 'Numbers').press('Enter');
        return (
          (await titled(page, 'A chair stays empty for about 30 days')) &&
          (await menu(page, 'Numbers').isHidden())
        );
      }
    );
    await check.now('and Escape closes it', async () => {
      await button(page, 'Menu').press('Enter');
      await menu(page, 'Hiring').focus();
      await page.keyboard.press('Escape');
      return focused(button(page, 'Menu'));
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
          // The body clips what sticks out, so each thing's own edge is asked.
          const over = await page.evaluate(() => [
            ...[...document.querySelectorAll('#root :is(a, button, p, .sheet)')]
              .filter(each => !each.closest('svg, .is-sr-only'))
              .filter(
                each => each.getBoundingClientRect().right > window.innerWidth
              )
              .map(each => each.textContent.slice(0, 30)),
            ...(document.documentElement.scrollWidth > window.innerWidth
              ? ['the page']
              : []),
          ]);
          if (over.length) wide.push(`${path}: ${over.join(' | ')}`);
          problems.push(
            ...(await page.evaluate(() =>
              [...document.querySelectorAll('button, a')]
                .filter(
                  each =>
                    !each.textContent.trim() &&
                    !each.getAttribute('aria-label') &&
                    !each.getAttribute('aria-labelledby')
                )
                .map(each => each.outerHTML.slice(0, 80))
            ))
          );
          if ((await page.locator('h1').count()) !== 1)
            problems.push(`${path} has no one h1`);
          await page.context().close();
        }
        check.result(
          `${width} ${colorScheme}: nothing sticks out sideways`,
          wide.length === 0,
          wide.join(', ')
        );
        check.result(
          `${width} ${colorScheme}: one h1 each, every control named`,
          problems.length === 0,
          problems.join(', ')
        );
      }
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
