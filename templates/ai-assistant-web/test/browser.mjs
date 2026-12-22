/**
 * Skimstone's menus, account pages and stand-in controls, at a phone's size
 * and at a laptop's, in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test ai-assistant-web`),
 * signed in as the demo's first account. Every menu and popover opens whole
 * inside the window with room round its content, including the ones at the
 * foot of the nav, in a table's last row and near the top of a page (#2720).
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const SIZES = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
];

/** The least room between a panel's edge and its content, in pixels. */
const ROOM = 7;

/** A page at `size`, signed in as the demo's first account. */
async function signedIn(browser, app, size, reducedMotion = 'reduce') {
  const page = await browser.newPage({ viewport: size, reducedMotion });
  page.setDefaultTimeout(20_000);
  await page.goto(`${app}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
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

const PANEL = '.popover-content:visible';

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

const SCENARIOS = {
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

      await page.goto(`${app}/app/chats`);
      await press(page, /^Options for/).click();
      await panelFits(page, expect, `the last chat's menu, ${size.width}`);

      await page.goto(`${app}/app/settings/team`);
      await press(page, /^Yuna Sato:/).click();
      await panelFits(page, expect, `the last person's role, ${size.width}`);
      await page.locator(PANEL).getByRole('button', { name: 'Admin' }).click();
      const role = await press(page, /^Yuna Sato:/).getAttribute('aria-label');
      expect(
        `the role picked is the role shown, ${size.width}`,
        role === 'Yuna Sato: Admin',
        role
      );

      await page.goto(`${app}/app`);
      const pinned = page.getByRole('button', { name: 'Pinned' });
      await page.getByText('What are we thinking about?').waitFor();
      if (!(await pinned.isVisible()))
        await page.locator('.app-frame-burger').click();
      await pinned.click();
      await panelFits(page, expect, `the pinned chats, ${size.width}`);
      await page.keyboard.press('Tab');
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
    const all = page.getByRole('button', { name: 'Show the most read' });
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

  // A screen reader hears that a stopped reply stopped, not that it
  // finished.
  async 'a-stopped-reply-says-so'({ browser, app, expect }) {
    // With reduced motion a reply lands whole, with nothing to stop.
    const page = await signedIn(browser, app, SIZES[0], 'no-preference');
    await page.goto(`${app}/app`);
    await press(page, /Draft a firm/).click();
    await page.getByRole('button', { name: /^Stop/ }).click();
    const said = page.getByText('Reply stopped', { exact: true });
    await said.waitFor({ state: 'attached' });
    const finished = await page
      .getByText('Reply finished', { exact: true })
      .count();
    expect('stopping a reply is announced as stopped', finished === 0);
    await page.close();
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
        await SCENARIOS[name]({ browser, app, expect });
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
