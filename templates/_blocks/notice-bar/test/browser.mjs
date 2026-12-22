/**
 * The notice bar in a real browser, against a build of its preview (an
 * invented law firm's demo notice, a play-money one, and a school's that a
 * visitor can close), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:notice-bar`): the band is a note that nothing
 * announces, a phone reads the shorter line in two rows at most, a notice
 * stays unless it was given a way to close, and no width pans.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const WIDTHS = [320, 360, 390, 414, 768, 1024, 1280];
const PHONE = 390;

/** The preview at this width, laid out. */
async function open(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url);
  await page.locator('[role="note"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** Each band: the words a visitor sees, its rows of text, and its controls. */
const measure = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role="note"]')].map(band => {
      const line = band.querySelector('p');
      const seen = [...line.querySelectorAll('span, strong, a')]
        .filter(el => getComputedStyle(el).display !== 'none')
        .filter(el => !el.classList.contains('icon'))
        .filter(el => !el.querySelector('span, strong, a'));
      const size = parseFloat(getComputedStyle(line).lineHeight);
      return {
        text: line.innerText.replace(/\s+/g, ' ').trim(),
        seen: seen.map(el => el.textContent.trim()),
        rows: Math.round(line.getBoundingClientRect().height / size),
        buttons: [...band.querySelectorAll('button')].map(b =>
          b.getAttribute('aria-label')
        ),
        live: band.getAttribute('aria-live'),
        pans:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      };
    })
  );

const SCENARIOS = {
  // A note, with no live region: a screen reader reads it where it sits.
  async 'the-band-is-a-note'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const bands = await measure(page);
    expect('the preview has three bands', bands.length === 3, bands.length);
    for (const band of bands)
      expect(`"${band.text}" is no live region`, band.live === null, band.live);
    expect(
      'no element on the page is an alert or a status',
      (await page.locator('[role="alert"], [role="status"]').count()) === 0
    );
    await page.close();
  },

  // The shorter line on a phone, the full one from a tablet up, and a band
  // of two rows at most at a phone's width.
  async 'a-phone-reads-the-shorter-line'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await open(browser, url, width);
      const [first, ...rest] = await measure(page);
      const short = first.text.includes('Everyone here is invented');
      const full = first.text.includes('Marlow & Finch');
      expect(
        `the first band shows one line of the two, ${width}`,
        short !== full,
        first.text
      );
      expect(
        `the first band shows the ${width < 769 ? 'shorter' : 'full'} line, ${width}`,
        width < 769 ? short : full,
        first.text
      );
      expect(
        `the lead-in and the link stay, ${width}`,
        first.text.startsWith('Demo site.') &&
          first.text.endsWith('About this template'),
        first.text
      );
      if (width >= PHONE && width < 769)
        expect(
          `the first band is two rows at most, ${width}`,
          first.rows <= 2,
          first.rows
        );
      for (const band of [first, ...rest])
        expect(`"${band.text}" pans nothing, ${width}`, !band.pans);
      await page.close();
    }
  },

  // A notice with no onDismiss has no button, and the one that has it
  // closes.
  async 'a-notice-stays-unless-it-can-close'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const [law, money, school] = await measure(page);
    expect('the first band has no button', law.buttons.length === 0, law);
    expect('the second band has no button', money.buttons.length === 0, money);
    expect(
      'the third band has a named close button',
      school.buttons.length === 1 && school.buttons[0] === 'Close the notice',
      school.buttons
    );
    await page.getByRole('button', { name: 'Close the notice' }).click();
    const after = await measure(page);
    expect('closing takes the third band away', after.length === 2, after);
    expect(
      'the other two stay',
      after[0].text === law.text && after[1].text === money.text,
      after
    );
    expect(
      'the focus moves on from the button that closed it',
      await page
        .getByRole('button', { name: 'Show the notice' })
        .evaluate(node => node === document.activeElement)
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
      log?.(`notice-bar: ${name}`);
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
