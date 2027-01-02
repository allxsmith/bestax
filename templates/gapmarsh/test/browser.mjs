/**
 * Gapmarsh's map, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test gapmarsh`): a gate closes
 * from the map and from the list and says what's left, the right three leave
 * no way in, a place hands its gate over and takes it back, the search opens
 * what it names, and no page runs past the window.
 *
 * The runner hands in Playwright and the build. Each scenario runs in
 * Chromium and in WebKit.
 */
/* global document, innerWidth, window */

/** Whether `test` comes true within some seconds. */
async function comes(test, seconds = 8) {
  for (let tries = 0; tries < seconds * 10; tries += 1) {
    if (await test()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

const open = async (browser, address, options = {}) => {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...options,
  });
  await page.goto(address);
  await page.locator('main h1').waitFor();
  return page;
};

const text = (page, where) => page.locator(where).first().innerText();
const heading = async page =>
  (await text(page, 'main h1')).replace(/\s+/g, ' ');
const reads = (page, words) =>
  comes(async () => (await heading(page)) === words);
const heard = (page, words) =>
  comes(
    async () =>
      (await page.getByRole('status').filter({ hasText: words }).count()) > 0
  );

/** Makes the made-up scanner fail or take its time, or neither. */
const turn = (page, mood = '') =>
  page.evaluate(
    now => window.localStorage.setItem('gapmarsh-inventory', now),
    mood
  );

/** The name of what has the focus, or its words. */
const focused = page =>
  page.evaluate(() => {
    const { activeElement: held } = document;
    return held?.getAttribute('aria-label') ?? held?.textContent?.trim();
  });

const gateOn = (page, id) => page.locator(`.fen [data-gate="${id}"]`);
const inList = (page, name) => page.locator('.gate-row', { hasText: name });
const isClosed = async gate =>
  (await gate.getAttribute('aria-pressed')) === 'true';

const HARBORS = 'Put the harbors behind their own gate';

/** What the notice covers as each link and button of the page gets the focus. */
const covered = notice =>
  notice.evaluate(async one => {
    const found = [];
    for (const each of [
      ...document.querySelectorAll('main :is(a, button)'),
    ].toReversed()) {
      each.focus();
      await new Promise(resolve => window.requestAnimationFrame(resolve));
      if (each.getBoundingClientRect().top < one.getBoundingClientRect().bottom)
        found.push(each.textContent);
    }
    return found;
  });

/**
 * Gives the window a new size, once the page has drawn for it: a button that
 * a phone draws in another place would lose a key pressed any sooner.
 */
const resize = async (page, width, height) => {
  await page.setViewportSize({ width, height });
  await page.waitForFunction(now => window.innerWidth === now, width);
  await page.evaluate(
    () =>
      new Promise(resolve =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(resolve)
        )
      )
  );
};

