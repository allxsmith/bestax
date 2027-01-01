/**
 * The youth hockey league's site, in Chromium against a build of the project,
 * by docs/scripts/part-browser-test.mjs (`browser-test youth-hockey-league`):
 *
 *   pages-fit-the-window   every page has one h1 and is no wider than the
 *                          window, from a narrow phone to a small laptop
 *   the-shot               on a phone the scene is whole, wider than it is
 *                          tall, and a click takes the shot
 *   nothing-is-cut         team names are whole on the home page and in a
 *                          pool, and a roster fits a phone up to its points
 *   the-news-has-drawings  each article shows a scene, on its card and page
 *   the-youngest-group     U10 shows no score, no table and no stats on any
 *                          of its pages, and says why
 *   players-are-children   a roster gives a first name, an initial and a
 *                          number, and no page shows a photo
 *   the-schedule-saves-as-a-calendar
 *                          the calendar file has the games, its text escaped
 *   the-group-follows      a U10 schedule leads with games to play, and the
 *                          navbar keeps to the page's age group
 *   the-numbers-agree      a game's score on the results page is its sheet's,
 *                          and a team's points are the table's
 *   registration           the form waits for a sign-in, says what to fix,
 *                          places a player by birth year, and saves
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const PUBLIC = [
  '/',
  '/teams/u12',
  '/teams/u12/kettle-bend',
  '/schedule/u12',
  '/results/u12',
  '/results/u12/game-40',
  '/standings/u12',
  '/standings/u10',
  '/rinks',
  '/tournaments',
  '/tournaments/harvest-cup',
  '/news',
  '/news/holiday-cup-schedule',
];

const FAMILY = ['/register', '/register/check', '/register/done', '/family'];

/** Whether no status region in `where` says `text` in the time it takes to. */
async function staysQuiet(where, text) {
  await new Promise(done => setTimeout(done, 400));
  return !(await where.getByRole('status').filter({ hasText: text }).count());
}

/** Leaves `field` with `bad` in it, and fills it with `good` before a word is said, as a browser fills a form. */
const leaveThenFill = async (field, bad, good) => {
  // Lets the last line go, so it can't pass for a new one.
  await field.page().waitForTimeout(1200);
  await field.evaluate(
    (input, texts) => {
      const put = text => {
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(input),
          'value'
        ).set.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      input.focus();
      put(texts[0]);
      input.blur();
      put(texts[1]);
    },
    [bad, good]
  );
};

