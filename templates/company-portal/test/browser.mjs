/**
 * What only a browser can show of the portal: the floor under a keyboard and a
 * pointer, a desk that hides everywhere at once, a room that knows who is busy,
 * and the forms and the slip.
 *
 *   pnpm --filter @allxsmith/bestax-docs browser-test company-portal
 */
/* global document, getComputedStyle, window */

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1440, height: 900 };

async function open(
  { browser, url },
  path,
  { viewport = DESK, ...options } = {}
) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: 'reduce',
    ...options,
  });
  await context.addInitScript(() =>
    localStorage.setItem('bestax-page-viewer', 'hidden')
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const go = async to => {
    await page.goto(new URL(to.slice(1), url).href);
    await page.locator('h1').first().waitFor();
  };
  await go(path);
  return { page, go, errors };
}

const heading = page => page.locator('main h1').innerText();
const focused = page =>
  page.evaluate(() => {
    const at = document.activeElement;
    return at?.getAttribute('aria-label') || at?.id || at?.className || '';
  });
/** Waits for `read` to give a true value, and gives back the last it gave. */
async function settles(read, wait = 4000) {
  const end = Date.now() + wait;
  let value = await read();
  while (!value && Date.now() < end) {
    await new Promise(resolve => setTimeout(resolve, 60));
    value = await read();
  }
  return value;
}

