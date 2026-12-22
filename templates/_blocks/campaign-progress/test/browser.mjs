/**
 * The campaign's progress in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:campaign-progress`):
 * its bars and what they say, its headings, a drive just short of its goal and one past
 * it, and a phone.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['bars', 'headings', 'phone'];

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
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    recorder('runner')(
      `the scenarios asked for exist: ${unknown.join(', ')}`,
      false
    );
    return results;
  }
  const browser = await playwright.chromium.launch();
  const steps = {
    async bars(page, record) {
      for (const [name, words, position] of [
        [
          'A roof for the reading room',
          '$6,960 pledged of $24,000, 29%',
          6960 / 24000,
        ],
        [
          'A book van for the four villages up the valley',
          '$31,980 raised of $32,000, 99%',
          31980 / 32000,
        ],
        ['Apple trees', '46 planted of 40, 115%', 1],
      ]) {
        const bar = page.getByRole('progressbar', { name, exact: true });
        const says = await bar.getAttribute('aria-valuetext');
        record(`${name} says where it is`, says === words, says);
        const at = await bar.evaluate(node => node.position);
        record(
          `and its bar stands there`,
          Math.abs(at - position) < 0.001,
          String(at)
        );
      }
    },
    async headings(page, record) {
      for (const name of [
        'A roof for the reading room',
        'A book van for the four villages up the valley',
        'Apple trees',
      ])
        record(
          `${name} is a heading`,
          (await page.getByRole('heading', { name, exact: true }).count()) === 1
        );
    },
    async phone(page, record) {
      const wide = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('nothing pans sideways', wide <= 0, `${wide}px`);
      const title = await page
        .getByRole('heading', { name: 'A roof for the reading room' })
        .boundingBox();
      const bar = await page.getByRole('progressbar').first().boundingBox();
      const button = await page
        .getByRole('button', { name: 'Give' })
        .first()
        .boundingBox();
      record(
        'the wide one stacks, title, bar and button',
        title.y + title.height <= bar.y && bar.y + bar.height <= button.y
      );
    },
  };
  try {
    for (const name of scenarios) {
      const record = recorder(name);
      const page = await browser.newPage({
        viewport: { width: name === 'phone' ? 320 : 1280, height: 900 },
        locale: 'en-US',
        reducedMotion: 'reduce',
      });
      try {
        await page.goto(url);
        await page.getByRole('progressbar').first().waitFor();
        await steps[name](page, record);
      } catch (error) {
        record('a step threw', false, String(error?.message ?? error));
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
