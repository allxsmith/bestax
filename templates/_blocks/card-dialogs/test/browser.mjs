/**
 * The card dialogs in a real browser, against a build of their preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:card-dialogs`).
 * Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global ClipboardEvent, DataTransfer, Event, document, getComputedStyle */

const button = (page, name) => page.getByRole('button', { name, exact: true });
const openPlain = (page, url) => page.goto(new URL('?plain', url).href);

const SCENARIOS = {
  async 'limits-are-kept'({ page, expect }) {
    await button(page, 'Limits').click();
    const dialog = page.getByRole('dialog', { name: 'Spending limits' });
    await dialog.getByLabel('A month, in dollars').fill('3000');
    expect(
      'a kind turned down before is ticked',
      await dialog.getByRole('checkbox', { name: 'Games' }).isChecked()
    );
    await button(page, 'Save limits').click();
    await page.getByText('Limits saved.').waitFor();
    expect('the dialog closes', (await dialog.count()) === 0);
    expect(
      'the page has the new limit',
      (await page.getByText('$3,000').count()) === 1
    );
  },

  // Without words of its own for it, the dialog says what the API does.
  async 'a-refusal-is-said-and-the-dialog-stays'({ page, expect }) {
    await button(page, 'Limits').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Each purchase').fill('4000');
    await button(page, 'Save limits').click();
    await dialog
      .getByRole('alert')
      .filter({ hasText: "A single purchase can't be more" })
      .waitFor();
    expect('the dialog stays', await dialog.isVisible());
    await button(page, 'Cancel').click();
    await dialog.waitFor({ state: 'detached' });
    expect(
      'and nothing changed',
      (await page.getByText('$1,000').count()) === 1
    );
  },

  async 'a-purchase-over-the-month-is-held'({ page, url, expect }) {
    await openPlain(page, url);
    await button(page, 'Limits').click();
    const dialog = page.getByRole('dialog');
    const purchase = dialog.getByLabel('Each purchase');
    await purchase.fill('3000');
    await button(page, 'Save limits').click();
    await dialog.getByText("This can't be more than the month's.").waitFor();
    expect(
      'the field is marked wrong',
      (await purchase.getAttribute('aria-invalid')) === 'true'
    );
    expect(
      'and takes the focus',
      await purchase.evaluate(node => node === node.ownerDocument.activeElement)
    );
    await purchase.fill('500');
    await button(page, 'Save limits').click();
    await page.getByText('Limits saved.').waitFor();
    expect('one under it is saved', true);
  },

  // The browser counts steps from the minimum, so the bank's steps with a
  // template's minimum would refuse the very limits that are saved. This one
  // is the bank's own number, given by the template.
  async 'a-minimum-of-its-own-takes-any-dollar'({ page, url, expect }) {
    await openPlain(page, url);
    await button(page, 'Limits').click();
    const dialog = page.getByRole('dialog');
    await button(page, 'Save limits').click();
    await dialog.waitFor({ state: 'detached' });
    await button(page, 'Limits').click();
    await dialog.getByLabel('A month').fill('1337');
    await button(page, 'Save limits').click();
    await page.getByText('$1,337').waitFor();
    expect('limits are saved as they were, and at any dollar', true);
  },

  async 'a-card-with-less-is-asked-less'({ page, url, expect }) {
    await openPlain(page, url);
    await button(page, 'Limits').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Purchases over a limit are refused.').waitFor();
    expect(
      'no cash a day, and no kinds of shop',
      (await dialog.getByRole('checkbox').count()) === 0 &&
        !/cash/i.test(await dialog.textContent())
    );
    await button(page, 'Cancel').click();
    await button(page, 'Replace the card').click();
    expect(
      'its own two reasons, and no question about speed',
      (await dialog.getByRole('radio').count()) === 2
    );
    await dialog.getByText('Your perks move to the new number.').waitFor();
    await button(page, 'Replace card').click();
    await page.getByText('Ordered: missing, post').waitFor();
    expect('the one speed is in the order', true);
  },

  // A damaged card keeps its number, so nothing stops working.
  async 'a-reason-decides-the-number'({ page, expect }) {
    await button(page, 'Replace the card').click();
    const dialog = page.getByRole('dialog', { name: 'Replace the card' });
    const stops = dialog.getByText('stops working right away');
    expect(
      'lost starts picked, and stops the old number',
      await stops.isVisible()
    );
    await dialog.getByText("It's damaged").click();
    expect('damaged does not', (await stops.count()) === 0);
    await dialog.getByText('2 days').click();
    await button(page, 'Replace card').click();
    await page.getByText('Ordered: damaged, express').waitFor();
    expect('the order says both', true);
  },

  // A trip is kept as days, and opens again as it was saved.
  async 'a-trip-is-kept-and-taken-back'({ page, expect }) {
    await button(page, 'Travel').click();
    const dialog = page.getByRole('dialog', { name: 'Travel notice' });
    const remove = dialog.getByRole('button', { name: 'Remove the notice' });
    await dialog.getByText('It covers this card.').waitFor();
    expect('a new one has nothing to remove', (await remove.count()) === 0);
    await dialog.getByRole('combobox').first().fill('Japan');
    await page.keyboard.press('Enter');
    await button(page, 'Save the notice').click();
    await dialog.getByText('Give the first and the last day.').waitFor();
    const start = dialog.getByLabel('Start date');
    const end = dialog.getByLabel('End date');
    await start.fill('01/15/2027');
    await end.fill('01/10/2027');
    await end.press('Tab');
    await dialog
      .locator('.help')
      .filter({ hasText: '01/10/2027 comes before the first day' })
      .waitFor();
    await button(page, 'Save the notice').click();
    expect(
      'a last day before the first is not saved',
      await dialog
        .getByRole('alert')
        .filter({ hasText: 'Type that day again' })
        .isVisible()
    );
    await end.fill('01/22/2027');
    await button(page, 'Save the notice').click();
    await page.getByText('Japan, 2027-01-15 to 2027-01-22').waitFor();
    await button(page, 'Travel').click();
    expect(
      'it opens on the days it has',
      (await start.inputValue()) === '01/15/2027' &&
        (await end.inputValue()) === '01/22/2027' &&
        (await dialog.getByText('Japan').first().isVisible())
    );
    // It sits in the form, where a button of no type would save the notice too.
    expect(
      'removing it is no save',
      (await remove.getAttribute('type')) === 'button'
    );
    await remove.click();
    await page.getByText('Not planned').waitFor();
    expect('and can be taken back', (await dialog.count()) === 0);
  },

  async 'a-trip-that-stays-offers-no-removal'({ page, url, expect }) {
    await openPlain(page, url);
    const dialog = page.getByRole('dialog', { name: 'Travel notice' });
    await button(page, 'Travel').click();
    const where = dialog.getByRole('combobox').first();
    await where.fill('Pe');
    await page.getByRole('option', { name: 'Peru' }).click();
    // Typed and never made a tag: the save takes it.
    await where.fill('Bolivia');
    await dialog.getByLabel('Start date').fill('01/15/2027');
    await dialog.getByLabel('End date').fill('01/22/2027');
    await button(page, 'Save the notice').click();
    await page.getByText('Peru, Bolivia, 2027-01-15 to 2027-01-22').waitFor();
    await button(page, 'Travel').click();
    await dialog.waitFor();
    expect(
      'without `onRemove` there is no button for it',
      (await dialog.getByRole('button', { name: /Remove the/ }).count()) === 0
    );
  },

  // Each part is copied by a button of its own, and a minute is all it gets.
  async 'a-number-shows-for-a-minute'({ page, expect }) {
    await page.clock.install();
    await button(page, 'Show the number').click();
    const dialog = page.getByRole('dialog', { name: "The card's number" });
    await dialog.waitFor();
    for (const name of ['card number', 'expiry date', 'security code'])
      expect(
        `the ${name} has a copy button`,
        await button(page, `Copy the ${name}`).isVisible()
      );
    await page.clock.runFor(12_000);
    expect(
      'it says how long is left, to be read when asked',
      await dialog.getByRole('timer').isVisible()
    );
    await page.clock.runFor(50_000);
    await dialog.waitFor({ state: 'detached' });
    expect(
      'and the number goes with it',
      !(await page.content()).includes('0000 0000 0000 0002')
    );
  },

  // The computer's clock goes back an hour while the page is out of sight, and
  // its timers with it. The page's own clock still knows how long it was.
  async 'a-clock-set-back-gives-no-more-time'({ page, expect }) {
    await button(page, 'Show the number').click();
    const left = page.getByRole('dialog').getByRole('timer');
    await left.waitFor();
    await page.evaluate(() => {
      const [now, own] = [Date.now, performance.now.bind(performance)];
      Date.now = () => now() - 3_600_000;
      performance.now = () => own() + 45_000;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await left.filter({ hasText: /0:(0\d|1[0-5])$/ }).waitFor();
    expect('the time away is taken off', true);
  },

  // Pasted with a comma, a name becomes a tag without meeting the field's limit.
  async 'a-pasted-country-keeps-to-its-letters'({ page, expect }) {
    await button(page, 'Travel').click();
    const dialog = page.getByRole('dialog', { name: 'Travel notice' });
    const where = dialog.getByRole('combobox').first();
    await where.focus();
    await page.evaluate(() => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', `${'I'.repeat(41)},Portugal`);
      document.activeElement.dispatchEvent(
        new ClipboardEvent('paste', {
          clipboardData,
          bubbles: true,
          cancelable: true,
        })
      );
    });
    await dialog.getByText('Portugal').first().waitFor();
    await dialog.getByLabel('Start date').fill('01/09/2099');
    await dialog.getByLabel('End date').fill('01/20/2099');
    await dialog.getByLabel('End date').press('Tab');
    await button(page, 'Save the notice').click();
    const alert = dialog.getByRole('alert');
    await alert
      .filter({ hasText: 'Name each country in 40 letters at most.' })
      .waitFor();
    expect('a longer one is refused, and says why', await dialog.isVisible());
  },

  // They render at the end of the document, outside the page's own markup.
  async 'the-dialogs-take-the-pages-color'({ page, expect }) {
    const fill = locator =>
      locator.evaluate(node => getComputedStyle(node).backgroundColor);
    const color = await fill(button(page, 'Limits'));
    for (const [open, act] of [
      ['Limits', 'Save limits'],
      ['Replace the card', 'Replace card'],
      ['Travel', 'Save the notice'],
    ]) {
      await button(page, open).click();
      const inside = await fill(button(page, act));
      expect(`${act} is the page's color`, inside === color, { inside, color });
      await button(page, 'Cancel').click();
      await page.getByRole('dialog').waitFor({ state: 'detached' });
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`card-dialogs: ${name}`);
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      });
      const page = await context.newPage();
      // A failed check is said as it happens: the runner prints only a tally.
      const expect = (step, ok, detail) => {
        const result = {
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        };
        if (!result.ok) log?.(`  failed: ${step} ${result.detail ?? ''}`);
        results.push(result);
      };
      try {
        await page.goto(url);
        await button(page, 'Limits').waitFor();
        await SCENARIOS[name]({ page, context, url, expect });
      } catch (error) {
        log?.(`  failed: ${String(error)}`);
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
