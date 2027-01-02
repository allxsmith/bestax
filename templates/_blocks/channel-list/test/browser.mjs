/**
 * The channel list in Chromium, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:channel-list`):
 * each row says in words what its marks mean, a heading's button asks for
 * another, the column drags, takes the
 * arrow keys and keeps its width, it folds to a rail of named icons at a
 * tablet's width, and on a phone it's a drawer that never pans the page.
 *
 * The runner hands in Playwright and the build, so this imports nothing.
 */
/* global document */

const SCENES = {
  async 'rows-say-their-marks'({ open, expect }) {
    const page = await open(1440);
    const names = await page
      .getByRole('navigation', { name: 'Channels' })
      .getByRole('link')
      .allInnerTexts();
    const row = name =>
      (names.find(text => text.includes(name)) ?? '')
        .replace(/\s+/g, ' ')
        .replaceAll(' ,', ',');
    for (const [name, words] of [
      ['Needs you', '3 waiting'],
      ['Haywain launch', 'Live: Label proof, 1:15'],
      ['Front desk', 'unread'],
      ['Paint and labels', '1 message names you'],
      ['Dealers', 'quiet'],
      ['Mabry Lowell', 'Reading the call, 1 new message'],
      ['Joss Birdwell', 'Loading vans, slow to reply'],
      ['Jot', 'AI, suggests'],
    ])
      expect(`${name} says "${words}"`, row(name).includes(words), row(name));
    const current = page.locator('a[aria-current="page"]');
    expect('one row is open', (await current.count()) === 1);
    await page.getByRole('link', { name: /^Frames/ }).click();
    // The page changes a moment after the click.
    await page.locator('h1').filter({ hasText: 'Frames' }).waitFor();
    expect(
      'a row opens its channel',
      (await current.innerText()).includes('Frames')
    );
  },

  async 'headings-add'({ open, expect }) {
    const page = await open(1440);
    const nav = page.getByRole('navigation', { name: 'Channels' });
    const asked = page.getByRole('status').last();
    for (const [name, words] of [
      ['Make a channel', 'Asked for a channel.'],
      ['Invite people', 'Asked for someone to invite.'],
    ]) {
      await nav.getByRole('button', { name }).click();
      expect(`"${name}" asks for it`, (await asked.innerText()) === words);
    }
    const rail = await open(820);
    expect(
      'the rail leaves them out',
      (await rail.getByRole('button', { name: 'Make a channel' }).count()) === 0
    );
  },

  async 'column-moves'({ open, expect }) {
    const page = await open(1440);
    const nav = page.getByRole('navigation', { name: 'Channels' });
    // The column eases to a width it's given.
    const width = async () => {
      await page.waitForTimeout(400);
      return Math.round((await nav.boundingBox()).width);
    };
    const handle = page.getByRole('separator');
    const start = await width();
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const keyed = await width();
    expect('the arrow keys widen it', keyed > start, `${start} to ${keyed}`);
    const box = await handle.boundingBox();
    await page.mouse.move(box.x + box.width / 2, 400);
    await page.mouse.down();
    await page.mouse.move(box.x + 50, 400, { steps: 5 });
    await page.mouse.up();
    const dragged = await width();
    expect('a drag widens it', dragged > keyed, `${keyed} to ${dragged}`);
    await page.reload();
    await nav.waitFor();
    expect('a reload keeps the width', (await width()) === dragged);
    await page.keyboard.press('Tab');
    await handle.focus();
    await page.keyboard.press('Enter');
    expect('Enter folds it to the rail', (await width()) < 100);
    await page.evaluate(() => localStorage.clear());
  },

  async 'rail-names-its-icons'({ open, expect }) {
    const page = await open(820);
    const nav = page.getByRole('navigation', { name: 'Channels' });
    const { width } = await nav.boundingBox();
    expect('it starts folded on a tablet', width < 100, String(width));
    const lost = await nav
      .locator('.menu-list a .channel-list-icon')
      .evaluateAll(
        icons =>
          icons.filter(icon => {
            const { left, right, width } = icon.getBoundingClientRect();
            return width < 20 || left < 0 || right > 64;
          }).length
      );
    expect('every icon sits whole in the rail', lost === 0, String(lost));
    expect(
      'a helper still says what it is',
      (await nav
        .getByRole('link', { name: /^Jot ?, AI, suggests$/ })
        .count()) === 1
    );
    const orders = nav.getByRole('link', { name: /Orders.*unread/ });
    expect('an icon keeps its name', (await orders.count()) === 1);
    await orders.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    // The tooltip is hidden from a screen reader, which has the link's name.
    const tip = nav.locator('.tooltip.is-open .tooltip-content');
    await tip.waitFor({ timeout: 3000 });
    const words = (await tip.innerText()).replace(/\s+/g, ' ');
    expect('its tooltip says it on focus', words === 'Orders, unread', words);
    await nav.getByRole('button', { name: 'Find' }).click();
    expect(
      'Find works from the rail',
      (await page.getByRole('status').first().innerText()).includes('1')
    );
  },

  async 'fits-a-phone'({ open, expect }) {
    const page = await open(390);
    const pans = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      );
    expect('the page never pans', !(await pans()));
    await page.getByRole('button', { name: 'Channels' }).click();
    const link = page.getByRole('link', { name: /^Tea break/ });
    await link.waitFor();
    expect('nor with the drawer open', !(await pans()));
    await link.click();
    await page.waitForTimeout(400);
    expect(
      'a row closes the drawer',
      !(await link.isVisible()) &&
        (await page.locator('h1').innerText()) === 'Tea break'
    );
  },
};

export const SCENARIOS = Object.keys(SCENES);

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const scenario of scenarios) {
      log(scenario);
      const context = await browser.newContext();
      const errors = [];
      const expect = (step, ok, detail = '') => {
        results.push({ scenario, step, ok, detail });
        if (!ok) log(`FAIL ${step} ${detail}`);
      };
      const open = async width => {
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(String(error)));
        await page.setViewportSize({ width, height: 900 });
        await page.goto(url);
        await page.locator('h1').waitFor();
        return page;
      };
      try {
        await SCENES[scenario]({ open, expect });
      } catch (error) {
        expect('a step threw', false, String(error?.message ?? error));
      }
      expect('no script errors', errors.length === 0, errors.join('; '));
      await context.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
