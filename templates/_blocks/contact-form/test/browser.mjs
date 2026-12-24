/**
 * The contact form in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:contact-form`):
 * an empty send, a field fixed, a topic that needs a date, a good send with
 * its thanks, one that fails, and a phone.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

/** Whether no status region in `where` says `text` in the time it takes to. */
async function staysQuiet(where, text) {
  await new Promise(done => setTimeout(done, 400));
  return !(await where.getByRole('status').filter({ hasText: text }).count());
}

/** Leaves `field` with `bad` in it, and fills it with `good` before a word is said, as a browser fills a form. */
const leaveThenFill = async (field, bad, good) => {
  // Lets the last line go, so it can't pass for a new one.
  await field.page().waitForTimeout(1200);
  await field.evaluate(
    (input, texts) => {
      const put = text => {
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(input),
          'value'
        ).set.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      input.focus();
      put(texts[0]);
      input.blur();
      put(texts[1]);
    },
    [bad, good]
  );
};

/** Leaves `field` for its form's send button, pressed before a word is said. */
const leaveToSend = async field => {
  // Lets the last line go, so it can't pass for a new one.
  await field.page().waitForTimeout(1200);
  await field.evaluate(async input => {
    input.focus();
    input.blur();
    await new Promise(done => setTimeout(done));
    input.form.querySelector('[type="submit"]').click();
  });
};

