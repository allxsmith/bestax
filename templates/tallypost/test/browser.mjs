/**
 * Tallypost against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test tallypost`), signed in as
 * the demo's first account: each page fits the window, a conversation is done
 * and undone, several change at once, the keys work and stay out of the way
 * of typing, a message says what it needs, a draft comes back and one that
 * failed goes out, a rule sorts new mail, a search opens as it was, and the
 * list and a conversation keep their places through Back. Nothing asked for
 * leaves the browser.
 *
 * The places are tried in Firefox too, which restores a page its own way, and
 * time away in Firefox and WebKit: set by keyboard, with what's wrong said and
 * kept, starting and ending in a page left open, and followed by the rules,
 * the menus and another tab.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, MutationObserver, window */

const PAGES = [
  '/app/inbox',
  '/app/inbox/saturday-to-sunday',
  '/app/inbox/saturday-to-sunday?view=full',
  '/app/labels/bookings',
  '/app/drafts',
  '/app/drafts/field-day',
  '/app/search?q=canoe',
  '/app/settings/labels',
  '/app/settings/rules',
  '/app/settings/replies',
  '/app/settings/team',
  '/app/account/security',
];

/** A signed-in page, with the mock API's worker in charge. */
async function signedIn(browser, app, width, isPhone = false, more = {}) {
  const isFirefox = browser.browserType().name() === 'firefox';
  const context = await browser.newContext({
    viewport: { width, height: isPhone ? 780 : 800 },
    // Firefox has no mobile mode.
    ...(isPhone && !isFirefox ? { isMobile: true, hasTouch: true } : {}),
    ...more,
  });
  const page = await context.newPage();
  await page.goto(`${app}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  // The mock API answers a little after its worker has the page.
  const answers = () =>
    page.evaluate(async () => {
      const { headers } = await fetch('/api/demo/accounts');
      return headers.get('content-type')?.includes('json');
    });
  for (let i = 0; i < 100 && !(await answers()); i++)
    await page.waitForTimeout(50);
  const problem = await page.evaluate(async () => {
    const listed = await fetch('/api/demo/accounts');
    const [first] = listed.ok ? (await listed.json()).accounts : [];
    if (!first) return 'the demo lists no account';
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: first.email }),
    });
    return signed.ok ? null : `signing in answered ${signed.status}`;
  });
  if (problem) throw new Error(problem);
  return page;
}

async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page
    .locator('main')
    .locator('h1, h2')
    .first()
    .waitFor({ state: 'attached' });
}

/** Whether `locator` shows up within a few seconds. */
const shows = locator =>
  locator
    .first()
    .waitFor({ timeout: 5000 })
    .then(
      () => true,
      () => false
    );
const goes = locator =>
  locator
    .first()
    .waitFor({ state: 'hidden', timeout: 5000 })
    .then(
      () => true,
      () => false
    );
/** Whether `read` comes to say yes within a few seconds. */
async function comes(read) {
  for (let i = 0; i < 50; i++) {
    if (await read()) return true;
    await new Promise(done => {
      setTimeout(done, 100);
    });
  }
  return false;
}
const isFocused = locator =>
  comes(() => locator.evaluate(node => node === document.activeElement));

const row = (page, id) => page.locator(`[data-mail="${id}"]`);
const heading = (page, name) => page.getByRole('heading', { name });
const toast = (page, text) => page.locator('.toast').getByText(text);

/**
 * Watches for the page to say `words`. The answer is whether `shows`, a test
 * run in the page with `given`, held at that moment.
 */
async function whenSaid(page, words, shows, given) {
  const watch = (words, shows, given) => {
    window.wasShown = undefined;
    new MutationObserver((_, watching) => {
      if (!document.body.textContent.includes(words)) return;
      watching.disconnect();
      window.wasShown = Boolean(shows(given));
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  };
  const args = `${JSON.stringify(words)}, ${shows}, ${JSON.stringify(given)}`;
  await page.evaluate(`(${watch})(${args})`);
  return async () => {
    await page.waitForFunction(() => window.wasShown !== undefined);
    return page.evaluate(() => window.wasShown);
  };
}

const SCENARIOS = {
  // What a page says it did is on the page by the time it says so.
  async 'words-wait-for-the-page'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    await open(page, app, '/app/inbox/saturday-to-sunday');
    await row(page, 'saturday-to-sunday').waitFor();
    let isShown = await whenSaid(
      page,
      'Marked done',
      () => !document.querySelector('[data-mail="saturday-to-sunday"]')
    );
    await page.getByRole('button', { name: 'Mark done', exact: true }).click();
    expect('a conversation is off the list once it says so', await isShown());
    isShown = await whenSaid(page, 'Undone', () =>
      document.querySelector('[data-mail="saturday-to-sunday"]')
    );
    await page.getByRole('button', { name: 'Undo' }).click();
    expect('and back on it once it says so', await isShown());
    await page.context().close();
  },

  async 'what-is-written-goes-where-it-should'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    const note = page.getByRole('textbox', { name: 'Team note' });
    await open(page, app, '/app/inbox/saturday-to-sunday?view=full');
    expect(
      'a fact is the definition of its term',
      await shows(page.locator('dd', { hasText: 'Sat, Mar 21' }))
    );
    await note.fill('Hold the canoes.');
    await page.getByRole('button', { name: /^Next/ }).click();
    await heading(page, '34 eighth graders, May 21').waitFor();
    expect(
      'a note begun stays with its own conversation',
      await comes(async () => (await note.inputValue()) === '')
    );
    await page.getByRole('button', { name: /^Previous/ }).click();
    expect(
      'and is there on the way back',
      await comes(async () => (await note.inputValue()) === 'Hold the canoes.')
    );

    const reply = page.locator('.reply-box');
    await reply.locator('textarea').fill('Sunday it is, and only once.');
    await reply.getByRole('button', { name: 'Send and mark waiting' }).click();
    await toast(page, /^Sent to/).waitFor();
    // Marking it waiting moves on to the next, so go back for it.
    await page.waitForTimeout(400);
    await open(page, app, '/app/inbox/saturday-to-sunday?view=full');
    const sent = page.locator('.message-line', {
      hasText: 'Sunday it is, and only once.',
    });
    expect(
      'a reply sent and marked waiting goes once',
      (await shows(sent)) && (await sent.count()) === 1
    );

    await open(page, app, '/app/drafts/summer-help');
    await page.getByRole('button', { name: 'Add Cc' }).click();
    await page.getByRole('button', { name: 'Start over' }).click();
    expect(
      'starting a draft over empties it',
      await comes(
        async () =>
          (await page.getByLabel('Message', { exact: true }).inputValue()) ===
          ''
      )
    );
    await page.waitForTimeout(400);
    expect(
      'and neither it nor adding a Cc sends the draft',
      (await page.locator('.toast').count()) === 0 &&
        /drafts\/summer-help/.test(page.url())
    );

    await open(page, app, '/app/settings/rules');
    await page.getByRole('button', { name: 'New rule' }).click();
    await page.getByRole('button', { name: 'Add a condition' }).click();
    await page.getByRole('button', { name: 'Remove condition 2' }).waitFor();
    expect(
      'adding a condition doesn’t save the rule',
      (await page.getByText('Say what to look for.').count()) === 0
    );
    await page.context().close();
  },
  async 'a-message-stays-open-from-page-to-page'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    const docked = page.locator('.docked');
    await open(page, app, '/app/inbox');
    await page.getByRole('button', { name: 'New message' }).click();
    await docked.getByLabel('Subject').fill('Paddles');
    await page.getByRole('link', { name: /^Drafts/ }).click();
    await page
      .getByRole('link', { name: 'Field day on May 21', exact: true })
      .click();
    await page.locator('main .composer').first().waitFor();
    expect(
      'another draft opens beside it',
      (await docked.getByLabel('Subject').inputValue()) === 'Paddles'
    );
    await page
      .locator('main .composer')
      .getByRole('button', { name: 'Close and keep the draft' })
      .click();
    expect('and closes without it', await shows(docked));
    await page.getByRole('link', { name: 'Paddles', exact: true }).click();
    expect(
      'its own draft moves to the page, in one place',
      await comes(async () => (await page.locator('.composer').count()) === 1)
    );
    await page.context().close();
  },
  async 'a-draft-that-did-not-save-is-saved-later'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    const body = page.locator('main .composer').getByLabel('Message');
    await open(page, app, '/app/drafts/summer-help');
    await body.waitFor();
    await page.evaluate(() => {
      const real = window.fetch;
      window.fetch = (...all) =>
        window.savesFail && String(all[0]?.url ?? all[0]).includes('/drafts/')
          ? Promise.reject(new TypeError('Failed to fetch'))
          : real(...all);
      window.savesFail = true;
    });
    await body.fill('Two evenings a week in June.');
    await page.waitForTimeout(1500);
    const drafts = page.getByRole('link', { name: /^Drafts/ });
    await drafts.click();
    await body.waitFor({ state: 'detached' });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.savesFail = false;
    });
    await page.locator('main a[href*="/drafts/summer-help"]').first().click();
    expect(
      'what was typed is still there',
      await comes(
        async () => (await body.inputValue()) === 'Two evenings a week in June.'
      )
    );
    await page.waitForTimeout(1500);
    await open(page, app, '/app/drafts/summer-help');
    expect(
      'and it is saved without another key',
      await comes(
        async () => (await body.inputValue()) === 'Two evenings a week in June.'
      )
    );
    await page.context().close();
  },
  async 'x-picks-the-row-with-the-focus'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390, true);
    await open(page, app, '/app/inbox');
    await page.locator('#mail-green-dry-bag').focus();
    await page.keyboard.press('x');
    expect(
      'on a phone, X picks it and not the first',
      await comes(
        async () =>
          (await row(page, 'green-dry-bag').locator('input').isChecked()) &&
          (await page.locator('[data-mail] input:checked').count()) === 1
      )
    );
    await page.context().close();
  },
  async 'notices-turn-dark'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    // How light a color's background is, from 0 to 255.
    const light = node => {
      const [r, g, b] = window.window
        .getComputedStyle(node)
        .backgroundColor.match(/[\d.]+/g)
        .map(Number);
      return (r + g + b) / 3;
    };
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const [name, path, part] of [
        ['a failed draft', '/app/drafts/field-day', '.composer .notification'],
        [
          'a restored draft',
          '/app/drafts/summer-help',
          '.composer .notification',
        ],
        ['the Not sent tag', '/app/drafts', 'main .tag.is-danger'],
      ]) {
        await open(page, app, path);
        const node = page.locator(part).first();
        await node.waitFor();
        expect(
          `${name} is ${scheme} on a ${scheme} page`,
          await comes(async () => {
            const lit = await node.evaluate(light);
            return scheme === 'dark' ? lit < 110 : lit > 190;
          })
        );
      }
    }
    await page.context().close();
  },
  async 'phone-menus-and-tabs-fit'({ browser, app, expect }) {
    for (const width of [320, 390]) {
      const page = await signedIn(browser, app, width, true);
      for (const path of PAGES) {
        await open(page, app, path);
        const triggers = page.locator('main .dropdown-trigger > button');
        for (let at = 0; at < (await triggers.count()); at++) {
          const trigger = triggers.nth(at);
          if (!(await trigger.isVisible()) || (await trigger.isDisabled()))
            continue;
          await trigger.click();
          const menu = page.locator('.dropdown.is-active > .dropdown-menu');
          await menu.waitFor();
          const { left, right } = await menu.evaluate(node => {
            const box = node.getBoundingClientRect();
            return { left: box.left, right: box.right };
          });
          expect(
            `${path} menu ${at + 1} opens in the window, ${width}`,
            left >= 0 && right <= width,
            [left, right]
          );
          await page.keyboard.press('Escape');
        }
      }
      for (const part of ['labels', 'rules', 'replies', 'team']) {
        await open(page, app, `/app/settings/${part}`);
        const box = await page
          .locator('.settings .tabs [aria-current="page"]')
          .boundingBox();
        expect(
          `the ${part} tab is in sight, ${width}`,
          box.x >= 0 && box.x + box.width <= width,
          box
        );
      }
      await open(page, app, '/app/inbox/saturday-to-sunday');
      await page.getByRole('button', { name: /Assigned to/ }).click();
      const lines = await page
        .locator('.dropdown.is-active .dropdown-item')
        .evaluateAll(items =>
          items.map(node => Math.round(node.getBoundingClientRect().height))
        );
      expect(
        `every teammate but the one away has one line in the menu, ${width}`,
        lines.length > 1 && lines.filter(height => height >= 45).length <= 1,
        lines
      );
      await open(page, app, '/app/inbox');
      await page.getByRole('button', { name: 'New message' }).click();
      await page.getByLabel('Subject').fill('Field day');
      await page.getByText(/^Draft saved/).waitFor();
      await page.getByRole('button', { name: 'Saved replies' }).click();
      const saved = await page
        .locator('.dropdown.is-active > .dropdown-menu')
        .boundingBox();
      expect(
        `the saved replies open in the window once a draft is kept, ${width}`,
        saved.x >= 0 && saved.x + saved.width <= width,
        saved
      );
      await open(page, app, '/app/drafts/field-day');
      const press = await page
        .locator('.taginput .delete-target')
        .first()
        .boundingBox();
      expect(
        `a recipient's remove button takes a thumb, ${width}`,
        press.width >= 36 && press.height >= 36,
        press
      );
      await open(page, app, '/app/inbox/saturday-to-sunday');
      const reply = page.locator('.reply-box');
      await reply.locator('textarea').fill('Sunday works.');
      await reply.getByRole('button', { name: 'Send', exact: true }).click();
      const word = page.locator('.toast');
      await word.waitFor();
      await comes(() => word.evaluate(node => !node.getAnimations().length));
      const [over, under] = [
        await word.boundingBox(),
        await reply.boundingBox(),
      ];
      expect(
        `the word that it was sent is clear of the reply box, ${width}`,
        over.y >= 0 && over.y + over.height <= under.y,
        [over, under]
      );
      await page.context().close();
    }
  },
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of [320, 390, 768, 1024, 1360]) {
      const page = await signedIn(browser, app, width);
      for (const path of PAGES) {
        await open(page, app, path);
        const over = await page.evaluate(() => {
          const root = document.documentElement;
          return root.scrollWidth - root.clientWidth;
        });
        expect(
          `${path} is no wider than the window, ${width}`,
          over <= 0,
          over
        );
        // Text an ellipsis shortens is out of a box on purpose. A button isn't.
        const cut = await page.evaluate(() =>
          [...document.querySelectorAll('main button, main input')]
            .filter(node => node.checkVisibility({ visibilityProperty: true }))
            // What scrolls out of a pane is still in reach.
            .filter(node => !node.closest('.tabs, .is-sr-only'))
            .map(node => ({ node, box: node.getBoundingClientRect() }))
            .filter(
              ({ box }) =>
                box.width > 1 &&
                (box.right > window.innerWidth + 1 || box.left < -1)
            )
            .map(
              ({ node }) =>
                node.getAttribute('aria-label') || node.textContent || node.id
            )
        );
        expect(`${path} cuts no control, ${width}`, !cut.length, cut);
      }
      await page.context().close();
    }
  },

  async 'one-conversation'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    const left = [];
    page.on('request', request => {
      const { protocol, origin } = new URL(request.url());
      if (/^http/.test(protocol) && origin !== app) left.push(request.url());
    });
    await open(page, app, '/app/inbox');
    expect(
      'the newest shows before anything is opened',
      await shows(heading(page, 'Can we move Saturday to Sunday?'))
    );
    const first = row(page, 'saturday-to-sunday');
    expect('and stays unread', await shows(first.getByText(', unread')));
    await first.getByRole('link').click();
    expect('opening it reads it', await goes(first.getByText(', unread')));
    expect(
      'and names the tab after it',
      await comes(async () => /^Can we move/.test(await page.title())),
      await page.title()
    );
    const done = page.getByRole('button', { name: 'Mark done', exact: true });
    await done.click();
    expect('Mark done takes it off the list', await goes(first));
    expect(
      'and opens the next',
      await shows(heading(page, '34 eighth graders, May 21'))
    );
    // Safari gives a clicked button no focus, so there it has none to keep.
    if (browser.browserType().name() !== 'webkit')
      expect('and focus stays on the button', await isFocused(done));
    await page.getByRole('button', { name: 'Undo' }).click();
    expect('Undo brings it back', await shows(first));

    await first.getByRole('link').click();
    const box = page.getByRole('textbox', { name: 'Reply to Rosalind Teague' });
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    expect(
      'an empty reply asks for words',
      (await shows(page.getByText('Write a few words first.'))) &&
        (await isFocused(box))
    );
    await box.fill('Sunday works.');
    expect('a reply is saved', await shows(page.getByText(/^Draft saved at/)));
    await page.reload();
    expect(
      'and is there after a reload',
      await comes(async () => (await box.inputValue()) === 'Sunday works.')
    );
    await page.getByRole('button', { name: 'Send and mark waiting' }).click();
    expect('sent, it says so', await shows(toast(page, /^Sent to Rosalind/)));
    await page
      .getByRole('radio', { name: 'Waiting' })
      .or(page.getByRole('button', { name: 'Waiting', exact: true }))
      .first()
      .click();
    await first.getByRole('link').click();
    expect(
      'and the reply is in the conversation, under Waiting',
      await shows(page.getByRole('article').getByText('Sunday works.'))
    );

    await page.getByRole('tab', { name: 'Team note' }).click();
    const note = page.getByRole('textbox', { name: 'Team note' });
    await note.fill('Moved on the board.');
    await page.getByRole('button', { name: 'Add note' }).click();
    expect(
      'a note joins the ones among the messages',
      await shows(
        page
          .getByRole('group', { name: /^Team note from/ })
          .getByText('Moved on the board.')
      )
    );
    expect('no request leaves the page’s own address', !left.length, left);
    await page.context().close();
  },

  async 'several-at-once'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    await open(page, app, '/app/inbox');
    await page.getByRole('button', { name: 'Pick several' }).click();
    for (const id of ['eighth-graders', 'green-dry-bag'])
      await row(page, id).click();
    expect(
      'a press anywhere on a row picks it',
      await shows(page.getByRole('status').getByText('2 selected'))
    );
    const ticked = await page
      .locator('[data-mail]')
      .evaluateAll(rows =>
        rows
          .filter(node => node.querySelector('input').checked)
          .map(node => node.dataset.mail)
      );
    expect(
      'and only their boxes are ticked',
      ticked.sort().join() === 'eighth-graders,green-dry-bag',
      ticked
    );
    await page.getByRole('button', { name: 'Assign', exact: true }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Marisol Pike/ })
      .click();
    expect(
      'both are given to who was asked for',
      await comes(
        async () =>
          (await row(page, 'eighth-graders')
            .getByTitle('Marisol Pike')
            .count()) +
            (await row(page, 'green-dry-bag')
              .getByTitle('Marisol Pike')
              .count()) ===
          2
      )
    );
    await page
      .getByRole('button', { name: 'Done', exact: true })
      .last()
      .click();
    expect(
      'and leave the list together',
      await goes(row(page, 'green-dry-bag'))
    );
    expect(
      'which ends the picking',
      await goes(page.getByText(/^\d+ selected$/))
    );
    expect(
      'with focus on the list',
      await comes(() =>
        page.evaluate(() =>
          document.activeElement.matches('.mail-link, .list-head button')
        )
      )
    );
    await page.getByRole('button', { name: 'Undo' }).click();
    expect(
      'and one Undo brings both back',
      (await shows(row(page, 'green-dry-bag'))) &&
        (await shows(row(page, 'eighth-graders')))
    );
    await page.context().close();
  },

  async keys({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    await open(page, app, '/app/inbox/saturday-to-sunday');
    await heading(page, 'Can we move Saturday to Sunday?').waitFor();
    await page.keyboard.press('j');
    expect(
      'J opens the next',
      await shows(heading(page, '34 eighth graders, May 21'))
    );
    await page.keyboard.press('k');
    expect(
      'K the one before',
      await shows(heading(page, 'Can we move Saturday to Sunday?'))
    );
    await page.keyboard.press('e');
    expect('E marks it done', await goes(row(page, 'saturday-to-sunday')));
    await page.keyboard.press('z');
    expect('Z undoes it', await shows(row(page, 'saturday-to-sunday')));
    await page.keyboard.press('r');
    const box = page.locator('.reply-box textarea').first();
    expect('R goes to the reply', await isFocused(box));
    await page.keyboard.type('zej?');
    expect(
      'where the same keys are letters',
      (await box.inputValue()) === 'zej?' &&
        (await page.getByRole('dialog').count()) === 0,
      await box.inputValue()
    );
    await box.fill('');
    await box.blur();
    await page.keyboard.press('x');
    await page.keyboard.press('Shift+J');
    expect(
      'X and Shift with J pick two',
      await shows(page.getByText('2 selected', { exact: true }))
    );
    await page.keyboard.press('Escape');
    expect(
      'and Escape lets them go',
      await goes(page.getByText('2 selected', { exact: true }))
    );
    await page.keyboard.press('?');
    const list = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect('? lists them', await shows(list));
    // The switch is drawn over its input, which its words press.
    await list.getByText('Single-key shortcuts').click();
    await page.keyboard.press('Escape');
    await list.waitFor({ state: 'hidden' });
    const was = page.url();
    await page.keyboard.press('j');
    await page.waitForTimeout(300);
    expect('turned off, J does nothing', page.url() === was);
    await page.keyboard.press('Control+k');
    await page.keyboard.type('unassigned');
    await page.keyboard.press('Enter');
    await page.waitForURL(/unassigned/);
    expect(
      'and the commands still open, and go to a box',
      await shows(page.getByRole('heading', { level: 1, name: 'Unassigned' }))
    );
    await page.context().close();
  },

  async writing({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    await open(page, app, '/app/inbox');
    const start = page.getByRole('button', { name: 'New message' });
    await start.click();
    const box = page.getByRole('dialog', { name: 'New message' });
    const to = box.getByRole('combobox', { name: 'To' });
    expect('a new message starts at To', await isFocused(to));
    const send = box.getByRole('button', { name: /^(Send|Try again)$/ });
    const widths = await box
      .locator('.taginput, input.input[type="text"], textarea')
      .evaluateAll(all => [
        ...new Set(
          all
            .filter(
              node => !node.closest('.taginput') || node.matches('.taginput')
            )
            .map(node => Math.round(node.getBoundingClientRect().width))
        ),
      ]);
    expect('its fields are all as wide', widths.length === 1, widths);
    await to.fill('field-day@brookhollow');
    await box.getByLabel('Subject').fill('Field day');
    await send.click();
    expect(
      'half an address is named',
      await shows(
        box.getByText('“field-day@brookhollow” isn’t a whole address.')
      )
    );
    await box.getByRole('button', { name: /field-day@brookhollow/ }).click();
    await to.fill('hattie.vance@example.com');
    await box.getByLabel('Message', { exact: true }).fill('We found it.');
    await box.getByText(/^Draft saved at/).waitFor();
    await box.getByRole('button', { name: 'Close and keep the draft' }).click();
    expect('closed, focus goes back to its button', await isFocused(start));

    await page.getByRole('link', { name: /^Drafts/ }).click();
    await page.getByRole('link', { name: 'Field day', exact: true }).click();
    expect(
      'a draft opened again says it was kept',
      await shows(page.getByText(/^Picked up where you left off at/))
    );
    const text = page.getByLabel('Message', { exact: true });
    expect('with its words', (await text.inputValue()) === 'We found it.');
    await page.getByRole('button', { name: 'Start over' }).click();
    expect(
      'and Start over empties it',
      await comes(async () => (await text.inputValue()) === '')
    );

    await page
      .getByRole('link', { name: 'Field day on May 21', exact: true })
      .click();
    expect(
      'one that failed says why',
      await shows(page.getByText('Not sent.', { exact: false }))
    );
    await page.context().setOffline(true);
    await page.getByRole('button', { name: 'Try again' }).click();
    expect(
      'still offline, it stays and says so',
      await shows(page.getByRole('alert').getByText(/You’re offline/))
    );
    await page.context().setOffline(false);
    await page.getByRole('button', { name: 'Try again' }).click();
    expect('and online it goes', await shows(toast(page, /^Sent\./)));
    expect(
      'out of the drafts',
      await goes(
        page.getByRole('link', { name: 'Field day on May 21', exact: true })
      )
    );
    await page.context().close();
  },

  // Safari gives a button no focus when it's clicked, so where the focus goes
  // once the button has gone is tried in each engine.
  async 'a-click-hands-the-focus-on'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        for (const width of [1360, 390]) {
          const at = `${width} in ${type}`;
          const page = await signedIn(browser, app, width);
          await open(page, app, '/app/inbox');
          const start = page.getByRole('button', { name: 'New message' });
          await start.click();
          await page.getByLabel('Subject').fill('Field day');
          await page.getByText(/^Draft saved/).waitFor();
          await page
            .getByRole('button', { name: 'Close and keep the draft' })
            .click();
          expect(`closed, back to its button, ${at}`, await isFocused(start));
          // A press on the page itself leaves its main with the focus.
          await page.locator('main').evaluate(main => main.focus());
          await page.keyboard.press('c');
          await page.getByLabel('Subject').fill('Lost mitten');
          await page.getByText(/^Draft saved/).waitFor();
          await page
            .getByRole('button', { name: 'Close and keep the draft' })
            .click();
          expect(`opened with C, the same, ${at}`, await isFocused(start));
          await page.context().close();
        }
        const page = await signedIn(browser, app, 1360);
        await open(page, app, '/app/inbox');
        await page.getByRole('button', { name: 'Pick several' }).click();
        await row(page, 'green-dry-bag').click();
        await page
          .getByRole('button', { name: 'Done', exact: true })
          .last()
          .click();
        expect(
          `the picking over, on the list in ${type}`,
          await comes(() =>
            page.evaluate(() =>
              document.activeElement.matches('.mail-link, .list-head button')
            )
          )
        );
      } finally {
        await browser.close();
      }
    }
  },

  async 'rules-and-labels'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    await open(page, app, '/app/inbox');
    const count = () => page.locator('[data-mail]').count();
    const before = await count();
    await page.getByRole('button', { name: 'Look for new mail' }).click();
    expect(
      'new mail comes in',
      await comes(async () => (await count()) === before + 1)
    );
    expect(
      'with a label a rule gave it',
      await comes(
        async () =>
          (await page.locator('[data-mail]').first().locator('.tag').count()) >
          0
      )
    );

    await open(page, app, '/app/settings/labels');
    await page.getByRole('button', { name: 'New label' }).click();
    const card = page.getByRole('dialog', { name: 'New label' });
    await card.getByRole('button', { name: 'Save label' }).click();
    expect(
      'a label needs a name',
      (await shows(card.getByText('Give it a name.'))) &&
        (await isFocused(card.getByLabel('Name')))
    );
    await card.getByLabel('Name').fill('Weather');
    await card.getByRole('button', { name: 'Save label' }).click();
    expect(
      'with one, it joins the sidebar',
      await shows(page.getByRole('link', { name: 'Weather' }))
    );

    await open(page, app, '/app/settings/rules');
    await page.getByRole('button', { name: 'New rule' }).click();
    const form = page.getByRole('form', { name: 'New rule' });
    await form.getByLabel('Name').fill('Wind');
    const named = page.getByRole('form', { name: 'Wind' });
    await named.getByRole('button', { name: 'Save rule' }).click();
    expect(
      'a rule says what it lacks',
      await shows(named.getByText('Say what to look for.'))
    );
    await named.getByLabel('Condition 1, words').fill('canoe');
    expect(
      'and how many it fits, as it’s written',
      await shows(named.getByText(/It fits [1-9]\d* conversation/))
    );
    await named.getByLabel('Add a label').selectOption({ label: 'Weather' });
    await named.getByRole('button', { name: 'Save rule' }).click();
    expect(
      'saved, it joins the others',
      await shows(page.getByRole('button', { name: 'Edit Wind' }))
    );
    await page.getByRole('button', { name: 'Move Wind' }).click();
    await page.getByRole('menuitem', { name: 'To the top' }).click();
    expect(
      'and moves from its menu',
      await comes(
        async () =>
          (await page
            .getByRole('button', { name: /^Edit / })
            .first()
            .getAttribute('aria-label')) === 'Edit Wind'
      )
    );
    await page.context().close();
  },

  async search({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1360);
    await open(page, app, '/app/search');
    const words = page.getByRole('searchbox', { name: 'Search the mail' });
    await words.pressSequentially('canoe');
    await page.waitForURL(/q=canoe/);
    const rows = page.locator('[data-mail]');
    await rows.first().waitFor();
    const all = await rows.count();
    expect(
      'a search marks what it found',
      (await page.locator('[data-mail] mark').count()) > 0
    );
    await page.getByRole('button', { name: /^Label/ }).click();
    await page.getByRole('menuitem', { name: 'Gear' }).click();
    await page.waitForURL(/label=gear/);
    expect(
      'a filter narrows it',
      await comes(async () => (await rows.count()) < all)
    );
    const found = await rows.count();
    await page.getByRole('button', { name: 'Save this search' }).click();
    expect(
      'saved, it’s in the sidebar',
      await shows(page.getByRole('link', { name: '“canoe”, Gear' }))
    );
    await rows.first().getByRole('link').click();
    await page.waitForURL(/\/app\/search\/.+/);
    await page.goBack();
    expect(
      'and Back from a conversation finds it as it was',
      (await comes(async () => (await rows.count()) === found)) &&
        (await words.inputValue()) === 'canoe'
    );
    await words.fill('zeppelin');
    expect(
      'nothing found says so',
      await shows(heading(page, 'Nothing fits all of that'))
    );
    await page.context().close();
  },

  async 'back-keeps-the-place'({ playwright, browser: chromium, app, expect }) {
    for (const type of ['chromium', 'firefox']) {
      const browser =
        type === 'chromium' ? chromium : await playwright[type].launch();
      const page = await signedIn(browser, app, 390, true);
      const list = page.getByRole('region', { name: 'Inbox, open' });
      await open(page, app, '/app/inbox');
      const top = locator =>
        locator.evaluate(node => Math.round(node.scrollTop));
      const last = page.locator('[data-mail]').last();
      await last.scrollIntoViewIfNeeded();
      const was = await top(list);
      const id = await last.getAttribute('data-mail');
      await last.getByRole('link').click();
      const back = page.getByRole('button', { name: 'Back to Inbox' });
      await back.click();
      expect(
        `the list is where it was left, ${type}`,
        was > 0 &&
          (await comes(async () => Math.abs((await top(list)) - was) <= 2)),
        { was, now: await top(list) }
      );
      expect(
        `with focus on what was read, ${type}`,
        await isFocused(page.locator(`#mail-${id}`))
      );

      await page.locator('#mail-saturday-to-sunday').click();
      const messages = page.getByRole('region', { name: /^Messages:/ });
      await messages.waitFor();
      await messages.evaluate(node => {
        node.scrollTop = 200;
      });
      await page.waitForTimeout(200);
      const read = await top(messages);
      await page.goBack();
      await page.locator('#mail-saturday-to-sunday').waitFor();
      await page.goForward();
      expect(
        `and so is a conversation, ${type}`,
        read > 0 &&
          (await comes(
            async () => Math.abs((await top(messages)) - read) <= 2
          )),
        { read, now: await top(messages) }
      );
      await page.context().close();
      if (browser !== chromium) await browser.close();
    }
  },

  async phone({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390, true);
    await open(page, app, '/app/inbox/saturday-to-sunday');
    await page.getByRole('tab', { name: /^Team notes/ }).click();
    expect(
      'the notes are a tab',
      await shows(page.getByText('Wind is 18 mph on Saturday'))
    );
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    expect(
      'done, a phone goes back to the list',
      await shows(page.getByRole('heading', { level: 1, name: 'Inbox' }))
    );
    await page.getByRole('button', { name: 'New message' }).click();
    expect(
      'a new message takes the page',
      await shows(page.getByRole('heading', { level: 1, name: 'New message' }))
    );
    await page.goBack();
    expect(
      'and Back closes it',
      await shows(page.getByRole('heading', { level: 1, name: 'Inbox' }))
    );
    await page.context().close();
  },

  async 'time-away-is-the-same-everywhere'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        await timeAway(browser, app, (step, ...rest) =>
          expect(`${step}, ${type}`, ...rest)
        );
        await skippedHour(browser, app, (step, ...rest) =>
          expect(`${step}, ${type}`, ...rest)
        );
      } finally {
        await browser.close();
      }
    }
  },

  async 'a-tab-does-nothing-for-another'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        await twoTabs(browser, app, (step, ...rest) =>
          expect(`${step}, ${type}`, ...rest)
        );
      } finally {
        await browser.close();
      }
    }
  },
};

