/**
 * The changelog, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:changelog`):
 *
 *   releases  each is an article named by its title, with its date in
 *             words that say the day it was given, west of Greenwich too,
 *             and an address of its own
 *   layout    the version sits beside the changes on a desktop and over
 *             them on a phone, every change's words start at one place, and
 *             a phone doesn't pan
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['releases', 'layout'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const browser = await playwright.chromium.launch();
  const open = async width => {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      timezoneId: 'America/Los_Angeles',
    });
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };

  try {
    if (scenarios.includes('releases')) {
      const record = recorder('releases');
      const page = await open(1280);
      const release = page.getByRole('article', { name: 'The light meter' });
      record(
        "a release is an article with its title's name",
        (await release.count()) === 1
      );
      record(
        'its date is the day it was given',
        (await release.locator('time').innerText()) === 'December 8, 2026',
        await release.locator('time').innerText()
      );
      record(
        'it has an address of its own',
        (await release.getAttribute('id')) === 'release-3-2',
        await release.getAttribute('id')
      );
    }

    if (scenarios.includes('layout')) {
      const record = recorder('layout');
      for (const width of [1280, 390, 320]) {
        const page = await open(width);
        const at = await page.evaluate(() => {
          const box = part => part.getBoundingClientRect();
          const first = document.querySelector('.changelog-release');
          return {
            date: box(first.querySelector('time')),
            title: box(first.querySelector('h2')),
            words: [
              ...document.querySelectorAll('.changelog-change > :last-child'),
            ].map(part => Math.round(box(part).left)),
            tags: [...document.querySelectorAll('.changelog-change')].map(
              change =>
                box(change.lastElementChild).left -
                box(change.firstElementChild).right
            ),
            over:
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          };
        });
        record(
          width > 768
            ? 'the date sits beside the title'
            : `the date sits over the title at ${width}`,
          width > 768
            ? at.date.right <= at.title.left
            : at.date.bottom <= at.title.top,
          `${at.date.bottom} ${at.title.top}`
        );
        record(
          `every change's words start at one place at ${width}`,
          new Set(at.words).size === 1,
          at.words.join()
        );
        record(
          `each tag stands clear of them at ${width}`,
          at.tags.every(gap => gap >= 8),
          at.tags.join()
        );
        record(`the page doesn't pan at ${width}`, at.over <= 0, `${at.over}`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
