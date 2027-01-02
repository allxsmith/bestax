/**
 * The message feed in Chromium, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:message-feed`):
 * the messages group by day and person, a reaction and a reply go through,
 * both pickers work from the keyboard, an emoji's focus ring shows whole, new
 * messages are read out and what is said in the call isn't until it's asked
 * for, a call that's over folds into one entry, a shared screen keeps its colors in the dark, and nothing pans on a
 * phone.
 *
 * The runner hands in Playwright and the build, so this imports nothing.
 */
/* global document, getComputedStyle */

const box = page =>
  page.getByRole('textbox', { name: 'Write to Haywain launch' });
const feed = page => page.getByRole('log').first();

const SCENES = {
  async 'groups-messages'({ open, expect }) {
    const page = await open();
    const heads = await feed(page).locator('h3').allInnerTexts();
    expect(
      'days, the unread line and the call, in order',
      heads.join(' | ') ===
        'Monday, January 11 | Tuesday, January 12 | New since 12:05 PM | Label proof, 5 minutes',
      heads.join(' | ')
    );
    const text = await feed(page).innerText();
    const shown = feed(page).locator('h4:not(.is-sr-only)');
    const greers = await shown.filter({ hasText: 'Greer Renwick' }).count();
    expect('a run shows one name', greers === 1, String(greers));
    expect(
      'the counts are the people in the call',
      text.includes('3 talking, 1 listening, 2 reading.')
    );
    expect('replies are counted', text.includes('4 replies'));
    expect(
      'a mention is marked',
      (await page.locator('.message-feed-mention').first().innerText()) ===
        '@Casey Miller'
    );
    expect(
      'an answer quotes the line it answers',
      /Yusra said, 0:44/.test(text)
    );
  },

  async 'starts-at-the-end'({ open, expect }) {
    const page = await open();
    const last = page.getByText('Speaking now');
    expect('the latest is in view', await last.isVisible());
    const seen = await last.evaluate(node => {
      const { bottom, top } = node.getBoundingClientRect();
      return top > 0 && bottom < document.documentElement.clientHeight;
    });
    expect('and inside the window', seen);
  },

  async 'marks-what-is-new'({ open, expect }) {
    const first = Date.UTC(2027, 0, 12, 18, 16);
    for (const [read, inCall, where] of [
      [first - 60_000, false, 'over the call, read to before it'],
      [first + 50_000, true, 'among what was typed in it, read to there'],
    ]) {
      const page = await open(1440, `?read=${read}`);
      const lines = page.locator('.message-feed-divider.is-new');
      const next = await lines.evaluateAll(
        all => all[0]?.nextElementSibling?.textContent ?? ''
      );
      const found = {
        count: await lines.count(),
        inCall: (await page.locator('.message-feed-call .is-new').count()) > 0,
      };
      expect(
        `the line sits ${where}`,
        found.count === 1 &&
          found.inCall === inCall &&
          next.includes(inCall ? 'Joss' : 'Label proof'),
        next.slice(0, 80)
      );
    }
  },

  async 'follows-after-you-send'({ open, expect }) {
    const page = await open();
    const view = page.locator('.scroll-area-viewport').first();
    const left = () =>
      view.evaluate(n => n.scrollHeight - n.clientHeight - n.scrollTop);
    await view.hover();
    await page.mouse.wheel(0, -3000);
    await page.waitForTimeout(300);
    expect('it stays where you scrolled', (await left()) > 500);
    await box(page).click();
    await page.keyboard.type('First line');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('second line');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    expect(
      'sending goes to the very end',
      (await left()) <= 1,
      String(await left())
    );
    const sent = page.getByText('First line').last();
    expect('the lines stay lines', (await sent.innerText()).includes('\n'));
    await page.getByRole('button', { name: 'Greer writes' }).click();
    await page.waitForTimeout(400);
    expect(
      'and what comes next is followed',
      (await left()) <= 1,
      String(await left())
    );
  },

  async 'edits-your-own'({ open, expect }) {
    const page = await open();
    const edit = page.getByRole('button', { name: 'Edit your message' });
    const before = await edit.count();
    await box(page).click();
    await page.keyboard.type('Two boxes');
    await page.keyboard.press('Enter');
    await page.getByText('Two boxes').waitFor();
    expect(
      'only your own messages offer it',
      (await edit.count()) === before + 1,
      `${before}, then ${await edit.count()}`
    );
    const words = page.getByRole('textbox', { name: 'Edit your message' });
    await edit.last().focus();
    await page.keyboard.press('Enter');
    await words.waitFor();
    await page.keyboard.type(' and a crate');
    await page.keyboard.press('Escape');
    expect(
      'Escape leaves the words as they were',
      (await page.getByText('Two boxes and a crate').count()) === 0
    );
    await page.waitForTimeout(100);
    expect(
      'and the focus goes back to its button',
      await edit.last().evaluate(node => node === document.activeElement)
    );
    await page.keyboard.press('Enter');
    await page.keyboard.type(' and a crate');
    await page.keyboard.press('Enter');
    await page.getByText('Two boxes and a crate').waitFor();
    expect(
      'Enter saves them, marked as edited',
      await page.getByText('Edited', { exact: true }).isVisible()
    );
    await edit.last().click();
    await words.fill('   ');
    expect(
      'and a message is never left blank',
      await page.getByRole('button', { name: 'Save' }).isDisabled()
    );
  },

  async 'goes-to-a-place'({ open, expect }) {
    for (const [query, words] of [
      ['?day=2027-01-11', 'Monday, January 11'],
      ['?message=pack', 'Dealers want the launch pack'],
      ['?line=l4', 'Greer said'],
    ]) {
      const page = await open(1440, query);
      await page.waitForTimeout(400);
      const held = await page.evaluate(() => {
        const { top, bottom } = document.activeElement.getBoundingClientRect();
        return {
          text: document.activeElement.textContent,
          isInView: top > 0 && bottom < document.documentElement.clientHeight,
        };
      });
      expect(
        `${query} is in view, with the focus`,
        held.isInView && held.text.includes(words),
        held.text.slice(0, 60)
      );
    }
    // The call hasn't got there, so it's the call itself, from its top. All of
    // it is more than the window holds.
    const call = await open(1440, '?line=l40');
    await call.waitForTimeout(400);
    const [holds, top] = await call.evaluate(() => [
      document.activeElement.matches('.message-feed-call'),
      document.activeElement.getBoundingClientRect().top,
    ]);
    expect(
      'a line not said yet leads to the top of its call',
      holds && top > 0 && top < 300,
      String(top)
    );
    const second = await open(1440, '?line=l40&earlier');
    await second.waitForTimeout(400);
    const [calls, isOn] = await second.evaluate(() => [
      document.querySelectorAll('.message-feed-call').length,
      document.activeElement.matches('.message-feed-call.is-live'),
    ]);
    expect(
      'and to the call that is on, where there was one before it',
      calls === 2 && isOn,
      String(calls)
    );
    const line = await open(1440, '?line=l4');
    expect(
      'a line someone asked for is marked',
      (await line.locator('.is-spoken.is-shown').count()) === 1
    );
    const page = await open(1440, '?day=2020-01-01');
    expect(
      'a day with nothing in it changes nothing',
      await page.getByText('Speaking now').isVisible()
    );
  },

  async 'links-mentions'({ expect }) {
    const { linkMentions, namedIn } = await import('../src/mentions.ts');
    const people = [
      { id: 'casey', name: 'Casey Miller', first: 'Casey' },
      { id: 'zoë (guest)', name: 'Zoë Marsh', first: 'Zoë' },
    ];
    for (const [text, linked] of [
      ['Ask @Casey.', 'Ask [@Casey Miller](#person-casey).'],
      ['@Zoë, hi', '[@Zoë Marsh](#person-zo%C3%AB%20%28guest%29), hi'],
      ...[
        '[ask @Casey](https://marrowby.example/x)',
        'https://marrowby.example/?to=@Casey',
        '~~~\n@Casey\n~~~',
        '`@Casey`',
        'casey@Casey.example',
        '@Caseyville',
      ].map(same => [same, same]),
    ])
      expect(
        JSON.stringify(text),
        linkMentions(text, people) === linked,
        linkMentions(text, people)
      );
    expect(
      'each person is named once',
      namedIn('@Casey and @Casey Miller', people).join() === 'casey'
    );
  },

  async 'follows-the-page-direction'({ open, expect }) {
    const page = await open();
    for (const dir of ['ltr', 'rtl']) {
      const off = await page.evaluate(to => {
        document.documentElement.dir = to;
        const middle = selector => {
          const box = document.querySelector(selector).getBoundingClientRect();
          return box.left + box.width / 2;
        };
        return Math.abs(
          middle('.message-feed-wave') - middle('.message-feed-call-mark')
        );
      }, dir);
      expect(`the wave runs under the call's mark, ${dir}`, off < 1, off);
    }
  },

  async 'keeps-the-clock-quiet'({ open, expect }) {
    const page = await open();
    const heard = await page.locator('.message-feed-call').evaluate(call =>
      ['1:15', '3 talking'].filter(words => {
        const at = [...call.querySelectorAll('strong, p')].filter(node =>
          node.textContent.includes(words)
        );
        return at.pop().closest('[aria-live]')?.ariaLive !== 'off';
      })
    );
    expect('what ticks in the call is not read out', !heard.length, heard);
  },

  async reacts({ open, expect }) {
    const page = await open();
    const thumbs = page.getByRole('button', { name: /^Thumbs up:/ });
    const pressed = () => thumbs.getAttribute('aria-pressed');
    expect('yours starts pressed', (await pressed()) === 'true');
    await thumbs.click();
    expect(
      'a press takes it back',
      (await pressed()) === 'false' && (await thumbs.innerText()).includes('3')
    );
    const react = page.getByRole('button', { name: 'React to Mabry' }).first();
    await react.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('searchbox', { name: 'Find an emoji' }).waitFor();
    await page.keyboard.type('wren');
    await page.keyboard.press('Enter');
    expect(
      'the picker adds one from the keyboard',
      (await page.getByRole('button', { name: 'Wrench: you' }).count()) === 1
    );
    expect(
      'the focus goes back to its button',
      await react.evaluate(node => node === document.activeElement)
    );
  },

  async 'finds-people'({ open, expect }) {
    const page = await open();
    const text = box(page);
    await text.click();
    await page.keyboard.type('Ask @l');
    const list = page.getByRole('listbox');
    await list.waitFor();
    const options = await list.getByRole('option').allInnerTexts();
    expect(
      'it finds first and last names',
      options.length === 2 &&
        options[0].includes('Ludo Pellham') === true &&
        options[1].includes('Mabry Lowell'),
      options.join(' | ')
    );
    const chosen = () => list.locator('[aria-selected="true"]').innerText();
    await page.keyboard.press('ArrowDown');
    expect('the arrow keys move', (await chosen()).includes('Mabry'));
    const active = await text.getAttribute('aria-activedescendant');
    expect(
      'the text box names the one chosen',
      active !== null &&
        (await page.locator(`[id="${active}"]`).innerText()).includes('Mabry')
    );
    await page.keyboard.press('Escape');
    expect('Escape closes it', (await list.count()) === 0);
    await page.keyboard.type('u');
    await list.waitFor();
    await page.keyboard.press('Enter');
    expect(
      'Enter picks, and sends nothing',
      (await text.inputValue()) === 'Ask @Ludo Pellham ',
      await text.inputValue()
    );
    await page.keyboard.type('about it');
    await page.keyboard.press('Enter');
    expect('the message is sent', (await text.inputValue()) === '');
    const sent = page.locator('.message-feed-entry').filter({
      hasText: '@Ludo Pellham about it',
    });
    await sent.waitFor();
    expect(
      'and comes into view',
      await sent.evaluate(
        node =>
          node.getBoundingClientRect().bottom <=
          document.documentElement.clientHeight
      )
    );
    await page.getByRole('button', { name: 'Mention someone' }).click();
    await list.waitFor();
    expect('its button opens it too', true);
  },

  async 'picks-emoji'({ open, expect }) {
    const page = await open();
    await box(page).fill('Nice ');
    const button = page.getByRole('button', { name: 'Emoji', exact: true });
    await button.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('searchbox', { name: 'Find an emoji' }).waitFor();
    await page.keyboard.press('ArrowDown');
    const on = () =>
      page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    expect('down goes to the first', (await on()) === 'Thumbs up', await on());
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    expect('right moves along', (await on()) === 'Wrench', await on());
    await page.keyboard.press('ArrowDown');
    expect(
      'down crosses to the next set',
      (await on()) === 'Nervous laugh',
      await on()
    );
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    expect(
      'it lands in the text',
      (await box(page).inputValue()) === 'Nice 🔧',
      await box(page).inputValue()
    );
    expect(
      'and the focus goes back to the text',
      await box(page).evaluate(node => node === document.activeElement)
    );
  },

  async 'shows-the-whole-ring'({ open, expect }) {
    for (const [width, dir] of [
      [1440, 'ltr'],
      [1440, 'rtl'],
      [390, 'ltr'],
    ]) {
      const page = await open(width);
      await page.evaluate(to => {
        document.documentElement.dir = to;
      }, dir);
      await page.getByRole('button', { name: 'Emoji', exact: true }).focus();
      await page.keyboard.press('Enter');
      const search = page.getByRole('searchbox', { name: 'Find an emoji' });
      await search.waitFor();
      await page.keyboard.press('ArrowDown');
      const sets = page.locator('.message-feed-emoji-sets');
      const count = await sets.getByRole('button').count();
      const cut = [];
      let rings = 0;
      for (let i = 0; i < count; i++) {
        const { name, ring, room } = await sets.evaluate(scroller => {
          const on = document.activeElement;
          const style = getComputedStyle(on);
          const at = on.getBoundingClientRect();
          const box = scroller.getBoundingClientRect();
          const left = box.left + scroller.clientLeft;
          const top = box.top + scroller.clientTop;
          return {
            name: on.getAttribute('aria-label'),
            ring:
              style.outlineStyle === 'none'
                ? 0
                : parseFloat(style.outlineWidth) +
                  parseFloat(style.outlineOffset),
            room: Math.min(
              at.left - left,
              left + scroller.clientWidth - at.right,
              at.top - top,
              top + scroller.clientHeight - at.bottom
            ),
          };
        });
        if (ring > 0) rings++;
        if (room < ring) cut.push(`${name}: ${ring}px in ${room}px`);
        await page.keyboard.press('ArrowRight');
      }
      const where = `at ${width}px, ${dir}`;
      expect(
        `each emoji has a ring from the keyboard, ${where}`,
        count > 0 && rings === count,
        `${rings} of ${count}`
      );
      expect(`no ring is cut off, ${where}`, !cut.length, cut.join('; '));
      const lines = await sets.evaluate(scroller => {
        const grid = scroller
          .querySelector('.message-feed-emoji-grid')
          .getBoundingClientRect();
        const input = scroller.parentElement
          .querySelector('input')
          .getBoundingClientRect();
        return [grid.left - input.left, grid.right - input.right];
      });
      expect(
        `the emoji line up with the search, ${where}`,
        lines.every(off => Math.abs(off) < 1),
        lines.join(', ')
      );
    }
  },

  async 'formats-text'({ open, expect }) {
    const page = await open();
    await box(page).fill('one two');
    await page.getByRole('button', { name: 'Formatting' }).click();
    await box(page).evaluate(node => node.setSelectionRange(4, 7));
    await page.getByRole('button', { name: 'Bold' }).click();
    await page.waitForTimeout(100);
    expect(
      'bold wraps the selection',
      (await box(page).inputValue()) === 'one **two**',
      await box(page).inputValue()
    );
  },

  async 'opens-replies'({ open, expect }) {
    const page = await open();
    const opener = page.getByRole('button', { name: /^\d replies/ });
    await opener.focus();
    await page.keyboard.press('Enter');
    const replies = page.getByRole('region', { name: 'Replies' }).first();
    await replies.getByText('Keep twenty back for me.').waitFor();
    expect(
      'and says how many there are',
      (await replies.locator('.message-feed-count').innerText()) === '4 replies'
    );
    const write = page.getByRole('textbox', { name: 'Write to the replies' });
    await write.fill('Twenty it is.');
    await write.press('Enter');
    await page.getByRole('button', { name: /^5 replies/ }).waitFor();
    expect('a reply joins them and is counted', true);
    await page.getByRole('button', { name: 'Close the replies' }).click();
    await page.waitForTimeout(200);
    expect(
      'closing them gives the focus back',
      await opener.evaluate(node => node === document.activeElement)
    );
  },

  async 'reads-out-what-is-new'({ open, expect }) {
    const page = await open();
    const live = selector =>
      page
        .locator(selector)
        .last()
        .evaluate(node => {
          const near = node.closest('[aria-live], [role="log"]');
          return near.getAttribute('aria-live') ?? near.getAttribute('role');
        });
    expect(
      'a typed message is in the live log',
      (await live('.message-feed-mention')) === 'log'
    );
    expect(
      'a spoken line is silent',
      (await live('.message-feed-voice')) === 'off'
    );
    const heard = () =>
      page.locator('.message-feed-call [role="status"]').allInnerTexts();
    await page.getByRole('button', { name: 'Next line' }).click();
    await page.waitForTimeout(1500);
    expect('nothing is read before it is asked for', !(await heard()).join(''));
    await page.getByRole('button', { name: /^Screen reader/ }).click();
    await page.waitForTimeout(1500);
    expect('nor are the lines before', !(await heard()).join(''));
    await page.getByRole('button', { name: 'Next line' }).click();
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('.message-feed-call [role="status"]')]
          .map(node => node.textContent)
          .join('')
          .includes('Edda said: Sorry'),
      undefined,
      { timeout: 5000 }
    );
    expect('then each line is, once it is over', true);
  },

  async 'folds-an-ended-call'({ open, expect }) {
    const page = await open(1440, '?call=over');
    const call = page.getByRole('region', { name: 'Call: Label proof' });
    const entry = (await call.innerText()).replace(/\s+/g, ' ');
    expect(
      'the entry says how long it took, who was there and what came of it',
      entry.includes('It took 1:15 of 5 minutes, and ended at 1:17 PM.') &&
        entry.includes('Perrin, Greer and Yusra talked.') &&
        entry.includes('Edda, Ludo, Mabry and you followed along.') &&
        entry.includes('goes to the printer.'),
      entry
    );
    const words = call.locator('.message-feed-voice');
    expect('and none of the words', (await words.count()) === 0);
    const show = call.getByRole('button', { name: 'Show the words' });
    await show.focus();
    await page.keyboard.press('Enter');
    expect('a button shows them', (await words.count()) === 8);
    await call.getByRole('button', { name: 'Hide the words' }).last().click();
    await page.waitForFunction(
      () => document.activeElement?.textContent.trim() === 'Show the words'
    );
    expect('the end of them hides them', (await words.count()) === 0);
  },

  async 'opens-a-call-for-a-message'({ open, expect }) {
    const plain = await open();
    const typed = await plain
      .locator('.message-feed-call [data-message]')
      .first()
      .getAttribute('data-message');
    const page = await open(1440, `?call=over&message=${typed}`);
    await page.waitForFunction(
      id => document.activeElement?.dataset.message === id,
      typed
    );
    expect('a message typed in the call opens it, with the focus', true);
  },

  /** What the channel types while a private call runs isn't part of it. */
  async 'keeps-a-private-call-apart'({ open, expect }) {
    for (const [query, isIn] of [
      ['', true],
      ['?call=private', false],
    ]) {
      const page = await open(1280, query);
      await box(page).fill('The long jig is free.');
      await page.keyboard.press('Enter');
      const words = { hasText: 'The long jig is free.' };
      await feed(page).locator('.content', words).waitFor();
      const inCall = await feed(page)
        .locator('.message-feed-call .content', words)
        .count();
      expect(
        `a message typed beside ${isIn ? 'an open call is in it' : 'a private call is not in it'}`,
        inCall > 0 === isIn
      );
    }
  },

  /** On a phone the way to the newest keeps off the buttons under it. */
  async 'keeps-the-arrow-at-the-edge'({ open, expect }) {
    const page = await open(390);
    await feed(page).evaluate(node => {
      node.closest('.scroll-area-viewport').scrollTop = 0;
    });
    const arrow = page.locator('.chat-thread-jump').first();
    await arrow.waitFor();
    const { x, width } = await arrow.boundingBox();
    expect(
      'the arrow is at the right edge',
      x + width > 360 && x + width <= 390,
      String(x)
    );
  },

  async 'stays-open-for-a-reader'({ open, expect }) {
    const page = await open();
    const words = page.locator('.message-feed-voice');
    await page.getByRole('button', { name: 'End the call' }).click();
    await page.getByText('The call is over.').waitFor();
    expect('the words stay as the call ends', (await words.count()) === 8);
  },

  async 'shares-keep-their-colors'({ open, expect }) {
    const page = await open();
    const look = () =>
      page.locator('.message-feed-share').evaluate(node => {
        const parts = [];
        for (let at = node; at; at = at.parentElement) {
          const { filter, opacity, mixBlendMode } = getComputedStyle(at);
          parts.push(filter, opacity, mixBlendMode);
        }
        const rect = node.querySelector('svg rect');
        return { parts: parts.join(), fill: getComputedStyle(rect).fill };
      });
    const light = await look();
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    const dark = await look();
    expect(
      'a shared screen looks the same in the dark',
      light.fill === dark.fill &&
        light.parts === dark.parts &&
        !/[02-9]\.\d/.test(dark.parts),
      dark.fill
    );
  },

  async 'fits-a-phone'({ open, expect }) {
    const page = await open(390);
    const pans = await page.evaluate(() =>
      [...document.querySelectorAll('html, .scroll-area-viewport')].some(
        node => node.scrollWidth > node.clientWidth + 1
      )
    );
    expect('neither the page nor the feed pans', !pans);
    await box(page).click();
    await page.keyboard.type('@');
    const list = await page.getByRole('listbox').boundingBox();
    expect(
      'the people fit',
      list.x >= 0 && list.x + list.width <= 390 && list.y >= 0
    );
  },

  async 'holds-still'({ open, expect, context }) {
    const page = await open();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const moving = await page.evaluate(
      () =>
        document.getAnimations().filter(a => a.playState === 'running').length
    );
    expect('nothing moves under reduced motion', moving === 0, String(moving));
    expect('one page', context.pages().length === 1);
  },
};

export const SCENARIOS = Object.keys(SCENES);

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const scenario of scenarios) {
      log(scenario);
      const context = await browser.newContext({ colorScheme: 'light' });
      const errors = [];
      const expect = (step, ok, detail = '') => {
        results.push({ scenario, step, ok, detail });
        if (!ok) log(`FAIL ${step} ${detail}`);
      };
      const open = async (width = 1440, search = '') => {
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(String(error)));
        await page.setViewportSize({ width, height: 900 });
        await page.goto(url + search);
        await page.locator('.message-feed').first().waitFor();
        return page;
      };
      try {
        await SCENES[scenario]({ open, expect, context });
      } catch (error) {
        expect('a step threw', false, String(error?.message ?? error));
      }
      expect('no script errors', errors.length === 0, errors.join('; '));
      await context.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
