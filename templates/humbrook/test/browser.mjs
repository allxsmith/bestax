/**
 * Humbrook's app at a phone's, a tablet's and a laptop's width, against a
 * build of the project, by docs/scripts/part-browser-test.mjs (`browser-test
 * humbrook`), signed in as the demo's first account: what a visitor writes
 * and how wide they drag the columns outlast a reload, the ways round the app
 * go where they say and take the focus along, and no page runs past the
 * window. All run in Chromium, and the forms in WebKit too.
 *
 * The runner hands in Playwright and the build.
 */
/* global document, innerHeight, innerWidth */
import { mockAnswers } from '../../_blocks/auth-kit/test/mock.mjs';

const HAYWAIN = '/app/c/haywain';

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

/** What runs in WebKit as well. */
const IN_WEBKIT = ['makes-a-channel', 'invites-people'];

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
      await page.getByRole('button', { name: 'Jump to a day' }).click();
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

export async function run({
  playwright,
  url,
  scenarios = [],
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  for (const engine of ['chromium', 'webkit']) {
    const chosen = Object.keys(SCENARIOS).filter(
      name =>
        (!scenarios.length || scenarios.includes(name)) &&
        (engine === 'chromium' || IN_WEBKIT.includes(name))
    );
    if (!chosen.length) continue;
    const browser = await playwright[engine].launch();
    try {
      for (const name of chosen) {
        const scenario = `${name} in ${engine}`;
        const expect = (step, ok, found) => {
          const detail = ok || !found ? '' : JSON.stringify(found);
          results.push({ scenario, step, ok, detail });
          log(
            `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
          );
        };
        try {
          await SCENARIOS[name]({ browser, app, expect });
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
