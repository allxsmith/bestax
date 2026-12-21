/**
 * The post-list block in a real browser, against a build of its preview (a
 * village paper's invented news), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:post-list`): every cover is a 16 by 9 box its
 * picture fills, the featured post runs the grid's width with its cover
 * beside its words on a desktop, rows keep the cover at the left and drop
 * the line on a phone, the pagination moves the page and takes its labels,
 * and nothing scrolls sideways on a phone.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PHONES = [320, 360, 390, 414];

/** Each cover's box, and the picture inside it. */
const covers = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('article .is-aspect-ratio-16by9')].map(
      box => {
        const b = box.getBoundingClientRect();
        const p =
          box.firstElementChild.firstElementChild.getBoundingClientRect();
        return {
          w: b.width,
          h: b.height,
          pw: p.width,
          ph: p.height,
          left: b.left,
        };
      }
    )
  );

const SCENARIOS = {
  async 'covers-are-16-by-9-and-filled'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const boxes = await covers(page);
    expect('a cover per post', boxes.length === 4, boxes);
    expect(
      'each box is 16 by 9',
      boxes.every(b => Math.abs(b.w / b.h - 16 / 9) < 0.02),
      boxes
    );
    expect(
      'each picture fills its box',
      boxes.every(b => Math.abs(b.pw - b.w) < 1 && Math.abs(b.ph - b.h) < 1),
      boxes
    );
    await page.close();
  },

  async 'featured-post-runs-the-width'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const at = await page.evaluate(() => {
      const [lead, next] = document.querySelectorAll('article');
      const cover = lead.querySelector('.is-aspect-ratio-16by9');
      const l = lead.querySelector('h2').getBoundingClientRect();
      const c = cover.getBoundingClientRect();
      return {
        coverRight: c.right,
        wordsLeft: l.left,
        sameRow: c.top < l.bottom && l.top < c.bottom,
        leadSize: parseFloat(
          getComputedStyle(lead.querySelector('h2')).fontSize
        ),
        nextSize: parseFloat(
          getComputedStyle(next.querySelector('h2')).fontSize
        ),
      };
    });
    expect(
      'its cover sits beside its words',
      at.sameRow && at.coverRight <= at.wordsLeft,
      at
    );
    expect('its title is larger than a card’s', at.leadSize > at.nextSize, at);
    await page.close();
  },

  async 'rows-keep-the-cover-left-and-drop-the-line-on-a-phone'({
    browser,
    url,
    expect,
  }) {
    for (const width of PHONES) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(`${url}?layout=rows`);
      const at = await page.evaluate(() => {
        const row = document.querySelector('article');
        const cover = row.querySelector('.is-aspect-ratio-16by9');
        const title = row.querySelector('h2');
        const c = cover.getBoundingClientRect();
        const t = title.getBoundingClientRect();
        const dek = [...row.querySelectorAll('p')].find(p =>
          p.textContent.includes('Two winters')
        );
        return {
          coverRight: c.right,
          titleLeft: t.left,
          dek: getComputedStyle(dek).display,
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        };
      });
      expect(
        `cover left of the title at ${width}`,
        at.coverRight <= at.titleLeft,
        at
      );
      expect(`no line at ${width}`, at.dek === 'none', at);
      expect(`no sideways scroll at ${width}`, at.scroll <= at.client, at);
      await page.close();
    }
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(`${url}?layout=rows`);
    const dek = await page.evaluate(
      () =>
        getComputedStyle(
          [...document.querySelectorAll('article p')].find(p =>
            p.textContent.includes('Two winters')
          )
        ).display
    );
    expect('the line shows on a desktop', dek !== 'none', dek);
    await page.close();
  },

  async 'cards-do-not-scroll-sideways-on-a-phone'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(url);
      const at = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(`no sideways scroll at ${width}`, at.scroll <= at.client, at);
      await page.close();
    }
  },

  async 'pagination-moves-the-page-and-takes-its-labels'({
    browser,
    url,
    expect,
  }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const nav = page.getByRole('navigation', { name: 'Pages' });
    expect(
      'labelled Newer and Older',
      (await nav.textContent()).includes('Newer') &&
        (await nav.textContent()).includes('Older'),
      await nav.textContent()
    );
    const current = () =>
      page.evaluate(() =>
        document.querySelector('[aria-current="page"]')?.textContent.trim()
      );
    expect('starts on page 1', (await current()) === '1', await current());
    await nav.getByText('Older').click();
    expect('Older goes to page 2', (await current()) === '2', await current());
    await page.close();
  },

  async 'a-category-as-a-tag-takes-its-color'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(`${url}?style=tag`);
    const tags = await page.evaluate(() =>
      [...document.querySelectorAll('article .tag')].map(tag => ({
        label: tag.textContent.trim(),
        background: getComputedStyle(tag).backgroundColor,
      }))
    );
    const town = tags.find(t => t.label === 'Town');
    const gardens = tags.find(t => t.label === 'Gardens');
    expect('a Tag per post', tags.length === 4, tags);
    expect(
      'two categories, two colors',
      town && gardens && town.background !== gardens.background,
      tags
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
      log?.(`post-list: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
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
