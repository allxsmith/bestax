/**
 * The site navbar in a real browser, against a build of its preview (an
 * invented bookshop), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:site-navbar`): the current page is marked, and on a
 * phone the burger opens the menu and a link followed from it closes it.
 * A button pressed in that menu leaves the keyboard on the burger.
 * Over a dark hero, the current page's link reads hovered and focused, and
 * a contained navbar lines its brand up with the hero's Container. On a
 * narrow phone a brand too wide for the row gives way to the call button and
 * the burger, which stay whole and on the screen.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

/**
 * Widths the burger shows at: phones, up to Bulma's tablet breakpoint at 769,
 * and a tablet's, up to its desktop breakpoint at 1024.
 */
const TOUCH_WIDTHS = [320, 360, 390, 768, 800];

/** Where the brand, the call button and the burger sit, and the page's width. */
const measureRow = page =>
  page.evaluate(() => {
    const box = selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    };
    return {
      page: document.documentElement.scrollWidth,
      brand: box('nav .navbar-brand > a.navbar-item'),
      call: box('nav [aria-label="Call the shop"]'),
      burger: box('nav .navbar-burger'),
    };
  });

const SCENARIOS = {
  // The page the address names is marked for screen readers; a link to a
  // section of a page never is.
  async 'marks-the-current-page'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(url);
    const current = page.locator('nav a[aria-current="page"]');
    expect(
      'one current page',
      (await current.count()) === 1,
      await current.count()
    );
    expect(
      'it is Shop',
      (await current.first().textContent())?.trim() === 'Shop'
    );
    await page.getByRole('link', { name: 'Events' }).first().click();
    await page
      .locator('nav a[aria-current="page"]', { hasText: 'Events' })
      .waitFor({ timeout: 3000 })
      .catch(() => {});
    expect(
      'Events after following it',
      (await current.first().textContent())?.trim() === 'Events'
    );
    await page.close();
  },

  // On a page under one of the links, that link is marked as the section the
  // reader is in, and not as the page itself.
  async 'marks-the-section-of-a-page-under-it'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(`${url}?at=/events/poetry`);
    const marked = await page
      .locator('nav a[aria-current]')
      .evaluateAll(links =>
        links.map(link => [
          link.textContent.trim(),
          link.getAttribute('aria-current'),
          getComputedStyle(link).fontWeight,
        ])
      );
    expect(
      'Events alone, as the section, and bold',
      marked.length === 1 &&
        marked[0][0] === 'Events' &&
        marked[0][1] === 'true' &&
        Number(marked[0][2]) >= 600,
      marked
    );
    await page.close();
  },

  // The burger's menu closes over a button pressed in it, so the burger takes
  // the keyboard, and a dialog the button opened hands it back there.
  async 'the-burger-takes-the-keyboard'({ browser, url, expect }) {
    for (const width of [390, 800, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(`${url}?book=dialog`);
      const burger = page.locator('nav .navbar-burger');
      const small = width < 1024;
      if (small) await burger.click();
      const button = page
        .locator('nav')
        .getByRole('button', { name: 'Book a seat' });
      await button.click();
      const dialog = page.getByRole('dialog', { name: 'Book a seat' });
      await dialog.waitFor();
      if (small)
        expect(
          `the menu has closed at ${width}`,
          (await burger.getAttribute('aria-expanded')) === 'false'
        );
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForTimeout(100);
      expect(
        `the ${small ? 'burger' : 'button'} has the keyboard at ${width}`,
        await (small ? burger : button).evaluate(
          node => node === document.activeElement
        )
      );
      await page.close();
    }
  },

  // Over a dark hero, the current page's link reads at rest, hovered and
  // focused: 4.5:1 against whatever is behind it, the fill the hero gives a
  // hovered or focused item included.
  async 'current-page-reads-over-a-hero'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(`${url}?over=hero`);
    const current = page.locator('nav a[aria-current="page"]');
    const contrast = async () => {
      // The item's fill eases in, so read it once it has settled.
      await page.waitForTimeout(400);
      return current.evaluate(link => {
        const rgb = color => color.match(/[\d.]+/g).map(Number);
        const behind = node => {
          for (let n = node; n; n = n.parentElement) {
            const fill = rgb(getComputedStyle(n).backgroundColor);
            if (fill.length < 4 || fill[3] > 0) return fill;
          }
          return [255, 255, 255];
        };
        const lum = ([r, g, b]) => {
          const f = v =>
            v / 255 <= 0.03928
              ? v / 255 / 12.92
              : ((v / 255 + 0.055) / 1.055) ** 2.4;
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const a = lum(rgb(getComputedStyle(link).color));
        const b = lum(behind(link));
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
    };
    const rest = await contrast();
    expect('reads at rest', rest >= 4.5, rest);
    await current.hover();
    const hovered = await contrast();
    expect('reads hovered', hovered >= 4.5, hovered);
    await page.mouse.move(0, 799);
    await current.focus();
    const focused = await contrast();
    expect('reads focused', focused >= 4.5, focused);
    await page.close();
  },

  // On a phone the burger opens the menu, and following a link closes it.
  async 'burger-opens-and-closes'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await page.goto(url);
    const burger = page.getByRole('button', { name: 'menu' });
    expect(
      'starts closed',
      (await burger.getAttribute('aria-expanded')) === 'false'
    );
    await burger.click();
    expect('opens', (await burger.getAttribute('aria-expanded')) === 'true');
    await page.getByRole('link', { name: 'About' }).click();
    expect(
      'closes after a link',
      (await burger.getAttribute('aria-expanded')) === 'false'
    );
    await page.close();
  },

  // On a phone a brand too wide for the row gives way: the call button and
  // the burger stay whole and on the screen, the brand stops short of them
  // with the rest of the row, and the page is no wider than the window.
  async 'a-wide-brand-gives-way'({ browser, url, expect }) {
    const wide = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await wide.goto(`${url}?brand=long`);
    const brandWidth = await wide
      .locator('nav .navbar-brand > a.navbar-item')
      .evaluate(el => el.getBoundingClientRect().width);
    await wide.close();
    for (const width of TOUCH_WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(`${url}?brand=long`);
      const row = await measureRow(page);
      if (width === 390)
        expect(
          'the preview has a brand too wide for a phone',
          brandWidth > row.call.left,
          { brand: brandWidth, room: row.call.left }
        );
      expect(`the page is as wide as the window, ${width}`, row.page <= width, {
        page: row.page,
      });
      expect(
        `the burger is on the screen, ${width}`,
        row.burger.left >= 0 && row.burger.right <= width,
        row.burger
      );
      expect(
        `the call button is whole, before the burger, ${width}`,
        row.call.left >= 0 && row.call.right <= row.burger.left + 0.5,
        row
      );
      expect(
        `the brand stops short of it, ${width}`,
        row.brand.right <= row.call.left + 0.5,
        row
      );
      expect(
        `the brand keeps its width, or half the row's, ${width}`,
        row.brand.right - row.brand.left >= Math.min(brandWidth, width / 2) - 1,
        { brand: row.brand, natural: brandWidth }
      );
      await page.close();
    }
  },

  // Contained, the brand and the menu sit in a Container as wide as the
  // hero's, so they line up with it; without, the brand starts at the
  // window's edge.
  async 'contained-lines-up'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const left = selector =>
      page
        .locator(selector)
        .first()
        .evaluate(el => el.getBoundingClientRect().left);
    await page.goto(`${url}?over=hero&contained=1`);
    const bar = await left('nav .container');
    const hero = await left('.hero-body .container');
    expect('lined up with the hero', Math.abs(bar - hero) < 1, { bar, hero });
    expect('away from the edge', bar > 40, bar);
    await page.goto(`${url}?over=hero`);
    expect(
      'no container without it',
      (await page.locator('nav .container').count()) === 0
    );
    const brand = await left('nav .navbar-brand');
    expect('the brand at the edge', brand < 1, brand);
    await page.close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`site-navbar: ${name}`);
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
