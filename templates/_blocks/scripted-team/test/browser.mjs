/**
 * The scripted team, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:scripted-team`): a
 * visitor's post is answered in the way of its channel, the pause stops the
 * page and a status region says so, two real windows keep in step, and the
 * page works with storage blocked, under reduced motion, at a phone's width
 * and from a folder of a host, beside another copy of itself. scripts/scripted-team.test.mjs holds the rest with a clock moved by
 * hand, and here the browser's own is moved the same way.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global window, document */

export const SCENARIOS = [
  'answers',
  'pause',
  'windows',
  'folder',
  'blocked',
  'still',
];

/** The scenarios with more than one page, which share only the browser's own clock. */
const IN_REAL_TIME = ['windows', 'folder'];

export async function run({
  playwright,
  url,
  serveInFolders,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();

  /** Runs one scenario in a browser context of its own, on a held clock. */
  const scenario = async (name, options, steps) => {
    if (!scenarios.includes(name)) return;
    const record = (step, ok, detail = '') => {
      results.push({ scenario: name, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${name}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
    const context = await browser.newContext(options);
    try {
      // Each page gets a held clock of its own, and two windows share the
      // browser's, so those scenarios run in real time.
      if (!IN_REAL_TIME.includes(name))
        await context.clock.install({ time: 0 });
      await steps({ context, record });
    } catch (error) {
      record('a step threw', false, String(error?.message ?? error));
    } finally {
      await context.close();
    }
  };

  const open = async (context, hash = '#casey', channel = 'orders') => {
    const page = await context.newPage();
    await page.goto(`${app}/${hash}`);
    await page.getByRole('log').first().waitFor();
    if (hash === '#casey')
      await page.getByLabel('Channel').selectOption(channel);
    return page;
  };
  const logText = page => page.getByRole('log').first().innerText();
  const write = async (page, text) => {
    await page.getByRole('textbox').first().fill(text);
    await page.getByRole('textbox').first().press('Enter');
  };

  await scenario('answers', {}, async ({ context, record }) => {
    const page = await open(context);
    await write(page, 'Can one Haywain be ready before the launch?');
    record(
      'the post shows at once, and the box empties',
      (await logText(page)).includes('Can one Haywain be ready') &&
        (await page.getByRole('textbox').first().inputValue()) === ''
    );
    await context.clock.runFor(2500);
    record(
      'someone types',
      await page.getByText('Greer is typing', { exact: true }).isVisible()
    );
    await context.clock.runFor(4500);
    record(
      'and answers for Orders',
      (await logText(page)).includes('if paint starts Thursday')
    );
    await page.getByLabel('Channel').selectOption('tea-break');
    await write(page, 'Who finished the ginger biscuits?');
    await context.clock.runFor(12_000);
    record(
      'and for Tea break',
      (await logText(page)).includes('The tin was empty when I got here')
    );
  });

  await scenario('pause', {}, async ({ context, record }) => {
    const page = await open(context);
    await context.clock.runFor(4000);
    await page.getByRole('button', { name: 'Pause the team' }).click();
    // The region writes a moment after the change and clears a second later.
    let said = '';
    for (let k = 0; k < 10 && !said; k++) {
      await context.clock.runFor(100);
      said = (await page.getByRole('status').allInnerTexts()).join(' ').trim();
    }
    record(
      'a status region says the team is paused, and when',
      /paused at 1:17:0\d PM/.test(said),
      said
    );
    await write(page, 'What does it cost?');
    await context.clock.runFor(2000);
    const before = await page.locator('body').innerText();
    await context.clock.runFor(60_000);
    record(
      'nothing on the page moves in the next minute',
      (await page.locator('body').innerText()) === before
    );
    record('the post is there', before.includes('What does it cost?'));
    await page.getByRole('button', { name: 'Play the team' }).click();
    await context.clock.runFor(8000);
    record(
      'and is answered once the team plays',
      (await logText(page)).includes('The deposit holds the price')
    );
    await page.getByRole('button', { name: 'Pause the team' }).click();
    await page.reload();
    await page.getByText('Paused at').waitFor();
    let onLoad = '';
    for (let k = 0; k < 10; k++) {
      await context.clock.runFor(100);
      onLoad += (await page.getByRole('status').allInnerTexts()).join('');
    }
    record('a pause kept from before is not announced on load', !onLoad.trim());
    await context.clock.runFor(10_000);
    record(
      'a reload starts the visit over, still paused',
      await page.getByText('Paused at 1:17:00 PM').isVisible()
    );
  });

  await scenario('windows', {}, async ({ context, record }) => {
    const casey = await open(context, '#casey', 'haywain');
    await casey.waitForTimeout(3000);
    const guest = await open(context, '#guest');
    // Two tabs of one browser: only the one in front counts as shown.
    await casey.getByText('3 reading').waitFor();
    const now = page =>
      page
        .getByText(/^Label proof, live for/)
        .first()
        .innerText();
    // Both paused, so the two are read at the same moment of the visit.
    await guest.getByRole('button', { name: 'Pause the team' }).click();
    await casey.getByRole('button', { name: 'Play the team' }).waitFor();
    const [first, second] = [await now(casey), await now(guest)];
    record(
      'the second joins the first where it is',
      first === second && !second.includes('1:00'),
      second
    );
    await casey.getByRole('button', { name: 'Play the team' }).click();
    await guest.getByRole('button', { name: 'Pause the team' }).waitFor();

    // A remark, which is answered in writing. Their call answers a question.
    await guest.getByRole('textbox').fill('Use up the old lab');
    const typing = casey.getByText('Rowan is typing', { exact: true });
    await typing.waitFor({ timeout: 3000 });
    record('typing in one shows in the other', true);
    await guest.getByRole('textbox').fill('Use up the old labels first.');
    await guest.getByRole('textbox').press('Enter');
    await guest.getByRole('button', { name: 'Hand up' }).click();
    await casey.getByText('Rowan has a hand up').waitFor({ timeout: 3000 });
    record('so does a raised hand', true);
    record('and the typing goes once sent', (await typing.count()) === 0);

    await casey.waitForTimeout(9000);
    const count = async (page, text) =>
      (await logText(page)).split(text).length - 1;
    for (const text of ['Use up the old labels first.', 'after the clear coat'])
      record(
        `both show it once: ${text}`,
        (await count(casey, text)) === 1 && (await count(guest, text)) === 1
      );
    await casey.getByRole('button', { name: 'Pause the team' }).click();
    await guest.getByRole('button', { name: 'Play the team' }).waitFor();
    record('a pause in one pauses the other', true);
    await guest.close();
    await casey.getByText('2 reading').waitFor({ timeout: 3000 });
    record('the guest leaves as their window closes', true);

    // Away and back, which a browser may do from the page it kept.
    const back = await open(context, '#guest');
    await back.goto('about:blank');
    await back.goBack();
    await back.getByText('Paused at').waitFor({ timeout: 3000 });
    await casey.getByText('3 reading').waitFor({ timeout: 3000 });
    record('a window that comes back with Back rejoins, paused as it is', true);
  });

  await scenario('folder', {}, async ({ context, record }) => {
    const { url: host, close } = await serveInFolders(['one', 'two'], {
      shared: true,
    });
    try {
      const other = await context.newPage();
      await other.goto(`${host}two/#casey`);
      await other.getByRole('log').first().waitFor();
      const page = await context.newPage();
      await page.goto(`${host}one/`);
      const [guest] = await Promise.all([
        context.waitForEvent('page'),
        page.getByRole('link', { name: 'Open the guest in a new' }).click(),
      ]);
      await guest.getByRole('log').first().waitFor();
      record(
        "the guest opens in the demo's own folder",
        guest.url() === `${host}one/#guest`,
        guest.url()
      );
      await guest.getByRole('textbox').fill('Is this the same shop?');
      await guest.getByRole('textbox').press('Enter');
      await page
        .getByText('Is this the same shop?')
        .first()
        .waitFor({ timeout: 3000 });
      await guest.getByRole('button', { name: 'Pause the team' }).click();
      const play = page.getByRole('button', { name: 'Play the team' });
      await play.first().waitFor({ timeout: 3000 });
      record('two windows of one demo keep in step', true);
      // Long enough for a note to have come, had there been one.
      await other.waitForTimeout(1000);
      record(
        'and another demo on the host hears none of it',
        (await other
          .getByRole('button', { name: 'Pause the team' })
          .count()) === 1 &&
          (await other.getByText('Is this the same shop?').count()) === 0
      );
      await other.reload();
      await other.getByRole('log').first().waitFor();
      record(
        'nor does it take the saved pause for its own',
        (await other
          .getByRole('button', { name: 'Pause the team' })
          .count()) === 1
      );
      await page.reload();
      await play.first().waitFor({ timeout: 3000 });
      record('which the demo it was made in keeps', true);
    } finally {
      await close();
    }
  });

  await scenario('blocked', {}, async ({ context, record }) => {
    await context.addInitScript(() => {
      const refuse = () => {
        throw new DOMException('blocked', 'SecurityError');
      };
      Object.defineProperty(window, 'localStorage', { get: refuse });
      window.BroadcastChannel = class {
        constructor() {
          refuse();
        }
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${app}/#casey`);
    await page.getByLabel('Channel').selectOption('orders');
    await write(page, 'What does it cost?');
    await page.getByRole('button', { name: 'Pause the team' }).click();
    await page.getByRole('button', { name: 'Play the team' }).click();
    await context.clock.runFor(9000);
    record(
      'the team answers and pauses with storage blocked',
      (await logText(page)).includes('The deposit holds the price')
    );
    record(
      'and the page says the window is on its own',
      await page.getByText('keeps its windows apart').isVisible()
    );
    record('with no error', errors.length === 0, errors.join('; '));
  });

  await scenario(
    'still',
    { reducedMotion: 'reduce', viewport: { width: 390, height: 844 } },
    async ({ context, record }) => {
      const page = await open(context, '#casey', 'haywain');
      await context.clock.runFor(9000);
      const line = page.getByText('On the left is what we sent').first();
      const words = await line.innerText();
      await context.clock.runFor(2000);
      record(
        'a line comes whole and stays put under reduced motion',
        words.includes('moves to the edge') &&
          (await line.innerText()) === words
      );
      const wider = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('a phone never pans sideways', wider <= 0, `${wider}px`);
    }
  );

  await browser.close();
  return results;
}
