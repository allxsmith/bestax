/**
 * The pricing block in a real browser, against a build of its preview (an
 * invented reading club, and its author evenings priced a seat), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:pricing`): the
 * billing switch changes every billed price and leaves a free plan's own
 * words alone, plans that don't bill show their prices as given, and the
 * comparison is a table from a tablet up and tabs on a phone.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

/** The text of the plan card whose heading is `name`. */
const card = (page, name) =>
  page.evaluate(
    n =>
      [...document.querySelectorAll('h3')].find(
        h => h.textContent?.trim() === n
      )?.parentElement?.textContent ?? '',
    name
  );

/** The reading club's plans that bill, by name, so no unit's words pick them. */
const BILLED = ['Shelf', 'Library'];

/** The price each billed plan shows. */
const prices = page =>
  Promise.all(
    BILLED.map(async name =>
      Number((await card(page, name)).match(/\$(\d+)/)?.[1])
    )
  );

const SCENARIOS = {
  // Yearly is ten months' price over twelve, rounded, on every billed plan.
  async 'yearly-lowers-every-price'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const monthly = await prices(page);
    expect(
      'a price on each billed plan',
      monthly.length === BILLED.length && monthly.every(p => p > 0),
      monthly
    );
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
    // A billed plan with a note keeps its bill, with the note beneath it.
    const library = await card(page, 'Library');
    expect(
      'the bill and the note on a billed plan',
      library.includes('$300 billed once a year') &&
        library.includes('Ask us about school rates'),
      library
    );
    await page.close();
  },

  // A free plan keeps its own unit and note in both periods, with no bill.
  async 'free-plan-keeps-its-note'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    for (const period of ['Monthly', 'Yearly']) {
      await page.getByRole('radio', { name: period }).click();
      const text = await card(page, 'Browser');
      expect(`${period}: $0 for good`, text.includes('$0 for good'), text);
      expect(
        `${period}: its note`,
        text.includes('No card, just your library card'),
        text
      );
      expect(`${period}: no billing line`, !/billed|Billed/.test(text), text);
    }
    await page.close();
  },

  // Plans that don't bill: no second switch, each price as given with the
  // unit, a note only where a plan has one, and the popular tag's own words.
  async 'unbilled-plans-show-prices-as-given'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    expect(
      'one billing switch on the page',
      (await page.getByRole('radiogroup', { name: 'Billing' }).count()) === 1
    );
    const before = await Promise.all(
      ['A reading', 'Supper and a reading', 'A writing class'].map(name =>
        card(page, name)
      )
    );
    expect('$8 a seat', before[0].includes('$8 a seat'), before[0]);
    expect(
      'the note in place of a billing line',
      before[0].includes('Shelf members come free') &&
        !/billed|Billed/.test(before[0]),
      before[0]
    );
    expect(
      'no line where a plan has no note',
      before[1].includes('$35 a seat') && !/billed|Billed/.test(before[1]),
      before[1]
    );
    expect(
      'the popular tag says its own words',
      before[1].includes('Sells out first') &&
        !before[1].includes('Most popular'),
      before[1]
    );
    await page.getByRole('radio', { name: 'Yearly' }).click();
    const after = await Promise.all(
      ['A reading', 'Supper and a reading', 'A writing class'].map(name =>
        card(page, name)
      )
    );
    expect(
      'the switch leaves them alone',
      after.every((text, i) => text === before[i]),
      { before, after }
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
