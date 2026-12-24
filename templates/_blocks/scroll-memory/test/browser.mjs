/**
 * The scroll memory, in Chromium, Firefox and WebKit against a build of its
 * preview, by docs/scripts/part-browser-test.mjs (`browser-test
 * block:scroll-memory`). Each link is followed with the mouse and with the
 * keyboard, and each step reads where the window ends up:
 *
 * - `first-page`: the page a tab opened at keeps its own place, whatever
 *   plain links to sections were followed after it.
 * - `same-link`: a link to a section goes there each time it's followed,
 *   from another place on the page, twice in a row, and after coming back.
 * - `back-and-forward`: Back and Forward return to where each page and each
 *   section was left, a reload included.
 * - `opened-again`: an address opened afresh goes to its section, whatever
 *   place the tab kept for it.
 * - `panel`: a panel that scrolls on its own still does, a link into it shows
 *   its line, and a plain link moves the focus.
 * - `own-scroll`: a page that scrolls in an element of its own opens at its
 *   top, and Back, Forward and a reload return to its place.
 * - `late-content`: a page reloaded before its content is there keeps the place
 *   it can't reach yet, until it's scrolled.
 * - `chat`: a thread opens at its end, and Back returns to where it was read.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global window, document, requestAnimationFrame */

const BROWSERS = ['chromium', 'firefox', 'webkit'];
const WAYS = ['click', 'keyboard'];

export const SCENARIOS = [
  'first-page',
  'same-link',
  'back-and-forward',
  'opened-again',
  'panel',
  'own-scroll',
  'late-content',
  'chat',
];

/** A page opened as in a new tab, with what the scenarios do on it. */
async function open(context, address, way) {
  const page = await context.newPage();
  await page.goto(address);
  await page.getByRole('heading', { level: 1 }).waitFor();
  /** Where the window is, once it has kept still for a few frames. */
  const place = () =>
    page.evaluate(async () => {
      const frame = () => new Promise(done => requestAnimationFrame(done));
      let last = window.scrollY;
      for (let still = 0; still < 8;) {
        await frame();
        still = window.scrollY === last ? still + 1 : 0;
        last = window.scrollY;
      }
      return Math.round(last);
    });
  return {
    page,
    place,
    scrollTo: async y => {
      await page.evaluate(top => window.scrollTo(0, top), y);
      return place();
    },
    /** Follows a link without scrolling to it first, as a visitor who sees it. */
    follow: async (name, last = false) => {
      const links = page.getByRole('link', { name, exact: true });
      const link = last ? links.last() : links.first();
      if (way === 'keyboard') {
        await link.evaluate(node => node.focus({ preventScroll: true }));
        await page.keyboard.press('Enter');
      } else {
        await link.evaluate(node => node.click());
      }
      return place();
    },
    back: async () => {
      await page.goBack();
      return place();
    },
    forward: async () => {
      await page.goForward();
      return place();
    },
    /** Scrolls an element of the page, or with no place, says where it is. */
    inside: async (id, y) => {
      await place();
      if (y !== undefined) {
        await page.evaluate(
          ([name, top]) => document.getElementById(name).scrollTo(0, top),
          [id, y]
        );
        await place();
      }
      return page.evaluate(
        name => Math.round(document.getElementById(name).scrollTop),
        id
      );
    },
    /** Where the window is with this element at its top. */
    topOf: id =>
      page.evaluate(
        name =>
          Math.round(
            document.getElementById(name).getBoundingClientRect().top +
              window.scrollY
          ),
        id
      ),
  };
}

const near = (a, b) => Math.abs(a - b) <= 2;

