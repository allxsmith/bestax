/**
 * Settlewood in a real browser, against a build of its project, by
 * docs/scripts/part-browser-test.mjs (`browser-test settlewood`): the
 * options change the price and every picture, what they come to reaches the
 * cart, an order needs an address, a delivery day and a test card, its
 * receipt lands in the page viewer's inbox, swatches stop at six, and no
 * page scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const WIDTHS = [320, 390, 768, 1280];
const PAGES = [
  '/',
  '/reviews',
  '/swatches',
  '/delivery',
  '/cart',
  '/checkout',
  '/order/SW-2086',
  '/nowhere',
];

async function open(browser, url, path = '/', width = 1280) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(new URL(path, url).href);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

const pick = (page, group, option) =>
  page
    .getByRole('radiogroup', { name: group })
    .or(page.getByRole('group', { name: group }))
    .locator('label', { hasText: option })
    .click();
const price = page => page.getByTestId('price').textContent();
const box = (page, name) => page.getByRole('textbox', { name, exact: true });

async function addSofa(page) {
  await page.getByRole('button', { name: /^Add to cart/ }).click();
  await page.getByRole('link', { name: 'Checkout' }).waitFor();
}

async function fill(page, zip = '97488') {
  const typed = {
    Email: 'mira.solberg@example.com',
    'First name': 'Mira',
    'Last name': 'Solberg',
    'Street address': '48 Tanner Street',
    City: 'Juniper Flats',
    'ZIP code': zip,
    'Phone, for the courier': '(555) 014-2290',
    'Card number': '0000 0000 0000 0000',
    Expires: '12 / 40',
    'Security code': '123',
  };
  for (const [name, value] of Object.entries(typed))
    await box(page, name).fill(value);
  await page.getByLabel('State', { exact: true }).selectOption('OR');
}

const place = page => page.getByRole('button', { name: /^Place order/ });

const SCENARIOS = {
  async 'every-page-keeps-its-width'({ browser, url, expect }) {
    for (const width of WIDTHS)
      for (const path of PAGES) {
        const page = await open(browser, url, path, width);
        const wide = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(`${path} fits ${width}`, wide <= 0, wide);
        await page.context().close();
      }
  },
  async 'the-options-change-the-price-and-the-pictures'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url);
    expect('it opens on the oat sofa', (await price(page)) === '$2,390');
    await pick(page, 'Size', 'Loveseat');
    // The swatch is what a visitor clicks: bestax hides its radio.
    await page.locator('label:has(input[value="forest"])').click();
    await pick(page, 'Legs', 'Walnut');
    expect(
      'the size, the velvet and the walnut add up',
      (await price(page)) === '$2,170',
      await price(page)
    );
    expect(
      'the pictures say what is picked',
      (await page
        .getByRole('img', {
          name: 'The loveseat in velvet, forest with walnut legs, from the front',
        })
        .count()) > 0
    );
    expect(
      'the measurements are the loveseat’s',
      await page.getByText('168 cm', { exact: true }).isVisible()
    );
    await page.context().close();
  },
  async 'a-zip-code-says-when'({ browser, url, expect }) {
    const page = await open(browser, url);
    const ask = async zip => {
      await box(page, 'ZIP code').fill(zip);
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      return page
        .locator('[role="status"]', { hasText: /\S/ })
        .allTextContents();
    };
    expect('a near one', (await ask('97488')).join().includes('3 to 4 weeks'));
    expect('one we quote', (await ask('99501')).join().includes('We quote'));
    expect('no ZIP at all', (await ask('9')).join().includes('five-digit'));
    await page.context().close();
  },
  async 'an-order-from-the-sofa-to-the-receipt'({ browser, url, expect }) {
    const page = await open(browser, url);
    await addSofa(page);
    await page.getByRole('link', { name: 'Checkout' }).click();
    await page.getByRole('heading', { level: 1, name: 'Checkout' }).waitFor();
    await fill(page);
    await place(page).click();
    const missing = page.getByRole('link', {
      name: 'Pick a delivery day and a time.',
    });
    await missing.waitFor();
    await missing.click();
    expect(
      'the missing day is said, and its link goes there',
      await page.evaluate(() => document.activeElement?.id === 'delivery-day')
    );
    const days = page.locator('#delivery-day');
    await days
      .locator(
        '.booking-calendar button:not([disabled]):not([aria-disabled="true"])'
      )
      .filter({ hasText: /^\d+$/ })
      .last()
      .click();
    await days
      .getByRole('group', { name: 'Delivery times' })
      .locator('button:not([disabled])')
      .first()
      .click();
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Mira' }).waitFor();
    expect(
      'the confirmation says the day',
      await page.getByText('White-glove delivery').first().isVisible()
    );
    const outbox = await page.evaluate(async () =>
      (await window.fetch('/api/demo/outbox')).json()
    );
    expect(
      'the receipt is in the inbox, with the day',
      outbox.messages[0]?.subject.includes('SW-2087') &&
        outbox.messages[0]?.text.includes("We'll bring it on") &&
        outbox.messages[1]?.subject.includes('SW-2086'),
      outbox
    );
    await page.context().close();
  },
  async 'where-it-does-not-deliver'({ browser, url, expect }) {
    const page = await open(browser, url);
    await addSofa(page);
    await page.getByRole('link', { name: 'Checkout' }).click();
    await page.getByRole('heading', { level: 1, name: 'Checkout' }).waitFor();
    await fill(page, '99501');
    await place(page).click();
    await page.getByRole('link', { name: /We quote delivery/ }).waitFor();
    expect('Alaska is sent to the email', true);
    await page.context().close();
  },
  async 'six-swatches-at-most'({ browser, url, expect }) {
    const page = await open(browser, url, '/swatches');
    for (const name of ['Snow', 'Sand', 'Sage', 'Slate', 'Forest'])
      await page.getByText(name, { exact: true }).first().click();
    expect(
      'the rest are off once six are picked',
      await page.getByRole('checkbox', { name: /Rust/ }).isDisabled()
    );
    await page.getByRole('button', { name: 'Send my swatches' }).click();
    expect(
      'an empty address is said at its field',
      await page.getByText('Type your name.').isVisible()
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`settlewood: ${name}`);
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
        await SCENARIOS[name]({ browser, url, expect });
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
