/**
 * The article block in a real browser, against a build of its preview (a
 * long read from an invented magazine), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:article`): the
 * contents rail stands beside the words on a desktop and is gone below it,
 * the drop cap is three lines of the first paragraph and no other, the pull
 * quote loses Content's grey panel and takes a primary bar, and the page
 * never scrolls sideways on a phone.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PHONES = [320, 360, 390, 414];

const SCENARIOS = {
  async 'rail-beside-the-words-on-a-desktop'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const at = await page.evaluate(() => {
      const rail = document.querySelector('article nav');
      const body = document.querySelector('.article-body');
      const r = rail.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      return { railRight: r.right, railWidth: r.width, bodyLeft: b.left };
    });
    expect(
      'the rail is shown, left of the words',
      at.railWidth > 0 && at.railRight <= at.bodyLeft,
      at
    );
    await page.close();
  },

  async 'no-rail-and-no-sideways-scroll-on-a-phone'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(url);
      const at = await page.evaluate(() => ({
        rail: document.querySelector('article nav').getBoundingClientRect()
          .width,
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(`no rail at ${width}`, at.rail === 0, at);
      expect(`no sideways scroll at ${width}`, at.scroll <= at.client, at);
      await page.close();
    }
  },

  async 'drop-cap-on-the-first-paragraph-only'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const caps = await page.evaluate(() =>
      [...document.querySelectorAll('.article-body > p')].map(p => {
        const first = getComputedStyle(p, '::first-letter');
        return {
          float: first.float,
          ratio:
            parseFloat(first.fontSize) /
            parseFloat(getComputedStyle(p).fontSize),
        };
      })
    );
    expect(
      'the first paragraph opens on a floated capital',
      caps[0].float === 'left' && caps[0].ratio > 3,
      caps
    );
    expect(
      'no later paragraph does',
      caps.slice(1).every(cap => cap.float === 'none' && cap.ratio === 1),
      caps
    );
    await page.close();
  },

  async 'pull-quote-has-a-primary-bar-and-no-panel'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    const quote = await page.evaluate(() => {
      const el = document.querySelector('.article-pull-quote');
      const probe = document.createElement('span');
      probe.style.color = 'var(--bulma-primary)';
      el.append(probe);
      const primary = getComputedStyle(probe).color;
      probe.remove();
      const style = getComputedStyle(el);
      return {
        background: style.backgroundColor,
        bar: style.borderLeftColor,
        barWidth: style.borderLeftWidth,
        above: style.marginTop,
        below: style.marginBottom,
        primary,
      };
    });
    expect(
      'no panel behind the quote',
      quote.background === 'rgba(0, 0, 0, 0)',
      quote
    );
    expect(
      'a 4px bar in primary',
      quote.barWidth === '4px' && quote.bar === quote.primary,
      quote
    );
    expect(
      'as much room below it as above',
      quote.above === '40px' && quote.below === quote.above,
      quote
    );
    await page.close();
  },

  async 'the-standfirst-stands-clear-of-the-title'({ browser, url, expect }) {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(url);
      const gap = await page.evaluate(() => {
        const title = document.querySelector('h1');
        const dek = title.nextElementSibling;
        return (
          dek.getBoundingClientRect().top - title.getBoundingClientRect().bottom
        );
      });
      expect(`a line of room at ${width}`, gap >= 12, gap);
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
      log?.(`article: ${name}`);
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
