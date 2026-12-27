/**
 * Skimstone's menus, account pages and stand-in controls, at a phone's size
 * and at a laptop's, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test ai-assistant-web`),
 * signed in as the demo's first account. All run in Chromium, and the app's
 * scroll places in Firefox and WebKit too. Every menu and popover opens whole
 * inside the window with room round its content, including the ones at the
 * foot of the nav, in a table's last row and near the top of a page (#2720).
 *
 * The runner hands in Playwright and the build.
 */
/* global document, getComputedStyle, MutationObserver, requestAnimationFrame, window */
import { mockAnswers } from '../../_blocks/auth-kit/test/mock.mjs';

const SIZES = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
];

/** The least room between a panel's edge and its content, in pixels. */
const ROOM = 7;

/** A page at `size`, signed in as the demo account `email` names, or the first. */
async function signedIn(
  browser,
  app,
  size,
  { reducedMotion = 'reduce', email } = {}
) {
  const page = await browser.newPage({ viewport: size, reducedMotion });
  page.setDefaultTimeout(20_000);
  await page.goto(`${app}/`);
  await mockAnswers(page);
  const problem = await page.evaluate(async email => {
    const listed = await fetch('/api/demo/accounts');
    const [first] = listed.ok ? (await listed.json()).accounts : [];
    if (!first) return 'the demo lists no account';
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: email ?? first.email }),
    });
    return signed.ok ? null : `signing in answered ${signed.status}`;
  }, email);
  if (problem) throw new Error(problem);
  return page;
}

const PANEL = '.popover-content:visible';

/** Checks the open panel touches no edge of the window, nor the nav beside the page. */
async function clearOfTheEdges(page, expect, name) {
  const panel = page.locator(PANEL);
  await panel.waitFor();
  const found = await panel.evaluate(element => {
    const box = element.getBoundingClientRect();
    const main = document.querySelector('main').getBoundingClientRect();
    return [
      box.left - main.left,
      window.innerWidth - box.right,
      box.top,
      window.innerHeight - box.bottom,
    ];
  });
  // The narrowest phone has room for the panel and none to spare.
  const least = page.viewportSize().width > 320 ? 1 : 0;
  expect(`${name} is clear of the edges`, Math.min(...found) >= least, found);
}

/**
 * The open panel's box, the least room round its content, and whether each
 * line of it is what a press at its middle would reach.
 */
async function measure(page) {
  const panel = page.locator(PANEL);
  await panel.waitFor();
  return panel.evaluate(element => {
    // On a short screen a panel's body scrolls, so its first line is
    // measured at the start and its last at the end.
    const body = [element, ...element.querySelectorAll('*')].find(
      child =>
        child.scrollHeight > child.clientHeight + 1 &&
        window.getComputedStyle(child).overflowY === 'auto'
    );
    const box = element.getBoundingClientRect();
    const boxes = [
      ...element.querySelectorAll('a, button, input, select, p, span'),
    ]
      .map(child => child.getBoundingClientRect())
      .filter(child => child.width > 2 && child.height > 2);
    const past = body ? body.scrollHeight - body.clientHeight : 0;
    return {
      left: box.left,
      top: box.top,
      right: box.right,
      bottom: box.bottom,
      window: [window.innerWidth, window.innerHeight],
      room: Math.min(
        ...boxes.map(child =>
          Math.min(
            child.left - box.left,
            child.top - box.top,
            box.right - child.right,
            box.bottom - child.bottom + past
          )
        )
      ),
      reached: [...element.querySelectorAll('a, button')].every(line => {
        line.scrollIntoView({ block: 'nearest' });
        const at = line.getBoundingClientRect();
        return line.contains(
          document.elementFromPoint(
            at.left + at.width / 2,
            at.top + at.height / 2
          )
        );
      }),
    };
  });
}

/** Checks the open panel: whole in the window, padded, and every line in reach. */
async function panelFits(page, expect, name) {
  const found = await measure(page);
  expect(
    `${name} is whole inside the window`,
    found.left >= 0 &&
      found.top >= 0 &&
      found.right <= found.window[0] + 0.5 &&
      found.bottom <= found.window[1] + 0.5,
    found
  );
  expect(`${name} has room round its content`, found.room >= ROOM, found);
  expect(`${name} has every line in reach`, found.reached, found);
}

const press = (page, name) => page.getByRole('button', { name }).last();

/** Presses a link in the page itself, since the mouse would scroll to it first. */
const follow = (page, to) =>
  page
    .locator(`a[href="${to}"]`)
    .first()
    .evaluate(link => link.click());

