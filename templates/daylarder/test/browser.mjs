/**
 * Daylarder in Chromium, against a build of its project
 * (`browser-test daylarder`): the figures agree with each other, a bar, a day
 * and a circuit open by press and by keyboard, the ovens change the plan, what
 * is picked stays in the address, the empty states have a way on, and no page
 * scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 1440];
const PAGES = [
  '/',
  '/?range=month',
  '/?day=2026-06-14&circuits=vans',
  '/circuits/cold-store',
  '/circuits/cafe?hours=above',
  '/circuits/none',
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
const near = (a, b) => Math.abs(a - b) < 0.001;

/** A figure of the ledger, by its name. */
const ledger = async (page, name) =>
  number(
    await page
      .locator('.ledger > *', { hasText: name })
      .locator('dd')
      .first()
      .innerText()
  );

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
const day = page => page.getByRole('combobox', { name: 'Day', exact: true });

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
    for (const path of [
      '/',
      '/?day=2026-06-10',
      '/?range=week',
      '/?range=month',
      '/?circuits=bakery',
    ]) {
      const page = await open(browser, url, path);
      const used = await ledger(page, 'Used');
      const sources = {
        roof: await ledger(page, 'Straight from the roof'),
        battery: await ledger(page, 'From the battery'),
        grid: await ledger(page, 'Bought from the grid'),
      };
      expect(
        `${path}: the sources add up to what was used`,
        near(used, sources.roof + sources.battery + sources.grid),
        JSON.stringify({ used, ...sources })
      );
      const circuits = await rowsOf(page, 'Power by circuit');
      const sum = column =>
        circuits.reduce((total, row) => total + number(row[column]), 0);
      expect(`${path}: so do the circuits`, near(used, sum(2)), sum(2));
      expect(
        `${path}: and what they bought`,
        near(sources.grid, sum(3)),
        sum(3)
      );
      const cost = await rowsOf(page, 'What the power cost');
      const steps = cost.map(row => number(row[1]));
      const net = steps.pop();
      expect(
        `${path}: the steps of the cost end at what is paid`,
        near(
          net,
          steps.reduce((total, step) => total + step, 0)
        ),
        `${steps} -> ${net}`
      );
      const paid = (
        await page
          .locator('.ledger > *', { hasText: 'Bought from' })
          .innerText()
      ).match(/\$[\d,.]+/)[0];
      expect(
        `${path}: the bill is the circuits'`,
        near(number(paid), sum(4)),
        paid
      );
      const flows = await rowsOf(page, 'Where the power went');
      const from = name =>
        flows
          .filter(row => row[0] === name)
          .reduce((total, row) => total + number(row[2]), 0);
      expect(
        `${path}: the grid's flows too`,
        near(from('The grid'), sources.grid),
        from('The grid')
      );
      await page.context().close();
    }
  },

  async 'every-length-of-time-agrees'({ browser, url, expect }) {
    const page = await open(browser, url);
    const go = async path => {
      await page.goto(`${url.replace(/\/$/, '')}${path}`);
      await page.getByRole('heading', { level: 1 }).waitFor();
    };
    const keys = [
      'Straight from the roof',
      'From the battery',
      'Bought from the grid',
      'Into the battery',
      'Sold to the grid',
    ];
    const figures = async () => {
      const all = {};
      for (const key of keys) all[key] = await ledger(page, key);
      return all;
    };
    const same = (one, other) => keys.every(key => near(one[key], other[key]));
    const addUp = rows =>
      Object.fromEntries(
        keys.map((key, at) => [
          key,
          rows.reduce((total, row) => total + number(row[at + 1]), 0),
        ])
      );

    // A bar's own table against the ledger, a day at a time over the week.
    const days = [
      '06-12',
      '06-13',
      '06-14',
      '06-15',
      '06-16',
      '06-17',
      '06-18',
    ];
    const byDay = [];
    for (const date of days) {
      await go(`/?day=2026-${date}`);
      const day = await figures();
      byDay.push(day);
      const halves = (await rowsOf(page, /^Power in each half hour/)).filter(
        row => !row[0].includes('planned')
      );
      expect(
        `${date}: its half hours add up to it`,
        same(addUp(halves), day),
        JSON.stringify([addUp(halves), day])
      );
    }
    for (const range of ['week', 'month']) {
      await go(`/?range=${range}`);
      const all = await figures();
      const bars = await rowsOf(page, /^Power in each of the last/);
      expect(
        `the ${range}'s days add up to it`,
        same(addUp(bars), all),
        JSON.stringify([addUp(bars), all])
      );
      expect(
        `each of the ${range}'s last seven is the day on its own`,
        bars.slice(-7).every((row, index) => same(addUp([row]), byDay[index]))
      );
    }

    // One half hour, circuit by circuit, against its bar.
    await go('/?day=2026-06-17&at=06:00');
    const bar = (await rowsOf(page, /^Power in each half hour/)).find(row =>
      row[0].startsWith('06:00')
    );
    const used = number(bar[1]) + number(bar[2]) + number(bar[3]);
    const half = await rowsOf(page, /^What drew power/);
    const drew = half.reduce((total, row) => total + number(row[2]), 0);
    expect(
      'a half hour’s circuits add up to its bar',
      near(drew, used),
      `${drew} ${used}`
    );

    // Cold store drew 1.4, 1.5, 1.7 and 1.6 in the four weeks before: 1.55.
    await go('/?day=2026-06-18&at=03:00');
    const cold = (await rowsOf(page, /^What drew power/)).find(
      cells => cells[0] === 'Cold store'
    );
    expect(
      'a usual halfway between two tenths rounds up',
      cold.at(-1) === '1.6',
      cold.at(-1)
    );
    // Every day kept is compared with the mean of the same weekday in the weeks
    // before, rounded once, and today with the same hours of it.
    const usedBy = new Map();
    for (let back = 28; back >= 0; back -= 1) {
      const date = new Date(Date.UTC(2026, 5, 18 - back))
        .toISOString()
        .slice(0, 10);
      await go(`/?day=${date}`);
      await shows(
        page.getByRole('table', { name: /^Power in each half hour/ })
      );
      const tenths = (await rowsOf(page, /^Power in each half hour/))
        .filter(row => !row[0].includes('planned'))
        .map(row =>
          row
            .slice(1, 4)
            .reduce((sum, cell) => sum + Math.round(number(cell) * 10), 0)
        );
      usedBy.set(back, tenths);
      const before = [1, 2, 3, 4]
        .map(weeks => usedBy.get(back + weeks * 7))
        .filter(Boolean);
      const says =
        (await page.locator('.ledger').innerText()).match(
          /([\d,]+) (more|less) than usual/
        ) ?? null;
      if (!before.length) {
        expect(
          `${date} has no weeks before it, and says nothing of them`,
          !says
        );
        continue;
      }
      const total = halves => halves.reduce((sum, half) => sum + half, 0);
      // In tenths, times the weeks: whole numbers until the one rounding.
      const over =
        total(tenths) * before.length -
        total(before.map(halves => total(halves.slice(0, tenths.length))));
      const size = Math.floor(
        (Math.abs(over) + 5 * before.length) / (10 * before.length)
      );
      expect(
        `${date} is compared with the exact mean of its weekday`,
        says &&
          number(says[1]) === size &&
          says[2] === (over < 0 ? 'less' : 'more'),
        `${says?.[0]}, not ${over / (10 * before.length)}`
      );
    }
    for (const range of ['week', 'month']) {
      await go(`/?range=${range}`);
      expect(
        `the ${range} makes no comparison`,
        !(await page.locator('.ledger').innerText()).includes('usual')
      );
    }

    // A circuit's hours against the overview's row for it, today included.
    for (const [id, name] of [
      ['cafe', 'Café'],
      ['cold-store', 'Cold store'],
      ['bread-ovens', 'Bread ovens'],
    ])
      for (const date of ['06-16', '06-17', '06-18']) {
        await go(`/?day=2026-${date}`);
        const row = (await rowsOf(page, 'Power by circuit')).find(
          cells => cells[0] === name
        );
        await go(`/circuits/${id}?day=2026-${date}`);
        const hours = await rowsOf(page, /^Power by hour/);
        const sum = at =>
          hours.reduce((total, cells) => total + number(cells[at]), 0);
        expect(
          `${name}, ${date}: the hours add up to the day`,
          near(sum(1), number(row[2])),
          `${sum(1)} ${row[2]}`
        );
        expect(
          `${name}, ${date}: and so does what was paid`,
          near(sum(4), number(row[4])),
          `${sum(4)} ${row[4]}`
        );
      }

    // And the circuit's two weeks against its days.
    let paid = 0;
    for (let day = 5; day <= 18; day += 1) {
      await go(`/circuits/cafe?day=2026-06-${String(day).padStart(2, '0')}`);
      paid += (await rowsOf(page, /^Power by hour/)).reduce(
        (total, cells) => total + number(cells[4]),
        0
      );
    }
    const shown = (await page.locator('.circuit-figures').innerText()).match(
      /\$[\d,.]+/
    )[0];
    expect(
      'a circuit’s two weeks are its days',
      near(number(shown), paid),
      `${shown} ${paid}`
    );
    await page.context().close();
  },

  async 'the-ovens-change-the-plan'({ browser, url, expect }) {
    const page = await open(browser, url);
    const title = page.getByRole('heading', { level: 1 });
    expect('it opens on 03:00', (await title.innerText()).includes('06:10'));
    await page.getByRole('radio', { name: '03:00' }).focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForURL(/ovens=05/);
    await shows(page.getByText('less than starting at 03:00'));
    let ring;
    expect(
      'the focus shows on the night, on a light page too',
      await until(async () => {
        ring = await page
          .getByRole('radio', { name: '05:00' })
          .evaluate(node => getComputedStyle(node).boxShadow);
        const [red, , , alpha = 1] = (ring.match(/[\d.]+/g) ?? []).map(Number);
        return red > 200 && alpha >= 0.5;
      }),
      ring
    );
    expect(
      'a later bake lasts longer on the battery',
      (await title.innerText()).includes('08:35'),
      await title.innerText()
    );
    expect(
      'and buys less',
      await page.getByText('less than starting at 03:00').isVisible()
    );
    const said = page.locator('[role="status"]', { hasText: 'Ovens on at' });
    expect(
      'a screen reader hears the new plan',
      await said.waitFor({ state: 'attached', timeout: 3000 }).then(
        () => true,
        () => false
      )
    );
    await page.reload();
    await page
      .getByRole('table', { name: 'Power by circuit' })
      .getByRole('link', { name: 'Café' })
      .click();
    await page.getByRole('heading', { level: 1, name: 'Café' }).waitFor();
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Overview' })
      .click();
    expect(
      'and so does a look at a circuit',
      await shows(page.getByText('less than starting at 03:00'))
    );
    expect('a reload keeps it', (await title.innerText()).includes('08:35'));
    await page.context().close();
  },

  async 'a-half-hour-opens-by-press-and-by-keyboard'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'it opens on 06:00',
      await heading(page, '06:00 to 06:30').isVisible()
    );
    await press(page, /^Power in each half hour/, { across: 0.5, down: 0.4 });
    await page.waitForURL(/at=/);
    const picked = new URL(page.url()).searchParams.get('at');
    expect('a pressed bar opens its half hour', /^1[12]:/.test(picked), picked);
    const after = page.getByRole('button', { name: 'The half hour after' });
    await after.focus();
    const before = await page
      .getByRole('combobox', { name: 'Half hour' })
      .inputValue();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    const now = await page
      .getByRole('combobox', { name: 'Half hour' })
      .inputValue();
    expect(
      'the arrow opens the one after',
      Number(now) === Number(before) + 1,
      `${before} ${now}`
    );
    await page.getByRole('combobox', { name: 'Half hour' }).selectOption('32');
    await heading(page, '16:00 to 16:30').waitFor();
    expect(
      'the last one is the one that just ended',
      (await after.getAttribute('aria-disabled')) === 'true'
    );
    await after.focus();
    await page.keyboard.press('Enter');
    expect(
      'and its arrow does nothing, but keeps the focus',
      (await heading(page, '16:00 to 16:30').isVisible()) &&
        (await focused(after))
    );
    await page.context().close();
  },

  async 'a-day-opens-from-the-arrows-the-list-and-a-bar'({
    browser,
    url,
    expect,
  }) {
    const page = await open(browser, url);
    // Two presses with nothing between them count as two.
    await page
      .getByRole('button', { name: 'The day before' })
      .evaluate(button => {
        button.click();
        button.click();
      });
    expect(
      'two quick presses go two days back',
      await shows(heading(page, 'Tuesday, June 16'))
    );
    await page.getByRole('button', { name: 'The day after' }).click();
    await heading(page, 'Wednesday, June 17').waitFor();
    expect('the arrow opens yesterday', page.url().includes('day=2026-06-17'));
    await day(page).selectOption({ label: 'Thu, May 21' });
    await heading(page, 'Thursday, May 21').waitFor();
    const back = page.getByRole('button', { name: 'The day before' });
    expect(
      'the first day kept has none before it',
      (await back.getAttribute('aria-disabled')) === 'true'
    );
    await page.getByRole('radio', { name: '7 days' }).click();
    await heading(page, 'The last 7 days').waitFor();
    await press(page, /^Power in each of the last 7 days/, {
      across: 0.5,
      down: 0.4,
    });
    expect(
      'a day’s bar opens it',
      await heading(page, 'Monday, June 15')
        .waitFor({ timeout: 3000 })
        .then(
          () => true,
          () => false
        ),
      page.url()
    );
    await page.getByRole('radio', { name: '28 days' }).click();
    const list = page.getByRole('combobox', { name: 'Open a day' });
    await list.focus();
    await list.selectOption({ label: 'Fri, Jun 12' });
    await heading(page, 'Friday, June 12').waitFor();
    expect(
      'a day picked from the list takes the focus with it',
      await focused(day(page))
    );
    await page.goto(
      `${url.replace(/\/$/, '')}/?day=1999-01-01&range=x&circuits=y&at=z&ovens=q`
    );
    expect(
      'an address it can’t read opens today',
      await heading(page, 'Today, half hour by half hour').isVisible()
    );
    await page.context().close();
  },

  async 'an-empty-day-has-a-way-on'({ browser, url, expect }) {
    const page = await open(browser, url, '/?day=2026-06-14');
    await page.getByRole('combobox', { name: 'Circuits' }).selectOption('vans');
    await heading(page, 'Nothing drew power here on Sunday, June 14').waitFor();
    expect(
      'no other card is left with nothing in it',
      (await heading(page, 'What it cost').count()) === 0
    );
    await page.getByRole('button', { name: 'Open Sat, Jun 13' }).click();
    await heading(page, 'Saturday, June 13').waitFor();
    expect('the day before has figures', (await ledger(page, 'Used')) > 0);
    expect('and the keyboard is still on the page', await focused(day(page)));
    await day(page).selectOption('0');
    expect(
      'today, before the vans are back, says so',
      await shows(page.getByText('Nothing drawn yet today'))
    );
    await page.context().close();
  },

  async 'a-circuit-shows-its-days'({ browser, url, expect }) {
    const page = await open(browser, url);
    await page
      .getByRole('table', { name: 'Power by circuit' })
      .getByRole('link', { name: 'Cold store' })
      .click();
    await page.getByRole('heading', { level: 1, name: 'Cold store' }).waitFor();
    expect(
      'it keeps the day it was opened from',
      page.url().includes('day=2026-06-18')
    );
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Circuits' })
      .click();
    await heading(page, 'Tuesday, June 16').waitFor();
    await press(page, 'Power in every hour for two weeks', {
      across: 0.5,
      down: 0.05,
    });
    expect(
      'a press on the grid opens its day',
      await heading(page, 'Friday, June 5')
        .waitFor({ timeout: 3000 })
        .then(
          () => true,
          () => false
        ),
      page.url()
    );
    await page
      .getByRole('button', { name: /^Tue, Jun 9, 18:00 to 21:00/ })
      .click();
    await heading(page, 'Tuesday, June 9').waitFor();
    await page.getByRole('radio', { name: 'Above usual' }).click();
    const hours = page
      .getByRole('table', { name: /^Power by hour/ })
      .locator('tbody tr');
    await hours.nth(3).waitFor({ state: 'detached' });
    const above = await rowsOf(page, 'Power by hour on Tuesday, June 9');
    expect(
      'only the hours above usual are left',
      above.length === 3,
      above.length
    );
    const all = (await page.locator('.circuit-figures').innerText()).match(
      /Hours above usual\s+(\d+)/
    )[1];
    expect('the page counts them all', all === '9', all);
    await day(page).selectOption({ label: 'Today' });
    await heading(page, 'Thursday, June 18').waitFor();
    expect(
      'with the filter on, today doesn’t say its last hour is in the table',
      (await shows(page.getByText(/^The hour still going joins the charts/))) &&
        !(await page.getByText(/is in the table so far/).count())
    );
    await page.getByRole('radio', { name: 'All hours' }).click();
    expect(
      'and without it, it says so',
      await shows(page.getByText(/is in the table so far/))
    );
    expect(
      'and the hour is there',
      (await rowsOf(page, /^Power by hour/)).at(-1)[0] === '16:00 to 16:30'
    );
    await page.getByRole('radio', { name: 'Above usual' }).click();
    await day(page).selectOption({ label: 'Mon, Jun 8' });
    await heading(page, 'No hour was above usual').waitFor();
    await page.getByRole('button', { name: 'Show all hours' }).click();
    await hours.nth(23).waitFor();
    expect(
      'a day’s hours are all there',
      (await rowsOf(page, 'Power by hour on Monday, June 8')).length === 24
    );
    expect(
      'and the focus is on the choice it made',
      await focused(page.getByRole('radio', { name: 'All hours' }))
    );
    const region = page.getByRole('region', {
      name: 'The hours of Monday, June 8',
    });
    await region.focus();
    await page.keyboard.press('End');
    await page.waitForTimeout(400);
    expect(
      'the hours scroll by keyboard',
      await region.evaluate(node => node.scrollTop > 0)
    );
    await page
      .getByRole('combobox', { name: 'Circuit', exact: true })
      .selectOption('pottery-kiln');
    await page
      .getByRole('heading', { level: 1, name: 'Pottery kiln' })
      .waitFor();
    expect(
      'the tab has the circuit’s name',
      (await page.title()).startsWith('Pottery kiln'),
      await page.title()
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
        `${url.replace(/\/$/, '')}/?range=${way}&day=${way}&circuits=${way}&at=${way}&ovens=${way}`
      );
      expect(
        `an address with ${way} opens as if it weren't there`,
        await shows(page.getByText('Today, half hour by half hour'))
      );
    }
    await page.goto(`${url.replace(/\/$/, '')}/nowhere?ovens=04%3A00`);
    await page.getByRole('link', { name: 'Back to the overview' }).click();
    expect(
      'the way back from a wrong address keeps the ovens',
      (await shows(heading(page, 'Today, half hour by half hour'))) &&
        new URL(page.url()).searchParams.get('ovens') === '04:00',
      page.url()
    );
    await page.context().close();
  },

  async 'the-schemes'({ browser, url, expect }) {
    const page = await open(browser, url, '/', { colorScheme: 'light' });
    const lightness = place =>
      page
        .locator(place)
        .first()
        .evaluate(node => {
          const [r, g, b] = getComputedStyle(node)
            .backgroundColor.match(/[\d.]+/g)
            .map(Number);
          return (r + g + b) / 3;
        });
    expect('a light page', (await lightness('.sheet')) > 200);
    expect('with a night over it', (await lightness('.tonight')) < 80);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await page.waitForTimeout(400);
    expect(
      'turns dark',
      (await lightness('.sheet')) < 60,
      await lightness('.sheet')
    );
    await page.reload();
    expect('and stays dark', (await lightness('.sheet')) < 60);
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`daylarder: ${name}`);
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
