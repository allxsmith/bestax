/**
 * The dental clinic at a phone's width, in a real browser, against a build
 * of the project a visitor gets, by docs/scripts/part-browser-test.mjs
 * (`browser-test dental-clinic`). Each scenario is one of #2831's items that
 * the template's own code decides, measured from the page:
 *
 * - The services' titles keep their words whole, on every tab.
 * - Every service tab shows, with no strip scrolling out of sight.
 * - The opening hours keep each time whole, and a range on one line from
 *   375 up, on two at most below it.
 * - The dentists' specialties sit on each card's center line, under their
 *   letters, on one line.
 * - The booking form's payment choices and the dentists' names show whole.
 * - The next free visit keeps its time and its AM together.
 *
 * The clock is set to a Wednesday morning, when the day column holds its
 * longest name with Today under it, and to a Sunday, when the practice is
 * shut and the next free visit is the next morning's. Each check asserts
 * what it measures is on the page, so none passes with nothing to compare.
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle, NodeFilter, window */

const PHONES = [320, 360, 375, 390, 768];

const MORNINGS = {
  wednesday: '2026-12-23T10:00:00',
  sunday: '2026-12-20T10:00:00',
};

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/**
 * A page at `width`, laid out, with the page viewer kept out of the way, at
 * the time `at`.
 */
async function open(browser, url, path, width, { at, scheme } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: scheme ?? 'light',
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem('bestax-page-viewer', 'hidden');
    } catch {
      // A page that can't store it still shows.
    }
  });
  const page = await context.newPage();
  if (at) await page.clock.setFixedTime(new Date(at));
  await page.goto(new URL(path, url).href);
  await page.locator('h1').first().waitFor();
  return { page, close: () => context.close() };
}

/**
 * The lines each match of `pattern` takes in the text under `root`, found
 * in the page: `[{ text, lines }]`.
 */
const linesOf = (page, root, pattern) =>
  page.evaluate(
    ([selector, source]) => {
      const lines = (node, start, end) => {
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, end);
        return new Set(
          [...range.getClientRects()]
            .filter(rect => rect.width > 0)
            .map(rect => Math.round(rect.top))
        ).size;
      };
      const found = [];
      for (const el of document.querySelectorAll(selector)) {
        if (!el.getClientRects().length) continue;
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = walk.nextNode(); node; node = walk.nextNode())
          for (const m of node.data.matchAll(new RegExp(source, 'g')))
            found.push({
              text: m[0],
              lines: lines(node, m.index, m.index + m[0].length),
            });
      }
      return found;
    },
    [root, pattern]
  );

/** A select's choices, each with its width in the select's font, and its room. */
const measureSelect = (page, label) =>
  page.evaluate(name => {
    const field = [...document.querySelectorAll('label')]
      .find(l => l.textContent.trim() === name)
      ?.closest('.field');
    const select = field?.querySelector('select');
    if (!select) return null;
    const style = getComputedStyle(select);
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = style.font;
    return {
      room:
        select.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight),
      choices: [...select.options].map(option => ({
        value: option.value,
        text: option.text,
        width: pen.measureText(option.text).width,
      })),
    };
  }, label);

