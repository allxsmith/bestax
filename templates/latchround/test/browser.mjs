/**
 * Latchround's floor plan, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test latchround`): a sign-in
 * lights the rooms behind it and says what's left, every finding has a page
 * that says when it was last looked at, a page shows its room on the plan, a
 * scan can be asked for and called off, and no page runs past the window.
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
    now => window.localStorage.setItem('latchround-scanner', now),
    mood
  );

/** The name of what has the focus, or its words. */
const focused = page =>
  page.evaluate(() => {
    const { activeElement: held } = document;
    return held?.getAttribute('aria-label') ?? held?.textContent?.trim();
  });

const give = (page, name) => page.getByRole('switch', { name });
const plan = page => page.locator('.plan').getAttribute('aria-label');

const AS_IT_WAS = 'Last night’s scan never reached 40 of 66 pages';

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
  /** A sign-in lights the rooms behind it, and the page says what's left. */
  async 'lights-the-rooms'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    expect('it missed 40 of 66', (await heading(page)) === AS_IT_WAS, {
      heading: await heading(page),
    });
    const counts = (await page.locator('.stop-count').allInnerTexts()).map(
      one => one.match(/\d+/)[0]
    );
    expect('by what stopped it', counts.join() === '17,15,5,3', { counts });
    expect(
      'the plan says the same in words',
      (await plan(page)).includes('Your trips: 0 of 5 pages reached') &&
        (await plan(page)).includes('Help: 5 of 8 pages reached')
    );
    await give(page, 'A customer sign-in').focus();
    await page.keyboard.press('Space');
    expect(
      'a customer sign-in leaves 23',
      await reads(page, 'With a customer sign-in, it would miss 23 of 66'),
      { heading: await heading(page) }
    );
    expect(
      'a screen reader hears it',
      await heard(page, 'With a customer sign-in, it would miss 23 of 66.')
    );
    expect(
      'the customer’s rooms are lit',
      (await plan(page)).includes('Your trips: 5 of 5 pages reached')
    );
    expect(
      'and an old finding there loses its question mark',
      (await page.locator('.tag-old').allTextContents()).includes('F-124')
    );
    await page.reload();
    expect(
      'it’s still given after a reload',
      await reads(page, 'With a customer sign-in, it would miss 23 of 66')
    );
    await give(page, 'One more hour').press('Space');
    expect(
      'an hour moves the start',
      (await reads(page, 'With those two, it would miss 20 of 66')) &&
        (await text(page, '.heading-1 + .lead')) ===
          '46 reached, where last night got to 26. Tonight’s scan would start at 2:00 AM.',
      { says: await text(page, '.heading-1 + .lead') }
    );
    await give(page, 'A staff sign-in').press('Space');
    await give(page, 'A test card').press('Space');
    expect(
      'all four reach every page',
      await reads(page, 'With all four, it would reach every page we know of'),
      { heading: await heading(page) }
    );
    await page
      .getByRole('button', { name: 'Undo all your changes' })
      .press('Enter');
    expect('one press takes them all back', await reads(page, AS_IT_WAS));
    expect(
      'and the focus goes to the page’s content',
      await comes(() =>
        page.evaluate(() => document.activeElement?.id === 'main')
      )
    );
    await page.close();
  },

  /** The plan in words: every missed page, by what kept the scan out. */
  async 'lists-what-was-missed'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await give(page, 'A customer sign-in').press('Space');
    await page
      .getByRole('main')
      .getByRole('link', { name: 'Never reached' })
      .press('Enter');
    expect(
      'what you gave it changes nothing about last night',
      await reads(page, '40 pages nobody looked at'),
      { heading: await heading(page) }
    );
    expect(
      'each of the 40 is there once',
      (await page.locator('.addresses > li').count()) === 40
    );
    await page.getByRole('link', { name: /^F-139, / }).press('Enter');
    expect(
      'a finding on one opens',
      await reads(page, 'Attachments open for anyone with a link')
    );
    await page.close();
  },

  /** Every finding has a page that says when it was last looked at. */
  async 'opens-every-finding'({ browser, app, expect }) {
    const page = await browser.newPage();
    for (const [id, says, seen, missed] of [
      ['F-115', 'Still there last night', 7, 0],
      ['F-124', 'Not looked at since Apr 8', 2, 3],
      ['F-131', 'Still there last night', 8, 0],
      ['F-139', 'Not looked at since Apr 8', 6, 3],
      ['F-140', 'Still there last night', 6, 0],
      ['F-145', 'Not looked at since Apr 8', 1, 8],
    ]) {
      await page.goto(`${app}/findings/${id}`);
      await page.locator('.verdict h2').waitFor();
      const count = async word =>
        (await page.locator('.look > span').allInnerTexts()).filter(
          one => one === word
        ).length;
      const got = [
        await text(page, '.verdict h2'),
        await count('Seen'),
        await count('Not reached'),
      ];
      expect(
        `${id}: ${says}, seen ${seen} times and not reached ${missed}`,
        got.join() === [says, seen, missed].join(),
        { got }
      );
    }
    await page.goto(`${app}/findings/F-145`);
    await reads(page, 'Screen editor never signs you out');
    expect(
      'a dark one says what the scan needs, and how long it’s been',
      (await text(page, '.verdict p')) ===
        'The scan needs a staff sign-in to get here. It had one for Apr 8 only. Three scans have gone by without reaching it, so this may be fixed or it may not.',
      { says: await text(page, '.verdict p') }
    );
    for (const id of ['F-118', 'F-999', 'toString']) {
      await page.goto(`${app}/findings/${id}`);
      expect(
        `${id} isn’t a scan’s`,
        await reads(page, 'Nothing at this address')
      );
    }
    await page.close();
  },

  /** A finding shows its room on the plan, once. */
  async 'shows-a-room'({ browser, app, expect }) {
    const page = await open(browser, `${app}/findings`);
    expect(
      'three of six are in the dark',
      (await heading(page)) === 'Six findings, three in the dark'
    );
    await page
      .getByRole('link', { name: 'A booking opens for the wrong person' })
      .press('Enter');
    await reads(page, 'A booking opens for the wrong person');
    await page
      .getByRole('link', { name: 'Show it on the plan' })
      .press('Enter');
    await reads(page, AS_IT_WAS);
    expect(
      'the focus goes to the plan, which names the room',
      await comes(
        async () =>
          (await focused(page)) === 'The plan, with Your trips outlined'
      ),
      { focus: await focused(page) }
    );
    expect(
      'and the room is outlined, and on the screen',
      (await page.locator('.room-ring').count()) === 1 &&
        (await page.locator('.room-ring').evaluate(one => {
          const { top, bottom } = one.getBoundingClientRect();
          return top >= 0 && bottom <= window.innerHeight;
        }))
    );
    await page.getByRole('link', { name: 'Scans' }).click();
    await page.locator('.scans').waitFor();
    await page.goBack();
    await reads(page, AS_IT_WAS);
    await page.waitForTimeout(300);
    expect(
      'coming back leaves the focus alone',
      !(await focused(page)).startsWith('The plan')
    );
    await page.close();
  },

  /** A scan is asked for and called off, and nothing says it has run. */
  async 'asks-for-a-scan'({ browser, app, expect }) {
    const page = await open(browser, `${app}/scans`);
    expect(
      'none reached them all',
      (await heading(page)) === 'No scan has ever reached all 66'
    );
    const bars = (await page.locator('.scan-bar strong').allInnerTexts()).map(
      one => one.match(/\d+/)[0]
    );
    expect(
      'nine scans, each with how far it got',
      bars.join() === '26,26,26,63,48,48,48,43,43',
      { bars }
    );
    await page.getByRole('button', { name: 'Scan now' }).focus();
    await page.keyboard.press('Enter');
    expect('asking is said', await heard(page, 'A scan is asked for.'));
    expect(
      'and shown, with what it would still miss',
      (await text(page, '.tonight h2')) === 'A scan is asked for' &&
        (await text(page, '.tonight p')) ===
          'It starts as soon as the scanner is free. As things stand it will stop in the same four places. Give it a customer sign-in first and it gets 17 pages further.',
      { says: await text(page, '.tonight p') }
    );
    expect(
      'the same button calls it off',
      (await focused(page)) === 'Call it off',
      { focus: await focused(page) }
    );
    await page.reload();
    await page.getByRole('button', { name: 'Call it off' }).press('Enter');
    expect(
      'and it’s tonight’s again',
      (await heard(page, 'The scan is called off.')) &&
        (await text(page, '.tonight h2')) === 'Tonight, 3:00 AM'
    );
    await page.close();
  },

  /** The search opens a finding by its number, and a room on the plan. */
  async 'finds-a-room'({ browser, app, expect }) {
    const page = await open(browser, `${app}/scans`);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('combobox').fill('F-131');
    await page.keyboard.press('Enter');
    expect(
      'a number opens its finding',
      await comes(() => page.url().endsWith('/findings/F-131'))
    );
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('combobox').fill('/refund/why');
    await page.keyboard.press('Enter');
    expect(
      'an address shows its room',
      await comes(
        async () =>
          (await focused(page)) === 'The plan, with Money back outlined'
      ),
      { focus: await focused(page) }
    );
    await page.close();
  },

  /** A scanner that fails says so, and nothing that was read is lost. */
  async 'survives-a-failing-scanner'({ browser, app, expect }) {
    const page = await open(browser, `${app}/scans`);
    const ask = page.getByRole('button', { name: 'Scan now' });
    await turn(page, 'down');
    await ask.press('Enter');
    const notice = page.getByRole('alert');
    expect(
      'a change it didn’t take is told',
      (await comes(async () => (await notice.count()) === 1)) &&
        (await notice.innerText()).startsWith('The scanner didn’t take that.')
    );
    await notice.evaluate(one => one.setAttribute('data-told', ''));
    await ask.press('Enter');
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
    await resize(page, 1440, 900);
    expect(
      'and the page stays, as it was',
      (await ask.count()) === 1 &&
        (await page.locator('.scans > li').count()) === 9
    );
    await turn(page);
    await ask.press('Enter');
    expect(
      'once it’s back, the scan is asked for and the notice leaves',
      (await heard(page, 'A scan is asked for.')) &&
        (await comes(async () => (await notice.count()) === 0))
    );
    await turn(page, 'down');
    await page.getByRole('button', { name: 'Call it off' }).press('Enter');
    await comes(async () => (await notice.count()) === 1);
    await resize(page, 390, 640);
    await page.getByRole('link', { name: 'Findings' }).press('Enter');
    await reads(page, 'Six findings, three in the dark');
    expect(
      'the next page only says it may be out of date',
      await comes(async () =>
        (await notice.innerText()).startsWith('The scanner didn’t answer')
      )
    );
    const under = await covered(notice);
    expect('and covers nothing that gets the focus', under.length === 0, {
      under,
    });
    await turn(page);
    await page.getByRole('link', { name: 'Never reached' }).press('Enter');
    await reads(page, '40 pages nobody looked at');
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

  /** A change shows, even when its read was cut short by a new page. */
  async 'survives-a-slow-scanner'({ browser, app, expect }) {
    const page = await open(browser, `${app}/scans`);
    await turn(page, 'slow');
    await page.getByRole('button', { name: 'Scan now' }).press('Enter');
    await comes(() =>
      page.evaluate(() =>
        (window.localStorage.getItem('latchround-asked') ?? '').includes('scan')
      )
    );
    await page.getByRole('link', { name: 'Findings' }).press('Enter');
    await reads(page, 'Six findings, three in the dark');
    await page.getByRole('link', { name: 'Scans' }).press('Enter');
    expect(
      'coming back, it’s asked for',
      await comes(
        async () =>
          (await page.getByRole('button', { name: 'Call it off' }).count()) ===
          1
      )
    );
    await page.close();
  },

  /** A scanner that has only just been plugged in has nothing to show. */
  async 'waits-for-a-first-scan'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await turn(page, 'new');
    for (const address of ['', 'scans', 'findings/F-124']) {
      await page.goto(`${app}/${address}`);
      expect(
        `/${address} says no scan has run yet`,
        await reads(page, 'No scan has run yet'),
        { heading: await heading(page) }
      );
    }
    await page.close();
  },

  /** A website drops a page, and the finding on it stays. */
  async 'keeps-a-finding-whose-page-went'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await turn(page, 'moved');
    await page.goto(`${app}/findings/F-124`);
    await page.locator('.verdict p').waitFor();
    expect(
      'it says the page isn’t on the plan any more',
      (await text(page, '.verdict p')) ===
        'Its page isn’t on the plan any more, so no scan can look for it. Ask Booking whether it moved or went away.',
      { says: await text(page, '.verdict p') }
    );
    await page.close();
  },

  /** A website drops every page a key was for, and the key goes too. */
  async 'drops-a-key-that-stops-nothing'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const stop = page.locator('.stop', { hasText: 'Out of time' });
    await stop.getByRole('switch').press('Space');
    expect(
      'the hour is given',
      await comes(async () => /^With one more hour/.test(await heading(page))),
      { heading: await heading(page) }
    );
    await turn(page, 'moved');
    await page.reload();
    await page.locator('.stop').first().waitFor();
    const counts = await page.locator('.stop-count strong').allInnerTexts();
    expect(
      'nothing that stops no page is listed',
      (await stop.count()) === 0 &&
        counts.length === 3 &&
        !counts.includes('0'),
      { counts }
    );
    expect(
      'and the plan is back to last night’s',
      /^Last night’s scan never reached/.test(await heading(page)),
      { heading: await heading(page) }
    );
    await page.close();
  },

  /** Undoing a change made after "Show it on the plan" leaves the plan alone. */
  async 'undoes-without-a-jump'({ browser, app, expect }) {
    const page = await open(browser, `${app}/scans`);
    await page.getByRole('button', { name: 'Scan now' }).press('Enter');
    await page.getByRole('button', { name: 'Call it off' }).waitFor();
    await page.getByRole('link', { name: 'Findings' }).press('Enter');
    await page
      .getByRole('link', { name: 'A booking opens for the wrong person' })
      .press('Enter');
    await page
      .getByRole('link', { name: 'Show it on the plan' })
      .press('Enter');
    const isOnPlan = async () =>
      (await focused(page)).startsWith('The plan, with Your trips outlined');
    expect('the plan has the focus', await comes(isOnPlan));
    await page
      .getByRole('button', { name: 'Undo all your changes' })
      .press('Enter');
    expect(
      'after an undo, the page has it and not the plan',
      (await comes(() =>
        page.evaluate(() => document.activeElement.tagName === 'MAIN')
      )) && !(await comes(isOnPlan, 1)),
      { focused: await focused(page) }
    );
    await page.close();
  },

  /** What the browser kept may be garbled. */
  async 'survives-bad-storage'({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    for (const saved of ['{', '{"a":1}', '["nobody", 3]']) {
      await page.evaluate(value => {
        for (const key of ['given', 'asked'])
          window.localStorage.setItem(`latchround-${key}`, value);
      }, saved);
      await page.reload();
      expect(
        `the page opens with ${saved} kept, and nothing to undo`,
        (await reads(page, AS_IT_WAS)) &&
          (await page
            .getByRole('button', { name: 'Undo all your changes' })
            .count()) === 0,
        { heading: await heading(page) }
      );
    }
    await page.close();
  },

  /** The ring round what has the focus stands out, on yellow and in the dark. */
  async 'shows-the-focus'({ browser, app, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await open(browser, `${app}/scans`, { colorScheme });
      const ring = () =>
        page.evaluate(() => {
          const { outlineStyle, outlineColor } = window.getComputedStyle(
            document.activeElement
          );
          return `${outlineStyle} ${outlineColor}`;
        });
      await page.keyboard.press('Tab');
      for (const [name, where] of [
        ['the current page’s link', '.top-pages [aria-current]'],
        ['the button on yellow', '.tonight button'],
      ]) {
        await page.locator(where).focus();
        expect(
          `${name} has a dark ring on a ${colorScheme} page`,
          await comes(async () => (await ring()) === 'solid rgb(31, 33, 38)'),
          { ring: await ring() }
        );
      }
      await page.close();
    }
  },

  /** On the plan, no door or label covers another, or a page's tile. */
  async 'keeps-the-plan-clear'({ browser, app, expect }) {
    for (const width of [1440, 390]) {
      const page = await open(browser, `${app}/`, {
        viewport: { width, height: 844 },
      });
      for (const given of [
        [],
        ['customer'],
        ['customer', 'staff', 'card', 'hour'],
      ]) {
        await page.evaluate(
          ids =>
            window.localStorage.setItem(
              'latchround-given',
              JSON.stringify(ids)
            ),
          given
        );
        await page.reload();
        await page.locator('.plan').waitFor();
        const clashes = await page.evaluate(() => {
          const all = where =>
            [...document.querySelectorAll(where)].map(one =>
              one.getBoundingClientRect()
            );
          const isOver = (one, two) =>
            one.left < two.right - 1 &&
            two.left < one.right - 1 &&
            one.top < two.bottom - 1 &&
            two.top < one.bottom - 1;
          const signs = [...all('.door'), ...all('.tag-old rect')];
          const still = [...all('.page-tile'), ...all('.room > text')];
          return signs.flatMap((sign, at) =>
            [...signs.slice(at + 1), ...still].filter(one => isOver(sign, one))
          ).length;
        });
        expect(
          `at ${width}px with ${given.length} given, nothing overlaps`,
          clashes === 0,
          { clashes }
        );
      }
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
        '/missed',
        '/scans',
        '/findings',
        '/findings/F-124',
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
