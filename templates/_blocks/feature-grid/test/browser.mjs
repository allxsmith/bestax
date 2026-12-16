/**
 * The feature grid in a real browser, against a build of its preview (an
 * invented bookshop's services), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:feature-grid`): a card's `aside` sits at its top
 * right, on the icon's row, with the heading under both.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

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
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`feature-grid: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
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
