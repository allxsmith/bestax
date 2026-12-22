/**
 * Slatewing's pages at a phone's width and a laptop's, in Chromium against a
 * build of the project, by docs/scripts/part-browser-test.mjs (`browser-test
 * ai-chat-app`), signed in as the demo's first account: its popovers keep
 * space round what they hold and stay clear of the window's edges, the
 * account pages keep space round theirs, and the controls that look like
 * they do something do it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const WIDTHS = [360, 390, 1280, 1440];
const ORDERS = '/app/chats/refactor-group-orders';

/** A signed-in page at `width`, with the mock API's worker in charge. */
async function signedIn(browser, app, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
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

/** Opens `path` and waits for the app's header. */
async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('header .title').first().waitFor();
}

/**
 * The open popover's space: the least between its edge and any control or
 * text it holds, and how far it sits from each side of the window, in pixels.
 */
const spaceIn = page =>
  page.locator('.popover-content').evaluate(panel => {
    const box = panel.getBoundingClientRect();
    const held = [...panel.querySelectorAll('button, input, p, label')].map(
      element => element.getBoundingClientRect()
    );
    return {
      inside: Math.min(
        ...held.flatMap(rect => [
          rect.left - box.left,
          rect.top - box.top,
          box.right - rect.right,
          box.bottom - rect.bottom,
        ])
      ),
      left: box.left,
      top: box.top,
      right: document.documentElement.clientWidth - box.right,
      bottom: window.innerHeight - box.bottom,
    };
  });

