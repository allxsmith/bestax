/**
 * Owlbarrow in Chromium and WebKit, against a build of its project
 * (`browser-test owlbarrow`): the same day with and without what's missing;
 * silences worked out from the counts; an alert and a silence taken, given
 * back, closed and opened, by press and by keyboard, and kept after a reload;
 * sources silenced and the watches that go blind; the search; and no page
 * scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 820, 1024, 1216, 1440];
const PAGES = [
  '/',
  '/?show=came',
  '/alerts',
  '/alerts/L-88',
  '/alerts/L-85',
  '/sources',
  '/sources/doors',
  '/sources/boats',
  '/cover',
  '/nowhere',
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

/** Whether it holds within a few seconds: a page shows a change a moment later. */
async function until(check) {
  for (let tries = 0; tries < 50; tries += 1) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}
const title = page => page.getByRole('heading', { level: 1 });
/** Whether the page's heading comes to say this. */
const says = (page, words) =>
  until(
    async () => (await title(page).innerText()).replace(/\s+/g, ' ') === words
  );
const focused = locator =>
  until(() => locator.evaluate(node => node === document.activeElement));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const card = (page, name) => page.getByRole('region', { name, exact: true });
const SCENARIOS = {
  async 'the-last-day'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'it opens on what went silent',
      await says(page, 'Door badges went silent at 2:10 AM')
    );
    const drawing = page.getByRole('img', { name: /^Lines from each source/ });
    const words = await drawing.getAttribute('aria-label');
    expect(
      'the drawing says so in words',
      words.includes(
        'Door badges: 4,565 lines, silent from 2:10 AM until now'
      ) &&
        words.includes('Boat tracker') &&
        words.includes('silent from 2:20 PM to 3:00 PM'),
      words
    );
    expect(
      'and how much is missing',
      await page.getByText('About 2,240 lines missing').isVisible()
    );
    const blind = card(page, 'What nobody could have seen');
    expect(
      'three watches couldn’t see',
      (await blind.getByText(/^(half )?blind$/).count()) === 3
    );
    const picks = page.getByRole('radiogroup', { name: 'What to draw' });
    const top = async () => (await picks.boundingBox()).y;
    const before = await top();
    await page.getByRole('radio', { name: 'What came in' }).click();
    expect(
      'the same day as it came looks calm',
      await says(page, 'One new alert, and a quiet night')
    );
    expect(
      'and the picks stay where they were',
      Math.abs((await top()) - before) < 2,
      [before, await top()]
    );
    expect('with no card for the night', (await blind.count()) === 0);
    await page.reload();
    expect(
      'the address keeps the pick',
      await says(page, 'One new alert, and a quiet night')
    );
    await page.getByRole('link', { name: 'Door badges' }).first().click();
    expect(
      'a hill’s name opens its source',
      await says(page, 'Door badges: nothing for 6 hours 50 minutes')
    );
    await page.context().close();
  },

  async 'taking-a-silence'({ browser, url, expect }) {
    const page = await open(browser, url);
    const night = card(page, 'What nobody could have seen');
    const press = night.getByRole('button');
    await press.focus();
    await page.keyboard.press('Enter');
    expect(
      'it’s yours',
      await until(() => night.getByText('You have it now.').isVisible())
    );
    expect('the focus stays on the button', await focused(press));
    expect(
      'which gives it back',
      (await press.innerText()).trim() === 'Give it back'
    );
    await page.reload();
    expect(
      'it stays after a reload',
      await until(() => night.getByText('You have it now.').isVisible())
    );
    await press.click();
    expect(
      'and goes back',
      await until(() => night.getByText('Nobody has it yet.').isVisible())
    );
    await page.context().close();
  },

  async 'an-alert'({ browser, url, expect }) {
    const page = await open(browser, url, '/alerts');
    expect(
      'one is nobody’s',
      await says(page, 'Five alerts, one that nobody has')
    );
    const first = page
      .getByRole('list', { name: 'Alerts' })
      .getByRole('listitem')
      .first();
    expect(
      'raised while a source was silent, it says so',
      await first.getByText('Door badges: silent at the time').isVisible()
    );
    await first.getByRole('button', { name: /^Take it/ }).click();
    expect(
      'taken from the list',
      await says(page, 'Five alerts, and nothing is waiting')
    );
    await first
      .getByRole('link', { name: 'A build started at 3:12 AM' })
      .click();
    await says(page, 'A build started at 3:12 AM');
    const log = card(page, 'What the logs say').getByRole('listitem');
    const lines = await log.allInnerTexts();
    expect(
      'the hole sits between the lines before it and after it',
      /2:09 AM/.test(lines[1]) &&
        /Nothing from the doors after this/.test(lines[2]) &&
        /3:08 AM/.test(lines[3]),
      lines
    );
    await button(page, 'Close it').click();
    const field = page.getByRole('textbox', { name: 'How did it end?' });
    expect('closing asks how it ended', await focused(field));
    await page.keyboard.press('Enter');
    expect(
      'and needs an answer',
      (await until(() =>
        page.getByText('Say how it ended, in a few words.').isVisible()
      )) && (await field.getAttribute('aria-invalid')) === 'true'
    );
    await button(page, 'Cancel').click();
    expect(
      'canceling goes back to its button',
      await focused(button(page, 'Close it'))
    );
    await button(page, 'Close it').click();
    await field.fill('The night guard, testing');
    await page.keyboard.press('Enter');
    expect('closed, the heading has the focus', await focused(title(page)));
    await page.reload();
    expect(
      'it stays closed after a reload',
      await until(() =>
        page.getByText('Closed. The night guard, testing').isVisible()
      )
    );
    await page.goto(`${url.replace(/\/$/, '')}/?show=came`);
    expect(
      'the first page doesn’t call it new',
      await says(page, 'No new alerts, and a quiet night')
    );
    await page.goto(url);
    expect(
      'and says how it ended',
      await until(() =>
        card(page, 'And this happened meanwhile')
          .getByText('Closed. The night guard, testing')
          .isVisible()
      )
    );
    await page.goto(`${url.replace(/\/$/, '')}/alerts/L-88`);
    await button(page, 'Open it again').click();
    await button(page, 'Give it back').click();
    expect(
      'opened again and given back, nobody has it',
      await until(() => page.getByText(/No one has it\.$/).isVisible())
    );
    await page.context().close();
  },

  async 'the-sources'({ browser, url, expect }) {
    const page = await open(browser, url, '/sources');
    expect('how many talk', await says(page, 'Eleven talking, one silent'));
    const rows = page
      .getByRole('table', { name: 'Sources' })
      .locator('tbody tr');
    expect(
      'the silent one comes first',
      /Door badges[\s\S]*2:10 AM/.test(await rows.first().innerText())
    );
    await page.getByRole('link', { name: 'Boat tracker' }).click();
    expect(
      'one whose lines came late is talking',
      await says(page, 'Boat tracker is talking')
    );
    expect(
      'with nothing missing',
      await until(
        async () =>
          (await page.getByText('Came late', { exact: true }).count()) > 0 &&
          (await page.getByText(/^Missing/).count()) === 0
      )
    );
    await page.context().close();
  },

  async 'two-silent-at-once'({ browser, url, expect }) {
    const at = path => `${url.replace(/\/$/, '')}${path}`;
    for (const width of [1440, 390]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        reducedMotion: 'reduce',
      });
      // The demo has one silence going on, so the build is handed a second
      // one: staff sign-in, from 3:00 AM.
      let isCut = false;
      await context.route('**/*.js', async route => {
        const response = await route.fetch();
        const code = await response.text();
        const cut = code.replace(
          /\{source:(["'`])doors\1,from:([\w$]+)\(12,2,10\),(to:[\w$]+,late:!1)\}/,
          (one, quote, moment, rest) => {
            isCut = true;
            return `${one},{source:"sign-in",from:${moment}(12,3,0),${rest}}`;
          }
        );
        await route.fulfill({ response, body: cut });
      });
      const page = await context.newPage();
      await page.goto(url);
      expect(
        `both are in the headline, at ${width}`,
        await says(page, 'Two sources are silent')
      );
      expect('the build took the second silence', isCut);
      const lead = async () =>
        (await page.locator('.page-lead').innerText()).replace(/\s+/g, ' ');
      expect(
        'and the time given is the longest',
        (await lead()).endsWith('The longest silence is 6 hours 50 minutes.'),
        await lead()
      );
      const night = card(page, 'What nobody could have seen');
      expect(
        'each can be taken by itself',
        (await night.getByRole('button').count()) === 2
      );
      await night
        .getByRole('button', { name: /^Take it.*Staff sign-in$/ })
        .click();
      expect(
        'and taking one leaves the other',
        (await until(() => night.getByText('You have it now.').isVisible())) &&
          (await night.getByText('Nobody has it yet.').isVisible())
      );
      for (const [path, words] of [
        ['/sources', 'Ten talking, two silent'],
        ['/sources/sign-in', 'Staff sign-in: nothing for 6 hours'],
        ['/cover', '5 of 12 watches go blind'],
        ['/alerts', 'Five alerts, one that nobody has'],
      ]) {
        await page.goto(at(path));
        expect(`${path} counts both`, await says(page, words));
        const over = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(`${path} fits ${width}`, over <= 0, over);
      }
      expect(
        'the alert says both were silent',
        await page
          .getByText('Staff sign-in and Door badges: silent at the time')
          .isVisible()
      );
      await context.close();
    }
  },

  async 'a-day-unlike-the-demo'({ browser, url, expect }) {
    const at = path => `${url.replace(/\/$/, '')}${path}`;
    // The build is handed another day: the doors came back at 3:20 AM, the
    // freight desk sent one count late and nothing since 8:00 AM, which isn't
    // long enough to be a silence, the last ten minutes have begun, and the
    // first source is so new that it has no counts.
    for (const width of [1440, 820, 390]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        reducedMotion: 'reduce',
      });
      let found = 0;
      const another = async route => {
        const response = await route.fetch();
        const code = (await response.text())
          .replace(
            /\{source:(["'`])doors\1,from:([\w$]+)\(12,2,10\),to:([\w$]+),late:!1\}/,
            (_, quote, moment, now) => {
              found += 1;
              return `{source:"doors",from:${moment}(12,2,10),to:${moment}(12,3,20),late:!1},{source:"freight",from:${moment}(11,14,20),to:${moment}(11,14,30),late:!0},{source:"freight",from:${moment}(12,8,0),to:${now},late:!1}`;
            }
          )
          .replace(
            /async counts\(([\w$]+)\)\{return ([^}]*)\}/,
            (_, id, all) => {
              found += 1;
              return `async counts(${id}){if(${id}==="timetable")return[];const all=${all};return [...all,{...all.at(-1),time:new Date(+all.at(-1).time+6e5)}]}`;
            }
          );
        await route.fulfill({ response, body: code });
      };
      await context.route('**/*.js', another);
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      expect(
        `a day with one more count is drawn, at ${width}`,
        await says(page, 'Talking again, with a hole')
      );
      expect('the build took the other day', found === 2, found);
      await page.locator('.hills-hour').first().waitFor();
      const hours = await page.locator('.hills-hour').allTextContents();
      expect(
        'with its hours',
        hours.length === (width === 1440 ? 9 : width === 820 ? 5 : 4) &&
          new Set(hours).size === hours.length,
        hours
      );
      const places = await page
        .locator('.hills-hour')
        .evaluateAll(all => all.map(one => one.getBoundingClientRect().left));
      expect(
        'each after the one before',
        places.every((place, at) => at === 0 || place > places[at - 1] + 20),
        places
      );
      await page.goto(at('/alerts/L-88'));
      expect(
        'an alert says when a silence ended',
        await until(() =>
          page.getByText('Nothing from the doors until 3:20 AM').isVisible()
        )
      );
      expect(
        'and what isn’t known',
        /from 2:10 AM to 3:20 AM\.$/.test(
          (await page.locator('.hole p').innerText()).replace(/\s+/g, ' ')
        )
      );
      await page.goto(at('/sources'));
      const sources = page.getByRole(width > 1000 ? 'row' : 'listitem');
      expect(
        'a source that stopped says when, silent or not',
        await until(async () =>
          (
            await sources.filter({ hasText: 'Freight desk' }).innerText()
          ).includes('8:00 AM')
        )
      );
      await page.goto(at('/sources/freight'));
      expect(
        'one late count by itself is drawn',
        await until(async () => (await page.locator('.lone-dot').count()) === 1)
      );
      const marks = await page.locator('.chart-hour').evaluateAll(all =>
        all.map(one => {
          const { left, right } = one.getBoundingClientRect();
          return { text: one.textContent, left, right };
        })
      );
      expect(
        'and no hour under the chart is over another',
        marks.length > 3 &&
          marks.at(-1).text === 'Now' &&
          marks.every((one, at) => at === 0 || one.left > marks[at - 1].right),
        marks
      );
      // Silenced while they still talk, then silent for real on the demo's day.
      await page.goto(at('/cover'));
      const doors = page
        .locator('main')
        .getByRole('button', { name: 'Door badges' });
      await doors.click();
      expect(
        'the doors can be silenced',
        await says(page, '3 of 12 watches go blind')
      );
      await context.unroute('**/*.js');
      await page.reload();
      expect(
        'and stay so once they really are',
        (await says(page, '3 of 12 watches go blind')) &&
          (await doors.getAttribute('aria-pressed')) === 'true'
      );
      // Another source is pressed meanwhile, and then the doors talk again.
      const payments = page
        .locator('main')
        .getByRole('button', { name: 'Payments' });
      await payments.click();
      await payments.click();
      await context.route('**/*.js', another);
      await page.reload();
      expect(
        'and after that, until they’re pressed',
        (await says(page, '3 of 12 watches go blind')) &&
          (await doors.getAttribute('aria-pressed')) === 'true'
      );
      expect('with no error', errors.length === 0, errors);
      await context.close();
    }
  },

  async 'two-tries-at-once'({ browser, url, expect }) {
    const page = await open(browser, url);
    // The first read fails. The second is held up after it has read the
    // alerts, until `letGo`.
    await page.route('**/assets/*.js', async route => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        /async sources\(\)\s*\{/,
        start =>
          `${start}window.asked=(window.asked??0)+1;if(window.asked===1)throw new Error('down');if(window.asked===2)await new Promise(done=>{window.letGo=done});`
      );
      await route.fulfill({ response, body });
    });
    await page.goto(`${url.replace(/\/$/, '')}/alerts`);
    const again = button(page, 'Try again');
    await again.click();
    await again.click();
    const take = page.getByRole('button', { name: /^Take it/ }).first();
    await take.waitFor();
    const taken = page.getByRole('button', { name: /^Give it back/ });
    await take.click();
    await until(async () => (await taken.count()) === 1);
    expect(
      'three reads were asked for',
      (await page.evaluate(() => window.asked)) === 3
    );
    await page.evaluate(() => window.letGo());
    await page.waitForTimeout(300);
    expect('an older read takes nothing back', (await taken.count()) === 1);
    await page.context().close();
  },

  async 'what-covers-what'({ browser, url, expect }) {
    for (const width of [1440, 390]) {
      const page = await open(browser, url, '/cover', {
        viewport: { width, height: 844 },
      });
      const press = name => page.locator('main').getByRole('button', { name });
      expect(
        `it starts as it really is, at ${width}`,
        await says(page, '3 of 12 watches go blind')
      );
      await press('Payments').click();
      await press('Port screens').click();
      expect('two more', await says(page, '6 of 12 watches go blind'));
      await page.reload();
      expect(
        'kept after a reload',
        await says(page, '6 of 12 watches go blind')
      );
      for (const name of ['Payments', 'Port screens', 'Door badges'])
        await press(name).click();
      expect('with none silent', await says(page, 'All 12 watches can see'));
      expect(
        'and its button says so',
        (await press('Door badges').getAttribute('aria-pressed')) === 'false'
      );
      await button(page, 'Back to how it is').click();
      expect('back', await says(page, '3 of 12 watches go blind'));
      expect('with the focus on the heading', await focused(title(page)));
      await page.context().close();
    }
  },

  async 'the-page-viewer'({ browser, url, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await open(browser, url, '/', { colorScheme });
      const colors = await page
        .locator('.float-button')
        .first()
        .evaluate(node => {
          const probe = document.createElement('canvas').getContext('2d');
          const light = color => {
            probe.fillStyle = color;
            probe.fillRect(0, 0, 1, 1);
            const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
            return 0.2 * r + 0.7 * g + 0.1 * b;
          };
          return [
            light(getComputedStyle(node).backgroundColor),
            light(getComputedStyle(node.querySelector('.icon')).color),
          ];
        });
      expect(
        `its button’s icon shows, ${colorScheme}`,
        Math.abs(colors[0] - colors[1]) > 100,
        colors
      );
      await page.context().close();
    }
  },

  async 'the-focus-shows'({ browser, url, expect }) {
    const page = await open(browser, url);
    for (const path of PAGES) {
      await page.goto(`${url.replace(/\/$/, '')}${path}`);
      await title(page).waitFor();
      // A key pressed first, so the browser draws its ring for the keyboard.
      await page.keyboard.press('Tab');
      const plain = await page.evaluate(() => {
        const controls = 'a, button, input';
        return [
          ...document.querySelectorAll(
            `header :is(${controls}), main :is(${controls})`
          ),
        ]
          .filter(node => {
            node.focus();
            const shown = node.matches('input') ? node.closest('label') : node;
            return (
              document.activeElement === node &&
              getComputedStyle(shown ?? node).outlineStyle === 'none'
            );
          })
          .map(node => node.getAttribute('aria-label') ?? node.textContent);
      });
      expect(`${path} shows what has the focus`, plain.length === 0, plain);
    }
    await page.context().close();
  },

  async 'a-change-that-fails'({ browser, url, expect }) {
    const page = await open(browser, url);
    // The built page, with a change that fails while `isDown` is set, as a
    // service of your own may.
    let found = 0;
    await page.route('**/assets/*.js', async route => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        /async takeAlert\([^)]*\)\s*\{/,
        start => {
          found += 1;
          return `${start}if(window.isDown)throw new Error('down');`;
        }
      );
      await route.fulfill({ response, body });
    });
    await page.goto(`${url.replace(/\/$/, '')}/alerts`);
    const press = page
      .getByRole('button', { name: /^(Take it|Give it back)/ })
      .first();
    await press.waitFor();
    expect('the change can be made to fail', found === 1, found);
    const setDown = isDown =>
      page.evaluate(value => {
        window.isDown = value;
      }, isDown);
    await setDown(true);
    const notice = page.getByRole('alert');
    await press.press('Enter');
    expect(
      'a change that doesn’t save is told',
      await until(async () =>
        (await notice.allInnerTexts())
          .join()
          .startsWith('We couldn’t tell if that saved')
      )
    );
    await notice.evaluate(node => node.setAttribute('data-told', ''));
    await press.press('Enter');
    expect(
      'and so is a second one',
      await until(
        async () =>
          (await notice.count()) === 1 &&
          (await notice.getAttribute('data-told')) === null
      )
    );
    await page.setViewportSize({ width: 390, height: 640 });
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight)
    );
    expect(
      'on a phone it’s in view from the foot of the page',
      await until(() =>
        notice.evaluate(node => {
          const { top, bottom } = node.getBoundingClientRect();
          return window.scrollY > 0 && top >= 0 && bottom <= window.innerHeight;
        })
      )
    );
    // The page measures the notice again a moment after the window narrows.
    expect(
      'the page keeps its height clear',
      await until(() =>
        notice.evaluate(
          node =>
            window.innerWidth === 390 &&
            parseFloat(document.documentElement.style.scrollPaddingBlockStart) >
              node.getBoundingClientRect().bottom
        )
      )
    );
    const under = await notice.evaluate(async node => {
      const covered = [];
      const all = [...document.querySelectorAll('main :is(a, button)')];
      for (const one of all.toReversed()) {
        one.focus();
        await new Promise(resolve => window.requestAnimationFrame(resolve));
        if (
          document.activeElement === one &&
          one.getBoundingClientRect().top < node.getBoundingClientRect().bottom
        )
          covered.push(one.getAttribute('aria-label') ?? one.textContent);
      }
      return covered;
    });
    expect('it covers nothing that gets the focus', under.length === 0, under);
    await setDown(false);
    await press.press('Enter');
    expect(
      'it leaves once a change is saved',
      await until(async () => (await notice.count()) === 0)
    );
    await page.goto(`${url.replace(/\/$/, '')}/alerts`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await press.waitFor();
    await setDown(true);
    // What's pressed is at the top of the screen, where the notice comes.
    await press.evaluate(node => {
      node.focus();
      window.scrollBy(0, node.getBoundingClientRect().top - 4);
    });
    await page.keyboard.press('Enter');
    await notice.waitFor();
    // Where a press takes its own button away, a heading above the screen may
    // have the focus, and the notice isn't over that.
    const spot = () =>
      notice.evaluate(node => {
        const held = document.activeElement;
        const { top, bottom } = held.getBoundingClientRect();
        const edge = node.getBoundingClientRect().bottom;
        return { on: held.textContent.slice(0, 40), top, bottom, edge };
      });
    expect(
      'nor what has the focus when it comes',
      await until(async () => {
        const { top, bottom, edge } = await spot();
        return top >= edge || bottom <= 0;
      }),
      await spot()
    );
    await page.context().close();
  },

  async 'the-search'({ browser, url, expect }) {
    const page = await open(browser, url);
    const field = page.getByRole('combobox');
    const isOpen = () =>
      field.waitFor({ timeout: 1000 }).then(
        () => true,
        () => false
      );
    // The page listens for the keys a few milliseconds after its heading
    // shows, so a press as early as a test's can come too soon.
    await page.keyboard.press('ControlOrMeta+k');
    if (!(await isOpen())) await page.keyboard.press('ControlOrMeta+k');
    expect('a shortcut opens it', await isOpen());
    await field.fill('boat');
    const hit = page.getByRole('option').first();
    expect(
      'it finds a source',
      await until(async () => /Boat tracker/.test(await hit.innerText()))
    );
    await page.keyboard.press('Enter');
    expect('and goes there', await says(page, 'Boat tracker is talking'));
    await button(page, 'Search').click();
    await page.keyboard.press('Escape');
    expect(
      'closing it goes back to its button',
      await focused(button(page, 'Search'))
    );
    await page.context().close();
  },

  async 'what-the-browser-keeps'({ browser, url, expect }) {
    const page = await open(browser, url, '/alerts');
    for (const junk of ['{', '7', '{"alerts":3,"silences":{},"ended":[4]}']) {
      await page.evaluate(text => {
        localStorage.setItem('owlbarrow', text);
        localStorage.setItem('owlbarrow-silenced', text);
      }, junk);
      await page.reload();
      expect(
        `junk in storage is ignored: ${junk}`,
        await says(page, 'Five alerts, one that nobody has')
      );
    }
    await page.goto(`${url.replace(/\/$/, '')}/cover`);
    expect(
      'on the last page too',
      await says(page, '3 of 12 watches go blind')
    );
    await page.context().close();
    const shut = await browser.newContext();
    await shut.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    const other = await shut.newPage();
    await other.goto(`${url.replace(/\/$/, '')}/alerts`);
    await other.getByRole('button', { name: /^Take it/ }).click();
    expect(
      'with storage blocked, an alert can still be taken',
      await says(other, 'Five alerts, and nothing is waiting')
    );
    await shut.close();
  },

  async 'the-way-in-and-back'({ browser, url, expect }) {
    const page = await open(browser, url);
    await page.getByRole('link', { name: 'Skip to the page' }).focus();
    await page.keyboard.press('Enter');
    expect(
      'the skip link goes to the page',
      await focused(page.locator('main'))
    );
    for (const path of ['/nowhere', '/alerts/L-1', '/sources/constructor']) {
      await page.goto(`${url.replace(/\/$/, '')}${path}`);
      expect(`${path} says there’s no page`, await says(page, 'No page here'));
    }
    await page.context().close();
  },

  async 'it-fits'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await open(browser, url, '/', {
        viewport: { width, height: 844 },
      });
      for (const path of PAGES) {
        await page.goto(`${url.replace(/\/$/, '')}${path}`);
        await title(page).waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(150);
        const over = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(`${path} at ${width}`, over <= 0, over);
      }
      await page.goto(`${url.replace(/\/$/, '')}/cover`);
      await title(page).waitFor();
      const isSeen = await until(() =>
        page.locator('.site-nav [aria-current]').evaluate(link => {
          const { left, right } = link.getBoundingClientRect();
          return left >= 0 && right <= document.documentElement.clientWidth;
        })
      );
      expect(`the page you’re on shows in the bar at ${width}`, isSeen);
      await page.context().close();
    }
  },

  async 'a-window-that-narrows'({ browser, url, expect }) {
    const page = await open(browser, url, '/cover');
    await page.setViewportSize({ width: 320, height: 844 });
    expect(
      'the page you’re on comes into the bar',
      await until(() =>
        page.locator('.site-nav [aria-current]').evaluate(link => {
          const { left, right } = link.getBoundingClientRect();
          return left >= 0 && right <= document.documentElement.clientWidth;
        })
      )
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
    await button(page, 'Switch to dark mode').click();
    expect('turns dark', await until(async () => (await lightness()) < 60));
    await page.reload();
    expect('and stays dark', await until(async () => (await lightness()) < 60));
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  // Safari gives a clicked button no focus, so the two are both tried.
  for (const type of ['chromium', 'webkit']) {
    const browser = await playwright[type].launch();
    try {
      for (const name of Object.keys(SCENARIOS)) {
        if (scenarios.length && !scenarios.includes(name)) continue;
        log?.(`owlbarrow: ${name}, ${type}`);
        const expect = (step, ok, detail) => {
          if (!ok)
            log?.(
              `  failed: ${step}${detail === undefined ? '' : ` (${JSON.stringify(detail)})`}`
            );
          results.push({
            scenario: `${name}, ${type}`,
            step,
            ok: Boolean(ok),
            detail: ok ? undefined : JSON.stringify(detail),
          });
        };
        try {
          await SCENARIOS[name]({ browser, url, expect });
        } catch (error) {
          expect(
            'runs',
            false,
            String(error).split('\n').slice(0, 4).join(' ')
          );
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
