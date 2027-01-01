/**
 * The agency template in a real browser, against a build of its project,
 * by docs/scripts/part-browser-test.mjs (`browser-test agency`): no page
 * pans sideways at a phone's width, in either scheme; the work page's
 * filter narrows the list, says how many it shows, and keeps the kind in
 * the address; and the brief form lists what is wrong, sends focus to a
 * field from its summary, and hands a good brief to the page after it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PHONE = 390;
const DESKTOP = 1280;

const PAGES = [
  '/',
  '/work',
  '/work/fernway',
  '/work/juniper',
  '/services',
  '/studio',
  '/contact',
  '/contact/sent',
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

/** Waits until the work page shows this many projects, and says whether it did. */
const shows = (page, count) =>
  page
    .waitForFunction(
      want => document.querySelectorAll('main .work-cover').length === want,
      count,
      { timeout: 5000 }
    )
    .then(
      () => true,
      () => false
    );

const SCENARIOS = {
  async 'no-page-pans-on-a-phone'({ browser, url, expect }) {
    for (const scheme of ['light', 'dark']) {
      for (const path of PAGES) {
        const page = await open(browser, url, path, PHONE, scheme);
        const widths = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect(
          `${path} doesn't pan, ${scheme}`,
          widths.scroll <= widths.client,
          widths
        );
        await page.close();
      }
    }
  },

  async 'the-work-filter-narrows-the-list'({ browser, url, expect }) {
    const page = await open(browser, url, '/work', DESKTOP);
    expect('every project shows first', await shows(page, 8));
    await page.getByRole('radio', { name: /Product/ }).click();
    await page.waitForURL(/kind=Product/);
    expect('Product leaves two', await shows(page, 2));
    const status = await page.getByRole('status').first().innerText();
    expect(
      'the count says so',
      /Showing\s+2\s+of\s+8\s+projects/.test(status.replace(/\s+/g, ' ')),
      status
    );
    await page.goBack();
    expect('back undoes the pick', await shows(page, 8));
    await page.close();

    const linked = await open(browser, url, '/work?kind=Motion', PHONE);
    expect('a linked kind is applied, on a phone', await shows(linked, 2));
    await linked.close();
  },

  async 'a-case-study-opens-from-its-card'({ browser, url, expect }) {
    const page = await open(browser, url, '/work', DESKTOP);
    const box = await page.locator('main .work-cover').first().boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForURL(/\/work\/fernway$/);
    const heading = page.locator('main h1', { hasText: 'rail app' });
    await heading.waitFor();
    expect('the cover opens Fernway', (await heading.count()) === 1);
    const charts = page.locator('main figure svg');
    await charts.nth(1).waitFor();
    expect(
      'its two charts are drawn',
      (await charts.count()) >= 2,
      await charts.count()
    );
    await page.close();
  },

  async 'the-brief-form-checks-and-sends'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact', DESKTOP);
    await page.getByLabel('Email').fill('ada@');
    await page.getByRole('button', { name: 'Send the brief' }).click();
    const alert = page.getByRole('alert');
    await alert.waitFor();
    expect(
      'the summary counts five problems',
      (await alert.innerText()).includes('5 things to fix'),
      await alert.innerText()
    );
    // The focus follows the summary, a frame after it's drawn.
    expect(
      'the summary has the focus',
      await page
        .waitForFunction(
          () => document.activeElement?.getAttribute('role') === 'alert',
          null,
          { timeout: 5000 }
        )
        .then(
          () => true,
          () => false
        )
    );
    await alert.getByRole('link', { name: 'Your email address' }).click();
    expect(
      'a summary link sends focus to its field',
      await page
        .getByLabel('Email')
        .evaluate(node => node === document.activeElement)
    );
    await alert.getByRole('link', { name: 'Pick a budget' }).click();
    expect(
      'the budget link sends focus to the segments',
      await page.evaluate(
        () => document.activeElement?.getAttribute('role') === 'radio'
      )
    );
    expect(
      'the segments say they are invalid',
      (await page
        .getByRole('radiogroup', { name: 'Rough budget' })
        .getAttribute('aria-invalid')) === 'true'
    );
    const need = page.getByRole('checkbox', { name: 'Brand identity' });
    const describedBy = await need.evaluate(
      node =>
        document.getElementById(node.getAttribute('aria-describedby') ?? '')
          ?.textContent
    );
    expect(
      'a need is marked invalid and keeps its own description',
      (await need.getAttribute('aria-invalid')) === 'true' &&
        !!describedBy &&
        !describedBy.includes('Pick'),
      describedBy
    );
    await page.getByLabel('Email').fill('');
    // The form checks a field just after it changes, so each wait is for that.
    const missing = page.getByText('Enter your email address.');
    await missing.waitFor({ timeout: 5000 }).catch(() => {});
    expect(
      "a field's message follows what is wrong with it",
      await missing.isVisible()
    );
    await page.getByLabel('Your name').fill('Ada Brennan');
    await page.getByLabel('Email').fill('ada@tallyho.example');
    // The card is the control: its checkbox sits under the card's own face.
    await page.getByText('Brand identity', { exact: true }).click();
    expect(
      'a click on a card checks it',
      await page.getByRole('checkbox', { name: /Brand identity/ }).isChecked()
    );
    await page.getByRole('radio', { name: '$25k to $75k' }).click();
    await page
      .getByLabel('Tell us a little about it')
      .fill('Six restaurants and a meal-kit service.');
    await alert.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    expect(
      'each problem clears as it is fixed',
      (await page.getByRole('alert').count()) === 0
    );
    await page.getByLabel('Your name').fill('');
    await page.getByText('Enter your name.').waitFor();
    expect(
      'a field emptied after the send says so without the summary',
      (await page.getByRole('alert').count()) === 0
    );
    await page.getByLabel('Your name').fill('Ada Brennan');
    await page.getByRole('button', { name: 'Send the brief' }).click();
    await page.waitForURL(/\/contact\/sent$/);
    await page.locator('main h1', { hasText: 'Thanks' }).waitFor();
    const text = await page.locator('main').innerText();
    expect('the next page greets the sender', text.includes('Thanks, Ada'));
    expect(
      'and shows what was sent',
      text.includes('Brand identity') &&
        text.includes('$25k to $75k') &&
        text.includes('Six restaurants and a meal-kit service.'),
      text
    );
    // The same page on a phone, for an address with nowhere to break.
    await page.setViewportSize({ width: PHONE, height: 900 });
    await page.evaluate(() => {
      const { state } = window.history;
      state.usr.brief.email =
        'alexandra.montgomery-the-second@riverside-consulting.example';
      state.usr.sentAt = new Date(2026, 11, 14, 12).getTime();
      window.history.replaceState(state, '');
    });
    await page.reload();
    await page.getByText('riverside-consulting.example').waitFor();
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(
      "a long address doesn't pan the page",
      widths.scroll <= widths.client,
      widths
    );
    expect(
      'the reply is due two working days from the sending',
      (await page.locator('main').innerText()).includes(
        'Wednesday, December 16'
      )
    );
    await page.close();
  },

  async 'the-tab-names-the-page'({ browser, url, expect }) {
    for (const [path, title] of [
      ['/work', 'Work'],
      ['/work/juniper', 'Juniper Commons'],
      ['/work/nope', 'Page not found'],
    ]) {
      const page = await open(browser, url, path, DESKTOP);
      const now = await page.title();
      expect(`${path} is ${title}`, now.startsWith(`${title} - `), now);
      await page.close();
    }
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
        await page.goto(new URL('/work/fernway', url).href);
        const link = page.locator('a[href="#main"]').first();
        await link.waitFor();
        await leaveAt('the page scrolls', 150);
        // Pressed where it is, since a mouse would scroll to it first.
        await link.evaluate(node => node.click());
        await page.waitForURL(url => url.hash === '#main');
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
      log?.(`agency: ${name}`);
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
