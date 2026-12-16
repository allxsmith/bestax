/**
 * The activity feed, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:activity-feed`):
 *
 *   feed  no event's title is a heading: a list row reads its title, detail,
 *         figure and time, and a timeline's title is a plain line
 *   live  a live feed announces nothing as it opens or as a refresh loads,
 *         and announces an event that arrives at the top
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['feed', 'live'];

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
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    await page.getByText('Quillon Bakeries').waitFor();

    if (scenarios.includes('feed')) {
      const record = recorder('feed');
      const headings = await page.evaluate(() =>
        [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(
          h => h.textContent
        )
      );
      record(
        'event titles are not headings',
        !headings.some(h => h.includes('Quillon')),
        headings.join(', ')
      );
      const wins = page.getByRole('list').first();
      const row = (
        await wins.getByRole('listitem').first().innerText()
      ).replace(/\n/g, ' ');
      record(
        'a list row reads its title, detail, figure and time',
        ['Quillon Bakeries', 'Growth plan', '$96K', '4 min ago'].every(part =>
          row.includes(part)
        ),
        row
      );
      const timeline = await page
        .getByText('Moved Harbor Outfitters to Negotiation', { exact: true })
        .evaluate(el => el.tagName);
      record('a timeline title is a plain line', timeline === 'P', timeline);
      const nested = await page.evaluate(
        () => document.querySelectorAll('p div').length
      );
      record('no block sits inside a title line', nested === 0, String(nested));
    }

    if (scenarios.includes('live')) {
      const record = recorder('live');
      const status = page.getByRole('status');
      record(
        'nothing is announced as the feed opens',
        (await status.innerText()).trim() === ''
      );
      await page.getByRole('button', { name: 'Refresh' }).click();
      await page.getByText('Copperline Plumbing').first().waitFor();
      record(
        'a refresh that loads a new event announces nothing',
        (await status.innerText()).trim() === '',
        (await status.innerText()).trim()
      );
      await page.getByRole('button', { name: 'Add a win' }).click();
      await page.waitForFunction(
        () => document.querySelector('[role="status"]')?.textContent !== ''
      );
      const said = (await status.innerText()).trim();
      record(
        'an arriving event is announced',
        said === 'New: Lumen Yoga',
        said
      );
    }
    await page.close();
  } catch (error) {
    results.push({
      scenario: 'run',
      step: 'a step threw',
      ok: false,
      detail: String(error?.message ?? error),
    });
    log(`FAIL a step threw :: ${error?.message ?? error}`);
  } finally {
    await browser.close();
  }
  return results;
}
