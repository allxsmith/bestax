/**
 * The menu block in a real browser, against a build of its preview (an
 * invented diner), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:menu`): the tabs switch menus, a filter keeps only
 * the dishes that carry its mark and says how many, a filter that leaves a
 * menu empty shows an empty state that clears it, and a tab can turn the
 * filters off and add a list of its own. On a phone a price keeps its line
 * and a short name keeps its own, the key's names start on one line, and a
 * tab strip too wide for the window scrolls and shows that it does.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, NodeFilter */

/** Phone widths, where the preview's tabs are wider than the window. */
const PHONES = [320, 360, 390];

/** The phones', and one where the menu has room. */
const WIDTHS = [...PHONES, 768];

/** The preview at this width, laid out. */
async function openAt(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url);
  await page.locator('[role="tab"]').first().waitFor();
  return page;
}

/**
 * Runs `check` on the preview at each width, closing each page however the
 * check ends.
 */
async function atWidths(browser, url, widths, check) {
  for (const width of widths) {
    const page = await openAt(browser, url, width);
    try {
      await check(page, width);
    } finally {
      await page.close();
    }
  }
}

/**
 * The tab strip: whether it scrolls, the edges it marks as having more past
 * them, where its fades reach in from, the first and last tabs' edges, and
 * the focused tab's.
 */
const measureStrip = page =>
  page.evaluate(() => {
    const list = document.querySelector('[role="tablist"]');
    let scroller = list.parentElement;
    while (scroller && getComputedStyle(scroller).overflowX === 'visible')
      scroller = scroller.parentElement;
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const view = scroller.getBoundingClientRect();
    const fade = getComputedStyle(scroller).getPropertyValue(
      '--bulma-scroll-area-fade-size'
    );
    const focused = tabs.find(tab => tab === document.activeElement);
    return {
      page: document.documentElement.scrollWidth,
      overflows: scroller.scrollWidth > scroller.clientWidth + 1,
      start: scroller.hasAttribute('data-overflow-start'),
      end: scroller.hasAttribute('data-overflow-end'),
      fade:
        parseFloat(fade) *
        (fade.trim().endsWith('rem')
          ? parseFloat(getComputedStyle(document.documentElement).fontSize)
          : 1),
      left: view.left,
      right: view.right,
      first: tabs[0].getBoundingClientRect().left,
      last: tabs[tabs.length - 1].getBoundingClientRect().right,
      focused: focused && {
        name: focused.textContent.trim(),
        left: focused.getBoundingClientRect().left,
        right: focused.getBoundingClientRect().right,
      },
    };
  });

/** How many lines an element's text takes. */
const LINES = `el => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return new Set([...range.getClientRects()].map(r => Math.round(r.top))).size;
}`;

/**
 * Each dish the open tab shows: its name, the lines its name and its price
 * take, and how many words the name has.
 */
const measureDishes = page =>
  page.evaluate(lines => {
    const count = new Function(`return ${lines}`)();
    return [...document.querySelectorAll('[role="tabpanel"] li strong')]
      .filter(name => name.getClientRects().length > 0)
      .map(name => ({
        name: name.textContent.trim(),
        words: name.textContent.trim().split(/\s+/).length,
        nameLines: count(name),
        priceLines: count(name.nextElementSibling),
      }));
  }, LINES);

/** The dish names the open tab shows. */
const dishes = page =>
  page
    .locator('[role="tabpanel"]:visible li strong')
    .allTextContents()
    .then(names => names.map(name => name.trim()));

const press = (page, name) =>
  page.getByRole('group', { name: 'Show only' }).getByRole('button', { name });

