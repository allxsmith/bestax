/**
 * The pricing block in a real browser, against a build of its preview (an
 * invented reading club), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:pricing`): the billing switch changes every price,
 * and the comparison is a table from a tablet up and tabs on a phone.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const prices = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('h3')]
      .map(h => h.parentElement?.textContent?.match(/\$(\d+)\s*\/ month/)?.[1])
      .filter(Boolean)
      .map(Number)
  );

const SCENARIOS = {
  // Yearly is ten months' price over twelve, rounded, on every plan.
  async 'yearly-lowers-every-price'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const monthly = await prices(page);
    expect('three plans', monthly.length === 3, monthly);
    await page.getByRole('radio', { name: 'Yearly' }).click();
    const yearly = await prices(page);
    expect(
      'each yearly price is 10/12 of monthly',
      yearly.every((p, i) => p === Math.round((monthly[i] * 10) / 12)),
      { monthly, yearly }
    );
    // Two months free: the bill is ten months, whatever the rounding above.
    const body = await page.textContent('body');
    expect(
      'each yearly bill is ten months',
      monthly.every(p => body.includes(`$${p * 10} billed once a year`)),
      monthly
    );
    await page.close();
  },

  // A table from a tablet up; on a phone the table hides and tabs show one plan.
  async 'compares-as-a-table-or-tabs'({ browser, url, expect }) {
    const wide = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await wide.goto(url);
    expect(
      'table on a desktop',
      await wide.locator('table').first().isVisible()
    );
    expect(
      'no tabs on a desktop',
      !(await wide.getByRole('tab').first().isVisible())
    );
    await wide.close();
    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await phone.goto(url);
    const tabs = phone.getByRole('tab');
    expect(
      'tabs on a phone',
      (await tabs.count()) === 3 && (await tabs.first().isVisible())
    );
    expect(
      'popular plan picked first',
      (
        await phone.getByRole('tab', { selected: true }).textContent()
      )?.includes('Shelf')
    );
    await phone.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`pricing: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await SCENARIOS[name]({ browser, url, expect });
      } catch (error) {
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
