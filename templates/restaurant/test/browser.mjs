/**
 * The restaurant at a phone's width, in a real browser, against a build of
 * the project a visitor gets, by docs/scripts/part-browser-test.mjs
 * (`browser-test restaurant`). Each scenario is one of #2830's items,
 * measured from the page:
 *
 * - The opening hours keep each time whole, and a range on one line from
 *   375 up, on two at most below it, on the home page and the visit page.
 * - The hero's stars stay in one row.
 * - The day and set menu selects show every choice whole.
 * - The chef's name and role take a line each.
 * - The private dining date field shows one calendar icon on a phone.
 * - The events contact card's copy buttons share a right edge, inside it.
 * - The hours card's header keeps its clock beside its title, as the Find
 *   us card does, with tonight's tag under the note on a phone.
 *
 * The clock is set to a Wednesday evening, when the day column holds its
 * longest name with Today under it, and to a Sunday, whose row has brunch.
 * Each check asserts what it measures is on the page, so none passes with
 * nothing to compare. The runner hands in Playwright and the build, so this
 * file imports nothing.
 */
/* global document, getComputedStyle, NodeFilter, window */

const PHONES = [320, 360, 375, 390, 768];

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

/** Leaves `field` for its form's send button, pressed before a word is said. */
const leaveToSend = async field => {
  // Lets the last line go, so it can't pass for a new one.
  await field.page().waitForTimeout(1200);
  await field.evaluate(async input => {
    input.focus();
    input.blur();
    await new Promise(done => setTimeout(done));
    input.form.querySelector('[type="submit"]').click();
  });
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

/** A Wednesday and a Sunday evening, open both nights. */
const EVENINGS = {
  wednesday: '2026-12-23T18:00:00',
  sunday: '2026-12-20T18:00:00',
};

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/**
 * A page at `width`, laid out, with the page viewer kept out of the way, at
 * the time `at` and as a phone when `phone` (a touch screen, so a field
 * that turns native on a phone does).
 */
async function open(browser, url, path, width, { at, phone, scheme } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: scheme ?? 'light',
    ...(phone ? { isMobile: true, hasTouch: true } : {}),
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem('bestax-page-viewer', 'hidden');
    } catch {
      // A page that can't store it still shows.
    }
  });
  const page = await context.newPage();
  if (at) await page.clock.setFixedTime(new Date(at));
  await page.goto(new URL(path, url).href);
  await page.locator('h1').first().waitFor();
  return { page, close: () => context.close() };
}

/**
 * The hours card's ranges, dinner and brunch: each with the lines it takes,
 * and the lines each of its times takes.
 */
const measureHours = page =>
  page.evaluate(() => {
    const card = [...document.querySelectorAll('.card')].find(c =>
      /Opening hours/.test(c.textContent)
    );
    if (!card) return null;
    const lines = (node, start = 0, end = node.textContent.length) => {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      return new Set(
        [...range.getClientRects()]
          .filter(rect => rect.width > 0)
          .map(rect => Math.round(rect.top))
      ).size;
    };
    const ranges = [];
    for (const td of card.querySelectorAll('td')) {
      const walk = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (!/\d:\d\d/.test(node.data)) continue;
        ranges.push({
          text: node.data,
          // A brunch range sits in the line that starts "Brunch".
          brunch: /^Brunch/.test(node.parentElement.parentElement.textContent),
          lines: lines(node),
          // Each time, such as "10:00 PM", on the lines it takes.
          times: [...node.data.matchAll(/\d{1,2}:\d\d\s[AP]M/g)].map(m =>
            lines(node, m.index, m.index + m[0].length)
          ),
        });
      }
    }
    return ranges;
  });