const SCENARIOS = {
  async floor(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/');
    expect(
      'takes no focus',
      await page.evaluate(() => document.activeElement === document.body)
    );
    const flag = page.locator('.floor-flag');
    expect('opens on Casey', /Casey Miller/.test(await flag.innerText()));
    const stops = page.locator('.floor-spot');
    expect(
      'is one stop for the Tab key',
      (await page.locator('.floor-spot[tabindex="0"]').count()) === 1
    );
    await page.locator('.floor-spot[tabindex="0"]').focus();
    const from = await focused(page);
    await page.keyboard.press('ArrowRight');
    const next = await focused(page);
    expect('the arrows move along it', next !== from, next);
    expect(
      'with a ring',
      await page.evaluate(
        () => getComputedStyle(document.activeElement).outlineStyle !== 'none'
      )
    );
    await page.keyboard.press('End');
    expect(
      'End goes to the last',
      (await focused(page)) === (await stops.last().getAttribute('aria-label'))
    );
    await page.getByRole('button', { name: /^Desk C2/ }).click();
    expect(
      'a free desk says so',
      await settles(async () => /C2/.test(await flag.innerText()))
    );
    await page.getByRole('link', { name: 'Book desk C2' }).click();
    await page.getByRole('button', { name: /^Book desk C2/ }).click();
    expect(
      'and is yours once booked',
      await settles(() => page.getByText(/It’s yours/).isVisible())
    );
    await page
      .getByRole('combobox', { name: 'Which day' })
      .selectOption({ index: 1 });
    expect(
      'another day names the day its rooms are for',
      await settles(() =>
        page.getByText('The rooms today, Tuesday, June 8').isVisible()
      )
    );
    await page.getByRole('radio', { name: 'Works' }).check({ force: true });
    expect(
      'another floor has its own desks',
      await settles(() => page.getByText('Kiln hall').first().isVisible())
    );
    await page.getByRole('link', { name: 'See it as a list' }).click();
    expect(
      'and a list',
      await settles(() =>
        page.getByRole('heading', { name: /Free desks/ }).isVisible()
      )
    );
    await go('/spaces?as=list');
    const book = page.getByRole('link', { name: /^Book desk/ }).first();
    const name = (await book.getAttribute('aria-label')).slice(5);
    await book.click();
    expect(
      'whose desks open on the floor',
      await settles(() =>
        page.getByRole('heading', { name, exact: false }).isVisible()
      ),
      name
    );
    await go('/spaces?what=desk');
    const offered = page.getByRole('button', { name: /^Book desk/ });
    const first = (await offered.innerText()).match(/desk (\S+)/)[1];
    await offered.focus();
    await page.keyboard.press('Enter');
    expect(
      'the desk it offers stays picked once booked',
      await settles(
        async () =>
          (await page.getByText(/It’s yours/).isVisible()) &&
          (await page.getByRole('heading', { name: `Desk ${first}` }).count())
      ),
      first
    );
    expect(
      'and the keyboard has a place',
      await settles(() =>
        page.evaluate(() => document.activeElement !== document.body)
      )
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async hidden(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/people?person=casey-miller');
    const to = async (name, path) => {
      await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name })
        .click();
      await settles(() => page.url().includes(path));
    };
    await page.getByText('Show my desk').click();
    const words = () => page.locator('main').innerText();
    expect(
      'leaves the profile',
      await settles(async () => !(await words()).includes('B2'))
    );
    expect(
      'and its drawing',
      (await page.locator('.person-floor').count()) === 0
    );
    await to('Home', '/');
    expect(
      'the floor on the home page',
      await settles(async () => !(await words()).includes('Desk B2'))
    );
    const labels = await page
      .locator('.floor-spot')
      .evaluateAll(all => all.map(each => each.getAttribute('aria-label')));
    expect(
      'and the names over it',
      !labels.some(label => /Casey|You/.test(label)),
      labels
    );
    await page.keyboard.press('/');
    await settles(async () =>
      (await focused(page)).startsWith('Search people')
    );
    await page.keyboard.type('Casey');
    expect(
      'the search finds Casey without a desk',
      await settles(async () => {
        const text = await words();
        return text.includes('Casey Miller') && !text.includes('B2');
      })
    );
    await page.locator('#search-box').fill('desk B2');
    expect(
      'and not by the desk',
      await settles(async () => !(await words()).includes('Casey Miller'))
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async rooms(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/spaces?pick=celadon');
    expect(
      'starts when the room and Casey are both free',
      await page.getByRole('button', { name: /until 2:00/ }).isVisible()
    );
    const until = page.getByRole('combobox', { name: 'Until' });
    await page
      .getByRole('combobox', { name: 'From', exact: true })
      .selectOption('11.5');
    expect(
      'the end moves with the start',
      await settles(async () => (await until.inputValue()) === '12.5'),
      await until.inputValue()
    );
    expect(
      'a taken time names who has it',
      await settles(() => page.getByText(/Glaze tests has it/).isVisible())
    );
    await until.selectOption('12');
    await page
      .getByRole('combobox', { name: 'From', exact: true })
      .selectOption('10.5');
    await until.selectOption('11.5');
    expect(
      'and the end can clear it',
      await settles(
        async () => !(await page.getByText(/Glaze tests has it/).count())
      )
    );
    expect(
      'with Casey’s own review named',
      await page.getByText(/You’re in Design review/).isVisible()
    );
    await until.selectOption('12');
    expect(
      'or make one',
      await settles(() => page.getByText(/Glaze tests has it/).isVisible())
    );
    await page
      .getByRole('combobox', { name: 'From', exact: true })
      .selectOption('15.5');
    await page.getByRole('button', { name: 'Take Priya out' }).click();
    expect(
      'taking someone out books nothing',
      await page.getByRole('button', { name: /^Book Celadon/ }).isVisible()
    );
    expect(
      'and the keyboard has a place',
      await settles(async () => (await focused(page)) === 'Add someone')
    );
    const add = page.getByRole('combobox', { name: 'Add someone' });
    const takeOut = page.getByRole('button', { name: /^Take .+ out$/ });
    const before = await takeOut.count();
    while (await add.isEnabled()) {
      const count = await takeOut.count();
      await add.selectOption({ index: 1 });
      await settles(async () => (await takeOut.count()) > count);
    }
    expect('a room can fill up', (await takeOut.count()) > before);
    await takeOut.last().click();
    expect(
      'and it has one in a full room too',
      await settles(async () => (await focused(page)) === 'Add someone')
    );
    while ((await takeOut.count()) > before) {
      const count = await takeOut.count();
      await takeOut.last().click();
      await settles(async () => (await takeOut.count()) < count);
    }
    await page.getByRole('button', { name: /^Book Celadon/ }).click();
    expect(
      'is booked',
      await settles(() => page.getByText('Celadon is yours').isVisible())
    );
    expect(
      'and on the day',
      (await page.locator('.room-row .is-mine').count()) > 0
    );
    await page.getByRole('button', { name: /^Cobalt/ }).click();
    await page.getByRole('button', { name: /^Celadon/ }).click();
    await page.getByRole('button', { name: /^Give it back/ }).click();
    expect(
      'and can go back, later too',
      await settles(
        async () => !(await page.locator('.room-row .is-mine').count())
      )
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async forms(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/requests', {
      viewport: PHONE,
    });
    const send = page.getByRole('button', { name: 'Send to IT' });
    await send.click();
    expect(
      'goes to what is missing',
      await settles(async () => (await focused(page)) === 'request-what')
    );
    await page.locator('#request-what').fill('A quieter keyboard');
    await send.click();
    expect(
      'a request goes to the top',
      await settles(async () =>
        (await page.locator('main h2').first().innerText()).includes(
          'A quieter keyboard'
        )
      )
    );

    await go('/news/post');
    await page.getByRole('button', { name: 'Bold' }).click();
    await page.getByLabel('Let people reply').focus();
    await page.keyboard.press('Space');
    await page.getByText('Dispatch', { exact: false }).first().click();
    await page.getByRole('button', { name: 'Save draft' }).click();
    expect(
      'a mark and a draft post nothing',
      page.url().endsWith('/news/post'),
      page.url()
    );
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.locator('#menu').getByRole('link', { name: 'Home' }).click();
    await page.getByRole('link', { name: 'All news' }).click();
    await page.getByRole('link', { name: 'Finish your post' }).click();
    expect(
      'a draft keeps who it’s for',
      await settles(() =>
        page.getByRole('button', { name: 'Post to 70 people' }).isVisible()
      )
    );
    expect(
      'and its switches',
      await page.getByLabel('Let people reply').isChecked()
    );
    await page.getByText('Everyone', { exact: false }).first().click();
    await page.getByRole('button', { name: 'Post to 164 people' }).click();
    expect(
      'posting opens the post',
      await settles(async () => (await heading(page)).includes('Loading bay'))
    );

    await go('/');
    const names = () =>
      page.locator('.floor').evaluate(floor => {
        const edge = floor.getBoundingClientRect();
        return [...floor.querySelectorAll('.floor-tag')]
          .filter(tag => getComputedStyle(tag).visibility !== 'hidden')
          .map(tag => tag.getBoundingClientRect())
          .map(({ left, right }) => left >= edge.left && right <= edge.right);
      });
    expect(
      'no name is cut at the edge of the floor',
      await settles(async () => (await names()).every(Boolean))
    );
    expect(
      'and it says there is more to see',
      await page.getByText('Slide the floor').isVisible()
    );
    await page.locator('.floor').evaluate(floor => floor.scrollTo(0, 0));
    expect(
      'whose names show as it slides',
      await settles(async () => {
        const shown = await names();
        return shown.length > 1 && shown.every(Boolean);
      })
    );

    await page.getByRole('button', { name: /new notices/ }).click();
    const menuBox = await page.locator('.notices .dropdown-menu').boundingBox();
    expect(
      'the notices fit the page',
      menuBox.x >= 15 && menuBox.x + menuBox.width <= PHONE.width - 15,
      menuBox
    );
    const isUp = place =>
      settles(() =>
        page.locator(place).evaluate(node => {
          const { top } = node.getBoundingClientRect();
          return top >= 0 && top < window.innerHeight * 0.6;
        })
      );
    await go('/people');
    await page.getByRole('link', { name: 'Ottoline Grieve' }).first().click();
    expect('a person picked comes into view', await isUp('#person'));
    await go('/handbook?q=');
    await page.locator('.page-list a').first().click();
    expect('and so does an answer', await isUp('#answer'));

    await go('/handbook?q=zzz');
    expect(
      'a question with no page goes to a person',
      await settles(() =>
        page.getByRole('link', { name: 'Ask a person' }).isVisible()
      )
    );
    await page.getByRole('link', { name: 'Ask a person' }).click();
    expect(
      'who gets the question',
      await settles(
        async () => (await page.locator('#request-what').inputValue()) === 'zzz'
      )
    );

    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await menu.click();
    await page.locator('#menu').getByRole('link', { name: 'Pay' }).click();
    await settles(() => page.url().endsWith('/pay'));
    expect('the menu shuts', !(await page.locator('#menu').count()));
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async leave(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/time-off');
    await page.getByRole('button', { name: 'Ask for 5 days' }).click();
    expect(
      'is sent',
      await settles(() => page.getByText('Ramona has it').isVisible())
    );
    expect(
      'and comes off the days left',
      (await page.locator('.big-number').innerText()) === '6'
    );
    await page.getByRole('button', { name: 'Cancel July 19 to 23' }).click();
    expect(
      'and comes back',
      await settles(
        async () => (await page.locator('.big-number').innerText()) === '11'
      )
    );
    await page.getByRole('radio', { name: 'My team' }).check({ force: true });
    await page.getByRole('button', { name: 'Say yes' }).click();
    expect(
      'an answer clears the question',
      await settles(async () => !(await page.getByText('Say yes').count()))
    );
    expect(
      'and the keyboard has a place',
      await page.evaluate(() => document.activeElement !== document.body)
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async tabs(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/people');
    await page.getByRole('radio', { name: 'Directory' }).focus();
    await page.keyboard.press('ArrowRight');
    await settles(() => page.url().endsWith('/people/org'));
    await settles(() =>
      page.evaluate(() => document.activeElement !== document.body)
    );
    await page.keyboard.press('ArrowLeft');
    expect(
      'the arrows go there and back',
      await settles(() => page.url().endsWith('/people')),
      page.url()
    );
    await go("/search?q=Saturday's%20creek");
    expect(
      'a typed apostrophe finds a printed one',
      await settles(() =>
        page.getByRole('link', { name: /creek clean/ }).isVisible()
      )
    );
    await go('/news/post');
    await page
      .getByRole('textbox', { name: /What’s the news/ })
      .fill('Bring:\n- gloves\n- boots');
    expect(
      'a list can follow a line',
      await settles(async () => (await page.locator('.phone li').count()) === 2)
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async widths(tools) {
    const { expect } = tools;
    for (const width of [320, 390, 768, 820, 1215, 1216, 1440]) {
      const { page, go, errors } = await open(tools, '/', {
        viewport: { width, height: 900 },
      });
      for (const path of [
        '/',
        '/people',
        '/people/org',
        '/handbook',
        '/requests',
        '/time-off',
        '/time-off?whose=team',
        '/spaces',
        '/spaces?as=list',
        '/pay',
        '/learning',
        '/news',
        '/news/kiln-hall',
        '/news/post',
        '/search?q=glaze',
      ]) {
        await go(path);
        // The body clips what sticks out, so each element is asked.
        const over = await page.evaluate(() => {
          const isHeld = node => {
            for (let up = node.parentElement; up; up = up.parentElement) {
              if (up === document.body) return false;
              if (getComputedStyle(up).overflowX !== 'visible') return true;
            }
            return true;
          };
          return [...document.querySelectorAll('header *, main *')]
            .filter(node => {
              const { right, width, height } = node.getBoundingClientRect();
              return (
                width > 1 &&
                height > 1 &&
                right > document.documentElement.clientWidth + 1 &&
                !isHeld(node)
              );
            })
            .slice(0, 3)
            .map(node => node.className || node.tagName);
        });
        expect(`${path} fits ${width}`, over.length === 0, over);
      }
      expect(`no errors at ${width}`, errors.length === 0, errors);
      await page.context().close();
    }
  },

  async looks(tools) {
    const { expect } = tools;
    const { page, go } = await open(tools, '/');
    const lightness = () =>
      page.locator('.top-bar').evaluate(node => {
        const [r, g, b] = getComputedStyle(node)
          .backgroundColor.match(/[\d.]+/g)
          .map(Number);
        return (r + g + b) / 3;
      });
    expect('a light page', (await lightness()) > 200);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    expect('turns dark', await settles(async () => (await lightness()) < 60));
    await page.reload();
    expect('and stays dark', (await lightness()) < 60);
    await go('/pay');
    await page.emulateMedia({ media: 'print' });
    expect(
      'a slip prints without the bar',
      !(await page.locator('.top-bar').isVisible())
    );
    expect(
      'and with its amount',
      await page.locator('.slip-amount').isVisible()
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const name of Object.keys(SCENARIOS)) {
        if (scenarios.length && !scenarios.includes(name)) continue;
        log?.(`company-portal: ${name} in ${engine}`);
        const expect = (step, ok, detail) => {
          if (!ok)
            log?.(
              `  failed: ${step}${detail ? ` (${JSON.stringify(detail)})` : ''}`
            );
          results.push({
            scenario: `${engine} ${name}`,
            step,
            ok: Boolean(ok),
            detail: ok ? undefined : JSON.stringify(detail),
          });
        };
        try {
          await SCENARIOS[name]({ browser, url, expect });
        } catch (error) {
          log?.(`  failed: runs (${String(error).split('\n')[0]})`);
          results.push({
            scenario: `${engine} ${name}`,
            step: 'runs',
            ok: false,
            detail: String(error),
          });
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
