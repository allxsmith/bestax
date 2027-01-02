/**
 * Siftmere's alerts, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test siftmere`): a sieve
 * lifted out lets its alerts fall and says so, one put back by hand stays in
 * the bowl after a reload, a finding goes to the planner and comes back, the
 * search opens what it names, and no page runs past the window.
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
const left = page => text(page, '.tower-left .title');
const sieveOf = (page, ask) =>
  page.getByRole('switch', { name: `In your view: ${ask}` });
const heard = (page, words) =>
  comes(
    async () =>
      (await page.getByRole('status').filter({ hasText: words }).count()) > 0
  );

/** Makes the made-up scanner fail or take its time, or neither. */
const turn = (page, mood = '') =>
  page.evaluate(
    now => window.localStorage.setItem('siftmere-scanner', now),
    mood
  );

/** The name of what has the focus, or its words. */
const focused = page =>
  page.evaluate(() => {
    const { activeElement: held } = document;
    return held?.getAttribute('aria-label') ?? held?.textContent?.trim();
  });

const THIRD = 'Do we use that part?';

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
  /** Lifting a sieve lets its alerts fall, and putting it back stops them. */
  async 'lifts-a-sieve'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    expect(
      'eight of 168 need a fix',
      (await heading(page)) === '168 alerts. Eight need a fix.',
      { heading: await heading(page) }
    );
    const caught = () => page.locator('.tower-ask p strong').allInnerTexts();
    expect(
      'the four sieves caught the rest',
      (await caught()).join() === '64 no,30 no,58 no,8 no',
      { caught: await caught() }
    );
    await sieveOf(page, THIRD).focus();
    await page.keyboard.press('Space');
    expect(
      'without the third, 36 are left',
      await reads(page, '168 alerts. 36 to read.'),
      { heading: await heading(page) }
    );
    expect(
      'the next sieve catches more of them',
      (await caught()).join() === '64 no,30 no,Lifted out,38 no',
      { caught: await caught() }
    );
    expect(
      'a screen reader hears how many are left',
      await heard(page, '36 left in the bowl, with one sieve lifted out.')
    );
    expect(
      'the focus stays on the switch',
      (await focused(page)) === `In your view: ${THIRD}`
    );
    await page.reload();
    expect(
      'it’s still out after a reload',
      await reads(page, '168 alerts. 36 to read.')
    );
    await page.getByRole('link', { name: 'What they caught' }).click();
    expect('and on the next page', await reads(page, '132 caught, and why'), {
      heading: await heading(page),
    });
    await page.getByRole('link', { name: 'Packages', exact: true }).click();
    await page.getByText('33 alerts').waitFor();
    expect(
      'what matters doesn’t change with your view',
      (await text(page, '.pairs.is-names dd')) === '33 alerts, 2 that matter',
      { says: await text(page, '.pairs.is-names dd') }
    );
    await page.goto(`${app}/`);
    await page.getByRole('button', { name: 'Put the sieve back' }).click();
    expect(
      'one press puts it back',
      await comes(async () => (await left(page)) === '8 left')
    );
    expect(
      'and the focus goes to what’s in the bowl',
      await comes(async () =>
        (await focused(page)).startsWith('In the app, counted once')
      ),
      { focus: await focused(page) }
    );
    const first = 'Is it in the app we ship?';
    await sieveOf(page, first).press('Space');
    expect(
      'without the first, the others catch the same ones',
      (await comes(async () =>
        (await text(page, '.tower-left p')).includes('catch the rest')
      )) && (await left(page)) === '8 left',
      { left: await left(page) }
    );
    const asks = await page.locator('.tower-ask h2').allInnerTexts();
    await sieveOf(page, asks[3]).press('Space');
    await comes(async () => (await left(page)) === '16 left');
    expect(
      'with the last out too, it names only the noise that’s there',
      (await text(page, '.tower-left p')).endsWith(
        'The other 8 are noise: code only the inside network gets to.'
      ),
      { says: await text(page, '.tower-left p') }
    );
    await sieveOf(page, asks[3]).press('Space');
    for (const ask of asks.slice(1)) await sieveOf(page, ask).press('Space');
    expect(
      'with none of them, everything is in the bowl',
      await comes(async () => (await left(page)) === '168 left')
    );
    await page.close();
  },

  /** An alert put back by hand stays in the bowl until it's undone. */
  async 'puts-one-back'({ browser, app, expect }) {
    const page = await open(browser, `${app}/caught?sieve=called`);
    const first = page.locator('.rows tbody tr').first();
    const name = (await first.locator('strong').innerText()).trim();
    await first.getByRole('button').focus();
    await page.keyboard.press('Enter');
    expect('one fewer is caught', await reads(page, '159 caught, and why'));
    expect(
      'its row stays, says so, and its button undoes it',
      (await first.innerText()).includes('You put it back') &&
        (await focused(page)).startsWith(`Undo ${name}`),
      { focus: await focused(page) }
    );
    await page.goto(`${app}/`);
    expect(
      'it’s in the bowl after a reload',
      await reads(page, '168 alerts. 9 to read.'),
      { heading: await heading(page) }
    );
    expect(
      'and named beside it',
      (await text(page, '.tower-side')).includes(`You put back ${name} in `),
      { side: await text(page, '.tower-side') }
    );
    await page.goto(`${app}/rules`);
    await page.getByRole('button', { name: `Undo ${name}` }).focus();
    await page.keyboard.press('Enter');
    expect(
      'House rules can undo it',
      await comes(
        async () =>
          (await page.getByRole('button', { name: /^Undo / }).count()) === 0
      )
    );
    expect(
      'and the focus goes to the list',
      await comes(async () => (await focused(page)) === 'Put back by hand'),
      { focus: await focused(page) }
    );
    await page.close();
  },

  /** One fault found in several services: each copy says which it is. */
  async 'tells-copies-apart'({ browser, app, expect }) {
    const page = await open(browser, `${app}/caught?sieve=twice`);
    const names = () => page.locator('.rows tbody th strong').allInnerTexts();
    const before = await names();
    for (let at = 0; at < 12; at += 1) {
      await page.locator('.rows tbody button').nth(at).press('Enter');
      await reads(page, `${159 - at} caught, and why`);
    }
    expect(
      'no row moves when it’s put back',
      (await names()).join() === before.join(),
      { before, after: await names() }
    );
    await page.getByRole('link', { name: 'House rules' }).click();
    const undos = page.getByRole('button', { name: /^Undo .* in / });
    await undos.first().waitFor();
    const labels = await undos.evaluateAll(all =>
      all.map(one => one.getAttribute('aria-label'))
    );
    expect(
      'each has an undo with a name of its own',
      labels.length === 12 && new Set(labels).size === 12,
      { labels }
    );
    await page.close();
  },

  /** A sieve put back from its own page, and a list opened up again. */
  async 'keeps-the-focus'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await sieveOf(page, THIRD).press('Space');
    await page.goto(`${app}/caught?sieve=called`);
    await page
      .getByRole('button', { name: 'Put the sieve back' })
      .press('Enter');
    expect(
      'the focus goes to what the sieve caught',
      await comes(async () => (await focused(page)) === 'What it caught'),
      { focus: await focused(page) }
    );
    await page.goto(`${app}/packages?find=moor-font`);
    await page.getByRole('link', { name: 'Show all 66' }).press('Enter');
    expect(
      'and to the packages, once they’re all there',
      (await comes(
        async () => (await page.locator('.rows tbody tr').count()) === 14
      )) && (await comes(async () => (await focused(page)) === 'The list')),
      { focus: await focused(page) }
    );
    await page.close();
  },

  /** A scanner that fails keeps what it said before, and says so. */
  async 'survives-a-failing-scanner'({ browser, app, expect }) {
    const page = await open(browser, `${app}/caught?sieve=called`);
    const putBack = page.getByRole('button', { name: /^Put back/ }).first();
    await turn(page, 'down');
    await putBack.press('Enter');
    const notice = page.getByRole('alert');
    expect(
      'a change it didn’t take is told',
      (await comes(async () => (await notice.count()) === 1)) &&
        (await notice.innerText()).startsWith(
          'The scanner didn’t take all of that.'
        )
    );
    await notice.evaluate(one => one.setAttribute('data-told', ''));
    await putBack.press('Enter');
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
      (await heading(page)) === '160 caught, and why' &&
        (await page.locator('.rows tbody tr').count()) === 12,
      { heading: await heading(page) }
    );
    await turn(page);
    await putBack.press('Enter');
    expect(
      'once it’s back, the change goes through and the notice leaves',
      (await reads(page, '159 caught, and why')) &&
        (await comes(async () => (await notice.count()) === 0))
    );
    await turn(page, 'down');
    await page
      .getByRole('button', { name: /^Undo / })
      .first()
      .press('Enter');
    await comes(async () => (await notice.count()) === 1);
    await turn(page);
    await page.getByRole('link', { name: 'The sieves' }).press('Enter');
    await reads(page, '168 alerts. 9 to read.');
    expect(
      'the next page asks again, and leaves the notice behind',
      await comes(async () => (await notice.count()) === 0)
    );
    await turn(page, 'down');
    await page.reload();
    expect(
      'with nothing said before, the page says it didn’t answer',
      await reads(page, 'The scanner didn’t answer'),
      { heading: await heading(page) }
    );
    await page.close();
  },

  /** A change shows on the next page, even when its read was cut short. */
  async 'survives-a-slow-scanner'({ browser, app, expect }) {
    const page = await open(browser, `${app}/caught?sieve=called`);
    await turn(page, 'slow');
    await page
      .getByRole('button', { name: /^Put back/ })
      .first()
      .press('Enter');
    await comes(() =>
      page.evaluate(() =>
        (window.localStorage.getItem('siftmere-put-back') ?? '').includes('A-')
      )
    );
    // The change is made, and the read that shows it is still on its way.
    expect(
      'the page waits for the answer',
      (await heading(page)) === '160 caught, and why'
    );
    await page.getByRole('link', { name: 'The sieves' }).press('Enter');
    expect(
      'the next page has the change',
      await reads(page, '168 alerts. 9 to read.'),
      { heading: await heading(page) }
    );
    await page.close();
  },

  /** A list shows more until there's none, and keeps the focus. */
  async 'shows-more'({ browser, app, expect }) {
    const page = await open(browser, `${app}/caught?sieve=twice`);
    const rows = page.locator('.rows tbody tr');
    expect('twelve at first', (await rows.count()) === 12);
    const more = page.getByRole('button', { name: 'Show more' });
    await more.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    expect(
      'then all 30',
      await comes(async () => (await rows.count()) === 30),
      { rows: await rows.count() }
    );
    expect(
      'the focus is on the line that says so',
      (await focused(page)) === 'All 30.',
      { focus: await focused(page) }
    );
    await page.close();
  },

  /** A finding says how it passed each sieve, and goes to the planner. */
  async 'sends-a-finding'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await page.getByRole('link', { name: 'tidewire' }).click();
    expect(
      'its card opens it',
      await reads(page, 'tidewire follows links it shouldn’t')
    );
    const answers = await page.locator('.answers dd').allInnerTexts();
    expect(
      'it answers yes four times',
      answers.length === 4 && answers.every(one => one.startsWith('Yes')),
      { answers }
    );
    await page.getByRole('button', { name: 'Send it to Darnwick' }).focus();
    await page.keyboard.press('Enter');
    expect(
      'sending it says who has it now',
      await heard(page, 'Payments will see it in their plan, due Apr 29.')
    );
    expect(
      'and the same button takes it back',
      (await focused(page)) === 'Take it back from Darnwick'
    );
    await page.reload();
    await page
      .getByRole('button', { name: 'Take it back from Darnwick' })
      .waitFor();
    await page.getByRole('button', { name: 'Undo all your changes' }).focus();
    await page.keyboard.press('Enter');
    expect(
      'undoing every change takes it back too',
      await comes(
        async () =>
          (await page
            .getByRole('button', { name: 'Send it to Darnwick' })
            .count()) === 1
      )
    );
    expect(
      'and the focus goes to the page’s content',
      await comes(() =>
        page.evaluate(() => document.activeElement?.id === 'main')
      )
    );
    await page.goto(`${app}/alerts/F-144`);
    await page.locator('main h1').waitFor();
    const no = await text(page, '.answers dd');
    expect(
      'the one put back by hand says which sieve caught it, and why it counts',
      no ===
        'No, only the build server holds it. But the build server can be reached from outside, so Platform put it back.',
      { no }
    );
    for (const id of ['F-999', 'F-124', 'toString']) {
      await page.goto(`${app}/alerts/${id}`);
      expect(
        `${id} is no alert here`,
        await reads(page, 'Nothing at this address')
      );
    }
    await page.close();
  },

  /** The search opens a package by name, and the list can be whole again. */
  async 'finds-a-package'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('combobox').fill('wrack-parse');
    await page.keyboard.press('Enter');
    expect(
      'it opens the packages',
      await reads(page, '66 packages, 5 at least two years behind'),
      { heading: await heading(page) }
    );
    const rows = page.locator('.rows tbody tr');
    expect(
      'with that one alone',
      (await rows.count()) === 1 &&
        (await rows.innerText()).includes('None found')
    );
    await page.getByRole('link', { name: 'Show all 66' }).click();
    expect(
      'and then the rest',
      await comes(async () => (await rows.count()) === 14)
    );
    await page.close();
  },

  /** What the browser kept may be garbled, and its storage may be shut. */
  async 'survives-bad-storage'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    for (const saved of ['{', '{"a":1}', '["nobody", 3]']) {
      await page.evaluate(value => {
        for (const key of ['lifted', 'put-back', 'sent'])
          localStorage.setItem(`siftmere-${key}`, value);
      }, saved);
      await page.reload();
      expect(
        `the page opens with ${saved} kept`,
        await reads(page, '168 alerts. Eight need a fix.'),
        { heading: await heading(page) }
      );
    }
    await page.close();
  },

  /** Stones fall only for a visitor who hasn't asked for less motion. */
  async 'keeps-still-when-asked'({ browser, app, expect }) {
    for (const [reducedMotion, name] of [
      ['reduce', 'none'],
      ['no-preference', 'fall'],
    ]) {
      const page = await open(browser, `${app}/`, { reducedMotion });
      await sieveOf(page, THIRD).press('Space');
      const stone = page.locator('.bowl .is-falling').first();
      await stone.waitFor({ state: 'attached' });
      const animation = await stone.evaluate(
        one => one.ownerDocument.defaultView.getComputedStyle(one).animationName
      );
      expect(
        `with ${reducedMotion}, the animation is ${name}`,
        animation === name,
        {
          animation,
        }
      );
      await page.close();
    }
  },

  /** Nothing runs past the window, whatever its width. */
  async 'fits-the-window'({ browser, app, expect }) {
    const page = await browser.newPage();
    for (const width of [320, 390, 768, 820, 1024, 1100, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const address of [
        '/',
        '/caught',
        '/alerts/F-127',
        '/packages',
        '/rules',
      ]) {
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
