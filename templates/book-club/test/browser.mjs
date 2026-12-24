/**
 * Halfleaf in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test book-club`): each page
 * fits the window, signed in and out, and cuts no table, an RSVP and a vote
 * outlive a reload, and the join form says what's missing.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PAGES = [
  '/',
  '/schedule',
  '/books',
  '/books/the-cartographer-of-small-rains',
  '/books/the-cartographer-of-small-rains?tab=notes',
  '/vote',
  '/join',
  '/members',
];

/** A signed-in page, with the mock API's worker in charge. */
async function signedIn(browser, app, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(`${app}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  const problem = await page.evaluate(async () => {
    const listed = await fetch('/api/demo/accounts');
    const [first] = listed.ok ? (await listed.json()).accounts : [];
    if (!first) return 'the demo lists no account';
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: first.email }),
    });
    return signed.ok ? null : `signing in answered ${signed.status}`;
  });
  if (problem) throw new Error(problem);
  return page;
}

async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor();
}

/** Whether `locator` shows up within a few seconds. */
const shows = locator =>
  locator
    .first()
    .waitFor({ timeout: 5000 })
    .then(
      () => true,
      () => false
    );

/** What sticks out of the window, and by how much a table is cut. */
const fit = page =>
  page.evaluate(() => {
    const root = document.documentElement;
    return {
      over: root.scrollWidth - root.clientWidth,
      wide: [...document.querySelectorAll('main *')]
        .filter(n => n.getBoundingClientRect().right > root.clientWidth + 0.5)
        .slice(0, 4)
        .map(n => n.className?.baseVal ?? n.className ?? n.tagName),
      cut: [...document.querySelectorAll('main table')]
        // A chart's own table is there for screen readers, out of sight.
        .filter(t => !t.closest('.is-sr-only'))
        .map(t => t.scrollWidth - t.parentElement.clientWidth)
        .filter(by => by > 1),
    };
  });

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of [320, 390, 768, 1280]) {
      const page = await signedIn(browser, app, width);
      for (const state of ['signed in', 'signed out']) {
        if (state === 'signed out')
          await page.evaluate(() => fetch('/api/sign-out', { method: 'POST' }));
        for (const path of PAGES) {
          await open(page, app, path);
          const { over, wide } = await fit(page);
          expect(`${path} fits, ${state}, ${width}`, over <= 0, { over, wide });
        }
      }
      await open(page, app, '/schedule');
      await page.getByRole('tab', { name: 'Past meetings' }).click();
      await page.getByRole('table', { name: 'Past meetings' }).waitFor();
      const { over, cut } = await fit(page);
      expect(`the past meetings fit, ${width}`, over <= 0, over);
      if (width <= 390) expect(`and cut no column, ${width}`, !cut.length, cut);
      await page.context().close();
    }
  },

  async member({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/schedule');
    const going = page.getByRole('button', { name: 'I’m going' }).first();
    const before = await going.getAttribute('aria-pressed');
    await going.click();
    await page.reload();
    await going.waitFor();
    expect(
      'an answer to a meeting outlives a reload',
      (await going.getAttribute('aria-pressed')) !== before
    );
    await open(page, app, '/vote');
    await page.getByText('Everything the River Borrowed').first().click();
    await page.getByRole('button', { name: 'Cast my vote' }).click();
    expect(
      'a vote shows the results',
      await shows(page.getByRole('heading', { name: 'Results so far' }))
    );
    await page.reload();
    expect(
      'and outlives a reload',
      await shows(page.getByRole('heading', { name: 'Results so far' }))
    );
    await page.context().close();
  },

  async join({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/join');
    await page.locator('main button[type=submit]').click();
    expect(
      'an empty form asks for a name',
      await shows(page.getByText('Tell us what to call you.'))
    );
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
        await page.goto(
          new URL('/books/the-cartographer-of-small-rains', app).href
        );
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
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`book-club: ${name}`);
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
