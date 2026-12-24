/**
 * The PTA's pages in Chromium against a build of the project: every page at a
 * phone's width, the events by kind, a volunteer's sign-up from an empty form
 * to the thanks, joining, giving, and the one shape of its buttons, by
 * docs/scripts/part-browser-test.mjs (`browser-test elementary-pta`).
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, window */

const PAGES = [
  '/',
  '/events',
  '/volunteer',
  '/join',
  '/fundraisers',
  '/meetings',
  '/about',
  '/nowhere',
];

const PHONES = [320, 360, 390, 768];

/** Goes to `path` and waits for its heading, so the page is drawn. */
async function open(browser, app, path, width = 1280, before) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    locale: 'en-US',
    reducedMotion: 'reduce',
  });
  await before?.(page);
  await page.goto(`${app}${path}`);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  return page;
}

const focused = locator =>
  locator.evaluate(node => node === document.activeElement);

/**
 * Makes the page's stand-in requests fail: each is a timer of 600ms, so one
 * that throws rejects it.
 */
const breakSends = page =>
  page.addInitScript(() => {
    const real = window.setTimeout;
    window.broken = true;
    window.setTimeout = (run, wait, ...rest) => {
      if (window.broken && wait === 600) throw new Error('offline');
      return real(run, wait, ...rest);
    };
  });

/** Holds the page's stand-in requests, each a timer of 600ms, until `release`. */
const holdSends = page =>
  page.addInitScript(() => {
    const real = window.setTimeout;
    window.held = [];
    window.setTimeout = (run, wait, ...rest) =>
      wait === 600 ? window.held.push(run) : real(run, wait, ...rest);
  });

/** Lets the held requests through, in order, and says how many there were. */
const release = page =>
  page.evaluate(() => {
    const held = window.held.splice(0);
    for (const run of held) run();
    return held.length;
  });

/** The open spots, as the page's head counts them. */
const spots = async page =>
  Number(await page.locator('p', { hasText: /^\d+$/ }).first().innerText());

/** Waits for that count to reach `want` and hold there. */
async function spotsAre(page, want) {
  for (let i = 0; i < 20 && (await spots(page)) !== want; i++)
    await page.waitForTimeout(100);
  await page.waitForTimeout(200);
  return (await spots(page)) === want;
}

/** The words each section with no name opens with, but for the one with the h1 and a dialog's. */
const unnamed = page =>
  page
    .locator('main section')
    .evaluateAll(all =>
      all
        .filter(
          one =>
            !one.querySelector('h1') &&
            !one.closest('.modal') &&
            !one.ariaLabel &&
            !one.getAttribute('aria-labelledby')
        )
        .map(one => one.innerText.slice(0, 40))
    );

/** Every page at each phone's width: no wider than the window, one h1. */
async function phones({ browser, app, expect }) {
  for (const width of PHONES)
    for (const path of PAGES) {
      const page = await open(browser, app, path, width);
      const over = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      expect(`${path} fits ${width}`, over <= 0, `${over}px over`);
      const heads = await page.getByRole('heading', { level: 1 }).count();
      expect(`${path} has one h1 at ${width}`, heads === 1, heads);
      await page.close();
    }
}

/** Sends an empty form twice, and says whether each took focus to the alert. */
async function emptySends(page, within, send, expect) {
  const alert = within.getByRole('alert');
  for (const time of ['first', 'second']) {
    await send.click();
    await alert.waitFor();
    await page.waitForTimeout(100);
    expect(`the ${time} empty send takes focus`, await focused(alert));
  }
  const box = await alert.boundingBox();
  const label = await within
    .getByText('Your name', { exact: true })
    .boundingBox();
  const gap = label.y - (box.y + box.height);
  expect('what’s wrong keeps clear of the first field', gap >= 8, gap);
}

