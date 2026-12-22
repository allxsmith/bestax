/**
 * The doc parts in a real browser, against a build of their preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:doc-parts`).
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PHONES = [320, 360, 390, 414];

const SCENARIOS = {
  async 'a-language-is-kept-between-visits'({ page, expect }) {
    const code = page.locator('.doc-code-tabs .code-block:visible');
    expect(
      'the first language shows',
      (await code.textContent()).includes('await tides.station')
    );
    await page.getByRole('tab', { name: 'Python' }).click();
    expect(
      'a tab shows its own',
      (await code.textContent()).includes('days=1')
    );
    await page.reload();
    expect(
      'and a reload keeps it',
      (await page
        .getByRole('tab', { name: 'Python' })
        .getAttribute('aria-selected')) === 'true'
    );
  },

  async 'yes-is-thanked-and-the-thanks-takes-the-focus'({ page, expect }) {
    await page.getByRole('button', { name: 'Yes' }).click();
    const said = await page.evaluate(
      () => document.activeElement?.textContent ?? ''
    );
    expect('the thanks has the focus', said.includes('Thanks'), said);
  },

  async 'no-asks-what-was-missing'({ page, expect }) {
    const no = page.getByRole('button', { name: 'No', exact: true });
    await no.click();
    expect(
      'it says it is open',
      (await no.getAttribute('aria-expanded')) === 'true'
    );
    await page.getByText('An example would help').click();
    await page.getByLabel('Anything else').fill('A table for a whole year.');
    await page.getByRole('button', { name: 'Send' }).click();
    expect(
      'sending is thanked',
      await page.getByText('Thanks for telling us').isVisible()
    );
    expect('and the form goes', (await page.locator('form').count()) === 0);
  },

  async 'a-heading-links-to-itself-and-the-contents-follow'({ page, expect }) {
    await page.getByRole('link', { name: 'Link to Options' }).click();
    expect('the address names it', page.url().endsWith('#options'), page.url());
    const current = page.locator('.on-this-page [aria-current]');
    await current.waitFor();
    expect('the contents mark it', (await current.textContent()) === 'Options');
  },

  async 'contents-taller-than-the-window-scroll'({ page, expect }) {
    await page.setViewportSize({ width: 1280, height: 140 });
    await page.evaluate(() => window.scrollTo(0, 600));
    const nav = page.locator('.on-this-page > nav');
    const sizes = await nav.evaluate(el => [
      el.scrollHeight,
      el.clientHeight,
      el.parentElement.getBoundingClientRect().bottom,
    ]);
    expect('the list scrolls', sizes[0] > sizes[1], sizes);
    expect('and its foot is in the window', sizes[2] <= 140, sizes);
  },

  async 'no-sideways-scroll-on-a-phone'({ page, expect }) {
    for (const width of PHONES) {
      await page.setViewportSize({ width, height: 800 });
      const cut = await page.locator('.doc-field-type').evaluateAll(types =>
        types
          .filter(type => {
            const panel = type.closest('.doc-panel').getBoundingClientRect();
            return (
              type.getBoundingClientRect().right > panel.right ||
              type.scrollHeight > type.clientHeight + 1
            );
          })
          .map(type => type.textContent)
      );
      expect(`every type is whole at ${width}`, cut.length === 0, cut);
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
      log?.(`doc-parts: ${name}`);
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
