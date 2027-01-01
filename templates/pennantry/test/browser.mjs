/**
 * Pennantry in Chromium, against a build of its project
 * (`browser-test pennantry`): the figures agree with each other, moving money
 * changes the estimate by press, by arrow key and by typing, a week opens from
 * a chart and by keyboard, what is picked stays in the address, the empty
 * states have a way on, and no page scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 1440];
const PAGES = [
  '/',
  '/?range=month',
  '/?kind=ads&state=ended',
  '/campaigns/slow-mornings?week=10-12',
  '/campaigns/long-weekend?week=07-20',
  '/campaigns/none',
];

async function open(browser, url, path = '/', options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...options,
  });
  const page = await context.newPage();
  await page.goto(`${url.replace(/\/$/, '')}${path}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

const number = text => Number(text.replace(/[^\d.−-]/g, '').replace('−', '-'));
/** The body rows of the table with this name, each cell's text. */
const rowsOf = (page, name) =>
  page
    .getByRole('table', { name })
    .locator('tbody tr')
    .evaluateAll(rows =>
      rows.map(row => [...row.cells].map(cell => cell.textContent.trim()))
    );

const heading = (page, name) =>
  page.getByRole('heading', { name, exact: true });
/** Whether it holds within a few seconds: the page follows its address a moment later. */
async function until(check) {
  for (let tries = 0; tries < 50; tries += 1) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}
/** Whether it takes the keyboard's focus. */
const focused = locator =>
  until(() => locator.evaluate(node => node === document.activeElement));
/** Whether it comes on show, given a moment. */
const shows = locator =>
  locator.waitFor({ timeout: 5000 }).then(
    () => true,
    () => false
  );

/**
 * Presses a place in a chart, once it's drawn and stays where it is: the fonts
 * can still move the page under it as it opens.
 */
async function press(page, chart, place) {
  const plot = page
    .getByRole('figure', { name: chart })
    .locator('svg.recharts-surface')
    .last();
  await plot.locator('path, rect').first().waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  await plot.scrollIntoViewIfNeeded();
  let box = await plot.boundingBox();
  for (let tries = 0; tries < 20; tries += 1) {
    await page.waitForTimeout(100);
    const next = await plot.boundingBox();
    if (JSON.stringify(next) === JSON.stringify(box)) break;
    box = next;
  }
  const at = [
    box.x + box.width * place.across,
    box.y + box.height * place.down,
  ];
  await page.mouse.move(...at);
  await page.mouse.click(...at);
}

