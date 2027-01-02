/**
 * Darnwick in Chromium and WebKit, against a build of its project
 * (`browser-test darnwick`): moving hours moves the plan, its headline and
 * what's announced, by press and by keyboard; it stays after a reload and goes
 * back; a button a press takes away hands the focus on; the filter stays in
 * the address; a finding marked done leaves the plan; the search finds
 * everything; no pin on the cloth is cut off; and no page scrolls sideways or
 * cuts off a tooltip.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 820, 1023, 1440];
const PAGES = [
  '/',
  '/findings',
  '/findings?from=package',
  '/findings/F-115',
  '/findings/F-145',
  '/teams/payments',
  '/teams/crew',
  '/looking-back',
  '/promises',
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
/** The pins that reach past the edge of their drawing, which would cut them. */
const cutPins = page =>
  page.locator('.strip').evaluateAll(strips =>
    strips.flatMap(strip => {
      const { width, height } = strip.getBoundingClientRect();
      return [...strip.querySelectorAll('circle')].flatMap(head => {
        const at = name => Number(head.getAttribute(name));
        const [x, y] = [at('cx'), at('cy')];
        const reach = at('r') + at('stroke-width') / 2;
        return x < reach || y < reach || x > width - reach || y > height - reach
          ? [[x, y, reach]]
          : [];
      });
    })
  );
/** The dates beside the pins that are written over another date. */
const crossedDates = page =>
  page.locator('.strip').evaluateAll(strips =>
    strips.flatMap(strip => {
      const dates = [...strip.querySelectorAll('.strip-due')].map(date => ({
        text: date.textContent,
        box: date.getBoundingClientRect(),
      }));
      return dates.flatMap((one, place) =>
        dates
          .slice(place + 1)
          .filter(
            two => one.box.left < two.box.right && two.box.left < one.box.right
          )
          .map(two => `${one.text} and ${two.text}`)
      );
    })
  );
/** The patches on the cloth, as links. */
const patches = page => page.locator('.cloth a');

