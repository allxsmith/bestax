/**
 * Settlewood in a real browser, against a build of its project, by
 * docs/scripts/part-browser-test.mjs (`browser-test settlewood`): the
 * options change the price and every picture, the viewer draws in the page's
 * scheme, what they come to reaches the cart, an order needs an address, a delivery day and a test card, its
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

/** Whether a status region says this after the act, once it has gone quiet. */
async function hears(page, words, act) {
  const line = page.locator('[role="status"]', { hasText: words });
  await line.waitFor({ state: 'detached' });
  await act();
  return line
    .waitFor({ state: 'attached', timeout: 5000 })
    .then(() => true)
    .catch(() => false);
}

/**
 * Keeps what each field says at the moment the focus reaches it, which is what
 * a screen reader reads: whether it's marked wrong, and its message.
 */
const watchFocus = page =>
  page.evaluate(() => {
    window.focused = [];
    document.addEventListener('focusin', ({ target }) => {
      const id = target.getAttribute('aria-describedby');
      window.focused.push({
        id: target.id,
        invalid: target.getAttribute('aria-invalid'),
        message: id && document.getElementById(id)?.textContent,
      });
    });
  });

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

async function pickDay(page) {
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
      await page.getByText('66 in', { exact: true }).isVisible()
    );
    await page.context().close();
  },
  async 'the-viewer-keeps-the-scheme'({ browser, url, expect }) {
    const drawn = {};
    for (const scheme of ['light', 'dark']) {
      const page = await open(browser, url);
      await page
        .getByText(scheme === 'dark' ? 'Dark' : 'Light', { exact: true })
        .last()
        .click();
      await page
        .getByRole('button', { name: /full screen/i })
        .first()
        .click();
      const image = page.getByRole('dialog').locator('img').first();
      await image.waitFor();
      drawn[scheme] = await image.evaluate(async node =>
        (await window.fetch(node.src)).text()
      );
      await page.context().close();
    }
    expect(
      'a dark page opens a dark picture',
      drawn.light.includes('<svg') && drawn.light !== drawn.dark
    );
  },
  async 'a-zip-code-says-when'({ browser, url, expect }) {
    const page = await open(browser, url);
    const ask = async zip => {
      await box(page, 'ZIP code').fill(zip);
      await page.getByRole('button', { name: 'Check', exact: true }).click();
      return page.getByTestId('arrival').textContent();
    };
    expect('a near one', (await ask('97488')).includes('3 to 4 weeks'));
    expect(
      'a territory is quoted, not called a typo',
      (await ask('96910')).includes('We quote')
    );
    expect('one we quote', (await ask('99501')).includes('We quote'));
    expect('no ZIP at all', (await ask('9')).includes('five-digit'));
    for (const time of ['first', 'second'])
      expect(
        `it is read out the ${time} time it is asked`,
        await hears(page, /five-digit/, () =>
          box(page, 'ZIP code').press('Enter')
        )
      );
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
    await pickDay(page);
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
  async 'a-reset-while-the-order-is-sent-is-told'({ browser, url, expect }) {
    const page = await open(browser, url);
    await addSofa(page);
    // Long enough for the other tab to act before the store answers.
    await page.addInitScript(() => {
      const real = window.setTimeout;
      window.setTimeout = (act, wait, ...rest) =>
        real(act, wait === 700 ? 3000 : wait, ...rest);
    });
    await page.goto(new URL('/checkout', url).href);
    await page.getByRole('heading', { level: 1, name: 'Checkout' }).waitFor();
    await fill(page);
    await pickDay(page);
    const other = await page.context().newPage();
    await other.goto(url);
    await other.getByRole('heading', { level: 1 }).waitFor();
    await place(page).click();
    await other.evaluate(() =>
      window.fetch('/api/demo/reset', { method: 'POST' })
    );
    await page.getByText('Nothing to check out yet').waitFor();
    const told = await page
      .getByText(/The demo was reset/)
      .waitFor({ timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    expect('the emptied checkout says why nothing was placed', told);
    expect(
      'and the focus is on it, so it is read out',
      told &&
        (await page.evaluate(() =>
          document.activeElement?.textContent.includes('The demo was reset')
        ))
    );
    await page.context().close();
  },
  async 'where-it-does-not-deliver'({ browser, url, expect }) {
    const page = await open(browser, url);
    await addSofa(page);
    await page.getByRole('link', { name: 'Checkout' }).click();
    await page.getByRole('heading', { level: 1, name: 'Checkout' }).waitFor();
    // A space before it, as a paste can leave.
    await fill(page, ' 99501');
    await place(page).click();
    await page.getByRole('link', { name: /We quote delivery/ }).waitFor();
    expect('Alaska is sent to the email', true);
    await page.context().close();
  },
  async 'the-old-sofa-leaves-with-a-new-one'({ browser, url, expect }) {
    const page = await open(browser, url);
    await addSofa(page);
    await page.getByRole('link', { name: /^View cart/ }).click();
    await page.getByRole('heading', { level: 1, name: 'Your cart' }).waitFor();
    await page.getByText('Take my old sofa, $99').click();
    await page.getByText('$2,489.00').first().waitFor();
    await page
      .getByRole('button', { name: /^Remove/ })
      .first()
      .click();
    await page.getByText('Nothing in your cart yet').waitFor();
    expect('no sofa, so nothing to take one away', true);
    // The cart moves it in the frame after the line goes.
    const moved = await page
      .waitForFunction(
        () => document.activeElement?.id === 'cart-empty',
        null,
        { timeout: 5000 }
      )
      .then(
        () => true,
        () => false
      );
    expect('the focus goes to the empty cart’s heading', moved);
    await page.context().close();
  },
  async 'the-focus-outlives-a-filter'({ browser, url, expect }) {
    const page = await open(browser, url, '/reviews');
    const at = () =>
      page.evaluate(
        () =>
          document.activeElement?.id ||
          document.activeElement?.getAttribute('aria-label')
      );
    const five = page.getByRole('button', { name: '5 stars', exact: true });
    await five.click();
    await page.getByRole('button', { name: 'Remove 5 stars' }).focus();
    await page.keyboard.down('Enter');
    expect(
      'a star’s tag hands it to the star buttons',
      (await at()) === 'stars'
    );
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(
      'and Enter held down leaves the filter off',
      (await five.getAttribute('aria-pressed')) === 'false'
    );
    await page.getByPlaceholder(/Search reviews/).fill('zzz');
    await page.getByRole('button', { name: 'Show every review' }).click();
    expect('clearing hands it to the reviews', (await at()) === 'Reviews');
    await page.context().close();
  },
  async 'the-delivery-table-fits-a-phone'({ browser, url, expect }) {
    const page = await open(browser, url, '/delivery', 320);
    const over = await page
      .locator('.table-container')
      .evaluate(node => node.scrollWidth - node.clientWidth);
    expect('no column is cut off at 320', over <= 0, over);
    await page.context().close();
  },
  async 'swatches-can-be-sent-again'({ browser, url, expect }) {
    const page = await open(browser, url, '/swatches');
    await box(page, 'Name').fill('Mira Solberg');
    await box(page, 'Street address').fill('48 Tanner Street');
    await box(page, 'City and state').fill('Juniper Flats, OR');
    for (const time of ['first', 'second'])
      expect(
        `Enter in the field it is about reads its problem the ${time} time`,
        await hears(page, /Type a five-digit/, async () => {
          await box(page, 'ZIP code').focus();
          await page.keyboard.press('Enter');
        })
      );
    await box(page, 'ZIP code').fill('97488');
    await page.getByRole('button', { name: 'Send my swatches' }).click();
    await page.getByRole('heading', { name: '1 swatch on the way' }).waitFor();
    expect(
      'the focus goes to the thank-you',
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute('aria-label') ===
          '1 swatch on the way'
      )
    );
    await page.getByRole('link', { name: 'Free swatches' }).first().click();
    await page
      .getByRole('heading', { name: 'Feel the fabric first' })
      .waitFor();
    expect('the link brings the form back', true);
    await page.context().close();
  },
  async 'the-calendar-follows-the-zip-code'({ browser, url, expect }) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2027-01-04T10:00:00'));
    await page.goto(url);
    await addSofa(page);
    await page.getByRole('link', { name: 'Checkout' }).click();
    const month = page.locator('#delivery-day');
    await month.getByText('January 2027').waitFor();
    await box(page, 'ZIP code').fill('10001');
    await month.getByText('February 2027').waitFor();
    expect('it opens on the first month with a day', true);
    await context.close();
  },
  async 'six-swatches-at-most'({ browser, url, expect }) {
    const page = await open(browser, url, '/swatches');
    for (const name of ['Snow', 'Sand', 'Sage', 'Slate', 'Forest'])
      await page.getByText(name, { exact: true }).first().click();
    expect(
      'the rest are off once six are picked',
      await page.getByRole('checkbox', { name: /Rust/ }).isDisabled()
    );
    await page.getByRole('button', { name: 'Remove Forest' }).click();
    expect(
      'taking one off its tag frees a place and keeps the focus near',
      (await page.getByRole('checkbox', { name: /Rust/ }).isEnabled()) &&
        (await page.evaluate(
          () => document.activeElement?.id === 'your-swatches'
        ))
    );
    await watchFocus(page);
    for (const time of ['first', 'second']) {
      await page.getByRole('button', { name: 'Send my swatches' }).click();
      const landed = await page.evaluate(() => window.focused.at(-1));
      expect(
        `the field has its problem as the focus reaches it the ${time} time`,
        landed?.id === 'swatches-name' &&
          landed.invalid === 'true' &&
          landed.message?.includes('Type your name.'),
        JSON.stringify(landed)
      );
      // A corrected field loses its mark, so the next refusal starts afresh.
      await box(page, 'Name').fill('M');
      await box(page, 'Name').fill('');
    }
    await page.getByRole('button', { name: 'Send my swatches' }).click();
    expect(
      'an empty address is said at its field',
      await page.getByText('Type your name.').isVisible()
    );
    await page.context().close();
  },

  async 'the-focus-stays-in-the-drawer'({ browser, url, expect }) {
    const page = await open(browser, url);
    await addSofa(page);
    const drawer = page.getByRole('dialog');
    await drawer
      .getByRole('button', { name: 'Add Settlewood Ottoman' })
      .click();
    expect(
      'adding what goes with the sofa hands the focus to the cart',
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute('aria-label') ===
            'What is in your cart' &&
          document.activeElement.textContent.includes('Settlewood Ottoman')
      )
    );
    await page.context().close();
  },
  async 'an-emptied-drawer-stays-shut'({ browser, url, expect }) {
    const page = await open(browser, url);
    await addSofa(page);
    const other = await page.context().newPage();
    await other.goto(url);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^Remove/ })
      .click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await addSofa(other);
    await page
      .getByRole('link', { name: 'Cart, 1 item' })
      .first()
      .waitFor({ state: 'attached' });
    // Long enough for a drawer that was going to open to be open.
    await page.waitForTimeout(500);
    expect(
      'a sofa added in another tab does not open it',
      !(await page.getByRole('dialog').isVisible())
    );
    await page.context().close();
  },
  async 'a-swatch-shows-its-focus'({ browser, url, expect }) {
    const page = await open(browser, url, '/swatches');
    const card = page.locator('.swatch-card').first();
    await card.getByRole('checkbox').focus();
    await page.keyboard.press('Space');
    const { overflow, outline } = await card.evaluate(node => {
      const ring = window.getComputedStyle(
        node.querySelector('.checkbox-card-content'),
        '::before'
      );
      return {
        overflow: window.getComputedStyle(node).overflow,
        outline: ring.outlineStyle,
      };
    });
    expect(
      'its outline is drawn, and the card does not cut it off',
      outline !== 'none' && overflow === 'visible',
      { overflow, outline }
    );
    await page.context().close();
  },
  async 'the-average-adds-up'({ browser, url, expect }) {
    const page = await open(browser, url, '/reviews');
    const counts = (
      await page.locator('.review-spread-count').allTextContents()
    ).map(Number);
    const all = counts.reduce((sum, each) => sum + each, 0);
    const stars = counts.reduce((sum, each, at) => sum + each * (5 - at), 0);
    const shown = await page.locator('.review-summary-average').textContent();
    expect(
      'the average on the page is what its bars come to',
      Number(shown) === Math.round((stars / all) * 10) / 10,
      { counts, shown }
    );
    await page.context().close();
  },

  // On the page a tab opened at, a link to a section once took the page's own
  // place. Each browser restores a place in its own way, so each is tried.
  async 'back-after-a-section-link'({ playwright, url, expect }) {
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
        await page.goto(new URL('/', url).href);
        const link = page.locator('a[href="#reviews"]').first();
        await link.waitFor();
        await leaveAt('the page scrolls', 150);
        // Pressed where it is, since a mouse would scroll to it first.
        await link.evaluate(node => node.click());
        await page.waitForURL(url => url.hash === '#reviews');
        // Some browsers go to the section a moment after the address changes.
        await page.waitForTimeout(300);
        await leaveAt('and so does its section', 500);
        await page.goBack();
        await isAt('Back returns to where the link was followed', 150);
        await page.goForward();
        await isAt('and Forward to where the section was left', 500);
        await page.close();
      } finally {
        await browser.close();
      }
    }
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
        await SCENARIOS[name]({ playwright, browser, url, expect });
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