const SCENARIOS = {
  /** A gate closes from the map or the list, and the page says what's left. */
  async 'closes-gates'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    expect(
      'there are 17 ways in',
      (await heading(page)) === '17 ways in to the data',
      { heading: await heading(page) }
    );
    const cuts = () => page.locator('.gate-cut strong').allInnerTexts();
    expect(
      'each gate says what it would cut',
      (await cuts()).join() === '8,5,4,4,4,0',
      { cuts: await cuts() }
    );
    await gateOn(page, 'harbors').focus();
    await page.keyboard.press('Space');
    expect(
      'closing one on the map takes its ways',
      await reads(page, 'One gate closed, 8 of 17 ways in gone'),
      { heading: await heading(page) }
    );
    expect(
      'a screen reader hears it',
      await heard(page, 'One gate closed, 8 of 17 ways in gone.')
    );
    expect(
      'the focus stays on the gate, and it’s closed in the list too',
      (await page.evaluate(() => document.activeElement?.dataset.gate)) ===
        'harbors' && (await isClosed(inList(page, HARBORS)))
    );
    expect(
      'the others’ numbers follow',
      (await cuts()).join() === '8,5,4,0,0,0',
      { cuts: await cuts() }
    );
    await inList(page, 'freight desk').press('Enter');
    await inList(page, 'build server').press('Enter');
    expect(
      'the right three leave none',
      await reads(page, 'No way in to the data')
    );
    expect(
      'the page still counts the doors that are open',
      (await text(page, '.page-head .lead')) ===
        'Every way to the data is under water. Three doors outside are still open, but they lead no further than the ports network and the boat network.',
      { says: await text(page, '.page-head .lead') }
    );
    const label = await page
      .locator('.fen svg')
      .first()
      .getAttribute('aria-label');
    expect(
      'and the map says so in words',
      label.startsWith('A map of 12 places, with 0 ways in') &&
        label.endsWith('Cargo lists can’t be reached.'),
      { label }
    );
    await page.reload();
    expect(
      'they’re still closed after a reload',
      await reads(page, 'No way in to the data')
    );
    await page.getByRole('link', { name: 'Every way in' }).click();
    expect(
      'the list of ways stays whole',
      (await reads(page, 'Every way in, step by step')) &&
        (await page.locator('.routes > li').count()) === 17
    );
    await page.goto(`${app}/`);
    await page.getByRole('button', { name: 'Open them again' }).press('Enter');
    expect(
      'one press opens them all',
      await reads(page, '17 ways in to the data')
    );
    expect(
      'and the focus goes to the map',
      await comes(async () => (await focused(page)) === 'The map'),
      { focus: await focused(page) }
    );
    for (const gate of await page.locator('.gate-row').all())
      await gate.press('Space');
    expect(
      'with every gate closed, every door is too',
      (await text(page, '.page-head .lead')).endsWith(
        'So is every door outside.'
      ),
      { says: await text(page, '.page-head .lead') }
    );
    await page.close();
  },

  /** The order to close things in, and the sums under it. */
  async 'says-what-to-close-first'({ browser, app, expect }) {
    const page = await open(browser, `${app}/first`);
    expect(
      'three do it',
      (await heading(page)) ===
        'Close three, and nothing drawn leads to the data'
    );
    const counts = (await page.locator('.step-count').allInnerTexts()).map(
      one => one.match(/\d+/g).join()
    );
    expect('17, 9, 4, none', counts.join(' ') === '17,9 9,4 4,0', { counts });
    expect(
      'in 46 hours',
      (await text(page, '.heading-1 + .lead')).startsWith('About 46 hours')
    );
    await page.close();
  },

  /** A place hands its gate to the team, and tries it on the map. */
  async 'hands-a-gate-over'({ browser, app, expect }) {
    const page = await open(browser, `${app}/ways`);
    await page.getByRole('link', { name: 'Build server' }).first().click();
    expect('a way opens its door’s page', await reads(page, 'Build server'));
    expect(
      'which counts the ways that pass',
      (await text(page, '.count')) === '4 ways in pass through here'
    );
    await page.getByRole('button', { name: 'Hand it to Platform' }).focus();
    await page.keyboard.press('Enter');
    expect('handing it over is said', await heard(page, 'Handed to Platform.'));
    expect(
      'and the same button takes it back',
      (await focused(page)) === 'Take it back from Platform',
      { focus: await focused(page) }
    );
    await page.reload();
    await page.getByText('It’s with Platform, due Apr 22.').waitFor();
    await page.getByRole('button', { name: 'Undo all your changes' }).focus();
    await page.keyboard.press('Enter');
    expect(
      'undoing every change takes it back too',
      await comes(
        async () =>
          (await page
            .getByRole('button', { name: 'Hand it to Platform' })
            .count()) === 1
      )
    );
    expect(
      'and the focus goes to the page’s content',
      await comes(() =>
        page.evaluate(() => document.activeElement?.id === 'main')
      )
    );
    await page.getByRole('link', { name: 'Try it on the map' }).press('Enter');
    expect(
      'trying it opens the map with the gate closed',
      (await reads(page, 'One gate closed, 4 of 17 ways in gone')) &&
        (await isClosed(gateOn(page, 'F-116')))
    );
    expect(
      'and the focus on it',
      await comes(
        async () =>
          (await page.evaluate(() => document.activeElement?.dataset.gate)) ===
          'F-116'
      )
    );
    await page.getByRole('link', { name: 'What to close first' }).click();
    await page.locator('.steps').waitFor();
    await page.goBack();
    await reads(page, 'One gate closed, 4 of 17 ways in gone');
    await page.waitForTimeout(300);
    expect(
      'coming back leaves the focus alone',
      (await page.evaluate(() => document.activeElement?.dataset.gate)) !==
        'F-116'
    );
    await page.close();
  },

  /** Every place has a page of its own, and nothing else does. */
  async 'opens-every-place'({ browser, app, expect }) {
    const page = await browser.newPage();
    for (const [id, name, says] of [
      ['gate-test', 'Gate test server', '4 ways in pass through here'],
      ['screens', 'Screen editor', '4 ways in pass through here'],
      ['freight', 'Freight desk', '5 ways in pass through here'],
      ['tracker', 'Old boat tracker', 'It leads to no data that we know'],
      ['ports', 'Ports network', '8 ways in pass through here'],
      ['staff', 'Staff network', '16 ways in pass through here'],
      ['boats', 'Boat network', 'It leads to no data that we know'],
      ['cargo', 'Cargo lists', '5 ways in lead here'],
    ]) {
      await page.goto(`${app}/places/${id}`);
      await reads(page, name);
      expect(
        `${name} says what passes it`,
        (await heading(page)) === name && (await text(page, '.count')) === says,
        { heading: await heading(page), count: await text(page, '.count') }
      );
    }
    await page.goto(`${app}/places/payments`);
    await reads(page, 'Payments');
    const rows = (await page.locator('.routes > li').allInnerTexts()).map(one =>
      one.replace(/\s+/g, ' ')
    );
    expect(
      'Payments lists its ways, the shortest first, with their findings',
      rows.join('; ') ===
        'Build server Staff network F-116; Freight desk Staff network F-123; Gate test server Ports network Staff network F-119; Screen editor Ports network Staff network F-126',
      { rows }
    );
    await page.goto(`${app}/places/staff`);
    await reads(page, 'Staff network');
    expect(
      'the staff network lists the ones that pass it, and where they end',
      (await page.locator('.routes > li').count()) === 16 &&
        (await text(page, '.routes > li')).includes('Payments')
    );
    for (const id of ['outside', 'nowhere', 'toString']) {
      await page.goto(`${app}/places/${id}`);
      expect(
        `${id} is no place here`,
        await reads(page, 'Nothing at this address')
      );
    }
    await page.close();
  },

  /** The search opens a gate by what it does. */
  async 'finds-a-gate'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('combobox').fill('second step');
    await page.keyboard.press('Enter');
    expect('it opens the gate’s place', await reads(page, 'Freight desk'), {
      heading: await heading(page),
    });
    await page.close();
  },

  /** An inventory that fails says so, and nothing that was read is lost. */
  async 'survives-a-failing-inventory'({ browser, app, expect }) {
    const page = await open(browser, `${app}/places/builds`);
    const hand = page.getByRole('button', { name: 'Hand it to Platform' });
    await turn(page, 'down');
    await hand.press('Enter');
    const notice = page.getByRole('alert');
    expect(
      'a change it didn’t take is told',
      (await comes(async () => (await notice.count()) === 1)) &&
        (await notice.innerText()).startsWith(
          'The inventory didn’t take all of that.'
        )
    );
    await notice.evaluate(one => one.setAttribute('data-told', ''));
    await hand.press('Enter');
    expect(
      'a second one is told again',
      await comes(
        async () =>
          (await notice.count()) === 1 &&
          (await notice.getAttribute('data-told')) === null
      )
    );
    await resize(page, 390, 640);
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight)
    );
    expect(
      'on a phone it’s in view from the foot of the page',
      await notice.evaluate(one => {
        const { top, bottom } = one.getBoundingClientRect();
        return window.scrollY > 0 && top >= 0 && bottom <= window.innerHeight;
      })
    );
    const under = await covered(notice);
    expect('and covers nothing that gets the focus', under.length === 0, {
      under,
    });
    await resize(page, 1440, 900);
    expect(
      'and the page stays, as it was',
      (await heading(page)) === 'Build server' && (await hand.count()) === 1
    );
    await turn(page);
    await hand.press('Enter');
    expect(
      'once it’s back, the change goes through and the notice leaves',
      (await heard(page, 'Handed to Platform.')) &&
        (await comes(async () => (await notice.count()) === 0))
    );
    await turn(page, 'down');
    await page
      .getByRole('button', { name: 'Take it back from Platform' })
      .press('Enter');
    await comes(async () => (await notice.count()) === 1);
    await turn(page);
    await page.getByRole('link', { name: 'Every way in' }).press('Enter');
    await reads(page, 'Every way in, step by step');
    expect(
      'the next page asks again, and leaves the notice behind',
      await comes(async () => (await notice.count()) === 0)
    );
    await turn(page, 'down');
    await page.reload();
    expect(
      'with nothing said before, the page says it didn’t answer',
      await reads(page, 'The inventory didn’t answer'),
      { heading: await heading(page) }
    );
    await page.close();
  },

  /** A change shows, even when its read was cut short by a new page. */
  async 'survives-a-slow-inventory'({ browser, app, expect }) {
    const page = await open(browser, `${app}/places/builds`);
    await turn(page, 'slow');
    await page
      .getByRole('button', { name: 'Hand it to Platform' })
      .press('Enter');
    await comes(() =>
      page.evaluate(() =>
        (window.localStorage.getItem('gapmarsh-handed') ?? '').includes('F-116')
      )
    );
    await page.getByRole('link', { name: 'Staff network' }).press('Enter');
    await reads(page, 'Staff network');
    await page
      .locator('.touches')
      .getByRole('link', { name: 'Build server' })
      .press('Enter');
    expect(
      'coming back, it’s with Platform',
      await comes(
        async () =>
          (await page.getByText('It’s with Platform, due Apr 22.').count()) ===
          1
      )
    );
    await page.close();
  },

  /** What the browser kept may be garbled. */
  async 'survives-bad-storage'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    for (const saved of ['{', '{"a":1}', '["nobody", 3]']) {
      await page.evaluate(value => {
        for (const key of ['closed', 'handed'])
          window.localStorage.setItem(`gapmarsh-${key}`, value);
      }, saved);
      await page.reload();
      expect(
        `the page opens with ${saved} kept, and nothing to undo`,
        (await reads(page, '17 ways in to the data')) &&
          (await page
            .getByRole('button', { name: 'Undo all your changes' })
            .count()) === 0,
        { heading: await heading(page) }
      );
    }
    await page.close();
  },

  /** A way sinks slowly only for a visitor who hasn't asked for less motion. */
  async 'keeps-still-when-asked'({ browser, app, expect }) {
    for (const [reducedMotion, moves] of [
      ['reduce', false],
      ['no-preference', true],
    ]) {
      const page = await open(browser, `${app}/`, { reducedMotion });
      const time = await page
        .locator('.way-planks')
        .first()
        .evaluate(one => window.getComputedStyle(one).transitionDuration);
      expect(
        `with ${reducedMotion}, it ${moves ? 'moves' : 'holds still'}`,
        time.startsWith('0.6s') === moves,
        { time }
      );
      await page.close();
    }
  },

  /** On a phone, each gate has room for a thumb of its own. */
  async 'suits-a-thumb'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`, {
      viewport: { width: 390, height: 844 },
    });
    const boxes = await page
      .locator('.fen button')
      .evaluateAll(all => all.map(one => one.getBoundingClientRect().toJSON()));
    expect(
      'six gates, 44 pixels across, and none over another',
      boxes.length === 6 &&
        boxes.every(
          (one, at) =>
            one.width >= 44 &&
            one.height >= 44 &&
            boxes.every(
              (two, other) =>
                at === other ||
                Math.abs(one.x - two.x) >= 44 ||
                Math.abs(one.y - two.y) >= 44
            )
        ),
      { boxes }
    );
    await page.close();
  },

  /** In a right-to-left page, each gate still stands on its boardwalk. */
  async 'reads-from-the-right'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const gates = () =>
      page.locator('.fen').evaluate(fen => {
        const { left } = fen.querySelector('svg').getBoundingClientRect();
        return [...fen.querySelectorAll('button')].map(
          gate => gate.getBoundingClientRect().left - left
        );
      });
    const before = await gates();
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
    });
    const after = await gates();
    expect(
      'no gate leaves its place on the drawing',
      before.length === 6 &&
        before.every((left, at) => Math.abs(left - after[at]) < 1),
      { before, after }
    );
    await page.close();
  },

  /** Nothing runs past the window, whatever its width. */
  async 'fits-the-window'({ browser, app, expect }) {
    const page = await browser.newPage();
    for (const width of [320, 390, 768, 820, 1024, 1100, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const address of ['/', '/first', '/ways', '/places/builds']) {
        await page.goto(`${app}${address}`);
        await page.locator('main h1').waitFor();
        await page.waitForTimeout(300);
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
  const app = url.replace(/\/$/, '');
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const [scenario, steps] of Object.entries(SCENARIOS)) {
        if (scenarios.length && !scenarios.includes(scenario)) continue;
        const expect = (step, ok, seen) => {
          const detail = ok || !seen ? '' : JSON.stringify(seen);
          results.push({ scenario, step: `${engine}: ${step}`, ok, detail });
          log(
            `${ok ? 'PASS' : 'FAIL'} [${engine} ${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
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
  }
  return results;
}
