/**
 * Fennelgate's day, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test fennelgate`): asking
 * people to come later changes every page alike and undoing puts back what
 * was there, a chart's bar and the name beside it open the visits they count,
 * the list says so when nothing fits, and no page runs past the window. All
 * run in Chromium.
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
const press = (page, name) => page.getByRole('button', { name }).first();
const pick = (page, name) =>
  page.getByRole('radio', { name }).check({ force: true });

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

/** A visit's row in a list, as its cells read. */
const rowOf = (page, no) =>
  page
    .locator('.visits tbody tr')
    .filter({ has: page.locator('th', { hasText: new RegExp(`^${no}$`) }) })
    .innerText();

const SCENARIOS = {
  /** One press changes every page, and another puts it all back. */
  async 'moves-their-arrival'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const before = await words(page);
    expect(
      'the headline names who is behind',
      (await heading(page)) === 'Dr. Sorrell is 50 minutes behind'
    );
    expect(
      'and the page says once that it is no medical advice',
      before.split('medical advice').length === 2
    );

    await press(page, 'Move their arrival').focus();
    await page.keyboard.press('Enter');
    const said = page
      .getByRole('status')
      .filter({ hasText: 'visits are asked to come 40 minutes later' });
    expect(
      'a screen reader hears what came of it',
      await comes(async () => (await said.count()) === 1)
    );
    expect(
      'the focus stays on the button, which now undoes it',
      (await focused(page)) === 'Undo the move',
      { focus: await focused(page) }
    );
    const after = await words(page);
    expect(
      'the building’s chart expects fewer in the waiting room',
      before.includes('at most 9 people') && after.includes('at most 7 people')
    );
    expect(
      'and nobody is seen any later',
      (await heading(page)) === 'Dr. Sorrell is 50 minutes behind' &&
        after.includes('The last should end at 17:50')
    );

    await page.locator('.turn').first().click();
    await page.locator('h1', { hasText: 'Dr. Imke Sorrell' }).waitFor();
    const own = await rowOf(page, 93);
    expect(
      'her page has the new time and the shorter wait',
      /16:00\s*Asked to come at 16:40/.test(own) &&
        own.includes('About 16:54') &&
        own.includes('About 15 min'),
      { own }
    );
    await page.getByRole('link', { name: 'Visits', exact: true }).click();
    await page.getByLabel('Clinician', { exact: true }).selectOption('sorrell');
    await page.getByLabel('Hour booked').selectOption('16:00');
    const listed = await rowOf(page, 93);
    expect(
      'and so has the list',
      listed.includes('Asked to come at 16:40') && listed.includes('15 min'),
      { listed }
    );

    await page.locator('.visits a').first().click();
    await page.locator('h1', { hasText: 'Dr. Imke Sorrell' }).waitFor();
    await press(page, 'Undo the move').click();
    expect(
      'undoing on her page gives the long wait back',
      await comes(async () => (await rowOf(page, 93)).includes('55 min'))
    );
    await page.locator('.back').click();
    await press(page, 'Move their arrival').waitFor();
    expect(
      'and the day is word for word as it was',
      await comes(async () => (await words(page)) === before)
    );
    await page.close();
  },

  /** A bar, and the name beside it, open the visits the bar counts. */
  async 'opens-a-bar'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await page
      .getByRole('link', {
        name: 'List the no-shows booked ahead by: same day',
      })
      .focus();
    await page.keyboard.press('Enter');
    await page.locator('#found').waitFor();
    expect(
      'a name, by the keyboard',
      (await found(page)) === '23 no-shows' &&
        page.url().endsWith('/visits?when=8w&ahead=Same%20day'),
      { found: await found(page), url: page.url() }
    );
    await page.goBack();
    await page.locator('.list-bar').first().waitFor();
    await pick(page, '4 weeks');
    await page.waitForTimeout(2000);
    await page.locator('.list-bar .recharts-bar-rectangle').last().click();
    await page.locator('#found').waitFor();
    expect(
      'a bar, in the period picked',
      (await found(page)) === '25 no-shows',
      {
        found: await found(page),
      }
    );
    await page.getByLabel('Booked ahead').selectOption('');
    expect(
      'and every no-show is what the page counted',
      await comes(async () => (await found(page)) === '129 no-shows'),
      { found: await found(page) }
    );
    await page.close();
  },

  /** Nothing fits, and there's a way out that keeps the focus. */
  async 'narrows-the-list'({ browser, app, expect }) {
    const page = await open(browser, `${app}/visits?who=pellworth&hour=08:00`);
    await page.getByText('No visits before 10:00').waitFor();
    await press(page, 'Show the whole day').click();
    expect(
      'the hour is let go, and the focus is on the count',
      await comes(async () => (await focused(page)) === '17 visits'),
      { focus: await focused(page) }
    );
    await press(page, 'Clear filters').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    expect(
      'every visit is back, with the focus on the count',
      (await focused(page)) === '107 visits',
      { focus: await focused(page) }
    );
    await page
      .getByLabel('Hour booked')
      .selectOption({ label: '14:00 to 14:59' });
    const booked = await page
      .locator('.visits tbody tr')
      .evaluateAll(rows =>
        rows.map(row => row.querySelector('td')?.textContent?.slice(0, 5))
      );
    expect(
      'an hour keeps the visits booked in all of it, and no others',
      (await found(page)) === `${booked.length} visits` &&
        booked.length === 15 &&
        booked.every(at => at >= '14:00' && at <= '14:59') &&
        booked.some(at => at > '14:00'),
      { found: await found(page), booked }
    );
    await page.goto(`${app}/visits?status=to-come`);
    await page.locator('#found').waitFor();
    await page.waitForTimeout(300);
    expect(
      'opening a filtered list leaves the focus alone',
      (await found(page)) === '24 visits' &&
        (await page.evaluate(() => document.activeElement === document.body))
    );
    await page.goto(`${app}/visits?who=nobody&status=lost&page=900`);
    await page.locator('#found').waitFor();
    expect(
      'an address with names nobody knows narrows nothing',
      (await found(page)) === '107 visits' &&
        (await page.locator('.visits tbody tr').count()) > 0
    );
    for (const address of [
      '/visits?when=toString&who=constructor&status=toString&hour=__proto__&page=toString',
      '/visits?when=12w&ahead=toString&who=valueOf',
    ]) {
      await page.goto(`${app}${address}`);
      await page.locator('#found').waitFor();
      expect(
        `a name every object has narrows nothing: ${address}`,
        (await found(page)) ===
          (address.includes('12w') ? '389 no-shows' : '107 visits'),
        { found: await found(page) }
      );
    }
    await page.goto(`${app}/clinicians/toString`);
    expect(
      'and is no clinician',
      (await heading(page)) === 'No page at this address'
    );
    await page.goto(`${app}/clinicians/sorrell`);
    await pick(page, /^Did not come/);
    expect(
      'a clinician nobody has missed says so',
      await comes(
        async () =>
          (await page
            .getByText('Nobody has missed one of her visits today.')
            .count()) === 1
      )
    );
    await page.close();
  },

  /** Every clinician's page opens from the last, all the way round. */
  async 'goes-round-the-clinicians'({ browser, app, expect }) {
    const page = await open(browser, `${app}/clinicians/sorrell`);
    const names = [];
    for (let turn = 0; turn < 5; turn += 1) {
      names.push(await heading(page));
      await page.getByRole('link', { name: /^Next clinician/ }).click();
      await comes(async () => (await heading(page)) !== names.at(-1));
    }
    expect(
      'five of them, and back to the first',
      new Set(names).size === 5 && (await heading(page)) === names[0],
      { names }
    );
    const current = () =>
      page
        .locator('.top [aria-current]')
        .evaluateAll(links =>
          links.map(
            one => `${one.textContent} ${one.getAttribute('aria-current')}`
          )
        );
    const onClinician = await current();
    await page.goto(`${app}/clinicians/nobody`);
    expect(
      'one the clinic doesn’t have is no page',
      (await heading(page)) === 'No page at this address'
    );
    await page.goto(`${app}/visits`);
    const onVisits = await current();
    expect(
      'the bar calls a page current only on that page',
      onClinician.join() === 'Today true' && onVisits.join() === 'Visits page',
      { onClinician, onVisits }
    );
    await page.close();
  },

  /** Nothing runs past the window, whatever its width. */
  async 'fits-the-window'({ browser, app, expect }) {
    const page = await browser.newPage();
    for (const width of [320, 390, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const address of [
        '/',
        '/clinicians/sorrell',
        '/visits',
        '/visits?when=12w',
      ]) {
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
