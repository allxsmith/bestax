/**
 * The cart in a real browser, against a build of its preview (an invented
 * tea shop), by docs/scripts/part-browser-test.mjs (`browser-test
 * block:cart`): adding opens the drawer on the line added, the stepper
 * changes a quantity up to the most a line takes, Remove takes a line out,
 * the cart is still there after a reload, the free-shipping bar and the
 * summary follow the subtotal, a promo code is taken or refused in words,
 * and the page never scrolls sideways, the drawer open or shut.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, requestAnimationFrame, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 1280];

/** The preview at this width, in a context of its own. */
async function open(browser, url, width = 1280) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

async function keepsItsWidth({ browser, url, expect }, prepare) {
  for (const width of WIDTHS) {
    const page = await open(browser, url, width);
    await prepare?.(page);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(
      `the page is no wider than the window at ${width}`,
      scrollWidth <= clientWidth,
      { scrollWidth, clientWidth }
    );
    await page.context().close();
  }
}

const KEY = 'cart-preview-cart';

const add = (page, name) =>
  page.getByRole('button', { name: `Add ${name}` }).click();
const drawer = page => page.getByRole('dialog');
const closeDrawer = async page => {
  await drawer(page).getByRole('button', { name: 'Close' }).click();
  await page
    .locator('.cart-drawer[aria-hidden="true"]')
    .waitFor({ state: 'attached' });
};
// The page's own cart, not the drawer's copy of it.
const onPage = page => page.locator('.section .container');
const lines = page =>
  onPage(page).getByRole('list', {
    name: 'In your basket',
  });
const summary = page => page.locator('.box', { hasText: 'Order summary' });
const row = async (page, label) =>
  (
    await summary(page)
      .locator('dl > div', { hasText: label })
      .locator('dd')
      .textContent()
  ).trim();
const saved = page =>
  page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), KEY);

/**
 * What the page's live regions are given to read from here on: an alert that
 * is put in the page, and words put in a status that was there already. A
 * status that comes with its words may not be read, so it isn't counted.
 */
const listen = page =>
  page.evaluate(() => {
    window.heard = [];
    new window.MutationObserver(changes => {
      for (const { target, addedNodes } of changes)
        for (const node of addedNodes) {
          const parent = target.nodeType === 1 ? target : target.parentElement;
          const alert = node.nodeType === 1 && node.closest('[role="alert"]');
          if (alert || parent.closest('[role="status"]'))
            window.heard.push(node.textContent.trim());
        }
    }).observe(document.body, { childList: true, subtree: true });
  });