/** Whether a status region in `where` comes to say `text`, and is then cleared. */
async function saidAloud(where, text) {
  const line = where.getByRole('status').filter({ hasText: text });
  try {
    await line.first().waitFor({ state: 'attached', timeout: 3000 });
    await line.first().waitFor({ state: 'detached', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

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

/**
 * Presses a button as a mouse does, near its top edge, and says how far the
 * page moved it between the press and the release. A line that comes as a
 * field is left would move it, and the click with it is lost.
 */
async function pressAndMeasure(button) {
  const page = button.page();
  await button.scrollIntoViewIfNeeded();
  const top = () =>
    button.evaluate(
      node =>
        node.getBoundingClientRect().top + document.scrollingElement.scrollTop
    );
  const before = await top();
  const box = await button.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 4);
  await page.mouse.down();
  await page.waitForTimeout(200);
  const moved = Math.round((await top()) - before);
  await page.mouse.up();
  return moved;
}

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    const page = await browser.newPage();
    const WIDTHS = [320, 390, 768, 1024];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of PUBLIC) {
        await open(page, app, path);
        await measure(page, path, width, expect);
      }
    }
    await signIn(page, app);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of FAMILY) {
        await open(page, app, path);
        await measure(page, path, width, expect);
      }
    }
    await page.close();
  },

  async 'the-shot'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await open(page, app, '/');
    const shot = page.getByRole('button', { name: 'Take the shot' });
    await shot.scrollIntoViewIfNeeded();
    const box = await shot.boundingBox();
    expect(
      'the scene sits whole and wide on a phone',
      box.width > box.height && box.x >= 0 && box.x + box.width <= 390,
      box
    );
    await shot.click();
    expect(
      'a click takes the shot and says so',
      (await page.getByText('The puck hits the mesh').count()) === 1
    );
    await page.setViewportSize({ width: 1280, height: 800 });
    expect('the button leaves a wider window', !(await shot.isVisible()));
    await page.close();
  },

  async 'nothing-is-cut'({ browser, app, expect }) {
    const page = await browser.newPage();
    const cutNames = () =>
      page
        .locator('main .league-name-words > :first-child')
        .evaluateAll(names =>
          names
            .filter(name => name.scrollWidth > name.clientWidth)
            .map(name => name.textContent)
        );
    for (const width of [1280, 1024, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, app, '/');
      await page.getByRole('table', { name: 'U12 standings' }).waitFor();
      const cut = await cutNames();
      expect(`the home page's team names are whole, ${width}`, !cut.length, {
        cut,
      });
    }
    await open(page, app, '/teams/u12/kettle-bend');
    const roster = page.getByRole('table', {
      name: /roster/,
    });
    const box = await roster.evaluate(node => [
      node.parentElement.scrollWidth,
      node.parentElement.clientWidth,
    ]);
    expect('a phone shows the roster up to its points', box[0] <= box[1], {
      box,
    });
    const lines = await roster
      .locator('tbody th > div > span:first-child')
      .evaluateAll(names =>
        names.map(name => {
          const range = document.createRange();
          range.selectNodeContents(name);
          return range.getClientRects().length;
        })
      );
    expect(
      "and each player's name on one line",
      lines.length === 15 && lines.every(count => count === 1),
      { lines }
    );
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, app, '/tournaments');
    const starts = await page
      .locator('main [role="article"] h2')
      .evaluateAll(titles =>
        titles.map(title => Math.round(title.getBoundingClientRect().left))
      );
    expect(
      "the tournaments' titles line up",
      starts.length > 1 && new Set(starts).size === 1,
      { starts }
    );
    const names = await page
      .locator('main [role="article"] h2')
      .allTextContents();
    expect(
      'the tournaments run by date, with the one played last',
      names.join() ===
        'Frostmere Holiday Cup,Pond Shinny Day,Valley Cup playoffs,Harvest Cup',
      { names }
    );
    await page.setViewportSize({ width: 390, height: 900 });
    await open(page, app, '/tournaments/harvest-cup');
    const pools = await page
      .getByRole('table', { name: /Pool/ })
      .evaluateAll(tables =>
        tables.map(node => [
          node.parentElement.scrollWidth,
          node.parentElement.clientWidth,
        ])
      );
    expect(
      'and a pool fits its box',
      pools.length > 0 && pools.every(([scroll, client]) => scroll <= client),
      { pools }
    );
    const records = await page
      .getByRole('cell', { name: /^\d–\d–\d$/ })
      .evaluateAll(cells =>
        cells.map(cell => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          return range.getClientRects().length;
        })
      );
    expect(
      "a pool's record stays on one line",
      records.length > 0 && records.every(lines => lines === 1),
      { records }
    );
    await page.close();
  },

  async 'the-news-has-drawings'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/news');
    const cards = await page.locator('main [role="article"]').count();
    // A drawing that holds still has a class of its own.
    const drawn = await page
      .locator('main [role="article"]:has(svg.bxs, svg.bxs-still)')
      .count();
    expect('each article has a drawing', cards > 1 && drawn === cards, {
      cards,
      drawn,
    });
    await open(page, app, '/news/holiday-cup-schedule');
    expect(
      "so has an article's own page",
      (await page.locator('main article > div svg.bxs').count()) === 1
    );
    await page.close();
  },

  async 'the-youngest-group'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    for (const path of [
      '/results/u10',
      '/standings/u10',
      '/results/u10/game-1',
    ]) {
      await open(page, app, path);
      expect(
        `${path} says why there are no scores`,
        await page.getByText('U10 plays for the fun of it').isVisible()
      );
      expect(
        `${path} has no table`,
        (await page.locator('main').getByRole('table').count()) === 0
      );
    }
    for (const path of [
      '/schedule/u10',
      '/teams/u10',
      '/teams/u10/kettle-bend',
    ]) {
      await open(page, app, path);
      const text = await page.locator('main').innerText();
      expect(
        `${path} shows no score, record or points`,
        !/\b\d{1,2}\s*–\s*\d/.test(text) && !/\bpts\b/i.test(text),
        { found: text.match(/.*(\b\d{1,2}\s*–\s*\d|\bpts\b).*/i)?.[0] }
      );
    }
    expect(
      'a U10 team has no stats tab',
      (await page.getByRole('tab', { name: 'Roster' }).count()) === 1 &&
        (await page.getByRole('tab', { name: 'Stats' }).count()) === 0
    );
    await page.close();
  },

  async 'players-are-children'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    for (const path of ['/teams/u10/rimeford', '/teams/u12/kettle-bend']) {
      await open(page, app, path);
      const names = await page
        .getByRole('table', { name: /roster/ })
        .locator('tbody th > div > span:first-child')
        .allInnerTexts();
      expect(
        `${path} gives a first name and an initial`,
        names.length === 15 &&
          names.every(name => /^\p{L}+ \p{Lu}\.$/u.test(name.trim())),
        { names }
      );
    }
    for (const path of PUBLIC) {
      await open(page, app, path);
      const photos = await page.locator('main img').evaluateAll(
        // A drawing is an SVG file, or one the build wrote into the page.
        images =>
          images.filter(({ src }) => !/svg/.test(src.split(',')[0])).length
      );
      expect(`${path} shows no photo`, photos === 0, { photos });
    }
    await page.close();
  },

  async 'the-group-follows'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await open(page, app, '/teams/u10/kettle-bend');
    await page.getByRole('tab', { name: 'Schedule' }).click();
    const list = await page.getByRole('tabpanel').innerText();
    expect(
      'a U10 schedule starts with what is still to play',
      !/^[^]{0,160}Played/.test(list) && list.includes('Played'),
      { start: list.slice(0, 160) }
    );
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Schedule' })
      .click();
    await page.waitForURL(/\/schedule\//);
    expect(
      "the navbar keeps to the page's age group",
      page.url().endsWith('/schedule/u10'),
      { url: page.url() }
    );
    await page.setViewportSize({ width: 390, height: 844 });
    const nameless = await page
      .locator('a')
      .evaluateAll(
        links =>
          links.filter(
            link =>
              link.getClientRects().length > 0 &&
              !link.innerText.trim() &&
              !link.getAttribute('aria-label')
          ).length
      );
    expect('no link on a phone is empty', nameless === 0, { nameless });
    await page.close();
  },

  async 'the-schedule-saves-as-a-calendar'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/schedule/u12');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Add to calendar' }).click();
    const chunks = [];
    for await (const chunk of await (await download).createReadStream())
      chunks.push(chunk);
    const lines = chunks.join('').split('\r\n');
    // When the file was made, which the format wants in UTC.
    const made = lines.filter(line => line.startsWith('DTSTAMP:'));
    expect(
      'it says when it was made, in UTC',
      made.length > 1 &&
        made.every(line => /^DTSTAMP:\d{8}T\d{6}Z$/.test(line)),
      made[0]
    );
    const words = lines.filter(line => /^(SUMMARY|LOCATION):/.test(line));
    expect('it has the games', words.length > 1, words.length);
    // A comma or a semicolon in a text field has a backslash before it.
    const loose = words.filter(line => /(^|[^\\])[;,]/.test(line));
    expect('and its text is escaped', loose.length === 0, loose.slice(0, 2));
    await page.close();
  },

  async 'the-numbers-agree'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/results/u12');
    const link = page.locator('a[href="/results/u12/game-40"]').first();
    const listed = await link.getAttribute('aria-label');
    await link.click();
    const totals = page
      .getByRole('table', { name: 'Goals by period' })
      .locator('tbody td:last-child');
    await totals.first().waitFor();
    const [home, away] = await totals.allInnerTexts();
    const scores = listed.match(/\d+(?=[,:])/g);
    expect(
      'the results and the game sheet give the same score',
      scores.join() === [home, away].map(n => n.trim()).join(),
      { listed, home, away }
    );
    await open(page, app, '/standings/u12');
    const row = page
      .getByRole('table', { name: /U12 standings/ })
      .getByRole('row', { name: /Kettle Bend Herons/ });
    const cells = await row.getByRole('cell').allInnerTexts();
    await open(page, app, '/teams/u12/kettle-bend');
    const points = (await page.locator('main').innerText()).match(
      /(\d+) pts/
    )?.[1];
    expect(
      "a team's points are the table's",
      Boolean(points) && cells.some(cell => cell.trim() === points),
      { points, cells }
    );
    await page.close();
  },

  async registration({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(`${app}/register`);
    await page.waitForURL(/sign-in/);
    expect('the form waits for a sign-in', true);
    await signIn(page, app);
    await open(page, app, '/register/check');
    const alert = page.getByTestId('error-summary');
    // The form checks itself just after it opens.
    await alert.waitFor({ timeout: 5000 }).catch(() => {});
    expect(
      'the form with things to fix names all three',
      (await alert.getByRole('listitem').count()) === 3,
      { alert: await alert.innerText() }
    );
    const year = new Date().getFullYear() - 8;
    // In a window this tall no scrolling makes up for a line that comes in.
    await page.setViewportSize({ width: 1280, height: 2400 });
    for (const [date, name] of [
      ['0514', 'a bad date'],
      [`0514${year}`, 'a good date'],
    ]) {
      await open(page, app, '/register?player=new');
      await page.getByRole('combobox', { name: 'Birth date' }).fill(date);
      const moved = await pressAndMeasure(
        page.getByRole('button', { name: /^Register/ }).last()
      );
      expect(`leaving ${name} keeps the button still`, moved === 0, moved);
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, app, '/register?player=new');
    await page
      .getByRole('button', { name: /^Register/ })
      .last()
      .click();
    // The summary takes focus in the next frame, which a busy machine draws late.
    await page
      .waitForFunction(
        () => document.activeElement?.dataset.testid === 'error-summary',
        null,
        { timeout: 5000 }
      )
      .catch(() => {});
    expect(
      'an empty form says what is missing and takes focus there',
      (await alert.getByRole('listitem').count()) === 4 &&
        (await alert.evaluate(box => box === document.activeElement)),
      { alert: await alert.innerText() }
    );
    await page.getByLabel('First name').fill('Wren');
    await page.getByLabel('Last name').fill('Ellery');
    const born = `${await page.evaluate(() => {
      const now = new Date();
      // Next season starts in the year after this one's, and U10 turns nine in it.
      return now.getFullYear() - (now.getMonth() < 7 ? 1 : 0) + 1 - 9;
    })}-05-14`;
    // It reads MM/DD/YYYY. Half a date isn't one, and is said.
    const birthDate = page.getByRole('combobox', { name: 'Birth date' });
    await birthDate.fill('0514');
    await page.getByLabel('Last name').focus();
    expect(
      'half a birth date is said aloud and marked',
      (await saidAloud(page, 'Enter a birth date as MM/DD/YYYY.')) &&
        (await birthDate.getAttribute('aria-invalid')) === 'true'
    );
    // Lets the last line go, so it can't pass for this one.
    await page.waitForTimeout(1200);
    await birthDate.fill('0514');
    const send = page.getByRole('button', { name: 'Register Wren' });
    await send.click();
    await page
      .locator('.help')
      .filter({ hasText: 'Enter a birth date as MM/DD/YYYY.' })
      .waitFor();
    // The summary takes the focus and says only to check the date.
    expect(
      'a send straight from it still says how to write it',
      await saidAloud(page, 'Enter a birth date as MM/DD/YYYY.')
    );
    await leaveThenFill(birthDate, '0514', born);
    expect(
      'a birth date filled in at once leaves nothing to say',
      await staysQuiet(page, 'Enter a birth date as MM/DD/YYYY.')
    );
    await birthDate.fill(`0514${born.slice(0, 4)}`);
    await send.click();
    await page
      .getByText(/^Plays U10 in/)
      .first()
      .waitFor();
    // The field writes the day out a moment after taking it.
    let shown = '';
    for (let i = 0; i < 20 && !shown.includes('/'); i++) {
      shown = await birthDate.inputValue();
      await page.waitForTimeout(50);
    }
    expect(
      'a birth date places the player',
      shown === `05/14/${born.slice(0, 4)}` &&
        (await birthDate.getAttribute('aria-invalid')) === null,
      { born, shown }
    );
    await page
      .getByRole('checkbox', { name: /code of conduct/ })
      .press('Space');
    await page.getByRole('button', { name: 'Register Wren' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Wren is registered' })
      .waitFor();
    await page.reload();
    await page
      .getByRole('heading', { level: 1, name: 'Wren is registered' })
      .waitFor();
    expect('the registration is saved in the browser', true);
    // A name fixed later stays one registration, and the first child keeps the full fee.
    await open(page, app, '/family');
    await page.getByRole('link', { name: "Edit Wren's details" }).click();
    await page.getByLabel('First name').fill('Wrenna');
    await page
      .getByRole('checkbox', { name: /code of conduct/ })
      .press('Space');
    await page.getByRole('button', { name: 'Register Wrenna' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Wrenna is registered' })
      .waitFor();
    await open(page, app, '/family');
    expect(
      'a changed name replaces the registration rather than adding one',
      (await page.getByRole('heading', { name: /^Wren/ }).count()) === 1
    );
    await open(page, app, '/register?player=noah');
    expect(
      'the first child gets no second-child discount',
      (await page.getByText('Second child').count()) === 0
    );
    await open(page, app, '/register');
    expect(
      'a plain Register link is for the child not signed up yet',
      (await page.getByLabel('First name').inputValue()) === 'Iris'
    );
    expect(
      'and it holds no health note until a parent writes one',
      (await page.getByLabel('Health notes').inputValue()) === ''
    );
    // The account menu opens inside the burger's.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /menu/i }).first().click();
    await page.getByRole('button', { name: /your account/ }).click();
    const out = page.getByRole('menuitem', { name: 'Sign out' });
    expect('a phone reaches the account menu', await out.isVisible());
    await measure(page, '/register with its menu open', 390, expect);
    await page.close();
  },

  // A phone gets the same field, where a birth date is typed and shown whole.
  async 'a-phone-types-a-birth-date'({ browser, app, expect }) {
    for (const width of [390, 320]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const page = await context.newPage();
      await signIn(page, app);
      await open(page, app, '/register?player=new');
      const born = page.getByLabel('Birth date');
      await born.tap();
      expect(
        `no browser date field, ${width}`,
        (await born.getAttribute('type')) === 'text'
      );
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type('05/14/2016');
      await born.blur();
      const [value, text, room] = await born.evaluate(input => [
        input.value,
        input.scrollWidth,
        input.clientWidth,
      ]);
      expect(
        `a birth date is typed and shown whole, ${width}`,
        value === '05/14/2016' && text <= room,
        { value, text, room }
      );
      await context.close();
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
      log?.(`youth-hockey-league: ${name}`);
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
        await SCENARIOS[name]({ browser, app, expect });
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
