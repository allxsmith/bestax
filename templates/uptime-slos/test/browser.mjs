/**
 * The uptime dashboard, in Chromium against a build of it
 * (`browser-test uptime-slos`): the rows hold the panels the column counts,
 * the budget that's burning fires, the variables narrow every panel, the
 * bars, the budgets and the incidents agree, and a phone's page fits it.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document, getComputedStyle */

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
      .locator('#every-check')
      .getByText('shop.example/search')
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
      const search = page.locator('#search-fast');
      record(
        'the objective whose budget is burning fires, and is overspent',
        (await search.getByText('Firing', { exact: true }).count()) === 1 &&
          /\d+%\s*over/.test(await search.innerText())
      );
      record(
        'the burn chart is on that one',
        (await page
          .locator('#fastest')
          .getByText('Search under 300 ms')
          .count()) > 0
      );
      const ring = search.getByRole('meter');
      const said = [
        await ring.getAttribute('aria-valuenow'),
        await ring.getAttribute('aria-valuetext'),
      ];
      record(
        'its ring is full, and says it is over',
        said[0] === '100' && /^\d+% over$/.test(said[1]),
        said.join(', ')
      );
      const sums = await page
        .locator('#objectives .dashboard-panel')
        .evaluateAll(panels =>
          panels.map(panel =>
            panel.textContent
              .match(/(\d+) of (\d+) minutes spent: (\d+) in .*?and (\d+) on/)
              ?.slice(1)
              .map(Number)
          )
        );
      record(
        'each budget says what its minutes went on',
        sums.length === 3 &&
          sums.every(sum => sum && sum[0] === sum[2] + sum[3]),
        sums.map(sum => sum?.join(' ')).join(', ')
      );
      const bars = page
        .getByRole('toolbar', { name: 'Search, day by day' })
        .getByRole('button');
      record(
        'a check has a bar for each of ninety days',
        (await bars.count()) === 90
      );
      const heights = async name =>
        Math.round(
          (
            await bars
              .and(page.getByRole('button', { name }))
              .first()
              .boundingBox()
          ).height
        );
      const [clean, some, bad] = [
        await heights(/no failures/),
        await heights(/minutes failed$/),
        await heights(/a bad day/),
      ];
      record(
        'the worse a day went, the shorter its bar',
        clean > some && some > bad,
        [clean, some, bad].join(' ')
      );
      const line = page.locator('#every-check');
      await bars
        .and(page.getByRole('button', { name: /a bad day/ }))
        .first()
        .hover();
      const hovered = await line.getByText(/^\w+ \d+: .*a bad day$/).count();
      await bars.last().focus();
      await page.keyboard.press('ArrowLeft');
      const label = await page.evaluate(() =>
        document.activeElement.getAttribute('aria-label')
      );
      record(
        'a day says how it went, pointed at or with the keyboard',
        hovered === 1 &&
          // The day before today, which the incident that's on may reach back into.
          /^\w+ \d+: .*(no failures|minutes failed)/.test(label) &&
          (await line.getByText(label, { exact: true }).count()) === 1,
        label
      );
      await bars.first().hover();
      await page.mouse.move(5, 5);
      record(
        'the focused day keeps the line once the pointer leaves',
        await line
          .getByText(label, { exact: true })
          .waitFor({ timeout: 5000 })
          .then(
            () => true,
            () => false
          )
      );
      await page.setViewportSize({ width: 390, height: 844 });
      await bars.nth(30).waitFor({ state: 'detached' });
      record(
        'and still does when a narrow page shows fewer days',
        (await line.getByText(label, { exact: true }).count()) === 1,
        `${await bars.count()} bars`
      );
      await page.setViewportSize({ width: 1280, height: 900 });
      await bars.nth(89).waitFor();
      const checks = await page.locator('#every-check').innerText();
      record(
        'only a check nothing broke reads 100%',
        checks.split('100%').length === 2 && !checks.includes('100.00%'),
        checks.match(/[\d.]+%/g).join(', ')
      );
      const rings = await page
        .locator('#objectives [role="meter"]')
        .evaluateAll(all =>
          all.map(ring => Math.round(ring.getBoundingClientRect().width))
        );
      record(
        "the objectives' rings are one size",
        rings.length === 3 && new Set(rings).size === 1,
        rings.join(', ')
      );
      await page.context().close();
    },

    async filters() {
      const record = recorder('filters');
      const page = await open();
      await choose(page, 'Team', 'Payments');
      await page.waitForURL(/team=Payments/);
      await page.locator('#search-fast').waitFor({ state: 'detached' });
      record(
        "a team shows its own objectives and checks, and nothing else's alert",
        (await page.locator('#objectives .dashboard-panel').count()) === 1 &&
          (await page
            .locator('#every-check')
            .getByText('shop.example/search')
            .count()) === 0 &&
          (await page
            .locator('main')
            .getByText('Firing', { exact: true })
            .count()) === 0
      );
      const before = await figures(page, 'Checkout succeeds');
      await choose(page, 'Window', '7 days');
      await page.waitForURL(/days=7/);
      const after = await figures(page, 'Checkout succeeds');
      record(
        'a shorter window leaves an old incident behind',
        Number(after[2].split(/\t/)[1]) > Number(before[2].split(/\t/)[1]),
        `${before[2]} then ${after[2]}`.replace(/\s+/g, ' ')
      );
      await page.goto(`${app}/?team=Accounts`);
      await page.getByRole('button', { name: /^Last 6 hours/ }).click();
      await page.getByRole('button', { name: 'Last 7 days' }).click();
      const max = page
        .locator('#fastest table')
        .last()
        .locator('tbody tr')
        .first();
      await max
        .getByText(/\d{2,}(\.\d)?×/)
        .first()
        .waitFor();
      record(
        'a short incident still shows on a long range',
        true,
        (await max.innerText()).replace(/\s+/g, ' ')
      );
      await page.goto(`${app}/?from=Ohio`);
      await page.locator('#what-happened tbody tr').first().waitFor();
      record(
        "an incident that Ohio didn't feel isn't in what it saw",
        (await page.locator('#what-happened').getByText('INC-218').count()) ===
          1 &&
          (await page
            .locator('#what-happened')
            .getByText('INC-209')
            .count()) === 0
      );
      await page.context().close();
    },

    async model() {
      const record = recorder('model');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const cells = row => row.trim().split('\t');
      const days = (await figures(page, 'Every check, day by day')).map(cells);
      const incidents = (await figures(page, 'What happened')).map(cells);
      const total = (rows, name, column) =>
        rows
          .filter(row => row[column === 2 ? 0 : 2] === name)
          .reduce((sum, row) => sum + Number(row[column]), 0);
      const names = [...new Set(days.map(row => row[0]))];
      const pairs = names.map(name => [
        name,
        total(days, name, 2),
        total(incidents, name, 5),
      ]);
      record(
        "each check's bars add up to its incidents",
        names.length === 5 &&
          pairs.every(([, bars, spent]) => Math.abs(bars - spent) < 1),
        pairs.map(([name, a, b]) => `${name} ${a.toFixed(1)}/${b}`).join(', ')
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open('/', { width: 390, height: 844 });
      await page.locator('#fastest svg.recharts-surface').first().waitFor();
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
        const over = await page
          .locator('#objectives .dashboard-panel')
          .evaluateAll(panels =>
            panels.flatMap(panel =>
              [...panel.querySelectorAll('dl, p')]
                .filter(text => {
                  // The words themselves, which can run past their box.
                  const words = document.createRange();
                  words.selectNodeContents(text);
                  return (
                    words.getBoundingClientRect().right >
                    panel.getBoundingClientRect().right - 8
                  );
                })
                .map(text => text.textContent)
            )
          );
        record(
          "and an objective's figures stay in its panel",
          over.length === 0,
          over.join(', ')
        );
        const broken = await brokenWords(page);
        record(
          "and no panel's title breaks inside a word there",
          broken.length === 0,
          broken.join(', ')
        );
      }
      // The fast line climbs at the right of the chart, over a label there.
      const alert = await page.locator('#fastest').evaluate(panel => {
        const label = [...panel.querySelectorAll('svg text')].find(
          ({ textContent }) => textContent.startsWith('Page at')
        );
        const chart = panel
          .querySelector('svg.recharts-surface')
          .getBoundingClientRect();
        return {
          right: label.getBoundingClientRect().right,
          middle: chart.left + chart.width / 2,
        };
      });
      record(
        "the alert line's label is clear of the lines that cross it",
        alert.right < alert.middle,
        JSON.stringify(alert)
      );
      // A browser that forces its own colors takes a bar's fill away.
      await page.emulateMedia({ forcedColors: 'active' });
      const bar = await page
        .getByRole('toolbar')
        .first()
        .getByRole('button')
        .first()
        .evaluate(node => {
          const { borderTopWidth, borderTopColor } = getComputedStyle(node);
          const behind = getComputedStyle(document.documentElement);
          return {
            width: borderTopWidth,
            color: borderTopColor,
            behind: behind.backgroundColor,
          };
        });
      record(
        'a day keeps an outline in forced colors',
        parseFloat(bar.width) >= 1 &&
          !/^rgba\(.*, 0\)$/.test(bar.color) &&
          bar.color !== bar.behind,
        JSON.stringify(bar)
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
