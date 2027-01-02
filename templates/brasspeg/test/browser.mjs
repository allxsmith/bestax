/**
 * Brasspeg in Chromium and WebKit, against a build of its project
 * (`browser-test brasspeg`): a secret shows only when it's asked for and is
 * kept nowhere, the vault locks and opens, a password is changed from the
 * board to its history, the forms keep what they say, the keyboard gets
 * everywhere, and no page scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, indexedDB, getComputedStyle */

const WIDTHS = [320, 390, 820, 1440];
const PAGES = [
  '/',
  '/?folder=Household',
  '/?q=nothing-like-this',
  '/items/thistlebrook',
  '/items/everyday-card',
  '/items/home-wifi',
  '/items/humbrook-passkey',
  '/items/nobody',
  '/items/new',
  '/items/home-wifi/edit',
  '/checkup',
  '/checkup/hemlark',
  '/make',
  '/people',
  '/settings',
  '/locked',
  '/nowhere',
];
const PASSPHRASE = 'orchard lantern seven boats';
const PASSWORD = 'copper-Lantern-drift-7-acorn-quay';

async function open(browser, url, path = '/', options = {}) {
  const { clock, ...rest } = options;
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...rest,
  });
  const page = await context.newPage();
  if (clock) await page.clock.install();
  await page.goto(`${url.replace(/\/$/, '')}${path}`);
  await page.locator('h1, h2').first().waitFor();
  return page;
}

/** Whether it holds within a few seconds: the page follows a change a moment later. */
async function until(check) {
  for (let tries = 0; tries < 50; tries += 1) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}
const shows = locator =>
  locator
    .first()
    .waitFor({ timeout: 5000 })
    .then(
      () => true,
      () => false
    );
const focused = locator =>
  until(() => locator.evaluate(node => node === document.activeElement));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
const heading = (page, name) =>
  page.getByRole('heading', { name, exact: true });
const html = page => page.evaluate(() => document.documentElement.outerHTML);
const pathOf = page => page.evaluate(() => window.location.pathname);
/** The main menu's count of what to sort out, and 0 with none. */
const count = page =>
  page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: /^Checkup/ })
    .innerText()
    .then(text => Number(/\d+/.exec(text)?.[0] ?? 0));
/** Everything the browser would still hold once the page has closed. */
const kept = page =>
  page.evaluate(async () => ({
    local: Object.keys(localStorage),
    session: Object.entries(sessionStorage),
    databases: indexedDB.databases ? await indexedDB.databases() : [],
    cookie: document.cookie,
    history: JSON.stringify(window.history.state),
  }));

