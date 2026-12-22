/**
 * The link page in a real browser, against a build of its project, by
 * docs/scripts/part-browser-test.mjs (`browser-test link-page`): no page pans
 * sideways or cuts a row on a phone, in either scheme; a look changes the
 * page's color and its art together, and is still there after a reload; the
 * past shows open from a named button; the ticket dialog asks for a name,
 * counts the price and gives the keyboard back to the button that opened it;
 * and the booking form asks for a date and a town only when it's about a
 * show.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const DESKTOP = 1280;

const PAGES = ['/', '/paper-moons', '/tour', '/booking', '/nowhere'];

/** A page of the site at this width, laid out. */
async function open(browser, url, path, width, colorScheme = 'light') {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    colorScheme,
  });
  await page.goto(new URL(path, url).href);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const primary = page =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue('--bulma-primary-h')
      .trim()
  );

const sky = page =>
  page
    .locator('main .bxs-moon-record')
    .first()
    .evaluate(node => node.querySelector('linearGradient stop').outerHTML);

const SCENARIOS = {
  async 'no-page-pans-or-cuts-a-row'({ browser, url, expect }) {
    for (const width of [390, 320]) {
      for (const scheme of ['light', 'dark']) {
        for (const path of PAGES) {
          const page = await open(browser, url, path, width, scheme);
          const found = await page.evaluate(() => {
            const root = document.documentElement;
            // A row that ends past the screen's edge. Code scrolls in its own
            // box, and the drawn previews are pictures that may be cut.
            const cut = [
              ...document.querySelectorAll(
                'main :is(h1, h2, h3, p, li, dt, dd, table, .button, .tag, .tabs, input, select)'
              ),
            ]
              .filter(node => !node.closest('[aria-hidden="true"], pre'))
              .filter(node => {
                const box = node.getBoundingClientRect();
                return (
                  box.width > 0 &&
                  (box.right > root.clientWidth + 1 || box.left < -1)
                );
              })
              .map(node => node.textContent.slice(0, 40));
            return { over: root.scrollWidth - root.clientWidth, cut };
          });
          expect(
            `${path} fits ${width}px, ${scheme}`,
            found.over <= 0 && found.cut.length === 0,
            found
          );
          await page.close();
        }
      }
    }
  },

  async 'a-look-changes-color-and-art'({ browser, url, expect }) {
    const page = await open(browser, url, '/', DESKTOP);
    const before = [await primary(page), await sky(page)];
    await page.getByRole('button', { name: 'Ember' }).click();
    const after = [await primary(page), await sky(page)];
    expect('the color changes', before[0] !== after[0], { before, after });
    expect('and so does the art', before[1] !== after[1]);
    await page.reload();
    await page.locator('main h1').waitFor();
    expect(
      'the look is kept',
      (await page
        .getByRole('button', { name: 'Ember' })
        .getAttribute('aria-pressed')) === 'true'
    );
    await page.close();
  },

  async 'tickets-are-held-under-a-name'({ browser, url, expect }) {
    const page = await open(browser, url, '/tour', DESKTOP);
    const opener = page.getByRole('button', { name: /Tickets for Kelmouth/ });
    await opener.first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /^Hold/ }).click();
    await dialog.getByText('Add the name to hold them under.').waitFor();
    await dialog.getByRole('textbox', { name: 'Name' }).fill('Ruth Adebayo');
    await dialog.getByRole('spinbutton').fill('2');
    await dialog.getByText('$36').waitFor();
    await dialog.getByRole('button', { name: /^Hold 2 tickets/ }).click();
    await dialog.getByText(/Held: 2 tickets for Ruth Adebayo/).waitFor();
    await dialog.getByRole('button', { name: 'Done' }).click();
    await dialog.waitFor({ state: 'detached' });
    expect(
      'focus goes back to the button',
      await opener.first().evaluate(node => node === document.activeElement)
    );
    await page.close();
  },

  async 'past-shows-open-by-name'({ browser, url, expect }) {
    const page = await open(browser, url, '/tour', DESKTOP);
    const toggle = page.getByRole('button', { name: 'Past shows' });
    const before = await toggle.getAttribute('aria-expanded');
    await toggle.press('Enter');
    const after = await toggle.getAttribute('aria-expanded');
    expect('the toggle opens', before === 'false' && after === 'true', {
      before,
      after,
    });
    expect(
      'the header and footer are the page’s own',
      (await page.getByRole('banner').count()) === 1 &&
        (await page.getByRole('contentinfo').count()) === 1
    );
    await page.close();
  },

  async 'the-form-asks-by-topic'({ browser, url, expect }) {
    const page = await open(browser, url, '/booking', DESKTOP);
    const send = page.getByRole('button', { name: 'Send', exact: true });
    await send.click();
    const town = page.getByText('Tell us where it is.');
    await town.first().waitFor();
    expect('a show needs a town', (await town.count()) > 0);
    await page.getByText('Press', { exact: true }).last().click();
    await send.click();
    await page.getByText('Tell us your name.').first().waitFor();
    expect('press does not', (await town.count()) === 0);
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`link-page: ${name}`);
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
        await SCENARIOS[name]({ browser, url, expect });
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
