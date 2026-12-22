/**
 * The call to action in a real browser, against a build of its preview (an
 * invented reading club), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:call-to-action`): with `art`, the picture takes the
 * icon's place, and the actions sit under the words, in a row from a tablet
 * up and stacked full width on a phone. In every layout the line under the
 * heading keeps a gap from it, and at every phone width the actions sit
 * inside the band's padding, which is half as wide on a phone as from a
 * tablet up.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PHONES = [320, 360, 375, 390, 414, 768];

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const SLACK = 1;

/** The preview's two pages: the split and centered layouts, and the art. */
const PAGES = { plain: '', art: '?with=art' };

/**
 * Each call to action on the page: the band's inner edges (inside the
 * padding of the element that pads it), its side padding, the gap between
 * its heading and the line under it, and where its actions sit.
 */
const measureBands = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('h2')]
      .filter(heading => heading.closest('.hero, .box'))
      .map(heading => {
        const root = heading.closest('.hero, .box');
        const band = root.querySelector(':scope > .hero-body') ?? root;
        const rect = band.getBoundingClientRect();
        const style = getComputedStyle(band);
        const line = heading.nextElementSibling;
        return {
          heading: heading.textContent.trim(),
          split: !root.classList.contains('has-text-centered'),
          padding: parseFloat(style.paddingLeft),
          inner: {
            left: rect.left + parseFloat(style.paddingLeft),
            right: rect.right - parseFloat(style.paddingRight),
          },
          gap: line
            ? line.getBoundingClientRect().top -
              heading.getBoundingClientRect().bottom
            : null,
          actions: [...band.querySelectorAll('.button, input')].map(el => {
            const r = el.getBoundingClientRect();
            return {
              what: el.textContent.trim() || el.tagName,
              left: r.left,
              right: r.right,
            };
          }),
          pageWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        };
      })
  );

/** A page of the preview at this width, laid out. */
async function openAt(browser, url, query, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${url}${query}`);
  await page.locator('h2').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** The preview's call to action with art beside it, and an icon given too. */
const withArt = url => `${url}?with=art`;

/** Where an element sits on the page, by a selector. */
const box = (page, selector) => page.locator(selector).first().boundingBox();

const SCENARIOS = {
  // The line under the heading keeps a gap from it, in every layout.
  async 'a-gap-under-the-heading'({ browser, url, expect }) {
    for (const [name, query] of Object.entries(PAGES))
      for (const width of [390, 1280]) {
        const page = await openAt(browser, url, query, width);
        const bands = await measureBands(page);
        expect(
          `the ${name} page has a heading with a line under it, ${width}`,
          bands.length > 0 && bands.every(b => b.gap !== null),
          bands
        );
        for (const band of bands)
          expect(
            `${band.heading}: a gap under the heading, ${width}`,
            band.gap >= 8,
            band.gap
          );
        await page.close();
      }
  },

  // At every phone width each action sits inside the band's padding, and
  // the page keeps the window's width.
  async 'actions-fit-the-band'({ browser, url, expect }) {
    for (const [name, query] of Object.entries(PAGES))
      for (const width of PHONES) {
        const page = await openAt(browser, url, query, width);
        const bands = await measureBands(page);
        expect(`the ${name} page has a band, ${width}`, bands.length > 0);
        const [first = { pageWidth: Infinity, clientWidth: 0 }] = bands;
        expect(
          `the ${name} page keeps its width, ${width}`,
          first.pageWidth <= first.clientWidth,
          { page: first.pageWidth, window: first.clientWidth }
        );
        for (const band of bands)
          for (const action of band.actions)
            expect(
              `${band.heading}: ${action.what} sits inside the band, ${width}`,
              action.left >= band.inner.left - SLACK &&
                action.right <= band.inner.right + SLACK,
              { action, inner: band.inner }
            );
        await page.close();
      }
  },

  // The split layouts, with art or an icon, pad 1.5rem a side on a phone
  // and 3rem from a tablet up, as they did at every width before; the
  // centered one keeps 1.5rem at every width.
  async 'the-band-pads-less-on-a-phone'({ browser, url, expect }) {
    for (const [name, query] of Object.entries(PAGES))
      for (const width of [390, 1280]) {
        const page = await openAt(browser, url, query, width);
        const bands = await measureBands(page);
        expect(
          `the ${name} page has a split layout, ${width}`,
          bands.some(b => b.split),
          bands
        );
        for (const band of bands) {
          const want = band.split && width >= 769 ? 48 : 24;
          expect(
            `${band.heading}: ${want}px a side, ${width}`,
            Math.abs(band.padding - want) <= SLACK,
            band.padding
          );
        }
        await page.close();
      }
  },

  // The art shows, and the icon tile the same call to action names doesn't:
  // the art takes its place.
  async 'art-takes-the-icons-place'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(withArt(url));
    await page.getByTestId('art').waitFor();
    expect('the art shows', await page.getByTestId('art').isVisible());
    const icons = await page.evaluate(
      () => document.querySelectorAll('.fa-envelope-open-text').length
    );
    expect('no icon tile beside it', icons === 0, icons);
    await page.close();
  },

  // From a tablet up the actions are a row under the words, starting where
  // the heading does. On a phone they stack, each as wide as the column,
  // under the picture and the words.
  async 'actions-sit-under-the-words'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(withArt(url));
    const heading = await box(page, 'h2');
    const join = await box(page, 'button:has-text("Join the club")');
    const how = await box(page, 'button:has-text("How it works")');
    expect('under the heading', join.y > heading.y + heading.height, {
      heading,
      join,
    });
    expect('starting where it does', Math.abs(join.x - heading.x) < 2, {
      heading,
      join,
    });
    expect('in a row', Math.abs(how.y - join.y) < 2 && how.x > join.x, {
      join,
      how,
    });
    await page.close();

    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await phone.goto(withArt(url));
    const art = await box(phone, '[data-testid="art"]');
    const title = await box(phone, 'h2');
    const first = await box(phone, 'button:has-text("Join the club")');
    const second = await box(phone, 'button:has-text("How it works")');
    expect('the picture above the words', art.y + art.height <= title.y, {
      art,
      title,
    });
    expect('stacked', second.y >= first.y + first.height, { first, second });
    expect(
      'full width',
      Math.abs(first.width - second.width) < 2 &&
        first.width >= title.width - 2,
      { first, second, title }
    );
    await phone.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`call-to-action: ${name}`);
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
