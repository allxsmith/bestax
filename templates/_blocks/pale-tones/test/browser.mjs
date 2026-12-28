/**
 * The pale tag and notice in a real browser, against a build of the block's
 * preview (an invented bakery's order board), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:pale-tones`): on a
 * light page each has the colors `isLight` gives, and on a dark one a dark
 * tint of its color with text that reads on it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

/** Each tag's and notice's name, color and background, as [r, g, b]. */
async function colors(browser, url, scheme, hash = '') {
  const context = await browser.newContext({ colorScheme: scheme });
  const page = await context.newPage();
  await page.goto(url + hash);
  await page.locator('.notification').first().waitFor();
  const all = await page.evaluate(() => {
    const rgb = value => value.match(/[\d.]+/g).map(Number);
    return [...document.querySelectorAll('.tag, .notification')].map(node => {
      const style = getComputedStyle(node);
      return {
        name: node.className,
        text: rgb(style.color),
        back: rgb(style.backgroundColor),
      };
    });
  });
  await context.close();
  return all;
}

/** A color's relative luminance, from WCAG. */
const luminance = ([r, g, b]) => {
  const [x, y, z] = [r, g, b].map(value => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
};

const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

const SCENARIOS = {
  async 'a-light-page-looks-as-is-light-does'({ browser, url, expect }) {
    const pale = await colors(browser, url, 'light');
    const plain = await colors(browser, url, 'light', '#plain');
    expect('all seven of each', pale.length === 14, pale.length);
    for (const [i, one] of pale.entries())
      expect(
        `${one.name} matches isLight`,
        JSON.stringify(one) === JSON.stringify(plain[i]),
        { pale: one, plain: plain[i] }
      );
  },

  async 'a-dark-page-gets-a-dark-tint'({ browser, url, expect }) {
    const pale = await colors(browser, url, 'dark');
    expect('all seven of each', pale.length === 14, pale.length);
    for (const one of pale) {
      expect(`${one.name} is dark`, luminance(one.back) < 0.12, one);
      const ratio = contrast(one.text, one.back);
      expect(`${one.name} reads`, ratio >= 4.5, ratio);
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`pale-tones: ${name}`);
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