/** A select's choices, each with its width in the select's font, and its room. */
const measureSelect = (page, label) =>
  page.evaluate(name => {
    const field = [...document.querySelectorAll('label')]
      .find(l => l.textContent.trim() === name)
      ?.closest('.field');
    const select = field?.querySelector('select');
    if (!select) return null;
    const style = getComputedStyle(select);
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = style.font;
    return {
      room:
        select.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight),
      choices: [...select.options].map(option => ({
        text: option.text,
        width: pen.measureText(option.text).width,
      })),
    };
  }, label);

const SCENARIOS = {
  // A range of hours on one line from 375 up and on two at most below it,
  // each time whole, on both pages that show the card.
  async 'hours-keep-their-times'({ browser, url, expect }) {
    for (const path of ['/', '/visit'])
      for (const [day, at] of Object.entries(EVENINGS))
        for (const width of PHONES) {
          const { page, close } = await open(browser, url, path, width, { at });
          const rows = await measureHours(page);
          expect(
            `${path} shows dinner and brunch hours, ${day}, ${width}`,
            rows?.some(row => row.brunch) && rows.some(row => !row.brunch),
            rows
          );
          const most = width >= 375 ? 1 : 2;
          for (const row of rows ?? []) {
            expect(
              `"${row.text}" takes ${most === 1 ? 'one line' : 'two lines at most'}, ${path} ${day} ${width}`,
              row.lines <= most,
              row
            );
            expect(
              `each time in "${row.text}" stays whole, ${path} ${day} ${width}`,
              row.times.length > 0 && row.times.every(lines => lines === 1),
              row
            );
          }
          await close();
        }
  },

  // The four stars and the half star in one row, at every width.
  async 'stars-stay-in-a-row'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(browser, url, '/', width);
      const tops = await page.evaluate(() =>
        [
          ...(document.querySelector('[aria-label="Rated 4.8 out of 5"]')
            ?.children ?? []),
        ].map(star => Math.round(star.getBoundingClientRect().top))
      );
      expect(
        `the five stars share a row, ${width}`,
        tops.length === 5 && tops.every(top => top === tops[0]),
        tops
      );
      await close();
    }
  },

  // Every day the select offers shows whole, on a phone and in the narrow
  // column the form takes on a laptop.
  async 'day-select-shows-the-day'({ browser, url, expect }) {
    for (const width of [...PHONES, 1024]) {
      const { page, close } = await open(browser, url, '/', width, {
        at: EVENINGS.wednesday,
      });
      const select = await measureSelect(page, 'Day');
      expect(
        `the day select has days, ${width}`,
        select?.choices.length,
        select
      );
      for (const choice of select?.choices ?? [])
        expect(
          `"${choice.text}" shows whole, ${width}`,
          choice.width <= select.room,
          { ...choice, room: select.room }
        );
      await close();
    }
  },

  // Each set menu shows whole in its select.
  async 'set-menu-shows-the-choice'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(
        browser,
        url,
        '/private-dining',
        width
      );
      const select = await measureSelect(page, 'Set menu');
      expect(
        `the set menu select has menus, ${width}`,
        select?.choices.length,
        select
      );
      for (const choice of select?.choices ?? [])
        expect(
          `"${choice.text}" shows whole, ${width}`,
          choice.width <= select.room,
          { ...choice, room: select.room }
        );
      await close();
    }
  },

  // The chef's name and role each on a line of their own beside the avatar.
  async 'chef-name-on-one-line'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(browser, url, '/', width);
      const byline = await page.evaluate(() => {
        const name = [...document.querySelectorAll('strong')].find(
          s => s.textContent === 'Maren Castillo'
        );
        if (!name) return null;
        const count = el =>
          new Set([...el.getClientRects()].map(rect => Math.round(rect.top)))
            .size;
        const words = el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return count(range);
        };
        return { name: words(name), role: words(name.nextElementSibling) };
      });
      expect(
        `the chef's name and role take a line each, ${width}`,
        byline?.name === 1 && byline?.role === 1,
        byline
      );
      await close();
    }
  },

  // One calendar icon in the date field on a phone: no native date input,
  // which draws the browser's own beside the field's.
  async 'one-calendar-icon'({ browser, url, expect }) {
    for (const width of [320, 390])
      for (const scheme of ['light', 'dark']) {
        const { page, close } = await open(
          browser,
          url,
          '/private-dining',
          width,
          { phone: true, scheme }
        );
        const field = await page.evaluate(() => {
          const date = [...document.querySelectorAll('label')]
            .find(l => l.textContent.trim() === 'Date')
            ?.closest('.field');
          if (!date) return null;
          return {
            native: date.querySelectorAll('input[type="date"]').length,
            calendars: [...date.querySelectorAll('i')].filter(
              glyph =>
                /calendar/.test(glyph.className) &&
                glyph.getClientRects().length
            ).length,
          };
        });
        expect(
          `the date field shows one calendar icon, ${scheme} ${width}`,
          field?.native === 0 && field?.calendars === 1,
          field
        );
        await close();
      }
  },

  // The event's day reads month first, typed key by key or picked, stays the
  // day that was typed, and what isn't one is said beside the field.
  async 'the-event-day-reads-month-first'({ browser, url, expect }) {
    const { page, close } = await open(browser, url, '/private-dining', 1280, {
      at: EVENINGS.wednesday,
    });
    const form = page.getByRole('form', { name: 'Private dining inquiry' });
    const date = form.getByLabel('Date', { exact: true });
    const leave = async typed => {
      await form.getByRole('textbox', { name: 'Email' }).focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type(typed);
      await page.getByRole('heading', { name: /about your event/ }).click();
    };
    expect(
      'the empty field says how to write a day',
      (await date.getAttribute('placeholder')) === 'MM/DD/YYYY' &&
        (await form.getByText('As MM/DD/YYYY').count()) === 1
    );
    await leave('01/15/2027');
    expect(
      'a typed day stays as typed',
      (await date.inputValue()) === '01/15/2027',
      await date.inputValue()
    );
    await form.getByRole('button', { name: 'Choose date' }).click();
    await page
      .getByRole('dialog', { name: 'Choose date' })
      .getByText('20', { exact: true })
      .click();
    for (let i = 0; i < 40; i++) {
      if ((await date.inputValue()) === '01/20/2027') break;
      await page.waitForTimeout(50);
    }
    expect(
      'a picked day reads the same way',
      (await date.inputValue()) === '01/20/2027',
      await date.inputValue()
    );
    await leave('02/30/2027');
    expect(
      'a day that is not one is refused beside the field',
      (await date.getAttribute('aria-invalid')) === 'true' &&
        (await form
          .locator('.help')
          .filter({ hasText: 'Enter the day as MM/DD/YYYY' })
          .count()) === 1
    );
    expect(
      'and said aloud',
      await saidAloud(form, 'Enter the day as MM/DD/YYYY')
    );
    await leaveThenFill(date, '02/30/2027', '2027-02-14');
    expect(
      'a day filled in at once leaves nothing to say',
      await staysQuiet(form, 'Enter the day as MM/DD/YYYY')
    );
    // The focus goes to the name, which says nothing of the date.
    await date.fill('02/30/2027');
    await leaveToSend(date);
    expect(
      'a send that stops at the name still says it',
      await saidAloud(form, 'Enter the day as MM/DD/YYYY')
    );
    await leave('02/14/2027');
    expect(
      'until a day is read',
      (await date.getAttribute('aria-invalid')) === null
    );
    await form.getByLabel('Your name').fill('Ruth Adebayo');
    await form.getByRole('textbox', { name: 'Email' }).fill('ruth@example.com');
    await date.fill('02/30/2027');
    await leaveToSend(date);
    expect(
      'a send that stops at the date keeps how to write it, and says it once',
      (await date.evaluate(input => input === document.activeElement)) &&
        (await form
          .locator('.help')
          .filter({ hasText: 'Enter the day as MM/DD/YYYY' })
          .count()) === 1 &&
        (await staysQuiet(form, 'Enter the day as MM/DD/YYYY'))
    );
    await leave('02/14/2027');
    await form.getByRole('button', { name: /send|inquir/i }).click();
    await page
      .getByText(/February 14/)
      .first()
      .waitFor();
    await close();
  },

  // The phone number's and the address's copy buttons end on one line,
  // inside the card's padding.
  async 'copy-buttons-line-up'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(
        browser,
        url,
        '/private-dining',
        width
      );
      const card = await page.evaluate(() => {
        const host = [...document.querySelectorAll('.card')].find(
          c => /Theo Lindqvist/.test(c.textContent) && c.querySelector('button')
        );
        if (!host) return null;
        const content = host.querySelector('.card-content');
        const inner =
          content.getBoundingClientRect().right -
          parseFloat(getComputedStyle(content).paddingRight);
        return {
          inner,
          rights: [...host.querySelectorAll('button')].map(
            button => button.getBoundingClientRect().right
          ),
        };
      });
      expect(
        `the card has both copy buttons, ${width}`,
        card?.rights.length === 2,
        card
      );
      expect(
        `they share a right edge inside the card, ${width}`,
        card?.rights.every(right => level(right, card.inner)),
        card
      );
      await close();
    }
  },

  // The clock beside the title, as the Find us card's pin is, and tonight's
  // tag lined up with the title under the note on a phone, on the header's
  // row from a tablet up.
  async 'hours-header-like-find-us'({ browser, url, expect }) {
    for (const width of [...PHONES, 1024]) {
      const { page, close } = await open(browser, url, '/visit', width, {
        at: EVENINGS.wednesday,
      });
      const head = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.card')].find(c =>
          /Opening hours/.test(c.textContent)
        );
        if (!card) return null;
        const box = el => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        };
        const title = card.querySelector('h3');
        const tile = title.parentElement.previousElementSibling;
        const tags = [...card.querySelectorAll('.tag')].filter(
          tag => tag.getClientRects().length
        );
        return {
          tile: box(tile),
          title: box(title),
          text: box(title.parentElement),
          tags: tags.map(box),
        };
      });
      expect(`the hours card has its header, ${width}`, head, head);
      if (!head) {
        await close();
        continue;
      }
      expect(
        `the clock sits beside the title, ${width}`,
        head.tile.right < head.title.left &&
          head.tile.top < head.title.bottom &&
          head.tile.bottom > head.title.top,
        head
      );
      expect(`one tag shows, ${width}`, head.tags.length === 1, head.tags);
      const [tag] = head.tags;
      if (!tag) {
        await close();
        continue;
      }
      if (width <= 768)
        expect(
          `the tag sits under the note, lined up with the title, ${width}`,
          tag.top >= head.title.bottom && level(tag.left, head.title.left),
          { tag, title: head.title }
        );
      else
        expect(
          `the tag sits on the header's row, ${width}`,
          tag.top < head.text.bottom && tag.left > head.text.right,
          { tag, text: head.text }
        );
      await close();
    }
  },

  // On the page a tab opened at, a link to a section once took the page's own
  // place. Each browser restores a place in its own way, so each is tried.
  async 'back-after-a-section-link'({ playwright, url, expect }) {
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
        await page.goto(new URL('/private-dining', url).href);
        const link = page.locator('a[href="#main"]').first();
        await link.waitFor();
        await leaveAt('the page scrolls', 150);
        // Pressed where it is, since a mouse would scroll to it first.
        await link.evaluate(node => node.click());
        await page.waitForURL(url => url.hash === '#main');
        // Some browsers go to the section a moment after the address changes.
        await page.waitForTimeout(300);
        await leaveAt('and so does its section', 500);
        await page.goBack();
        await isAt('Back returns to where the link was followed', 150);
        await page.goForward();
        await isAt('and Forward to where the section was left', 500);
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`restaurant: ${name}`);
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
        await SCENARIOS[name]({ playwright, browser, url, expect });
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
