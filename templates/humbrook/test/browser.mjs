/**
 * Humbrook's app at a phone's, a tablet's and a laptop's width, against a
 * build of the project, by docs/scripts/part-browser-test.mjs (`browser-test
 * humbrook`), signed in as the demo's first account: what a visitor writes
 * and how wide they drag the columns outlast a reload, the ways round the app
 * go where they say and take the focus along, a call can be asked in, joined
 * and knocked for, and leaves a record whose decisions a person confirms, a
 * call is planned for an hour that suits, the big room is run and sat in, and
 * no page runs past the window. All run in Chromium, and those in IN_WEBKIT in
 * WebKit too.
 *
 * The runner hands in Playwright and the build.
 */
/* global document, innerHeight, innerWidth, scrollTo, window, HTMLImageElement, getComputedStyle */
import { mockAnswers } from '../../_blocks/auth-kit/test/mock.mjs';

const HAYWAIN = '/app/c/haywain';
const CALL = '/app/call/label-proof';
const BIG_ROOM = '/app/call/dealer-questions';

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

/** A page some seconds into the visit, on a clock that the scenario moves. */
async function secondsIn(browser, app, width, path, seconds) {
  const page = await signedIn(browser, app, width);
  await page.clock.install();
  await page.goto(`${app}${path}`);
  await page.locator('h1').first().waitFor();
  await page.clock.runFor(seconds * 1000);
  return page;
}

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

