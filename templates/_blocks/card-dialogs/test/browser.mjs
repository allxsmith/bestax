/**
 * The card dialogs in a real browser, against a build of their preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:card-dialogs`).
 * Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global getComputedStyle */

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

  // Both render at the end of the document, outside the page's own markup.
  async 'the-dialogs-take-the-pages-color'({ page, expect }) {
    const fill = locator =>
      locator.evaluate(node => getComputedStyle(node).backgroundColor);
    const color = await fill(button(page, 'Limits'));
    for (const [open, act] of [
      ['Limits', 'Save limits'],
      ['Replace the card', 'Replace card'],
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
