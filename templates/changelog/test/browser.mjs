/**
 * Pebblepath's changelog in a real browser, against a build of its project,
 * by docs/scripts/part-browser-test.mjs (`browser-test changelog`): no page
 * pans sideways on a phone; the list's filters live in its address, so Back
 * from a release returns to them; showing older releases and clearing the
 * filters keep the keyboard's place; the form for updates points to what's
 * wrong; and it hands the keyboard back when it closes.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PAGES = [
  '/',
  '/?all=1',
  '/?kind=fixed&area=Integrations',
  '/releases/4-12',
  '/releases/4-10',
  '/roadmap',
  '/nowhere',
];

/** A page of the changelog at this width, laid out. */
async function open(browser, url, path, width = 1280, height = 900) {
  const page = await browser.newPage({
    viewport: { width, height },
    reducedMotion: 'reduce',
  });
  await page.goto(new URL(path, url).href);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** The words of whatever has the keyboard. */
const focused = page =>
  page.evaluate(
    () =>
      document.activeElement.getAttribute('aria-label') ||
      document.activeElement.textContent.trim().slice(0, 80)
  );

/** Waits for the address, and for the page to be drawn for it. */
async function arrive(page, address) {
  await page.waitForURL(address);
  await page.waitForTimeout(250);
}

const releases = page => page.getByRole('heading', { level: 3 });

const SCENARIOS = {
  async 'no-page-pans-on-a-phone'({ browser, url, expect }) {
    for (const width of [390, 360, 320]) {
      for (const path of PAGES) {
        const page = await open(browser, url, path, width);
        const past = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        const menu = await page.locator('.navbar-burger').boundingBox();
        expect(
          `${path} fits at ${width}px, its menu on the screen`,
          past <= 0 && menu.x + menu.width <= width,
          { past, menu }
        );
        await page.close();
      }
    }
  },

  async 'back-returns-to-the-same-list'({ browser, url, expect }) {
    const page = await open(browser, url, '/');
    const first = await releases(page).count();
    await page.getByRole('button', { name: 'Show older updates' }).click();
    await arrive(page, '**/?all=1');
    const all = await releases(page).count();
    expect('older ones are added', all > first, { first, all });
    const land = await focused(page);
    const next = await releases(page).nth(first).textContent();
    expect('and the first of them has the keyboard', next.includes(land), {
      land,
      next,
    });

    await page.getByRole('radio', { name: 'Fixed' }).click();
    await arrive(page, '**kind=fixed**');
    const fixed = await releases(page).count();
    expect('a filter narrows them', fixed > 0 && fixed < all, fixed);
    expect('and keeps the keyboard', (await focused(page)) === 'Fixed');
    await page
      .getByRole('link', { name: /^Read the release notes for/ })
      .last()
      .click();
    await arrive(page, '**/releases/**');
    await page.goBack();
    await arrive(page, '**kind=fixed**');
    expect(
      'and Back returns to it',
      (await releases(page).count()) === fixed &&
        (await page
          .getByRole('radio', { name: 'Fixed' })
          .getAttribute('aria-checked')) === 'true'
    );
    await page.close();
  },

  async 'back-returns-to-the-first-pages-place'({ browser, url, expect }) {
    const page = await open(browser, url, '/', 1280, 600);
    const link = page.locator('main a[href="/releases/4-12"]').first();
    await link.scrollIntoViewIfNeeded();
    const left = await page.evaluate(() => window.scrollY);
    await link.click();
    await arrive(page, '**/releases/4-12');
    await page.locator('.on-this-page nav').getByRole('link').last().click();
    await arrive(page, '**/releases/4-12#*');
    await page.goBack();
    await page.goBack();
    await arrive(page, url);
    const back = await page.evaluate(() => window.scrollY);
    expect(
      'after a jump to a heading in between',
      left > 0 && Math.abs(back - left) < 5,
      { back, left }
    );
    await page.close();
  },

  async 'a-link-to-an-older-month-shows-it'({ browser, url, expect }) {
    const page = await open(browser, url, '/#september-2026');
    const month = page.getByRole('heading', { name: 'September 2026' });
    await month.waitFor();
    await page.waitForTimeout(300);
    const box = await month.boundingBox();
    expect('it is in view', box.y >= -1 && box.y < 900, box);
    await page.close();
  },

  async 'clearing-the-filters-keeps-the-keyboard'({ browser, url, expect }) {
    const page = await open(browser, url, '/');
    await page.getByLabel('Area').selectOption('Boards');
    const kinds = page.getByRole('radio');
    const clear = page.getByRole('button', { name: 'Clear filters' });
    for (let at = 1; at < (await kinds.count()); at += 1) {
      await kinds.nth(at).click();
      await page.waitForTimeout(100);
      if (await clear.count()) break;
    }
    await clear.click();
    await clear.waitFor({ state: 'detached' });
    expect('it goes to the filters', (await focused(page)) === 'All');
    expect('which are clear', new URL(page.url()).search === '', page.url());
    await page.close();
  },

  async 'the-form-points-to-what-is-wrong'({ browser, url, expect }) {
    const page = await open(browser, url, '/', 390);
    const opener = page.getByRole('button', { name: 'Get updates by email' });
    await opener.first().click();
    const dialog = page.getByRole('dialog');
    const send = dialog.getByRole('button', { name: 'Subscribe' });
    await send.click();
    const field = dialog.getByLabel('Email');
    const has = locator =>
      locator.evaluate(node => node === document.activeElement);
    expect('an empty address takes the keyboard', await has(field));
    await field.fill('me@example.com');
    // The boxes are drawn over the browser's own, so press them by keyboard.
    const kinds = dialog.getByRole('checkbox');
    for (const box of await kinds.all())
      if (await box.isChecked()) await box.press('Space');
    await send.click();
    expect(
      'then the first kind does, with none picked',
      await has(kinds.first())
    );
    await kinds.first().press('Space');
    await send.click();
    await dialog.getByText('You’re subscribed').waitFor();
    expect('then the way out does', (await focused(page)) === 'Done');
    await page.close();
  },

  // Under the desktop, a button in the burger's menu would hide itself.
  async 'closing-the-form-hands-the-keyboard-back'({ browser, url, expect }) {
    for (const width of [1280, 800, 390]) {
      const page = await open(browser, url, '/roadmap', width);
      const nav = page.locator('nav.navbar');
      const burger = nav.locator('.navbar-burger');
      if (await burger.isVisible()) {
        await burger.click();
        expect(
          `its menu has no second button at ${width}px`,
          (await nav
            .getByRole('button', { name: 'Get updates', exact: true })
            .count()) === 0
        );
      }
      const opener = nav.getByRole('button', { name: /^Get updates/ });
      await opener.click();
      await page.getByRole('dialog').waitFor();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      expect(
        `the button has it at ${width}px`,
        await opener.evaluate(node => node === document.activeElement)
      );
      await page.close();
    }
  },

  // Sent with Enter, the field has the focus already, so a screen reader hears
  // why only if the page says it, and says it again the second time.
  async 'a-refused-form-says-why'({ browser, url, expect }) {
    const page = await open(browser, url, '/', 390);
    await page
      .getByRole('button', { name: 'Get updates by email' })
      .first()
      .click();
    const dialog = page.getByRole('dialog');
    const field = dialog.getByLabel('Email');
    await field.fill('sam@home@example.com');
    const said = dialog
      .getByRole('status')
      .getByText('Enter an email address, like name@example.com.')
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
      log?.(`changelog: ${name}`);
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