const SCENARIOS = {
  async 'every-page-keeps-its-width'({ browser, url, expect }) {
    for (const width of WIDTHS)
      for (const path of PAGES) {
        const page = await open(browser, url, path, {
          viewport: { width, height: 900 },
        });
        await page.waitForTimeout(300);
        const size = await page.evaluate(() => ({
          wide: document.documentElement.scrollWidth - window.innerWidth,
          // What's hidden for screen readers must not stretch the page either.
          below:
            document.documentElement.scrollHeight -
            Math.max(
              window.innerHeight,
              document.querySelector('main').getBoundingClientRect().bottom +
                window.scrollY
            ),
        }));
        expect(
          `${path} fits ${width}`,
          size.wide <= 0 && size.below <= 1,
          JSON.stringify(size)
        );
        await page.context().close();
      }
  },

  async 'the-figures-agree'({ browser, url, expect }) {
    const totals = async page =>
      Object.fromEntries(
        await page
          .locator('.totals > *')
          .evaluateAll(stats =>
            stats.map(stat => [
              stat.querySelector('dt').textContent.trim(),
              Number(
                stat.querySelector('dd').textContent.replace(/[^\d.]/g, '')
              ),
            ])
          )
      );
    for (const path of [
      '/',
      '/?range=month',
      '/?kind=outside',
      '/?state=ended',
    ]) {
      const page = await open(browser, url, path);
      const all = await totals(page);
      const net = all.Made ?? -all.Lost;
      const lanes = await page.locator('li.lane').evaluateAll(rows =>
        rows.map(row => {
          const text = place => row.querySelector(place).textContent;
          const digits = place => Number(text(place).replace(/[^\d.]/g, ''));
          const isLost = Boolean(row.querySelector('.lane-net .is-lost'));
          return {
            spent: digits('.lane-spent'),
            net: isLost ? -digits('.lane-net') : digits('.lane-net'),
          };
        })
      );
      const sum = key => lanes.reduce((total, lane) => total + lane[key], 0);
      expect(
        `${path}: the campaigns add up to what was spent`,
        sum('spent') === all.Spent,
        sum('spent')
      );
      expect(
        `${path}: and to what was made`,
        sum('net') === net,
        `${sum('net')} ${net}`
      );
      expect(
        `${path}: which is what came in less what went out`,
        all['Brought in'] - all.Spent === net,
        all
      );
      expect(
        `${path}: at $140 a booking`,
        all.Bookings * 140 === all['Brought in'],
        all
      );
      const months = await rowsOf(page, /^Money out and money in/);
      const column = at =>
        months.reduce((total, row) => total + number(row[at]), 0);
      expect(
        `${path}: the chart under them agrees`,
        column(1) === all.Spent && column(2) === all['Brought in'],
        `${column(1)} ${column(2)}`
      );
      await page.context().close();
    }
    for (const path of [
      '/campaigns/slow-mornings',
      '/campaigns/lakeside-boards',
      '/campaigns/cabin-radio',
    ]) {
      const page = await open(browser, url, path);
      const all = await totals(page);
      const ran = await rowsOf(page, /^What ran/);
      const column = at =>
        ran.reduce((total, row) => total + number(row[at]), 0);
      expect(
        `${path}: what ran adds up to its bookings`,
        column(2) === all.Bookings,
        column(2)
      );
      expect(`${path}: and to its spend`, column(3) === all.Spent, column(3));
      await page.context().close();
    }
  },

  async 'money-moves'({ browser, url, expect }) {
    const page = await open(browser, url);
    const words = page.locator('.decision-words').first();
    const says = text =>
      until(async () => (await words.innerText()).includes(text));
    const input = name =>
      page.getByRole('spinbutton', {
        name: `Dollars for ${name}, October 19 to 31`,
      });
    expect('the plan brings 185', await says('185 bookings'));
    const brings = () =>
      page
        .locator('.lane-brings')
        .evaluateAll(cells =>
          cells.reduce(
            (total, cell) =>
              total + Number(cell.textContent.replace(/\D/g, '')),
            0
          )
        );
    expect(
      'which is its rows added up',
      (await brings()) === 185,
      await brings()
    );
    expect(
      'there is nothing left to give',
      await page
        .getByRole('button', { name: 'Give $100 to Harvest Letters' })
        .isDisabled()
    );

    await page
      .getByRole('button', { name: 'Take $100 from Lakeside Boards' })
      .click();
    expect(
      'what is taken waits to be placed',
      await shows(page.getByText('$100 not placed yet', { exact: true }))
    );
    await page
      .getByRole('button', { name: 'Give $100 to Harvest Letters' })
      .click();
    expect(
      'and goes where it is given',
      await until(
        async () => (await input('Harvest Letters').inputValue()) === '900'
      )
    );
    expect(
      'all of it is placed again',
      await shows(page.getByText('All $12,000 is placed', { exact: true }))
    );

    await input('Lakeside Boards').focus();
    await page.keyboard.press('ArrowDown');
    expect(
      'an arrow key takes $100',
      await until(
        async () => (await input('Lakeside Boards').inputValue()) === '1500'
      )
    );
    await input('Lakeside Boards').selectText();
    await page.keyboard.type('1250');
    expect(
      'a typed sum is kept as typed',
      await until(
        async () =>
          (await input('Lakeside Boards').inputValue()) === '1250' &&
          page.url().includes('-1250-')
      ),
      page.url()
    );
    expect(
      'and what it frees is counted',
      await shows(page.getByText('$350 not placed yet', { exact: true }))
    );

    const better = page.getByRole('button', { name: 'Use the better split' });
    await better.focus();
    await page.keyboard.press('Enter');
    expect('the better split brings 233', await says('233 bookings'));
    expect(
      'which is its rows added up too',
      await until(async () => (await brings()) === 233),
      await brings()
    );
    expect(
      'it gives the billboards nothing',
      (await input('Lakeside Boards').inputValue()) === '0'
    );
    expect(
      'a screen reader hears the estimate',
      await until(async () =>
        (await page.locator('[role="status"]').allInnerTexts())
          .join()
          .includes('233 bookings by October 31')
      )
    );
    const back = page.getByRole('button', {
      name: 'Go back to the plan we had',
    });
    expect('the way back is where the keyboard is', await focused(back));
    await page.reload();
    expect('a reload keeps the split', await says('233 bookings'));
    await page.getByRole('link', { name: 'Harvest Letters' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Harvest Letters' })
      .waitFor();
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Overview' })
      .click();
    expect('so does a look at a campaign', await says('233 bookings'));
    await back.click();
    expect('and it goes back', await says('185 bookings'));
    await page.goto(
      `${url.replace(/\/$/, '')}/?split=99999-0-0-0-0-0-0&range=x&kind=y&state=z`
    );
    expect(
      'an address that places too much is the plan we had',
      await says('185 bookings')
    );
    await page.context().close();
  },

  async 'the-lanes-filter'({ browser, url, expect }) {
    const page = await open(browser, url);
    const lanes = page.locator('li.lane');
    expect('eight campaigns', (await lanes.count()) === 8);
    await page.getByRole('combobox', { name: 'Kind' }).selectOption('ads');
    expect(
      'three of them ads',
      await until(async () => (await lanes.count()) === 3)
    );
    await page.getByRole('combobox', { name: 'State' }).selectOption('ended');
    expect(
      'none ended',
      await shows(page.getByText('No ended campaign of this kind'))
    );
    await page.getByRole('button', { name: 'Show every campaign' }).click();
    expect(
      'the button brings them back',
      await until(async () => (await lanes.count()) === 8)
    );
    expect(
      'and leaves the keyboard on the first list',
      await focused(page.getByRole('combobox', { name: 'Kind' }))
    );
    await page.getByRole('radio', { name: '4 weeks' }).click();
    expect(
      'four weeks go by the day',
      await shows(heading(page, 'The last four weeks, campaign by campaign'))
    );
    await page.context().close();
  },

  async 'a-week-opens'({ browser, url, expect }) {
    const page = await open(browser, url);
    await press(page, 'Slow Mornings: made or lost each week', {
      across: 0.5,
      down: 0.5,
    });
    await page
      .getByRole('heading', { level: 1, name: 'Slow Mornings' })
      .waitFor();
    expect(
      'a press on a campaign’s week opens it there',
      await shows(heading(page, 'Aug 31 to Sep 6')),
      page.url()
    );
    await page.goBack();
    await page.getByRole('link', { name: 'Cabin Radio' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Cabin Radio' })
      .waitFor();
    expect(
      'its name opens the whole season',
      await shows(heading(page, 'The whole season'))
    );

    await press(page, 'Cabin Radio: made or lost each week', {
      across: 0.55,
      down: 0.5,
    });
    expect(
      'a press on its chart picks a week',
      await until(() => page.url().includes('week=')),
      page.url()
    );
    const week = page.getByRole('combobox', { name: 'Week' });
    await week.selectOption('9');
    await heading(page, 'Sep 21 to Sep 27').waitFor();
    const after = page.getByRole('button', { name: 'The week after' });
    await after.focus();
    await page.keyboard.press('Enter');
    expect(
      'the arrow opens the one after, when it was over',
      await shows(page.getByText('Nothing ran that week'))
    );
    await page.getByRole('button', { name: 'Show the whole season' }).click();
    await heading(page, 'The whole season').waitFor();
    expect(
      'and the season takes the focus back',
      await focused(page.getByRole('radio', { name: 'All' }))
    );

    await page.getByRole('radio', { name: 'Running' }).click();
    expect(
      'none of it still runs',
      await shows(page.getByText('Nothing that ran then is still running'))
    );
    await page.getByRole('button', { name: 'Show all that ran' }).click();
    expect(
      'two did',
      await until(async () => (await rowsOf(page, /^What ran/)).length === 2)
    );
    await week.selectOption('12');
    await heading(page, 'Oct 12 to Oct 18').waitFor();
    await after.focus();
    await page.keyboard.press('Enter');
    expect(
      'the last week has none after it',
      (await after.getAttribute('aria-disabled')) === 'true' &&
        (await focused(after))
    );
    await page
      .getByRole('combobox', { name: 'Campaign' })
      .selectOption('first-frost');
    expect(
      'another campaign from the list',
      await shows(page.getByRole('heading', { level: 1, name: 'First Frost' }))
    );
    expect(
      'the tab has its name',
      await until(async () => (await page.title()).startsWith('First Frost'))
    );

    await page
      .getByRole('combobox', { name: 'Campaign' })
      .selectOption('come-back-soon');
    await page
      .getByRole('heading', { level: 1, name: 'Come Back Soon' })
      .waitFor();
    expect(
      'the postcards date from their first week',
      await shows(page.getByText('Since Aug 3'))
    );
    await page
      .getByRole('combobox', { name: 'Campaign' })
      .selectOption('first-frost');
    await page
      .getByRole('heading', { level: 1, name: 'First Frost' })
      .waitFor();

    const dot = page
      .getByRole('figure', { name: 'What each week’s money brought in' })
      .locator('.recharts-scatter-symbol')
      .first();
    await dot.scrollIntoViewIfNeeded();
    // By its middle: two weeks alike can sit one over the other.
    const box = await dot.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    expect(
      'a dot opens its week',
      await until(() => page.url().includes('week=')),
      page.url()
    );
    await page.context().close();
  },

  async 'the-way-in-and-back'({ browser, url, expect }) {
    const page = await open(browser, url, '/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    const main = page.locator('main');
    expect('the skip link goes to the figures', await focused(main));
    expect(
      'and shows where the focus is',
      await main.evaluate(node => {
        const { outlineStyle, outlineWidth } = getComputedStyle(node);
        return outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2;
      })
    );
    for (const way of ['toString', 'constructor', '__proto__']) {
      await page.goto(
        `${url.replace(/\/$/, '')}/?range=${way}&kind=${way}&state=${way}&split=${way}`
      );
      expect(
        `an address with ${way} opens as if it weren't there`,
        await shows(page.getByText('The season, campaign by campaign'))
      );
    }
    await page.goto(
      `${url.replace(/\/$/, '')}/nowhere?split=800-3600-2600-2300-0-200-800`
    );
    await page.getByRole('link', { name: 'Back to the overview' }).click();
    expect(
      'the way back from a wrong address keeps the split',
      await until(() => page.url().includes('split=')),
      page.url()
    );
    await page.context().close();
  },

  async 'the-schemes'({ browser, url, expect }) {
    const page = await open(browser, url, '/', { colorScheme: 'light' });
    const lightness = () =>
      page.evaluate(() => {
        const [r, g, b] = getComputedStyle(document.body)
          .backgroundColor.match(/[\d.]+/g)
          .map(Number);
        return (r + g + b) / 3;
      });
    expect('a light page', (await lightness()) > 200);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    expect('turns dark', await until(async () => (await lightness()) < 60));
    await page.reload();
    expect('and stays dark', await until(async () => (await lightness()) < 60));
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`pennantry: ${name}`);
      const expect = (step, ok, detail) => {
        if (!ok)
          log?.(
            `  failed: ${step}${detail ? ` (${JSON.stringify(detail)})` : ''}`
          );
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      };
      try {
        await SCENARIOS[name]({ playwright, browser, url, expect });
      } catch (error) {
        log?.(`  failed: runs (${String(error).split('\n')[0]})`);
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