/** Has the demo's day start that many minutes sooner, so more of it is gone. */
const startEarlier = (page, minutes) =>
  page.evaluate(
    ms =>
      new Promise((done, fail) => {
        const opening = window.indexedDB.open('tallypost-data');
        opening.onerror = () => fail(opening.error);
        opening.onsuccess = () => {
          const tx = opening.result.transaction('kv', 'readwrite');
          const store = tx.objectStore('kv');
          store.get('mail').onsuccess = ({ target }) =>
            store.put(
              { ...target.result, started: target.result.started - ms },
              'mail'
            );
          tx.oncomplete = () => done(opening.result.close());
          tx.onabort = () => fail(tx.error);
        };
      }),
    minutes * 60_000
  );

/** Moves the page's own clock on, as leaving it open would. */
const pass = (page, minutes) =>
  page.evaluate(more => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + more * 60_000;
  }, minutes);

/** Two tabs of one browser: what one does, the other shows and no more. */
async function twoTabs(browser, app, expect) {
  const page = await signedIn(browser, app, 1280);
  const tab = await page.context().newPage();
  const box = one => one.getByRole('textbox', { name: /^Reply to/ });
  const isAt = (one, id) => one.url().endsWith(`/${id}`);
  const isUnread = id =>
    tab.evaluate(async one => {
      const mail = await (await fetch('/api/mail')).json();
      return mail.conversations.find(m => m.id === one).unread;
    }, id);
  /** From a search, where marking one done or deleting it opens no other. */
  const fromSearch = async (id, press) => {
    await open(page, app, `/app/search/${id}`);
    await press();
  };

  await open(tab, app, '/app/inbox');
  await box(tab).fill('On our way');
  await page.waitForTimeout(800);
  await open(page, app, '/app/search');
  await page.evaluate(() =>
    fetch('/api/mail/change', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ids: ['saturday-to-sunday'],
        change: { status: 'done' },
      }),
    }).then(() => new BroadcastChannel('tallypost-mail').postMessage('changed'))
  );
  await goes(row(tab, 'saturday-to-sunday'));
  await tab.waitForTimeout(300);
  expect(
    'a reply being written with nothing picked stays put',
    (await box(tab).inputValue()) === 'On our way' &&
      (await isFocused(box(tab))),
    await box(tab).inputValue()
  );
  await tab.reload();
  await open(tab, app, '/app/inbox/rained-out');
  await box(tab).focus();
  await fromSearch('rained-out', () => page.keyboard.press('e'));
  await shows(toast(page, 'Marked done'));
  await goes(row(tab, 'rained-out'));
  await tab.waitForTimeout(500);
  expect(
    'one marked done in another tab stays open here',
    isAt(tab, 'rained-out') &&
      (await isFocused(box(tab))) &&
      !(await tab.locator('.toast').count()),
    tab.url()
  );
  const list = tab.locator('[data-mail]');
  const ids = await list.evaluateAll(all => all.map(one => one.dataset.mail));
  await open(tab, app, '/app/inbox/dog-aboard');
  // The one after it is unread, and nobody has looked at it.
  const next = ids[ids.indexOf('dog-aboard') + 1];
  await page.evaluate(
    id =>
      fetch('/api/mail/change', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: [id], change: { unread: true } }),
      }).then(() => undefined),
    next
  );
  await fromSearch('dog-aboard', () => page.keyboard.press('e'));
  await goes(row(tab, 'dog-aboard'));
  await tab.waitForTimeout(500);
  expect('and the next one stays unread', await isUnread(next), {
    next,
    url: tab.url(),
  });
  await open(tab, app, `/app/inbox/${next}`);
  await fromSearch(next, async () => {
    await page.getByRole('button', { name: /^More/ }).last().click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
  });
  expect(
    'one deleted there says so here',
    (await shows(tab.getByText('That conversation is gone'))) &&
      isAt(tab, next),
    tab.url()
  );
  await open(tab, app, '/app/inbox/sunglasses');
  await row(tab, 'sunglasses').waitFor();
  await tab.locator('.mail-link').first().focus();
  await tab.keyboard.press('e');
  expect(
    'its own change still moves on to the next',
    await comes(async () => !isAt(tab, 'sunglasses')),
    tab.url()
  );

  // Reading it loads the mail, and that load is still going as it's done.
  await open(tab, app, '/app/inbox/sunrise-photos');
  await tab.evaluate(() => {
    const real = window.fetch.bind(window);
    const wait = ms =>
      new Promise(done => {
        setTimeout(done, ms);
      });
    window.fetch = async (url, options) => {
      const isDone = String(options?.body).includes('"done"');
      if (isDone) await wait(800);
      const answer = await real(url, options);
      if (String(url).endsWith('/api/mail')) await wait(400);
      return answer;
    };
  });
  const unreadOne = 'eighth-graders';
  await row(tab, unreadOne).getByRole('link').first().click();
  await comes(async () => isAt(tab, unreadOne));
  await tab.waitForTimeout(200);
  await tab.keyboard.press('e');
  await goes(row(tab, unreadOne));
  expect(
    'and so does one made while the mail is loading',
    await comes(async () => !isAt(tab, unreadOne)),
    tab.url()
  );

  // ---- a reply that fails in one
  await open(page, app, '/app/inbox/kid-size-paddles?view=full');
  await open(tab, app, '/app/drafts');
  await box(page).fill('See you there');
  await shows(tab.getByText('See you there'));
  const third = await page.context().newPage();
  await open(third, app, '/app/inbox/kid-size-paddles?view=full');
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'onLine', { get: () => false })
  );
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await shows(page.getByRole('alert').getByText(/You’re offline/));
  expect(
    'a reply that fails says so in the other tab',
    await shows(
      tab
        .getByRole('listitem')
        .filter({ hasText: 'See you there' })
        .getByText('Not sent')
    )
  );
  expect(
    'and is announced only where it was sent',
    (await shows(third.getByText(/You’re offline/))) &&
      !(await third.getByRole('alert').count())
  );
  await page.context().close();
}

