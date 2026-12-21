/**
 * The team grid in a real browser, against a build of its preview (an
 * invented climbing gym's coaches, a studio, a law firm's partners, a
 * garden's volunteers and its board), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:team-grid`): each layout keeps its columns at a
 * phone's, a tablet's and a desktop's width, the feet along a row of cards
 * line up, a shaded Avatar takes its shade and its initials' color, a name
 * with a page is the only link in its card's head, and no width pans.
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
  await page.locator('#compact .avatar').first().waitFor();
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

const SCENARIOS = {
  // 1, 2 and 3 for full; 2, 4 and 4 for stacked; 1, 2 and 4 for compact.
  async 'each-layout-keeps-its-columns'({ browser, url, expect }) {
    const want = {
      full: [1, 2, 3],
      stacked: [2, 4, 4],
      bordered: [2, 4, 4],
      centered: [2, 4, 4],
      compact: [1, 2, 4],
    };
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

  // A footer is pinned to its card's foot, so a row's feet end level
  // whatever stands above them.
  async 'the-feet-along-a-row-line-up'({ browser, url, expect }) {
    for (const width of [PHONE, DESKTOP]) {
      const page = await open(browser, url, width);
      for (const id of ['full', 'bordered']) {
        const rows = await page.evaluate(group => {
          const rows = new Map();
          for (const cell of document.querySelectorAll(`#${group} .cell`)) {
            const tile = cell.firstElementChild;
            const foot = (tile.querySelector('.card-content') ?? tile)
              .lastElementChild;
            const top = Math.round(cell.getBoundingClientRect().top);
            rows.set(top, [
              ...(rows.get(top) ?? []),
              {
                tile: tile.getBoundingClientRect().bottom,
                foot: foot.getBoundingClientRect().bottom,
              },
            ]);
          }
          return [...rows.values()];
        }, id);
        expect(`${id} has rows, ${width}`, rows.length > 0, rows.length);
        for (const row of rows) {
          expect(
            `${id}: a row's cards end level, ${width}`,
            row.every(c => level(c.tile, row[0].tile)),
            row
          );
          expect(
            `${id}: a row's feet end level, ${width}`,
            row.every(c => level(c.foot, row[0].foot)),
            row
          );
        }
      }
      await page.close();
    }
  },

  // A shade is the background, with the initials in the color asked for,
  // and an Avatar with neither keeps the color its name picks.
  async 'an-avatar-takes-its-shade'({ browser, url, expect }) {
    const page = await open(browser, url, DESKTOP);
    const colors = id =>
      page.evaluate(group => {
        const probe = document.createElement('span');
        document.body.append(probe);
        const read = name => {
          probe.style.color = `var(--bulma-${name})`;
          return getComputedStyle(probe).color;
        };
        const avatar = document.querySelector(`#${group} .avatar`);
        const style = getComputedStyle(avatar);
        const out = {
          background: style.backgroundColor,
          color: style.color,
          hidden: avatar.getAttribute('aria-hidden'),
          softPrimary: read('primary-soft'),
          boldPrimary: read('primary-bold'),
          warning: read('warning'),
          deep: read('primary-15'),
        };
        probe.remove();
        return out;
      }, id);
    const coach = await colors('full');
    expect(
      "a coach's Avatar is on primary's soft shade",
      coach.background === coach.softPrimary,
      coach
    );
    expect(
      "a coach's initials are primary's bold shade",
      coach.color === coach.boldPrimary,
      coach
    );
    const partner = await colors('bordered');
    expect(
      "a partner's Avatar is on primary's 15 shade",
      partner.background === partner.deep,
      partner
    );
    expect(
      "a partner's initials are warning itself",
      partner.color === partner.warning,
      partner
    );
    expect(
      'an Avatar beside its name is hidden from a screen reader',
      coach.hidden === 'true' && partner.hidden === 'true',
      [coach.hidden, partner.hidden]
    );
    await page.close();
  },

  // The profile link is the name, the cards are no links, and compact shows
  // the Avatar, name and role alone.
  async 'the-name-is-the-link'({ browser, url, expect }) {
    const page = await open(browser, url, DESKTOP);
    const partners = await page.evaluate(() =>
      [...document.querySelectorAll('#bordered .cell')].map(cell => ({
        links: [...cell.querySelectorAll('a')].map(a => ({
          text: a.textContent.trim(),
          href: a.getAttribute('href'),
          heading: a.parentElement.tagName,
        })),
        cellIsLink: Boolean(cell.closest('a')),
      }))
    );
    expect('the preview has four partners', partners.length === 4, partners);
    for (const partner of partners)
      expect(
        `${partner.links[0]?.text}: the one link is the name, in a heading`,
        partner.links.length === 1 &&
          partner.links[0].href.startsWith('/attorneys/') &&
          partner.links[0].heading === 'H3' &&
          !partner.cellIsLink,
        partner
      );
    const board = await page.evaluate(() => ({
      label: document.querySelector('#compact h2')?.textContent.trim(),
      headings: document.querySelectorAll('#compact h3, #compact h4').length,
      rows: [...document.querySelectorAll('#compact .cell')].map(cell =>
        cell.innerText.replace(/\s+/g, ' ').trim()
      ),
    }));
    expect(
      'the compact box is labelled by its heading',
      board.label === 'Board of directors, all volunteers',
      board.label
    );
    expect('compact names are no headings', board.headings === 0, board);
    expect(
      "initials given by hand replace the name's",
      board.rows.includes('AL Dr. Amy Lin Member'),
      board.rows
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
      log?.(`team-grid: ${name}`);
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
