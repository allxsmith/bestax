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
 *   gifts     a gift card is bought and sent, and a code, a card and the wrap all
 *             come off or go on the total
 *   returns   a swap is held and let go again when the return is canceled
 *   repairs   a booking lists what is missing, and is found again by its number
 *   addresses an account's addresses fill the checkout, picked with the keyboard
 *   alerts    a sold-out size takes an email, once
 *   focus     a button that goes once it's pressed hands the keyboard on
 *   clicks    and so it does when it's clicked, in each browser
 *
 * The runner hands in Playwright and the build.
 */
/* global document, window */
import { mockAnswers } from '../../_blocks/auth-kit/test/mock.mjs';

const PIECE = '/products/fieldwork-overshirt';
const PUBLIC = [
  '/',
  '/shop',
  '/shop/women',
  '/shop/sale',
  PIECE,
  '/bag',
  '/checkout',
  '/order/HL-23960',
  '/order/HL-23960/return',
  '/track',
  '/gift-cards',
  '/repairs',
  '/repairs/book',
  '/about',
  '/saved',
  '/help',
  '/no-such-page',
];
const SIGNED_IN = [
  '/account/orders',
  '/account/addresses',
  '/account/security',
];

async function signIn(page, app) {
  await page.goto(`${app}/`);
  await mockAnswers(page);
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
    // The address changes a moment before the page is drawn.
    const thanks = await page
      .getByText('Thank you, Wren')
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );
    expect('the confirmation thanks the buyer', thanks, {});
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
    await page.getByRole('link', { name: 'Book a repair' }).first().click();
    await page.waitForURL(/\/repairs\/book\?order=HL-/);
    const picked = await page
      .locator('input[name="piece"]:checked')
      .inputValue();
    expect('a repair opens on a piece of its order', /^HL-\d+\//.test(picked), {
      picked,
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
    // Sent twice from the keyboard, each of these is refused both times.
    const twice = async (path, name, words) => {
      await open(page, app, path);
      const box = page.getByLabel(name, { exact: true }).last();
      const aloud = page.getByRole('status').getByText(words);
      for (const time of ['first', 'second']) {
        await box.press('Enter');
        const heard = await aloud
          .waitFor({ state: 'attached', timeout: 3000 })
          .then(() => true)
          .catch(() => false);
        expect(`${path} says why the ${time} time`, heard, {});
        if (heard) await aloud.waitFor({ state: 'detached' });
      }
    };
    await twice('/track', 'Order number', 'We can’t find that pair.');
    await twice('/gift-cards', 'Their name', 'Say who it is for.');
    await twice('/gift-cards', 'Gift card code', 'We don’t know that code.');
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

  async gifts({ browser, app, expect }) {
    const page = await laptop(browser);
    const kept = key =>
      page.evaluate(name => JSON.parse(localStorage.getItem(name)), key);
    // On a phone, whose own date field can be cleared.
    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    await open(phone, app, '/gift-cards');
    await phone.getByText('Other', { exact: true }).click();
    await phone.locator('#gift-other').fill('3');
    await phone.getByLabel('Send it on', { exact: true }).fill('');
    await phone.getByRole('button', { name: /^Add to bag/ }).click();
    await phone.locator('#gift-other[aria-invalid="true"]').waitFor();
    expect(
      'a bad amount and a day left out are both said, the amount first',
      (await phone.getByText('Pick today or a day after it.').isVisible()) &&
        (await phone.evaluate(() => document.activeElement?.id)) ===
          'gift-other',
      {}
    );
    await phone.close();
    await open(page, app, '/gift-cards');
    await page.getByRole('button', { name: /^Add to bag/ }).click();
    await page.getByText('Say who it is for.').first().waitFor();
    expect(
      'a gift card with nobody on it goes to the name',
      await page.evaluate(() => document.activeElement?.id === 'gift-name'),
      {}
    );
    await page.getByLabel('Their name').fill('Odette');
    await page.getByLabel('Their email').fill('odette@example.com');
    // Tomorrow, with the keyboard alone, on bestax's own calendar.
    const tomorrow = new Date(Date.now() + 86400000);
    const day = page.getByLabel('Send it on', { exact: true });
    await day.focus();
    await page.keyboard.press('Alt+ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: /^Add to bag/ }).dblclick();
    await page.waitForURL(/\/bag/);
    // The address changes before the bag is drawn.
    await page.getByText('By email,').first().waitFor();
    const held = (await kept('hemlark-bag')).lines.length;
    expect('pressing it twice adds one gift card', held === 1, { held });
    const said = await page.locator('main').innerText();
    expect(
      'the bag says nothing of sizes or free shipping for a gift card',
      !/left in this size|from free shipping/.test(said),
      { said: said.slice(0, 200) }
    );
    const on = tomorrow.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    expect('the bag says the day picked', said.includes(`By email, ${on}`), {
      on,
      said: said.slice(0, 300),
    });
    await open(page, app, '/checkout');
    const promo = page.getByPlaceholder('Promo or gift card').last();
    await promo.fill('WORNIN10');
    await promo.press('Enter');
    await page.getByText('A code can’t be used on an order').last().waitFor();
    await fillCheckout(page);
    await fillCard(page, '0000 0000 0000 0000');
    await page.getByRole('button', { name: /^Place order/ }).click();
    await page.waitForURL(/\/order\/HL-\d+/);
    const cards = Object.values(await kept('hemlark-gift-cards'));
    expect('the card bought holds what was paid', cards.includes(10000), {
      cards,
    });
    await add(page, app, '/products/longmere-wool-coat', 'L');
    await open(page, app, '/checkout');
    const code = page.getByPlaceholder('Promo or gift card').last();
    await code.fill('wornin10');
    await code.press('Enter');
    await page.getByText('WORNIN10').last().waitFor();
    await code.fill('hem-7q4m-demo');
    await code.press('Enter');
    await page.getByText('Gift card ending DEMO').waitFor();
    await page.getByText('This is a gift').click();
    await page.getByLabel('A note for the box').fill('For the cold months.');
    await fillCheckout(page);
    await fillCard(page, '0000 0000 0000 0000');
    await page.getByRole('button', { name: /^Place order/ }).click();
    await page.getByText('Thank you, Wren').waitFor();
    const [order] = await kept('hemlark-orders');
    const { discount, extras, credit } = order.totals;
    expect(
      'the code, the wrap and the card are in the order',
      discount === 2890 && extras?.length === 1 && credit === 6450,
      { totals: order.totals }
    );
    expect(
      'the note is on the order',
      await page.getByText('For the cold months.').isVisible(),
      {}
    );
    expect(
      'the card is spent',
      (await kept('hemlark-gift-cards'))['HEM-7Q4M-DEMO'] === 0,
      {}
    );
    // The same order once it has arrived, sent back.
    const arrived = changes =>
      page.evaluate(more => {
        const [first, ...rest] = JSON.parse(
          localStorage.getItem('hemlark-orders')
        );
        const placedAt = new Date(Date.now() - 12 * 86400000).toISOString();
        localStorage.setItem(
          'hemlark-orders',
          JSON.stringify([{ ...first, placedAt, ...more }, ...rest])
        );
      }, changes);
    await arrived({});
    await open(page, app, `/order/${order.id}/return`);
    await page.locator('.return-piece label').first().click();
    const paid = order.totals.total - credit;
    const back = page.getByText('goes to your card, which is what it paid');
    await back.waitFor();
    expect(
      'no more goes back to the card than it paid',
      (await back.innerText()).startsWith(`$${(paid / 100).toFixed(2)} `),
      { paid, back: await back.innerText() }
    );
    // Two skirts to swap, with one left of the size both could be.
    const skirt = size => ({
      ...order.lines[0],
      id: `pleated-midi-skirt:Sky:${size}`,
      productId: 'pleated-midi-skirt',
      name: 'Pleated Midi Skirt',
      details: [`Sky · ${size}`],
      data: { color: 'Sky', size },
    });
    await arrived({ lines: [skirt('S'), skirt('L')] });
    await open(page, app, `/order/${order.id}/return`);
    const pieces = page.locator('.return-piece');
    await pieces.nth(0).locator('label').first().click();
    await pieces.nth(1).locator('label').first().click();
    const last = 'pleated-midi-skirt:Sky:M';
    await pieces.nth(0).getByLabel('Swap it for').selectOption(last);
    expect(
      'the last of a size is offered to one swap',
      (await pieces.nth(1).locator(`option[value="${last}"]`).count()) === 0,
      {}
    );
    await page.close();
  },

  async returns({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, '/order/HL-24816/return');
    expect(
      'an order on its way has nothing to return yet',
      await page.getByText('Returns open once it arrives').isVisible(),
      {}
    );
    await open(page, app, '/order/HL-23960/return');
    const sold = () =>
      page.evaluate(() => localStorage.getItem('hemlark-sold') ?? '');
    const start = page.getByRole('button', { name: 'Start the return' });
    await start.click();
    await page.getByText('Pick what is coming back first.').waitFor();
    await page.locator('.return-piece label').first().click();
    const swap = page.getByLabel('Swap it for');
    const to = await swap.locator('option').nth(1).getAttribute('value');
    await swap.selectOption(to);
    await start.focus();
    await page.keyboard.press('Enter');
    await page.getByText('Your label is ready').waitFor();
    const onTitle = () =>
      page.evaluate(() => document.activeElement?.tagName === 'H1');
    expect('starting it moves on to the new title', await onTitle(), {});
    expect('the swap is held', (await sold()).includes(to), { to });
    await page.getByRole('button', { name: 'Cancel this return' }).focus();
    await page.keyboard.press('Enter');
    await start.waitFor();
    expect('canceling goes back to the title', await onTitle(), {});
    const left = JSON.parse((await sold()) || '{}')[to] ?? 0;
    expect('the swap is let go', left === 0, { left });
    await page.close();
  },

  async repairs({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, '/repairs/book');
    const book = page.getByRole('button', { name: 'Book it' });
    await book.click();
    await page.getByText('Four things need a look').waitFor();
    await page.getByLabel(/^Batch number/).fill('B-0419');
    await page.getByLabel('Where, and how big?').fill('Left cuff, an inch');
    await page.getByLabel('Address').fill('12 Fuller Lane, Juniper Flats');
    await page.getByLabel('Email, for the label').fill('wren@example.com');
    const booked = () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('hemlark-repairs') ?? '[]').length
      );
    const before = await booked();
    await book.dblclick();
    await page.waitForURL(/\/repairs\/M-\d+/);
    const after = await booked();
    // The first booking saves the demo's own repair beside it.
    expect('pressing it twice books once', before === 0 && after === 2, {
      before,
      after,
    });
    const number = new URL(page.url()).pathname.split('/').pop();
    await open(page, app, '/track');
    const find = page.getByRole('button', { name: 'Find my order' });
    await page.getByLabel('Order number').fill(number);
    await page.getByLabel('Email').first().fill('someone@example.com');
    await find.click();
    await page.getByText('We can’t find that pair.').first().waitFor();
    expect(
      'a miss goes back to the number',
      await page.evaluate(() => document.activeElement?.id === 'track-number'),
      {}
    );
    await page.getByLabel('Email').first().fill('wren@example.com');
    await find.click();
    await page.waitForURL(new RegExp(`/repairs/${number}`));
    await open(page, app, '/track');
    await page.getByLabel('Order number').fill('hl-24816');
    await page.getByLabel('Email').first().fill('demo@example.com');
    await find.click();
    await page.getByText('Where it has been').waitFor();
    await page.close();
  },

  async addresses({ browser, app, expect }) {
    const page = await laptop(browser);
    await signIn(page, app);
    await open(page, app, '/account/addresses');
    const names = page.locator('main .box strong');
    const list = async () =>
      (await names.allTextContents()).map(name => name.trim());
    await page.getByRole('button', { name: 'Add address' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Save address' }).click();
    await dialog.getByText('Give it a name, such as Home.').first().waitFor();
    expect(
      'a nameless address goes to its name',
      await page.evaluate(() => document.activeElement?.id === 'address-name'),
      {}
    );
    for (const [label, value] of [
      ['Call it', 'Cabin'],
      ['First name', 'Wren'],
      ['Last name', 'Adair'],
      ['Street address', '3 Larch Road'],
      ['City', 'Tern Hollow'],
      ['ZIP code', '97488'],
      [/^Phone/, '(555) 014-2290'],
    ])
      await dialog.getByLabel(label).fill(value);
    await dialog.getByLabel('State').selectOption('OR');
    await dialog.getByRole('button', { name: 'Save address' }).click();
    await dialog.waitFor({ state: 'detached' });
    expect('the new one is there', (await list()).includes('Cabin'), {
      list: await list(),
    });
    const onTitle = () =>
      page.evaluate(() => document.activeElement?.tagName === 'H1');
    await page.getByRole('button', { name: 'Make default: Cabin' }).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    expect(
      'the default comes first, and the title has the keyboard',
      (await list())[0] === 'Cabin' && (await onTitle()),
      { list: await list() }
    );
    await page.getByRole('button', { name: 'Remove Home' }).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    expect(
      'taking one out hands the keyboard to the title',
      !(await list()).includes('Home') && (await onTitle()),
      { list: await list() }
    );
    await add(page, app, PIECE, 'M');
    await open(page, app, '/checkout');
    const picked = page.locator('input[name="saved-address"]:checked');
    expect(
      'the checkout starts on the default address',
      await page.getByRole('radio', { name: /Cabin/ }).isChecked(),
      {}
    );
    await picked.focus();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(100);
    expect(
      'an arrow key picks the next address and stays on it',
      await page
        .getByRole('radio', { name: /Studio/ })
        .evaluate(
          radio => radio.checked && radio === radio.ownerDocument.activeElement
        ),
      {}
    );
    await fillCard(page, '0000 0000 0000 0000');
    await page.getByRole('button', { name: /^Place order/ }).click();
    await page.waitForURL(/\/order\/HL-\d+/);
    const [order] = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('hemlark-orders'))
    );
    expect(
      'the order goes to the address picked',
      order.address.street === '7 Kiln Yard',
      { street: order.address.street }
    );
    await page.close();
  },

  async alerts({ browser, app, expect }) {
    const page = await laptop(browser);
    await open(page, app, '/products/longmere-wool-coat?color=Rust');
    const tell = page.getByRole('button', { name: 'Tell me' });
    const email = page.locator('main form').getByLabel('Email').first();
    await email.fill('wren');
    await tell.click();
    await page
      .getByText('Enter an email like name@example.com.')
      .first()
      .waitFor();
    await email.fill('wren@example.com');
    await tell.click();
    await page.getByText('You’re on the list for').first().waitFor();
    await tell.click();
    await page.getByText('You’re already on the list').first().waitFor();
    const outbox = await page.evaluate(async () =>
      (await fetch('/api/demo/outbox')).text()
    );
    expect(
      'one email is in the outbox',
      outbox.split('We’ll tell you when').length === 2,
      { outbox: outbox.slice(0, 200) }
    );
    await page.getByRole('button', { name: /^Show me/ }).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(/color=(?!Rust)/);
    expect(
      'another color hands the keyboard to the title',
      await page.evaluate(() => document.activeElement?.tagName === 'H1'),
      {}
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

  // Safari gives a button no focus when it's clicked, so the drawer around it
  // has the focus once it has gone.
  async clicks({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await laptop(browser);
        // With these in the bag, the beanie is the tote's last pairing.
        for (const piece of [
          'brackenrib-crew-knit',
          'longmere-wool-coat',
          'fieldwork-overshirt',
          'linen-day-dress',
        ])
          await add(page, app, `/products/${piece}`, 'M');
        await open(page, app, '/products/market-canvas-tote');
        await page
          .locator('main')
          .getByRole('button', { name: /^Add to bag/ })
          .click();
        const pair = page
          .getByRole('dialog')
          .getByRole('button', { name: 'Add Fisherman Beanie' });
        await pair.click();
        await pair.waitFor({ state: 'detached' });
        const landed = await page
          .waitForFunction(
            () => document.activeElement?.id === 'added-lines',
            null,
            { timeout: 3000 }
          )
          .then(
            () => true,
            () => false
          );
        expect(`the last pairing added, to the lines in ${type}`, landed, {});
      } finally {
        await browser.close();
      }
    }
  },

  // On the page a tab opened at, a link to a section once took the page's own
  // place. Each browser restores a place in its own way, so each is tried.
  async 'back-after-a-section-link'({ playwright, app, expect }) {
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
        await page.goto(new URL('/products/fieldwork-overshirt', app).href);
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
        await SCENARIOS[name]({ playwright, browser, app, expect });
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
