/**
 * The color scheme block in a real browser, against a build of its preview,
 * by docs/scripts/part-browser-test.mjs (`browser-test block:color-scheme`).
 *
 * Each scenario starts from a fresh browser context, so nothing is saved, in
 * a light OS. They check what the block promises: the attribute it writes is
 * the one `Theme colorMode` writes, the choice outlives a reload, the system
 * mode follows the OS, and two tabs, or two controls, never disagree.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const KEY = 'theme';

/** What the page shows: the attribute, the saved key, the controls. */
async function state(page) {
  return page.evaluate(key => {
    const checked = document.querySelector(
      '[role="radio"][aria-checked="true"]'
    );
    const toggle = document.querySelector('button[aria-label^="Switch to"]');
    return {
      attribute: document.documentElement.getAttribute('data-theme'),
      saved: localStorage.getItem(key),
      status: document.querySelector('[role="status"]')?.textContent ?? '',
      checked: checked?.textContent?.trim() ?? null,
      toggle: toggle?.getAttribute('aria-label') ?? null,
    };
  }, KEY);
}

const SCENARIOS = {
  // Nothing saved: system, so no attribute and Bulma follows the OS.
  async 'starts-on-system'({ open, expect }) {
    const page = await open();
    const s = await state(page);
    expect('no attribute', s.attribute === null, s);
    expect('nothing saved', s.saved === null, s);
    expect('System checked', s.checked === 'System', s);
    expect(
      'says light',
      s.status.includes('picked system, so the page is light'),
      s
    );
    expect('toggle offers dark', s.toggle === 'Switch to dark mode', s);
  },

  // The navbar toggle flips the scheme on screen, saves it, and moves the
  // footer switch with it; a reload keeps it.
  async 'toggle-saves-and-moves-the-switch'({ open, expect }) {
    const page = await open();
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    let s = await state(page);
    expect('attribute dark', s.attribute === 'dark', s);
    expect('saved dark', s.saved === 'dark', s);
    expect('Dark checked', s.checked === 'Dark', s);
    expect('toggle offers light', s.toggle === 'Switch to light mode', s);
    await page.reload();
    s = await state(page);
    expect(
      'dark after a reload',
      s.attribute === 'dark' && s.checked === 'Dark',
      s
    );
  },

  // Picking System takes the attribute and the saved key away, as
  // `Theme colorMode="system"` does.
  async 'system-removes-the-attribute'({ open, expect }) {
    const page = await open();
    await page.getByRole('radio', { name: 'Dark' }).click();
    await page.getByRole('radio', { name: 'System' }).click();
    const s = await state(page);
    expect('no attribute', s.attribute === null, s);
    expect('nothing saved', s.saved === null, s);
    expect('System checked', s.checked === 'System', s);
  },

  // With no Theme on the page the store writes the attribute itself, the
  // same way Theme does.
  async 'store-alone-writes-the-attribute'({ open, expect }) {
    const page = await open('#store');
    await page.getByRole('radio', { name: 'Dark' }).click();
    let s = await state(page);
    expect('attribute dark', s.attribute === 'dark', s);
    await page.getByRole('radio', { name: 'Light' }).click();
    s = await state(page);
    expect('attribute light', s.attribute === 'light', s);
    await page.getByRole('radio', { name: 'System' }).click();
    s = await state(page);
    expect('no attribute', s.attribute === null, s);
    // With no head script on the preview, the store writes the saved mode
    // itself after a reload.
    await page.getByRole('radio', { name: 'Dark' }).click();
    await page.reload();
    await page.getByRole('status').waitFor();
    s = await state(page);
    expect(
      'dark after a reload',
      s.attribute === 'dark' && s.checked === 'Dark',
      s
    );
  },

  // With nothing saved, the first subscriber leaves an attribute the page
  // pinned before the app ran, as a one-scheme template's index.html does.
  async 'keeps-a-pinned-scheme'({ open, expect }) {
    const page = await open('#store', { pin: 'light' });
    const s = await state(page);
    expect('still light', s.attribute === 'light', s);
    expect('nothing saved', s.saved === null, s);
  },

  // A pinned page in a dark OS shows its pinned scheme, so the toggle offers
  // the other one and its first click changes the page.
  async 'pinned-scheme-beats-the-os'({ open, expect }) {
    const page = await open('#store', { pin: 'light', os: 'dark' });
    let s = await state(page);
    expect('says light', s.status.includes('the page is light'), s);
    expect('toggle offers dark', s.toggle === 'Switch to dark mode', s);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    s = await state(page);
    expect('dark after one click', s.attribute === 'dark', s);
  },

  // In system mode the scheme on screen follows the OS as it changes.
  async 'system-follows-the-os'({ open, expect }) {
    const page = await open();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForFunction(() =>
      document
        .querySelector('[role="status"]')
        ?.textContent?.includes('the page is dark')
    );
    const s = await state(page);
    expect(
      'says dark',
      s.status.includes('picked system, so the page is dark'),
      s
    );
    expect('still no attribute', s.attribute === null, s);
    expect('toggle offers light', s.toggle === 'Switch to light mode', s);
  },

  // A choice in one tab reaches another through the storage event.
  async 'tabs-stay-in-step'({ open, expect }) {
    const first = await open();
    const second = await open();
    await first.getByRole('radio', { name: 'Dark' }).click();
    await second.waitForFunction(
      () => document.documentElement.getAttribute('data-theme') === 'dark'
    );
    let s = await state(second);
    expect(
      'second tab dark',
      s.attribute === 'dark' && s.checked === 'Dark',
      s
    );
    await first.getByRole('radio', { name: 'System' }).click();
    await second.waitForFunction(
      () => !document.documentElement.hasAttribute('data-theme')
    );
    s = await state(second);
    expect(
      'second tab back on system',
      s.attribute === null && s.checked === 'System',
      s
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`color-scheme: ${name}`);
      const context = await browser.newContext({ colorScheme: 'light' });
      // `pin` serves the page with that scheme on its <html>, as a
      // one-scheme template's index.html writes it.
      const open = async (hash = '', { pin, os } = {}) => {
        const page = await context.newPage();
        if (os) await page.emulateMedia({ colorScheme: os });
        if (pin) {
          await page.route(url, async route => {
            const response = await route.fetch();
            const body = (await response.text()).replace(
              '<html lang="en">',
              `<html lang="en" data-theme="${pin}">`
            );
            await route.fulfill({ response, body });
          });
        }
        await page.goto(`${url}${hash}`);
        await page.getByRole('status').waitFor();
        return page;
      };
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await SCENARIOS[name]({ open, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
