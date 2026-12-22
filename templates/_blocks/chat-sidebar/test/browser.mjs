/**
 * The chat sidebar in Chromium, against a build of its preview (an invented
 * studio's chats about its code, counted back from a fixed Wednesday), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:chat-sidebar`):
 * the chats group by day with the open one current and what each waits on,
 * a project with no page holds the list to its chats, the search marks its
 * matches and narrows to a project, the arrow keys move through the results,
 * Ctrl+K reaches the search from the folded rail and its hint fits the box,
 * the panels are padded, and on a phone the column is a drawer.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle, window, PopStateEvent */

export const SCENARIOS = [
  'groups',
  'clock-change',
  'projects',
  'search',
  'keys',
  'prefix',
  'rail',
  'phone',
  'spacing',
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

    await guarded('projects', async () => {
      const page = await desktop();
      await page.goto(`${app}/c/crash`);
      const nav = page.getByRole('navigation', { name: 'Chats' });
      const chats = nav.locator('[data-chat-item]');
      const all = await chats.count();
      const row = nav.getByRole('button', { name: /orders-service/ });
      const status = nav.getByRole('status');
      record(
        'projects',
        'a project with no page is a button, not pressed',
        (await row.getAttribute('aria-pressed')) === 'false' &&
          (await status.textContent()) === ''
      );
      await row.click();
      const held = await chats.allTextContents();
      record(
        'projects',
        'pressed, the list holds only its chats and says so',
        (await row.getAttribute('aria-pressed')) === 'true' &&
          (await status.textContent()) === 'Only chats in orders-service' &&
          held.length > 0 &&
          held.length < all &&
          held.every(text => text.includes('orders-service')),
        `${held.length} of ${all}`
      );
      // Its color fades in, so this waits for it to land.
      const filled = await row.evaluate(async el => {
        const other = el.closest('ul').querySelector('[aria-pressed="false"]');
        const shade = of => getComputedStyle(of).backgroundColor;
        for (let tries = 0; tries < 20; tries++) {
          if (shade(el) !== shade(other)) return true;
          await new Promise(done => setTimeout(done, 100));
        }
        return shade(el);
      });
      record(
        'projects',
        'the pressed project is drawn as pressed',
        filled === true,
        String(filled)
      );
      await row.click();
      record(
        'projects',
        'pressed again, every chat is back',
        (await chats.count()) === all && (await status.textContent()) === ''
      );
      // The page's own way to a chat, as a new one opens: not from the list.
      await row.click();
      await page.evaluate(() => {
        window.history.pushState(null, '', '/c/eslint');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await nav
        .locator('[aria-current="page"]', { hasText: 'Move to ESLint' })
        .waitFor({ timeout: 3000 });
      record(
        'projects',
        'a chat from another project opening shows every chat again',
        (await row.getAttribute('aria-pressed')) === 'false' &&
          (await chats.count()) === all
      );
      await page.close();
    });

    await guarded('search', async () => {
      const page = await desktop();
      await page.goto(`${app}/c/refactor`);
      const nav = page.getByRole('navigation', { name: 'Chats' });
      const search = nav.getByRole('searchbox', { name: 'Search chats' });
      const top = await nav.ariaSnapshot();
      record(
        'search',
        "the key hint is only drawn: the box's own shortcut is what's read",
        (await nav.locator('.chat-sidebar-hint').isVisible()) &&
          !/(Control|Command) K/.test(top) &&
          (await search.getAttribute('aria-keyshortcuts')) !== null
      );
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
      await search.fill('useOrders');
      const found = await nav
        .getByRole('link', { name: /useOrders/ })
        .innerText();
      record(
        'search',
        "a result's words are cut between words, not inside one",
        found.includes(
          '…on its first render, before useOrders has the data. Or fetch in a useEffect and keep…'
        ),
        found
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
        'Escape clears the search, and the list says it is still held to the project',
        (await search.inputValue()) === '' &&
          (await status.textContent()) === 'Only chats in ui-kit' &&
          (await nav.locator('[data-chat-item]').count()) === 1
      );
      await nav.getByRole('button', { name: /ui-kit/ }).click();
      record(
        'search',
        "the project's row, pressed again, brings every chat back",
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
      const squares = await nav.evaluate(rail =>
        [...rail.querySelectorAll('a, button')]
          .map(el => el.getBoundingClientRect())
          .filter(box => box.width > 0)
          .map(box => ({
            width: Math.round(box.width),
            height: Math.round(box.height),
            center: Math.round(box.left + box.width / 2),
            top: box.top,
            bottom: box.bottom,
          }))
      );
      record(
        'rail',
        'every button in the rail is the same square, on one center line',
        squares.length === 6 &&
          squares.every(
            box =>
              box.width === squares[0].width &&
              box.height === box.width &&
              box.center === squares[0].center
          ),
        squares.map(box => `${box.width}x${box.height}@${box.center}`).join(' ')
      );
      // From New chat down: the workspace has the rule under it.
      const gaps = squares
        .slice(2)
        .map((box, i) => Math.round(box.top - squares[i + 1].bottom));
      record(
        'rail',
        'the gaps between them are even',
        gaps.every(gap => gap === gaps[0] && gap > 0),
        gaps.join(', ')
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
      record(
        'phone',
        'the burger is named for what it opens',
        await page
          .getByRole('button', { name: 'Navigation', exact: true })
          .isVisible()
      );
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

    await guarded('spacing', async () => {
      const around = panel => {
        const box = panel.getBoundingClientRect();
        const inner = panel.firstElementChild;
        const style = getComputedStyle(inner);
        return [
          inner.getBoundingClientRect().top -
            box.top +
            parseFloat(style.paddingTop),
          parseFloat(style.paddingRight),
          box.bottom -
            inner.getBoundingClientRect().bottom +
            parseFloat(style.paddingBottom),
          parseFloat(style.paddingLeft),
        ].map(Math.round);
      };
      for (const width of [1280, 390]) {
        const page = await browser.newPage({
          viewport: { width, height: 844 },
          // Not a Mac, whose hint is the narrower one.
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome',
        });
        await page.goto(`${app}/c/refactor`);
        if (width < 1024) await page.locator('.navbar-burger').first().click();
        const search = page.getByRole('searchbox', { name: 'Search chats' });
        await search.waitFor();
        const hint = await search.evaluate(input => {
          const box = input.getBoundingClientRect();
          const keys = input
            .closest('.control')
            .querySelector('.kbd')
            .getBoundingClientRect();
          const label = document
            .querySelector('.menu-label')
            .getBoundingClientRect();
          return {
            inside: keys.left > box.left && keys.right < box.right,
            under: Math.round(label.top - box.bottom),
          };
        });
        record(
          'spacing',
          `the Ctrl K hint sits inside the search box, ${width}`,
          hint.inside
        );
        record(
          'spacing',
          `the Projects label is clear of the search, ${width}`,
          hint.under >= 12,
          String(hint.under)
        );
        await page.getByRole('button', { name: /Quillwren Studio/ }).click();
        const workspace = await page
          .getByRole('dialog', { name: 'Quillwren Studio' })
          .evaluate(around);
        record(
          'spacing',
          `the workspace panel is padded on every side, ${width}`,
          workspace.every(side => side >= 12),
          workspace.join(', ')
        );
        await page.keyboard.press('Escape');
        await search.fill('useEffect');
        await page.getByRole('button', { name: /All projects/ }).click();
        const filter = await page
          .getByRole('dialog', { name: 'All projects' })
          .evaluate(around);
        record(
          'spacing',
          `the project filter is padded on every side, ${width}`,
          filter.every(side => side >= 12),
          filter.join(', ')
        );
        await page.close();
      }
      const touch = await browser.newContext({
        viewport: { width: 1180, height: 820 },
        hasTouch: true,
        isMobile: true,
      });
      const tablet = await touch.newPage();
      await tablet.goto(`${app}/c/refactor`);
      await tablet.getByRole('searchbox', { name: 'Search chats' }).waitFor();
      record(
        'spacing',
        'a touch screen shows no key hint',
        !(await tablet.locator('.chat-sidebar-hint').isVisible())
      );
      await touch.close();
    });
  } finally {
    await browser.close();
  }
  return results;
}
