/**
 * Oakfurrow in a real browser, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test oakfurrow`): every page
 * fits its window, a trade in dollars fills, selling the most leaves no share
 * behind, a trade the balance can't cover is refused, every market date is a
 * day the market opened, the art follows the theme, the clock pauses, and the
 * card and Reset. Each scenario starts in a browser context of its own.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, NodeFilter, window */

const WIDTHS = [320, 390, 768, 1024, 1280];
// The pages, each by its own heading. The page for an error has one too, so
// any heading at all says nothing.
const PUBLIC = {
  '/': 'Invest in invented companies from a single demo dollar.',
  '/stocks': 'Six companies that were never founded.',
  '/funds': 'A basket of companies, bought as one.',
  '/pricing': 'Trading is free. Pay only for more room around it.',
  '/card': 'Buy a coffee. Plant a sliver of a share.',
  '/apply': 'Open an account',
  '/research': 'Read about a company before you press Buy.',
  '/research/how-harrowgate-sells-an-arm': 'How Harrowgate sells an arm',
  '/help': 'How can we help?',
  '/help/buying-and-selling': 'Buying and selling',
  '/agreements': 'Agreements and disclosures',
};
const SIGNED_IN = {
  '/app': 'Portfolio',
  '/app/stocks': 'Stocks',
  '/app/stocks/HRWG': 'Harrowgate Robotics',
  '/app/stocks/OFKL': 'Even Keel',
  '/app/watchlists': 'Watchlists',
  '/app/activity': 'Activity',
  '/app/plan': 'Plan',
  '/app/transfers': 'Transfers',
  '/app/tax': 'Tax documents',
  '/app/card': 'Card',
};
/** The ones a scenario opens that aren't in the lists above. */
const OTHERS = {
  '/app/account/security': 'Security',
  '/sign-in': 'Sign in',
  '/forgot-password': 'Reset your password',
};
const HEADINGS = { ...PUBLIC, ...SIGNED_IN, ...OTHERS };

/** A page signed in as the demo's first account. */
async function signedIn(browser, app, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${app}/`);
  // The worker has the page a moment before the mock answers, and until then
  // the build answers with its own page.
  await settles(() =>
    page.evaluate(async () => {
      const { headers } = await fetch('/api/demo/accounts');
      return Boolean(headers.get('content-type')?.includes('json'));
    })
  );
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

/** Goes to a page and waits for it, and not for one it was sent on to. */
async function open(page, app, path, heading = HEADINGS[path]) {
  await page.goto(`${app}${path}`);
  const [, symbol] = path.match(/^\/app\/stocks\/(\w+)$/) ?? [];
  const own = heading
    ? page.getByRole('heading', { level: 1, name: heading, exact: true })
    : page.locator('.breadcrumb [aria-current="page"]', { hasText: symbol });
  await own.first().waitFor();
  const { pathname } = new URL(page.url());
  if (pathname !== path) throw new Error(`${path} went to ${pathname}`);
}

/** Waits until `read` answers true, and says whether it did. */
async function settles(read) {
  for (let tries = 0; tries < 80; tries++) {
    if (await read()) return true;
    await new Promise(done => setTimeout(done, 100));
  }
  return false;
}

/**
 * What the mock keeps, read back through its API. It holds "Dec" and "18" on
 * one line, and the tests write a plain space.
 */
const account = page =>
  page.evaluate(async () =>
    JSON.parse(
      (await (await fetch('/api/broker/account')).text()).replaceAll(
        '\u00a0',
        ' '
      )
    )
  );

const amount = page => page.getByRole('textbox', { name: /^Amount/ });
const submit = (page, side) =>
  page.getByRole('button', { name: new RegExp(`^${side} HRWG$`) });

/** The password of the account signed in, which the demo hands out. */
const password = page =>
  page.evaluate(async () => {
    const { accounts } = await (await fetch('/api/demo/accounts')).json();
    return accounts[0].password;
  });

/** Asks the mock to change something, and gives its answer. */
const ask = (page, path, asked) =>
  page.evaluate(
    async ([to, what]) => {
      const answer = await fetch(`/api/broker/${to}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(what),
      });
      return { status: answer.status, ...(await answer.json()) };
    },
    [path, asked]
  );

