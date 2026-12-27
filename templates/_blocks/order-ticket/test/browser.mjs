/**
 * The order ticket in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:order-ticket`). Each
 * scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const amount = page => page.getByLabel(/^Amount/);
const total = page =>
  page.getByText('Total', { exact: true }).locator('xpath=following::dd[1]');

/**
 * Each pale tag and notice on the page once it is dark: its words, how light
 * its background is, and how its text reads on it.
 */
const paleOnDark = async page => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  return page.evaluate(() => {
    const light = color => {
      const [r, g, b] = color
        .match(/[\d.]+/g)
        .map(value => value / 255)
        .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return [
      ...document.querySelectorAll(':is(.tag, .notification).is-light'),
    ].map(node => {
      const { color, backgroundColor } = getComputedStyle(node);
      const [low, high] = [light(color), light(backgroundColor)].sort(
        (a, b) => a - b
      );
      return {
        text: node.textContent.trim().slice(0, 30),
        ground: light(backgroundColor),
        contrast: (high + 0.05) / (low + 0.05),
      };
    });
  });
};
/** Whether they include `words`, and are all dark and read there. */
const allDark = (found, words) =>
  found.some(({ text }) => text.includes(words)) &&
  found.every(({ ground, contrast }) => ground < 0.12 && contrast >= 4.5);

