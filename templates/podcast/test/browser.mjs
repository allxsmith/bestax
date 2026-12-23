/**
 * The Long Fade in a real browser, against a build of its project, by
 * docs/scripts/part-browser-test.mjs (`browser-test podcast`): no page pans
 * sideways on a phone, with the player's bar open or not; an episode keeps
 * playing from one page to the next; a time in the transcript moves the
 * player, and it downloads; a link to a time opens the episode
 * there, once, and copies again; the list searches, filters and pages from
 * its address, without jumping to the top or moving the caret; and each form
 * sums up its problems, then hands the keyboard to its thanks.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const DESKTOP = 1280;

const PAGES = [
  '/',
  '/episodes',
  '/episodes?q=zeppelin',
  '/episodes/14',
  '/about',
  '/support',
  '/pitch',
  '/nowhere',
];

/** A page of the site at this width, laid out. */
async function open(browser, url, path, width = DESKTOP) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: 'reduce',
  });
  await page.goto(new URL(path, url).href);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** How far the page runs past the screen's edge. */
const over = page =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );

/** The bar at the foot of the window. */
const bar = page => page.getByRole('region', { name: 'Player' });

/** Whether the keyboard is inside what this finds. */
const hasFocus = locator =>
  locator.evaluate(node => node.contains(document.activeElement));

