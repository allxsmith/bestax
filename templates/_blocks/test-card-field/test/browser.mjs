/**
 * The test card field in a real browser, against a build of its preview
 * (adding a card), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:test-card-field`). Each scenario starts on a fresh
 * page.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const number = page => page.getByLabel('Card number');
const add = page => page.getByRole('button', { name: 'Add card' }).click();
const REFUSED = "That's not a demo number";

/** The words under a field, by the field's label. */
const messageOf = (page, label) =>
  page
    .getByLabel(label)
    .evaluate(
      input =>
        input.closest('.field')?.querySelector('.help')?.textContent ?? ''
    );

async function fill(page, digits, expiry = '0899', code = '123') {
  await number(page).fill(digits);
  await page.getByLabel('Expires').fill(expiry);
  await page.getByLabel('Security code').fill(code);
}

const SCENARIOS = {
  // A digit that would start a real number never lands in the field, typed
  // or pasted, and the field says why.
  async 'a-real-number-is-refused-at-its-first-digit'({ page, expect }) {
    await number(page).pressSequentially('4');
    expect(
      'a typed digit is dropped',
      (await number(page).inputValue()) === ''
    );
    const said = await messageOf(page, 'Card number');
    expect('the field says why', said.includes(REFUSED), said);
    expect(
      'it is marked wrong',
      (await number(page).getAttribute('aria-invalid')) === 'true'
    );
    expect(
      'and said aloud',
      (await page.getByRole('status').first().textContent()).includes(REFUSED)
    );
    // A whole real-looking number pasted in one go.
    await number(page).fill('4111 1111 1111 1111');
    expect(
      'a pasted number is dropped whole',
      (await number(page).inputValue()) === ''
    );
    await number(page).fill('0000 0000 5100 0000');
    expect(
      'zeros then other digits are in range',
      (await number(page).inputValue()) === '0000 0000 5100 0000'
    );
    expect(
      'a digit in range clears the message',
      !(await messageOf(page, 'Card number')).includes(REFUSED)
    );
    // A slip inside a number already typed costs nothing but the slip.
    await number(page).press('Home');
    await number(page).pressSequentially('4');
    expect(
      'a refused edit leaves the number as it was',
      (await number(page).inputValue()) === '0000 0000 5100 0000',
      await number(page).inputValue()
    );
    const first = await page.getByRole('status').first().textContent();
    await number(page).press('Home');
    await number(page).pressSequentially('5');
    const second = await page.getByRole('status').first().textContent();
    expect(
      'each refusal is a new thing to say',
      first.includes(REFUSED) && second.includes(REFUSED) && first !== second,
      { first, second }
    );
    const html = await page.content();
    expect('no refused digit is left in the page', !html.includes('4111'));
  },

  // What is typed reads in fours, and stops at sixteen digits.
  async 'a-number-reads-in-fours'({ page, expect }) {
    await number(page).pressSequentially('00000000000000101234');
    expect(
      'spaced and capped',
      (await number(page).inputValue()) === '0000 0000 0000 0010',
      await number(page).inputValue()
    );
    await page.getByLabel('Expires').pressSequentially('0830');
    expect(
      'the expiry spaces itself',
      (await page.getByLabel('Expires').inputValue()) === '08 / 30'
    );
    await page.getByLabel('Expires').press('Backspace');
    await page.getByLabel('Expires').press('Backspace');
    await page.getByLabel('Expires').press('Backspace');
    await page.getByLabel('Expires').press('Backspace');
    await page.getByLabel('Expires').press('Backspace');
    expect(
      'and deletes back over its slash',
      (await page.getByLabel('Expires').inputValue()).length <= 1,
      await page.getByLabel('Expires').inputValue()
    );
    // A year in full, a month of one digit, and a pasted date all read right.
    for (const [typed, reads] of [
      ['08/2099', '08 / 2099'],
      ['8/99', '08 / 99'],
      ['0899', '08 / 99'],
    ]) {
      await page.getByLabel('Expires').fill('');
      await page.getByLabel('Expires').pressSequentially(typed);
      const shown = await page.getByLabel('Expires').inputValue();
      expect(`${typed} reads ${reads}`, shown === reads, shown);
    }
    await page.getByLabel('Security code').pressSequentially('12a345');
    expect(
      'the code is three digits',
      (await page.getByLabel('Security code').inputValue()) === '123'
    );
  },

  // Each test number does what the list says it does.
  async 'each-test-number-has-its-outcome'({ page, expect }) {
    const outcomes = {
      '0000000000000000': 'Card ending 0000 added.',
      '0000000000000002': 'The issuer declined the card ending 0002.',
      '0000000000000010': 'Confirm it is you before the card ending 0010',
    };
    // A year in full is a date like any other.
    await fill(page, '0000000000000000', '08/2099');
    await add(page);
    expect(
      'a four-digit year is taken',
      (await page.locator('.notification').textContent()).includes('added')
    );
    for (const [digits, says] of Object.entries(outcomes)) {
      await fill(page, digits);
      await add(page);
      const said = await page.locator('.notification').textContent();
      expect(`${digits} says its outcome`, said.includes(says), said);
    }
  },

  // A number in range that is no test number, a month gone by and a short
  // code are each named under their field.
  async 'problems-are-named'({ page, expect }) {
    await fill(page, '0000 0000 0000 0001', '0120', '12');
    await add(page);
    const problems = {
      'Card number': 'Enter one of the test numbers below',
      Expires: "haven't passed",
      'Security code': 'Enter any three digits',
    };
    for (const [label, says] of Object.entries(problems)) {
      const said = await messageOf(page, label);
      expect(`${label} is named`, said.includes(says), said);
    }
    expect(
      'nothing is added',
      (await page.locator('.notification').count()) === 0
    );
    for (const month of ['1399', '0099']) {
      await fill(page, '0000 0000 0000 0000', month, '123');
      await add(page);
      expect(
        `${month.slice(0, 2)} is no month`,
        (await messageOf(page, 'Expires')).includes("haven't passed")
      );
    }
  },

  // The list's buttons copy each number, and say which.
  async 'the-list-copies-a-number'({ page, context, expect }) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const copy = page.getByRole('button', { name: 'Copy 0000 0000 0000 0002' });
    expect('each button names its number', (await copy.count()) === 1);
    await copy.click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect('the number is copied', copied === '0000 0000 0000 0002', copied);
    await number(page).fill(copied);
    expect(
      'and the field takes it',
      (await number(page).inputValue()) === '0000 0000 0000 0002'
    );
  },

  // A test number pasted from the list takes the field's place, whatever it
  // held and wherever the caret was.
  async 'a-pasted-number-replaces-the-field'({ page, context, expect }) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await fill(page, '0000 0000 0000 0000');
    await page
      .getByRole('button', { name: 'Copy 0000 0000 0000 0002' })
      .click();
    await number(page).focus();
    await page.keyboard.press('End');
    await page.keyboard.press('ControlOrMeta+V');
    expect(
      'over a full number',
      (await number(page).inputValue()) === '0000 0000 0000 0002',
      await number(page).inputValue()
    );
    await number(page).fill('0000');
    await number(page).focus();
    await page.keyboard.press('ControlOrMeta+V');
    expect(
      'after a few digits',
      (await number(page).inputValue()) === '0000 0000 0000 0002',
      await number(page).inputValue()
    );
    expect('with no refusal', (await messageOf(page, 'Card number')) === '');
  },

  // Deleting is never refused: no digit was typed.
  async 'a-deletion-is-never-refused'({ page, expect }) {
    await number(page).fill('0000 0000 0000 0002');
    // Select the first three groups and their spaces, and delete them.
    await number(page).evaluate(input => input.setSelectionRange(0, 15));
    await page.keyboard.press('Delete');
    const left = await number(page).inputValue();
    expect('the digits left stay in range', left === '000', left);
    expect(
      'and the field says nothing',
      (await messageOf(page, 'Card number')) === ''
    );
    expect(
      'nor is it marked wrong',
      (await number(page).getAttribute('aria-invalid')) === null
    );
  },

  // Typing or pasting over a selection is no deletion: a digit out of range
  // is refused as any other is, and the number kept.
  async 'typing-over-a-selection-is-checked'({ page, context, expect }) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const whole = '0000 0000 0000 0002';
    const kept = async how => {
      const value = await number(page).inputValue();
      expect(`${how}: the number is kept`, value === whole, value);
      expect(
        `${how}: and the field says why`,
        (await messageOf(page, 'Card number')).includes(REFUSED)
      );
    };
    await number(page).fill(whole);
    await number(page).focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('4');
    await kept('all selected, 4 typed');
    await number(page).evaluate(input => input.setSelectionRange(0, 4));
    await page.keyboard.type('5');
    await kept('the first group selected, 5 typed');
    // A digit the number holds, typed over all of it: the text left looks
    // like a deletion's, and still isn't one.
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('2');
    await kept('all selected, 2 typed');
    await page.evaluate(() => navigator.clipboard.writeText('4111 1111'));
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('ControlOrMeta+V');
    await kept('all selected, a short real number pasted');
    // In range, typed over a selection: taken.
    await number(page).evaluate(input => input.setSelectionRange(15, 19));
    await page.keyboard.type('0010');
    expect(
      'digits in range replace the selection',
      (await number(page).inputValue()) === '0000 0000 0000 0010',
      await number(page).inputValue()
    );
    // A digit typed into a whole number doesn't push its last digit out.
    await number(page).evaluate(input => input.setSelectionRange(5, 5));
    await page.keyboard.type('7');
    expect(
      'a whole number takes no more digits',
      (await number(page).inputValue()) === '0000 0000 0000 0010',
      await number(page).inputValue()
    );
  },

  // The number is spaced again after each edit, and the caret stays where
  // the edit was.
  async 'the-caret-stays-at-the-edit'({ page, expect }) {
    await number(page).fill('0000 0000 0000 0002');
    await number(page).evaluate(input => input.setSelectionRange(12, 12));
    await page.keyboard.press('Backspace');
    expect(
      'a digit is deleted mid-number',
      (await number(page).inputValue()) === '0000 0000 0000 002',
      await number(page).inputValue()
    );
    await page.keyboard.type('5');
    expect(
      'and the next lands where it was',
      (await number(page).inputValue()) === '0000 0000 0500 0002',
      await number(page).inputValue()
    );
    // Delete in front of a group's space, and Backspace after it, take the
    // digit beyond the space: the space alone can't be deleted.
    await number(page).fill('0000 0001');
    await number(page).evaluate(input => input.setSelectionRange(4, 4));
    await page.keyboard.press('Delete');
    expect(
      'Delete before a space takes the next digit',
      (await number(page).inputValue()) === '0000 001',
      await number(page).inputValue()
    );
    await page.keyboard.press('Delete');
    expect(
      'and goes on past it',
      (await number(page).inputValue()) === '0000 01',
      await number(page).inputValue()
    );
    await number(page).fill('0000 0001');
    await number(page).evaluate(input => input.setSelectionRange(5, 5));
    await page.keyboard.press('Backspace');
    expect(
      'Backspace after a space takes the digit before it',
      (await number(page).inputValue()) === '0000 001' &&
        (await number(page).evaluate(input => input.selectionStart)) === 3,
      await number(page).inputValue()
    );
    // A paste that runs past sixteen digits is cut at the end, and the
    // caret stays after what was pasted.
    await number(page).fill('0000 0000 0000 000');
    await number(page).evaluate(input => input.setSelectionRange(5, 5));
    await page.keyboard.insertText('11');
    expect(
      'digits past the sixteenth are cut',
      (await number(page).inputValue()) === '0000 1100 0000 0000' &&
        (await number(page).evaluate(input => input.selectionStart)) === 7,
      [
        await number(page).inputValue(),
        await number(page).evaluate(input => input.selectionStart),
      ]
    );
    await number(page).fill('0000 0000 0500 0002');
    // A refused digit leaves the caret where it was too.
    await number(page).evaluate(input => input.setSelectionRange(2, 2));
    await page.keyboard.type('4');
    const at = await number(page).evaluate(input => input.selectionStart);
    expect('a refused digit leaves the caret in place', at === 2, at);
  },

  // A failed check moves the focus to the first field with a problem, whose
  // message is its description.
  async 'a-failed-check-goes-to-the-first-problem'({ page, expect }) {
    await fill(page, '0000 0000 0000 0000', '0120', '12');
    await add(page);
    const focused = () => page.evaluate(() => document.activeElement?.id);
    expect('the expiry takes the focus', (await focused()) === 'card-expiry');
    const described = await page.getByLabel('Expires').evaluate(input =>
      (input.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map(id => document.getElementById(id)?.textContent ?? '')
        .join(' ')
    );
    expect(
      'and its message describes it',
      described.includes("haven't passed"),
      described
    );
    await fill(page, '', '0899', '123');
    await add(page);
    expect('then the number', (await focused()) === 'card-number');
  },

  // A refusal is about the slip just made, and goes once the form is checked.
  // Leaving the field keeps it: taking its line away as the button is pressed
  // would move the button from under the pointer.
  async 'a-refusal-does-not-outlive-its-slip'({ page, expect }) {
    await fill(page, '0000 0000 0000 0002');
    await number(page).focus();
    await page.keyboard.press('Home');
    await page.keyboard.type('4');
    expect(
      'the slip is refused',
      (await messageOf(page, 'Card number')).includes(REFUSED)
    );
    expect(
      'and the number kept',
      (await number(page).inputValue()) === '0000 0000 0000 0002'
    );
    const code = page.getByLabel('Security code');
    const top = async () => (await code.boundingBox()).y;
    const before = await top();
    await code.focus();
    expect(
      'leaving the field moves nothing below it',
      (await top()) === before,
      [before, await top()]
    );
    await page.keyboard.press('Enter');
    await page.locator('.notification').waitFor();
    expect(
      'sending the form clears it too',
      (await messageOf(page, 'Card number')) === '' &&
        (await number(page).getAttribute('aria-invalid')) === null
    );
  },

  // An expiry can be corrected in place and deleted, a key at a time.
  async 'an-expiry-can-be-edited'({ page, expect }) {
    const expires = page.getByLabel('Expires');
    await expires.pressSequentially('0830');
    expect('typed', (await expires.inputValue()) === '08 / 30');
    // Retype the month.
    await expires.evaluate(input => input.setSelectionRange(0, 2));
    await page.keyboard.type('12');
    expect(
      'the month is retyped where it stands',
      (await expires.inputValue()) === '12 / 30',
      await expires.inputValue()
    );
    // Delete the month, then everything else from the end.
    await expires.evaluate(input => input.setSelectionRange(0, 2));
    await page.keyboard.press('Delete');
    await page.keyboard.press('End');
    for (let k = 0; k < 6; k++) await page.keyboard.press('Backspace');
    expect(
      'a date with no month deletes away',
      (await expires.inputValue()) === '',
      await expires.inputValue()
    );
    await expires.pressSequentially('/');
    expect('a lone slash is nothing', (await expires.inputValue()) === '');
    await expires.pressSequentially('8/30');
    expect(
      'a one-digit month before a slash is padded',
      (await expires.inputValue()) === '08 / 30',
      await expires.inputValue()
    );
    for (let k = 0; k < 7; k++) await page.keyboard.press('Backspace');
    expect(
      'and the whole date backspaces away',
      (await expires.inputValue()) === '',
      await expires.inputValue()
    );
  },

  // No browser offers a saved card: no field asks for one.
  async 'no-saved-card-is-offered'({ page, expect }) {
    const fields = await page.evaluate(() =>
      [...document.querySelectorAll('form input')].map(input => ({
        autocomplete: input.autocomplete,
        name: input.name,
      }))
    );
    expect(
      'every field turns autofill off',
      fields.length === 3 &&
        fields.every(
          field => field.autocomplete === 'off' && !/cc|card/i.test(field.name)
        ),
      fields
    );
  },

  // The notice shows unless the page says it already does.
  async 'the-notice-can-be-left-out'({ page, url, expect }) {
    expect(
      'on by default',
      (await page.getByText('Demo, no real money').count()) === 1
    );
    await page.goto(`${url}?notice=off`);
    await number(page).waitFor();
    expect(
      'off when asked',
      (await page.getByText('Demo, no real money').count()) === 0
    );
  },

  // The form and its list fit a phone, with every message showing.
  async 'fits-a-phone'({ page, expect }) {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await number(page).pressSequentially('4');
      await add(page);
      const size = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(`no sideways panning, ${width}`, size.scroll <= size.client, size);
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`test-card-field: ${name}`);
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
        await number(page).waitFor();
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
