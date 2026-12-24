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
async function open(
  browser,
  url,
  path,
  width,
  colorScheme = 'light',
  now = '2027-01-15T12:00:00'
) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    colorScheme,
  });
  // The tour leaves out the shows already played, so the day is held still.
  await page.clock.setFixedTime(new Date(now));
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

  async 'joining-the-list-keeps-the-keyboard-s-place'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url, '/', DESKTOP);
    const field = page.getByRole('textbox', { name: 'Email' }).last();
    await field.fill('ruth');
    await field.blur();
    await field.evaluate(node => node.form.requestSubmit());
    await page
      .getByText('Add an address like you@example.com.')
      .first()
      .waitFor();
    expect(
      'a bad address takes the focus back',
      await field.evaluate(node => node === document.activeElement)
    );
    await field.fill('ruth@adebayo@example.com');
    await field.press('Enter');
    expect(
      'an address with two @ signs is refused',
      (await page.locator('main [aria-invalid="true"]').count()) === 1
    );
    await field.fill('ruth@example.com');
    await field.press('Enter');
    await page.getByText(/lands in your inbox/).waitFor();
    expect(
      'the thank-you takes the focus',
      await page.evaluate(
        () =>
          document.activeElement?.closest('[role="status"]') !== null &&
          document.activeElement !== document.body
      )
    );
    await page.close();
  },

  async 'the-next-show-is-one-still-to-come'({ browser, url, expect }) {
    for (const [now, city, shows] of [
      ['2027-03-22T12:00:00', 'Brackwater', 10],
      ['2027-05-01T12:00:00', null, 0],
    ]) {
      const page = await open(browser, url, '/', DESKTOP, 'light', now);
      expect(
        `on ${now.slice(0, 10)} the home page offers ${city ?? 'no show'}`,
        (await page.getByText('Next show').count()) === (city ? 1 : 0) &&
          (!city || (await page.getByText(city).count()) === 1)
      );
      await page.goto(new URL('/tour', url).href);
      await page
        .getByText(city ? `${shows} nights` : 'No dates right now')
        .waitFor();
      await page.close();
    }
  },

  async 'enter-holds-and-the-vinyl-asks-where-to-write'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url, '/paper-moons', DESKTOP);
    await page.getByRole('button', { name: 'Hold one' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('spinbutton').fill('1.5');
    const name = dialog.getByRole('textbox', { name: 'Name' });
    await name.fill('Ruth Adebayo');
    await name.press('Enter');
    await dialog
      .getByText('Add an address like you@example.com.')
      .first()
      .waitFor();
    const email = dialog.getByRole('textbox', { name: 'Email' });
    expect(
      'the field with the problem takes the focus',
      await email.evaluate(node => node === document.activeElement)
    );
    await email.fill('ruth@adebayo@example.com');
    await email.press('Enter');
    expect(
      'an address with two @ signs is refused',
      (await dialog.locator('[aria-invalid="true"]').count()) === 1
    );
    await email.fill('ruth@example.com');
    await email.press('Enter');
    await dialog.getByText(/Held: 2 records for Ruth Adebayo/).waitFor();
    await page.close();
  },

  async 'every-look-can-be-read'({ browser, url, expect }) {
    for (const scheme of ['light', 'dark']) {
      const page = await open(browser, url, '/', DESKTOP, scheme);
      for (const look of ['Midnight', 'Ember', 'Aurora', 'Dusk']) {
        await page.getByText(look, { exact: true }).click();
        const ratio = await page.evaluate(() => {
          // The primary as text, against the page, as the browser resolves both.
          const probe = document
            .querySelector('main')
            .appendChild(document.createElement('p'));
          const resolved = color => {
            probe.style.color = color;
            const [r, g, b] = getComputedStyle(probe)
              .color.match(/[\d.]+/g)
              .map(Number);
            const part = c =>
              (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            return 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
          };
          const text = resolved(
            'hsl(var(--bulma-primary-h) var(--bulma-primary-s) var(--bulma-primary-on-scheme-l))'
          );
          const back = resolved('var(--bulma-scheme-main)');
          probe.remove();
          return (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05);
        });
        expect(`${look} reads at 4.5:1 or more, ${scheme}`, ratio >= 4.5, {
          ratio,
        });
      }
      await page.close();
    }
  },

  // Sent with Enter, the field has the focus already, so a screen reader hears
  // why only if the page says it, and says it again the second time.
  async 'a-refused-form-says-why'({ browser, url, expect }) {
    const page = await open(browser, url, '/', DESKTOP);
    const field = page.getByRole('textbox', { name: 'Email' });
    await field.fill('ruth');
    const said = page
      .getByRole('status')
      .getByText('Add an address like you@example.com.')
      .first();
    for (const time of ['first', 'second']) {
      await field.press('Enter');
      const heard = await said
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(
          () => true,
          () => false
        );
      expect(`it says why the ${time} time`, heard);
      // What was said clears itself, so the second time is a new line.
      if (heard) await said.waitFor({ state: 'detached' });
    }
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
