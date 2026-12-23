/**
 * Vanecrest in a real browser, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test vanecrest`): every page
 * fits its window, a market's chance, prices, chart, book and trades agree
 * with each other and with the portfolio, the portfolio adds up, orders fill,
 * wait, cancel and are refused as they should be, and the filters, the clock,
 * the claim and the reset work. Each scenario starts in a browser context of
 * its own.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, window */

const WIDTHS = [320, 390, 768, 1024, 1280];
const PUBLIC = [
  '/',
  '/?view=list',
  '/markets/port-wrenna-snow',
  '/markets/fenwhistle-cup',
  '/markets/brindlemoor-harbor-tree',
  '/activity',
  '/leaderboard',
  '/how-it-works',
];
const SNOW = '/markets/port-wrenna-snow';
const CUP = '/markets/fenwhistle-cup';

async function signIn(page, app) {
  await page.goto(`${app}/how-it-works`);
  // The mock answers this page once the page is drawn, whoever it served before.
  await page.locator('h1').first().waitFor();
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  await page.evaluate(async () => {
    const { accounts } = await (await fetch('/api/demo/accounts')).json();
    await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: accounts[0].email }),
    });
  });
}

/** A page signed in as the demo's first account. */
async function signedIn(browser, app, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(15_000);
  await signIn(page, app);
  return page;
}

async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor();
}

/** Stops the clock, so nothing moves between two readings. */
const pause = page => page.getByRole('button', { name: /^Live/ }).click();

/** Waits until `read` answers true, and says whether it did. */
async function settles(read) {
  for (let tries = 0; tries < 80; tries++) {
    if (await read()) return true;
    await new Promise(done => setTimeout(done, 100));
  }
  return false;
}

/** Whether the page tells a screen reader so. The words clear a second later. */
const isSaid = (page, words) =>
  page
    .getByRole('status')
    .getByText(words)
    .waitFor({ state: 'attached', timeout: 5000 })
    .then(
      () => true,
      () => false
    );

/** What the mock keeps, read back through its API. */
const account = page =>
  page.evaluate(
    async () => (await (await fetch('/api/markets/account')).json()).account
  );

const post = (page, path, data) =>
  page.evaluate(
    async ([to, sent]) => {
      const answer = await fetch(to, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(sent),
      });
      return answer.status;
    },
    [path, data]
  );

/** The cash an account's own list of trades comes to, in cents. */
const cashOf = ({ entries, orders }) =>
  entries.reduce(
    (sum, { kind, cents }) => sum + (kind === 'buy' ? -cents : cents),
    100_000
  ) - orders.reduce((sum, { cents }) => sum + cents, 0);

const number = text => Number(text.replace(/[^\d.−-]/g, '').replace('−', '-'));
const cents = text => Math.round(number(text) * 100);
const inMoney = value => `$${(value / 100).toFixed(2)}`;

/** The figures of a chart's hidden table, its last row. */
const lastRow = async (page, name) => {
  const table = page.getByRole('table', { name });
  await table.locator('tr').nth(1).waitFor({ state: 'attached' });
  return table.evaluate(({ rows }) =>
    [...rows[rows.length - 1].cells].map(({ textContent }) => textContent)
  );
};

const amount = page => page.getByRole('textbox', { name: /^(Amount|Shares)/ });
const ticket = page => page.locator('.ticket-rail');
const confirm = page => page.getByRole('dialog');