/** Whether a status region in `where` comes to say `text`, and is then cleared. */
async function saidAloud(where, text) {
  const line = where.getByRole('status').filter({ hasText: text });
  try {
    await line.first().waitFor({ state: 'attached', timeout: 3000 });
    await line.first().waitFor({ state: 'detached', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

export const SCENARIOS = [
  'problems',
  'topic',
  'sent',
  'failed',
  'cards',
  'phone',
];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    recorder('runner')(
      `the scenarios asked for exist: ${unknown.join(', ')}`,
      false
    );
    return results;
  }
  const browser = await playwright.chromium.launch();
  const focused = page =>
    page.evaluate(() => document.activeElement?.textContent ?? '');
  const fill = async (form, message) => {
    await form.getByLabel('Your name').fill('Ona Birch');
    await form.getByLabel('Email').fill('ona@example.com');
    await form.getByLabel('Message').fill(message);
  };
  /** Picks a topic as a visitor does, by its card, whose input is out of sight. */
  const pickCard = async (form, title) => {
    await form.getByText(title, { exact: true }).click();
    if (!(await form.getByRole('radio', { name: title }).isChecked()))
      throw new Error(`the ${title} card picked nothing`);
  };
  /** The topic cards run from one edge of the form's fields to the other. */
  const cardsFill = async (form, record) => {
    const field = await form.getByLabel('Message').boundingBox();
    const cards = await form.locator('.radio-card').evaluateAll(all =>
      all.map(card => {
        const { left, right } = card.getBoundingClientRect();
        return { left, right };
      })
    );
    const left = Math.min(...cards.map(card => card.left));
    const right = Math.max(...cards.map(card => card.right));
    record(
      'the topic cards fill the form’s width',
      Math.abs(left - field.x) <= 1 &&
        Math.abs(right - (field.x + field.width)) <= 1,
      `${left} to ${right}, in ${field.x} to ${field.x + field.width}`
    );
  };
  const press = form => form.getByRole('button', { name: 'Send message' });
  const steps = {
    async problems(page, [, shop], record) {
      await press(shop).click();
      const alert = shop.getByRole('alert');
      await alert.waitFor();
      record(
        'an empty send counts what is missing, and leaves the topic be',
        /Three things need a look/.test(await alert.innerText()),
        await alert.innerText()
      );
      await page.waitForTimeout(100);
      record(
        'and takes focus there',
        /Three things need/.test(await focused(page))
      );
      const email = shop.getByLabel('Email');
      record(
        'a field with a problem says so',
        (await email.getAttribute('aria-invalid')) === 'true' &&
          (await shop.getByText('We need an email to answer you.').count()) ===
            1
      );
      await email.fill('ona@example');
      record(
        'fixing it drops the problem',
        (await email.getAttribute('aria-invalid')) === null &&
          /Two things need/.test(await alert.innerText())
      );
      await press(shop).click();
      record(
        'an email with no domain is told apart from none',
        (await shop.getByText(/needs a name, an @ and a domain/).count()) === 1
      );
      await email.fill('ona@bell@example.com');
      await press(shop).click();
      record(
        'an email with two @ signs is refused',
        (await email.getAttribute('aria-invalid')) === 'true' &&
          (await shop.getByText(/needs a name, an @ and a domain/).count()) ===
            1
      );
    },
    async topic(page, [tuner], record) {
      await fill(tuner, 'A small upright.');
      await press(tuner).click();
      record(
        'a topic that is needed is asked for',
        (await tuner.getByText('Pick a topic.').count()) === 1
      );
      const group = tuner.getByRole('radiogroup').first();
      const asked = await group.getAttribute('aria-invalid');
      await pickCard(tuner, 'A tuning');
      record(
        'its cards are marked as the problem until one is picked',
        asked === 'true' && (await group.getAttribute('aria-invalid')) === null,
        String(asked)
      );
      await press(tuner).click();
      record(
        'a tuning needs its day',
        (await tuner.getByText('Fill in day.').count()) === 1
      );
      await pickCard(tuner, 'A repair');
      record(
        'the day is no longer marked once a repair is picked',
        (await tuner.getByText('Fill in day.').count()) === 0
      );
      await tuner.getByRole('button', { name: 'Choose date' }).click();
      const today = new Date().getDate();
      const cell = page
        .locator('[aria-current="date"]')
        .filter({ hasText: String(today) });
      await cell.first().click();
      const clear = tuner.getByRole('button', { name: 'Clear day' });
      await clear.waitFor();
      record('today can be picked', true);
      await clear.click();
      record(
        'and a day that is optional can be taken back, with focus kept',
        (await clear.count()) === 0 &&
          (await page.evaluate(
            () => document.activeElement.closest('form') !== null
          ))
      );
      // A day typed key by key, by keyboard alone, stays the day typed.
      const day = tuner.getByLabel(/^Day/).first();
      const elsewhere = tuner.getByLabel('Email');
      const type = async typed => {
        await day.focus();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.type(typed);
        await elsewhere.focus();
      };
      const next = new Date().getFullYear() + 1;
      await type(`01/15/${next}`);
      record(
        'a typed day stays as typed',
        (await day.inputValue()) === `01/15/${next}`,
        await day.inputValue()
      );
      await type(`02/30/${next}`);
      const wrong = tuner.getByText(/That isn.t a day/);
      record(
        'text that is not a day is said beside the field',
        (await wrong.count()) === 1 &&
          (await day.getAttribute('aria-invalid')) === 'true'
      );
      record('and aloud', await saidAloud(page, /That isn.t a day/));
      await leaveThenFill(day, `02/30/${next}`, `${next}-01-15`);
      record(
        'a day filled in at once leaves nothing to say',
        await staysQuiet(page, /That isn.t a day/)
      );
      await day.focus();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type(`02/30/${next}`);
      await leaveToSend(day);
      record(
        'a send straight from it still says why, which the summary does not',
        await saidAloud(page, /That isn.t a day/)
      );
      await press(tuner).click();
      record(
        'and holds the form back',
        (await page.getByText('Thanks, Ona.').count()) === 0 &&
          (await wrong.count()) === 1
      );
      await day.focus();
      await elsewhere.focus();
      record(
        'until the field is left empty',
        (await wrong.count()) === 0 &&
          (await day.getAttribute('aria-invalid')) === null
      );
      await press(tuner).click();
      await page.getByText('Thanks, Ona.').waitFor();
      record('a repair needs no day', true);
    },
    async sent(page, [tuner, shop], record) {
      await pickCard(tuner, 'A repair');
      await fill(tuner, 'The low E buzzes.');
      await press(tuner).click();
      await page.getByText('Thanks, Ona.').waitFor();
      await page.waitForTimeout(100);
      const words = await focused(page);
      record(
        'the thanks name the sender, the address and a reference, with focus',
        /Thanks, Ona\./.test(words) &&
          /ona@example\.com within two days/.test(words) &&
          /KP-20418/.test(words),
        words
      );
      await page.getByRole('button', { name: 'Write another' }).click();
      const name = page.getByLabel('Your name').first();
      record(
        'another starts empty, with focus in the form',
        (await name.inputValue()) === '' &&
          (await page.evaluate(
            () => document.activeElement.closest('form') !== null
          ))
      );
      await fill(shop, 'Hello.');
      await shop.getByLabel('Email').press('Enter');
      record(
        'Enter sends the form, and never presses Cancel',
        (await page.getByText('Canceled').count()) === 0
      );
      const back = page.getByRole('link', { name: 'Back to the shop' });
      await back.waitFor();
      record(
        'the thanks can link on instead, with no reference to show',
        (await back.getAttribute('href')) === '/' &&
          (await page.getByText('Reference').count()) === 0
      );
    },
    async failed(page, [tuner], record) {
      await pickCard(tuner, 'A repair');
      await fill(tuner, 'This should fail.');
      await press(tuner).click();
      await tuner.getByText('That didn’t send').waitFor();
      record(
        'a send that fails keeps what was typed',
        (await tuner.getByLabel('Message').inputValue()) === 'This should fail.'
      );
    },
    async cards(page, [tuner], record) {
      await cardsFill(tuner, record);
    },
    async phone(page, [tuner], record) {
      const wide = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('nothing pans sideways', wide <= 0, `${wide}px`);
      const name = await tuner.getByLabel('Your name').boundingBox();
      const email = await tuner.getByLabel('Email').boundingBox();
      record('the fields stack', email.y > name.y + name.height);
      await cardsFill(tuner, record);
    },
  };
  try {
    for (const name of scenarios) {
      const record = recorder(name);
      const page = await browser.newPage({
        viewport: { width: name === 'phone' ? 390 : 1280, height: 900 },
        locale: 'en-US',
        reducedMotion: 'reduce',
      });
      try {
        await page.goto(url);
        const forms = page.locator('form');
        await forms.first().waitFor();
        await steps[name](page, [forms.nth(0), forms.last()], record);
      } catch (error) {
        record('a step threw', false, String(error?.message ?? error));
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
