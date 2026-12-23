/**
 * Hemlark, in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test hemlark`):
 *
 *   fits      every page is no wider than the window, on phones and a laptop
 *   shop      a filter narrows the pieces and is there on the way back from one,
 *             and three that match nothing offer a way out
 *   product   adding with no size asks for one and focuses the sizes
 *   checkout  the last of a size goes in the bag, survives a reload, is
 *             declined on one card, goes through on another, and is sold out
 *             afterwards, with its receipt in the outbox
 *   account   the demo account sees its orders, and a repair starts from one
 *   keeps     a review and a saved piece are there after a reload
 *   finds     what a search, a filter and a quick add bring is what was asked for
 *   dates     no order is promised on a weekend or a holiday
 *   writes    a message outlives the page's own links, its opener isn't taken for
 *             an answer, and a review says only what was answered
 *   refuses   a form that is refused says why, each time
 *   tabs      stock another tab sold stays sold
 *   focus     a button that goes once it's pressed hands the keyboard on
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const PIECE = '/products/fieldwork-overshirt';
const PUBLIC = [
  '/',
  '/shop',
  '/shop/sale',
  PIECE,
  '/bag',
  '/checkout',
  '/order/HL-23960',
  '/saved',
  '/help',
  '/no-such-page',
];
const SIGNED_IN = ['/account/orders', '/account/security'];

async function signIn(page, app) {
  await page.goto(`${app}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  const problem = await page.evaluate(async () => {
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'demo@example.com' }),
    });
    return signed.ok ? null : `signing in answered ${signed.status}`;
  });
  if (problem) throw new Error(problem);
}

const open = async (page, app, path) => {
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor();
};

/** Puts one of a piece in the bag, from its own page. */
async function add(page, app, path, size) {
  await open(page, app, path);
  await page.locator('#size label', { hasText: size }).first().click();
  await page.getByRole('button', { name: /^Add to bag/ }).click();
  await page.getByRole('dialog').waitFor();
}

/** Fills in the checkout, all but the card. */
async function fillCheckout(page) {
  for (const [label, value] of [
    ['Email', 'wren.adair@example.com'],
    ['First name', 'Wren'],
    ['Last name', 'Adair'],
    ['Street address', '12 Fuller Lane'],
    ['City', 'Juniper Flats'],
    ['ZIP code', '97488'],
    [/^Phone/, '(555) 014-2290'],
  ])
    await page.getByLabel(label).first().fill(value);
  await page.getByLabel('State').first().selectOption('OR');
}

/** Types a test card, with a date to come and any code. */
async function fillCard(page, number) {
  await page.getByLabel('Card number').first().fill(number);
  await page.getByLabel('Expires').first().fill('12 / 40');
  await page.getByLabel('Security code').first().fill('123');
}

const laptop = browser =>
  browser.newPage({ viewport: { width: 1280, height: 900 } });

