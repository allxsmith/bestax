/**
 * The pricing block in a real browser, against a build of its preview (an
 * invented reading club, its author evenings priced a seat, and its
 * audiobooks), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:pricing`): the
 * billing switch changes every billed price and leaves a free plan's own
 * words alone, plans priced with cents keep them and take a yearly bill of
 * their own, plans that don't bill show their prices as given, and the
 * comparison is a table from a tablet up and tabs on a phone. On a phone a
 * plan's feature that wraps goes on under its own words, with the check
 * beside them, inside its card, an address included, and the comparison's
 * tabs all show, with nothing to scroll.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle, NodeFilter */

const PHONES = [320, 360, 375, 390, 414, 768];

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const SLACK = 1;

/** Each plan feature: its check's glyph and the line boxes of its words. */
const measureFeatures = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('li')]
      .filter(li => li.querySelector('.icon-text .fa-check'))
      .map(li => {
        const mark = li.querySelector('.icon-text');
        const walker = document.createTreeWalker(mark, NodeFilter.SHOW_TEXT);
        let text = walker.nextNode();
        while (text && !text.textContent.trim()) text = walker.nextNode();
        if (!text) return null;
        const range = document.createRange();
        range.selectNodeContents(text);
        const rects = [...range.getClientRects()];
        return {
          text: text.textContent.trim(),
          check: mark.querySelector('.icon').getBoundingClientRect().right,
          lines: rects.map(r => r.left),
          right: Math.max(...rects.map(r => r.right)),
          edge: li.closest('ul').getBoundingClientRect().right,
        };
      })
      .filter(Boolean)
  );

/** The text of the plan card whose heading is `name`. */
const card = (page, name) =>
  page.evaluate(
    n =>
      [...document.querySelectorAll('h3')].find(
        h => h.textContent?.trim() === n
      )?.parentElement?.textContent ?? '',
    name
  );

/** The reading club's plans that bill, by name, so no unit's words pick them. */
const BILLED = ['Shelf', 'Library'];

/** The price each billed plan shows, each under $1,000. */
const prices = page =>
  Promise.all(
    BILLED.map(async name =>
      Number((await card(page, name)).match(/\$(\d+)/)?.[1])
    )
  );