const SCENARIOS = {
  // Every word of every service's title on one line, on each tab: the price
  // drops under a title that can't sit beside it.
  async 'service-titles-keep-their-words'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(browser, url, '/services', width);
      const tabs = page.getByRole('tab');
      const count = await tabs.count();
      expect(`the services have tabs, ${width}`, count > 1, count);
      for (let i = 0; i < count; i += 1) {
        await tabs.nth(i).click();
        const words = await linesOf(page, '[role="tabpanel"] h3', '\\S+');
        expect(
          `tab ${i + 1}'s titles are on the page, ${width}`,
          words.length > 0,
          words
        );
        const broken = words.filter(word => word.lines !== 1);
        expect(
          `tab ${i + 1}'s titles keep their words whole, ${width}`,
          broken.length === 0,
          broken
        );
      }
      await close();
    }
  },

  // Every tab inside the strip, which doesn't scroll, at every width.
  async 'every-service-tab-shows'({ browser, url, expect }) {
    for (const width of [320, 360, 375, 390, 414, 768, 769, 1023, 1280]) {
      const { page, close } = await open(browser, url, '/services', width);
      const strip = await page.evaluate(() => {
        const tabs = document.querySelector('.tabs');
        if (!tabs) return null;
        const box = tabs.getBoundingClientRect();
        return {
          scrolls: tabs.scrollWidth > tabs.clientWidth + 1,
          left: box.left,
          right: box.right,
          tabs: [...tabs.querySelectorAll('[role="tab"]')].map(tab => {
            const r = tab.getBoundingClientRect();
            return {
              text: tab.textContent.trim(),
              left: r.left,
              right: r.right,
            };
          }),
        };
      });
      expect(`the strip has its tabs, ${width}`, strip?.tabs.length > 1, strip);
      expect(`the strip doesn't scroll, ${width}`, !strip?.scrolls, strip);
      for (const tab of strip?.tabs ?? [])
        expect(
          `"${tab.text}" shows inside the strip, ${width}`,
          tab.left >= strip.left - 1 && tab.right <= strip.right + 1,
          { tab, left: strip.left, right: strip.right }
        );
      await close();
    }
  },

  // A range of hours on one line from 375 up and on two at most below it,
  // each time whole.
  async 'hours-keep-their-times'({ browser, url, expect }) {
    for (const [day, at] of Object.entries(MORNINGS))
      for (const width of PHONES) {
        const { page, close } = await open(browser, url, '/', width, { at });
        const card = '.card td';
        const ranges = await linesOf(
          page,
          card,
          '\\d{1,2}:\\d\\d\\s[AP]M to \\d{1,2}:\\d\\d\\s[AP]M'
        );
        const times = await linesOf(page, card, '\\d{1,2}:\\d\\d\\s[AP]M');
        expect(
          `the hours are on the page, ${day} ${width}`,
          ranges.length >= 5,
          ranges
        );
        const most = width >= 375 ? 1 : 2;
        for (const range of ranges)
          expect(
            `"${range.text}" takes ${most === 1 ? 'one line' : 'two lines at most'}, ${day} ${width}`,
            range.lines <= most,
            range
          );
        expect(
          `each time stays whole, ${day} ${width}`,
          times.length > 0 && times.every(time => time.lines === 1),
          times.filter(time => time.lines !== 1)
        );
        await close();
      }
  },

  // Each dentist's letters on a line of their own, and the specialty under
  // them on one line, on the card's center line.
  async 'specialties-line-up'({ browser, url, expect }) {
    for (const width of [...PHONES, 1280]) {
      const { page, close } = await open(browser, url, '/', width);
      const cards = await page.evaluate(() =>
        [...document.querySelectorAll('.card')]
          .filter(card => card.querySelector('.avatar, figure'))
          .map(card => {
            const tag = card.querySelector('.tag');
            const focus = tag?.nextElementSibling;
            if (!focus) return null;
            const box = el => el.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(focus);
            return {
              name: card.querySelector('h3').textContent,
              cardMiddle: (box(card).left + box(card).right) / 2,
              focusMiddle: (box(focus).left + box(focus).right) / 2,
              tagBottom: box(tag).bottom,
              focusTop: box(focus).top,
              focusLines: new Set(
                [...range.getClientRects()].map(r => Math.round(r.top))
              ).size,
            };
          })
          .filter(Boolean)
      );
      expect(`the team is on the page, ${width}`, cards.length >= 3, cards);
      for (const card of cards) {
        expect(
          `${card.name}'s specialty sits under the letters, ${width}`,
          card.focusTop >= card.tagBottom - 1,
          card
        );
        expect(
          `${card.name}'s specialty is on the card's center line, ${width}`,
          level(card.focusMiddle, card.cardMiddle),
          card
        );
        expect(
          `${card.name}'s specialty takes one line, ${width}`,
          card.focusLines === 1,
          card
        );
      }
      await close();
    }
  },

  // The payment choices and the dentists' names show whole in their
  // selects. The dentist select's first choice is the booking form block's
  // own words, which the block decides.
  async 'booking-choices-show-whole'({ browser, url, expect }) {
    for (const width of [...PHONES, 1024]) {
      const { page, close } = await open(browser, url, '/book', width);
      const pay = await measureSelect(page, 'How will you pay?');
      const who = await measureSelect(page, 'Who would you like to see?');
      expect(
        `the form has both selects, ${width}`,
        pay?.choices.length && who?.choices.length,
        { pay, who }
      );
      const ours = [
        ...(pay?.choices ?? []).map(choice => ({ ...choice, room: pay.room })),
        ...(who?.choices ?? [])
          .filter(choice => choice.value !== '')
          .map(choice => ({ ...choice, room: who.room })),
      ];
      for (const choice of ours)
        expect(
          `"${choice.text}" shows whole, ${width}`,
          choice.width <= choice.room,
          choice
        );
      await close();
    }
  },

  // The next free visit's time keeps its AM, in both schemes.
  async 'next-visit-keeps-its-time'({ browser, url, expect }) {
    for (const scheme of ['light', 'dark'])
      for (const width of PHONES) {
        const { page, close } = await open(browser, url, '/', width, {
          at: MORNINGS.sunday,
          scheme,
        });
        const time = await page.evaluate(() => {
          const box = [...document.querySelectorAll('.box')].find(b =>
            /Next free visit/.test(b.textContent)
          );
          const strong = box?.querySelector('strong');
          const node = strong?.firstChild;
          if (!node) return null;
          const text = strong.textContent;
          const m = /\d{1,2}:\d\d\s[AP]M/.exec(text);
          if (!m) return { text };
          // React writes the day, the comma and the time as separate text
          // nodes, so find the one that holds the time.
          const walk = document.createTreeWalker(strong, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const at = n.data.search(/\d{1,2}:\d\d\s[AP]M/);
            if (at < 0) continue;
            const range = document.createRange();
            range.setStart(n, at);
            range.setEnd(n, at + m[0].length);
            return {
              text,
              lines: new Set(
                [...range.getClientRects()].map(r => Math.round(r.top))
              ).size,
            };
          }
          return { text };
        });
        expect(
          `the next free visit keeps its time whole, ${scheme} ${width}`,
          time?.lines === 1,
          time
        );
        await close();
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
        await page.goto(new URL('/services', url).href);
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
      log?.(`dental-clinic: ${name}`);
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