/** Whether `find` comes to answer `wanted`, within a few seconds. */
async function comesTo(page, find, wanted) {
  for (let tries = 0; tries < 40; tries++) {
    if ((await find().catch(() => undefined)) === wanted) return true;
    await page.waitForTimeout(100);
  }
  return false;
}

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
    const page = await signedIn(browser, app, SIZES[0]);
    await page.goto(`${app}/app/settings/team`);
    const rosa = page.getByRole('button', { name: /^Rosa Lindqvist:/ }).last();
    await rosa.click();
    let isShown = await whenSaid(page, 'Rosa Lindqvist is now', () =>
      document.querySelector('[aria-label="Rosa Lindqvist: Admin"]')
    );
    await page.locator(PANEL).getByRole('button', { name: 'Admin' }).click();
    expect('a role is the new one once the page says so', await isShown());

    isShown = await whenSaid(page, 'Invitation sent to', () =>
      document.querySelector(
        '[aria-label="Revoke the invitation to someone@example.com"]'
      )
    );
    await page.getByLabel('Their email').fill('someone@example.com');
    await press(page, 'Send invitation').click();
    expect('an invitation is listed once the page says so', await isShown());

    await press(page, /^Mateo Ferreira:/).click();
    isShown = await whenSaid(
      page,
      'Mateo Ferreira was removed',
      () => !document.querySelector('[aria-label^="Mateo Ferreira:"]')
    );
    await page
      .locator(PANEL)
      .getByRole('button', { name: 'Remove from the team' })
      .click();
    await page
      .getByRole('alertdialog')
      .or(page.getByRole('dialog'))
      .getByRole('button', { name: 'Remove' })
      .click();
    expect('someone removed is gone once the page says so', await isShown());
    await page.close();
  },

  // The model picker, over the composer in a chat and under the header on a
  // project's page, where opening upward once put it behind the header.
  async 'the-model-picker-fits'({ browser, app, expect }) {
    for (const size of SIZES) {
      const page = await signedIn(browser, app, size);
      for (const path of ['/app/chats/sourdough', '/app/projects/report']) {
        await page.goto(`${app}${path}`);
        await press(page, /^Model:/).click();
        await panelFits(page, expect, `the picker, ${path}, ${size.width}`);
        await page
          .locator(PANEL)
          .getByRole('button', { name: /Ripple/ })
          .click();
        const now = await press(page, /^Model:/).getAttribute('aria-label');
        expect(
          `Ripple is picked, ${path}, ${size.width}`,
          now === 'Model: Ripple',
          now
        );
      }
      await page.close();
    }
  },

  // The menus a parent used to clip: a chat's options, the pinned chats at
  // the nav's foot, the last chat's row and the last person's role.
  async 'the-menus-fit'({ browser, app, expect }) {
    for (const size of SIZES) {
      const page = await signedIn(browser, app, size);

      await page.goto(`${app}/app/chats/slides`);
      await press(page, 'Chat options').click();
      await panelFits(page, expect, `a chat's options, ${size.width}`);

      // A short title puts the button near the start, by the nav.
      await page.goto(`${app}/app/chats/sourdough`);
      await press(page, 'Chat options').click();
      await clearOfTheEdges(
        page,
        expect,
        `a short title's options, ${size.width}`
      );

      await page.goto(`${app}/app/settings`);
      await press(page, 'Change').click();
      await clearOfTheEdges(page, expect, `the accent picker, ${size.width}`);
      await page.keyboard.press('Escape');
      await page.getByRole('combobox', { name: 'Language' }).click();
      const columns = page.locator('.cascader-column').last();
      await columns.waitFor();
      const end = await columns.evaluate(
        element => window.innerWidth - element.getBoundingClientRect().right
      );
      expect(
        `every language column is in the window, ${size.width}`,
        end >= 0,
        end
      );

      await page.goto(`${app}/app/chats`);
      await press(page, /^Options for/).click();
      await panelFits(page, expect, `the last chat's menu, ${size.width}`);

      await page.goto(`${app}/app/settings/team`);
      await press(page, /^Rosa Lindqvist:/).click();
      await panelFits(page, expect, `the last person's role, ${size.width}`);
      await page.locator(PANEL).getByRole('button', { name: 'Admin' }).click();
      const role = page.getByRole('button', { name: 'Rosa Lindqvist: Admin' });
      expect(
        `the role picked is the role shown, ${size.width}`,
        await role.waitFor().then(
          () => true,
          () => false
        )
      );

      await page.goto(`${app}/app`);
      const pinned = page.getByRole('button', { name: 'Pinned' });
      await page.getByText('What are we thinking about?').waitFor();
      if (!(await pinned.isVisible()))
        await page.locator('.app-frame-burger').click();
      await pinned.click();
      await panelFits(page, expect, `the pinned chats, ${size.width}`);
      // Safari's Tab passes over links, and Option and Tab stop at them.
      const isSafari = browser.browserType().name() === 'webkit';
      await page.keyboard.press(isSafari ? 'Alt+Tab' : 'Tab');
      const focused = await page.evaluate(
        () => document.activeElement.textContent
      );
      expect(
        `Tab goes to the next pinned chat, ${size.width}`,
        focused === 'Outline for the Q4 deck',
        focused
      );
      await page.close();
    }
  },

  // The new chat's greeting stops short of the page viewer's button on a
  // phone, at every hour, with room between them: the button floats, so a
  // line as wide as the page would run under it.
  async 'the-greeting-clears-the-viewer-button'({ browser, app, expect }) {
    for (const size of SIZES.filter(each => each.width < 769)) {
      const page = await signedIn(browser, app, size);
      for (const [hour, greeting] of [
        [9, 'Good morning'],
        [14, 'Good afternoon'],
        [20, 'Good evening'],
      ]) {
        await page.addInitScript(hour => {
          Date.prototype.getHours = () => hour;
        }, hour);
        await page.goto(`${app}/app`);
        const heading = page.getByRole('heading', { name: greeting });
        await heading.waitFor();
        const button = page.getByRole('button', {
          name: /^Pages and demo tools/,
        });
        const { x } = await button.boundingBox();
        // Its lines, not its box, which is wider than they are.
        const end = await heading.evaluate(element => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return Math.max(...[...range.getClientRects()].map(at => at.right));
        });
        expect(
          `"${await heading.textContent()}" is clear of the button, ${size.width}`,
          x - end >= 16,
          { end, button: x }
        );
      }
      await page.close();
    }
  },

  // Two pinned chats can have one name: each line still opens its own chat,
  // and unpinning one leaves the other.
  async 'pinned-chats-can-share-a-name'({ browser, app, expect }) {
    const name = 'Outline for the Q4 deck';
    const page = await signedIn(browser, app, SIZES[0]);
    await page.goto(`${app}/app/chats/sourdough`);
    await press(page, 'Chat options').click();
    await page.locator(PANEL).getByLabel('Title').fill(name);
    await page.locator(PANEL).getByRole('button', { name: 'Rename' }).click();
    await page.getByRole('heading', { name, exact: true }).waitFor();
    await press(page, 'Chat options').click();
    await page.locator(PANEL).getByRole('button', { name: 'Pin' }).click();
    const pinned = async () => {
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Pinned' }).click();
      const lines = page.locator(PANEL).getByRole('link', { name });
      await lines.first().waitFor();
      return lines.evaluateAll(links => links.map(link => link.pathname));
    };
    const both = await pinned();
    expect(
      'each of two pinned chats with one name has its own line',
      both.length === 2 && new Set(both).size === 2,
      both
    );
    await page.locator(PANEL).locator('a[href$="/sourdough"]').click();
    await page.waitForURL(`${app}/app/chats/sourdough`);
    await press(page, 'Chat options').click();
    await page.locator(PANEL).getByRole('button', { name: 'Unpin' }).click();
    const left = await pinned();
    expect(
      'unpinning one leaves the other',
      left.length === 1 && !left[0].endsWith('/sourdough'),
      left
    );
    await page.close();
  },

  // The account pages keep off the edges, and Security is no wider than the
  // window.
  async 'the-account-pages-are-padded'({ browser, app, expect }) {
    for (const size of SIZES) {
      const page = await signedIn(browser, app, size);
      await page.goto(`${app}/app/account/security`);
      const heading = page.locator('main h1').first();
      await heading.waitFor();
      const found = await heading.evaluate(element => {
        const main = element.closest('main').getBoundingClientRect();
        const at = element.getBoundingClientRect();
        return {
          left: at.left - main.left,
          top: at.top - main.top,
          scroll: document.documentElement.scrollWidth,
          window: window.innerWidth,
        };
      });
      expect(
        `Security starts off the edges, ${size.width}`,
        found.left >= 12 && found.top >= 12,
        found
      );
      expect(
        `Security is no wider than the window, ${size.width}`,
        found.scroll <= found.window,
        found
      );
      await page.close();
    }
  },

  // What looks like a control does what it says: a sent file opens, a
  // temporary chat leaves the list, the home page's model goes with the
  // question, and the apps page's buttons each answer.
  async 'controls-do-what-they-say'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    await page.goto(`${app}/app/chats/spending`);
    await page
      .locator('.file-card', { hasText: 'spending-2026.csv' })
      .getByRole('button')
      .click();
    const file = page.getByRole('dialog', { name: 'spending-2026.csv' });
    await file.waitFor();
    expect(
      'a file sent in a chat opens',
      await file.getByText('Groceries').isVisible()
    );

    await page.goto(`${app}/app/chats/cover`);
    await press(page, 'Chat options').click();
    await page.locator(PANEL).getByText('Temporary chat').click();
    await page.keyboard.press('Escape');
    const listed = page.getByRole('link', { name: /Cover letter/ });
    await page.getByRole('link', { name: 'All chats' }).click();
    await page.getByText(/chats in all/).waitFor();
    const left = await listed.count();
    expect('a temporary chat leaves the list once closed', left === 0, left);

    await page.goto(`${app}/`);
    await press(page, /^Model:/).click();
    await page
      .locator(PANEL)
      .getByRole('button', { name: /Headwater/ })
      .click();
    const model = await press(page, /^Model:/).getAttribute('aria-label');
    expect(
      "the home page's question takes a model",
      model === 'Model: Headwater',
      model
    );

    await page.goto(`${app}/apps`);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      press(page, 'Download for your computer').click(),
    ]);
    expect(
      'the computer app saves a file',
      download.suggestedFilename().startsWith('skimstone'),
      download.suggestedFilename()
    );
    await press(page, 'Get the phone app').click();
    await page.getByRole('dialog', { name: 'Open it on your phone' }).waitFor();
    expect('the phone app shows a code to scan', true);

    // The help list follows the address: the navbar's own link, a topic's
    // button, Back and Forward.
    await page.goto(`${app}/help?topic=api`);
    const all = page.getByRole('link', { name: 'Show the most read' });
    const lists = (step, state) =>
      all.waitFor({ state, timeout: 4000 }).then(
        () => expect(step, true),
        () => expect(step, false, page.url())
      );
    await lists('a link opens help at its topic', 'visible');
    await page.getByRole('link', { name: 'Help', exact: true }).click();
    await lists("the navbar's Help link lists every topic", 'detached');
    await page
      .getByRole('button', { name: /: \d+ articles?$/ })
      .first()
      .click();
    await lists("a topic's button lists that topic", 'visible');
    expect('and puts it in the address', /[?]topic=/.test(page.url()));
    await page.goBack();
    await lists('Back lists every topic again', 'detached');
    await page.goForward();
    await lists('Forward lists the topic again', 'visible');
    await page.close();
  },

  // One place says what plan a person is on: paying changes the header, the
  // caps and what was paid, and Billing cancels it, or keeps it after all.
  // A new account starts on Free with nothing sent.
  async 'the-plan-is-one-everywhere'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    const has = (step, locator) =>
      locator
        .first()
        .waitFor()
        .then(
          () => expect(step, true),
          () => expect(step, false)
        );
    await page.goto(`${app}/plan?plan=pro`);
    await press(page, 'Continue with Pro').click();
    await press(page, /^Pay /).click();
    const held = await page.evaluate(() => document.activeElement.id);
    expect(
      'an empty checkout sends focus to the card number',
      held === 'checkout-card-number',
      held
    );
    expect(
      'checkout has a main landmark',
      (await page.getByRole('main').count()) === 1
    );
    await page.getByLabel(/card number/i).fill('0000 0000 0000 0000');
    await page.getByLabel(/expir/i).fill('12/30');
    await page.locator('#checkout-card-code').fill('123');
    await page.getByLabel('Postal code').fill('00417');
    await page.getByRole('checkbox').press('Space');
    await press(page, /^Pay /).click();
    await page.getByRole('heading', { name: 'You’re on Pro' }).waitFor();
    await page.getByRole('link', { name: 'See billing' }).click();
    await has('the header says Pro', page.getByText('Pro plan'));
    await page.getByRole('link', { name: 'Usage' }).click();
    await has("Usage has Pro's caps", page.getByText('of 200 messages'));
    await page.getByRole('link', { name: 'Billing' }).click();
    await press(page, 'Cancel plan').click();
    await page
      .getByRole('alertdialog')
      .or(page.getByRole('dialog'))
      .getByRole('button', { name: 'Cancel plan' })
      .click();
    await has('a cancelled plan says when it ends', page.getByText(/^Ends /));
    await press(page, 'Keep Pro').click();
    await has('keeping it renews it', page.getByText(/^Renews /));
    await page.close();
  },

  // A member can open neither Billing nor Team, an admin sees the team and
  // sets no roles, and an owner sets them for real.
  async 'roles-hold'({ browser, app, expect }) {
    const member = await signedIn(browser, app, SIZES[0], {
      email: 'rosa.lindqvist@example.com',
    });
    await member.goto(`${app}/app/settings`);
    await member.getByRole('link', { name: 'Usage' }).waitFor();
    const links = await member
      .getByRole('link', { name: /^(Billing|Team)$/ })
      .count();
    expect('a member sees no link to Billing or Team', links === 0, links);
    for (const path of ['/app/settings/billing', '/app/settings/team']) {
      await member.goto(`${app}${path}`);
      await member.getByText('403').first().waitFor();
      expect(`a member is refused ${path}`, true);
    }
    await member.close();

    const admin = await signedIn(browser, app, SIZES[0], {
      email: 'mateo.ferreira@example.com',
    });
    await admin.goto(`${app}/app/settings/team`);
    await admin.getByText('Mateo Ferreira (you)').waitFor();
    await admin.getByText('petra@halyard.example').waitFor();
    const menus = await admin.locator('[data-role-menu]').count();
    expect('an admin sets no roles and removes nobody', menus === 0, menus);
    await admin.goto(`${app}/plan?plan=pro`);
    await admin.getByText('Your team has you covered').waitFor();
    expect('an admin is told the team pays', true);
    await admin.close();

    const owner = await signedIn(browser, app, SIZES[0]);
    await owner.goto(`${app}/app/settings/team`);
    await press(owner, /^Rosa Lindqvist:/).click();
    await owner.locator(PANEL).getByRole('button', { name: 'Owner' }).click();
    await owner
      .getByRole('button', { name: 'Rosa Lindqvist: Owner' })
      .waitFor();
    // What the page holds itself is there after leaving it, too.
    await owner.getByLabel('Their email').fill('someone@example.com');
    const seats = owner.getByRole('spinbutton', { name: 'Seats' });
    await seats.fill('7');
    await seats.press('Tab');
    await press(owner, 'Send invitation').click();
    await owner.getByRole('link', { name: 'Usage' }).click();
    await owner.getByText('This 5-hour window').waitFor();
    await owner.getByRole('link', { name: 'Team' }).click();
    await owner.getByText('someone@example.com', { exact: true }).waitFor();
    const kept = await seats.inputValue();
    expect('invitations and seats outlast the page', kept === '7', kept);
    await owner.goto(`${app}/app/account/security`);
    await owner.locator('main h1').first().waitFor();
    await owner.getByRole('button', { name: /Delete account/ }).waitFor();
    expect('with a second owner, the first can leave', true);
    // The team is the API's, so a reload finds it as it was left, and a
    // removed account can't sign in.
    await owner.goto(`${app}/app/settings/team`);
    await owner.getByText('someone@example.com', { exact: true }).waitFor();
    await press(owner, /^Mateo Ferreira:/).click();
    await owner
      .locator(PANEL)
      .getByRole('button', { name: 'Remove from the team' })
      .click();
    await owner
      .getByRole('alertdialog')
      .or(owner.getByRole('dialog'))
      .getByRole('button', { name: 'Remove' })
      .click();
    await owner.getByText('Mateo Ferreira was removed').waitFor();
    const refused = await owner.evaluate(async () => {
      const answer = await fetch('/api/demo/sign-in-as', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'mateo.ferreira@example.com' }),
      });
      return answer.status;
    });
    expect(
      'invitations outlast a reload, and a removed account is gone',
      refused === 404,
      refused
    );
    await owner.close();
  },

  // A screen reader hears that a stopped reply stopped, not that it
  // finished.
  async 'a-stopped-reply-says-so'({ browser, app, expect }) {
    // With reduced motion a reply lands whole, with nothing to stop.
    const page = await signedIn(browser, app, SIZES[0], {
      reducedMotion: 'no-preference',
    });
    await page.goto(`${app}/app`);
    await press(page, /Draft a firm/).click();
    await page.getByRole('button', { name: /^Stop/ }).click();
    const said = page.getByText('Reply stopped', { exact: true });
    await said.waitFor({ state: 'attached' });
    const finished = await page
      .getByText('Reply finished', { exact: true })
      .count();
    expect('stopping a reply is announced as stopped', finished === 0);
    // Stopped while it was still thinking, it has nothing to copy, and can
    // still be written again.
    await press(page, 'Write it again').waitFor();
    expect(
      'a reply stopped while thinking can be written again',
      (await page.getByRole('button', { name: /^Copy/ }).count()) === 0
    );
    await page.close();
  },

  // A press that takes away the button it was on leaves focus somewhere
  // near, rather than at the top of the page. Safari gives a clicked button
  // no focus at all, so each engine is tried.
  async 'focus-keeps-its-place'({ playwright, app, expect: say }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      const expect = (step, ...rest) => say(`${step}, ${type}`, ...rest);
      try {
        const page = await signedIn(browser, app, SIZES[0]);
        const lands = (step, wanted) =>
          page
            .waitForFunction(
              selector => document.activeElement?.matches(selector),
              wanted,
              { timeout: 4000 }
            )
            .then(
              () => expect(step, true),
              async () =>
                expect(
                  step,
                  false,
                  await page.evaluate(() =>
                    document.activeElement.outerHTML.slice(0, 120)
                  )
                )
            );
        await page.goto(`${app}/app/chats`);
        await press(page, /^Options for /)
          .last()
          .click();
        await page
          .locator(PANEL)
          .getByRole('button', { name: 'Archive' })
          .click();
        await lands('archiving a chat moves to one near it', '[id^="chat-"]');
        await press(page, /^Options for /)
          .last()
          .click();
        await page
          .locator(PANEL)
          .getByRole('button', { name: 'Delete' })
          .click();
        await page
          .getByRole('alertdialog')
          .or(page.getByRole('dialog'))
          .getByRole('button', { name: 'Delete' })
          .click();
        await lands('deleting a chat moves to one near it', '[id^="chat-"]');

        await page.goto(`${app}/app/settings/memory`);
        await page
          .getByRole('button', { name: /^Edit: / })
          .first()
          .click();
        await lands('editing a memory moves to its box', '#memory-edit');
        await page.keyboard.press('Enter');
        await lands('saving it moves back to its button', '[id^="edit-"]');
        await page
          .getByRole('button', { name: /^Forget: / })
          .first()
          .click();
        await lands('forgetting one moves to the next', '[id^="forget-"]');

        await page.goto(`${app}/app/settings/team`);
        await page.getByLabel('Their email').fill('someone@example.com');
        await press(page, 'Send invitation').click();
        await lands('sending an invitation stays in the form', '#invite-email');
        await press(
          page,
          'Revoke the invitation to someone@example.com'
        ).click();
        await lands('revoking one moves to the next', '[data-revoke]');

        // A new account is an owner too, so everyone else's role has a menu:
        // enough rows for the last one's neighbor not to be the first.
        await page.evaluate(async () => {
          const email = 'nia@example.com';
          const post = async (path, body) => {
            const answer = await fetch(path, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            });
            if (!answer.ok)
              throw new Error(`${path} answered ${answer.status}`);
          };
          await post('/api/sign-up', { name: 'Nia Test', email, terms: true });
          const sent = await fetch(`/api/demo/outbox?to=${email}`);
          const { messages } = await sent.json();
          await post('/api/sign-up/verify', { code: messages[0].code });
          await post('/api/sign-up/password', {
            password: 'correct horse battery staple',
          });
        });
        await page.goto(`${app}/app/settings/team`);
        await page.getByText('Nia Test (you)').waitFor();
        await page
          .getByRole('columnheader', { name: 'Name' })
          .getByRole('button')
          .click();
        const roles = page.locator('[data-role-menu]');
        const names = await roles.evaluateAll(all =>
          all.map(each => each.getAttribute('aria-label'))
        );
        expect('three people have a role menu', names.length === 3, names);
        await roles.last().click();
        await page
          .locator(PANEL)
          .getByRole('button', { name: 'Remove from the team' })
          .click();
        await page
          .getByRole('alertdialog')
          .or(page.getByRole('dialog'))
          .getByRole('button', { name: 'Remove' })
          .click();
        await lands(
          'removing the last person moves to the one before',
          `[aria-label="${names.at(-2)}"]`
        );

        await page.goto(`${app}/app/chats/slides`);
        await press(page, 'Switch to Current').click();
        await lands('switching models moves to the composer', 'textarea');
        await press(page, 'Chat options').click();
        await press(page, 'Delete this chat').click();
        await press(page, 'Yes, delete it').click();
        await page.waitForURL(`${app}/app`);
        await lands('deleting the open chat moves to the page', 'main');
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },

  // The public pages: a search that covers what an article says, a question
  // sent with Enter, and a header that knows who is signed in.
  async 'the-site-listens'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    await page.goto(`${app}/help`);
    await page.getByRole('combobox', { name: 'Search help' }).fill('refill');
    await page.getByRole('option', { name: /message cap/ }).waitFor();
    expect('help search covers what an article says', true);
    for (const path of ['/help', '/s/none']) {
      await page.goto(`${app}${path}`);
      await page.getByRole('link', { name: 'Open Skimstone' }).waitFor();
      const asked = await page.getByRole('link', { name: 'Sign in' }).count();
      expect(`${path} doesn't ask a signed-in person to sign in`, asked === 0);
    }
    await page.goto(app);
    const box = page.getByRole('textbox', { name: 'Your question' });
    await box.fill('One line');
    await box.press('Shift+Enter');
    expect(
      'Shift and Enter adds a line',
      (await box.inputValue()) === 'One line\n'
    );
    await box.press('Enter');
    await page.waitForURL(`${app}/app`);
    expect('Enter asks', true);
    await page.close();
  },

  // A page opened at a section scrolls to it. Going back to that page returns
  // to where the visitor had scrolled since, from another public page and
  // from the app, which has a layout of its own.
  async 'back-returns-to-place'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    // Each address opens as in a new tab, with no scroll place kept.
    await page.addInitScript(() => sessionStorage.clear());
    const settled = (test, wanted) =>
      page.waitForFunction(test, wanted, { timeout: 5000 }).then(
        () => true,
        () => false
      );
    const atSection = id =>
      settled(
        id =>
          window.scrollY > 0 &&
          Math.abs(document.getElementById(id)?.getBoundingClientRect().top) <
            200,
        id
      );
    for (const [to, there] of [
      ['/pricing', 'a public page'],
      ['/app', 'the app'],
    ]) {
      await page.goto('about:blank');
      await page.goto(`${app}/features#models`);
      expect(
        `the address opens at its section, ${there}`,
        await atSection('models')
      );
      await page.evaluate(() => window.scrollTo(0, 150));
      await settled(() => window.scrollY === 150);
      // Clicked in the page, since the mouse would scroll to the link first.
      await page
        .locator(`a[href="${to}"]`)
        .first()
        .evaluate(link => link.click());
      await page.waitForURL(`${app}${to}`);
      await page.locator('#models').waitFor({ state: 'detached' });
      await page.goBack();
      await page.locator('#models').waitFor();
      // Two frames, so a scroll the page makes once it's drawn has happened.
      await page.evaluate(
        () =>
          new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
      await settled(() => Math.abs(window.scrollY - 150) <= 1);
      const at = await page.evaluate(() => window.scrollY);
      expect(`Back from ${there} returns to it`, Math.abs(at - 150) <= 1, at);
    }

    // The same where the section was reached by a plain link on its page.
    await page.goto(`${app}/legal`);
    await page.locator('a[href="#document"]').evaluate(link => link.click());
    await settled(() => window.location.hash === '#document');
    await page.evaluate(() => window.scrollTo(0, 700));
    await settled(() => window.scrollY === 700);
    await page
      .locator('a[href="/pricing"]')
      .first()
      .evaluate(link => link.click());
    await page.waitForURL(`${app}/pricing`);
    await page.locator('#document').waitFor({ state: 'detached' });
    await page.goBack();
    await page.locator('#document').waitFor();
    await page.evaluate(
      () =>
        new Promise(done =>
          requestAnimationFrame(() => requestAnimationFrame(done))
        )
    );
    await settled(() => Math.abs(window.scrollY - 700) <= 1);
    const read = await page.evaluate(() => window.scrollY);
    expect(
      'Back returns to it after a plain link too',
      Math.abs(read - 700) <= 1,
      read
    );

    // The page the tab opened at has a place of its own, apart from the one
    // a plain link made.
    await page.goto(app);
    const follow = async (to, path) => {
      await page
        .locator(`a[href="${to}"]`)
        .first()
        .evaluate(link => link.click());
      await page.waitForURL(`${app}${path ?? to}`);
    };
    await page.locator('a[href="/legal"]').first().waitFor();
    await follow('/legal');
    await follow('#document', '/legal#document');
    await page.evaluate(() => window.scrollTo(0, 700));
    await settled(() => window.scrollY === 700);
    await follow('/pricing');
    await page.locator('#document').waitFor({ state: 'detached' });
    for (const back of ['/legal#document', '/legal', '/']) {
      await page.goBack();
      await page.waitForURL(`${app}${back}`);
    }
    await page.locator('#document').waitFor({ state: 'detached' });
    await page.evaluate(
      () =>
        new Promise(done =>
          requestAnimationFrame(() => requestAnimationFrame(done))
        )
    );
    const home = await page.evaluate(() => window.scrollY);
    expect('Back to the first page keeps its own place', home === 0, home);

    // Back from one section of a page to another moves the page with it.
    await page.goto(`${app}/legal`);
    await page.locator('#document').waitFor();
    const links = await page
      .locator('main a[href^="#"]:not([href="#document"])')
      .evaluateAll(all => all.map(link => link.getAttribute('href')));
    const [from, to] = [links[0], links.at(-1)];
    await page.goto('about:blank');
    await page.goto(`${app}/legal${from}`);
    await atSection(from.slice(1));
    const top = await page.evaluate(() => window.scrollY);
    await page.locator(`a[href="${to}"]`).evaluate(link => link.click());
    await settled(top => window.scrollY > top + 200, top);
    await page.goBack();
    expect(
      'Back between two sections moves to the first',
      await settled(top => Math.abs(window.scrollY - top) <= 1, top),
      await page.evaluate(() => window.scrollY)
    );

    // Followed in the page, a link to a section still goes there, and so
    // does the current page's own breadcrumb, a plain link.
    await page.goto(app);
    await page
      .locator('a[href="/features#models"]')
      .first()
      .evaluate(link => link.click());
    expect('a link to a section goes to it', await atSection('models'));
    await page.goto(`${app}/legal`);
    const crumb = page.locator('a[href="#document"]');
    await crumb.waitFor();
    const doc = () =>
      Math.abs(document.getElementById('document').getBoundingClientRect().top);
    await crumb.evaluate(link => link.click());
    const first = await settled(() => window.location.hash === '#document');
    expect(
      'the breadcrumb goes to the document',
      first && (await page.evaluate(doc)) < 200,
      await page.evaluate(doc)
    );
    await page.close();
  },

  // The app's pages scroll inside its frame, not the window. Back and a reload
  // return to where each was left, and a link opens a page at its top and a
  // chat at its end. In all three browsers, since they differ in when a page
  // moves as it comes back.
  async 'back-returns-inside-the-app'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await signedIn(browser, app, { width: 390, height: 560 });
        // The page's own scrolling element, which is the frame's tallest.
        const place = to =>
          page.evaluate(to => {
            const [found] = [...document.querySelectorAll('main, main *')]
              .filter(
                node =>
                  /auto|scroll/.test(getComputedStyle(node).overflowY) &&
                  node.scrollHeight > node.clientHeight + 1
              )
              .sort((a, b) => b.clientHeight - a.clientHeight);
            if (!found) return null;
            if (to !== undefined) found.scrollTop = to;
            return {
              at: Math.round(found.scrollTop),
              end: found.scrollHeight - found.clientHeight,
            };
          }, to);
        const near = (at, wanted) =>
          at !== undefined && Math.abs(at - wanted) <= 2;
        const comes = async test => {
          let last;
          for (let i = 0; i < 100; i++) {
            last = await place();
            if (test(last)) break;
            await page.waitForTimeout(50);
          }
          // Still there a moment later, so nothing moved it since.
          await page.waitForTimeout(300);
          last = await place();
          return [test(last), last];
        };
        const go = async path => {
          await page
            .locator(`a[href="${path}"]`)
            .first()
            .evaluate(link => link.click());
          await page.waitForURL(`${app}${path}`);
        };
        for (const [path, opens] of [
          ['/app/settings/billing', 'top'],
          ['/app/account/security', 'top'],
          ['/app/chats', 'top'],
          ['/app/projects/garden', 'top'],
          ['/app/chats/landlord', 'end'],
        ]) {
          const name = `${path} in ${type}`;
          const opened = last =>
            last && near(last.at, opens === 'end' ? last.end : 0);
          await page.goto(`${app}${path}`);
          const [ok, first] = await comes(opened);
          expect(`${name} opens at its ${opens}`, ok, first);
          const left = 120;
          await place(left);
          await page.waitForTimeout(100);
          const to = path === '/app/chats' ? '/app' : '/app/chats';
          await go(to);
          await page.goBack();
          await page.waitForURL(`${app}${path}`);
          const back = await comes(last => near(last?.at, left));
          expect(`Back returns to ${name}`, ...back);
          await page.reload();
          const reloaded = await comes(last => near(last?.at, left));
          expect(`a reload keeps ${name}`, ...reloaded);
        }

        // The project page draws another layout at a laptop's width, which
        // keeps its place as the first one did.
        await page.goto(`${app}/app/projects/garden`);
        await comes(last => last);
        await page.setViewportSize({ width: 1280, height: 300 });
        await page.getByRole('separator').first().waitFor();
        const wide = await comes(last => last?.end > 60);
        expect(`a wide project scrolls in ${type}`, ...wide);
        await place(60);
        await page.waitForTimeout(100);
        await go('/app/chats');
        await page.goBack();
        await page.waitForURL(`${app}/app/projects/garden`);
        const resized = await comes(last => near(last?.at, 60));
        expect(`a project made wider keeps its place in ${type}`, ...resized);
        await page.setViewportSize({ width: 390, height: 560 });

        // A chat left on an earlier, longer take of its last reply. With
        // reduced motion the new one lands whole, with nothing to stop.
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.goto(`${app}/app/chats/sourdough`);
        const again = page.getByRole('button', { name: 'Write it again' });
        await again.last().press('Enter');
        await page
          .getByRole('button', { name: /^Stop/ })
          .first()
          .press('Enter');
        await again.last().waitFor();
        // The new take can be too short to scroll at all.
        const short = (await place())?.end ?? 0;
        await page
          .getByRole('button', { name: 'Earlier take' })
          .last()
          .press('Enter');
        const long = await comes(last => last?.end > short + 100);
        expect(`the earlier take is longer in ${type}`, ...long);
        const read = long[1].end - 40;
        await place(read);
        await page.waitForTimeout(100);
        await go('/app/chats');
        await page.goBack();
        await page.waitForURL(`${app}/app/chats/sourdough`);
        const taken = await comes(last => near(last?.at, read));
        expect(`Back returns to an earlier take in ${type}`, ...taken);
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },

  // What a page was asked to show is in its address, so Back and a link open
  // it the same way.
  async 'the-chats-keep-their-filter'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    const search = page.getByLabel('Search every chat');
    const pinned = page.getByRole('radio', { name: 'Pinned' });
    const rows = page.locator('main a[id^="chat-"]');
    const titles = async () => (await rows.allInnerTexts()).join();
    await page.goto(`${app}/app/chats`);
    await rows.first().waitFor();
    const every = await titles();
    await search.pressSequentially('the', { delay: 5 });
    await pinned.press('Space');
    await page.waitForFunction(
      () =>
        document.querySelectorAll('main a[id^="chat-"]').length > 0 &&
        document.querySelectorAll('main a[id^="chat-"]').length < 4
    );
    await page.waitForURL(/q=the&show=pinned/);
    const listed = await titles();
    await rows.first().evaluate(link => link.click());
    await page.waitForURL(/\/app\/chats\/\w+$/);
    await page.goBack();
    await search.waitFor();
    expect(
      'Back finds the chats as they were filtered',
      (await comesTo(page, titles, listed)) &&
        (await search.inputValue()) === 'the' &&
        (await pinned.isChecked()),
      page.url()
    );
    const address = page.url();
    await follow(page, '/app/chats');
    expect(
      'the link to every chat shows every chat',
      (await comesTo(page, titles, every)) && (await search.inputValue()) === ''
    );
    await page.goto(address);
    expect(
      'the address opens them filtered',
      listed !== every && (await comesTo(page, titles, listed))
    );
    await page.goto(`${app}/app/chats?from=2026-11-05`);
    const start = page.getByLabel('Start date');
    await start.click();
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await start.pressSequentially('5', { delay: 60 });
    await search.focus();
    expect(
      'typing a new year keeps the month and day',
      await comesTo(
        page,
        async () => new URL(page.url()).searchParams.get('from'),
        '2025-11-05'
      ),
      page.url()
    );
    await page.close();
  },

  async 'help-articles-have-addresses'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    const focused = () => page.evaluate(() => document.activeElement?.id);
    await page.goto(`${app}/help`);
    await page
      .getByRole('link', { name: 'Turn memory off, or forget one thing' })
      .press('Enter');
    await page.locator('#article').waitFor();
    expect(
      'an article takes the focus',
      await comesTo(page, focused, 'article'),
      await focused()
    );
    const article = page.url();
    await page.goto(article);
    expect(
      'an article opens from its address',
      await comesTo(
        page,
        () => page.locator('#article').innerText({ timeout: 500 }),
        'Turn memory off, or forget one thing'
      ),
      article
    );
    await page.goto(`${app}/help`);
    await page
      .getByRole('link', { name: 'Turn memory off, or forget one thing' })
      .press('Enter');
    await page.locator('#article').waitFor();
    await page.goBack();
    expect(
      'Back from an article is the list',
      (await comesTo(page, () => page.locator('#read-title').count(), 1)) &&
        page.url() === `${app}/help`,
      page.url()
    );
    await page.close();
  },

  async 'the-changelog-keeps-its-page'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    const first = () => page.locator('main h2').first().innerText();
    await page.goto(`${app}/changelog`);
    const newest = await first();
    await page.getByRole('button', { name: 'Page 2' }).click();
    await page.waitForFunction(
      newest => document.querySelector('main h2').textContent !== newest,
      newest
    );
    const older = await first();
    // The list turns before the address does.
    await page.waitForURL(/page=2/);
    await follow(page, '/apps');
    await page.waitForURL(`${app}/apps`);
    await page.goBack();
    expect('Back finds the second page', await comesTo(page, first, older));
    await page.goBack();
    expect('and then the first', await comesTo(page, first, newest));
    await page.close();
  },

  async 'a-half-typed-question-waits'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    await page.goto(app);
    const box = page.getByRole('textbox', { name: 'Your question' });
    await box.fill('half a question');
    await follow(page, '/pricing');
    await page.waitForURL(`${app}/pricing`);
    await page.goBack();
    const typed = await box.inputValue();
    expect('Back finds it', typed === 'half a question', typed);
    await box.press('Enter');
    await page.waitForURL(`${app}/app`);
    await page.goBack();
    const left = await box.inputValue();
    expect('and once sent, the box is empty', left === '', left);
    const model = page.getByRole('button', { name: /^Model/ });
    const usual = await model.innerText();
    await model.click();
    await page.getByRole('button', { name: /^Ripple/ }).click();
    const chosen = await model.innerText();
    await box.fill('one more');
    await box.press('Enter');
    // The app takes the model on for the question, and drops it once sent.
    await page.waitForURL(`${app}/app`);
    await page.getByRole('textbox').first().press('Enter');
    await page.waitForURL(/\/app\/chats\//);
    await page.goBack();
    await page.waitForURL(`${app}/app`);
    await page.goBack();
    await box.waitFor();
    const now = await model.innerText();
    expect(
      'and a model picked for one question goes with it',
      chosen !== usual && now === usual,
      { usual, chosen, now }
    );
    await page.close();
  },

  // A link can name the plan to pay for, a press that can't go through says
  // so, and Back after paying never opens the form again.
  async 'paying-is-done-once'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    const titled = title =>
      page
        .waitForFunction(
          title =>
            document.activeElement?.tagName === 'H1' &&
            document.activeElement.textContent === title,
          title,
          { timeout: 4000 }
        )
        .then(
          () => expect(`"${title}" takes the focus`, true),
          () => expect(`"${title}" takes the focus`, false)
        );
    await page.goto(`${app}/checkout?plan=pro`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    const title = await page.getByRole('heading', { level: 1 }).innerText();
    expect('the address names the plan', title === 'Pay for Pro', title);
    const number = page.locator('#checkout-card-number');
    await number.press('Enter');
    expect(
      'a press that is held up is said',
      await page
        .getByRole('status')
        .filter({ hasText: 'Not sent yet' })
        .waitFor({ state: 'attached', timeout: 4000 })
        .then(
          () => true,
          () => false
        )
    );

    await page.goto(`${app}/plan?plan=pro`);
    await page
      .getByRole('button', { name: 'Continue with Pro' })
      .press('Enter');
    await titled('Pay for Pro');
    const pay = page.getByRole('button', { name: /^Pay / });
    await number.pressSequentially('0000000000000002');
    await page.locator('#checkout-card-expiry').pressSequentially('0830');
    await page.locator('#checkout-card-code').fill('123');
    await page.getByLabel(/^Post/).fill('00417');
    await page.getByRole('checkbox').press('Space');
    // The alert speaks for the first decline, and stays as it is for a second.
    const again = page
      .getByRole('status')
      .filter({ hasText: 'Your card was declined' });
    await pay.press('Enter');
    await page.getByRole('alert').first().waitFor();
    await page.waitForTimeout(800);
    expect('a first decline is said once', (await again.count()) === 0);
    await pay.press('Enter');
    expect(
      'a second decline is said too',
      await comesTo(page, () => again.count(), 1)
    );
    await number.fill('');
    await number.pressSequentially('0000000000000000');
    await pay.press('Enter');
    await page.waitForURL(`${app}/checkout/done`);
    await titled('You’re on Pro');
    await page.goBack();
    await page.waitForURL(url => !url.href.endsWith('/done'));
    expect(
      'Back after paying is the plan, not the form',
      page.url() === `${app}/plan?plan=pro`,
      page.url()
    );
    await page.close();
  },

  // A file sent in the visit opens over the page, as the demo's own do.
  async 'sent-files-open'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    await page.goto(`${app}/app`);
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles([
        {
          name: 'dot.svg',
          mimeType: 'image/svg+xml',
          buffer: Buffer.from(
            '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="20"/></svg>'
          ),
        },
        {
          name: 'costs.csv',
          mimeType: 'text/csv',
          buffer: Buffer.from('item,cost\nCafé,£4'),
        },
        {
          name: 'plan.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4'),
        },
      ]);
    await page.getByRole('textbox').first().fill('What do these say?');
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/app\/chats\//);
    const viewer = page.getByRole('dialog');
    for (const [name, holds] of [
      ['dot.svg', viewer.getByRole('img', { name: 'dot.svg' })],
      ['costs.csv', viewer.getByText('Café,£4')],
      ['plan.pdf', viewer.getByText('no preview here')],
    ]) {
      const card = page
        .getByRole('article')
        .locator('a, button')
        .filter({ hasText: name })
        .first();
      await card.press('Enter');
      expect(
        `${name} opens in the viewer`,
        await holds.waitFor({ timeout: 4000 }).then(
          () => true,
          () => false
        )
      );
      expect(
        `${name} can still be downloaded`,
        (await viewer
          .getByRole('link', { name: 'Download' })
          .getAttribute('download', { timeout: 4000 })
          .catch(() => null)) === name
      );
      await page.keyboard.press('Escape');
      await viewer.waitFor({ state: 'detached' });
    }
    await page.close();
  },

  // The files a reply read and the prompts under it each say what they are.
  async 'groups-have-names'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    for (const [chat, name] of [
      ['spending', 'Read from'],
      ['sourdough', 'Follow-ups the demo can answer'],
    ]) {
      await page.goto(`${app}/app/chats/${chat}`);
      expect(
        `"${name}" is a group`,
        await page
          .getByRole('group', { name })
          .first()
          .waitFor({ timeout: 5000 })
          .then(
            () => true,
            () => false
          )
      );
    }
    await page.close();
  },

  // Where the focus goes when a press takes its own button away, on the
  // public pages and in a chat.
  async 'focus-goes-to-what-changed'({ browser, app, expect }) {
    const page = await signedIn(browser, app, SIZES[0]);
    const lands = async (step, wanted) => {
      const ok = await page
        .waitForFunction(
          wanted => document.activeElement?.matches(wanted),
          wanted,
          { timeout: 4000 }
        )
        .then(
          () => true,
          () => false
        );
      expect(
        step,
        ok,
        ok
          ? undefined
          : await page.evaluate(() =>
              document.activeElement.outerHTML.slice(0, 120)
            )
      );
    };
    const news = page.getByRole('button', { name: 'Close this news' });
    await page.goto(app);
    await news.press('Enter');
    await lands("closing the news moves to the page's title", '#home-title');
    await page.goto(`${app}/features`);
    const forget = page.getByRole('button', { name: /^Forget: / });
    await forget.first().waitFor();
    for (let left = (await forget.count()) - 1; left >= 0; left--) {
      await forget.first().press('Enter');
      await lands(
        `forgetting a note moves on, ${left} left`,
        left > 0 ? '[data-forget]' : '#put-back'
      );
    }
    await page.getByRole('button', { name: 'Put them back' }).press('Enter');
    await lands('putting them back moves to the first', '[data-forget]');

    await page.goto(`${app}/changelog`);
    const email = page.getByLabel('Your email address');
    await email.fill('someone@example.com');
    await email.press('Enter');
    await lands('subscribing moves to the word that it worked', '#subscribed');

    for (const [chat, name] of [
      ['sourdough', 'Write it again'],
      ['landlord', 'Try again'],
    ]) {
      await page.goto(`${app}/app/chats/${chat}`);
      await page.getByRole('button', { name }).last().press('Enter');
      await lands(`"${name}" moves to the new reply`, '[data-message]');
    }
    await page.close();
  },

  async 'closed-news-stays-closed'({ browser, app, expect }) {
    const page = await browser.newPage({ viewport: SIZES[0] });
    const news = page.getByRole('button', { name: 'Close this news' });
    await page.goto(app);
    await news.click();
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    expect('it is still closed after a reload', (await news.count()) === 0);
    await page.close();
  },

  async 'nothing-floats-over-the-topics'({ browser, app, expect }) {
    const page = await browser.newPage({ viewport: SIZES[1] });
    await page.goto(`${app}/help`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    const floating = await page.evaluate(
      () =>
        [
          ...document.querySelectorAll('a[aria-label="Write to support"]'),
        ].filter(link => link.getBoundingClientRect().width > 0).length
    );
    expect('no round button on a phone', floating === 0, floating);
    await page.close();
  },

  // Each date field is typed into as plain text, on a laptop and on a phone,
  // and says why it left out what it couldn't take.
  async 'dates-are-typed'({ browser, app, expect }) {
    const says = (page, text) => page.locator('main .help', { hasText: text });
    const from = async page => new URL(page.url()).searchParams.get('from');

    // Past the calendar's button, which is part of the field.
    const leaves = async on => {
      await on.keyboard.press('Tab');
      await on.keyboard.press('Tab');
    };

    const page = await signedIn(browser, app, SIZES[0]);
    await page.goto(`${app}/app/chats`);
    const start = page.getByLabel('Start date');
    const end = page.getByLabel('End date');
    const search = page.getByLabel('Search every chat');
    for (const typed of ['11/05/2026', '11052026', '2026-11-05']) {
      await start.fill('');
      await search.focus();
      await comesTo(page, () => from(page), null);
      await start.click();
      await page.keyboard.type(typed);
      expect(
        `${typed} is typed with the calendar shut`,
        (await page.getByRole('grid').count()) === 0
      );
      await search.focus();
      expect(
        `the chats start at ${typed}`,
        await comesTo(page, () => from(page), '2026-11-05'),
        page.url()
      );
    }
    const heard = text =>
      page
        .getByRole('status')
        .filter({ hasText: text })
        .waitFor({ state: 'attached' })
        .then(
          () => true,
          () => false
        );
    await start.fill('31/12/2026');
    await end.fill('12/20/2026');
    expect(
      'why a date was refused is said aloud',
      await heard("“31/12/2026” isn't a date")
    );
    await search.focus();
    expect(
      'a date that is none is named, whatever the other end says',
      await says(page, "“31/12/2026” isn't a date").isVisible()
    );
    expect(
      'and the field says it is wrong',
      (await start.getAttribute('aria-invalid')) === 'true'
    );
    await start.fill('11/06/2026');
    await search.focus();
    expect(
      'and a good one clears it',
      (await says(page, 'as MM/DD/YYYY').isVisible()) &&
        (await comesTo(page, () => from(page), '2026-11-06')),
      page.url()
    );
    expect(
      'and it no longer says it is wrong',
      (await start.getAttribute('aria-invalid')) === null
    );
    await end.fill('11/01/2026');
    await search.focus();
    expect(
      'a last day before the first says so',
      await says(page, 'comes before the first').isVisible()
    );
    await start.fill('');
    await end.fill('');
    await search.fill('nothing says this');
    await start.fill('31/12/2026');
    await search.focus();
    await says(page, "isn't a date").waitFor();
    await page.getByRole('button', { name: 'Clear the search' }).click();
    expect(
      'clearing the search clears what was wrong',
      await says(page, 'as MM/DD/YYYY').isVisible()
    );

    await page.goto(`${app}/app/settings/usage`);
    const day = page.getByLabel('Day', { exact: true });
    await day.fill('12/05/2026');
    await leaves(page);
    expect(
      'a typed day is picked in the month beside it',
      await comesTo(
        page,
        () =>
          page
            .getByRole('gridcell', { selected: true })
            .first()
            .innerText()
            .then(text => text.trim()),
        '5'
      )
    );
    await day.fill('11/05/2026');
    await leaves(page);
    expect(
      'a day outside the month says so',
      await says(page, 'Only December 1 to').isVisible()
    );

    await page.goto(`${app}/app/settings/memory`);
    const pause = page.getByLabel('Pause memory until');
    const soon = await page.evaluate(() => {
      const date = new Date();
      date.setDate(date.getDate() + 10);
      return date.toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
      });
    });
    for (const [typed, shown] of [
      [`${soon}, 5:00 PM`, `${soon}, 5:00 PM`],
      [`${soon} 9am`, `${soon}, 9:00 AM`],
      [`${soon} 17:30`, `${soon}, 5:30 PM`],
    ]) {
      await pause.click();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type(typed);
      await leaves(page);
      const written = async () =>
        (await pause.inputValue()).replace(/\s/g, ' ');
      expect(
        `memory pauses until ${typed}`,
        (await comesTo(page, written, shown)) &&
          (await says(page, 'Nothing new is kept').isVisible()),
        await written()
      );
    }
    await pause.fill('01/05/2020, 5:00 PM');
    await leaves(page);
    expect(
      'a time gone by says so',
      await says(page, 'That time has passed').isVisible()
    );
    await page.close();

    for (const width of [390, 320]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const phone = await signedIn(context, app, { width, height: 844 });
      for (const [path, label, typed] of [
        ['chats?from=2026-11-05&to=2026-12-20', 'End date', '12/28/2026'],
        ['settings/usage', 'Day', '12/05/2026'],
        ['settings/memory', 'Pause memory until', `${soon}, 10:30 PM`],
      ]) {
        await phone.goto(`${app}/app/${path}`);
        const field = phone.getByLabel(label, { exact: true });
        await field.fill(typed);
        await field.blur();
        const found = await field.evaluate(input => ({
          type: input.type,
          value: input.value.replace(/\s/g, ' '),
          cut: input.scrollWidth > input.clientWidth,
          wide:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        }));
        expect(
          `${label} is typed and shown whole at ${width}px`,
          found.type === 'text' &&
            found.value === typed &&
            !found.cut &&
            !found.wide,
          found
        );
      }
      await context.close();
    }
  },

  async 'quiet-hours-are-one-field'({ browser, app, expect }) {
    for (const size of SIZES) {
      const at = `at ${size.width}px`;
      const page = await signedIn(browser, app, size);
      await page.goto(`${app}/app/settings`);
      const start = page.getByLabel('Start time');
      const end = page.getByLabel('End time');
      await start.waitFor();
      expect(
        `quiet hours are off to begin with ${at}`,
        await start.isDisabled()
      );
      await page
        .getByRole('checkbox', {
          name: 'Hold notifications during quiet hours',
        })
        .press('Space');
      const cut = field => field.evaluate(n => n.scrollWidth > n.clientWidth);
      expect(
        `both times are shown whole, with AM and PM ${at}`,
        (await start.inputValue()) === '10:00 PM' &&
          (await end.inputValue()) === '7:00 AM' &&
          !(await cut(start)) &&
          !(await cut(end)),
        [await start.inputValue(), await end.inputValue()]
      );
      const ends = page.getByText(/^Ends the next/);
      expect(
        `a night says it ends the next morning ${at}`,
        (await ends.innerText()) === 'Ends the next morning.'
      );
      await start.click();
      const panel = page.getByRole('dialog', { name: 'Choose time range' });
      await panel.waitFor();
      const box = await panel.boundingBox();
      expect(
        `the open panel stays in the window ${at}`,
        box.x >= 0 && box.x + box.width <= size.width,
        box
      );
      await page.keyboard.press('Escape');
      await start.fill('1:00 PM');
      await end.fill('5:30 PM');
      await end.press('Enter');
      expect(
        `an afternoon ends the same day, so nothing more is said ${at}`,
        (await comesTo(page, () => end.inputValue(), '5:30 PM')) &&
          (await comesTo(page, () => ends.count(), 0)),
        [await start.inputValue(), await end.inputValue()]
      );
      await end.fill('1:00 PM');
      await end.press('Enter');
      expect(
        `the same time twice runs to the next day ${at}`,
        await comesTo(
          page,
          () => ends.allInnerTexts().then(String),
          'Ends the next day.'
        ),
        await ends.allInnerTexts()
      );
      await page.close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`ai-assistant-web: ${name}`);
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
        log?.(
          `  failed: runs (${String(error.stack ?? error)
            .split('\n')
            .filter(line => /Error|waiting|browser.mjs/.test(line))
            .join(' ')})`
        );
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error.stack ?? error),
        });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
