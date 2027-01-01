/**
 * The cornhole league's site, in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test cornhole-league`):
 *
 *   pages-fit-the-window   every page has one h1 and is no wider than the
 *                          window, from a narrow phone to a small laptop
 *   a-phone-cuts-nothing   the players table fits its box on a phone, and a
 *                          team's opponents show their whole names, and on
 *                          a desktop its header keeps to the page's column
 *   the-numbers-agree      a match's score is the same on the schedule and on
 *                          its page, and its games end where the frames do
 *   schedule-filters       a team, a venue and the nights to come each narrow
 *                          the schedule, and nothing left says so
 *   players-table          the table sorts, searches and filters
 *   sign-up                the form names what is missing, moves focus to the
 *                          first of it, and saves a team once it is right
 *   score-entry            the page waits for a sign-in, a frame's result is
 *                          worked out from its bags, and a saved frame lasts
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, window */

const PUBLIC = [
  '/',
  '/standings',
  '/schedule',
  '/schedule/week-10-bag-dads-slide-rules',
  '/teams',
  '/teams/bag-dads',
  '/players',
  '/players/dana-whitlock',
  '/playoffs',
  '/leaders',
  '/join',
  '/join/check',
  '/join/done',
  '/rules',
];

/** Opens `path` and waits for its heading. */
async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('main h1').first().waitFor();
}

/** Signs in as the demo's first account, once the mock API's worker answers. */
async function signIn(page, app) {
  await page.goto(`${app}/sign-in`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  // The app draws once its mock API answers, a moment after the worker takes over.
  await page.locator('h1').first().waitFor();
  const problem = await page.evaluate(async () => {
    const listed = await fetch('/api/demo/accounts');
    const [first] = listed.ok ? (await listed.json()).accounts : [];
    if (!first) return 'the demo lists no account';
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: first.email }),
    });
    return signed.ok ? null : `signing in answered ${signed.status}`;
  });
  if (problem) throw new Error(problem);
}

async function measure(page, path, width, expect) {
  const [scroll, client, headings, past] = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    return [
      root.scrollWidth,
      root.clientWidth,
      document.querySelectorAll('h1').length,
      root.scrollWidth > root.clientWidth
        ? [...document.querySelectorAll('body *')]
            .filter(
              node => node.getBoundingClientRect().right > root.clientWidth + 1
            )
            .slice(-3)
            .map(node => `${node.className}: ${node.textContent.slice(0, 40)}`)
        : [],
    ];
  });
  expect(`${path} is no wider than the window, ${width}`, scroll <= client, {
    scroll,
    client,
    past,
  });
  expect(`${path} has one h1, ${width}`, headings === 1, { headings });
}

