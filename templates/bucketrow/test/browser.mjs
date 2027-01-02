/**
 * What only a browser can show of Bucketrow: each telling, the buckets on
 * their rail, the search and where the focus goes, and every width.
 *
 *   pnpm --filter @allxsmith/bestax-docs browser-test bucketrow
 */
/* global document, getComputedStyle */

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1440, height: 900 };

async function open(
  { browser, url },
  path,
  { viewport = DESK, edit, ...options } = {}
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
  // A made-up change to the incidents, in the code as the browser gets it.
  if (edit)
    await page.route(/\.(js|ts)(\?.*)?$/, async route => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(...edit),
      });
    });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const go = async to => {
    await page.goto(new URL(to.slice(1), url).href);
    await page.locator('main h1').waitFor({ state: 'attached' });
  };
  await go(path);
  return { page, go, errors };
}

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

const heading = page => page.locator('main h1').innerText();
const reads = (page, words) =>
  settles(async () => (await heading(page)) === words);
const hook = (page, time) =>
  page.getByRole('button', { name: new RegExp(`^${time}.AM\\.`) });
const tell = (page, name) =>
  page.getByRole('radio', { name: new RegExp(`^${name}`) }).click();
const rows = page => page.locator('.told > li');
const params = page => new URL(page.url()).searchParams;

/** Types into the search, once its box has the focus. */
async function searchFor(page, words) {
  const box = page.getByRole('dialog').getByRole('combobox');
  await settles(() => box.evaluate(el => el === document.activeElement));
  await page.keyboard.type(words);
}

