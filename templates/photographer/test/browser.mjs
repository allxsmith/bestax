/**
 * The photographer's site in a real browser, against a build of its project,
 * by docs/scripts/part-browser-test.mjs (`browser-test photographer`): no
 * page pans sideways or cuts a row on a phone, in either scheme; the wall
 * narrows to a series and keeps it in the address; a photograph opens large
 * with how it was made, the arrows go on to the next, and closing gives the
 * keyboard back to it; a print's price follows its size, and asking for it
 * opens the form with the first line written.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, PopStateEvent */

const DESKTOP = 1280;

const PAGES = [
  '/',
  '/work',
  '/work/northern-lights',
  '/work/after-dark',
  '/prints',
  '/workshops',
  '/about',
  '/contact',
  '/nowhere',
];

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

  async 'the-wall-narrows-and-opens'({ browser, url, expect }) {
    const page = await open(browser, url, '/work', DESKTOP);
    const wall = page.locator('.photo-button');
    const all = await wall.count();
    const pick = page.getByRole('button', { name: /^Coastlines/ });
    await pick.click();
    await pick.and(page.locator('[aria-pressed="true"]')).waitFor();
    const some = await wall.count();
    expect('a series leaves fewer', some > 0 && some < all, { all, some });
    expect('and is in the address', page.url().endsWith('?series=coastlines'));
    await page.getByRole('button', { name: 'Open The Needles' }).click();
    const viewer = page.getByRole('dialog', { name: 'Coastlines' });
    await viewer.getByText(/^The Needles\. .*ISO 100$/).waitFor();
    await page.keyboard.press('ArrowRight');
    await viewer.getByText(/^Skerry Point, midday\./).waitFor();
    await page.keyboard.press('Escape');
    await viewer.waitFor({ state: 'hidden' });
    const back = await page.evaluate(() =>
      document.activeElement?.getAttribute('aria-label')
    );
    expect('closing gives focus back to a photograph', /^Open /.test(back), {
      back,
    });
    await page.close();
  },

  async 'the-footer-keeps-an-address-by-its-icon'({ browser, url, expect }) {
    for (const width of [390, 1024, 1280]) {
      const page = await open(browser, url, '/prints', width);
      const rows = await page.locator('footer .icon-text').evaluateAll(lines =>
        lines.map(line => {
          // The words can be bare text or a link, so a range measures them.
          const icon = line.querySelector('.icon');
          const words = document.createRange();
          words.setStartAfter(icon);
          words.setEndAfter(line.lastChild);
          return {
            words: words.toString(),
            together:
              words.getClientRects()[0].top <
              icon.getBoundingClientRect().bottom,
            fits: line.scrollWidth <= line.closest('li').clientWidth + 1,
          };
        })
      );
      expect(
        `each line stays by its icon at ${width}px`,
        rows.length > 0 && rows.every(row => row.together && row.fits),
        rows
      );
      await page.close();
    }
  },

  async 'the-navbar-marks-the-page'({ browser, url, expect }) {
    for (const [path, label] of [
      ['/work/dune-sea', 'Work'],
      ['/prints', 'Prints'],
    ]) {
      const page = await open(browser, url, path, DESKTOP);
      const marked = await page
        .locator('.navbar-start [aria-current]')
        .allTextContents();
      expect(
        `${path} marks ${label}`,
        marked.length === 1 && marked[0].trim() === label,
        marked
      );
      await page.close();
    }
  },

  async 'a-print-is-asked-about'({ browser, url, expect }) {
    const page = await open(browser, url, '/prints', DESKTOP);
    const card = page.locator('article').first();
    const before = await card.getByText(/^\$\d+$/).textContent();
    await card.getByText('28×40').click();
    const after = await card.getByText(/^\$\d+$/).textContent();
    expect('the price follows the size', before !== after, { before, after });
    await card.getByRole('link', { name: /^Request this print/ }).click();
    await page.getByRole('heading', { level: 1, name: /talk/ }).waitFor();
    const words = await page
      .getByRole('textbox', { name: 'Your message' })
      .inputValue();
    expect(
      'the form opens on it',
      words ===
        'I’d like to ask about a print of Corona over Carrow, 28×40 inches.',
      words
    );
    await page.close();
  },

  async 'joining-the-list-keeps-the-keyboard-s-place'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url, '/about', DESKTOP);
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
      (await page.locator('[aria-invalid="true"]').count()) === 1
    );
    await field.fill('ruth@example.com');
    await field.press('Enter');
    await page.getByText(/next letter goes to/).waitFor();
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

  async 'a-link-to-the-form-leaves-typed-words-alone'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url, '/contact?topic=print', DESKTOP);
    const go = async query => {
      // What a link on the page does, without leaving it.
      await page.evaluate(to => {
        window.history.pushState({}, '', to);
        window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
      }, `/contact?topic=${query}`);
      await page.waitForTimeout(200);
    };
    await go('workshop');
    expect(
      'an empty form takes the new topic',
      await page.getByRole('radio', { name: /A workshop/ }).isChecked()
    );
    const words = page.getByRole('textbox', { name: /message/i });
    await words.fill('Half a message');
    await go('print');
    expect(
      'a typed one keeps its words',
      (await words.inputValue()) === 'Half a message'
    );
    await page.close();
  },

  async 'an-unknown-address-says-so-in-the-tab'({ browser, url, expect }) {
    for (const path of ['/work/nope']) {
      const page = await open(browser, url, path, DESKTOP);
      const title = await page.title();
      expect(
        `${path} is titled as not found`,
        title.startsWith('Page not found'),
        { title }
      );
      await page.close();
    }
  },

  // Sent with Enter, the field has the focus already, so a screen reader hears
  // why only if the page says it, and says it again the second time.
  async 'a-refused-form-says-why'({ browser, url, expect }) {
    const page = await open(browser, url, '/', DESKTOP);
    const field = page.getByRole('textbox', { name: 'Email' }).last();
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
      log?.(`photographer: ${name}`);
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