/** Picks people by their first names in a form's Who. */
async function pickWho(page, names) {
  const who = page.getByRole('combobox', { name: 'Who' });
  for (const name of names) {
    await who.fill(name);
    await page
      .getByRole('option', { name: new RegExp(name) })
      .first()
      .click();
  }
  await page.keyboard.press('Escape');
}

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
    const title = 'Who brings the tent';
    await page.goto(`${app}/app/agenda/plan`);
    await page.getByLabel('What it’s about').fill(title);
    await pickWho(page, ['Mabry']);
    await page
      .getByRole('combobox', { name: 'Channel' })
      .selectOption('Autumn show');
    await page.getByRole('button', { name: 'Put it on the agenda' }).click();
    await page.getByRole('heading', { name: title, level: 1 }).waitFor();
    await page.goto(`${app}/app/c/autumn-show`);
    await said(page, title).waitFor();
    expect('a call planned in it is told there', true);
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

  /** What waits is answered where it stands, and the count goes down. */
  async 'answers-what-waits'({ browser, app, expect }) {
    for (const width of [390, 1440]) {
      const page = await signedIn(browser, app, width);
      await page.goto(`${app}/`);
      await page
        .getByRole('heading', { name: 'Needs you', level: 1 })
        .waitFor();
      const needs = page.locator('.needs > li');
      expect(
        `about five things wait at ${width}px`,
        (await needs.count()) === 5,
        await needs.count()
      );
      await page.getByRole('button', { name: 'Rack empty' }).click();
      const row = needs.filter({ hasText: 'You told Edda: Rack empty' });
      await row.waitFor();
      expect(
        `the answer has the focus at ${width}px`,
        await comes(() => row.evaluate(one => one === document.activeElement))
      );
      expect(
        `and one thing fewer waits at ${width}px`,
        await page.getByText('Four things wait on you').first().isVisible()
      );
      const other = needs.filter({ hasText: 'masked the head badge' });
      await other.getByRole('button', { name: 'In your words' }).click();
      // Typed straight after, with no wait for the box.
      await page.keyboard.type('Lower it by a finger');
      const words = other.getByPlaceholder('Write to Mabry');
      expect(
        `the box has the focus, and every key, at ${width}px`,
        await words.evaluate(
          one =>
            one === document.activeElement &&
            one.value === 'Lower it by a finger'
        )
      );
      await page.keyboard.press('Enter');
      await needs.filter({ hasText: 'You told Mabry: Lower it' }).waitFor();
      await page.reload();
      await row.waitFor();
      expect(
        `the answers are kept at ${width}px`,
        await page.getByText('Three things wait on you').first().isVisible()
      );
      await page.goto(`${app}/app/d/joss`);
      const box = page.getByPlaceholder('Write to Joss');
      await box.fill('When would five minutes suit you?');
      await page.keyboard.press('Enter');
      await page.goto(`${app}/app/needs-you`);
      await row.waitFor();
      expect(
        `a message about something else answers nothing at ${width}px`,
        await page.getByText('Three things wait on you').first().isVisible()
      );
      await row.getByRole('link').click();
      await said(page, 'Empty. I want them to see').waitFor();
      expect(
        `it stands as a reply, and Edda takes it from there at ${width}px`,
        await comes(
          async () => (await said(page, 'Empty it is').count()) === 1,
          25
        )
      );
      await page.close();
    }
  },

  /** Each note leads to what it came from, and the channels can be read. */
  async 'catches-up'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}/app/needs-you`);
    const links = page.locator('.catch-up-from');
    await links.first().waitFor();
    const count = await links.count();
    expect('every channel with news has a note', count >= 7, count);
    for (let k = 0; k < count; k += 1) {
      const link = links.nth(k);
      const href = new URL(await link.getAttribute('href'), app);
      const source = href.searchParams.get('message');
      const note = await link.innerText();
      await link.click();
      const shown = page.locator('.message-feed-entry.is-shown');
      const found =
        Boolean(source) &&
        (await comes(
          async () =>
            (await shown.count()) === 1 &&
            (await shown.getAttribute('data-message')) === source &&
            (await shown.innerText()).includes(note.split(', ')[1])
        ));
      if (!found) expect(`note ${k} leads to its message`, false, page.url());
      await page.goBack();
      await links.first().waitFor();
    }
    expect('and each note leads to its message', true);
    await page.getByRole('button', { name: 'Mark all read' }).click();
    await page.getByText('All read').waitFor();
    expect(
      'nothing in the list is unread',
      await comes(
        async () =>
          !(await page.locator('.app-frame-nav').innerText()).includes('@')
      )
    );
    await page.close();
  },

  /** A post and a picture go up, are answered under it, and are kept. */
  async 'puts-up-news'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 820);
    await page.goto(`${app}/app/noticeboard`);
    const box = page.getByPlaceholder('Something for the whole team');
    await box.waitFor();
    expect(
      'it says who will see it',
      await page
        .getByText('All 8 of Marrowby will see it, no guests')
        .isVisible()
    );
    await page.getByRole('button', { name: 'Put it up' }).click();
    await page.getByText('Write something, or add a picture.').waitFor();
    const files = page.locator('input[type="file"]');
    await files.setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not a picture'),
    });
    await page.getByText('can’t be read as a picture').waitFor();
    expect('what can’t go up says why', true);
    // A picture of its own, far larger than what is kept.
    const large = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 2400;
      canvas.height = 1600;
      const paint = canvas.getContext('2d');
      for (let k = 0; k < 3000; k += 1) {
        paint.fillStyle = `hsl(${(k * 47) % 360} 60% 50%)`;
        paint.fillRect((k * 389) % 2400, (k * 211) % 1600, 90, 60);
      }
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await files.setInputFiles({
      name: 'page-one.png',
      mimeType: 'image/png',
      buffer: Buffer.from(large, 'base64'),
    });
    const shows = page.getByLabel('What it shows');
    await shows.fill('Something else');
    // Sent before the picture has been made small, it waits for it.
    await page.evaluate(() => {
      const draw = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = async function () {
        await new Promise(done => setTimeout(done, 1000));
        return draw.call(this);
      };
    });
    const takeOff = page.getByRole('button', { name: 'Take the picture off' });
    await files.setInputFiles({
      name: 'page-two.png',
      mimeType: 'image/png',
      buffer: Buffer.from(large, 'base64'),
    });
    await takeOff.click();
    await page.waitForTimeout(2000);
    expect(
      'taken off, a picture on its way to replace it stays off too',
      (await takeOff.count()) === 0
    );
    await files.setInputFiles({
      name: 'page-one.png',
      mimeType: 'image/png',
      buffer: Buffer.from(large, 'base64'),
    });
    await box.fill('The dealer pack is three pages. This is page one.');
    await page
      .getByRole('button', { name: 'Put it up' })
      .click({ force: true });
    await shows.waitFor();
    expect(
      'a post waits for its picture, which has no other’s words',
      (await shows.inputValue()) === '' &&
        (await box.inputValue()).includes('page one')
    );
    await shows.fill('Page one of the pack');
    await box.fill('The dealer pack is three pages. This is page one.');
    await page.getByRole('button', { name: 'Put it up' }).click();
    const post = page.locator('.board-post').first();
    await post.getByText('This is page one').waitFor();
    const picture = post.getByRole('img', { name: 'Page one of the pack' });
    expect('the picture goes up with it', await picture.isVisible());
    expect(
      'the team answers under the post',
      await comes(
        async () => (await post.locator('.board-replies').count()) === 1,
        25
      )
    );
    const greers = page.locator('.board-post').filter({ hasText: 'lift the' });
    const party = greers.getByRole('button', { pressed: true });
    const pick = async () => {
      await greers.getByRole('button', { name: 'Add a reaction' }).click();
      await page.getByPlaceholder(/emoji/i).fill('party');
      await page.keyboard.press('Enter');
    };
    await pick();
    await party.waitFor();
    await pick();
    await page.waitForTimeout(300);
    expect('picking an emoji again keeps it', (await party.count()) === 1);
    await page.reload();
    await post.getByText('This is page one').waitFor();
    expect(
      'what was there already isn’t read out as news',
      !(await comes(() => page.getByText(/replied to .+ post\./).count(), 2))
    );
    expect('both are kept', await picture.isVisible());
    const size = await page.evaluate(
      () =>
        Object.entries(localStorage).find(([key]) =>
          key.startsWith('humbrook:visit:')
        )[1].length
    );
    expect('the picture is made small', size < 200_000, size);
    await page.evaluate(() => {
      for (let size = 2_000_000; size >= 1; size = Math.floor(size / 2))
        try {
          for (let k = 0; k < 9; k += 1)
            localStorage.setItem(`full-${size}-${k}`, 'x'.repeat(size));
        } catch {
          // That much no longer fits.
        }
    });
    await files.setInputFiles({
      name: 'page-two.png',
      mimeType: 'image/png',
      buffer: Buffer.from(large, 'base64'),
    });
    expect(
      'a full browser turns the next picture away in words',
      await comes(() => page.getByText('no room left to keep').isVisible())
    );
    await box.fill('In words, then');
    await page.getByRole('button', { name: 'Put it up' }).click();
    await page.getByText('In words, then').first().waitFor();
    expect(
      'and a post it can’t keep says so',
      await comes(() => page.getByText('can’t keep what you write').isVisible())
    );
    await page.close();
  },

  /** Other words find it, in a call too, and only once it has been said. */
  async 'finds-it-in-other-words'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}/app/d/mabry`);
    await said(page, 'Fourteen it is.').waitFor();
    await page.keyboard.press('ControlOrMeta+k');
    await page.getByPlaceholder('Find a channel').fill('how heavy is it');
    await page.getByRole('option', { name: /Search everything/ }).click();
    const hits = page.locator('.hits .hit');
    await hits.first().waitFor();
    const calls = page.getByRole('radio', { name: /^Said in calls/ });
    const count = async () => Number((await calls.innerText()).match(/\d+/)[0]);
    const before = await count();
    // Two in the live call, and one in Monday's.
    expect('the call is searched as far as it has gone', before === 3, before);
    expect(
      'and again as more is said',
      await comes(async () => (await count()) > before, 45)
    );
    await calls.click();
    const line = hits.filter({ hasText: 'It goes muddy below six points' });
    await line.click();
    const shown = page.locator('.is-spoken.is-shown');
    await shown.waitFor();
    expect(
      'it opens the call at the sentence',
      await comes(() =>
        shown.evaluate(one => {
          const { top, bottom } = one.getBoundingClientRect();
          return (
            one.textContent.includes('muddy') && top > 0 && bottom < innerHeight
          );
        })
      )
    );
    await page.goBack();
    await hits.first().waitFor();
    const search = page.getByPlaceholder('What was it about?');
    expect(
      'Back is the same search',
      (await search.inputValue()) === 'how heavy is it' &&
        (await calls.getAttribute('aria-checked')) === 'true'
    );
    await page.getByRole('radio', { name: /^Everything/ }).click();
    await search.fill('ginger biscits');
    expect(
      'a letter wrong still finds it',
      await comes(
        async () => (await hits.filter({ hasText: 'biscuit' }).count()) > 0
      )
    );
    await search.fill('label');
    await page.waitForURL(/q=label/);
    await page.setViewportSize({ width: 1280, height: 500 });
    const room = page.locator('.team-page-room');
    await hits.last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const left = await room.evaluate(one => one.scrollTop);
    await hits.last().click();
    await page.locator('.hits').waitFor({ state: 'detached' });
    await page.goBack();
    await hits.first().waitFor();
    await page.waitForTimeout(200);
    const back = await room.evaluate(one => one.scrollTop);
    expect(
      'Back is where the page was left',
      left > 50 && Math.abs(back - left) < 5,
      [left, back]
    );
    await page.setViewportSize({ width: 1280, height: 720 });
    const all = await hits.count();
    const from = page.getByPlaceholder('Anyone');
    await from.fill('Greer');
    await page.getByRole('option', { name: 'Greer', exact: true }).click();
    expect(
      'a person narrows it',
      await comes(async () => {
        const found = await hits.allInnerTexts();
        return (
          found.length > 0 &&
          found.length < all &&
          found.every(one => one.includes('Greer'))
        );
      }),
      await hits.allInnerTexts()
    );
    // Picked at once, before the address has followed what was typed.
    await search.fill('');
    await page.waitForURL(url => !url.searchParams.get('q'));
    await search.pressSequentially('gre');
    await page.getByRole('option', { name: /Greer Renwick/ }).click();
    await page.waitForURL('**/app/d/greer');
    await page.goBack();
    expect(
      'Back from a place picked under the box is what was typed',
      await comes(async () => (await search.inputValue()) === 'gre'),
      await search.inputValue()
    );
    await page.close();
  },

  /** The tree narrows the files, and each opens where it was shared. */
  async 'browses-files'({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await signedIn(browser, app, width);
      await page.goto(`${app}/app/files`);
      const rows = page.locator('.hits .hit');
      await rows.first().waitFor();
      if (width === 390)
        await page.getByRole('button', { name: 'Choose where' }).click();
      const tree = page.getByRole('tree');
      await tree.getByText('Haywain launch').click();
      await tree.getByText('Documents').last().click();
      if (width === 390)
        await page.getByRole('button', { name: /^Show \d+ file/ }).click();
      await page
        .getByRole('heading', { name: /^Haywain launch, documents/ })
        .waitFor();
      const found = await rows.allInnerTexts();
      expect(
        `only that channel’s documents are left at ${width}px`,
        found.length === 2 && found.every(one => one.includes('.pdf')),
        found
      );
      await rows.filter({ hasText: 'haywain-wiring.pdf' }).click();
      expect(
        `a file opens at its message at ${width}px`,
        await comes(
          async () =>
            (await page
              .locator('.message-feed-entry.is-shown')
              .filter({ hasText: 'haywain-wiring.pdf' })
              .count()) === 1
        )
      );
      // Opened at once, before the address has followed the choice.
      await page.goBack();
      await rows.first().waitFor();
      if (width !== 390) {
        await tree.getByText('Orders', { exact: true }).click();
        await page.getByPlaceholder('Find a file').fill('week');
        await page
          .getByRole('combobox', { name: 'Order' })
          .selectOption('name');
        await rows.filter({ hasText: 'orders-week-2.csv' }).click();
        await page.locator('.message-feed-entry.is-shown').waitFor();
        await page.goBack();
        await rows.first().waitFor();
      }
      const name = width === 390 ? /^Haywain launch, documents/ : /^Orders/;
      expect(
        `Back is the files as they were at ${width}px`,
        await comes(
          () => page.getByRole('heading', { name, level: 2 }).isVisible(),
          2
        )
      );
      if (width !== 390)
        expect(
          'with the name and the order asked for',
          (await page.getByPlaceholder('Find a file').inputValue()) ===
            'week' &&
            (await page
              .getByRole('combobox', { name: 'Order' })
              .inputValue()) === 'name'
        );
      await page.close();
    }
  },

  /** Pressed right after a choice, with the answer slow, it still opens. */
  async 'opens-a-file-at-once'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}/app/files`);
    const rows = page.locator('.hits .hit');
    await rows.first().waitFor();
    await page.evaluate(() => {
      const { fetch } = window;
      window.fetch = async (...asked) => {
        await new Promise(resolve => setTimeout(resolve, 800));
        return fetch(...asked);
      };
      // Both in one go, sooner than the address follows the choice.
      const tree = document.querySelector('[role=tree]');
      [...tree.querySelectorAll('*')]
        .filter(one => one.childElementCount === 0)
        .find(one => one.textContent === 'Orders')
        .click();
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() =>
          [...document.querySelectorAll('.hits .hit a, .hits a.hit')]
            .find(one =>
              one.closest('.hit').textContent.includes('orders-week-2')
            )
            .click()
        )
      );
    });
    expect(
      'a file pressed right after a choice opens',
      await comes(
        async () =>
          (await page.locator('.message-feed-entry.is-shown').count()) > 0
      ),
      page.url()
    );
    await page.goBack();
    expect(
      'and Back is the choice',
      await comes(() =>
        page.getByRole('heading', { name: /^Orders/, level: 2 }).isVisible()
      )
    );
    await rows.first().waitFor();
    // The list beside the page is no link of the page's own.
    await page.evaluate(() => {
      const tree = document.querySelector('[role=tree]');
      [...tree.querySelectorAll('*')]
        .filter(one => one.childElementCount === 0)
        .find(one => one.textContent === 'Haywain launch')
        .click();
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() =>
          document.querySelector('.app-frame-nav a[href$="/c/paint"]').click()
        )
      );
    });
    expect(
      'and so does a channel from the list',
      await comes(() => new URL(page.url()).pathname.endsWith('/c/paint')),
      page.url()
    );
    await page.close();
  },

  /** The team sees no more of a visitor than they choose, and it's kept. */
  async 'shows-what-you-choose'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.goto(`${app}/app/people`);
    const card = page.getByRole('region', {
      name: 'What the team sees of you',
    });
    await card.waitFor();
    const seen = () => card.getByRole('status').innerText();
    expect(
      'only that they’re around',
      (await seen()) === 'Around',
      await seen()
    );
    await card.getByText('Say what I’m doing').click();
    expect(
      'until they say more',
      await comes(async () => (await seen()) === 'In the studio')
    );
    await card.getByRole('radio', { name: 'Heads down' }).click();
    await page.reload();
    expect(
      'and it is kept',
      await comes(async () => (await seen()) === 'Heads down')
    );
    await page.getByRole('link', { name: 'Ask when they’re back' }).click();
    const box = page.getByPlaceholder('Write to Edda');
    expect(
      'asking opens a message, begun and not sent',
      await comes(async () =>
        (await box.inputValue()).startsWith('When are you back')
      )
    );
    await page.close();
  },

  /** The quiet buttons show the focus too, in light and in dark. */
  async 'shows-the-focus'({ browser, app, expect }) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await signedIn(browser, app, 1280, { colorScheme });
      for (const [where, what] of [
        ['needs-you', '.need .soft-choice'],
        ['noticeboard', '.board-reply'],
        ['people', ".pills .button[aria-checked='true']"],
      ]) {
        await page.goto(`${app}/app/${where}`);
        const button = page.locator(what).first();
        await button.waitFor();
        const looks = () =>
          button.evaluate(one => {
            const { boxShadow, borderColor } = getComputedStyle(one);
            return [boxShadow, borderColor];
          });
        const before = await looks();
        await page.keyboard.press('Tab');
        await button.focus();
        await page.waitForTimeout(400);
        const after = await looks();
        expect(
          `${what} in ${colorScheme}`,
          after[0] !== 'none' && after[1] !== before[1],
          [before, after]
        );
      }
      await page.close();
    }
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
    await page.goto(`${app}${HAYWAIN}`);
    await page.getByRole('button', { name: 'People in this channel' }).click();
    const me = page
      .getByRole('region', { name: 'People in this channel' })
      .getByRole('link', { name: '(you)' });
    expect(
      'the channel’s people say you’re in its call',
      await comes(async () =>
        (await me.innerText()).includes('Talking in the call')
      ),
      await me.innerText()
    );
    await page.goto(`${app}${CALL}`);
    await mine.waitFor();
    await page.getByRole('button', { name: 'Leave' }).click();
    await page.waitForURL(`**${HAYWAIN}`);
    await page.close();
  },

  /** Each answer to a knock leads somewhere. */
  async 'answers-the-door'({ browser, app, expect }) {
    const knockAt = (path, seconds) =>
      secondsIn(browser, app, 1280, path, seconds);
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
    // Frames has a call of its own that is over.
    const ended = page
      .locator('.message-feed-ended')
      .filter({ hasText: 'check the teal with me' });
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
    await page.goto(`${app}/app/search?q=picking+up`);
    await page
      .locator('.hits .hit', { hasText: 'Said in a call' })
      .filter({ hasText: 'Thanks for picking up. I’ve got' })
      .click();
    expect(
      'and a search finds them',
      await comes(
        async () => (await page.locator('.is-spoken.is-shown').count()) === 1
      ),
      page.url()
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

  /** A knock waits in Needs you too, and one answer settles it in both. */
  async 'answers-a-knock-from-needs-you'({ browser, app, expect }) {
    const card = page =>
      page.getByRole('region', { name: 'Mabry is knocking' });
    const row = page =>
      page.locator('.needs > li').filter({ hasText: 'check the teal with me' });
    const isSettled = page =>
      comes(
        async () =>
          (await card(page).count()) + (await row(page).count()) === 0 &&
          (await page.getByText('Five things wait on you').first().isVisible())
      );
    for (const width of [390, 1440]) {
      const open = seconds =>
        secondsIn(browser, app, width, '/app/needs-you', seconds);
      let page = await open(30);
      expect(
        `nobody knocks at first at ${width}px`,
        (await row(page).count()) === 0 &&
          (await page.getByText('Five things wait on you').first().isVisible())
      );
      await page.clock.runFor(12_000);
      await row(page).waitFor();
      expect(
        `a knock is one more thing that waits at ${width}px`,
        await page.getByText('Six things wait on you').first().isVisible()
      );
      expect(
        `and the door shows it too at ${width}px`,
        (await card(page).count()) === 1
      );
      await row(page).getByRole('button', { name: 'In 10 min' }).click();
      expect(
        `an answer in the list settles the door at ${width}px`,
        await isSettled(page)
      );
      expect(
        `and the focus goes to the page’s name at ${width}px`,
        await comes(async () => (await focused(page)) === 'Needs you'),
        await focused(page)
      );
      await page.clock.runFor(601_000);
      expect(
        `and it's back in the list ten minutes on at ${width}px`,
        await comes(async () => (await row(page).count()) === 1)
      );
      await page.close();

      page = await open(42);
      await card(page).getByRole('button', { name: 'In 10 min' }).click();
      expect(
        `an answer at the door settles the list at ${width}px`,
        await isSettled(page)
      );
      await page.close();

      page = await open(42);
      await row(page).getByRole('button', { name: 'In writing' }).click();
      await page.waitForURL('**/app/d/mabry');
      expect(
        `in writing opens the box from the list at ${width}px`,
        await comes(async () => (await focused(page)) === 'Write to Mabry'),
        await focused(page)
      );
      await page.close();

      page = await open(42);
      await row(page).getByRole('button', { name: 'Now' }).click();
      await page.waitForURL('**/app/call/teal');
      await page
        .locator('.live-call')
        .getByText('Only the two of you can read it')
        .waitFor();
      expect(`now opens the call from the list at ${width}px`, true);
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

  /** What a call decided counts once a person says so, and can be taken back. */
  async 'leaves-a-record'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.clock.install();
    await page.goto(`${app}/app/c/paint`);
    await page.getByRole('heading', { name: 'Paint and labels' }).waitFor();
    await page.clock.runFor(245_000);
    await page.clock.resume();
    await page.getByRole('link', { name: /^Haywain launch/ }).click();
    // Monday's call is above it.
    const entry = page.locator('.message-feed-ended').last();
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

  /** Nothing runs past the window, whatever its width. */
  async 'fits-the-window'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    for (const width of [320, 390, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const path of [
        '/app',
        '/app/needs-you',
        '/app/noticeboard',
        '/app/search?q=label',
        '/app/files',
        '/app/people',
        HAYWAIN,
        `${HAYWAIN}/wiring`,
        `${HAYWAIN}?people=1`,
        '/app/you',
        CALL,
      ]) {
        await page.goto(`${app}${path}`);
        await page.locator('main h1, main nav, main h2').first().waitFor();
        // A folded list longer than the window scrolls with the document, and
        // the page beside it stands still.
        const over = await page.evaluate(() => {
          const { scrollWidth, scrollHeight } = document.documentElement;
          scrollTo(0, scrollHeight);
          const main = document.querySelector('main');
          const { top, bottom } = (
            main.querySelector(
              '.panes, .conversation, .page-frame, .talk, .live-call'
            ) ?? main
          ).getBoundingClientRect();
          const isLong =
            document.querySelector('.app-frame-nav')?.offsetHeight ===
            scrollHeight;
          return [
            scrollWidth - innerWidth,
            isLong ? 0 : scrollHeight - innerHeight,
            Math.abs(top),
            Math.abs(bottom - innerHeight),
          ];
        });
        expect(
          `${path} at ${width}px`,
          over.every(one => one <= 0),
          over
        );
      }
    }
    await page.close();
  },

  /** A call planned at a time that suits everyone is on the agenda and in its channel. */
  async 'plans-a-call'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    await page.goto(`${app}/app/agenda`);
    await page.getByRole('link', { name: 'Plan a call' }).first().click();
    await page.getByRole('button', { name: 'Put it on the agenda' }).click();
    expect(
      'without a reason it isn’t sent',
      page.url().endsWith('/app/agenda/plan')
    );
    const day = page.getByLabel('Day', { exact: true });
    await day.focus();
    for (let tabs = 0; tabs < 6; tabs += 1) await page.keyboard.press('Tab');
    expect(
      'the Tab key goes past the day, and its calendar stays shut',
      (await page.getByRole('grid').count()) === 0
    );
    await day.click();
    expect(
      'a press opens it',
      await comes(async () => (await page.getByRole('grid').count()) === 1)
    );
    await page.keyboard.press('Escape');
    await page.getByLabel('What it’s about').fill('Launch day, hour by hour');
    await pickWho(page, ['Greer', 'Perrin', 'Yusra', 'Joss']);
    const times = page.getByRole('radiogroup', {
      name: 'Times that could work',
    });
    const found = await times.innerText();
    expect(
      'the times are in both time zones',
      /1:30 PM Corrow\s+10:30 AM Saltern Bay/.test(found) &&
        /3:00 PM Corrow\s+12:00 PM Saltern Bay/.test(found),
      found
    );
    await page.getByRole('button', { name: 'Put it on the agenda' }).click();
    await page
      .getByRole('heading', { name: 'Launch day, hour by hour', level: 1 })
      .waitFor();
    await page.getByRole('link', { name: 'Haywain launch' }).last().click();
    const message = said(page, 'Launch day, hour by hour');
    await message.first().waitFor();
    expect(
      'its channel has it, with both times',
      /1:30 PM Corrow\s+10:30 AM Saltern Bay/.test(
        await message.first().innerText()
      )
    );
    await page.goto(`${app}/app/agenda`);
    const event = page
      .locator('.agenda-week')
      .getByRole('button', { name: /Launch day, hour by hour/ });
    await event.waitFor();
    expect('and so has the agenda, after a reload', true);
    await event.click();
    await page.getByRole('button', { name: 'Call it off' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Call it off' })
      .click();
    await page.getByRole('heading', { name: 'This call is off' }).waitFor();
    await page.goto(`${app}/app/agenda`);
    await page.locator('.agenda-week').getByText('Dealer').first().waitFor();
    expect(
      'called off, it’s gone from the agenda',
      (await event.count()) === 0
    );
    await page.close();
  },

  /** One for a few people is read, and found, by them alone, in the call. */
  async 'plans-a-private-call'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    const put = async title => {
      await page.goto(`${app}/app/agenda/plan`);
      await page.getByLabel('What it’s about').fill(title);
      await pickWho(page, ['Perrin', 'Joss']);
      await page.getByText(/^Only the three of you$/).click();
      await page.getByRole('button', { name: 'Put it on the agenda' }).click();
      await page.getByRole('heading', { name: title, level: 1 }).waitFor();
    };
    await page.goto(`${app}/app/agenda`);
    await page.getByRole('button', { name: 'Pause the team' }).click();
    await put('The price, once more');
    await put('The crates, once more');
    await page.goto(`${app}/app/agenda`);
    const planned = name =>
      page.locator('.agenda-week').getByRole('button', { name });
    await planned(/The crates/).waitFor();
    expect(
      'two planned while the team is paused are both there',
      (await planned(/The price/).count()) === 1
    );
    await planned(/The price/).click();
    await page.getByRole('button', { name: /^Play/ }).click();
    await page.getByRole('button', { name: 'Start it now' }).click();
    await page.getByText('You see the call, and your name').waitFor();
    await page.getByText('Read along', { exact: true }).first().click();
    await page
      .getByRole('button', { name: /read along/i })
      .last()
      .click();
    const ask = page.getByPlaceholder('Ask something in the call');
    await ask.fill('Does the price hold until spring?');
    await page.keyboard.press('Enter');
    expect(
      'whoever reads along stays with its words',
      await comes(
        async () =>
          (await page
            .locator('.call-words')
            .getByText('Does the price hold until spring?')
            .count()) > 0
      )
    );
    await page.goto(
      `${app}/app/search?q=${encodeURIComponent('hold until spring')}`
    );
    await page
      .getByRole('link', { name: /Does the price hold until spring/ })
      .first()
      .click();
    expect(
      'a search for what was typed opens the call',
      await comes(async () => page.url().includes('/app/call/plan-'))
    );
    await page.close();
  },

  /** Two can't talk in two calls, so the room waits, and says for whom. */
  async 'waits-for-a-host'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await page.clock.install();
    await page.goto(`${app}/app/c/paint`);
    await page.locator('h1').first().waitFor();
    await page.clock.runFor(42_000);
    await page
      .getByRole('region', { name: 'Mabry is knocking' })
      .getByRole('button', { name: 'Now' })
      .click();
    await page.waitForURL('**/app/call/teal');
    await page.goto(`${app}${BIG_ROOM}`);
    const start = page.getByRole('button', { name: 'Start early' });
    await start.click();
    await page.getByText(/as soon as Mabry’s other call is over/).waitFor();
    expect('the button has done its work', await start.isDisabled());
    await page.clock.runFor(240_000);
    expect(
      'it opens once that call is over',
      await comes(
        async () =>
          (await page.getByRole('region', { name: 'On the stage' }).count()) > 0
      )
    );
    await page.close();
  },

  /** What the dealers said stands under their names once it's over. */
  async 'names-the-dealers'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    await page.clock.install();
    await page.goto(`${app}${BIG_ROOM}`);
    await page.getByRole('button', { name: 'Start early' }).click();
    const end = page.getByRole('button', { name: 'End it for everyone' });
    await end.waitFor();
    await page.clock.runFor(180_000);
    await end.click();
    await page.getByRole('button', { name: 'End the call' }).click();
    await page.clock.runFor(1000);
    const record = page.locator('.record-words');
    await record.getByText('Is there a second color at launch?').waitFor();
    const words = await record.innerText();
    expect('by name', /Maren said/.test(words) && !/A guest said/.test(words));
    await page.close();
  },

  /** The clock the agenda is on moves its hours, and never the calls. */
  async 'reads-both-clocks'({ browser, app, expect }) {
    // Somebody's own clock, in a third place, changes nothing.
    const page = await signedIn(browser, app, 1440, {
      timezoneId: 'Asia/Tokyo',
    });
    await page.goto(`${app}/app/agenda`);
    const event = page
      .locator('.agenda-week')
      .getByRole('button', { name: /Dealer questions/ });
    const name = () =>
      event.evaluate(one => one.getAttribute('aria-label') ?? one.textContent);
    await event.waitFor();
    const corrow = await name();
    await page.getByRole('radio', { name: 'Saltern Bay time' }).click();
    expect(
      'two in Corrow is eleven in Saltern Bay',
      /2:00/.test(corrow) &&
        (await comes(async () => /11:00/.test(await name()))),
      [corrow, await name()]
    );
    await page.close();
  },

  /** Nobody's hour suits, so the team is asked, and the best day is planned. */
  async 'asks-which-day'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    await page.goto(`${app}/app/agenda/ask`);
    await page.getByLabel('What it’s about').fill('Photo day for the Haywain');
    await pickWho(page, ['Greer', 'Mabry', 'Edda', 'Ludo']);
    for (const day of ['14', '18', '19'])
      await page
        .locator('.plan-fields')
        .getByText(day, { exact: true })
        .first()
        .click();
    await page.getByRole('button', { name: 'Ask them' }).click();
    const row = name =>
      page.getByRole('row').filter({ hasText: name }).first().innerText();
    await page.getByRole('row').filter({ hasText: 'Greer' }).waitFor();
    expect('nobody has said at first', /Not yet/.test(await row('Greer')));
    expect(
      'then an answer comes, in words as well as marks',
      await comes(async () => /Can’t/.test(await row('Greer')), 15)
    );
    expect(
      'it says where Edda is, whatever call she’s in',
      await page.getByText(/^Edda: on a train until 3:00 PM/).isVisible()
    );
    await page.getByRole('button', { name: 'Nudge Edda' }).click();
    expect(
      'a nudge brings the one who’s away',
      await comes(async () => !/Not yet/.test(await row('Edda')), 20),
      await row('Edda')
    );
    const plan = page.getByRole('link', {
      name: /^Plan it for Monday the 18th/,
    });
    await plan.waitFor({ timeout: 20000 });
    await plan.click();
    expect(
      'the day most can come is ready to plan',
      (await page.getByLabel('What it’s about').inputValue()) ===
        'Photo day for the Haywain' &&
        /Monday at 1:00 PM/.test(await page.locator('main').innerText())
    );
    await page.close();
  },

  /** A host opens the big room, brings someone up, mutes, splits it and ends it. */
  async 'hosts-the-big-room'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1440);
    await page.goto(`${app}${BIG_ROOM}`);
    await page.getByRole('button', { name: 'Start early' }).click();
    const stage = page.getByRole('region', { name: 'On the stage' });
    await stage.getByText('Host, you').waitFor();
    expect('a host comes in on the stage', true);
    await page
      .getByRole('button', { name: 'Bring up Rowan' })
      .click({ timeout: 20000 });
    expect(
      'the focus goes to the list as the button goes',
      await comes(async () => (await focused(page)) === 'Hands up', 2),
      await focused(page)
    );
    await page
      .locator('.live-call-tile[data-person=rowan]')
      .waitFor({ timeout: 20000 });
    expect('who is asked up comes up', true);
    await stage.getByRole('button', { name: 'Mute Joss' }).click();
    await stage.getByText('Muted').waitFor();
    expect(
      'someone muted can’t be unmuted by a host',
      (await page.getByRole('button', { name: /Unmute/ }).count()) === 0
    );
    await page.getByRole('button', { name: 'Split into groups' }).click();
    await page.getByRole('button', { name: 'Split the room' }).click();
    await page
      .getByRole('heading', { name: /^Three groups, back together/ })
      .waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'Go to your group' }).click();
    await page.getByText(/There you are/).waitFor({ timeout: 20000 });
    await page.getByLabel('Type what you’d say').fill('Two weeks from order.');
    await page.keyboard.press('Enter');
    await page.getByText('Two weeks from order.').waitFor();
    await page.getByRole('button', { name: 'Leave the group' }).click();
    await page.getByRole('button', { name: 'Bring everyone back' }).click();
    await page
      .getByRole('button', { name: 'End it for everyone' })
      .waitFor({ timeout: 20000 });
    await page.getByRole('radio', { name: 'Words so far' }).click();
    expect(
      'what was said in a group stays there',
      !(await page.locator('.call-words').first().innerText()).includes(
        'Two weeks from order.'
      )
    );
    await page.getByRole('radio', { name: 'Running it' }).click();
    await page.getByRole('button', { name: 'End it for everyone' }).click();
    await page.getByRole('button', { name: 'End the call' }).click();
    await page
      .getByText(/^Ended/)
      .or(page.getByRole('heading', { name: 'Dealer questions' }))
      .first()
      .waitFor();
    expect(
      'it ends, and leaves its record',
      await comes(async () => (await stage.count()) === 0)
    );
    await page.close();
  },

  /** Someone in the audience asks, puts a hand up and is called on. */
  async 'sits-in-the-audience'({ browser, app, expect }) {
    for (const width of [1440, 390]) {
      const page = await signedIn(browser, app, width);
      await page.goto(`${app}${BIG_ROOM}`);
      await page.getByRole('button', { name: 'Start early' }).click();
      if (width === 390)
        await page.getByRole('button', { name: /^Hands/ }).click();
      await page.getByRole('button', { name: 'Sit in the audience' }).click();
      const audience = page.locator('.audience');
      await audience.getByText('You', { exact: true }).waitFor();
      expect(
        `a seat shows you in the audience at ${width}`,
        (await page
          .getByRole('button', { name: /^(Mute|Bring up)/ })
          .count()) === 0
      );
      await page.getByRole('button', { name: /^(Raise hand|Hand)$/ }).click();
      await page
        .getByRole('button', { name: 'Go up' })
        .click({ timeout: 90000 });
      await page.locator('.live-call-tile[data-person=casey]').waitFor();
      expect(`a hand leads to the stage at ${width}`, true);
      await page.close();
    }
  },

  /** No page of the agenda runs past the window, and each is read at any width. */
  async 'fits-the-agenda'({ browser, app, expect }) {
    for (const width of [1440, 820, 390, 320]) {
      const page = await signedIn(browser, app, width);
      for (const to of [
        'agenda',
        'agenda/plan',
        'agenda/ask',
        'call/dealer-questions',
      ]) {
        await page.goto(`${app}/app/${to}`);
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        await page.waitForTimeout(300);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth
        );
        expect(`${to} fits ${width}`, over <= 0, over);
      }
      await page.goto(`${app}/app/agenda`);
      await page.locator('.agenda-week, .agenda-strip').first().waitFor();
      const isWeek = (await page.locator('.agenda-week').count()) > 0;
      expect(
        `a day at a time below a laptop's width, at ${width}`,
        isWeek === width > 1023
      );
      await page.close();
    }
  },
};