const SCENARIOS = {
  async 'no-page-pans-on-a-phone'({ browser, url, expect }) {
    for (const width of [390, 360, 320]) {
      for (const path of PAGES) {
        const page = await open(browser, url, path, width);
        const past = await over(page);
        expect(`${path} fits at ${width}px`, past <= 0, { past });
        await page.close();
      }
      const page = await open(browser, url, '/episodes', width);
      await page
        .locator('main')
        .getByRole('button', { name: /^Play / })
        .first()
        .click();
      const close = await bar(page)
        .getByRole('button', { name: 'Close the player' })
        .boundingBox();
      expect(
        `the bar fits at ${width}px`,
        (await over(page)) <= 0 && close.x + close.width <= width,
        close
      );
      await page.close();
    }
  },

  async 'an-episode-plays-on-from-page-to-page'({ browser, url, expect }) {
    const page = await open(browser, url, '/');
    await page.getByRole('button', { name: 'Play the latest' }).click();
    await bar(page).waitFor();
    const title = await bar(page).locator('p').first().textContent();
    await page
      .locator('nav')
      .first()
      .getByRole('link', { name: 'About' })
      .first()
      .click();
    await page.waitForURL('**/about');
    expect(
      'the same episode is in the bar',
      (await bar(page).locator('p').first().textContent()) === title,
      title
    );
    expect(
      'and it is still playing',
      await bar(page).getByRole('button', { name: 'Pause' }).isVisible()
    );
    await bar(page).getByRole('button', { name: 'Close the player' }).click();
    expect('closing it takes the bar away', (await bar(page).count()) === 0);
    await page.close();
  },

  async 'the-transcript-finds-and-moves-the-player'({ browser, url, expect }) {
    const page = await open(browser, url, '/episodes/14');
    await page.getByRole('tab', { name: 'Transcript' }).click();
    const times = page
      .getByRole('tabpanel')
      .getByRole('button', { name: /^Go to / });
    const all = await times.count();
    const last = times.last();
    const time = (await last.textContent()).trim();
    await last.click();
    expect(
      'the player is at that time',
      (await bar(page).textContent()).includes(`${time} of`),
      { time, bar: await bar(page).textContent() }
    );
    const said = page.getByRole('tabpanel').locator('[aria-current="true"]');
    expect('the line being said is marked', (await said.count()) === 1);
    await bar(page).getByRole('button', { name: 'Forward 30 seconds' }).click();
    expect('and nothing is, past the last one', (await said.count()) === 0);
    const find = page.getByRole('searchbox', {
      name: 'Find in the transcript',
    });
    await find.fill('zeppelin');
    expect('a word nobody says finds no line', (await times.count()) === 0);
    const none = page.getByRole('tabpanel').getByText('No lines match');
    expect('and the page says so', (await none.count()) === 1);
    await find.fill('');
    expect(
      'clearing it brings the lines back',
      (await times.count()) === all && (await none.count()) === 0
    );
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download' }).click(),
    ]);
    expect(
      'the transcript downloads as a text file',
      file.suggestedFilename() === 'the-long-fade-episode-14.txt' &&
        (await file.failure()) === null,
      file.suggestedFilename()
    );
    await page.close();
  },

  async 'a-link-to-a-time-opens-there'({ browser, url, expect }) {
    const page = await open(browser, url, '/episodes/14?t=90');
    expect(
      'the episode is loaded at 1:30, paused',
      (await bar(page).textContent()).includes('1:30 of') &&
        (await bar(page)
          .getByRole('button', { name: 'Play', exact: true })
          .isVisible()),
      await bar(page).textContent()
    );
    await page.close();
  },

  async 'going-back-to-a-time-keeps-playing'({ browser, url, expect }) {
    const page = await open(browser, url, '/episodes/14?t=90');
    await bar(page).getByRole('button', { name: 'Play', exact: true }).click();
    await bar(page).getByRole('button', { name: 'Forward 30 seconds' }).click();
    await page
      .getByRole('navigation', { name: 'You are here' })
      .getByRole('link', { name: 'Episodes' })
      .click();
    await page.getByRole('heading', { name: 'Episodes', level: 1 }).waitFor();
    await page.goBack();
    await page.getByRole('tab', { name: 'Transcript' }).waitFor();
    await page.waitForTimeout(200);
    expect(
      'it plays on from where it had got to',
      (await bar(page).getByRole('button', { name: 'Pause' }).count()) === 1 &&
        / 2:\d\d of/.test((await bar(page).textContent()).replace('·', '· ')),
      await bar(page).textContent()
    );
    await page.close();
  },

  async 'back-returns-to-where-the-list-was-left'({ browser, url, expect }) {
    const page = await open(browser, url, '/episodes');
    await page.setViewportSize({ width: 1280, height: 500 });
    const link = page.locator('main a[href^="/episodes/"]').last();
    await link.scrollIntoViewIfNeeded();
    const left = await page.evaluate(() => window.scrollY);
    await link.click();
    await page.getByRole('tab', { name: 'Transcript' }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'Episodes', level: 1 }).waitFor();
    await page.waitForTimeout(300);
    const back = await page.evaluate(() => window.scrollY);
    expect('it does', left > 0 && Math.abs(back - left) < 5, { back, left });
    await page.close();
  },

  async 'the-share-button-copies-and-copies-again'({ browser, url, expect }) {
    const page = await open(browser, url, '/episodes/14?t=90');
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
    const share = page.getByRole('button', {
      name: 'Copy a link to this time',
    });
    const copied = () => page.evaluate(() => navigator.clipboard.readText());
    await share.click();
    await page.waitForTimeout(100);
    expect('the link names the time', (await copied()).endsWith('?t=90'));
    await bar(page).getByRole('button', { name: 'Forward 30 seconds' }).click();
    await share.click();
    await page.waitForTimeout(100);
    expect('and the new time after that', (await copied()).endsWith('?t=120'));
    await page.close();
  },

  async 'the-list-lives-in-its-address'({ browser, url, expect }) {
    const page = await open(browser, url, '/episodes', 390);
    const status = page.locator('main').getByRole('status').first();
    const all = parseInt(await status.textContent(), 10);
    await page.getByRole('radio', { name: 'Season 2' }).click();
    await page.waitForURL('**/episodes?season=2');
    await status.filter({ hasText: 'in season 2' }).waitFor();
    const some = parseInt(await status.textContent(), 10);
    expect('a season narrows the list', some > 0 && some < all, { all, some });
    expect(
      'the address says which',
      new URL(page.url()).searchParams.get('season') === '2',
      page.url()
    );
    await page.reload();
    await status.waitFor();
    expect(
      'and brings it back',
      parseInt(await status.textContent(), 10) === some
    );

    const field = page.getByRole('searchbox', { name: /^Search episodes/ });
    await page.evaluate(() => window.scrollTo(0, 60));
    await field.pressSequentially('a');
    await page.waitForTimeout(150);
    const at = await page.evaluate(() => window.scrollY);
    expect('typing keeps the page where it is', at === 60, at);
    await field.fill('');
    await field.pressSequentially('pano');
    for (let i = 0; i < 3; i += 1) await field.press('ArrowLeft');
    await field.pressSequentially('ia');
    expect(
      'a letter goes in where the caret is',
      (await field.inputValue()) === 'piaano',
      await field.inputValue()
    );
    await field.fill('zeppelin');
    await page.getByText('No episodes match').waitFor();
    await page.close();
  },

  async 'the-pitch-sums-up-and-thanks'({ browser, url, expect }) {
    const page = await open(browser, url, '/pitch');
    const send = page.getByRole('button', { name: 'Send the pitch' });
    await send.click();
    const summary = page.getByRole('alert');
    await summary.waitFor();
    const links = summary.getByRole('link');
    expect(
      'it lists what to fix',
      (await links.count()) === 4,
      await links.allTextContents()
    );
    await page.waitForTimeout(100);
    expect('the keyboard is on the list', await hasFocus(summary));
    await page.getByRole('textbox', { name: /Your name/ }).fill('Rosa Quill');
    const email = page.getByRole('textbox', { name: /^Email/ });
    await email.fill('rosa@home@example.com');
    await page.getByRole('textbox', { name: /The song/ }).fill('Low Tide');
    await page.getByRole('textbox', { name: /Who made it/ }).fill('Rosa Quill');
    await send.click();
    await page.waitForTimeout(100);
    expect(
      'an address with two @ signs is refused',
      (await links.count()) === 1
    );
    await email.fill('rosa@example.com');
    await send.click();
    await page.getByRole('heading', { name: /we’ve got your pitch/ }).waitFor();
    expect(
      'the thanks names the song',
      (await page.locator('main').textContent()).includes('Low Tide')
    );
    expect(
      'the keyboard is on the thanks',
      await hasFocus(page.locator('main'))
    );
    await page.close();
  },

  // On a phone its button is in the burger's menu, which closes over it.
  async 'the-follow-dialog-hands-the-keyboard-back'({ browser, url, expect }) {
    for (const width of [1280, 390]) {
      const page = await open(browser, url, '/about', width);
      const nav = page.locator('nav.navbar');
      const burger = nav.locator('.navbar-burger');
      const small = await burger.isVisible();
      if (small) await burger.click();
      const follow = nav.getByRole('button', { name: 'Follow', exact: true });
      await follow.click();
      await page.getByRole('dialog').waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
      await page.waitForTimeout(200);
      expect(
        `the ${small ? 'burger' : 'button'} has it at ${width}px`,
        await (small ? burger : follow).evaluate(
          node => node === document.activeElement
        )
      );
      await page.close();
    }
  },

  async 'the-dialogs-check-and-thank'({ browser, url, expect }) {
    for (const [path, button, submit, thanks] of [
      ['/', 'Follow the show', 'Sign up', /You’re signed up/],
      ['/support', 'Become a supporter', 'Start supporting', /You’re in the/],
    ]) {
      const page = await open(browser, url, path, 390);
      await page
        .locator('main')
        .getByRole('button', { name: button })
        .first()
        .click();
      const dialog = page.getByRole('dialog');
      const email = dialog.getByRole('textbox', { name: /Your email/ });
      await email.fill('nobody');
      await dialog.getByRole('button', { name: submit }).click();
      expect(
        `${path}: a bad address is refused`,
        (await email.getAttribute('aria-invalid')) === 'true'
      );
      await email.fill('rosa@example.com');
      await dialog.getByRole('button', { name: submit }).click();
      await dialog.getByText(thanks).waitFor();
      await page.waitForTimeout(100);
      expect(
        `${path}: the keyboard stays in the dialog`,
        await hasFocus(dialog)
      );
      expect(`${path}: it fits`, (await over(page)) <= 0);
      await page.close();
    }
  },

  // Sent with Enter, the field has the focus already, so a screen reader hears
  // why only if the page says it, and says it again the second time.
  async 'a-refused-form-says-why'({ browser, url, expect }) {
    for (const [path, button] of [
      ['/', 'Follow the show'],
      ['/support', 'Become a supporter'],
    ]) {
      const page = await open(browser, url, path, 390);
      await page
        .locator('main')
        .getByRole('button', { name: button })
        .first()
        .click();
      const dialog = page.getByRole('dialog');
      const field = dialog.getByRole('textbox', { name: /Your email/ });
      await field.fill('rosa@home@example.com');
      const said = dialog
        .getByRole('status')
        .getByText('Enter an email address, like you@example.com.')
        .first();
      for (const time of ['first', 'second']) {
        await field.press('Enter');
        const heard = await said
          .waitFor({ state: 'attached', timeout: 3000 })
          .then(
            () => true,
            () => false
          );
        expect(`${path}: it says why the ${time} time`, heard);
        // What was said clears itself, so the second time is a new line.
        if (heard) await said.waitFor({ state: 'detached' });
        else break;
      }
      await page.close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`podcast: ${name}`);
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
        await SCENARIOS[name]({ browser, url, expect });
      } catch (error) {
        log?.(`  failed: runs (${String(error).split('\n')[0]})`);
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
