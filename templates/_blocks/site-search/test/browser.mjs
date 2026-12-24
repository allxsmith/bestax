/**
 * The site search in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:site-search`).
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PHONES = [320, 360, 390, 414];

const dialog = page => page.getByRole('dialog', { name: 'Search the docs' });
const field = page => dialog(page).getByRole('combobox');
const titles = page =>
  dialog(page)
    .getByRole('option')
    .evaluateAll(options => options.map(option => option.textContent));
const openIt = page =>
  page.getByRole('button', { name: 'Search the docs' }).last().click();

const SCENARIOS = {
  async 'the-keys-and-both-buttons-open-it'({ page, expect }) {
    // Until the page is drawn there is nothing to hear the keys.
    await page.getByRole('heading', { name: 'Site search' }).waitFor();
    await page.keyboard.press('ControlOrMeta+k');
    await field(page).waitFor();
    expect(
      'the field has the focus',
      await field(page).evaluate(el => el === document.activeElement)
    );
    const shown = await titles(page);
    expect('it suggests where to start', shown.length === 2, shown);
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'hidden' });
    for (const at of [0, 1]) {
      await page
        .getByRole('button', { name: 'Search the docs' })
        .nth(at)
        .click();
      await field(page).waitFor();
      await page.keyboard.press('Escape');
      await dialog(page).waitFor({ state: 'hidden' });
    }
    expect('both buttons open it', true);
  },

  async 'the-best-match-is-first-and-marked'({ page, expect }) {
    await openIt(page);
    await field(page).fill('Table');
    const shown = await titles(page);
    expect('it finds each page', shown.length === 2, shown);
    expect(
      'the match is marked',
      (await dialog(page).locator('mark').first().textContent()) === 'table'
    );
    await field(page).fill('flood');
    expect(
      'a keyword finds a page that never says it',
      (await titles(page))[0]?.startsWith('Storm surge')
    );
    await field(page).fill('summer time');
    const deep = (await titles(page))[0] ?? '';
    expect(
      'a match in the page’s words shows the words around it',
      deep.includes('summer time included'),
      deep
    );
    await field(page).fill('station summer');
    const both = (await titles(page))[0] ?? '';
    expect('it is the word only they have', both.includes('summer'), both);
    await field(page).fill("station's");
    expect(
      'a typed apostrophe finds a curly one, and marks it',
      (await dialog(page).locator('mark').first().textContent()) === 'station’s'
    );
    await field(page).fill('(');
    expect('a bracket is only a character', (await titles(page)).length === 2);
  },

  async 'a-question-finds-its-answer'({ page, expect }) {
    await openIt(page);
    await field(page).fill('How do I read the tide tables?');
    const asked = await titles(page);
    expect(
      'a question finds the page about it',
      asked.length === 1 && asked[0].startsWith('Tide tables'),
      asked
    );
    const marks = await dialog(page).locator('mark').allTextContents();
    expect(
      'and marks none of its small words',
      marks.every(mark => /^(read|tide|tables)$/i.test(mark)),
      marks
    );
    await field(page).fill('flood kafka');
    const half = await titles(page);
    expect(
      'where no page has every word, the ones with the most show',
      half.length === 1 && half[0].startsWith('Storm surge'),
      half
    );
    await field(page).fill('station highs lows warning');
    const ranked = await titles(page);
    expect(
      'the most words first, and none with far fewer than the best',
      ranked.length === 2 &&
        ranked[0].startsWith('station.table()') &&
        ranked[1].startsWith('Tide tables'),
      ranked
    );
    await field(page).fill('tides.station');
    const exact = await titles(page);
    expect(
      'a page with every word leaves out the rest',
      exact.length === 1,
      exact
    );
    await field(page).fill('kafka pulsar broker flood');
    expect(
      'and none for a search about something else',
      (await titles(page)).length === 0
    );
    await field(page).fill('surge ?');
    expect(
      'a mark after a space is no word to find',
      (await titles(page)).length === 1
    );
    await field(page).fill('where');
    expect(
      'a small word on its own is still a search',
      (await titles(page))[0]?.startsWith('tides.station()')
    );
    await field(page).fill('?');
    expect(
      'and a mark on its own is one too',
      (await titles(page)).length === 0
    );
  },

  async 'enter-goes-to-the-page'({ page, expect }) {
    await openIt(page);
    await field(page).fill('surge');
    const fill = await dialog(page)
      .locator('.command-item.is-active')
      .evaluate(el => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--bulma-primary)';
        document.body.append(probe);
        const primary = getComputedStyle(probe).color;
        probe.remove();
        return [getComputedStyle(el).backgroundColor, primary];
      });
    expect('the first result takes primary', fill[0] === fill[1], fill);
    await page.keyboard.press('Enter');
    await dialog(page).waitFor({ state: 'hidden' });
    await page.getByText('You are at /forecasts/surge').waitFor();
    expect('the page is open', true);
  },

  async 'nothing-found-offers-another-search'({ page, expect }) {
    await openIt(page);
    await field(page).fill('kafka');
    await dialog(page).getByText('Nothing matches “kafka”').first().waitFor();
    expect(
      'it links to help',
      await dialog(page)
        .getByRole('link', { name: 'Ask in the forum' })
        .isVisible()
    );
    await dialog(page).getByRole('button', { name: 'surge' }).click();
    expect(
      'a try fills the field',
      (await field(page).inputValue()) === 'surge'
    );
    expect('and finds its page', (await titles(page)).length === 1);
    expect(
      'with the focus back in the field',
      await field(page).evaluate(el => el === document.activeElement)
    );
    await field(page).fill('kafka');
    await dialog(page).getByRole('link', { name: 'Ask in the forum' }).click();
    await dialog(page).waitFor({ state: 'hidden' });
    await page.getByText('You are at /forum').waitFor();
    expect('the link to help closes it', true);
  },

  async 'no-sideways-scroll-on-a-phone'({ page, expect }) {
    for (const width of PHONES) {
      await page.setViewportSize({ width, height: 800 });
      const at = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(`no sideways scroll at ${width}`, at.scroll <= at.client, at);
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`site-search: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      try {
        await page.goto(url);
        await SCENARIOS[name]({ page, expect });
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
