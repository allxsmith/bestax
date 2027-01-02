/**
 * Humbrook's app at a phone's, a tablet's and a laptop's width, against a
 * build of the project, by docs/scripts/part-browser-test.mjs (`browser-test
 * humbrook`), signed in as the demo's first account: what a visitor writes
 * and how wide they drag the columns outlast a reload, the ways round the app
 * go where they say and take the focus along, a call can be asked in, joined
 * and knocked for, and leaves a record whose decisions a person confirms, and
 * no page runs past the window. All run in Chromium, and the forms and the
 * calls in WebKit too.
 *
 * The runner hands in Playwright and the build.
 */
/* global document, innerHeight, innerWidth, window */
import { mockAnswers } from '../../_blocks/auth-kit/test/mock.mjs';

const HAYWAIN = '/app/c/haywain';
const CALL = '/app/call/label-proof';

/** A signed-in page at `width`, with the mock API's worker in charge. */
async function signedIn(browser, app, width, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    timezoneId: 'America/New_York',
    ...options,
  });
  await page.goto(`${app}/sign-in`);
  await mockAnswers(page);
  const status = await page.evaluate(async () => {
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'demo@example.com' }),
    });
    return signed.status;
  });
  if (status !== 200) throw new Error(`signing in answered ${status}`);
  return page;
}

const box = (page, to) => page.getByPlaceholder(`Write to ${to}`);

const said = (page, text) =>
  page.locator('.message-feed-entry').filter({ hasText: text });

/** The name of what has the focus, or its words. */
const focused = page =>
  page.evaluate(() => {
    const { activeElement: held } = document;
    return (
      held?.getAttribute('aria-label') ??
      held?.getAttribute('placeholder') ??
      held?.textContent?.trim()
    );
  });

