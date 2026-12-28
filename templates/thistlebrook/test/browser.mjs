/**
 * Thistlebrook in a real browser, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test thistlebrook`): every
 * page fits its window, the application's three decisions, the card's
 * controls, money moved and bills paid, budgets and alerts, the number behind a fresh check, the one card form refusing a
 * real number, the branch finder, the savings calculator, the help search,
 * and Reset putting it all back. Each scenario starts in a
 * browser context of its own, so no change outlives it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, MutationObserver, window */

const WIDTHS = [320, 390, 768, 1024, 1280];
const PUBLIC = [
  '/',
  '/checking',
  '/savings',
  '/rates',
  '/card',
  '/apply',
  '/apply/form',
  '/branches',
  '/security',
  '/help',
  '/legal/account-agreement',
  '/legal/fee-schedule',
];
const SIGNED_IN = [
  '/app',
  '/app/accounts/checking',
  '/app/accounts/savings',
  '/app/move',
  '/app/bills',
  '/app/cards',
  '/app/cards/autopay',
  '/app/rewards',
  '/app/statements',
  '/app/budgets',
  '/app/alerts',
];

/** Whether no status region in `where` says `text` in the time it takes to. */
async function staysQuiet(where, text) {
  await new Promise(done => setTimeout(done, 400));
  return !(await where.getByRole('status').filter({ hasText: text }).count());
}

/** Types over each of `ends` in turn, then does `last`, before a word is said. */
async function typeAtOnce(ends, last) {
  // Lets the last line go, so it can't pass for a new one.
  await last.page().waitForTimeout(1200);
  const button = await last.elementHandle();
  for (const [field, text] of ends) {
    await field.focus();
    await field.evaluate((input, typed) => {
      Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(input),
        'value'
      ).set.call(input, typed);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, text);
  }
  await button.evaluate(async node => {
    node.focus();
    await new Promise(done => setTimeout(done));
    node.click();
  });
}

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

async function newPage(browser, width = 1280, phone = false) {
  return browser.newPage({
    viewport: { width, height: 900 },
    ...(phone ? { isMobile: true, hasTouch: true } : {}),
  });
}

/** A page signed in as the demo's first account, and that account's password. */
async function signedIn(browser, app, width, phone) {
  const page = await newPage(browser, width, phone);
  await page.goto(`${app}/`);
  // The mock answers a moment after its worker takes the page over. Until then
  // a path of its own gets the site's HTML.
  const answers = () =>
    page.evaluate(async () => {
      const { headers } = await fetch('/api/demo/accounts');
      return Boolean(headers.get('content-type')?.includes('json'));
    });
  if (!(await settles(answers))) throw new Error('The mock never answered.');
  const password = await page.evaluate(async () => {
    const { accounts } = await (await fetch('/api/demo/accounts')).json();
    await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: accounts[0].email }),
    });
    return accounts[0].password;
  });
  return { page, password };
}

/** Opens `path` and waits for its heading. */
async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor();
}

const button = (page, name) => page.getByRole('button', { name, exact: true });

/**
 * Watches for the page to say `words`, and answers whether `where` had caught
 * up at that moment: it holds `text`, or doesn't when `gone`.
 */
async function wordsAreTrue(page, words, { where, text, gone = false }) {
  await page.evaluate(
    ([words, where, text, gone]) => {
      window.inStep = undefined;
      new MutationObserver((_, watch) => {
        const said = [...document.querySelectorAll('[role=status]')];
        if (!said.some(node => node.textContent.includes(words))) return;
        watch.disconnect();
        const now = document.querySelector(where)?.textContent ?? '';
        window.inStep = now.includes(text) !== gone;
      }).observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    },
    [words, where, text, gone]
  );
  return async () => {
    await page.getByText(words).waitFor();
    return page.evaluate(() => window.inStep);
  };
}

// The account's list, and not the table of figures under its chart.
const payments = page =>
  page.getByRole('table', { name: /^Payments in and out/ });

/**
 * Turns on a switch, a radio card or a checkbox by keyboard: its input is
 * drawn over, so Playwright calls it hidden and won't click it.
 */
async function press(control) {
  await control.focus();
  await control.press('Space');
}

/** Waits until `read` answers true in the page, and says whether it did. */
async function settles(read) {
  for (let tries = 0; tries < 50; tries++) {
    if (await read()) return true;
    await new Promise(done => setTimeout(done, 100));
  }
  return false;
}

const wide = page =>
  page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);

