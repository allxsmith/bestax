/**
 * Gableway, in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test gableway`):
 *
 *   fits     every page is no wider than the window, on phones and a laptop
 *   search   a filter narrows the homes, a pin shows its home, and a saved
 *            search opens again with its filters
 *   home     the pictures open large, a question lists what it lacks, and a
 *            saved home is counted and compared
 *   tour     an empty form lists what to fix, and a booked tour reaches the
 *            page that confirms it
 *   sell     an address from the home page opens the second step, and the
 *            last one reaches the page that confirms it
 *   storage  lists another version of the site left behind open as pages do
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const HOME = '14-tidemark-lane';
const PAGES = [
  '/',
  '/homes',
  '/homes?for=rent',
  `/homes/${HOME}`,
  `/homes/${HOME}/tour`,
  `/homes/${HOME}/toured`,
  '/agents',
  '/agents/maren-okafor',
  '/saved',
  '/sell',
  '/sell/sent',
  '/no-such-page',
];

const open = async (page, app, path) => {
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor({ state: 'attached' });
};
const wide = browser =>
  browser.newPage({ viewport: { width: 1280, height: 900 } });
const focused = page => page.evaluate(() => document.activeElement?.tagName);

const SCENARIOS = {
  async fits({ browser, app, expect }) {
    for (const width of [320, 390, 768, 1024]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      for (const path of PAGES) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(
          `${path} is no wider than the window, ${width}`,
          scroll <= client,
          { scroll, client }
        );
      }
      await page.close();
    }
  },

  async search({ browser, app, expect }) {
    const page = await wide(browser);
    await open(page, app, '/homes?for=buy');
    const count = page.locator('main [role="status"]', { hasText: /homes?/ });
    const all = await count.first().textContent();
    await open(page, app, '/homes?for=buy&beds=4');
    const four = await count.first().textContent();
    expect('beds in the address narrow the homes', four !== all, { all, four });
    await page.getByRole('button', { name: 'Save search' }).first().click();
    await page
      .getByText(/^\s*Saved .* It is on your Saved homes page/)
      .first()
      .waitFor();
    await page.getByRole('button', { name: 'Save search' }).first().click();
    await page
      .getByText(/is already saved/)
      .first()
      .waitFor();
    // A box ticked and unticked leaves the same search.
    const unticked = JSON.stringify({ extras: [], beds: '4' });
    await open(
      page,
      app,
      `/homes?for=buy&filters=${encodeURIComponent(unticked)}`
    );
    await page.getByRole('button', { name: 'Save search' }).first().click();
    expect(
      'the same filters, set another way, are the same search',
      await page
        .getByText(/is already saved/)
        .first()
        .waitFor({ timeout: 5000 })
        .then(() => true)
        .catch(() => false)
    );
    await open(page, app, '/saved');
    const again = page.getByRole('link', { name: 'For sale in Sablewater' });
    await again.first().waitFor();
    expect(
      'a search saved twice is kept once',
      (await again.count()) === 1,
      await again.count()
    );
    await again.click();
    await page.waitForURL(/\/homes\?/);
    await count.first().waitFor();
    expect(
      'a saved search opens with its filters',
      (await count.first().textContent()) === four,
      { four, now: await count.first().textContent() }
    );
    await page
      .getByRole('radiogroup', { name: 'Buy or rent' })
      .getByRole('radio', { name: 'Rent' })
      .click();
    await page.waitForURL(/for=rent/);
    expect('the switch shows the homes to rent', true);

    await open(page, app, '/homes?for=buy&beds=3');
    const three = await count.first().textContent();
    await page.waitForURL(/filters=/);
    await page.locator('main h2 a').first().click();
    await page.waitForURL(/\/homes\/[^/?]+$/);
    await page.goBack();
    await count.first().waitFor();
    expect(
      'the way back from a home finds the filters set',
      (await count.first().textContent()) === three && three !== all,
      { all, three, now: await count.first().textContent() }
    );
    await page.close();
  },

  async home({ browser, app, expect }) {
    const page = await wide(browser);
    await open(page, app, `/homes/${HOME}`);
    await page.getByRole('button', { name: /^See all \d+ pictures/ }).click();
    const large = page.getByRole('dialog').locator('img').first();
    await large.waitFor();
    expect(
      'the first picture opens large',
      await large.evaluate(async img => {
        await img.decode();
        return img.naturalWidth > 0;
      })
    );
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /^Ask .* a question$/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Send', exact: true }).click();
    expect(
      'a question with nothing in it lists what it lacks',
      await dialog.getByText('Enter your name').first().isVisible()
    );
    await dialog.locator('#ask-name').click();
    await page.keyboard.type('Sam Rivera');
    expect(
      'typing in a field that lacked something stays in it',
      (await dialog.locator('#ask-name').inputValue()) === 'Sam Rivera'
    );
    await dialog.locator('#ask-email').fill('sam@example.com');
    await dialog.locator('#ask-text').fill('Is the garden fenced?');
    await dialog.getByRole('button', { name: 'Send', exact: true }).click();
    await dialog.getByText('Thanks, Sam').waitFor();
    expect('a sent question is thanked', true);

    // A home picked, then taken off the list, leaves its place to the next.
    await open(page, app, '/saved');
    const picks = page.locator('main').getByRole('checkbox', {
      name: /^Compare/,
    });
    for (let n = 0; n < 3; n += 1) await picks.nth(n).dispatchEvent('click');
    await page
      .getByRole('button', { name: /^Save /, pressed: true })
      .nth(2)
      .click();
    await page.waitForFunction(
      () => document.querySelectorAll('main h2 a[href^="/homes/"]').length === 3
    );
    await picks.nth(2).dispatchEvent('click');
    const ticked = await Promise.all(
      [0, 1, 2].map(n => picks.nth(n).isChecked())
    );
    expect(
      'a home taken off the list gives up its place in the comparison',
      ticked.every(Boolean),
      ticked
    );
    await open(page, app, '/saved');
    await page
      .getByText('Compare', { exact: true })
      .locator('visible=true')
      .first()
      .click();
    const table = page.locator('main table');
    await table.waitFor();
    expect(
      'the saved homes are set side by side',
      (await table.locator('thead th').count()) === 3
    );
    await page.close();
  },

  async tour({ browser, app, expect }) {
    const page = await wide(browser);
    await open(page, app, `/homes/${HOME}/tour`);
    const send = page.getByRole('button', { name: 'Book tour', exact: true });
    await send.click();
    const alert = page.locator('main form [role="alert"]').first();
    await alert.waitFor();
    const said = await alert.textContent();
    expect(
      'the summary lists the day, the name and the email',
      /Pick a day/.test(said) &&
        /Enter your name/.test(said) &&
        /Enter your email/.test(said),
      { said }
    );
    // The first of the later days that is open.
    await page.getByRole('button', { name: 'Next month' }).first().click();
    await page
      .locator('main form [role="gridcell"]:not([aria-disabled="true"])')
      .nth(8)
      .click();
    await page
      .locator('[aria-label="Open times"] button:not([disabled])')
      .first()
      .click();
    await page.locator('#name').fill('Sam Rivera');
    await page.locator('#phone').fill('(555) 010-0162');
    await page.locator('#email').fill('sam@example.com');
    await send.click();
    await page.waitForURL(/\/toured$/);
    expect(
      'the page that confirms it takes the email',
      await page
        .getByText('sam@example.com')
        .waitFor()
        .then(() => true)
    );
    await page.close();
  },

  async sell({ browser, app, expect }) {
    const page = await wide(browser);
    await open(page, app, '/');
    await page.getByLabel('Your address').fill('8 Gull Street');
    await page.getByRole('button', { name: 'Get my valuation' }).click();
    await page.getByRole('heading', { name: /^Step 2 of 3/ }).waitFor();
    expect(
      'the address typed at home is on the form',
      await page.getByText('8 Gull Street').first().isVisible()
    );
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('heading', { name: /^Step 3 of 3/ }).waitFor();
    expect(
      'the next step takes focus to its heading',
      (await focused(page)) === 'H2'
    );
    await page.getByRole('button', { name: 'Back' }).click();
    expect(
      'Back goes back a step',
      await page
        .getByRole('heading', { name: /^Step 2 of 3/ })
        .waitFor({ timeout: 5000 })
        .then(() => true)
        .catch(() => false)
    );
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('heading', { name: /^Step 3 of 3/ }).waitFor();
    await page.locator('#name').fill('Sam Rivera');
    await page.locator('#phone').fill('(555) 010-0162');
    await page.locator('#email').fill('sam@example.com');
    await page.getByRole('button', { name: 'Get my valuation' }).click();
    await page.waitForURL(/\/sell\/sent$/);
    expect(
      'the page that confirms it names the address',
      await page.getByText('8 Gull Street').first().isVisible()
    );
    await page.close();
  },

  async storage({ browser, app, expect }) {
    const page = await wide(browser);
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await open(page, app, '/');
    await page.evaluate(() => {
      localStorage.setItem('gableway-saved', '{"id": 1}');
      localStorage.setItem('gableway-searches', '[null, 3, {"id": 1}]');
      localStorage.setItem('gableway-tour', '"old"');
      localStorage.setItem('gableway-valuation', '[]');
    });
    for (const path of [
      '/saved',
      `/homes/${HOME}/toured`,
      '/sell/sent',
      '/homes?filters=nope',
      '/homes?filters={"price":"x","beds":7,"extras":3}',
    ]) {
      await open(page, app, path);
      expect(
        `${path} opens over what it can't read`,
        errors.length === 0,
        errors
      );
    }
    await page.close();
  },

  // On the page a tab opened at, a link to a section once took the page's own
  // place. Each browser restores a place in its own way, so each is tried.
  async 'back-after-a-section-link'({ playwright, app, expect }) {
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
        await page.goto(new URL('/agents/maren-okafor', app).href);
        const link = page.locator('a[href="#write"]').first();
        await link.waitFor();
        await leaveAt('the page scrolls', 150);
        // Pressed where it is, since a mouse would scroll to it first.
        await link.evaluate(node => node.click());
        await page.waitForURL(url => url.hash === '#write');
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
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`gableway: ${name}`);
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
        await SCENARIOS[name]({ playwright, browser, app, expect });
      } catch (error) {
        log?.(
          `  failed: runs (${String(error).split('\n').slice(0, 3).join(' ')})`
        );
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
