/**
 * The marketing kit in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:marketing-kit`):
 * the `aria-*` and `data-*` attributes a page gives each part reach the
 * page. TypeScript doesn't check a hyphenated attribute's name, so a part
 * that drops one says nothing.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

export async function run({ playwright, url, log }) {
  const results = [];
  const record = (step, ok, detail = '') => {
    results.push({ scenario: 'attributes', step, ok, detail });
    log?.(`${ok ? 'PASS' : 'FAIL'} ${step}${detail ? ` :: ${detail}` : ''}`);
  };
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url);
    await page.getByRole('heading', { name: 'A section head' }).waitFor();
    const named = async (step, role, name) => {
      const count = await page.getByRole(role, { name, exact: true }).count();
      record(step, count === 1, `${count} found`);
    };
    await named(
      'a band takes its name from aria-label',
      'region',
      'The muted band'
    );
    await named(
      'a band takes its name from its heading',
      'region',
      'A section head'
    );
    await named(
      'an icon tile takes its name from aria-label',
      'img',
      'A tooth on primary'
    );
    for (const part of ['tag', 'eyebrow', 'left head', 'centered head']) {
      const count = await page.locator(`[data-part="${part}"]`).count();
      record(`the ${part} keeps its data attribute`, count === 1);
    }
  } finally {
    await browser.close();
  }
  return results;
}
