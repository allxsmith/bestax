/**
 * The elementary school's pages in Chromium against a build of the project:
 * every page at a phone's width, the news by category and by search, the
 * calendar on a phone, the enrollment and contact forms from empty to sent,
 * the lunch weeks and the staff directory, by
 * docs/scripts/part-browser-test.mjs (`browser-test elementary-school`).
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PAGES = [
  '/',
  '/news',
  '/news/winter-concert',
  '/calendar',
  '/lunch',
  '/care',
  '/families',
  '/staff',
  '/enroll',
  '/contact',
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

const SCENARIOS = {
  phones,

  async news({ browser, app, expect }) {
    const page = await open(browser, app, '/news');
    const titles = () =>
      page.getByRole('main').getByRole('heading', { level: 2 });
    const all = await titles().count();
    await page.getByRole('tab', { name: 'Classrooms' }).click();
    await page.waitForURL(/category=Classrooms/);
    await page.waitForFunction(
      count => document.querySelectorAll('main h2').length < count,
      all
    );
    const some = await titles().count();
    expect('a category leaves some of the news', some > 0 && some < all, {
      all,
      some,
    });
    await page.getByRole('searchbox').fill('dragon');
    expect(
      'a search that finds nothing is said to a screen reader',
      await page
        .getByRole('status')
        .filter({ hasText: 'No stories match' })
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(
          () => true,
          () => false
        )
    );
    await page.goto(`${app}/news?q=dragon`);
    await page.getByRole('button', { name: 'Show all news' }).click();
    await page.waitForFunction(
      count => document.querySelectorAll('main h2').length === count,
      all
    );
    expect('clearing a search that finds nothing brings it all back', true);
    expect(
      'and puts focus in the search box',
      await focused(page.getByRole('searchbox'))
    );
    await page.goto(`${app}/news/no-such-story`);
    expect(
      'a story that isn’t there is the not-found page',
      await page.getByRole('heading', { level: 1 }).first().isVisible()
    );
    await page.close();
  },

  async menu({ browser, app, expect }) {
    const page = await open(browser, app, '/news/winter-concert');
    const link = page
      .getByRole('navigation')
      .getByRole('link', { name: 'News', exact: true })
      .first();
    expect(
      'a story marks News in the menu, as the section it’s in',
      (await link.getAttribute('aria-current')) === 'true',
      await link.getAttribute('aria-current')
    );
    await page.close();
  },

  async calendar({ browser, app, expect }) {
    for (const [width, shown] of [
      [390, false],
      [1280, true],
    ]) {
      const page = await open(browser, app, '/calendar', width);
      expect(
        `"Next up" is ${shown ? 'shown' : 'hidden'} at ${width}`,
        (await page
          .getByRole('heading', { name: 'Next up', exact: true })
          .isVisible()) === shown
      );
      await page.close();
    }
  },

  async bells({ browser, app, expect }) {
    const page = await open(browser, app, '/families', 390);
    const split = await page.evaluate(() => {
      const walk = document.createTreeWalker(document.querySelector('main'), 4);
      const found = [];
      while (walk.nextNode()) {
        const text = walk.currentNode;
        if (
          !/^\d{1,2}:\d\d( [AP]M)?( to \d{1,2}:\d\d)?( [AP]M)?$/.test(
            text.data.trim()
          )
        )
          continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        const tops = new Set(
          [...range.getClientRects()].map(({ top }) => Math.round(top))
        );
        found.push(tops.size);
      }
      return found;
    });
    expect(
      'each bell’s time is on one line on a phone',
      split.length > 0 && split.every(lines => lines <= 1),
      split
    );
    await page.close();
  },

  async enroll({ browser, app, expect }) {
    const page = await open(browser, app, '/enroll');
    const send = page.getByRole('button', { name: 'Send to the office' });
    const alert = page.getByRole('main').getByRole('alert');
    for (const time of ['first', 'second']) {
      await send.click();
      await alert.waitFor();
      await page.waitForTimeout(100);
      expect(`the ${time} empty send takes focus`, await focused(alert));
    }
    expect(
      'it counts what needs a look',
      /4 things need a look/.test(await alert.innerText()),
      await alert.innerText()
    );
    await page.getByLabel('Your name').fill('Sam Rivera');
    await page.getByRole('textbox', { name: 'Email' }).fill('sam@');
    await page.getByLabel(/first name/).fill('Alex');
    await page.getByLabel(/start in/).selectOption('Kindergarten');
    await send.click();
    await page.getByText('That email needs a name').waitFor();
    expect('a half-written email is caught', true);
    const email = page.getByRole('textbox', { name: 'Email' });
    await email.fill('sam@okafor@example.com');
    await send.click();
    expect(
      'so is an email with two @ signs',
      (await email.getAttribute('aria-invalid')) === 'true'
    );
    await page
      .getByRole('textbox', { name: 'Email' })
      .fill('sam.rivera@example.com');
    await send.click();
    await page.getByRole('heading', { name: 'We’ve got it' }).waitFor();
    expect(
      'a good send shows its request number',
      /TB-27-0142/.test(await page.getByRole('main').innerText())
    );
    await page.close();
  },

  async contact({ browser, app, expect }) {
    const page = await open(browser, app, '/contact?topic=care');
    expect(
      'the link’s topic is picked',
      (await page.getByLabel(/What.s it about/).inputValue()) === 'care'
    );
    await page.getByLabel('Your name').fill('Sam Rivera');
    await page
      .getByRole('textbox', { name: 'Email' })
      .fill('sam.rivera@example.com');
    await page.getByRole('textbox', { name: 'Message' }).fill('Hello');
    await page.getByRole('button', { name: 'Send message' }).click();
    await page.getByText('Message sent').waitFor();
    expect(
      'the thanks name where the answer goes',
      /sam\.rivera@example\.com/.test(await page.getByRole('main').innerText())
    );
    await page.close();
  },

  async lunch({ browser, app, expect }) {
    const page = await open(browser, app, '/lunch');
    const week = page.getByRole('heading', { name: /^Week of/ });
    const before = await week.innerText();
    const move = page
      .getByRole('button', { name: /^The week (before|after)$/ })
      .and(page.locator('[aria-disabled="false"]'))
      .first();
    const name = await move.getAttribute('aria-label');
    await move.press('Enter');
    const after = await week.innerText();
    expect('the arrows move the week', before !== after, { before, after });
    await page.keyboard.press('Enter');
    expect(
      'an arrow at the last week keeps its focus and stays there',
      (await week.innerText()) === after &&
        (await page.evaluate(() =>
          document.activeElement.getAttribute('aria-label')
        )) === name
    );
    const main = page.getByRole('main');
    const lunch = await main.innerText();
    await page.getByText('Breakfast', { exact: true }).click();
    expect('breakfast is its own menu', (await main.innerText()) !== lunch);
    await page.close();
  },

  async staff({ browser, app, expect }) {
    const page = await open(browser, app, '/staff');
    const names = page.getByRole('main').getByRole('heading', { level: 2 });
    const all = await names.count();
    await page.getByRole('searchbox').fill('grade');
    await page.waitForFunction(
      count => document.querySelectorAll('main h2').length < count,
      all
    );
    const some = await names.count();
    expect('a search leaves some of the staff', some > 0 && some < all, {
      all,
      some,
    });
    await page.getByRole('searchbox').fill('zzz');
    await page.getByRole('button', { name: 'Show everyone' }).click();
    await page.waitForFunction(
      count => document.querySelectorAll('main h2').length === count,
      all
    );
    expect('an empty result can show everyone again', true);
    expect(
      'and puts focus in the search box',
      await focused(page.getByRole('searchbox'))
    );
    await page.close();
  },

  async 'enroll offline'({ browser, app, expect }) {
    const page = await open(browser, app, '/enroll', 1280, breakSends);
    await page.getByLabel('Your name').fill('Sam Rivera');
    await page
      .getByRole('textbox', { name: 'Email' })
      .fill('sam.rivera@example.com');
    await page.getByLabel(/first name/).fill('Alex');
    await page.getByLabel(/start in/).selectOption('Kindergarten');
    const send = page.getByRole('button', { name: 'Send to the office' });
    await send.click();
    await page.getByText('That didn’t go through').waitFor();
    await page.waitForTimeout(100);
    expect(
      'a send that fails takes focus to what’s wrong',
      await focused(page.getByRole('main').getByRole('alert'))
    );
    await page.evaluate(() => {
      window.broken = false;
    });
    await send.click();
    await page.getByRole('heading', { name: 'We’ve got it' }).waitFor();
    expect('it can be sent again', true);
    await page.close();
  },

  async 'search caret'({ browser, app, expect }) {
    const page = await open(browser, app, '/news');
    const search = page.getByRole('searchbox', { name: 'Search news' });
    await search.pressSequentially('concert');
    await search.evaluate(node => node.setSelectionRange(3, 3));
    await page.keyboard.type('xyz');
    expect(
      'typing in the middle of a search stays there',
      (await search.inputValue()) === 'conxyzcert',
      await search.inputValue()
    );
    await page.waitForURL(/q=conxyzcert/);
    await page.getByRole('button', { name: 'Show all news' }).click();
    await page.waitForFunction(
      () => document.querySelector('main input').value === ''
    );
    expect('clearing it empties the field', true);
    await page.close();
  },

  async 'section links'({ browser, app, expect }) {
    const page = await open(browser, app, '/families#forms');
    await page.waitForTimeout(300);
    const at = () => page.evaluate(() => Math.round(window.scrollY));
    expect('a link to a section opens at it', (await at()) > 100, await at());
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight)
    );
    await page.waitForTimeout(200);
    const left = await at();
    await page
      .getByRole('navigation')
      .first()
      .getByRole('link', { name: 'News', exact: true })
      .first()
      // Not click(), which would scroll the page up to the link first.
      .evaluate(link => link.click());
    await page.getByRole('heading', { level: 1, name: 'News' }).waitFor();
    await page.goBack();
    await page.waitForTimeout(400);
    expect(
      'going back returns to where the reader was',
      Math.abs((await at()) - left) < 20,
      { left, now: await at() }
    );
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
        await page.goto(new URL('/news/winter-concert', app).href);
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
      log?.(`elementary-school: ${name}`);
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
