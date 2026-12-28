/**
 * The market data in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:market-data`).
 * Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const out = (page, id) => page.locator(`#${id}`).textContent();
const num = text => Number(text.replace(/,/g, ''));
const cells = (page, cell) =>
  page.locator(`[data-cell="${cell}"]`).allTextContents();
const tickTo = (page, tick) =>
  page.waitForFunction(
    target => Number(document.getElementById('tick')?.textContent) >= target,
    tick
  );

/** A page whose clock stands at a moment, and what its calendars say. */
async function dated(browser, now, timezoneId) {
  const context = await browser.newContext({ locale: 'en-US', timezoneId });
  await context.clock.setFixedTime(new Date(now));
  const page = await context.newPage();
  const calendar = async name => {
    const part = page.locator(`[data-calendar="${name}"]`);
    return {
      days: await part.locator('[data-days]').innerText(),
      hours: (await part.locator('[data-hours]').innerText()).split('; '),
    };
  };
  return { context, page, calendar };
}

const SCENARIOS = {
  // A page loaded twice shows the same market, at the prices it was given.
  async 'the-same-market-on-every-load'({ page, url, expect }) {
    await page.goto(`${url}?every=3600000`);
    await page.locator('#tick').waitFor();
    const first = await cells(page, 'price');
    expect(
      'each coin starts at its price',
      first.join() === '4.562,182.40,0.6812,61.07,12.35,2,410.5',
      first
    );
    const changes = await cells(page, 'change');
    await page.reload();
    await page.locator('#tick').waitFor();
    expect(
      'a reload draws the same day',
      (await cells(page, 'change')).join() === changes.join(),
      changes
    );
    expect(
      'coins move their own ways',
      new Set(changes).size === changes.length,
      changes
    );
  },

  // Every span of a coin ends on its price, and the day holds it.
  async 'the-parts-agree'({ page, url, expect }) {
    await page.goto(`${url}?every=3600000`);
    await page.locator('#tick').waitFor();
    const price = await out(page, 'price');
    expect('the day closes on the price', (await out(page, 'close')) === price);
    expect('so does the hour', (await out(page, 'hour')) === price);
    expect('and the thirty days', (await out(page, 'day-close')) === price);
    expect(
      "the latest candle is the day's last",
      (await out(page, 'time')) === '23:45',
      await out(page, 'time')
    );
    expect(
      "days read as dates, to the year's end",
      (await out(page, 'first-day')) === 'Dec 2' &&
        (await out(page, 'last-day')) === 'Dec 31',
      [await out(page, 'first-day'), await out(page, 'last-day')]
    );
    const [high] = (await cells(page, 'high')).map(num);
    const [low] = (await cells(page, 'low')).map(num);
    expect(
      'the price is within the day',
      low <= num(price) && num(price) <= high,
      {
        low,
        price,
        high,
      }
    );
    const bid = num(await out(page, 'bid'));
    const ask = num(await out(page, 'ask'));
    expect(
      'the book sits either side of it',
      bid < num(price) && num(price) < ask,
      {
        bid,
        price,
        ask,
      }
    );
  },

  // The quote, a day in hours and a day in one candle cover the same hours, so
  // they open, peak and dip together, with the clock running too.
  async 'a-day-is-one-day-in-every-span'({ page, url, expect }) {
    for (const every of [3600000, 150]) {
      await page.goto(`${url}?every=${every}`);
      if (every === 150) {
        await tickTo(page, 4);
        await page.getByRole('button', { name: /Live/ }).click();
      }
      const day = await out(page, 'day');
      const ways = [
        await out(page, 'day-by-hours'),
        await out(page, 'day-whole'),
      ];
      expect(
        `the spans agree at a clock of ${every}`,
        ways.every(way => way === day),
        [day, ...ways]
      );
    }
  },

  // A step finer than the price's last decimal would put a bid on the price.
  async 'a-fine-step-stays-off-the-price'({ page, url, expect }) {
    await page.goto(`${url}?every=3600000`);
    await page.locator('#tick').waitFor();
    const price = num(await out(page, 'price'));
    const bid = num(await out(page, 'fine-bid'));
    const ask = num(await out(page, 'fine-ask'));
    expect('the book sits either side of it', bid < price && price < ask, {
      bid,
      price,
      ask,
    });
  },

  // The clock moves the prices, the parts still agree, and the switch stops
  // them.
  async 'prices-tick-and-pause'({ page, url, expect }) {
    await page.goto(`${url}?every=150`);
    await tickTo(page, 4);
    const moved = await cells(page, 'price');
    expect(
      'prices have moved',
      moved.join() !== '4.562,182.40,0.6812,61.07,12.35,2,410.5',
      moved
    );
    await page.getByRole('button', { name: /Live/ }).click();
    const price = await out(page, 'price');
    const row = (await cells(page, 'price'))[0];
    expect('the row and the detail show one price', row === price, {
      row,
      price,
    });
    expect('the candle follows it', (await out(page, 'close')) === price);
    const bid = num(await out(page, 'bid'));
    const ask = num(await out(page, 'ask'));
    expect('and the book moves with it', bid < num(price) && num(price) < ask, {
      bid,
      price,
      ask,
    });
    const tick = await out(page, 'tick');
    await page.waitForTimeout(600);
    expect('paused, nothing moves', (await out(page, 'tick')) === tick);
    expect('nor the price', (await out(page, 'price')) === price);
  },

  // A high once reached stays, a price whose moves are smaller than its last
  // decimal still drifts, and no one bids nothing.
  async 'the-edges-hold'({ page, url, expect }) {
    await page.goto(`${url}?every=40`);
    await page.locator('#tick').waitFor();
    const seen = { highs: [], lows: [], small: new Set() };
    for (let k = 0; k < 40; k++) {
      seen.highs.push((await cells(page, 'high')).map(num));
      seen.lows.push((await cells(page, 'low')).map(num));
      seen.small.add(await out(page, 'small'));
      await page.waitForTimeout(45);
    }
    const never = (list, wrong) =>
      list.every((row, k) =>
        row.every((value, coin) => k === 0 || !wrong(value, list[k - 1][coin]))
      );
    expect(
      'no high falls back',
      never(seen.highs, (now, before) => now < before)
    );
    expect(
      'no low climbs back',
      never(seen.lows, (now, before) => now > before)
    );
    expect('a four-unit price still moves', seen.small.size > 1, [
      ...seen.small,
    ]);
    expect(
      'bids stop above zero',
      Number(await out(page, 'dust-bids')) < 7 &&
        num(await out(page, 'dust-low')) > 0,
      [await out(page, 'dust-bids'), await out(page, 'dust-low')]
    );
  },

  async 'fits-a-phone'({ page, url, expect }) {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(url);
    await page.locator('#tick').waitFor();
    const [scroll, client] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect('the page does not pan sideways', scroll <= client, {
      scroll,
      client,
    });
  },

  // The calendar runs up to the visitor's own day and skips the days a market is
  // shut.
  async 'the-days-run-up-to-today'({ browser, url, expect }) {
    for (const [
      where,
      now,
      timezoneId,
      today,
      days,
      weekdays,
      hours,
      quarters,
    ] of [
      [
        'on a Sunday in a new year',
        '2027-01-03T15:20:00Z',
        'UTC',
        'Jan 3',
        'Dec 31, Jan 1, Jan 2, Jan 3',
        'Dec 29, Dec 30, Dec 31, Jan 1',
        ['Jan 2, 10 AM', 'Jan 3, 3 PM', 'Dec 31, 6 PM', 'Jan 1, 11 PM'],
        '2:45,3,3:15',
      ],
      [
        'on a Monday, over the weekend before it',
        '2027-01-11T04:30:00Z',
        'UTC',
        'Jan 11',
        'Jan 8, Jan 9, Jan 10, Jan 11',
        'Jan 6, Jan 7, Jan 8, Jan 11',
        ['Jan 9, 11 PM', 'Jan 11, 4 AM', 'Jan 7, 11 PM', 'Jan 11, 4 AM'],
        '4,4:15,4:30',
      ],
      [
        'ahead of UTC',
        '2028-02-29T11:30:00Z',
        'Pacific/Auckland',
        'Mar 1',
        'Feb 27, Feb 28, Feb 29, Mar 1',
        'Feb 25, Feb 28, Feb 29, Mar 1',
        ['Feb 28, 7 PM', 'Mar 1, 12 AM', 'Feb 28, 7 PM', 'Mar 1, 12 AM'],
        '12,12:15,12:30',
      ],
    ]) {
      const { page, calendar, context } = await dated(browser, now, timezoneId);
      await page.goto(`${url}?every=3600000`);
      const all = await calendar('every-day');
      const uneven = (await out(page, 'uneven')).split('; ');
      expect(
        `candles are named by the 15 minutes they cover, ${where}`,
        uneven.map(time => time.replace(/ [AP]M$/, '')).join() === quarters,
        uneven
      );
      const some = await calendar('weekdays');
      expect(
        `today is the visitor's, ${where}`,
        (await out(page, 'today')) === today.replace(' ', '\u00a0'),
        await out(page, 'today')
      );
      expect(`every day counts, ${where}`, all.days === days, all.days);
      expect(
        `or only the open ones, ${where}`,
        some.days === weekdays,
        some.days
      );
      const ends = [...all.hours, ...some.hours].filter((_, at) =>
        [0, 29, 30, 59].includes(at)
      );
      expect(
        `and hours follow the same days, ${where}`,
        ends.join() === hours.join(),
        ends
      );
      await context.close();
    }
  },

  // A page left open moves on at midnight, and clocks that change leave no
  // hour out and none unnamed.
  async 'the-calendar-keeps-up'({ browser, url, expect }) {
    const night = await dated(browser, '2026-12-24T23:59:00Z', 'UTC');
    await night.page.goto(`${url}?every=200`);
    const before = await night.calendar('every-day');
    await night.context.clock.setFixedTime(new Date('2026-12-25T00:01:00Z'));
    await night.page
      .locator('#today')
      .filter({ hasText: /Dec\s25/ })
      .waitFor();
    const after = await night.calendar('every-day');
    expect(
      'the last day turns at midnight, with no reload',
      before.days.endsWith('Dec 24') && after.days.endsWith('Dec 25'),
      [before.days, after.days]
    );
    await night.context.close();
    for (const [name, now, said, unsaid] of [
      [
        'an hour that comes twice names its zone',
        '2026-11-01T15:30:00Z',
        ['Nov 1, 1 AM EDT', 'Nov 1, 1 AM EST'],
        'Nov 1, 1 AM',
      ],
      [
        'an hour that was skipped is never said',
        '2027-03-14T15:30:00Z',
        ['Mar 14, 1 AM', 'Mar 14, 3 AM'],
        'Mar 14, 2 AM',
      ],
    ]) {
      const { page, calendar, context } = await dated(
        browser,
        now,
        'America/New_York'
      );
      await page.goto(`${url}?every=3600000`);
      const { hours } = await calendar('every-day');
      expect(
        name,
        said.every(time => hours.includes(time)) && !hours.includes(unsaid),
        hours
      );
      await context.close();
    }
  },

  // A move says which way in words, beside its color.
  async 'a-move-says-which-way'({ page, url, expect }) {
    await page.goto(`${url}?every=3600000`);
    await page.locator('#tick').waitFor();
    const arrows = await page
      .locator('[data-cell="change"]')
      .getByRole('img')
      .evaluateAll(icons => icons.map(icon => icon.getAttribute('aria-label')));
    expect(
      'each change has a named arrow',
      arrows.length === 6 &&
        arrows.every(name => /^(Up|Down|No change)$/.test(name)),
      arrows
    );
    const texts = await cells(page, 'change');
    expect(
      'and no minus sign beside it',
      texts.every(text => /^\s*\d+\.\d\d% today$/.test(text)),
      texts
    );
    const flat = await page
      .locator('#flat')
      .getByRole('img')
      .getAttribute('aria-label');
    expect('a fall too small to show has no way', flat === 'No change', flat);
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`market-data: ${name}`);
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      });
      const page = await context.newPage();
      // A failed check is said as it happens: the runner prints only a tally.
      const expect = (step, ok, detail) => {
        const result = {
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        };
        if (!result.ok) log?.(`  failed: ${step} ${result.detail ?? ''}`);
        results.push(result);
      };
      try {
        await SCENARIOS[name]({ browser, page, context, url, expect });
      } catch (error) {
        log?.(`  failed: ${String(error)}`);
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
