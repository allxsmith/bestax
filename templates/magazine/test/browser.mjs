/**
 * Inkhollow in a real browser, against a build of its project, by
 * docs/scripts/part-browser-test.mjs (`browser-test magazine`): no page pans
 * sideways on a phone; the search finds and marks a word, a second search
 * replaces the first, and "/" goes to its field; a topic narrows a section;
 * a story's contents links go to their headings, and its link copies; the
 * plan switch changes the prices; the letter's thanks fits a phone; and a
 * writer's chart shows each title whole, on its axis, on hover and to a
 * screen reader.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const DESKTOP = 1280;

const PAGES = [
  '/',
  '/sections/essays',
  '/sections/fiction',
  '/stories/the-last-lighthouse-keepers',
  '/stories/the-orchard-in-winter',
  '/writers/maren-oakes',
  '/search',
  '/search?q=lighthouse',
  '/search?q=zeppelin',
  '/subscribe',
  '/subscribe/welcome?plan=reader',
  '/nowhere',
];

/** A page of the magazine at this width, laid out. */
async function open(browser, url, path, width = DESKTOP) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: 'reduce',
  });
  await page.goto(new URL(path, url).href);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** How far the page runs past the screen's edge. */
const over = page =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );

const SCENARIOS = {
  // ARIA allows no name on a plain div, so a screen reader ignores it.
  async 'no-plain-div-carries-a-name'({ browser, url, expect }) {
    for (const path of PAGES) {
      const page = await open(browser, url, path);
      const named = await page
        .locator(
          'div:not([role])[aria-label], div:not([role])[aria-labelledby]'
        )
        .evaluateAll(nodes => nodes.map(node => node.outerHTML.slice(0, 120)));
      expect(`${path} names no plain div`, named.length === 0, named);
      await page.close();
    }
  },

  async 'a-story-copies-its-link'({ browser, url, expect }) {
    const page = await open(browser, url, PAGES[3]);
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
    const button = page.getByRole('button', { name: 'Copy link' });
    await button.click();
    await page.getByRole('button', { name: 'Link copied' }).waitFor();
    expect(
      'the clipboard has the address',
      (await page.evaluate(() => window.navigator.clipboard.readText())) ===
        page.url()
    );
    await button.waitFor();
    expect('and the button can be used again', (await button.count()) === 1);
    await page.close();
  },

  async 'no-page-pans-on-a-phone'({ browser, url, expect }) {
    for (const width of [390, 360, 320]) {
      for (const path of PAGES) {
        const page = await open(browser, url, path, width);
        const past = await over(page);
        const menu = await page
          .locator('header')
          .getByRole('button', { name: 'Menu' })
          .boundingBox();
        expect(
          `${path} fits at ${width}px, its menu on the screen`,
          past <= 0 && menu && menu.x + menu.width <= width,
          { past, menu }
        );
        await page.close();
      }
    }
  },

  async 'search-finds-and-marks-a-word'({ browser, url, expect }) {
    const page = await open(browser, url, '/search');
    const field = page.getByRole('searchbox', { name: 'Search stories' });
    await field.fill('lighthouse');
    await field.press('Enter');
    const marks = page.locator('main article mark');
    await marks.first().waitFor();
    const words = await marks.allTextContents();
    expect(
      'every mark is the word',
      words.length > 0 && words.every(word => /^lighthouse$/i.test(word)),
      words
    );

    // A second search takes the place of the first, form and results.
    await field.fill('ferry');
    await field.press('Enter');
    await page.getByText('for “ferry”').waitFor();
    expect('one form after a second search', (await field.count()) === 1);
    const now = await marks.allTextContents();
    expect(
      'only the new word is marked',
      now.length > 0 && now.every(word => /^ferry$/i.test(word)),
      now
    );

    // "/" on the results goes to the field and keeps the search.
    await page.getByRole('radio', { name: /^All/ }).focus();
    await page.keyboard.press('/');
    expect(
      '"/" goes to the field',
      await field.evaluate(node => node === document.activeElement)
    );
    expect(
      '"/" keeps the search',
      new URL(page.url()).searchParams.get('q') === 'ferry',
      page.url()
    );
    await page.close();
  },

  async 'slash-opens-search-from-a-story'({ browser, url, expect }) {
    const page = await open(browser, url, PAGES[3]);
    await page.keyboard.press('/');
    await page.waitForURL('**/search');
    expect(
      'the field has the focus',
      await page
        .getByRole('searchbox', { name: 'Search stories' })
        .evaluate(node => node === document.activeElement)
    );
    await page.close();
  },

  async 'slash-in-the-page-viewer-keeps-the-story'({ browser, url, expect }) {
    const page = await open(browser, url, PAGES[3]);
    await page.getByRole('button', { name: 'Pages and demo tools' }).click();
    const panel = page.locator('[data-page-viewer]');
    await panel.waitFor();
    await panel.getByRole('button').first().focus();
    await page.keyboard.press('/');
    await page.waitForTimeout(200);
    expect(
      'the story stays behind the viewer',
      new URL(page.url()).pathname === PAGES[3],
      page.url()
    );
    await page.close();
  },

  async 'a-topic-narrows-a-section'({ browser, url, expect }) {
    const page = await open(browser, url, '/sections/essays');
    const count = async () =>
      parseInt(
        await page.locator('main').getByRole('status').first().textContent(),
        10
      );
    const all = await count();
    const topic = page
      .getByRole('group', { name: 'Topics' })
      .getByRole('button')
      .nth(1);
    const name = (await topic.textContent()).trim();
    await topic.click();
    const some = await count();
    expect('fewer stories', some > 0 && some < all, { name, all, some });
    expect(
      'the page lists as many as it says',
      (await page.locator('main article').count()) === some
    );
    await topic.click();
    expect('all of them again', (await count()) === all);
    await page.close();
  },

  async 'contents-links-go-to-their-headings'({ browser, url, expect }) {
    const page = await open(browser, url, PAGES[3]);
    const links = page
      .getByRole('navigation', { name: 'In this story' })
      .getByRole('link');
    const labels = await links.allTextContents();
    expect('the rail lists the headings', labels.length > 2, labels);
    for (const label of labels) {
      await links.filter({ hasText: label }).click();
      await page.waitForTimeout(150);
      const found = await page
        .locator('main h2')
        .filter({ hasText: label })
        .evaluate(node => ({
          top: Math.round(node.getBoundingClientRect().top),
          hash: decodeURIComponent(window.location.hash) === `#${node.id}`,
          atEnd:
            window.innerHeight + window.scrollY >=
            document.documentElement.scrollHeight - 1,
        }));
      expect(
        `"${label}" is at the top of the screen`,
        found.hash && (found.atEnd || (found.top >= 0 && found.top < 200)),
        found
      );
    }
    await page.close();
  },

  async 'the-plan-switch-changes-the-prices'({ browser, url, expect }) {
    const page = await open(browser, url, '/subscribe');
    const prices = async () =>
      (await page.locator('main .card').allTextContents()).map(
        card => card.match(/\$[\d,.]+/)?.[0]
      );
    const monthly = await prices();
    await page.getByRole('radio', { name: /Yearly/ }).click();
    const yearly = await prices();
    expect(
      'the paid plans change and the free one stays',
      monthly.length === yearly.length &&
        monthly.some(price => price !== '$0') &&
        monthly.every((price, i) => (price === '$0') === (price === yearly[i])),
      { monthly, yearly }
    );
    await page.getByRole('radio', { name: /Monthly/ }).click();
    expect(
      'monthly brings them back',
      String(await prices()) === String(monthly)
    );
    await page.close();
  },

  async 'the-letter-says-thanks-on-a-phone'({ browser, url, expect }) {
    const page = await open(browser, url, '/', 320);
    const field = page.getByRole('textbox', { name: 'Your email address' });
    await field.fill('reader@example.com');
    await field.press('Enter');
    const thanks = page.getByText('You’re on the list.');
    await thanks.waitFor();
    const box = await thanks.boundingBox();
    expect(
      'the thanks fits the screen',
      box.x >= 0 && box.x + box.width <= 320 && (await over(page)) <= 0,
      box
    );
    expect(
      'the keyboard is on it',
      await thanks.evaluate(
        node =>
          document.activeElement.contains(node) &&
          document.activeElement !== document.body
      )
    );
    await page.close();
  },

  async 'a-writers-chart-keeps-whole-titles'({ browser, url, expect }) {
    const page = await open(browser, url, '/writers/maren-oakes');
    const title = 'What the last lighthouse keepers wrote down';
    const chart = page
      .locator('main figure')
      .filter({ has: page.locator('table') });
    expect(
      'the table for a screen reader has the title',
      (await chart.locator('table').textContent()).includes(title)
    );
    const bars = chart.locator('.recharts-bar-rectangle');
    await bars.first().waitFor();
    const axis = await chart
      .locator('svg text')
      .evaluateAll(nodes =>
        nodes.map(node =>
          [...node.querySelectorAll('tspan')]
            .map(line => line.textContent)
            .join(' ')
        )
      );
    expect('the axis has it whole', axis.includes(title), axis);
    const seen = [];
    for (let i = 0; i < (await bars.count()); i++) {
      await bars.nth(i).hover();
      await page.waitForTimeout(150);
      seen.push(await chart.locator('.recharts-tooltip-wrapper').textContent());
    }
    expect(
      'hovering its bar shows the title',
      seen.some(text => text.includes(title)),
      seen
    );
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`magazine: ${name}`);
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
        await SCENARIOS[name]({ browser, url, expect });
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