const SCENARIOS = {
  // Each tab shows its own menu, and only its own.
  async 'tabs-switch-menus'({ page, expect }) {
    const breakfast = await dishes(page);
    expect(
      'breakfast first',
      breakfast.includes('Buttermilk pancakes'),
      breakfast
    );
    await page.getByRole('tab', { name: 'Lunch' }).click();
    const lunch = await dishes(page);
    expect(
      'lunch alone',
      lunch.includes('Patty melt') && !lunch.includes('Buttermilk pancakes'),
      lunch
    );
  },

  // A pressed filter keeps the dishes with its mark, two filters the dishes
  // with both, and the count says so; letting go brings every dish back.
  async 'filters-keep-matching-dishes'({ page, expect }) {
    await press(page, 'Vegan').click();
    expect(
      'vegan dishes only',
      JSON.stringify(await dishes(page)) ===
        JSON.stringify(['Overnight oats', 'Fruit bowl']),
      await dishes(page)
    );
    expect(
      'a section with none left goes',
      !(await page
        .getByRole('heading', { name: 'From the griddle' })
        .isVisible())
    );
    expect(
      'the count',
      (await page.getByRole('status').first().textContent())?.includes(
        '2 of 5 dishes'
      ),
      await page.getByRole('status').first().textContent()
    );
    await press(page, 'Gluten-free').click();
    expect(
      'both marks',
      JSON.stringify(await dishes(page)) === JSON.stringify(['Fruit bowl']),
      await dishes(page)
    );
    expect(
      'pressed state',
      (await press(page, 'Vegan').getAttribute('aria-pressed')) === 'true'
    );
    await press(page, 'Vegan').click();
    await press(page, 'Gluten-free').click();
    expect(
      'every dish back',
      (await dishes(page)).length === 5,
      await dishes(page)
    );
  },

  // Lunch has nothing vegan: an empty state says so and clears the filter.
  async 'empty-state-clears-the-filter'({ page, expect }) {
    await page.getByRole('tab', { name: 'Lunch' }).click();
    await press(page, 'Vegan').click();
    expect(
      'empty state',
      await page.getByText('No dish here matches').isVisible()
    );
    await page.getByRole('button', { name: 'Clear the filter' }).press('Enter');
    const focused = await page
      .waitForFunction(
        () =>
          document.activeElement?.hasAttribute('aria-pressed') &&
          document.activeElement.closest('[aria-label="Show only"]') !== null,
        null,
        { timeout: 2000 }
      )
      .then(() => true)
      .catch(() => false);
    expect('focus on a filter, not lost with the button', focused);
    expect(
      'dishes back',
      (await dishes(page)).includes('Patty melt'),
      await dishes(page)
    );
    expect(
      'filter let go',
      (await press(page, 'Vegan').getAttribute('aria-pressed')) === 'false'
    );
  },

  // The key names each mark once to a screen reader: its letters are the
  // term and its name the definition, with no second name in the tag.
  async 'the-key-names-each-mark-once'({ page, expect }) {
    const key = page
      .locator('[role="tabpanel"]:visible')
      .getByText('What the marks mean')
      .locator('xpath=ancestor::div[contains(@class, "box")][1]');
    const tree = await key.ariaSnapshot();
    const vegan = tree.match(/\bVegan\b/g)?.length ?? 0;
    expect('vegan named once', vegan === 1, tree);
    expect('its letters are the term', /term: .*\bVG\b/.test(tree), tree);
  },

  // On a phone a price never breaks, the name wraps beside it instead, and a
  // name of two words keeps one line, one as long as a menu's longest
  // included. Lunch has both.
  async 'prices-and-names-keep-their-lines'({ browser, url, expect }) {
    await atWidths(browser, url, WIDTHS, async (page, width) => {
      for (const tab of ['Breakfast', 'Lunch']) {
        await page.getByRole('tab', { name: tab }).click();
        for (const dish of await measureDishes(page)) {
          expect(
            `${dish.name}'s price is one line, ${width}`,
            dish.priceLines === 1,
            dish
          );
          if (dish.words <= 2)
            expect(
              `${dish.name} is one line, ${width}`,
              dish.nameLines === 1,
              dish
            );
        }
      }
    });
  },

  // In the key each mark's name starts on one line down the list, however
  // wide its tag.
  async 'the-key-lines-up'({ browser, url, expect }) {
    await atWidths(browser, url, WIDTHS, async (page, width) => {
      const starts = await page.evaluate(() => {
        const key = [...document.querySelectorAll('span')]
          .find(span => span.textContent === 'What the marks mean')
          ?.closest('.box');
        if (!key) return [];
        const names = ['Vegetarian', 'Vegan', 'Gluten-free', 'Contains nuts'];
        const walker = document.createTreeWalker(key, NodeFilter.SHOW_TEXT);
        const found = [];
        for (let text = walker.nextNode(); text; text = walker.nextNode()) {
          // The names a visitor sees, not a tag's copy for screen readers.
          if (!names.includes(text.textContent.trim())) continue;
          if (text.parentElement.closest('.is-sr-only')) continue;
          const range = document.createRange();
          range.selectNodeContents(text);
          found.push(range.getBoundingClientRect().left);
        }
        return found;
      });
      expect(`the key names four marks, ${width}`, starts.length === 4, starts);
      expect(
        `their names start on one line, ${width}`,
        starts.every(left => Math.abs(left - starts[0]) <= 1),
        starts
      );
    });
  },

  // A tab strip wider than a phone scrolls, without widening the page, and
  // marks the edge that has more past it, where it fades, so a visitor sees
  // there are more tabs; scrolled to its end, the last tab is whole. Where
  // they fit, the tabs sit centered, as before.
  async 'the-tab-strip-shows-it-scrolls'({ browser, url, expect }) {
    await atWidths(browser, url, WIDTHS, async (page, width) => {
      const before = await measureStrip(page);
      expect(
        `the page is as wide as the window, ${width}`,
        before.page <= width,
        before
      );
      if (!PHONES.includes(width)) {
        expect(`the tabs fit, ${width}`, !before.overflows, before);
        expect(
          `centered, ${width}`,
          Math.abs((before.first + before.last) / 2 - width / 2) <= 2,
          before
        );
        return;
      }
      expect(`the preview's tabs overflow, ${width}`, before.overflows, before);
      expect(
        `the strip marks its end, ${width}`,
        before.end && !before.start,
        before
      );
      await page
        .locator('[role="tablist"]')
        .evaluate(list => list.lastElementChild.scrollIntoView());
      await page.waitForTimeout(200);
      const after = await measureStrip(page);
      expect(
        `scrolled, the last tab is whole and the start is marked, ${width}`,
        after.last <= width + 0.5 && after.start && !after.end,
        after
      );
    });
  },

  // On a phone, the strip that scrolls takes a tab stop, and its focus ring
  // shows whole rather than clipped by the tabs around it. A tab that takes
  // focus moves clear of the fades, so it and its ring read.
  async 'focus-in-the-strip-shows'({ browser, url, expect }) {
    await atWidths(browser, url, PHONES, async (page, width) => {
      const ring = await page.evaluate(() => {
        const list = document.querySelector('[role="tablist"]');
        const frame = list.closest('.scroll-area');
        const clip = frame?.parentElement.getBoundingClientRect();
        const box = frame?.getBoundingClientRect();
        // The ring is a 2px outline 2px out from the frame.
        return box && { clip, box, room: 4 };
      });
      expect(`the strip is a scroll area, ${width}`, ring, ring);
      if (ring)
        expect(
          `its focus ring has room, ${width}`,
          ring.box.left - ring.room >= ring.clip.left - 0.5 &&
            ring.box.right + ring.room <= ring.clip.right + 0.5 &&
            ring.box.top - ring.room >= ring.clip.top - 0.5 &&
            ring.box.bottom + ring.room <= ring.clip.bottom + 0.5,
          ring
        );
      const tabs = page.getByRole('tab');
      await tabs.first().focus();
      for (let i = 0; i < (await tabs.count()); i += 1) {
        const at = await measureStrip(page);
        const focused = at.focused;
        expect(
          `the focused tab, ${focused?.name}, is clear of the fades, ${width}`,
          focused &&
            focused.left >= at.left + (at.start ? at.fade : 0) - 1 &&
            focused.right <= at.right - (at.end ? at.fade : 0) + 1,
          at
        );
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(100);
      }
    });
  },

  // Drinks turns the filters off and adds its shakes under the coffee.
  async 'a-tab-without-filters'({ page, expect }) {
    await page.getByRole('tab', { name: 'Drinks' }).click();
    expect(
      'no filters',
      (await page
        .locator('[role="tabpanel"]:visible [aria-label="Show only"]')
        .count()) === 0
    );
    expect(
      'its own list',
      await page.getByRole('heading', { name: 'Shakes' }).isVisible()
    );
    expect(
      'its dishes',
      (await dishes(page)).includes('Cold brew'),
      await dishes(page)
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`menu: ${name}`);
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
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      try {
        await page.goto(url);
        await SCENARIOS[name]({ page, browser, url, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
