/**
 * Candlewren's pages, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test smart-home`): what puts
 * the house right puts it right on every page, the day winds back and ahead,
 * a routine is rehearsed before it's run, the door needs a hold or a yes, a
 * board keeps its widgets, and no page runs past the window. Chromium runs
 * them all, and Safari's engine the ones a finger or the focus can change.
 *
 * The README shows the whole of one widget's file, so that's held to the file.
 *
 * The runner hands in Playwright and the build.
 */
/* global document, innerWidth */
import { readFileSync } from 'node:fs';

const PAGES = [
  '/',
  '/rooms/kitchen',
  '/rooms/garage',
  '/rooms/porch',
  '/routines/lock-up',
  '/cameras',
  '/energy',
  '/history',
  '/people',
  '/settings',
  '/wall',
  '/nowhere',
];

/** Whether `test` comes true within some seconds. */
async function comes(test, seconds = 6) {
  for (let tries = 0; tries < seconds * 10; tries += 1) {
    if (await test()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

async function open(browser, address, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  const page = await context.newPage();
  page.faults = [];
  page.on('pageerror', error => page.faults.push(error.message));
  await page.goto(address);
  await page.locator('#main, .wall').first().waitFor();
  return page;
}

const button = (page, name, options) =>
  page.getByRole('button', { name, exact: true, ...options });
const hero = page => page.locator('h1').first().innerText();
const words = page => page.locator('main').innerText();
const has = (page, text) =>
  comes(async () => (await words(page)).includes(text));
const focused = page =>
  page.evaluate(() => {
    const { activeElement: held } = document;
    return (
      held?.getAttribute('aria-label') ??
      held?.labels?.[0]?.textContent?.trim() ??
      held?.textContent?.trim()
    );
  });
const go = (page, name) =>
  page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name })
    .click();

const SCENARIOS = {
  /** One press puts the house right, everywhere, and Undo puts it back. */
  async garage({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    expect(
      'the house says what needs doing',
      (await hero(page)).includes('The garage is still open.')
    );
    await button(page, 'Close the garage').click();
    expect(
      'and stops once it’s done',
      await comes(async () => !(await hero(page)).includes('garage'))
    );
    await go(page, 'History');
    expect(
      'the history has it, and why',
      await has(page, 'Garage door closed'),
      { first: (await words(page)).slice(0, 300) }
    );
    await go(page, 'Cameras');
    expect(
      'the drive’s camera stops offering it',
      await comes(async () => (await button(page, 'Close it').count()) === 0)
    );
    await button(page, 'Undo').click();
    expect(
      'and Undo opens it again',
      await comes(async () => (await button(page, 'Close it').count()) === 1)
    );
  },

  /** The day's strip, by the keyboard: back to what was, ahead to what's planned. */
  async day({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const strip = page.getByRole('slider', { name: 'The house through today' });
    await strip.focus();
    await page.keyboard.press('Home');
    expect(
      'the first stop is midnight',
      await has(page, '12:00 AM, as it was')
    );
    expect(
      'and the house is drawn as it was then',
      await comes(async () => !(await hero(page)).includes('garage'))
    );
    await page.keyboard.press('End');
    expect(
      'the last is tonight, after its routines',
      (await has(page, '11:59 PM, as planned')) &&
        (await words(page)).includes('Tonight')
    );
    await button(page, 'Back to now').click();
    expect(
      'the way back gives the focus to the play button',
      await comes(async () => (await focused(page)) === 'Play the day'),
      { focus: await focused(page) }
    );
  },

  /** A routine's steps, by its menus, and what they'd do before they do it. */
  async routine({ browser, app, expect }) {
    const page = await open(browser, `${app}/routines/lock-up`);
    const steps = () =>
      page.locator('.steps-list > li .row-words strong').allInnerTexts();
    const before = await steps();
    await button(page, 'Add it').click();
    expect(
      'the oven it forgot is a press away',
      await comes(async () => (await steps()).length === before.length + 1)
    );
    await button(page, 'Move: Lock the front door').focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Move up' }).click();
    expect(
      'a step moves from the keyboard, and says where it went',
      (await comes(async () => (await steps())[0] === 'Lock')) &&
        (await comes(
          async () =>
            (await page
              .getByRole('status')
              .filter({ hasText: 'is now step 1' })
              .count()) === 1
        ))
    );
    const first = button(page, 'Move: Lock the front door');
    const last = page.locator('.steps-list > li').last();
    expect(
      'and it’s in sight, clear of the bar over the page',
      await comes(async () => (await first.boundingBox()).y >= 64),
      await first.boundingBox()
    );
    const from = await first.boundingBox();
    const to = await last.boundingBox();
    await page.mouse.move(from.x + 8, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(from.x + 8, to.y + to.height / 2, { steps: 6 });
    await page.mouse.up();
    expect(
      'and by its handle',
      await comes(async () => (await steps()).at(-1) === 'Lock'),
      { steps: await steps() }
    );
    const held = await first.boundingBox();
    await page.mouse.move(held.x + 8, held.y + 8);
    await page.mouse.down();
    await page.mouse.move(held.x + 8, held.y + 24, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(
      'a drag that ends on its handle opens no menu',
      (await page.getByRole('menuitem', { name: 'Move up' }).count()) === 0
    );
    await first.click();
    expect(
      'and a press of it still does',
      await comes(
        async () =>
          (await page.getByRole('menuitem', { name: 'Move up' }).count()) === 1
      )
    );
    await page.keyboard.press('Escape');
    await button(page, 'Run it now').click();
    expect(
      'once it has run there’s nothing left to change',
      await has(page, 'Nothing would change')
    );
    await page.reload();
    expect(
      'the routine is kept, and the demo’s house starts again',
      (await comes(async () => (await steps()).at(-1) === 'Lock')) &&
        (await has(page, 'would change'))
    );
  },

  /** The door opens for a hold, and for anybody who can't hold, a question. */
  async lock({ browser, app, expect }) {
    const page = await open(browser, `${app}/rooms/hall`);
    const hold = button(page, 'Hold to unlock');
    await hold.focus();
    await page.keyboard.press('Enter');
    const asks = page.getByRole('alertdialog').or(page.getByRole('dialog'));
    expect(
      'a press asks first',
      await comes(async () => (await asks.count()) === 1)
    );
    await button(page, 'Leave it locked').click();
    expect('and no means no', (await button(page, 'Lock it').count()) === 0);
    const box = await hold.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 10);
    await page.mouse.down();
    await page.waitForTimeout(1200);
    await page.mouse.up();
    expect(
      'a hold unlocks it without asking',
      (await comes(
        async () => (await button(page, 'Lock it').count()) === 1
      )) && (await asks.count()) === 0
    );
    await button(page, 'Lock it').click();
    await comes(async () => (await hold.count()) === 1);
    await page.mouse.move(box.x + 20, box.y + 10);
    await page.mouse.down();
    await comes(async () => (await button(page, 'Lock it').count()) === 1);
    await page.mouse.move(box.x + 20, box.y - 80);
    await page.mouse.up();
    await button(page, 'Lock it').focus();
    await page.keyboard.press('Enter');
    expect(
      'after a hold let go off the button, the first key press locks it',
      await comes(async () => (await hold.count()) === 1)
    );
    await go(page, 'History');
    const line = page
      .locator('.entry')
      .filter({ hasText: 'Front door locked' })
      .filter({ hasText: 'Casey, in the app.' });
    expect(
      'the history says it was locked, and offers no way to unlock it',
      (await comes(async () => (await line.count()) > 0)) &&
        (await button(line, 'Put back').count()) === 0
    );
  },

  /** A pass says what's wrong with it, then works, and can be taken back. */
  async pass({ browser, app, expect }) {
    const page = await open(browser, `${app}/people`);
    await button(page, 'New pass').click();
    const form = page.getByRole('dialog', { name: 'New pass' });
    await form.getByLabel('From').selectOption('15');
    await form.getByLabel('To').selectOption('11');
    await button(form, 'Make the pass').click();
    expect(
      'a pass that ends before it starts is refused, with why',
      await comes(async () =>
        (await form.innerText()).includes(
          'This has to be later than when it starts'
        )
      )
    );
    await form.getByLabel('Who it’s for').fill('Theo Marsh');
    await form.getByLabel('To').selectOption('17');
    await button(form, 'Make the pass').click();
    expect(
      'a good one is shown, ready to send',
      await has(page, 'Pass for Theo Marsh')
    );
    await page.reload();
    expect('and is still there next time', await has(page, 'Theo Marsh'));
  },

  /** A device goes by its new name and room wherever it's listed. */
  async device({ browser, app, expect }) {
    const page = await open(browser, `${app}/settings`);
    await button(page, 'Window sensor, Bedroom: more').click();
    await page.getByRole('menuitem', { name: 'Rename or move' }).click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Name').fill('');
    await button(form, 'Save').click();
    expect(
      'a device needs a name',
      await comes(async () =>
        (await form.innerText()).includes('Give it a name')
      )
    );
    await form.getByLabel('Name').fill('Skylight');
    await form.getByLabel('Room').selectOption('study');
    await button(form, 'Save').click();
    expect('the list has the new one', await has(page, 'Skylight'));
    await page.getByLabel('Room', { exact: true }).selectOption('study');
    expect('under its new room', await has(page, 'Skylight'));
    await button(page, 'Skylight, Study: more').click();
    await page.getByRole('menuitem', { name: 'Remove' }).click();
    expect(
      'one removed goes',
      await comes(async () => !(await words(page)).includes('Skylight'))
    );
    await button(page, 'Undo').click();
    expect('and Undo brings it back', await has(page, 'Skylight'));
  },

  /** Ask the house takes a line, a place or a mood. */
  async ask({ browser, app, expect }) {
    const page = await open(browser, `${app}/rooms/kitchen`);
    await page.keyboard.press('ControlOrMeta+k');
    await page.keyboard.type('kitchen lamps 40');
    await page.waitForTimeout(300);
    await page.keyboard.press('Enter');
    expect(
      'a line with a room and a number sets its lamps',
      await comes(
        async () =>
          (await page
            .getByRole('slider', { name: 'Kitchen lamps' })
            .inputValue()) === '40'
      )
    );
    const offered = async line => {
      await page.keyboard.press('ControlOrMeta+k');
      await page.keyboard.type(line);
      await page.waitForTimeout(300);
      const first = await page.getByRole('option').first().innerText();
      await page.keyboard.press('Escape');
      return first.trim();
    };
    const heat = await offered('kitchen heat 70');
    expect(
      'a room’s heat is its heat, not its lamps',
      heat === 'Kitchen set to 70°',
      { heat }
    );
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'House' })
      .waitFor();
    await page.goto(`${app}/settings`);
    await page.getByRole('radio', { name: '°C' }).click();
    const warm = await offered('heat 21');
    expect('and in °C, 21 means 21', warm === 'Heat to 21°', { warm });
  },

  /** A control low on a room's page leaves the page where it is. */
  async still({ browser, app, expect }) {
    const page = await open(browser, `${app}/rooms/kitchen`, {
      viewport: { width: 390, height: 700 },
    });
    await button(page, 'Turn off').scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(400);
    const before = await page.evaluate(
      () => document.scrollingElement.scrollTop
    );
    await button(page, 'Turn off').click();
    await page.waitForTimeout(600);
    const after = await page.evaluate(
      () => document.scrollingElement.scrollTop
    );
    expect(
      'turning the oven off doesn’t move the page',
      before > 0 && Math.abs(before - after) < 4,
      { before, after }
    );
  },

  /** The indoor camera opens when everybody goes, and shuts when they're back. */
  async lens({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await button(page, /^Going out/).click();
    await go(page, 'Cameras');
    expect('it watches', await has(page, 'Living room is watching'));
    await go(page, 'House');
    await button(page, /^Dinner/).click();
    await go(page, 'Cameras');
    expect('and is covered again', await has(page, 'Living room is covered'));
  },

  /** The widgets this app gives the board, and what a board keeps. */
  async board({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await button(page, 'Arrange').click();
    for (const name of [
      'Garden tap',
      'Who’s got a key',
      'Batteries',
      'House clock',
      'Note',
    ])
      await button(page, `Add ${name}`).click();
    const tiles = page.locator('[data-tile]');
    expect(
      'each widget in the picker can be added',
      await comes(async () => (await tiles.count()) === 14),
      { tiles: await tiles.count() }
    );
    expect(
      'and none of them stops',
      !(await words(page)).includes('This widget stopped')
    );
    await button(page, 'Done').click();
    await page.reload();
    expect(
      'the board is as it was left',
      await comes(async () => (await tiles.count()) === 14)
    );
  },

  /** No page is wider than its window, or stops. */
  async widths({ browser, app, expect }) {
    for (const width of [320, 390, 820, 1440]) {
      const wide = [];
      const page = await open(browser, `${app}/`, {
        viewport: { width, height: 844 },
      });
      for (const path of PAGES) {
        await page.goto(`${app}${path}`);
        await page.locator('h1').first().waitFor({ state: 'attached' });
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth
        );
        if (over > 0) wide.push(`${path} by ${over}`);
      }
      expect(
        `every page fits ${width} pixels`,
        !wide.length && !page.faults.length,
        { wide, faults: page.faults }
      );
    }
  },

  /** However the tablet hangs, the whole house is in the picture. */
  async wall({ browser, app, expect }) {
    for (const [width, height] of [
      [820, 1180],
      [1024, 768],
      [1280, 800],
    ]) {
      const page = await open(browser, `${app}/wall`, {
        viewport: { width, height },
      });
      const garage = await page
        .getByRole('button', { name: /^Garage, / })
        .boundingBox();
      const tall = await page.evaluate(
        () => document.documentElement.scrollHeight
      );
      expect(
        `at ${width} by ${height} the garage is in sight, and nothing scrolls`,
        garage?.x >= 0 && tall <= height,
        { garage, tall }
      );
    }
  },

  /** On a phone: the bar, what's under More, and a finger on a lamp. */
  async phone({ browser, app, expect }) {
    const page = await open(browser, `${app}/`, {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const bar = page.getByRole('navigation', { name: 'Pages' });
    await bar.getByRole('button', { name: 'More' }).tap();
    await page.getByRole('menuitem', { name: 'Cameras' }).tap();
    expect(
      'More opens the pages the bar has no room for',
      await comes(async () => (await hero(page)) === 'Cameras')
    );
    await bar.getByRole('link', { name: 'Rooms' }).tap();
    const lamps = page.getByRole('slider', { name: 'Kitchen lamps' });
    await lamps.waitFor();
    const box = await lamps.boundingBox();
    await page.touchscreen.tap(
      box.x + box.width * 0.25,
      box.y + box.height / 2
    );
    expect(
      'a tap on the lamps’ slider sets them',
      await comes(async () => {
        const level = Number(await lamps.inputValue());
        return level > 10 && level < 40;
      }),
      { level: await lamps.inputValue() }
    );
  },

  /** The README's walkthrough is a real file, whole. */
  async readme({ expect }) {
    const read = file =>
      readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    expect(
      'the README shows src/widgets/binDay.tsx as it is',
      read('README.md').includes(
        `\`\`\`tsx\n${read('src/widgets/binDay.tsx')}\`\`\``
      )
    );
  },
};

/** Safari focuses no button that's clicked, and has a slider of its own. */
const IN_WEBKIT = ['day', 'lock', 'routine', 'pass', 'board', 'phone'];

export async function run({
  playwright,
  url,
  scenarios = [],
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const asked = Object.keys(SCENARIOS).filter(
    name => !scenarios.length || scenarios.includes(name)
  );
  for (const engine of ['chromium', 'webkit']) {
    const names = asked.filter(
      name => engine === 'chromium' || IN_WEBKIT.includes(name)
    );
    if (!names.length) continue;
    const browser = await playwright[engine].launch();
    try {
      for (const name of names) {
        const scenario = `${name}, ${engine}`;
        const expect = (step, ok, seen) => {
          const detail = ok || !seen ? '' : JSON.stringify(seen);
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
