/**
 * Comettrail in a real browser, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test comettrail`): every page
 * fits its window, a market order fills, a limit order waits and cancels, an
 * order the balance can't cover is refused, the clock pauses, the card and
 * Reset, the days that run up to today, deposits, withdrawals and the
 * history, the home page's card panel in both themes, and the public coin and
 * fees pages, whose sums match the app's ticket. Each scenario starts in a
 * browser context of its own.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, window */

const WIDTHS = [320, 390, 768, 1024, 1280];
const PUBLIC = [
  '/',
  '/coins/BMTH',
  '/coins/FNNL',
  '/fees',
  '/card',
  '/card/compare',
  '/card/apply',
  '/security',
  '/help',
  '/help/market-and-limit-orders',
  '/legal/terms',
  '/legal/risk',
];
const SIGNED_IN = [
  '/app',
  '/app/markets',
  '/app/trade/BMTH',
  '/app/orders',
  '/app/wallets',
  '/app/deposit',
  '/app/deposit?of=dollars',
  '/app/withdraw',
  '/app/history',
  '/app/card',
];

/** A page signed in as the demo's first account. */
async function signedIn(browser, app, width = 1280, { at, timezoneId } = {}) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    timezoneId,
  });
  // Only what the page reads as now: its timers still run.
  if (at) await page.clock.setFixedTime(new Date(at));
  await page.goto(`${app}/`);
  // The mock controls the page a moment before it answers for it, and until
  // then the API's address gives the site's own page. Asked from here, since
  // waitForFunction takes an async function's promise for a yes.
  const answers = () =>
    page.evaluate(async () => {
      const { headers } = await fetch('/api/demo/accounts');
      return Boolean(headers.get('content-type')?.includes('json'));
    });
  if (!(await settles(answers))) throw new Error('the mock never answered');
  await page.evaluate(async () => {
    const { accounts } = await (await fetch('/api/demo/accounts')).json();
    await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: accounts[0].email }),
    });
  });
  return page;
}

async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor();
}

/** Waits until `read` answers true, and says whether it did. */
async function settles(read) {
  for (let tries = 0; tries < 80; tries++) {
    if (await read()) return true;
    await new Promise(done => setTimeout(done, 100));
  }
  return false;
}

