/**
 * The chat demo in a real browser, against a build of its preview (an
 * invented garden centre's help desk), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:chat-demo`): it opens with a reply and its sources, a
 * starter prompt streams its reply, an action waits for a yes or a no, a
 * reply stops, a new chat shows the starters, and with reduced motion a
 * reply arrives whole. A script that gives two actions one tool name is
 * refused.
 *
 * The runner hands in Playwright and the build. The one module this file
 * imports is the block's own script, which Node runs with its types
 * stripped, since it imports nothing but types.
 */

const DESKTOP = { width: 1280, height: 900 };

/** Waits until no reply is on its way: the composer's button says Send again. */
const settled = page =>
  page.getByRole('button', { name: 'Send' }).waitFor({ timeout: 15000 });

const SCENARIOS = {
  // The greeting and the first starter prompt, answered, with its source.
  async 'opens-with-an-answer'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    const log = page.getByRole('log');
    expect(
      'the first question is in the thread',
      await log.getByText('When should I plant tulips?').isVisible()
    );
    expect(
      'its source is named with its page',
      (await log.textContent())?.includes('Planting guide.pdf') &&
        (await log.textContent())?.includes('p. 4')
    );
    const chips = page
      .getByRole('group', { name: 'Try asking' })
      .getByRole('button');
    expect(
      'the two prompts not yet asked are offered',
      (await chips.count()) === 2
    );
    await page.close();
  },

  // A prompt streams its reply, a table from the plant list, with its source.
  async 'prompt-streams-a-reply'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    await page
      .getByRole('button', { name: 'Which plants are safe for cats?' })
      .click();
    expect(
      'Stop shows while the reply streams',
      await page.getByRole('button', { name: 'Stop' }).isVisible()
    );
    await settled(page);
    const log = page.getByRole('log');
    expect(
      'the table arrived',
      await log.getByRole('cell', { name: 'Spider plant' }).isVisible()
    );
    expect(
      'its source is named',
      (await log.textContent())?.includes('Pet safe plants.csv')
    );
    expect(
      'the reply can be copied',
      (await log.getByRole('button', { name: /copy/i }).count()) >= 2
    );
    await page.close();
  },

  // An action waits for the user: approved, it runs and the reply goes on.
  async 'action-runs-on-yes'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    await page
      .getByRole('button', { name: 'Book a delivery for Saturday' })
      .click();
    const approve = page.getByRole('button', { name: 'Book it' });
    await approve.waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'Edit' }).click();
    const text = page.getByRole('textbox', {
      name: /Book a delivery: the text/,
    });
    expect(
      'the text takes focus once it opens',
      await text.evaluate(box => box === box.ownerDocument.activeElement)
    );
    // Its name says what it does next, so it isn't also a pressed toggle.
    expect(
      'the toggle says what it does, without a pressed state',
      (await page
        .getByRole('button', { name: 'Done editing' })
        .getAttribute('aria-pressed')) === null
    );
    await text.fill('Ring the bell.');
    await approve.click();
    await page.getByText(/^Booked\./).waitFor({ timeout: 15000 });
    expect(
      'the card says it was booked',
      await page.getByText(/Delivery booked for Saturday/).isVisible()
    );
    expect(
      'the edited text is what ran',
      await page.getByText('Ring the bell.').isVisible()
    );
    await page.close();
  },

  // Refused, nothing runs, and the reply says so.
  async 'action-refused'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    await page
      .getByRole('button', { name: 'Book a delivery for Saturday' })
      .click();
    const refuse = page.getByRole('button', { name: "Don't book" });
    await refuse.waitFor({ timeout: 15000 });
    await refuse.click();
    await page.getByText(/haven't booked anything/).waitFor({ timeout: 15000 });
    expect(
      'the card says it was not booked',
      await page.getByText(/^Not booked\./).isVisible()
    );
    await page.close();
  },

  // Sending something else while an action waits gives it up, and its card
  // says so rather than waiting on nothing.
  async 'sending-again-settles-the-action'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    await page
      .getByRole('button', { name: 'Book a delivery for Saturday' })
      .click();
    await page
      .getByRole('button', { name: 'Book it' })
      .waitFor({ timeout: 15000 });
    await page.getByRole('textbox', { name: 'Message' }).fill('hello');
    await page.keyboard.press('Enter');
    await settled(page);
    expect(
      'the card says nothing ran',
      await page.getByText('Stopped before you decided').isVisible()
    );
    expect(
      'no card still waits',
      (await page.getByRole('button', { name: 'Book it' }).count()) === 0
    );
    await page.close();
  },

  // Stop keeps what arrived and marks the reply stopped.
  async 'stop-keeps-what-arrived'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    await page
      .getByRole('button', { name: 'Which plants are safe for cats?' })
      .click();
    await page.getByRole('button', { name: 'Stop' }).click();
    await settled(page);
    expect(
      'the reply says it stopped',
      await page.getByRole('log').getByText('Stopped').isVisible()
    );
    await page.close();
  },

  // A new chat is empty, with the starters as cards, and one starts it again.
  async 'new-chat-shows-the-starters'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(url);
    await page.getByRole('button', { name: 'New chat' }).click();
    expect(
      'the empty heading shows',
      await page.getByText('What can I help you grow?').isVisible()
    );
    const cards = page
      .getByRole('group', { name: 'Starter prompts' })
      .getByRole('button');
    expect('every starter is a card', (await cards.count()) === 3);
    await cards.first().click();
    await settled(page);
    expect(
      'the starter was asked',
      await page
        .getByRole('log')
        .getByText('When should I plant tulips?')
        .isVisible()
    );
    await page.close();
  },

  // With reduced motion asked for, a reply arrives whole, with no typing out.
  async 'reduced-motion-arrives-whole'({ browser, url, expect }) {
    const page = await browser.newPage({
      viewport: DESKTOP,
      reducedMotion: 'reduce',
    });
    await page.goto(url);
    await page
      .getByRole('button', { name: 'Which plants are safe for cats?' })
      .click();
    // Typed out a word every 30ms, the table's last cell takes over a second.
    const whole = await page
      .getByRole('log')
      .getByRole('cell', { name: 'Keep damp' })
      .waitFor({ timeout: 700 })
      .then(
        () => true,
        () => false
      );
    expect('the whole table is there at once', whole);
    await page.close();
  },

  // A call names only its tool, so a script that gives two actions one name
  // is refused, rather than one action's card taking the other's words. One
  // action offered by two replies is fine.
  async 'one-name-per-action'({ expect }) {
    const { actionsOf } = await import('../src/script.ts');
    const team = { tool: 'send_email', title: 'Email the team' };
    const member = { ...team, title: 'Email a member' };
    const offering = (...actions) => ({
      prompts: actions.map(action => ({
        prompt: '',
        reply: { text: '', action },
      })),
      fallback: { text: '' },
    });
    expect(
      'one action offered twice is one action',
      actionsOf(offering(team, team)).size === 1
    );
    const refused = (() => {
      try {
        actionsOf(offering(team, member));
        return '';
      } catch (error) {
        return String(error);
      }
    })();
    expect(
      'two actions under one name are refused, naming it',
      refused.includes('"send_email"'),
      refused
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`chat-demo: ${name}`);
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
