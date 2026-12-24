/**
 * The app shell's behavior, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:app-shell`): the
 * current nav item follows the address, the burger folds the column to its
 * rail, Ctrl+K opens the palette and its pick navigates, and on a phone the
 * burger opens the drawer. At /fill, an app's own column content, a page that
 * fills the frame, an aside beside it, and a fold the page holds. At /rows,
 * the column links to the rows of one long page: the current link follows
 * the scroll, a link lands its row under the header, a row's alert shows on
 * the rail, and on a phone a link closes the drawer.
 *
 * `resize` is the column at /fill, which a visitor resizes: a drag and
 * the keys move its edge between its limits, the most it takes follows the
 * window, the width comes back on the next visit, and the rail and the
 * drawer keep their own. A shell that doesn't ask for it has no handle.
 *
 * `dark` is a dark page, where a row's alert and the bell's count are dark
 * and read.
 *
 * Across the widths, the header's row fits the window: on the narrowest
 * phone, either side of the tablet breakpoint, at the desktop one and on a
 * wide screen, with the brand's name whole and on one line, and a name too
 * long for a phone's row cut at its end. On a phone the bell's list fits too.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, window, getComputedStyle */

/**
 * Each pale tag and notice on the page once it is dark: its words, how light
 * its background is, and how its text reads on it.
 */
const paleOnDark = async page => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  return page.evaluate(() => {
    const light = color => {
      const [r, g, b] = color
        .match(/[\d.]+/g)
        .map(value => value / 255)
        .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return [
      ...document.querySelectorAll(':is(.tag, .notification).is-light'),
    ].map(node => {
      const { color, backgroundColor } = getComputedStyle(node);
      const [low, high] = [light(color), light(backgroundColor)].sort(
        (a, b) => a - b
      );
      return {
        text: node.textContent.trim().slice(0, 30),
        ground: light(backgroundColor),
        contrast: (high + 0.05) / (low + 0.05),
      };
    });
  });
};
/** Whether they include `words`, and are all dark and read there. */
const allDark = (found, words) =>
  found.some(({ text }) => text.includes(words)) &&
  found.every(({ ground, contrast }) => ground < 0.12 && contrast >= 4.5);

