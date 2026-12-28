/**
 * The reviews in a real browser, against a build of its preview (an
 * invented coffee grinder), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:reviews`): the summary's sums, a row of the spread
 * filters the list and its tag takes the filter off, the sort and the
 * search, a helpful vote, the form's errors (one line that says what is
 * missing, each field marked, focus on the first) clearing as they are
 * fixed, the thank-you once it is sent, and the page never scrolling
 * sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 768, 1280];

/** The preview at this width, in a context of its own. */
async function open(browser, url, width = 1280) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

async function keepsItsWidth({ browser, url, expect }, prepare) {
  for (const width of WIDTHS) {
    const page = await open(browser, url, width);
    await prepare?.(page);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(
      `the page is no wider than the window at ${width}`,
      scrollWidth <= clientWidth,
      { scrollWidth, clientWidth }
    );
    await page.context().close();
  }
}

const titles = page =>
  page.getByRole('article').getByRole('heading').allTextContents();

async function write(page) {
  await page.getByRole('button', { name: 'Write a review' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  return dialog;
}

/**
 * What the page's live regions are given to read from here on: an alert that
 * is put in the page, and words put in a status that was there already. A
 * status that comes with its words may not be read, so it isn't counted.
 */
const listen = page =>
  page.evaluate(() => {
    window.heard = [];
    new window.MutationObserver(changes => {
      for (const { target, addedNodes } of changes)
        for (const node of addedNodes) {
          const parent = target.nodeType === 1 ? target : target.parentElement;
          const alert = node.nodeType === 1 && node.closest('[role="alert"]');
          if (alert || parent.closest('[role="status"]'))
            window.heard.push(node.textContent.trim());
        }
    }).observe(document.body, { childList: true, subtree: true });
  });
/** How many times words like these were given to read, once they have been `times`. */
const heard = async (page, words, times) => {
  const count = () =>
    page.evaluate(
      part => window.heard.filter(text => text.includes(part)).length,
      words
    );
  for (let tries = 0; tries < 20 && (await count()) < times; tries += 1)
    await page.waitForTimeout(100);
  return count();
};

/**
 * Each pale tag and notice on the page once it is dark: its words, how light
 * its background is, and how its text reads on it.
 */
const paleOnDark = async page => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  return page.evaluate(() => {
    const light = color => {
      const [r, g, b] = color
        .match(/[\d.]+/g)
        .map(value => value / 255)
        .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return [
      ...document.querySelectorAll(':is(.tag, .notification).is-light'),
    ].map(node => {
      const { color, backgroundColor } = getComputedStyle(node);
      const [low, high] = [light(color), light(backgroundColor)].sort(
        (a, b) => a - b
      );
      return {
        text: node.textContent.trim().slice(0, 30),
        ground: light(backgroundColor),
        contrast: (high + 0.05) / (low + 0.05),
      };
    });
  });
};
/** Whether they include `words`, and are all dark and read there. */
const allDark = (found, words) =>
  found.some(({ text }) => text.includes(words)) &&
  found.every(({ ground, contrast }) => ground < 0.12 && contrast >= 4.5);

const SCENARIOS = {
  async 'the-verified-tag-is-dark-on-a-dark-page'({ browser, url, expect }) {
    const page = await open(browser, url);
    const found = await paleOnDark(page);
    expect('it is dark, and reads', allDark(found, 'Verified'), found);
    await page.context().close();
  },

  'the-page-keeps-its-width': async given => {
    await keepsItsWidth(given);
    await keepsItsWidth(given, async page => {
      const dialog = await write(page);
      await dialog.getByRole('button', { name: 'Send review' }).click();
    });
  },

  async 'the-summary-adds-up'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'the rating line gives the average and links to the reviews',
      (await page.getByRole('img', { name: '4.4 out of 5' }).count()) === 2 &&
        (await page
          .getByRole('link', { name: '5 reviews' })
          .getAttribute('href')) === '#reviews'
    );
    expect(
      'each row of the spread is named with its count',
      (await page
        .getByRole('button', { name: '5 stars: 3 reviews' })
        .count()) === 1 &&
        (await page
          .getByRole('button', { name: '1 star: 0 reviews' })
          .count()) === 1
    );
    await page.context().close();
  },

  async 'a-row-of-the-spread-filters-the-list'({ browser, url, expect }) {
    const page = await open(browser, url);
    const four = page.getByRole('button', { name: '4 stars: 1 review' });
    await four.click();
    expect(
      'only the four-star review shows',
      JSON.stringify(await titles(page)) === '["Small jar"]',
      await titles(page)
    );
    expect(
      'the row is pressed and the count follows',
      (await four.getAttribute('aria-pressed')) === 'true' &&
        (await page.getByRole('status').first().textContent()) === '1 review'
    );
    await page.getByRole('button', { name: '3 stars: 1 review' }).click();
    expect('a second row adds to it', (await titles(page)).length === 2);
    // Each filter is a tag whose button takes it off.
    await page.getByRole('button', { name: 'Remove 4 stars' }).click();
    expect(
      'a tag takes its filter off',
      JSON.stringify(await titles(page)) === '["Stiff at first"]' &&
        (await four.getAttribute('aria-pressed')) === 'false',
      await titles(page)
    );
    await page.context().close();
  },

  async 'the-list-sorts-and-searches'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'it starts with the most helpful',
      (await titles(page))[0] === 'Even grind, no static'
    );
    await page.getByLabel('Sort reviews by').selectOption('lowest');
    expect(
      'lowest rated puts the three stars first',
      (await titles(page))[0] === 'Stiff at first',
      await titles(page)
    );
    await page.getByRole('searchbox').fill('thread');
    expect(
      'a search reads the reply too',
      JSON.stringify(await titles(page)) === '["Small jar"]',
      await titles(page)
    );
    await page.getByRole('searchbox').fill('no such word');
    expect(
      'and says so when nothing matches',
      (await page.getByText('No review matches').count()) === 1 &&
        (await titles(page)).length === 0
    );
    await page.context().close();
  },

  async 'a-reader-marks-a-review-helpful'({ browser, url, expect }) {
    const page = await open(browser, url);
    const first = page.getByRole('article').first();
    const yes = first.getByRole('button', { name: /^Yes/ });
    await yes.click();
    expect(
      'the count goes up and the button stays pressed',
      (await yes.textContent()).trim() === 'Yes (42)' &&
        (await yes.getAttribute('aria-pressed')) === 'true',
      await yes.textContent()
    );
    await yes.click();
    expect(
      'and back',
      (await yes.textContent()).trim() === 'Yes (41)',
      await yes.textContent()
    );
    await first.getByRole('button', { name: 'Report' }).click();
    expect(
      'a report is taken once',
      await first.getByRole('button', { name: 'Reported' }).isDisabled()
    );
    await page.context().close();
  },

  async 'the-form-says-what-is-missing'({ browser, url, expect }) {
    const page = await open(browser, url);
    const dialog = await write(page);
    const send = dialog.getByRole('button', { name: 'Send review' });
    expect(
      'an untouched form shows no error',
      (await dialog.getByRole('alert').count()) === 0
    );
    await dialog.getByLabel('Headline').fill('Good burrs');
    await dialog.getByText(/my own honest view/).click();
    await dialog.getByLabel('Your review').fill('Too short');
    await send.click();
    const alert = dialog.getByRole('alert');
    await alert.waitFor();
    expect(
      'one line names both problems',
      (await alert.textContent()).trim() ===
        'Two things are missing: a star rating and a few more words.',
      await alert.textContent()
    );
    expect(
      'each is explained at its field',
      (await dialog.getByText('Pick from one to five stars.').count()) === 1 &&
        (await dialog
          .getByText(
            'Write at least 30 characters, so others can learn from it.'
          )
          .count()) === 1 &&
        (await dialog
          .getByLabel('Your review')
          .getAttribute('aria-invalid')) === 'true'
    );
    // Focus moves a frame after the errors are drawn, so wait for it.
    const focused = await page
      .waitForFunction(
        () => Boolean(document.activeElement?.closest('.review-form-stars')),
        null,
        { timeout: 5000 }
      )
      .then(
        () => true,
        () => false
      );
    expect('focus is in the first field with a problem, the stars', focused);
    expect(
      'nothing was sent',
      (await page.getByText(/is waiting to be checked/).count()) === 0
    );
    // Each problem clears as it is fixed, without sending again.
    await dialog.getByRole('radio', { name: '4 stars' }).click();
    expect(
      'picking stars leaves one problem',
      (await alert.textContent()).trim() ===
        'One thing is missing: a few more words.' &&
        (await dialog.getByText('Pick from one to five stars.').count()) === 0,
      await alert.textContent()
    );
    await dialog
      .getByLabel('Your review')
      .fill('Even grounds every morning, and it is quiet too.');
    expect(
      'and enough words leaves none',
      (await dialog.getByRole('alert').count()) === 0 &&
        (await dialog.getByText('48 characters').count()) === 1
    );
    await send.click();
    await dialog.getByRole('heading', { name: 'Thank you' }).waitFor();
    const kept = await page
      .waitForFunction(
        () =>
          document.activeElement?.textContent === 'Back to reviews' &&
          Boolean(document.activeElement.closest('[role="dialog"]')),
        null,
        { timeout: 5000 }
      )
      .then(
        () => true,
        () => false
      );
    expect('focus stays in the dialog, on the thank-you button', kept);
    expect(
      'the review reaches the page',
      (await page.getByText(/"Good burrs", is waiting/).count()) === 1
    );
    await dialog.getByRole('button', { name: 'Back to reviews' }).click();
    await dialog.waitFor({ state: 'hidden' });
    const again = await write(page);
    expect(
      'the next one starts empty',
      (await again.getByLabel('Headline').inputValue()) === ''
    );
    await page.context().close();
  },

  async 'the-form-is-read-out'({ browser, url, expect }) {
    const page = await open(browser, url);
    const dialog = await write(page);
    await listen(page);
    await dialog.getByRole('radio', { name: '4 stars' }).click();
    await dialog.getByText(/my own honest view/).click();
    await dialog
      .getByLabel('Your review')
      .fill('Even grounds every morning, and it is quiet too.');
    // Enter in the only field with a problem, which keeps the focus.
    const headline = dialog.getByLabel('Headline');
    await headline.press('Enter');
    const once = await heard(page, 'One thing is missing', 1);
    expect('what is missing is read out', once === 1, once);
    await headline.press('Enter');
    const twice = await heard(page, 'One thing is missing', 2);
    expect('and again when it is sent the same again', twice === 2, twice);
    await headline.fill('Good burrs');
    await headline.press('Enter');
    await dialog.getByRole('heading', { name: 'Thank you' }).waitFor();
    const thanks = await heard(page, 'Thank you', 1);
    expect('the thank-you is read out', thanks >= 1, thanks);
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`reviews: ${name}`);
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
