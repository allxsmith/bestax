/**
 * Skyfern Air's help in a real browser, against a build of its project, by
 * docs/scripts/part-browser-test.mjs (`browser-test help-center`): no page
 * pans sideways on a phone; the search is on every page, and finds the quick
 * answers as well as the articles; an article's contents stay in view, and
 * Back still returns to where the first page was left; the flights fit their
 * box; and the letter's problems and thanks take the keyboard.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, window */

const PAGES = [
  '/',
  '/topics/baggage',
  '/topics/refunds',
  '/articles/carry-on-size',
  '/articles/pets',
  '/search',
  '/search?q=refund',
  '/search?q=zeppelin',
  '/flights',
  '/contact',
  '/nowhere',
];

/** A page of the help at this width, laid out. */
async function open(browser, url, path, width = 1280, height = 900) {
  const page = await browser.newPage({
    viewport: { width, height },
    reducedMotion: 'reduce',
  });
  await page.goto(new URL(path, url).href);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const SCENARIOS = {
  async 'no-page-pans-on-a-phone'({ browser, url, expect }) {
    for (const width of [390, 360, 320]) {
      for (const path of PAGES) {
        const page = await open(browser, url, path, width);
        const past = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        const menu = await page.locator('.navbar-burger').boundingBox();
        expect(
          `${path} fits at ${width}px, its menu on the screen`,
          past <= 0 && menu.x + menu.width <= width,
          { past, menu }
        );
        await page.close();
      }
    }
  },

  async 'every-page-leads-to-the-search'({ browser, url, expect }) {
    for (const width of [1280, 390]) {
      const page = await open(browser, url, '/articles/pets', width);
      const link = page
        .getByRole('navigation')
        .getByRole('link', { name: 'Search help' });
      expect(`one link to it at ${width}px`, (await link.count()) === 1);
      await link.click();
      await page.waitForURL('**/search');
      const field = page.getByRole('searchbox', { name: 'Search help' });
      await field.fill('refund');
      await field.press('Enter');
      await page.getByText('for “refund”').waitFor();
      expect(
        `it finds answers at ${width}px`,
        (await page.locator('main mark').count()) > 0
      );
      await page.close();
    }
  },

  async 'the-search-hint-fits-its-field'({ browser, url, expect }) {
    for (const width of [390, 360, 320]) {
      for (const path of ['/', '/search']) {
        const page = await open(browser, url, path, width);
        const field = page
          .locator('main')
          .getByRole('searchbox', { name: 'Search help' });
        const size = await field.evaluate(node => {
          const style = getComputedStyle(node);
          const pen = document.createElement('canvas').getContext('2d');
          pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          return {
            hint: pen.measureText(node.placeholder).width,
            room:
              node.clientWidth -
              parseFloat(style.paddingLeft) -
              parseFloat(style.paddingRight),
          };
        });
        expect(
          `it shows whole on ${path} at ${width}px`,
          size.hint > 0 && size.hint <= size.room,
          size
        );
        await page.close();
      }
    }
  },

  async 'a-quick-answer-is-found-and-opens'({ browser, url, expect }) {
    const page = await open(browser, url, '/search?q=coat');
    await page.getByRole('link', { name: /Can I bring a coat/ }).click();
    await page.waitForURL('**/topics/baggage#*');
    // The results have the same words, until the topic's page replaces them.
    const answers = page.locator('.collapse');
    const answer = answers.getByText('A coat, a small bag of food');
    await answer.waitFor();
    const box = await answer.boundingBox();
    expect('it is open and in view', box.y >= 0 && box.y < 900, box);

    await page.goto(new URL('/search?q=weigh', url).href);
    await page.getByRole('link', { name: /Do you weigh cabin bags/ }).click();
    const second = answers.getByText('Sometimes, at busy gates.');
    await second.waitFor();
    expect('and one further down the list opens too', await second.isVisible());
    await page.close();
  },

  async 'a-sentence-finds-its-answer'({ browser, url, expect }) {
    for (const [words, title] of [
      ['refund my ticket', 'How do I get a refund for a canceled flight?'],
      ['How do I cancel my booking?', 'Cancel a booking'],
      ['can I bring my dog on the plane', 'Can I travel with my dog or cat?'],
      ['my bag is late', 'delayed'],
      // Found by its small word too, over the page on checked bags.
      ['check in', 'When does check-in open and close?'],
      ['when is my refund', 'How do I get a refund for a canceled flight?'],
    ]) {
      const page = await open(
        browser,
        url,
        `/search?q=${encodeURIComponent(words)}`
      );
      const found = await page.locator('.answer-row').allInnerTexts();
      expect(
        `“${words}” finds its answer`,
        found
          .slice(0, words === 'check in' ? 1 : 3)
          .join(' ')
          .toLowerCase()
          .includes(title.toLowerCase()),
        found.map(row => row.split('\n').slice(0, 3).join(' '))
      );
      await page.close();
    }
  },

  async 'the-contents-stay-in-view'({ browser, url, expect }) {
    const page = await open(browser, url, '/articles/carry-on-size');
    const links = page.locator('.on-this-page nav').getByRole('link');
    await links.last().click();
    await page.waitForTimeout(300);
    const box = await links.first().boundingBox();
    const at = await page.evaluate(() => window.scrollY);
    expect(
      'after a jump to the last part',
      at > 0 && box.y >= 0 && box.y < 900,
      { box, at }
    );
    await page.close();
  },

  // The router keeps the first page's place under the name it gives a plain
  // heading link, so a jump to a heading could lose it.
  async 'back-returns-to-the-first-pages-place'({ browser, url, expect }) {
    const page = await open(browser, url, '/', 1280, 600);
    const card = page.locator('main a[href="/articles/carry-on-size"]').first();
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 60));
    const left = await page.evaluate(() => window.scrollY);
    await card.click();
    await page.waitForURL('**/articles/carry-on-size');
    await page.locator('.on-this-page nav').getByRole('link').last().click();
    await page.waitForTimeout(300);
    await page.goBack();
    await page.goBack();
    await page.waitForURL(url);
    await page.waitForTimeout(300);
    const back = await page.evaluate(() => window.scrollY);
    expect('it does', left > 0 && Math.abs(back - left) < 5, { back, left });
    await page.close();
  },

  async 'the-flights-fit-and-narrow'({ browser, url, expect }) {
    const page = await open(browser, url, '/flights');
    const past = await page
      .locator('.table-container')
      .first()
      .evaluate(box => box.scrollWidth - box.clientWidth);
    expect('the table fits its box on a desktop', past <= 0, past);
    await page.getByRole('searchbox', { name: 'Flight or city' }).fill('sf214');
    const rows = page.locator('.flights').getByRole('rowheader');
    expect(
      'a number with no space finds its flight',
      (await rows.count()) === 1 &&
        /SF.214/.test((await rows.first().textContent()) ?? '')
    );
    await page.close();
  },

  async 'a-letter-is-checked-then-thanked'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact', 390);
    const send = page.getByRole('button', { name: 'Send message' });
    await send.click();
    await page.getByText('things and send again').waitFor();
    expect(
      'the keyboard is on the first problem',
      (await page.evaluate(() => document.activeElement.name)) === 'about'
    );
    await page.keyboard.press('Space');
    await page.getByLabel('Last name').fill('Reyes');
    await page.getByLabel('Email').fill('reyes@example.com');
    await page.getByLabel('What do you need?').fill('My bag is late.');
    await send.click();
    await page.getByRole('heading', { level: 1, name: /got your/ }).waitFor();
    expect(
      'and then on the thanks',
      await page.evaluate(() =>
        document.activeElement.textContent.includes('got your message')
      )
    );
    await page.close();
  },

  // Sent with Enter, the field has the focus already, so a screen reader hears
  // why only if the page says it, and says it again the second time.
  async 'a-refused-form-says-why'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact', 390);
    const field = page.getByLabel('Last name');
    await field.fill('Reyes');
    await page.getByLabel('Email').fill('reyes@home@example.com');
    const said = page
      .getByRole('status')
      .getByText(/Enter an email address/)
      .first();
    for (const time of ['first', 'second']) {
      await field.press('Enter');
      const heard = await said
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(
          () => true,
          () => false
        );
      expect(`it says why the ${time} time`, heard);
      // What was said clears itself, so the second time is a new line.
      if (heard) await said.waitFor({ state: 'detached' });
    }
    await page.close();
  },

  // A second miss shows the same words, so it has to be said again.
  async 'a-booking-not-found-says-so-each-time'({ browser, url, expect }) {
    const page = await open(browser, url, '/', 390);
    const field = page.getByLabel('Booking code');
    await field.fill('AAAAAA');
    const said = page.getByRole('status').getByText(/We can’t find that one/);
    for (const time of ['first', 'second']) {
      await field.press('Enter');
      const heard = await said
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(
          () => true,
          () => false
        );
      expect(`it says so the ${time} time`, heard);
      const cleared = await said
        .waitFor({ state: 'detached', timeout: 3000 })
        .then(
          () => true,
          () => false
        );
      expect(`the ${time} line clears for the next`, cleared);
    }
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`help-center: ${name}`);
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
