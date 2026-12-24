/**
 * The database dashboard, in Chromium against a build of it (`browser-test
 * database`): the rows hold the panels the column counts, the statements
 * sort, a replica only answers reads, a cluster opens on its own primary and
 * its stopped replica fires, the totals add up, and a phone's page fits it.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document */

export const SCENARIOS = ['page', 'instances', 'model', 'phone', 'editing'];

/** The words of the panels' titles that are broken across two lines. */
const brokenWords = page =>
  page.locator('.dashboard-panel h3').evaluateAll(titles =>
    titles.flatMap(title => {
      const text = title.firstChild;
      return [...text.data.matchAll(/\S+/g)]
        .filter(({ 0: word, index }) => {
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + word.length);
          return range.getClientRects().length > 1;
        })
        .map(([word]) => word);
    })
  );

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  const errors = [];
  const open = async (path = '/', size = { width: 1280, height: 900 }) => {
    const context = await browser.newContext({
      viewport: size,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${app}${path}`);
    await page
      .locator('#deadlocks')
      .getByText(/last was on|on record/)
      .waitFor();
    return page;
  };
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  /** A panel's figures, from its Data tab. */
  const figures = async (page, title) => {
    await page.getByRole('button', { name: `${title} menu` }).click();
    await page.getByRole('menuitem', { name: 'Inspect the data' }).click();
    const rows = page.getByRole('dialog', { name: title }).getByRole('row');
    const text = await rows.allInnerTexts();
    await page.keyboard.press('Escape');
    return text.slice(1);
  };

  const choose = async (page, variable, option) => {
    await page
      .getByRole('button', { name: new RegExp(`^${variable}:`) })
      .click();
    await page.getByRole('menuitem', { name: option }).click();
  };

  const all = {
    async page() {
      const record = recorder('page');
      const page = await open();
      const rows = await page.locator('section[id]').evaluateAll(sections =>
        sections.map(section => ({
          id: section.id,
          count: section.textContent.match(/(\d+) panels?/)?.[1],
          panels: section.querySelectorAll('.dashboard-panel').length,
        }))
      );
      record(
        'each row holds as many panels as it says',
        rows.length === 4 &&
          rows.every(row => Number(row.count) === row.panels),
        rows.map(row => `${row.id} ${row.count}/${row.panels}`).join(', ')
      );
      const first = page.locator('#slowest tbody tr').first();
      record(
        'the slowest statement comes first',
        (await first.innerText()).includes('count(*) FROM events'),
        (await first.innerText()).replace(/\s+/g, ' ')
      );
      await page
        .locator('#slowest')
        .getByRole('button', { name: 'Share of time' })
        .click();
      record(
        'and by share of time, the one that takes the most',
        (await first.innerText()).includes('order_items JOIN products'),
        (await first.innerText()).replace(/\s+/g, ' ')
      );
      record(
        'the vacuum is marked on the queries',
        (await page
          .locator('#by-kind')
          .getByText('Vacuum on orders')
          .count()) === 1
      );
      await page.context().close();
    },

    async instances() {
      const record = recorder('instances');
      const page = await open();
      await choose(page, 'Instance', /db-02/);
      await page.waitForURL(/instance=db-02/);
      await page
        .locator('#by-kind')
        .getByRole('cell', { name: 'Inserts' })
        .waitFor({ state: 'detached' });
      const statements = await page
        .locator('#slowest tbody tr')
        .allInnerTexts();
      record(
        'a replica only answers reads',
        statements.length === 4 &&
          statements.every(text => text.trim().startsWith('SELECT')),
        `${statements.length} statements`
      );
      await choose(page, 'Cluster', 'accounts-db');
      await page.waitForURL(
        url =>
          url.searchParams.get('cluster') === 'accounts-db' &&
          url.searchParams.get('instance') !== 'db-02'
      );
      await page.locator('#instances').getByText('db-12').waitFor();
      record(
        'another cluster opens on its own primary and database',
        (await page
          .getByRole('button', { name: /^Instance:.*db-11/ })
          .isVisible()) &&
          (await page
            .getByRole('button', { name: /^Database:.*accounts/ })
            .isVisible())
      );
      record(
        'its replica that stopped fires, and the tile says how far behind it is',
        (await page.locator('#replication').getByText('1 firing').count()) >
          0 && /3[89] min/.test(await page.locator('#replica-lag').innerText()),
        (await page.locator('#replica-lag').innerText()).replace(/\s+/g, ' ')
      );
      const heights = await page.locator('#lag').evaluate(node => {
        const texts = [...node.querySelectorAll('svg text')];
        const box = text => text.getBoundingClientRect();
        const label = texts.find(({ textContent }) =>
          textContent.startsWith('Alert at')
        );
        const time = texts.find(({ textContent }) =>
          /^\d\d:\d\d$/.test(textContent)
        );
        return label && time && [box(label).bottom, box(time).top];
      });
      record(
        "the alert line's label stands clear of the times under it",
        heights !== undefined && heights[0] <= heights[1],
        String(heights)
      );
      const minutes = (
        await page.locator('#lag svg text').allTextContents()
      ).flatMap(text => text.match(/^(\d+) min$/)?.[1] ?? []);
      record(
        "the lag axis's steps are even",
        minutes.length === 4 &&
          minutes.every(value => Number(value) % Number(minutes[0]) === 0),
        minutes.join(', ')
      );
      await page.goto(`${app}/?database=billing`);
      await page.locator('#tables').getByText('invoices').waitFor();
      await page.getByRole('button', { name: 'Last 6 hours' }).click();
      await page.getByRole('button', { name: 'Last 7 days' }).click();
      const peaks = (await figures(page, 'Dead rows by table')).map(row =>
        Number(row.trim().split(/\s+/).pop())
      );
      record(
        'no table is mostly dead rows a week back',
        Math.max(...peaks) < 20,
        String(Math.max(...peaks))
      );
      await page.goto(`${app}/?instance=db-02`);
      record(
        'a replica, which takes no writes, has no deadlock',
        await page
          .locator('#deadlocks')
          .getByText('none on record')
          .waitFor()
          .then(() => true)
      );
      await page.goto(`${app}/?cluster=nowhere&instance=db-99`);
      await page.locator('#instances').getByText('db-03').waitFor();
      record(
        "an address that names nothing there opens on the first cluster's primary",
        await page
          .getByRole('button', { name: /^Instance:.*db-01/ })
          .isVisible()
      );
      await page.context().close();
    },

    async model() {
      const record = recorder('model');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const last = row => row.trim().split(/\s+/).map(Number);
      const kinds = last((await figures(page, 'Queries by kind')).at(-1));
      const total = kinds.slice(-4).reduce((sum, rate) => sum + rate, 0);
      const primary = (await figures(page, 'Every instance'))[0];
      const said = Number(primary.trim().split(/\s+/)[2]);
      record(
        "the kinds add up to the primary's queries",
        Math.abs(total - said) < 1,
        `${total.toFixed(1)} and ${said}`
      );
      const shares = (await figures(page, 'Slowest statements')).map(row =>
        Number(row.trim().split(/\s+/).pop())
      );
      const whole = shares.reduce((sum, share) => sum + share, 0);
      record(
        'the shares of time add up to all of it',
        Math.abs(whole - 100) < 1,
        `${whole.toFixed(1)}%`
      );
      // A week's moments are further apart than some vacuums.
      const highest = async () =>
        Math.max(
          ...(await figures(page, 'Dead rows by table')).map(row =>
            Math.max(...last(row).slice(1).filter(Number.isFinite))
          )
        );
      await page.getByRole('button', { name: 'Last 6 hours' }).click();
      await page.getByRole('button', { name: 'Last 7 days' }).click();
      const week = await highest();
      record(
        'a week keeps the peaks between its moments',
        Math.abs(week - 16.4) < 0.3,
        String(week)
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open('/', { width: 390, height: 844 });
      await page.locator('#by-kind svg.recharts-surface').first().waitFor();
      for (const width of [390, 360, 320]) {
        await page.setViewportSize({ width, height: 844 });
        // The charts redraw for the new width.
        await page.waitForTimeout(300);
        const widths = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        record(
          `the page is no wider than a ${width} px phone`,
          widths[0] <= widths[1],
          widths.join(' in ')
        );
        const cut = await page
          .locator('.dashboard-panel progress')
          .evaluateAll(bars =>
            bars
              .map(bar => bar.previousElementSibling?.firstElementChild)
              .filter(label => label && label.scrollWidth > label.clientWidth)
              .map(label => label.textContent)
          );
        record("and no bar's label is cut there", cut.length === 0, cut.join());
        const broken = await brokenWords(page);
        record(
          "and no panel's title breaks inside a word there",
          broken.length === 0,
          broken.join(', ')
        );
      }
      const calls = await page.locator('#slowest').evaluate(panel => {
        const heading = [...panel.querySelectorAll('th')].find(cell =>
          cell.textContent.includes('Calls')
        );
        return [
          heading.getBoundingClientRect().left,
          panel.getBoundingClientRect().right,
        ].map(Math.round);
      });
      record(
        'the statements show there is more beside them',
        calls[1] - calls[0] >= 24,
        calls.join(' in ')
      );
      record('no page threw an error', errors.length === 0, errors.join('; '));
      await page.context().close();
    },

    async editing() {
      const record = recorder('editing');
      const page = await open('/', { width: 1180, height: 900 });
      await page.getByRole('button', { name: 'Edit layout' }).click();
      await page
        .getByRole('button', { name: 'Move Transactions later' })
        .waitFor();
      const broken = await brokenWords(page);
      record(
        "the arrows leave the tiles' titles whole",
        broken.length === 0,
        broken.join(', ')
      );
      await page.context().close();
    },
  };

  try {
    for (const scenario of scenarios) {
      try {
        await all[scenario]();
      } catch (error) {
        recorder(scenario)(
          'ran to its end',
          false,
          String(error).slice(0, 400)
        );
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