const SCENARIOS = {
  async telling(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/');
    expect(
      'takes no focus',
      await page.evaluate(() => document.activeElement === document.body)
    );
    expect(
      'tells the latest incident',
      (await heading(page)) === 'Passes stopped scanning at two harbors'
    );
    expect('to responders first', (await rows(page).count()) === 12);
    const side = page.getByRole('complementary');
    const heard = (await side.innerText()).replace(/\s+/g, ' ');
    expect(
      'says when each reader heard',
      ['7 minutes in', '16 minutes in', '22 minutes in'].every(words =>
        heard.includes(words)
      ),
      heard
    );
    await tell(page, 'Leaders');
    expect(
      'leaders get eight',
      await settles(async () => (await rows(page).count()) === 8)
    );
    expect(
      'and it is said',
      await settles(async () =>
        (await page.getByRole('status').allInnerTexts()).some(words =>
          words.includes('As told to leaders: 8 of 12 moments.')
        )
      )
    );
    expect('the address has it', params(page).get('for') === 'leaders');
    expect(
      'four buckets are empty',
      (await page.locator('.hook .is-empty').count()) === 4
    );
    await page.keyboard.press('ArrowRight');
    expect(
      'an arrow key moves on to customers',
      await settles(async () => (await rows(page).count()) === 4)
    );
    expect(
      'who were never told why',
      await side.getByText('Customers were never told why').isVisible()
    );
    expect(
      'every left-out one is named',
      (await side.locator('li').count()) === 8
    );
    await page.getByRole('link', { name: 'The story' }).click();
    expect(
      'the menu keeps the reader',
      (await settles(async () => !params(page).has('for'))) &&
        (await rows(page).count()) === 4
    );
    await go('/');
    expect(
      'the last reader is remembered',
      await settles(async () => (await rows(page).count()) === 4)
    );
    await go('/?for=responders');
    expect('the address comes first', (await rows(page).count()) === 12);
    await go('/?for=nobody&moment=99:99');
    expect('a wrong address is no trouble', (await rows(page).count()) === 4);
    expect('no errors', !errors.length, errors);
  },

  async toldWhy(tools) {
    const { expect } = tools;
    const words = 'Our own test server did this, and it is off.';
    const { page, errors } = await open(tools, '/?for=customers', {
      // Customers hear the cause at 9:14, long after it was found at 8:46.
      edit: [
        /(["'`])Gates are working at every harbor\. Thank you for waiting\.\1/,
        `"${words}",saysWhy:true`,
      ],
    });
    expect(
      'customers hear the cause later on',
      await page.locator('#at-0914').getByText(words).isVisible()
    );
    const side = page.getByRole('complementary');
    expect(
      'so they are not said to be never told',
      (await side.getByText('never told why').count()) === 0
    );
    expect(
      'and the panel says what it says for leaders',
      await side.getByText('Nothing here contradicts').isVisible()
    );
    expect('no errors', !errors.length, errors);
  },

  async cards(tools) {
    const { expect } = tools;
    for (const [viewport, margin] of [
      [{ width: 320, height: 700 }, 16],
      [PHONE, 16],
      [{ width: 768, height: 900 }, 24],
      [{ width: 820, height: 900 }, 24],
      [DESK, 72],
    ]) {
      const { page } = await open(tools, '/', { viewport });
      const wrong = [];
      for (const hooked of await page.locator('.hook').all()) {
        await hooked.focus();
        const card = page.locator('.moment-card');
        const name = await hooked.getAttribute('aria-label');
        await settles(async () => {
          const time = await card.locator('b').allInnerTexts();
          return time.length === 1 && name.startsWith(time[0]);
        });
        const { x, width } = await card.boundingBox();
        if (x < margin - 1 || x + width > viewport.width - margin + 1)
          wrong.push([name.slice(0, 7), x, x + width]);
      }
      expect(
        `each card keeps to the page at ${viewport.width}`,
        !wrong.length,
        wrong
      );
      await page.context().close();
    }
  },

  async row(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/');
    const rail = await page.locator('.row-rail').boundingBox();
    const middle = async time => {
      const { x, width } = await hook(page, time).boundingBox();
      return (x + width / 2 - rail.x) / rail.width;
    };
    const [first, second, last] = [
      await middle('7:42'),
      await middle('8:04'),
      await middle('9:26'),
    ];
    expect(
      'a bucket hangs where its moment happened',
      Math.abs((second - first) / (last - first) - 22 / 104) < 0.005,
      [first, second, last]
    );
    await hook(page, '8:46').hover();
    const card = page.locator('.moment-card');
    expect(
      'hovering reads it out',
      await settles(() => card.getByText('The gate test server').isVisible())
    );
    await hook(page, '8:46').click();
    expect(
      'pressing marks its row',
      await settles(() => page.locator('#at-0846.is-picked').isVisible())
    );
    expect(
      'and the button says so',
      (await hook(page, '8:46').getAttribute('aria-pressed')) === 'true'
    );
    await tell(page, 'Leaders');
    expect(
      'the next telling keeps the moment',
      await settles(async () =>
        (await page.locator('#at-0846.is-picked').innerText()).includes(
          'Our own test server'
        )
      )
    );
    await hook(page, '8:46').click();
    expect(
      'pressing again lets go',
      await settles(async () => !params(page).has('moment'))
    );
    await tell(page, 'Customers');
    await settles(async () => (await rows(page).count()) === 4);
    await hook(page, '8:46').focus();
    expect(
      'a left-out one says it is',
      await settles(() =>
        card.getByText('Left out of what customers are told.').isVisible()
      )
    );
    expect(
      'and cannot be picked',
      (await hook(page, '8:46').getAttribute('aria-pressed')) === null
    );
    await page.keyboard.press('Escape');
    expect(
      'Escape closes the card',
      await settles(async () => !(await card.isVisible()))
    );
    expect('no errors', !errors.length, errors);

    const phone = await open(tools, '/', {
      viewport: PHONE,
      hasTouch: true,
      isMobile: true,
    });
    await hook(phone.page, '8:33').tap();
    const box = await settles(() =>
      phone.page.locator('.moment-card').boundingBox()
    );
    expect(
      'a tap opens a card that fits a phone',
      box && box.x >= 0 && box.x + box.width <= PHONE.width,
      box
    );
    const marked = phone.page.locator('#at-0833.is-picked');
    expect('and marks its row', await settles(() => marked.isVisible()));
    await phone.page.locator('h1').tap();
    await settles(
      async () => !(await phone.page.locator('.moment-card').isVisible())
    );
    await hook(phone.page, '8:33').tap();
    await settles(() => phone.page.locator('.moment-card').isVisible());
    expect('a second look keeps the mark', await marked.isVisible());
    const tops = await phone.page
      .locator('.hook')
      .evaluateAll(all => all.map(one => one.getBoundingClientRect().top));
    expect('a phone has two rails', new Set(tops.map(Math.round)).size === 2);
  },

  async pages(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/during');
    expect(
      'During is as it stood',
      (await heading(page)) === 'We know what’s wrong, and not yet why'
    );
    expect(
      'with the buckets so far',
      (await page.locator('.hook').count()) === 6
    );
    expect(
      'and the notice customers had then',
      (await page.locator('.notice').innerText()).includes('since 8:04')
    );
    await page.getByRole('link', { name: 'Afterward' }).click();
    expect(
      'Afterward says where the time went',
      await reads(page, 'Most of the time went to working out why')
    );
    const parts = await page
      .locator('.part-minutes span:visible')
      .allInnerTexts();
    expect(
      'in four parts',
      parts.join() === '7 minutes,57 minutes,6 minutes,34 minutes',
      parts
    );
    await page.getByRole('link', { name: 'All incidents' }).click();
    expect(
      'All incidents counts them',
      await reads(page, 'Four incidents since February')
    );
    await page.getByRole('link', { name: 'Door badge log stopped' }).click();
    expect('a short one opens', await reads(page, 'Door badge log stopped'));
    expect(
      'in three lines',
      (await page.locator('main dt').allInnerTexts()).join() ===
        'What happened,Why,What fixed it'
    );
    expect(
      'under All incidents in the menu',
      (await page.locator('.top-pages [aria-current]').innerText()) ===
        'All incidents'
    );
    await page
      .locator('main')
      .getByRole('link', { name: 'All incidents' })
      .click();
    expect(
      'with a way back',
      await reads(page, 'Four incidents since February')
    );
    await page
      .getByRole('link', { name: 'Passes stopped scanning at two harbors' })
      .click();
    expect(
      'the full one opens the story',
      await settles(
        () =>
          new URL(page.url()).searchParams.size === 0 &&
          rows(page).first().isVisible()
      )
    );
    for (const path of ['/incidents/I-99', '/nothing/here']) {
      await go(path);
      expect(
        `${path} is an empty hook`,
        (await heading(page)) === 'An empty hook'
      );
    }
    expect('no errors', !errors.length, errors);
  },

  async search(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/afterward');
    await page.getByRole('button', { name: 'Search' }).click();
    await searchFor(page, "hold today's");
    await page.getByRole('option', { name: /12 test passes/ }).waitFor();
    await page.keyboard.press('Enter');
    expect(
      'a moment opens in the story',
      await reads(page, 'Passes stopped scanning at two harbors')
    );
    expect(
      'its row has the focus',
      await settles(() =>
        page.evaluate(() => document.activeElement?.id === 'at-0821')
      )
    );
    expect(
      'and is in view',
      await settles(async () => {
        const box = await page.locator('#at-0821').boundingBox();
        return box.y >= 0 && box.y + box.height <= DESK.height;
      })
    );
    await page.keyboard.press('ControlOrMeta+k');
    await searchFor(page, '8:21 am');
    expect(
      'a time finds its moment',
      await settles(() =>
        page.getByRole('option', { name: /12 test passes/ }).isVisible()
      )
    );
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('timetable');
    await page.keyboard.press('Enter');
    expect(
      'an incident opens its page',
      await reads(page, 'Timetable showed Saturday on a Sunday')
    );
    expect('no errors', !errors.length, errors);
  },

  async looks(tools) {
    const { expect } = tools;
    const { page } = await open(tools, '/', { colorScheme: 'light' });
    const back = () =>
      page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect('light', (await back()) === 'rgb(255, 248, 241)', await back());
    await page.getByRole('button', { name: /dark/i }).click();
    expect(
      'dark',
      await settles(async () => (await back()) === 'rgb(31, 15, 12)')
    );
    await page.keyboard.press('Tab');
    const rings = await page
      .locator('.top a, .top button, main button')
      .evaluateAll(all =>
        all
          .filter(one => one.checkVisibility() && !one.disabled)
          .filter(one => {
            one.focus({ focusVisible: true });
            return getComputedStyle(one).outlineStyle !== 'solid';
          })
          .map(one => one.textContent || one.ariaLabel)
      );
    expect('everything shows its focus', !rings.length, rings);
  },

  async widths(tools) {
    const { expect } = tools;
    for (const width of [320, 390, 640, 767, 768, 820, 1024, 1280, 1440]) {
      const { page, go } = await open(tools, '/', {
        viewport: { width, height: 900 },
      });
      for (const path of [
        '/?for=responders',
        '/?for=customers',
        '/during',
        '/afterward',
        '/incidents',
        '/incidents/I-29',
      ]) {
        await go(path);
        const wide = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(`${path} fits at ${width}`, wide <= 0, wide);
        const over = await page
          .locator('.hook, .parts-bar div, .reader-name')
          .evaluateAll(all =>
            all
              .filter(one => one.checkVisibility())
              .filter(
                one =>
                  one.scrollWidth > one.clientWidth + 1 &&
                  getComputedStyle(one).display !== 'inline'
              )
              .map(one => one.textContent || one.ariaLabel)
          );
        expect(`nothing runs over, ${path} at ${width}`, !over.length, over);
      }
      await page.context().close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const name of Object.keys(SCENARIOS)) {
        if (scenarios.length && !scenarios.includes(name)) continue;
        log?.(`bucketrow: ${name} in ${engine}`);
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
