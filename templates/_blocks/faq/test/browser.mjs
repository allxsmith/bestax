/**
 * The FAQ block in a real browser, against a build of its preview (an
 * invented bookshop), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:faq`): the box for what the list doesn't answer
 * keeps its words, the address and its copy button inside its padding at
 * every phone width, so the page never scrolls sideways, with its icon
 * tile above the words on a phone and beside them from a tablet up, and in
 * a column narrower than its address from a tablet up too. Its button copies
 * the address.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PHONES = [320, 360, 375, 390, 414, 768];

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const SLACK = 1;

/**
 * The box, its inner edges, its tile, its title, and what sits in it; with
 * `narrow`, after squeezing the column the box sits in to a width narrower
 * than the address.
 */
const measure = (page, narrow = false) =>
  page.evaluate(narrow => {
    const title = [...document.querySelectorAll('strong')].find(
      s => s.textContent.trim() === 'Still curious?'
    );
    const box = title.closest('.box');
    if (narrow) {
      const column = box.closest('.column');
      column.style.flex = 'none';
      column.style.width = '14rem';
    }
    const rect = box.getBoundingClientRect();
    const style = getComputedStyle(box);
    const at = el => {
      const r = el.getBoundingClientRect();
      return {
        what: `${el.tagName.toLowerCase()} ${el.textContent.trim().slice(0, 24)}`,
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
      };
    };
    return {
      inner: {
        left: rect.left + parseFloat(style.paddingLeft),
        right: rect.right - parseFloat(style.paddingRight),
      },
      tile: at(box.querySelector('.box')),
      title: at(title),
      parts: [...box.querySelectorAll('p, strong, button')].map(at),
      pageWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  }, narrow);

/** Each part of the box sits inside its padding. */
function holds(expect, { inner, parts }, where) {
  expect(
    `the box holds a title, a line, an address and a button, ${where}`,
    parts.some(p => p.what.startsWith('button')) && parts.length >= 4,
    parts.map(p => p.what)
  );
  for (const part of parts)
    expect(
      `${part.what} sits inside the box, ${where}`,
      part.left >= inner.left - SLACK && part.right <= inner.right + SLACK,
      { part, inner }
    );
}

/** The preview at this width, laid out. */
async function open(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url);
  await page.getByText('Still curious?').waitFor();
  return page;
}

const SCENARIOS = {
  // The page is no wider than the window: nothing in the box pushes past it.
  async 'the-page-keeps-its-width'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await open(browser, url, width);
      const { pageWidth, clientWidth } = await measure(page);
      expect(
        `the page is no wider than the window at ${width}`,
        pageWidth <= clientWidth,
        { pageWidth, clientWidth }
      );
      await page.close();
    }
  },

  // The title, the line under it, the address and the copy button each sit
  // inside the box's padding, wrapping where they need to.
  async 'the-box-holds-its-words'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await open(browser, url, width);
      holds(expect, await measure(page), width);
      await page.close();
    }
  },

  // On a phone the tile sits above the words, which start at the box's
  // edge; from a tablet up it sits beside them, its top level with the
  // title's.
  async 'the-tile-sits-above-or-beside'({ browser, url, expect }) {
    for (const width of [390, 768, 800, 1280]) {
      const page = await open(browser, url, width);
      const { tile, title, inner } = await measure(page);
      if (width < 769) {
        expect(
          `the tile is above the title, ${width}`,
          tile.bottom <= title.top + SLACK,
          { tile, title }
        );
        expect(
          `the title starts at the box's edge, ${width}`,
          Math.abs(title.left - inner.left) <= SLACK,
          { title, inner }
        );
      } else {
        expect(
          `the tile is beside the title, ${width}`,
          tile.right <= title.left && Math.abs(tile.top - title.top) <= 2,
          { tile, title }
        );
      }
      await page.close();
    }
  },

  // From a tablet up, in a column narrower than the address, the tile
  // stays beside the words, which shrink and wrap, and the address breaks,
  // where the words would otherwise grow to the address and run out of the
  // box.
  async 'a-narrow-column-holds-its-words'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const fit = await measure(page, true);
    expect('the words sit beside the tile', fit.title.left >= fit.tile.right, {
      tile: fit.tile,
      title: fit.title,
    });
    holds(expect, fit, 'in a narrow column');
    await page.close();
  },

  // With no head the questions take the page's width, and one stays open at
  // a time as beside one.
  async 'a-list-with-no-head'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const second = page.getByRole('button', { name: 'Can I give a' });
    const [list, title] = await Promise.all([
      second.boundingBox(),
      page.getByRole('heading', { name: 'About the club' }).boundingBox(),
    ]);
    const aside = await page.getByText('Ask at the desk').boundingBox();
    expect(
      'who to ask comes under them',
      aside !== null && aside.y >= list.y + list.height,
      JSON.stringify(aside)
    );
    expect(
      "the questions are as wide as the page's text",
      Math.abs(list.width - title.width) <= 4,
      { list, title }
    );
    await second.click();
    await page.getByText('we wrap the first book').waitFor();
    expect(
      'opening one closes the other',
      (await page
        .getByRole('button', { name: 'Can I pause' })
        .getAttribute('aria-expanded')) === 'false'
    );
    await page.close();
  },

  // The button beside the address is named for what it copies, and copies
  // the address as shown.
  async 'the-button-copies-the-address'({ browser, url, expect }) {
    const context = await browser.newContext();
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
      origin: new URL(url).origin,
    });
    const page = await context.newPage();
    await page.goto(url);
    await page.getByRole('button', { name: 'Copy the address' }).click();
    // The button writes before it says so.
    await page
      .getByRole('status')
      .filter({ hasText: 'Copied to the clipboard' })
      .waitFor({ state: 'attached' });
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(
      'the clipboard holds the address the box shows',
      copied === 'hello@fernhillbooks.example' &&
        (await page.getByText(copied, { exact: true }).count()) === 1,
      { copied }
    );
    await context.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`faq: ${name}`);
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
