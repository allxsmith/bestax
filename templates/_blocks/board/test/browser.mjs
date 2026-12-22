/**
 * The board in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:board`): the
 * columns, a move from the menu and by dragging, what a move says and where
 * focus goes, a board that scrolls, one that only shows, and a phone.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global DataTransfer, document, DragEvent, getComputedStyle, requestAnimationFrame */

export const SCENARIOS = [
  'columns',
  'menu',
  'drag',
  'folded',
  'quick',
  'away',
  'rtl',
  'tablet',
  'phone',
];

const SIZES = {
  tablet: { width: 800, height: 900 },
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
  const browser = await playwright.chromium.launch();
  const column = (page, name) =>
    page.getByRole('region', { name, exact: true });
  const cards = (page, name) => column(page, name).getByRole('listitem');
  const firstCard = async (page, name) => {
    const card = cards(page, name).first();
    return (await card.count()) ? card.innerText() : '';
  };
  const menuOf = (page, name) =>
    page.getByRole('button', { name: `Actions for ${name}`, exact: true });
  const says = async page =>
    (await page.getByRole('status').allTextContents()).join(' ');
  const until = async check => {
    for (let i = 0; i < 40; i++) {
      if (await check()) return true;
      await new Promise(done => setTimeout(done, 50));
    }
    return false;
  };
  const focusName = page =>
    page.evaluate(() => {
      const at = document.activeElement;
      const by = at.getAttribute('aria-labelledby');
      return by ? document.getElementById(by).textContent : at.textContent;
    });
  const spill = page =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
  // Whether the whole of the open menu shows, inside what scrolls.
  const menuShows = page =>
    page.evaluate(() => {
      const open = document.querySelector('.dropdown.is-active');
      if (!open) return false;
      const menu = open.querySelector('.dropdown-menu').getBoundingClientRect();
      const area = open.closest('.scroll-area').getBoundingClientRect();
      return (
        menu.top >= area.top - 1 &&
        menu.bottom <= area.bottom + 1 &&
        menu.left >= area.left - 1 &&
        menu.right <= area.right + 1
      );
    });

  const steps = {
    async columns(page, record) {
      record(
        'each column is a region with its heading',
        (await column(page, 'Checked in')
          .getByRole('heading', { name: 'Checked in' })
          .count()) === 1
      );
      const words = await column(page, 'Checked in').innerText();
      record(
        'a column that shows some of its cards counts them all',
        /Checked in\s+3\s/.test(words) &&
          (await cards(page, 'Checked in').count()) === 2,
        words.replaceAll('\n', ' ')
      );
      await page.getByRole('button', { name: 'Show 1 more' }).click();
      record(
        'its footer shows the rest',
        await until(async () => (await cards(page, 'Checked in').count()) === 3)
      );
      record(
        'an empty column says so',
        await column(page, 'Ready')
          .getByText('Nothing to pick up yet')
          .isVisible()
      );
      const rides = column(page, 'Sunday');
      record(
        'a board with no moves has no menus and nothing to drag',
        (await rides.getByRole('listitem').count()) === 2 &&
          (await rides.getByRole('button').count()) === 0 &&
          (await rides.locator('[draggable="true"]').count()) === 0
      );
      record(
        'the tabs are only for a phone',
        !(await page.locator('.board-tabs').first().isVisible())
      );
    },
    async menu(page, record) {
      const name = 'True both wheels';
      await menuOf(page, name).focus();
      await page.keyboard.press('Enter');
      const own = page.getByRole('menuitem', { name: 'Move to Checked in' });
      record(
        'the menu names every column, and the card’s own is off',
        (await until(() => own.isVisible())) &&
          (await own.isDisabled()) &&
          (await page.getByRole('menuitem', { name: /^Move to/ }).count()) === 4
      );
      record('the whole menu shows', await until(() => menuShows(page)));
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      record(
        'the keyboard moves the card to another column',
        await until(async () => (await firstCard(page, 'Ready')).includes(name))
      );
      record(
        'the move is said aloud',
        await until(async () =>
          (await says(page)).includes(`Moved ${name} to Ready`)
        ),
        await says(page)
      );
      record(
        'focus stays with the card’s menu',
        await until(
          async () => (await focusName(page)) === `Actions for ${name}`
        ),
        await focusName(page)
      );
      await menuOf(page, name).press('Enter');
      record(
        'a focused menu button shows a ring',
        await menuOf(page, name).evaluate(
          button => getComputedStyle(button).boxShadow !== 'none'
        )
      );
      await page.getByRole('menuitem', { name: 'Cancel the job' }).click();
      record(
        'an action of the page’s own runs',
        await until(async () => (await cards(page, 'Ready').count()) === 0)
      );
      record(
        'focus goes to the column once its last card is gone',
        await until(
          async () =>
            (await page.evaluate(() => document.activeElement.textContent)) ===
            'Ready'
        )
      );
      const fit = 'Tune-up and new brake pads';
      await menuOf(page, fit).press('Enter');
      await page
        .getByRole('menuitem', { name: 'Cancel the job' })
        .press('Enter');
      record(
        'or to the card that took its place',
        await until(async () => /^Actions for /.test(await focusName(page))),
        await focusName(page)
      );
      const brake = 'Bleed the front brake';
      await menuOf(page, brake).press('Enter');
      await page
        .getByRole('menuitem', { name: 'Move to Ready' })
        .press('Enter');
      record(
        'a move the page turns down isn’t said',
        (await until(() =>
          page.getByText('is still waiting on its parts').isVisible()
        )) && !(await says(page)).includes(brake)
      );
    },
    async drag(page, record) {
      const name = 'Bleed the front brake';
      const to = column(page, 'On the stand');
      const from = await cards(page, 'Waiting on parts').first().boundingBox();
      const end = await to.boundingBox();
      const x = from.x + 30;
      const y = from.y + from.height - 8;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 12, y - 6, { steps: 4 });
      await page.mouse.move(end.x + end.width / 2, end.y + 60, { steps: 8 });
      record(
        'the column under the card says it can land there',
        await until(() => to.getByText('Drop to move here').isVisible())
      );
      await page.mouse.up();
      record(
        'dropping moves the card',
        await until(async () =>
          (await column(page, 'On the stand').innerText()).includes(name)
        )
      );
      record(
        'and it’s said aloud',
        await until(async () =>
          (await says(page)).includes(`Moved ${name} to On the stand`)
        ),
        await says(page)
      );
      record(
        'nothing is left lit or faded',
        await until(
          async () =>
            (await page.locator('.is-target, .is-dragged').count()) === 0
        )
      );
    },
    async quick(page, record) {
      const names = ['Bleed the front brake', 'True both wheels'];
      // Two drops a moment apart, closer together than the board waits before
      // it says anything.
      await page.evaluate(async all => {
        const pause = () => new Promise(done => setTimeout(done, 20));
        const to = [...document.querySelectorAll('.board-column')].find(
          column =>
            column.querySelector('.board-title').textContent === 'On the stand'
        );
        for (const name of all) {
          const card = [...document.querySelectorAll('.board-card')].find(one =>
            one.textContent.includes(name)
          );
          const dataTransfer = new DataTransfer();
          const send = (node, type) =>
            node.dispatchEvent(
              new DragEvent(type, {
                bubbles: true,
                cancelable: true,
                dataTransfer,
              })
            );
          send(card, 'dragstart');
          await pause();
          send(to, 'dragover');
          send(to, 'drop');
          await pause();
        }
      }, names);
      record(
        'two moves a moment apart are both said',
        await until(async () => {
          const words = await says(page);
          return names.every(name =>
            words.includes(`Moved ${name} to On the stand`)
          );
        }),
        await says(page)
      );
    },
    async away(page, record) {
      await menuOf(page, 'True both wheels').focus();
      const more = page.getByRole('button', { name: 'Show 1 more' });
      // Focus goes to a control outside the board. That control goes too, and
      // then the cards change.
      await page.evaluate(() => {
        const button = document.createElement('button');
        button.id = 'elsewhere';
        document.body.append(button);
        button.focus();
      });
      await page.evaluate(
        () =>
          new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
      await page.evaluate(() => document.getElementById('elsewhere').remove());
      await more.evaluate(button => button.click());
      await until(async () => (await cards(page, 'Checked in').count()) === 3);
      record(
        'focus that left the board isn’t pulled back when its cards change',
        await page.evaluate(() => document.activeElement === document.body),
        await focusName(page)
      );
    },
    async rtl(page, record) {
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
      const name = 'Tune-up and new brake pads';
      const at = await menuOf(page, name).evaluate(button => {
        const card = button.closest('.board-card').getBoundingClientRect();
        const box = button.getBoundingClientRect();
        return { near: box.left - card.left, far: card.right - box.right };
      });
      record(
        'right to left, the menu’s button sits in the card’s other corner',
        at.near >= 0 && at.near < 12 && at.far > 100,
        JSON.stringify(at)
      );
      await menuOf(page, name).click();
      record('and its menu isn’t cut off', await until(() => menuShows(page)));
      record(
        'and opens in from that corner',
        await menuOf(page, name).evaluate(button => {
          const menu = button
            .closest('.dropdown')
            .querySelector('.dropdown-menu');
          return (
            menu.getBoundingClientRect().left >=
            button.getBoundingClientRect().left - 1
          );
        })
      );
    },
    async folded(page, record) {
      const name = 'Replace the drivetrain';
      await menuOf(page, name).press('Enter');
      await page
        .getByRole('menuitem', { name: 'Move to Checked in' })
        .press('Enter');
      record(
        'a card that lands out of sight in a folded column is said too',
        (await until(async () =>
          (await says(page)).includes(`Moved ${name} to Checked in`)
        )) && (await cards(page, 'Checked in').count()) === 2,
        await says(page)
      );
      record(
        'and focus goes to the column it left',
        await until(
          async () =>
            (await page.evaluate(() => document.activeElement.textContent)) ===
            'On the stand'
        )
      );
    },
    async tablet(page, record) {
      record('the page doesn’t pan', (await spill(page)) <= 0);
      const region = page.getByRole('region', { name: 'Repairs by bench' });
      record(
        'the board scrolls sideways, and the keyboard can reach it',
        (await region.count()) === 1 &&
          (await region.getAttribute('tabindex')) === '0'
      );
      for (const name of [
        'Tune-up and new brake pads',
        'True both wheels',
        'Bleed the front brake',
      ]) {
        await menuOf(page, name).click();
        record(
          `the menu of “${name}” isn’t cut off`,
          await until(() => menuShows(page))
        );
        await page.keyboard.press('Escape');
      }
    },
    async phone(page, record) {
      record(
        'one column shows at a time',
        (await column(page, 'Checked in').isVisible()) &&
          !(await column(page, 'Ready').isVisible())
      );
      record(
        'a board can start on another column',
        await column(page, 'Sunday').isVisible()
      );
      const name = 'True both wheels';
      await menuOf(page, name).click();
      record('the menu isn’t cut off', await until(() => menuShows(page)));
      await page.getByRole('menuitem', { name: 'Move to Ready' }).click();
      record(
        'a card sent to a hidden column leaves focus on the tab in view',
        await until(async () => /^Checked in/.test(await focusName(page))),
        await focusName(page)
      );
      await page.getByRole('link', { name: /^Ready/ }).click();
      record(
        'a tab shows its column',
        await until(
          async () =>
            (await column(page, 'Ready').isVisible()) &&
            (await firstCard(page, 'Ready')).includes(name)
        )
      );
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 800 });
        record(`the page doesn’t pan at ${width}px`, (await spill(page)) <= 0);
      }
    },
  };
  try {
    for (const scenario of scenarios) {
      const record = recorder(scenario);
      const page = await browser.newPage({
        viewport: SIZES[scenario] ?? { width: 1280, height: 900 },
      });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
      });
      try {
        await page.goto(url);
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        await steps[scenario](page, record);
      } catch (error) {
        record('the scenario ran to its end', false, String(error));
      }
      record(
        'no errors in the console',
        errors.length === 0,
        errors.join(' | ')
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