const SCENARIOS = {
  // A feature that wraps starts each line under its own words, with the
  // check to their left, where its second line started under the check.
  async 'a-feature-wraps-under-its-words'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      await page.locator('li .icon-text').first().waitFor();
      const features = await measureFeatures(page);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(`the page keeps its width, ${width}`, scrollWidth <= clientWidth, {
        scrollWidth,
        clientWidth,
      });
      if (width === 320)
        expect(
          'a feature wraps at 320',
          features.some(f => f.lines.length > 1),
          features.map(f => f.text)
        );
      for (const f of features) {
        expect(
          `${f.text} starts after its check, ${width}`,
          f.lines[0] >= f.check,
          { check: f.check, lines: f.lines }
        );
        expect(
          `${f.text} wraps under its words, ${width}`,
          f.lines.every(left => Math.abs(left - f.lines[0]) <= SLACK),
          f.lines
        );
        expect(
          `${f.text} stays inside its card, ${width}`,
          f.right <= f.edge + SLACK,
          { right: f.right, edge: f.edge }
        );
      }
      await page.close();
    }
  },

  // On a phone every plan's tab shows whole, with no strip to scroll.
  async 'every-tab-shows'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      await page.getByRole('tab').first().waitFor();
      const strip = await page.evaluate(() => {
        const tabs = document
          .querySelector('[role="tablist"]')
          .closest('.tabs');
        const box = tabs.getBoundingClientRect();
        return {
          scrollWidth: tabs.scrollWidth,
          clientWidth: tabs.clientWidth,
          right: box.right,
          tabs: [...tabs.querySelectorAll('li')].map(li => ({
            name: li.textContent.trim(),
            right: li.getBoundingClientRect().right,
          })),
        };
      });
      expect(
        `the tabs fit their strip, ${width}`,
        strip.scrollWidth <= strip.clientWidth,
        strip
      );
      for (const tab of strip.tabs)
        expect(
          `${tab.name} shows whole, ${width}`,
          tab.right <= strip.right + SLACK,
          { tab, strip: strip.right }
        );
      await page.close();
    }
  },

  // Yearly is ten months' price over twelve, rounded, on every billed plan.
  async 'yearly-lowers-every-price'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const monthly = await prices(page);
    expect(
      'a price on each billed plan',
      monthly.length === BILLED.length && monthly.every(p => p > 0),
      monthly
    );
    await page.getByRole('radio', { name: 'Yearly' }).first().click();
    const yearly = await prices(page);
    expect(
      'each yearly price is 10/12 of monthly',
      yearly.every((p, i) => p === Math.round((monthly[i] * 10) / 12)),
      { monthly, yearly }
    );
    // Two months free: the bill is ten months, whatever the rounding above.
    const body = await page.textContent('body');
    expect(
      'each yearly bill is ten months',
      monthly.every(p =>
        body.includes(`$${(p * 10).toLocaleString('en-US')} billed once a year`)
      ),
      monthly
    );
    // A billed plan with a note keeps its bill, with the note beneath it.
    const library = await card(page, 'Library');
    expect(
      'the bill and the note on a billed plan',
      library.includes('$1,200 billed once a year') &&
        library.includes('Ask us about school rates'),
      library
    );
    await page.close();
  },

  // A free plan keeps its own unit and note in both periods, with no bill.
  async 'free-plan-keeps-its-note'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    for (const period of ['Monthly', 'Yearly']) {
      await page.getByRole('radio', { name: period }).first().click();
      const text = await card(page, 'Browser');
      expect(`${period}: $0 for good`, text.includes('$0 for good'), text);
      expect(
        `${period}: its note`,
        text.includes('No card, just your library card'),
        text
      );
      expect(`${period}: no billing line`, !/billed|Billed/.test(text), text);
    }
    await page.close();
  },

  // A plan priced with cents keeps them, and a yearly bill of its own takes
  // the place of ten months: its month is that bill over twelve.
  async 'cents-and-a-yearly-bill-of-its-own'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const monthly = await card(page, 'One pair of ears');
    expect('$3.99 a month', monthly.includes('$3.99 / month'), monthly);
    await page.getByRole('radio', { name: 'Yearly' }).last().click();
    const yearly = await card(page, 'One pair of ears');
    expect(
      'yearly is $2.50 a month and one bill of $29.99',
      yearly.includes('$2.50 / month') &&
        yearly.includes('$29.99 billed once a year'),
      yearly
    );
    const body = await page.textContent('body');
    expect(
      'the switch says what these plans save, and the others two months',
      body.includes('Yearly saves 37%') &&
        body.includes('Yearly: 2 months free')
    );
    // Its ink is the color that reads on primary, whatever primary is.
    const inks = await page.evaluate(() => {
      const heading = [...document.querySelectorAll('h3')].find(
        h => h.textContent.trim() === 'One pair of ears'
      );
      const probe = document.createElement('i');
      probe.style.color =
        'hsl(var(--bulma-primary-h), var(--bulma-primary-s), var(--bulma-primary-invert-l))';
      heading.append(probe);
      const pair = [
        getComputedStyle(heading).color,
        getComputedStyle(probe).color,
      ];
      probe.remove();
      return pair;
    });
    expect('the popular plan takes the invert ink', inks[0] === inks[1], inks);
    await page.close();
  },

  // Plans that don't bill: no switch, each price as given with the
  // unit, a note only where a plan has one, and the popular tag's own words.
  async 'unbilled-plans-show-prices-as-given'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    expect(
      'no billing switch but the two for plans that bill',
      (await page.getByRole('radiogroup', { name: 'Billing' }).count()) === 2
    );
    const before = await Promise.all(
      ['A reading', 'Supper and a reading', 'The whole shop'].map(name =>
        card(page, name)
      )
    );
    expect('$8 a seat', before[0].includes('$8 a seat'), before[0]);
    expect(
      'a price past $1,000 has its comma',
      before[2].includes('$1,250 an evening'),
      before[2]
    );
    expect(
      'the note in place of a billing line',
      before[0].includes('Shelf members come free') &&
        !/billed|Billed/.test(before[0]),
      before[0]
    );
    expect(
      'no line where a plan has no note',
      before[1].includes('$35 a seat') && !/billed|Billed/.test(before[1]),
      before[1]
    );
    expect(
      'the popular tag says its own words',
      before[1].includes('Sells out first') &&
        !before[1].includes('Most popular'),
      before[1]
    );
    await page.getByRole('radio', { name: 'Yearly' }).first().click();
    const after = await Promise.all(
      ['A reading', 'Supper and a reading', 'The whole shop'].map(name =>
        card(page, name)
      )
    );
    expect(
      'the switch leaves them alone',
      after.every((text, i) => text === before[i]),
      { before, after }
    );
    await page.close();
  },

  // A table from a tablet up; on a phone the table hides and tabs show one plan.
  async 'compares-as-a-table-or-tabs'({ browser, url, expect }) {
    const wide = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await wide.goto(url);
    expect(
      'table on a desktop',
      await wide.locator('table').first().isVisible()
    );
    expect(
      'no tabs on a desktop',
      !(await wide.getByRole('tab').first().isVisible())
    );
    await wide.close();
    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await phone.goto(url);
    const tabs = phone.getByRole('tab');
    expect(
      'tabs on a phone',
      (await tabs.count()) === 3 && (await tabs.first().isVisible())
    );
    expect(
      'popular plan picked first',
      (
        await phone.getByRole('tab', { selected: true }).textContent()
      )?.includes('Shelf')
    );
    await phone.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`pricing: ${name}`);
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