const scenarios = {
  async 'first-page'({ visit, check }) {
    const { scrollTo, follow, back, forward, topOf, page } = await visit('/');
    await scrollTo(300);
    const water = await follow('Water and wait');
    check('a plain link goes to its section', water, await topOf('water'));
    await scrollTo(2000);
    check('Back returns to the page the tab opened at', await back(), 300);
    check('and Forward to where the section was left', await forward(), 2000);
    await follow('Guide');
    await follow('Sow the seeds');
    await scrollTo(1700);
    await back();
    check('Back twice returns to the section', await back(), 2000);
    check('and three times to the first page', await back(), 300);
    await page.close();
  },

  async 'same-link'({ visit, check }) {
    const { scrollTo, follow, back, topOf, page } = await visit('/');
    const water = await topOf('water');
    await follow('Water and wait');
    await scrollTo(200);
    const again = await follow('Water and wait');
    check('the same link again, from elsewhere, goes there', again, water);
    const third = await follow('Water and wait');
    check('and again from the section itself', third, water);
    await scrollTo(500);
    await follow('Guide');
    check('Back returns to where it was left', await back(), 500);
    await scrollTo(400);
    const after = await follow('Water and wait');
    check('and the link still goes there after that', after, water);
    await back();
    const fresh = await follow('Water and wait');
    check('and from the entry before it', fresh, water);
    await follow('Watering');
    await scrollTo(100);
    const routed = await follow('Watering');
    check(
      "a router's link to a section goes there twice",
      routed,
      await topOf('water')
    );
    await page.close();
  },

  async 'back-and-forward'({ visit, check }) {
    const { scrollTo, follow, back, forward, place, page } =
      await visit('/guide');
    await follow('Sow the seeds');
    await scrollTo(1100);
    await follow('Pick the first leaves');
    await scrollTo(2600);
    check('Back between two sections returns to the first', await back(), 1100);
    check('and Forward to the second', await forward(), 2600);
    await follow('Home', true);
    check('a new page opens at its top', await place(), 0);
    await scrollTo(700);
    check('Back returns to the section left', await back(), 2600);
    check('Forward returns to the page', await forward(), 700);
    await back();
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    check('a reload stays at the place', await place(), 2600);
    check('and Back still returns to the first section', await back(), 1100);
    await page.close();
  },

  async 'opened-again'({ visit, check }) {
    const { scrollTo, place, topOf, page } = await visit('/guide#water');
    const water = await topOf('water');
    check('a page opened at a section goes to it', await place(), water);
    await scrollTo(500);
    const address = page.url();
    await page.goto(address.replace(/guide#water$/, 'settings'));
    await page.getByRole('heading', { name: 'Settings' }).waitFor();
    await page.goto(address);
    await page.getByRole('heading', { name: 'Growing salad' }).waitFor();
    check('and so does the same address opened again', await place(), water);
    await page.close();
  },

  async panel({ visit, check, expect }) {
    const { scrollTo, follow, back, topOf, page } = await visit('/settings');
    const lines = () =>
      page.evaluate(() => Math.round(document.getElementById('log').scrollTop));
    await scrollTo(600);
    await page.evaluate(() => document.getElementById('log').scrollTo(0, 120));
    check('a panel scrolls on its own', await lines(), 120);
    await follow('Go to line 30');
    const shown = await page.evaluate(() => {
      const panel = document.getElementById('log').getBoundingClientRect();
      const line = document.getElementById('line-30').getBoundingClientRect();
      return line.top >= panel.top - 1 && line.bottom <= panel.bottom + 1;
    });
    expect('a link into the panel shows its line', shown);
    check('and Back returns the page to its place', await back(), 600);
    const main = await follow('Skip to the page');
    check('a plain link goes to its section', main, await topOf('main'));
    const focused = await page.evaluate(() => document.activeElement?.id);
    expect('and moves the focus there', focused === 'main', focused);
    await scrollTo(700);
    check('#top goes to the top', await follow('Back to the top'), 0);
    await scrollTo(800);
    check('and does again', await follow('Back to the top'), 0);
    await page.close();
  },

  async 'own-scroll'({ visit, check }) {
    const { inside, follow, back, forward, page } = await visit('/notes/soil');
    const notes = y => inside('notes', y);
    check('it opens at its top', await notes(), 0);
    await notes(200);
    await follow('Seed notes');
    check('another page in the same element does too', await notes(), 0);
    await notes(500);
    await back();
    check('Back returns to its place', await notes(), 200);
    await forward();
    check('and Forward to the other one', await notes(), 500);
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    check('a reload stays at the place', await notes(), 500);
    await back();
    check('and Back still returns to the first', await notes(), 200);
    await follow('Go to spring');
    const spring = await page.evaluate(() => {
      const box = document.getElementById('notes');
      return Math.round(
        document.getElementById('spring').getBoundingClientRect().top -
          box.getBoundingClientRect().top -
          box.clientTop +
          box.scrollTop
      );
    });
    check('a plain link goes to its section', await notes(), spring);
    await back();
    check('and Back returns to where it was followed', await notes(), 200);
    await follow('Guide');
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    await back();
    check('and does after a reload elsewhere', await notes(), 200);
    await follow('Seed notes');
    await follow('Spring jobs');
    check("and a link to another page's section", await notes(), spring);
    await follow('Guide');
    await follow('Soil notes');
    check('a link to a page left before opens its top', await notes(), 0);
    await page.close();
  },

  async 'late-content'({ visit, check, expect }) {
    const { inside, follow, back, page } = await visit('/feed');
    const feed = y => inside('feed', y);
    const earlier = page.locator('#earlier');
    await earlier.waitFor();
    check('a page scrolls once its content is there', await feed(500), 500);
    await page.reload();
    const short = await feed();
    expect('a reload goes as far as it can', short > 0 && short < 500, short);
    await earlier.waitFor();
    await follow('Guide');
    await back();
    check('Back still returns to the place it had', await feed(), 500);
    await page.reload();
    await earlier.waitFor();
    await feed(300);
    await follow('Guide');
    await back();
    check('or to where it was scrolled since', await feed(), 300);
    await page.close();
  },

  async chat({ visit, check }) {
    const { inside, follow, back, page } = await visit('/chat');
    const thread = y => inside('thread', y);
    const end = await page.evaluate(() => {
      const node = document.getElementById('thread');
      return Math.round(node.scrollHeight - node.clientHeight);
    });
    check('a thread opens at its end', await thread(), end);
    await thread(250);
    await follow('Guide');
    await back();
    check('Back returns to where it was read', await thread(), 250);
    await follow('Guide');
    await follow('Chat');
    check('and a link opens it at its end', await thread(), end);
    await page.close();

    const prefixed = await visit('/chat?prefix');
    await prefixed.inside('thread', 250);
    await prefixed.follow('Guide');
    await prefixed.back();
    check(
      'and Back does under a class prefix',
      await prefixed.inside('thread'),
      250
    );
    await prefixed.page.close();
  },
};

export async function run({
  playwright,
  url,
  scenarios: asked = [],
  log = console.log,
}) {
  const names = asked.length > 0 ? asked : SCENARIOS;
  const unknown = names.filter(name => !(name in scenarios));
  if (unknown.length > 0) {
    throw new Error(
      `no scenario ${unknown.join(', ')}; there are ${SCENARIOS.join(', ')}`
    );
  }
  const app = url.replace(/\/$/, '');
  const results = [];
  for (const type of BROWSERS) {
    const browser = await playwright[type].launch();
    try {
      for (const scenario of names) {
        for (const way of WAYS) {
          const record = (step, ok, detail = '') => {
            results.push({ scenario, step, ok, detail });
            log(
              `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${type}, ${way}: ${step}${detail ? ` :: ${detail}` : ''}`
            );
          };
          const context = await browser.newContext({
            viewport: { width: 1000, height: 700 },
          });
          try {
            await scenarios[scenario]({
              visit: path => open(context, `${app}${path}`, way),
              check: (step, at, wanted) =>
                record(step, near(at, wanted), `${at}, for ${wanted}`),
              expect: (step, ok, detail) => record(step, ok, detail),
            });
          } catch (error) {
            record('a step threw', false, String(error?.message ?? error));
          } finally {
            await context.close();
          }
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
