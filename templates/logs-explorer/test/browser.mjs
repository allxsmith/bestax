/**
 * The logs explorer, in Chromium against a build of it
 * (`browser-test logs-explorer`): the rows hold the panels the column counts,
 * the query, the boxes and the chips keep to one another, the counts agree
 * across the panels, a line opens and leads to its request, and a phone's
 * page fits it.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document */

export const SCENARIOS = [
  'page',
  'query',
  'chips',
  'rewrites',
  'lines',
  'environments',
  'phone',
];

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
      .locator('#levels')
      .getByText(/lines match/)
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
  /** How many lines the query matches, and out of how many. */
  const counted = async page => {
    const text = await page
      .locator('#levels')
      .getByText(/lines match/)
      .innerText();
    return text.match(/[\d,]+/g).map(part => Number(part.replaceAll(',', '')));
  };
  /** Waits for what an action changes the count to, since it's drawn a moment later. */
  const recount = async (page, action) => {
    const count = page.locator('#levels').getByText(/lines match/);
    const before = await count.innerText();
    await action();
    await page.waitForFunction(
      was => !document.querySelector('#levels').textContent.includes(was),
      before
    );
  };
  /** The lines a box says its value has. */
  const boxed = async (page, value) => {
    const bar = page.getByRole('progressbar', { name: `Lines with ${value}` });
    return Number(await bar.getAttribute('value'));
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
        rows.length === 3 &&
          rows.every(row => Number(row.count) === row.panels),
        rows.map(row => `${row.id} ${row.count}/${row.panels}`).join(', ')
      );
      record(
        'the payment trouble fires in the alerts',
        (await page
          .locator('#alerts')
          .getByText('Firing', { exact: true })
          .count()) > 0
      );
      await page.context().close();
    },

    async query() {
      const record = recorder('query');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const box = page.getByRole('searchbox', { name: 'Search the lines' });
      const [first, all] = await counted(page);
      record(
        'the boxes the query names are ticked, and add up to its lines',
        (await page.getByRole('checkbox', { name: 'error' }).isChecked()) &&
          (await boxed(page, 'level error')) +
            (await boxed(page, 'level warn')) ===
            first,
        `${first} of ${all}`
      );
      await recount(page, () =>
        page.locator('#fields').getByText('warn', { exact: true }).click()
      );
      record(
        'a box changes the query',
        (await box.inputValue()) === 'service:checkout-api and level:error',
        await box.inputValue()
      );
      await box.fill('level:error and "timed out"');
      await recount(page, () =>
        page.getByRole('button', { name: 'Run' }).click()
      );
      const texts = await page.locator('#matches tbody tr').allInnerTexts();
      record(
        'the query keeps to its words',
        texts.length > 0 && texts.every(text => text.includes('timed out')),
        String(texts.length)
      );
      await recount(page, () =>
        page.getByRole('button', { name: 'Clear all' }).click()
      );
      const [cleared, whole] = await counted(page);
      record(
        'with none, every line matches',
        cleared === whole && whole === all
      );
      await box.fill('"no such line"');
      await box.press('Enter');
      record(
        'a query nothing matches says so',
        await page
          .locator('#levels')
          .getByText('Try fewer words, or a longer range.')
          .waitFor({ timeout: 5000 })
          .then(
            () => true,
            () => false
          )
      );
      await page.goto(`${app}/?query=`);
      await page.getByRole('button', { name: /^Last 6 hours/ }).click();
      await page.getByRole('button', { name: 'Last hour' }).click();
      await page.getByRole('button', { name: /^Last hour/ }).waitFor();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const [hour] = await counted(page);
      await page.getByRole('button', { name: 'Lines by level menu' }).click();
      await page.getByRole('menuitem', { name: 'Inspect the data' }).click();
      const bars = (
        await page
          .getByRole('dialog', { name: 'Lines by level' })
          .getByRole('row')
          .allInnerTexts()
      )
        .slice(1)
        .map(row =>
          row
            .trim()
            .split('\t')
            .slice(1)
            .reduce((sum, part) => sum + Number(part), 0)
        );
      const total = bars.reduce((sum, bar) => sum + bar, 0);
      record(
        "the bars add up to the lines, and the newest isn't two minutes' worth",
        total === hour && bars.length >= 60,
        `${bars.length} bars, ${total} of ${hour}`
      );
      await page.context().close();
    },

    async chips() {
      const record = recorder('chips');
      const page = await open(
        `/?query=${encodeURIComponent('service:search and level:error,warn and "slow query"')}`
      );
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const held = () =>
        page.evaluate(() => document.activeElement.getAttribute('aria-label'));
      const presses = [
        ['Remove: service is search', 'Remove: level is error or warn'],
        ['Remove: message has "slow query"', 'Remove: level is error or warn'],
        ['Remove: level is error or warn', 'Search the lines'],
      ];
      const went = [];
      for (const [name] of presses) {
        const chip = page.getByRole('button', { name });
        await chip.focus();
        await page.keyboard.press('Enter');
        await chip.waitFor({ state: 'detached' });
        went.push(await held());
      }
      record(
        'removing a chip leaves the keyboard on the one beside it, or in the box',
        went.every((name, k) => name === presses[k][1]),
        went.join(' then ')
      );
      await page.goto(`${app}/?query=level%3Aerror`);
      await page.getByRole('button', { name: 'Clear all' }).click();
      await page
        .getByRole('button', { name: 'Clear all' })
        .waitFor({ state: 'detached' });
      record(
        'and so does clearing them all',
        (await held()) === 'Search the lines',
        await held()
      );
      await page.context().close();
    },

    async rewrites() {
      const record = recorder('rewrites');
      const page = await open();
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const box = page.getByRole('searchbox', { name: 'Search the lines' });
      // What a query becomes once a box is ticked, which writes it anew.
      const cases = [
        ['constructor:x', 'constructor:x and host:web-01'],
        ['level:error and level:warn', 'level:error,warn and host:web-01'],
        [
          'service:"foo bar",search',
          'service:"foo bar",search and host:web-01',
        ],
        ['order:"81-1,81-2"', 'order:"81-1,81-2" and host:web-01'],
        ['order:""', 'order:"" and host:web-01'],
        ['foo"bar', '"foo" and "bar" and host:web-01'],
        ['service:"search', 'service:search and host:web-01'],
        ['level:ERROR,', 'level:error and host:web-01'],
        ['level:error, warn', 'level:error,warn and host:web-01'],
        [
          'level:error, service:search',
          'level:error and service:search and host:web-01',
        ],
      ];
      const wrong = [];
      for (const [query, wanted] of cases) {
        await page.goto(`${app}/?query=${encodeURIComponent(query)}`);
        const host = page
          .locator('#fields')
          .getByText('web-01', { exact: true });
        await host.click();
        await page.waitForFunction(
          was => document.querySelector('input[type=search]').value !== was,
          query
        );
        const got = await box.inputValue();
        if (got !== wanted) wrong.push(`${query} became ${got}`);
      }
      record(
        'a query keeps its meaning when a box writes it anew',
        wrong.length === 0,
        wrong.join('; ')
      );
      await page.goto(`${app}/?query=${encodeURIComponent('level:ERROR')}`);
      const error = page.getByRole('checkbox', { name: 'error' });
      record(
        'a box is ticked whatever the case its value was written in',
        await error.isChecked()
      );
      await page.context().close();
    },

    async lines() {
      const record = recorder('lines');
      const page = await open('/?query=');
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const lines = page.locator('#matches tbody tr');
      record('the limit holds', (await lines.count()) === 50);
      await page
        .getByRole('button', { name: /^Fields of the line/ })
        .first()
        .click();
      await page.getByRole('button', { name: 'Only this request' }).click();
      await page.waitForURL(/trace/);
      await lines.nth(49).waitFor({ state: 'detached' });
      const count = await lines.count();
      const minutes = new Set(
        (await lines.allInnerTexts()).map(
          text => text.match(/\d\d:\d\d(?=:\d\d\.)/)?.[0]
        )
      );
      record(
        'a line leads to the others its request wrote',
        count > 0 && count < 50 && minutes.size === 1,
        `${count} lines in ${[...minutes].join(', ')}`
      );
      await page.context().close();
    },

    async environments() {
      const record = recorder('environments');
      const page = await open('/?query=service%3Acatalog');
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const newest = page.locator('#matches tbody tr').first();
      const fields = page.locator('#matches tbody button[aria-expanded]');
      const opened = page.locator(
        '#matches tbody button[aria-expanded="true"]'
      );
      const change = async name => {
        const before = await newest.innerText();
        await page.getByRole('button', { name: /^Environment:/ }).click();
        await page.getByRole('menuitem', { name }).click();
        await page.waitForFunction(
          was => document.querySelector('#matches tbody tr').innerText !== was,
          before
        );
      };
      let left = 0;
      // Both environments write these lines in most minutes.
      for (const k of [0, 1, 2, 3, 4, 5]) {
        await fields.nth(k).click();
        await opened.waitFor();
        await change('staging');
        left += await opened.count();
        await change('production');
        await opened.click();
      }
      record(
        "a line opened in one environment opens none of another's",
        left === 0,
        `${left} open`
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const every = 'checkout-api,search,catalog,accounts,image-worker';
      const page = await open(`/?query=service:${every}`, {
        width: 390,
        height: 844,
      });
      await page.locator('#levels svg.recharts-surface').first().waitFor();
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
        const chip = await page
          .getByText(/^service is checkout-api or .* image-worker$/)
          .boundingBox();
        record(
          'and a long chip wraps to fit it',
          chip.x >= 0 && chip.x + chip.width < width && chip.height > 30,
          `${Math.round(chip.x + chip.width)} by ${Math.round(chip.height)}`
        );
        const cross = await page
          .getByRole('button', { name: /^Remove: service is checkout-api or/ })
          .boundingBox();
        record(
          'with its X whole and beside it',
          cross.width >= 24 &&
            cross.x >= chip.x + chip.width - 1 &&
            Math.abs(cross.y - chip.y) <= 1,
          JSON.stringify({ chip, cross })
        );
        const broken = await brokenWords(page);
        record(
          "and no panel's title breaks inside a word there",
          broken.length === 0,
          broken.join(', ')
        );
      }
      // The page is 320 px wide by now.
      const matches = page.locator('#matches');
      await matches
        .getByRole('button', { name: /^Fields of the line/ })
        .first()
        .click();
      await matches
        .getByRole('button', { name: 'Only this request' })
        .waitFor();
      const cut = await matches.evaluate(panel => {
        const { right } = panel.getBoundingClientRect();
        return [...panel.querySelectorAll('tbody td, tbody td *')]
          .filter(node => node.getBoundingClientRect().right > right + 1)
          .map(node => node.textContent.trim().slice(0, 40));
      });
      record(
        'a line and its fields fit the narrowest phone',
        cut.length === 0,
        [...new Set(cut)].slice(0, 5).join(' | ')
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