const SCENARIOS = {
  async 'lending-hours'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'it opens on what runs late and the best move',
      await says(page, 'Three fixes run late. Move seven hours and one does.')
    );
    expect('every fix is a patch', (await patches(page).count()) === 25);
    const late = card(page, 'Running late').getByRole('listitem');
    expect('the three are listed', (await late.count()) === 3);
    const tidewire = page.locator('.cloth a[href$="F-127"]');
    const before = (await tidewire.boundingBox()).width;
    await button(page, 'Lend the seven hours').click();
    expect(
      'a loan changes the headline',
      await says(page, 'One fix still runs late. It was three.')
    );
    expect(
      'and is announced',
      await until(async () =>
        (await page.locator('body').textContent()).includes(
          'Ports lends Payments seven hours. One fix runs late.'
        )
      )
    );
    expect(
      'a patch narrows with more hours',
      (await tidewire.boundingBox()).width < before * 0.7
    );
    expect('the list follows', (await late.count()) === 1);
    await button(page, 'Lend the two hours').click();
    expect(
      'a second loan gets everything done',
      await says(page, 'Everything gets done in time. It was three.')
    );
    expect(
      'the button it was pressed on is gone, and the heading has the focus',
      await focused(title(page))
    );
    await page.reload();
    expect(
      'it stays after a reload',
      await says(page, 'Everything gets done in time. It was three.')
    );
    await button(page, 'Put them back').click();
    expect(
      'and goes back',
      await says(page, 'Three fixes run late. Move seven hours and one does.')
    );
    expect('with the focus on the heading', await focused(title(page)));
    await page.context().close();
  },

  async 'every-loan-does-what-it-says'({ browser, url, expect }) {
    const page = await open(browser, url);
    const loans = card(page, 'What lending would do').getByRole('listitem');
    const count = await loans.count();
    expect('there are loans to pick from', count > 1, count);
    for (let place = 0; place < count; place += 1) {
      const text = (await loans.nth(place).innerText()).replace(/\s+/g, ' ');
      const wanted = Number(/(\d+|none) late/.exec(text)?.[1]) || 0;
      await loans.nth(place).getByRole('button').click();
      await until(() => button(page, 'Put them back').isVisible());
      const left = await page
        .getByRole('region', { name: /^(Running late|Nothing runs late)$/ })
        .getByRole('listitem')
        .count();
      expect(`"${text}"`, left === wanted, left);
      await button(page, 'Put them back').click();
      await until(async () => !(await button(page, 'Put them back').count()));
    }
    await page.context().close();
  },

  async 'hours-by-keyboard'({ browser, url, expect }) {
    const page = await open(browser, url);
    const group = page.getByRole('group', { name: 'Crew tools, hours a week' });
    const less = button(page, 'One hour less for Crew tools');
    await less.focus();
    for (let press = 0; press < 9; press += 1)
      await page.keyboard.press('Enter');
    expect(
      'it stops at one hour',
      await until(async () => (await group.innerText()).trim() === '1h'),
      await group.innerText()
    );
    expect(
      'the button says it can go no lower',
      (await less.getAttribute('aria-disabled')) === 'true'
    );
    expect('and keeps the focus', await focused(less));
    const row = page.locator('.cloth-row').filter({ has: group });
    expect(
      'work past the cloth says how far it runs on',
      await until(async () =>
        /runs on to \w+ \d+/.test(await row.textContent())
      )
    );
    const links = row.locator('a');
    const places = await links.evaluateAll(all =>
      all.map(link => {
        const { left, right } = link.getBoundingClientRect();
        const cloth = link.closest('.cloth').getBoundingClientRect();
        return right - left >= 8 && left >= cloth.left && right <= cloth.right;
      })
    );
    expect(
      'and its patches can still be reached',
      places.every(Boolean),
      places
    );
    await page.context().close();
  },

  async 'the-page-stays-put'({ browser, url, expect }) {
    const page = await open(browser, url, '/', {
      viewport: { width: 390, height: 844 },
    });
    const more = button(page, 'One hour more for Crew tools');
    await more.scrollIntoViewIfNeeded();
    const before = (await more.boundingBox()).y;
    await more.click();
    expect(
      'the hours change',
      await until(() =>
        page
          .getByRole('group', { name: 'Crew tools, hours a week' })
          .innerText()
          .then(text => text.trim() === '9h')
      )
    );
    await page.waitForTimeout(200);
    const after = (await more.boundingBox()).y;
    expect(
      'changing hours leaves the button under the finger',
      Math.abs(after - before) < 40,
      [before, after]
    );
    expect('and the focus on the button', await focused(more));
    await page.context().close();
  },

  async 'the-sentences-hold'({ browser, url, expect }) {
    const keep = kept =>
      page.evaluate(
        text => localStorage.setItem('darnwick', text),
        JSON.stringify(kept)
      );
    const page = await open(browser, url);
    await keep({ promises: { Urgent: 16, High: 28 } });
    await page.reload();
    const offer = page.locator('.plan-offer p');
    expect(
      'a loan that would make its lender late doesn’t promise otherwise',
      await until(
        async () =>
          (await offer.innerText()).trim() ===
          'Ports can lend Payments seven hours a week.'
      ),
      await offer.innerText()
    );
    await keep({ done: ['F-118', 'F-115', 'F-127'], hours: { crew: 1 } });
    await page.reload();
    expect(
      'with nothing late before, the headline doesn’t say still',
      await says(page, 'Four fixes run late. It was none.'),
      await title(page).innerText()
    );
    await keep({ hours: { ports: 11 } });
    await page.goto(`${url.replace(/\/$/, '')}/findings/F-145`);
    expect(
      'a fix starts the working day after the one before it',
      await until(() => page.getByText('starts May 3').isVisible())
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

  async 'the-patches-in-words'({ browser, url, expect }) {
    const page = await open(browser, url);
    const last = page.getByRole('link', { name: /^F-145, / });
    expect(
      'a patch too small for its name has one',
      (await last.count()) === 1
    );
    await last.hover();
    const tip = page.locator('.tooltip-content').filter({ hasText: 'F-145' });
    expect('and shows it on hover', await until(() => tip.isVisible()));
    await last.focus();
    await page.mouse.move(0, 0);
    expect('and with the keyboard', await until(() => tip.isVisible()));
    await page.keyboard.press('Enter');
    expect(
      'and opens its finding',
      await until(() => page.url().endsWith('/findings/F-145'))
    );
    await page.goBack();
    await page.setViewportSize({ width: 390, height: 844 });
    await patches(page).first().waitFor();
    const count = await patches(page).count();
    let cut = 0;
    for (let place = 0; place < count; place += 1) {
      const link = patches(page).nth(place);
      await link.focus();
      const box = await link.evaluate(node => {
        const { left, right } = node
          .closest('.patch-place')
          .querySelector('.tooltip-content')
          .getBoundingClientRect();
        return left >= 0 && right <= document.documentElement.clientWidth;
      });
      if (!box) cut += 1;
    }
    expect('no tooltip leaves a phone’s screen', cut === 0, cut);
    await page.context().close();
  },

  async 'work-past-the-cloth'({ browser, url, expect }) {
    for (const width of [390, 1440]) {
      const page = await open(browser, url, '/', {
        viewport: { width, height: 844 },
      });
      await page.evaluate(() =>
        localStorage.setItem('darnwick', '{"hours":{"payments":1}}')
      );
      await page.reload();
      const list = page.getByRole('list', {
        name: 'Payments’s fixes, in order',
      });
      await list.locator('a').first().waitFor();
      const places = await list
        .locator('a')
        .evaluateAll(links =>
          links.map(link => Math.round(link.getBoundingClientRect().left))
        );
      const further = list.getByText(/^\d more go(es)? on past the cloth$/);
      const said = (await further.count()) ? await further.innerText() : '';
      expect(
        `no two patches share a place at ${width}`,
        places.length > 0 && new Set(places).size === places.length,
        places
      );
      expect(
        `the rest are counted at ${width}`,
        places.length + Number.parseInt(said, 10) === 5,
        said
      );
      const shared = [];
      for (let hours = 1; hours <= 12; hours += 1) {
        await page.evaluate(
          kept => localStorage.setItem('darnwick', kept),
          JSON.stringify({ hours: { payments: hours, ports: hours } })
        );
        await page.reload();
        await patches(page).first().waitFor();
        const stacked = await page.locator('.cloth ol').evaluateAll(lists =>
          lists.flatMap(one => {
            const at = [...one.querySelectorAll('a')].map(link =>
              link.getBoundingClientRect().left.toFixed(1)
            );
            return at.filter((left, place) => at.indexOf(left) !== place);
          })
        );
        if (stacked.length) shared.push(hours);
      }
      expect(`nor at any other hours at ${width}`, !shared.length, shared);
      await page.context().close();
    }
  },

  async 'if-the-guesses-are-short'({ browser, url, expect }) {
    const page = await open(browser, url);
    const box = card(page, 'If the guesses are short');
    const marked = () => box.locator('.chips .is-late').count();
    expect('as guessed, the three', (await marked()) === 3);
    await box.getByText('Half again').click();
    expect(
      'half again as long, more',
      await until(async () => (await marked()) > 3)
    );
    const text = await box.getByRole('status').innerText();
    expect(
      'the count agrees',
      text.startsWith(`${await marked()} of 25 late.`),
      text
    );
    expect(
      'the plan above hasn’t moved',
      await says(page, 'Three fixes run late. Move seven hours and one does.')
    );
    await page.context().close();
  },

  async 'the-findings'({ browser, url, expect }) {
    const page = await open(browser, url, '/findings');
    const rows = page
      .getByRole('table', { name: 'Findings' })
      .locator('tbody tr');
    expect('all of them', (await rows.count()) === 25);
    for (const pick of await page
      .locator('.picks label, .picks button')
      .all()) {
      const name = (await pick.innerText()).replace(/\s+/g, ' ').trim();
      const wanted = Number(name.split(' ').at(-1));
      await pick.click();
      expect(
        `${name}`,
        await until(async () => (await rows.count()) === wanted),
        await rows.count()
      );
    }
    const picked = page.url();
    expect('the pick is in the address', picked.includes('?from='), picked);
    const count = await rows.count();
    await page.reload();
    await rows.first().waitFor();
    expect('and lasts a reload', (await rows.count()) === count);
    await page.context().close();
  },

  async 'the-dates-of-one'({ browser, url, expect }) {
    for (const width of [390, 1440]) {
      const page = await open(browser, url, '/findings/F-115', {
        viewport: { width, height: 844 },
      });
      // The line is a drawing, so the list is there for a screen reader too.
      const list = page.locator('.timeline-list');
      const words = await list.textContent();
      expect(
        `a screen reader has its dates at ${width}`,
        (await list.evaluate(node => node.checkVisibility())) &&
          ['Found', 'Today', 'Due', 'Done'].every(one => words.includes(one)),
        words
      );
      expect(
        `and sees them once at ${width}`,
        (await page.locator('.timeline').isVisible()) === width > 768 &&
          (await list.evaluate(node => node.offsetWidth > 1)) === width <= 768
      );
      await page.context().close();
    }
  },

  async 'marking-one-done'({ browser, url, expect }) {
    const page = await open(browser, url, '/findings/F-115');
    await button(page, 'Mark it done').click();
    const undo = button(page, 'It isn’t done');
    expect(
      'the button turns to its opposite',
      await until(() => undo.isVisible())
    );
    expect(
      'it says so',
      await page.getByText('It’s fixed, and out of the plan.').isVisible()
    );
    await page
      .getByRole('link', { name: 'Findings', exact: true })
      .first()
      .click();
    const last = page
      .getByRole('table', { name: 'Findings' })
      .locator('tbody tr')
      .last();
    expect(
      'it’s last in the list, as done',
      await until(async () =>
        /F-115.*Done$/s.test((await last.innerText()).trim())
      )
    );
    await page.getByRole('link', { name: 'The plan', exact: true }).click();
    await patches(page).first().waitFor();
    expect('it’s off the cloth', (await patches(page).count()) === 24);
    await page.goto(`${url.replace(/\/$/, '')}/findings/F-115`);
    await undo.click();
    await button(page, 'Mark it done').waitFor();
    await page.getByRole('link', { name: 'The plan', exact: true }).click();
    expect(
      'and back on it',
      await until(async () => (await patches(page).count()) === 25)
    );
    await page.context().close();
  },

  async 'a-team'({ browser, url, expect }) {
    const page = await open(browser, url, '/teams/payments');
    expect(
      'how short it is',
      await says(page, 'Payments is 10 hours short by Apr 21')
    );
    for (let press = 0; press < 7; press += 1)
      await button(page, 'One hour more for Payments').click();
    expect(
      'with seven more, it isn’t',
      await says(page, 'Payments has the hours it needs')
    );
    await page
      .getByRole('navigation', { name: 'Teams' })
      .getByRole('link', { name: 'Ports' })
      .click();
    expect(
      'another team’s page',
      await says(page, 'Ports has the hours it needs')
    );
    expect(
      'is the picked one',
      (await page.locator('.pick[aria-current]').innerText()) === 'Ports'
    );
    await page.goto(`${url.replace(/\/$/, '')}/teams`);
    expect(
      'the teams’ address opens one',
      await until(() => /\/teams\/payments$/.test(page.url()))
    );
    await page.context().close();
  },

  async 'a-late-deadline-on-the-chart'({ browser, url, expect }) {
    const page = await open(browser, url);
    await page.evaluate(() =>
      localStorage.setItem(
        'darnwick',
        '{"hours":{"payments":1},"promises":{"Medium":90}}'
      )
    );
    await page.goto(`${url.replace(/\/$/, '')}/teams/payments`);
    expect(
      'the heading names a deadline past eight weeks',
      await until(async () =>
        (await title(page).innerText()).endsWith('short by Jun 30')
      ),
      await title(page).innerText()
    );
    const marks = page.locator('svg text.strip-name');
    expect(
      'and the chart reaches it',
      await until(async () =>
        (await marks.allTextContents()).join().includes('F-142')
      ),
      await marks.allTextContents()
    );
    await page.context().close();
  },

  async 'the-promises'({ browser, url, expect }) {
    const page = await open(browser, url, '/promises');
    const group = page.getByRole('group', { name: 'High, days to fix it in' });
    const less = button(page, 'One day less for High');
    for (let press = 0; press < 5; press += 1) await less.click();
    expect(
      'fewer days',
      await until(async () => (await group.innerText()).trim() === '25 days')
    );
    const now = await page.locator('.promises-changed p').innerText();
    expect(
      'it says what that does',
      /^\w+ fixes run late now\.$/.test(now),
      now
    );
    await page.getByRole('link', { name: 'The plan', exact: true }).click();
    const word = now.split(' ')[0];
    expect(
      'and the plan agrees',
      await until(async () => (await title(page).innerText()).startsWith(word))
    );
    await page.getByRole('link', { name: 'Promises', exact: true }).click();
    await button(page, 'Put them back').click();
    expect(
      'back as they were',
      await until(async () => (await group.innerText()).trim() === '30 days')
    );
    expect('with the focus on the heading', await focused(title(page)));
    await page.context().close();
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
        /async setHours\([^)]*\)\s*\{/,
        start => {
          found += 1;
          return `${start}if(window.isDown)throw new Error('down');`;
        }
      );
      await route.fulfill({ response, body });
    });
    await page.goto(`${url.replace(/\/$/, '')}/`);
    const press = page
      .getByRole('button', { name: /^One hour less for / })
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
    await field.fill('tidewire');
    const hit = page.getByRole('option').first();
    expect(
      'it finds a package',
      await until(async () => /tidewire/.test(await hit.innerText()))
    );
    await page.keyboard.press('Enter');
    expect(
      'and goes there',
      await until(() => page.url().includes('/findings/F-'))
    );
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
      '{"hours":{"ports":-4,"booking":900},"promises":3,"done":{}}',
    ]) {
      await page.evaluate(text => localStorage.setItem('darnwick', text), junk);
      await page.reload();
      expect(
        `junk in storage is ignored: ${junk}`,
        await says(page, 'Three fixes run late. Move seven hours and one does.')
      );
    }
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await button(page, 'One hour more for Booking').click();
    // Storage that fills up keeps what it had, and the page what came after.
    await page.evaluate(() => {
      const { setItem } = Storage.prototype;
      Storage.prototype.setItem = () => {
        Storage.prototype.setItem = setItem;
        throw new Error('full');
      };
    });
    await button(page, 'One hour more for Payments').click();
    await button(page, 'One hour more for Ports').click();
    const held = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('darnwick')).hours);
    expect(
      'a change made while storage was full is stored with the next',
      await until(async () => {
        const { booking, payments, ports } = await held();
        return booking === 11 && payments === 11 && ports === 15;
      }),
      await held()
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
    await other.goto(url);
    await button(other, 'Lend the seven hours').click();
    expect(
      'with storage blocked, the plan still moves',
      await says(other, 'One fix still runs late. It was three.')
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
    for (const path of [
      '/nowhere',
      '/findings/F-999',
      '/findings/constructor',
      '/teams/nobody',
    ]) {
      await page.goto(`${url.replace(/\/$/, '')}${path}`);
      expect(`${path} says there’s no page`, await says(page, 'No page here'));
    }
    await page.goto(`${url.replace(/\/$/, '')}/findings?from=constructor`);
    await title(page).waitFor();
    expect(
      'a source nobody has shows all of them',
      (await page.locator('tbody tr').count()) === 25
    );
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
      await page.goto(`${url.replace(/\/$/, '')}/promises`);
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

  async 'the-pins-are-whole'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await open(browser, url, '/', {
        viewport: { width, height: 844 },
      });
      const heads = page.locator('.strip circle');
      await heads.first().waitFor();
      let cut = await cutPins(page);
      expect(`at ${width}`, cut.length === 0, cut);
      await button(page, 'Lend the seven hours').click();
      await says(page, 'One fix still runs late. It was three.');
      cut = await cutPins(page);
      expect(`at ${width}, once hours are lent`, cut.length === 0, cut);
      // Promises this short put pins on the cloth's first day.
      await page.evaluate(() =>
        localStorage.setItem(
          'darnwick',
          '{"promises":{"Urgent":1,"High":14,"Medium":30,"Low":60}}'
        )
      );
      await page.reload();
      await heads.first().waitFor();
      const isAtTheEdge = await heads.evaluateAll(all =>
        all.some(head => Number(head.getAttribute('cx')) < 8)
      );
      expect(`at ${width}, short promises pin the first day`, isAtTheEdge);
      cut = await cutPins(page);
      expect(`at ${width}, with short promises`, cut.length === 0, cut);
      const crossed = await crossedDates(page);
      // And where they come due near the cloth's last day, whose pins have
      // their dates on the other side.
      const teams = ['booking', 'payments', 'ports', 'platform', 'crew'];
      for (const [High, Medium] of [
        [25, 60],
        [45, 65],
        [50, 50],
        [50, 65],
        [60, 60],
      ]) {
        await page.evaluate(
          kept => localStorage.setItem('darnwick', kept),
          JSON.stringify({
            hours: Object.fromEntries(teams.map(team => [team, 2])),
            promises: { Urgent: High - 5, High, Medium, Low: Medium },
          })
        );
        await page.reload();
        await heads.first().waitFor();
        crossed.push(...(await crossedDates(page)));
      }
      expect(`at ${width}, no date is over another`, !crossed.length, crossed);
      await page.context().close();
    }
  },

  async 'a-window-that-narrows'({ browser, url, expect }) {
    const page = await open(browser, url, '/promises');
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
        log?.(`darnwick: ${name}, ${type}`);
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