/** Places what the ticket is set to, through its confirmation. */
async function place(page, submit) {
  await ticket(page).getByRole('button', { name: submit }).click();
  await confirm(page)
    .getByRole('button', { name: /^Confirm and/ })
    .click();
  await confirm(page).waitFor({ state: 'detached' });
}

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of WIDTHS) {
      const page = await signedIn(browser, app, width);
      for (const path of [...PUBLIC, '/portfolio', '/account/security']) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(`${path} fits ${width}px`, scroll <= client, [scroll, client]);
        const cut = await page.evaluate(() =>
          [...document.querySelectorAll('main .button, main .tag')]
            .filter(box => box.scrollWidth > box.clientWidth + 1)
            .map(box => box.textContent)
        );
        expect(`${path} cuts no words at ${width}px`, !cut.length, cut);
        const h1 = await page.locator('h1').count();
        expect(`${path} has one h1 at ${width}px`, h1 === 1, h1);
      }
      await page.close();
      // The navbar has more in it for a visitor.
      const visitor = await browser.newPage({
        viewport: { width, height: 900 },
      });
      await open(visitor, app, '/');
      const over = await visitor.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      expect(`a visitor's front page fits ${width}px`, over <= 0, over);
      await visitor.close();
    }
  },

  async 'a-market-agrees-with-itself'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, SNOW);
    await pause(page);
    const [, chart] = await lastRow(page, /The chance of Yes over time/);
    const chance = number(chart);
    const said = await page
      .getByText('Chance of Yes', { exact: true })
      .locator('xpath=..')
      .innerText();
    expect('the chart ends on the chance', said.includes(`${chance}%`), said);
    const costs = [`Yes at ${chance}¢`, `No at ${101 - chance}¢`];
    for (const name of costs) {
      expect(
        `the ticket sells ${name}`,
        (await ticket(page).getByRole('button', { name }).count()) === 1
      );
    }
    const book = page.locator('.box', {
      has: page.getByRole('heading', { name: 'Order book' }),
    });
    const prices = () =>
      book
        .getByRole('button', { name: /¢/ })
        .allInnerTexts()
        .then(all => all.map(number));
    const yes = await prices();
    expect(
      'the book asks the price of a Yes and bids a cent less',
      yes.includes(chance) &&
        yes.includes(chance - 1) &&
        yes.every((price, k) => !k || price < yes[k - 1]),
      yes
    );
    const last = number(await book.getByText(/^Last/).innerText());
    expect(
      'its last price is the bid or the ask',
      last === chance || last === chance - 1,
      last
    );
    await book.getByRole('radio', { name: 'No' }).click();
    const no = await prices();
    expect(
      'the No book is the Yes book turned over',
      yes
        .map(price => 100 - price)
        .reverse()
        .every((price, k) => price === no[k]),
      no
    );
    // The page is left through a link, so the clock stays where it is.
    await page
      .getByRole('link', { name: /^Portfolio/ })
      .first()
      .click();
    const row = page
      .getByRole('table', { name: 'Positions' })
      .getByRole('row', { name: /Port Wrenna see snow/ });
    const cells = await row.evaluate(({ cells: all }) =>
      [...all].map(cell => cell.innerText)
    );
    expect(
      'the portfolio has the same price',
      number(cells[3]) === chance,
      cells
    );
    await page
      .getByRole('link', { name: 'Markets', exact: true })
      .first()
      .click();
    const card = page
      .getByRole('article')
      .filter({ hasText: 'Port Wrenna see snow' });
    await card.waitFor();
    expect(
      "and so do the market's card and its ring",
      (await card.getByRole('link', { name: costs[0] }).count()) === 1 &&
        (await card.getByRole('link', { name: costs[1] }).count()) === 1 &&
        (await card.innerText()).includes(`${chance}%`),
      [
        await card.innerText(),
        await card
          .getByRole('link')
          .evaluateAll(links =>
            links.map(link => link.getAttribute('aria-label'))
          ),
      ]
    );
  },

  async 'the-answers-come-to-a-hundred'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, CUP);
    await pause(page);
    const row = (await lastRow(page, /The chance of each answer/))
      .slice(1)
      .map(number);
    expect(
      'four chances make 100',
      row.length === 4 && row.reduce((sum, value) => sum + value) === 100,
      row
    );
    const answers = page.locator('.box', {
      has: page.getByRole('heading', { name: 'Answers' }),
    });
    const listed = (await answers.getByText(/^\d+%$/).allInnerTexts()).map(
      number
    );
    expect('and the list has the same', `${listed}` === `${row}`, listed);
    const names = await answers
      .getByRole('button')
      .evaluateAll(buttons =>
        buttons.map(button => button.getAttribute('aria-label'))
      );
    expect(
      'each answer has its own two prices',
      row.every(
        (chance, k) =>
          names[2 * k].startsWith(`Yes at ${chance}¢`) &&
          names[2 * k + 1].startsWith(`No at ${101 - chance}¢`)
      ),
      names
    );
    // Picking an answer's side turns the ticket and the book to it, to buy
    // even when it was set to sell.
    await ticket(page).getByRole('radio', { name: 'Sell' }).click();
    await answers.getByRole('button').nth(3).click();
    expect(
      'the ticket follows the answer picked',
      (await ticket(page).getByText('Saltreach Mariners').count()) > 0 &&
        (await page
          .getByRole('heading', { name: 'Order book: Saltreach Mariners' })
          .count()) === 1 &&
        (await ticket(page)
          .getByRole('button', { name: /^No at/ })
          .getAttribute('aria-pressed')) === 'true' &&
        (await ticket(page)
          .getByRole('button', { name: /^Buy No/ })
          .count()) === 1
    );
  },

  async 'the-portfolio-adds-up'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/portfolio');
    await pause(page);
    const tile = label =>
      page
        .locator('.box', { has: page.getByText(label, { exact: true }) })
        .first()
        .innerText();
    const money = text => cents(text.match(/[+−]?\$[\d,.]+/)[0]);
    const total = money(await tile('Portfolio value'));
    const cashTile = await tile('Play cash');
    const cash = money(cashTile);
    const aside = cents(cashTile.match(/and \$([\d.,]+)/)[1]);
    const held = money(await tile('In positions'));
    const claim = money(
      await page.getByRole('button', { name: /^Claim/ }).innerText()
    );
    expect(
      'cash, orders, positions and winnings make the value',
      cash + aside + held + claim === total,
      { cash, aside, held, claim, total }
    );
    expect(
      'the return is what it grew by',
      money(await tile('All-time return')) === total - 100_000
    );
    const mine = await account(page);
    expect('the cash is what the trades left', cash === cashOf(mine));
    const rows = page
      .getByRole('table', { name: 'Positions' })
      .locator('tbody tr');
    let sum = 0;
    for (const cells of await rows.evaluateAll(all =>
      all.map(row => [...row.cells].map(cell => cell.innerText))
    )) {
      const value = money(cells[4]);
      expect(
        `${cells[0].split('\n')[0]} is its shares at its price`,
        value === Math.round(number(cells[1]) * number(cells[3])),
        cells
      );
      sum += value;
    }
    expect('the rows make the positions', sum === held, [sum, held]);
    const [, now] = await lastRow(page, /value of your portfolio/);
    expect('the chart ends on the value', cents(now) === total, now);
    const shares = await page
      .locator('.box', {
        has: page.getByRole('heading', { name: 'Where it sits' }),
      })
      .getByText(/^[\d.]+%$/)
      .allInnerTexts();
    const parts = shares.map(number).reduce((all, part) => all + part);
    expect('the topics make 100%', Math.abs(parts - 100) < 0.4, parts);
    const bar = await page.locator('nav.navbar').innerText();
    expect(
      'the navbar has the same figures',
      bar.includes((total / 100).toLocaleString('en-US')) &&
        bar.includes(inMoney(cash)),
      bar
    );
    // Every trade was at a price a cent over or under the day's own chance.
    await page.getByRole('tab', { name: 'History' }).click();
    expect(
      'the history has every trade',
      (await page
        .getByRole('table', { name: 'History' })
        .locator('tbody tr')
        .count()) === mine.entries.length
    );
  },

  async 'a-buy-fills'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, `${SNOW}?side=no`);
    const before = await account(page);
    await amount(page).fill('50');
    await place(page, 'Buy No for $50.00');
    await page
      .getByText(/^Bought [\d.]+ No at/)
      .first()
      .waitFor();
    const after = await account(page);
    const entry = after.entries.at(-1);
    expect(
      'the whole amount goes, and no more',
      entry.cents === 5000 && cashOf(before) - cashOf(after) === 5000,
      entry
    );
    expect(
      'at a price near the one shown',
      entry.side === 'no' &&
        entry.cents / entry.shares > 30 &&
        entry.cents / entry.shares < 50,
      entry.cents / entry.shares
    );
    expect(
      'and the navbar has the cash left',
      await settles(async () =>
        (await page.locator('nav.navbar').innerText()).includes(
          inMoney(cashOf(after))
        )
      )
    );
  },

  async 'a-sale-empties-a-position'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/portfolio');
    await page
      .getByRole('row', { name: /library levy/ })
      .getByRole('link', { name: 'Sell' })
      .click();
    await ticket(page).waitFor();
    expect(
      'the ticket opens on selling all of it',
      (await amount(page).inputValue()) === '150'
    );
    await place(page, 'Sell 150 Yes');
    await page
      .getByText(/^Sold 150 Yes at/)
      .first()
      .waitFor();
    const { entries } = await account(page);
    expect(
      'the shares go',
      entries.at(-1).kind === 'sell' && entries.at(-1).shares === 150
    );
    await page
      .getByRole('link', { name: /^Portfolio/ })
      .first()
      .click();
    await page.getByRole('table', { name: 'Positions' }).waitFor();
    expect(
      'and so does the position',
      (await page
        .getByRole('table', { name: 'Positions' })
        .getByRole('row', { name: /library levy/ })
        .count()) === 0
    );
  },

  async 'a-limit-waits-and-cancels'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, SNOW);
    const before = await account(page);
    await ticket(page).getByRole('combobox').selectOption('Limit');
    const limit = page.getByRole('textbox', { name: /^Limit price/ });
    await limit.fill('120');
    expect(
      'a limit past 99 is refused',
      (await limit.getAttribute('aria-invalid')) === 'true'
    );
    await limit.fill('20');
    await amount(page).fill('10');
    await place(page, 'Buy Yes for $10.00');
    await page
      .getByText(/^Your order for Yes waits at 20¢/)
      .first()
      .waitFor();
    const waiting = await account(page);
    expect(
      'the order waits, with its money set aside',
      waiting.orders.length === before.orders.length + 1 &&
        cashOf(before) - cashOf(waiting) === 1000
    );
    await page
      .getByRole('link', { name: /^Portfolio/ })
      .first()
      .click();
    await page.getByRole('tab', { name: /^Open orders/ }).click();
    await page
      .getByRole('button', { name: /^Cancel: Buy Yes, Will Port Wrenna see/ })
      .click();
    expect('the cancel is said', await isSaid(page, /^Order canceled: /));
    expect(
      'cancelling it gives the money back',
      await settles(async () => cashOf(await account(page)) === cashOf(before))
    );
  },

  async 'a-limit-fills-when-its-price-comes'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.clock.install();
    await signIn(page, app);
    // The market whose price comes down first.
    const ferry = '/markets/port-wrenna-night-ferry';
    await open(page, app, ferry);
    const [, chart] = await lastRow(page, /The chance of Yes over time/);
    const limit = number(chart) - 1;
    const status = await post(page, '/api/markets/orders', {
      action: 'buy',
      market: 'port-wrenna-night-ferry',
      outcome: 'yes',
      side: 'yes',
      amount: 1000,
      limit,
      tick: 0,
    });
    expect('the order is taken', status === 200, status);
    await open(page, app, ferry);
    const waiting = (await account(page)).orders.at(-1);
    // The market's own clock, run on until its price has come down.
    let mine;
    for (let steps = 0; steps < 40; steps++) {
      await page.clock.runFor(10_000);
      await page.waitForTimeout(100);
      mine = await account(page);
      if (!mine.orders.some(({ id }) => id === waiting.id)) break;
    }
    const entry = mine.entries.find(({ id }) => id === waiting.id);
    expect(
      // Shares come in hundredths, so their average rounds a hair over.
      'it fills at the limit or better',
      entry?.cents === 1000 && entry.cents / entry.shares < limit + 0.05,
      { entry, limit }
    );
  },

  async 'the-ticket-keeps-to-one-contract'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, SNOW);
    await pause(page);
    const chance = number(
      (await lastRow(page, /The chance of Yes over time/))[1]
    );
    const limit = page.getByRole('textbox', { name: /^Limit price/ });
    await ticket(page).getByRole('combobox').selectOption('Limit');
    const yes = await limit.inputValue();
    await ticket(page)
      .getByRole('button', { name: /^No at/ })
      .click();
    const no = await limit.inputValue();
    expect(
      'picking a side does not send the order',
      (await confirm(page).count()) === 0
    );
    expect(
      'a limit follows the side',
      Number(yes) === chance && Number(no) === 101 - chance,
      [yes, no]
    );
    const book = page.locator('.box', {
      has: page.getByRole('heading', { name: 'Order book' }),
    });
    await book
      .getByRole('button', { name: `Bids, Price ${chance - 1}¢` })
      .click();
    expect(
      'a bid turns the ticket to a sale of what is held',
      (await amount(page).inputValue()) === '110' &&
        (await limit.inputValue()) === String(chance - 1)
    );
    await book.getByRole('button', { name: `Asks, Price ${chance}¢` }).click();
    expect(
      'and an ask to a buy in dollars',
      (await amount(page).inputValue()) === '25' &&
        (await limit.inputValue()) === String(chance)
    );
    await amount(page).fill('540');
    await place(page, 'Buy Yes for $540.00');
    const { entries } = await account(page);
    expect(
      'an order past what the book holds at its price fills there',
      entries.at(-1).cents === 54_000 &&
        entries.at(-1).cents / entries.at(-1).shares < chance + 0.05,
      entries.at(-1)
    );
  },

  async 'a-desktop-sells-from-the-position'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, SNOW);
    await page
      .getByRole('button', { name: 'Sell', exact: true })
      .last()
      .click();
    expect(
      'the ticket beside the page takes it, with nothing over the page',
      (await amount(page).inputValue()) === '110' &&
        (await page.locator('.modal').count()) === 0
    );
    await ticket(page).getByRole('button', { name: 'Sell 110 Yes' }).click();
    await confirm(page).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    const covered = await page.evaluate(() => {
      const { left, top } = document
        .querySelector('nav.navbar')
        .getBoundingClientRect();
      return Boolean(
        document.elementFromPoint(left + 5, top + 5).closest('.modal')
      );
    });
    expect('the confirmation covers the navbar', covered);
  },

  async 'an-account-grows-older'({ browser, app, expect }) {
    const context = await browser.newContext();
    const monday = await context.newPage();
    await signIn(monday, app);
    const { joined } = await account(monday);
    await post(monday, '/api/markets/orders', {
      action: 'buy',
      market: 'port-wrenna-snow',
      outcome: 'yes',
      side: 'yes',
      amount: 500,
      tick: 0,
    });
    await monday.close();
    const thursday = await context.newPage();
    await thursday.clock.install({ time: Date.now() + 3 * 86_400_000 });
    await signIn(thursday, app);
    const after = await account(thursday);
    expect(
      'three days on, a trade was three days ago',
      after.entries.at(-1).day === 3 && after.joined === joined + 3,
      [after.entries.at(-1), after.joined]
    );
    // A tab still open since the first day writes, and then the later one.
    const watch = { market: 'port-wrenna-snow', on: true };
    const old = await context.newPage();
    await signIn(old, app);
    for (let round = 0; round < 2; round++) {
      await post(old, '/api/markets/watched', watch);
      await post(thursday, '/api/markets/watched', watch);
    }
    const both = await account(thursday);
    expect(
      'two tabs from two days leave the dates alone',
      both.entries.at(-1).day === 3 && both.joined === joined + 3,
      [both.entries.at(-1), both.joined]
    );
    const spring = await context.newPage();
    await spring.clock.install({ time: Date.now() + 90 * 86_400_000 });
    await signIn(spring, app);
    const { entries } = await account(spring);
    expect(
      'no trade goes back past the day its market opened',
      entries.at(-1).day === 38 && entries.every(({ day }) => day < 90),
      entries.map(({ day }) => day)
    );
    await context.close();
  },

  // A screen reader hears a refusal each time Enter is pressed, and an order
  // that fills, from a region that was there before it said anything.
  async 'the-ticket-says-what-happened'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, SNOW);
    await page.evaluate(() => {
      const heard = (window.heard = []);
      const there = new Set(document.querySelectorAll('[role="status"]'));
      new window.MutationObserver(changes => {
        for (const { target, addedNodes } of changes)
          if (there.has(target))
            for (const node of addedNodes) heard.push(node.textContent);
      }).observe(document.body, { childList: true, subtree: true });
    });
    const hears = (words, times) =>
      settles(
        async () =>
          (await page.evaluate(() => window.heard)).filter(line =>
            line.startsWith(words)
          ).length === times
      );
    for (const [typed, words] of [
      ['', 'Enter an amount'],
      ['9999', "That's more than your play balance"],
    ]) {
      await amount(page).fill(typed);
      for (const time of [1, 2]) {
        await amount(page).press('Enter');
        expect(`${words}: Enter ${time} says it`, await hears(words, time));
      }
    }
    await amount(page).fill('10');
    await amount(page).press('Enter');
    await confirm(page)
      .getByRole('button', { name: /^Confirm and/ })
      .click();
    expect('an order that fills is said once', await hears('Bought', 1));
    await page.close();
  },

  async 'an-order-over-the-balance-is-refused'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, SNOW);
    const before = await account(page);
    await amount(page).fill('9999');
    expect(
      'the ticket says why',
      await ticket(page)
        .getByText(/^That's more than your play balance/)
        .first()
        .isVisible()
    );
    await ticket(page).getByRole('button', { name: /^Buy/ }).last().click();
    expect(
      'and asks nobody to confirm it',
      (await confirm(page).count()) === 0
    );
    const order = {
      action: 'buy',
      market: 'port-wrenna-snow',
      outcome: 'yes',
      side: 'yes',
      tick: 0,
    };
    for (const [why, change] of [
      ['more than the cash', { amount: 999_900 }],
      ['less than nothing', { amount: -500 }],
      ['part of a cent', { amount: 0.5 }],
      ['shares it never had', { action: 'sell', side: 'no', amount: 10 }],
      ['a limit of a dollar', { amount: 500, limit: 100 }],
      ['a market that is over', { amount: 500, market: 'hollin-2-balloon' }],
      ['an answer there is not', { amount: 500, outcome: 'maybe' }],
    ]) {
      const status = await post(page, '/api/markets/orders', {
        ...order,
        ...change,
      });
      expect(`the mock refuses ${why}`, status === 400, status);
    }
    const after = await account(page);
    expect(
      'and nothing changed',
      after.entries.length === before.entries.length &&
        after.orders.length === before.orders.length
    );
  },

  async 'winnings-are-claimed-once'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/portfolio');
    const before = cashOf(await account(page));
    await page.getByRole('button', { name: 'Claim $96.00' }).click();
    expect('the claim is said', await isSaid(page, /^Claimed \$96\.00\./));
    expect(
      'the claim goes to the cash',
      await settles(async () => cashOf(await account(page)) === before + 9600)
    );
    await post(page, '/api/markets/claims', {});
    expect(
      'and a second one adds nothing',
      cashOf(await account(page)) === before + 9600
    );
    await page.getByRole('button', { name: 'Reset the demo' }).click();
    expect(
      'the reset puts it back',
      await settles(async () => cashOf(await account(page)) === before)
    );
    await page
      .getByRole('button', { name: /^Start over with/ })
      .first()
      .click();
    const asks = page.getByRole('alertdialog', { name: /^Start over/ });
    await asks.getByRole('button', { name: 'Cancel' }).click();
    await asks.waitFor({ state: 'detached' });
    expect(
      'starting over asks first, and keeps everything on a Cancel',
      (await account(page)).entries.length > 0
    );
    await page.getByRole('button', { name: /^Start over with/ }).click();
    await asks.getByRole('button', { name: 'Start over' }).click();
    expect('starting over is said', await isSaid(page, /^Started over\./));
    await page.getByText('No positions yet').waitFor();
    expect(
      'starting over leaves a thousand and nothing held',
      cashOf(await account(page)) === 100_000
    );
  },

  async 'a-visitor-reads-and-signs-up-to-trade'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, SNOW);
    await ticket(page)
      .getByRole('button', { name: 'Sign up to trade' })
      .click();
    await page.waitForURL(/\/sign-up\?next=/);
    expect(
      'signing up comes back to the market',
      new URL(page.url()).searchParams.get('next').startsWith(SNOW)
    );
    await page.goto(`${app}/portfolio`);
    await page.waitForURL(/\/sign-in/);
    expect('the portfolio asks for a sign-in', true);
    const status = await post(page, '/api/markets/orders', {
      action: 'buy',
      market: 'port-wrenna-snow',
      outcome: 'yes',
      side: 'yes',
      amount: 500,
      tick: 0,
    });
    expect('and so does the mock', status === 401, status);
  },

  // Another tab's claim, a reset that fails, a comment typed while one goes,
  // and a position sold down to a share that cost nothing.
  async 'what-went-otherwise-is-said'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/portfolio');
    const claim = page.getByRole('button', { name: 'Claim $96.00' });
    await claim.waitFor();
    await post(page, '/api/markets/claims', {});
    await claim.click();
    expect(
      'a claim another tab made first is said to be made',
      await isSaid(page, /^That was claimed already/)
    );

    const buy = { action: 'buy', side: 'yes', outcome: 'yes', tick: 0 };
    const market = 'port-wrenna-night-ferry';
    const held = async () =>
      (await account(page)).entries.filter(entry => entry.market === market);
    await post(page, '/api/markets/orders', { ...buy, market, amount: 100 });
    const [bought] = await held();
    await post(page, '/api/markets/orders', {
      ...buy,
      action: 'sell',
      market,
      amount: Number((bought.shares - 0.01).toFixed(2)),
    });
    await open(page, app, '/portfolio');
    const row = page.getByRole('row', { name: /night crossing/ });
    await row.waitFor();
    const words = await row.innerText();
    expect(
      'a share that cost nothing has no return to show',
      (await held()).length === 2 &&
        /\u2014/.test(words) &&
        !/NaN|Inf/.test(words),
      words
    );

    // Lets a request to the mock fail, or wait until it's let go.
    await page.evaluate(() => {
      const real = window.fetch;
      window.fetch = async (to, sent) => {
        const path = String(to?.url ?? to);
        if (path.includes('/reset')) throw new TypeError('No connection.');
        if (path.includes('/comments'))
          await new Promise(done => (window.letGo = done));
        return real(to, sent);
      };
    });
    const failed = page.getByText("The demo wasn't reset.");
    await page.getByRole('button', { name: 'Reset the demo' }).first().click();
    expect(
      'a reset that fails says so',
      await settles(() => failed.isVisible())
    );
    await failed.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: /your account$/ }).click();
    await page.getByRole('button', { name: 'Reset the demo' }).last().click();
    expect(
      'and so does one from the menu, once it has closed',
      await settles(() => failed.isVisible())
    );

    await page.getByRole('link', { name: 'Markets', exact: true }).click();
    await page
      .getByRole('link', { name: /see snow by/ })
      .first()
      .click();
    await page.getByRole('tab', { name: /^Discussion/ }).click();
    const box = page.getByRole('textbox', { name: 'Say something' });
    await box.fill('First');
    await page.getByRole('button', { name: 'Post', exact: true }).click();
    await box.fill('Second');
    await page.waitForFunction(() => window.letGo);
    await page.evaluate(() => window.letGo());
    await page.getByText('First', { exact: true }).waitFor();
    expect(
      'what is typed while a comment goes stays',
      (await box.inputValue()) === 'Second',
      await box.inputValue()
    );
    await page.close();
  },

  // On a clock the test moves.
  async 'the-page-keeps-up-with-the-clock'({ browser, app, expect }) {
    const TICK = 3000;
    const visit = async () => {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      await page.clock.install();
      return page;
    };

    let page = await visit();
    await signIn(page, app);
    await open(page, app, '/');
    await page.getByRole('button', { name: /^Alerts/ }).click();
    const alert = page.getByRole('button', { name: /points since yesterday/ });
    await alert.first().focus();
    const focused = () =>
      page.evaluate(
        () => document.activeElement.closest('button')?.textContent ?? ''
      );
    const first = await focused();
    let now = first;
    for (let step = 0; step < 200 && now === first; step++) {
      await page.clock.runFor(TICK);
      now = await focused();
    }
    expect(
      'an alert whose number moves keeps the focus',
      now !== first && now.includes('since yesterday'),
      `${first} -> ${now.slice(0, 120)}`
    );

    await page.close();

    // Signed out, since the time that follows would end a session.
    page = await visit();
    await open(page, app, '/?sort=movers&view=list');
    // The order is worked out again every 40 ticks, so it's exact now.
    await page.clock.runFor(400 * TICK);
    const points = async () =>
      (await page.locator('main').innerText())
        .match(/(\d+|No change) today/g)
        ?.map(text => parseInt(text) || 0);
    expect(
      'the big movers go by the points shown',
      await settles(async () => {
        const shown = await points();
        return (
          shown?.length > 2 && shown.every((by, k) => !k || by <= shown[k - 1])
        );
      }),
      await points()
    );
    await page.close();
  },

  // Half past midnight, the day after the clocks went forward.
  async 'dates-hold-when-the-clocks-change'({ browser, app, expect }) {
    const context = await browser.newContext({
      timezoneId: 'America/New_York',
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    await page.clock.install({ time: new Date('2027-03-15T00:30:00-04:00') });
    await signIn(page, app);
    await open(page, app, '/portfolio');
    await page.getByRole('tab', { name: 'History' }).click();
    const { entries } = await account(page);
    const { day } = entries.reduce((a, b) => (a.day < b.day ? a : b));
    const wanted = new Date(2027, 2, 15 - day).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const rows = page.getByRole('tabpanel').getByRole('row');
    expect(
      'the newest trade keeps its date',
      day > 0 &&
        (await settles(async () =>
          (await rows.allInnerTexts()).some(text => text.includes(wanted))
        )),
      wanted
    );
    await open(page, app, '/');
    await page.getByRole('article').getByRole('link').first().click();
    await page.getByText('1D', { exact: true }).first().click();
    const chart = page.getByRole('table', { name: /over time/ });
    const steps = async () =>
      (await chart.getByRole('row').allInnerTexts())
        .map(text => /(\w+ \d+, )(\d+:\d+ [AP]M)/.exec(text))
        .filter(Boolean)
        .map(([, date, time]) => Date.parse(`${date}2027 ${time} UTC`));
    // The clocks went from 2 to 3, so one step is an hour and a quarter.
    const even = list =>
      list.length > 90 &&
      list.every((at, k) => !k || [15, 75].includes((at - list[k - 1]) / 6e4));
    expect(
      "the day's chart never steps back",
      await settles(async () => even(await steps())),
      (await steps()).slice(0, 3).map(at => new Date(at).toISOString())
    );
    await context.close();
  },

  async 'markets-filter-and-search'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/');
    const cards = page.getByRole('article');
    const topics = page.getByRole('navigation', { name: 'Topics' });
    expect(
      'the topics are a list of links, not tabs',
      (await topics.getByRole('listitem').count()) > 5 &&
        (await topics.getByRole('tablist').count()) === 0
    );
    await topics.getByRole('link', { name: 'Weather' }).click();
    await page.getByRole('heading', { name: 'Weather markets' }).waitFor();
    const weather = await cards.count();
    expect('a topic shows its own', weather > 0 && weather < 5, weather);
    await page.getByRole('searchbox', { name: 'Search markets' }).fill('snow');
    expect(
      'the search narrows it',
      await settles(async () => (await cards.count()) === 1)
    );
    await page
      .getByRole('searchbox', { name: 'Search markets' })
      .fill('nothing here');
    expect(
      'and says when nothing matches',
      await settles(() =>
        page.getByRole('heading', { name: /^No markets match/ }).isVisible()
      )
    );
    await open(page, app, '/?status=resolved');
    expect('the resolved ones have a page', (await cards.count()) === 3);
    await open(page, app, '/?status=watched');
    const watched = await cards.count();
    const { watched: kept } = await account(page);
    expect('and so do the watched', watched === kept.length, watched);
    await page
      .getByRole('button', { name: /^Watch: / })
      .first()
      .click();
    expect(
      'a bookmark comes off',
      await settles(
        async () => (await account(page)).watched.length === kept.length - 1
      )
    );
    await page.keyboard.press('ControlOrMeta+k');
    await page.getByRole('dialog').getByRole('combobox').fill('levy');
    await page.keyboard.press('Enter');
    await page.waitForURL(/brindlemoor-library-levy/);
    expect('the search in the navbar opens a market', true);
  },

  async 'the-clock-pauses'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/activity');
    const feed = () => page.locator('main').innerText();
    const first = await feed();
    expect(
      'trades come in',
      await settles(async () => (await feed()) !== first)
    );
    await pause(page);
    const paused = await feed();
    await page.waitForTimeout(7000);
    expect('and stop when paused', (await feed()) === paused);
    await page.getByRole('radio', { name: 'Results' }).click();
    expect(
      'the results are the resolved markets',
      (await page
        .locator('main')
        .getByText('Resolved', { exact: true })
        .count()) >= 3
    );
  },

  async 'a-pause-outlives-a-reload'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/activity');
    const live = page.getByRole('button', { name: /^Live/ });
    const pressed = () => live.getAttribute('aria-pressed');
    await pause(page);
    await page.reload();
    await live.waitFor();
    expect('a reload stays paused', (await pressed()) === 'false');
    await live.click();
    await page.reload();
    await live.waitFor();
    expect('and live once it is let go', (await pressed()) === 'true');
    await page.close();
  },

  // Whatever takes the button away, the focus goes somewhere near it.
  async 'the-focus-has-somewhere-to-go'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const focused = () =>
      page.evaluate(() =>
        document.activeElement === document.body
          ? 'nothing'
          : document.activeElement.getAttribute('aria-label') ||
            document.activeElement.textContent
      );
    const lands = async (step, words) =>
      expect(
        step,
        await settles(async () => words.test(await focused())),
        await focused()
      );
    await open(page, app, '/portfolio');
    await page.getByRole('button', { name: 'Claim $96.00' }).press('Enter');
    await lands('a claim leaves it on the title', /^Portfolio$/);

    const order = {
      action: 'buy',
      market: 'port-wrenna-snow',
      outcome: 'yes',
      side: 'yes',
      amount: 500,
      limit: 5,
      tick: 0,
    };
    await post(page, '/api/markets/orders', order);
    await open(page, app, '/portfolio');
    await page.getByRole('tab', { name: /^Open orders/ }).click();
    const cancels = page.getByRole('button', { name: /^Cancel: / });
    await cancels.first().waitFor();
    for (let left = (await cancels.count()) - 1; left >= 0; left--) {
      await cancels.first().press('Enter');
      await settles(async () => (await cancels.count()) === left);
      await lands(
        `a cancel leaves it near, with ${left} to go`,
        left ? /^Cancel: / : /^Open orders/
      );
    }

    await page.getByRole('button', { name: 'Reset the demo' }).press('Enter');
    expect(
      'a reset says it is done',
      await isSaid(page, /^The demo is back as it started/)
    );
    expect(
      'and shows it',
      await settles(() =>
        page
          .locator('.toast, .notification')
          .getByText('The demo is back as it started.')
          .isVisible()
      )
    );
    await lands('and keeps the focus', /^Reset the demo$/);
    expect(
      "and the band's line holds no block",
      (await page.locator('.demo-band p div').count()) === 0
    );

    await open(page, app, '/markets/hollin-2-balloon');
    await page
      .getByRole('button', { name: /^(Claim \$|Clear it)/ })
      .press('Enter');
    await lands('a claim on its market leaves it on the result', /^Claimed\./);

    await open(page, app, SNOW);
    await amount(page).fill('900');
    const over = ticket(page).getByRole('button', { name: /^Start over/ });
    await over.press('Enter');
    const asks = page.getByRole('alertdialog', { name: /^Start over/ });
    await asks.waitFor();
    expect(
      'the ticket asks before it starts over too',
      (await account(page)).entries.length > 0
    );
    await asks.getByRole('button', { name: 'Start over' }).press('Enter');
    await over.waitFor({ state: 'detached' });
    expect(
      'and then the amount has the focus',
      await settles(() =>
        amount(page).evaluate(field => field === document.activeElement)
      ),
      await focused()
    );
    await page.close();
  },

  async 'a-second-tab-keeps-up'({ browser, app, expect }) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await signIn(page, app);
    await open(page, app, '/portfolio');
    const claim = page.getByRole('button', { name: 'Claim $96.00' });
    await claim.waitFor();
    const other = await context.newPage();
    await open(other, app, '/portfolio');
    await other.getByRole('button', { name: 'Claim $96.00' }).click();
    await other
      .getByRole('button', { name: 'Claim $96.00' })
      .waitFor({ state: 'detached' });
    // A headless browser never hides a tab, so the page is told it is shown.
    await page.evaluate(() =>
      document.dispatchEvent(new window.Event('visibilitychange'))
    );
    expect(
      'a tab shown again has what another one claimed',
      await settles(async () => (await claim.count()) === 0)
    );

    // An answer the security pages show once stays through a look elsewhere,
    // and so does a page that comes back with no connection.
    const shown = () =>
      page.evaluate(() =>
        document.dispatchEvent(new window.Event('visibilitychange'))
      );
    const watch = on =>
      post(other, '/api/markets/watched', { market: 'fenwhistle-cup', on });
    await open(page, app, '/account/two-factor');
    await page.getByRole('button', { name: 'Add an authenticator' }).click();
    const secret = page.locator('main code').first();
    await secret.waitFor();
    await watch(false);
    await shown();
    await page.waitForTimeout(1500);
    expect("the authenticator's setup stays", (await secret.count()) === 1);
    await page
      .getByRole('link', { name: /^Portfolio/ })
      .first()
      .click();
    await page.getByRole('table', { name: 'Positions' }).waitFor();
    await page.evaluate(() => {
      window.fetch = () => Promise.reject(new TypeError('No connection.'));
    });
    await watch(true);
    await shown();
    await page.waitForTimeout(1500);
    expect(
      'and the page stays when the account cannot be read',
      (await page.getByRole('table', { name: 'Positions' }).count()) === 1
    );
    await context.close();
  },

  // The ticket stays in view in a tall window, and a short one has the cards
  // beside the page.
  async 'the-ticket-covers-nothing'({ browser, app, expect }) {
    for (const height of [700, 900]) {
      const page = await signedIn(browser, app);
      await page.setViewportSize({ width: 1280, height });
      await open(page, app, CUP);
      await page.getByRole('heading', { name: 'Your position' }).waitFor();
      const found = await page.evaluate(async () => {
        const rail = document.querySelector('.ticket-rail');
        const cards = ['Your position', 'Related markets'].map(title =>
          [...document.querySelectorAll('main h2')]
            .find(heading => heading.textContent === title)
            .closest('.box')
        );
        const covered = new Set();
        const end = document.querySelector('main').offsetHeight;
        for (let y = 0; y < end - window.innerHeight; y += 100) {
          window.scrollTo(0, y);
          await new Promise(window.requestAnimationFrame);
          const a = rail.getBoundingClientRect();
          for (const card of cards) {
            const b = card.getBoundingClientRect();
            if (
              a.left < b.right &&
              b.left < a.right &&
              a.top < b.bottom - 1 &&
              b.top < a.bottom - 1
            )
              covered.add(card.querySelector('h2').textContent);
          }
        }
        window.scrollTo(0, 600);
        return { covered: [...covered] };
      });
      expect(
        `the ticket covers no card in a window ${height}px tall`,
        found.covered.length === 0,
        found
      );
      if (height === 900) {
        const { top, bottom } = await ticket(page).evaluate(rail => {
          const box = rail.getBoundingClientRect();
          return { top: box.top, bottom: box.bottom };
        });
        expect(
          'and is still in view further down',
          top >= 0 && bottom <= height + 16,
          { top, bottom }
        );
      }
      await page.close();
    }
  },

  async 'the-board-ranks-you'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/leaderboard');
    await pause(page);
    const main = page.locator('main');
    const figures = async () =>
      (await main.innerText()).match(/\+\$[\d,]+\.\d\d/g).map(cents);
    const month = await figures();
    const ten = month.slice(0, 10);
    expect(
      'ten traders, the best first',
      ten.every((figure, k) => !k || figure <= ten[k - 1]),
      ten
    );
    await page.getByRole('radio', { name: 'All time' }).click();
    const own = await main.innerText();
    const total = cents(
      (await page.locator('nav.navbar').innerText()).match(/\$1,[\d.]+/)[0]
    );
    expect(
      'your own profit is what your portfolio grew by',
      own.includes(`+${inMoney(total - 100_000)}`),
      total
    );
    await page.getByRole('tab', { name: 'Accuracy' }).click();
    const shares = (await main.innerText())
      .match(/^\d+%$/gm)
      .map(number)
      .slice(0, 3);
    expect(
      'accuracy has an order of its own',
      shares[0] >= shares[1] && shares[1] >= shares[2],
      shares
    );
  },

  async 'a-phone-trades-over-the-page'({ browser, app, expect }) {
    for (const width of [320, 390]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, SNOW);
      await page.evaluate(() =>
        window.scrollTo(0, document.documentElement.scrollHeight)
      );
      await page.waitForTimeout(300);
      const { end, bar } = await page.evaluate(() => {
        const texts = [...document.querySelectorAll('#root p, #root a')].map(
          element => element.getBoundingClientRect().bottom
        );
        const fixed = document.querySelector('.phone-bar');
        const inBar = [...fixed.querySelectorAll('p, a')].map(
          element => element.getBoundingClientRect().bottom
        );
        return {
          end: Math.max(...texts.filter(bottom => !inBar.includes(bottom))),
          bar: fixed.getBoundingClientRect().top,
        };
      });
      expect(`the page's last line clears the bar at ${width}px`, end <= bar, [
        end,
        bar,
      ]);
      const sheet = page.getByRole('dialog');
      await page
        .getByRole('button', { name: /^Asks, Price/ })
        .first()
        .click();
      expect(
        `a price in the book opens the ticket at ${width}px`,
        await sheet.getByRole('textbox', { name: /^Limit price/ }).isVisible()
      );
      await page.keyboard.press('Escape');
      await sheet.waitFor({ state: 'detached' });
      const low = page.getByRole('button', { name: /^Bids, Price/ }).last();
      const bid = number(await low.innerText());
      await low.click();
      await sheet.getByRole('button', { name: /^Sell 110 Yes/ }).waitFor();
      await page.keyboard.press('Escape');
      await sheet.waitFor({ state: 'detached' });
      await page.locator('.phone-bar').getByRole('button').first().click();
      const limit = sheet.getByRole('textbox', { name: /^Limit price/ });
      expect(
        `the bar buys at its own price after a sale at ${width}px`,
        (await sheet.getByRole('button', { name: /^Buy Yes for/ }).count()) ===
          1 && Number(await limit.inputValue()) > bid,
        [await limit.inputValue(), bid]
      );
      await page.setViewportSize({ width: 1280, height: 900 });
      await sheet.waitFor({ state: 'detached' });
      await page.setViewportSize({ width, height: 900 });
      await page.locator('.phone-bar').waitFor();
      expect(
        `the ticket stays closed when the window narrows to ${width}px again`,
        (await sheet.count()) === 0
      );
      await page.locator('.phone-bar').getByRole('button').first().click();
      await sheet.getByRole('combobox').selectOption('Market');
      await page.keyboard.press('Escape');
      await sheet.waitFor({ state: 'detached' });
      await page.locator('.phone-bar').getByRole('button').nth(1).click();
      await sheet.getByRole('button', { name: /^Buy No for/ }).click();
      await page.getByRole('button', { name: 'Confirm and buy' }).click();
      await page
        .getByText(/^Bought [\d.]+ No at/)
        .first()
        .waitFor();
      expect(
        `a No is bought at ${width}px`,
        (await account(page)).entries.at(-1).side === 'no'
      );
      const burger = page.locator('.navbar-burger');
      await burger.click();
      await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('button', { name: 'Search markets' })
        .click();
      await page.getByRole('dialog').getByRole('combobox').fill('levy');
      await page.keyboard.press('Enter');
      await page.waitForURL(/brindlemoor-library-levy/);
      expect(
        `the menu closes when its search opens a market at ${width}px`,
        await settles(
          async () => (await burger.getAttribute('aria-expanded')) === 'false'
        )
      );
      await page.goBack();
      await page.waitForURL(/port-wrenna-snow/);
      await page.getByRole('heading', { level: 1, name: /snow/ }).waitFor();
      expect(
        `and is still closed on the way back at ${width}px`,
        (await burger.getAttribute('aria-expanded')) === 'false'
      );
      await page.close();
    }
  },

  async 'the-demo-notice-stays'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    for (const path of ['/', SNOW, '/portfolio', '/leaderboard']) {
      await open(page, app, path);
      await page.evaluate(() => window.scrollTo(0, 900));
      const top = await page
        .getByText('Demo, no real money.')
        .first()
        .evaluate(element => element.getBoundingClientRect().top);
      expect(`${path} says it scrolled too`, top >= 0 && top < 60, top);
    }
  },

  async 'a-section-link-and-back'({ browser, app, expect }) {
    const page = await browser.newPage();
    await page.goto(`${app}/activity`);
    const link = page.getByRole('link', { name: 'How a market resolves' });
    await link.scrollIntoViewIfNeeded();
    const left = await page.evaluate(() => window.scrollY);
    const top = () =>
      page
        .locator('#resolve')
        .evaluate(node => Math.round(node.getBoundingClientRect().top));
    // Whether the section comes to the top of the window, under the bars.
    const shown = () =>
      page
        .waitForFunction(() => {
          const section = document.getElementById('resolve');
          const y = section?.getBoundingClientRect().top;
          return y >= 0 && y < 200;
        })
        .then(
          () => true,
          () => false
        );
    await link.click();
    expect(
      'a link to a section opens the page there',
      await shown(),
      await top()
    );
    await link.scrollIntoViewIfNeeded();
    await link.click();
    expect('and goes there again', await shown(), await top());
    // The second time replaced the first, so this is one step.
    await page.goBack();
    await page.waitForURL(`${app}/activity`);
    expect(
      'Back returns to where the page was left',
      left > 0 &&
        (await page
          .waitForFunction(y => Math.abs(window.scrollY - y) < 3, left)
          .then(
            () => true,
            () => false
          )),
      `${left} -> ${await page.evaluate(() => window.scrollY)}`
    );
    await page.close();
  },

  async 'a-resolved-market-is-over'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/markets/brindlemoor-harbor-tree');
    const main = page.locator('main');
    expect(
      'it has no ticket and no book',
      (await ticket(page).count()) === 0 &&
        (await page.getByRole('heading', { name: 'Order book' }).count()) === 0
    );
    const [, last] = await lastRow(page, /The chance of Yes over time/);
    expect('its chart ends on the result', number(last) === 0, last);
    const steps = main.locator('.timeline-item');
    expect(
      'every step is done',
      (await steps.count()) === 5 &&
        (await steps.filter({ hasText: ', done' }).count()) === 5
    );
    await open(page, app, SNOW);
    expect(
      'and only the first is on an open one',
      (await steps.filter({ hasText: ', done' }).count()) === 1
    );
  },

  async 'the-colors-follow-the-mode'({ browser, app, expect }) {
    const page = await browser.newPage({ colorScheme: 'dark' });
    await open(page, app, SNOW);
    const colors = () =>
      page.evaluate(() => [
        getComputedStyle(document.querySelector('main')).backgroundColor,
        getComputedStyle(document.querySelector('h1')).color,
        getComputedStyle(document.querySelector('.button.is-danger'))
          .backgroundColor,
      ]);
    const dark = await colors();
    await page.getByRole('button', { name: /light/i }).first().click();
    expect(
      'the switch turns the page light',
      await settles(async () =>
        (await colors()).every((color, k) => color !== dark[k])
      ),
      dark
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`vanecrest: ${name}`);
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
        await SCENARIOS[name]({ browser, app, expect });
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
