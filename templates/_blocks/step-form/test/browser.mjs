/**
 * The step form in a real browser, against a build of its preview (joining an
 * invented tool library), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:step-form`). Each scenario starts on a fresh page, in
 * a browser context of its own, so no draft outlives it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const KEY = 'tool-library';

const next = (page, name = 'Continue') =>
  page.getByRole('button', { name, exact: true }).click();

const heading = page => page.locator('form h2').first().textContent();

/** Fill the first step and leave it. */
async function aboutYou(page, firstName = 'Imani') {
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Email').fill('imani@example.com');
  await next(page);
  await page.getByLabel('Tool').waitFor();
}

/** Pick a tool, with or without delivery, and leave the step. */
async function pickTool(page, { delivery = false, tool = 'drill' } = {}) {
  await page.getByLabel('Tool').selectOption(tool);
  if (delivery) await page.getByText('Bring it to my door').click();
  await next(page, 'Check the shelf');
}

/** Walk to the review, collecting the tool. */
async function toReview(page, firstName) {
  await aboutYou(page, firstName);
  await pickTool(page);
  await page.getByRole('heading', { name: 'Check your answers' }).waitFor();
}

const stepNames = page =>
  page.evaluate(() =>
    [...document.querySelectorAll('[aria-label="Progress"] li')].map(item => ({
      name: item.querySelector('.steps-title')?.textContent,
      button: Boolean(item.querySelector('button')),
      current:
        Boolean(item.querySelector('[aria-current="step"]')) ||
        item.getAttribute('aria-current') === 'step',
    }))
  );

const focused = page =>
  page.evaluate(() => ({
    id: document.activeElement?.id ?? '',
    tag: document.activeElement?.tagName ?? '',
    role: document.activeElement?.getAttribute('role') ?? '',
    label: document.activeElement?.labels?.[0]?.textContent ?? '',
  }));