const SCENARIOS = {
  async 'its-notices-are-dark-on-a-dark-page'({ page, expect }) {
    await amount(page).fill('13');
    await page.getByRole('button', { name: 'Buy 13 BMTH' }).click();
    await page.getByRole('alert').first().waitFor();
    const failed = await paleOnDark(page);
    expect(
      'an order turned down is dark, and reads',
      failed.length === 1 && allDark(failed, ''),
      failed
    );
    await amount(page).fill('10');
    await page.getByRole('button', { name: 'Buy 10 BMTH' }).click();
    await page.getByText('Bought 10 BMTH').waitFor();
    const placed = await paleOnDark(page);
    expect('so is one placed', allDark(placed, 'Bought 10 BMTH'), placed);
  },

  // The amount is the caller's: what it types reaches the sums and the
  // button's words.
  async 'the-amount-drives-the-sums'({ page, expect }) {
    expect('it starts at 120', (await amount(page).inputValue()) === '120');
    expect(
      'the total is price times amount plus the fee',
      (await total(page).textContent()).trim() === '547.99 DDLR',
      await total(page).textContent()
    );
    await amount(page).fill('10');
    expect(
      'a new amount, a new total',
      (await total(page).textContent()).trim() === '45.67 DDLR',
      await total(page).textContent()
    );
    expect(
      'and the button says it',
      await page.getByRole('button', { name: 'Buy 10 BMTH' }).isVisible()
    );
    const name = await amount(page).evaluate(
      input => input.labels?.[0]?.textContent ?? ''
    );
    expect('the label carries the balance', name.includes('Balance'), name);
  },

  // The sides are a radio group, and the other side changes the ticket.
  async 'the-side-switches'({ page, expect }) {
    const group = page.getByRole('radiogroup', { name: 'Side' });
    expect('the sides are one choice', (await group.count()) === 1);
    await group.getByText('Sell', { exact: true }).click();
    expect(
      'the button sells',
      await page.getByRole('button', { name: 'Sell 120 BMTH' }).isVisible()
    );
    const name = await amount(page).evaluate(
      input => input.labels?.[0]?.textContent ?? ''
    );
    expect('the balance is the holding', name.includes('Holding 310'), name);
  },

  // A quick value and the slider both set the amount.
  async 'quick-values-and-the-slider-set-the-amount'({ page, expect }) {
    await page.getByRole('button', { name: 'Max', exact: true }).click();
    const most = Number(await amount(page).inputValue());
    expect('Max takes the whole balance', most > 271 && most < 272, most);
    const slider = page.getByRole('slider', { name: 'Share of the balance' });
    expect(
      'the slider follows it',
      (await slider.getAttribute('aria-valuenow')) === '100',
      await slider.getAttribute('aria-valuenow')
    );
    await slider.focus();
    await page.keyboard.press('Home');
    expect(
      'the slider at its start empties the amount',
      (await amount(page).inputValue()) === '0',
      await amount(page).inputValue()
    );
    await page.getByRole('button', { name: '50%', exact: true }).click();
    const half = Number(await amount(page).inputValue());
    expect('50% takes half', Math.abs(half - most / 2) < 0.01, half);
  },

  // The order type is a select, and Market takes the limit price away.
  async 'the-type-changes-the-fields'({ page, expect }) {
    expect(
      'a limit order asks its price',
      await page.getByLabel('Limit price').isVisible()
    );
    await page.getByLabel('Order type').selectOption('Market');
    expect(
      'a market order does not',
      (await page.getByLabel('Limit price').count()) === 0
    );
  },

  // A bad amount is said under the field and tied to it, and nothing is
  // placed. A good one waits, then is placed once.
  async 'placing-an-order'({ page, expect }) {
    await amount(page).fill('100000');
    await page.getByRole('button', { name: /^Buy/ }).click();
    expect(
      'the field is marked',
      (await amount(page).getAttribute('aria-invalid')) === 'true'
    );
    const says = await amount(page).evaluate(
      input =>
        document.getElementById(input.getAttribute('aria-describedby') ?? '')
          ?.textContent ?? ''
    );
    expect(
      'and says the most it takes',
      says.includes('The most you can buy'),
      says
    );
    expect('nothing is placed', (await page.getByRole('status').count()) === 0);
    await amount(page).fill('5');
    const submit = page.getByRole('button', { name: 'Buy 5 BMTH' });
    await submit.click();
    await submit.click({ force: true }).catch(() => {});
    await page.getByRole('status').waitFor();
    expect(
      'the order is placed',
      (await page.getByRole('status').textContent()) ===
        'Bought 5 BMTH at 4.562.'
    );
    expect(
      'the notice says no money moves',
      await page.getByText('Demo, no real money.').isVisible()
    );
  },

  // An order that fails says so, and the ticket can be tried again.
  async 'a-failed-order-says-so'({ page, expect }) {
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await amount(page).fill('13');
    await page.getByRole('button', { name: 'Buy 13 BMTH' }).click();
    await page.getByRole('alert').waitFor();
    expect(
      'the ticket says it failed',
      (await page.getByRole('alert').textContent()).includes(
        "didn't go through"
      )
    );
    expect('nothing escapes to the page', errors.length === 0, errors);
    await amount(page).fill('5');
    await page.getByRole('button', { name: 'Buy 5 BMTH' }).click();
    await page.getByRole('status').waitFor();
    expect(
      'a second try clears it',
      (await page.getByRole('alert').count()) === 0
    );
  },

  // The form's name is what a screen reader jumps to, so the side is in it.
  async 'the-form-holds-the-whole-ticket'({ page, expect }) {
    const form = page.getByRole('form');
    expect('the side', (await form.getByRole('radio').count()) === 2);
    expect(
      'and the order type',
      (await form.getByLabel('Order type').count()) === 1
    );
    await form.getByRole('radio', { name: 'Sell' }).click();
    expect(
      'choosing a side sends nothing',
      (await page.getByRole('status').count()) === 0
    );
  },

  // The words under the slider stand out from the page as small text has to.
  async 'the-slider-ends-can-be-read'({ page, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      const ratio = await page
        .getByText('All', { exact: true })
        .evaluate(mark => {
          const light = color => {
            const [r, g, b] = color
              .match(/[\d.]+/g)
              .slice(0, 3)
              .map(part => part / 255)
              .map(c => (c <= 0.04 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          // The first box out that paints a background. One drawn at part
          // strength on the way would pale the words, whatever their color.
          let under = mark;
          const style = () => getComputedStyle(under);
          const ground = () => style().backgroundColor;
          while (under.parentElement && ground().startsWith('rgba')) {
            if (style().opacity !== '1') return 0;
            under = under.parentElement;
          }
          const [a, b] = [
            light(getComputedStyle(mark).color),
            light(ground()),
          ].sort((x, y) => y - x);
          return (a + 0.05) / (b + 0.05);
        });
      expect(`the ends read in ${colorScheme}`, ratio >= 4.5, ratio);
    }
  },

  async 'fits-a-phone'({ page, expect }) {
    await page.setViewportSize({ width: 320, height: 700 });
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll('dl dt')].map(label => {
        const name = label.getBoundingClientRect();
        const value = label.nextElementSibling.getBoundingClientRect();
        return value.top < name.bottom && value.left >= name.right;
      })
    );
    expect(
      "each value is on its label's row",
      rows.length > 0 && rows.every(Boolean),
      rows
    );
    const [scroll, client] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect('the page does not pan sideways', scroll <= client, {
      scroll,
      client,
    });
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`order-ticket: ${name}`);
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      });
      const page = await context.newPage();
      // A failed check is said as it happens: the runner prints only a tally.
      const expect = (step, ok, detail) => {
        const result = {
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        };
        if (!result.ok) log?.(`  failed: ${step} ${result.detail ?? ''}`);
        results.push(result);
      };
      try {
        await page.goto(url);
        await page.getByRole('button', { name: /^Buy/ }).waitFor();
        await SCENARIOS[name]({ page, context, url, expect });
      } catch (error) {
        log?.(`  failed: ${String(error)}`);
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