/** Says who it is, to the check that's asking. */
async function confirm(page) {
  await page.getByLabel('Your password').fill(await password(page));
  await page
    .getByRole('button', { name: 'Confirm with your password' })
    .click();
}

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    const fits = async (page, path, width) => {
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
    };
    for (const width of WIDTHS) {
      // Signed out, since the application sends a customer to the app.
      const visitor = await browser.newPage({
        viewport: { width, height: 900 },
      });
      for (const path of Object.keys(PUBLIC)) await fits(visitor, path, width);
      await visitor.close();
      const customer = await signedIn(browser, app, width);
      for (const path of ['/', ...Object.keys(SIGNED_IN)])
        await fits(customer, path, width);
      await customer.close();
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

  async 'a-trade-in-dollars-fills'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    const before = await account(page);
    await amount(page).fill('100');
    await submit(page, 'Buy').click();
    await page
      .getByText(/^Bought/)
      .first()
      .waitFor();
    const after = await account(page);
    const spent = before.cash - after.cash;
    expect('a hundred dollars go', spent > 99 && spent <= 100, spent);
    expect(
      'and part of a share arrives',
      after.holdings.HRWG.shares > before.holdings.HRWG.shares
    );
  },

  async 'selling-the-most-leaves-none'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    await page.getByRole('radio', { name: 'Sell' }).click();
    await page.getByRole('button', { name: 'Max', exact: true }).click();
    await submit(page, 'Sell').click();
    await page
      .getByText(/^Sold 12.5 HRWG/)
      .first()
      .waitFor();
    const { holdings } = await account(page);
    expect('no share is left over', !('HRWG' in holdings), holdings.HRWG);
  },

  async 'a-trade-over-the-balance-is-refused'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    const { trades } = await account(page);
    await amount(page).fill('999999');
    await submit(page, 'Buy').click();
    await page
      .getByText(/^The most you can buy is/)
      .first()
      .waitFor();
    expect(
      'no trade is made',
      (await account(page)).trades.length === trades.length
    );
    const status = await page.evaluate(async () => {
      const answer = await fetch('/api/broker/trades', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          symbol: 'HRWG',
          side: 'buy',
          shares: 9999,
          price: 180,
        }),
      });
      return answer.status;
    });
    expect('and the mock refuses one as well', status === 400, status);
  },

  // A screen reader hears a refusal each time Enter is pressed, and an order
  // placed, through a status line that is there before it says anything.
  async 'the-ticket-says-what-happened'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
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
      'and so is a trade that fills',
      await settles(async () => (await times('Bought')) === 1)
    );
  },

  async 'a-trade-under-a-cent-is-refused'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/PLQF');
    const { trades } = await account(page);
    await page.getByRole('radio', { name: 'Shares' }).focus();
    await page.keyboard.press('Space');
    await amount(page).fill('0.0001');
    await page.getByRole('button', { name: 'Buy PLQF' }).click();
    await page.getByText('That comes to less than a cent.').waitFor();
    const status = await page.evaluate(async () => {
      const answer = await fetch('/api/broker/trades', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          symbol: 'PLQF',
          side: 'buy',
          shares: 0.0001,
          price: 28.14,
        }),
      });
      return answer.status;
    });
    expect('the mock refuses it as well', status === 400, status);
    expect(
      'and no trade is made',
      (await account(page)).trades.length === trades.length
    );
  },

  async 'quick-picks-keep-the-last'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const cards = page.getByRole('radiogroup', { name: 'Rewards buy' });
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
      await settles(async () => (await account(page)).rewardsBuy === third)
    );
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => window.seen);
    expect(
      'and the choice never jumps back',
      seen.at(-1) === third && new Set(seen).size === seen.length,
      seen
    );
  },

  // A second press made while the first saves counts.
  async 'quick-presses-on-watch-all-count'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    await page.getByRole('button', { name: 'Watch', exact: true }).click();
    const before = (await account(page)).lists;
    const box = page.getByRole('checkbox', { name: before[0].name });
    await box.focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
    expect(
      'two presses leave the list as it was',
      !(await box.isChecked()) &&
        !(await account(page)).lists[0].symbols.includes('HRWG')
    );
    await page.keyboard.press('Space');
    expect(
      'and one more puts the stock in that list alone',
      await settles(async () => {
        const { lists } = await account(page);
        return (
          lists[0].symbols.includes('HRWG') &&
          lists
            .slice(1)
            .every(
              ({ symbols }, at) =>
                symbols.includes('HRWG') ===
                before[at + 1].symbols.includes('HRWG')
            )
        );
      })
    );
  },

  async 'the-watch-panel-keeps-a-margin'({ browser, app, expect }) {
    for (const width of [320, 390, 768, 1280]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/stocks/HRWG');
      await page.getByRole('button', { name: 'Watch', exact: true }).click();
      const panel = page.getByRole('dialog');
      await panel.waitFor();
      const { x, width: wide } = await panel.boundingBox();
      expect(
        `the panel clears both edges at ${width}px`,
        x >= 12 && x + wide <= width - 12,
        `${x} to ${x + wide}`
      );
      await page.close();
    }
  },

  async 'a-phone-sees-that-it-traded'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390);
    await open(page, app, '/app/stocks/HRWG');
    await amount(page).fill('100');
    // The button sits at the very foot of the window, as it's reached.
    await submit(page, 'Buy').evaluate(button =>
      button.scrollIntoView({ block: 'end' })
    );
    await submit(page, 'Buy').click();
    const toast = page.getByTestId('notice');
    await toast.waitFor();
    // It slides in.
    expect(
      'the answer is in view',
      await settles(async () => {
        const { y, height } = await toast.boundingBox();
        return y >= 0 && y + height <= 900;
      })
    );
    await page.close();
  },

  async 'lists-are-named-filled-and-deleted'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/watchlists');
    const had = (await account(page)).lists;
    await page.getByRole('button', { name: 'New list' }).click();
    const dialog = page.getByRole('dialog');
    const name = dialog.getByRole('textbox', { name: 'Name' });
    await name.fill(had[0].name);
    const make = dialog.getByRole('button', { name: 'Make the list' });
    await make.click();
    await dialog.getByText('You have a list with that name.').waitFor();
    // Dialogs draw outside the page's own element. A pointer over the button
    // would darken it.
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    const primary = await make.evaluate(
      button => window.getComputedStyle(button).backgroundColor
    );
    const theirs = await page
      .getByRole('button', { name: 'New list', includeHidden: true })
      .evaluate(button => window.getComputedStyle(button).backgroundColor);
    expect("a dialog has the template's color", primary === theirs, primary);
    await name.fill('Rainy day');
    await make.click();
    const tab = page.getByRole('tab', { name: /^Rainy day/ });
    await tab.waitFor();
    expect(
      'a new list opens',
      await settles(
        async () => (await tab.getAttribute('aria-selected')) === 'true'
      )
    );
    await page.getByRole('combobox').fill('Sunmill');
    await page.getByRole('option', { name: /Sunmill/ }).click();
    await page.getByRole('button', { name: 'Remove Sunmill Energy' }).waitFor();
    await page.getByRole('button', { name: 'Delete list' }).click();
    await page.getByRole('button', { name: 'Delete the list' }).click();
    await tab.waitFor({ state: 'detached' });
    expect(
      'and deleting it leaves the others',
      JSON.stringify((await account(page)).lists) === JSON.stringify(had)
    );
  },

  async 'an-order-waits-for-its-price'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    const before = await account(page);
    await page.getByLabel('Order type').selectOption('At a price I set');
    await page.getByLabel('Buy when it falls to').fill('100');
    await amount(page).fill('200');
    const place = page.getByRole('button', { name: 'Place the order' });
    await place.click();
    await page
      .getByText(/^Your order for 2 HRWG waits for \$100\.00\.$/)
      .first()
      .waitFor();
    const placed = await account(page);
    const [order] = placed.waiting;
    expect(
      'it waits, and nothing is bought',
      order.symbol === 'HRWG' &&
        order.shares === 2 &&
        placed.trades.length === before.trades.length &&
        placed.cash === before.cash
    );
    const early = await ask(page, 'waiting/fill', { id: order.id, price: 101 });
    expect('it does not fill above its price', early.status === 400);
    const { cash } = placed;
    const over = await ask(page, 'trades', {
      symbol: 'HRWG',
      side: 'buy',
      shares: cash / 100,
      price: 100,
    });
    expect('what it needs is set aside', over.status === 400, over);
    await open(page, app, '/app/activity');
    await page.getByRole('button', { name: 'Cancel: Buy 2 HRWG' }).click();
    expect(
      'and canceling frees it',
      await settles(
        async () =>
          (await account(page)).waiting.length === before.waiting.length
      )
    );
  },

  async 'the-app-fills-an-order-the-price-reaches'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    const before = await account(page);
    await page.getByRole('radio', { name: 'Sell' }).click();
    await page.getByLabel('Order type').selectOption('At a price I set');
    // Under the price now, so it's there already.
    await page.getByLabel('Sell when it rises to').fill('100');
    await amount(page).fill('200');
    await page.getByRole('button', { name: 'Place the order' }).click();
    // What the ticket said gives way to what came of it: one toast, never two
    // over each other.
    await page
      .getByText(/^An order reached its price: sold 2 HRWG/)
      .first()
      .waitFor();
    expect(
      'one toast says so',
      (await page.locator('.toast').count()) === 1,
      await page.locator('.toast').allInnerTexts()
    );
    let after;
    expect(
      'it fills once',
      await settles(async () => {
        after = await account(page);
        return (
          after.trades.length === before.trades.length + 1 &&
          after.waiting.length === before.waiting.length
        );
      })
    );
    const [trade] = after.trades;
    expect(
      "at the price now, not the lower one it's for",
      trade.side === 'sell' && trade.shares === 2 && trade.price > 150,
      trade.price
    );
  },

  async 'orders-that-fill-together-are-both-said'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/pricing');
    // Both are there already, and the second is worth under a cent by now.
    for (const [symbol, shares, limit] of [
      ['HRWG', 2, 400],
      ['TZBT', 0.0001, 500],
    ])
      await ask(page, 'waiting', {
        symbol,
        side: 'buy',
        shares,
        limit,
        price: 9.87,
      });
    await open(page, app, '/app/activity');
    await page
      .getByText(/bought 2 HRWG .*bought 0\.0001 TZBT|TZBT .*bought 2 HRWG/)
      .first()
      .waitFor();
    const { waiting } = await account(page);
    expect('and both are done', waiting.length === 2, waiting);
  },

  async 'an-id-is-never-used-again'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/activity');
    const newest = async () => {
      await ask(page, 'waiting', {
        symbol: 'HRWG',
        side: 'buy',
        shares: 1,
        limit: 100,
        price: 184,
      });
      return (await account(page)).waiting.find(one => one.limit === 100).id;
    };
    const first = await newest();
    await ask(page, 'waiting/cancel', { id: first });
    const second = await newest();
    expect('a canceled order keeps its id to itself', first !== second, first);
  },

  async 'tabbing-past-the-picker-adds-nothing'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/watchlists');
    const before = (await account(page)).lists;
    await page.getByLabel('Add a stock or fund').focus();
    await page.getByRole('option').first().waitFor();
    await page.keyboard.press('Tab');
    await page.waitForTimeout(500);
    const after = (await account(page)).lists;
    expect(
      'the list is as it was',
      JSON.stringify(after) === JSON.stringify(before),
      after[0]
    );
  },

  async 'a-plan-keeps-to-its-room'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/plan');
    await page.getByText(/^Sapling, /).click();
    await page.getByText(/^Sapling has less room than you use\./).waitFor();
    expect('a full account stays put', (await account(page)).plan === 'grove');
    const { lists, waiting } = await account(page);
    for (const { id } of lists.slice(1))
      await ask(page, 'lists/delete', { id });
    for (const { id } of waiting.slice(1))
      await ask(page, 'waiting/cancel', { id });
    await open(page, app, '/app/plan');
    await page.getByText(/^Sapling, /).click();
    expect(
      'and moves once there is room',
      await settles(async () => (await account(page)).plan === 'sapling')
    );
    const more = await ask(page, 'lists', { name: 'Another' });
    expect('which then holds', more.status === 400, more);
    await open(page, app, '/app/watchlists');
    expect(
      'and the page says so',
      await page.getByRole('button', { name: 'New list' }).isDisabled()
    );
  },

  async 'dollars-move-in-and-out'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/transfers');
    const { cash } = await account(page);
    const amount = page.getByLabel('Amount', { exact: true });
    await amount.fill('250.5');
    await page.getByRole('button', { name: 'Move $250.50 in' }).click();
    await page
      .getByText(/^Moved \$250\.50 in from/)
      .first()
      .waitFor();
    const after = await account(page);
    expect('money in is there to invest', after.cash === cash + 250.5, after);
    await page.getByRole('radio', { name: 'Money out' }).click();
    // What waiting orders set aside can't leave.
    await amount.fill(String(after.cash));
    await page.getByRole('button', { name: /^Move .* out$/ }).click();
    await page
      .getByText(/^The most you can move out is/)
      .first()
      .waitFor();
    expect(
      'no more leaves than is free',
      (await account(page)).cash === after.cash
    );
    const out = most => ask(page, 'transfers', { way: 'out', amount: most });
    const unasked = await out(10);
    expect(
      'nothing leaves without a fresh check',
      unasked.status === 403 && unasked.error.code === 'step_up',
      unasked
    );
    await amount.fill('40');
    const move = page.getByRole('button', { name: 'Move $40.00 out' });
    await move.click();
    const dialog = page.getByRole('dialog', { name: "Confirm it's you" });
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await dialog.waitFor({ state: 'detached' });
    expect(
      'and Cancel moves nothing',
      (await account(page)).cash === after.cash
    );
    await move.click();
    await dialog.getByLabel('Your password').fill('not-the-password');
    const confirm = dialog.getByRole('button', {
      name: 'Confirm with your password',
    });
    await confirm.click();
    await dialog.getByRole('alert').first().waitFor();
    await dialog.getByLabel('Your password').fill(await password(page));
    await confirm.click();
    await page
      .getByText(/^Moved \$40\.00 out to/)
      .first()
      .waitFor();
    expect(
      'the right password lets it go, once',
      (await account(page)).cash === after.cash - 40
    );
    // The check covers the next few minutes.
    await amount.fill('10');
    await page.getByRole('button', { name: 'Move $10.00 out' }).click();
    await page
      .getByText(/^Moved \$10\.00 out to/)
      .first()
      .waitFor();
    expect('and is not asked for twice', (await dialog.count()) === 0);
    const over = await out(after.cash);
    expect('the mock holds to what is free', over.status === 400, over);
  },

  async 'a-monthly-transfer-comes-due'({ browser, app, expect }) {
    const context = await browser.newContext({
      locale: 'en-US',
      timezoneId: 'America/New_York',
    });
    await context.clock.setFixedTime(new Date('2026-12-24T15:00:00Z'));
    const page = await signedIn(context, app);
    await open(page, app, '/app/transfers');
    // The 1st is a holiday and then a weekend, so the 4th.
    await page.getByText('Every month', { exact: true }).first().click();
    await page.getByLabel('On day').selectOption('1');
    await page.getByLabel('Amount', { exact: true }).fill('75');
    await page.getByRole('button', { name: 'Move it every month' }).click();
    await page.getByText('Next on Jan 4', { exact: true }).waitFor();
    const { cash, transfers } = await account(page);
    // Weeks later, past two of them.
    await context.clock.setFixedTime(new Date('2027-02-02T15:00:00Z'));
    const later = await signedIn(context, app);
    await open(later, app, '/app/transfers');
    const after = await account(later);
    expect(
      'each month that came due moved once',
      after.cash === cash + 150 &&
        after.transfers.length === transfers.length + 2,
      { was: cash, now: after.cash }
    );
    expect(
      'on the day the market opened',
      after.transfers.some(
        ({ amount, date }) => amount === 75 && date === '2027-01-04'
      ),
      after.transfers.slice(0, 3)
    );
    await later
      .getByRole('button', { name: 'Stop the monthly transfer' })
      .click();
    await later.getByText('Nothing moves on its own.').waitFor();
    expect('and it stops', (await account(later)).monthly === null);
    await context.close();
  },

  async 'a-monthly-day-on-a-weekend-moves-on'({ browser, app, expect }) {
    const context = await browser.newContext({ locale: 'en-US' });
    // The next 5th, of June 2027, is a Saturday.
    await context.clock.setFixedTime(new Date('2027-05-10T17:00:00Z'));
    const page = await signedIn(context, app);
    await open(page, app, '/app/transfers');
    await page.getByText('Next on Jun 7', { exact: true }).waitFor();
    await page.getByRole('radio', { name: 'Every month' }).click();
    const form = page.locator('form');
    expect(
      'the form says so, and gives the same day',
      /First one\s*Jun\s7/.test(await form.innerText()) &&
        (await form.getByText(/next day the market is open/).count()) === 1 &&
        (await form.getByText(/lands at once/).count()) === 0,
      await form.innerText()
    );
    await amount(page).fill('75');
    await page.getByRole('button', { name: 'Move it every month' }).click();
    expect(
      'and so does what comes of it',
      await settles(async () => {
        const { monthly } = await account(page);
        return monthly.amount === 75 && monthly.next === '2027-06-07';
      })
    );
    await context.close();
  },

  async 'a-transfer-due-lands-before-it-stops'({ browser, app, expect }) {
    const context = await browser.newContext({
      locale: 'en-US',
      timezoneId: 'America/New_York',
    });
    await context.clock.setFixedTime(new Date('2027-01-05T04:59:00Z'));
    const page = await signedIn(context, app);
    await open(page, app, '/app/transfers');
    const { cash, transfers, monthly } = await account(page);
    expect(
      'the ones before it were on the day it is set for',
      transfers
        .filter(({ isMonthly }) => isMonthly)
        .map(({ date }) => date)
        .join() === '2026-12-07,2026-11-05',
      transfers
    );
    expect('and the next is too', monthly.next === '2027-01-05', monthly);
    // The page is still open on the day it's due.
    await context.clock.setFixedTime(new Date('2027-01-05T05:01:00Z'));
    await page
      .getByRole('button', { name: 'Stop the monthly transfer' })
      .click();
    await page.getByText('Nothing moves on its own.').waitFor();
    const after = await account(page);
    expect('it moved, and then stopped', after.cash === cash + 250, after.cash);
    await context.close();
  },

  async 'a-year-that-is-over-stays-as-it-was'({ browser, app, expect }) {
    const context = await browser.newContext({
      locale: 'en-US',
      timezoneId: 'America/New_York',
    });
    const years = page =>
      page.evaluate(async () =>
        (await (await fetch('/api/broker/tax')).json()).years.map(
          ({ year, isOpen, ...rest }) => ({ year, isOpen, rest })
        )
      );
    await context.clock.setFixedTime(new Date('2026-12-31T17:00:00Z'));
    const page = await signedIn(context, app);
    const [was] = await years(page);
    expect('2026 is this year', was.year === 2026 && was.isOpen, was);
    expect('and has a sale', was.rest.sales.length === 1, was.rest.sales);
    const sell = page =>
      ask(page, 'trades', {
        symbol: 'HRWG',
        side: 'sell',
        shares: 1,
        price: 200,
      });
    // New Year's Day, when the market is shut: a sale is dated by its last
    // day, so that year is still open.
    await context.clock.setFixedTime(new Date('2027-01-01T17:00:00Z'));
    const shut = await signedIn(context, app);
    await sell(shut);
    const [kept] = await years(shut);
    expect(
      'a sale over New Year counts for the year still open',
      kept.year === 2026 && kept.isOpen && kept.rest.sales.length === 2,
      kept
    );
    await shut.close();
    // The market's first day of 2027, and then deep into January.
    for (const day of ['2027-01-04', '2027-01-29']) {
      await context.clock.setFixedTime(new Date(`${day}T17:00:00Z`));
      const later = await signedIn(context, app);
      await sell(later);
      const [now, last] = await years(later);
      expect(
        `on ${day} it is 2027, which has the sales`,
        now.year === 2027 && now.isOpen && now.rest.sales.length > 0,
        now
      );
      expect(
        `and 2026 is as it was, on ${day}`,
        !last.isOpen && JSON.stringify(last.rest) === JSON.stringify(kept.rest),
        { was: kept.rest, last: last.rest }
      );
      await later.close();
    }
    await context.close();
  },

  async 'tax-documents-add-up'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    // Half of what's held, so half of what it cost.
    const { holdings, trades } = await account(page);
    await ask(page, 'trades', {
      symbol: 'HRWG',
      side: 'sell',
      shares: holdings.HRWG.shares / 2,
      price: 200,
    });
    const [sale] = (await account(page)).trades;
    expect(
      'a sale keeps what its shares had cost',
      Math.abs(sale.cost - holdings.HRWG.cost / 2) < 0.011,
      sale
    );
    await open(page, app, '/app/tax');
    const saved = page.waitForEvent('download');
    await page
      .getByRole('button', { name: /^Save Sales and what they cost/ })
      .click();
    const file = await saved;
    const chunks = [];
    for await (const chunk of await file.createReadStream()) chunks.push(chunk);
    const text = Buffer.concat(chunks).toString();
    expect(
      'the file has the sale, and says it is no tax form',
      text.includes(',HRWG,') && text.includes('Not a tax form.'),
      text
    );
    expect(
      'nothing in it is in the future',
      [...text.matchAll(/^(\d{4}-\d\d-\d\d),/gm)].every(
        ([, date]) => date <= sale.date
      ),
      text
    );
    expect('the seed had its trades', trades.length === 5);
    const year = Number(sale.date.slice(0, 4));
    await page.getByText(String(year - 1), { exact: true }).click();
    await page
      .getByText(`Documents for ${year - 1}`)
      .first()
      .waitFor();
    expect(
      'a year that is over is final',
      (await page.getByText('Final', { exact: true }).count()) > 0
    );
  },

  async 'opening-an-account-starts-one'({ browser, app, expect }) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    // A form left half filled, on the plan it starts on.
    await open(page, app, '/apply');
    await page.getByLabel('First name').fill('Wren');
    await open(page, app, '/pricing');
    await page.getByRole('link', { name: 'Start with Orchard' }).click();
    const next = page.locator('form button[type="submit"]');
    await next.click();
    await page.getByText('2 things need a look').waitFor();
    await page.getByLabel('First name').fill('Wren');
    await page.getByLabel('Last name').fill('Tolliver');
    await page.getByLabel('Email').fill('wren@example.com');
    expect(
      'the card prints the name as it is typed',
      (await page.getByText('WREN TOLLIVER').count()) > 0
    );
    await next.click();
    await page.getByRole('heading', { name: 'Pick a plan' }).waitFor();
    expect(
      "the pricing page's plan is picked already",
      await page.getByRole('radio', { name: /^Orchard/ }).isChecked()
    );
    expect(
      'and the address lets go of it',
      !new URL(page.url()).search,
      page.url()
    );
    await page.getByText(/^Grove, /).click();
    await page.waitForTimeout(300);
    expect(
      'so another plan stays picked',
      await page.getByRole('radio', { name: /^Grove/ }).isChecked()
    );
    await page.getByText(/^Orchard, /).click();
    await next.click();
    await page.getByRole('heading', { name: 'Your first deposit' }).waitFor();
    await page.getByText('$5,000', { exact: true }).click();
    // A reload keeps what's answered so far, in this tab.
    await page.reload();
    await page.getByText('WREN TOLLIVER').first().waitFor();
    await next.click();
    await page
      .getByRole('heading', { name: 'What should the card plant?' })
      .waitFor();
    await page.getByText('Harrowgate Robotics', { exact: true }).click();
    await next.click();
    await page.getByRole('button', { name: 'Open the account' }).click();
    await page
      .getByText('Agree to the terms to open the account')
      .first()
      .waitFor();
    // Its left edge, clear of the link in its words.
    await page
      .locator('label', { hasText: 'I agree to the' })
      .click({ position: { x: 8, y: 10 } });
    await page.getByRole('button', { name: 'Open the account' }).click();
    await page.getByText('Your demo account is open').waitFor();
    // The sign-in is made with the name and email given already.
    await page.getByRole('button', { name: 'Make a sign-in' }).click();
    await page.waitForURL('**/sign-up/verify');
    const code = await page.getByTestId('demo-code').first().textContent();
    await page.getByLabel('Verification code').fill(code.trim());
    await page.getByRole('button', { name: 'Verify email' }).click();
    await page.waitForURL('**/sign-up/finish');
    await page
      .getByLabel('Password', { exact: true })
      .fill('a-made-up-password');
    await page.getByTestId('sign-up-password').click();
    await page.waitForURL(url => url.pathname === '/app');
    const inside = page;
    await page.getByRole('button', { name: /Wren Tolliver/ }).waitFor();
    const bell = page.getByRole('button', { name: 'Notifications' });
    await bell.click();
    await page.getByText(/^Nothing yet\./).waitFor();
    expect(
      'the bell tells of no trade',
      !(await page.getByText(/^(Bought|Sold) /).count())
    );
    await page.keyboard.press('Escape');
    const state = await account(inside);
    expect(
      'the account is the one asked for',
      state.plan === 'orchard' &&
        state.cash === 5000 &&
        state.rewardsBuy === 'HRWG' &&
        !state.trades.length &&
        !Object.keys(state.holdings).length,
      state
    );
    // A new account has nothing in it, and no page trips over that.
    for (const path of Object.keys(SIGNED_IN)) await open(inside, app, path);
    const { years } = await inside.evaluate(async () =>
      (await fetch('/api/broker/tax')).json()
    );
    expect(
      'no tax year has anything in it, or was before the account',
      years.length === 1 &&
        years[0].isOpen &&
        ['sales', 'dividends', 'rewards'].every(kind => !years[0][kind].length),
      years
    );
    await open(inside, app, '/app/tax');
    const papers = inside.getByRole('button', { name: /^Save / });
    expect(
      'so there is no file to save',
      (await papers.count()) > 0 &&
        (await papers.evaluateAll(all => all.every(one => one.disabled)))
    );
    const card = await inside.evaluate(async () =>
      (await fetch('/api/broker/card')).json()
    );
    expect(
      'the card has bought nothing',
      card.spent === 0 && !card.rewards.length,
      card
    );
    await open(inside, app, '/app/card');
    expect(
      'and has its owner on it',
      (await inside.getByText('WREN TOLLIVER').count()) > 0
    );
    expect(
      'and is the first one, with nothing on its way',
      state.card.last4 === '0001' &&
        !state.card.replacement &&
        !state.card.limits.blocked.length,
      state.card
    );
    expect(
      'the first list is empty, and nothing waits or repeats',
      state.lists.length === 1 &&
        !state.lists[0].symbols.length &&
        !state.waiting.length &&
        !state.monthly,
      state
    );
    await context.close();
  },

  async 'an-open-account-is-not-replaced'({ browser, app, expect }) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    const page = await signedIn(context, app);
    await open(page, app, '/app');
    const before = await account(page);
    await open(page, app, '/pricing');
    expect(
      'a customer is not offered a new account beside a plan',
      (await page.getByRole('link', { name: /^Start with/ }).count()) === 0
    );
    await page.getByRole('link', { name: 'See Orchard in the app' }).click();
    await page.waitForURL(/\/app\/plan$/);
    await page.goto(`${app}/apply`);
    await page.waitForURL(url => url.pathname === '/app');
    const refused = await page.evaluate(async () => {
      const answer = await fetch('/api/broker/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: 'sapling',
          deposit: 0,
          rewardsBuy: 'HRWG',
        }),
      });
      return answer.status;
    });
    expect('a request to open one is refused', refused === 409, refused);
    const after = await account(page);
    expect(
      'and the application sends them back to the one they have',
      after.plan === before.plan && after.trades.length === before.trades.length
    );
    await context.close();
  },

  async 'research-explains-and-rates-nothing'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/research');
    const listed = page.locator('main h2 a[href^="/research/"]');
    const dated = await page
      .locator('main p')
      .filter({ hasText: / min$/ })
      .evaluateAll(lines => lines.map(line => line.textContent));
    expect(
      'a day never breaks between its month and its number',
      dated.length > 0 &&
        dated.every(line => /· [A-Z][a-z]{2}\u00a0\d+ ·/.test(line)),
      dated
    );
    const all = await listed.count();
    await page.getByRole('radio', { name: 'Funds' }).click();
    expect(
      'a kind shows its own notes',
      await settles(async () => {
        const shown = await listed.count();
        return shown > 0 && shown < all;
      })
    );
    await page.getByRole('radio', { name: 'Companies' }).click();
    expect(
      'the note the page opens with among them',
      await settles(
        async () =>
          (await listed
            .filter({ hasText: 'How Harrowgate sells an arm' })
            .count()) === 1
      )
    );
    await page.getByRole('radio', { name: 'All' }).click();
    // A note's name on the list is its page's heading.
    const links = await listed.evaluateAll(list =>
      list.map(link => [link.getAttribute('href'), link.textContent])
    );
    expect('there is more than one note', links.length > 3, links);
    const first = '/research/how-harrowgate-sells-an-arm';
    for (const [path, title] of [[first, HEADINGS[first]], ...links]) {
      await open(page, app, path, title);
      expect(
        `${path} says it is not advice`,
        (await page.getByText('Not advice', { exact: true }).count()) === 1
      );
    }
    // Neither a note nor a topic that isn't there breaks the site.
    for (const path of ['/research/no-such-note', '/help/no-such-topic'])
      await open(page, app, path, 'Page not found');
    await page.close();
  },

  async 'help-finds-an-answer'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/help');
    const search = page.getByRole('searchbox', {
      name: 'Search the help center',
    });
    // A key at a time, faster than the address follows.
    await search.pressSequentially('tax documents');
    expect(
      'every letter typed stays, and a topic finds its answers',
      (await search.inputValue()) === 'tax documents' &&
        (await page
          .getByRole('link', { name: 'What does So far mean?' })
          .count()) === 1
    );
    await page
      .locator('header, nav')
      .getByRole('link', { name: 'Help', exact: true })
      .first()
      .click();
    expect(
      "and the header's Help link clears it",
      await settles(async () => (await search.inputValue()) === '')
    );
    await search.fill('zephyrine');
    await page.getByText(/^Nothing about "zephyrine"/).waitFor();
    await search.fill('part of a share');
    const hit = page.getByRole('link', { name: 'Can I buy part of a share?' });
    await hit.click();
    await page.waitForURL(
      '**/help/buying-and-selling#can-i-buy-part-of-a-share'
    );
    const answer = page.getByRole('heading', {
      name: 'Can I buy part of a share?',
    });
    expect(
      'the answer is in view, under the header',
      await settles(async () => {
        const { y } = await answer.boundingBox();
        return y >= 40 && y < 850;
      })
    );
    await page.goBack();
    expect(
      'and Back has the search as it was',
      await settles(
        async () => (await search.inputValue()) === 'part of a share'
      )
    );
    // The agreements say no server gets what's typed, and an address goes to one.
    expect(
      'with none of it in the address',
      new URL(page.url()).search === '',
      page.url()
    );
    await page.reload();
    expect(
      'and it outlives a reload',
      await settles(
        async () => (await search.inputValue()) === 'part of a share'
      )
    );
    await page.close();
  },

  async 'agreements-list-their-parts'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/agreements');
    const parts = await page.locator('main h2[id]').count();
    const listed = await page.locator('main nav a[href^="#"]').count();
    expect('each part is in the list', parts > 0 && parts === listed, {
      parts,
      listed,
    });
    await page.close();
  },

  async 'the-clock-pauses'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks');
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

  async 'the-market-opens-on-weekdays'({ browser, app, expect }) {
    // A fixed Thursday, so each day a page writes has a year: this one, or the
    // one before for a day later in it.
    const now = new Date('2026-12-24T17:00:00Z');
    const context = await browser.newContext({ locale: 'en-US' });
    await context.clock.setFixedTime(now);
    const page = await signedIn(context, app);
    // Every day a page writes, in the text, the charts and their tables.
    const days = () =>
      page.evaluate(() => {
        const found = new Set();
        const texts = document.createTreeWalker(
          document.querySelector('main'),
          NodeFilter.SHOW_TEXT
        );
        while (texts.nextNode())
          for (const day of texts.currentNode.data.match(
            /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s\d{1,2}\b/g
          ) ?? [])
            found.add(day.replace(/\s/, ' '));
        return [...found];
      });
    const isShut = day => {
      const date = new Date(`${day}, 2026`);
      if (date > now) date.setFullYear(2025);
      return (
        ['Dec 25', 'Jan 1'].includes(day) || [0, 6].includes(date.getDay())
      );
    };
    const check = async (where, least) => {
      const written = await days();
      expect(`${where} has days`, written.length >= least, written);
      const shut = written.filter(isShut);
      expect(`${where} has none the market was shut`, !shut.length, shut);
    };
    await open(page, app, '/app/activity');
    await check('the activity', 5);
    await open(page, app, '/app/card');
    await check('the card', 3);
    await open(page, app, '/app');
    await page.locator('.recharts-surface').first().waitFor();
    await check('the portfolio', 5);
    await open(page, app, '/app/stocks/HRWG');
    for (const range of ['1M', '3M', '1Y']) {
      await page.getByRole('radio', { name: range }).click();
      await page.waitForTimeout(500);
      await check(`a stock over ${range}`, 10);
    }
    await context.close();
  },

  // What was bought and sold went at prices the charts show for those days.
  async 'the-trades-match-the-charts'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const { trades } = await account(page);
    const { rate, rewards } = await page.evaluate(async () =>
      (await fetch('/api/broker/card')).json()
    );
    const closes = {};
    for (const symbol of new Set(
      [...trades, ...rewards].map(({ symbol }) => symbol)
    )) {
      await open(page, app, `/app/stocks/${symbol}`);
      await page.getByRole('radio', { name: '3M' }).click();
      const table = page.getByRole('table', { name: /its price over 3M/ });
      await table.locator('tr').nth(1).waitFor({ state: 'attached' });
      closes[symbol] = await table.evaluate(({ rows }) =>
        [...rows]
          .slice(1)
          .map(({ cells }) => [
            cells[0].textContent,
            Number(cells[1].textContent.replace(/[$,]/g, '')),
          ])
      );
    }
    // A day runs from the close before it to its own.
    const dayOf = ({ symbol, when }) => {
      // The chart writes its days with a plain space.
      const written = when.replace('\u00a0', ' ');
      const at = closes[symbol].findIndex(([day]) => day === written);
      return [closes[symbol][at - 1]?.[1], closes[symbol][at]?.[1]];
    };
    const off = trades.filter(trade => {
      const [from, to] = dayOf(trade);
      return !(
        trade.price >= Math.min(from, to) && trade.price <= Math.max(from, to)
      );
    });
    expect('every trade is at a price of its day', !off.length, off);
    const wrong = rewards.filter(reward => {
      const bought = (reward.spent * rate) / 100 / dayOf(reward)[1];
      return reward.shares !== Math.round(bought * 1e4) / 1e4;
    });
    expect("every reward is at its day's close", !wrong.length, wrong);
    await page.close();
  },

  // The market is open day and night on the days it opens, so a chart of one day
  // ends now, or as its last open day did.
  async 'a-day-ends-at-the-time-it-is'({ browser, app, expect }) {
    for (const [where, now, first, last] of [
      ['on a Tuesday', '2026-12-08T15:20:00Z', '3:30 PM', '3:15 PM'],
      ['on a Sunday', '2026-12-13T15:20:00Z', '12 AM', '11:45 PM'],
    ]) {
      const context = await browser.newContext({
        locale: 'en-US',
        timezoneId: 'UTC',
      });
      await context.clock.setFixedTime(new Date(now));
      const page = await signedIn(context, app);
      await open(page, app, '/app/stocks/HRWG');
      await page.getByRole('radio', { name: '1D' }).click();
      const rows = page
        .getByRole('table', { name: /its price over 1D/ })
        .locator('tbody tr');
      await rows.last().waitFor({ state: 'attached' });
      const times = await rows.evaluateAll(all =>
        all.map(row => row.cells[0].textContent)
      );
      expect(
        `the times run up to now or the last close, ${where}`,
        times[0] === first && times.at(-1) === last,
        [times[0], times.at(-1)]
      );
      expect(
        `and no two are the same, ${where}`,
        times.length === 96 && new Set(times).size === 96,
        times.length
      );
      await context.close();
    }
  },

  // A trade of the market's latest day is news, and an older one isn't.
  async 'only-todays-trades-are-news'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const bell = page.getByRole('button', { name: /^Notifications/ });
    await open(page, app, '/app/stocks/HRWG');
    const before = await bell.getAttribute('aria-label');
    await amount(page).fill('100');
    await submit(page, 'Buy').click();
    await page
      .getByText(/^Bought/)
      .first()
      .waitFor();
    expect(
      'the bell has one new',
      !/\d/.test(before) &&
        (await settles(async () =>
          /\b1\b/.test((await bell.getAttribute('aria-label')) ?? '')
        )),
      [before, await bell.getAttribute('aria-label')]
    );
    await page.close();
  },

  async 'every-day-is-the-visitors-own'({ browser, app, expect }) {
    // The days a heatmap of the sectors shows, oldest first.
    const sectorDays = async page => {
      const days = page
        .locator('figure')
        .filter({ hasText: "Each sector's move" })
        .first()
        .locator('table thead th');
      await days.last().waitFor({ state: 'attached' });
      return days.allTextContents();
    };
    for (const [where, timezoneId, now, latest] of [
      // A Saturday early in a year, so the latest trading day is the Friday.
      ['on a weekend', 'UTC', '2026-01-03T10:00:00Z', 'Jan 2'],
      // One moment, on two sides of the world.
      ['ahead of UTC', 'Pacific/Auckland', '2026-01-06T11:30:00Z', 'Jan 7'],
      ['behind UTC', 'Pacific/Honolulu', '2026-01-07T03:00:00Z', 'Jan 6'],
    ]) {
      const context = await browser.newContext({ locale: 'en-US', timezoneId });
      await context.clock.setFixedTime(new Date(now));
      const page = await signedIn(context, app);
      await open(page, app, '/app/stocks/HRWG');
      const days = await sectorDays(page);
      expect(
        `the latest is today or the last open day, ${where}`,
        days[days.length - 1] === latest,
        days
      );
      expect(
        `New Year is no trading day, ${where}`,
        !days.includes('Jan 1'),
        days
      );
      await context.close();
    }
  },

  async 'an-older-builds-trades-start-over'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await account(page);
    // What the build before this one kept, dated in its invented year.
    await page.evaluate(async () => {
      const names = (await window.indexedDB.databases()).map(db => db.name);
      const name = names.find(one => one.endsWith('-data'));
      await new Promise((done, failed) => {
        const asked = window.indexedDB.open(name);
        asked.onerror = failed;
        asked.onsuccess = () => {
          const tx = asked.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(
            {
              cash: 1,
              holdings: {},
              trades: [
                {
                  id: 't1',
                  symbol: 'HRWG',
                  side: 'buy',
                  shares: 1,
                  price: 1,
                  when: 'Dec 31',
                },
              ],
              watched: [],
              frozen: false,
              rewardsBuy: 'BMDX',
            },
            'broker'
          );
          tx.oncomplete = () => {
            asked.result.close();
            done();
          };
        };
      });
    });
    await open(page, app, '/app/activity');
    const { cash, trades } = await account(page);
    expect("the account is this build's own", cash > 1 && trades.length > 1, [
      cash,
      trades,
    ]);
    await page.close();
  },

  async 'a-later-visit-finds-the-seed-moved-on'({ browser, app, expect }) {
    const context = await browser.newContext({ locale: 'en-US' });
    await context.clock.setFixedTime(new Date('2026-12-23T17:00:00Z'));
    const page = await signedIn(context, app);
    await page.evaluate(async () => {
      await fetch('/api/broker/trades', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          symbol: 'TZBT',
          side: 'buy',
          shares: 1,
          price: 9.87,
        }),
      });
    });
    const first = (await account(page)).trades.map(({ when }) => when);
    expect('their own is dated today', first[0] === 'Dec 23', first);
    await context.clock.setFixedTime(new Date('2027-01-13T17:00:00Z'));
    // The session ended long before, so they sign in again.
    const later = await signedIn(context, app);
    await open(later, app, '/app/activity');
    const { trades } = await account(later);
    const own = trades.find(({ symbol }) => symbol === 'TZBT');
    expect('three weeks on, it keeps its date', own.when === 'Dec 23', own);
    expect(
      "the seed's stay three trading days back",
      trades[0].when === 'Jan 8',
      trades
    );
    await context.close();
  },

  async 'a-page-left-open-overnight-keeps-up'({ browser, app, expect }) {
    const context = await browser.newContext({
      locale: 'en-US',
      timezoneId: 'America/New_York',
    });
    await context.clock.setFixedTime(new Date('2026-12-24T04:59:00Z'));
    const page = await signedIn(context, app);
    await open(page, app, '/app/stocks/HRWG');
    await context.clock.setFixedTime(new Date('2026-12-24T05:01:00Z'));
    // No reload: the same page, two minutes and a day later. Many more would
    // sign an idle visitor out.
    await amount(page).fill('100');
    await submit(page, 'Buy').click();
    await page
      .getByText(/^Bought/)
      .first()
      .waitFor();
    const { trades } = await account(page);
    expect(
      'a trade after midnight has the new day',
      trades[0].when === 'Dec 24',
      trades[0]
    );
    expect(
      'and the seed counts back from it',
      trades[1].when === 'Dec 21',
      trades[1]
    );
    await context.close();
  },

  async 'the-card-page-turns-to-a-new-year'({ browser, app, expect }) {
    const context = await browser.newContext({
      locale: 'en-US',
      timezoneId: 'America/New_York',
    });
    await context.clock.setFixedTime(new Date('2027-01-01T04:59:00Z'));
    const page = await context.newPage();
    await open(page, app, '/card');
    const moves = page.getByText(/She started with the index/);
    const before = await moves.innerText();
    await context.clock.setFixedTime(new Date('2027-01-01T05:01:00Z'));
    // To another page and back, without loading the app again.
    await page.locator('main a[href="/funds"]').first().click();
    await page.waitForURL('**/funds');
    await page.goBack();
    const after = await moves.innerText();
    expect(
      'the year on the card ends with the month that just did',
      before.includes('in March and') && after.includes('in April and'),
      { before, after }
    );
    await context.close();
  },

  async 'every-badge-is-its-own'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks');
    const badges = await page
      .locator('tbody .avatar')
      .evaluateAll(marks => marks.map(mark => mark.textContent.trim()));
    expect(
      'no two stocks or funds share a badge',
      badges.length === 12 && new Set(badges).size === 12,
      badges.join(' ')
    );
  },

  async 'the-fund-picker-keeps-a-margin'({ browser, app, expect }) {
    for (const width of [320, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      await open(page, app, '/funds');
      await page.getByRole('button', { name: 'Pick funds' }).click();
      const { x, width: wide } = await page
        .getByRole('dialog', { name: 'Pick funds' })
        .boundingBox();
      expect(
        `the picker clears both edges at ${width}px`,
        x >= 12 && x + wide <= width - 12,
        `${x} to ${x + wide}`
      );
      await page.close();
    }
  },

  async 'the-narrowest-phone-cuts-no-figure'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 844 },
    });
    await open(page, app, '/card');
    // Every word of the payment under the card, against the box it's in.
    const out = await page
      .locator('.box', { hasText: /^Tinplate Coffee/ })
      .last()
      .evaluate(box => {
        const { right } = box.getBoundingClientRect();
        const words = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        const past = [];
        while (words.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(words.currentNode);
          if (range.getBoundingClientRect().right > right - 8)
            past.push(words.currentNode.data);
        }
        return past;
      });
    expect("the card's payment stays in its box", !out.length, out);
    await open(page, app, '/funds');
    const slider = page.getByRole('slider', { name: 'In a fund for a year' });
    await slider.focus();
    await slider.press('End');
    const chart = page
      .locator('figure')
      .filter({ hasText: 'What each fund costs in a year on $10,000' });
    const label = chart.locator('svg text', { hasText: '$18.00' });
    await label.waitFor();
    const room = await label.evaluate(
      text =>
        text.closest('svg').getBoundingClientRect().right -
        text.getBoundingClientRect().right
    );
    expect('the longest cost is whole', room >= 0, room);
    await page.close();
  },

  async 'a-phone-reads-the-figures-too'({ browser, app, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 900 },
        colorScheme,
      });
      await open(page, app, '/stocks');
      const figures = page.locator('.recharts-surface text', {
        hasText: /^(\+|-)?\d+\.\d$/,
      });
      const shown = () => figures.filter({ visible: true }).count();
      expect(
        `every sector's move is written, ${colorScheme}`,
        await settles(async () => (await shown()) === 24),
        await shown()
      );
      for (const words of ['a year', 'in three months']) {
        await open(page, app, '/funds');
        const said = page
          .getByRole('table', { name: 'Invented funds' })
          .getByText(words)
          .filter({ visible: true });
        expect(`each fund says "${words}"`, (await said.count()) === 6);
      }
      await page.close();
    }
  },

  async 'the-heatmap-reads-on-every-cell'({ browser, app, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ colorScheme });
      await open(page, app, '/stocks');
      const worst = () =>
        page.evaluate(() => {
          const pen = document
            .createElement('canvas')
            .getContext('2d', { willReadFrequently: true });
          const light = color => {
            pen.fillStyle = color;
            pen.fillRect(0, 0, 1, 1);
            const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data]
              .map(one => one / 255)
              .map(one =>
                one <= 0.04045 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4
              );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const ratios = [...document.querySelectorAll('g > rect + text')]
            .filter(text => text.getBoundingClientRect().width)
            .map(text => {
              const [a, b] = [text, text.previousElementSibling]
                .map(one => light(window.getComputedStyle(one).fill))
                .sort((x, y) => y - x);
              return (a + 0.05) / (b + 0.05);
            });
          return [ratios.length, Math.min(...ratios)];
        });
      await settles(async () => (await worst())[0] === 60);
      const [cells, ratio] = await worst();
      expect(`all sixty are written, ${colorScheme}`, cells === 60, cells);
      expect(`the faintest is 4.5:1, ${colorScheme}`, ratio >= 4.5, ratio);
      await page.close();
    }
  },

  async 'funds-compare-one-to-three'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/funds');
    await page.getByRole('button', { name: 'Pick funds' }).click();
    const box = name => page.getByRole('checkbox', { name });
    // The library draws the box itself, over an input with no size.
    const press = name =>
      page.locator('label.checkbox').filter({ hasText: name }).click();
    expect(
      'a fourth waits for a place',
      await box('Hedgerow Small Company').isDisabled()
    );
    await press('Even Keel');
    await press('Hedgerow Small Company');
    const table = page
      .locator('figure')
      .filter({ hasText: 'How far each fund moved' })
      .locator('table');
    expect(
      'the chart draws the new pick',
      await settles(async () =>
        /OFHR/.test(await table.locator('thead').textContent())
      )
    );
    await press('Hedgerow Small Company');
    await press('Quiet Bond');
    expect(
      'the last one stays',
      await box('Broad Market Demo Index').isDisabled()
    );
    await page.close();
  },

  async 'the-card-page-adds-up'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/card');
    const line = page.getByRole('status').filter({ hasText: 'would plant' });
    await page.getByText('Harrowgate Robotics', { exact: true }).click();
    expect(
      'the example follows the pick',
      await settles(async () => /HRWG/.test(await line.textContent()))
    );
    const [spent, planted] = await page.evaluate(() =>
      ['Spent', 'Planted'].map(label => {
        const words = document.querySelector('main').innerText;
        const found = words.match(new RegExp(`${label}\\s+\\$([\\d,.]+)`, 'i'));
        return Number(found?.[1].replace(/,/g, ''));
      })
    );
    expect(
      'what was planted is 1.5% of what was spent',
      Math.abs(planted - spent * 0.015) < 0.01,
      [spent, planted]
    );
    await page.close();
  },

  async 'every-slice-has-its-own-color'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    // A share of everything listed, so the donut draws all of it.
    await page.evaluate(async () => {
      for (const symbol of [
        'PLQF',
        'OLSW',
        'TZBT',
        'OFHR',
        'OFGT',
        'OFLN',
        'OFKL',
        'OFQB',
      ])
        await fetch('/api/broker/trades', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ symbol, side: 'buy', shares: 1, price: 10 }),
        });
    });
    const held = Object.keys((await account(page)).holdings).length;
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await open(page, app, '/app');
      // A tick can redraw a slice as it's read, which then has no color.
      let fills = [];
      await settles(async () => {
        fills = await page
          .locator('.recharts-pie-sector path')
          .evaluateAll(paths =>
            paths.map(path => window.getComputedStyle(path).fill)
          );
        return fills.length === held && fills.every(Boolean);
      });
      expect(
        `each holding has a color of its own, ${colorScheme}`,
        held === 12 && new Set(fills).size === held,
        `${held} held: ${fills.join(' ')}`
      );
    }
  },

  async 'the-breadcrumb-names-the-stock'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/stocks/HRWG');
    const current = await page
      .locator('.breadcrumb [aria-current="page"]')
      .textContent();
    expect('the current page is the stock', current === 'HRWG', current);
  },

  async 'the-art-follows-the-theme'({ browser, app, expect }) {
    const sky = async (colorScheme, path) => {
      const page = await browser.newPage({ colorScheme });
      await open(page, app, path);
      const color = await page
        .locator('svg.bxs-sapling-on-a-chart stop')
        .first()
        .getAttribute('stop-color');
      await page.close();
      return parseInt(color.slice(1, 3), 16);
    };
    expect('the home page is light by day', (await sky('light', '/')) > 200);
    expect('and dark at night', (await sky('dark', '/')) < 60);
    expect('the sign-in is dark by day', (await sky('light', '/sign-in')) < 60);
  },

  async 'the-sign-in-art-fills-its-panel'({ browser, app, expect }) {
    // The last window is short, on the shortest page, so the panel is too.
    for (const [width, height, path] of [
      [390, 900, '/sign-in'],
      [769, 900, '/sign-in'],
      [1280, 900, '/sign-in'],
      [1024, 600, '/forgot-password'],
    ]) {
      const page = await browser.newPage({ viewport: { width, height } });
      await open(page, app, path);
      const [art, panel] = await page.evaluate(() => {
        const svg = [...document.querySelectorAll('svg.bxs')].find(
          one => one.getBoundingClientRect().width > 0
        );
        return [svg, svg.closest('.hero')].map(
          one => one.getBoundingClientRect().width
        );
      });
      expect(`at ${width}px`, Math.abs(art - panel) < 2, [art, panel]);
      // The coins at the scene's foot are bright, so no words sit on them.
      const over = await page.evaluate(() => {
        const svg = [...document.querySelectorAll('svg.bxs')].find(
          one => one.getBoundingClientRect().width > 0
        );
        const words = svg.closest('.hero').querySelector('.hero-foot');
        return words
          ? svg.getBoundingClientRect().bottom -
              words.querySelector('.title').getBoundingClientRect().top
          : 0;
      });
      expect(`clear of its words at ${width}px`, over <= 0, over);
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

  async 'the-card-keeps-its-limits'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    await page.getByRole('button', { name: 'Edit limits' }).click();
    const dialog = page.getByRole('dialog', { name: 'Spending limits' });
    const month = dialog.getByLabel('A month, in dollars');
    const each = dialog.getByLabel('Each purchase, in dollars');
    const save = dialog.getByRole('button', { name: 'Save limits' });
    await month.fill('600');
    await each.fill('700');
    await save.click();
    await dialog.getByText("That's more than the month's limit.").waitFor();
    expect(
      "a purchase over the month's limit is not saved",
      (await account(page)).card.limits.monthly === 2000
    );
    await each.fill('300');
    await dialog.locator('label', { hasText: 'Restaurants' }).click();
    await save.click();
    await page.getByText('Spending limits saved.').first().waitFor();
    const { limits } = (await account(page)).card;
    expect(
      'the limits are kept',
      limits.monthly === 600 &&
        limits.perPurchase === 300 &&
        limits.blocked.join() === 'abroad,restaurants',
      limits
    );
    await page
      .getByText('Other countries, Restaurants', { exact: true })
      .waitFor();
    expect(
      'and the page says the month is over its new one',
      (await page.getByText('over the $600 limit').count()) === 1
    );
    for (const asked of [
      { monthly: 100, perPurchase: 50, blocked: [] },
      { monthly: 2000, perPurchase: 2500, blocked: [] },
      { monthly: 9000, perPurchase: 50, blocked: [] },
      { monthly: null, perPurchase: 50, blocked: [] },
      { monthly: 2000, perPurchase: 500, blocked: 'travel,cash' },
      { monthly: 2000, perPurchase: 500, blocked: 1 },
    ]) {
      const { status } = await ask(page, 'card/limits', asked);
      expect(`the mock refuses ${JSON.stringify(asked)}`, status === 400);
    }
    await page.close();
  },

  async 'a-lost-card-gets-a-new-number'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 320);
    await ask(page, 'card/freeze', { frozen: true });
    await open(page, app, '/app/card');
    const replace = async reason => {
      await page.getByRole('button', { name: 'Replace', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Replace the card' });
      await dialog.locator('label', { hasText: reason }).click();
      await dialog.getByRole('button', { name: 'Replace card' }).click();
      await dialog.waitFor({ state: 'detached' });
    };
    const face = ending =>
      page.getByRole('img', { name: `Oakfurrow card, ending ${ending}` });
    await replace("It's damaged");
    await page.getByText(/^Ending 0001, ordered /).waitFor();
    const damaged = await account(page);
    expect(
      'a damaged card keeps its number, and stays frozen',
      damaged.card.last4 === '0001' && damaged.frozen,
      damaged.card
    );
    await replace("It's lost");
    await page.getByText(/^Ending 0005, ordered /).waitFor();
    await face('0005').waitFor();
    const lost = await account(page);
    expect(
      'a lost one has a new number, and nothing left to freeze',
      lost.card.last4 === '0005' && !lost.frozen,
      lost.card
    );
    expect(
      'and its limits',
      lost.card.limits.monthly === 2000 &&
        lost.card.limits.blocked.join() === 'abroad',
      lost.card
    );
    expect(
      'the page still fits the phone',
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    );
    const { status } = await ask(page, 'card/replace', { reason: 'bored' });
    expect('the mock wants a reason it knows', status === 400, status);
    await page.close();
  },

  async 'a-new-card-is-on-its-way-for-a-week'({ browser, app, expect }) {
    const context = await browser.newContext({ locale: 'en-US' });
    await context.clock.setFixedTime(new Date('2026-12-01T17:00:00Z'));
    const page = await signedIn(context, app);
    await ask(page, 'card/replace', { reason: 'lost' });
    for (const [day, words] of [
      ['2026-12-08', 1],
      ['2026-12-09', 0],
    ]) {
      await context.clock.setFixedTime(new Date(`${day}T17:00:00Z`));
      // The session has ended by then, so they sign in again.
      const later = await signedIn(context, app);
      await open(later, app, '/app/card');
      await later
        .getByRole('img', { name: 'Oakfurrow card, ending 0005' })
        .waitFor();
      const said = await later.getByText('A new card is on its way').count();
      expect(`on ${day} the page says so ${words} times`, said === words, said);
    }
    await context.close();
  },

  // One rule, in each place the choice is made, and in what the mock keeps.
  async 'the-virtual-card-goes-with-the-main-one'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/card');
    const NUMBER = '0000 0000 0000 0700';
    const dialog = page.getByRole('dialog');
    const button = name => page.getByRole('button', { name, exact: true });
    await button('Show the virtual card').click();
    await page.getByLabel('Your password').waitFor();
    const isGone = async () => !(await page.content()).includes(NUMBER);
    expect('no number before the check', await isGone());
    expect(
      'nor from the mock',
      (await ask(page, 'card/number', {})).status === 403
    );
    await confirm(page);
    await dialog.getByText(NUMBER).first().waitFor();
    await button('Hide now').click();
    await dialog.waitFor({ state: 'detached' });
    expect('hiding it takes the number off the page', await isGone());

    await page.getByText('Freezing it stops the virtual card too.').waitFor();
    await page.getByText('Freeze the card').click();
    await page.getByText('The virtual card is frozen with it.').waitFor();

    await button('Edit limits').click();
    await dialog
      .getByText(/^These limits count the card and the virtual card together\./)
      .waitFor();
    await button('Cancel').click();

    const replace = async reason => {
      await button('Replace').click();
      await dialog.locator('label', { hasText: reason }).click();
      const said = await dialog
        .getByText('The virtual card has its own number, and goes on working.')
        .count();
      await button('Replace card').click();
      await dialog.waitFor({ state: 'detached' });
      return said;
    };
    const works = page.getByText('The virtual card works in the meantime.');
    await replace("It's damaged");
    await page.getByText(/^Ending 0001, ordered /).waitFor();
    expect(
      'a frozen one keeps both frozen, and says nothing of one that works',
      (await account(page)).frozen && (await works.count()) === 0
    );
    expect(
      'a lost one says what happens to it',
      (await replace("It's lost")) === 1
    );
    await works.waitFor();
    const { number } = await ask(page, 'card/number', {});
    const { frozen, card } = await account(page);
    await ask(page, 'card/limits', {
      ...card.limits,
      blocked: ['online'],
    });
    await open(page, app, '/app/card');
    await page.getByText(/^Ending 0005, ordered /).waitFor();
    expect(
      'nor is it said to work with online shops turned down',
      (await works.count()) === 0
    );
    expect(
      'and the virtual one has the number it had, and works',
      number === NUMBER && !frozen && card.last4 === '0005',
      { number, frozen, card }
    );
    await page.close();
  },

  async 'a-trip-opens-other-countries'({ browser, app, expect }) {
    const context = await browser.newContext({
      locale: 'en-US',
      timezoneId: 'UTC',
    });
    await context.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
    const page = await signedIn(context, app, 320);
    await open(page, app, '/app/card');
    const button = name => page.getByRole('button', { name, exact: true });
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    const limits = page.getByRole('dialog', { name: 'Spending limits' });
    const save = trip.getByRole('button', { name: 'Save the notice' });
    const row = page.getByText(/The card works|won't work there/);
    const words = async () =>
      (await row.allInnerTexts()).join(' ').replace(/\s+/g, ' ');
    const says = text => settles(async () => (await words()).includes(text));
    await button('Travel').click();
    await trip.getByRole('combobox').first().fill('Portugal');
    await trip.getByLabel('Start date').fill('12/24/2026');
    await trip.getByLabel('End date').fill('12/26/2026');
    await trip.getByLabel('End date').press('Tab');
    await save.click();
    await page.getByText('Travel notice saved.').first().waitFor();
    await page.getByText('Traveling: Portugal').waitFor();
    expect(
      'other countries are turned down, so it opens these',
      await says(
        'Dec 24 to Dec 26. The card works there on those days, though it turns down other countries.'
      ),
      await words()
    );
    await button('Edit limits').click();
    const other = limits.locator('label', { hasText: 'Other countries' });
    const note = (await other.innerText()).replace(/\s+/g, ' ');
    expect(
      'the limits say what is open, and until when',
      note.includes('Your travel notice opens Portugal, Dec 24 to Dec 26'),
      note
    );
    expect(
      'and it all fits a small phone',
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    );
    await other.click();
    await limits.getByRole('button', { name: 'Save limits' }).click();
    await limits.waitFor({ state: 'detached' });
    expect(
      'with none turned down it changes nothing, and says so',
      await says('needs no notice'),
      await words()
    );
    await page.getByText('Freeze the card').click();
    expect(
      'and a frozen card works nowhere',
      await says("won't work there"),
      await words()
    );
    await context.clock.setFixedTime(new Date('2026-12-26T23:59:00Z'));
    await page.waitForTimeout(11_000);
    expect('it lasts through its last day', await row.first().isVisible());
    await context.clock.setFixedTime(new Date('2026-12-27T00:01:00Z'));
    await page
      .getByText('Traveling: Portugal')
      .waitFor({ state: 'detached', timeout: 20_000 });
    await button('Edit limits').click();
    await other.waitFor();
    expect(
      'and is gone after it, from the limits too',
      !(await other.innerText()).includes('travel notice')
    );
    await context.close();
  },

  async 'a-trip-can-be-taken-back'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    const send = (countries, from, to) =>
      ask(page, 'card/travel', { countries, from, to });
    const refused = [];
    for (const notice of [
      [[], '2099-01-09', '2099-01-20'],
      [Array(13).fill('Iceland'), '2099-01-09', '2099-01-20'],
      [['Iceland'], '2099-02-30', '2099-03-01'],
      [['Iceland'], '2099-01-20', '2099-01-09'],
      [['Iceland'], '2020-01-09', '2020-01-20'],
    ])
      refused.push((await send(...notice)).status);
    expect(
      'the mock refuses a trip that makes no sense',
      refused.every(status => status === 400),
      refused
    );
    await send(['Iceland', 'Japan', 'Kenya'], '2099-01-09', '2099-01-20');
    await open(page, app, '/app/card');
    await page.getByRole('button', { name: 'Edit limits' }).click();
    await page.getByText(/^Your travel notice opens 3 of them, /).waitFor();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Travel', exact: true }).click();
    const trip = page.getByRole('dialog', { name: 'Travel notice' });
    expect(
      'the saved one is there to change',
      (await trip.getByLabel('Start date').inputValue()) === '01/09/2099'
    );
    await trip.getByRole('button', { name: 'Remove the notice' }).click();
    await page.getByText('Travel notice removed.').first().waitFor();
    expect(
      'removing it takes it off the page and the card',
      (await page.getByText(/^Traveling/).count()) === 0 &&
        !(await account(page)).card.travel
    );
    await page.close();
  },

  // An account from before the kinds had these names, and before any trip.
  async 'limits-kept-before-the-new-names-still-load'({
    browser,
    app,
    expect,
  }) {
    const page = await signedIn(browser, app);
    await ask(page, 'card/limits', {
      monthly: 1200,
      perPurchase: 300,
      blocked: ['travel', 'cash'],
    });
    const { card } = await account(page);
    expect('it has no trip', !('travel' in card), card);
    await open(page, app, '/app/card');
    await page
      .getByText('Flights and hotels, Cash machines', { exact: true })
      .waitFor();
    // The names stay inside the box's own padding, however many there are.
    for (const blocked of [
      ['travel', 'abroad'],
      ['travel', 'abroad', 'online'],
      ['travel', 'abroad', 'online', 'restaurants', 'cash'],
    ]) {
      await ask(page, 'card/limits', {
        monthly: 1200,
        perPurchase: 300,
        blocked,
      });
      await open(page, app, '/app/card');
      const said = page.getByText(/^Flights and hotels, /);
      await said.waitFor();
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const room = await said.evaluate(node => {
          const words = document.createRange();
          words.selectNodeContents(node);
          const box = node.closest('.box').getBoundingClientRect();
          const text = words.getBoundingClientRect();
          return Math.min(text.left - box.left, box.right - text.right);
        });
        expect(`${blocked.length} fit at ${width}`, room >= 20, room);
      }
    }
    await ask(page, 'card/limits', {
      monthly: 1200,
      perPurchase: 300,
      blocked: ['travel', 'cash'],
    });
    await open(page, app, '/app/card');
    await page.getByRole('button', { name: 'Edit limits' }).click();
    const dialog = page.getByRole('dialog', { name: 'Spending limits' });
    await dialog.getByRole('button', { name: 'Save limits' }).click();
    await dialog.waitFor({ state: 'detached' });
    const { limits } = (await account(page)).card;
    expect(
      'and saving them again keeps them',
      limits.monthly === 1200 && limits.blocked.join() === 'travel,cash',
      limits
    );
    await page.close();
  },

  // An order that fills loads the page again, under whatever is open on it.
  async 'a-dialog-outlasts-an-order-that-fills'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    // Its price is already there, so it fills as soon as the page knows of it.
    const bid = async () =>
      (
        await ask(page, 'waiting', {
          symbol: 'HRWG',
          side: 'buy',
          shares: 0.01,
          limit: 900,
          price: 1000,
        })
      ).order.id;
    const filled = async id => {
      const isFilled = await settles(async () =>
        (await account(page)).waiting.every(order => order.id !== id)
      );
      // Time for the page to load again after it.
      await page.waitForTimeout(1500);
      return isFilled;
    };
    const asks = page.getByLabel('Your password');
    const holds = async () =>
      (await asks.count()) === 1 && (await asks.inputValue()) === 'half a pass';
    await open(page, app, '/app/transfers');
    await page.getByRole('radio', { name: 'Money out' }).click();
    await page.getByLabel('Amount', { exact: true }).fill('40');
    let id = await bid();
    await page.getByRole('button', { name: 'Move $40.00 out' }).click();
    await asks.fill('half a pass');
    expect(
      'money out goes on asking who it is',
      (await filled(id)) && (await holds())
    );
    await open(page, app, '/app/card');
    id = await bid();
    await page.getByRole('button', { name: 'Show the virtual card' }).click();
    await asks.fill('half a pass');
    expect(
      'and so does the virtual card',
      (await filled(id)) && (await holds())
    );
    id = await bid();
    await confirm(page);
    const number = page.getByRole('dialog', { name: 'The virtual card' });
    await number.waitFor();
    expect(
      'whose number stays up too',
      (await filled(id)) && (await number.count()) === 1
    );
    await page.close();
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
        await press('a[href$="/#stocks"]', '/#stocks');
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
      log?.(`oakfurrow: ${name}`);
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
