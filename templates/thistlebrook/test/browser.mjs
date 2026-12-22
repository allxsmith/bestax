/**
 * Thistlebrook in a real browser, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test thistlebrook`): every
 * page fits its window, the application's three decisions, the card's
 * controls, the number behind a fresh check, the one card form refusing a
 * real number, and Reset putting it all back. Each scenario starts in a
 * browser context of its own, so no change outlives it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const WIDTHS = [320, 390, 768, 1024, 1280];
const PUBLIC = ['/', '/card', '/apply', '/apply/form'];
const SIGNED_IN = [
  '/app',
  '/app/cards',
  '/app/cards/autopay',
  '/app/rewards',
  '/app/statements',
];

async function newPage(browser, width = 1280) {
  return browser.newPage({ viewport: { width, height: 900 } });
}

/** A page signed in as the demo's first account, and that account's password. */
async function signedIn(browser, app, width) {
  const page = await newPage(browser, width);
  await page.goto(`${app}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  const password = await page.evaluate(async () => {
    const { accounts } = await (await fetch('/api/demo/accounts')).json();
    await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: accounts[0].email }),
    });
    return accounts[0].password;
  });
  return { page, password };
}

/** Opens `path` and waits for its heading. */
async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor();
}

const button = (page, name) => page.getByRole('button', { name, exact: true });

const wide = page =>
  page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);

/** The application, from its start to the decision an income gets. */
async function decide(page, app, income) {
  await open(page, app, '/apply/form');
  await button(page, 'Continue').click();
  const field = page.getByLabel('Made-up yearly income, in dollars');
  await field.fill(String(income));
  await button(page, 'See the decision').click();
}

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of WIDTHS) {
      const { page } = await signedIn(browser, app, width);
      for (const path of [...PUBLIC, ...SIGNED_IN]) {
        await open(page, app, path);
        const [scroll, client] = await wide(page);
        expect(
          `${path} is no wider than the window, ${width}`,
          scroll <= client,
          {
            scroll,
            client,
          }
        );
      }
      await page.close();
    }
  },

  // The application asks for nothing about the visitor: it starts filled in.
  async 'the-application-starts-filled-in'({ browser, app, expect }) {
    const page = await newPage(browser);
    await open(page, app, '/apply/form');
    const fields = await page
      .locator('form input')
      .evaluateAll(all =>
        all.map(input => [input.value, input.getAttribute('autocomplete')])
      );
    expect(
      'every field has an invented answer and takes no saved one',
      fields.length > 0 &&
        fields.every(([value, complete]) => value && complete === 'off'),
      fields
    );
    await page.close();
  },

  async 'an-approval-ends-with-a-card'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await decide(page, app, 68000);
    await page.getByText("You're approved").waitFor();
    await button(page, 'Review the terms').click();
    await button(page, 'Accept and continue').click();
    expect(
      'the terms need a tick and a signature',
      (await page.getByRole('alert').getByRole('link').count()) === 2
    );
    await page.getByText("I've read the card agreement").click();
    await page
      .getByLabel("Sign with the applicant's full name")
      .fill('Imani Castellanos');
    await button(page, 'Accept and continue').click();
    await page.getByRole('radio', { name: 'Fern' }).check();
    await button(page, 'Finish').click();
    await page.getByText('The card is ready').waitFor();
    await page.getByRole('link', { name: 'Open the app' }).click();
    const card = page.getByRole('img', { name: /Fern design/ });
    await card.first().waitFor();
    expect('the app shows the design it picked', (await card.count()) > 0);
    await page.close();
  },

  async 'a-low-income-is-declined'({ browser, app, expect }) {
    const page = await newPage(browser);
    await decide(page, app, 14000);
    await page.getByText("We can't approve this application").waitFor();
    expect(
      'a decline has no terms to go on to',
      (await button(page, 'Review the terms').count()) === 0
    );
    await button(page, 'Change the income').click();
    await page.getByLabel('Made-up yearly income, in dollars').fill('20000');
    await button(page, 'See the decision').click();
    await page.getByText('We need a closer look').waitFor();
    expect('a changed income is decided again', true);
    await page.close();
  },

  async 'a-freeze-lasts-and-reset-undoes-it'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    await page.getByRole('checkbox', { name: 'Freeze this card' }).click();
    await page.getByText('This card is frozen').waitFor();
    await page.reload();
    await page.getByText('This card is frozen').waitFor();
    expect(
      'the frozen card says so to a screen reader',
      (await page.getByRole('img', { name: /frozen/ }).count()) > 0
    );
    await button(page, 'Reset the data').click();
    await page.getByText('This card is frozen').waitFor({ state: 'detached' });
    expect('Reset the data unfreezes it', true);
    await page.close();
  },

  async 'limits-are-saved-and-checked'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    await button(page, 'Edit limits').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('A month, in dollars').fill('500');
    await dialog.getByLabel('Each purchase').fill('900');
    await button(page, 'Save limits').click();
    await dialog.getByRole('alert').waitFor();
    expect('a purchase over the month is refused', await dialog.isVisible());
    await dialog.getByLabel('Each purchase').fill('400');
    await button(page, 'Save limits').click();
    await page.getByText('Spending limits saved.').waitFor();
    expect(
      'the page shows the new limit',
      (await page.getByText('of $500').count()) > 0
    );
    await page.close();
  },

  // The number shows after a fresh check, and is gone once it's hidden.
  async 'the-number-needs-a-fresh-check'({ browser, app, expect }) {
    const { page, password } = await signedIn(browser, app);
    await open(page, app, '/app/cards');
    await button(page, 'Show the virtual card').click();
    const dialog = page.getByRole('dialog');
    const typed = dialog.getByLabel('Your password');
    const number = dialog.getByText('0000 0000 0000 0002');
    await typed.or(number.first()).first().waitFor();
    if (await typed.isVisible()) {
      expect('no number before the check', (await number.count()) === 0);
      await typed.fill(password);
      await button(page, 'Confirm with your password').click();
    }
    await number.first().waitFor();
    expect('the number shows after it', true);
    await button(page, 'Hide now').click();
    await dialog.waitFor({ state: 'detached' });
    expect(
      'hiding it takes the number off the page',
      !(await page.content()).includes('0000 0000 0000 0002')
    );
    await page.close();
  },

  async 'autopay-takes-only-test-cards'({ browser, app, expect }) {
    const { page } = await signedIn(browser, app);
    await open(page, app, '/app/cards/autopay');
    await button(page, 'Add a demo debit card').click();
    const dialog = page.getByRole('dialog');
    const number = dialog.getByLabel('Card number');
    await number.pressSequentially('4111');
    expect(
      'a real number never gets past its first digit',
      (await number.inputValue()) === ''
    );
    await number.fill('0000000000000000');
    await dialog.getByLabel(/Expir/).fill('1230');
    await dialog.getByLabel(/code/i).fill('000');
    await button(page, 'Add card').click();
    await page.getByText('Card added.').waitFor();
    expect(
      'autopay pays from it',
      (await page.getByLabel('Pay from').inputValue()) === 'debit'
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
      log?.(`thistlebrook: ${name}`);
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