const SCENARIOS = {
  // Every popover this template draws keeps space on all four sides of what
  // it holds, and sits clear of the window's edges.
  async 'popovers-have-room'({ browser, app, expect }) {
    for (const width of WIDTHS) {
      const page = await signedIn(browser, app, width);
      for (const [name, path, trigger] of [
        ['the model picker', ORDERS, /^Model:/],
        ['the chat options', ORDERS, 'Chat options'],
        ['the project picker', '/app', /^Project:/],
        ["the composer's project picker", '/app', /^Project:/],
      ]) {
        await open(page, app, path);
        const buttons = page.getByRole('button', { name: trigger });
        await (
          name.startsWith('the composer') ? buttons.last() : buttons.first()
        ).click();
        // The panel fades in as it moves into place.
        await page
          .locator('.popover-content')
          .evaluate(panel =>
            Promise.all(panel.getAnimations().map(a => a.finished))
          );
        const space = await spaceIn(page);
        expect(
          `${name} keeps space round what it holds, ${width}`,
          space.inside >= 8,
          space
        );
        expect(
          `${name} sits clear of the window's edges, ${width}`,
          Math.min(space.left, space.top, space.right, space.bottom) >= 4,
          space
        );
      }
      await page.close();
    }
  },

  // The auth kit's pages keep space round them, and scroll in the frame.
  async 'account-pages-have-room'({ browser, app, expect }) {
    for (const width of WIDTHS) {
      const page = await signedIn(browser, app, width);
      for (const path of ['security', 'two-factor']) {
        await open(page, app, `/app/account/${path}`);
        const card = page.locator('main .card').first();
        await card.waitFor();
        const found = await card.evaluate(element => {
          const main = element.closest('main').getBoundingClientRect();
          const box = element.getBoundingClientRect();
          return {
            left: box.left - main.left,
            right: main.right - box.right,
            page:
              document.documentElement.scrollHeight -
              document.documentElement.clientHeight,
            across:
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          };
        });
        expect(
          `${path} keeps space beside its cards, ${width}`,
          Math.min(found.left, found.right) >= 16,
          found
        );
        expect(
          `${path} scrolls inside the frame alone, ${width}`,
          found.page <= 1 && found.across <= 0,
          found
        );
      }
      await page.close();
    }
  },

  // The drafted card's button works, and the card shows no other.
  async 'add-seats-adds-seats'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/chats/usage-meter');
    await page
      .getByRole('button', { name: /UsageMeter\.tsx in the side panel/ })
      .click();
    const panel = page.locator('.chat-panel');
    await panel.getByText('18 of 20 seats used').waitFor();
    await panel.getByRole('button', { name: 'Add seats' }).click();
    expect(
      'Add seats gives the plan more seats',
      await panel.getByText('18 of 25 seats used').isVisible()
    );
    const at = await page.evaluate(() => document.activeElement?.textContent);
    expect(
      'the focus is on the new count, since Add seats has gone',
      at?.startsWith('18 of 25 seats used'),
      { at }
    );
    expect(
      'no Manage button is left with nothing to do',
      (await panel.getByRole('button', { name: 'Manage' }).count()) === 0
    );
    await page.close();
  },

  // The header's project starts a new chat in that project.
  async 'project-tag-starts-a-chat'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/chats/usage-meter');
    await page
      .locator('header')
      .getByRole('button', { name: 'New chat in ui-kit' })
      .click();
    await page.waitForURL(`${app}/app`);
    const picked = await page
      .getByRole('button', { name: /^Project:/ })
      .first()
      .getAttribute('aria-label');
    expect('the new chat is in the project', picked === 'Project: ui-kit', {
      picked,
    });
    await page.close();
  },

  // Retry finishes the reply that failed, rather than saying the demo is
  // scripted.
  async 'retry-finishes-the-reply'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/chats/order-lookup-index');
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    const reply = page.locator('.chat-entry').last();
    await reply.getByRole('button', { name: 'Copy', exact: true }).waitFor();
    const text = await reply.innerText();
    expect(
      'the reply ends where the first one was cut off',
      text.includes('look for Index Scan'),
      { text: text.slice(-160) }
    );
    await page.close();
  },

  // Each page has one h1.
  async 'one-h1-a-page'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    for (const path of [
      '/app',
      ORDERS,
      '/app/settings',
      '/app/account/security',
    ]) {
      await open(page, app, path);
      if (path.includes('account'))
        await page.locator('main .card').first().waitFor();
      const count = await page.locator('h1').count();
      expect(`${path} has one h1`, count === 1, { count });
    }
    await page.close();
  },

  // A press that takes its button away moves the focus to the composer.
  async 'focus-goes-to-the-composer'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    const lands = async step => {
      // The button goes as the reply starts.
      await page.waitForTimeout(500);
      const at = await page.evaluate(() => document.activeElement?.tagName);
      expect(`${step} leaves the focus in the composer`, at === 'TEXTAREA', {
        at,
      });
    };
    for (const [path, name] of [
      ['/app/chats/order-lookup-index', 'Retry'],
      ['/app/chats/order-lookup-index', 'Retry with Kestrel'],
      ['/app/chats/webhook-retries', 'Run it'],
      ['/app/chats/debounce-search', /again|Regenerate/],
      ['/app', /^Refactor a function/],
    ]) {
      await open(page, app, path);
      await page
        .locator('main')
        .getByRole('button', { name, exact: typeof name === 'string' })
        .click();
      await lands(name);
    }
    await page.close();
  },

  // Deleting a chat, or starting one from its project tag, opens New chat.
  async 'leaving-a-chat-keeps-the-focus'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    const lands = async step => {
      await page.waitForURL(/\/app$/);
      await page.waitForTimeout(500);
      const at = await page.evaluate(() => document.activeElement?.tagName);
      expect(`${step} leaves the focus in the composer`, at === 'TEXTAREA', {
        at,
      });
    };
    await open(page, app, ORDERS);
    await page.getByRole('button', { name: /^New chat in / }).click();
    await lands('the project tag');
    await open(page, app, ORDERS);
    await page.getByRole('button', { name: 'Chat options' }).click();
    await page.getByRole('button', { name: 'Delete this chat' }).click();
    await page.getByRole('button', { name: 'Yes, delete it' }).click();
    await lands('deleting the chat');
    await page.close();
  },

  // A file card's button covers neither the file's name nor its tag.
  async 'file-cards-have-room'({ browser, app, expect }) {
    for (const width of [360, 390]) {
      const page = await signedIn(browser, app, width);
      for (const chat of ['usage-meter', 'webhook-retries']) {
        await open(page, app, `/app/chats/${chat}`);
        const buttons = page
          .locator('main')
          .getByRole('button', { name: /in the side panel$/ });
        await buttons.first().waitFor();
        const over = await buttons.evaluateAll(all =>
          all.flatMap(button => {
            const { left } = button.getBoundingClientRect();
            return [...button.parentElement.querySelectorAll('strong, .tag')]
              .filter(el => el.getBoundingClientRect().right > left)
              .map(el => el.textContent);
          })
        );
        expect(`${chat}'s cards keep clear, ${width}`, over.length === 0, {
          over,
        });
      }
      await page.close();
    }
  },

  // A command the user edits is the one the card says ran, and the reply
  // claims no result for it. Run as it stands, it keeps its own.
  async 'an-edited-command-is-the-one-that-ran'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    const main = page.locator('main');
    for (const command of ['pnpm test src/orders', null]) {
      await open(page, app, '/app/chats/webhook-retries');
      if (command) {
        await main.getByRole('button', { name: 'Edit', exact: true }).click();
        await main.getByLabel('Run a command: the text').fill(command);
      }
      await main.getByRole('button', { name: 'Run it' }).click();
      const ran = command ?? 'pnpm test src/webhooks';
      await main
        .getByText(command ? /no result to report/ : /9 webhook tests pass/)
        .waitFor({ timeout: 15000 });
      const note = await main
        .getByText(/^Ran pnpm test/)
        .first()
        .innerText();
      expect(`the card says it ran ${ran}`, note.includes(`Ran ${ran} `), {
        note,
      });
      if (command)
        expect(
          'the reply claims no webhook results',
          (await main.getByText(/9 webhook tests pass/).count()) === 0
        );
    }
    await page.close();
  },

  // Stopping a reply says so to a screen reader, not that it finished.
  async 'stop-says-stopped'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app');
    await page.getByRole('button', { name: /^Refactor a function/ }).click();
    await page.waitForURL(/\/app\/chats\//);
    await page.getByRole('button', { name: /^Stop/ }).click();
    const said = page.locator('main').getByText('Reply stopped');
    await said.first().waitFor({ state: 'attached', timeout: 5000 });
    expect('a stopped reply is announced as stopped', true);
    expect(
      'it is not announced as finished',
      (await page.locator('main').getByText('Reply finished').count()) === 0
    );
    await page.close();
  },

  // A chat started in the visit names its tab.
  async 'a-new-chat-names-its-tab'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app');
    await page.getByRole('button', { name: /^Write tests/ }).click();
    await page.waitForURL(/\/app\/chats\//);
    await page.locator('.chat-entry').first().waitFor();
    const title = await page.title();
    expect(
      "the tab has the chat's title",
      title === 'Write tests for parseCsv - Slatewing',
      { title }
    );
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
  const browser = await playwright.chromium.launch();
  const app = url.replace(/\/$/, '');
  try {
    for (const [scenario, steps] of Object.entries(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(scenario)) continue;
      const expect = (step, ok, found) => {
        const detail = ok || !found ? '' : JSON.stringify(found);
        results.push({ scenario, step, ok, detail });
        log(
          `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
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
  return results;
}