/** A date the data keeps, "2026-12-18", as a page writes it: "Dec 18". */
const written = date =>
  new Date(`${date}T12:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

/** What the mock keeps, read back through its API. */
const account = page =>
  page.evaluate(async () => (await fetch('/api/exchange/account')).json());

const amount = page => page.getByRole('textbox', { name: /^Amount/ });
/** What a form answers, which is on the page twice while it's read out. */
const words = (page, text) => page.getByText(text).first();
/** Answers the check that it's the owner, with the demo's password. */
async function confirm(page) {
  const password = await page.evaluate(
    async () =>
      (await (await fetch('/api/demo/accounts')).json()).accounts[0].password
  );
  await page.getByLabel('Your password').fill(password);
  await page
    .getByRole('button', { name: 'Confirm with your password' })
    .click();
}
const submit = (page, side) =>
  page.getByRole('button', { name: new RegExp(`^${side} .*BMTH$`) });

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of WIDTHS) {
      const page = await signedIn(browser, app, width);
      for (const path of [...PUBLIC, ...SIGNED_IN]) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(`${path} fits ${width}px`, scroll <= client);
        const cut = await page.evaluate(() =>
          [...document.querySelectorAll('.table-container')]
            .filter(box => box.scrollWidth > box.clientWidth)
            .map(box => box.querySelector('table').getAttribute('aria-label'))
        );
        expect(`${path} cuts no table at ${width}px`, !cut.length, cut);
        const over = await page.evaluate(() =>
          [...document.querySelectorAll('.grid')]
            .filter(grid => grid.scrollWidth > grid.clientWidth + 1)
            .map(grid => grid.textContent)
        );
        expect(
          `${path} keeps its grids whole at ${width}px`,
          !over.length,
          over
        );
        const out = await page.evaluate(() =>
          [...document.querySelectorAll('main .buttons, main nav .tabs')]
            .filter(row => row.scrollWidth > row.clientWidth + 1)
            .map(row => row.textContent)
        );
        expect(
          `${path} shows every button and tab at ${width}px`,
          !out.length,
          out
        );
      }
      await page.close();
    }
  },

  async 'the-account-is-one-persons'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/account/security');
    await page.getByRole('button', { name: 'Delete account' }).waitFor();
    expect(
      'no notice about a team and its owner',
      (await page.getByText(/only owner|\bteam\b/i).count()) === 0
    );
    await page.close();
  },

  async 'a-market-order-fills'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    const before = await account(page);
    await page.getByLabel('Order type').selectOption('Market');
    await amount(page).fill('10');
    await submit(page, 'Buy').click();
    await page
      .getByText(/^Filled at/)
      .first()
      .waitFor();
    const after = await account(page);
    expect('the coins arrive', after.coins.BMTH === before.coins.BMTH + 10);
    expect('and the demo dollars go', after.cash < before.cash);
  },

  async 'a-limit-order-waits-and-cancels'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    const before = await account(page);
    await page.getByLabel('Limit price, in DDLR').fill('1');
    await amount(page).fill('20');
    await submit(page, 'Buy').click();
    await words(page, /^Waiting for/).waitFor();
    const placed = await account(page);
    expect('the order waits', placed.orders[0].status === 'open');
    expect('and nothing is spent yet', placed.cash === before.cash);
    await page
      .getByRole('button', { name: 'Cancel the order to buy 20 BMTH' })
      .click();
    expect(
      'canceling it takes',
      await settles(
        async () => (await account(page)).orders[0].status === 'canceled'
      )
    );
  },

  async 'quick-picks-keep-the-last'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const cards = page.getByRole('radiogroup', { name: 'Cashback lands in' });
    await cards.getByRole('radio').first().focus();
    // Every choice shown from here on, to catch one that jumps back.
    await cards.evaluate(group => {
      const seen = (window.seen = []);
      const look = () => {
        const at = group.querySelector('input:checked')?.value;
        if (at && at !== seen.at(-1)) seen.push(at);
        window.requestAnimationFrame(look);
      };
      look();
    });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    const third = await cards.getByRole('radio').nth(2).inputValue();
    expect(
      'the last pick is saved',
      await settles(async () => (await account(page)).cashbackIn === third)
    );
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => window.seen);
    expect(
      'and the choice never jumps back',
      seen.at(-1) === third && new Set(seen).size === seen.length,
      seen
    );
  },

  // Max follows the price, a comma for the decimals is no number, a limit is a
  // whole number of price steps, and what an order holds comes off exactly.
  async 'the-ticket-reads-what-it-is-given'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/FNNL');
    await page.getByRole('radio', { name: 'Sell' }).click();
    const place = page.getByRole('button', { name: /^Sell .*FNNL$/ });
    const limit = page.getByLabel('Limit price, in DDLR');
    await limit.fill('2,000');
    await amount(page).fill('1,05');
    await place.click();
    await words(page, 'Enter an amount over zero.').waitFor();
    await limit.fill('2000.001');
    await amount(page).fill('1.05');
    await place.click();
    await page.getByText('Use 2 decimals at most.').waitFor();
    await limit.fill('2,000');
    await place.click();
    await words(page, /^Waiting for/).waitFor();
    await page.getByText('Free 0.2 FNNL').waitFor();
    await page.getByLabel('Order type').selectOption('Market');
    await page.getByRole('button', { name: 'Max', exact: true }).click();
    await place.click();
    await page
      .getByText(/^Filled at/)
      .first()
      .waitFor();
    const { coins } = await account(page);
    expect('only what the order holds is left', coins.FNNL === 1.05, coins);
  },

  async 'the-most-holds-while-prices-move'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    await page.getByLabel('Order type').selectOption('Market');
    await page.getByRole('button', { name: 'Max', exact: true }).click();
    const first = await amount(page).inputValue();
    expect(
      'the most moves with the price',
      await settles(async () => (await amount(page).inputValue()) !== first)
    );
    await submit(page, 'Buy').click();
    await page
      .getByText(/^Filled at/)
      .first()
      .waitFor();
  },

  async 'the-keyboard-keeps-its-place'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    const coins = page.getByLabel('Coin', { exact: true });
    await coins.focus();
    await coins.selectOption('FNNL');
    await page.getByRole('heading', { name: 'FNNL / DDLR' }).waitFor();
    expect(
      'the list that picked the coin keeps the focus',
      await coins.evaluate(list => list === document.activeElement)
    );
    await open(page, app, '/app/orders');
    await page
      .getByRole('button', { name: /^Cancel the order to buy 250/ })
      .press('Enter');
    await page.getByText('Canceled the order to buy 250 BMTH.').waitFor();
    const at = await page.evaluate(() =>
      document.activeElement.getAttribute('aria-label')
    );
    expect('the focus goes to the orders left', at === 'Every order', at);
  },

  async 'an-order-over-the-balance-is-refused'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    const { orders } = await account(page);
    await amount(page).fill('999999');
    await submit(page, 'Buy').click();
    await page
      .getByText(/^The most you can buy is/)
      .first()
      .waitFor();
    expect(
      'no order is placed',
      (await account(page)).orders.length === orders.length
    );
    const status = await page.evaluate(async () => {
      const answer = await fetch('/api/exchange/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          symbol: 'BMTH',
          side: 'buy',
          type: 'Market',
          amount: 999999,
          price: 4,
          market: 4,
        }),
      });
      return answer.status;
    });
    expect('and the mock refuses one as well', status === 400);
  },

  // A screen reader hears a refusal each time Enter is pressed, and an order
  // placed, through a status line that is there before it says anything.
  async 'the-ticket-says-what-happened'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    // The lines written into a status region that was already in the page.
    await page.evaluate(() => {
      const heard = (window.heard = []);
      const there = new Set(document.querySelectorAll('[role="status"]'));
      new window.MutationObserver(changes => {
        for (const { target, addedNodes } of changes)
          if (there.has(target))
            for (const node of addedNodes) heard.push(node.textContent);
      }).observe(document.body, { childList: true, subtree: true });
    });
    const times = async words =>
      (await page.evaluate(() => window.heard)).filter(line =>
        line.startsWith(words)
      ).length;
    await page.getByLabel('Order type').selectOption('Market');
    await amount(page).press('Enter');
    expect(
      'a refused order is read out',
      await settles(async () => (await times('Enter an amount')) === 1)
    );
    await amount(page).press('Enter');
    expect(
      'and again when Enter is pressed again',
      await settles(async () => (await times('Enter an amount')) === 2)
    );
    await amount(page).fill('10');
    await amount(page).press('Enter');
    expect(
      'and so is an order that fills',
      await settles(async () => (await times('Filled at')) === 1)
    );
  },

  // A second press made while the first saves counts.
  async 'quick-presses-on-watch-all-count'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    const star = page.getByRole('button', { name: 'Watch Brightmoth' });
    const before = await star.getAttribute('aria-pressed');
    await star.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
    expect(
      'two presses leave the watchlist as it was',
      (await star.getAttribute('aria-pressed')) === before &&
        (await account(page)).watched.includes('BMTH') === (before === 'true')
    );
  },

  async 'two-orders-cancel-at-once'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/orders');
    const cancels = page.getByRole('button', { name: /^Cancel the order/ });
    const waiting = await cancels.elementHandles();
    await waiting[0].press('Enter');
    await waiting[1].focus();
    await page.getByText(/^Canceled the order/).waitFor();
    expect(
      'a cancel leaves the focus on the order it moved to',
      await waiting[1].evaluate(button => button === document.activeElement)
    );
    await page.getByRole('button', { name: 'Reset the data' }).click();
    await cancels.nth(1).waitFor();
    for (const cancel of await cancels.elementHandles())
      await cancel.press('Enter');
    expect(
      'every order canceled while another saves is canceled',
      waiting.length > 1 &&
        (await settles(async () =>
          (await account(page)).orders.every(({ status }) => status !== 'open')
        ))
    );
  },

  // An order placed on an earlier day fills on the demo's own, the last one.
  async 'a-fill-counts-for-the-day-it-fills'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const { orders } = await account(page);
    const today = orders[0].when;
    const old = orders.find(o => o.status === 'open' && o.when !== today);
    await page.evaluate(
      id =>
        fetch('/api/exchange/fill', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id }),
        }),
      old.id
    );
    const now = (await account(page)).orders.find(({ id }) => id === old.id);
    expect(
      'an order filled today is dated today',
      now.status === 'filled' && now.when === today,
      `${now.status}, ${now.when}`
    );
  },

  // The page still shows an order as open that has filled since.
  async 'a-late-cancel-is-refused'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/orders');
    const { id } = (await account(page)).orders.find(
      ({ side, amount: count }) => side === 'buy' && count === 250
    );
    await page.evaluate(
      order =>
        fetch('/api/exchange/fill', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: order }),
        }),
      id
    );
    const cancel = page.getByRole('button', {
      name: /^Cancel the order to buy 250/,
    });
    await cancel.press('Enter');
    await page
      .getByRole('alert')
      .filter({ hasText: 'That order filled before it could be canceled.' })
      .waitFor();
    expect(
      'nothing says it was canceled',
      (await page.getByText(/^Canceled the order/).count()) === 0
    );
    expect(
      'the table shows it filled, with no cancel',
      await settles(async () => (await cancel.count()) === 0)
    );
    const at = () =>
      page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    expect(
      'and the focus goes to the orders',
      await settles(async () => (await at()) === 'Every order'),
      await at()
    );
  },

  // What filled and what the card paid back went at prices its day had.
  async 'the-orders-match-the-charts'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const { orders } = await account(page);
    const { rate, cashback } = await page.evaluate(async () =>
      (await fetch('/api/exchange/card')).json()
    );
    const paid = cashback.map(({ spent, coins, ...rest }) => {
      // The least and the most a coin can have cost, as the coins are rounded.
      const back = (spent * rate) / 100;
      const half = 0.5 / 10 ** String(coins).split('.')[1].length;
      return {
        ...rest,
        least: back / (coins + half),
        most: back / (coins - half),
      };
    });
    const filled = orders
      .filter(({ status }) => status === 'filled')
      .map(({ price, ...rest }) => ({ ...rest, least: price, most: price }));
    const off = [];
    for (const { symbol, when, least, most } of [...filled, ...paid]) {
      await open(page, app, `/app/trade/${symbol}`);
      await page.getByRole('radio', { name: '1D', exact: true }).click();
      const day = page
        .getByRole('table', { name: /price in Demo Dollars/ })
        .getByRole('row', {
          name: new RegExp(`^${written(when).replace(' ', '\\s')} `),
        });
      await day.waitFor({ state: 'attached' });
      const [high, low] = await day.evaluate(({ cells }) =>
        [2, 3].map(at => Number(cells[at].textContent.replace(/,/g, '')))
      );
      if (most < low || least > high)
        off.push({ symbol, when, least, most, low, high });
    }
    expect(
      'every price is one its day had',
      filled.length > 1 && !off.length,
      off
    );
    await page.close();
  },

  // One day in the browser: the charts, the orders and the history all count
  // back from it, wherever the visitor is.
  async 'the-days-run-up-to-today'({ browser, app, expect }) {
    for (const [name, at, timezoneId, today, yesterday] of [
      ['a new year', '2027-01-01T12:00Z', 'UTC', '2027-01-01', '2026-12-31'],
      ['a leap day', '2028-02-29T12:00Z', 'UTC', '2028-02-29', '2028-02-28'],
      [
        'ahead of UTC',
        '2027-03-09T18:00Z',
        'Pacific/Kiritimati',
        '2027-03-10',
        '2027-03-09',
      ],
      [
        'behind UTC',
        '2027-03-10T04:00Z',
        'Pacific/Honolulu',
        '2027-03-09',
        '2027-03-08',
      ],
    ]) {
      const page = await signedIn(browser, app, 1280, { at, timezoneId });
      const { orders } = await account(page);
      expect(
        `${name}: the newest order is today's, and none is later`,
        orders[0].when === today && orders.every(({ when }) => when <= today),
        orders.map(({ when }) => when)
      );
      await open(page, app, '/app/trade/BMTH');
      const times = async range => {
        await page
          .getByRole('radio', { name: range, exact: true })
          .check({ force: true });
        const rows = page.getByRole('table', { name: /^Brightmoth price/ });
        // The note under the title changes with the range.
        await page.getByText(`Candles, ${range} each`).waitFor();
        return rows
          .locator('tbody tr')
          .evaluateAll(all => all.map(row => row.cells[0].textContent));
      };
      const days = await times('1D');
      expect(
        `${name}: a chart of days ends today`,
        days.at(-1) === written(today) && days.at(-2) === written(yesterday),
        days.slice(-3)
      );
      const clocks = await times('4h');
      expect(
        `${name}: no two of a week's candles share a time`,
        clocks.length === new Set(clocks).size &&
          clocks.at(-1).startsWith(`${written(today)}, `) &&
          clocks.every(time => / (AM|PM)$/.test(time)),
        clocks.slice(-3)
      );
      await open(page, app, '/coins/BMTH');
      const months = await page
        .getByRole('table', { name: /how far each month moved/ })
        .locator('tbody tr')
        .evaluateAll(all => all.map(row => row.cells[0].textContent));
      expect(
        `${name}: twelve months, the last one this one`,
        new Set(months).size === 12 &&
          months.at(-1) === written(today).split(' ')[0],
        months
      );
      await page.context().close();
    }
  },

  // An older copy of the demo saved its days as "Dec 31".
  async 'data-an-older-copy-saved-is-left-alone'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await page.evaluate(
      () =>
        new Promise((done, fail) => {
          const asked = window.indexedDB.open('comettrail-data', 1);
          asked.onupgradeneeded = () => asked.result.createObjectStore('kv');
          asked.onerror = () => fail(asked.error);
          asked.onsuccess = () => {
            const tx = asked.result.transaction('kv', 'readwrite');
            tx.objectStore('kv').put(
              { cash: 1, coins: {}, orders: [{ id: 'old', when: 'Dec 31' }] },
              'exchange'
            );
            tx.oncomplete = () => done(asked.result.close());
          };
        })
    );
    await open(page, app, '/app/orders');
    const { cash, orders } = await account(page);
    expect(
      'the demo starts from its own data',
      cash > 1 && !orders.some(({ id }) => id === 'old')
    );
    expect(
      'and writes no broken day',
      !(await page.getByText('Invalid').count())
    );
    await page.close();
  },

  // The same page either side of midnight, with no reload. Two minutes, since
  // many more would sign an idle visitor out.
  async 'a-page-left-open-overnight-keeps-up'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280, {
      at: '2026-12-24T04:59:00Z',
      timezoneId: 'America/New_York',
    });
    await open(page, app, '/app/trade/BMTH');
    await page.clock.setFixedTime(new Date('2026-12-24T05:01:00Z'));
    await page.getByLabel('Order type').selectOption('Market');
    await amount(page).fill('10');
    await submit(page, 'Buy').click();
    await page
      .getByText(/^Filled at/)
      .first()
      .waitFor();
    const { orders } = await account(page);
    expect(
      'a trade after midnight has the new day',
      orders[0].when === '2026-12-24',
      orders[0]
    );
    expect(
      "and the seed's count back from it",
      orders[1].when === '2026-12-24' && orders[2].when === '2026-12-23',
      orders.slice(1, 3)
    );
    const last = async range => {
      await page
        .getByRole('radio', { name: range, exact: true })
        .check({ force: true });
      await page.getByText(`Candles, ${range} each`).waitFor();
      return page
        .getByRole('table', { name: /^Brightmoth price/ })
        .locator('tbody tr')
        .last()
        .locator('th, td')
        .first()
        .textContent();
    };
    const [day, hour] = [await last('1D'), await last('1h')];
    expect('the days end on it', day === 'Dec 24', day);
    expect('and so do the hours', hour === 'Dec 24, 12 AM', hour);
    // Three weeks on, the visitor's own keeps its day and the seed moves up.
    await page.clock.setFixedTime(new Date('2027-01-14T17:00:00Z'));
    const later = (await account(page)).orders;
    expect(
      'weeks later an own order keeps its day',
      later[0].when === '2026-12-24' && later[1].when === '2027-01-14',
      later.slice(0, 2)
    );
    await page.context().close();
  },

  async 'the-clock-pauses'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/markets');
    const cells = () => page.locator('tbody').first().innerText();
    const first = await cells();
    expect(
      'the prices move',
      await settles(async () => (await cells()) !== first)
    );
    await page.getByRole('button', { name: /Live/ }).click();
    const paused = await cells();
    await page.waitForTimeout(6000);
    expect('and stop when paused', (await cells()) === paused);
    await page.reload();
    const live = page.getByRole('button', { name: /Live/ });
    await live.waitFor();
    expect(
      'and are still paused after a reload',
      (await live.getAttribute('aria-pressed')) === 'false'
    );
  },

  async 'a-deposit-arrives'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const before = await account(page);
    await open(page, app, '/app/wallets');
    await page.getByRole('link', { name: 'Deposit Demo Dollar' }).click();
    const field = page.getByRole('textbox', { name: /^Amount/ });
    await field.fill('20000');
    await page.getByRole('button', { name: /^Pretend/ }).click();
    await page.getByText('One deposit brings $10,000 at most.').waitFor();
    await field.fill('500');
    await page.getByRole('button', { name: 'Pretend $500.00 arrived' }).click();
    await page.getByText('$500.00 arrived.', { exact: true }).waitFor();
    await page.getByRole('radio', { name: 'Coins' }).click();
    await page.getByLabel('Coin', { exact: true }).selectOption('SRRL');
    await page.getByText('demo-srrl-casey', { exact: false }).waitFor();
    await page
      .getByRole('button', { name: 'Pretend 300 SRRL arrived' })
      .click();
    await page.getByText('300 SRRL arrived.', { exact: true }).waitFor();
    const after = await account(page);
    expect('the dollars arrive', after.cash === before.cash + 500);
    expect('and the coins', after.coins.SRRL === before.coins.SRRL + 300);
    expect(
      'the newest deposit is the first listed',
      after.moves[0].symbol === 'SRRL' && after.moves[1].amount === 500
    );
    await page.close();
  },

  // On a phone the button is a screen away from the fields and the page's top.
  async 'a-phone-shows-what-the-button-did'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 320);
    await page.setViewportSize({ width: 320, height: 640 });
    const shown = part =>
      part.evaluate(node => {
        const { top, bottom } = node.getBoundingClientRect();
        return top >= 0 && bottom <= window.innerHeight;
      });
    await open(page, app, '/app/withdraw?coin=BMTH');
    const check = page.getByRole('button', { name: 'Check it over' });
    await check.click();
    const problem = words(page, 'Enter an amount over zero.');
    await problem.waitFor();
    expect('what stops it is on screen', await settles(() => shown(problem)));
    await amount(page).fill('100');
    await check.click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    // Longer than anyone's balance: each number is still on one line.
    for (const typed of ['1839.42', '12345.678']) {
      await amount(page).fill(typed);
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll('form dd span')]
          .filter(({ children }) => !children.length)
          .filter(node => {
            const { height } = node.getBoundingClientRect();
            const line = parseFloat(window.getComputedStyle(node).lineHeight);
            return height > line * 1.5;
          })
          .map(node => node.textContent)
      );
      expect(`no number breaks in two with ${typed}`, !cut.length, cut);
    }
    await amount(page).fill('100');
    await check.click();
    await page.getByRole('button', { name: 'Send it' }).click();
    await confirm(page);
    const sent = page.getByText('100 BMTH is on its way.');
    await sent.waitFor();
    expect('and so is the word that it went', await settles(() => shown(sent)));
    await open(page, app, '/app/deposit?of=dollars');
    await amount(page).fill('999999999');
    await page.getByRole('button', { name: /^Pretend/ }).click();
    const most = words(page, /^One deposit brings/);
    await most.waitFor();
    expect("a deposit's too", await settles(() => shown(most)));
    expect(
      'and the field says it is wrong',
      (await amount(page).getAttribute('aria-invalid')) === 'true'
    );
    await page.close();
  },

  async 'a-withdrawal-waits-for-slow-figures'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const before = await account(page);
    await open(page, app, '/app/withdraw?coin=BMTH');
    const check = page.getByRole('button', { name: 'Check it over' });
    const dialog = page.getByRole('dialog');
    const send = dialog.getByRole('button', { name: 'Send it' });
    await amount(page).fill('100');
    await check.click();
    await send.click();
    await page.getByLabel('Your password').waitFor();
    // From here the page's own figures take two seconds to come back.
    await page.evaluate(() => {
      const real = window.fetch;
      window.fetch = async (...asked) => {
        const isAfter = Boolean(window.shown);
        const answer = await real(...asked);
        if (String(asked[0].url ?? asked[0]).endsWith('/exchange/account')) {
          await new Promise(done => setTimeout(done, 2000));
          window.landed = isAfter;
        }
        return answer;
      };
    });
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await dialog.waitFor({ state: 'detached' });
    await amount(page).fill('10');
    await check.click();
    await dialog.waitFor();
    expect(
      'a canceled check never comes back for the old amount',
      (await dialog.innerText()).includes('Send 10 BMTH?'),
      await dialog.innerText()
    );
    expect(
      'nor does the next one look sent before it is',
      await dialog.getByRole('button', { name: 'Cancel' }).isVisible()
    );
    await send.click();
    await page.getByLabel('Your password').waitFor();
    // Every dialog shown from here on, by its words.
    await page.evaluate(() => {
      window.shown = [];
      window.frees = [];
      new window.MutationObserver(() => {
        const words = document.querySelector('[role="dialog"]')?.textContent;
        if (words) window.shown.push(words);
        const [free] =
          /Free [\d,.]+ BMTH/.exec(document.body.textContent) ?? [];
        if (free !== window.frees.at(-1)) window.frees.push(free);
      }).observe(document.body, { subtree: true, childList: true });
    });
    await confirm(page);
    await page.getByText('10 BMTH is on its way.').waitFor();
    expect('the form is clear', (await amount(page).inputValue()) === '');
    const free = await page.getByText(/^Free .* BMTH/).innerText();
    expect(
      'over what is left, before the figures have loaded',
      free === 'Free 830 BMTH' && !(await page.evaluate(() => window.landed)),
      free
    );
    // What is typed while the figures load is the next one's.
    await amount(page).fill('50');
    await settles(() => page.evaluate(() => window.landed === true));
    await page.getByText(/^Free 830 BMTH/).waitFor();
    expect(
      'and what is typed next is kept',
      (await amount(page).inputValue()) === '50',
      await amount(page).inputValue()
    );
    // Two sent before the figures have loaded count from each other.
    await page.evaluate(() => {
      window.landed = false;
      window.frees = [];
    });
    await check.click();
    await send.click();
    await page.getByText('50 BMTH is on its way.').waitFor();
    await amount(page).fill('20');
    await check.click();
    await send.click();
    await page.getByText('20 BMTH is on its way.').waitFor();
    await settles(() => page.evaluate(() => window.landed === true));
    await page.getByText(/^Free 760 BMTH/).waitFor();
    const frees = await page.evaluate(() => window.frees);
    expect(
      'the balance only ever goes down as they go',
      frees.join() === 'Free 830 BMTH,Free 780 BMTH,Free 760 BMTH' ||
        frees.join() === 'Free 780 BMTH,Free 760 BMTH',
      frees
    );
    const shown = await page.evaluate(() => window.shown);
    expect(
      'a passed check never asks to send it again',
      !shown.some(words => words.includes('Send 10 BMTH?')),
      shown
    );
    expect(
      'and what goes is the amount on the page',
      (await account(page)).coins.BMTH === before.coins.BMTH - 80
    );
    await page.close();
  },

  async 'a-withdrawal-is-checked-and-sent'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const before = await account(page);
    await open(page, app, '/app/withdraw?coin=BMTH');
    const check = page.getByRole('button', { name: 'Check it over' });
    await amount(page).fill('100');
    await page.getByText('A new address').click();
    const to = page.getByLabel('Made-up address');
    // Shaped like a real one, though it's nobody's.
    await to.fill(`0x${'0'.repeat(40)}`);
    await check.click();
    await words(page, /A real address is never taken here/).waitFor();
    expect(
      'an address that is not a demo one goes no further',
      (await page.getByRole('dialog').count()) === 0
    );
    await to.fill('demo-bmth-a-friend-of-mine');
    await check.click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('99.75 BMTH').waitFor();
    await dialog.getByRole('button', { name: 'Send it' }).click();
    await page.getByLabel('Your password').waitFor();
    // Turned away at the check, it goes back to the form as it was.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await dialog.waitFor({ state: 'detached' });
    expect(
      'nothing leaves without the check',
      JSON.stringify(await account(page)) === JSON.stringify(before)
    );
    expect(
      'and the form keeps what it had',
      page.url().endsWith('/app/withdraw?coin=BMTH') &&
        (await amount(page).inputValue()) === '100' &&
        (await to.inputValue()) === 'demo-bmth-a-friend-of-mine'
    );
    await check.click();
    await dialog.getByRole('button', { name: 'Send it' }).click();
    await page.getByLabel('Your password').fill('not-the-password');
    await page
      .getByRole('button', { name: 'Confirm with your password' })
      .click();
    await dialog.getByRole('alert').waitFor();
    expect(
      'nor with the wrong password',
      JSON.stringify(await account(page)) === JSON.stringify(before)
    );
    await confirm(page);
    await page.getByText('100 BMTH is on its way.').waitFor();
    const after = await account(page);
    expect(
      'what is sent leaves, its fee with it',
      after.coins.BMTH === before.coins.BMTH - 100 &&
        after.moves[0].fee === 0.25,
      after.moves[0]
    );
    // What it was worth counts against the day, before the fee.
    const { worth } = after.moves[0];
    expect(
      "today's limit counts all of it",
      await settles(async () =>
        (await page.getByText(/ sent today$/).innerText()).startsWith(
          `$${worth.toFixed(2)} of $5,000`
        )
      ),
      worth
    );
    await amount(page).fill('740');
    await check.click();
    // 740 are free and worth under the limit alone, but not with today's.
    const over = 740 * (worth / 100) + worth > 5000;
    expect(
      'the day has a limit',
      !over || (await page.getByText(/That goes over the \$5,000/).count()) > 0,
      worth
    );
    await open(page, app, '/app/history');
    const row = page.getByRole('row').nth(1);
    expect(
      'the history says it is on its way',
      /Withdrew[^]*demo-bmth-a-friend-of-mine[^]*On its way/.test(
        await row.innerText()
      ),
      await row.innerText()
    );
    await page.close();
  },

  async 'another-coin-keeps-the-focus'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/withdraw?coin=BMTH');
    await page.getByRole('button', { name: 'Check it over' }).click();
    // Said out loud, since the focus stays on the button.
    await page
      .getByRole('status')
      .getByText('Enter an amount over zero.')
      .waitFor({ state: 'attached' });
    await amount(page).fill('100');
    const coin = page.getByLabel('Coin', { exact: true });
    await coin.focus();
    await coin.selectOption('FNNL');
    await page.getByText('Free 1.25 FNNL').waitFor();
    expect(
      'the list that picked it still has the focus',
      await coin.evaluate(select => select === document.activeElement)
    );
    expect(
      'and the amount starts again',
      (await amount(page).inputValue()) === ''
    );
    await page.close();
  },

  // The hour the clocks skip has no candles, and the one they repeat has two
  // names.
  async 'no-two-candles-share-a-time'({ browser, app, expect }) {
    for (const at of ['2027-03-14T16:00:00Z', '2027-11-07T17:00:00Z']) {
      const page = await signedIn(browser, app, 1280, {
        at,
        timezoneId: 'America/New_York',
      });
      await open(page, app, '/app/trade/BMTH');
      for (const range of ['15m', '1h']) {
        await page
          .getByRole('radio', { name: range, exact: true })
          .check({ force: true });
        await page.getByText(`Candles, ${range} each`).waitFor();
        const times = await page
          .getByRole('table', { name: /^Brightmoth price/ })
          .locator('tbody tr')
          .evaluateAll(rows =>
            rows.map(({ cells }) => cells[0].textContent.trim())
          );
        const twice = times.filter((time, i) => times.indexOf(time) !== i);
        expect(
          `${range} candles have a time each on ${at.slice(0, 10)}`,
          times.length > 40 && twice.length === 0,
          twice
        );
      }
      await page.context().close();
    }
  },

  // The page checks first, and the mock checks again.
  async 'the-mock-refuses-what-the-page-would'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const before = await account(page);
    const send = (path, move) =>
      page.evaluate(
        async ([to, body]) =>
          (
            await fetch(`/api/exchange/${to}`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            })
          ).status,
        [path, move]
      );
    const to = 'demo-bmth-drawer';
    const bank = 'My demo bank account';
    for (const [what, path, move] of [
      [
        'more than is free',
        'withdraw',
        { symbol: 'BMTH', amount: 841, to, price: 1 },
      ],
      [
        'more than a day allows',
        'withdraw',
        { symbol: 'BMTH', amount: 500, to, price: 11 },
      ],
      [
        'an address of another coin',
        'withdraw',
        { symbol: 'SRRL', amount: 1, to, price: 1 },
      ],
      [
        'dollars to anywhere else',
        'withdraw',
        { symbol: 'DDLR', amount: 1, to },
      ],
      [
        'what an order holds',
        'withdraw',
        { symbol: 'DDLR', amount: before.cash, to: bank },
      ],
      [
        'nothing at all',
        'withdraw',
        { symbol: 'BMTH', amount: 0, to, price: 1 },
      ],
      ['a coin nobody lists', 'deposit', { symbol: 'NOPE', price: 1 }],
      ['too many dollars', 'deposit', { symbol: 'DDLR', amount: 10001 }],
    ])
      expect(`${what} is refused`, (await send(path, move)) === 400);
    expect(
      'and so is one with no check that it is the owner',
      (await send('withdraw', { symbol: 'BMTH', amount: 1, to, price: 1 })) ===
        403
    );
    expect(
      'and nothing moved',
      JSON.stringify(await account(page)) === JSON.stringify(before)
    );
    await page.close();
  },

  async 'the-history-narrows-and-saves'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/history');
    const rows = () => page.locator('tbody tr').count();
    const recent = await rows();
    await page.getByLabel('When', { exact: true }).selectOption('All dates');
    expect(
      'all dates has more',
      await settles(async () => (await rows()) > recent)
    );
    await page.getByLabel('What', { exact: true }).selectOption('Withdrawals');
    await page.getByLabel('Coin', { exact: true }).selectOption('Saltlight');
    expect(
      'one withdrawal of Saltlight',
      await settles(async () => (await rows()) === 1)
    );
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save as a CSV file' }).click(),
    ]);
    let text = '';
    for await (const chunk of await download.createReadStream()) text += chunk;
    const lines = text.split('\r\n');
    expect(
      'the file holds what the page shows',
      lines.length === 2 &&
        lines[0] === '"Day","What","Detail","Amount","Status"' &&
        lines[1].includes('400 SLLT'),
      text
    );
    expect(
      'and no cell a spreadsheet would work out',
      !/(^|,)"[=+@-]/m.test(text),
      text
    );
    await page.getByLabel('What', { exact: true }).selectOption('Cashback');
    await page.getByText(/Nothing like that here/).waitFor();
    await page.close();
  },

  async 'the-card-comparison-works-out-a-year'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/card/compare');
    const card = name => page.getByRole('article', { name, exact: true });
    const names = ['Comettrail card', 'Short Tail', 'Long Tail'];
    const read = async () =>
      Object.fromEntries(
        await Promise.all(
          names.map(async name => [
            name,
            (await card(name).innerText()).replace(/\s+/g, ' '),
          ])
        )
      );
    const first = await read();
    // $300 of groceries, $200 out and $400 on the rest, twelve times over.
    expect('2% on all of it', first['Comettrail card'].includes('$216.00'));
    expect(
      '4% on two and 1% on the rest',
      first['Short Tail'].includes('$288.00')
    );
    expect('3% less twelve fees', first['Long Tail'].includes('$252.00'));
    expect(
      'the most back is marked, once',
      names.filter(name => first[name].includes('ost back')).join() ===
        'Short Tail',
      first
    );
    for (const name of ['Groceries', 'Going out'])
      await page.getByRole('slider', { name }).press('Home');
    const rest = page.getByRole('slider', { name: 'Everything else' });
    for (let at = 0; at < 20; at++) await rest.press('ArrowRight');
    const tied = await read();
    expect(
      'two that come out the same share the mark',
      ['Comettrail card', 'Long Tail'].every(
        name =>
          tied[name].includes('$144.00') &&
          tied[name].includes('Joint most back')
      ) && !tied['Short Tail'].includes('ost back'),
      tied
    );
    await open(page, app, '/fees');
    for (const [name, fee] of [
      ['Having the Comettrail card', 'Free'],
      ['Having the Long Tail card', '$6\u00a0a\u00a0month'],
    ])
      expect(
        `the fees page says what ${name} costs`,
        (await page.getByRole('row', { name }).innerText()).includes(fee)
      );
    await page.close();
  },

  async 'a-card-is-applied-for'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const before = await account(page);
    await open(page, app, '/card/compare');
    await page.getByRole('link', { name: 'Apply for Long Tail' }).click();
    const next = page.getByRole('button', { name: 'Continue' });
    // The card picked is the one chosen.
    await page
      .getByRole('radio', { name: /^Long Tail/, checked: true })
      .waitFor({ state: 'attached' });
    expect(
      'and the address lets go of it',
      await settles(() => !new URL(page.url()).search)
    );
    // Each time the page draws the form anew it writes the draft again.
    const draws = await page.evaluate(async () => {
      let count = 0;
      const watch = new window.MutationObserver(() => count++);
      watch.observe(document.querySelector('main'), {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...entry) {
        count++;
        return write.apply(this, entry);
      };
      await new Promise(done => setTimeout(done, 500));
      Storage.prototype.setItem = write;
      watch.disconnect();
      return count;
    });
    expect('then the page rests', draws < 5, draws);
    await page.getByRole('link', { name: 'Card terms' }).click();
    expect(
      'and a link leaves it',
      await settles(() => new URL(page.url()).pathname === '/legal/card')
    );
    await page.goBack();
    await page.getByLabel('Pay me back in').selectOption('SRRL');
    const holder = page.getByLabel('Name on the card');
    await holder.fill('');
    await next.click();
    await page
      .getByText('Enter the name to print on the card')
      .first()
      .waitFor();
    await holder.fill('Casey Miller');
    await next.click();
    await page.getByRole('heading', { name: 'About you' }).waitFor();
    await next.click();
    await page.getByRole('heading', { name: 'Where should it go?' }).waitFor();
    // A half-filled form waits for a reload.
    await page.reload();
    await page.getByRole('heading', { name: 'Where should it go?' }).waitFor();
    await next.click();
    const terms = page.getByRole('heading', { name: 'What you agree to' });
    await terms.waitFor();
    const facts = await page.locator('main').innerText();
    expect(
      'the terms are the picked card and coin',
      facts.includes('3% on everything, in Sorrel') &&
        facts.includes('6 demo dollars a month'),
      facts
    );
    const agree = page.getByRole('checkbox', { name: /I agree/ });
    // The box is drawn over the real one, so its words are what is pressed.
    const tick = () => page.getByText('I agree to the card terms').click();
    await next.click();
    await page.getByText('Tick the box to agree').first().waitFor();
    expect(
      'the box says why it stops',
      await agree.evaluate(
        box =>
          box.getAttribute('aria-invalid') === 'true' &&
          /^Tick the box/.test(
            document.getElementById(box.getAttribute('aria-describedby'))
              .textContent
          )
      )
    );
    // Reading them in full loses nothing.
    await page.getByRole('link', { name: 'Read the card terms' }).click();
    await page.getByRole('heading', { name: 'Card terms' }).waitFor();
    await page.goBack();
    await terms.waitFor();
    await tick();
    await next.click();
    await page.getByRole('heading', { name: 'Is this right?' }).waitFor();
    const words = await page.locator('main').innerText();
    expect(
      'the last step has every answer',
      ['Long Tail', 'Sorrel', 'Casey Miller', 'Pellbrook'].every(word =>
        words.includes(word)
      )
    );
    // Another card's link, with the draft still there, picks that card.
    await open(page, app, '/card/apply?card=short-tail');
    await terms.waitFor();
    await page.locator('main').getByText('Short Tail').first().waitFor();
    expect('whose terms it asks about again', !(await agree.isChecked()));
    await open(page, app, '/card/apply?card=long-tail');
    await terms.waitFor();
    await page.locator('main').getByText('Long Tail').first().waitFor();
    expect('and the first one is still agreed to', await agree.isChecked());
    await next.click();
    expect(
      'the mock refuses one that has not agreed',
      (await page.evaluate(
        async () =>
          (
            await fetch('/api/exchange/apply', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                card: 'long-tail',
                coin: 'SRRL',
                name: 'Casey Miller',
              }),
            })
          ).status
      )) === 400
    );
    await page.getByRole('button', { name: 'Send the application' }).click();
    await page
      .getByRole('heading', { name: 'Your Long Tail is approved' })
      .waitFor();
    expect(
      'and the account keeps the card it has',
      JSON.stringify(await account(page)) === JSON.stringify(before)
    );
    await page.close();
  },

  async 'the-card-keeps-its-limits'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const dialog = page.getByRole('dialog', { name: 'Spending limits' });
    const save = dialog.getByRole('button', { name: 'Save limits' });
    await page.getByRole('button', { name: 'Change the limits' }).click();
    await dialog.getByLabel('One purchase').fill('2500');
    await save.click();
    await dialog.getByText("That's over the month's limit").waitFor();
    await dialog.getByLabel('One purchase').fill('750');
    await dialog.getByLabel('Cash a day').fill('0');
    await save.click();
    await dialog.waitFor({ state: 'detached' });
    const cash = page.getByRole('checkbox', { name: 'Cash machines' });
    const saved = (await account(page)).limits;
    expect(
      'the limits are saved, and no cash turns cash machines off',
      saved.perPurchase === 750 &&
        saved.cashDay === 0 &&
        !(await cash.isChecked()),
      saved
    );
    await cash.press('Space');
    await page.getByText('Up to $200').waitFor();
    await page.getByRole('checkbox', { name: 'Online shops' }).press('Space');
    expect(
      'a switch is saved',
      await settles(async () => !(await account(page)).works.online)
    );
    await page.getByText('In another country', { exact: true }).click();
    expect(
      'and so is one flipped by its words',
      await settles(async () => (await account(page)).works.abroad)
    );
    const refused = await page.evaluate(async () => {
      const send = (path, body) =>
        fetch(`/api/exchange/card/${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }).then(({ status }) => status);
      return [
        await send('limits', { monthly: 300, perPurchase: 400, cashDay: 0 }),
        await send('limits', { monthly: 9000, perPurchase: 400, cashDay: 0 }),
        await send('works', { place: 'space', on: true }),
        await send('replace', { reason: 'bored', speed: 'post' }),
      ];
    });
    expect(
      'and the mock refuses what the page would',
      refused.every(status => status === 400),
      refused
    );
    await page.close();
  },

  async 'a-card-is-replaced'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const replace = async (reason, speed) => {
      await page.getByRole('button', { name: 'Replace', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Replace the card' });
      await dialog.getByText(reason).click();
      await dialog.getByText(speed).click();
      await dialog.getByRole('button', { name: 'Replace card' }).click();
      await dialog.waitFor({ state: 'detached' });
    };
    await replace("It's damaged", 'By post');
    await page.getByText('Ending 0001, in 5 to 7 days.').waitFor();
    expect(
      'damaged, it keeps its number',
      (await account(page)).last4 === '0001'
    );
    // What it says of the old one follows the switch.
    const works = page.getByText('The old one works until it comes.');
    const isFrozen = page.getByText('The old one stays frozen');
    await works.waitFor();
    await page.getByText('Freeze the card').click();
    await isFrozen.waitFor();
    expect('a frozen one is never said to work', !(await works.isVisible()));
    await page.getByText('Freeze the card').click();
    await works.waitFor();
    await replace("It's lost or stolen", 'By courier');
    await page.getByText('Ending 0002, in 2 days.').waitFor();
    await page.getByRole('img', { name: /ending 0002$/ }).waitFor();
    const { last4, limits } = await account(page);
    expect(
      'lost, it gets a new one and keeps its limits',
      last4 === '0002' && limits.monthly === 2000,
      last4
    );
    await page.close();
  },

  // One rule, in each place the choice is made, and in what the mock keeps.
  async 'the-virtual-card-goes-with-the-main-one'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const dialog = page.getByRole('dialog');
    const press = name =>
      page.getByRole('button', { name, exact: true }).click();
    const freeze = on =>
      page.evaluate(
        frozen =>
          fetch('/api/exchange/card/freeze', {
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
              await fetch('/api/exchange/card/number', { method: 'POST' })
            ).json()
          ).number
      );
    const works = page.getByText('The virtual card works in the meantime.');
    await page.getByText('Freezing it stops the virtual card too.').waitFor();
    await press('Change the limits');
    await dialog
      .getByText(/^These limits count the card and the virtual card together\./)
      .waitFor();
    await press('Cancel');
    await press('Show the virtual card');
    await confirm(page);
    await dialog.getByText('Security code').waitFor();
    await press('Hide now');
    await dialog.waitFor({ state: 'detached' });
    const number = await shown();
    await freeze(true);
    await open(page, app, '/app/card');
    await page.getByText('The virtual card is frozen with it.').waitFor();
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
      (await replace("It's lost or stolen")) === 1
    );
    await works.waitFor();
    const kept = await shown();
    expect(
      'and the virtual one has the number it had',
      kept.startsWith('0000 0000 0000 ') && kept === number,
      kept
    );
    await page.evaluate(() =>
      fetch('/api/exchange/card/works', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ place: 'online', on: false }),
      })
    );
    await open(page, app, '/app/card');
    await page.getByText('Ending 0002, in').waitFor();
    expect(
      'nor is it said to work with online shops off',
      (await works.count()) === 0
    );
    await page.close();
  },

  // A notice opens other countries for a trip, and says so only when it does.
  async 'a-trip-opens-other-countries'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280, {
      at: '2026-12-24T12:00Z',
      timezoneId: 'UTC',
    });
    await open(page, app, '/app/card');
    const travel = page.getByRole('button', { name: 'Travel', exact: true });
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    const row = page.getByRole('status').filter({ hasText: 'Traveling' });
    const save = trip.getByRole('button', { name: 'Save the notice' });
    const go = async country => {
      await trip.getByRole('combobox').first().fill(country);
      await page.keyboard.press('Enter');
    };
    const days = async (from, to) => {
      await trip.getByLabel('Start date').fill(from);
      await trip.getByLabel('End date').fill(to);
      await trip.getByLabel('End date').press('Tab');
    };
    await travel.click();
    expect(
      'with nothing saved, there is nothing to remove',
      (await trip
        .getByRole('button', { name: /Remove the notice/ })
        .count()) === 0
    );
    await save.click();
    await trip.getByText("Say where you're going.").waitFor();
    await go('Portugal');
    await days('12/01/2026', '12/20/2026');
    await save.click();
    await trip.getByText('That trip is over.').waitFor();
    await days('12/24/2026', '12/26/2026');
    await save.click();
    await trip.waitFor({ state: 'detached' });
    const words = async () => (await row.innerText()).replace(/\s+/g, ' ');
    expect(
      'other countries are off, so it opens these',
      (await words()).includes('Traveling: Portugal') &&
        (await words()).includes(
          'Dec 24 to Dec 26. The card works there on those days, though other countries are off.'
        ),
      await words()
    );
    await page.getByText('In another country', { exact: true }).click();
    expect(
      'with them on it changes nothing, and says so',
      await settles(async () => (await words()).includes('needs no notice')),
      await words()
    );
    await page.getByText('Freeze the card').click();
    expect(
      'and a frozen card works nowhere',
      await settles(async () => (await words()).includes("won't work there")),
      await words()
    );
    await page.getByText('Freeze the card').click();
    await settles(async () => !(await account(page)).frozen);
    // The dialog opens on what's saved, to change it.
    await travel.click();
    expect(
      'the saved trip is there to change',
      (await trip.getByLabel('Start date').inputValue()) === '12/24/2026' &&
        (await trip.getByLabel('End date').inputValue()) === '12/26/2026' &&
        (await trip.getByText('Portugal').first().isVisible())
    );
    // Typed, with no Enter after it.
    await trip.getByRole('combobox').first().fill('Morocco');
    await save.click();
    await trip.waitFor({ state: 'detached' });
    const { travel: kept } = await account(page);
    expect(
      'and saving changes that one',
      JSON.stringify(kept) ===
        JSON.stringify({
          countries: ['Portugal', 'Morocco'],
          from: '2026-12-24',
          to: '2026-12-26',
        }),
      kept
    );
    // Two minutes over the last midnight, with no reload.
    await page.context().clock.setFixedTime(new Date('2026-12-26T23:59:00Z'));
    await page.waitForTimeout(11_000);
    expect('it lasts through its last day', await row.isVisible());
    await page.context().clock.setFixedTime(new Date('2026-12-27T00:01:00Z'));
    await row.waitFor({ state: 'detached', timeout: 20_000 });
    expect('and is gone after it, on a page left open', true);
    await page.context().close();
  },

  // The twelfth country is the last, and the field says why.
  async 'a-trip-takes-twelve-countries'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    await page.getByRole('button', { name: 'Travel', exact: true }).click();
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

  async 'a-trip-can-be-taken-back'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await page.evaluate(async () => {
      const next = `${new Date().getFullYear() + 2}`;
      await fetch('/api/exchange/card/travel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          countries: ['Iceland'],
          from: `${next}-12-09`,
          to: `${next}-12-20`,
        }),
      });
    });
    await open(page, app, '/app/card');
    const row = page.getByRole('status').filter({ hasText: 'Traveling' });
    const year = new Date().getFullYear() + 1;
    await row.waitFor();
    const text = (await row.innerText()).replace(/\s+/g, ' ');
    expect(
      'a trip most of a year off or more says its year',
      text.includes(`Dec 9, ${year + 1} to Dec 20, ${year + 1}.`),
      text
    );
    await page.getByRole('button', { name: 'Travel', exact: true }).click();
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    await trip.getByRole('button', { name: 'Remove the notice' }).click();
    await trip.waitFor({ state: 'detached' });
    expect(
      'removing it takes it off the page and the card',
      !(await row.isVisible()) && !(await account(page)).travel
    );
    const refused = await page.evaluate(async () => {
      const statuses = [];
      for (const notice of [
        { countries: [], from: '2099-01-09', to: '2099-01-20' },
        {
          countries: Array.from({ length: 13 }, (_, at) => `Place ${at}`),
          from: '2099-01-09',
          to: '2099-01-20',
        },
        { countries: ['I'.repeat(41)], from: '2099-01-09', to: '2099-01-20' },
        { countries: 'Iceland', from: '2099-01-09', to: '2099-01-20' },
        { countries: ['Iceland'], from: '2099-02-30', to: '2099-03-01' },
        { countries: ['Iceland'], from: '01/09/2099', to: '01/20/2099' },
        { countries: ['Iceland'], from: '2099-01-20', to: '2099-01-09' },
        { countries: ['Iceland'], from: '2020-01-09', to: '2020-01-20' },
      ])
        statuses.push(
          (
            await fetch('/api/exchange/card/travel', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(notice),
            })
          ).status
        );
      return statuses;
    });
    expect(
      'and the mock refuses a trip that makes no sense',
      refused.every(status => status === 400),
      refused
    );
    await page.close();
  },

  // The number shows after a fresh check, for a minute, and leaves the page
  // with its dialog.
  async 'the-virtual-number-shows-for-a-minute'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const NUMBER = '0000 0000 0000 0900';
    const show = page.getByRole('button', { name: 'Show the virtual card' });
    const dialog = page.getByRole('dialog', { name: 'The virtual card' });
    const isGone = async () => !(await page.content()).includes(NUMBER);
    await show.click();
    await page.getByLabel('Your password').waitFor();
    expect('no number before the check', await isGone());
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Cancel' })
      .click();
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await show.click();
    await confirm(page);
    await dialog.getByText(NUMBER).first().waitFor();
    const names = await dialog
      .getByRole('button', { name: /^Copy/ })
      .evaluateAll(all => all.map(one => one.getAttribute('aria-label')));
    expect(
      'each part has a copy button of its own name',
      names.join() ===
        'Copy the card number,Copy the expiry date,Copy the security code',
      names
    );
    await dialog.getByRole('button', { name: 'Copy the card number' }).click();
    expect(
      'a copy is said aloud',
      await settles(
        async () =>
          (await dialog
            .getByRole('status')
            .filter({ hasText: /cop(y|ied)/i })
            .count()) > 0
      )
    );
    expect(
      'and the seconds are not',
      await dialog
        .getByText(/^Hides in 0:\d\d$/)
        .evaluate(
          node =>
            node.getAttribute('role') === 'timer' &&
            !node.closest(
              '[aria-live="polite"], [aria-live="assertive"], [role="status"], [role="alert"]'
            )
        )
    );
    await dialog.getByRole('button', { name: 'Hide now' }).click();
    await dialog.waitFor({ state: 'detached' });
    expect('hiding it takes the number off the page', await isGone());
    // The check still holds, so the number comes at once.
    await show.click();
    await dialog.waitFor();
    // The clock goes on while the timer is held back, as with a laptop asleep.
    const later = seconds =>
      page.evaluate(by => {
        const real = Date.now;
        Date.now = () => real() + by * 1000;
      }, seconds);
    await later(-3600);
    await dialog.getByText(/^Hides in 0:5[0-8]$/).waitFor();
    expect('a clock set back gives it no longer', true);
    await later(3640);
    await dialog.getByText(/^Hides in 0:[01]\d$/).waitFor();
    expect('it counts down with the number up', !(await isGone()));
    await later(30);
    await page.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange'))
    );
    await dialog.waitFor({ state: 'detached' });
    expect('then hides itself, number and all', await isGone());
    await page.close();
  },

  // Back to the coin before, with the check still asking about this one.
  async 'another-coin-asks-from-the-start'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const before = await account(page);
    await open(page, app, '/app/withdraw?coin=SRRL');
    await page
      .getByRole('link', { name: 'Withdraw', exact: true })
      .first()
      .click();
    await page.waitForURL(/\/app\/withdraw$/);
    // The first coin on the list, once the page has moved to it.
    await page.getByText(/^Free .* BMTH/).waitFor();
    const check = page.getByRole('button', { name: 'Check it over' });
    const dialog = page.getByRole('dialog');
    await amount(page).fill('0.01');
    await check.click();
    await dialog.getByRole('button', { name: 'Send it' }).click();
    await page.getByLabel('Your password').waitFor();
    await page.goBack();
    await page.waitForURL(/coin=SRRL$/);
    await page.getByText(/^Free .* SRRL/).waitFor();
    await dialog.waitFor({ state: 'detached' });
    await amount(page).fill('7');
    await check.click();
    await dialog.waitFor();
    expect(
      'it reads the new one back, and sends nothing yet',
      (await dialog.innerText()).includes('Send 7 SRRL?') &&
        JSON.stringify(await account(page)) === JSON.stringify(before),
      await dialog.innerText()
    );
    await page.close();
  },

  // An order that fills loads the page again, under whatever is open on it.
  async 'a-dialog-outlasts-an-order-that-fills'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    // Bid over the price there is, so it fills as soon as the page knows of it.
    const bid = async () => {
      const { id } = await page.evaluate(async () => {
        const sent = await fetch('/api/exchange/orders', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            symbol: 'BMTH',
            side: 'buy',
            type: 'Limit',
            amount: 0.01,
            price: 900,
            market: 1000,
          }),
        });
        return (await sent.json()).order;
      });
      return id;
    };
    const filled = async id => {
      const isFilled = await settles(
        async () =>
          (await account(page)).orders.find(order => order.id === id)
            ?.status === 'filled'
      );
      // Time for the page to load again after it.
      await page.waitForTimeout(1500);
      return isFilled;
    };
    const password = page.getByLabel('Your password');
    const number = page.getByRole('dialog', { name: 'The virtual card' });
    await open(page, app, '/app/withdraw');
    await amount(page).fill('100');
    await page.getByRole('button', { name: 'Check it over' }).click();
    let id = await bid();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Send it' })
      .click();
    await password.fill('half a pass');
    expect(
      'a withdrawal goes on asking who it is',
      (await filled(id)) &&
        (await password.count()) === 1 &&
        (await password.inputValue()) === 'half a pass'
    );
    await open(page, app, '/app/card');
    id = await bid();
    await page.getByRole('button', { name: 'Show the virtual card' }).click();
    await password.fill('half a pass');
    expect(
      'the check stays, with what was typed',
      (await filled(id)) &&
        (await password.count()) === 1 &&
        (await password.inputValue()) === 'half a pass'
    );
    id = await bid();
    await confirm(page);
    await number.waitFor();
    expect(
      'and so does the number',
      (await filled(id)) && (await number.count()) === 1
    );
    await page.close();
  },

  // The shop's name wraps, never the amount, and neither runs into the other.
  async 'cashback-stays-on-one-line'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, app, '/app/card');
      const amounts = page.getByText(/^\+[\d.]+ [A-Z]{4}$/);
      await amounts.first().waitFor();
      const rows = await amounts.evaluateAll(all =>
        all.map(amount => {
          let row = amount;
          while (!row.querySelector('p')) row = row.parentElement;
          const words = row.querySelector('p').parentElement;
          return {
            text: amount.textContent,
            lines: Math.round(
              amount.getBoundingClientRect().height /
                parseFloat(getComputedStyle(amount).lineHeight)
            ),
            over: words.scrollWidth - words.clientWidth,
          };
        })
      );
      expect(
        `each amount is on one line, ${width}`,
        rows.length === 4 && rows.every(({ lines }) => lines === 1),
        rows
      );
      expect(
        `and clear of the shop's name, ${width}`,
        rows.every(({ over }) => over <= 0),
        rows
      );
    }
    await page.close();
  },

  async 'the-card-panel-reads-in-both-themes'({ browser, app, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ colorScheme });
      await open(page, app, '/');
      const ratio = await page.locator('#card-title').evaluate(title => {
        const light = color => {
          const [r, g, b] = color.match(/[\d.]+/g).map(part => {
            const c = part / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const [high, low] = [
          light(getComputedStyle(title).color),
          light(getComputedStyle(title.closest('.box')).backgroundColor),
        ].sort((a, b) => b - a);
        return (high + 0.05) / (low + 0.05);
      });
      expect(`its title reads in ${colorScheme}`, ratio >= 4.5, ratio);
    }
  },

  // The public ticket's sum is the one the app's own ticket does.
  async 'a-coin-page-leads-to-its-market'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/');
    await page
      .getByRole('table', { name: 'Invented coins' })
      .getByRole('link', { name: /^Sorrel/ })
      .click();
    await page.getByRole('heading', { level: 1, name: 'Sorrel' }).waitFor();
    expect('the markets table opens it', page.url().endsWith('/coins/SRRL'));
    await page.getByRole('button', { name: /Live/ }).click();
    const form = page.getByRole('form', { name: 'What Sorrel costs' });
    const line = name =>
      form
        .locator('dl')
        .evaluate(
          (list, term) =>
            [...list.querySelectorAll('dt')]
              .find(dt => dt.textContent.startsWith(term))
              ?.parentElement.querySelector('dd').textContent,
          name
        );
    const number = text => Number(text.replace(/[^\d.]/g, ''));
    await form.getByRole('textbox').fill('1,000');
    const price = number(await line('Price'));
    const got = number(await line('You get'));
    expect(
      'the fee comes out of what is paid',
      Math.abs(got * price * 1.001 - 1000) < 0.01,
      { price, got }
    );
    await form.getByRole('radio', { name: 'Sell' }).check({ force: true });
    expect(
      'and out of what a sale brings',
      number(await line('You get')) === 999,
      await line('You get')
    );
    await form.getByRole('textbox').fill('1,0');
    await form.getByText('Enter an amount over zero.').waitFor();
    await form.getByRole('button', { name: 'Sign in to trade' }).click();
    await page.waitForURL(/sign-in/);
    expect(
      'signing in goes on to its market',
      decodeURIComponent(page.url()).includes('/app/trade/SRRL'),
      page.url()
    );
    await page.goto(`${app}/coins/NOPE`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    expect(
      'a coin that is not listed is not found',
      (await page.getByText(/not found|not listed|404/i).count()) > 0
    );
    await page.close();
  },

  async 'a-coin-is-worth-what-its-page-says'({ browser, app, expect }) {
    const page = await browser.newPage();
    const size = { M: 1e6, B: 1e9 };
    const read = text =>
      Number(text.match(/[\d.]+/)[0]) * size[text.match(/[MB]/)[0]];
    for (const symbol of ['BMTH', 'FNNL', 'SRRL', 'MPTL', 'PDLS', 'SLLT']) {
      await open(page, app, `/coins/${symbol}`);
      const figure = label =>
        page
          .getByText(label, { exact: true })
          .evaluate(node => node.nextElementSibling.textContent);
      const price = Number(
        (
          await page.locator('dl').first().locator('dd').first().innerText()
        ).replace(/[^\d.]/g, '')
      );
      const cap = read(await figure('Market cap'));
      const all = read((await figure('In circulation')).split(' ')[0]);
      expect(
        `${symbol}'s market cap is its price times its coins`,
        Math.abs((price * all) / cap - 1) < 0.02,
        { price, all, cap }
      );
    }
    await page.close();
  },

  async 'every-help-page-opens-and-leads-on'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/help');
    const pages = await page
      .locator('#main a[href*="/help/"]')
      .evaluateAll(links => links.map(link => link.getAttribute('href')));
    expect(
      'the count it gives is the pages it lists',
      (await page.getByText(`${pages.length} short pages`).count()) === 1,
      pages.length
    );
    const leads = new Set();
    for (const path of pages) {
      await page.goto(new URL(path, `${app}/`).href);
      await page.getByRole('list', { name: 'Steps' }).waitFor();
      const lead = page.locator('article a.button');
      leads.add(await lead.getAttribute('href'));
      expect(
        `${path} takes a visitor to do it`,
        (await lead.count()) === 1 && (await lead.getAttribute('href')) !== '#'
      );
    }
    const session = await signedIn(browser, app);
    for (const path of leads) {
      // Signed in, the sign-up page sends a visitor on to the app.
      await session.goto(new URL(path, `${app}/`).href);
      await session.locator('h1').first().waitFor();
      expect(
        `${path} is a page`,
        !/not found/i.test(await session.locator('h1').first().innerText())
      );
    }
    await session.close();
    await page.goto(`${app}/help/nothing-here`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    expect(
      'a help page that is not there is not found',
      await settles(async () =>
        /not found/i.test(await page.locator('h1').first().innerText())
      )
    );
    await page.close();
  },

  async 'the-help-search-finds-a-page'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/help');
    await page.getByRole('button', { name: /Search help/ }).click();
    const field = page.getByRole('combobox');
    await field.fill('lost phone fingerprint');
    await field.fill('fingerprint');
    await page.getByRole('option', { name: /Add a passkey/ }).waitFor();
    await field.press('Enter');
    await page.waitForURL(/\/help\/|\/security/);
    expect(
      'the first result opens',
      page.url().endsWith('/help/add-a-passkey'),
      page.url()
    );
    await page.close();
  },

  // The kit has terms and a privacy page of its own at the same addresses.
  async 'the-legal-pages-are-the-exchange-s-own'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/sign-up');
    await page.getByRole('link', { name: 'terms of service' }).click();
    const tabs = page.getByRole('navigation', { name: 'Terms and notices' });
    await tabs.waitFor();
    for (const [tab, title] of [
      ['Privacy', 'Privacy policy'],
      ['Card', 'Card terms'],
      ['Risk', 'About risk'],
      ['Terms', 'Terms of service'],
    ]) {
      const link = tabs.getByRole('link', { name: tab, exact: true });
      await link.click();
      await page.getByRole('heading', { level: 1, name: title }).waitFor();
      expect(
        `${tab} says it is the page on show`,
        (await link.getAttribute('aria-current')) === 'page' &&
          (await tabs.locator('[aria-current]').count()) === 1
      );
    }
    await page.goto(`${app}/legal/privacy/`);
    expect(
      'an address with a slash at its end is the same page',
      (await page.locator('h1').first().innerText()) === 'Privacy policy'
    );
    await page.close();
  },

  async 'something-wrong-lands-on-what-to-do'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/help');
    await page.getByRole('link', { name: 'What to do first' }).click();
    await page
      .getByRole('heading', { level: 1, name: /more than a password/ })
      .waitFor();
    const top = () =>
      page
        .getByRole('heading', { name: 'If something looks wrong' })
        .evaluate(node => node.getBoundingClientRect().top);
    expect(
      'its steps are in view',
      await settles(async () => Math.abs(await top()) < 300),
      await top()
    );
    await page.close();
  },

  // Fennelcoin has the widest prices.
  async 'a-coin-chart-reads-whole'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/coins/FNNL');
    const chart = page.locator('figure').filter({
      has: page.getByRole('table', { name: /^Fennelcoin price/ }),
    });
    const prices = chart.locator('svg text').filter({ hasText: /^[\d,.]+$/ });
    for (const range of ['1D', '1W', '1M', '3M', '1Y']) {
      await page
        .getByRole('radio', { name: range, exact: true })
        .check({ force: true });
      await prices.first().waitFor();
      const over = await prices.evaluateAll(texts =>
        texts
          .filter(
            text =>
              text.getBoundingClientRect().right >
              text.closest('svg').getBoundingClientRect().right + 0.5
          )
          .map(text => text.textContent)
      );
      expect(`${range} cuts no price`, !over.length, over);
    }
    await page
      .getByRole('radio', { name: '1W', exact: true })
      .check({ force: true });
    const times = await chart
      .locator('table tbody tr')
      .evaluateAll(rows => rows.map(row => row.cells[0].textContent));
    expect(
      'no two points in a week share a time',
      times.length === 84 && new Set(times).size === 84,
      times.slice(0, 14)
    );
    await open(page, app, '/app/trade/FNNL');
    await page
      .getByRole('radio', { name: '4h', exact: true })
      .check({ force: true });
    const candles = await page
      .getByRole('table', { name: /^Fennelcoin price/ })
      .locator('tbody tr')
      .evaluateAll(rows => rows.map(row => row.cells[0].textContent));
    expect(
      "nor in the market's four-hour candles",
      candles.length === 42 && new Set(candles).size === 42,
      candles.slice(0, 7)
    );
    await page.close();
  },

  async 'the-fees-page-does-the-sum'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/fees');
    const box = page.getByRole('group', { name: 'What would it cost?' });
    const last = () => box.locator('dd').last().innerText();
    await box.getByRole('radio', { name: 'Sell' }).check({ force: true });
    expect('500 sold comes to 499.50', (await last()) === '$499.50');
    const slider = box.getByRole('slider', { name: 'You sell, worth' });
    await slider.focus();
    await slider.press('End');
    expect(
      'the slider moves it',
      await settles(async () => (await last()) === '$1,998.00'),
      await last()
    );
    await box.getByRole('radio', { name: 'Buy' }).check({ force: true });
    await box.getByLabel('Coin').selectOption('MPTL');
    expect(
      'and the coin picked is what comes back',
      (await last()).endsWith('MPTL'),
      await last()
    );
    await page.close();
  },

  async 'the-sign-in-art-fills-its-panel'({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await open(page, app, '/sign-in');
      const [art, panel] = await page.evaluate(() => {
        const svg = [...document.querySelectorAll('svg.bxs')].find(
          one => one.getBoundingClientRect().width > 0
        );
        return [svg, svg.closest('.hero')].map(
          one => one.getBoundingClientRect().width
        );
      });
      expect(`at ${width}px`, Math.abs(art - panel) < 2, [art, panel]);
      await page.close();
    }
  },

  async 'the-card-freezes-and-reset-undoes-it'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const freeze = page.getByLabel('Freeze the card');
    await freeze.focus();
    await freeze.press('Space');
    expect(
      'the card freezes',
      await settles(async () => (await account(page)).frozen)
    );
    await page.getByRole('button', { name: 'Reset the data' }).click();
    expect(
      'and Reset thaws it',
      await settles(async () => !(await account(page)).frozen)
    );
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
        await press('a[href$="/#markets"]', '/#markets');
        await page.waitForFunction(() => window.scrollY > 0);
        await page.waitForTimeout(300);
        const section = await page.evaluate(() => window.scrollY);
        expect(`the link goes to its section in ${type}`, section > 0, section);
        await leaveAt('the page is read on from there', section + 120);
        await press('a[href$="/sign-in"]', '/sign-in');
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
      log?.(`comettrail: ${name}`);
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
