/**
 * The booking form in a real browser, against a build of its preview (an
 * invented salon), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:booking-form`). Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

/** Pick a reason, the second day the Calendar allows, and its first open time. */
async function pickVisit(page) {
  await page.getByText('A haircut').first().click();
  const days = page.locator(
    '[role="grid"] button:not([disabled]):not([aria-disabled="true"])'
  );
  await days.nth(1).click();
  const times = page.locator(
    '[aria-label="Open times"] button:not([disabled])'
  );
  await times.first().click();
  return (await times.first().textContent())?.trim();
}

const summary = page =>
  page.evaluate(() => {
    const heading = [...document.querySelectorAll('h2')].find(
      h => h.textContent === 'Your visit'
    );
    return heading?.closest('.card')?.textContent ?? '';
  });

const SCENARIOS = {
  // Before anything is picked, the summary says so and the button waits.
  async 'starts-empty'({ page, expect }) {
    expect(
      'empty summary',
      (await summary(page)).includes('Nothing picked yet')
    );
    expect(
      'request waits',
      await page
        .getByRole('button', { name: 'Request this visit' })
        .isDisabled()
    );
  },

  // Picking a reason, a day and a time fills the summary and frees the button.
  async 'picks-fill-the-summary'({ page, expect }) {
    const time = await pickVisit(page);
    const text = await summary(page);
    expect('reason in summary', text.includes('A haircut'), text);
    expect('time in summary', Boolean(time) && text.includes(time), {
      time,
      text,
    });
    expect(
      'request ready',
      await page.getByRole('button', { name: 'Request this visit' }).isEnabled()
    );
  },

  // A day's taken times can't be picked.
  async 'taken-times-are-disabled'({ page, expect }) {
    await pickVisit(page);
    const taken = await page
      .locator('[aria-label="Open times"] button[disabled]')
      .count();
    expect('some times taken', taken > 0, { taken });
  },

  // Requesting with no details names each missing one and moves focus to the first.
  async 'missing-details-are-named'({ page, expect }) {
    await pickVisit(page);
    await page.getByRole('button', { name: 'Request this visit' }).click();
    const body = await page.locator('form').textContent();
    expect('first name asked for', body.includes('Enter your first name'));
    expect('email asked for', body.includes('Enter an email address'));
    expect('consent asked for', body.includes('Read the privacy notice'));
    const focused = await page.evaluate(() =>
      document.activeElement?.getAttribute('aria-invalid')
    );
    expect('focus on a field that needs fixing', focused === 'true', {
      focused,
    });
    expect('not booked', (await page.getByRole('status').count()) === 0);
  },

  // With every detail in, the form hands the booking back.
  async 'books-with-details'({ page, expect }) {
    await pickVisit(page);
    await page.getByLabel('First name').fill('Jordan');
    await page.getByLabel('Last name').fill('Avery');
    await page.getByLabel('Email').fill('jordan@example.com');
    await page.getByLabel('Mobile phone').fill('(555) 013-7714');
    await page.getByText('I have read the privacy notice').click();
    await page.getByRole('button', { name: 'Request this visit' }).click();
    const status = await page.getByRole('status').textContent();
    expect(
      'booked',
      status.includes('Booked: A haircut') && status.includes('for Jordan'),
      status
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`booking-form: ${name}`);
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await page.goto(url);
        await page.getByRole('heading', { name: 'Your visit' }).waitFor();
        await SCENARIOS[name]({ page, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
