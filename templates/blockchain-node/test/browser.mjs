/**
 * The blockchain node dashboard, in Chromium against a build of it
 * (`browser-test blockchain-node`): the rows hold the panels the column
 * counts, a node in sync and one that's behind both read right, a network
 * brings its own nodes, the blocks and peers add up, and a phone's page
 * fits it.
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
    await page.locator('#pace').getByText('mean of the last 100').waitFor();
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
        'the first node is in sync, and nothing fires',
        (await page.locator('#behind').getByText('In sync').count()) === 1 &&
          (await page
            .locator('main')
            .getByText('Firing', { exact: true })
            .count()) === 0
      );
      record(
        'its restart is marked on both charts',
        (await page.getByText('Restarted for 2.4.1').count()) === 2
      );
      await page.setViewportSize({ width: 1024, height: 800 });
      await page
        .getByRole('button', { name: 'Navigation', exact: true })
        .click();
      await page.waitForTimeout(500);
      const [figure, tile] = await page.locator('#height').evaluate(node => {
        const text = [...node.querySelectorAll('p')].find(p =>
          /^[\d,]{9,}$/.test(p.textContent)
        );
        const words = document.createRange();
        words.selectNodeContents(text);
        return [words, node].map(it => it.getBoundingClientRect().right);
      });
      record(
        'the height fits its tile beside an open column',
        figure < tile - 8,
        `${Math.round(figure)} in ${Math.round(tile)}`
      );
      await page.context().close();
    },

    async filters() {
      const record = recorder('filters');
      const page = await open();
      await choose(page, 'Node', 'node-sgp-1');
      await page.waitForURL(/node=node-sgp-1/);
      await page
        .locator('#behind')
        .getByText('Firing', { exact: true })
        .waitFor();
      record(
        'a node that is behind fires, and says how fast it wins blocks back',
        (await page
          .locator('#behind')
          .getByText('Winning back 9 a minute')
          .count()) === 1
      );
      await choose(page, 'Network', 'testnet');
      await page.waitForURL(/node=node-test-1/);
      const own = page.getByRole('button', { name: /^Node: node-test-1/ });
      await own.waitFor();
      record(
        'another network opens on its own node',
        (await own.count()) === 1
      );
      await page.goto(`${app}/?network=nothing&node=nothing`);
      await page.locator('#pace').getByText('mean of the last 100').waitFor();
      record(
        'an address naming nothing there is opens on the first node',
        (await page
          .getByRole('button', { name: /^Node: node-ams-2/ })
          .count()) === 1
      );
      await page.context().close();
    },

    async model() {
      const record = recorder('model');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const cells = row => row.trim().split('\t');
      const blocks = (await figures(page, 'Latest blocks')).map(cells);
      const heights = blocks.map(row => Number(row[0].replaceAll(',', '')));
      const top = await page
        .locator('#height')
        .getByText(/^[\d,]{9,}$/)
        .innerText();
      record(
        'the newest block is the height, and the rest count down from it',
        heights.length === 30 &&
          heights[0] === Number(top.replaceAll(',', '')) &&
          heights.every((height, k) => height === heights[0] - k),
        `${heights[0]} and ${top}`
      );
      const regions = (await figures(page, 'Peers by region')).map(cells);
      const peers = await figures(page, 'Nearest peers');
      const total = regions.reduce((sum, row) => sum + Number(row[1]), 0);
      record(
        "the regions' peers are the peers there are",
        total === peers.length && total > 0,
        `${total} and ${peers.length}`
      );
      // An hour ago node-sgp-1 was down for its disk.
      await page.goto(`${app}/?node=node-sgp-1`);
      await page.getByRole('button', { name: /^Last 6 hours/ }).click();
      await page.getByRole('button', { name: 'Last hour' }).click();
      await page.getByRole('button', { name: 'Step back one range' }).click();
      await page.locator('#behind').getByText('Down for a restart').waitFor();
      record(
        'and its Peers tile fires with it',
        await page
          .locator('#peers-now')
          .getByText('Firing', { exact: true })
          .waitFor({ timeout: 5000 })
          .then(
            () => true,
            () => false
          )
      );
      record(
        'a node that is down holds its height and has no peers',
        (await page
          .locator('#height')
          .getByText('+0', { exact: true })
          .count()) === 1 &&
          (await page
            .locator('#peers-now')
            .getByText('0 in, 0 out')
            .count()) === 1
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open('/', { width: 390, height: 844 });
      await page.locator('#pace-peers svg.recharts-surface').first().waitFor();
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