/** The application, from its start to the decision an income gets. */
async function decide(page, app, income) {
  await open(page, app, '/apply/form');
  await button(page, 'Continue').click();
  const field = page.getByLabel('Made-up yearly income, in dollars');
  await field.fill(String(income));
  await button(page, 'See the decision').click();
}

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of WIDTHS) {
      const { page } = await signedIn(browser, app, width);
      for (const path of [...PUBLIC, ...SIGNED_IN]) {
        await open(page, app, path);
        const [scroll, client] = await wide(page);
        expect(
          `${path} is no wider than the window, ${width}`,
          scroll <= client,
          {
            scroll,
            client,
          }
        );
        const cut = await page.evaluate(() =>
          [...document.querySelectorAll('.table-container')]
            .filter(box => box.scrollWidth > box.clientWidth)
            .map(box => box.querySelector('table').getAttribute('aria-label'))
        );
        expect(`${path} cuts no table at ${width}px`, !cut.length, cut);
      }
      await page.close();
    }
  },

  async 'times-say-am-or-pm'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    // A clock time or an hour range with no AM or PM, or a small one.
    const bare = async () =>
      (await page.locator('body').innerText()).match(
        /\b\d{1,2}:\d{2}\b(?!\s[AP]M)|\b\d{1,2} [ap]\.?m\b|\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} to \d/g
      );
    for (const path of [...PUBLIC, ...SIGNED_IN]) {
      await open(page, app, path);
      const found = await bare();
      expect(`${path} says AM or PM with each time`, !found, found);
    }
    await open(page, app, '/app');
    const activity = await page.locator('body').innerText();
    expect(
      "today's payments have their times, which no line breaks",
      ['9:41', '8:05'].every(time =>
        activity.includes(`Today, ${time}\u00a0AM`)
      )
    );
    await page.getByRole('button', { name: /^Notifications/ }).click();
    await page.getByRole('link', { name: 'All alerts' }).waitFor();
    const found = await bare();
    expect('so does the bell', !found, found);
    await page.close();
  },

  async 'the-account-is-one-persons'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/account/security');
    await page.getByRole('button', { name: 'Delete account' }).waitFor();
    expect(
      'no notice about a team and its owner',
      (await page.getByText(/only owner|\bteam\b/i).count()) === 0
    );
    await page.close();
  },

  // Every link on a public page opens a page of the template, and one to a
  // section opens a page that has it.
  async 'public-links-lead-somewhere'({ browser, app, expect }) {
    const page = await newPage(browser);
    const seen = new Map();
    for (const path of PUBLIC) {
      await open(page, app, path);
      const links = await page
        .locator('a[href^="/"]')
        .evaluateAll(all => all.map(link => link.getAttribute('href')));
      for (const link of links) if (!seen.has(link)) seen.set(link, path);
    }
    for (const [link, from] of seen) {
      await open(page, app, link);
      expect(
        `${link}, on ${from}, is a page`,
        (await page.getByText('Page not found').count()) === 0
      );
      const id = link.split('#')[1];
      if (id) {
        expect(
          `${link}, on ${from}, has its section`,
          await settles(async () => (await page.locator(`#${id}`).count()) > 0)
        );
      }
    }
    await page.close();
  },

  async 'the-finder-finds'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/branches');
    const count = page.getByRole('status').filter({ hasText: /place/ });
    const places = page.getByRole('listitem').filter({
      has: page.getByRole('heading', { level: 3 }),
    });
    const all = parseInt(await count.innerText(), 10);
    expect('five to a page, nearest first', (await places.count()) === 5);
    await page.getByLabel('Name, street or neighborhood').fill('larkmere');
    await button(page, 'Search').click();
    await page.waitForURL(/q=larkmere/);
    const larkmere = parseInt(await count.innerText(), 10);
    expect('a neighborhood narrows it', larkmere > 0 && larkmere < all, {
      larkmere,
      all,
    });
    await press(page.getByRole('radio', { name: 'Branches' }));
    await page.waitForURL(/kind=branch/);
    expect(
      'and so does the kind',
      /^1 place$/.test((await count.innerText()).trim())
    );
    // The map's card says what the list's does, and Escape puts it away.
    const show = page.getByRole('button', {
      name: 'Show Larkmere branch on the map',
    });
    await show.click();
    await page.getByText('Mon to Fri 9 AM to 5 PM, Sat 9 AM to 1 PM').waitFor();
    expect(
      'the button says its place is on the map',
      (await show.getAttribute('aria-pressed')) === 'true'
    );
    // What was asked for is in the address, so a reload keeps it.
    await page.reload();
    await page.locator('h1').first().waitFor();
    expect(
      'a reload keeps the search',
      (await page.getByLabel('Name, street or neighborhood').inputValue()) ===
        'larkmere' && /^1 place$/.test((await count.innerText()).trim())
    );
    await page.getByLabel('Name, street or neighborhood').fill('nowhere');
    await button(page, 'Search').click();
    await page.getByText('No place matches all of that').waitFor();
    await button(page, 'Clear filters').click();
    expect(
      'clearing brings every place back',
      await settles(async () => parseInt(await count.innerText(), 10) === all)
    );
    expect(
      'and leaves the focus over them',
      await page.evaluate(() => document.activeElement?.id === 'places')
    );
    await page.close();
  },

  // Over the list, the map would answer out of sight.
  async 'the-map-comes-back-on-a-phone'({ browser, app, expect }) {
    const page = await newPage(browser, 390);
    await open(page, app, '/branches');
    const show = page.getByRole('button', { name: /on the map$/ }).nth(4);
    await show.scrollIntoViewIfNeeded();
    await show.click();
    expect(
      'picking a place shows the whole map',
      await settles(() =>
        page.evaluate(() => {
          const { top, bottom } = document
            .getElementById('map')
            .getBoundingClientRect();
          return top >= -1 && bottom <= window.innerHeight + 1;
        })
      )
    );
    await page.close();
  },

  async 'the-next-page-starts-at-its-top'({ browser, app, expect }) {
    const page = await newPage(browser, 320);
    await open(page, app, '/branches');
    await page.getByRole('button', { name: /next/i }).click();
    const first = page.getByRole('button', { name: /on the map$/ }).first();
    expect(
      'the first place of the next page is in view',
      await settles(() =>
        first.evaluate(node => {
          const { top, bottom } = node.getBoundingClientRect();
          return top >= 0 && bottom <= window.innerHeight;
        })
      )
    );
    await page.close();
  },

  // On a phone the topics would push what a search found off the screen.
  async 'a-search-answers-on-a-phone'({ browser, app, expect }) {
    const page = await newPage(browser, 320);
    await open(page, app, '/help');
    await page.getByLabel('Search the answers').fill('lost card');
    const count = page.getByRole('status').filter({ hasText: '1 answer' });
    await count.waitFor();
    expect(
      'how many it found shows under the field',
      await count.evaluate(
        node => node.getBoundingClientRect().bottom <= 640 + window.scrollY
      )
    );
    expect(
      'and the topics make room',
      !(await page.getByRole('link', { name: 'Everything' }).isVisible())
    );
    await page.close();
  },

  // The demo's today is a Wednesday, when one branch is shut.
  async 'open-now-means-open'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/branches?kind=branch');
    // Two filters in a row, the second before the first has settled.
    await press(page.getByRole('radio', { name: 'ATMs' }));
    await press(page.getByLabel('Open now', { exact: true }));
    expect(
      'two quick filters both count',
      await settles(() => /kind=atm&open=now/.test(page.url()))
    );
    await open(page, app, '/branches?kind=branch');
    const shut = page.getByText('Closed today');
    expect('a shut branch says so', (await shut.count()) === 1);
    await press(page.getByLabel('Open now', { exact: true }));
    expect(
      'and goes when only open ones are asked for',
      await settles(async () => (await shut.count()) === 0)
    );
    await open(page, app, '/branches?service=nonsense&kind=nonsense');
    expect(
      'an address it cannot mean shows everything',
      (await page.getByText('No place matches').count()) === 0
    );
    await page.close();
  },

  async 'savings-add-up'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/savings');
    const years = page.getByRole('slider', { name: 'For how long' });
    const monthly = page.getByRole('slider', { name: 'Add each month' });
    await years.focus();
    await years.press('Home');
    await monthly.focus();
    await monthly.press('Home');
    // $2,000 for one year at 3.80% APY, with nothing added.
    expect(
      'a year on $2,000 earns $76',
      await settles(async () => (await page.getByText('$2,076').count()) > 0)
    );
    expect(
      'the slider says its value in words',
      (await years.getAttribute('aria-valuetext')) === '1 year'
    );
    await page.close();
  },

  async 'the-help-search-finds'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/help');
    const search = page.getByLabel('Search the answers');
    await search.fill('lost card');
    const lost = page.getByRole('button', {
      name: 'I lost my card. What now?',
    });
    expect(
      'the one answer that matches is open',
      (await settles(
        async () =>
          (await lost.count()) === 1 &&
          (await lost.getAttribute('aria-expanded')) === 'true'
      )) && (await page.getByText('Which card should I pick?').count()) === 0
    );
    await search.fill('zebra');
    await page.getByText('No answer has all of those words').waitFor();
    await button(page, 'Clear the search').click();
    expect(
      'clearing goes back to the search',
      await page.evaluate(() => document.activeElement?.id === 'help-search')
    );
    await page.getByRole('link', { name: 'Security' }).first().click();
    await page.waitForURL(/topic=security/);
    await search.fill('zebra');
    await page.getByText('0 answers in Security').waitFor();
    await search.fill('');
    expect(
      'a topic shows its own answers',
      (await settles(async () => (await lost.count()) === 0)) &&
        (await page.getByText('How do I set up a passkey?').count()) === 1
    );
    await page.close();
  },

  async 'a-legal-page-that-is-not-there'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/legal/nonsense');
    expect(
      'says it was not found',
      (await page.getByText('Page not found').count()) > 0
    );
    await open(page, app, '/legal/terms');
    expect(
      "the kit's own terms still open",
      (await page.getByText('Page not found').count()) === 0
    );
    await page.close();
  },

  // The application asks for nothing about the visitor: it starts filled in.
  async 'the-application-starts-filled-in'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/apply/form');
    const fields = await page
      .locator('form input')
      .evaluateAll(all =>
        all.map(input => [input.value, input.getAttribute('autocomplete')])
      );
    expect(
      'every field has an invented answer and takes no saved one',
      fields.length > 0 &&
        fields.every(([value, complete]) => value && complete === 'off'),
      fields
    );
    await page.close();
  },

  // An address has one @, so one with two keeps the first step open.
  async 'an-email-has-one-at'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/apply/form');
    const email = page.getByLabel('Email');
    await email.fill('rosa@castellanos@example.com');
    await button(page, 'Continue').click();
    const problems = page.getByRole('alert').getByRole('link');
    await problems.first().waitFor();
    const named = await problems.allTextContents();
    expect(
      'the email is the one problem',
      named.length === 1 && named[0].startsWith('Enter an email address'),
      named
    );
    await email.fill('rosa@example.com');
    await button(page, 'Continue').click();
    await page.getByLabel('Made-up yearly income, in dollars').waitFor();
    await page.close();
  },

  async 'an-approval-ends-with-a-card'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/apply/form');
    await page.getByLabel('First name').fill('Rosa');
    await button(page, 'Continue').click();
    await page.getByLabel('Made-up yearly income, in dollars').fill('40000');
    await button(page, 'See the decision').click();
    await page.getByText("You're approved").waitFor();
    await button(page, 'Review the terms').click();
    await button(page, 'Accept and continue').click();
    expect(
      'the terms need a tick and a signature',
      (await page.getByRole('alert').getByRole('link').count()) === 2
    );
    await page.getByText("I've read the card agreement").click();
    await page
      .getByLabel("Sign with the applicant's full name")
      .fill('Rosa Castellanos');
    await button(page, 'Accept and continue').click();
    expect(
      "the card takes the applicant's changed name",
      (await page.getByLabel('Name on the card').inputValue()) ===
        'ROSA CASTELLANOS'
    );
    await press(page.getByRole('radio', { name: 'Fern' }));
    await button(page, 'Finish').click();
    await page.getByText('The card is ready').waitFor();
    await page.getByRole('link', { name: 'Open the app' }).click();
    const card = page.getByRole('img', { name: /Fern design/ });
    await card.first().waitFor();
    expect('the app shows the design it picked', (await card.count()) > 0);
    expect(
      'the approved limit is the limit in the app',
      await settles(async () => (await page.getByText('$4,213.60').count()) > 0)
    );
    await page.close();
  },

  async 'a-low-income-is-declined'({ browser, app, expect }) {
    const page = await newPage(browser);
    await decide(page, app, 14000);
    await page.getByText("We can't approve this application").waitFor();
    expect(
      'a decline has no terms to go on to',
      (await button(page, 'Review the terms').count()) === 0
    );
    await button(page, 'Change the income').click();
    await page.getByLabel('Made-up yearly income, in dollars').fill('20000');
    await button(page, 'See the decision').click();
    await page.getByText('We need a closer look').waitFor();
    expect('a changed income is decided again', true);
    await page.close();
  },

  // The days away are typed as MM/DD/YYYY, by keyboard alone, and saved as
  // they were typed.
  async 'a-trip-is-typed-month-first'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    // The mock refuses a trip that's over, so the days typed are ahead of this.
    await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'));
    await open(page, app, '/app/cards');
    await button(page, 'Travel').click();
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    await trip.getByRole('combobox').first().fill('Japan');
    await page.keyboard.press('Enter');
    const start = trip.getByLabel('Start date');
    const end = trip.getByLabel('End date');
    await start.focus();
    await page.keyboard.type('01/15/2027');
    await page.keyboard.press('Tab');
    await page.keyboard.type('01/22/2027');
    const typed = [await start.inputValue(), await end.inputValue()];
    expect(
      'both days stay as typed',
      typed.join() === '01/15/2027,01/22/2027',
      typed
    );
    await button(trip, 'Save the notice').click();
    expect(
      'and the card lists the same days',
      await settles(
        async () => (await page.getByText(/Jan 15 to Jan 22/).count()) === 1
      )
    );
    await page.close();
  },

  // The twelfth country is the last, and the field says why.
  async 'a-trip-takes-twelve-countries'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    await button(page, 'Travel').click();
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    const where = trip.getByRole('combobox').first();
    const why = "That's 12 countries, the most a notice takes.";
    const add = async at => {
      await where.fill(`Place ${at}`);
      await where.press('Enter');
    };
    for (let at = 1; at < 12; at++) await add(at);
    expect(
      'eleven leave room for one more',
      (await trip.getByText(why).count()) === 0
    );
    // Said once, and then gone from the page.
    const aloud = trip
      .getByRole('status')
      .filter({ hasText: why })
      .first()
      .waitFor({ state: 'attached', timeout: 5000 })
      .then(
        () => true,
        () => false
      );
    await add(12);
    const line = trip.locator('.help').filter({ hasText: why });
    await line.waitFor();
    expect(
      'at twelve it says why it takes no more, aloud too',
      (await aloud) &&
        (await where.getAttribute('aria-describedby'))?.includes(
          (await line.getAttribute('id')) ?? 'none'
        ),
      await where.getAttribute('aria-describedby')
    );
    await where.press('Backspace');
    expect(
      'and with one gone it takes another',
      await settles(async () => (await line.count()) === 0)
    );
    await page.close();
  },

  // A country typed, with no Enter after it, is saved with the rest.
  async 'a-trip-takes-the-last-country-typed'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    // The mock refuses a trip that's over, so the days typed are ahead of this.
    await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'));
    await open(page, app, '/app/cards');
    await button(page, 'Travel').click();
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    const where = trip.getByRole('combobox').first();
    await where.fill('Japan');
    await where.press('Enter');
    await where.fill('Norway');
    await trip.getByLabel('Start date').fill('01/15/2027');
    await trip.getByLabel('End date').fill('01/22/2027');
    await button(trip, 'Save the notice').click();
    expect(
      'both are on the notice',
      await settles(
        async () =>
          (await page.getByText('Traveling: Japan, Norway').count()) === 1
      )
    );
    await page.close();
  },

  // A day that can't be read, or a last one before the first, is named.
  async 'a-trip-names-a-day-it-refuses'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    // The mock refuses a trip that's over, so the days typed are ahead of this.
    await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'));
    await open(page, app, '/app/cards');
    await button(page, 'Travel').click();
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    await trip.getByRole('combobox').first().fill('Japan');
    await page.keyboard.press('Enter');
    const start = trip.getByLabel('Start date');
    const end = trip.getByLabel('End date');
    const line = text => trip.locator('.help').filter({ hasText: text });
    const marked = async () =>
      (await start.getAttribute('aria-invalid')) === 'true';
    await start.fill('15/01/2027');
    await end.focus();
    expect(
      'a day that is none is said aloud',
      await saidAloud(trip, "“15/01/2027” isn't a date")
    );
    expect(
      'and shown under the days, which are marked',
      (await line("isn't a date").isVisible()) && (await marked())
    );
    await button(trip, 'Save the notice').click();
    expect(
      'and stops the notice, which says why',
      await settles(async () =>
        /15\/01\/2027.*then save/.test(
          (await trip.getByRole('alert').allInnerTexts()).join()
        )
      )
    );
    await start.fill('01/15/2027');
    await end.fill('01/22/2027');
    // Each field now goes back to a good day, which isn't the one typed.
    await start.fill('15/01/2027');
    await end.fill('22/01/2027');
    await end.press('Tab');
    const stops = async () => {
      await button(trip, 'Save the notice').click();
      return settles(async () =>
        /save\.$/.test(
          (await trip.getByRole('alert').allInnerTexts()).join().trim()
        )
      );
    };
    expect('two days it refuses stop the notice', await stops());
    await page.waitForTimeout(300);
    expect(
      'and stop it again when nothing has changed',
      (await stops()) && (await trip.isVisible()) && (await marked())
    );
    await end.fill('01/23/2027');
    await start.focus();
    expect(
      'putting one right leaves the other marked',
      (await line('“15/01/2027”').isVisible()) && (await marked())
    );
    await start.fill('01/15/2027');
    await end.fill('01/10/2027');
    await start.focus();
    expect(
      'a last day before the first is said aloud',
      await saidAloud(trip, '01/10/2027 comes before the first day')
    );
    expect(
      'and shown',
      (await line('comes before').isVisible()) && (await marked())
    );
    await end.fill('01/22/2027');
    await start.focus();
    expect(
      'a good day clears it',
      (await line('as MM/DD/YYYY').isVisible()) && !(await marked())
    );

    // The day each end holds is one the calendar can pick again.
    await start.fill('01/15/2027');
    await end.fill('01/22/2027');
    await button(trip, 'Save the notice').focus();
    await typeAtOnce(
      [
        [start, '15/01/2027'],
        [end, '22/01/2027'],
      ],
      button(trip, 'Save the notice')
    );
    expect(
      'an alert that gives one reason leaves the other to be said',
      (await saidAloud(trip, '22/01/2027')) &&
        (await trip.getByRole('alert').innerText()).includes('15/01/2027')
    );
    await typeAtOnce(
      [
        [start, '15/01/2027'],
        [end, '15/01/2027'],
      ],
      button(trip, 'Save the notice')
    );
    expect(
      'even when both were typed the same',
      await saidAloud(trip, '15/01/2027')
    );
    const calendar = page.getByRole('grid');
    const openCalendar = async () => {
      await trip.getByRole('button', { name: /^Choose date/ }).click();
      await calendar.waitFor();
    };
    const pick = date =>
      calendar
        .locator('button:not([class*="outside"])')
        .filter({ hasText: new RegExp(`^${date}$`) })
        .click();
    await openCalendar();
    await page.keyboard.press('Escape');
    await calendar.waitFor({ state: 'detached' });
    expect(
      'closing the calendar with nothing picked clears nothing',
      await line('“15/01/2027”').isVisible()
    );
    await openCalendar();
    await pick(15);
    await pick(22);
    await calendar.waitFor({ state: 'detached' });
    expect(
      'picking the days it already had clears both',
      (await start.getAttribute('aria-invalid')) === null &&
        !(await line("isn't a date").isVisible())
    );
    await start.fill('15/01/2027');
    await end.focus();
    await start.focus();
    await button(trip, 'Save the notice').focus();
    expect(
      'and so does leaving the day the field put back',
      (await start.getAttribute('aria-invalid')) === null
    );
    await typeAtOnce(
      [
        [start, '15/01/2027'],
        [end, '01/22/2027'],
        [start, '01/15/2027'],
      ],
      end
    );
    expect(
      'a day put right at once leaves nothing to say',
      await staysQuiet(trip, '15/01/2027')
    );
    await page.close();
  },

  // A phone gets the same two fields, and the narrowest shows both days whole.
  async 'a-trip-fits-a-phone'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app, 320, true);
    // The mock refuses a trip that's over, so the days typed are ahead of this.
    await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'));
    await open(page, app, '/app/cards');
    await button(page, 'Travel').click();
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    for (const [name, day] of [
      ['Start date', '12/28/2027'],
      ['End date', '12/30/2027'],
    ]) {
      const field = trip.getByLabel(name);
      await field.waitFor();
      const type = await field.getAttribute('type');
      if (type === 'text') await field.fill(day);
      const [text, room] = await field.evaluate(input => [
        input.scrollWidth,
        input.clientWidth,
      ]);
      expect(
        `${name} shows its whole day at 320px`,
        type === 'text' && text <= room,
        { type, text, room }
      );
    }
    await page.close();
  },

  // The balance, the list and the home page are one set of figures.
  async 'money-sent-is-gone-everywhere'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/move');
    await press(page.getByRole('radio', { name: /Teodor Achterberg/ }));
    await button(page, 'Review').click();
    expect(
      'no amount keeps the form, and takes the focus',
      (await page.getByText('Give an amount, such as 48.00.').isVisible()) &&
        (await page.evaluate(
          () => document.activeElement?.id === 'move-amount'
        ))
    );
    await page.getByLabel('Amount', { exact: true }).fill('99999');
    expect(
      'nor does more than the account holds go',
      await page.getByText('Checking holds $3,482.16.').isVisible()
    );
    await page.getByLabel('Amount', { exact: true }).fill('48.16');
    await page.getByLabel("What it's for").fill('Lunch');
    await button(page, 'Review').click();
    const review = page.getByRole('dialog', { name: 'Send $48.16?' });
    await review.getByText('$3,434.00').waitFor();
    await button(review, 'Send $48.16').click();
    await page.getByText('Sent $48.16 to Teodor Achterberg.').waitFor();
    expect(
      'the form starts again',
      (await page.getByLabel('Amount', { exact: true }).inputValue()) === ''
    );
    await open(page, app, '/app/accounts/checking');
    const first = payments(page).getByRole('row').nth(1);
    const row = await first.innerText();
    expect(
      'the account lists it, over the balance it left',
      /To Teodor Achterberg/.test(row) &&
        /48\.16/.test(row) &&
        /3,434\.00/.test(row),
      row
    );
    await open(page, app, '/app');
    expect(
      'and home has the same balance',
      (await page.getByText('$3,434.00').count()) > 0 &&
        (await page.getByText('To Teodor Achterberg').count()) > 0
    );
    const found = await page.evaluate(async () => {
      const { payees } = await (await fetch('/api/bank/layout')).json();
      return payees.filter(({ id }) => !document.getElementById(id));
    });
    expect('every payment the search finds is on the page', !found.length, {
      found,
    });
    await button(page, 'Reset the data').click();
    await page.getByText('$3,434.00').first().waitFor({ state: 'detached' });
    expect(
      'Reset puts it back',
      (await page.getByText('$3,482.16').count()) > 0
    );
    await page.close();
  },

  async 'a-later-payment-can-be-canceled'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/move');
    await press(page.getByRole('radio', { name: 'My accounts' }));
    expect(
      "the card's autopay is on its way too",
      (await page.getByText('Everyday card, statement balance').count()) === 1
    );
    await page.getByLabel('Amount', { exact: true }).fill('25');
    const when = page.getByRole('combobox', { name: 'When' });
    await when.fill('');
    await button(page, 'Review').click();
    await page.getByText('Pick the day to send it.').waitFor();
    expect('the day stays out', (await when.inputValue()) === '');
    await when.fill('01/20/2027');
    await when.press('Tab');
    await button(page, 'Review').click();
    await page.getByText('Wednesday, January 20').waitFor();
    await button(page, 'Send $25.00').click();
    await page.getByText(/\$25\.00 goes to Savings on Jan 20\./).waitFor();
    expect(
      'nothing has left yet',
      await page.getByText('Holds $3,482.16').isVisible()
    );
    const cancel = page.getByRole('button', {
      name: 'Cancel $25.00, To Savings ••0004, on Jan 20',
    });
    await cancel.click();
    await cancel.waitFor({ state: 'detached' });
    expect(
      'the list it was in takes the focus',
      await settles(() =>
        page.evaluate(() => document.activeElement?.id === 'on-its-way')
      )
    );
    await page.close();
  },

  async 'a-day-it-refuses-stops-a-payment'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/move');
    await page.getByLabel('Amount', { exact: true }).fill('25');
    const when = page.getByRole('combobox', { name: 'When' });
    await when.fill('15/01/2027');
    await when.press('Tab');
    expect(
      'it is said aloud',
      await saidAloud(page, "“15/01/2027” isn't a date")
    );
    await button(page, 'Review').click();
    expect(
      'and stops the review',
      (await page.getByRole('dialog').count()) === 0 &&
        (await when.getAttribute('aria-invalid')) === 'true'
    );
    await when.fill('12/01/2026');
    await when.press('Tab');
    await page.getByText('12/01/2026 is too early').first().waitFor();
    await when.fill('01/15/2027');
    await when.press('Tab');
    expect(
      'a good day clears it',
      await settles(
        async () => (await when.getAttribute('aria-invalid')) === null
      )
    );
    await page.close();
  },

  // Someone new takes a check, and only a made-up number.
  async 'paying-someone-new-asks'({ browser, app, expect }) {
    const { page, password } = await signedIn(browser, app);
    await open(page, app, '/app/move');
    await button(page, 'Someone new').click();
    const dialog = page.getByRole('dialog');
    const number = dialog.getByLabel('Their account number');
    await number.pressSequentially('12');
    expect(
      'a number that could be real never gets in',
      (await number.inputValue()) === '' &&
        (await dialog.getByText("That isn't a demo number").isVisible())
    );
    await dialog.getByLabel('Their name').fill('Rosa Castellanos');
    await number.pressSequentially('00000014');
    await button(page, "Check it's me").click();
    const typed = dialog.getByLabel('Your password');
    const added = page.getByText('Rosa Castellanos is on your list.');
    await typed.or(added).first().waitFor();
    if (await typed.isVisible()) {
      await typed.fill(password);
      await button(page, 'Confirm with your password').click();
    }
    await added.waitFor();
    expect(
      'the new person is picked',
      await page.getByRole('radio', { name: /Rosa Castellanos/ }).isChecked()
    );
    await page.close();
  },

  async 'a-bill-is-paid'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/bills');
    const tags = await page.getByText('On autopay', { exact: true }).count();
    // One is the figure's own label.
    expect(
      'the autopay count is the rows that say so',
      await page.getByText(`${tags - 1} of 6`).isVisible(),
      tags
    );
    await button(page, 'Pay Dunmarrow Water').click();
    await page
      .getByRole('dialog', { name: 'Pay Dunmarrow Water' })
      .getByRole('button', { name: 'Pay $41.75' })
      .click();
    await page.getByText('Paid $41.75 to Dunmarrow Water.').waitFor();
    expect(
      'it no longer asks to be paid',
      (await button(page, 'Pay Dunmarrow Water').count()) === 0
    );
    expect(
      'the calendar says the day is paid, in words',
      (await page
        .getByRole('button', { name: /December 16.*Dunmarrow Water, paid/ })
        .or(
          page.getByRole('gridcell', {
            name: /December 16.*Dunmarrow Water, paid/,
          })
        )
        .count()) > 0
    );
    await open(page, app, '/app/accounts/checking');
    expect(
      'and it came out of checking',
      (await page.getByText('$3,440.41').count()) > 0
    );
    await page.close();
  },

  async 'a-calendar-marks-only-the-demo-day'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    // A day of the visitor's own, in the month the demo opens on.
    await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'));
    const look = cell =>
      cell.evaluate(node => {
        const { color, fontWeight, backgroundColor } =
          window.getComputedStyle(node);
        return [color, fontWeight, backgroundColor].join(' ');
      });
    const onlyOne = async (where, grid) => {
      // A date field's popup names a day by its number alone.
      const day = date =>
        look(
          grid
            .getByRole('gridcell')
            .filter({ hasText: new RegExp(`^${date}$`) })
        );
      const [demo, own, plain] = [await day(16), await day(23), await day(24)];
      expect(`${where} fills the demo's day`, demo !== plain, demo);
      expect(`${where} marks no other`, own === plain, `${own} / ${plain}`);
    };
    await open(page, app, '/app/bills');
    await onlyOne('the bill calendar', page.getByLabel('Bills by day'));
    await open(page, app, '/app/move');
    await button(page, 'Choose date').click();
    await onlyOne('a date field', page.getByRole('grid'));
    await page.close();
  },

  // A bill set for later has still to go out, and a part paid is off it.
  async 'a-bill-in-parts-adds-up'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/bills');
    await button(page, 'Pay Dunmarrow Water').click();
    const dialog = page.getByRole('dialog');
    await press(dialog.getByRole('radio', { name: /Another amount/ }));
    await dialog.getByLabel('Amount', { exact: true }).fill('20');
    const day = dialog.getByRole('combobox', { name: 'On' });
    await day.fill('12/19/2026');
    await day.press('Tab');
    await press(dialog.getByLabel('Pay it by itself from now on'));
    await button(dialog, 'Pay $20.00').click();
    await page.getByText('$20.00 goes to Dunmarrow Water on Dec 19.').waitFor();
    expect(
      'what is still to go out is the same three bills and amount',
      (await page.getByText('$1,530.75').count()) === 1 &&
        (await page
          .getByText('3 bills still to go out before the new year.')
          .count()) === 1
    );
    expect(
      'autopay went on with the payment',
      await page.getByText('5 of 6').isVisible()
    );
    await button(page, 'Change Dunmarrow Water').click();
    expect(
      'and has only the rest to pay',
      await dialog.getByText('$21.75, due Sunday, December 20.').isVisible()
    );
    await page.close();
  },

  async 'an-account-filters-and-saves'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/accounts/checking');
    await page.getByLabel('Category').selectOption('Income');
    const rows = payments(page).getByRole('row');
    await settles(async () => (await rows.count()) === 7);
    expect(
      'only paydays are left',
      (await rows.count()) === 7 &&
        (await rows.filter({ hasText: 'Payroll' }).count()) === 6
    );
    await page.getByLabel('Category').selectOption('');
    await page.getByRole('button', { name: /next/i }).click();
    await page.getByLabel('Category').selectOption('Bills');
    await page.getByLabel('Category').selectOption('');
    expect(
      'a filter starts from the newest again',
      await settles(async () =>
        /Quillhaven Mutual/.test(await rows.nth(1).innerText())
      )
    );
    await page.getByLabel('Search payments', { exact: true }).fill('1,450');
    expect(
      'the search finds an amount as it is written',
      await settles(async () => (await rows.count()) === 4)
    );
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Save as CSV').click(),
    ]);
    expect(
      'the file is named after the account',
      file.suggestedFilename() === 'thistlebrook-checking.csv'
    );
    const saved = await new Promise((done, fail) => {
      let text = '';
      file.createReadStream().then(stream => {
        stream.on('data', part => (text += part));
        stream.on('end', () => done(text));
        stream.on('error', fail);
      }, fail);
    });
    expect(
      'and holds the rows the search left',
      saved.trim().split('\n').length === 4 && /Brannock/.test(saved),
      saved
    );
    await page
      .getByRole('link', { name: 'Savings', exact: true })
      .first()
      .click();
    await page
      .getByRole('heading', { name: 'Savings ••0004', level: 1 })
      .waitFor();
    expect(
      'another account starts with no filter',
      (await page.getByLabel('Category').inputValue()) === ''
    );
    await open(page, app, '/app/accounts/nonsense');
    expect(
      'an account there is none of says so',
      (await page.getByText('Page not found').count()) > 0
    );
    await page.close();
  },

  async 'a-freeze-lasts-and-reset-undoes-it'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    await press(page.getByRole('checkbox', { name: 'Freeze this card' }));
    await page.getByText('This card is frozen').waitFor();
    await page.reload();
    await page.getByText('This card is frozen').waitFor();
    expect(
      'the frozen card says so to a screen reader',
      (await page.getByRole('img', { name: /frozen/ }).count()) > 0
    );
    await button(page, 'Reset the data').click();
    await page.getByText('This card is frozen').waitFor({ state: 'detached' });
    expect('Reset the data unfreezes it', true);
    await page.close();
  },

  async 'a-budget-is-added-changed-and-removed'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/budgets');
    const list = page.locator('#by-category');
    const holdsFocus = () =>
      settles(() =>
        page.evaluate(() => document.activeElement?.id === 'by-category')
      );
    await button(page, 'Add a budget').click();
    const dialog = page.getByRole('dialog');
    const limit = dialog.getByLabel('Limit a month');
    await limit.fill('99.50');
    await button(dialog, 'Save').click();
    await dialog.getByText('Give a limit in whole dollars').waitFor();
    expect(
      'the limit it refuses takes the focus',
      await page.evaluate(() => document.activeElement?.id === 'budget-limit')
    );
    await limit.fill('120');
    await button(dialog, 'Save').click();
    await page.getByText('Shopping has $120 a month.').waitFor();
    expect(
      'it says how the budget stands',
      await list.getByText('$24 left of $120').isVisible()
    );
    expect(
      'with nothing left to add, the button goes and the list has the focus',
      (await button(page, 'Add a budget').count()) === 0 && (await holdsFocus())
    );
    await button(page, 'Change the Shopping budget').click();
    await button(dialog, 'Remove').click();
    await page.getByText('Shopping has no budget now.').waitFor();
    expect('the list has the focus again', await holdsFocus());
    await button(page, 'Change the Fun budget').click();
    await limit.fill('200');
    await button(dialog, 'Save').click();
    await list.getByText('$36 left of $200').waitFor();
    await open(page, app, '/app');
    expect(
      'the home page has the new limit',
      await page.getByText('$164 of $200', { exact: true }).isVisible()
    );
    await page.setViewportSize({ width: 320, height: 640 });
    const near = page.getByText('$238 of $250, nearly gone', { exact: true });
    expect(
      'a long amount stays on one line on a phone',
      await near.evaluate(
        span =>
          span.offsetHeight <
          1.5 * parseFloat(getComputedStyle(span).lineHeight)
      )
    );
    await page.close();
  },

  async 'budgets-follow-bills-and-alerts'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/bills');
    await button(page, 'Pay Dunmarrow Water').click();
    await button(page.getByRole('dialog'), 'Pay $41.75').click();
    await page.getByText('Paid $41.75 to Dunmarrow Water.').waitFor();
    await open(page, app, '/app/budgets');
    const list = page.locator('#by-category');
    expect(
      'a bill paid today counts',
      await list.getByText('$40.25 left of $400').isVisible()
    );
    expect(
      'one budget is nearly gone',
      (await list.getByText('Nearly gone').count()) === 1
    );
    await open(page, app, '/app/alerts');
    await button(page, 'Change Budget nearly gone').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('How much of it').selectOption('80');
    await button(dialog, 'Save').click();
    await page.getByText('Budget nearly gone: At 80% of its limit.').waitFor();
    await open(page, app, '/app/budgets');
    expect(
      'an earlier alert marks another',
      (await list.getByText('Nearly gone').count()) === 2
    );
    await button(page, 'Change the Bills budget').click();
    await dialog.getByLabel('Limit a month').fill('359');
    await button(dialog, 'Save').click();
    await list.getByText('$0.75 over $359').waitFor();
    await page.close();
  },

  async 'alerts-are-kept-and-read'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app');
    await page.getByRole('button', { name: 'Notifications, 2 new' }).click();
    await page.getByRole('link', { name: 'All alerts' }).click();
    await page.getByRole('heading', { name: 'Alerts', level: 1 }).waitFor();
    expect(
      'the bell closes on the page it opened',
      await settles(
        async () =>
          !(await page.getByRole('link', { name: 'All alerts' }).count())
      )
    );
    const onPage = () =>
      settles(() =>
        page.evaluate(() => document.activeElement?.tagName === 'MAIN')
      );
    expect('and the page has the focus', await onPage());
    const byText = page.getByLabel('Low balance by text', { exact: true });
    await press(byText);
    await page.waitForTimeout(500);
    expect(
      'a new sign-in always reaches the app',
      await page
        .getByLabel('New device in the app', { exact: true })
        .isDisabled()
    );
    await button(page, 'Mark all read').first().click();
    await page.getByText('Every alert is read.').waitFor();
    expect(
      'the list takes the focus',
      await settles(() =>
        page.evaluate(() => document.activeElement?.id === 'lately')
      )
    );
    await page.reload();
    await page.getByText('Nothing new').waitFor();
    expect(
      'the switch and what was read are kept',
      (await byText.isChecked()) &&
        (await page.getByText('Nothing new').isVisible()) &&
        (await page
          .getByRole('button', { name: 'Notifications', exact: true })
          .count()) === 1
    );
    await button(page, 'Change Low balance').click();
    await button(page.getByRole('dialog'), 'Save').click();
    await page.getByText('Low balance: Checking goes under $500.').waitFor();
    await button(page, 'Reset the data').click();
    await page.getByText('2 new').first().waitFor();
    expect(
      'a reset puts the switch back, and takes back what the page said',
      !(await byText.isChecked()) &&
        (await page
          .getByText('Low balance: Checking goes under $500.')
          .count()) === 0
    );
    await page.getByRole('button', { name: 'Notifications, 2 new' }).click();
    const all = page.getByRole('link', { name: 'All alerts' });
    await all.click();
    expect(
      'the bell closes on its own page too',
      await settles(async () => !(await all.count()))
    );
    expect('and hands it the focus', await onPage());
    await page.close();
  },

  // What a page says it did is on the page by the time it says so.
  async 'words-wait-for-the-page'({ browser, app, expect }) {
    const { page, password } = await signedIn(browser, app);
    const dialog = page.getByRole('dialog');
    const confirm = async words => {
      await button(page, "Check it's me").click();
      const typed = dialog.getByLabel('Your password');
      await typed.or(page.getByText(words)).first().waitFor();
      if (!(await typed.isVisible())) return;
      // Whether the form it came from shows again on the way out.
      await page.evaluate(() => {
        window.cameBack = false;
        new MutationObserver(() => {
          const shown = document.querySelector('[role=dialog]')?.textContent;
          if (shown?.includes('Their account number')) window.cameBack = true;
        }).observe(document.body, { childList: true, subtree: true });
      });
      await typed.fill(password);
      await button(page, 'Confirm with your password').click();
    };

    await open(page, app, '/app/budgets');
    let isTrue = await wordsAreTrue(page, 'Fun has no budget now.', {
      where: '#by-category',
      text: 'Fun',
      gone: true,
    });
    await button(page, 'Change the Fun budget').click();
    await button(dialog, 'Remove').click();
    expect('a budget is gone once the page says so', await isTrue());

    await open(page, app, '/app/alerts');
    isTrue = await wordsAreTrue(page, 'Every alert is read.', {
      where: '#lately',
      text: 'Nothing new',
    });
    await button(page, 'Mark all read').click();
    expect('alerts are read once the page says so', await isTrue());

    await open(page, app, '/app/move');
    isTrue = await wordsAreTrue(page, 'Rosa Castellanos is on your list.', {
      where: '[role=radiogroup]:has([name=payee])',
      text: 'Rosa Castellanos',
    });
    await button(page, 'Someone new').click();
    await dialog.getByLabel('Their name').fill('Rosa Castellanos');
    await dialog
      .getByLabel('Their account number')
      .pressSequentially('00000014');
    await confirm('Rosa Castellanos is on your list.');
    expect('someone new is listed once the page says so', await isTrue());
    expect(
      'and the form to add them is gone for good after the check',
      (await page.evaluate(() => window.cameBack)) === false
    );

    await open(page, app, '/app/bills');
    isTrue = await wordsAreTrue(page, 'Bellows Cinema is on your list.', {
      where: 'main [role=list]',
      text: 'Bellows Cinema',
    });
    await button(page, 'Add a biller').click();
    await dialog.getByLabel('Company').fill('Bellows Cinema');
    await dialog
      .getByLabel('Your account number with them')
      .pressSequentially('00000022');
    await dialog.getByLabel('This bill').fill('20.00');
    await confirm('Bellows Cinema is on your list.');
    expect('a biller is listed once the page says so', await isTrue());

    await open(page, app, '/app/cards/autopay');
    isTrue = await wordsAreTrue(page, 'Card added.', {
      where: 'main form',
      text: 'Debit card',
    });
    await button(page, 'Add a demo debit card').click();
    await dialog.getByLabel('Card number').fill('0000000000000000');
    await dialog.getByLabel(/Expir/).fill('1230');
    await dialog.getByLabel(/code/i).fill('000');
    await button(page, 'Add card').click();
    expect('a card is there to pay from once the page says so', await isTrue());
    await page.close();
  },

  // Someone just added is picked once they're listed, and never in place of
  // who was picked, or was being looked over, while the list loaded.
  async 'a-new-payee-takes-no-ones-place'({ browser, app, expect }) {
    const { page, password } = await signedIn(browser, app);
    await open(page, app, '/app/move');
    // A server that takes its time.
    await page.evaluate(() => {
      const { fetch } = window;
      window.fetch = async (...args) => {
        const answer = await fetch(...args);
        const { method } =
          args[0] instanceof Request ? args[0] : (args[1] ?? {});
        if (!method || method === 'GET')
          await new Promise(done => setTimeout(done, 2000));
        return answer;
      };
    });
    const dialog = page.getByRole('dialog');
    const payees = page.locator('[name=payee]');
    const add = async (name, number) => {
      await button(page, 'Someone new').click();
      await dialog.getByLabel('Their name').fill(name);
      await dialog.getByLabel('Their account number').pressSequentially(number);
      await button(page, "Check it's me").click();
    };
    const listed = name => page.getByText(`${name} is on your list.`).waitFor();

    await add('Rosa Castellanos', '00000014');
    await dialog.getByLabel('Your password').fill(password);
    await button(page, 'Confirm with your password').click();
    await dialog.waitFor({ state: 'detached' });
    await payees.nth(1).press('Space');
    const early = await page.getByText('Rosa Castellanos').count();
    await listed('Rosa Castellanos');
    expect('someone can be picked before the list loads', early === 0, early);
    expect('who was picked meanwhile stays', await payees.nth(1).isChecked());

    await page.getByLabel('Amount', { exact: true }).fill('12.00');
    await add('Bea Castellanos', '00000022');
    await dialog.waitFor({ state: 'detached' });
    await button(page, 'Review').click();
    const before = await dialog.textContent();
    await listed('Bea Castellanos');
    const after = await dialog.textContent();
    expect('and so does who is being looked over', before === after, [
      before,
      after,
    ]);
    await page.close();
  },

  // A figure changed on one page is the same figure on the others.
  async 'the-pages-agree'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/rewards');
    await button(page, 'Redeem 4,860 points for $48.60').click();
    await page.getByText('4,860 points redeemed').waitFor();
    await open(page, app, '/app/statements');
    expect(
      'a statement credit comes off the statement',
      await button(page, 'Pay $1,237.80 now').isVisible()
    );
    await open(page, app, '/app/cards/autopay');
    await press(page.getByRole('radio', { name: /Minimum due/ }));
    await page.getByLabel('Pay on').selectOption('early');
    await button(page, 'Save autopay').click();
    await page.getByText('Autopay saved.').waitFor();
    await open(page, app, '/app');
    expect(
      "what's coming up is what autopay was told",
      await page.getByText('Everyday card, minimum due').isVisible()
    );
    await open(page, app, '/app/statements');
    await button(page, 'Pay $1,237.80 now').click();
    await page.getByText('Paid in full').waitFor();
    await open(page, app, '/app');
    expect(
      'the payment came out of checking',
      (await page.getByText('$2,244.36').count()) > 0
    );
    await page.close();
  },

  async 'a-reset-reaches-the-autopay-form'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards/autopay');
    const amount = page.getByRole('radio', { name: /A set amount/ });
    await press(amount);
    await button(page, 'Save autopay').click();
    await page.getByText('Autopay saved.').waitFor();
    await button(page, 'Reset the data').click();
    await page
      .getByLabel('Set amount, in dollars')
      .waitFor({ state: 'detached' });
    expect('the form shows the seed again', !(await amount.isChecked()));
    await page.close();
  },

  // A switch keeps the focus while it saves, so Space turns it back.
  async 'a-switch-keeps-the-focus'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    const online = page.getByRole('checkbox', { name: 'Online purchases' });
    await press(online);
    expect(
      'Space turns it off',
      await settles(async () => !(await online.isChecked()))
    );
    expect(
      'the focus stays on it',
      await online.evaluate(input => input === document.activeElement)
    );
    await page.close();
  },

  // A flip made while another saves counts, on the same switch or the next.
  async 'quick-flips-all-count'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    const kept = () =>
      page.evaluate(async () => {
        const { card } = await (await fetch('/api/bank/card')).json();
        return { ...card.controls, frozen: card.frozen };
      });
    await press(page.getByRole('checkbox', { name: 'Online purchases' }));
    await press(page.getByRole('checkbox', { name: 'Contactless' }));
    expect(
      'two switches flipped at once are both saved',
      await settles(async () => {
        const { online, contactless } = await kept();
        return !online && !contactless;
      }),
      await kept()
    );
    const freeze = page.getByRole('checkbox', { name: 'Freeze this card' });
    await press(freeze);
    await press(freeze);
    await page.waitForTimeout(1500);
    expect(
      'a freeze taken straight back leaves the card working',
      !(await freeze.isChecked()) && !(await kept()).frozen,
      await kept()
    );
    await page.close();
  },

  async 'cash-comes-back-at-its-own-limit'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    const limit = () =>
      page.evaluate(
        async () =>
          (await (await fetch('/api/bank/card')).json()).card.limits.cashDay
      );
    const cash = page.getByRole('checkbox', { name: 'Cash at ATMs' });
    await press(cash);
    await settles(async () => (await limit()) > 0);
    await button(page, 'Edit limits').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Cash a day, at ATMs').fill('40');
    await button(page, 'Save limits').click();
    await page.getByText('Spending limits saved.').waitFor();
    expect('the limit is set', (await limit()) === 40, await limit());
    await press(cash);
    expect('off is none', await settles(async () => (await limit()) === 0));
    await page.waitForTimeout(500);
    await press(cash);
    expect(
      'on again is the same limit',
      await settles(async () => (await limit()) === 40),
      await limit()
    );
    await page.close();
  },

  async 'autopay-keeps-what-is-picked'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    // An approved application moves the credit limit.
    const limit = await page.evaluate(async () => {
      const post = (path, body) =>
        fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
      await post('/api/bank/applications', { name: 'Tessa', income: 30000 });
      await post('/api/bank/applications/card', {
        design: 'night',
        holder: 'Tessa',
      });
      return (await (await fetch('/api/bank/card')).json()).card.limit;
    });
    await open(page, app, '/app/cards/autopay');
    const set = page.getByRole('radio', { name: /A set amount/ });
    await press(set);
    const most = await page
      .getByLabel('Set amount, in dollars')
      .getAttribute('max');
    expect(
      'a set amount goes up to the credit limit',
      limit !== 7000 && most === String(limit),
      { limit, most }
    );
    const when = page.getByLabel('Pay on');
    await button(page, 'Save autopay').click();
    await when.selectOption('early');
    await page.waitForTimeout(1500);
    expect(
      'an edit made during a save stays in the form',
      (await when.inputValue()) === 'early' && (await set.isChecked())
    );
    expect(
      'and is not called saved',
      !(await page.getByText('Autopay saved.').count())
    );
    await page.close();
  },

  async 'a-reset-takes-the-debit-card-away'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards/autopay');
    await button(page, 'Add a demo debit card').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Card number').fill('0000000000000000');
    await dialog.getByLabel(/Expir/).fill('1230');
    await dialog.getByLabel(/code/i).fill('000');
    await button(page, 'Add card').click();
    await page.getByText('Card added.').waitFor();
    await dialog.waitFor({ state: 'detached' });
    const from = page.getByLabel('Pay from');
    await from.selectOption('checking');
    await button(page, 'Save autopay').click();
    await page.getByText('Autopay saved.').waitFor();
    await from.selectOption('debit');
    await button(page, 'Reset the data').click();
    await from.locator('option[value=debit]').waitFor({ state: 'detached' });
    await button(page, 'Save autopay').click();
    await page.getByText('Autopay saved.').waitFor({ timeout: 5000 });
    expect(
      'autopay pays from checking again',
      (await from.inputValue()) === 'checking'
    );
    await page.close();
  },

  async 'a-page-opens-at-its-top'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app');
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.getByRole('link', { name: 'Statements' }).first().click();
    await page.getByRole('heading', { name: 'Statements', level: 1 }).waitFor();
    await page.waitForFunction(() => window.scrollY === 0);
    expect('the next page starts at its top', true);
    await page.close();
  },

  async 'limits-are-saved-and-checked'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    await button(page, 'Edit limits').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('A month, in dollars').fill('500');
    await dialog.getByLabel('Each purchase').fill('900');
    await button(page, 'Save limits').click();
    await dialog.getByRole('alert').waitFor();
    expect('a purchase over the month is refused', await dialog.isVisible());
    await dialog.getByLabel('Each purchase').fill('400');
    await dialog.getByText('Getting around', { exact: true }).click();
    await button(page, 'Save limits').click();
    await page.getByText('Spending limits saved.').waitFor();
    expect(
      'the page shows the new limit',
      (await page.getByText('of $500').count()) > 0
    );
    const blocked = page.getByText('Blocked', { exact: true }).locator('..');
    expect(
      'a blocked category goes by its name',
      (await blocked.getByText('Getting around', { exact: true }).count()) ===
        1,
      await blocked.textContent()
    );
    await page.close();
  },

  // One rule, in each place the choice is made, and in what the mock keeps.
  async 'the-virtual-card-goes-with-the-main-one'({ browser, app, expect }) {
    const { page, password } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    const dialog = page.getByRole('dialog');
    const press = name =>
      page.getByRole('button', { name, exact: true }).click();
    const freeze = on =>
      page.evaluate(
        frozen =>
          fetch('/api/bank/card/freeze', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ frozen }),
          }),
        on
      );
    const shown = () =>
      page.evaluate(
        async () =>
          (
            await (
              await fetch('/api/bank/card/number', { method: 'POST' })
            ).json()
          ).number
      );
    const works = page.getByText('The virtual card works in the meantime.');
    await page.getByText('Freeze it and the virtual card until').waitFor();
    await press('Edit limits');
    await dialog
      .getByText(/^These limits count the card and the virtual card together\./)
      .waitFor();
    await press('Cancel');
    await press('Show the virtual card');
    await dialog.getByLabel('Your password').fill(password);
    await press('Confirm with your password');
    await dialog.getByText('Security code').waitFor();
    await press('Hide now');
    await dialog.waitFor({ state: 'detached' });
    const number = await shown();
    await freeze(true);
    await open(page, app, '/app/cards');
    await page.getByText(/declined, and so is the virtual card/).waitFor();
    const replace = async reason => {
      await press('Replace');
      await dialog.getByText(reason).click();
      const said = await dialog
        .getByText('The virtual card has its own number, and goes on working.')
        .count();
      await press('Replace card');
      await dialog.waitFor({ state: 'detached' });
      return said;
    };
    await replace("It's damaged");
    await page.getByText('A new card is on its way').first().waitFor();
    expect(
      'frozen, the virtual one is not said to work',
      (await works.count()) === 0
    );
    expect(
      'a lost one says what happens to it',
      (await replace("It's lost")) === 1
    );
    await works.waitFor();
    const kept = await shown();
    expect(
      'and the virtual one has the number it had',
      kept.startsWith('0000 0000 0000 ') && kept === number,
      kept
    );
    await page.evaluate(() =>
      fetch('/api/bank/card/controls', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: 'online', on: false }),
      })
    );
    await open(page, app, '/app/cards');
    await page.getByText('Ending 0005, in').waitFor();
    expect(
      'nor is it said to work with online shops off',
      (await works.count()) === 0
    );
    await page.close();
  },

  // The number shows after a fresh check, and is gone once it's hidden.
  async 'the-number-needs-a-fresh-check'({ browser, app, expect }) {
    const { page, password } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    await button(page, 'Show the virtual card').click();
    const dialog = page.getByRole('dialog');
    const typed = dialog.getByLabel('Your password');
    const number = dialog.getByText('0000 0000 0000 0002');
    await typed.or(number.first()).first().waitFor();
    if (await typed.isVisible()) {
      expect('no number before the check', (await number.count()) === 0);
      await typed.fill(password);
      await button(page, 'Confirm with your password').click();
    }
    await number.first().waitFor();
    const names = await dialog
      .getByRole('button', { name: /^Copy/ })
      .evaluateAll(all => all.map(one => one.getAttribute('aria-label')));
    expect(
      'the number shows after it, each part with its own copy button',
      names.join() ===
        'Copy the card number,Copy the expiry date,Copy the security code',
      names
    );
    await button(page, 'Hide now').click();
    await dialog.waitFor({ state: 'detached' });
    expect(
      'hiding it takes the number off the page',
      !(await page.content()).includes('0000 0000 0000 0002')
    );
    await page.close();
  },

  async 'autopay-takes-only-test-cards'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards/autopay');
    await button(page, 'Add a demo debit card').click();
    const dialog = page.getByRole('dialog');
    const number = dialog.getByLabel('Card number');
    await number.pressSequentially('4111');
    expect(
      'a real number never gets past its first digit',
      (await number.inputValue()) === ''
    );
    await number.fill('0000000000000000');
    await dialog.getByLabel(/Expir/).fill('1230');
    await dialog.getByLabel(/code/i).fill('000');
    await button(page, 'Add card').click();
    await page.getByText('Card added.').waitFor();
    expect(
      'autopay pays from it',
      await settles(
        async () => (await page.getByLabel('Pay from').inputValue()) === 'debit'
      )
    );
    await page.close();
  },

  async 'the-search-lands-on-a-payment'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await page.setViewportSize({ width: 1280, height: 400 });
    await open(page, app, '/app/statements');
    const pick = async () => {
      await page.keyboard.press('Control+k');
      await page.keyboard.type('Tinplate');
      await page.getByRole('option', { name: 'Tinplate Coffee' }).waitFor();
      await page.keyboard.press('Enter');
      await page.waitForURL(url => url.hash);
    };
    const rowOnShow = () =>
      page.evaluate(() => {
        const row = document.getElementById(window.location.hash.slice(1));
        const top = row?.getBoundingClientRect().top;
        return top >= 0 && top < window.innerHeight;
      });
    const onShow = () => settles(rowOnShow);
    await pick();
    expect('a payment is on show, from another page', await onShow());
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(
      'the page goes back up, past the payment',
      (await page.evaluate(() => window.scrollY === 0)) && !(await rowOnShow())
    );
    await pick();
    expect('and again, picked a second time', await onShow());
    await page.close();
  },

  // Safari gives a button no focus when it's clicked, so where the focus goes
  // once the button has gone is tried in each engine.
  async 'a-click-hands-the-focus-on'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const { page } = await signedIn(browser, app);
        await open(page, app, '/app/budgets');
        await button(page, 'Add a budget').click();
        const dialog = page.getByRole('dialog');
        await dialog.getByLabel('Limit a month').fill('120');
        await button(dialog, 'Save').click();
        await page.getByText('Shopping has $120 a month.').waitFor();
        expect(
          `the last budget added, on the list in ${type}`,
          await settles(() =>
            page.evaluate(() => document.activeElement?.id === 'by-category')
          )
        );
        const change = button(page, 'Change the Fun budget');
        await change.click();
        await dialog.getByLabel('Limit a month').fill('200');
        await button(dialog, 'Save').click();
        await dialog.waitFor({ state: 'detached' });
        expect(
          `a budget changed, back to its button in ${type}`,
          await settles(() =>
            change.evaluate(node => node === document.activeElement)
          )
        );
      } finally {
        await browser.close();
      }
    }
  },

  // Each browser restores a page's place in its own way, so each is tried.
  async 'back-to-a-section'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await browser.newPage({
          viewport: { width: 1000, height: 400 },
          reducedMotion: 'reduce',
        });
        /** Checks the window comes to `y` and is still there a moment later. */
        const isAt = async (step, y) => {
          const at = () => page.evaluate(() => window.scrollY);
          const near = async () => Math.abs((await at()) - y) <= 2;
          for (let i = 0; i < 100 && !(await near()); i++)
            await page.waitForTimeout(50);
          await page.waitForTimeout(300);
          expect(`${step} in ${type}`, await near(), { at: await at(), y });
        };
        const leaveAt = async (step, y) => {
          await page.evaluate(top => window.scrollTo(0, top), y);
          await isAt(step, y);
        };
        // Pressed where it is, since a mouse would scroll to it first.
        const press = async (selector, address) => {
          const found = page.locator(selector).first();
          await found.waitFor({ state: 'attached' });
          await found.evaluate(node => node.click());
          await page.waitForURL(url => url.href.endsWith(address));
          // Some browsers go to the section a moment after the address changes.
          await page.waitForTimeout(300);
        };
        await page.goto(new URL('/', app).href);
        await press('a[href$="/#controls"]', '/#controls');
        await page.waitForFunction(() => window.scrollY > 0);
        await page.waitForTimeout(300);
        const section = await page.evaluate(() => window.scrollY);
        expect(`the link goes to its section in ${type}`, section > 0, section);
        await leaveAt('the page is read on from there', section + 120);
        await press('a[href$="/card"]', '/card');
        await isAt('another page opens at its top', 0);
        await page.goBack();
        await isAt('Back returns to where the page was left', section + 120);
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`thistlebrook: ${name}`);
      const expect = (step, ok, detail) => {
        if (!ok)
          log?.(
            `  failed: ${step}${detail ? ` (${JSON.stringify(detail)})` : ''}`
          );
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      };
      try {
        await SCENARIOS[name]({ playwright, browser, app, expect });
      } catch (error) {
        log?.(`  failed: runs (${String(error).split('\n')[0]})`);
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
