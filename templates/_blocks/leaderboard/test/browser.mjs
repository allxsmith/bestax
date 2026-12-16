/**
 * The leaderboard, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:leaderboard`):
 *
 *   ranking  the list is named, best first, each row says its place and
 *            each bar is named with its figure and its goal, full past 100;
 *            a stacked list puts the bar under the name at every width
 *   states   a loading list says it's busy, and an empty one shows what it's
 *            given in its place
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

export const SCENARIOS = ['ranking', 'states'];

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
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      const at = width === 1280 ? 'desktop' : 'phone';

      if (scenarios.includes('ranking')) {
        const record = recorder('ranking');
        const list = page.getByRole('list', { name: 'Top reps' }).first();
        await list.waitFor();
        const rows = await list.getByRole('listitem').allInnerTexts();
        record(
          `${at}: six entries, best first`,
          rows.length === 6 && rows[0].includes('Ana Ferreira'),
          rows.map(r => r.split('\n')[0]).join(', ')
        );
        const places = await list
          .getByRole('listitem')
          .evaluateAll(items => items.map(item => item.textContent));
        record(
          `${at}: each row says its place`,
          places.every((text, k) => text.includes(`Place ${k + 1}`)),
          places.map(text => text.match(/Place \d+/)?.[0]).join(', ')
        );
        const bars = list.getByRole('progressbar');
        const first = bars.filter({ visible: true }).first();
        record(
          `${at}: one bar shows per entry`,
          (await bars.filter({ visible: true }).count()) === 6
        );
        record(
          `${at}: a bar is named with its figure and goal`,
          (await first.getAttribute('aria-label')) ===
            'Ana Ferreira: 116% of quota',
          String(await first.getAttribute('aria-label'))
        );
        record(
          `${at}: a bar past its goal is full`,
          (await first.getAttribute('value')) === '100',
          String(await first.getAttribute('value'))
        );
      }

      if (scenarios.includes('ranking')) {
        const record = recorder('ranking');
        const narrow = page.getByRole('list', { name: 'Top three' });
        const row = narrow.getByRole('listitem').first();
        const name = await row.getByText('Ana Ferreira').boundingBox();
        const bars = row.getByRole('progressbar').filter({ visible: true });
        const bar = await bars.first().boundingBox();
        record(
          `${at}: a stacked list draws one bar, under the name`,
          (await bars.count()) === 1 && bar.y > name.y + name.height,
          `bar at ${Math.round(bar.y)}, name ends ${Math.round(name.y + name.height)}`
        );
      }

      if (scenarios.includes('states') && width === 1280) {
        const record = recorder('states');
        const busy = page.locator('ul[aria-busy="true"]');
        record('a loading list says it is busy', (await busy.count()) === 2);
        const stackedLoading = page.getByRole('list', {
          name: 'Top three, loading',
        });
        const columns = await stackedLoading
          .getByRole('listitem')
          .first()
          .locator('.column')
          .count();
        record(
          'a stacked list loads with no column beside the name',
          columns === 2,
          `${columns} columns`
        );
        record(
          'an empty list shows what it is given',
          await page.getByText('Everyone starts at zero').isVisible()
        );
      }
      await page.close();
    }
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
