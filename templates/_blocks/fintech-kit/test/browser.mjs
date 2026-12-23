/**
 * The fintech kit in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:fintech-kit`).
 * Each scenario starts on a fresh page and a fresh store.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const freeze = page =>
  page.getByRole('button', { name: 'Freeze', exact: true });
const unfreeze = page => page.getByRole('button', { name: 'Unfreeze' });

const SCENARIOS = {
  // Every page of a money demo says it is one, four ways.
  async 'the-pages-say-it-is-a-demo'({ page, expect }) {
    const band = page.getByRole('note', { name: 'Demo notice' });
    expect(
      'the band opens with the standing words',
      (await band.textContent()).includes('Demo, no real money.')
    );
    expect(
      'the header carries the tag',
      await page.getByText('Demo', { exact: true }).isVisible()
    );
    expect(
      'the sidebar note is there',
      await page.getByText('Demo, no real money', { exact: true }).isVisible()
    );
    expect(
      'the footer says the bank is invented',
      await page.getByText('Pennywhistle is not a real bank.').isVisible()
    );
  },

  // Money is written with a true minus sign and a plus for money in.
  async 'money-is-written-out'({ page, expect }) {
    const text = await page.locator('#root').textContent();
    expect('a balance to the cent', text.includes('$1,286.40'));
    expect('a debit with a minus sign', text.includes('\u2212$64.18'));
    expect('money in with a plus', text.includes('+$2,650.00'));
    expect(
      'whole dollars',
      text.includes('$7,000') && !text.includes('$7,000.00')
    );
    expect('a short day', text.includes('due Jan 8'));
    expect('an account by its last four', text.includes('\u2022\u20220001'));
  },

  // A change is kept across a reload, and Reset puts the seed back.
  async 'the-store-keeps-and-resets'({ page, expect }) {
    await freeze(page).click();
    await unfreeze(page).waitFor();
    expect(
      'the callout says so, as a status',
      (await page.getByRole('status').textContent()).includes(
        'This card is frozen'
      )
    );
    await page.reload();
    await unfreeze(page).waitFor();
    expect('frozen after a reload', await unfreeze(page).isVisible());
    await page.getByRole('button', { name: 'Reset the data' }).click();
    await freeze(page).waitFor();
    await page.reload();
    await freeze(page).waitFor();
    expect(
      'active again after a reset and a reload',
      await freeze(page).isVisible()
    );
  },

  async 'fits-a-phone'({ page, expect }) {
    await page.setViewportSize({ width: 320, height: 700 });
    const [scroll, client] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect('the page does not pan sideways', scroll <= client, {
      scroll,
      client,
    });
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`fintech-kit: ${name}`);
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
        await freeze(page).waitFor();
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
