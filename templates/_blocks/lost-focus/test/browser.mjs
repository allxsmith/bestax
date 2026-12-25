/**
 * The lost-focus block in real browsers, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:lost-focus`).
 *
 * WebKit is the engine the block is for: it gives a clicked button no focus,
 * and the page's `main` has it instead. Name an engine to run it alone, as
 * `browser-test block:lost-focus webkit`.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const ENGINES = ['chromium', 'firefox', 'webkit'];

/** What has the focus, by its tag. */
const held = page => page.evaluate(() => document.activeElement?.tagName);

const button = (page, name) => page.getByRole('button', { name, exact: true });

async function check(page, expect) {
  const gone = name => button(page, name).waitFor({ state: 'detached' });

  await button(page, 'Remove Milk').click();
  await gone('Remove Milk');
  expect('a click that takes its button away', await held(page), 'H1');

  await button(page, 'Remove Bread').focus();
  await page.keyboard.press('Enter');
  await gone('Remove Bread');
  expect('a key that takes its button away', await held(page), 'H1');

  // What a click leaves in Safari, put there by hand for every engine.
  await button(page, 'Remove Apples in a second').click();
  await page.locator('main').evaluate(main => main.focus());
  expect('the page itself, before the line goes', await held(page), 'MAIN');
  await gone('Remove Apples');
  expect('the page itself, once it has', await held(page), 'H1');

  await button(page, 'Remove Rice in a second').click();
  await page.getByLabel('Add a line').click();
  await gone('Remove Rice');
  expect('a field the visitor went to', await held(page), 'INPUT');
}

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  for (const engine of ENGINES) {
    if (scenarios.length && !scenarios.includes(engine)) continue;
    log?.(`lost-focus: ${engine}`);
    const expect = (step, got, wanted) =>
      results.push({
        scenario: engine,
        step,
        ok: got === wanted,
        detail: got === wanted ? undefined : `${got}, not ${wanted}`,
      });
    const browser = await playwright[engine].launch();
    try {
      const page = await browser.newPage();
      await page.goto(url);
      await check(page, expect);
    } catch (error) {
      expect('runs', String(error?.stack ?? error), 'no error');
    } finally {
      await browser.close();
    }
  }
  return results;
}
