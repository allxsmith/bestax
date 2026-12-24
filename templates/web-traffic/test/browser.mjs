/**
 * The web traffic dashboard, in Chromium against a build of it
 * (`browser-test web-traffic`): the rows hold the panels the column counts,
 * the purge fires and shows on the charts, the variables narrow every panel,
 * the totals add up, and a phone's page fits it.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document */

export const SCENARIOS = ['page', 'filters', 'model', 'phone'];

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
      .locator('#origin-errors')
      .getByText('5xx from the origin')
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
      record(
        'the purge fires the cache rule, and only that one',
        (await page.locator('#cache').getByText('1 firing').count()) > 0 &&
          (await page
            .locator('#alerts')
            .getByText('Firing', { exact: true })
            .count()) === 1
      );
      for (const id of ['cache-share', 'cache-answers', 'origin-requests'])
        record(
          `the purge is marked on ${id}`,
          (await page.locator(`#${id}`).getByText('Cache purged').count()) === 1
        );
      const first = page.locator('#most-requested tbody tr').first();
      record(
        'the most requested path comes first',
        (await first.innerText()).includes('/images/*'),
        (await first.innerText()).replace(/\s+/g, ' ')
      );
      await page.context().close();
    },

    async filters() {
      const record = recorder('filters');
      const page = await open();
      await choose(page, 'Content', 'API');
      await page.waitForURL(/content=api/);
      const paths = page.locator('#most-requested tbody tr');
      await paths.nth(2).waitFor({ state: 'detached' });
      const texts = await paths.allInnerTexts();
      record(
        'the API is never cached, so no cache rule or purge is left',
        texts.length === 2 &&
          texts.every(text => text.includes('Never cached')) &&
          (await page.getByText('Cache purged').count()) === 0 &&
          (await page.getByText('Cache missing too much').count()) === 0,
        texts.map(text => text.replace(/\s+/g, ' ')).join(' | ')
      );
      const tile = async id =>
        (await page.locator(`#${id}`).innerText()).replace(/\s+/g, ' ');
      record(
        'the tiles say the API is never cached, and still count visitors',
        (await tile('from-cache')).includes('never cached') &&
          (await tile('cache-share')).includes('never cached') &&
          !/ 0 /.test(await tile('visitors')),
        `${await tile('from-cache')} | ${await tile('visitors')}`
      );
      const asked = (await paths.allInnerTexts())
        .map(text => Number(text.split('\t')[1].replace(/,/g, '')))
        .reduce((total, requests) => total + requests, 0);
      const stated = (await tile('requests')).match(/([\d.]+)K ?\/h/);
      record(
        "the paths' requests add up to the tile's",
        Math.abs(Number(stated?.[1]) * 1000 - asked) < 0.01 * asked,
        `${stated?.[0]} and ${asked}`
      );
      await page.goto(`${app}/?region=europe`);
      await page.locator('#regions').getByText('11 edge sites').waitFor();
      record(
        'a region shows alone',
        (await page
          .locator('#regions')
          .getByText(/edge sites/)
          .count()) === 1
      );
      await page.goto(`${app}/?site=help.shop.example`);
      await page.locator('#most-requested').getByText('/articles/*').waitFor();
      record(
        'the other site had no purge, so nothing fires there',
        (await page.getByText('Cache purged').count()) === 0 &&
          (await page
            .locator('#alerts')
            .getByText('Firing', { exact: true })
            .count()) === 0
      );
      await page.goto(`${app}/?site=help.shop.example&region=africa`);
      const quiet = page.locator('#origin-requests table').last();
      await quiet.getByText('Pages').waitFor();
      const lasts = (await quiet.locator('tbody tr').allInnerTexts()).map(
        text => text.trim().replace(/\s+/g, ' ')
      );
      record(
        'a quiet site keeps figures to read, not zeros',
        lasts.length === 3 &&
          lasts.every(text => !/\s0\s\/s/.test(text)) &&
          !(await page.locator('#bandwidth').innerText()).match(/\b0\s/),
        lasts.join(' | ')
      );
      await page.goto(
        `${app}/?site=help.shop.example&region=africa&content=api`
      );
      const few = page.locator('#requests').getByText(/^[\d.,]+\/h$/);
      await few.waitFor();
      record(
        'a quiet selection counts whole requests',
        /^\d+\/h$/.test(await few.innerText()),
        await few.innerText()
      );
      await page.context().close();
    },

    async model() {
      const record = recorder('model');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const last = async title =>
        (await figures(page, title))
          .pop()
          .trim()
          .split(/\s+/)
          .slice(-4)
          .map(Number);
      const statuses = await last('Requests by status');
      const all = statuses.reduce((sum, value) => sum + value, 0);
      const [hit, miss, never] = (await last('What the cache did')).slice(-3);
      const origin = (await last('Requests that reach the origin')).slice(-3);
      const reached = origin.reduce((sum, value) => sum + value, 0);
      record(
        'the statuses and the cache count the same requests',
        Math.abs(all - (hit + miss + never)) < 1,
        `${all} and ${hit + miss + never}`
      );
      record(
        'what the cache passes on is what reaches the origin',
        Math.abs(miss + never - reached) < 1,
        `${miss + never} and ${reached}`
      );
      const legend = await page
        .locator('#origin-time table')
        .last()
        .innerText();
      record(
        "the origin's times are whole milliseconds",
        /\d\sms/.test(legend) && !/\d\.\d+\sms/.test(legend),
        legend.replace(/\s+/g, ' ')
      );
      const chart = page.locator('#statuses svg.recharts-surface').first();
      await chart.scrollIntoViewIfNeeded();
      const box = await chart.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      const hover = page.locator('#statuses .chart-tooltip');
      await hover.getByText('5xx').waitFor();
      const named = await hover.innerText();
      record(
        'the hover names every status',
        ['2xx', '3xx', '4xx', '5xx'].every(name => named.includes(name)),
        named.replace(/\s+/g, ' ')
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open('/', { width: 390, height: 844 });
      await page.locator('#statuses svg.recharts-surface').first().waitFor();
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
        const broken = await brokenWords(page);
        record(
          "and no panel's title breaks inside a word there",
          broken.length === 0,
          broken.join(', ')
        );
      }
      const split = await page
        .locator('td')
        .filter({ hasText: /\/s$/ })
        .evaluateAll(cells =>
          cells
            .filter(cell => {
              const words = document.createRange();
              words.selectNodeContents(cell);
              const lines = [...words.getClientRects()].map(({ top }) =>
                Math.round(top)
              );
              return new Set(lines).size > 1;
            })
            .map(cell => cell.textContent)
        );
      record(
        'a rate keeps its unit beside it',
        split.length === 0,
        split.join(', ')
      );
      const shares = (
        await page
          .locator('#regions')
          .getByText(/^\d+%$/)
          .allInnerTexts()
      ).map(parseFloat);
      record(
        'the edge regions run from the busiest down',
        shares.length > 2 &&
          shares.every((share, k) => k === 0 || share <= shares[k - 1]),
        shares.join(', ')
      );
      record('no page threw an error', errors.length === 0, errors.join('; '));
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
