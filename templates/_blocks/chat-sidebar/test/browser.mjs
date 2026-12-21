/**
 * The chat sidebar in Chromium, against a build of its preview (an invented
 * studio's chats about its code, counted back from a fixed Wednesday), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:chat-sidebar`):
 * the chats group by day with the open one current and what each waits on,
 * the search marks its matches and narrows to a project, the arrow keys move
 * through the results, Ctrl+K reaches the search from the folded rail, and on
 * a phone the column is a drawer.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = [
  'groups',
  'clock-change',
  'search',
  'keys',
  'prefix',
  'rail',
  'phone',
];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const record = (scenario, step, ok, detail = '') => {
    results.push({ scenario, step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  const guarded = async (scenario, steps) => {
    if (!scenarios.includes(scenario)) return;
    try {
      await steps();
    } catch (error) {
      record(scenario, 'a step threw', false, String(error?.message ?? error));
    }
  };
  const desktop = () =>
    browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await guarded('groups', async () => {
      const page = await desktop();
      await page.goto(`${app}/c/refactor`);
      const nav = page.getByRole('navigation', { name: 'Chats' });
      const labels = await nav.locator('.menu-label').allTextContents();
      record(
        'groups',
        'the chats group by day, newest first, after the projects',
        labels.join('|') === 'Projects|Today|Yesterday|Earlier this week|Older',
        labels.join('|')
      );
      // A project with no link of its own starts where the chats under it do.
      const projectAt = await nav
        .locator('.menu-list li', { hasText: 'orders-service' })
        .first()
        .evaluate(el =>
          Math.round(
            el.querySelector('.menu-item-icon').getBoundingClientRect().left
          )
        );
      const chatAt = await nav
        .getByRole('link', { name: /^Refactor groupOrdersByDay/ })
        .evaluate(el =>
          Math.round(
            el.getBoundingClientRect().left +
              parseFloat(getComputedStyle(el).paddingLeft)
          )
        );
      record(
        'groups',
        "a project's name lines up with a chat's",
        Math.abs(projectAt - chatAt) <= 1,
        `project ${projectAt}, chat ${chatAt}`
      );
      // A chat opened below the list's fold is scrolled into the list's view.
      const deep = await desktop();
      await deep.goto(`${app}/c/sku`);
      const inView = await deep
        .getByRole('navigation', { name: 'Chats' })
        .locator('[data-chat-item][aria-current="page"]')
        .evaluate(link => {
          const list = link.closest('.scroll-area-viewport');
          const box = list.getBoundingClientRect();
          const item = link.getBoundingClientRect();
          return {
            shown: item.top >= box.top && item.bottom <= box.bottom,
            page: document.scrollingElement.scrollTop,
          };
        });
      record(
        'groups',
        'a chat opened below the fold is scrolled into the list, and the page stays put',
        inView.shown && inView.page === 0,
        JSON.stringify(inView)
      );
      await deep.close();
      const current = nav.locator('[aria-current="page"]');
      record(
        'groups',
        'the open chat is the current item',
        (await current.count()) === 1 &&
          (await current.textContent()).includes('Refactor groupOrdersByDay')
      );
      record(
        'groups',
        'a chat with a reply on its way says so',
        (await nav.getByRole('img', { name: 'Writing' }).count()) === 1
      );
      const waiting = nav.getByRole('link', { name: /Retry failed webhook/ });
      record(
        'groups',
        'a chat waiting on the user says so',
        (await waiting.textContent()).includes('Needs you')
      );
      record(
        'groups',
        "each chat's line names its project and its time",
        (
          await nav
            .getByRole('link', { name: /^Regex for SKU codes/ })
            .textContent()
        ).includes('orders-service · Dec 7')
      );
      await nav
        .getByRole('link', { name: /^Date test fails only on CI/ })
        .click();
      await page.waitForURL(u => u.pathname === '/c/flaky');
      await nav
        .locator('[aria-current="page"]', {
          hasText: 'Date test fails only on CI',
        })
        .waitFor({ timeout: 3000 });
      record(
        'groups',
        'a chat opens where it links, and becomes current',
        (await nav.locator('[aria-current="page"]').count()) === 1
      );
      await page.close();
    });

    await guarded('clock-change', async () => {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        timezoneId: 'Europe/Oslo',
      });
      const page = await context.newPage();
      await page.goto(`${app}/c/clock?dst`);
      const nav = page.getByRole('navigation', { name: 'Chats' });
      const labels = await nav.locator('.menu-label').allTextContents();
      record(
        'clock-change',
        'a chat from just after midnight on the day the clocks went back is Yesterday',
        labels.join('|') === 'Projects|Yesterday',
        labels.join('|')
      );
      await context.close();
    });

    await guarded('search', async () => {
      const page = await desktop();
      await page.goto(`${app}/c/refactor`);
      const nav = page.getByRole('navigation', { name: 'Chats' });
      const search = nav.getByRole('searchbox', { name: 'Search chats' });
      await search.fill('useEffect');
      const status = nav.getByRole('status');
      record(
        'search',
        'the search finds the chats whose words hold it, and counts them',
        (await status.textContent()).trim() === '2 chats match' &&
          (await nav
            .getByRole('link')
            .filter({ hasText: 'useEffect' })
            .count()) === 2,
        await status.textContent()
      );
      record(
        'search',
        'each result shows the words round the match',
        (await nav.getByText(/fake clock starts in a/).count()) === 1
      );
      await search.fill('webhook');
      record(
        'search',
        'a match in the title alone is a result too',
        (await nav
          .getByRole('link', { name: /Retry failed webhook/ })
          .count()) === 1
      );
      await search.fill('useEffect');
      await nav.getByRole('button', { name: /All projects/ }).click();
      await page.getByRole('button', { name: 'ui-kit' }).click();
      record(
        'search',
        'narrowed to a project, the search says when nothing matches',
        (await status.textContent()).trim() === 'No chats match'
      );
      await search.press('Escape');
      record(
        'search',
        'Escape clears the search and the list comes back',
        (await search.inputValue()) === '' &&
          (await nav.locator('.menu-label', { hasText: 'Today' }).count()) === 1
      );
      await page.close();
    });

    await guarded('keys', async () => {
      const page = await desktop();
      await page.goto(`${app}/c/refactor`);
      await page.locator('main').click();
      await page.keyboard.press('Control+k');
      const focused = await page
        .waitForFunction(
          () => document.activeElement?.getAttribute('type') === 'search',
          null,
          { timeout: 2000 }
        )
        .then(
          () => true,
          () => false
        );
      record('keys', 'Ctrl+K takes focus to the search', focused);
      await page.keyboard.type('useEffect');
      await page.keyboard.press('ArrowDown');
      const first = await page.evaluate(
        () => document.activeElement?.textContent ?? ''
      );
      await page.keyboard.press('ArrowDown');
      const second = await page.evaluate(
        () => document.activeElement?.textContent ?? ''
      );
      record(
        'keys',
        'the arrow keys move from the search down the results',
        first.includes('Why OrdersTable crashes on load') &&
          second.includes('Date test fails only on CI'),
        `${first.slice(0, 40)} / ${second.slice(0, 40)}`
      );
      await page.keyboard.press('Enter');
      await page.waitForURL(u => u.pathname === '/c/flaky');
      record('keys', 'Enter opens the result', true);

      // The project filter's own options keep their arrow keys.
      const nav = page.getByRole('navigation', { name: 'Chats' });
      await nav
        .getByRole('searchbox', { name: 'Search chats' })
        .fill('useEffect');
      await nav.getByRole('button', { name: /All projects/ }).click();
      const option = page.getByRole('button', { name: 'web-dashboard' });
      await option.focus();
      await page.keyboard.press('ArrowDown');
      const inPanel = await page.evaluate(
        () => !document.activeElement?.hasAttribute('data-chat-item')
      );
      record(
        'keys',
        'an arrow key in the project filter stays in the filter, off the chats',
        inPanel
      );
      await page.close();
    });

    await guarded('prefix', async () => {
      const page = await desktop();
      await page.goto(`${app}/c/refactor?prefix`);
      const nav = page.getByRole('navigation', { name: 'Chats' });
      await nav
        .getByRole('searchbox', { name: 'Search chats' })
        .fill('useEffect');
      await nav
        .getByRole('searchbox', { name: 'Search chats' })
        .press('ArrowDown');
      const first = await page.evaluate(
        () => document.activeElement?.textContent ?? ''
      );
      record(
        'prefix',
        'under a class prefix, the arrow keys still reach the results',
        first.includes('Why OrdersTable crashes on load'),
        first.slice(0, 40)
      );
      await page.close();
    });

    await guarded('rail', async () => {
      const page = await desktop();
      await page.goto(`${app}/c/refactor`);
      await page.locator('.navbar-burger').first().click();
      await page.locator('nav.is-rail').waitFor();
      const nav = page.getByRole('navigation', { name: 'Chats' });
      record(
        'rail',
        "the workspace's tile is a button a keyboard reaches, named for it",
        (await nav
          .getByRole('button', { name: 'Quillwren Studio' })
          .count()) === 1
      );
      record(
        'rail',
        'folded, the column is a rail of named icons, with no list',
        (await nav.getByRole('button', { name: 'Search chats' }).count()) ===
          1 &&
          (await nav.getByRole('link', { name: 'New chat' }).count()) === 1 &&
          (await nav.locator('.menu-label').count()) === 0
      );
      await page.locator('main').click();
      await page.keyboard.press('Control+k');
      const search = nav.getByRole('searchbox', { name: 'Search chats' });
      await search.waitFor();
      await page.waitForFunction(
        () => document.activeElement?.getAttribute('type') === 'search'
      );
      record(
        'rail',
        'Ctrl+K opens the folded column and takes focus to the search',
        (await page.locator('nav.is-rail').count()) === 0
      );
      await page.close();
    });

    await guarded('phone', async () => {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await page.goto(`${app}/c/refactor`);
      const link = page.getByRole('link', {
        name: /^Date test fails only on CI/,
      });
      const before = await link.isVisible();
      await page.locator('.navbar-burger').first().click();
      await link.waitFor({ state: 'visible' });
      record('phone', 'the burger opens the list as a drawer', !before);
      await page
        .getByRole('link', { name: /^Settings/ })
        .scrollIntoViewIfNeeded();
      record(
        'phone',
        'the foot of the column is reachable in the drawer',
        await page.getByRole('link', { name: /^Settings/ }).isVisible()
      );
      await link.click();
      await page.waitForURL(u => u.pathname === '/c/flaky');
      await link.waitFor({ state: 'hidden' });
      record('phone', 'following a chat closes the drawer', true);
      await page.close();
    });
  } finally {
    await browser.close();
  }
  return results;
}