export const SCENARIOS = ['desktop', 'phone', 'fill', 'rows', 'resize', 'dark'];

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
  // Each scenario keeps its own failures, so one that throws still lets the
  // next run.
  const guarded = async (scenario, steps) => {
    try {
      await steps();
    } catch (error) {
      record(scenario, 'a step threw', false, String(error?.message ?? error));
    }
  };
  // The header's row at a width: where its last control ends, the page's
  // width and the window's, and the brand's name, where it ends and how many
  // lines it takes. With `name`, that's written into the brand first, as a
  // template's longer name.
  const measureRow = async (width, name) => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    try {
      await page.goto(`${app}/`);
      const row = page.locator('header .navbar-brand');
      await row.waitFor();
      return await row.evaluate((bar, text) => {
        const brand = bar.querySelector('.navbar-item');
        const strong = brand.querySelector('strong');
        if (text) strong.textContent = text;
        let end = 0;
        for (const el of bar.querySelectorAll('*')) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0) end = Math.max(end, rect.right);
        }
        const range = bar.ownerDocument.createRange();
        range.selectNodeContents(strong);
        const tops = [...range.getClientRects()].map(rect =>
          Math.round(rect.top)
        );
        const root = bar.ownerDocument.documentElement;
        return {
          window: root.clientWidth,
          page: root.scrollWidth,
          end: Math.round(end),
          brandEnd: brand.getBoundingClientRect().right,
          nameEnd: strong.getBoundingClientRect().right,
          lines: new Set(tops).size,
        };
      }, name);
    } finally {
      await page.close();
    }
  };
  const fit = sizes => sizes.end <= sizes.window && sizes.page <= sizes.window;
  // The row fits the window at each width, with the brand's name whole on
  // one line. The preview's header holds as much as an admin's, so a width
  // just below a breakpoint is the tightest it gets: on a phone the account
  // is its avatar alone, and from a tablet up the search gives way.
  const fitsAt = async (scenario, widths) => {
    for (const width of widths)
      await guarded(scenario, async () => {
        const sizes = await measureRow(width);
        record(
          scenario,
          `at ${width}, the header fits the window and the brand's name shows whole`,
          fit(sizes) && sizes.nameEnd <= sizes.brandEnd && sizes.lines === 1,
          JSON.stringify(sizes)
        );
      });
  };
  try {
    if (scenarios.includes('desktop'))
      await guarded('desktop', async () => {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 800 },
        });
        await page.goto(`${app}/orders?status=open`);
        const open = page.getByRole('link', { name: /^Open/ });
        const all = page.getByRole('link', { name: /^All orders/ });
        record(
          'desktop',
          'the view in the address is the current item, and its list is not',
          (await open.getAttribute('aria-current')) === 'page' &&
            (await all.getAttribute('aria-current')) === null
        );

        await page.goto(`${app}/orders?page=2&status=open`);
        record(
          'desktop',
          'the view stays current with more in the query',
          (await open.getAttribute('aria-current')) === 'page'
        );

        // The nav lists All orders before New order, under it.
        const created = page.getByRole('link', { name: /^New order/ });
        await page.goto(`${app}/orders/new`);
        record(
          'desktop',
          'a page under a list is current over the list listed before it',
          (await created.getAttribute('aria-current')) === 'page' &&
            (await all.getAttribute('aria-current')) === null
        );
        await page.goto(`${app}/orders/1041`);
        record(
          'desktop',
          "the list is current on a page under it the nav doesn't list",
          (await all.getAttribute('aria-current')) === 'page'
        );

        const burger = page.getByRole('button', {
          name: 'Navigation',
          exact: true,
        });
        const opened = await burger.getAttribute('aria-expanded');
        await burger.click();
        record(
          'desktop',
          'the burger keeps its name folded, and says the column is shut',
          opened === 'true' &&
            (await burger.getAttribute('aria-expanded')) === 'false'
        );
        const labelHidden = await page
          .getByText('Orders', { exact: true })
          .first()
          .isHidden();
        record(
          'desktop',
          'the burger folds the column to its rail',
          labelHidden
        );
        await burger.click();

        await page.locator('body').click({ position: { x: 900, y: 600 } });
        await page.keyboard.press('Control+k');
        const dialog = page.getByRole('dialog');
        await dialog.waitFor();
        await page.keyboard.type('General');
        await page.keyboard.press('Enter');
        await page.waitForURL(u => u.pathname === '/settings');
        record(
          'desktop',
          'Ctrl+K opens the palette, and its pick navigates',
          true
        );

        await page.close();
      });
    if (scenarios.includes('desktop'))
      await fitsAt('desktop', [769, 1024, 1280]);
    if (scenarios.includes('phone')) {
      await fitsAt('phone', [320, 360, 390, 768]);
      // A name too long for a phone's row is cut at its end, on its one
      // line, rather than wrapping or pushing the row past the window.
      await guarded('phone', async () => {
        const sizes = await measureRow(320, 'Fernway Analytics Workshop');
        record(
          'phone',
          'at 320, a brand too long for the row is cut at its end, on one line',
          fit(sizes) && sizes.lines === 1,
          JSON.stringify(sizes)
        );
      });
    }
    // The header outlives the page, so a link followed in the bell's list
    // closes it, on a new page and on the one already open, and the next Tab
    // goes on from the page.
    if (scenarios.includes('desktop'))
      await guarded('desktop', async () => {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 800 },
        });
        await page.goto(`${app}/`);
        const list = page.getByRole('dialog', { name: 'Notifications' });
        const follow = async () => {
          await page.getByRole('button', { name: /^Notifications, / }).click();
          const link = list.getByRole('link', { name: 'See every order' });
          await link.focus();
          await page.keyboard.press('Enter');
          await page.waitForURL('**/orders');
          // What follows a moment later, not what a slow machine shows first.
          await list
            .waitFor({ state: 'hidden', timeout: 5000 })
            .catch(() => {});
          return {
            open: await list.count(),
            focus: await page.evaluate(() => document.activeElement.localName),
          };
        };
        for (const where of ['a new page', 'the page already open']) {
          const after = await follow();
          record(
            'desktop',
            `a link in the bell's list closes it on ${where}, and focus goes to the page`,
            after.open === 0 && after.focus === 'main',
            JSON.stringify(after)
          );
        }
        await page.goBack();
        await page.waitForURL(`${app}/`);
        record(
          'desktop',
          'and going back leaves it shut',
          !(await list.count())
        );
        await page.close();
      });
    // The bell's list stays in the window, and its heading, the count and
    // "Mark all read" stay in the list, on the narrowest phone too.
    if (scenarios.includes('phone'))
      for (const width of [320, 390])
        await guarded('phone', async () => {
          const page = await browser.newPage({
            viewport: { width, height: 800 },
          });
          await page.goto(`${app}/`);
          await page.getByRole('button', { name: /^Notifications, / }).click();
          const mark = page.getByRole('button', { name: 'Mark all read' });
          await mark.waitFor();
          const sizes = await mark.evaluate(button => {
            const list = button.closest('[role="dialog"]');
            const right = node => node.getBoundingClientRect().right;
            return {
              window: document.documentElement.clientWidth,
              page: document.documentElement.scrollWidth,
              left: list.getBoundingClientRect().left,
              list: right(list),
              most: Math.max(...[...list.querySelectorAll('*')].map(right)),
            };
          });
          record(
            'phone',
            `at ${width}, the bell's list and all in it fit the window`,
            sizes.left >= 0 &&
              sizes.list <= sizes.window &&
              sizes.page <= sizes.window &&
              sizes.most <= sizes.list,
            JSON.stringify(sizes)
          );
          await page.close();
        });
    if (scenarios.includes('phone'))
      await guarded('phone', async () => {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        await page.goto(`${app}/`);
        const link = page.getByRole('link', { name: /^General/ });
        const before = await link.isVisible();
        const burger = page.getByRole('button', {
          name: 'Navigation',
          exact: true,
          includeHidden: true,
        });
        const shut = await burger.getAttribute('aria-expanded');
        await burger.click();
        await link.waitFor({ state: 'visible' });
        record(
          'phone',
          'the burger keeps its name while the drawer is open',
          shut === 'false' &&
            (await burger.getAttribute('aria-expanded')) === 'true'
        );
        record('phone', 'the burger opens the nav as a drawer', !before);
        await page.keyboard.press('Escape');
        await link.waitFor({ state: 'hidden' });
        record('phone', 'Escape closes the drawer', true);
        await page.close();

        // A long title in the header ends where the header does, and the
        // page doesn't pan sideways.
        const fill = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        await fill.goto(`${app}/fill`);
        await fill.locator('header').first().waitFor();
        const widths = await fill.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        record(
          'phone',
          "a long title in the header doesn't widen the page",
          widths[0] <= widths[1],
          `scroll ${widths[0]}, client ${widths[1]}`
        );
        await fill.close();
      });
    if (scenarios.includes('fill'))
      await guarded('fill', async () => {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 800 },
        });
        await page.goto(`${app}/fill`);
        const nav = page.getByRole('navigation', { name: 'Chats' });
        await nav.waitFor();
        record(
          'fill',
          "the column holds the app's own content, under its own name",
          (await nav.getByText("A column of the app's own").isVisible()) &&
            (await page.getByRole('link', { name: /^Dashboard/ }).count()) === 0
        );

        const main = page.locator('main');
        const sections = await main.locator('.section').count();
        const header = await page.locator('header').first().boundingBox();
        const box = await main.boundingBox();
        const scroll = await page.evaluate(
          () => document.documentElement.scrollHeight
        );
        record(
          'fill',
          'the page fills the frame under the header, and the document does not scroll',
          sections === 0 &&
            Math.abs(box.height - (800 - header.height)) <= 1 &&
            scroll <= 800,
          `sections ${sections}, main ${box.height}, header ${header.height}, scroll ${scroll}`
        );

        const aside = page.getByRole('complementary', { name: 'Side panel' });
        const asideBox = await aside.boundingBox();
        record(
          'fill',
          'the aside sits beside the page',
          asideBox !== null && asideBox.x >= box.x + box.width - 1,
          asideBox
            ? `aside at ${asideBox.x}, page ends ${box.x + box.width}`
            : 'no aside'
        );

        await page.getByRole('button', { name: 'Fold the column' }).click();
        await page.locator('nav.is-rail').waitFor();
        record(
          'fill',
          "the page's own state folds the column to its rail",
          await nav.getByText("A column of the app's own").isHidden()
        );

        await page.locator('.navbar-burger').first().click();
        await page.getByRole('button', { name: 'Fold the column' }).waitFor();
        record(
          'fill',
          'the burger asks the page, which holds the fold, to open it again',
          (await page.locator('nav.is-rail').count()) === 0
        );

        await page.getByRole('button', { name: 'Close the aside' }).click();
        record(
          'fill',
          'the page takes the aside away',
          (await aside.count()) === 0
        );
        await page.close();
      });
    if (scenarios.includes('rows'))
      await guarded('rows', async () => {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 800 },
        });
        await page.goto(`${app}/rows`);
        const nav = page.locator('nav.is-rail');
        await nav.waitFor();
        const currentRow = () =>
          page
            .locator('nav [aria-current="location"]')
            .evaluateAll(links => links.map(link => link.getAttribute('href')));
        record(
          'rows',
          'the column starts as the rail, with the first row current',
          String(await currentRow()) === '#overview',
          String(await currentRow())
        );
        record(
          'rows',
          "a row's alert puts a dot on its icon in the rail, and no other row has one",
          (await nav.locator('a[href="#disk"] .badge').isVisible()) &&
            (await nav.locator('.badge').count()) === 1
        );

        // The rail names a link in a tooltip: the label, then its count or
        // alert, on one line with room between them.
        for (const id of ['disk', 'cpu']) {
          await nav.locator(`a[href="#${id}"]`).hover();
          const tip = page
            .locator('.tooltip-content')
            .filter({ visible: true });
          await tip.locator('.tag').waitFor();
          const { gap, off } = await tip.evaluate(node => {
            const walker = document.createTreeWalker(node, 4);
            const range = document.createRange();
            range.selectNodeContents(walker.nextNode());
            const label = range.getBoundingClientRect();
            const tag = node.querySelector('.tag').getBoundingClientRect();
            return {
              gap: tag.left - label.right,
              off: tag.top + tag.height / 2 - (label.top + label.height / 2),
            };
          });
          record(
            'rows',
            `the rail's tooltip for #${id} lines its tag up with its label, apart from it`,
            gap >= 6 && gap <= 12 && Math.abs(off) <= 1,
            `gap ${gap.toFixed(1)}, off by ${off.toFixed(1)}`
          );
          await page.mouse.move(900, 600);
          await tip.waitFor({ state: 'hidden' });
        }

        await nav.locator('a[href="#disk"]').click();
        await page.waitForFunction(
          () =>
            document
              .querySelector('nav [aria-current="location"]')
              ?.getAttribute('href') === '#disk'
        );
        const header = await page.locator('header').first().boundingBox();
        const row = await page.locator('#disk').boundingBox();
        record(
          'rows',
          'a link lands its row under the header, makes it current and keeps it in the address',
          Math.abs(row.y - header.height) <= 2 && page.url().endsWith('#disk'),
          `row at ${row.y}, header ${header.height}, ${page.url()}`
        );

        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForFunction(
          () =>
            document
              .querySelector('nav [aria-current="location"]')
              ?.getAttribute('href') === '#overview'
        );
        record('rows', 'scrolling back makes the first row current', true);
        await page.evaluate(() =>
          window.scrollTo(0, document.documentElement.scrollHeight)
        );
        await page.waitForFunction(
          () =>
            document
              .querySelector('nav [aria-current="location"]')
              ?.getAttribute('href') === '#logs'
        );
        record('rows', "at the page's foot the last row is current", true);

        await page.locator('.navbar-burger').first().click();
        await page.locator('nav.is-rail').waitFor({ state: 'detached' });
        const open = page.getByRole('navigation').filter({
          hasText: 'On this dashboard',
        });
        record(
          'rows',
          'opened, the column names its rows under their heading, with counts and the alert',
          (await open.getByRole('link', { name: 'Overview 8' }).isVisible()) &&
            (await open
              .getByRole('link', { name: 'Disk 1 firing' })
              .isVisible())
        );
        await page.close();

        const phone = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        await phone.goto(`${app}/rows`);
        await phone.locator('.navbar-burger').first().click();
        const link = phone.getByRole('link', { name: /^Network/ });
        await link.waitFor();
        record(
          'rows',
          'resizable, the drawer has no handle',
          !(await phone.getByRole('separator').isVisible())
        );
        await link.click();
        await link.waitFor({ state: 'hidden' });
        const phoneHeader = await phone.locator('header').first().boundingBox();
        const phoneRow = await phone.locator('#network').boundingBox();
        record(
          'rows',
          'on a phone a link closes the drawer and lands its row under the header',
          Math.abs(phoneRow.y - phoneHeader.height) <= 2,
          `row at ${phoneRow.y}, header ${phoneHeader.height}`
        );
        const focused = await phone.evaluate(() => document.activeElement?.id);
        record(
          'rows',
          'and focus goes to the row, not back to the burger',
          focused === 'network',
          focused
        );
        await phone.close();

        // The same column with a handle on its edge.
        const wide = await browser.newPage({
          viewport: { width: 1280, height: 800 },
          reducedMotion: 'reduce',
        });
        await wide.goto(`${app}/rows`);
        const rail = wide.locator('nav.is-rail');
        await rail.waitFor();
        const handle = wide.getByRole('separator');
        const railWidth = Math.round((await rail.boundingBox()).width);
        record(
          'rows',
          'resizable, the rail keeps its own width',
          railWidth === 64,
          `${railWidth}`
        );
        await wide.locator('.navbar-burger').first().click();
        await handle.waitFor();
        const edge = await handle.boundingBox();
        await wide.mouse.move(edge.x + edge.width / 2, 400);
        await wide.mouse.down();
        await wide.mouse.move(340, 400, { steps: 4 });
        await wide.mouse.move(360, 400);
        await wide.mouse.up();
        const column = wide
          .getByRole('navigation')
          .filter({ hasText: 'On this dashboard' });
        const disk = column.getByRole('link', { name: 'Disk 1 firing' });
        await wide.waitForTimeout(100);
        const columnBox = await column.boundingBox();
        const tagBox = await disk.locator('.tag').boundingBox();
        const linkBox = await disk.boundingBox();
        const inset = linkBox.x + linkBox.width - (tagBox.x + tagBox.width);
        record(
          'rows',
          'dragged wide, a tag stays at the far edge of its link',
          Math.round(columnBox.width) === 360 && inset > 0 && inset <= 16,
          `column ${columnBox.width}, tag ${inset} from the edge`
        );
        await disk.click();
        await wide.waitForFunction(
          () =>
            document
              .querySelector('nav [aria-current="location"]')
              ?.getAttribute('href') === '#disk'
        );
        record('rows', 'and its links still go to their rows', true);
        await wide.close();
      });
    if (scenarios.includes('resize'))
      await guarded('resize', async () => {
        const context = await browser.newContext({
          viewport: { width: 1280, height: 800 },
          // The column's width changes at once, so it's measured as it lands.
          reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        await page.goto(`${app}/fill`);
        const nav = page.getByRole('navigation', { name: 'Chats' });
        const handle = page.getByRole('separator', { name: 'Chats' });
        const widthOf = async () => Math.round((await nav.boundingBox()).width);
        const is = async (step, want) => {
          // The window's size reaches the page a moment after it's set.
          let got = await widthOf();
          for (let tries = 0; got !== want && tries < 20; tries++) {
            await page.waitForTimeout(100);
            got = await widthOf();
          }
          record('resize', step, got === want, `${got}, for ${want}`);
        };
        const dragTo = async x => {
          const box = await handle.boundingBox();
          await page.mouse.move(box.x + box.width / 2, 400);
          await page.mouse.down();
          await page.mouse.move(x - 20, 400, { steps: 4 });
          await page.mouse.move(x, 400);
          await page.mouse.up();
        };
        await is("the column starts at the frame's own width", 256);
        await dragTo(320);
        await is('a drag moves its edge', 320);
        await dragTo(900);
        await is('it takes at most 30% of the window', 384);
        await page.setViewportSize({ width: 1100, height: 800 });
        await is('the most it takes follows a narrower window', 330);
        await page.reload();
        await is('a remembered width too wide for the window is cut', 330);
        await page.setViewportSize({ width: 1600, height: 800 });
        await is('a wider window brings back the width picked', 384);

        await handle.focus();
        await page.keyboard.press('ArrowLeft');
        await is('an arrow key moves its edge', 374);
        await page.keyboard.press('End');
        await is('End takes it to its widest', 480);
        await page.keyboard.press('Home');
        await is('Home takes it to its narrowest', 240);
        await dragTo(300);
        await page.reload();
        await is('the width comes back on the next visit', 300);

        await page.getByRole('button', { name: 'Fold the column' }).click();
        await is('the rail keeps its own width', 64);
        await page.getByRole('button', { name: 'Open the column' }).click();
        await is('and the column comes back at the width picked', 300);
        await handle.dblclick();
        await is('a double click puts the first width back', 256);

        await page.evaluate(() =>
          localStorage.setItem('app-shell-nav-width', 'wide')
        );
        await page.reload();
        await is("a saved width that's no number is left out", 256);

        // The drawer, with a width picked and without one.
        const drawer = async () => {
          await page.reload();
          await page.locator('.navbar-burger').first().click();
          await nav.waitFor();
          return widthOf();
        };
        await page.setViewportSize({ width: 390, height: 844 });
        await page.evaluate(() => localStorage.clear());
        const own = await drawer();
        await page.evaluate(() =>
          localStorage.setItem('app-shell-nav-width', '320')
        );
        const picked = await drawer();
        record(
          'resize',
          'the drawer keeps its own width, and has no handle',
          own === picked && !(await handle.isVisible()),
          `${own} and ${picked}`
        );

        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(`${app}/`);
        const plain = page.getByRole('navigation', { name: 'Sections' });
        await plain.waitFor();
        record(
          'resize',
          "a shell that doesn't ask for it has no handle, and keeps its width",
          (await page.getByRole('separator').count()) === 0 &&
            Math.round((await plain.boundingBox()).width) === 256
        );
        await context.close();
      });
    if (scenarios.includes('dark'))
      await guarded('dark', async () => {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 800 },
        });
        await page.goto(`${app}/rows`);
        await page.getByText('1 firing').first().waitFor();
        const rows = await paleOnDark(page);
        record(
          'dark',
          "a row's alert is dark on a dark page, and reads",
          allDark(rows, '1 firing'),
          JSON.stringify(rows)
        );
        await page.goto(`${app}/`);
        await page.getByRole('button', { name: /^Notifications, / }).click();
        await page.getByText('Mark all read').waitFor();
        const bell = await paleOnDark(page);
        record(
          'dark',
          "so is the bell's count",
          allDark(bell, 'new'),
          JSON.stringify(bell)
        );
        await page.close();
      });
  } finally {
    await browser.close();
  }
  return results;
}
