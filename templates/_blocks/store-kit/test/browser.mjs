/**
 * The store kit in a real browser, against a build of its preview (an
 * invented stationer's notebook), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:store-kit`): the cart adds up, is saved under its key
 * and is still there after a reload, a second tab follows the first, a
 * browser that blocks storage still gets a cart that works, and whatever
 * else was saved under the key is dropped, not trusted.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

const KEY = 'store-kit-preview-cart';

const count = page => page.getByTestId('count').textContent();
const total = page => page.getByTestId('total').textContent();
const add = page => page.getByRole('button', { name: 'Add a notebook' });

const SCENARIOS = {
  async 'the-cart-adds-up-and-outlives-a-reload'({ context, url, expect }) {
    const page = await context.newPage();
    await page.goto(url);
    expect('it starts empty', (await count(page)).startsWith('0 notebooks'));
    await add(page).click();
    await add(page).click();
    expect('two adds make two', (await count(page)).startsWith('2 notebooks'));
    expect(
      'the sums are in cents, written as dollars',
      (await total(page)) === '$29.00 and $5.00 shipping',
      await total(page)
    );
    const saved = await page.evaluate(key => localStorage.getItem(key), KEY);
    expect(
      'one line is saved, with its quantity',
      JSON.parse(saved).lines.length === 1 &&
        JSON.parse(saved).lines[0].quantity === 2,
      saved
    );
    await page.reload();
    expect(
      'the cart is still there after a reload',
      (await count(page)).startsWith('2 notebooks'),
      await count(page)
    );
    await add(page).click();
    await add(page).click();
    expect(
      'shipping is free from the subtotal the template names',
      (await total(page)) === '$58.00 and $0.00 shipping',
      await total(page)
    );
    await page.getByRole('button', { name: 'Take them out' }).click();
    expect(
      'removing empties it',
      (await count(page)).startsWith('0 notebooks')
    );
  },

  // A visitor may come back to a cart saved before its lines had `addedAt`.
  async 'a-cart-saved-without-addedAt-still-works'({ context, url, expect }) {
    const page = await context.newPage();
    await page.goto(url);
    await add(page).click();
    await add(page).click();
    const line = () =>
      page.evaluate(key => JSON.parse(localStorage.getItem(key)).lines[0], KEY);
    expect(
      'a new line says when it was added',
      Number.isInteger((await line()).addedAt),
      await line()
    );
    await page.evaluate(key => {
      const held = JSON.parse(localStorage.getItem(key));
      for (const each of held.lines) delete each.addedAt;
      localStorage.setItem(key, JSON.stringify(held));
    }, KEY);
    await page.reload();
    expect(
      'the older cart loads whole',
      (await count(page)).startsWith('2 notebooks'),
      await count(page)
    );
    await add(page).click();
    expect(
      'and takes one more, still as the line it was',
      (await count(page)).startsWith('3 notebooks') &&
        !('addedAt' in (await line())),
      await line()
    );
  },

  async 'a-second-tab-follows-the-first'({ context, url, expect }) {
    const first = await context.newPage();
    await first.goto(url);
    const second = await context.newPage();
    await second.goto(url);
    await add(first).click();
    await second
      .getByTestId('count')
      .filter({ hasText: '1 notebook in' })
      .waitFor();
    expect('the other tab shows the line', true);
  },

  // A change rereads storage first. When that finds the cart already changed,
  // and the change asked for is then nothing to do, the page still follows.
  async 'a-change-that-finds-a-newer-cart-shows-it'({ context, url, expect }) {
    const page = await context.newPage();
    await page.goto(url);
    await add(page).click();
    await add(page).click();
    // What another tab would have saved, before this tab hears of it.
    await page.evaluate(
      key => localStorage.setItem(key, JSON.stringify({ lines: [] })),
      KEY
    );
    await page.getByRole('button', { name: 'Take them out' }).click();
    expect(
      'removing a line that is already gone shows the cart as it is',
      (await count(page)).startsWith('0 notebooks'),
      await count(page)
    );
  },

  // A private window or an embedded preview can refuse storage. The cart
  // then lives in memory, and nothing throws.
  async 'blocked-storage-still-gets-a-cart'({ context, url, expect }) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.addInitScript(() => {
      const refuse = () => {
        throw new DOMException('Storage is blocked', 'SecurityError');
      };
      Storage.prototype.getItem = refuse;
      Storage.prototype.setItem = refuse;
      Storage.prototype.removeItem = refuse;
    });
    await page.goto(url);
    await add(page).click();
    await add(page).click();
    expect(
      'the cart counts in memory',
      (await count(page)).startsWith('2 notebooks'),
      await count(page)
    );
    expect('nothing threw', errors.length === 0, errors);
  },

  // Storage holds whatever was last written under the key, by an older
  // version of the site or by hand, so a line is kept only if it is one.
  async 'a-saved-cart-is-checked-not-trusted'({ context, url, expect }) {
    const page = await context.newPage();
    await page.goto(url);
    await page.evaluate(key => {
      localStorage.setItem(
        key,
        JSON.stringify({
          lines: [
            { id: 'a', productId: 'a', name: 'Kept', price: 100, quantity: 3 },
            { id: 'b', productId: 'b', name: 'No price', quantity: 1 },
            { id: 'c', productId: 'c', name: 'Minus', price: -5, quantity: 1 },
            { id: 'a', productId: 'a', name: 'Twice', price: 1, quantity: 9 },
            'not a line',
          ],
        })
      );
    }, KEY);
    await page.reload();
    expect(
      'only the line that is one is kept',
      (await count(page)).startsWith('3 notebooks') &&
        (await total(page)).startsWith('$3.00'),
      [await count(page), await total(page)]
    );
    await page.evaluate(key => localStorage.setItem(key, '{not json'), KEY);
    await page.reload();
    expect(
      'a string that is no cart reads as an empty one',
      (await count(page)).startsWith('0 notebooks'),
      await count(page)
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`store-kit: ${name}`);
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
      // A context of its own, so nothing one scenario saves reaches the next.
      const context = await browser.newContext();
      try {
        await SCENARIOS[name]({ context, url, expect });
      } catch (error) {
        log?.(`  failed: runs (${String(error).split('\n')[0]})`);
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
