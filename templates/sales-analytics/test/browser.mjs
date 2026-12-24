/**
 * Sales analytics' pages at a phone's width, and at a laptop's, in Chromium
 * against a build of the project, by docs/scripts/part-browser-test.mjs
 * (`browser-test sales-analytics`), signed in as the demo's first account.
 * Each page is no wider than the window, and each part that crowded a phone
 * fits (#2835): the tables scroll inside their cards, the overview's donut
 * holds its figure, the bookings figure keeps whole and the funnel takes the
 * card's width, the forecast's waterfall shows every step's name with its
 * target's label clear of the bars, a rep's win rates fill the card, its
 * open deals' figures share an edge, a stalled deal's warning lines up, and
 * a territory's reps stack. Adding a deal is held to its close date too.
 *
 * The header across the top is the app shell block's, whose own test holds
 * it to the window, so each page is measured with it hidden.
 *
 * Back, Forward, a reload and the page's own filters are tried in Firefox and
 * WebKit too.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, MutationObserver, NodeFilter, window */

const PHONES = [320, 360, 390, 768];
const PAGES = [
  '/app',
  '/app/pipeline',
  '/app/deals',
  '/app/forecast',
  '/app/reps',
  '/app/reps/maya-lindqvist',
  '/app/territories',
  '/app/account/security',
];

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

/**
 * A signed-in page at `width`, with the mock API's worker in charge, and
 * `window.linesOf(element)`: how many lines an element's text takes,
 * counted from its text alone.
 */
async function signedIn(browser, app, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.addInitScript(() => {
    window.linesOf = element => {
      const tops = new Set();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects())
          tops.add(Math.round(rect.top));
      }
      return tops.size;
    };
  });
  await page.goto(`${app}/`);
  await page.locator('h1').first().waitFor();
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  // The mock API answers a little after its worker has the page.
  const answers = () =>
    page.evaluate(async () => {
      const { headers } = await fetch('/api/demo/accounts');
      return headers.get('content-type')?.includes('json');
    });
  for (let i = 0; i < 100 && !(await answers()); i++)
    await page.waitForTimeout(50);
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
  return page;
}

/** Opens `path` and waits for its page header, with the app's header hidden. */
async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => {
    for (const header of document.querySelectorAll('header'))
      header.style.display = 'none';
  });
}

/** The panel with `title` in its heading, found in the page. */
const panel = title =>
  `.box:has(:is(h2, h3, .title):text-is(${JSON.stringify(title)}))`;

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

/** What a field reads, once it does or a second has gone: a DateInput writes a day out a moment after taking it. */
async function settled(field, want) {
  for (let i = 0; i < 20 && (await field.inputValue()) !== want; i++)
    await field.page().waitForTimeout(50);
  return field.inputValue();
}

/**
 * Watches for the page to say `words`. The answer is whether `shows`, a test
 * run in the page with `given`, held at that moment.
 */
