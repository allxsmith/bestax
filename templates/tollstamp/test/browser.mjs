/**
 * Tollstamp in Chromium and WebKit, against a build of its project
 * (`browser-test tollstamp`): a box stamped, taken back and the release sent,
 * by press and by keyboard, and kept after a reload; the evidence, the past
 * releases and the waivers following the passport; the spreadsheet and the
 * printed page; the search; and no page scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 820, 1024, 1216, 1440];
const PAGES = [
  '/',
  '/evidence',
  '/evidence/R-199',
  '/evidence/R-202',
  '/past',
  '/waivers',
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
const passport = page => page.getByRole('region', { name: 'Release passport' });
const card = (page, name) => page.getByRole('region', { name, exact: true });
const SCENARIOS = {
  async 'the-next-release'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect('one box is empty', await says(page, 'One stamp short of leaving'));
    const boxes = passport(page).getByRole('listitem');
    expect('a box for each check', (await boxes.count()) === 8);
    const words = await boxes.allInnerTexts();
    expect(
      'the empty one says who it’s waiting on',
      /No stamp yet\s+Waiting on Casey/.test(words[5]),
      words[5]
    );
    const waived = boxes.nth(4).getByRole('img');
    expect(
      'the waived one is dashed, and says so',
      (await waived.getByText('WAIVED').isVisible()) &&
        (await waived.locator('[stroke-dasharray]').count()) === 1 &&
        /^Waived until Apr 19 by Benedikt Rowe/.test(
          await waived.getAttribute('aria-label')
        )
    );
    expect(
      'and counts as filled',
      await passport(page).getByText('7 of 8').isVisible()
    );
    expect(
      'there’s nothing to send yet',
      (await button(page, 'Send it').count()) === 0
    );
    await page.context().close();
  },

  async 'stamping-and-sending'({ browser, url, expect }) {
    const at = path => `${url.replace(/\/$/, '')}${path}`;
    for (const width of [1440, 390]) {
      const page = await open(browser, url, '/', {
        viewport: { width, height: 844 },
      });
      await button(page, 'I’ve tried it. Stamp it').focus();
      await page.keyboard.press('Enter');
      expect(
        `the last box clears it, at ${width}`,
        await says(page, 'Cleared to leave')
      );
      expect(
        'the card’s heading has the focus',
        await focused(
          page.getByRole('heading', { name: 'You stamped it', exact: true })
        )
      );
      expect(
        'the passport has the big stamp',
        await passport(page)
          .getByRole('img', { name: 'Cleared to leave' })
          .isVisible()
      );
      await page.reload();
      expect('kept after a reload', await says(page, 'Cleared to leave'));
      await button(page, 'Take my stamp back').click();
      expect('taken back', await says(page, 'One stamp short of leaving'));

      // The button to send it lands where this one was.
      await button(page, 'I’ve tried it. Stamp it').dblclick();
      await says(page, 'Cleared to leave');
      await page.waitForTimeout(300);
      expect(
        'a double press never sends it',
        await says(page, 'Cleared to leave')
      );
      if ((await button(page, 'Not yet').count()) === 0)
        await button(page, 'Send it').click();
      const not = button(page, 'Not yet');
      expect('sending asks first, on the safe answer', await focused(not));
      await not.click();
      expect(
        'and can wait',
        (await says(page, 'Cleared to leave')) &&
          (await focused(button(page, 'Send it')))
      );
      await button(page, 'Send it').click();
      await button(page, 'Send it now').click();
      expect('then it leaves', await says(page, 'Booking site 4.18 has left'));
      expect(
        'with the focus on what happened',
        await focused(
          page.getByRole('heading', { name: 'It’s on its way', exact: true })
        )
      );
      await page.reload();
      expect(
        'it stays gone, and its stamps stay',
        (await says(page, 'Booking site 4.18 has left')) &&
          (await button(page, 'Take my stamp back').count()) === 0
      );
      await page.goto(at('/evidence'));
      expect(
        'the evidence says when and who',
        await until(() =>
          page
            .getByText('R-204, left Apr 12, 9:00 AM, sent by Casey Miller')
            .isVisible()
        )
      );
      await page.goto(at('/'));
      await button(page, 'Start the demo over').click();
      expect('and over', await says(page, 'One stamp short of leaving'));
      await page.context().close();
    }
  },

  async 'two-tabs'({ browser, url, expect }) {
    const page = await open(browser, url);
    await button(page, 'I’ve tried it. Stamp it').click();
    await says(page, 'Cleared to leave');
    const other = await page.context().newPage();
    await other.goto(url);
    await says(other, 'Cleared to leave');
    await button(page, 'Send it').click();
    await button(page, 'Send it now').click();
    await says(page, 'Booking site 4.18 has left');
    await button(other, 'Take my stamp back').click();
    expect(
      'a stamp can’t be taken back after it left in another tab',
      (await until(() =>
        other
          .getByRole('alert')
          .getByText(/^We couldn’t tell if that saved/)
          .isVisible()
      )) && (await says(other, 'Booking site 4.18 has left'))
    );
    await page.reload();
    expect(
      'and the first tab still has it',
      await says(page, 'Booking site 4.18 has left')
    );
    await page.context().close();
  },

  async 'the-evidence'({ browser, url, expect }) {
    const at = path => `${url.replace(/\/$/, '')}${path}`;
    const page = await open(browser, url, '/evidence');
    const rows = page
      .getByRole('table', { name: 'The stamps of Booking site 4.18' })
      .locator('tbody tr');
    const row = async place => (await rows.nth(place).innerText()).trim();
    expect('a line for each check', (await rows.count()) === 8);
    expect(
      'the empty box has no stamp here either',
      /No stamp yet\s+Waiting on Casey Miller/.test(await row(5)),
      await row(5)
    );
    expect(
      'the waived one is called waived',
      /^5\s+Scanned while running\s+Waived/.test(await row(4)),
      await row(4)
    );
    await page.goto(at('/'));
    await button(page, 'I’ve tried it. Stamp it').click();
    await says(page, 'Cleared to leave');
    await page.getByRole('link', { name: 'Evidence', exact: true }).click();
    await says(page, 'The same stamps, as evidence');
    expect(
      'it follows the passport',
      /Went back to 4\.17 and forward again in four minutes\s+Casey Miller/.test(
        await row(5)
      ),
      await row(5)
    );
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Save as CSV').click(),
    ]);
    const chunks = [];
    for await (const chunk of await download.createReadStream())
      chunks.push(chunk);
    const lines = Buffer.concat(chunks)
      .toString('utf8')
      .replace('\ufeff', '')
      .split('\r\n');
    expect(
      'the spreadsheet has the same lines',
      download.suggestedFilename() === 'R-204-evidence.csv' &&
        lines.length === 9 &&
        lines[5].startsWith('"5","Scanned while running","Waived"') &&
        lines[6].includes('"Casey Miller","2027-04-12 09:00"'),
      lines
    );
    await page.evaluate(() => {
      window.print = () => {
        window.hasPrinted = true;
      };
    });
    await button(page, 'Print').click();
    expect(
      'Print prints',
      await until(() => page.evaluate(() => window.hasPrinted === true))
    );
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    expect(
      'only the evidence is on the paper',
      (await rows.first().isVisible()) &&
        !(await page.locator('header').isVisible()) &&
        !(await page.locator('footer').isVisible()) &&
        !(await page.locator('.page-buttons').isVisible())
    );
    await page.setViewportSize({ width: 700, height: 900 });
    expect(
      'and paper narrower than a tablet keeps the table',
      (await rows.first().isVisible()) &&
        !(await page.locator('.evidence-lines').isVisible())
    );
    const ink = await rows
      .first()
      .locator('th')
      .evaluate(node => getComputedStyle(node).color);
    expect(
      'in dark ink on white',
      ink.match(/[\d.]+/g).every(part => Number(part) < 80) &&
        (await page.evaluate(
          () => getComputedStyle(document.body).backgroundColor
        )) === 'rgb(255, 255, 255)',
      ink
    );
    await page.context().close();
  },

  async 'the-evidence-on-a-phone'({ browser, url, expect }) {
    const page = await open(browser, url, '/evidence', {
      viewport: { width: 390, height: 844 },
    });
    const lines = page.getByRole('list', {
      name: 'The stamps of Booking site 4.18',
    });
    const words = await lines.getByRole('listitem').allInnerTexts();
    expect(
      'a phone gets the same lines as a list, once',
      words.length === 8 &&
        /Way back tried\s+No stamp yet\s+Waiting on Casey Miller/.test(
          words[5]
        ) &&
        (await page.getByRole('table').count()) === 0,
      words
    );
    await page.context().close();
  },

  async 'the-past'({ browser, url, expect }) {
    const at = path => `${url.replace(/\/$/, '')}${path}`;
    const page = await open(browser, url, '/past');
    const rows = page
      .getByRole('list', { name: 'Releases' })
      .getByRole('listitem');
    const first = async () =>
      `${await rows.first().innerText()} ${await rows.first().getByRole('img').getAttribute('aria-label')}`;
    expect(
      'the one on its way is a stamp short',
      /One stamp short\. Scan waived/.test(await first()) &&
        /Way back tried: no stamp yet/.test(await first()),
      await first()
    );
    const here = page.locator('.site-nav [aria-current="page"]');
    for (const [path, name] of [
      ['/evidence/R-202', 'Past'],
      ['/evidence', 'Evidence'],
      ['/evidence/', 'Evidence'],
      ['/past', 'Past'],
      ['/', 'Next release'],
    ]) {
      await page.goto(at(path));
      await title(page).waitFor();
      const marked = await here.allInnerTexts();
      expect(
        `the bar marks ${name} at ${path}`,
        marked.join() === name,
        marked
      );
    }
    await page.goto(url);
    await button(page, 'I’ve tried it. Stamp it').click();
    await says(page, 'Cleared to leave');
    await page.goto(at('/past'));
    await title(page).waitFor();
    expect(
      'and follows the passport',
      !/short/.test(await first()) &&
        /Way back tried: stamped/.test(await first()),
      await first()
    );
    await page.setViewportSize({ width: 320, height: 844 });
    const broken = await page
      .locator('.past-line h2')
      .evaluateAll(heads =>
        heads
          .filter(
            head =>
              head.getBoundingClientRect().height >
              1.5 * parseFloat(getComputedStyle(head).lineHeight)
          )
          .map(head => head.textContent)
      );
    expect(
      'each name keeps one line on the smallest phone',
      broken.length === 0,
      broken
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('link', { name: 'Fares 7.3' }).click();
    expect(
      'a past one opens its own evidence',
      await until(() =>
        page
          .getByText('R-202, turned back Apr 6, 12:02 PM. Payments')
          .isVisible()
      )
    );
    expect(
      'with the check that failed',
      await page
        .getByRole('cell', { name: 'Turned back. Two tests failed' })
        .isVisible()
    );
    await page.getByRole('link', { name: 'Past releases' }).click();
    expect('and back', await says(page, 'Where every release has been'));
    await page.context().close();
  },

  async 'the-waivers'({ browser, url, expect }) {
    const page = await open(browser, url, '/waivers');
    expect('how many are open', await says(page, 'Two waivers still open'));
    const rota = card(page, 'Crew rota 1.20');
    const words = (await rota.innerText()).replace(/\s+/g, ' ');
    expect(
      'who asked, who allowed it and when it ends',
      /Asked Anoushka Dray Allowed Marguerite Vosper Ends Apr 23, in 11 days/.test(
        words
      ),
      words
    );
    expect(
      'with its stamp',
      (await rota.getByRole('img').getAttribute('aria-label')).startsWith(
        'Waived until Apr 23'
      )
    );
    await rota.getByRole('link').click();
    expect(
      'and its evidence',
      await until(() =>
        page
          .getByRole('table')
          .getByText('Moving a shift still needs a mouse')
          .isVisible()
      )
    );
    // The next release has a waiver too, and it isn't past.
    const at = path => `${url.replace(/\/$/, '')}${path}`;
    const isNext = async () =>
      new URL(page.url()).pathname.endsWith('/evidence') &&
      (await page
        .locator('.site-nav [aria-current="page"]')
        .allInnerTexts()
        .then(all => all.join() === 'Evidence')) &&
      (await page.getByRole('link', { name: 'Past releases' }).count()) === 0;
    await page.goto(at('/waivers'));
    const site = card(page, 'Booking site 4.18').getByRole('link');
    expect(
      'the next release’s waiver links to its one address',
      (await site.getAttribute('href')).endsWith('/evidence')
    );
    await site.click();
    expect('which isn’t shown as past', await until(isNext), page.url());
    await page.goto(at('/evidence/R-204'));
    expect(
      'nor is it by its number',
      (await until(isNext)) &&
        (await page.getByText(/^R-204, wanted/).isVisible()),
      page.url()
    );
    await page.context().close();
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

  async 'two-tries-at-once'({ browser, url, expect }) {
    const page = await open(browser, url);
    // The first read fails. The second is held up after it has read the
    // releases, until `letGo`.
    await page.route('**/assets/*.js', async route => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        /async checks\(\)\s*\{/,
        start =>
          `${start}window.asked=(window.asked??0)+1;if(window.asked===1)throw new Error('down');if(window.asked===2)await new Promise(done=>{window.letGo=done});`
      );
      await route.fulfill({ response, body });
    });
    await page.goto(url);
    const again = page.getByRole('button', { name: 'Try again' });
    await again.click();
    await again.click();
    await page.getByRole('button', { name: 'I’ve tried it. Stamp it' }).click();
    const isCleared = () =>
      page.getByRole('heading', { name: 'Cleared to leave' }).isVisible();
    await until(isCleared);
    expect(
      'three reads were asked for',
      (await page.evaluate(() => window.asked)) === 3
    );
    await page.evaluate(() => window.letGo());
    await page.waitForTimeout(300);
    expect('an older read takes nothing back', await isCleared());
    await page.context().close();
  },

  async 'wanted-another-day'({ browser, url, expect }) {
    const page = await open(browser, url);
    let found = 0;
    await page.route('**/assets/*.js', async route => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        /async releases\(\)\{return ([^}]*)\}/,
        (_, all) => {
          found += 1;
          return `async releases(){return ${all}.map(one=>({...one,wanted:new Date(+one.wanted+864e5)}))}`;
        }
      );
      await route.fulfill({ response, body });
    });
    await page.goto(url);
    await page.getByRole('button', { name: 'I’ve tried it. Stamp it' }).click();
    expect(
      'a release wanted tomorrow says the day',
      (await until(async () =>
        (await page.locator('.next-lead').innerText())
          .replace(/\s+/g, ' ')
          .includes('It’s wanted Apr 13, 2:00 PM, and')
      )) && found === 1,
      found
    );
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
        /async stamp\([^)]*\)\s*\{/,
        start => {
          found += 1;
          return `${start}if(window.isDown)throw new Error('down');`;
        }
      );
      await route.fulfill({ response, body });
    });
    await page.goto(`${url.replace(/\/$/, '')}/`);
    const press = page
      .getByRole('button', { name: 'I’ve tried it. Stamp it' })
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
    await page.goto(`${url.replace(/\/$/, '')}/`);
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
    await field.fill('F-118');
    const hit = page.getByRole('option').first();
    expect(
      'it finds a release by what it closes',
      await until(async () => /Booking site 4\.18/.test(await hit.innerText()))
    );
    await page.keyboard.press('Enter');
    expect('and goes there', await says(page, 'One stamp short of leaving'));
    await button(page, 'Search').click();
    await page.keyboard.press('Escape');
    expect(
      'closing it goes back to its button',
      await focused(button(page, 'Search'))
    );
    await page.context().close();
  },

  async 'what-the-browser-keeps'({ browser, url, expect }) {
    const page = await open(browser, url);
    for (const junk of [
      '{',
      '7',
      '{"stamps":3,"sent":[4]}',
      '{"stamps":{},"sent":{"R-203":"2027-04-12T09:00:00Z"}}',
      '{"stamps":{"R-204 back":"soon"},"sent":{"R-204":"2027-04-12T09:00:00Z"}}',
    ]) {
      await page.evaluate(
        text => localStorage.setItem('tollstamp', text),
        junk
      );
      await page.reload();
      expect(
        `junk in storage is ignored: ${junk}`,
        await says(page, 'One stamp short of leaving')
      );
    }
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
    await other.goto(url);
    await button(other, 'I’ve tried it. Stamp it').click();
    expect(
      'with storage blocked, a box can still be stamped',
      await says(other, 'Cleared to leave')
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
    for (const path of ['/nowhere', '/evidence/R-1', '/evidence/constructor']) {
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
      await page.goto(`${url.replace(/\/$/, '')}/waivers`);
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
    const page = await open(browser, url, '/waivers');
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
        log?.(`tollstamp: ${name}, ${type}`);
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
