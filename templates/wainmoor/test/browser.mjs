/**
 * Wainmoor's board, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test wainmoor`): moving the
 * stops changes every page alike and undoing puts back what was there, a
 * chart's bar and the name beside it open the stops they count, the list
 * says so when nothing fits, and no page runs past the window. All run in
 * Chromium.
 *
 * The runner hands in Playwright and the build.
 */
/* global document, innerWidth */

/** Whether `test` comes true within some seconds. */
async function comes(test, seconds = 6) {
  for (let tries = 0; tries < seconds * 10; tries += 1) {
    if (await test()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

const open = async (browser, address, width = 1440) => {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(address);
  await page.locator('main h1').waitFor();
  return page;
};

const heading = page => page.locator('main h1').innerText();
const found = page => page.locator('#found').innerText();
const link = (page, name) => page.getByRole('link', { name, exact: true });

/** What the page says, chart text and all, once its charts have drawn. */
async function words(page) {
  let last = '';
  await comes(async () => {
    const now = await page.locator('main').evaluate(main => main.textContent);
    const isSettled = now === last;
    last = now;
    if (!isSettled) await page.waitForTimeout(400);
    return isSettled;
  });
  return last;
}

/** The name of what has the focus, or its words. */
const focused = page =>
  page.evaluate(() => {
    const { activeElement: held } = document;
    return held?.getAttribute('aria-label') ?? held?.textContent?.trim();
  });

const rowOf = (page, van) =>
  page
    .locator('.board > tbody > tr')
    .filter({ has: page.locator(`th a[href$="/${van.toLowerCase()}"]`) })
    .innerText();

const fact = (page, label) =>
  page
    .locator('.facts > *')
    .filter({ hasText: new RegExp(`^${label}`) })
    .locator('dd')
    .innerText();

const SCENARIOS = {
  /** One press changes every page, and another puts it all back. */
  async 'moves-the-stops'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const before = await words(page);
    expect(
      'three vans finish late',
      (await heading(page)) === 'Three vans will finish late'
    );

    await page.getByRole('button', { name: 'Move the stops' }).focus();
    await page.keyboard.press('Enter');
    expect(
      'two do once the stops have moved',
      await comes(
        async () => (await heading(page)) === 'Two vans will finish late'
      )
    );
    expect(
      'the focus stays on the button, which now undoes it',
      (await focused(page)) === 'Undo the move',
      { focus: await focused(page) }
    );
    const said = page
      .getByRole('status')
      .filter({ hasText: 'Moved stops 21 and 22 from W07 to W12' });
    expect(
      'and a screen reader hears what came of it',
      await comes(async () => (await said.count()) === 1)
    );
    const [w07, w12] = [await rowOf(page, 'W07'), await rowOf(page, 'W12')];
    expect(
      'the board has both vans’ new finish',
      /\+8\s+16:58\s+2/.test(w07) && /0\s+15:38\s+0/.test(w12),
      { w07, w12 }
    );
    const after = await words(page);
    expect(
      'the risk chart counts what is left',
      after.includes('9 stops, by when') && after.includes('W07 Brackwater, 2')
    );
    expect(
      'a half hour with none left is no link',
      (await page
        .locator('a:has(> .list-tick)', { hasText: '17:30' })
        .count()) === 0 &&
        (await page.locator('.chart-tick', { hasText: '17:30' }).count()) === 1
    );

    await link(page, 'W07 Brackwater').click();
    await page.locator('h1', { hasText: 'Brackwater' }).waitFor();
    expect(
      'W07’s page has given two stops up',
      (await fact(page, 'Stops reached')) === '17 of 24' &&
        (await fact(page, 'Last stop')) === '16:58'
    );
    await link(page, 'Stops').click();
    await page.getByLabel('Van', { exact: true }).selectOption('W12');
    await page.getByLabel('Status').selectOption('to-come');
    await page.getByText('From W07, where it was stop 21').waitFor();
    expect('the list has them with W12', (await found(page)) === '4 stops', {
      found: await found(page),
    });
    await page.locator('.stops a[href$="/vans/w12"]').first().click();
    await page.locator('h1', { hasText: 'Withy Marsh' }).waitFor();
    expect(
      'and so has W12’s page',
      (await fact(page, 'Stops reached')) === '19 of 23'
    );

    await page.getByRole('button', { name: 'Undo the move' }).click();
    expect(
      'undoing on a van’s page gives them back',
      await comes(
        async () => (await fact(page, 'Stops reached')) === '19 of 21'
      )
    );
    await link(page, 'Board').first().click();
    await page.getByRole('button', { name: 'Move the stops' }).waitFor();
    expect(
      'and the board is word for word as it was',
      await comes(async () => (await words(page)) === before)
    );
    await page.close();
  },

  /** A bar, and the name beside it, open the stops the bar counts. */
  async 'opens-a-bar'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await page
      .getByRole('link', {
        name: 'List the 4 stops at risk whose hour ends at 16:00',
      })
      .focus();
    await page.keyboard.press('Enter');
    await page.locator('h1', { hasText: 'Stops' }).waitFor();
    expect(
      'a time, by the keyboard',
      (await found(page)) === '4 stops' &&
        page.url().endsWith('/stops?status=may-miss&by=16%3A00'),
      { found: await found(page), url: page.url() }
    );
    await page.goBack();
    await page.locator('.list-bar path').first().waitFor();
    await page.waitForTimeout(2000);
    const bars = page.locator('.list-bar .recharts-bar-rectangle');
    await bars.first().click();
    await page.locator('#found').waitFor();
    expect('a bar', (await found(page)) === '2 stops', {
      found: await found(page),
    });

    await page.goBack();
    await page.locator('main h1', { hasText: 'late' }).waitFor();
    await page.getByRole('radio', { name: '1 week' }).check({ force: true });
    const failed = page.getByRole('link', { name: /failed: nobody in$/ });
    const note = page.getByText(/^\d+ stops failed\./);
    const all = parseInt(await note.innerText(), 10);
    await failed.click();
    await page.locator('#found').waitFor();
    const one = parseInt(await found(page), 10);
    expect('a reason, in the period picked', one > 0 && one < all, {
      one,
      all,
      url: page.url(),
    });
    await page.getByLabel('Reason').selectOption('');
    expect(
      'and every reason is what the board counted',
      await comes(async () => parseInt(await found(page), 10) === all),
      { found: await found(page), all }
    );
    await page.close();
  },

  /** Nothing fits, and there's a way out that keeps the focus. */
  async 'narrows-the-list'({ browser, app, expect }) {
    const page = await open(
      browser,
      `${app}/stops?van=W12&status=may-miss&yard=Quay%20yard`
    );
    await page.getByText('No stop fits these filters').waitFor();
    await page.getByRole('button', { name: 'Show both yards' }).click();
    expect(
      'the yard is let go, and the focus is on the count',
      await comes(async () => (await focused(page)) === '0 stops'),
      { focus: await focused(page) }
    );
    await page.getByRole('button', { name: 'Clear filters' }).last().click();
    expect(
      'every stop is back, with the focus on the count',
      await comes(async () => (await focused(page)) === '381 stops'),
      { focus: await focused(page) }
    );
    await page.getByLabel('Status').selectOption('may-miss');
    await page.getByRole('button', { name: 'Clear filters' }).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    expect(
      'and so it is from the button above the list, by the keyboard',
      (await focused(page)) === '381 stops',
      { focus: await focused(page) }
    );
    await page.goto(`${app}/stops?status=to-come`);
    await page.locator('#found').waitFor();
    await page.waitForTimeout(300);
    expect(
      'opening a filtered list leaves the focus alone',
      await page.evaluate(() => document.activeElement === document.body)
    );
    for (const address of [
      '/stops?when=toString&van=constructor&yard=__proto__&status=valueOf&by=toString&page=toString',
      '/stops?when=4w&reason=toString&van=constructor',
    ]) {
      await page.goto(`${app}${address}`);
      await page.locator('#found').waitFor();
      expect(
        `a name every object has narrows nothing: ${address}`,
        (await found(page)) ===
          (address.includes('4w') ? '265 failed stops' : '381 stops'),
        { found: await found(page) }
      );
    }
    await page.goto(`${app}/vans/toString`);
    expect(
      'and is no van',
      (await heading(page)) === 'No page at this address'
    );
    await page.goto(`${app}/stops?van=W99&status=lost&page=900`);
    await page.locator('#found').waitFor();
    expect(
      'an address with names nobody knows narrows nothing',
      (await found(page)) === '381 stops' &&
        (await page.locator('.stops tbody tr').count()) > 0,
      {
        found: await found(page),
        rows: await page.locator('.stops tbody tr').count(),
      }
    );
    await page.goto(`${app}/vans/w12`);
    await page.getByRole('radio', { name: 'May miss' }).check({ force: true });
    expect(
      'a van with nothing at risk says so',
      await comes(
        async () =>
          (await page
            .getByText('Every stop to come is expected in its promised hour.')
            .count()) === 1
      )
    );
    await page.goto(`${app}/vans/w99`);
    expect(
      'a van the depot doesn’t have is no page',
      (await heading(page)) === 'No page at this address'
    );
    const current = () =>
      page
        .locator('.top [aria-current]')
        .evaluateAll(links =>
          links.map(
            one => `${one.textContent} ${one.getAttribute('aria-current')}`
          )
        );
    await page.goto(`${app}/vans/w07`);
    const onVan = await current();
    await page.goto(`${app}/stops`);
    const onStops = await current();
    expect(
      'the bar calls a page current only on that page',
      onVan.join() === 'Board true' && onStops.join() === 'Stops page',
      { onVan, onStops }
    );
    await page.close();
  },

  /** A yard's vans alone, and the minutes written in the cells. */
  async 'reads-the-board'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const vans = page.locator('.board > tbody > tr');
    const all = await vans.count();
    await page
      .getByRole('radio', { name: 'North yard' })
      .check({ force: true });
    const north = await vans.count();
    await page.getByRole('radio', { name: 'Quay yard' }).check({ force: true });
    const quay = await vans.count();
    expect('the yards share the vans out', north > 0 && north + quay === all, {
      all,
      north,
      quay,
    });
    const minutes = page.locator('.board-minutes');
    expect('no minutes at first', (await minutes.count()) === 0);
    await page.getByText('Show minutes').click();
    expect(
      'and then in every cell of a round',
      await comes(async () => (await minutes.count()) > quay * 10)
    );
    await page.close();
  },

  /** Nothing runs past the window, whatever its width. */
  async 'fits-the-window'({ browser, app, expect }) {
    const page = await browser.newPage();
    for (const width of [320, 390, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const address of ['/', '/vans/w07', '/stops', '/stops?when=4w']) {
        await page.goto(`${app}${address}`);
        await page.locator('main h1').waitFor();
        await page.waitForTimeout(500);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth
        );
        expect(`${address} at ${width}px`, over <= 0, { over });
      }
    }
    await page.close();
  },
};

export async function run({
  playwright,
  url,
  scenarios = [],
  log = console.log,
}) {
  const results = [];
  const browser = await playwright.chromium.launch();
  const app = url.replace(/\/$/, '');
  try {
    for (const [scenario, steps] of Object.entries(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(scenario)) continue;
      const expect = (step, ok, seen) => {
        const detail = ok || !seen ? '' : JSON.stringify(seen);
        results.push({ scenario, step, ok, detail });
        log(
          `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
        );
      };
      try {
        await steps({ browser, app, expect });
      } catch (error) {
        expect('a step threw', false, { error: String(error) });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