async function whenSaid(page, words, shows, given) {
  const watch = (words, shows, given) => {
    window.wasShown = undefined;
    new MutationObserver((_, watching) => {
      if (!document.body.textContent.includes(words)) return;
      watching.disconnect();
      window.wasShown = Boolean(shows(given));
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  };
  const args = `${JSON.stringify(words)}, ${shows}, ${JSON.stringify(given)}`;
  await page.evaluate(`(${watch})(${args})`);
  return async () => {
    await page.waitForFunction(() => window.wasShown !== undefined);
    return page.evaluate(() => window.wasShown);
  };
}

const SCENARIOS = {
  // What a page says it did is on the page by the time it says so.
  async 'words-wait-for-the-page'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    // The team's call goes once every rep has sent theirs.
    const left = await page.evaluate(async () => {
      const { calls } = await (await fetch('/api/sales/forecast')).json();
      for (const { id, commit, best } of calls)
        await fetch('/api/sales/forecast/calls', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ rep: id, commit, best }),
        });
      return (await (await fetch('/api/sales/forecast')).json()).waiting;
    });
    expect('every rep has sent a call', left.length === 0, left);
    await page.goto(`${app}/app/forecast`);
    const isShown = await whenSaid(page, 'call went to the board', () =>
      document.querySelector('main').textContent.includes('Sent to the board')
    );
    await page.getByRole('button', { name: 'Submit the call' }).click();
    expect('the call is sent once the page says so', await isShown());
    await page.close();
  },

  // Every page is no wider than the window, at a phone's widths and at a
  // laptop's, where the sidebar takes its share.
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of [...PHONES, 1024]) {
      const page = await signedIn(browser, app, width);
      for (const path of PAGES) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(
          `${path} is no wider than the window, ${width}`,
          scroll <= client,
          { scroll, client }
        );
      }
      await page.close();
    }
  },

  // The tables scroll inside their cards rather than run past them.
  async 'tables-scroll-inside-their-cards'({ browser, app, expect }) {
    // On a phone the reps page lists its reps rather than tabling them, so
    // its table is held to its card where it shows.
    const tables = [
      ['/app/forecast', 'Calls by rep', 0],
      ['/app/pipeline', 'Stalled deals', 0],
      ['/app/territories', 'Every territory', 0],
      ['/app/reps', 'Every rep, ranked', 769],
    ];
    for (const width of [320, 360, 1024]) {
      const page = await signedIn(browser, app, width);
      for (const [path, label, from] of tables) {
        if (width < from) continue;
        await open(page, app, path);
        const found = await page.evaluate(name => {
          const table = document.querySelector(`table[aria-label="${name}"]`);
          const box = table.parentElement;
          const card = table.closest('.box');
          return {
            scrolls: getComputedStyle(box).overflowX,
            box: box.getBoundingClientRect().right,
            card: card.getBoundingClientRect().right,
          };
        }, label);
        expect(
          `${label} scrolls inside its card, ${width}`,
          found.scrolls === 'auto' && found.box <= found.card + 0.5,
          found
        );
      }
      await page.close();
    }
  },

  // The overview's figures keep whole: the donut's inside its hole, the
  // bookings figure on one line, and the funnel across its card on a phone.
  async 'the-overview-holds-its-figures'({ browser, app, expect }) {
    for (const width of [320, 390, 1280]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app');
      const found = await page.evaluate(() => {
        const label = document.querySelector(
          '.ring-progress.is-large .ring-progress-label'
        );
        const text = document.createRange();
        text.selectNodeContents(label);
        const bookings = [...document.querySelectorAll('.box')]
          .find(box => /Bookings against target/.test(box.textContent))
          .querySelector('p.title');
        return {
          figure: text.getBoundingClientRect().width,
          hole: label.getBoundingClientRect().width,
          bookings: window.linesOf(bookings),
        };
      });
      expect(
        `the forecast's figure fits the donut's hole, ${width}`,
        found.figure <= found.hole + 0.5,
        found
      );
      expect(
        `the bookings figure is one line, ${width}`,
        found.bookings === 1,
        found
      );
      if (width < 769) {
        const funnel = await page
          .locator(panel('Pipeline by stage'))
          .evaluate(card => {
            const chart = card.querySelector('.recharts-wrapper > svg');
            const body = card.lastElementChild.getBoundingClientRect();
            return {
              chart: chart.getBoundingClientRect().width,
              card: body.width,
            };
          });
        expect(
          `the funnel takes most of its card's width, ${width}`,
          funnel.chart >= funnel.card * 0.8,
          funnel
        );
      }
      await page.close();
    }
  },

  // On a phone the waterfall names every step in full, inside the chart, and
  // the target's label touches no bar.
  async 'the-waterfall-names-every-step'({ browser, app, expect }) {
    for (const width of [320, 390]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/forecast');
      const card = page.locator(panel('From closed to best case'));
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(2500);
      const found = await card.evaluate(box => {
        const chart = box.querySelector('.recharts-wrapper > svg');
        const edge = chart.getBoundingClientRect();
        const ticks = [
          ...chart.querySelectorAll('.recharts-cartesian-axis-tick-label text'),
        ]
          .filter(tick => !tick.textContent.startsWith('$'))
          .map(tick => {
            const rect = tick.getBoundingClientRect();
            return {
              text: tick.textContent,
              inside:
                rect.left >= edge.left - 0.5 && rect.right <= edge.right + 0.5,
            };
          });
        const target = [...chart.querySelectorAll('text')].find(
          text => text.textContent === 'Target'
        );
        const label = target.getBoundingClientRect();
        const overlaps = [
          ...chart.querySelectorAll(
            '.recharts-bar-rectangle path, .recharts-bar-rectangle rect'
          ),
        ].filter(bar => {
          const rect = bar.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.left < label.right &&
            rect.right > label.left &&
            rect.top < label.bottom &&
            rect.bottom > label.top
          );
        }).length;
        return { ticks, overlaps };
      });
      const names = [
        'Closed won',
        'Commit',
        'Best case',
        'Upside',
        'Everything',
      ];
      expect(
        `every step's name shows in full, ${width}`,
        names.every(name =>
          found.ticks.some(
            tick => tick.text.replace(/\s+/g, ' ') === name && tick.inside
          )
        ) ||
          // A two-word name may take two lines, one text per line.
          names.every(name =>
            name
              .split(' ')
              .every(word =>
                found.ticks.some(
                  tick => tick.text.includes(word) && tick.inside
                )
              )
          ),
        found.ticks
      );
      expect(
        `the target's label touches no bar, ${width}`,
        found.overlaps === 0,
        found
      );
      await page.close();
    }
  },

  // A rep's win rates fill the card on a phone, and the open deals' figures
  // share a right edge inside it.
  async 'a-rep-fills-the-card'({ browser, app, expect }) {
    for (const width of [320, 360, 390]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/reps/maya-lindqvist');
      const rates = await page
        .locator(panel('Win rate by stage'))
        .evaluate(card => {
          // The plot, the grid the marks are drawn in: a radar there left
          // its grid a quarter of the card, and bars, with their stages'
          // names beside them, leave it well over a third.
          const grid = card.querySelector(
            '.recharts-cartesian-grid, .recharts-polar-grid'
          );
          return {
            plot: grid.getBoundingClientRect().width,
            card: card.lastElementChild.getBoundingClientRect().width,
          };
        });
      expect(
        `the win rates' plot takes a good share of the card's width, ${width}`,
        rates.plot >= rates.card * 0.4,
        rates
      );
      const deals = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.box')].find(box =>
          /soonest to close/.test(box.textContent)
        );
        const figures = [...card.querySelectorAll('li strong')]
          .filter(figure => /^\$[\d,.]+[KM]?$/.test(figure.textContent.trim()))
          .map(figure => figure.getBoundingClientRect().right);
        return { figures, card: card.getBoundingClientRect().right };
      });
      expect(
        `the open deals' figures share a right edge inside the card, ${width}`,
        deals.figures.length > 1 &&
          deals.figures.every(
            right => Math.abs(right - deals.figures[0]) <= 1
          ) &&
          deals.figures[0] <= deals.card,
        deals
      );
      await page.close();
    }
  },

  // A stalled deal's warning sits at one x from row to row, on a phone and on
  // a laptop.
  async 'stalled-warnings-line-up'({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/deals');
      const xs = await page.evaluate(() =>
        [...document.querySelectorAll('table .fa-triangle-exclamation')]
          .filter(icon => icon.getBoundingClientRect().width > 0)
          .map(icon => Math.round(icon.getBoundingClientRect().left))
      );
      expect(
        `the warnings line up, ${width}`,
        xs.length > 1 && new Set(xs).size === 1,
        xs
      );
      await page.close();
    }
  },

  // A territory's reps stack, each face over the last with the initials under
  // it left clear, and each is its rep's link, named with the initials it
  // shows. The ring round a face is a box-shadow's spread, its fourth length.
  async 'a-territorys-reps-stack'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/territories');
    const stacks = await page.evaluate(() =>
      [...document.querySelectorAll('.avatars')]
        .map(group =>
          [...group.children].map(face => {
            const text = document.createRange();
            text.selectNodeContents(face);
            const lengths =
              getComputedStyle(face).boxShadow.match(/-?\d+(?:\.\d+)?px/g);
            return {
              left: face.getBoundingClientRect().left,
              right: face.getBoundingClientRect().right,
              textRight: text.getBoundingClientRect().right,
              ring: lengths?.length >= 4 ? parseFloat(lengths[3]) : NaN,
              link: face.tagName === 'A' && face.classList.contains('avatar'),
              name: face.getAttribute('aria-label') ?? '',
              shows: face.textContent.trim(),
            };
          })
        )
        .filter(group => group.length > 1)
    );
    expect(
      'a territory has more than one rep to stack',
      stacks.length > 0,
      stacks
    );
    for (const group of stacks) {
      expect(
        'the next face leaves the initials clear',
        group.every(
          (face, k) =>
            k === 0 || group[k - 1].textRight <= face.left - face.ring
        ),
        group
      );
      expect(
        'each face sits over the last, and is a link named from its initials',
        group.every(
          (face, k) =>
            face.link &&
            face.name.startsWith(face.shows) &&
            (k === 0 || face.left < group[k - 1].right)
        ),
        group
      );
    }
    await page.close();
  },

  // Adding a deal, the day it should close reads MM/DD/YYYY and goes to the
  // API as YYYY-MM-DD, typed or picked. A day before the demo's own is off
  // in the calendar, and typed, it's named and nothing is sent.
  async 'a-deals-close-date'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    const sent = [];
    page.on('request', request => {
      if (request.method() === 'POST' && /deals/.test(request.url()))
        sent.push(request.postDataJSON()?.close);
    });
    await page.goto(`${app}/app/deals`);
    const add = () =>
      page.getByRole('button', { name: 'Add a deal' }).first().click();
    const close = page.getByRole('combobox', { name: 'Expected to close' });
    const modal = page.locator('.modal.is-active');
    const calendar = page.getByRole('dialog', { name: 'Choose date' });
    const type = async (text, want = text) => {
      await close.fill('');
      await page.keyboard.type(text);
      // Past the calendar's button, out of the field as a whole.
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      return settled(close, want);
    };
    await add();
    await close.waitFor();
    expect(
      'it starts a month out',
      (await close.inputValue()) === '01/15/2027',
      await close.inputValue()
    );
    await page.getByLabel('Company').fill('Fernbrook Test');
    await page.getByLabel('Amount, in dollars').fill('5000');

    // Before the demo's day, December 16, 2026.
    expect(
      'an early day is kept',
      (await type('12102026', '12/10/2026')) === '12/10/2026'
    );
    await page.getByRole('button', { name: 'Add the deal' }).click();
    await modal.getByText('December 16 or later').waitFor();
    const early = await close.evaluate(input => ({
      focused: document.activeElement === input,
      invalid: input.getAttribute('aria-invalid'),
      described: document.getElementById(input.getAttribute('aria-describedby'))
        ?.textContent,
    }));
    expect(
      'an early day is named where focus goes',
      early.focused &&
        early.invalid === 'true' &&
        early.described === 'December 16 or later',
      early
    );
    expect('and nothing is sent', sent.length === 0, sent);

    const near = await type('12202026', '12/20/2026');
    expect('a near day is read', near === '12/20/2026', near);
    const next = await type('01202027', '01/20/2027');
    expect('the next year over it is read', next === '01/20/2027', next);
    const leap = await type('02/29/2028');
    expect('a leap day is read', leap === '02/29/2028', leap);
    // The other order is read as well, but only for a day there is.
    const iso = await type('2027-01-20', '01/20/2027');
    expect('a year first is read', iso === '01/20/2027', iso);
    for (const typed of ['2027-13-01', '2027-02-30']) {
      await close.fill(typed);
      await page.getByLabel('Company').focus();
      const named = await modal
        .locator('.help')
        .filter({ hasText: 'Use MM/DD/YYYY' })
        .waitFor({ timeout: 3000 })
        .then(
          () => true,
          () => false
        );
      expect(`${typed} is no day`, named, await close.inputValue());
      expect(
        `${typed} is refused aloud`,
        (await saidAloud(modal, 'Use MM/DD/YYYY')) &&
          (await close.getAttribute('aria-invalid')) === 'true'
      );
      await type('01/20/2027');
      expect(
        'and a day that is read clears the mark',
        (await close.getAttribute('aria-invalid')) === null
      );
    }
    await leaveThenFill(close, '02/30/2027', '2027-01-20');
    expect(
      'a day filled in at once leaves nothing to say',
      await staysQuiet(modal, 'Use MM/DD/YYYY')
    );
    // Seven digits could be January 15 or November 5.
    await close.fill('1152027');
    const moved = await pressAndMeasure(
      page.getByRole('button', { name: 'Add the deal' })
    );
    expect('leaving a bad date keeps the button still', moved === 0, moved);
    await modal
      .locator('.help')
      .filter({ hasText: 'Use MM/DD/YYYY' })
      .waitFor();
    expect('half a date sends nothing', sent.length === 0, sent);
    await type('01/20/2027');
    await close.fill('1152027');
    const spot = await page
      .getByRole('button', { name: 'Add the deal' })
      .boundingBox();
    await page.mouse.move(spot.x + spot.width / 2, spot.y + spot.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    expect(
      'and says why aloud to someone who goes straight to the button',
      await saidAloud(modal, 'Use MM/DD/YYYY')
    );
    await type('01/20/2027');

    await page.getByRole('button', { name: 'Choose date' }).click();
    await calendar.waitFor();
    const box = await calendar.boundingBox();
    expect(
      'the calendar is whole, inside the window',
      box.y >= 0 && box.y + box.height <= 900 && box.x + box.width <= 1280,
      box
    );
    await page.keyboard.press('Escape');
    await calendar.waitFor({ state: 'hidden' });
    expect('Escape closes the calendar alone', await modal.isVisible());
    await close.fill('12/20/2026');
    await page.getByLabel('Company').focus();
    await page.getByRole('button', { name: 'Choose date' }).click();
    await calendar.waitFor();
    const days = await calendar.evaluate(panel =>
      [...panel.querySelectorAll('[role="grid"] button')]
        .filter(day => /^1[56]$/.test(day.textContent.trim()))
        .map(
          day => day.disabled || day.getAttribute('aria-disabled') === 'true'
        )
    );
    expect(
      'the 15th is off and the 16th is on',
      days.join() === 'true,false',
      days
    );
    await calendar.getByText('18', { exact: true }).click();
    await page.getByRole('button', { name: 'Add the deal' }).click();
    await modal.waitFor({ state: 'hidden' });
    expect('the deal has the day', sent.join() === '2026-12-18', sent);
    await add();
    expect(
      'the next deal starts afresh',
      (await close.inputValue()) === '01/15/2027',
      await close.inputValue()
    );
    await page.close();
  },

  // A phone gets the same field, where a day is typed and shown whole.
  async 'a-phone-types-a-close-date'({ browser, app, expect }) {
    for (const width of [390, 320]) {
      const phone = {
        newPage: async () => {
          const context = await browser.newContext({
            viewport: { width, height: 844 },
            hasTouch: true,
            isMobile: true,
          });
          return context.newPage();
        },
      };
      const page = await signedIn(phone, app, width);
      await page.goto(`${app}/app/deals`);
      await page.getByRole('button', { name: 'Add a deal' }).first().click();
      const close = page.getByLabel('Expected to close');
      await close.waitFor();
      await close.fill('12/28/2027');
      await page.getByLabel('Company').tap();
      // Read now, since a phone's own field takes over a moment after the page
      // is drawn.
      expect(
        `no browser date field, ${width}`,
        (await close.getAttribute('type')) === 'text'
      );
      const [value, text, room] = await close.evaluate(input => [
        input.value,
        input.scrollWidth,
        input.clientWidth,
      ]);
      expect(
        `a day is typed and shown whole, ${width}`,
        value === '12/28/2027' && text <= room,
        { value, text, room }
      );
      await page.context().close();
    }
  },

  // Each browser restores a page's place in its own way, so each is tried.
  async 'back-returns-to-the-place'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await signedIn(browser, app, 1280);
        await page.setViewportSize({ width: 1280, height: 400 });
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
          await page.waitForURL(url => url.href.includes(address));
        };

        const [from, to] = ['/app', '/app/reps'];
        await open(page, app, from);
        await leaveAt('the first page scrolls', 150);
        await press(`a[href="${to}"]`, to);
        await isAt('a link opens a page at its top', 0);
        await leaveAt('the second page scrolls', 90);
        await page.goBack();
        await isAt('Back returns to the place', 150);
        await page.goForward();
        await isAt('and so does Forward', 90);
        await page.reload();
        await isAt('and a reload', 90);

        for (const [path, name, selector, address] of [
          [
            '/app/deals',
            'a view',
            'main a[href="/app/deals?view=at-risk"]',
            'view=at-risk',
          ],
        ]) {
          await open(page, app, path);
          await leaveAt(`${path} scrolls`, 60);
          await press(selector, address);
          await isAt(`${name} keeps ${path} where it is`, 60);
        }

        // The header's search opens the page's own form without moving it.
        await open(page, app, '/app/deals');
        await leaveAt('/app/deals scrolls again', 60);
        await page.keyboard.press('Control+k');
        await page.keyboard.type('Add a deal');
        await page.getByRole('option', { name: 'Add a deal' }).waitFor();
        await page.keyboard.press('Enter');
        await page.waitForURL(url => url.search === '?add=1');
        await isAt('adding from the search keeps the page where it is', 60);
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
      log?.(`sales-analytics: ${name}`);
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