/** Whether `test` comes true within some seconds. */
async function comes(test, seconds = 6) {
  for (let tries = 0; tries < seconds * 10; tries += 1) {
    if (await test()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

const SCENARIOS = {
  /** A message, a change to it and a reaction are there after a reload. */
  async 'keeps-a-visit'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}/app/d/mabry`);
    await box(page, 'Mabry').fill('On my way');
    await page.keyboard.press('Enter');
    const mine = said(page, 'On my way');
    await mine.waitFor();
    await mine.hover();
    await mine.getByRole('button', { name: /edit/i }).click();
    const change = mine.locator('textarea');
    await change.fill('On my way, with my coat');
    await change.press('Enter');
    await said(page, 'On my way, with my coat').waitFor();
    const paint = said(page, 'Fourteen it is.').locator('[aria-pressed]');
    await paint.click();
    expect(
      'a reaction of yours comes off',
      await comes(async () => (await paint.count()) === 0)
    );
    await page.reload();
    const kept = said(page, 'On my way, with my coat');
    await kept.waitFor();
    expect('the changed message is kept', true);
    expect(
      'and the reaction stays off',
      (await said(page, 'Fourteen it is.').count()) === 1 &&
        (await paint.count()) === 0
    );
    expect(
      'and says it was edited',
      (await kept.getByText('Edited').count()) === 1
    );
    expect(
      'Mabry answers in her own voice',
      await comes(async () => (await said(page, 'Come now').count()) === 1, 20)
    );

    await page.goto(`${app}/app/you`);
    await page.getByRole('button', { name: 'Start the day again' }).click();
    expect(
      'starting again takes the visit out of the browser',
      await comes(() =>
        page.evaluate(
          () =>
            !Object.keys(localStorage).some(key =>
              key.startsWith('humbrook:visit:')
            )
        )
      )
    );
    await page.goto(`${app}/app/d/mabry`);
    await said(page, 'It’s dry!').waitFor();
    expect('and out of the feed', (await said(page, 'coat').count()) === 1);
    await page.close();
  },

  /** A visit in which nothing was written starts from the start. */
  async 'leaves-no-trace'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}${HAYWAIN}`);
    await said(page, 'Keep it on the box').waitFor();
    await page.goto(`${app}/app/c/paint`);
    await said(page, 'head badge').waitFor();
    const kept = await page.evaluate(() =>
      Object.keys(localStorage).filter(key => key.startsWith('humbrook:visit:'))
    );
    expect('looking round keeps nothing', kept.length === 0, kept);
    await page.close();
  },

  /** The replies' width is kept, and the focus goes in and comes back. */
  async 'opens-the-replies'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    await page.goto(`${app}${HAYWAIN}`);
    const opener = page.getByRole('button', { name: /^\d+ repl/ }).last();
    await opener.click();
    const close = page.getByRole('button', { name: 'Close the replies' });
    await close.waitFor();
    expect(
      'the focus goes into the replies',
      await comes(async () => (await focused(page)) === 'Close the replies')
    );
    const line = page.getByRole('separator').last();
    const place = async () => Math.round((await line.boundingBox()).x);
    const before = await place();
    await line.focus();
    for (let step = 0; step < 3; step += 1)
      await page.keyboard.press('ArrowLeft');
    const moved = await place();
    expect('the keyboard moves the line', moved < before, { before, moved });
    await page.reload();
    await close.waitFor();
    expect(
      'and it stays there after a reload',
      Math.abs((await place()) - moved) <= 1,
      { moved, after: await place() }
    );
    await box(page, 'the replies').fill('Thank you, both');
    await page.keyboard.press('Enter');
    expect(
      'a reply joins the replies',
      await comes(
        async () => (await said(page, 'Thank you, both').count()) === 1
      )
    );
    await close.click();
    await close.waitFor({ state: 'detached' });
    expect('closing them leaves the channel', page.url().endsWith(HAYWAIN));
    await page.close();
  },

  /** A window that only reads leaves alone what another wrote. */
  async 'shares-a-visit'({ browser, app, expect }) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 844 },
    });
    const one = await signedIn(context, app, 1280);
    await one.goto(`${app}${HAYWAIN}`);
    const other = await context.newPage();
    await other.goto(`${app}${HAYWAIN}`);
    await box(other, 'Haywain launch').fill('The bigger one, please');
    await other.keyboard.press('Enter');
    await said(other, 'The bigger one, please').waitFor();
    expect(
      'the other window hears it',
      await comes(
        async () => (await said(one, 'The bigger one, please').count()) === 1
      )
    );
    await other.close();
    await one.reload();
    await said(one, 'Keep it on the box').waitFor();
    expect(
      'and it is still kept',
      (await said(one, 'The bigger one, please').count()) === 1
    );

    // Each window reads a channel the other doesn't.
    const third = await context.newPage();
    await third.goto(`${app}/app/you`);
    const paint = third.getByRole('link', { name: /^Paint and labels/ });
    await paint.waitFor();
    const reads = () =>
      one.evaluate(() => {
        const key = Object.keys(localStorage).find(name =>
          name.startsWith('humbrook:reads:')
        );
        return Object.keys(JSON.parse(localStorage.getItem(key) ?? '{}'));
      });
    await one.getByRole('link', { name: /^Paint and labels/ }).click();
    await comes(async () => (await reads()).includes('paint'));
    await third.getByRole('link', { name: /^Orders/ }).click();
    await comes(async () => (await reads()).includes('orders'));
    const both = await reads();
    expect(
      'what each window read is kept',
      both.includes('paint') && both.includes('orders'),
      both
    );

    await third.goto(`${app}/app/you`);
    await one.goto(`${app}/app/you`);
    const read = await paint.innerText();
    await one.getByRole('button', { name: 'Start the day again' }).click();
    expect(
      'and a day started again is unread in every window',
      await comes(async () => (await paint.innerText()) !== read),
      { read, after: await paint.innerText() }
    );
    await context.close();
  },

  /** On a phone the replies go over the channel, which keeps its place. */
  async 'keeps-the-place'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390);
    await page.goto(`${app}${HAYWAIN}?day=2027-01-06`);
    const opener = said(page, 'The frame twists').getByRole('button', {
      name: /^\d+ repl/,
    });
    await opener.click();
    const close = page.getByRole('button', { name: 'Close the replies' });
    await close.waitFor();
    await said(page, 'Five or less').waitFor();
    await page.keyboard.press('ControlOrMeta+k');
    const menu = page.getByPlaceholder('Find a channel');
    await menu.fill('jump to');
    expect(
      'no calendar is offered under them',
      (await page.getByRole('option', { name: /Jump to a day/ }).count()) === 0
    );
    await page.keyboard.press('Escape');
    await close.click();
    await close.waitFor({ state: 'detached' });
    expect(
      'the button that opened them has the focus',
      await comes(() => opener.evaluate(one => one === document.activeElement))
    );
    const place = await opener.boundingBox();
    expect('and is still on the screen', place.y > 0 && place.y < 844, place);
    // Safari doesn't give a clicked button the focus.
    await opener.evaluate(one => {
      one.blur();
      one.click();
    });
    await close.click();
    await close.waitFor({ state: 'detached' });
    expect(
      'also when the click left the focus alone',
      await comes(() => opener.evaluate(one => one === document.activeElement))
    );

    await page.goto(`${app}${HAYWAIN}/wiring`);
    await close.click();
    await close.waitFor({ state: 'detached' });
    expect(
      'opened at the replies, the channel takes the focus',
      await comes(async () => (await focused(page)) === 'Haywain launch'),
      { focus: await focused(page) }
    );

    await page.goto(`${app}/app/you`);
    await page.getByRole('link', { name: 'Password and passkeys' }).click();
    await page.getByRole('heading', { name: 'Security' }).waitFor();
    expect(
      'the next page opens at its top',
      await comes(() =>
        page.locator('.page-frame-room').evaluate(one => one.scrollTop === 0)
      )
    );
    await page.close();
  },

  /** Back to a channel is back to where its feed was. */
  async 'goes-back-to-the-place'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}${HAYWAIN}`);
    const feed = page.locator('.conversation-feed .scroll-area-viewport');
    await said(page, 'Keep it on the box').waitFor();
    const top = () => feed.first().evaluate(one => Math.round(one.scrollTop));
    await feed.hover();
    await page.mouse.wheel(0, -700);
    await page.waitForTimeout(400);
    const left = await top();
    await page.getByRole('link', { name: /^Frames/ }).click();
    await page.getByRole('heading', { name: 'Frames', level: 1 }).waitFor();
    await page.goBack();
    await said(page, 'Keep it on the box').waitFor();
    await page.waitForTimeout(400);
    expect('Back finds the feed where it was', (await top()) === left, {
      left,
      back: await top(),
    });
    await page.getByRole('link', { name: /^Frames/ }).click();
    await page.getByRole('heading', { name: 'Frames', level: 1 }).waitFor();
    await page.getByRole('link', { name: /^Haywain launch/ }).click();
    await said(page, 'Keep it on the box').waitFor();
    expect(
      'and the list opens it at its end',
      await comes(async () => (await top()) > left)
    );
    await page.close();
  },

  /** A change being written in the replies outlasts a change of width. */
  async 'turns-the-tablet'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}${HAYWAIN}/wiring`);
    await box(page, 'the replies').fill('One for me');
    await page.keyboard.press('Enter');
    const mine = said(page, 'One for me');
    await mine.hover();
    await mine.getByRole('button', { name: /edit/i }).click();
    const change = page.locator('.message-feed-entry textarea');
    let words = 'Two for me';
    await change.fill(words);
    for (const width of [820, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(400);
      expect(
        `the change is still there at ${width}`,
        (await change.isVisible()) && (await change.inputValue()) === words
      );
      await page.keyboard.type('!');
      words += '!';
      expect(
        `and so is the focus at ${width}`,
        (await change.inputValue()) === words,
        { focus: await focused(page) }
      );
    }
    await page.close();
  },

  /** A day that isn't one is left alone. */
  async 'survives-a-bad-day'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}${HAYWAIN}?day=friday`);
    await page.getByRole('button', { name: 'Jump to a day' }).click();
    const picker = page.locator('.day-picker');
    await picker.getByText('January 2027').first().waitFor();
    expect('the calendar opens', true);
    await page.goBack();
    await page.goto(`${app}${HAYWAIN}`);
    await said(page, 'Keep it on the box').waitFor();
    expect('and is shut on the next page', (await picker.count()) === 0);
    await page.close();
  },

  /** The calendar goes to a day, under the live call, and back. */
  async 'jumps-to-a-day'({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await signedIn(browser, app, width);
      await page.goto(`${app}${HAYWAIN}`);
      // A phone's head has room for one button where a wide one has two.
      if (width < 769) {
        await page.getByRole('button', { name: 'More' }).click();
        await page.getByRole('menuitem', { name: 'Jump to a day' }).click();
      } else await page.getByRole('button', { name: 'Jump to a day' }).click();
      await page
        .locator('.day-picker')
        .getByText('8', { exact: true })
        .first()
        .click();
      const bar = page.locator('.conversation-day');
      await bar.waitFor();
      expect(
        `the day takes the focus at ${width}px`,
        await comes(async () => (await focused(page)) === 'Friday, January 8')
      );
      const strip = await page.locator('.message-feed-strip').boundingBox();
      const under = await bar.boundingBox();
      expect(
        `the call stays over the day at ${width}px`,
        Boolean(strip) && strip.y + strip.height <= under.y + 1,
        { strip, under }
      );
      await bar.getByRole('button', { name: 'Latest' }).click();
      await bar.waitFor({ state: 'detached' });
      const feed = page.locator('.conversation-feed .scroll-area-viewport');
      expect(
        `Latest goes to the end at ${width}px`,
        await comes(() =>
          feed.evaluate(
            one => one.scrollHeight - one.scrollTop - one.clientHeight < 40
          )
        )
      );
      await page.close();
    }
  },

  /** The command menu finds what was said, and says who and when under it. */
  async 'finds-things'({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await signedIn(browser, app, width);
      await page.goto(`${app}/app/d/mabry`);
      await said(page, 'Fourteen it is.').waitFor();
      await page.keyboard.press('ControlOrMeta+k');
      await page.getByPlaceholder('Find a channel').fill('sixty of those');
      const found = page.getByRole('option').first();
      await found.waitFor();
      const [words, about] = await Promise.all(
        ['label', 'description'].map(part =>
          found.locator(`.command-item-${part}`).boundingBox()
        )
      );
      expect(
        `who and when are on a line of their own at ${width}px`,
        about.y >= words.y + words.height - 1,
        { words, about }
      );
      await page.keyboard.press('Enter');
      expect(
        `it opens the replies it was said in at ${width}px`,
        await comes(() => page.url().includes(`${HAYWAIN}/wiring?message=`))
      );
      const shown = page.locator('.message-feed-entry.is-shown');
      expect(
        `and shows the message at ${width}px`,
        await comes(async () => (await shown.count()) === 1)
      );
      await page.close();
    }
  },

  /** A phone's button, the picker and the box it lands in. */
  async 'starts-a-message'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390);
    await page.goto(`${app}/app`);
    await page.getByRole('link', { name: 'New message', exact: true }).click();
    await comes(async () => (await focused(page)) === 'Who is it for?');
    await page.keyboard.type('ludo');
    await page.keyboard.press('Enter');
    expect(
      'the box has the focus',
      await comes(async () => (await focused(page)) === 'Write to Ludo'),
      { focus: await focused(page) }
    );
    await page.getByRole('link', { name: 'Back to the list' }).click();
    expect(
      'and Back is the list',
      await comes(() => page.url().endsWith('/app'))
    );
    await page.close();
  },

  /**
   * A channel made with the keyboard opens with its box ready, whoever is in
   * it answers, it's kept, and it goes as the day starts again.
   */
  async 'makes-a-channel'({ browser, app, expect }) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 844 },
    });
    const page = await signedIn(context, app, 1280);
    await page.goto(`${app}${HAYWAIN}`);
    const opener = page.getByRole('button', { name: 'Make a channel' });
    await opener.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Make a channel' });
    const name = dialog.getByRole('textbox', { name: 'Name' });
    const isReady = field =>
      comes(() => field.evaluate(held => held === document.activeElement));
    expect('the name has the focus', await isReady(name));
    await page.keyboard.press('Escape');
    expect('Escape gives the focus back', await isReady(opener));
    await opener.press('Enter');
    await name.fill('orders');
    await page.keyboard.press('Enter');
    await dialog.getByText('There’s a channel by that name already').waitFor();
    expect('a name that is taken is turned down', await isReady(name));
    await name.fill('Autumn show');
    const flag = dialog.getByRole('radio', { name: 'Flag' });
    await flag.locator('..').click();
    expect('an icon can be picked', await flag.isChecked());
    const people = dialog.getByRole('combobox', { name: 'People' });
    await people.click();
    await page.keyboard.type('mab');
    const option = dialog.getByRole('option', { name: 'Mabry Lowell' });
    await option.waitFor();
    const [names, body] = await Promise.all(
      [option, dialog.locator('.modal-card-body')].map(part =>
        part.boundingBox()
      )
    );
    expect(
      'the names show whole in the dialog',
      names.y >= body.y && names.y + names.height <= body.y + body.height,
      { names, body }
    );
    await dialog.getByRole('button', { name: 'Make the channel' }).click();
    await dialog.getByText('Pick “mab” from the list, or clear it').waitFor();
    expect('a name half typed is asked about', await isReady(people));
    await page.keyboard.press('Backspace');
    await page.keyboard.type('b');
    await option.waitFor();
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Make the channel' }).click();
    await page.waitForURL(`${app}/app/c/autumn-show`);
    expect(
      'the box has the focus',
      await comes(async () => (await focused(page)) === 'Write to Autumn show'),
      { focus: await focused(page) }
    );
    await page.keyboard.type('Where does the tent go?');
    await page.keyboard.press('Enter');
    const answer = page
      .locator('.message-feed-entry')
      .filter({ hasText: 'Mabry Lowell' });
    expect(
      'whoever is in it answers',
      await comes(async () => (await answer.count()) > 0, 20)
    );
    const second = await context.newPage();
    await second.goto(`${app}/app/c/autumn-show`);
    await said(second, 'Where does the tent go?').waitFor();
    expect('another window has it', true);
    await second.close();
    await page.goto(`${app}/app/d/mabry`);
    await page.getByRole('button', { name: 'Call', exact: true }).click();
    await page.getByLabel('What it’s about').fill('The tent');
    await page.getByText('A channel you’re both in').click();
    await page
      .getByRole('combobox', { name: 'Channel' })
      .selectOption('Autumn show');
    await page.getByText('The call in Autumn show').waitFor();
    await page.getByRole('button', { name: 'Knock', exact: true }).click();
    await page.waitForURL('**/app/call/*', { timeout: 15000 });
    const call = page.url();
    await page.goto(`${app}/app/c/autumn-show`);
    expect(
      'it holds a call as any channel does',
      await comes(
        async () =>
          (await page.locator('.message-feed-strip').innerText()).includes(
            'The tent'
          ),
        10
      )
    );
    await page
      .locator('.message-feed-strip')
      .getByRole('link', { name: /to the call$/ })
      .press('Enter');
    await page.getByRole('button', { name: 'End the call' }).press('Enter');
    await page.waitForURL('**/app/c/autumn-show');
    await page.goto(call);
    await page.locator('.record').waitFor();
    expect(
      'and its record says where it was',
      (await page.locator('.record').innerText()).includes('Autumn show'),
      await page.locator('.record').innerText()
    );
    await page.goto(`${app}/app/c/autumn-show`);
    await page.reload();
    await said(page, 'Where does the tent go?').waitFor();
    const row = page
      .getByRole('navigation', { name: 'Channels' })
      .getByRole('link', { name: /^Autumn show/ });
    expect('it is kept', (await row.count()) === 1);
    await page.goto(`${app}/app/you`);
    await page.getByRole('button', { name: 'Start the day again' }).click();
    expect(
      'it goes as the day starts again',
      await comes(async () => (await row.count()) === 0)
    );
    await page.goto(`${app}/app/c/autumn-show`);
    expect(
      'and its address is not found',
      await comes(() =>
        page.getByText('No channel has this address').first().isVisible()
      )
    );
    await context.close();
  },

  /** Invitations go out together, and what can't be sent stays to be fixed. */
  async 'invites-people'({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await signedIn(browser, app, width);
      await page.goto(`${app}${width < 769 ? '/app' : HAYWAIN}`);
      await page.getByRole('button', { name: 'Invite people' }).click();
      const dialog = page.getByRole('dialog');
      const emails = dialog.getByRole('textbox', { name: 'Emails' });
      await emails.waitFor();
      if (width < 769) {
        const { height } = await dialog.locator('.modal-card').boundingBox();
        expect('it covers a phone', height === 844, { height });
      }
      await emails.fill('nell@example.com, tomas');
      await page.keyboard.press('Enter');
      await dialog.getByText('tomas isn’t an email we can send to').waitFor();
      expect(
        'a slip is named',
        (await dialog.getByText('Demo inbox').count()) === 0
      );
      await emails.fill('nell@example.com mateo.ferreira@example.com');
      await dialog.getByRole('textbox', { name: 'A note' }).fill('Tea at ten');
      await dialog.getByRole('button', { name: 'Send 2 invitations' }).click();
      await dialog.getByText('1 invitation sent.').waitFor();
      expect(
        `only the one not sent is left at ${width}px`,
        (await emails.inputValue()) === 'mateo.ferreira@example.com',
        { left: await emails.inputValue() }
      );
      expect(
        `the email that went shows already at ${width}px`,
        (await dialog.getByText('“Tea at ten”').count()) === 1 &&
          (await dialog.getByRole('button', { name: 'Done' }).count()) === 1
      );
      await emails.fill('tomas@example.com');
      await dialog.getByRole('button', { name: 'Send 1 invitation' }).click();
      await dialog.getByText('Invitations sent').waitFor();
      expect(
        `the emails show, with the note, at ${width}px`,
        (await dialog.getByText('“Tea at ten”').count()) === 2
      );
      expect(
        `the emails went at the app's own time at ${width}px`,
        /0?1:1\d.PM/.test(await dialog.getByTestId('demo-inbox').innerText()),
        await dialog.getByTestId('demo-inbox').innerText()
      );
      expect(
        `what was sent has the focus at ${width}px`,
        await comes(async () =>
          (await focused(page))?.startsWith('2 invitations on the way')
        ),
        { focus: await focused(page) }
      );
      await page.close();
    }
  },

  /** The time shows only for someone in the other workshop. */
  async 'says-the-time-there'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    const head = page.locator('.conversation-name');
    await page.goto(`${app}/app/d/mabry`);
    await head.getByText('Paint, Corrow').waitFor();
    const here = await head.innerText();
    expect('not for someone here', !here.includes('there'), { here });
    await page.goto(`${app}/app/d/perrin`);
    await head.getByText('Orders, Saltern Bay').waitFor();
    const there = await head.innerText();
    expect('for someone there', /10:1\d AM there/.test(there), { there });
    await page.close();
  },

  /** A question typed in the channel is answered out loud in the call. */
  async 'hears-an-answer'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}${HAYWAIN}`);
    await box(page, 'Haywain launch').fill('How heavy is the bike itself?');
    await page.keyboard.press('Enter');
    const answer = page.getByText(/Casey’s asking what the bike weighs/);
    await answer.first().waitFor({ timeout: 15000 });
    expect('someone in the call answers it', true);
    await page.getByRole('link', { name: 'Go to the call' }).first().click();
    await page.getByText('You see the call, and your name').click();
    await page.getByRole('button', { name: 'Join and listen' }).click();
    const ways = page.getByRole('radiogroup', { name: /in the call/ });
    expect(
      'listening counts you',
      await ways.getByRole('radio', { name: /2 listening/ }).isChecked()
    );
    await page.getByText('Words so far').first().waitFor();
    expect('the call has the answer too', (await answer.count()) > 0);
    const aloud = () =>
      page
        .locator('[role=status], [aria-live]:not([aria-live=off])')
        .allInnerTexts();
    const isHeard = async () => (await aloud()).join(' ').includes(' said');
    // Long enough for a line or two to end, since each is there for a moment.
    expect(
      'nothing that is said is read out at first',
      !(await comes(isHeard, 12))
    );
    await page
      .getByRole('button', { name: 'read out what is said' })
      .press('Enter');
    expect('until it is asked for', await comes(isHeard, 15));
    await page.getByRole('link', { name: 'Back to the feed' }).click();
    expect(
      'the channel says so as well',
      await comes(async () =>
        (await page.locator('main').innerText()).includes('2 listening')
      )
    );
    await page.close();
  },

  /** A tile of your own, in the color you chose, with no camera asked for. */
  async 'joins-with-a-drawing'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.addInitScript(() => {
      window.asked = 0;
      if (navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia = () => {
          window.asked += 1;
          return Promise.reject(new Error('asked'));
        };
    });
    await page.goto(`${app}${CALL}`);
    const clay = page.getByRole('radio', { name: 'Clay' });
    await page.locator('.radio-card').filter({ has: clay }).click();
    await page.getByRole('button', { name: 'Join and talk' }).click();
    const mine = page.locator('.live-call-tile[data-person=casey]');
    await mine.waitFor();
    const fill = mine.locator('svg rect').first();
    const color = await fill.getAttribute('fill');
    expect('your tile has the color', color === '#c8704f', { color });
    const say = page.getByPlaceholder('Type what you’d say');
    await say.fill('I can redraw it by three.');
    await say.press('Enter');
    await page
      .locator('.call-words')
      .getByText('“I can redraw it by three.”')
      .waitFor({ timeout: 15000 });
    expect('what you type is said', true);
    expect(
      'and nothing asked for a camera',
      (await page.evaluate(() => window.asked)) === 0
    );
    await page.reload();
    await mine.waitFor();
    expect(
      'a reload leaves you in the call, in your color',
      (await fill.getAttribute('fill')) === color
    );
    await page.getByRole('button', { name: 'Leave' }).click();
    await page.waitForURL(`**${HAYWAIN}`);
    await page.close();
  },

  /** Each answer to a knock leads somewhere. */
  async 'answers-the-door'({ browser, app, expect }) {
    const knockAt = async (path, seconds) => {
      const page = await signedIn(browser, app, 1280);
      await page.clock.install();
      await page.goto(`${app}${path}`);
      await page.locator('h1').first().waitFor();
      await page.clock.runFor(seconds * 1000);
      return page;
    };
    const card = page =>
      page.getByRole('region', { name: 'Mabry is knocking' });

    let page = await knockAt('/app/c/paint', 30);
    const write = box(page, 'Paint and labels');
    await write.click();
    await page.clock.runFor(12_000);
    await card(page).waitFor();
    expect(
      'a knock leaves the focus where it was',
      (await focused(page)) === 'Write to Paint and labels',
      await focused(page)
    );
    await card(page).getByRole('button', { name: 'Now' }).click();
    await page.waitForURL('**/app/call/teal');
    const stage = page.locator('.live-call');
    await stage.getByText('Only the two of you can read it').waitFor();
    expect(
      'now is a call of two',
      (await stage.locator('.live-call-tile').count()) === 2
    );
    await page.clock.runFor(4000);
    await page.getByRole('button', { name: 'End the call' }).click();
    await page.waitForURL('**/app/d/mabry');
    const words = page.getByText('“Thanks for picking up');
    const ended = page.locator('.message-feed-ended');
    await ended.waitFor();
    expect('which folds once it is over', (await words.count()) === 0);
    await ended.getByRole('button', { name: 'Show the words' }).click();
    await words.waitFor();
    expect(
      'with no empty band where nothing came of it',
      !(await ended.locator('.message-feed-ended-summary').isVisible())
    );
    expect('and whose words stay in your messages', true);
    // With the whole feed in view nothing scrolls, so only the button says it.
    await page.setViewportSize({ width: 1280, height: 1800 });
    const leaveAndReturn = async () => {
      await page.getByRole('link', { name: 'Frames', exact: true }).click();
      await page.waitForURL('**/app/c/frames');
      await page.goBack();
      await ended.waitFor();
    };
    await leaveAndReturn();
    expect('which are open when you come back', (await words.count()) > 0);
    await ended.getByRole('button', { name: 'Hide the words' }).click();
    await leaveAndReturn();
    expect(
      'and folded if you folded them after that',
      (await words.count()) === 0
    );
    await page.close();

    page = await knockAt('/app/c/paint', 42);
    await card(page).getByRole('button', { name: 'In writing' }).click();
    await page.waitForURL('**/app/d/mabry');
    expect(
      'in writing opens the box',
      await comes(async () => (await focused(page)) === 'Write to Mabry'),
      await focused(page)
    );
    await page.getByText('You said you’d answer in writing.').waitFor();
    await page.close();

    page = await knockAt('/app/you', 42);
    await card(page).getByRole('button', { name: 'In 10 min' }).click();
    expect(
      'ten minutes sends the card away',
      await comes(async () => (await card(page).count()) === 0)
    );
    expect(
      'and the focus goes to the page’s name',
      await comes(() =>
        page
          .locator('h1')
          .first()
          .evaluate(node => node === document.activeElement)
      ),
      await focused(page)
    );
    await page.clock.runFor(601_000);
    expect(
      'and it knocks again then',
      await comes(async () => (await card(page).count()) === 1)
    );
    await page.close();
  },

  /** What comes to the door leaves a live call's own button in reach. */
  async 'keeps-the-way-into-a-call-clear'({ browser, app, expect }) {
    for (const width of [1440, 820, 390]) {
      const page = await signedIn(browser, app, width);
      await page.clock.install();
      await page.goto(`${app}/app/c/haywain`);
      await page.locator('h1').first().waitFor();
      await page.clock.runFor(42_000);
      const into = page
        .locator('.message-feed-strip')
        .getByRole('link', { name: 'Go to the call' });
      // A trial click fails where something else would take it.
      const isClear = () =>
        into.click({ trial: true, timeout: 5000 }).then(
          () => true,
          () => false
        );
      const card = page.getByRole('region', { name: 'Mabry is knocking' });
      await card.waitFor();
      expect(`a knock leaves the button clear at ${width}`, await isClear());
      await card.getByRole('button', { name: 'Now' }).click();
      await page.waitForURL('**/app/call/teal');
      await page.goBack();
      const back = page.locator('.in-a-call');
      await back.waitFor();
      expect(
        `and so does the way back to another call at ${width}`,
        await isClear()
      );
      await into.click();
      await page.waitForURL('**/app/call/label-proof');
      await page.close();
    }
  },

  /** A knock needs a reason, and each of them answers in their own way. */
  async 'knocks-on-a-door'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    const knock = async (id, reason) => {
      await page.goto(`${app}/app/d/${id}`);
      await page.getByRole('button', { name: 'Call', exact: true }).click();
      const about = page.getByLabel('What it’s about');
      if (!reason) {
        expect(
          'the form starts on its reason',
          await comes(() =>
            about.evaluate(node => node === document.activeElement)
          )
        );
        await page.getByRole('button', { name: 'Knock', exact: true }).click();
        await page.getByText('Say what it’s about, so').waitFor();
        expect(
          'a reason is needed, and has the focus',
          await comes(() =>
            about.evaluate(node => node === document.activeElement)
          )
        );
        await page.keyboard.press('Escape');
        return;
      }
      await about.fill(reason);
      await page.keyboard.press('Enter');
    };
    await knock('greer');
    await knock('greer', 'The rack label');
    await page.getByText('Knocking on Greer’s door.').waitFor();
    await page
      .getByText(/Greer will knock at 1:2\d PM/)
      .waitFor({ timeout: 15000 });
    expect('someone in a call says when', true);
    await knock('joss', 'The crates');
    await page
      .getByText('Both hands full of boxes.')
      .waitFor({ timeout: 15000 });
    expect('someone away asks for it in writing', true);
    await knock('mabry', 'The teal');
    await page.waitForURL('**/app/call/*', { timeout: 15000 });
    expect('someone free opens the door', true);
    await page.close();
  },

  /** What a call decided counts once a person says so, and can be taken back. */
  async 'leaves-a-record'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.clock.install();
    await page.goto(`${app}/app/c/paint`);
    await page.getByRole('heading', { name: 'Paint and labels' }).waitFor();
    await page.clock.runFor(245_000);
    await page.clock.resume();
    await page.getByRole('link', { name: /^Haywain launch/ }).click();
    const entry = page.locator('.message-feed-ended');
    await entry.getByText('Nobody has confirmed them yet.').waitFor();
    expect(
      'a call that ended is one entry, with none of its words',
      (await page.locator('.message-feed-voice').count()) === 0
    );
    await entry.getByRole('button', { name: 'Show the words' }).click();
    const voices = page.locator('.message-feed-voice');
    await voices.first().waitFor();
    await entry.getByRole('link', { name: 'Look at the notes' }).click();
    await page.locator('.record').waitFor();
    await page.goBack();
    await entry.waitFor();
    expect('coming back finds the words open', (await voices.count()) > 0);
    await entry.getByRole('link', { name: 'Look at the notes' }).click();
    const decided = page.locator('[data-decision=ten-back]');
    await decided.getByRole('link').click();
    const line = page.locator('.record-line.is-marked');
    await line.waitFor();
    expect(
      'a decision goes to its sentence, with the focus',
      (await comes(() =>
        line.evaluate(node => node === document.activeElement)
      )) &&
        (await line.innerText()).includes('Ten, off the roll.') &&
        (await line.evaluate(node => {
          const { top, bottom } = node.getBoundingClientRect();
          return top > 60 && bottom < innerHeight;
        }))
    );
    await line.getByRole('button', { name: /^Reply to what Perrin/ }).click();
    await page
      .getByPlaceholder('Reply to what Perrin said')
      .fill('I have a flat box.');
    await page.keyboard.press('Enter');
    await line.getByText('I have a flat box.').waitFor();
    await page.keyboard.press('Escape');
    expect(
      'closing the box gives the focus back',
      await comes(async () =>
        (await focused(page)).startsWith('Reply to what Perrin')
      )
    );
    await decided.getByRole('combobox').selectOption({ label: 'Yusra' });
    await decided.getByRole('button', { name: /^Confirm/ }).click();
    await decided.getByText('Confirmed by you').waitFor();
    expect(
      'confirming leaves the focus on what takes it back',
      await comes(async () => (await focused(page)).startsWith('Take back'))
    );
    const other = page.locator('[data-decision=battery-rating]');
    await other.getByRole('button', { name: /^Not decided/ }).click();
    await page.getByText('1 of 3 confirmed').waitFor();
    await other.getByRole('button', { name: /^Put back/ }).click();
    await page.getByText('1 of 4 confirmed').waitFor();
    expect('what was put aside can come back', true);
    await page.reload();
    await decided.getByText('Confirmed by you').waitFor();
    expect(
      'a reload keeps it, and who has it',
      (await decided.innerText()).includes('Yusra')
    );
    await page.getByRole('link', { name: 'Back to the feed' }).click();
    await entry.getByText('What was decided').waitFor();
    const text = await entry.innerText();
    expect(
      'the entry has it, and who said so',
      text.includes('Ten labels are held back') &&
        text.includes('Confirmed by you') &&
        !text.includes('The web address comes off'),
      text
    );
    const reply = said(page, 'I have a flat box.');
    expect(
      'the reply is in the channel, under its sentence',
      (await reply.innerText()).includes('Perrin said, 3:20')
    );
    await page.close();
  },

  /** On a phone the head's menu opens the people, and takes the focus back. */
  async 'opens-the-people-on-a-phone'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390);
    await page.goto(`${app}${HAYWAIN}`);
    await page.getByRole('button', { name: 'More' }).click();
    await page
      .getByRole('menuitem', { name: 'People in this channel' })
      .click();
    await page.waitForURL('**?people=1');
    await page
      .getByRole('button', { name: /^(Close|Back)/ })
      .first()
      .click();
    await page.waitForURL(url => !url.search);
    expect(
      'closing them gives the focus back to the menu',
      await comes(() =>
        page.evaluate(
          () => document.activeElement?.closest('.conversation-more') !== null
        )
      )
    );
    await page.close();
  },

  /** The list of moments follows the page, and goes to each of them. */
  async 'follows-the-moments'({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await signedIn(browser, app, width);
      await page.clock.install();
      await page.goto(`${app}${CALL}`);
      await page.getByRole('button', { name: 'Join and talk' }).waitFor();
      await page.clock.runFor(245_000);
      await page.clock.resume();
      if (width < 769) await page.locator('summary').click();
      const moment = page.getByRole('link', { name: /^The fold/ });
      await moment.click();
      const heading = page.getByRole('heading', { name: /^The fold/ });
      expect(
        `a moment clears the head at ${width}px`,
        await comes(() =>
          heading.evaluate(node => {
            const { top } = node.getBoundingClientRect();
            return top >= 60 && top < 200;
          })
        )
      );
      expect(
        `and the focus isn't sent to the page's name at ${width}px`,
        await comes(() =>
          page.evaluate(
            () => document.activeElement?.closest('.record-head') === null
          )
        )
      );
      expect(
        `and is the one marked at ${width}px`,
        await comes(
          async () => (await moment.getAttribute('aria-current')) !== null
        )
      );
      expect(
        `the page is no wider than the window at ${width}px`,
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        )
      );
      await page.close();
    }
  },

  /** Who is in a private call shows outside it, and nothing else does. */
  async 'keeps-a-call-private'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.clock.install();
    // A visit in which nothing is written starts again with each page.
    const during = async path => {
      await page.goto(`${app}${path}`);
      await page.locator('h1, .empty-state').first().waitFor();
      await page.clock.runFor(215_000);
    };
    await during('/app/c/front-desk');
    const title = 'A word before three';
    await page.getByText('Private call').first().waitFor();
    const text = await page.locator('body').innerText();
    expect(
      'the channel has who, and not what',
      text.includes('Yusra') && !text.includes(title)
    );
    expect(
      'and no way in',
      (await page.getByRole('link', { name: 'Go to the call' }).count()) === 0
    );
    await page.keyboard.press('ControlOrMeta+k');
    await page.getByPlaceholder('Find a channel').fill('word before three');
    await page.clock.runFor(500);
    expect(
      'searching finds nothing of it',
      !(await page.getByRole('dialog').innerText()).includes(title)
    );
    await page.keyboard.press('Escape');
    await during('/app/c/front-desk?people=1');
    await page.getByText('In a private call').first().waitFor();
    expect(
      'nor does the column of people',
      !(await page.locator('body').innerText()).includes(title)
    );
    await during('/app/call/between-two');
    await page.getByText('This call is private').waitFor();
    expect(
      'its address says it is private',
      !(await page.content()).includes(title)
    );
    await page.clock.runFor(120_000);
    expect(
      'and still does once it is over',
      (await page.getByText('This call is private').isVisible()) &&
        !(await page.content()).includes(title)
    );
    await page.close();
  },

  /** On a phone the call fills the screen, with buttons for a thumb. */
  async 'holds-a-call-in-one-hand'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390, { reducedMotion: 'reduce' });
    await page.goto(`${app}/app`);
    await page.getByRole('button', { name: 'New call' }).click();
    await page
      .getByRole('alertdialog', { name: 'Knock on someone’s door' })
      .waitFor();
    expect('a button asks for a new call', true);
    await page.keyboard.press('Escape');
    await page.goto(`${app}${CALL}`);
    await page.getByRole('button', { name: 'Join and talk' }).click();
    const tiles = page.locator('.live-call-tile');
    await tiles.first().waitFor();
    const shown = await tiles.count();
    expect('four tiles at most', shown > 1 && shown <= 4, { shown });
    expect(
      'and nothing of the app round it',
      (await page.getByRole('tab', { name: 'Talk' }).count()) +
        (await page.locator('.phone-tabs').count()) ===
        0
    );
    const captions = await page.locator('.live-call-captions').boundingBox();
    const leave = await page
      .getByRole('button', { name: 'Leave' })
      .boundingBox();
    expect(
      'the captions are over large buttons',
      captions.y + captions.height <= leave.y && leave.height >= 44,
      { captions, leave }
    );
    // A button's color still fades, which moves nothing.
    const moving = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(one => 'animationName' in one && one.playState === 'running')
          .length
    );
    expect('nothing moves under reduced motion', moving === 0, { moving });
    await page.getByRole('button', { name: 'Say', exact: true }).click();
    expect(
      'Say opens the box',
      await comes(async () => (await focused(page)) === 'Type what you’d say'),
      await focused(page)
    );
    await page.getByLabel('Type what you’d say').fill('Keep the weight');
    const say = page.getByRole('button', { name: 'Say', exact: true });
    const readOut = page.getByRole('button', { name: 'read out what is said' });
    await readOut.press('Enter');
    await say.click();
    await tiles.first().waitFor();
    await say.click();
    expect(
      'a line half written is still there',
      (await page.getByLabel('Type what you’d say').inputValue()) ===
        'Keep the weight'
    );
    expect(
      'and the words are still read out',
      (await readOut.getAttribute('aria-pressed')) === 'true'
    );
    await page.close();
  },

  /** Nothing runs past the window, whatever its width. */
  async 'fits-the-window'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    for (const width of [320, 390, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const path of [
        '/app',
        HAYWAIN,
        `${HAYWAIN}/wiring`,
        `${HAYWAIN}?people=1`,
        '/app/you',
        CALL,
      ]) {
        await page.goto(`${app}${path}`);
        await page.locator('main h1, main nav, main h2').first().waitFor();
        const over = await page.evaluate(() => [
          document.documentElement.scrollWidth - innerWidth,
          document.documentElement.scrollHeight - innerHeight,
        ]);
        expect(
          `${path} at ${width}px`,
          over.every(one => one <= 0),
          over
        );
      }
    }
    await page.close();
  },
};

/** The forms, the calls and the knocks, which run in WebKit as well. */
const IN_WEBKIT = [
  'makes-a-channel',
  'invites-people',
  'hears-an-answer',
  'joins-with-a-drawing',
  'answers-the-door',
  'keeps-the-way-into-a-call-clear',
  'knocks-on-a-door',
  'leaves-a-record',
  'follows-the-moments',
  'opens-the-people-on-a-phone',
  'keeps-a-call-private',
  'holds-a-call-in-one-hand',
];

export async function run({
  playwright,
  url,
  scenarios = [],
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  for (const type of ['chromium', 'webkit']) {
    const names = Object.keys(SCENARIOS).filter(
      name =>
        (!scenarios.length || scenarios.includes(name)) &&
        (type === 'chromium' || IN_WEBKIT.includes(name))
    );
    if (!names.length) continue;
    const browser = await playwright[type].launch();
    try {
      for (const scenario of names) {
        const expect = (step, ok, found) => {
          const detail = ok || !found ? '' : JSON.stringify(found);
          results.push({ scenario, step: `${type}: ${step}`, ok, detail });
          log(
            `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${type}: ${step}${detail ? ` :: ${detail}` : ''}`
          );
        };
        try {
          await SCENARIOS[scenario]({ browser, app, expect });
        } catch (error) {
          expect('a step threw', false, { error: String(error) });
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
