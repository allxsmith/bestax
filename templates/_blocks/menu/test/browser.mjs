/**
 * The menu block in a real browser, against a build of its preview (an
 * invented diner), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:menu`): the tabs switch menus, a filter keeps only
 * the dishes that carry its mark and says how many, a filter that leaves a
 * menu empty shows an empty state that clears it, and a tab can turn the
 * filters off and add a list of its own.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

/** The dish names the open tab shows. */
const dishes = page =>
  page
    .locator('[role="tabpanel"]:visible li strong')
    .allTextContents()
    .then(names => names.map(name => name.trim()));

const press = (page, name) =>
  page.getByRole('group', { name: 'Show only' }).getByRole('button', { name });

const SCENARIOS = {
  // Each tab shows its own menu, and only its own.
  async 'tabs-switch-menus'({ page, expect }) {
    const breakfast = await dishes(page);
    expect(
      'breakfast first',
      breakfast.includes('Buttermilk pancakes'),
      breakfast
    );
    await page.getByRole('tab', { name: 'Lunch' }).click();
    const lunch = await dishes(page);
    expect(
      'lunch alone',
      lunch.includes('Patty melt') && !lunch.includes('Buttermilk pancakes'),
      lunch
    );
  },

  // A pressed filter keeps the dishes with its mark, two filters the dishes
  // with both, and the count says so; letting go brings every dish back.
  async 'filters-keep-matching-dishes'({ page, expect }) {
    await press(page, 'Vegan').click();
    expect(
      'vegan dishes only',
      JSON.stringify(await dishes(page)) ===
        JSON.stringify(['Overnight oats', 'Fruit bowl']),
      await dishes(page)
    );
    expect(
      'a section with none left goes',
      !(await page
        .getByRole('heading', { name: 'From the griddle' })
        .isVisible())
    );
    expect(
      'the count',
      (await page.getByRole('status').first().textContent())?.includes(
        '2 of 5 dishes'
      ),
      await page.getByRole('status').first().textContent()
    );
    await press(page, 'Gluten-free').click();
    expect(
      'both marks',
      JSON.stringify(await dishes(page)) === JSON.stringify(['Fruit bowl']),
      await dishes(page)
    );
    expect(
      'pressed state',
      (await press(page, 'Vegan').getAttribute('aria-pressed')) === 'true'
    );
    await press(page, 'Vegan').click();
    await press(page, 'Gluten-free').click();
    expect(
      'every dish back',
      (await dishes(page)).length === 5,
      await dishes(page)
    );
  },

  // Lunch has nothing vegan: an empty state says so and clears the filter.
  async 'empty-state-clears-the-filter'({ page, expect }) {
    await page.getByRole('tab', { name: 'Lunch' }).click();
    await press(page, 'Vegan').click();
    expect(
      'empty state',
      await page.getByText('No dish here matches').isVisible()
    );
    await page.getByRole('button', { name: 'Clear the filter' }).press('Enter');
    const focused = await page
      .waitForFunction(
        () =>
          document.activeElement?.hasAttribute('aria-pressed') &&
          document.activeElement.closest('[aria-label="Show only"]') !== null,
        null,
        { timeout: 2000 }
      )
      .then(() => true)
      .catch(() => false);
    expect('focus on a filter, not lost with the button', focused);
    expect(
      'dishes back',
      (await dishes(page)).includes('Patty melt'),
      await dishes(page)
    );
    expect(
      'filter let go',
      (await press(page, 'Vegan').getAttribute('aria-pressed')) === 'false'
    );
  },

  // The key names each mark once to a screen reader: its letters' tag is
  // hidden there, since the name sits beside it.
  async 'the-key-names-each-mark-once'({ page, expect }) {
    const key = page
      .locator('[role="tabpanel"]:visible')
      .getByText('What the marks mean')
      .locator('xpath=ancestor::div[contains(@class, "box")][1]');
    const tree = await key.ariaSnapshot();
    const vegan = tree.match(/\bVegan\b/g)?.length ?? 0;
    expect('vegan named once', vegan === 1, tree);
  },

  // Drinks turns the filters off and adds its shakes under the coffee.
  async 'a-tab-without-filters'({ page, expect }) {
    await page.getByRole('tab', { name: 'Drinks' }).click();
    expect(
      'no filters',
      (await page
        .locator('[role="tabpanel"]:visible [aria-label="Show only"]')
        .count()) === 0
    );
    expect(
      'its own list',
      await page.getByRole('heading', { name: 'Shakes' }).isVisible()
    );
    expect(
      'its dishes',
      (await dishes(page)).includes('Cold brew'),
      await dishes(page)
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`menu: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      try {
        await page.goto(url);
        await SCENARIOS[name]({ page, url, expect });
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