/** How many times words like these were given to read, once they have been `times`. */
const heard = async (page, words, times) => {
  const count = () =>
    page.evaluate(
      part => window.heard.filter(text => text.includes(part)).length,
      words
    );
  for (let tries = 0; tries < 20 && (await count()) < times; tries += 1)
    await page.waitForTimeout(100);
  return count();
};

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
  async 'the-codes-tag-is-dark-on-a-dark-page'({ browser, url, expect }) {
    const page = await open(browser, url);
    await add(page, 'Harbor Smoke');
    await closeDrawer(page);
    const field = summary(page).getByLabel('Promo code');
    await field.fill('TEATIME');
    await field.press('Enter');
    await summary(page).locator('.tag', { hasText: 'TEATIME' }).waitFor();
    const found = await paleOnDark(page);
    expect(
      'the code in use is dark, and reads',
      allDark(found, 'TEATIME'),
      found
    );
    await page.context().close();
  },

  'the-page-keeps-its-width': async given => {
    await keepsItsWidth(given, async page => {
      await add(page, 'Harbor Smoke');
      await drawer(page).waitFor();
    });
    await keepsItsWidth(given, async page => {
      await add(page, 'Meadow Green');
      await closeDrawer(page);
    });
  },

  async 'adding-opens-the-drawer'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'an empty cart says so',
      (await page.getByText('Nothing in the basket yet').count()) === 1 &&
        (await page.getByRole('button', { name: 'Checkout' }).isDisabled())
    );
    await add(page, 'Harbor Smoke');
    await drawer(page).waitFor();
    expect(
      'the drawer is named by its title',
      (await page
        .getByRole('dialog', { name: 'Added to your basket' })
        .count()) === 1
    );
    expect(
      'it holds the line and the subtotal',
      (await drawer(page).getByRole('listitem').count()) === 1 &&
        (await drawer(page).getByText('$18').count()) === 2 &&
        (await drawer(page)
          .getByRole('button', { name: 'View basket (1)' })
          .count()) === 1
    );
    await drawer(page)
      .getByRole('button', { name: 'Add Brass strainer' })
      .click();
    expect(
      'a pairing adds a line, and is offered no more',
      (await drawer(page).getByRole('listitem').count()) === 2 &&
        (await drawer(page).getByText('Goes with it').count()) === 0
    );
    await page.keyboard.press('Escape');
    await page
      .locator('.cart-drawer[aria-hidden="true"]')
      .waitFor({ state: 'attached' });
    expect(
      'the page shows the same cart',
      (await lines(page).getByRole('listitem').count()) === 2
    );
    await page.context().close();
  },

  async 'a-line-changes-and-goes'({ browser, url, expect }) {
    const page = await open(browser, url);
    await add(page, 'Meadow Green');
    await closeDrawer(page);
    await add(page, 'Harbor Smoke');
    await closeDrawer(page);
    const green = lines(page).getByRole('listitem').filter({
      hasText: 'Meadow Green',
    });
    const more = green.getByRole('button', { name: 'One more' });
    await more.click();
    await more.click();
    expect(
      'the stepper adds, and the line shows its sum',
      (await green.getByLabel('Quantity of Meadow Green').inputValue()) ===
        '3' && (await green.getByText('$66').count()) === 1
    );
    expect('it stops at the most the line takes', await more.isDisabled());
    // Adding the same tea again from the shelf can't pass the line's most.
    await add(page, 'Meadow Green');
    await closeDrawer(page);
    expect(
      'adding again stops there too',
      (await green.getByLabel('Quantity of Meadow Green').inputValue()) ===
        '3' && (await saved(page)).lines[0].quantity === 3,
      await saved(page)
    );
    expect(
      'it cannot go below one',
      await lines(page)
        .getByRole('listitem')
        .filter({ hasText: 'Harbor Smoke' })
        .getByRole('button', { name: 'One fewer' })
        .isDisabled()
    );
    expect(
      'the summary follows: over the line, shipping is free',
      (await row(page, 'Subtotal')) === '$84.00' &&
        (await row(page, 'Shipping')) === 'Free' &&
        (await onPage(page).getByText('is on this order').count()) === 1,
      [await row(page, 'Subtotal'), await row(page, 'Shipping')]
    );
    await green.getByRole('button', { name: 'Remove Meadow Green' }).click();
    expect(
      'Remove takes the line out',
      (await lines(page).getByRole('listitem').count()) === 1 &&
        (await row(page, 'Subtotal')) === '$18.00' &&
        (await row(page, 'Shipping')) === '$6.00' &&
        (await onPage(page).getByText('from free shipping').count()) === 1,
      [await row(page, 'Subtotal'), await row(page, 'Shipping')]
    );
    expect(
      'what is saved is what shows',
      (await saved(page)).lines.length === 1 &&
        (await saved(page)).lines[0].id === 'smoke',
      await saved(page)
    );
    await page.context().close();
  },

  // The Remove pressed goes with its line, so the focus has to go somewhere.
  async 'the-focus-stays-near-a-removed-line'({ browser, url, expect }) {
    const page = await open(browser, url);
    const focused = () =>
      page.evaluate(
        () =>
          document.activeElement?.getAttribute('aria-label') ??
          document.activeElement?.textContent
      );
    const fill = async () => {
      for (const tea of ['Harbor Smoke', 'Meadow Green', 'Dusk Chamomile']) {
        await add(page, tea);
        await closeDrawer(page);
      }
    };
    const remove = async (within, name) => {
      const button = within.getByRole('button', { name: `Remove ${name}` });
      await button.focus();
      await page.keyboard.press('Enter');
      await button.waitFor({ state: 'detached' });
      // The block moves the focus in the frame after the line goes.
      await page.evaluate(
        () =>
          new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
    };
    await fill();
    await remove(lines(page), 'Meadow Green');
    expect(
      'a line in the middle hands it to the next',
      (await focused()) === 'Remove Dusk Chamomile',
      await focused()
    );
    await remove(lines(page), 'Dusk Chamomile');
    expect(
      'the last one hands it back',
      (await focused()) === 'Remove Harbor Smoke',
      await focused()
    );
    await remove(lines(page), 'Harbor Smoke');
    expect(
      'an empty cart hands it to the page’s empty heading',
      (await focused()) === 'Nothing in the basket yet',
      await focused()
    );
    await add(page, 'Harbor Smoke');
    await closeDrawer(page);
    await add(page, 'Meadow Green');
    const inDrawer = drawer(page);
    await remove(inDrawer, 'Harbor Smoke');
    expect(
      'the drawer’s lines do the same',
      (await focused()) === 'Remove Meadow Green' &&
        (await inDrawer.evaluate(node =>
          node.contains(document.activeElement)
        )),
      await focused()
    );
    await remove(inDrawer, 'Meadow Green');
    expect(
      'and an empty drawer hands it to its title',
      (await focused()) === 'Added to your basket',
      await focused()
    );
    await page.context().close();
  },

  // The next Remove has the focus while the key that pressed the first is down.
  async 'enter-held-on-remove-takes-one-line'({ browser, url, expect }) {
    const page = await open(browser, url);
    for (const tea of ['Harbor Smoke', 'Meadow Green', 'Dusk Chamomile']) {
      await add(page, tea);
      await closeDrawer(page);
    }
    await lines(page)
      .getByRole('button', { name: 'Remove Harbor Smoke' })
      .focus();
    await page.keyboard.down('Enter');
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute('aria-label') ===
        'Remove Meadow Green'
    );
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    const held = await lines(page).getByRole('listitem').count();
    expect('holding Enter removes one line', held === 2, held);
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute('aria-label') ===
        'Remove Dusk Chamomile'
    );
    const pressed = await lines(page).getByRole('listitem').count();
    expect('and pressing it again removes the next', pressed === 1, pressed);
    await page.context().close();
  },

  // Safari gives a clicked button no focus: it goes to the drawer around it.
  async 'a-click-that-focuses-the-drawer-finds-the-title'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url);
    await add(page, 'Harbor Smoke');
    const left = await drawer(page)
      .getByRole('button', { name: 'Remove Harbor Smoke' })
      .evaluate(node => {
        const around = node.closest('[tabindex="-1"]');
        around?.focus();
        const took = !!around && document.activeElement === around;
        node.click();
        return took;
      });
    expect('the drawer takes the focus first', left);
    const title = await page
      .waitForFunction(
        () => document.activeElement?.textContent === 'Added to your basket',
        null,
        { timeout: 5000 }
      )
      .then(
        () => true,
        () => false
      );
    expect('the title has it once the drawer is empty', title);
    await page.context().close();
  },

  // At one, the button that took it there is off, and still holds its place.
  async 'the-stepper-keeps-its-place-at-one'({ browser, url, expect }) {
    const page = await open(browser, url);
    await add(page, 'Harbor Smoke');
    await closeDrawer(page);
    const line = lines(page).getByRole('listitem');
    await line.getByRole('button', { name: 'One more' }).click();
    const fewer = line.getByRole('button', { name: 'One fewer' });
    await fewer.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    expect(
      'Tab goes on from the stepper, not from the top of the page',
      await line.evaluate(node => node.contains(document.activeElement)),
      await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 90))
    );
    await page.context().close();
  },

  async 'the-cart-outlives-a-reload'({ browser, url, expect }) {
    const page = await open(browser, url);
    await add(page, 'Dusk Chamomile');
    await closeDrawer(page);
    await lines(page).getByRole('button', { name: 'One more' }).click();
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    expect(
      'the line and its quantity are still there',
      (await lines(page)
        .getByLabel('Quantity of Dusk Chamomile')
        .inputValue()) === '2' && (await row(page, 'Subtotal')) === '$32.00',
      await row(page, 'Subtotal')
    );
    expect(
      'the drawer stays shut until something is added',
      (await drawer(page).count()) === 0
    );
    await page.context().close();
  },

  async 'a-promo-code-is-taken-or-refused'({ browser, url, expect }) {
    const page = await open(browser, url);
    await add(page, 'Harbor Smoke');
    await closeDrawer(page);
    const field = summary(page).getByLabel('Promo code');
    await field.fill('FREETEA');
    await summary(page).getByRole('button', { name: 'Apply' }).click();
    const alert = summary(page).getByRole('alert');
    await alert.waitFor();
    expect(
      'a code that is not one is refused in words',
      (await alert.textContent()).includes('not one of ours') &&
        (await field.getAttribute('aria-invalid')) === 'true' &&
        (await field.inputValue()) === 'FREETEA',
      await alert.textContent()
    );
    await field.fill('teatime');
    expect(
      'typing clears the refusal',
      (await summary(page).getByRole('alert').count()) === 0
    );
    await field.press('Enter');
    expect(
      'a good code takes its share off',
      (await row(page, 'Promo TEATIME')) === '-$1.80' &&
        (await summary(page).getByText('$22.20').count()) === 1 &&
        (await field.inputValue()) === '',
      await summary(page).textContent()
    );
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    expect(
      'the code is kept with the cart',
      (await row(page, 'Promo TEATIME')) === '-$1.80'
    );
    await summary(page).getByRole('button', { name: 'Remove TEATIME' }).click();
    expect(
      'and its tag takes it off',
      (await summary(page).getByText('$24.00').count()) === 1 &&
        (await summary(page).getByText('Promo TEATIME').count()) === 0
    );
    expect(
      'the focus goes to the code field',
      await field.evaluate(node => node === document.activeElement)
    );
    await page.context().close();
  },

  async 'a-promo-code-is-read-out'({ browser, url, expect }) {
    const page = await open(browser, url);
    await add(page, 'Harbor Smoke');
    await closeDrawer(page);
    const field = summary(page).getByLabel('Promo code');
    await listen(page);
    await field.fill('FREETEA');
    await field.press('Enter');
    const once = await heard(page, 'not one of ours', 1);
    expect('a refusal is read out', once === 1, once);
    await field.press('Enter');
    const twice = await heard(page, 'not one of ours', 2);
    expect('and again when the same code is tried again', twice === 2, twice);
    // The refusal names the code that works, so what it said is set aside.
    await page.evaluate(() => {
      window.heard = [];
    });
    await field.fill('teatime');
    await field.press('Enter');
    const taken = await heard(page, 'TEATIME', 1);
    expect('a code that is taken is read out', taken >= 1, taken);
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`cart: ${name}`);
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
