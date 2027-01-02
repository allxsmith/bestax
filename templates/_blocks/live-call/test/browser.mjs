/**
 * The live call's parts in Chromium, against a build of their preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:live-call`): the
 * lobby never reaches for a camera or a microphone, a phone shows four tiles
 * and the rest as names, what is said is silent for a screen reader until it
 * asks, a knock takes no focus, and nothing runs past the window.
 *
 * The runner hands in Playwright and the build, so this imports nothing.
 */
/* global document, innerWidth, window */

const SCENES = {
  async 'joins-from-the-lobby'({ open, expect }) {
    const page = await open(1280, '', async opened => {
      await opened.addInitScript(() => {
        window.asked = 0;
        navigator.mediaDevices.getUserMedia = () => {
          window.asked += 1;
          return Promise.reject(new Error('asked'));
        };
      });
    });
    await page.getByText('You see the call, and your name is in it.').click();
    await page.getByRole('button', { name: 'Join and listen' }).click();
    const ways = page.getByRole('radiogroup', { name: /in the call/ });
    expect(
      'you come in as you chose, and are counted',
      await ways.getByRole('radio', { name: /Listen.*2 listening/ }).isChecked()
    );
    await ways.getByRole('radio', { name: /Talk/ }).click();
    expect(
      'talking gives you a tile',
      (await page.locator('.live-call-tile[data-person=casey]').count()) === 1
    );
    expect(
      'and nothing asked for a camera or a microphone',
      (await page.evaluate(() => window.asked)) === 0
    );
  },

  async 'keeps-four-tiles-on-a-phone'({ open, expect }) {
    const page = await open(390, '#stage');
    const tiles = page.locator('.live-call-tile');
    const names = () =>
      tiles.evaluateAll(all => all.map(one => one.dataset.person));
    const first = await names();
    expect('four show', first.length === 4, first.join());
    expect(
      'with you and whoever speaks',
      first.includes('casey') && first.includes('perrin')
    );
    const rest = page.getByRole('list', { name: 'Also talking' });
    expect('and the rest are names', (await rest.innerText()).length > 2);
    await page.getByRole('button', { name: 'Share a screen' }).click();
    expect('three beside a shared screen', (await names()).length === 3);
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    );
    expect('nothing runs past the window', wide <= 0, String(wide));
  },

  async 'reads-out-when-asked'({ open, expect }) {
    const page = await open(1280, '#stage');
    const region = page.locator('.live-call [role=status]');
    const next = page.getByRole('button', { name: 'Say the next line' });
    await next.click();
    expect(
      'what is said is silent at first',
      !(await region.allInnerTexts()).join('').includes('said')
    );
    expect(
      'the words under the tiles too',
      (await page
        .locator('.live-call-captions')
        .getAttribute('aria-hidden')) === 'true'
    );
    await page
      .getByRole('button', { name: 'read out what is said' })
      .press('Enter');
    await next.click();
    await page.waitForTimeout(600);
    const text = (await region.allInnerTexts()).join('');
    expect(
      'then the next line is read out, and not the ones before',
      text.includes('Yusra said') && !text.includes('Greer said'),
      text
    );
  },

  async 'knocks-quietly'({ open, expect }) {
    const page = await open(1280, '#stage');
    const button = page.getByRole('button', { name: 'Have someone knock' });
    await button.focus();
    await page.keyboard.press('Enter');
    const card = page.getByRole('region', { name: 'Mabry is knocking' });
    await card.waitFor();
    expect(
      'the focus stays where it was',
      await button.evaluate(node => node === document.activeElement)
    );
    await card.getByRole('button', { name: 'In 10 min' }).click();
    await page.getByText('Your answer: in ten minutes.').waitFor();
    expect('an answer takes the card away', (await card.count()) === 0);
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
      const context = await browser.newContext({ colorScheme: 'light' });
      const errors = [];
      const expect = (step, ok, detail = '') => {
        results.push({ scenario, step, ok, detail });
        if (!ok) log(`FAIL ${step} ${detail}`);
      };
      const open = async (width, hash = '', before) => {
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(String(error)));
        await page.setViewportSize({ width, height: 844 });
        await before?.(page);
        await page.goto(url + hash);
        await page.locator('.live-call').waitFor();
        return page;
      };
      try {
        await SCENES[scenario]({ open, expect, context });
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
