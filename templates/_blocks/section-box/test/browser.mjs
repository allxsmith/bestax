/**
 * The section box, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:section-box`):
 * each box's title is a heading at the level the box gives it, an `h2`
 * under the page's own heading, whatever size it's drawn at.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['headings'];

export async function run({ playwright, url, log = console.log }) {
  const results = [];
  const record = (step, ok, detail = '') => {
    results.push({ scenario: 'headings', step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [headings] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url);
    const levels = await page.evaluate(() =>
      [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(
        heading => `${heading.tagName} ${heading.textContent}`
      )
    );
    record(
      "each box's title is an h2",
      levels.length === 3 && levels.every(level => level.startsWith('H2 ')),
      levels.join(', ')
    );
    await page.close();
  } catch (error) {
    record('a step threw', false, String(error?.message ?? error));
  } finally {
    await browser.close();
  }
  return results;
}