/** The pages beside the channels, the forms and the calls, which WebKit runs too. */
const IN_WEBKIT = [
  'plans-a-call',
  'plans-a-private-call',
  'waits-for-a-host',
  'names-the-dealers',
  'reads-both-clocks',
  'asks-which-day',
  'hosts-the-big-room',
  'sits-in-the-audience',
  'answers-what-waits',
  'catches-up',
  'puts-up-news',
  'finds-it-in-other-words',
  'browses-files',
  'opens-a-file-at-once',
  'shows-what-you-choose',
  'makes-a-channel',
  'invites-people',
  'hears-an-answer',
  'joins-with-a-drawing',
  'answers-the-door',
  'answers-a-knock-from-needs-you',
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
  for (const engine of ['chromium', 'webkit']) {
    const ran = Object.entries(SCENARIOS).filter(
      ([name]) =>
        (!scenarios.length || scenarios.includes(name)) &&
        (engine === 'chromium' || IN_WEBKIT.includes(name))
    );
    if (!ran.length) continue;
    const browser = await playwright[engine].launch();
    try {
      for (const [scenario, steps] of ran) {
        const expect = (step, ok, found) => {
          const detail = ok || !found ? '' : JSON.stringify(found);
          results.push({ scenario, step: `${step} (${engine})`, ok, detail });
          log(
            `${ok ? 'PASS' : 'FAIL'} [${scenario}, ${engine}] ${step}${detail ? ` :: ${detail}` : ''}`
          );
        };
        try {
          await steps({ browser, app, expect });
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
