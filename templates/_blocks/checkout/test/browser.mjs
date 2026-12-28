/**
 * The checkout in a real browser, against a build of its preview (an
 * invented tea shop), by docs/scripts/part-browser-test.mjs (`browser-test
 * block:checkout`): an empty form lists what is missing, each line moving
 * the focus to its field, a declined card says so and the order goes
 * through with another, once however often the button is pressed, its
 * receipt lands in the page viewer's inbox, the sums follow the shipping
 * pick and a promo code, an account that loads late fills only what wasn't
 * typed, an order covered another way asks for no card, no card number is
 * ever kept, and the page never scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 1280];
const GOOD = '0000 0000 0000 0000';
const BAD = '0000 0000 0000 0002';

/** The preview at this width, in a context of its own. */
async function open(browser, url, { width = 1280, query = '' } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(`${url}${query}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

const PERSON = {
  Email: 'wren.adair@example.com',
  'First name': 'Wren',
  'Last name': 'Adair',
  'Street address': '12 Fuller Lane',
  City: 'Juniper Flats',
  'ZIP code': '97488',
  'Phone, for the courier': '(555) 014-2290',
};

const box = (page, name) => page.getByRole('textbox', { name, exact: true });

async function fill(page, card = GOOD) {
  for (const [name, value] of Object.entries(PERSON))
    await box(page, name).fill(value);
  await page.getByLabel('State', { exact: true }).selectOption('OR');
  await page.getByLabel('If nobody is in').selectOption('In the porch');
  if (card) await fillCard(page, card);
}

async function fillCard(page, card) {
  await box(page, 'Card number').fill(card);
  await box(page, 'Expires').fill('12 / 40');
  await box(page, 'Security code').fill('123');
}

const place = page => page.getByRole('button', { name: /^Place order/ });
const problems = page =>
  page.getByRole('group', { name: /(needs|need) a look$/ });
const summary = page =>
  page.locator('.box:visible', { hasText: 'Your order' }).last();
const row = async (page, label) =>
  (
    await summary(page)
      .locator('dl > div', { hasText: label })
      .locator('dd')
      .textContent()
  ).trim();
const focused = page =>
  page.evaluate(() => {
    const id = document.activeElement?.id;
    return id ? document.querySelector(`label[for="${id}"]`)?.textContent : '';
  });
const inbox = page =>
  page.evaluate(async () => {
    const answer = await window.fetch('/api/demo/outbox');
    return (await answer.json()).messages;
  });
const stored = page => page.evaluate(() => JSON.stringify({ ...localStorage }));

/**
 * Each pale tag and notice on the page once it is dark: its words, how light
 * its background is, and how its text reads on it.
 */
const paleOnDark = async page => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  return page.evaluate(() => {
    const light = color => {
      const [r, g, b] = color
        .match(/[\d.]+/g)
        .map(value => value / 255)
        .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return [
      ...document.querySelectorAll(':is(.tag, .notification).is-light'),
    ].map(node => {
      const { color, backgroundColor } = getComputedStyle(node);
      const [low, high] = [light(color), light(backgroundColor)].sort(
        (a, b) => a - b
      );
      return {
        text: node.textContent.trim().slice(0, 30),
        ground: light(backgroundColor),
        contrast: (high + 0.05) / (low + 0.05),
      };
    });
  });
};
/** Whether they include `words`, and are all dark and read there. */
const allDark = (found, words) =>
  found.some(({ text }) => text.includes(words)) &&
  found.every(({ ground, contrast }) => ground < 0.12 && contrast >= 4.5);

const SCENARIOS = {
  async 'its-tags-are-dark-on-a-dark-page'({ browser, url, expect }) {
    const page = await open(browser, url);
    const form = await paleOnDark(page);
    expect(
      "the sections' numbers and the test cards' tag are dark, and read",
      allDark(form, 'Test cards only') && allDark(form, '1'),
      form
    );
    await fill(page);
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    const thanks = await paleOnDark(page);
    expect(
      "so are the thank-you's tick and note",
      thanks.length > 1 && allDark(thanks, 'Demo: see the viewer'),
      thanks
    );
    await page.context().close();
  },

  async 'the-page-keeps-its-width'({ browser, url, expect }) {
    const measure = page =>
      page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
    for (const width of WIDTHS) {
      const page = await open(browser, url, { width });
      await place(page).click();
      await problems(page).waitFor();
      const form = await measure(page);
      expect(
        `the form is no wider than the window at ${width}`,
        form.scrollWidth <= form.clientWidth,
        form
      );
      await fill(page);
      await place(page).click();
      await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
      const thanks = await measure(page);
      expect(
        `the confirmation is no wider than the window at ${width}`,
        thanks.scrollWidth <= thanks.clientWidth,
        thanks
      );
      const note = await page
        .locator('.checkout-demo > span:last-child')
        .evaluate(node => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return new Set([...range.getClientRects()].map(({ top }) => top))
            .size;
        });
      expect(`the demo note is one line at ${width}`, note === 1, note);
      await page.context().close();
    }
  },

  async 'an-empty-form-says-what-is-missing'({ browser, url, expect }) {
    const page = await open(browser, url);
    await place(page).click();
    await problems(page).waitFor();
    expect(
      'the list takes the focus',
      await problems(page).evaluate(node => node === document.activeElement)
    );
    const links = problems(page).getByRole('link');
    const found = await links.allTextContents();
    expect(
      'it follows the page: contact, address, the store’s own, then the card',
      found[0].includes('email') &&
        found.indexOf('Enter a ZIP code.') > 0 &&
        found.indexOf('Pick where the courier leaves it.') >
          found.indexOf('Enter a ZIP code.') &&
        found.at(-1).includes('three digits'),
      found
    );
    const lands = {
      'Enter an email like name@example.com.': 'Email',
      'Pick a state.': 'State',
      'Pick where the courier leaves it.': 'If nobody is in',
      'Enter one of the test numbers below.': 'Card number',
    };
    for (const [message, label] of Object.entries(lands)) {
      await links.filter({ hasText: message }).click();
      const at = await focused(page);
      expect(`"${message}" leads to ${label}`, at?.startsWith(label), at);
    }
    expect(
      'a field says its own problem',
      (await box(page, 'Email').getAttribute('aria-invalid')) === 'true'
    );
    await box(page, 'Email').fill('wren@example');
    expect(
      'and typing in it takes the problem away',
      (await box(page, 'Email').getAttribute('aria-invalid')) === null &&
        (await links.count()) === found.length - 1
    );
    await place(page).click();
    expect(
      'an address with no ending is not one',
      (await links.first().textContent()).includes('email')
    );
    await page.context().close();
  },

  async 'a-declined-card-then-a-good-one'({ browser, url, expect }) {
    const page = await open(browser, url);
    await fill(page, BAD);
    await place(page).click();
    await problems(page).waitFor();
    expect(
      'the one problem is the card, and the box says what to try',
      (await problems(page).getByRole('link').count()) === 1 &&
        (await page
          .getByText(`The number ending 0002 always declines here. Try ${GOOD}`)
          .count()) === 1
    );
    expect(
      'nothing was placed, and the cart is as it was',
      !(await stored(page)).includes('checkout-preview-orders') &&
        (await row(page, 'Subtotal')) === '$62.00'
    );
    await fillCard(page, GOOD);
    expect('typing clears the list', (await problems(page).count()) === 0);
    // Two presses in one go, before the page can draw the button busy.
    await place(page).evaluate(button => {
      button.click();
      button.click();
    });
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    const kept = JSON.parse(await stored(page));
    const placed = JSON.parse(kept['checkout-preview-orders']);
    expect(
      'two presses place one order, numbered, with the store’s own field',
      placed.length === 1 &&
        placed[0].id === 'TK-1042' &&
        placed[0].data.spot === 'In the porch' &&
        placed[0].payment.lastFour === '0000',
      placed
    );
    expect(
      'the cart is empty',
      JSON.parse(kept['checkout-preview-cart']).lines.length === 0
    );
    expect(
      'no card number, date or code is kept',
      !/0000 ?0000 ?0000|12 \/ 40/.test(JSON.stringify(kept)),
      kept
    );
    expect(
      'the confirmation shows the order',
      (await page.getByText('TK-1042').count()) >= 1 &&
        (await page.getByText('12 Fuller Lane').count()) === 1 &&
        (await page.getByText('Test card ending 0000').count()) === 1
    );
    // The viewer reads its inbox as it starts, so open a fresh page of it.
    await page.reload();
    await page
      .getByRole('button', { name: /^Pages and demo tools, 1 new message/ })
      .click();
    await page.getByRole('tab', { name: /Inbox/ }).click();
    const receipt = page.getByTestId('viewer-message');
    await receipt.waitFor();
    const text = await receipt.textContent();
    expect(
      'the receipt is in the inbox, to the buyer, with what was bought',
      text.includes('Your Tinker & Kettle order TK-1042') &&
        text.includes(PERSON.Email) &&
        text.includes('2 × Meadow Green') &&
        text.includes('In the porch'),
      text
    );
    await page.context().close();
  },

  async 'the-sums-follow-the-picks'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'the first way to ship is picked, and free over its line',
      (await row(page, 'Shipping')) === 'Free' &&
        (await row(page, 'Estimated tax')) === '$4.96' &&
        (await place(page).textContent()).includes('$66.96'),
      await summary(page).textContent()
    );
    // The card is what a buyer clicks: its own radio is drawn over.
    await page.locator('label', { hasText: 'Express' }).click();
    expect(
      'another one is charged',
      (await row(page, 'Shipping')) === '$15.00' &&
        (await place(page).textContent()).includes('$81.96'),
      await summary(page).textContent()
    );
    await summary(page).getByLabel('Promo code').fill('teatime');
    await summary(page).getByLabel('Promo code').press('Enter');
    expect(
      'a promo comes off before tax, and does not send the form',
      (await row(page, 'Promo TEATIME')) === '-$6.20' &&
        (await row(page, 'Estimated tax')) === '$4.46' &&
        (await problems(page).count()) === 0,
      await summary(page).textContent()
    );
    await page.context().close();
  },

  async 'an-account-that-loads-late'({ browser, url, expect }) {
    const page = await open(browser, url, { query: '?known' });
    await box(page, 'First name').fill('Rowan');
    await page.waitForFunction(
      () =>
        document.querySelector('input[type="email"]').value ===
        'wren.adair@example.com'
    );
    expect(
      'it fills the rest and leaves what was typed',
      (await box(page, 'First name').inputValue()) === 'Rowan' &&
        (await box(page, 'Last name').inputValue()) === 'Adair' &&
        (await page.getByLabel('State', { exact: true }).inputValue()) === 'OR'
    );
    await box(page, 'Last name').fill('');
    expect(
      'a field cleared by hand stays clear',
      (await box(page, 'Last name').inputValue()) === ''
    );
    await page.context().close();
  },

  async 'a-card-changed-while-the-order-is-sent'({ browser, url, expect }) {
    const page = await open(browser, url);
    await fill(page, BAD);
    await place(page).click();
    // The preview's store takes a moment to answer.
    await box(page, 'Card number').fill(GOOD);
    expect('it is changed before the answer', !(await problems(page).count()));
    await problems(page).waitFor();
    expect(
      'the decline is told, and no longer about the new number',
      (await problems(page)
        .getByText(/declined/)
        .count()) === 1 &&
        (await problems(page).getByRole('link').count()) === 0,
      await problems(page).textContent()
    );
    expect(
      'which is not marked as wrong',
      (await box(page, 'Card number').getAttribute('aria-invalid')) !== 'true'
    );
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    expect('and the order goes through with it', true);
    await page.context().close();
  },

  async 'an-account-that-loads-after-a-try'({ browser, url, expect }) {
    const page = await open(browser, url, { query: '?known' });
    await box(page, 'First name').fill('Rowan');
    await place(page).click();
    await problems(page).waitFor();
    const early = await box(page, 'Email').inputValue();
    expect('the try comes before the account', early === '', early);
    await page.waitForFunction(
      () =>
        document.querySelector('input[type="email"]').value ===
        'wren.adair@example.com'
    );
    const left = await problems(page).getByRole('link').allTextContents();
    expect(
      'what the account fills is no longer asked for, and the rest is',
      left.length > 0 &&
        !left.some(text => /email|name|street|ZIP/i.test(text)),
      left
    );
    expect(
      'and its fields are no longer marked',
      (await box(page, 'Last name').getAttribute('aria-invalid')) !== 'true'
    );
    await page.context().close();
  },

  async 'an-account-with-gaps'({ browser, url, expect }) {
    const page = await open(browser, url, { query: '?known=part' });
    await page.waitForFunction(
      () =>
        document.querySelector('input[type="email"]').value ===
        'wren.adair@example.com'
    );
    await page.getByLabel('If nobody is in').selectOption('In the porch');
    await fillCard(page, GOOD);
    await place(page).click();
    await problems(page).waitFor();
    const found = await problems(page).getByRole('link').allTextContents();
    expect(
      'a state the form does not offer and a missing phone are asked for',
      found.length === 2 &&
        found[0] === 'Pick a state.' &&
        found[1].includes('phone'),
      found
    );
    await page.context().close();

    const early = await open(browser, url, { query: '?known=part' });
    await place(early).click();
    await problems(early).waitFor();
    await early.waitForFunction(
      () =>
        document.querySelector('input[type="email"]').value ===
        'wren.adair@example.com'
    );
    const kept = await problems(early).getByRole('link').allTextContents();
    expect(
      'a try before the account loads still asks for that state after',
      kept.includes('Pick a state.') && !kept.some(text => /city/.test(text)),
      kept
    );
    await early.context().close();
  },

  async 'what-comes-after-an-order'({ browser, url, expect }) {
    const page = await open(browser, url);
    await fill(page);
    await place(page).click();
    // Another tab adds to the cart while the order is being sent.
    await page.evaluate(() => {
      const key = 'checkout-preview-cart';
      const held = JSON.parse(localStorage.getItem(key));
      const late = { ...held.lines[0], id: 'late', name: 'Late Leaf' };
      localStorage.setItem(
        key,
        JSON.stringify({ ...held, lines: [...held.lines, late] })
      );
    });
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    const left = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('checkout-preview-cart')).lines.map(
        line => line.id
      )
    );
    expect(
      'only what was ordered leaves the cart',
      left.join() === 'late',
      left
    );
    const [first] = await inbox(page);
    await page.evaluate(() =>
      window.fetch('/api/demo/reset', { method: 'POST' })
    );
    expect('a reset empties the inbox', (await inbox(page)).length === 0);
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    await fill(page);
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    expect(
      'and the next receipt still counts as new',
      (await inbox(page))[0].id > first.id
    );
    await page.context().close();
  },

  async 'gift-wrap'({ browser, url, expect }) {
    const page = await open(browser, url);
    await fill(page);
    await page.getByText('Gift wrap it, $5').click();
    expect(
      'it is a row of its own, untaxed, in the total',
      (await row(page, 'Gift wrap')) === '$5.00' &&
        (await row(page, 'Estimated tax')) === '$4.96' &&
        (await place(page).textContent()).includes('$71.96'),
      await summary(page).textContent()
    );
    await summary(page).getByLabel('Promo code').fill('teatime');
    await summary(page).getByLabel('Promo code').press('Enter');
    expect(
      'a promo takes nothing off it',
      (await row(page, 'Promo TEATIME')) === '-$6.20' &&
        (await place(page).textContent()).includes('$65.26'),
      await summary(page).textContent()
    );
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    expect(
      'the order and its receipt keep it',
      /Gift wrap\$5\.00Tax/.test(
        await page
          .locator('.box', { hasText: 'What is coming' })
          .last()
          .textContent()
      ) && (await inbox(page))[0].text.includes('Gift wrap: $5.00.')
    );
    await page.context().close();
  },

  async 'a-saved-address'({ browser, url, expect }) {
    const page = await open(browser, url, { query: '?saved' });
    const pick = name => page.getByLabel('Deliver to').selectOption(name);
    const phone = box(page, 'Phone, for the courier');
    await box(page, 'Email').fill('wren.adair@example.com');
    await page.getByLabel('If nobody is in').selectOption('In the porch');
    await fillCard(page, GOOD);
    await page.getByLabel('Deliver to').focus();
    await pick('Studio');
    expect(
      'the picker keeps the focus',
      await page
        .getByLabel('Deliver to')
        .evaluate(node => node === document.activeElement)
    );
    expect('its fields stay away', (await phone.count()) === 0);
    await place(page).click();
    await problems(page).getByRole('link', { name: /phone/ }).click();
    expect(
      'a gap brings them back, and its link lands there',
      await phone.evaluate(node => node === document.activeElement)
    );
    await phone.pressSequentially('555');
    expect('and they stay while it is typed', (await phone.count()) === 1);
    await pick('Home');
    expect('another pick puts them away', (await phone.count()) === 0);
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    expect(
      'the order goes to the one picked',
      await page.getByText('12 Fuller Lane').isVisible()
    );
    await page.context().close();
  },

  async 'nothing-left-to-pay'({ browser, url, expect }) {
    const page = await open(browser, url, { query: '?covered' });
    expect(
      'more credit than the order comes to leaves nothing, never less',
      (await place(page).textContent()).includes('$0.00') &&
        (await row(page, 'Already covered')) === '-$66.96' &&
        (await box(page, 'Card number').count()) === 0,
      await summary(page).textContent()
    );
    await fill(page, null);
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    expect(
      'the order goes through with no card',
      (await page.getByText('No card needed').count()) === 1
    );
    expect(
      'its sums end at what was left, and the receipt says what covered it',
      /Already covered-\$66\.96.*Total\$0\.00/s.test(
        await page
          .locator('.box', { hasText: 'What is coming' })
          .last()
          .textContent()
      ) && (await inbox(page))[0].text.includes('Already covered: $66.96.')
    );
    await page.context().close();
  },

  async 'another-billing-address'({ browser, url, expect }) {
    const page = await open(browser, url);
    await fill(page);
    await page.getByText('Billing address is the same as delivery').click();
    await place(page).click();
    await problems(page).waitFor();
    const link = problems(page).getByRole('link', {
      name: 'Enter a street address for the billing address.',
    });
    await link.click();
    const billing = page.getByRole('group', { name: 'Billing address' });
    expect(
      'its problems lead to its own fields',
      await box(billing, 'Street address').evaluate(
        node => node === document.activeElement
      )
    );
    expect(
      'and it asks for no phone',
      (await billing.getByRole('textbox', { name: /Phone/ }).count()) === 0
    );
    await page.getByText('Billing address is the same as delivery').click();
    expect(
      'its problems leave the list with it',
      (await problems(page).count()) === 0
    );
    await page.context().close();
  },

  async 'a-reset-while-an-order-is-sent'({ browser, url, expect }) {
    const page = await open(browser, url);
    await fill(page);
    await place(page).click();
    // Reset while the mock order delay (700ms) is still in flight.
    await page.evaluate(() =>
      window.fetch('/api/demo/reset', { method: 'POST' })
    );
    await problems(page).waitFor();
    expect(
      'the in-flight order reports the reset',
      (await problems(page).textContent()).includes(
        'The demo was reset before this order finished.'
      ),
      await problems(page).textContent()
    );
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('checkout-preview-orders') || '[]')
    );
    expect('no order was saved after the reset', saved.length === 0, saved);
    expect('no receipt was sent', (await inbox(page)).length === 0);
    await page.context().close();
  },

  async 'order-numbers-do-not-repeat-after-a-reset'({ browser, url, expect }) {
    const page = await open(browser, url);
    await fill(page);
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    const first = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('checkout-preview-orders') || '[]')
    );
    expect(
      'the first order is TK-1042',
      first.length === 1 && first[0].id === 'TK-1042',
      first
    );
    await page.evaluate(() =>
      window.fetch('/api/demo/reset', { method: 'POST' })
    );
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    await fill(page);
    await place(page).click();
    await page.getByRole('heading', { name: 'Thank you, Wren' }).waitFor();
    const second = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('checkout-preview-orders') || '[]')
    );
    expect(
      'the next order after reset does not reuse TK-1042',
      second.length === 1 && second[0].id === 'TK-1043',
      second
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
      log?.(`checkout: ${name}`);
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
