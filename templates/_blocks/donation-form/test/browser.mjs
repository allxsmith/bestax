/**
 * The donation form in a real browser, against a build of its preview (an
 * invented library), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:donation-form`). Each scenario starts on a fresh page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const give = page => page.getByRole('button', { name: /^Give/ });

/** The summary's Card, as text. */
const summary = page =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('h2')]
        .find(h => /^Your (monthly )?gift$/.test(h.textContent))
        ?.closest('.card')?.textContent ?? ''
  );

/** Every detail but the amount. */
async function fillDetails(page) {
  await page.getByLabel('First name').fill('Jordan');
  await page.getByLabel('Last name').fill('Ellis');
  await page.getByLabel('Email', { exact: true }).fill('jordan@example.com');
}

const focused = page =>
  page.evaluate(() => ({
    id: document.activeElement?.id ?? '',
    label: document.activeElement?.labels?.[0]?.textContent?.trim() ?? '',
    text: document.activeElement?.textContent ?? '',
  }));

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
  async 'the-test-values-tag-is-dark-on-a-dark-page'({ page, expect }) {
    const found = await paleOnDark(page);
    expect('it is dark, and reads', allDark(found, 'Test values'), found);
  },

  async 'starts-empty'({ page, expect }) {
    const text = await summary(page);
    expect('the summary asks for an amount', text.includes('Pick an amount'));
    expect('the give button waits', await give(page).isDisabled());
    expect(
      'both notices say no payment is taken',
      (await page.getByText('Demo only. No payment is taken.').count()) === 2
    );
  },

  // The fee is 3% of the gift, added only when asked for.
  async 'a-picked-amount-fills-the-summary'({ page, expect }) {
    await page.getByText('Most given').click();
    let text = await summary(page);
    expect(
      'the gift and what it does',
      text.includes('$25.00') && text.includes('A story hour every other'),
      text
    );
    await page.getByText('to cover the card fee').click();
    text = await summary(page);
    expect(
      'the fee joins the total',
      text.includes('$0.75') && text.includes('$25.75'),
      text
    );
    expect(
      'the button says the total',
      (await give(page).textContent()).trim() === 'Give $25.75 monthly',
      await give(page).textContent()
    );
  },

  // An amount both lists offer stays picked; one the other lacks doesn't.
  async 'how-often-changes-the-amounts'({ page, expect }) {
    await page.getByText('Most given').click();
    await page.getByRole('radio', { name: 'Once' }).click();
    let text = await summary(page);
    expect(
      'an amount both offer stays, with its own words',
      text.includes('$25.00') && text.includes('two picture books'),
      text
    );
    await page.getByText('$1,200').click();
    expect(
      'thousands take a comma',
      (await summary(page)).includes('$1,200.00')
    );
    await page.getByRole('radio', { name: 'Monthly' }).click();
    text = await summary(page);
    expect(
      'an amount it lacks is dropped',
      text.includes('Pick an amount'),
      text
    );
  },

  async 'a-typed-amount'({ page, expect }) {
    await page.getByText('Most given').click();
    const other = page.getByLabel('Or another amount');
    await other.fill('$1,250.50');
    expect(
      'typing lets go of the picked one',
      (await page.locator('input[type="radio"][value="25"]').count()) === 1 &&
        !(await page.locator('input[type="radio"][value="25"]').isChecked())
    );
    expect(
      'a typed amount counts',
      (await summary(page)).includes('$1,250.50'),
      await summary(page)
    );
    for (const [typed, said] of [
      ['2', 'The smallest gift we can take is $5'],
      ['-20', 'Enter an amount in dollars'],
      ['1,2,3', 'Enter an amount in dollars'],
      ['ten', 'Enter an amount in dollars'],
    ]) {
      await other.fill(typed);
      await give(page).click();
      const box = await focused(page);
      expect(`"${typed}" is refused`, box.text.includes(said), box);
    }
    await page.getByText('Most given').click();
    expect(
      'picking one empties the field and its problem',
      (await other.inputValue()) === '' &&
        (await other.getAttribute('aria-invalid')) === null
    );
  },

  // A send that finds problems lists them, takes the focus there, and links
  // each to its field without touching the address.
  async 'problems-are-listed'({ page, expect }) {
    await page.getByText('Most given').click();
    await page.getByText('Give in honor or memory').click();
    await page.getByLabel('Expires').fill('01 / 20');
    await give(page).click();
    const box = await focused(page);
    expect('the box takes the focus', box.id.endsWith('-problems'), box);
    const links = page.locator('[id$="-problems"] a');
    expect('it lists each problem', (await links.count()) === 6, box.text);
    const gap = await page.evaluate(() => {
      const problems = document.querySelector('[id$="-problems"]');
      return (
        problems.nextElementSibling.getBoundingClientRect().top -
        problems.getBoundingClientRect().bottom
      );
    });
    expect('with a gap under it', gap >= 16, gap);
    const address = page.url();
    const labels = [];
    for (let i = 0; i < (await links.count()); i += 1) {
      await links.nth(i).click();
      labels.push((await focused(page)).label);
    }
    expect(
      'each link lands on its field',
      labels.join() ===
        'Their name,Email the card to,First name,Last name,Email,Expires',
      labels
    );
    expect('and leaves the address alone', page.url() === address, page.url());
    await page.getByLabel('First name').fill('Jordan');
    expect(
      'a fixed field leaves the list',
      (await links.count()) === 5 &&
        (await page.getByLabel('First name').getAttribute('aria-invalid')) ===
          null
    );
  },

  async 'a-declined-card-gives-nothing'({ page, expect }) {
    await page.getByText('Most given').click();
    await fillDetails(page);
    const card = page.getByLabel('Card number');
    const done = page.getByText('Step 3, done');
    expect('the card it starts with is done', (await done.count()) === 1);
    await card.fill('0000 0000 0000 0002');
    expect(
      'the declined number is not, before it is sent',
      (await done.count()) === 0
    );
    await give(page).click();
    expect(
      'the box says it was declined',
      (await focused(page)).text.includes('This card was declined')
    );
    expect(
      'nothing is given',
      (await page.getByText('Thank you, Jordan').count()) === 0
    );
    expect('nor once it is declined', (await done.count()) === 0);
    await card.fill('0000 0000 0000 0000');
    expect('it is once the number changes', (await done.count()) === 1);
    await give(page).click();
    await page.getByText('Thank you, Jordan').waitFor();
    expect('another number goes through', true);
  },

  // Changing one card field leaves the other's mistake where it is.
  async 'a-card-field-clears-only-its-own-mistake'({ page, expect }) {
    await page.getByText('Most given').click();
    await fillDetails(page);
    const expiry = page.getByLabel('Expires');
    const code = page.getByLabel('Security code');
    await expiry.fill('01 / 20');
    await code.fill('');
    await give(page).click();
    const wrong = field => field.getAttribute('aria-invalid');
    expect(
      'both fields are marked',
      (await wrong(expiry)) === 'true' && (await wrong(code)) === 'true'
    );
    await code.fill('1');
    expect('the code is cleared', (await wrong(code)) !== 'true');
    expect('the expiry stays marked', (await wrong(expiry)) === 'true');
  },

  async 'gives-and-saves-a-receipt'({ page, expect }) {
    await page.getByText('Most given').click();
    await fillDetails(page);
    await page.getByText('Give in honor or memory').click();
    await page.getByRole('radio', { name: 'In memory of' }).click();
    await page.getByLabel('Their name').fill('Rosa Quill');
    await page.getByLabel('Email the card to').fill('rosa@example.com');
    await give(page).click();
    await page.getByRole('heading', { name: 'Your receipt' }).waitFor();
    const text = await page.locator('dl').textContent();
    expect(
      'the receipt has the gift and who it is for',
      /FL-\d\d-\d{5}/.test(text) &&
        text.includes('$25.00 a month') &&
        text.includes('In memory ofRosa Quill') &&
        text.includes('Next gift'),
      text
    );
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download the receipt' }).click(),
    ]);
    const chunks = [];
    for await (const chunk of await download.createReadStream())
      chunks.push(chunk);
    const file = Buffer.concat(chunks).toString();
    expect(
      'the saved copy says it is a demo',
      /^FL-\d\d-\d{5}\.txt$/.test(download.suggestedFilename()) &&
        file.includes('No payment was taken') &&
        file.includes('Amount: $25.00 a month') &&
        file.includes('Given by: Jordan Ellis'),
      file
    );
  },

  // Late in a month, the next gift falls on the next month's last day.
  async 'a-gift-late-in-the-month'({ page, url, expect }) {
    await page.clock.install({ time: new Date(2027, 0, 31, 10) });
    await page.goto(url);
    await page.getByText('Most given').click();
    expect(
      'the summary allows for a short month',
      (await summary(page)).includes('on the 31st or its last day'),
      await summary(page)
    );
    await fillDetails(page);
    await give(page).click();
    await page.getByRole('heading', { name: 'Your receipt' }).waitFor();
    const text = await page.locator('dl').textContent();
    expect('the next is February 28', text.includes('February 28, 2027'), text);
  },

  async 'starts-on-an-amount-picked-elsewhere'({ page, url, expect }) {
    await page.goto(`${url}?often=once&dollars=50`);
    expect(
      'an offered one starts picked',
      await page.locator('input[type="radio"][value="50"]').isChecked()
    );
    await page.goto(`${url}?often=once&dollars=40`);
    expect(
      'any other starts typed',
      (await page.getByLabel('Or another amount').inputValue()) === '40' &&
        (await summary(page)).includes('$40.00'),
      await summary(page)
    );
  },

  // Nothing pans, spills out of its card or loses its words on a phone.
  async 'fits-a-phone'({ page, expect }) {
    await page.getByText('Most given').click();
    await page.getByText('Give in honor or memory').click();
    await give(page).click();
    for (const width of [320, 390, 769, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.evaluate(() => {
        const root = document.documentElement;
        const spills = [];
        for (const card of document.querySelectorAll('.card, .box')) {
          const edge = card.getBoundingClientRect();
          for (const el of card.querySelectorAll('*')) {
            const box = el.getBoundingClientRect();
            // A label kept for screen readers alone is drawn nowhere.
            if (box.width <= 1 || getComputedStyle(el).clip !== 'auto')
              continue;
            if (box.right > edge.right + 0.5 || box.left < edge.left - 0.5)
              spills.push(`${el.tagName}: ${el.textContent.slice(0, 30)}`);
          }
        }
        return { pans: root.scrollWidth - root.clientWidth, spills };
      });
      expect(`the page doesn't pan, ${width}`, found.pans <= 0, found.pans);
      expect(
        `everything is inside its card, ${width}`,
        found.spills.length === 0,
        found.spills.slice(0, 5)
      );
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`donation-form: ${name}`);
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await page.goto(url);
        await give(page).waitFor();
        await SCENARIOS[name]({ page, url, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