/** The hour the clocks skip in spring, for a visitor who has one that month. */
async function skippedHour(browser, app, expect) {
  const page = await signedIn(browser, app, 1280, false, {
    timezoneId: 'Europe/Berlin',
  });
  const form = page.getByRole('form', { name: 'Your time away' });
  const to = form.getByRole('combobox', { name: 'Away until' });
  await open(page, app, '/app/settings/team');
  await page.locator('#set-time-away').click();
  const type = async text => {
    await to.focus();
    await to.press('ControlOrMeta+a');
    await page.keyboard.type(text);
    await form.getByRole('button', { name: 'Save' }).focus();
  };
  await type('03/29/2026, 2:30 AM');
  expect(
    'an hour the clocks skip is refused, with why',
    await shows(form.locator('.help').getByText(/clocks go forward/)),
    [await to.inputValue(), await form.locator('.help').innerText()]
  );
  await type('03/29/2026, 3:30 AM');
  expect(
    'and the one after it is taken',
    (await goes(form.locator('.help').getByText(/clocks go forward/))) &&
      (await to.inputValue()) === '03/29/2026, 3:30 AM',
    await to.inputValue()
  );
  await page.context().close();
}

/** Time away, in one browser. */
async function timeAway(browser, app, expect) {
  const page = await signedIn(browser, app, 1280);
  const team = '/app/settings/team';
  const set = page.locator('#set-time-away');
  const form = page.getByRole('form', { name: 'Your time away' });
  const [from, to] = ['Away from', 'Away until'].map(name =>
    form.getByRole('combobox', { name })
  );
  const save = form.getByRole('button', { name: 'Save' });
  const person = name => page.locator('main li').filter({ hasText: name });
  const says = text => shows(form.locator('.help').getByText(text));
  const holds = (input, text) =>
    comes(async () => (await input.inputValue()) === text);
  /** Types over what's there. */
  const type = async (input, text) => {
    await input.focus();
    await input.press('ControlOrMeta+a');
    if (text) await page.keyboard.type(text);
    else await page.keyboard.press('Delete');
  };

  await open(page, app, team);
  expect(
    'the demo starts with somebody away',
    await shows(person('Dev Rowanhall').getByText(/^Away until Tue, 9:00\sAM$/))
  );
  await set.focus();
  await page.keyboard.press('Enter');
  expect('the form takes the focus', await isFocused(from));

  // ---- the calendar's day
  await form.getByRole('button', { name: /^Choose/ }).click();
  const grid = form.locator('.dateinput-cell');
  await grid.first().waitFor();
  const next = form.getByRole('button', { name: 'Next month' });
  let days = 0;
  let months = 0;
  for (; months < 12; months++) {
    days += await form.locator('[aria-current="date"]').count();
    if (await next.isDisabled()) break;
    await next.click();
  }
  expect(
    'no page of the calendar has the real day',
    days === 0 && months > 3 && months < 12,
    { days, months }
  );
  await page.keyboard.press('Escape');
  await goes(grid);
  await type(from, '03/18/2026, 9:00 AM');
  await type(to, '03/20/2026, 9:00 AM');
  await page.keyboard.press('Tab');
  await form.getByRole('button', { name: /^Choose/ }).click();
  const weightOf = day =>
    grid
      .getByText(day, { exact: true })
      .first()
      .evaluate(node => window.getComputedStyle(node).fontWeight);
  await grid.first().waitFor();
  const [ours, other] = [await weightOf('16'), await weightOf('24')];
  expect('and it marks the demo’s', Number(ours) > Number(other), {
    ours,
    other,
  });
  await page.keyboard.press('Escape');
  await goes(grid);

  // ---- what's wrong, with what was typed still there
  await type(from, '03/21/2026, 9:00 AM');
  await save.focus();
  expect(
    'a start typed past the end keeps the end',
    (await says('It has to end after it starts.')) &&
      (await holds(from, '03/21/2026, 9:00 AM')) &&
      (await holds(to, '03/20/2026, 9:00 AM')),
    [await from.inputValue(), await to.inputValue()]
  );
  await type(from, '03/18/2026, 9:00 AM');
  await type(to, '03/17/2026, 9:00 AM');
  await save.focus();
  expect(
    'an end before the start is said and kept',
    (await says('It has to end after it starts.')) &&
      (await holds(to, '03/17/2026, 9:00 AM')) &&
      (await to.getAttribute('aria-invalid')) === 'true',
    await to.inputValue()
  );
  await page.keyboard.press('Enter');
  expect(
    'it isn’t saved, and the focus goes to it',
    (await isFocused(to)) && (await form.isVisible())
  );
  await type(from, '03/13/2026, 9:00 AM');
  await save.focus();
  expect(
    'so is a start that has passed',
    (await says(/^That start has passed/)) &&
      (await holds(from, '03/13/2026, 9:00 AM')),
    await from.inputValue()
  );
  // The words have the time in them, which goes on.
  await page.waitForTimeout(1500);
  await form.evaluate(node => {
    window.said = [];
    new window.MutationObserver(() => {
      const text = node.querySelector('[role="status"]')?.textContent;
      if (text) window.said.push(text);
    }).observe(node, { subtree: true, childList: true, characterData: true });
  });
  const help = await form.locator('.help').innerText();
  await pass(page, 1);
  await comes(async () => (await form.locator('.help').innerText()) !== help);
  await page.waitForTimeout(500);
  const said = await page.evaluate(() => window.said);
  expect('which isn’t said again each minute', said.length === 0, said);
  await type(from, '03/18/2026, 9:00 AM');
  await type(to, '03/20/2026, 9:10 AM');
  await save.focus();
  await form.getByRole('button', { name: /^Choose/ }).click();
  const wheels = form.getByRole('spinbutton', { name: /minute/i });
  await form.locator('button[aria-expanded="false"]').last().click();
  await shows(wheels);
  const minutes = await wheels.evaluateAll(all =>
    all.map(one => one.getAttribute('aria-valuetext'))
  );
  expect(
    'the wheels have the minute that was typed',
    minutes.some(text => /\b10\b/.test(text)),
    minutes
  );
  await page.keyboard.press('Escape');
  await goes(wheels);
  await page.keyboard.press('Escape');
  await goes(grid);
  await type(from, '');
  await save.focus();
  expect(
    'and an empty one',
    (await says('Say when it starts.')) && (await holds(from, ''))
  );
  await type(from, 'noon');
  await save.focus();
  expect('and one it can’t read', await says(/^“noon” isn’t a date and time/));
  await save.click();
  expect('which it stops on', await isFocused(from));
  await save.click();
  await page.waitForTimeout(300);
  expect(
    'however often it’s sent',
    (await says(/^“noon” isn’t a date and time/)) && (await form.isVisible())
  );

  // ---- now, saved by keyboard
  await type(from, '03/16/2026, 9:51 AM');
  await page.keyboard.press('Tab');
  await type(to, '3/25/2026 9 am');
  await save.focus();
  await page.keyboard.press('Enter');
  expect(
    'a start of now is fine, and the focus goes to Change',
    (await shows(
      page.getByText(/^You’re away until Wed, Mar 25, 9:00\sAM$/)
    )) && (await isFocused(set))
  );
  expect(
    'saving is said once',
    (await shows(toast(page, /^Your time away is set/))) &&
      (await page.locator('.toast').count()) === 1
  );
  expect(
    'past a week, the list has the date',
    await shows(
      person('Casey Miller').getByText(/^Away until Mar 25, 9:00\sAM$/)
    )
  );

  // ---- another tab, and both ways
  const tab = await page.context().newPage();
  await open(tab, app, team);
  const back = page.getByRole('button', { name: 'I’m back' });
  await back.focus();
  await page.keyboard.press('Enter');
  expect(
    'being back early is one button, and the focus stays in the box',
    (await shows(page.getByText('Going to be away?'))) &&
      (await isFocused(set)) &&
      (await shows(toast(page, /^Welcome back/))) &&
      (await page.locator('.toast').count()) === 1
  );
  expect(
    'another tab follows',
    await shows(tab.getByText('Going to be away?'))
  );

  // ---- the rules and the menus
  await open(page, app, '/app/settings/rules');
  expect(
    'the rule that gives them mail says so',
    await shows(page.locator('main').getByText(/^Away until Tue, 9:00\sAM$/))
  );
  const toggle = page.getByRole('checkbox', { name: 'Schools' });
  await toggle.press('Space');
  expect(
    'but not one that’s off',
    await goes(page.getByText('Its mail is left for the team'))
  );
  await toggle.press('Space');
  await shows(page.getByText('Its mail is left for the team'));
  await open(page, app, '/app/inbox');
  await page.getByRole('button', { name: 'Look for new mail' }).click();
  await shows(row(page, 'sixth-graders'));
  await open(page, app, '/app/inbox/sixth-graders?view=full');
  expect(
    'its mail is left for the team, with the reason',
    (await shows(
      page.getByText(/^Left for the team: Dev Rowanhall is away/)
    )) &&
      (await shows(page.getByRole('button', { name: /^Assign/ }))) &&
      !(await page.getByRole('button', { name: /Assigned to/ }).count())
  );
  await open(page, app, '/app/inbox/rained-out?view=full');
  const who = page.getByRole('button', { name: /Assigned to/ });
  const first = await who.innerText();
  await who.click();
  await page
    .getByRole('menuitem', { name: /Dev Rowanhall/ })
    .or(page.getByRole('menuitemradio', { name: /Dev Rowanhall/ }))
    .first()
    .click();
  expect(
    'they can be given one by hand, and it says they’re away',
    (await shows(
      toast(page, /^Assigned to Dev Rowanhall, who’s away until Tue, 9:00\sAM$/)
    )) && (await shows(page.getByText('Dev has this.')))
  );
  await page.keyboard.press('ControlOrMeta+k');
  expect(
    'so does the palette',
    await shows(
      page
        .getByRole('option', { name: /Assign to Dev Rowanhall/ })
        .getByText(/^Away until Tue, 9:00\sAM$/)
    )
  );
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(
    'undoing it gives it back to who had it',
    (await comes(async () => (await who.innerText()) === first)) &&
      (await goes(page.getByText('Dev has this.')))
  );

  // ---- a reply, in another tab
  await open(tab, app, '/app/inbox');
  await shows(row(tab, 'rained-out'));
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  expect('sending says so', await shows(toast(page, /^Sent to/)));
  await tab.getByRole('link', { name: /^Drafts/ }).waitFor();
  expect(
    'a sent reply reaches the other tab',
    await comes(async () =>
      /Drafts\D*2/.test(
        await tab.getByRole('link', { name: /^Drafts/ }).innerText()
      )
    ),
    await tab.getByRole('link', { name: /^Drafts/ }).innerText()
  );

  // ---- a visit the day after, when the demo's clock has stopped at 11:59 PM
  await startEarlier(page, 24 * 60);
  await open(page, app, team);
  await set.press('Enter');
  expect(
    'the start is now, since a later one never comes',
    await holds(from, '03/16/2026, 11:59 PM'),
    await from.inputValue()
  );

  // ---- a reset, in the other tab
  const setAway = (from, to) =>
    page.evaluate(
      time =>
        fetch('/api/mail/away', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ time }),
        }).then(() => undefined),
      { from: `2026-03-${from}`, to: `2026-03-${to}` }
    );
  await setAway('17T15:00', '17T16:00');
  await open(tab, app, team);
  expect(
    'one to come can be taken off',
    await shows(tab.getByRole('button', { name: 'Remove' }))
  );
  await open(page, app, team);
  await page
    .locator('nav')
    .getByRole('button', { name: /Casey Miller/ })
    .click();
  await page.getByRole('menuitem', { name: 'Reset the demo’s mail' }).click();
  expect(
    'a reset takes it off, in both tabs',
    (await shows(page.getByText('Going to be away?'))) &&
      (await shows(tab.getByText('Going to be away?')))
  );

  // ---- and with the form open, where the clock goes back
  await setAway('16T15:00', '16T16:00');
  await startEarlier(page, 60);
  await open(page, app, team);
  await set.press('Enter');
  await page
    .locator('nav')
    .getByRole('button', { name: /Casey Miller/ })
    .click();
  await page.getByRole('menuitem', { name: 'Reset the demo’s mail' }).click();
  await shows(toast(page, /back as it started/));
  await type(from, '03/16/2026, 10:20 AM');
  await save.focus();
  await page.waitForTimeout(300);
  expect(
    'after a reset, a start still to come is fine',
    !(await form.getByText(/^That start has passed/).count()),
    await form.locator('.help').innerText()
  );

  // ---- it starts, and ends, with the page open. This goes last: moved
  // on far enough, the clock ends the session too.
  await setAway('16T10:01', '16T10:06');
  await open(page, app, team);
  expect(
    'one to come says when',
    await shows(page.getByText(/^You’re away from today, 10:01\sAM$/))
  );
  await pass(page, 12);
  expect(
    'it starts in a page left open',
    (await shows(toast(page, /^You’re away now, until 10:06\sAM$/))) &&
      (await shows(page.getByText(/^You’re away until today, 10:06\sAM$/)))
  );
  await set.click();
  await type(to, '03/19/2026, 4:15 PM');
  await pass(page, 6);
  expect(
    'it ends with the form open, which keeps what’s typed',
    (await shows(toast(page, /^Your time away is over/))) &&
      (await holds(to, '03/19/2026, 4:15 PM')) &&
      (await isFocused(to)),
    await to.inputValue()
  );
  await form.getByRole('button', { name: 'Cancel' }).click();
  expect(
    'a finished one is gone',
    (await shows(page.getByText('Going to be away?'))) && (await isFocused(set))
  );
  await page.context().close();
}

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`tallypost: ${name}`);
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
        await SCENARIOS[name]({ playwright, browser, app, expect });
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
