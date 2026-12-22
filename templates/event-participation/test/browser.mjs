/**
 * The event page's confirm button: pressing it again with the same result is
 * read out again, and on a phone it fits the screen, with room on both sides.
 *
 * docs/scripts/part-browser-test.mjs (`browser-test event-participation`) runs it in
 * Chromium against a build of the project, and hands in Playwright and the
 * build, so this file imports nothing.
 */
/* global document, MutationObserver, NodeFilter, requestAnimationFrame, window */

const PHONES = [320, 390];

/** The least room, in pixels, between the words and either edge of the screen. */
const ROOM = 16;

/** Where the outermost words and buttons in `selector` start and end. */
const reach = (page, selector) =>
  page.evaluate(selector => {
    const rects = [];
    for (const part of document.querySelectorAll(selector)) {
      const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        rects.push(...range.getClientRects());
      }
      const buttons = part.matches('.button')
        ? [part]
        : part.querySelectorAll('.button');
      rects.push(...[...buttons].map(button => button.getBoundingClientRect()));
    }
    const shown = rects.filter(rect => rect.width > 0 && rect.height > 0);
    return {
      parts: shown.length,
      left: Math.min(...shown.map(rect => rect.left)),
      right: window.innerWidth - Math.max(...shown.map(rect => rect.right)),
    };
  }, selector);

/** Presses the confirm button, and counts what that adds to the message region. */
const confirmAndCount = async page => {
  await page.evaluate(() => {
    window.added = 0;
    window.watcher?.disconnect();
    window.watcher = new MutationObserver(changes => {
      for (const change of changes) window.added += change.addedNodes.length;
    });
    window.watcher.observe(document.querySelector('#form-feedback'), {
      childList: true,
    });
  });
  await page.locator('.event-confirm').click();
  await page.evaluate(() => new Promise(requestAnimationFrame));
  return page.evaluate(() => ({
    added: window.added,
    text: document.querySelector('#form-feedback').textContent,
  }));
};

const SCENARIOS = {
  async 'confirming-again-is-read-again'({ browser, app, expect }) {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(`${app}/`);
    await page.locator('.event-confirm').waitFor();
    for (const [name, words] of [
      ['with no talk picked', 'at least one talk'],
      ['with every talk picked', 'Participation confirmed'],
    ]) {
      if (words.startsWith('Participation'))
        await page.locator('#select-all').press('Space');
      const first = await confirmAndCount(page);
      const again = await confirmAndCount(page);
      expect(
        `the message appears, ${name}`,
        first.added > 0 && first.text.includes(words),
        first
      );
      expect(
        `the same message is new the second time, ${name}`,
        again.added > 0 && again.text === first.text,
        again
      );
    }
    await page.close();
  },
  async 'confirm-button-fits'({ browser, app, expect }) {
    for (const width of PHONES) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      await page.goto(`${app}/`);
      await page.locator('.event-confirm').first().waitFor();
      const found = await reach(page, '.event-confirm');
      expect(
        `the button fits the screen, ${width}`,
        found.parts > 0 && found.left >= ROOM && found.right >= ROOM,
        found
      );
      await page.close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const app = url.replace(/\/$/, '');
  const names = scenarios.length ? scenarios : Object.keys(SCENARIOS);
  const unknown = names.filter(name => !SCENARIOS[name]);
  if (unknown.length)
    throw new Error(
      `no scenario ${unknown.join(', ')}; there is ${Object.keys(SCENARIOS).join(', ')}`
    );
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of names) {
      log?.(`event-participation: ${name}`);
      const expect = (step, ok, detail) => {
        if (!ok) log?.(`  failed: ${step} (${JSON.stringify(detail)})`);
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      };
      try {
        await SCENARIOS[name]({ browser, app, expect });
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
