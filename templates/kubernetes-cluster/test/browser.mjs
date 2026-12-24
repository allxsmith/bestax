/**
 * The Kubernetes dashboard, in Chromium against a build of it (`browser-test
 * kubernetes-cluster`): the rows hold the panels the column counts, the
 * crashing pod fires, a namespace and a node narrow every panel to pods that
 * add up, and a phone's page fits it.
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
    await page.locator('#cpu-asked').getByRole('meter').waitFor();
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

  /** A tile's figure. */
  const stat = async (page, id) =>
    parseInt(
      (await page.locator(`#${id}`).innerText()).match(/\n(\d+)/)?.[1] ?? '-1',
      10
    );
  const choose = async (page, variable, option) => {
    await page
      .getByRole('button', { name: new RegExp(`^${variable}:`) })
      .click();
    await page.getByRole('menuitem', { name: option }).click();
  };
  const total = rows =>
    rows.reduce((sum, row) => sum + Number(row.trim().split(/\s+/).pop()), 0);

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
        'the pod that keeps crashing fires, in its row and in the bell',
        (await page.locator('#workloads').getByText('1 firing').count()) > 0 &&
          (await page
            .getByRole('button', { name: /Notifications, [1-9]/ })
            .count()) === 1
      );
      const first = await page
        .locator('#deployments tbody tr')
        .first()
        .innerText();
      record(
        'the deployment that restarts most comes first',
        first.includes('ledger'),
        first.replace(/\s+/g, ' ')
      );
      const said = await page
        .locator('#deployments')
        .getByRole('progressbar')
        .evaluateAll(bars =>
          bars.map(bar => [
            bar.getAttribute('aria-valuetext'),
            bar.closest('td').textContent.trim(),
          ])
        );
      record(
        "a screen reader hears the table's bars as they are written",
        said.length > 0 && said.every(([heard, written]) => heard === written),
        said
          .slice(0, 2)
          .map(pair => pair.join(' for '))
          .join(', ')
      );
      await page.context().close();
    },

    async filters() {
      const record = recorder('filters');
      const page = await open();
      await choose(page, 'Namespace', 'search');
      await page.waitForURL(/namespace=search/);
      await page
        .locator('#deployments tbody tr')
        .nth(2)
        .waitFor({ state: 'detached' });
      const names = await page.locator('#deployments tbody tr').allInnerTexts();
      record(
        'a namespace leaves only its deployments',
        names.length === 2 && names.every(name => name.includes('search')),
        String(names.length)
      );
      record(
        'and only its volumes',
        (await page.locator('#volumes').getByRole('progressbar').count()) ===
          2 ||
          (await page
            .locator('#volumes')
            .getByText(/^search\//)
            .count()) === 2
      );
      await choose(page, 'Namespace', 'batch');
      await page.waitForURL(/namespace=batch/);
      record(
        'a namespace with no volumes says so',
        await page
          .locator('#volumes')
          .getByText('Nothing in batch keeps data on a volume.')
          .waitFor({ timeout: 5000 })
          .then(
            () => true,
            () => false
          )
      );
      await choose(page, 'Node', 'node-b1');
      await page.waitForURL(/node=node-b1/);
      await choose(page, 'Cluster', 'harbor-staging');
      await page.waitForURL(/cluster=harbor-staging/);
      record(
        'another cluster opens on all of its nodes',
        !page.url().includes('node='),
        page.url()
      );
      await page.goto(
        `${app}/?cluster=harbor-staging&namespace=batch&node=node-a1`
      );
      const none = page.getByText('Nothing in batch runs on node-a1.');
      await none.first().waitFor();
      record(
        'a node with none of a namespace says so, rather than charting zeros',
        (await none.count()) === 5,
        String(await none.count())
      );
      await page.goto(`${app}/?cluster=nothing&namespace=nothing&node=nothing`);
      await page.locator('#cpu-asked').getByRole('meter').waitFor();
      record(
        'an address naming nothing there is opens on the whole first cluster',
        (await page
          .getByRole('button', { name: /^Cluster: harbor-prod/ })
          .count()) === 1 && (await stat(page, 'nodes-ready')) === 12
      );
      await page.context().close();
    },

    async model() {
      const record = recorder('model');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const pods = await stat(page, 'pods-running');
      const byNode = total(await figures(page, 'Pods by node'));
      record(
        "the nodes' pods add up to the cluster's",
        pods > 0 && byNode === pods,
        `${byNode} of ${pods}`
      );
      let split = 0;
      for (const name of ['shop', 'payments', 'search', 'platform', 'batch']) {
        await page.goto(`${app}/?namespace=${name}`);
        await page.locator('#cpu-asked').getByRole('meter').waitFor();
        split += await stat(page, 'pods-running');
      }
      record(
        "and so do the namespaces'",
        split === pods,
        `${split} of ${pods}`
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open('/', { width: 390, height: 844 });
      await page
        .locator('#cpu-namespaces svg.recharts-surface')
        .first()
        .waitFor();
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
        const alerts = await page
          .locator('.dashboard-line.is-tiles .dashboard-panel.is-firing')
          .count();
        record(
          `and no panel's title breaks inside a word there, beside an alert`,
          broken.length === 0 && alerts > 0,
          `${broken.join(', ')} (${alerts} firing)`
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