const SCENARIOS = {
  phones,

  async buttons({ browser, app, expect }) {
    for (const path of PAGES) {
      const page = await open(browser, app, path, 390);
      // The page viewer's tab has a shape of its own, and it mounts in a root
      // outside the template's.
      const square = await page.locator('.button').evaluateAll(all =>
        all
          .filter(one => !one.closest('[data-page-viewer-root]'))
          .filter(one => !one.closest('.has-addons, .field.is-grouped'))
          .filter(
            one =>
              one.offsetHeight > 0 &&
              parseFloat(getComputedStyle(one).borderTopLeftRadius) <
                one.offsetHeight / 2
          )
          .map(one => one.textContent.trim() || one.ariaLabel)
      );
      expect(`every button on ${path} is a pill`, square.length === 0, square);
      await page.close();
    }
  },

  async events({ browser, app, expect }) {
    const page = await open(browser, app, '/events');
    const items = page.getByRole('main').getByRole('listitem');
    const all = await items.count();
    await page.getByText('Family fun', { exact: true }).first().click();
    await page.waitForURL(/kind=/);
    await page
      .getByRole('heading', { name: 'April' })
      .waitFor({ state: 'detached' });
    const some = await items.count();
    expect('a kind leaves some of the events', some > 0 && some < all, {
      all,
      some,
    });
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Add them all to a calendar' }).click(),
    ]);
    expect(
      'the calendar file is an .ics',
      download.suggestedFilename() === 'pta-events.ics',
      download.suggestedFilename()
    );
    await page.goto(`${app}/events`);
    const helps = page.getByRole('link', { name: /^Volunteer: / });
    await helps.first().waitFor();
    const asking = (
      await helps.evaluateAll(all =>
        all.map(one => one.ariaLabel.replace('Volunteer: ', ''))
      )
    ).sort();
    await page.goto(`${app}/volunteer`);
    const days = page
      .getByRole('region', { name: 'Shifts' })
      .getByRole('heading', { name: /day, [A-Z][a-z]{2} \d+$/ });
    await days.first().waitFor();
    const shifts = await days.allInnerTexts();
    expect(
      'only an event with shifts asks for volunteers',
      asking.length === shifts.length &&
        !asking.includes('The Kite Run') &&
        asking.includes('Family movie night'),
      { asking, shifts }
    );
    await page.goto(`${app}/events?kind=toString`);
    await page.getByRole('heading', { name: 'April' }).waitFor();
    expect(
      'a kind the site lacks shows every event',
      (await items.count()) === all
    );
    await page.close();
  },

  async volunteer({ browser, app, expect }) {
    const page = await open(browser, app, '/volunteer');
    const before = await spots(page);
    await page
      .getByRole('button', { name: /^Sign up:/ })
      .first()
      .click();
    const dialog = page.getByRole('dialog');
    const send = dialog.getByRole('button', { name: 'Sign me up' });
    await emptySends(page, dialog, send, expect);
    await dialog.getByLabel('Your name').fill('Sam Rivera');
    await dialog
      .getByRole('textbox', { name: 'Email' })
      .fill('sam.rivera@example.com');
    await send.click();
    await page.getByText('See you there').waitFor();
    expect(
      'a sign-up takes one of the open spots',
      (await spots(page)) === before - 1,
      {
        before,
        after: await spots(page),
      }
    );
    await page.close();
  },

  async 'on the list'({ browser, app, expect }) {
    for (const width of [1280, 320]) {
      const page = await open(browser, app, '/volunteer', width, holdSends);
      const dialog = page.getByRole('dialog');
      const row = shift =>
        page.getByRole('listitem').filter({
          has: page.getByRole('heading', { name: shift, exact: true }),
        });
      const signs = async (button, name) => {
        await button.click();
        const field = dialog.getByLabel('Your name');
        const email = dialog.getByRole('textbox', { name: 'Email' });
        const start = [await field.inputValue(), await email.inputValue()];
        await field.fill(name);
        await email.fill('sam.rivera@example.com');
        await dialog.getByRole('button', { name: 'Sign me up' }).click();
        return start;
      };
      const isNoted = shift =>
        row(shift)
          .getByText('You’re on the list')
          .evaluate(words => words.closest('.tag') === document.activeElement);
      const done = async () => {
        await release(page);
        await dialog.getByRole('button', { name: 'Done' }).click();
        await dialog.waitFor({ state: 'hidden' });
      };

      const clean = row('Clean up');
      await signs(clean.getByRole('button', { name: /^Sign up:/ }), 'Sam');
      await done();
      expect(
        `a shift signed up for says so, and not to sign up, at ${width}px`,
        (await clean.getByText('You’re on the list').isVisible()) &&
          (await clean.getByRole('button', { name: /^Sign up:/ }).count()) ===
            0,
        await clean.innerText()
      );
      expect(
        `and its note takes the focus the button had at ${width}px`,
        await isNoted('Clean up')
      );
      expect(
        `the page is no wider than a ${width}px window`,
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
      );

      const start = await signs(
        clean.getByRole('button', { name: /^Add someone:/ }),
        'Alex'
      );
      await done();
      expect(
        `somebody else can take a spot, from an empty form, at ${width}px`,
        start.join('') === '' && (await clean.innerText()).includes('2 of 3'),
        { start, row: await clean.innerText() }
      );

      const last = row('Set up the tables');
      await signs(last.getByRole('button', { name: /^Sign up:/ }), 'Sam');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const footer = () =>
        page
          .getByRole('contentinfo')
          .evaluate(foot => Math.round(foot.getBoundingClientRect().top));
      const before = await footer();
      await release(page);
      await last.getByText('You’re on the list').waitFor();
      expect(
        `the last spot leaves nothing to add, at ${width}px`,
        (await last.getByRole('button').count()) === 0
      );
      expect(
        `a sign-up that lands after the dialog closes moves the focus too, at ${width}px`,
        await isNoted('Set up the tables')
      );
      const after = await footer();
      expect(
        `and leaves the page where they scrolled it, at ${width}px`,
        Math.abs(after - before) <= 1,
        { before, after }
      );
      await page.close();
    }
  },

  async 'two shifts'({ browser, app, expect }) {
    const page = await open(browser, app, '/volunteer', 1280, holdSends);
    const buttons = page.getByRole('button', { name: /^Sign up:/ });
    const dialog = page.getByRole('dialog');
    const send = dialog.getByRole('button', { name: 'Sign me up' });
    const before = await spots(page);
    await buttons.first().click();
    await dialog.getByLabel('Your name').fill('Sam Rivera');
    await dialog
      .getByRole('textbox', { name: 'Email' })
      .fill('sam.rivera@example.com');
    await send.click();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await buttons.last().click();
    await dialog.waitFor();
    expect('the first send is still on its way', (await release(page)) === 1);
    expect(
      'a sign-up that lands late takes its spot',
      await spotsAre(page, before - 1)
    );
    expect('and doesn’t thank them for the next shift', await send.isVisible());
    await page.close();
  },

  async 'one shift twice'({ browser, app, expect }) {
    const page = await open(browser, app, '/volunteer', 1280, holdSends);
    const buttons = page.getByRole('button', { name: /^Sign up:/ });
    const dialog = page.getByRole('dialog');
    const name = dialog.getByLabel('Your name');
    const before = await spots(page);
    await buttons.first().click();
    await name.fill('Sam Rivera');
    await dialog
      .getByRole('textbox', { name: 'Email' })
      .fill('sam.rivera@example.com');
    await name.press('Enter');
    for (const next of [buttons.last(), buttons.first()]) {
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await next.click();
      await name.press('Enter');
    }
    const sends = await release(page);
    expect('a shift still on its way isn’t sent again', sends === 2, sends);
    await page.getByText('See you there').waitFor();
    expect(
      'and takes one spot, as the other shift does',
      await spotsAre(page, before - 2),
      { before, after: await spots(page) }
    );
    await page.close();
  },

  async 'edits while it sends'({ browser, app, expect }) {
    for (const [path, button, thanks] of [
      ['/volunteer', 'Sign me up', 'See you there'],
      ['/join', 'Join for $10', 'Welcome to the PTA'],
      ['/fundraisers', 'Give $25', 'Thank you'],
    ]) {
      const page = await open(browser, app, path, 1280, holdSends);
      const form =
        path === '/volunteer'
          ? page.getByRole('dialog')
          : page.getByRole('main');
      if (path === '/volunteer')
        await page
          .getByRole('button', { name: /^Sign up:/ })
          .first()
          .click();
      const name = form.getByLabel('Your name');
      const email = form.getByRole('textbox', { name: /^Email/ });
      await name.fill('Sam Rivera');
      await email.fill('sam.rivera@example.com');
      await form.getByRole('button', { name: button }).click();
      await name.fill('');
      await email.fill('');
      await release(page);
      await form.getByText(thanks).waitFor();
      const words = await form.innerText();
      expect(
        `the thanks on ${path} are for what was sent`,
        /Sam Rivera/.test(words) &&
          (path === '/fundraisers' || /sam\.rivera@example\.com/.test(words)),
        words.slice(0, 400)
      );
      await page.close();
    }
  },

  async join({ browser, app, expect }) {
    const page = await open(browser, app, '/join');
    const main = page.getByRole('main');
    // The card's words are its label, and lie over the radio itself.
    await page.getByText('Booster, $25 a year').click();
    expect(
      'a click on a membership picks it',
      await page.getByRole('radio', { name: /Booster/ }).isChecked()
    );
    const send = page.getByRole('button', { name: 'Join for $25' });
    await emptySends(page, main, send, expect);
    await page.getByLabel('Your name').fill('Sam Rivera');
    await page.getByLabel('A second adult').fill('Alex Rivera');
    await page
      .getByRole('textbox', { name: 'Email' })
      .fill('sam.rivera@example.com');
    await send.click();
    await page.getByRole('heading', { name: 'Welcome to the PTA' }).waitFor();
    expect(
      'the receipt names both members',
      /Sam Rivera and Alex Rivera/.test(await main.innerText())
    );
    await page.close();
  },

  async give({ browser, app, expect }) {
    const page = await open(browser, app, '/fundraisers');
    await page.getByRole('radio', { name: 'Other' }).check();
    const other = page.getByLabel(/Another amount/);
    await other.fill('abc');
    await page.getByRole('button', { name: 'Give', exact: true }).click();
    await page.getByText('Enter $1 to $99,999').waitFor();
    expect('an amount that isn’t money is caught', true);
    await other.fill('9'.repeat(309));
    expect(
      'nor is one too large to be a gift',
      await page.getByRole('button', { name: 'Give', exact: true }).isVisible()
    );
    await other.fill('15.50');
    await page.getByLabel('Your name').fill('Sam Rivera');
    await page
      .getByLabel('Email for the receipt')
      .fill('sam.rivera@example.com');
    await page.getByRole('button', { name: 'Give $15.50' }).click();
    await page
      .getByRole('heading', { name: 'Thank you, Sam Rivera' })
      .waitFor();
    expect(
      'the thanks repeat the amount',
      /\$15\.50/.test(await page.getByRole('main').innerText())
    );
    await page.close();
  },

  async offline({ browser, app, expect }) {
    for (const [path, email, button] of [
      ['/join', 'Email', 'Join for $10'],
      ['/fundraisers', 'Email for the receipt', 'Give $25'],
    ]) {
      const page = await open(browser, app, path, 1280, breakSends);
      await page.getByLabel('Your name').fill('Sam Rivera');
      await page
        .getByRole('textbox', { name: email })
        .fill('sam.rivera@example.com');
      const send = page.getByRole('button', { name: button });
      await send.click();
      await page.getByText('That didn’t go through').waitFor();
      await page.waitForTimeout(100);
      expect(
        `a send that fails on ${path} takes focus to what’s wrong`,
        await focused(page.getByRole('main').getByRole('alert'))
      );
      await page.evaluate(() => {
        window.broken = false;
      });
      await send.click();
      await page
        .getByRole('heading', { name: /^(Welcome to the PTA|Thank you, Sam)/ })
        .waitFor();
      expect(`it can be sent again on ${path}`, true);
      await page.close();
    }
  },

  async minutes({ browser, app, expect }) {
    const page = await open(browser, app, '/meetings');
    const texts = [];
    for (const name of ['General meeting, Nov 10', 'Board planning, Aug 25']) {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page
          .getByRole('button', { name: new RegExp(name) })
          .first()
          .click(),
      ]);
      const chunks = [];
      for await (const chunk of await download.createReadStream())
        chunks.push(chunk);
      texts.push(chunks.join('').split('\n').slice(2).join('\n'));
    }
    expect('each meeting has minutes of its own', texts[0] !== texts[1], texts);
    await page.close();
  },

  async sections({ browser, app, expect }) {
    for (const path of PAGES) {
      const page = await open(browser, app, path);
      const found = await unnamed(page);
      expect(`every section of ${path} has a name`, !found.length, found);
      await page.close();
    }
  },

  // Each browser restores a page's place in its own way, so each is tried.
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
        // Pressed where it is, since a mouse would scroll to it first.
        const press = async (selector, address) => {
          const found = page.locator(selector).first();
          await found.waitFor({ state: 'attached' });
          await found.evaluate(node => node.click());
          await page.waitForURL(url => url.href.endsWith(address));
          // Some browsers go to the section a moment after the address changes.
          await page.waitForTimeout(300);
        };
        await page.goto(new URL('/events', app).href);
        await page.locator('a[href="#main"]').first().waitFor();
        await leaveAt('the page scrolls', 150);
        await press('a[href="#main"]', '#main');
        await leaveAt('and so does its section', 500);
        await page.goBack();
        await isAt('Back returns to where the link was followed', 150);
        await page.goForward();
        await isAt('and Forward to where the section was left', 500);
        // Keeps its place: the filter changes only the list.
        await leaveAt('the page scrolls again', 60);
        await press('main [role="radio"]:text-is("Meeting")', 'kind=Meeting');
        await isAt('a filter leaves the page where it is', 60);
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
  const unknown = scenarios.filter(name => !(name in SCENARIOS));
  if (unknown.length)
    return [
      {
        scenario: 'runner',
        step: `the scenarios asked for exist: ${unknown.join(', ')}`,
        ok: false,
      },
    ];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`elementary-pta: ${name}`);
      const expect = (step, ok, detail) => {
        const said = ok ? undefined : JSON.stringify(detail);
        if (!ok) log?.(`  failed: ${step}${said ? ` (${said})` : ''}`);
        results.push({ scenario: name, step, ok: Boolean(ok), detail: said });
      };
      try {
        await SCENARIOS[name]({ playwright, browser, app, expect });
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
