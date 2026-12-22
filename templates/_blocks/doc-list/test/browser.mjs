/**
 * The document list in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:doc-list`): the
 * lists' names, what each button is called and does, and a long name on a
 * phone.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['names', 'buttons', 'phone'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    recorder('runner')(
      `the scenarios asked for exist: ${unknown.join(', ')}`,
      false
    );
    return results;
  }
  const browser = await playwright.chromium.launch();
  const steps = {
    async names(page, record) {
      for (const name of ['Minutes', 'Money and forms', 'Maps'])
        record(
          `a list is named ${name}`,
          await page.getByRole('list', { name, exact: true }).isVisible()
        );
      record(
        'a document says where it stands',
        /Draft/.test(
          await page
            .getByRole('listitem')
            .filter({ hasText: 'December' })
            .innerText()
        )
      );
    },
    async buttons(page, record) {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page
          .getByRole('link', { name: 'Download General meeting, December' })
          .click(),
      ]);
      record('a file downloads', Boolean(download));
      const open = page.getByRole('link', { name: 'Open Ask for a plot' });
      record(
        'a link opens its page and downloads nothing',
        (await open.getAttribute('href')) === '#ask' &&
          (await open.getAttribute('download')) === null
      );
      await page
        .getByRole('button', { name: 'Download Budget for the year' })
        .click();
      record(
        "a file the page makes is the page's to give",
        await page.getByText('The budget was made.').isVisible()
      );
      record(
        "and its button leaves a form that's round the list alone",
        (await page
          .getByRole('button', { name: 'Download Budget for the year' })
          .getAttribute('type')) === 'button'
      );
    },
    async phone(page, record) {
      const wide = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('nothing pans sideways', wide <= 0, `${wide}px`);
      const cut = await page.evaluate(
        () =>
          [...document.querySelectorAll('.doc-list-name')].filter(
            name =>
              name.scrollWidth > name.clientWidth || name.clientWidth < 150
          ).length
      );
      record(
        'no name is cut off, or squeezed by its status',
        cut === 0,
        `${cut}`
      );
      const tile = await page.locator('.doc-list-tile').nth(2).boundingBox();
      record(
        'a long name wraps and leaves its tile square',
        tile.width === 40 && tile.height === 40,
        `${tile.width} by ${tile.height}`
      );
    },
  };
  try {
    for (const name of scenarios) {
      const record = recorder(name);
      const page = await browser.newPage({
        viewport: { width: name === 'phone' ? 390 : 1280, height: 900 },
      });
      try {
        await page.goto(url);
        await page.getByRole('list').first().waitFor();
        await steps[name](page, record);
      } catch (error) {
        record('a step threw', false, String(error?.message ?? error));
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
