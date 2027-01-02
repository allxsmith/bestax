/**
 * The widget board in Chromium and WebKit against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:widget-board`): moving
 * and resizing by mouse, touch and keyboard, what each says, the picker, the
 * settings, what's kept, and a widget that stops or has gone.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle, window */

export const SCENARIOS = [
  'drag',
  'touch',
  'resize',
  'keys',
  'menu',
  'picker',
  'settings',
  'kept',
  'trouble',
  'empty',
  'rtl',
  'phone',
];

const KEY = 'plot-board';
const START = 'watering rain note jobs frost bees watering';
const SIZES = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
};

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    recorder('runner')(
      `the scenarios asked for exist: ${unknown.join(', ')}`,
      false
    );
    return results;
  }

  const button = (page, name) =>
    page.getByRole('button', { name, exact: true });
  const item = (page, name) =>
    page.getByRole('menuitem', { name, exact: true });
  const tiles = page => page.locator('[data-tile]');
  const says = async page =>
    (await page.getByRole('status').allTextContents()).join(' ');
  const until = async check => {
    for (let i = 0; i < 60; i++) {
      if (await check()) return true;
      await new Promise(done => setTimeout(done, 50));
    }
    return false;
  };
  const hears = (page, words) =>
    until(async () => (await says(page)).includes(words));
  const focused = page =>
    page.evaluate(
      () =>
        document.activeElement?.getAttribute('aria-label') ??
        document.activeElement?.textContent ??
        ''
    );
  const spill = page =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
  /** The widgets in the order kept, which is the order once Done is pressed. */
  const kept = page =>
    page.evaluate(
      key =>
        JSON.parse(localStorage.getItem(key) ?? '{"tiles":[]}')
          .tiles.map(tile => tile.widget)
          .join(' '),
      KEY
    );
  /** The tiles' names as they stand, from the tools on each. */
  const order = page =>
    page
      .locator('.widget-tools')
      .evaluateAll(all =>
        all
          .map(one => one.getAttribute('aria-label').replace('Arrange ', ''))
          .join(', ')
      );
  const sizeOf = (page, name) =>
    button(page, `Move ${name}`).evaluate(
      handle => handle.closest('[data-tile]').dataset.size
    );
  const middle = async locator => {
    const box = await locator.boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
  };
  /** Drags a tile by its handle to a point of another: 0 to 1 across and down. */
  const dragTo = async (page, name, other, [across, down], isHeld = false) => {
    const from = await middle(button(page, `Move ${name}`));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 12, from.y + 12);
    const box = await button(page, `Move ${other}`).evaluate(handle => {
      const at = handle.closest('[data-tile]').getBoundingClientRect();
      return { x: at.x, y: at.y, width: at.width, height: at.height };
    });
    await page.mouse.move(
      box.x + box.width * across,
      box.y + box.height * down,
      { steps: 6 }
    );
    if (!isHeld) await page.mouse.up();
  };

  const steps = {
    async drag(page, check) {
      await button(page, 'Arrange').click();
      await dragTo(page, 'Rain gauge', 'Bees', [0.8, 0.5]);
      check(
        'a tile dropped past another lands after it',
        await until(async () =>
          (await order(page)).endsWith('Bees, Rain gauge, Herb corner')
        ),
        await order(page)
      );
      check(
        'the move is announced with its new place',
        await hears(page, 'Rain gauge moved to place 6 of 7.')
      );
      const before = await order(page);
      await dragTo(page, 'Rain gauge', 'Note', [0.2, 0.5], true);
      check(
        'a mark shows where a held tile would land',
        (await page.locator('.widget-tile.is-before').count()) === 1
      );
      await page.keyboard.press('Escape');
      check(
        'Escape puts a held tile back',
        (await order(page)) === before &&
          (await page.locator('.is-dragged, .is-before').count()) === 0
      );
      await page.mouse.up();
      check(
        'and letting go after that moves nothing',
        (await order(page)) === before
      );
      check(
        'Escape dropped the move, not the arranging',
        await button(page, 'Done').isVisible()
      );
      await button(page, 'Cancel').click();
      check(
        'Cancel keeps nothing',
        (await kept(page)) === '' &&
          (await tiles(page).nth(1).innerText()).includes('Rain gauge')
      );
      check(
        'and hands the focus back to Arrange',
        (await focused(page)) === 'Arrange',
        await focused(page)
      );
    },

    async touch(page, check, { browserName }) {
      // Only Chromium's protocol sends a real touch.
      if (browserName !== 'chromium') return;
      await button(page, 'Arrange').tap();
      await button(page, 'More for Note').tap();
      await item(page, 'Settings').tap();
      const dialog = page.getByRole('dialog', { name: 'Note settings' });
      check(
        'the settings open from the menu with the focus inside',
        await until(() =>
          dialog.evaluate(box => box.contains(document.activeElement))
        )
      );
      // Past the frame that would move the focus.
      await new Promise(done => setTimeout(done, 300));
      check(
        'but not in a text box, which would bring up the keyboard',
        await page.evaluate(() => document.activeElement?.tagName !== 'INPUT')
      );
      await dialog.getByRole('button', { name: 'Cancel' }).tap();
      const client = await page.context().newCDPSession(page);
      const send = (type, points) =>
        client.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: points.map(([x, y]) => ({ x, y })),
        });
      const from = await middle(button(page, 'Move Note'));
      const to = await tiles(page).first().boundingBox();
      await send('touchStart', [[from.x, from.y]]);
      for (let step = 1; step <= 8; step++)
        await send('touchMove', [
          [
            from.x + ((to.x + 60 - from.x) * step) / 8,
            from.y + ((to.y + 20 - from.y) * step) / 8,
          ],
        ]);
      check('a held tile makes the page no wider', (await spill(page)) <= 0);
      await send('touchEnd', []);
      check(
        'a finger on the handle moves the tile, not the page',
        await until(async () => (await order(page)).startsWith('Note, Squash')),
        await order(page)
      );
      await page.evaluate(() => window.scrollTo(0, 0));
      const hold = await middle(button(page, 'Move Note'));
      await send('touchStart', [[hold.x, hold.y]]);
      await send('touchMove', [[hold.x, hold.y + 40]]);
      await send('touchMove', [[hold.x, 830]]);
      check(
        'a tile held at the foot of the window scrolls the page',
        await until(() => page.evaluate(() => window.scrollY > 200))
      );
      const tall = () =>
        page.evaluate(() => document.documentElement.scrollHeight);
      await new Promise(done => setTimeout(done, 1500));
      const end = await tall();
      await new Promise(done => setTimeout(done, 500));
      check('and stops at its end', (await tall()) === end);
      await send('touchCancel', []);
      check(
        'a touch the system takes back moves nothing',
        (await order(page)).startsWith('Note, Squash')
      );
      await page.evaluate(() => window.scrollTo(0, 0));
      const top = await page.evaluate(() => window.scrollY);
      const body = await middle(tiles(page).nth(3));
      const y = Math.max(200, Math.min(700, body.y));
      await send('touchStart', [[body.x, y]]);
      for (let step = 1; step <= 6; step++)
        await send('touchMove', [[body.x, y - step * 25]]);
      await send('touchEnd', []);
      check(
        'a finger on the tile itself still scrolls',
        await until(() =>
          page.evaluate(was => Math.abs(window.scrollY - was) > 40, top)
        )
      );
    },

    async resize(page, check) {
      await button(page, 'Arrange').click();
      const grip = page.locator('.widget-tile').first().locator('.widget-grip');
      await page.locator('.widget-tile').first().hover();
      const pull = async (x, y) => {
        const at = await middle(grip);
        await page.mouse.move(at.x, at.y);
        await page.mouse.down();
        await page.mouse.move(at.x + x, at.y + y, { steps: 5 });
      };
      await pull(0, 170);
      check(
        'pulling the corner down shows the new size at once',
        (await page
          .locator('.widget-tile')
          .first()
          .getAttribute('data-size')) === 'large'
      );
      await page.keyboard.press('Escape');
      await page.mouse.up();
      check(
        'Escape gives the old size back',
        (await sizeOf(page, 'Squash bed')) === 'wide'
      );
      await pull(-200, 0);
      await page.mouse.up();
      check(
        'pulling it in by a column makes it small',
        (await sizeOf(page, 'Squash bed')) === 'small',
        await sizeOf(page, 'Squash bed')
      );
      check(
        'the size is announced',
        await hears(page, 'Squash bed is now small.')
      );
      // The pointer holds the corner while a key does something else.
      await button(page, 'Add Bees').focus();
      await pull(200, 0);
      await button(page, 'Add Bees').press('Enter');
      await page.mouse.up();
      check(
        'a widget added while a corner is held stays, and so does the size',
        await until(
          async () =>
            (await tiles(page).count()) === 8 &&
            (await sizeOf(page, 'Squash bed')) === 'wide'
        ),
        await order(page)
      );
      check(
        'a widget with one size has no corner to pull',
        (await page
          .locator('.widget-tile', { hasText: 'Rain gauge' })
          .locator('.widget-grip')
          .count()) === 0
      );
    },

    async keys(page, check) {
      await button(page, 'Arrange').focus();
      await page.keyboard.press('Enter');
      check(
        'the bar takes the focus as it opens',
        await until(async () =>
          (await focused(page)).startsWith('Arranging the plot')
        )
      );
      const handle = button(page, 'Move Note');
      await handle.focus();
      await page.keyboard.press('ArrowLeft');
      check(
        'Left moves a tile one place earlier',
        (await order(page)).startsWith('Squash bed, Note, Rain gauge')
      );
      check(
        'and the focus goes with it',
        (await focused(page)) === 'Move Note'
      );
      await page.keyboard.press('ArrowDown');
      check(
        'Down takes it to the row below',
        (await order(page)).startsWith('Squash bed, Rain gauge, This'),
        await order(page)
      );
      await page.keyboard.press('Home');
      check('Home makes it first', (await order(page)).startsWith('Note,'));
      await page.keyboard.press('ArrowLeft');
      check(
        'a move past the end says so',
        await hears(page, 'Note is already first.')
      );
      await page.keyboard.press('Shift+ArrowRight');
      check(
        'Shift with Right makes it wide',
        (await sizeOf(page, 'Note')) === 'wide'
      );
      await page.keyboard.press('Shift+ArrowDown');
      check(
        'a size the widget doesn’t take is refused aloud',
        (await sizeOf(page, 'Note')) === 'wide' &&
          (await hears(page, 'Note can’t get taller.'))
      );
      await page.keyboard.press('End');
      check('End makes it last', (await order(page)).endsWith('Note'));
      check(
        'the widget in a tile being arranged can’t be reached',
        await page
          .locator('.widget-box')
          .evaluateAll(all => all.every(one => one.inert))
      );
    },

    async menu(page, check) {
      await button(page, 'Arrange').click();
      await button(page, 'More for Note').click();
      await page.getByRole('menuitemradio', { name: 'Wide' }).click();
      check('the menu sets a size', (await sizeOf(page, 'Note')) === 'wide');
      await button(page, 'Size and place of Note').click();
      await item(page, 'Move earlier').click();
      check(
        'and moves a tile, with no dragging',
        (await order(page)).startsWith('Squash bed, Note, Rain')
      );
      await button(page, 'Remove Note').click();
      check('a removed tile is announced', await hears(page, 'Note removed.'));
      check(
        'and the tile that took its place has the focus',
        await until(async () => (await focused(page)) === 'Move Rain gauge'),
        await focused(page)
      );
      for (const width of [1440, 820, 390]) {
        await page.setViewportSize({ width, height: 900 });
        check(
          `at ${width} there’s one Start over`,
          await until(
            async () =>
              (await button(page, 'Start over')
                .filter({ visible: true })
                .count()) === 1
          )
        );
      }
      await page.setViewportSize(SIZES.desktop);
      await button(page, 'Start over').click();
      check(
        'Start over brings the first board back',
        (await tiles(page).count()) === 7
      );
    },

    async picker(page, check) {
      await button(page, 'Arrange').click();
      await page.getByRole('searchbox', { name: 'Find a widget' }).fill('hive');
      check(
        'the search reads a widget’s line too',
        (await button(page, 'Add Bees').isVisible()) &&
          (await page.getByRole('button', { name: /^Add / }).count()) === 1
      );
      await button(page, 'Add Bees').click();
      check(
        'a widget added goes last, and is announced',
        (await until(async () => (await tiles(page).count()) === 8)) &&
          (await hears(page, 'Bees added, place 8, the last.'))
      );
      check(
        'two of one widget have names of their own',
        await until(async () => (await order(page)).endsWith('Bees 2')),
        await order(page)
      );
      const line = page
        .getByRole('complementary', { name: 'Add a widget' })
        .getByRole('status');
      check(
        'the line that says a search found nothing is there and empty before',
        (await line.textContent()) === ''
      );
      await page
        .getByRole('searchbox', { name: 'Find a widget' })
        .fill('submarine');
      check(
        'a search that finds nothing says so',
        await hears(page, '“submarine”')
      );
    },

    async settings(page, check) {
      await button(page, 'Arrange').click();
      await button(page, 'Settings of Squash bed').click();
      const dialog = page.getByRole('dialog', { name: 'Squash bed settings' });
      const isOnFirst = () =>
        until(() =>
          dialog
            .getByLabel('Bed')
            .evaluate(field => field === document.activeElement)
        );
      check('the dialog opens on its first field', await isOnFirst());
      const cancel = dialog.getByRole('button', { name: 'Cancel' });
      check(
        'Cancel submits nothing',
        (await cancel.getAttribute('type')) === 'button'
      );
      await cancel.click();
      check(
        'and takes the focus back to the tile',
        await until(() =>
          page.evaluate(
            () =>
              document.activeElement?.closest('[data-tile]') ===
              document.querySelector('[data-tile]')
          )
        )
      );
      await button(page, 'Settings of Squash bed').click();
      await isOnFirst();
      await dialog.getByLabel('Bed').selectOption('beans');
      await dialog.getByRole('spinbutton', { name: 'Minutes' }).fill('90');
      await dialog.getByRole('button', { name: 'Save' }).click();
      check(
        'saving changes the widget and its heading',
        await until(async () =>
          (await tiles(page).first().innerText()).includes('Bean rows')
        )
      );
      check(
        'a number past its range is kept to it',
        (await tiles(page).first().innerText()).includes('60 min')
      );
      check(
        'and the focus is back in the tile, where Safari focuses no button',
        await until(() =>
          page.evaluate(
            () =>
              document.activeElement?.closest('[data-tile]') ===
              document.querySelector('[data-tile]')
          )
        )
      );
      await button(page, 'Settings of Bean rows').click();
      await page
        .getByRole('dialog')
        .getByRole('radio', { name: 'Large' })
        .click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Save' })
        .click();
      check(
        'the form sets the size too',
        await until(async () => (await sizeOf(page, 'Bean rows')) === 'large')
      );
      await button(page, 'Settings of Bean rows').click();
      await page
        .getByRole('dialog')
        .getByRole('radio', { name: 'Small' })
        .click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Save' })
        .click();
      check(
        'a tile made too narrow for that button keeps the focus on its handle',
        await until(async () => (await focused(page)) === 'Move Bean rows'),
        await focused(page)
      );
    },

    async kept(page, check) {
      await button(page, 'Arrange').click();
      await button(page, 'Move Rain gauge').focus();
      await page.keyboard.press('End');
      check('nothing is kept before Done', (await kept(page)) === '');
      await button(page, 'Done').click();
      const now = 'watering note jobs frost bees watering rain';
      check(
        'Done keeps the order',
        (await kept(page)) === now,
        await kept(page)
      );
      await page.reload();
      check(
        'and it’s there after a reload',
        await until(async () =>
          (await tiles(page).last().innerText()).includes('Rain gauge')
        )
      );
      const other = await page.context().newPage();
      await other.goto(url);
      await other.evaluate(
        key =>
          localStorage.setItem(
            key,
            JSON.stringify({
              tiles: [{ key: 'one', widget: 'note', size: 'wide' }],
            })
          ),
        KEY
      );
      check(
        'a change in another tab shows in this one',
        await until(async () => (await tiles(page).count()) === 1)
      );
      await other.evaluate(() => localStorage.clear());
      check(
        'and another tab clearing everything brings the first board back',
        await until(
          async () => (await tiles(page).count()) === START.split(' ').length
        )
      );
      await page.evaluate(
        key => localStorage.setItem(key, '{not a board'),
        KEY
      );
      await page.reload();
      check(
        'a board that can’t be read gives the one it starts with',
        await until(
          async () => (await tiles(page).count()) === START.split(' ').length
        )
      );
    },

    async trouble(page, check) {
      await page.evaluate(
        key =>
          localStorage.setItem(
            key,
            JSON.stringify({
              tiles: [
                {
                  key: 'a',
                  widget: 'rain',
                  size: 'large',
                  settings: { isStuck: true },
                },
                { key: 'b', widget: 'tide-table', size: 'small', settings: {} },
                {
                  key: 'b',
                  widget: 'watering',
                  size: 'wide',
                  settings: { bed: 'a bed long gone', minutes: 'ten' },
                },
                'not a tile',
              ],
            })
          ),
        KEY
      );
      await page.reload();
      check(
        'a widget that throws stops in its own tile',
        (await until(() =>
          page.getByText('This widget stopped').isVisible()
        )) && (await page.getByText('Squash bed').isVisible())
      );
      check(
        'a size it can’t take becomes one it can',
        (await tiles(page).first().getAttribute('data-size')) === 'small'
      );
      check(
        'a widget the app no longer has keeps its place',
        (await tiles(page).nth(1).innerText()).includes(
          'Not in this app anymore'
        )
      );
      check(
        'settings that are no good go back to their start',
        (await tiles(page).nth(2).innerText()).includes('10 min')
      );
      await button(page, 'Try again').focus();
      await page.keyboard.press('Enter');
      check(
        'one that stops again offers the page again, with the focus in its tile',
        (await until(() => button(page, 'Reload the page').isVisible())) &&
          (await until(() =>
            page.evaluate(
              () =>
                document.activeElement === document.querySelector('[data-tile]')
            )
          ))
      );
      await button(page, 'Arrange').click();
      await button(page, 'More for Rain gauge').click();
      await item(page, 'Settings').click();
      await page.getByText('Make it fail').click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Save' })
        .click();
      check(
        'its settings still open, and putting them right brings it back',
        await until(async () =>
          (await tiles(page).first().innerText()).includes('0.4 in')
        )
      );
      await button(page, 'Done').click();
      await tiles(page).nth(1).getByRole('button', { name: 'Remove' }).click();
      check(
        'the one that’s gone can be taken off without arranging',
        await until(async () => (await kept(page)) === 'rain watering'),
        await kept(page)
      );
      check(
        'and the focus lands on the tile after it',
        await until(() =>
          page.evaluate(
            () =>
              document.activeElement?.closest('[data-tile]') ===
              document.querySelectorAll('[data-tile]')[1]
          )
        )
      );
    },

    async empty(page, check) {
      await page.evaluate(
        key => localStorage.setItem(key, '{"tiles":[]}'),
        KEY
      );
      await page.reload();
      check(
        'an empty board says so',
        await until(() => page.getByText('Nothing on this board').isVisible())
      );
      await button(page, 'Arrange').click();
      await button(page, 'Add Note').click();
      check(
        'and a widget can be added to it',
        await until(async () => (await tiles(page).count()) === 1)
      );
    },

    async rtl(page, check) {
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
      await button(page, 'Arrange').click();
      await button(page, 'Move Note').focus();
      await page.keyboard.press('ArrowRight');
      check(
        'Right moves a tile earlier where reading starts at the right',
        (await order(page)).startsWith('Squash bed, Note')
      );
      await dragTo(page, 'Note', 'Bees', [0.2, 0.5]);
      check(
        'and a tile dropped on another’s left lands after it',
        await until(async () => (await order(page)).includes('Bees, Note')),
        await order(page)
      );
    },

    async phone(page, check) {
      check('the page doesn’t pan sideways', (await spill(page)) <= 0);
      check(
        'a small tile takes half the width',
        await tiles(page)
          .nth(1)
          .evaluate(
            tile =>
              tile.getBoundingClientRect().width <
              tile.parentElement.clientWidth / 2
          )
      );
      await button(page, 'Arrange').click();
      await button(page, 'More for Rain gauge').click();
      check(
        'its menu opens inside the page',
        (await spill(page)) <= 0 &&
          (await page
            .locator('.dropdown.is-active .dropdown-menu')
            .evaluate(menu => {
              const box = menu.getBoundingClientRect();
              return box.left >= 0 && box.right <= window.innerWidth;
            }))
      );
      await item(page, 'Remove').click();
      check(
        'and its items can be pressed',
        await until(async () => (await tiles(page).count()) === 6)
      );
      await button(page, 'Add a widget').click();
      const dialog = page.getByRole('dialog', { name: 'Add a widget' });
      await dialog.getByRole('button', { name: 'Add Rain gauge' }).click();
      check(
        'the picker is a dialog there, and the tile it adds takes the focus',
        await until(async () => (await focused(page)) === 'Move Rain gauge'),
        await focused(page)
      );
      check(
        'a tile given a place above is brought out from under the bar',
        await (async () => {
          await button(page, 'Move Rain gauge').focus();
          await page.keyboard.press('Home');
          return until(() =>
            page.evaluate(() => {
              const handle = document.activeElement.getBoundingClientRect();
              const bar = document.querySelector('.widget-bar');
              return handle.top >= bar.getBoundingClientRect().bottom;
            })
          );
        })()
      );
      await button(page, 'Size and place of Squash bed').click();
      await page.getByRole('menuitemradio', { name: 'Tall' }).click();
      await button(page, 'Move Squash bed').focus();
      await page.keyboard.press('Shift+ArrowLeft');
      check(
        'a tall tile, which fills the width there, can be made narrower',
        (await sizeOf(page, 'Squash bed')) === 'small'
      );
      check(
        'the handle keeps a touch from scrolling',
        (await button(page, 'Move Rain gauge').evaluate(
          handle => getComputedStyle(handle).touchAction
        )) === 'none'
      );
    },
  };

  for (const browserName of ['chromium', 'webkit']) {
    const browser = await playwright[browserName].launch();
    try {
      for (const scenario of scenarios) {
        const isPhone = scenario === 'phone' || scenario === 'touch';
        const context = await browser.newContext({
          viewport: isPhone ? SIZES.phone : SIZES.desktop,
          hasTouch: isPhone,
          reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        const check = recorder(`${browserName} ${scenario}`);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        try {
          await page.goto(url);
          await tiles(page).first().waitFor();
          await steps[scenario](page, check, { browserName });
        } catch (error) {
          check('the scenario ran to its end', false, error.message);
        }
        check('no error reached the page', errors.length === 0, errors.join());
        await context.close();
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
