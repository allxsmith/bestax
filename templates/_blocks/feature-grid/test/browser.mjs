/**
 * The feature grid in a real browser, against a build of its preview (an
 * invented bookshop's services), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:feature-grid`): a card's `aside` sits at its top
 * right, on the icon's row, with the heading under both, and on a phone a
 * footer too wide for its row wraps rather than breaking a price.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

/**
 * Each card's footer: every bit of its text that takes more than one line,
 * and how far anything in it reaches past the card's right edge.
 */
const measureFooters = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('.card')]
      .map(card => [...card.querySelectorAll(':scope > .card-content')])
      .filter(contents => contents.length > 1)
      .map(contents => {
        const foot = contents[contents.length - 1];
        const edge = foot.closest('.card').getBoundingClientRect().right;
        // Each element that holds only text, measured whole, so a break
        // between two pieces of its text ("From " and "$1,200") counts too.
        const broken = [];
        for (const el of foot.querySelectorAll('*')) {
          if (el.children.length || !el.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          const tops = new Set(
            [...range.getClientRects()].map(rect => Math.round(rect.top))
          );
          if (tops.size > 1) broken.push(el.textContent.trim());
        }
        const past = Math.max(
          0,
          ...[...foot.querySelectorAll('*')].map(
            el => el.getBoundingClientRect().right - edge
          )
        );
        return { text: foot.textContent.trim(), broken, past };
      })
  );

const SCENARIOS = {
  async 'aside-beside-the-icon'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(`${url}?with=aside`);
    const card = page.locator('.card').first();
    const tag = await page.getByTestId('aside').boundingBox();
    const icon = await card.locator('.icon').first().boundingBox();
    const heading = await card.locator('h3').boundingBox();
    const content = await card.locator('.card-content').first().boundingBox();
    expect(
      "on the icon's row",
      tag.y >= icon.y - 1 && tag.y < icon.y + icon.height,
      { tag, icon }
    );
    expect(
      'at the right',
      Math.abs(tag.x + tag.width - (content.x + content.width)) < 30,
      { tag, content }
    );
    expect('the heading under both', heading.y >= icon.y + icon.height, {
      heading,
      icon,
    });
    expect('only where given', (await page.getByTestId('aside').count()) === 1);
    await page.close();
  },

  // A footer too wide for its row wraps what doesn't fit to a line under the
  // rest, so a price or a label keeps its words on one line, nothing passes
  // the card's edge, and the page is no wider than the window: on a phone,
  // and where the grid's cards are narrowest, at two columns from 769 and
  // three from 1024.
  async 'footers-wrap-rather-than-break'({ browser, url, expect }) {
    for (const width of [320, 360, 390, 769, 1024]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
      });
      try {
        await page.goto(`${url}?with=footers`);
        await page.locator('.card').first().waitFor();
        const footers = await measureFooters(page);
        expect(
          `the preview's wide footers are there, ${width}`,
          footers.some(foot => foot.text.includes('Gluten-free')) &&
            footers.some(foot => foot.text.includes('Yearly membership')),
          footers.map(foot => foot.text)
        );
        for (const foot of footers) {
          expect(
            `"${foot.text}" keeps each line whole, ${width}`,
            foot.broken.length === 0,
            foot.broken
          );
          expect(
            `"${foot.text}" stays in its card, ${width}`,
            foot.past <= 0.5,
            foot.past
          );
        }
        const pageWidth = await page.evaluate(
          () => document.documentElement.scrollWidth
        );
        expect(
          `the page is as wide as the window, ${width}`,
          pageWidth <= width,
          pageWidth
        );
      } finally {
        await page.close();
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
      log?.(`feature-grid: ${name}`);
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