const SCENARIOS = {
  async fits({ browser, app, expect }) {
    for (const width of [320, 390, 768, 1024]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await signIn(page, app);
      await add(page, app, PIECE, 'M');
      for (const path of [...PUBLIC, ...SIGNED_IN]) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(
          `${path} is no wider than the window, ${width}`,
          scroll <= client,
          { scroll, client }
        );
      }
      await page.close();
    }
  },

  async shop({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, '/shop');
    const count = page.locator('main [role="status"]').first();
    const all = await count.textContent();
    await page.getByRole('button', { name: 'Knitwear', exact: true }).click();
    await page.waitForURL(/category=Knitwear/);
    const fewer = await count.textContent();
    expect('a pill narrows the pieces', fewer !== all, { all, fewer });
    await page.locator('.product-card a').first().click();
    await page.waitForURL(/\/products\//);
    await page.goBack();
    await page.waitForURL(/category=Knitwear/);
    const kept = await count
      .filter({ hasText: fewer })
      .waitFor({ timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    expect('the way back brings the filter', kept, {
      fewer,
      now: await count.textContent(),
    });
    await open(page, app, '/shop?size=XXL&color=Plum&material=Linen');
    const clear = page.getByRole('button', { name: 'Clear filters' });
    expect('no match offers a way out', await clear.isVisible(), {});
    await clear.click();
    await page.waitForFunction(
      words =>
        document.querySelector('main [role="status"]')?.textContent === words,
      all
    );
    await page.close();
  },

  async product({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, PIECE);
    await page.getByRole('button', { name: /^Add to bag/ }).click();
    const asks = page.getByText('Pick a size to add this to your bag.');
    await asks.waitFor();
    expect(
      'the sizes take the focus',
      await page.evaluate(() =>
        document.querySelector('#size')?.contains(document.activeElement)
      ),
      {}
    );
    await page.close();
  },

  async checkout({ browser, app, expect }) {
    const page = await laptop(browser);
    // The Pleated Midi Skirt has one left in Sky, M.
    const skirt = '/products/pleated-midi-skirt?color=Sky';
    await add(page, app, skirt, 'M');
    await page.reload();
    await open(page, app, '/checkout');
    const place = page.getByRole('button', { name: /^Place order/ });
    await place.click();
    const problems = page.getByRole('group', { name: /need a look/ });
    await problems.waitFor();
    await fillCheckout(page);
    await fillCard(page, '0000 0000 0000 0002');
    await place.click();
    await page.getByText('That test card was declined.').first().waitFor();
    await fillCard(page, '0000 0000 0000 0000');
    await place.click();
    await page.waitForURL(/\/order\/HL-\d+/);
    expect(
      'the confirmation thanks the buyer',
      await page.getByText('Thank you, Wren').isVisible(),
      {}
    );
    const outbox = await page.evaluate(async () =>
      (await fetch('/api/demo/outbox')).text()
    );
    expect('the receipt is in the outbox', outbox.includes('Hemlark order'), {
      outbox: outbox.slice(0, 200),
    });
    const bag = await page.evaluate(() => localStorage.getItem('hemlark-bag'));
    expect('the bag is empty', !bag?.includes('pleated'), { bag });
    await open(page, app, skirt);
    expect(
      'what sold is gone from the shelf',
      await page.locator('#size input[value="M"]').isDisabled(),
      {}
    );
    await page.close();
  },

  async account({ browser, app, expect }) {
    const page = await laptop(browser);
    await signIn(page, app);
    await open(page, app, '/account/orders');
    const orders = page.getByRole('article');
    expect('the demo account has orders', (await orders.count()) >= 3, {
      count: await orders.count(),
    });
    await page.getByRole('button', { name: 'Track' }).first().click();
    await page.getByText('Packing').first().waitFor();
    await page.getByRole('link', { name: 'Request a repair' }).first().click();
    await page.waitForURL(/\/help\?order=HL-/);
    const number = await page.locator('#write-order').inputValue();
    expect('a repair opens with its order', /^HL-\d+$/.test(number), {
      number,
    });
    await page.close();
  },

  async finds({ browser, app, expect }) {
    const page = await laptop(browser);
    const names = async () =>
      (await page.locator('main .product-card-link').allTextContents()).map(
        name => name.trim()
      );
    await open(page, app, '/shop?q=men');
    const men = await names();
    expect(
      'men brings no piece cut only for women',
      men.length > 0 && !men.includes('Linen Day Dress'),
      { men }
    );
    await open(page, app, '/shop?color=Plum&size=XXL');
    const plum = await page.locator('.product-card').count();
    expect('a color sold out in a size is not in it', plum === 0, { plum });
    await open(page, app, '/shop?color=Fern');
    const beanie = page
      .locator('.product-card')
      .filter({ hasText: 'Fisherman Beanie' });
    await beanie.hover();
    await beanie.getByRole('button', { name: /quick add/i }).click();
    expect(
      'quick add asks where the color shown is sold out',
      await page
        .getByRole('dialog', { name: 'Fisherman Beanie' })
        .waitFor({ timeout: 3000 })
        .then(() => true)
        .catch(() => false),
      {}
    );
    await open(page, app, '/help');
    await page.keyboard.press('Control+K');
    const box = page.getByRole('dialog').getByRole('combobox');
    await box.fill('zeppelin');
    await page.getByText('Nothing matches “zeppelin”').waitFor();
    await page.keyboard.press('Escape');
    await box.waitFor({ state: 'hidden' });
    await page.keyboard.press('Control+K');
    expect(
      'the search opens afresh',
      await page.getByText('Most loved').first().isVisible(),
      {}
    );
    await box.fill('care for linen');
    await page
      .getByRole('option', { name: 'How should I care for linen?' })
      .click();
    await page.waitForURL(/q=/);
    const held = page.getByRole('searchbox', { name: 'Search help' });
    await page.waitForTimeout(300);
    expect(
      'an answer picked on the help page shows there',
      (await held.inputValue()) === 'How should I care for linen?',
      { held: await held.inputValue() }
    );
    await page.close();
  },

  async dates({ browser, app, expect }) {
    // Christmas, Thanksgiving, and a Fourth of July taken on the Friday.
    for (const [today, standard, express] of [
      ['2026-12-22', 'Mon, Dec 28 to Wed, Dec 30', 'Thu, Dec 24'],
      ['2026-12-23', 'Tue, Dec 29 to Thu, Dec 31', 'Mon, Dec 28'],
      ['2026-11-24', 'Mon, Nov 30 to Wed, Dec 2', 'Fri, Nov 27'],
      ['2026-07-01', 'Tue, Jul 7 to Thu, Jul 9', 'Mon, Jul 6'],
    ]) {
      const page = await laptop(browser);
      await page.clock.setFixedTime(new Date(`${today}T12:00:00`));
      await open(page, app, PIECE);
      const promise = await page
        .getByText(/^Order today, arrives/)
        .first()
        .textContent();
      expect(
        `a piece ordered on ${today} is promised on days we deliver`,
        promise.trim() === `Order today, arrives ${standard}`,
        { promise }
      );
      await add(page, app, PIECE, 'M');
      await open(page, app, '/checkout');
      const shipping = await page.locator('main').innerText();
      expect(
        `the checkout says the same on ${today}`,
        shipping.includes(`Arrives ${standard}`) &&
          shipping.includes(`Arrives ${express}`),
        { shipping: shipping.match(/Arrives.*/g) }
      );
      await page.close();
    }
  },

  async writes({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, '/help?order=HL-23960&topic=Repairs#write');
    const text = page.locator('#write-text');
    const opener = await text.inputValue();
    for (const words of [opener, `${opener.trim()} cuff`]) {
      await text.fill(words);
      await page.getByRole('button', { name: 'Send', exact: true }).click();
      const asked = await page
        .getByText('Tell us a little more')
        .first()
        .waitFor({ timeout: 3000 })
        .then(() => true)
        .catch(() => false);
      expect('the opener is no answer on its own', opener && asked, { words });
    }
    await text.fill('The left cuff has come undone.');
    await page.getByRole('button', { name: 'Answers on shipping' }).click();
    await page.waitForURL(/topic=Shipping/);
    await page.waitForTimeout(300);
    expect(
      'a topic leaves the message and its order alone',
      (await text.inputValue()).includes('left cuff') &&
        (await page.locator('#write-order').inputValue()) === 'HL-23960',
      { text: await text.inputValue() }
    );
    await open(page, app, '/products/cobble-low-sneaker');
    await page.getByRole('button', { name: 'Size guide' }).click();
    const guide = page.getByRole('dialog');
    await guide.getByText('in', { exact: true }).click();
    const lengths = await guide
      .locator('tbody td:nth-child(2)')
      .allTextContents();
    expect(
      'no two shoe sizes read the same in inches',
      lengths.length > 1 && new Set(lengths).size === lengths.length,
      { lengths }
    );
    await open(page, app, PIECE);
    await page.getByRole('button', { name: 'Write a review' }).click();
    const form = page.getByRole('dialog');
    const answers = [
      await form.getByLabel('Size bought').inputValue(),
      await form.getByLabel('How it fits').inputValue(),
    ];
    expect(
      'a review starts with nothing said on size or fit',
      answers.every(answer => answer === 'Rather not say'),
      { answers }
    );
    await page.close();
  },

  // Sent with Enter, the field has the focus already, so a screen reader hears
  // why only if the page says it, and says it again the second time.
  async refuses({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, '/');
    const field = page.locator('#letters-email');
    await field.fill('wren');
    const said = page
      .getByRole('status')
      .getByText('Enter an email like name@example.com.');
    for (const time of ['first', 'second']) {
      await field.press('Enter');
      const heard = await said
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(() => true)
        .catch(() => false);
      expect(`the letter says why the ${time} time`, heard, {});
      // What was said clears itself, so the second time is a new line.
      if (heard) await said.waitFor({ state: 'detached' });
    }
    await field.fill('wren@example.com');
    await field.press('Enter');
    await page.getByText('You’re on the list.').waitFor();
    expect(
      'the thanks take the keyboard from the form',
      await page.evaluate(() =>
        document.activeElement?.textContent.includes('You’re on the list.')
      ),
      { focus: await page.evaluate(() => document.activeElement?.tagName) }
    );
    await open(page, app, '/saved');
    await page
      .getByRole('button', { name: 'Add the Brackenrib Crew Knit to your bag' })
      .click();
    expect(
      'adding a saved piece with no size goes to its sizes',
      await page.evaluate(
        () => document.activeElement?.id === 'pick-brackenrib-crew-knit'
      ),
      { focus: await page.evaluate(() => document.activeElement?.id) }
    );
    await page.close();
  },

  async tabs({ browser, app, expect }) {
    const page = await laptop(browser);
    await add(page, app, PIECE, 'M');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Checkout' })
      .click();
    await page.waitForURL(/\/checkout/);
    // What another tab writes when it sells the last skirt.
    await page.evaluate(() =>
      localStorage.setItem(
        'hemlark-sold',
        JSON.stringify({ 'pleated-midi-skirt:Sky:M': 1 })
      )
    );
    await fillCheckout(page);
    await fillCard(page, '0000 0000 0000 0000');
    await page.getByRole('button', { name: /^Place order/ }).click();
    await page.waitForURL(/\/order\/HL-\d+/);
    const sold = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('hemlark-sold'))
    );
    expect(
      'an order here keeps what another tab sold',
      sold['pleated-midi-skirt:Sky:M'] === 1 &&
        sold['fieldwork-overshirt:Clay:M'] === 1,
      { sold }
    );
    await page.close();
  },

  async focus({ browser, app, expect }) {
    const page = await laptop(browser);
    const main = page.locator('main');
    const press = async name => {
      const button = main.getByRole('button', { name }).first();
      await button.focus();
      await page.keyboard.press('Enter');
    };
    // Where the keyboard is: `body` when the button took it along.
    const lands = async (step, selector) => {
      const landed = await page
        .waitForFunction(
          target => document.activeElement?.matches(target),
          selector,
          { timeout: 3000 }
        )
        .then(() => true)
        .catch(() => false);
      expect(step, landed, {
        focus: await page.evaluate(() =>
          document.activeElement?.outerHTML.slice(0, 120)
        ),
      });
    };
    await open(page, app, '/help');
    await main.getByRole('searchbox').first().fill('zeppelin');
    await press('Show every question');
    await lands('help: to the search box', 'input[type="search"]');
    const none = '/shop?size=XXL&color=Plum&material=Linen';
    await open(page, app, none);
    await press('Clear filters');
    await lands('shop: clearing the filters, to the results', '#results');
    await open(page, app, none);
    await press('Remove “Linen”');
    await lands('shop: taking one filter off, to the results', '#results');
    await open(page, app, '/shop');
    await press('Show more');
    await lands('shop: showing more, to a card', '#pieces [role="listitem"]');
    // Down again with no up between is what a held key sends.
    await open(page, app, '/shop');
    await main.getByRole('button', { name: 'Show more' }).focus();
    for (let held = 0; held < 4; held += 1) {
      await page.keyboard.down('Enter');
      await page.waitForTimeout(150);
    }
    await page.keyboard.up('Enter');
    expect(
      'shop: a held Enter shows more and opens nothing',
      new URL(page.url()).pathname === '/shop',
      { url: page.url() }
    );
    await open(page, app, '/saved?list=linen-day-dress,cobble-low-sneaker');
    await press('Save them all');
    await lands('saved: saving a list, to the title', 'h1');
    await open(page, app, '/saved');
    await press('Save Brackenrib Crew Knit');
    await lands('saved: taking a piece off, to the title', 'h1');
    // With these in the bag, the beanie is the tote's pairing and has none
    // of its own left, so its button goes for good.
    for (const piece of [
      'brackenrib-crew-knit',
      'longmere-wool-coat',
      'fieldwork-overshirt',
      'linen-day-dress',
    ])
      await add(page, app, `/products/${piece}`, 'M');
    await open(page, app, '/products/market-canvas-tote');
    await main.getByRole('button', { name: /^Add to bag/ }).click();
    const pair = page
      .getByRole('dialog')
      .getByRole('button', { name: 'Add Fisherman Beanie' });
    await pair.focus();
    await page.keyboard.press('Enter');
    await pair.waitFor({ state: 'detached' });
    await lands(
      'drawer: adding the last pairing, to its lines',
      '#added-lines'
    );
    await page.evaluate(() => localStorage.removeItem('hemlark-bag'));
    await add(page, app, PIECE, 'M');
    await open(page, app, '/bag');
    await press(/^Remove/);
    await lands('bag: taking the last piece out, to the title', 'h1');
    await page.close();
  },

  async keeps({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, PIECE);
    const save = page
      .getByRole('button', { name: 'Save Fieldwork Overshirt' })
      .first();
    await save.click();
    await page.reload();
    await save.waitFor();
    expect(
      'a saved piece stays saved',
      (await save.getAttribute('aria-pressed')) === 'true',
      {}
    );
    await page.evaluate(() =>
      localStorage.setItem(
        'hemlark-reviews',
        JSON.stringify([
          {
            id: 'own-1',
            piece: 'fieldwork-overshirt',
            name: 'You',
            stars: 5,
            title: 'Mended twice already',
            text: 'Still the one I reach for.',
            date: '2026-12-20',
          },
        ])
      )
    );
    await page.reload();
    await page.locator('#reviews').scrollIntoViewIfNeeded();
    await page.getByLabel('Search reviews').fill('mended twice');
    expect(
      'a review written here is there after a reload',
      await page.getByText('Mended twice already').first().isVisible(),
      {}
    );
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`hemlark: ${name}`);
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
        log?.(
          `  failed: runs (${String(error).split('\n').slice(0, 3).join(' ')})`
        );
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
