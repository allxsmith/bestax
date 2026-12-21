/**
 * The product card in a real browser, against a build of its preview (an
 * invented plant shop), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:product-card`): the heart saves a product and says
 * so, quick add calls the page, the name's link covers the card without
 * covering its buttons, a sale price reads as one, and the page never
 * scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const WIDTHS = [320, 390, 768, 1280];

/** The preview at this width, in a context of its own. */
async function open(browser, url, width = 1280) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

async function keepsItsWidth({ browser, url, expect }, prepare) {
  for (const width of WIDTHS) {
    const page = await open(browser, url, width);
    await prepare?.(page);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(
      `the page is no wider than the window at ${width}`,
      scrollWidth <= clientWidth,
      { scrollWidth, clientWidth }
    );
    await page.context().close();
  }
}

const card = (page, name) =>
  page.getByRole('article').filter({ hasText: name });

const SCENARIOS = {
  'the-page-keeps-its-width': keepsItsWidth,

  async 'the-heart-saves-and-says-so'({ browser, url, expect }) {
    const page = await open(browser, url);
    const status = page.getByRole('status');
    const heart = card(page, 'Shade Fern').getByRole('button', {
      name: 'Save Shade Fern',
    });
    expect(
      'a product not saved has an unpressed heart',
      (await heart.getAttribute('aria-pressed')) === 'false'
    );
    expect(
      'a saved one starts pressed',
      (await card(page, 'Windowsill Fig')
        .getByRole('button', { name: 'Save Windowsill Fig' })
        .getAttribute('aria-pressed')) === 'true'
    );
    await heart.click();
    expect(
      'pressing it saves',
      (await heart.getAttribute('aria-pressed')) === 'true' &&
        (await status.textContent()).includes('2 saved'),
      await status.textContent()
    );
    await heart.click();
    expect(
      'pressing it again takes it back',
      (await heart.getAttribute('aria-pressed')) === 'false' &&
        (await status.textContent()).includes('1 saved'),
      await status.textContent()
    );
    await page.context().close();
  },

  // Quick add waits out of sight for a pointer, so it's reached here the way
  // a keyboard reaches it, and by hovering.
  async 'quick-add-adds'({ browser, url, expect }) {
    const page = await open(browser, url);
    const quick = card(page, 'Desk Cactus').getByRole('button', {
      name: 'Quick add Desk Cactus',
    });
    await quick.focus();
    await page.keyboard.press('Enter');
    const status = page.getByRole('status');
    expect(
      'the keyboard adds one',
      (await status.textContent()).includes('1 plant in'),
      await status.textContent()
    );
    await card(page, 'Desk Cactus').hover();
    await quick.click();
    expect(
      'a click over the picture adds another, and follows no link',
      (await status.textContent()).includes('2 plants in') &&
        !page.url().includes('#'),
      [await status.textContent(), page.url()]
    );
    await page.context().close();
  },

  async 'the-card-is-one-link'({ browser, url, expect }) {
    const page = await open(browser, url);
    const fern = card(page, 'Shade Fern');
    const links = await fern.getByRole('link').count();
    expect('a card holds one link, its name', links === 1, links);
    await fern.click({ position: { x: 40, y: 200 } });
    expect(
      'a click on the picture follows it',
      page.url().endsWith('#shade-fern'),
      page.url()
    );
    await page.context().close();
  },

  async 'a-sale-reads-as-one'({ browser, url, expect }) {
    const page = await open(browser, url);
    const text = await card(page, 'Windowsill Fig').textContent();
    expect(
      'both prices are named for a screen reader',
      /Now\s*\$72/.test(text) && /Was\s*\$96/.test(text),
      text
    );
    expect('the badge works the saving out', text.includes('Sale -25%'), text);
    const rating = await card(page, 'Windowsill Fig')
      .getByRole('img', { name: /out of 5/ })
      .getAttribute('aria-label');
    expect(
      'the rating is one image with its count',
      rating === 'Rated 4.6 out of 5 by 64 reviews',
      rating
    );
    // The cactus comes in one glaze: no chips, and no empty group of them.
    const cactus = card(page, 'Desk Cactus');
    expect(
      'a product with no colors has no group of chips',
      (await cactus.getByRole('group').count()) === 0 &&
        (await card(page, 'Shade Fern')
          .getByRole('group', { name: '3 colors' })
          .count()) === 1
    );
    const ends = await cactus.evaluate(article => [
      article.querySelector('.product-card-rating').getBoundingClientRect()
        .right,
      article.getBoundingClientRect().right,
    ]);
    expect(
      "and its rating still sits at the row's end",
      Math.abs(ends[0] - ends[1]) < 1,
      ends
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`product-card: ${name}`);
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
