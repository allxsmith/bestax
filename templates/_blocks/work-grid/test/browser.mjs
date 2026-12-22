/**
 * The work grid in a real browser, against a build of its preview (an
 * invented studio's work as bare cards under poster covers, and a
 * developer's tools as Cards with a slot cover), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:work-grid`): the
 * grid keeps its columns, a poster cover is four by three with its words
 * readable on its color, a click anywhere on a card opens its page while a
 * footer's buttons stay their own, the feet along a row of Cards line up,
 * and no width pans.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PHONE = 390;
// Bulma's fixed grid counts its columns by its own width, so a tablet's
// count starts once the grid itself is a tablet wide.
const TABLET = 960;
const DESKTOP = 1280;

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/** The preview at this width, laid out. */
async function open(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url);
  await page.locator('#tools .card').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** How many cells the first row of a group's grid holds. */
const across = (page, id) =>
  page.evaluate(group => {
    const cells = [...document.querySelectorAll(`#${group} .cell`)];
    const top = cells[0].getBoundingClientRect().top;
    return cells.filter(
      cell => Math.abs(cell.getBoundingClientRect().top - top) <= 1
    ).length;
  }, id);

/** WCAG's contrast ratio between two `rgb()` colors. */
function contrast(a, b) {
  const lum = color => {
    const [r, g, bl] = color
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number)
      .map(v => v / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SCENARIOS = {
  // 1, 2 and 2 across for the default, and 1, 2 and 3 with columns={3}.
  async 'the-grid-keeps-its-columns'({ browser, url, expect }) {
    const want = { work: [1, 2, 2], tools: [1, 2, 3] };
    for (const [i, width] of [PHONE, TABLET, DESKTOP].entries()) {
      const page = await open(browser, url, width);
      for (const [id, counts] of Object.entries(want)) {
        const got = await across(page, id);
        expect(
          `${id} is ${counts[i]} across, ${width}`,
          got === counts[i],
          got
        );
      }
      expect(
        `nothing pans, ${width}`,
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        )
      );
      await page.close();
    }
  },

  // Four by three, the big icon inside it, and the words at 4.5:1 or more
  // on every tone, in light and dark.
  async 'a-poster-cover-reads'({ browser, url, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width: DESKTOP, height: 900 },
        colorScheme,
      });
      await page.goto(url);
      await page.locator('#work .work-cover').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const covers = await page.evaluate(() =>
        [...document.querySelectorAll('#work .work-cover')].map(cover => {
          const box = cover.getBoundingClientRect();
          const mark = cover
            .querySelector('.work-cover-mark')
            .getBoundingClientRect();
          const line = cover.querySelector('.work-cover-line');
          return {
            words: line.textContent.trim(),
            ratio: box.width / box.height,
            markInside:
              mark.left >= box.left &&
              mark.right <= box.right &&
              mark.top >= box.top &&
              mark.bottom <= box.bottom,
            markHidden: cover
              .querySelector('.work-cover-mark')
              .getAttribute('aria-hidden'),
            field: getComputedStyle(cover).backgroundColor,
            ink: getComputedStyle(line).color,
          };
        })
      );
      expect(
        `the preview shows all eight tones, ${colorScheme}`,
        covers.length === 8,
        covers.length
      );
      for (const cover of covers) {
        expect(
          `"${cover.words}" is four by three, ${colorScheme}`,
          Math.abs(cover.ratio - 4 / 3) < 0.01,
          cover.ratio
        );
        expect(
          `"${cover.words}" keeps its big icon inside, ${colorScheme}`,
          cover.markInside
        );
        expect(
          `"${cover.words}" hides its big icon from a screen reader, ${colorScheme}`,
          cover.markHidden === 'true',
          cover.markHidden
        );
        const ratio = contrast(cover.field, cover.ink);
        expect(
          `"${cover.words}" reads on its color, ${colorScheme}`,
          ratio >= 4.5,
          { ratio, field: cover.field, ink: cover.ink }
        );
      }
      await page.close();
    }
  },

  // The big icon goes by its cover's width, so it clears the wordmark on a
  // narrow cover in a wide window, and an opening cover has its own padding.
  async 'a-cover-fits-its-big-icon'({ browser, url, expect }) {
    for (const width of [320, PHONE, 820, TABLET, DESKTOP]) {
      const page = await open(browser, url, width);
      const measure = () =>
        [...document.querySelectorAll('.work-cover')].map(cover => {
          const mark = cover
            .querySelector('.work-cover-mark')
            .getBoundingClientRect();
          const words = document.createRange();
          words.selectNodeContents(cover.querySelector('.work-cover-wordmark'));
          return {
            words: words.toString(),
            meets: [...words.getClientRects()].some(
              r =>
                r.right > mark.left &&
                r.left < mark.right &&
                r.bottom > mark.top &&
                r.top < mark.bottom
            ),
          };
        });
      for (const dir of ['ltr', 'rtl']) {
        await page.evaluate(to => (document.documentElement.dir = to), dir);
        for (const { words, meets } of await page.evaluate(measure))
          expect(`"${words}" clears its big icon, ${width} ${dir}`, !meets);
      }
      const padding = await page.evaluate(
        () =>
          getComputedStyle(document.querySelector('#hero .work-cover'))
            .paddingLeft
      );
      expect(
        `an opening cover has its own padding, ${width}`,
        padding === (width < 769 ? '24px' : '48px'),
        padding
      );
      await page.close();
    }
  },

  // A link or a control in the cover, the title's tag or the description is
  // pressed itself, not the link that lies over the card.
  async 'a-control-in-the-card-is-its-own'({ browser, url, expect }) {
    const page = await open(browser, url, DESKTOP);
    const tops = await page.evaluate(() => {
      const card = document.querySelector('#tools .card');
      const controls = [...card.querySelectorAll('a, button')].filter(
        el => !el.classList.contains('is-overlay')
      );
      return controls.map(el => {
        el.scrollIntoView({ block: 'center' });
        const box = el.getBoundingClientRect();
        const top = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2
        );
        return {
          name: el.getAttribute('aria-label') ?? el.textContent.trim(),
          own: el.contains(top),
        };
      });
    });
    expect(
      'the first Card has its copy button, title, kind, link and two actions',
      tops.length === 6,
      tops
    );
    for (const { name, own } of tops)
      expect(`"${name}" is on top of the card's link`, own);
    await page.close();
  },

  // A click on the cover opens the card's page; the title is the one link
  // in the tab order; a footer's button is pressed without leaving.
  async 'a-click-anywhere-opens-the-card'({ browser, url, expect }) {
    const page = await open(browser, url, DESKTOP);
    const links = await page.evaluate(() => {
      const card = document.querySelector('#work .cell');
      return [...card.querySelectorAll('a')].map(a => ({
        text: a.textContent.trim(),
        href: a.getAttribute('href'),
        hidden: a.getAttribute('aria-hidden'),
        tabIndex: a.tabIndex,
      }));
    });
    expect(
      'a card has its title link and one hidden link over it',
      links.length === 2 &&
        links.filter(l => l.hidden === 'true' && l.tabIndex === -1 && !l.text)
          .length === 1 &&
        links.every(l => l.href === '/work/tidewater'),
      links
    );
    expect(
      'the arrow is no link and no button',
      (await page
        .locator('#work .cell')
        .first()
        .getByRole('button')
        .count()) === 0
    );
    // A pointer at the cover's middle, where the hidden link lies over it.
    const press = async selector => {
      const box = await page.locator(selector).first().boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      // The router moves in a transition, a moment after the click.
      await page
        .waitForURL(to => to.pathname !== '/', { timeout: 2000 })
        .catch(() => {});
    };
    await press('#work .work-cover');
    expect(
      'a click on the cover opens the project',
      new URL(page.url()).pathname === '/work/tidewater',
      page.url()
    );
    await page.goBack();
    await page.locator('#tools .card').first().waitFor();
    await page
      .locator('#tools .card')
      .first()
      .getByRole('button', { name: 'Source' })
      .click();
    // Long enough for the router to have moved, had the link taken the click.
    await page.waitForTimeout(500);
    expect(
      'a footer button under a whole-card link is pressed, and the page stays',
      new URL(page.url()).pathname === '/',
      page.url()
    );
    await press('#tools .work-slot-cover');
    expect(
      "a click on a Card's cover opens its page",
      new URL(page.url()).pathname === '/projects/marlinspike',
      page.url()
    );
    await page.close();
  },

  // Cards along a row end level, and so do their footers, whatever the
  // length of their titles and descriptions.
  async 'the-feet-along-a-row-line-up'({ browser, url, expect }) {
    const page = await open(browser, url, DESKTOP);
    const cards = await page.evaluate(() =>
      [...document.querySelectorAll('#tools .card')].map(card => ({
        bottom: card.getBoundingClientRect().bottom,
        foot: card
          .querySelector('.card-content')
          .lastElementChild.getBoundingClientRect().top,
        lines: card.querySelector('h3').getClientRects().length,
      }))
    );
    expect('the preview has three Cards', cards.length === 3, cards.length);
    expect(
      'the Cards end level',
      cards.every(c => level(c.bottom, cards[0].bottom)),
      cards
    );
    expect(
      'their footers start level',
      cards.every(c => level(c.foot, cards[0].foot)),
      cards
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
      log?.(`work-grid: ${name}`);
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
