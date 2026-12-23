/**
 * The developer portfolio in a real browser, against a build of its project,
 * by docs/scripts/part-browser-test.mjs (`browser-test developer-portfolio`):
 * no page pans sideways or cuts a row on a phone, in either scheme; the
 * projects narrow by kind and by word, and clearing an empty search keeps the
 * keyboard's place; the navbar marks the page you're on, and its section on
 * the pages inside; the contact form sums up its problems, takes a topic from
 * a link and thanks the sender by name.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, PopStateEvent */

const DESKTOP = 1280;

const PAGES = [
  '/',
  '/projects',
  '/projects/changelark',
  '/projects/quaywatch',
  '/projects/lanternlog',
  '/about',
  '/writing',
  '/writing/your-ci-cache-is-lying-to-you',
  '/writing/five-years-of-a-cli',
  '/uses',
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

const projects = page => page.locator('main .card').count();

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

  async 'the-projects-narrow-and-keep-focus'({ browser, url, expect }) {
    const page = await open(browser, url, '/projects', DESKTOP);
    const all = await projects(page);
    const search = page.getByRole('searchbox', { name: 'Search projects' });
    await page.getByText('Editor', { exact: true }).first().click();
    const some = await projects(page);
    expect('a kind leaves fewer', some > 0 && some < all, { all, some });
    await search.fill('zeppelin');
    await page.getByRole('heading', { name: /No projects match/ }).waitFor();
    await page.getByRole('button', { name: 'Clear search' }).focus();
    await page.keyboard.press('Enter');
    expect(
      'clearing brings every project back',
      (await projects(page)) === all
    );
    expect(
      'and puts focus in the search box',
      await search.evaluate(node => node === document.activeElement)
    );
    await page.close();
  },

  async 'the-navbar-marks-the-page'({ browser, url, expect }) {
    for (const [path, label] of [
      ['/projects', 'Work'],
      ['/projects/changelark', 'Work'],
      ['/writing/boring-releases', 'Writing'],
      ['/uses', 'Uses'],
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

  async 'the-form-says-what-it-needs'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact?topic=talk', DESKTOP);
    expect(
      'a link picks the topic',
      await page.getByRole('radio', { name: /A talk or workshop/ }).isChecked()
    );
    await page.getByRole('button', { name: 'Send message' }).click();
    await page.getByText('Tell me your name.').first().waitFor();
    const gap = await page.evaluate(() => {
      const box = document.querySelector(
        'main form [role="alert"], main form .message'
      );
      const next = box?.nextElementSibling;
      return box && next
        ? next.getBoundingClientRect().top - box.getBoundingClientRect().bottom
        : null;
    });
    expect('a gap follows the summary', gap === null || gap >= 12, { gap });
    await page.getByRole('textbox', { name: 'Name' }).fill('Priya Raman');
    await page
      .getByRole('textbox', { name: 'Email' })
      .fill('priya@example.com');
    await page
      .getByRole('textbox', { name: 'Message' })
      .fill('Could you speak at our team day in March?');
    await page.getByRole('button', { name: 'Send message' }).click();
    await page.getByText(/Thanks, Priya\. It.s on its way\./).waitFor();
    expect('and thanks the sender by name', true);
    await page.close();
  },

  async 'joining-the-list-keeps-the-keyboard-s-place'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url, '/writing', DESKTOP);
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
    await page.getByText(/on the list/).waitFor();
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
    const page = await open(browser, url, '/contact?topic=talk', DESKTOP);
    const go = async query => {
      // What a link on the page does, without leaving it.
      await page.evaluate(to => {
        window.history.pushState({}, '', to);
        window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
      }, `/contact?topic=${query}`);
      await page.waitForTimeout(200);
    };
    await go('work');
    expect(
      'an empty form takes the new topic',
      await page.getByRole('radio', { name: /Contract work/ }).isChecked()
    );
    const words = page.getByRole('textbox', { name: /message/i });
    await words.fill('Half a message');
    await go('talk');
    expect(
      'a typed one keeps its words',
      (await words.inputValue()) === 'Half a message'
    );
    await page.close();
  },

  async 'an-unknown-address-says-so-in-the-tab'({ browser, url, expect }) {
    for (const path of ['/writing/nope', '/projects/nope']) {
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

  async 'past-jobs-and-releases-are-not-upcoming'({ browser, url, expect }) {
    for (const path of ['/about', '/projects/changelark']) {
      const page = await open(browser, url, path, DESKTOP);
      const said = await page.locator('main .timeline').first().textContent();
      expect(`${path} says nothing is upcoming`, !/upcoming/i.test(said));
      await page.close();
    }
  },

  async 'the-footer-keeps-an-address-by-its-icon'({ browser, url, expect }) {
    for (const width of [390, 1024, 1280]) {
      const page = await open(browser, url, '/about', width);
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

  // Sent with Enter, the field has the focus already, so a screen reader hears
  // why only if the page says it, and says it again the second time.
  async 'a-refused-form-says-why'({ browser, url, expect }) {
    const page = await open(browser, url, '/writing', DESKTOP);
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

  // On the page a tab opened at, a link to a section once took the page's own
  // place. Each browser restores a place in its own way, so each is tried.
  async 'back-after-a-section-link'({ playwright, url, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await browser.newPage({
          viewport: { width: 1000, height: 400 },
          reducedMotion: 'reduce',
        });
        /** Checks the window comes to `y` and is still there a moment later. */
        const isAt = async (step, y) => {
          const at = () => page.evaluate(() => window.scrollY);
          const near = async () => Math.abs((await at()) - y) <= 2;
          for (let i = 0; i < 100 && !(await near()); i++)
            await page.waitForTimeout(50);
          await page.waitForTimeout(300);
          expect(`${step} in ${type}`, await near(), { at: await at(), y });
        };
        const leaveAt = async (step, y) => {
          await page.evaluate(top => window.scrollTo(0, top), y);
          await isAt(step, y);
        };
        await page.goto(
          new URL('/writing/your-ci-cache-is-lying-to-you', url).href
        );
        const link = page.locator('a[href="#post"]').first();
        await link.waitFor();
        await leaveAt('the page scrolls', 150);
        // Pressed where it is, since a mouse would scroll to it first.
        await link.evaluate(node => node.click());
        await page.waitForURL(url => url.hash === '#post');
        // Some browsers go to the section a moment after the address changes.
        await page.waitForTimeout(300);
        await leaveAt('and so does its section', 500);
        await page.goBack();
        await isAt('Back returns to where the link was followed', 150);
        await page.goForward();
        await isAt('and Forward to where the section was left', 500);
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`developer-portfolio: ${name}`);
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
        await SCENARIOS[name]({ playwright, browser, url, expect });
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
