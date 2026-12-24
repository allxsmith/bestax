/**
 * The fintech kit in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:fintech-kit`).
 * Each scenario starts on a fresh page and a fresh store.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, MutationObserver, window */

const freeze = page =>
  page.getByRole('button', { name: 'Freeze', exact: true });
const unfreeze = page => page.getByRole('button', { name: 'Unfreeze' });

/** Opens the page of changes, which notes each thing said ahead of its rows. */
async function openChanges(page, url) {
  await page.goto(new URL('changes', url).href);
  await page.locator('#rows').waitFor();
  await page.evaluate(() => {
    window.early = [];
    new MutationObserver(() => {
      const said = document.querySelector('[role=status]')?.textContent;
      const row = document.querySelector('#rows li')?.textContent;
      const named = said && /\d+/.exec(said)[0];
      if (named && Number(row) < Number(named)) window.early.push([said, row]);
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
}
const press = (page, name) =>
  page.getByRole('button', { name, exact: true }).click();
const says = (page, count) =>
  page.getByRole('status').getByText(`The count is ${count}.`).waitFor();
const ended = (page, count) =>
  page.getByText(`${count} ended`, { exact: true }).waitFor();
const early = page => page.evaluate(() => window.early);
const isFree = async page =>
  !(await page.locator('#add').getAttribute('class')).includes('is-loading');

const SCENARIOS = {
  // A change ends once the page shows it, and always ends.
  async 'words-wait-for-the-figures'({ page, url, expect }) {
    await openChanges(page, url);
    await press(page, 'Add one');
    await says(page, 1);
    await press(page, 'Add two');
    await says(page, 3);
    await ended(page, 3);
    expect('nothing is said ahead of the rows', !(await early(page)).length, {
      early: await early(page),
    });
    await press(page, 'Save as it is');
    await ended(page, 4);
    expect('a reload with nothing new in it ends', await isFree(page));
    await press(page, 'Be refused');
    await page.getByRole('alert').getByText('Refused.').waitFor();
    await ended(page, 5);
    expect('so does a change that was refused', await isFree(page));
  },

  async 'a-timer-does-not-end-a-change'({ page, url, expect }) {
    await openChanges(page, url);
    await page.getByLabel('Reload on a timer').focus();
    await page.keyboard.press('Space');
    // React hands out ten places in line for what it draws, then starts over,
    // so more changes than that meet every order.
    for (let count = 1; count <= 25; count++) {
      await press(page, 'Add one');
      await says(page, count);
      await ended(page, count);
    }
    expect('nothing is said ahead of the rows', !(await early(page)).length, {
      early: await early(page),
    });
    expect('the button is free again', await isFree(page));
  },

  // While a reload is slow, stuck or has failed, everything else goes on.
  async 'a-reload-holds-nothing-up'({ page, url, expect }) {
    const beat = async () => Number(await page.locator('#beat').textContent());
    for (const how of ['Load slowly', 'Never load', 'Fail to load']) {
      await openChanges(page, url);
      await press(page, how);
      await page.waitForTimeout(300);
      const before = await beat();
      await page.waitForTimeout(700);
      const after = await beat();
      expect(`${how}: the rest of the page is still drawn`, after > before, {
        before,
        after,
      });
      const start = Date.now();
      await page.getByRole('link', { name: 'Elsewhere' }).click();
      await page.getByRole('link', { name: 'Back to the count' }).waitFor();
      const took = Date.now() - start;
      expect(`${how}: another page opens at once`, took < 3500, { took });
      await ended(page, 1);
      await page.getByRole('link', { name: 'Back to the count' }).click();
      await press(page, 'Add one');
      await says(page, 1);
      expect(`${how}: the button is free again`, await isFree(page));
    }
    await openChanges(page, url);
    await press(page, 'Never load');
    await page.waitForTimeout(300);
    await press(page, 'Save as it is');
    await ended(page, 2);
    expect('the next reload frees one that is stuck', await isFree(page));
  },

  async 'a-change-ends-when-its-page-goes'({ page, url, expect }) {
    await openChanges(page, url);
    await press(page, 'Add one and leave');
    await page.getByRole('link', { name: 'Back to the count' }).click();
    await ended(page, 1);
    const row = page.locator('#rows li').first();
    await row.waitFor();
    const made = await row.textContent();
    expect('the change was made', /\b1\b/.test(made), made);
    expect('and the button is free', await isFree(page));
    await press(page, 'Fail to load');
    await page.getByRole('heading', { name: 'It did not load' }).waitFor();
    await ended(page, 2);
  },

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
