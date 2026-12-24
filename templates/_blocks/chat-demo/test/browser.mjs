/**
 * The chat demo in a real browser, against a build of its preview (an
 * invented garden centre's help desk), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:chat-demo`): it opens with a reply and its sources, a
 * starter prompt streams its reply, an action waits for a yes or a no, a
 * reply stops, a new chat shows the starters, and with reduced motion a
 * reply arrives whole. A script that gives two actions one tool name is
 * refused. A reply's parts stream in order, each data part's earlier states
 * held a moment, and a stored conversation (`conversationMessages`, the
 * preview's #history) opens with its files, its data drawn by the app and
 * its action still waiting. From a phone's width up, a reply's actions
 * share one row, and the starter chips start at their label's edge on
 * every row they wrap onto.
 *
 * The runner hands in Playwright and the build. The one module this file
 * imports is the block's own script, which Node runs with its types
 * stripped, since it imports nothing but types.
 */

const DESKTOP = { width: 1280, height: 900 };

/** The widths the layout checks run at, a phone's to a desktop's. */
const WIDTHS = [320, 360, 375, 390, 768, 1280];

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

  // A decided action's line sits as clear of the reply under it as of the
  // text over it, and the docs list has room on all four sides.
  async spacing({ browser, url, expect }) {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      await page.getByRole('button', { name: /^All \d+ docs$/ }).click();
      const room = await page
        .getByRole('dialog', { name: 'The docs this demo answers from' })
        .evaluate(panel => {
          const box = panel.getBoundingClientRect();
          const cards = [...panel.querySelectorAll('.file-card')].map(card =>
            card.getBoundingClientRect()
          );
          const title = panel.querySelector('strong').getBoundingClientRect();
          return [
            title.top - box.top,
            box.right - Math.max(...cards.map(card => card.right)),
            box.bottom - Math.max(...cards.map(card => card.bottom)),
            Math.min(...cards.map(card => card.left)) - box.left,
          ].map(Math.round);
        });
      expect(
        `the docs list is padded on every side, ${width}`,
        room.every(side => side >= 12),
        room
      );
      await page.keyboard.press('Escape');
      await page
        .getByRole('button', { name: 'Book a delivery for Saturday' })
        .click();
      const approve = page.getByRole('button', { name: 'Book it' });
      await approve.waitFor({ timeout: 15000 });
      await approve.click();
      await settled(page);
      const gap = await page
        .getByRole('log')
        .locator('.box[role="status"]')
        .evaluate(line => {
          const next = line.nextElementSibling;
          return next
            ? Math.round(
                next.getBoundingClientRect().top -
                  line.getBoundingClientRect().bottom
              )
            : null;
        });
      expect(
        `the reply goes on clear of the action's line, ${width}`,
        gap !== null && gap >= 12,
        gap
      );
      await page.close();
    }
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
    const announced = page.getByRole('status').filter({ hasText: /^Reply / });
    await page.getByText('Reply stopped').waitFor({
      state: 'attached',
      timeout: 5000,
    });
    expect(
      'a screen reader hears that it stopped, not that it finished',
      !(await announced.allTextContents()).join(' ').includes('finished'),
      await announced.allTextContents()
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

  // A finished reply's actions, copy, the two ratings and write it again,
  // share one row at every width.
  async 'reply-actions-share-a-row'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      await page.getByRole('button', { name: 'Write it again' }).waitFor();
      const tops = await page
        .getByRole('button', { name: 'Write it again' })
        .evaluate(again =>
          [...again.parentElement.children].map(button =>
            Math.round(button.getBoundingClientRect().top)
          )
        );
      expect(
        `the reply has its four actions, ${width}`,
        tops.length === 4,
        tops
      );
      expect(
        `they share one row, ${width}`,
        tops.every(top => top === tops[0]),
        tops
      );
      await page.close();
    }
  },

  // The "Try asking" label on a line of its own, and each row of chips
  // starting at its edge, however many rows they take.
  async 'chips-start-at-one-edge'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      const group = page.getByRole('group', { name: 'Try asking' });
      await group.getByRole('button').first().waitFor();
      const layout = await group.evaluate(row => {
        const label = [...row.querySelectorAll('[aria-hidden="true"]')].find(
          el => el.textContent.trim() === row.getAttribute('aria-label')
        );
        if (!label) return null;
        const box = label.getBoundingClientRect();
        return {
          label: { left: box.left, bottom: box.bottom },
          chips: [...row.querySelectorAll('button')].map(chip => {
            const r = chip.getBoundingClientRect();
            return { left: r.left, top: r.top };
          }),
        };
      });
      expect(
        `the label and the chips are drawn, ${width}`,
        layout?.chips.length > 0,
        layout
      );
      if (!layout) {
        await page.close();
        continue;
      }
      expect(
        `the label sits above every chip, ${width}`,
        layout.chips.every(chip => chip.top >= layout.label.bottom),
        layout
      );
      // The first chip on each row, the one with no chip before it on that row.
      const firsts = layout.chips.filter(
        (chip, i, all) =>
          i === 0 || Math.round(chip.top) !== Math.round(all[i - 1].top)
      );
      expect(
        `each row of chips starts at the label's edge, ${width}`,
        firsts.every(chip => Math.abs(chip.left - layout.label.left) <= 1),
        layout
      );
      await page.close();
    }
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

  // A reply given as parts streams them in the order given: its metadata on
  // the start, each data part's earlier states held a moment under one id,
  // then its data, and the markdown between.
  async 'parts-stream-in-order'({ expect }) {
    const { replyChunks, FRAME_HOLD } = await import('../src/script.ts');
    const chunks = replyChunks({
      parts: [
        { name: 'steps', frames: ['reading', 'checking'], data: 'done' },
        { text: 'The answer.' },
        { name: 'file-change', data: { name: 'a.ts' } },
      ],
      metadata: { model: 'Mini' },
    });
    expect(
      'the start carries the metadata',
      chunks[0].type === 'start' && chunks[0].messageMetadata?.model === 'Mini',
      chunks[0]
    );
    const steps = chunks.filter(c => c.type === 'data-steps');
    expect(
      'each earlier state is held, then the data, under one id',
      steps.length === FRAME_HOLD * 2 + 1 &&
        steps[FRAME_HOLD - 1].data === 'reading' &&
        steps[FRAME_HOLD].data === 'checking' &&
        steps.at(-1).data === 'done' &&
        new Set(steps.map(c => c.id)).size === 1,
      steps.map(c => c.data)
    );
    const order = chunks
      .map(c => c.type)
      .filter(
        t =>
          t === 'data-steps' || t === 'text-start' || t === 'data-file-change'
      );
    expect(
      'the parts come in the order given',
      order.at(-2) === 'text-start' &&
        order.at(-1) === 'data-file-change' &&
        order.indexOf('text-start') === FRAME_HOLD * 2 + 1,
      order
    );
    const plain = replyChunks({ text: 'Just words.' });
    expect(
      'a reply of text alone streams as before',
      plain[0].type === 'start' &&
        !('messageMetadata' in plain[0]) &&
        plain.filter(c => c.type === 'text-start').length === 1 &&
        !plain.some(c => c.type.startsWith('data-')),
      plain.map(c => c.type)
    );
  },

  // A stored conversation, as the hook would have kept it: files on the
  // user's turn, a reply's parts in order with its metadata, a failed reply,
  // and an action still waiting as the last turn.
  async 'stored-conversation'({ expect }) {
    const { conversationMessages } = await import('../src/script.ts');
    const action = {
      tool: 'run_tests',
      title: 'Run a command',
      icon: 'terminal',
      fields: [{ label: 'Runs in', value: 'a sandbox' }],
      body: 'pnpm test',
      confirm: 'Run it',
    };
    const messages = conversationMessages('c', [
      {
        role: 'user',
        text: 'Why does it fail?',
        files: [{ name: 'run.png', size: 10 }],
        at: 1,
      },
      {
        role: 'assistant',
        reply: {
          parts: [{ name: 'steps', data: ['read'] }, { text: 'Time zones.' }],
          metadata: { model: 'Mini' },
        },
        at: 2,
      },
      {
        role: 'assistant',
        reply: { text: 'Half an answ' },
        error: { message: 'The connection dropped', code: '503' },
        at: 3,
      },
      { role: 'assistant', reply: { text: 'Shall I?', action }, at: 4 },
    ]);
    const [user, reply, failed, waiting] = messages;
    expect(
      "the user's file comes before their words, with its media type",
      user.parts[0].type === 'file' &&
        user.parts[0].mediaType === 'image/png' &&
        user.parts[1].type === 'text',
      user.parts
    );
    expect(
      "a reply's parts keep their order and its metadata",
      reply.parts.map(p => p.type).join() === 'data,text' &&
        reply.parts[0].name === 'steps' &&
        reply.metadata?.model === 'Mini',
      reply
    );
    expect(
      'a failed reply keeps what arrived and can be retried',
      failed.status === 'error' &&
        failed.error.retryable === true &&
        failed.parts[0].text === 'Half an answ'
    );
    const call = waiting.parts.at(-1);
    expect(
      "the last turn's action waits for a decision",
      waiting.status === 'awaiting-action' &&
        call.type === 'tool-call' &&
        call.toolName === 'run_tests' &&
        call.state === 'awaiting-approval' &&
        typeof call.approval?.id === 'string',
      waiting
    );
    expect(
      'every message has its own id',
      new Set(messages.map(m => m.id)).size === 4
    );
  },

  // The block opened on a stored conversation: its file and the steps the
  // app draws show, and the action still waiting runs on a yes.
  async 'opens-on-history'({ browser, url, expect }) {
    const page = await browser.newPage({ viewport: DESKTOP });
    await page.goto(`${url.replace(/\/$/, '')}/#history`);
    const log = page.getByRole('log');
    expect(
      'the stored question and its file are in the thread',
      (await log.getByText('Is this tree healthy?').isVisible()) &&
        (await log.getByText('apple-tree.png', { exact: true }).isVisible())
    );
    expect(
      'the data part is drawn by the app',
      await log.getByText('Looked at apple-tree.png').isVisible()
    );
    expect(
      'its tags are a group with a name',
      (await log.getByRole('group', { name: 'Steps' }).count()) > 0
    );
    expect(
      'no starter prompts show while the stored action waits for a decision',
      (await page.getByRole('group', { name: 'Try asking' }).count()) === 0
    );
    await page.getByRole('button', { name: 'Book it' }).click();
    await log
      .getByText("You'll get a text the evening before")
      .waitFor({ timeout: 15000 });
    expect('the stored action runs on a yes, and the reply goes on', true);
    await settled(page);
    await page
      .getByRole('button', { name: 'Plan the spring planting' })
      .click();
    await log
      .getByText('Reading the planting guide')
      .waitFor({ timeout: 5000 });
    expect("a data part's earlier state shows while it streams", true);
    await log.getByText('Checked the frost dates').waitFor({ timeout: 15000 });
    await log.getByText('sweet peas').waitFor({ timeout: 15000 });
    expect(
      'it ends at its data, with the words after it',
      await log.getByText('Reading the planting guide').isHidden()
    );
    await page.close();
  },

  // A file's media type comes from its extension, by own key, so a file
  // named after one of an object's built-ins is an unknown kind.
  async 'media-types'({ expect }) {
    const { mediaTypeOf } = await import('../src/script.ts');
    expect(
      'a known extension gives its media type',
      mediaTypeOf('ci-run.png') === 'image/png'
    );
    expect(
      "a name like an object's built-in is an unknown kind",
      ['constructor', '__proto__', 'toString'].every(
        name => mediaTypeOf(name) === 'application/octet-stream'
      )
    );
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