const SCENARIOS = {
  async 'a-phone-cuts-nothing'({ browser, app, expect }) {
    const page = await browser.newPage();
    await page.setViewportSize({ width: 390, height: 900 });
    await open(page, app, '/players');
    const table = await page
      .getByRole('table', { name: 'Player stats' })
      .evaluate(node => {
        let box = node.parentElement;
        while (box && !/auto|scroll/.test(getComputedStyle(box).overflowX))
          box = box.parentElement;
        return box ? [box.scrollWidth, box.clientWidth] : [0, 0];
      });
    expect('the players table fits its box', table[0] <= table[1], { table });
    // The Team column isn't shown, but its search and its file are the same.
    await page.getByLabel('Search players').fill('corn fed');
    await page.waitForFunction(
      () => document.querySelectorAll('main tbody tr').length === 2
    );
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'CSV' }).click();
    const chunks = [];
    for await (const chunk of await (await download).createReadStream())
      chunks.push(chunk);
    const lines = chunks.join('').trim().split(/\r?\n/);
    expect(
      "a phone's file has every column and the rows shown",
      lines.length === 3 &&
        /Player,Team,Frames,Pts\/frame,In %,On %,4-bag,Win %/.test(lines[0]) &&
        lines.slice(1).every(line => line.split(',')[1] === 'Corn Fed'),
      { lines }
    );
    await open(page, app, '/teams/bag-dads');
    const cut = await page
      .locator('main .league-name-words > *')
      .evaluateAll(names =>
        names
          .filter(name => name.scrollWidth > name.clientWidth)
          .map(name => name.textContent)
      );
    expect("the opponents' names are whole", cut.length === 0, { cut });
    await page.setViewportSize({ width: 1280, height: 900 });
    const [head, last] = await page.locator('main .box').evaluateAll(boxes => {
      const edges = box => {
        const { left, right } = box.getBoundingClientRect();
        return [Math.round(left), Math.round(right)];
      };
      const [first, ...rest] = boxes;
      const cards = rest.filter(box => !first.contains(box)).map(edges);
      return [
        edges(first),
        [
          Math.min(...cards.map(card => card[0])),
          Math.max(...cards.map(card => card[1])),
        ],
      ];
    });
    expect(
      "a team's header lines up with the cards under it",
      head[0] === last[0] && head[1] === last[1],
      { head, last }
    );
    await page.close();
  },

  async 'pages-fit-the-window'({ browser, app, expect }) {
    const page = await browser.newPage();
    for (const width of [320, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of PUBLIC) {
        await open(page, app, path);
        await measure(page, path, width, expect);
      }
    }
    await signIn(page, app);
    for (const width of [320, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, app, '/admin');
      await measure(page, '/admin', width, expect);
    }
    await page.close();
  },

  async 'the-numbers-agree'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/schedule');
    const score = page
      .locator('a[href$="week-10-bag-dads-slide-rules"]')
      .first();
    const listed = await score.textContent();
    await score.click();
    await page
      .getByRole('heading', { level: 1, name: /Bag Dads vs Slide Rules/ })
      .waitFor();
    const lines = page.getByRole('table', { name: 'Score by game' });
    const games = (await lines.getByRole('row').nth(1).allInnerTexts())[0]
      .split(/\s+/)
      .filter(cell => /^\d+$/.test(cell));
    expect(
      'the schedule and the match page give the same score',
      listed.includes(`Bag Dads ${games.at(-1)}`),
      { listed, games }
    );
    const frames = page.getByRole('table', { name: 'Game 1 frames' });
    const end = await frames.getByRole('row').last().innerText();
    expect(
      "the first game's last frame is its score",
      end.trim().split(/\s+/).at(-1).startsWith(`${games[0]}–`),
      { end, games }
    );
    await page.getByRole('tab', { name: /Game 2/ }).click();
    expect(
      "a game's tab shows its frames",
      await page.getByRole('table', { name: 'Game 2 frames' }).isVisible()
    );
    await page.close();
  },

  async 'schedule-filters'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/schedule');
    const games = page.locator('.league-fixture');
    const all = await games.count();
    const team = page.getByRole('combobox', { name: 'Team' });
    await team.selectOption('bag-dads');
    const theirs = await games.allInnerTexts();
    expect(
      'a team keeps only its own matches',
      theirs.length > 0 &&
        theirs.length < all &&
        theirs.every(text => text.includes('Bag Dads')),
      { all, theirs: theirs.length }
    );
    await page.getByRole('radio', { name: 'Coming up' }).check({ force: true });
    expect(
      'the nights to come are the ones with no score',
      (await games.count()) === 1 &&
        (await page.getByRole('heading', { name: /^Playoffs/ }).count()) === 1,
      { count: await games.count() }
    );
    await page.getByRole('combobox', { name: 'Venue' }).selectOption('grange');
    expect(
      'nothing left says so',
      await page.getByText('No league nights match').isVisible()
    );
    await page.close();
  },

  async 'players-table'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/players');
    const table = page.getByRole('table', { name: 'Player stats' });
    const column = async n =>
      (await table.locator(`tbody tr > :nth-child(${n})`).allInnerTexts()).map(
        text => Number(text.trim())
      );
    const falls = values =>
      values.length > 1 &&
      values.every((v, k) => k === 0 || values[k - 1] >= v);
    const points = await column(4);
    expect('it opens on the best points per frame', falls(points), { points });
    await table.getByRole('button', { name: /4-bag/ }).click();
    const fours = await column(7);
    expect('a heading sorts by its column', falls(fours), { fours });
    await page.getByLabel('Search players').fill('tamura');
    await table.getByRole('link', { name: 'Wes Tamura' }).waitFor();
    await page.waitForFunction(
      () => document.querySelectorAll('main tbody tr').length === 1
    );
    expect('a search finds a thrower', true);
    await page.getByLabel('Search players').fill('');
    await page.getByRole('radio', { name: 'Grange' }).check({ force: true });
    await page.waitForFunction(
      () =>
        document.querySelectorAll('main tbody tr').length > 1 &&
        !document.querySelector('main tbody').innerText.includes('Bag Dads')
    );
    expect('a division leaves the other one out', true);
    await page.close();
  },

  async 'sign-up'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/join');
    const send = page.getByRole('button', { name: 'Send our sign-up' });
    await send.click();
    const alert = page.getByRole('alert');
    expect(
      'an empty form says what is missing',
      (await alert.innerText()).includes(
        'to fix before we can save your team'
      ) &&
        (await page
          .getByLabel('Team name')
          .evaluate(input => input === document.activeElement))
    );
    await page.getByLabel('Team name').fill('Bag Dads');
    // The form checks a field just after it changes, so each wait is for that.
    const taken = page.getByText('Bag Dads is already a team');
    await taken.waitFor({ timeout: 5000 }).catch(() => {});
    expect('a team already in the league is refused', await taken.isVisible());
    await page.getByLabel('Team name').fill('Bean Counters');
    await page.getByLabel("Captain's name").fill('Rosa Alvarez');
    await page.getByLabel("Captain's email").fill('rosa@example.com');
    await page.getByLabel("Partner's name").fill('Jesse Morrow');
    await page.getByLabel("Partner's email").fill('jesse@example.com');
    await page.getByLabel("Captain's phone").fill('(555) 014-2290');
    await alert
      .getByText('One thing to fix')
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    expect(
      'only the rules are left to fix',
      (await alert.getByRole('listitem').count()) === 1 &&
        (await alert.getByRole('link', { name: /read the rules/ }).count()) ===
          1,
      { alert: await alert.innerText() }
    );
    await page.getByRole('checkbox', { name: /league rules/ }).press('Space');
    await send.click();
    const done = page.getByRole('heading', {
      level: 1,
      name: "Bean Counters, you're in!",
    });
    await done.waitFor();
    await page.reload();
    await done.waitFor();
    expect('the sign-up is saved in the browser', true);
    await page.close();
  },

  async 'score-entry'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(`${app}/admin`);
    await page.waitForURL(/sign-in/);
    expect('the page waits for a sign-in', true);
    await signIn(page, app);
    await open(page, app, '/admin');
    const table = page.getByRole('table', { name: 'Game 2 frames so far' });
    const rows = () => table.locator('tbody tr').count();
    const before = await rows();
    const more = name => page.getByRole('button', { name, exact: true });
    await more('One more red bag in the hole').click();
    await more('One more red bag in the hole').click();
    await more('One more blue bag on the board').click();
    await more('Save frame').click();
    const last = await table.locator('tbody tr').last().innerText();
    expect(
      'a frame scores the difference, to the side with more',
      (await rows()) === before + 1 && /Red\s*\+5/.test(last),
      { before, last }
    );
    await page.reload();
    await table.waitFor();
    expect('a saved frame lasts a reload', (await rows()) === before + 1);
    await more('Undo last').click();
    expect('undo takes the last frame away', (await rows()) === before);
    expect(
      "a game that isn't over can't be finished",
      await page.getByRole('button', { name: 'Finish game 2' }).isDisabled()
    );
    // A fix that gives a side 21 early ends the game there.
    const fix = n => more(`Fix frame ${n}`).click();
    const four = async side => {
      const less = more(`One fewer ${side} bag on the board`);
      while (await less.isEnabled()) await less.click();
      const add = more(`One more ${side} bag in the hole`);
      while (await add.isEnabled()) await add.click();
    };
    const none = async side => {
      for (const where of ['in the hole', 'on the board']) {
        const less = more(`One fewer ${side} bag ${where}`);
        while (await less.isEnabled()) await less.click();
      }
    };
    for (const n of [1, 2]) {
      await fix(n);
      await none('red');
      await four('blue');
      await more('Save frame').click();
    }
    expect(
      'a fix that wins the game takes off the frames after it',
      (await rows()) === 2 &&
        (await page.getByText('The fix ends the game at frame 2').count()) ===
          1,
      { rows: await rows() }
    );
    // Finishing with a fix under way starts the next game clean.
    await fix(1);
    for (const captain of await page.getByRole('checkbox').all())
      await captain.press('Space');
    await more('Finish game 2').click();
    const third = page.getByRole('table', { name: 'Game 3 frames so far' });
    expect(
      'the next game starts clean, with no fix open',
      (await page.getByText('Fixing frame').count()) === 0 &&
        (await third.count()) === 0
    );
    await more('Save frame').click();
    await page.reload();
    await third.waitFor();
    expect(
      'its first frame is its first, and lasts a reload',
      (await third.locator('tbody tr').count()) === 1
    );
    await more('Start over').click();
    // A final score alone shows as a score, never as a frame.
    await page.getByText('Game scores only').click();
    await more('Save the score').click();
    expect(
      'a final score alone shows no frames, and nothing to fix',
      (await page.getByText('Nobody tracked its frames').count()) === 1 &&
        (await table.count()) === 0 &&
        (await page.getByRole('button', { name: /^Fix frame/ }).count()) === 0
    );
    await more('Enter its frames instead').click();
    await more('Save frame').click();
    await page.reload();
    await table.waitFor();
    expect('its frames can be entered instead', (await rows()) === 1);
    await page.close();
  },

  // Each browser restores a page's place in its own way, so each is tried.
  async 'back-to-a-section'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await browser.newPage({
          viewport: { width: 1000, height: 400 },
          reducedMotion: 'reduce',
        });
        /** Checks the window comes to `y` and is still there a moment later. */
        const isAt = async (step, y) => {
          const at = () => page.evaluate(() => window.scrollY);
          const near = async () => Math.abs((await at()) - y) <= 2;
          for (let i = 0; i < 100 && !(await near()); i++)
            await page.waitForTimeout(50);
          await page.waitForTimeout(300);
          expect(`${step} in ${type}`, await near(), { at: await at(), y });
        };
        const leaveAt = async (step, y) => {
          await page.evaluate(top => window.scrollTo(0, top), y);
          await isAt(step, y);
        };
        // Pressed where it is, since a mouse would scroll to it first.
        const press = async (selector, address) => {
          const found = page.locator(selector).first();
          await found.waitFor({ state: 'attached' });
          await found.evaluate(node => node.click());
          await page.waitForURL(url => url.href.endsWith(address));
          // Some browsers go to the section a moment after the address changes.
          await page.waitForTimeout(300);
        };
        await page.goto(new URL('/playoffs', app).href);
        await press('a[href$="/playoffs#where"]', '/playoffs#where');
        await page.waitForFunction(() => window.scrollY > 0);
        await page.waitForTimeout(300);
        const section = await page.evaluate(() => window.scrollY);
        expect(`the link goes to its section in ${type}`, section > 0, section);
        await leaveAt('the page is read on from there', section + 120);
        await press('a[href$="/rules"]', '/rules');
        await isAt('another page opens at its top', 0);
        await page.goBack();
        await isAt('Back returns to where the page was left', section + 120);
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`cornhole-league: ${name}`);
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
        await SCENARIOS[name]({ playwright, browser, app, expect });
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