const SCENARIOS = {
  // Leaving a step with answers missing lists each as a link to its field,
  // moves focus to the list, and marks the fields.
  async 'problems-are-listed-and-linked'({ page, expect }) {
    await next(page);
    const alert = page.getByRole('alert');
    await alert.waitFor();
    const links = await alert.getByRole('link').allTextContents();
    expect('both problems listed', links.length === 2, links);
    const at = await focused(page);
    expect('focus is on the list', at.role === 'alert', at);
    expect(
      'the fields are marked',
      (await page.locator('[aria-invalid="true"]').count()) === 2
    );
    expect('still on the first step', (await heading(page)) === 'About you');
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      const [link, words] = await alert.evaluate(async box => {
        const parts = [box.querySelector('a'), box.querySelector('p')];
        const colors = () => parts.map(part => getComputedStyle(part).color);
        // A link fades to the other scheme's color.
        colors();
        await Promise.all(document.getAnimations().map(move => move.finished));
        return colors();
      });
      expect(
        `the links read as the message does in ${colorScheme}`,
        link === words,
        {
          link,
          words,
        }
      );
    }
    await alert.getByRole('link', { name: 'Enter your first name' }).click();
    const field = await focused(page);
    expect('the link reaches its field', field.label === 'First name', field);
    await page.getByLabel('First name').fill('Imani');
    const left = await alert.getByRole('link').allTextContents();
    expect('a fixed answer leaves the list', left.length === 1, left);
  },

  // An address has one @, so one with two keeps the first step open.
  async 'an-email-has-one-at'({ page, expect }) {
    await page.getByLabel('First name').fill('Imani');
    const email = page.getByLabel('Email');
    await email.fill('imani@cole@example.com');
    await next(page);
    const alert = page.getByRole('alert');
    await alert.waitFor();
    const links = await alert.getByRole('link').allTextContents();
    expect(
      'the email is the one problem',
      links.length === 1 && links[0].startsWith('Enter an email address'),
      links
    );
    expect(
      'its field is marked',
      (await email.getAttribute('aria-invalid')) === 'true'
    );
    await email.fill('imani.cole+tools@mail.example.com');
    await next(page);
    await page.getByLabel('Tool').waitFor();
  },

  // A later step reads an earlier step's answers, and what the step before
  // it asked for.
  async 'answers-carry-forward'({ page, expect }) {
    await aboutYou(page);
    await pickTool(page, { delivery: true });
    await page.getByLabel('Street').waitFor();
    const note = await page.locator('.notification').textContent();
    expect(
      'the earlier answer and the lookup are read',
      note.includes('Imani') && note.includes('A cordless drill is on shelf 5'),
      note
    );
    const at = await focused(page);
    expect('a new step starts at its heading', at.tag === 'H2', at);
  },

  // A step joins the form, and leaves it, with the answer it depends on.
  async 'a-step-comes-and-goes'({ page, expect }) {
    await aboutYou(page);
    const before = (await stepNames(page)).map(step => step.name);
    expect('no delivery step yet', !before.includes('Delivery'), before);
    await page.getByText('Bring it to my door').click();
    const after = (await stepNames(page)).map(step => step.name);
    expect(
      'the delivery step joined',
      after.join() === 'About you,The tool,Delivery,Review',
      after
    );
  },

  // A step already reached is a button back to it. One ahead is not.
  async 'reached-steps-are-buttons'({ page, expect }) {
    await aboutYou(page);
    const steps = await stepNames(page);
    expect(
      'only the step behind is a button',
      steps.map(step => step.button).join() === 'true,false,false',
      steps
    );
    expect('the current step is marked', steps[1].current, steps);
    await page.getByRole('button', { name: /About you/ }).click();
    expect('it goes back', (await heading(page)) === 'About you');
    expect(
      'the answers are kept',
      (await page.getByLabel('First name').inputValue()) === 'Imani'
    );
    // Forward again, to a step reached before, past a step now wrong.
    await page.getByLabel('First name').fill('');
    await page.getByRole('button', { name: /The tool/ }).click();
    expect(
      'a wrong step is not skipped',
      (await heading(page)) === 'About you'
    );
    expect(
      'and says why',
      (await page.getByRole('alert').getByRole('link').count()) === 1
    );
  },

  // Back goes back a step and stays there, from any step.
  async 'back-stays-on-the-step-before'({ page, expect }) {
    await aboutYou(page);
    await pickTool(page, { delivery: true });
    await page.getByLabel('Street').waitFor();
    await next(page, 'Back');
    expect(
      'back from the third step',
      (await heading(page)) === 'What would you like to borrow?',
      await heading(page)
    );
    expect(
      'the answer is kept',
      (await page.getByLabel('Tool').inputValue()) === 'drill'
    );
    await next(page, 'Back');
    expect('and from the second', (await heading(page)) === 'About you');
    expect(
      'the first step has no Back',
      (await page
        .getByRole('button', { name: 'Back', exact: true })
        .count()) === 0
    );
  },

  // What a visitor changes while a step waits on its server is kept.
  async 'answers-typed-during-a-wait-are-kept'({ page, expect }) {
    await aboutYou(page);
    await page.getByLabel('Tool').selectOption('drill');
    await next(page, 'Check the shelf');
    await page.getByText('Bring it to my door').click();
    await page.getByLabel('Street').waitFor();
    expect('the tick made during the wait counts', true);
    const note = await page.locator('.notification').textContent();
    expect('with what the step learned', note.includes('shelf 5'), note);
  },

  // A draft comes back before a step that asked a server, so it is asked
  // again.
  async 'a-draft-asks-its-server-again'({ page, url, expect }) {
    await page.goto(`${url}?draft=local&omit=none`);
    await toReview(page);
    await page.reload();
    await page.getByLabel('Tool').waitFor();
    expect(
      'back at the step that asks',
      (await heading(page)) === 'What would you like to borrow?'
    );
    const steps = await stepNames(page);
    expect('the review waits behind it', !steps.at(-1).button, steps);
    expect(
      'with its answer kept',
      (await page.getByLabel('Tool').inputValue()) === 'drill'
    );
  },

  // A page that keeps the step in the address: the browser's Back and
  // Forward move the form as its own buttons would, checks included.
  async 'the-address-moves-the-form'({ page, url, expect }) {
    await page.goto(`${url}?route=hash`);
    await aboutYou(page);
    expect('the address follows the form', page.url().endsWith('#tool'));
    await next(page, 'Check the shelf');
    expect('a failed try stays', page.url().endsWith('#tool'));
    await page.goBack();
    await page.getByLabel('First name').waitFor();
    expect(
      "the last step's problems are gone",
      (await page.getByRole('alert').count()) === 0
    );
    await page.getByLabel('First name').fill('');
    await page.goForward();
    await page.getByRole('alert').waitFor();
    expect(
      'a wrong step is not left by the address',
      (await heading(page)) === 'About you'
    );
    await page.waitForURL(/#you$/);
    expect('and the address is put right', true);
    // An address naming a step not reached yet is put right too.
    await page.goto(`${url}?route=hash#review`);
    await page.reload();
    await page.getByLabel('First name').waitFor();
    await page.waitForURL(/#you$/);
    expect(
      'a step not reached is not shown',
      (await heading(page)) === 'About you'
    );
  },

  // Changing an answer before a step that asked a server sends the visitor
  // back through that step's button.
  async 'a-changed-answer-is-asked-again'({ page, expect }) {
    await toReview(page);
    await page.getByRole('button', { name: 'Change The tool' }).click();
    await page.getByLabel('Tool').selectOption('ladder');
    const steps = await stepNames(page);
    expect(
      'the review waits behind the step again',
      steps.at(-1).name === 'Review' && !steps.at(-1).button,
      steps
    );
    await next(page, 'Check the shelf');
    await page.getByRole('heading', { name: 'Check your answers' }).waitFor();
    const review = await page.locator('form').textContent();
    expect('the review has the new answer', review.includes('A step ladder'));
  },

  // An answer that takes a step away moves each later one down a place. The
  // step that asks a server is still ahead, so nothing past it opens.
  async 'a-step-that-goes-opens-none-after-it'({ page, url, expect }) {
    await page.goto(`${url}?guests=on`);
    await page.getByLabel('First name').fill('Imani');
    await page.getByLabel('Email').fill('imani@guest.example');
    await next(page);
    await page.getByRole('heading', { name: 'Who brought you?' }).waitFor();
    await next(page);
    await page.getByLabel('Tool').waitFor();
    await next(page, 'Back');
    await next(page, 'Back');
    await page.getByLabel('Email').fill('imani@example.com');
    const steps = await stepNames(page);
    expect('the host step is gone', steps.length === 3, steps);
    expect('the tool can be gone back to', steps[1].button, steps);
    expect('the review waits behind it', !steps[2].button, steps);
  },

  // The review lists each step's answers, and sends only once its box is
  // ticked.
  async 'the-review-needs-its-tick'({ page, expect }) {
    await toReview(page);
    const review = await page.locator('form').textContent();
    expect(
      'every answer is listed',
      [
        'Imani',
        'imani@example.com',
        'A cordless drill',
        'Imani collects it',
      ].every(text => review.includes(text)),
      review
    );
    await next(page, 'Join and borrow');
    const problem = page.getByRole('alert').getByRole('link', {
      name: 'Tick the box to say you will bring it back',
    });
    expect('the unticked box is named', (await problem.count()) === 1);
    await problem.click();
    const at = await focused(page);
    expect('its link reaches the box', at.tag === 'INPUT', at);
    await page.getByText(/bring the tool back/).click();
    expect('ticking clears it', (await page.getByRole('alert').count()) === 0);
    await next(page, 'Join and borrow');
    await page.getByText('Your reference is TL-DRILL-0042.').waitFor();
    expect(
      'the form gives way to what was sent',
      (await page.locator('form').count()) === 0
    );
    const steps = await stepNames(page);
    expect(
      'no step is a button once sent',
      steps.every(step => !step.button),
      steps
    );
  },

  // A send that fails says so and keeps the visitor's answers and place.
  async 'a-failed-send-keeps-the-answers'({ page, expect }) {
    await toReview(page, 'Nobody');
    await page.getByText(/bring the tool back/).click();
    await next(page, 'Join and borrow');
    const alert = page.getByRole('alert');
    await alert.waitFor();
    expect(
      'it says what the page threw',
      (await alert.textContent()).includes("We couldn't save that")
    );
    expect(
      'still on the review',
      (await heading(page)) === 'Check your answers'
    );
    expect(
      'the answers are still listed',
      (await page.locator('form').textContent()).includes('Nobody')
    );
  },

  // Without a review the last step's button sends.
  async 'without-a-review-the-last-step-sends'({ page, url, expect }) {
    await page.goto(`${url}?review=off`);
    await aboutYou(page);
    const steps = await stepNames(page);
    expect('two steps', steps.length === 2, steps);
    await pickTool(page);
    await page.getByText('Your reference is TL-DRILL-0042.').waitFor();
    expect('sent from the last step', true);
  },

  // A draft kept for the tab comes back after a reload, without the answers
  // it was told to leave out, at the first step that then needs one.
  async 'a-session-draft-comes-back'({ page, url, expect }) {
    await page.goto(`${url}?draft=session`);
    await aboutYou(page);
    await page.getByLabel('Tool').selectOption('sander');
    const kept = await page.evaluate(
      key => ({
        session: sessionStorage.getItem(key),
        local: localStorage.getItem(key),
      }),
      KEY
    );
    expect('kept in the tab only', Boolean(kept.session) && !kept.local, kept);
    expect(
      'the left-out answer is not kept',
      !kept.session.includes('imani@'),
      kept
    );
    await page.reload();
    await page.getByLabel('First name').waitFor();
    expect(
      'the kept answer is back',
      (await page.getByLabel('First name').inputValue()) === 'Imani'
    );
    expect(
      'the left-out one is asked again',
      (await page.getByLabel('Email').inputValue()) === ''
    );
    await page.getByLabel('Email').fill('imani@example.com');
    await next(page);
    expect(
      'the next step kept its answer too',
      (await page.getByLabel('Tool').inputValue()) === 'sander'
    );
  },

  // A local draft outlives the tab's session, and sending clears it.
  async 'sending-clears-a-local-draft'({ page, url, expect }) {
    await page.goto(`${url}?draft=local`);
    await toReview(page);
    expect(
      'kept in the browser',
      Boolean(await page.evaluate(key => localStorage.getItem(key), KEY))
    );
    await page.reload();
    await page.getByLabel('Email').fill('imani@example.com');
    await next(page);
    await next(page, 'Check the shelf');
    await page.getByText(/bring the tool back/).click();
    await next(page, 'Join and borrow');
    await page.getByText('Your reference').waitFor();
    expect(
      'gone once sent',
      (await page.evaluate(key => localStorage.getItem(key), KEY)) === null
    );
  },

  // With no draft asked for, nothing is kept and a reload starts again.
  async 'no-draft-keeps-nothing'({ page, expect }) {
    await aboutYou(page);
    const kept = await page.evaluate(
      () => sessionStorage.length + localStorage.length
    );
    expect('nothing is stored', kept === 0, kept);
    await page.reload();
    expect(
      'a reload starts again',
      (await page.getByLabel('First name').inputValue()) === ''
    );
  },

  // A page may hold the form in a box of its own, narrower than the preview's,
  // where the example address in a problem is wider than its line.
  async 'a-long-word-wraps-in-the-problems'({ page, expect }) {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.locator('form').evaluate(form => {
      form.style.maxWidth = '200px';
    });
    await next(page);
    const words = page.getByRole('alert').locator('.media-content');
    await words.waitFor();
    const cut = await words.evaluate(box => box.scrollWidth - box.clientWidth);
    expect('none of a problem is hidden', cut <= 0, cut);
  },

  // No step pans sideways on a phone, its problems and its review included.
  async 'fits-a-phone'({ page, expect }) {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.reload();
      const fits = async step => {
        const size = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect(`${step} fits, ${width}`, size.scroll <= size.client, size);
      };
      await next(page);
      await fits('the problems');
      await aboutYou(page);
      await pickTool(page, { delivery: true });
      await page.getByLabel('Street').fill('48 Juniper Terrace');
      await fits('a step');
      await next(page);
      await page.getByRole('heading', { name: 'Check your answers' }).waitFor();
      await fits('the review');
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`step-form: ${name}`);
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
        await page.getByRole('heading', { name: 'About you' }).waitFor();
        await SCENARIOS[name]({ page, url, expect });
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
