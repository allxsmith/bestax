/**
 * The site footer in a real browser, against a build of its preview (an
 * invented bookshop), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:site-footer`): its links take the footer's own text
 * color, and a contact link's words are underlined, so it reads as a link
 * beside a plain contact line, while the page links are not.
 *
 * Each check reads the element that draws the words. A link's own
 * underline doesn't reach into the inline-flex icon row its words sit in, so
 * the anchor's computed style can say underline while no underline shows.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global getComputedStyle */

const DESKTOP = { width: 1280, height: 800 };

/** The element that draws these exact words in the footer. */
const words = (page, text) =>
  page.locator('footer').getByText(text, { exact: true });

const decoration = locator =>
  locator.evaluate(el => getComputedStyle(el).textDecorationLine);

const color = locator => locator.evaluate(el => getComputedStyle(el).color);

const SCENARIOS = {
  // The email is a link beside a plain address, so its words are underlined;
  // the address and the page links, a list of their own, are not.
  async 'contact-links-are-underlined'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    const email = words(page, 'hello@fernhillbooks.example');
    expect(
      "the contact link's words are underlined",
      (await decoration(email)).includes('underline'),
      await decoration(email)
    );
    expect(
      'they sit in the link',
      (await email.evaluate(el => el.closest('a')?.getAttribute('href'))) ===
        'mailto:hello@fernhillbooks.example'
    );
    const address = words(page, '12 Mill Lane');
    expect(
      'the plain contact line is not underlined',
      (await decoration(address)) === 'none',
      await decoration(address)
    );
    for (const label of ['New books', 'Events', 'About']) {
      const link = words(page, label);
      expect(
        `the page link ${label} is not underlined`,
        (await decoration(link)) === 'none',
        await decoration(link)
      );
    }
    await page.close();
  },

  // The links read in the footer's own text color, as the plain line beside
  // them does, rather than Bulma's grey, in both color schemes.
  async 'links-take-the-text-color'({ browser, url, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport: DESKTOP, colorScheme });
      await page.goto(url);
      const plain = await color(words(page, '12 Mill Lane'));
      for (const label of ['New books', 'hello@fernhillbooks.example']) {
        const link = await color(words(page, label));
        expect(
          `${label} reads in the text color, ${colorScheme}`,
          link === plain,
          { link, plain }
        );
      }
      await page.close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`site-footer: ${name}`);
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