const SCENARIOS = {
  async secrets({ browser, url, check }) {
    const page = await open(browser, url, '/items/thistlebrook');
    await check.now(
      'no password is in the page before it is asked for',
      async () => {
        return !(await html(page)).includes('Lantern');
      }
    );
    await check.now('a press shows it, whole for a screen reader', async () => {
      await button(page, 'Show password').click();
      return shows(page.getByText(PASSWORD, { exact: true }));
    });
    await check.now('another takes it out of the page again', async () => {
      await button(page, 'Hide password').click();
      return until(async () => !(await html(page)).includes('Lantern'));
    });
    await check.now('copying says so and shows nothing', async () => {
      await button(page, 'Copy password').click();
      return (
        (await shows(page.getByText(/^Password copied\./))) &&
        !(await html(page)).includes('Lantern')
      );
    });
    await check.now('an older one shows by itself', async () => {
      await button(page, 'Show the password from Jun 2, 2025').click();
      return shows(page.getByText('hollow-Ferry-4-mint-oar', { exact: true }));
    });
    await check.now('leaving the item puts them away', async () => {
      await link(page, 'Tallypost').click();
      await heading(page, 'Tallypost').waitFor();
      return !(await html(page)).includes('Ferry');
    });
    await page.context().close();
  },

  async asksAgain({ browser, url, check }) {
    const page = await open(browser, url, '/settings');
    await page
      .getByRole('checkbox', { name: 'Ask again before showing a password' })
      .press('Space');
    await link(page, 'Vault').click();
    await button(page, 'Show password').click();
    const dialog = page.getByRole('dialog');
    await check.now('it asks before a password shows', () => shows(dialog));
    await check.now('a wrong passphrase opens nothing', async () => {
      await dialog.getByLabel('Passphrase', { exact: true }).fill('let me in');
      await dialog.getByRole('button', { name: 'Go on' }).click();
      return (
        (await until(
          async () => (await dialog.getByRole('alert').innerText()) !== ''
        )) && !(await html(page)).includes('Lantern')
      );
    });
    await check.now('the right one shows it', async () => {
      await dialog.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
      await dialog.getByRole('button', { name: 'Go on' }).click();
      return shows(page.getByText(PASSWORD, { exact: true }));
    });
    await page.context().close();
  },

  async locking({ browser, url, check }) {
    const page = await open(browser, url, '/checkup');
    await link(page, 'People').click();
    await heading(page, 'Who else can get in').waitFor();
    await button(page, 'Lock').click();
    await check.now('Lock leads to the lock screen', () =>
      shows(heading(page, 'Locked'))
    );
    await check.now('and no name of a login is left in the page', async () => {
      const text = await html(page);
      return !/Thistlebrook|Hemlark|miller\.example/.test(text);
    });
    await check.now('going back stays locked', async () => {
      await page.goBack();
      return shows(heading(page, 'Locked'));
    });
    await check.now(
      'a wrong passphrase says so and keeps the focus',
      async () => {
        const field = page.getByLabel('Passphrase', { exact: true });
        await field.fill('let me in');
        await button(page, 'Unlock').click();
        return (
          (await until(
            async () =>
              (await page.locator('.problem[role="alert"]').innerText()) !== ''
          )) && focused(field)
        );
      }
    );
    await check.now('the right one opens it', async () => {
      await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
      await button(page, 'Unlock').click();
      return shows(page.getByRole('navigation', { name: 'Main' }));
    });
    await check.now('the next lock gives its own reason', async () => {
      // A visit inside the page, since loading it again forgets the last one.
      await page.evaluate(() => {
        window.history.pushState(null, '', '/locked');
        window.dispatchEvent(
          new window.PopStateEvent('popstate', { state: null })
        );
      });
      await heading(page, 'Locked').waitFor();
      return (
        (await shows(page.getByText('Everything is put away.'))) &&
        (await page.getByText('You locked it.').count()) === 0
      );
    });
    await page.context().close();
  },

  async lockingByItself({ browser, url, check }) {
    const away = await open(browser, url, '/checkup', { clock: true });
    await heading(away, '18 logins hang on 14 keys.').waitFor();
    await away.clock.runFor(4 * 60 * 1000);
    await check.now('four minutes away leave it open', () =>
      heading(away, '18 logins hang on 14 keys.').isVisible()
    );
    await away.mouse.click(5, 300);
    await away.clock.runFor(4 * 60 * 1000);
    await check.now('a press starts the five over', () =>
      heading(away, '18 logins hang on 14 keys.').isVisible()
    );
    await away.clock.runFor(70 * 1000);
    await check.now('five lock it, and it says why', () =>
      shows(away.getByText('You were away for five minutes.'))
    );
    await check.now('a passkey opens the page it was on', async () => {
      await button(away, 'Use a passkey').click();
      return shows(heading(away, '18 logins hang on 14 keys.'));
    });
    await away.context().close();

    const asleep = await open(browser, url, '/', { clock: true });
    await asleep.clock.fastForward(3 * 60 * 1000);
    await asleep.clock.runFor(10 * 1000);
    await check.now('a computer that slept finds it locked', () =>
      shows(asleep.getByText('Your computer was asleep.'))
    );
    await asleep.context().close();
  },

  async board({ browser, url, check }) {
    const page = await open(browser, url, '/checkup');
    await check.now('the board, its count and the menu agree', async () => {
      const list = await page.locator('.to-do').count();
      const tags = await page
        .locator('.rail')
        .first()
        .locator('.key-tag')
        .count();
      return list === 10 && tags === 10 && (await count(page)) === 10;
    });
    await check.now('each stricter rule for old adds to it', async () => {
      const rule = page.getByRole('combobox', {
        name: 'When a password counts as old',
      });
      const counts = [];
      for (const years of ['1', '2', '3', '5', '0']) {
        await rule.selectOption(years);
        counts.push(await count(page));
      }
      return counts.join() === '13,12,11,10,8';
    });
    await check.now('it starts with the biggest group', async () => {
      await page.getByRole('link', { name: 'Start with the worst' }).click();
      return (
        (await shows(heading(page, 'A new key for Hemlark'))) &&
        (await page
          .locator('.swap .peg')
          .first()
          .locator('.key-tag')
          .count()) === 4
      );
    });
    await check.now('a site that says no gets a shorter one', async () => {
      await button(page, 'Hemlark said no').click();
      const made = await page
        .locator('.new-password .secret .is-sr-only')
        .innerText();
      return made.length === 12 && !made.includes('-');
    });
    const worked = button(page, 'It worked, hang the new key');
    await check.now('which can’t go in before it’s copied', () =>
      worked.isDisabled()
    );
    await check.now('a copy, even a refused one, lets it go in', async () => {
      await page
        .locator('.new-password')
        .getByRole('button', { name: 'Copy' })
        .click();
      return until(() => worked.isEnabled());
    });
    await check.now('and another one has to be copied again', async () => {
      await button(page, 'Make another').click();
      const isShut = await worked.isDisabled();
      await page
        .locator('.new-password')
        .getByRole('button', { name: 'Copy' })
        .click();
      return isShut && until(() => worked.isEnabled());
    });
    await check.now('nothing changes until it worked', async () => {
      return (await count(page)) === 8;
    });
    await check.now(
      'then it has a key of its own, and a next one',
      async () => {
        await worked.click();
        return (
          (await shows(heading(page, 'Hemlark has a new key'))) &&
          (await focused(heading(page, 'Hemlark has a new key'))) &&
          (await shows(
            page.getByRole('link', { name: 'Next: Switchyard Athletic Club' })
          )) &&
          until(async () => (await count(page)) === 7)
        );
      }
    );
    await check.now('the old one is in its history', async () => {
      await link(page, 'Open Hemlark').click();
      await page
        .getByRole('button', { name: /^Show the password from/ })
        .click();
      return shows(page.getByText('marmalade-88', { exact: true }));
    });
    await page.context().close();
  },

  async onItsWay({ browser, url, check, engine }) {
    const page = await open(browser, url, '/checkup/hemlark', { clock: true });
    if (engine === 'chromium')
      await page
        .context()
        .grantPermissions(['clipboard-read', 'clipboard-write']);
    const made = page.locator('.new-password .secret .is-sr-only');
    await made.waitFor();
    const password = await made.innerText();
    await page
      .locator('.new-password')
      .getByRole('button', { name: 'Copy' })
      .click();
    await check.now('a refused copy isn’t a step done', async () => {
      const isCopied = await shows(page.getByText(/^The new password copied/));
      const done = await page.locator('.step-at .icon').count();
      return isCopied === done > 0;
    });
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
    if (engine === 'chromium')
      await check.now('locking empties the clipboard at once', async () => {
        const before = await clipboard();
        await button(page, 'Lock').click();
        await heading(page, 'Locked').waitFor();
        return before === password && until(async () => !(await clipboard()));
      });
    else await button(page, 'Lock').click();
    if (engine === 'chromium')
      await check.now('a copied password outlives the lock', async () => {
        await button(page, 'Use a passkey').click();
        await made.waitFor();
        return (
          (await made.innerText()) === password &&
          page.getByText(/^You copied this one before/).isVisible()
        );
      });
    await page.context().close();
  },

  async making({ browser, url, check }) {
    const page = await open(browser, url, '/make');
    const made = () => page.locator('.made .secret .is-sr-only').innerText();
    await check.now('another is another', async () => {
      const first = await made();
      await button(page, 'Another').click();
      return (
        (await made()) !== first &&
        shows(page.locator('.made-one', { hasText: first }))
      );
    });
    await check.now(
      'the slider says how many, and so does the bar',
      async () => {
        const slider = page.getByRole('slider', { name: 'How many words' });
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        return (
          (await shows(page.getByText('6 words, yours'))) &&
          (await made()).split('-').length === 7 &&
          shows(page.locator('.is-yours').getByText('60 coin flips'))
        );
      }
    );
    let handed;
    await check.now('one goes along to a new login', async () => {
      handed = await made();
      await button(page, 'Save with a login').click();
      await heading(page, 'Add a login').waitFor();
      return (
        (await page.getByLabel('Password', { exact: true }).inputValue()) ===
        handed
      );
    });
    await check.now('by the page’s memory, not the browser’s', async () => {
      return !JSON.stringify(await kept(page)).includes(handed);
    });
    await check.now('and the next new login starts empty', async () => {
      await page.getByRole('link', { name: 'Cancel', exact: true }).click();
      await link(page, 'Add').click();
      await heading(page, 'Add a login').waitFor();
      return (
        (await page.getByLabel('Password', { exact: true }).inputValue()) === ''
      );
    });
    await page.context().close();
  },

  async keeping({ browser, url, check }) {
    const page = await open(browser, url, '/items/new');
    await check.now('an empty one says what it needs', async () => {
      await button(page, 'Save').click();
      const name = page.getByLabel('Name', { exact: true });
      return (
        (await shows(page.getByText('Give it a name'))) && (await focused(name))
      );
    });
    await check.now('a password in use already is named', async () => {
      await page.getByLabel('Name', { exact: true }).fill('Gableway');
      await page.getByLabel('Password', { exact: true }).fill('marmalade-88');
      return shows(page.getByText(/^Four logins use this one already/));
    });
    await check.now('making a new one doesn’t send the form', async () => {
      await button(page, 'Make a new one').click();
      const made = await page
        .getByLabel('Password', { exact: true })
        .inputValue();
      return (await pathOf(page)).endsWith('/items/new') && made.length > 15;
    });
    await check.now('saving opens it', async () => {
      await button(page, 'Save').click();
      return (
        (await shows(heading(page, 'Gableway'))) &&
        (await pathOf(page)).endsWith('/items/gableway')
      );
    });
    await check.now('nothing typed is kept by the browser', async () => {
      const { local, session, databases, cookie } = await kept(page);
      return (
        local.every(key => key === 'theme') &&
        !JSON.stringify(session).match(/Gableway|marmalade/) &&
        databases.length === 0 &&
        cookie === ''
      );
    });
    await check.now('an edit that leaves the password keeps it', async () => {
      await button(page, 'Show password').click();
      const before = await page
        .locator('dd .secret .is-sr-only')
        .first()
        .innerText();
      await link(page, 'Edit').click();
      await page.getByLabel('Name', { exact: true }).fill('Gableway Homes');
      await button(page, 'Save').click();
      await heading(page, 'Gableway Homes').waitFor();
      await button(page, 'Show password').click();
      return shows(page.getByText(before, { exact: true }));
    });
    await check.now('deleting asks first, and then it’s gone', async () => {
      await link(page, 'Edit').click();
      await button(page, 'Delete').click();
      const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog'));
      await dialog.getByRole('button', { name: 'Keep it' }).click();
      await dialog.waitFor({ state: 'hidden' });
      await button(page, 'Delete').click();
      await dialog.getByRole('button', { name: 'Delete it' }).click();
      return (
        (await shows(heading(page, '26 things kept'))) &&
        (await page.getByRole('link', { name: /^Gableway/ }).count()) === 0
      );
    });
    await page.context().close();
  },

  async finding({ browser, url, check }) {
    const page = await open(browser, url);
    await check.now('the search stays in the address', async () => {
      await page
        .getByRole('searchbox', { name: /^Search names/ })
        .fill('thistle');
      await shows(heading(page, '3 found'));
      await page.reload();
      return shows(heading(page, '3 found'));
    });
    await check.now('letters typed fast all land', async () => {
      const box = page.getByRole('searchbox', { name: /^Search names/ });
      await box.fill('');
      await box.pressSequentially('thistlebrook');
      await shows(heading(page, '3 found'));
      const isWhole = (await box.inputValue()) === 'thistlebrook';
      await box.fill('thistle');
      return isWhole && until(() => page.url().endsWith('q=thistle'));
    });
    await check.now(
      'opening one keeps it, and so does coming back',
      async () => {
        await page
          .locator('.rows')
          .getByRole('link', { name: 'Everyday card', exact: true })
          .click();
        const kept = new URL(page.url()).searchParams.get('q') === 'thistle';
        await page.goBack();
        return kept && shows(heading(page, '3 found'));
      }
    );
    await check.now('a folder narrows it', async () => {
      await page.goto(new URL('?folder=Household', page.url()).href);
      return shows(heading(page, '5 found in Household'));
    });
    await page.context().close();
  },

  async sharing({ browser, url, check }) {
    const page = await open(browser, url, '/items/tallypost');
    await button(page, 'Share').click();
    const dialog = page.getByRole('dialog');
    await check.now('a press without a name asks for one', async () => {
      await dialog.getByRole('button', { name: 'Share it' }).click();
      return shows(dialog.getByText('Pick who gets it'));
    });
    await check.now('Cancel shares nothing', async () => {
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await dialog.waitFor({ state: 'hidden' });
      return page.getByText('Only you.').isVisible();
    });
    await check.now('then it’s shared, and People says so', async () => {
      await button(page, 'Share').click();
      await dialog.getByText('Nora Miller', { exact: true }).click();
      await dialog.getByRole('button', { name: 'Share it' }).click();
      await shows(page.getByText(/^You and Nora\./));
      await link(page, 'People').click();
      return shows(button(page, 'Stop sharing Tallypost'));
    });
    await check.now('an invitation needs a real address', async () => {
      await button(page, 'Invite').click();
      await dialog.getByLabel('Name', { exact: true }).fill('Hazel Miller');
      await dialog.getByLabel('Email', { exact: true }).fill('hazel');
      await dialog.getByRole('button', { name: 'Invite', exact: true }).click();
      return shows(dialog.getByText(/^Enter an email/));
    });
    await check.now('and then they’re in the list', async () => {
      await dialog
        .getByLabel('Email', { exact: true })
        .fill('hazel@miller.example');
      await dialog.getByRole('button', { name: 'Invite', exact: true }).click();
      return shows(page.getByText('hazel@miller.example, invited'));
    });
    await check.now('the spare key goes out and comes back', async () => {
      await button(page, 'See what happens when Hester asks').click();
      await button(page, 'Let Hester in now').click();
      const isLent = await shows(page.getByText('Lent to Hester'));
      await button(page, 'Take it back').click();
      return isLent && shows(page.getByText('Spare, on its hook'));
    });
    await page.context().close();
  },

  async keyboard({ browser, url, check, engine }) {
    const page = await open(browser, url, '/checkup');
    // Safari moves to links with Option and Tab.
    const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    await check.now('the first stop skips to the page', async () => {
      await page.keyboard.press(tab);
      const isSkip = await focused(link(page, 'Skip to the page'));
      await page.keyboard.press('Enter');
      return isSkip && focused(page.locator('main'));
    });
    await check.now('a tag on the board opens its login', async () => {
      await page.keyboard.press(tab);
      await page.keyboard.press(tab);
      const isTag = await focused(link(page, 'Hemlark'));
      await page.keyboard.press('Enter');
      return isTag && shows(heading(page, 'A new key for Hemlark'));
    });
    await check.now('a dialog gives the focus back', async () => {
      await link(page, 'People').click();
      const invite = button(page, 'Invite');
      await invite.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('dialog').waitFor();
      await page.keyboard.press('Escape');
      return focused(invite);
    });
    await check.now('a phone’s copy button is under no tabs', async () => {
      await page.setViewportSize({ width: 390, height: 700 });
      await link(page, 'Vault').click();
      const last = page.getByRole('button', {
        name: 'Copy the password for Settlewood',
      });
      await last.focus();
      await page.waitForTimeout(300);
      const box = await last.boundingBox();
      const tabs = await page
        .getByRole('navigation', { name: 'Main' })
        .boundingBox();
      return box.y + box.height <= tabs.y;
    });
    await page.context().close();
  },

  async layout({ browser, url, check }) {
    for (const width of WIDTHS)
      for (const colorScheme of ['light', 'dark']) {
        const wide = [];
        const problems = [];
        for (const path of PAGES) {
          const page = await open(browser, url, path, {
            viewport: { width, height: 800 },
            colorScheme,
          });
          page.on('pageerror', error => problems.push(error.message));
          await page.evaluate(() => document.fonts.ready);
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          );
          if (over > 0) wide.push(`${path} by ${over}`);
          const names = await page.evaluate(() =>
            [...document.querySelectorAll('button, a')]
              .filter(
                each =>
                  !each.textContent.trim() && !each.getAttribute('aria-label')
              )
              .map(each => each.outerHTML.slice(0, 80))
          );
          problems.push(...names);
          if ((await page.locator('h1').count()) !== 1)
            problems.push(`${path} has no one h1`);
          await page.context().close();
        }
        check.result(
          `${width} ${colorScheme}: nothing scrolls sideways`,
          wide.length === 0,
          wide.join(', ')
        );
        check.result(
          `${width} ${colorScheme}: one h1 each, every control named`,
          problems.length === 0,
          problems.join(', ')
        );
      }
    // The page viewer's round button floats over the right edge from 769px, and
    // the header is at its tightest there.
    for (const width of [769, 820, 1024]) {
      const faults = [];
      for (const path of ['/', '/people', '/settings']) {
        const page = await open(browser, url, path, {
          viewport: { width, height: 800 },
        });
        await page.locator('.float-button').waitFor();
        await page.evaluate(() => document.fonts.ready);
        faults.push(
          ...(await page.evaluate(() => {
            const at = query => [...document.querySelectorAll(query)];
            const edge = each => each.getBoundingClientRect();
            const button = edge(at('.float-button')[0]).left;
            const row = edge(at('.site-row')[0]).right;
            return [
              ...at('main *').filter(
                each => edge(each).width && edge(each).right > button
              ),
              ...at('.site-row *').filter(each => edge(each).right > row + 0.5),
              ...at('.site-nav a').filter(each => {
                const words = document.createRange();
                words.selectNodeContents(each);
                return edge(words).height > 36;
              }),
            ].map(each => each.outerHTML.slice(0, 80));
          }))
        );
        await page.context().close();
      }
      check.result(
        `${width}: the header fits, and nothing is under the page viewer`,
        faults.length === 0,
        faults.join(', ')
      );
    }
    const page = await open(browser, url);
    await check.now('nothing moves for who asks for less motion', () =>
      page.evaluate(() =>
        getComputedStyle(document.querySelector('.button'))
          .transitionDuration.split(',')
          .every(each => parseFloat(each) === 0)
      )
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios, log }) {
  const results = [];
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const [name, scenario] of Object.entries(SCENARIOS)) {
        if (scenarios && !scenarios.includes(name)) continue;
        const result = (step, ok, detail = '') => {
          results.push({ scenario: `${engine} ${name}`, step, ok, detail });
          log?.(`${ok ? 'ok  ' : 'FAIL'} ${engine} ${name}: ${step} ${detail}`);
        };
        const now = async (step, test) => {
          try {
            result(step, Boolean(await test()));
          } catch (error) {
            result(step, false, error.message.split('\n')[0]);
          }
        };
        try {
          await scenario({ browser, url, engine, check: { now, result } });
        } catch (error) {
          result('runs to its end', false, error.message.split('\n')[0]);
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
