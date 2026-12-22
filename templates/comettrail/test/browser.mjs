/**
 * Comettrail in a real browser, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test comettrail`): every page
 * fits its window, a market order fills, a limit order waits and cancels, an
 * order the balance can't cover is refused, the clock pauses, and the card
 * and Reset. Each scenario starts in a browser context of its own.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const WIDTHS = [320, 390, 768, 1024, 1280];
const SIGNED_IN = [
  '/app',
  '/app/markets',
  '/app/trade/BMTH',
  '/app/orders',
  '/app/card',
];

/** A page signed in as the demo's first account. */
async function signedIn(browser, app, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${app}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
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

/** What the mock keeps, read back through its API. */
const account = page =>
  page.evaluate(async () => (await fetch('/api/exchange/account')).json());

const amount = page => page.getByRole('textbox', { name: /^Amount/ });
const submit = (page, side) =>
  page.getByRole('button', { name: new RegExp(`^${side} .*BMTH$`) });

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of WIDTHS) {
      const page = await signedIn(browser, app, width);
      for (const path of ['/', ...SIGNED_IN]) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(`${path} fits ${width}px`, scroll <= client);
      }
      await page.close();
    }
  },

  async 'a-market-order-fills'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    const before = await account(page);
    await page.getByLabel('Order type').selectOption('Market');
    await amount(page).fill('10');
    await submit(page, 'Buy').click();
    await page.getByText(/^Filled at/).waitFor();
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
    await page.getByText(/^Waiting for/).waitFor();
    const placed = await account(page);
    expect('the order waits', placed.orders[0].status === 'open');
    expect('and nothing is spent yet', placed.cash === before.cash);
    await page
      .getByRole('button', { name: 'Cancel the order to buy 20 BMTH' })
      .click();
    expect(
      'cancelling it takes',
      await settles(
        async () => (await account(page)).orders[0].status === 'cancelled'
      )
    );
  },

  async 'an-order-over-the-balance-is-refused'({ browser, app, expect }) {
    const page = await signedIn(browser, app);
    await open(page, app, '/app/trade/BMTH');
    const { orders } = await account(page);
    await amount(page).fill('999999');
    await submit(page, 'Buy').click();
    await page.getByText(/^The most you can buy is/).waitFor();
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
