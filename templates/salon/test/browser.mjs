/**
 * The salon's site, in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test salon`):
 *
 *   pages-fit-the-window   every page has one h1 and is no wider than the
 *                          window, from a narrow phone to a small laptop
 *   booking                a time is picked on a TimeGrid, the taken ones are
 *                          named under it, the form names what is missing,
 *                          and the visit is saved and leaves the grid
 *   taken-meanwhile        a time booked in another tab goes from the page,
 *                          the last step says so, and a tab that shows no
 *                          visits doesn't save over it
 *   live                   made-up bookings take times while the page is open
 *                          and always leave another one to pick
 *   links                  a broken link and a time soon to come
 *   details-kept           what was typed is still there after going back for
 *                          another time
 *   my-visits              a client moves a visit and cancels one
 *   who-gets-in            a client can't open the desk
 *   desk-lines-up          each visit covers exactly the times it takes, at
 *                          two text sizes and with a long name
 *   desk-day               a visit is checked in, moved, added and canceled,
 *                          and the focus is never lost
 *   desk-on-a-phone        the next step and how the last one went are in
 *                          view, wherever the page is scrolled
 *   hours-on-a-phone       saving them says so in view
 *   hours                  closing a day closes it on the booking page, and
 *                          the visits on it stay in reach at the desk
 *   gift-cards             a card is made and its balance found
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const PUBLIC = [
  '/',
  '/book',
  '/book/time',
  '/book/confirm',
  '/book/booked',
  '/team',
  '/team/odalys',
  '/team/nobody',
  '/gift-cards',
];
const DESK = [
  '/desk',
  '/desk/clients',
  '/desk/clients/rosa-lindqvist',
  '/desk/hours',
];
const WIDTHS = [320, 390, 768, 1024, 1280];

/** Opens `path` and waits for its heading. */
async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('main h1').first().waitFor();
}

/** Signs in as one of the demo's accounts, once the mock API's worker answers. */
async function signIn(page, app, email) {
  await page.goto(`${app}/sign-in`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  // The app draws once its mock API answers, a moment after the worker takes over.
  await page.locator('h1').first().waitFor();
  const status = await page.evaluate(async email => {
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    return signed.status;
  }, email);
  if (status >= 400) throw new Error(`signing in answered ${status}`);
}
const STAFF = 'demo@example.com';
const CLIENT = 'rosa.lindqvist@example.com';

async function measure(page, path, width, expect) {
  const [scroll, client, headings, cut] = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    return [
      root.scrollWidth,
      root.clientWidth,
      document.querySelectorAll('h1').length,
      // Words a button or a tag shows only part of.
      [...document.querySelectorAll('main .button, main .tag')]
        .filter(
          node =>
            node.scrollWidth > node.clientWidth + 2 &&
            getComputedStyle(node).display !== 'none'
        )
        .map(node => node.textContent.slice(0, 40)),
    ];
  });
  expect(`${path} is no wider than the window, ${width}`, scroll <= client, {
    scroll,
    client,
  });
  expect(`${path} has one h1, ${width}`, headings === 1, { headings });
  expect(`${path} cuts no button or tag, ${width}`, cut.length === 0, { cut });
}

/** The demo's day, as the salon's book has it. */
const today = page =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('ribbonfern-salon')).today
  );

/** Changes the book in storage without telling the page, as a tab a moment ahead would. */
const behindItsBack = (page, id, part) =>
  page.evaluate(
    ([id, part]) => {
      const book = JSON.parse(localStorage.getItem('ribbonfern-salon'));
      book.visits = book.visits.map(visit =>
        visit.client === id && visit.status === 'expected'
          ? { ...visit, ...part }
          : visit
      );
      localStorage.setItem('ribbonfern-salon', JSON.stringify(book));
    },
    [id, part]
  );

const focused = page =>
  page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    id: document.activeElement?.id,
    text: document.activeElement?.textContent?.slice(0, 60),
  }));

/** The windows of a phone and of a small one. */
const PHONES = [
  [390, 844],
  [320, 640],
];

/** Whether a finger could touch `target` with the page scrolled as it is. */
async function inView(page, target, what, expect) {
  await target.waitFor();
  const box = await target.boundingBox();
  const top = await target.evaluate(node => {
    const { x, y, width, height } = node.getBoundingClientRect();
    const hit = document.elementFromPoint(x + width / 2, y + height / 2);
    return node.contains(hit);
  });
  const { height } = page.viewportSize();
  expect(what, top && box.y >= 0 && box.y + box.height <= height, {
    box,
    top,
  });
}

const SCENARIOS = {
  async 'pages-fit-the-window'({ browser, app, expect }) {
    const page = await browser.newPage();
    const run = async paths => {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const path of paths) {
          await open(page, app, path);
          await measure(page, path, width, expect);
        }
      }
    };
    await run(PUBLIC);
    await signIn(page, app, CLIENT);
    await run(['/my-visits', '/account/security']);
    await signIn(page, app, STAFF);
    await run(DESK);
    await page.close();
  },

  async booking({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/book');
    await page.getByRole('radio', { name: /^Cut and finish/ }).check();
    await page.getByRole('link', { name: 'See open times' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Pick a time' })
      .waitFor();
    // Nothing else is booked while this runs.
    const live = page.getByRole('button', { name: /Live/ });
    if ((await live.getAttribute('aria-pressed')) === 'true')
      await live.click();
    await page.getByRole('button', { name: 'Continue' }).click();
    expect(
      'Continue with no time picked says to pick one',
      await page.getByText('Pick a time first, then continue.').isVisible()
    );
    const odalys = page.getByRole('radiogroup', { name: /^Odalys Finch/ });
    const [names, off, described] = await odalys.evaluate(group => {
      const slots = [...group.querySelectorAll('[role=radio]')];
      return [
        slots.map(slot => slot.textContent),
        slots.filter(slot => slot.disabled).map(slot => slot.textContent),
        (group.getAttribute('aria-describedby') ?? '')
          .split(' ')
          .map(id => document.getElementById(id)?.textContent)
          .join(' '),
      ];
    });
    // Amara has 11:30 to 12:30, lunch is at 1:00, Jonas has 2:00 and
    // Beatrix 4:00 to 5:00, so an hour fits at three times.
    expect(
      'the grid has the hours that are free',
      names
        .filter(name => !off.includes(name))
        .join()
        // On a Thursday, when the salon is open later, more follow.
        .startsWith('2:30 PM,3:00 PM,5:00 PM'),
      { names, off }
    );
    expect(
      'the line that describes the grid names the taken times',
      described.includes(
        'Not free for an hour: 11:30 AM through 2:00 PM, 3:30 PM through 4:30 PM.'
      ),
      { described }
    );
    const slot = odalys.getByRole('radio', { name: '2:30 PM', exact: true });
    await slot.focus();
    await slot.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('aria-checked') === 'true'
    );
    expect(
      'the arrow keys go to the next free time',
      (await focused(page)).text === '3:00 PM',
      await focused(page)
    );
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(
      () => document.activeElement?.textContent === '5:00 PM'
    );
    expect('and skip the taken ones', true);
    await odalys.getByRole('radio', { name: '3:00 PM', exact: true }).click();
    // One time is picked in all, not one for each person.
    await page
      .getByRole('radiogroup', { name: /^Maren Tillery/ })
      .getByRole('radio', { name: '5:00 PM', exact: true })
      .click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.time-grid [aria-checked=true]').length === 1
    );
    await odalys.getByRole('radio', { name: '3:00 PM', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Nearly there' })
      .waitFor();
    await page.getByRole('button', { name: 'Book it' }).click();
    expect(
      'an empty form moves to the first thing missing',
      (await focused(page)).id?.endsWith('-name')
    );
    await page.getByLabel('Name').fill('Linnea Croft');
    await page.getByLabel('Phone').fill('(555) 014-7720');
    await page.getByLabel('Email', { exact: true }).fill('linnea@mailbox');
    await page.getByRole('button', { name: 'Book it' }).click();
    expect(
      'half an email is refused beside its field',
      await page.getByText('Add the whole address').isVisible()
    );
    await page
      .getByLabel('Email', { exact: true })
      .fill('linnea@mailbox.example');
    await page.getByRole('button', { name: 'Book it' }).click();
    const done = page.getByRole('heading', {
      level: 1,
      name: 'See you today, Linnea',
    });
    await done.waitFor();
    await page.reload();
    await done.waitFor();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Add to calendar' }).click();
    const chunks = [];
    for await (const chunk of await (await download).createReadStream())
      chunks.push(chunk);
    const file = chunks.join('');
    expect(
      'the calendar file has the visit',
      /DTSTART:\d{8}T150000/.test(file) &&
        /DTEND:\d{8}T160000/.test(file) &&
        file.includes('SUMMARY:Cut and finish with Odalys Finch'),
      { file }
    );
    await page.goBack();
    await page
      .getByRole('heading', { level: 1, name: 'Pick a time' })
      .waitFor();
    expect(
      "Back doesn't say the visitor's own time has gone",
      (await page.getByText('has just gone').count()) === 0
    );
    await open(page, app, '/book/time?service=cut-and-finish&with=odalys');
    expect(
      'the time is taken now',
      await odalys
        .getByRole('radio', { name: '3:00 PM', exact: true })
        .isDisabled()
    );
    await page.close();
  },

  async 'taken-meanwhile'({ browser, app, expect }) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    // Nobody but these two tabs books.
    await context.addInitScript(() =>
      localStorage.setItem('live-switch', 'paused')
    );
    const one = await context.newPage();
    const two = await context.newPage();
    const link = '/book/time?service=cut-and-finish&with=maren';
    for (const page of [one, two]) {
      await open(page, app, link);
      await page.getByRole('radio', { name: '2:00 PM', exact: true }).click();
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByLabel('Name').fill('Wren Calloway');
      await page.getByLabel('Phone').fill('(555) 014-4877');
      await page
        .getByLabel('Email', { exact: true })
        .fill('wren@mailbox.example');
    }
    await one.getByRole('button', { name: 'Book it' }).click();
    await one.getByRole('heading', { name: 'See you today, Wren' }).waitFor();
    await two.getByText('Someone took this time').waitFor();
    expect(
      'the other tab says the time went, and keeps the form',
      (await two.getByRole('button', { name: 'Book it' }).isDisabled()) &&
        (await two.getByLabel('Name').inputValue()) === 'Wren Calloway'
    );
    // A page that shows no visits still hears of one before it saves.
    await one.goto(`${app}/`);
    await one.getByRole('link', { name: 'Gift cards' }).first().click();
    await one.getByRole('heading', { level: 1, name: /afternoon/ }).waitFor();
    await two.goto(`${app}/book/confirm?service=gloss`);
    await two.getByLabel('Name').fill('Bram Oduya');
    await two.getByLabel('Phone').fill('(555) 014-5321');
    await two
      .getByLabel('Email', { exact: true })
      .fill('someone@mailbox.example');
    await two.getByRole('button', { name: 'Book it' }).click();
    await two.getByRole('heading', { name: /See you .*, Bram/ }).waitFor();
    await one.getByLabel('For', { exact: true }).fill('Amara');
    await one.getByLabel('From', { exact: true }).fill('Linnea');
    await one.getByLabel('Their email').fill('amara@mailbox.example');
    await one.getByRole('button', { name: 'Make the $75 card' }).click();
    await one.getByRole('heading', { name: /card is ready/ }).waitFor();
    await two.reload();
    await two.locator('main h1').waitFor();
    expect(
      'a card made in one tab keeps the visit booked in the other',
      await two.getByRole('heading', { name: /See you .*, Bram/ }).isVisible()
    );
    // Someone else, with an address the salon knows.
    await two.goto(`${app}/book/confirm?service=gloss`);
    await two.getByLabel('Name').fill('Bram Oduya');
    await two.getByLabel('Phone').fill('(555) 014-5321');
    await two
      .getByLabel('Email', { exact: true })
      .fill('rosa.lindqvist@example.com');
    await two.getByRole('button', { name: 'Book it' }).click();
    await two.getByRole('heading', { name: /See you .*, Bram/ }).waitFor();
    const [record, visit] = await two.evaluate(() => {
      const book = JSON.parse(localStorage.getItem('ribbonfern-salon'));
      return [
        book.clients.find(each => each.id === 'rosa-lindqvist'),
        book.visits.find(each => each.id === book.last),
      ];
    });
    expect(
      'a typed address changes no record, and the desk is told who booked',
      record.name === 'Rosa Lindqvist' &&
        visit.note === 'Booked as Bram Oduya, (555) 014-5321.',
      { record, visit }
    );
    await two.goBack();
    await two.locator('main h1').waitFor();
    expect(
      'Back from a booking is not told its time was taken',
      (await two.getByText('Someone took this time').count()) === 0
    );
    await context.close();
  },

  async live({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/book/time?service=cut-and-finish');
    const toggle = page.getByRole('button', { name: /Live/ });
    expect(
      'the live switch is on',
      (await toggle.getAttribute('aria-pressed')) === 'true'
    );
    const before = await page.locator('.time-grid button:disabled').count();
    await page
      .getByText(/^Someone just took /)
      .first()
      .waitFor();
    expect(
      'a time someone else books goes from the page',
      (await page.locator('.time-grid button:disabled').count()) > before
    );
    await toggle.click();
    expect(
      'and the switch stops it',
      (await toggle.getAttribute('aria-pressed')) === 'false'
    );

    // A short Sunday with one person in, and a visit that takes two hours.
    const sunday = await page.evaluate(() => {
      const book = JSON.parse(localStorage.getItem('ribbonfern-salon'));
      book.hours[0] = { open: true, from: 18, to: 27 };
      book.works.bastian = [0, ...book.works.bastian];
      localStorage.setItem('ribbonfern-salon', JSON.stringify(book));
      localStorage.setItem('live-switch', 'live');
      const day = new Date(`${book.today}T12:00`);
      day.setDate(day.getDate() + 7 - day.getDay());
      return day.toLocaleDateString('en-CA');
    });
    await open(page, app, `/book/time?service=full-color&day=${sunday}`);
    if ((await toggle.getAttribute('aria-pressed')) === 'false')
      await toggle.click();
    const left = page.locator('.time-grid button:enabled');
    expect('a short day has six times', (await left.count()) === 6, {
      left: await left.count(),
    });
    await page
      .getByText(/^Someone just took /)
      .first()
      .waitFor();
    expect(
      'a booking made up by the demo leaves another to pick',
      (await left.count()) > 0
    );
    await page.close();
  },

  async links({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(
      page,
      app,
      '/book/confirm?service=gloss&who=bastian&day=2026-12'
    );
    expect(
      'a link cut short opens on the first open time',
      await page.getByRole('button', { name: 'Book it' }).last().isEnabled()
    );
    await open(
      page,
      app,
      '/book/time?service=cut-and-finish&who=maren&day=2020-01-07&at=28'
    );
    expect(
      'and an old one picks no time on another day',
      (await page.locator('.time-grid [aria-checked=true]').count()) === 0 &&
        (await page.getByText('has just gone').count()) === 0
    );
    // Picking a time puts its day in the address, and nothing is saved yet.
    await page.locator('.time-grid [role=radio]:enabled').first().click();
    await page.waitForURL(/[?&]who=/);
    const day = new URL(page.url()).searchParams.get('day');
    await open(page, app, `/book/time?service=cut-and-finish&day=${day}&at=28`);
    expect(
      "a link with no person doesn't say its time has gone",
      (await page.getByText('has just gone').count()) === 0
    );
    await open(page, app, '/book/confirm?service=short-cut');
    expect(
      'a visit too soon to change online says so',
      await page
        .getByText(/less than two hours away, so call/)
        .locator('visible=true')
        .isVisible(),
      { text: await page.locator('main').innerText() }
    );
    await page.close();
  },

  async 'details-kept'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await open(page, app, '/book/confirm?service=gloss&who=bastian');
    expect(
      'a phone says until when a visit can change',
      await page
        .getByText(/^You pay at the salon\./)
        .locator('visible=true')
        .isVisible()
    );
    await page.getByLabel('Name').fill('Wren Calloway');
    await page.getByLabel('Anything we should know?').fill('Quiet chair.');
    await page.getByLabel(/^I have a gift card/).press('Space');
    await page.getByRole('link', { name: 'Change the time' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Pick a time' })
      .waitFor();
    await page.locator('.time-grid button:enabled').last().click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Nearly there' })
      .waitFor();
    expect(
      'another time keeps what was typed',
      (await page.getByLabel('Name').inputValue()) === 'Wren Calloway' &&
        (await page.getByLabel('Anything we should know?').inputValue()) ===
          'Quiet chair.' &&
        (await page.getByLabel(/^I have a gift card/).isChecked())
    );

    // The team page's first time is for the service its link opens on.
    await open(page, app, '/team');
    await page.getByRole('link', { name: "See Maren's times" }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Maren Tillery' })
      .waitFor();
    expect(
      'a profile opens on the service the team page named',
      (await page.getByLabel('For', { exact: true }).inputValue()) ===
        'short-cut' &&
        (await page
          .getByRole('radio', { name: '12:00 PM', exact: true })
          .first()
          .isEnabled())
    );
    await page.close();
  },

  async 'my-visits'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(`${app}/my-visits`);
    await page.waitForURL(/sign-in/);
    await signIn(page, app, CLIENT);
    await page.goto(`${app}/welcome`);
    await page
      .getByRole('heading', { level: 1, name: 'Hello, Rosa' })
      .waitFor();
    expect(
      'a client lands on their own visits',
      page.url().endsWith('/my-visits')
    );
    const times = page.getByRole('radiogroup', { name: /^Maren Tillery/ });
    expect(
      'the time she has is picked, and hers to pick again',
      (await times
        .getByRole('radio', { name: '3:00 PM', exact: true })
        .getAttribute('aria-checked')) === 'true'
    );
    await times.getByRole('radio', { name: '4:30 PM', exact: true }).click();
    await page.getByRole('button', { name: 'Move to 4:30 PM' }).click();
    await page
      .getByRole('heading', { name: 'Cut and finish, 4:30 PM' })
      .waitFor();
    await page.waitForFunction(
      () => document.activeElement?.textContent === 'Move this visit'
    );
    expect('a move is saved, and the focus stays with the visit', true);
    await page.getByRole('button', { name: 'Move this visit' }).click();
    await times.getByRole('radio', { name: '2:00 PM', exact: true }).click();
    // The salon moves it to noon, too soon to change, a moment before.
    await behindItsBack(page, 'rosa-lindqvist', { at: 24 });
    await page.getByRole('button', { name: 'Move to 2:00 PM' }).click();
    await page
      .locator('.toast')
      .getByText(/^Your visit wasn't moved/)
      .waitFor();
    await page
      .getByRole('heading', { name: 'Cut and finish, 12:00 PM' })
      .waitFor();
    await page.waitForFunction(
      () => document.activeElement?.id === 'coming-up'
    );
    expect('a visit it got too late to move stays', true);
    await behindItsBack(page, 'rosa-lindqvist', { at: 33 });
    await page.reload();
    await page
      .getByRole('heading', { name: 'Cut and finish, 4:30 PM' })
      .waitFor();
    await page.getByRole('button', { name: 'Cancel this visit' }).click();
    const dialog = page.getByRole('alertdialog', { name: /Cancel this visit/ });
    // The salon moves it to noon, too soon to cancel, while the dialog is open.
    await behindItsBack(page, 'rosa-lindqvist', { at: 24 });
    await dialog.getByRole('button', { name: 'Cancel the visit' }).click();
    await page
      .locator('.toast')
      .getByText(/^It's too late to cancel this visit here/)
      .waitFor();
    await page
      .getByRole('heading', { name: 'Cut and finish, 12:00 PM' })
      .waitFor();
    expect('a visit it got too late to cancel stays', true);
    await behindItsBack(page, 'rosa-lindqvist', { at: 33 });
    await page.reload();
    await page
      .getByRole('heading', { name: 'Cut and finish, 4:30 PM' })
      .waitFor();
    await page.getByRole('button', { name: 'Cancel this visit' }).click();
    await dialog.getByRole('button', { name: 'Cancel the visit' }).click();
    await page.getByRole('heading', { name: 'Nothing booked' }).waitFor();
    await page.waitForFunction(
      () => document.activeElement?.id === 'coming-up'
    );
    expect('canceling it empties the list and keeps the focus', true);
    await page
      .getByRole('link', { name: 'Password, passkeys and security' })
      .click();
    await page.waitForURL(/\/account\/security$/);
    expect(
      'a client can open their own account',
      await page
        .getByRole('heading', { level: 1, name: 'Security' })
        .waitFor({ timeout: 10000 })
        .then(
          () => true,
          () => false
        ),
      { h1: await page.locator('h1').allInnerTexts() }
    );
    await page.close();
  },

  async 'who-gets-in'({ browser, app, expect }) {
    const page = await browser.newPage();
    await page.goto(`${app}/desk`);
    await page.waitForURL(/sign-in/);
    await signIn(page, app, CLIENT);
    await page.goto(`${app}/desk`);
    await page.locator('h1').first().waitFor();
    expect(
      "a client doesn't get the desk",
      (await page.locator('.desk-day').count()) === 0 &&
        (await page.getByText('Lorna Petheridge').count()) === 0
    );
    await signIn(page, app, STAFF);
    await page.goto(`${app}/welcome`);
    await page.locator('.desk-day').waitFor();
    expect('the staff do', page.url().endsWith('/desk'));
    await page.close();
  },

  async 'desk-lines-up'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await signIn(page, app, STAFF);
    await open(page, app, '/desk');
    const off = () =>
      page.locator('.desk-column').evaluateAll(columns =>
        columns.flatMap(column => {
          const slots = [
            ...column.querySelectorAll('.time-grid [role=radio]'),
          ].map(slot => slot.getBoundingClientRect());
          return [...column.querySelectorAll('.desk-visits > li')].flatMap(
            item => {
              const box = item.firstElementChild.getBoundingClientRect();
              const [from, to] = item.style.gridRow
                .split('/')
                .map(line => parseInt(line, 10) - 1);
              const wrong =
                Math.abs(box.top - slots[from].top) > 1 ||
                Math.abs(box.bottom - slots[to - 1].bottom) > 1 ||
                Math.abs(box.left - slots[from].left) > 1 ||
                Math.abs(box.right - slots[from].right) > 1;
              return wrong ? [item.textContent] : [];
            }
          );
        })
      );
    expect('every visit covers its times', (await off()).length === 0, {
      off: await off(),
    });
    // A name longer than its column, which mustn't push a row.
    await page
      .locator('.desk-visit span')
      .first()
      .evaluate(node => {
        node.textContent = 'Theodora Wilhelmina Brackley-Featherstonehaugh';
      });
    expect('a long name moves nothing', (await off()).length === 0);
    await page.addStyleTag({ content: 'html { font-size: 24px; }' });
    expect('nor does larger text', (await off()).length === 0, {
      off: await off(),
    });
    const tops = await page
      .locator('.desk-column')
      .evaluateAll(columns =>
        columns.map(column => Math.round(column.getBoundingClientRect().top))
      );
    expect('the columns start level', new Set(tops).size === 1, { tops });
    await page.close();
  },

  async 'desk-day'({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await signIn(page, app, STAFF);
    await open(page, app, '/desk');
    const details = page.locator('#desk-details');
    const held = () =>
      page.waitForFunction(() => document.activeElement?.id === 'desk-details');
    await page.getByRole('button', { name: /^Theo Brackley, Blowout/ }).click();
    await held();
    expect(
      'a visit opens beside the day',
      (await details.innerText()) === 'Theo Brackley'
    );
    await page.getByRole('button', { name: 'Check in' }).click();
    await held();
    // Someone checks the next one in from another window, a moment before.
    await page.getByRole('button', { name: /^Ottilie Marsh, Full/ }).click();
    await behindItsBack(page, 'ottilie-marsh', { status: 'done' });
    await page.getByRole('button', { name: 'Check in' }).click();
    await page
      .locator('.toast', {
        hasText: "Ottilie Marsh's visit was just changed in another window.",
      })
      .waitFor();
    await page
      .getByRole('button', { name: /^Ottilie Marsh, Full color, .*Done$/ })
      .waitFor();
    expect('a step already taken elsewhere is not undone', true);
    await page.getByRole('button', { name: 'Start: Theo Brackley' }).click();
    await held();
    await page.getByRole('button', { name: 'Done: Theo Brackley' }).click();
    await held();
    await page
      .getByRole('button', { name: /^Theo Brackley, Blowout, .*Done$/ })
      .waitFor();
    expect('a visit goes from booked to done, and the focus stays', true);
    await page.getByRole('link', { name: /^Their page/ }).click();
    await page
      .getByRole('heading', { level: 1, name: 'Theo Brackley' })
      .waitFor();
    expect(
      'and is among the past visits of the client',
      await page
        .locator('.box', {
          has: page.getByRole('heading', { name: 'Past visits' }),
        })
        .getByText(
          new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
          }).format(new Date(`${await today(page)}T12:00`)),
          { exact: false }
        )
        .first()
        .isVisible()
    );
    await page.goBack();
    await page.locator('.desk-day').waitFor();

    await page
      .getByRole('button', { name: /^Rosa Lindqvist, Cut and finish/ })
      .click();
    await page.getByRole('button', { name: 'Move', exact: true }).click();
    const columns = page.locator('.desk-day > section');
    await page.waitForFunction(
      () => document.querySelectorAll('.desk-day > section').length === 3
    );
    expect('only the people who cut hair are shown for the move', true);
    await page.waitForFunction(
      () => document.activeElement?.id === 'desk-move'
    );
    expect('and the focus goes to what to do next', true);
    const maren = columns.first().getByRole('radiogroup');
    expect(
      'the times the visit has are open to it',
      await maren
        .getByRole('radio', { name: '3:30 PM', exact: true })
        .isEnabled()
    );
    await maren.getByRole('radio', { name: '4:30 PM', exact: true }).click();
    await page
      .getByRole('button', { name: 'Move to 4:30 PM with Maren' })
      .click();
    await page
      .getByRole('button', {
        name: 'Rosa Lindqvist, Cut and finish, 4:30 to 5:30 PM, Booked',
      })
      .waitFor();
    await held();
    expect('the visit moves', true);

    // Nothing else can be picked up while a visit is being moved.
    await page.getByRole('button', { name: 'Move', exact: true }).click();
    expect(
      'the side lists wait for the move',
      await page
        .getByRole('button', { name: /^Open: / })
        .first()
        .isDisabled()
    );
    await page.getByRole('button', { name: 'Stop' }).click();
    await held();

    // The move holds while the desk goes to another day.
    await page.getByRole('button', { name: 'Move', exact: true }).click();
    await page.getByRole('button', { name: /^On to / }).click();
    await page.getByText(/^Moving Rosa Lindqvist/).waitFor();
    await page.getByText(/now today, 4:30 PM with Maren/).waitFor();
    await columns
      .first()
      .getByRole('radio', { disabled: false })
      .first()
      .click();
    await page.getByRole('button', { name: /^Move to .* with Maren$/ }).click();
    await page
      .getByRole('button', {
        name: /^Rosa Lindqvist, Cut and finish, .*Booked$/,
      })
      .waitFor();
    await held();
    expect('a visit moves to another day', true);
    await page.getByRole('button', { name: /^Back to / }).click();
    await page
      .getByRole('button', { name: /^Theo Brackley, Blowout/ })
      .waitFor();
    expect(
      'and is gone from the day it was on',
      (await page
        .getByRole('button', { name: /^Rosa Lindqvist, Cut/ })
        .count()) === 0
    );

    await page
      .getByRole('radiogroup', { name: 'Open times, Bastian Roe' })
      .getByRole('radio', { name: '3:30 PM', exact: true })
      .click();
    await page.getByRole('button', { name: 'Add at 3:30 PM' }).click();
    const add = page.getByRole('dialog', { name: 'Add an appointment' });
    const offered = await add
      .getByLabel('Service')
      .locator('option')
      .allInnerTexts();
    expect(
      'only what fits before the next visit is offered',
      offered.some(text => text.startsWith('Cut and finish')) &&
        !offered.some(text => text.startsWith('Full color')),
      { offered }
    );
    await add.getByRole('button', { name: 'Book 3:30 PM' }).click();
    expect(
      'it asks for a client',
      await add.getByText('Pick a client, or add a new one.').isVisible()
    );
    await add.getByLabel('Client').selectOption('linnea-croft');
    await add.getByRole('button', { name: 'Book 3:30 PM' }).click();
    await page
      .getByRole('button', {
        name: 'Linnea Croft, Cut and finish, 3:30 to 4:30 PM, Booked',
      })
      .waitFor();
    await held();
    expect('the visit is added', true);

    await page
      .locator('.box', { has: details })
      .getByRole('button', { name: 'Cancel' })
      .click();
    await page
      .getByRole('alertdialog', { name: /Cancel this visit/ })
      .getByRole('button', { name: 'Cancel the visit' })
      .click();
    await page
      .locator('.toast', { hasText: "Linnea Croft's visit is canceled." })
      .waitFor();
    expect(
      'its time is open again',
      await page
        .getByRole('radiogroup', { name: 'Open times, Bastian Roe' })
        .getByRole('radio', { name: '3:30 PM', exact: true })
        .isEnabled()
    );
    await page.waitForTimeout(100);
    const after = await focused(page);
    expect('and the focus is kept', after.tag !== 'BODY', after);

    await page
      .getByRole('radiogroup', { name: 'Open times, Bastian Roe' })
      .getByRole('radio', { name: '3:30 PM', exact: true })
      .click();
    await page.getByRole('button', { name: 'Block a break' }).click();
    const rest = page.getByRole('dialog', { name: 'Block a break' });
    await rest.getByRole('button', { name: 'Block 3:30 PM' }).click();
    await page
      .getByRole('button', { name: 'Break, 3:30 to 4:00 PM, Break' })
      .waitFor();
    expect('a break is blocked', true);

    // Another tab takes the time while the dialog is open, a moment ago.
    await page
      .getByRole('radiogroup', { name: 'Open times, Bastian Roe' })
      .getByRole('radio', { name: '5:00 PM', exact: true })
      .click();
    await page.getByRole('button', { name: 'Add at 5:00 PM' }).click();
    await add.getByLabel('Client').selectOption('linnea-croft');
    await behindItsBack(page, 'kit-amberley', { at: 34 });
    await add.getByRole('button', { name: 'Book 5:00 PM' }).click();
    await add.getByText(/^Someone booked this time while/).waitFor();
    expect('a booking refused says why at once', true);
    await add
      .getByRole('button', { name: 'Close', exact: true })
      .last()
      .click();
    await add.waitFor({ state: 'detached' });

    await page.setViewportSize({ width: 390, height: 900 });
    await page.waitForFunction(
      () => document.querySelectorAll('.desk-day > section').length === 1
    );
    await page.getByRole('radio', { name: 'Junia' }).click();
    expect(
      'a phone shows one person at a time',
      await page.getByRole('heading', { name: 'Junia Ashgrove' }).isVisible()
    );
    await page.close();
  },

  async 'desk-on-a-phone'({ browser, app, expect }) {
    for (const [width, height] of PHONES) {
      const at = `, ${width}`;
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      const shown = (what, target) =>
        inView(page, target, `${what}${at}`, expect);
      const slot = (person, time) =>
        page
          .getByRole('radiogroup', { name: `Open times, ${person}` })
          .getByRole('radio', { name: time, exact: true });
      const bar = page.locator('.desk-bar');
      const toast = page.locator('.toast');
      await signIn(page, app, STAFF);
      await open(page, app, '/desk');

      // A visit moved to another person, from start to end.
      await page.getByRole('radio', { name: 'Maren' }).tap();
      await page.getByRole('button', { name: /^Rosa Lindqvist, Cut/ }).tap();
      await page.getByRole('button', { name: 'Move', exact: true }).tap();
      await page.waitForFunction(
        () => document.activeElement?.id === 'desk-move'
      );
      const move = bar.getByRole('button', { name: 'Move', exact: true });
      await shown('the bar is there as the move starts', bar);
      expect(
        `and waits for another time${at}`,
        (await move.isDisabled()) &&
          (await bar.getByText('Pick a time').isVisible())
      );
      await page.getByRole('radio', { name: 'Odalys' }).tap();
      await slot('Odalys Finch', '5:00 PM').tap();
      await bar.getByText('5:00 PM with Odalys').waitFor();
      await shown('a time picked has its Move button in view', move);
      await move.tap();
      await shown(
        'and the page says it moved',
        toast.getByText('Rosa Lindqvist moved to 5:00 PM with Odalys.')
      );
      await page
        .getByRole('button', {
          name: 'Rosa Lindqvist, Cut and finish, 5:00 to 6:00 PM, Booked',
        })
        .waitFor();
      expect(`the bar goes with the move${at}`, (await bar.count()) === 0);

      // A visit added.
      await page.getByRole('radio', { name: 'Bastian' }).tap();
      await slot('Bastian Roe', '5:00 PM').tap();
      const add = bar.getByRole('button', { name: 'Add' });
      await shown('a time picked has its Add button in view', add);
      await add.tap();
      const dialog = page.getByRole('dialog', { name: 'Add an appointment' });
      await dialog.getByLabel('Client').selectOption('linnea-croft');
      await dialog.getByLabel('Service').selectOption('short-cut');
      await dialog.getByRole('button', { name: 'Book 5:00 PM' }).tap();
      await page
        .getByRole('button', {
          name: 'Linnea Croft, Short cut, 5:00 to 5:30 PM, Booked',
        })
        .waitFor();
      await shown(
        'the page says the visit is booked',
        toast.getByText('Booked 5:00 PM with Bastian.')
      );
      await shown('and opens it', page.locator('#desk-details'));

      // A break blocked, with the day left where it was.
      await slot('Bastian Roe', '3:30 PM').tap();
      await shown(
        'a time picked has the button for a break in view',
        bar.getByRole('button', { name: 'Block a break' })
      );
      await bar.getByRole('button', { name: 'Block a break' }).tap();
      await page
        .getByRole('dialog', { name: 'Block a break' })
        .getByRole('button', { name: 'Block 3:30 PM' })
        .tap();
      const rest = page.getByRole('button', {
        name: 'Break, 3:30 to 4:00 PM, Break',
      });
      await shown(
        'the page says the time is blocked',
        toast.getByText('Bastian has 3:30 to 4:00 PM blocked.')
      );
      await shown('the break is in view', rest);
      expect(
        `and has the focus${at}`,
        await rest.evaluate(node => node === document.activeElement)
      );
      await context.close();
    }
  },

  async 'hours-on-a-phone'({ browser, app, expect }) {
    for (const [width, height] of PHONES) {
      const at = `, ${width}`;
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await signIn(page, app, STAFF);
      await open(page, app, '/desk/hours');
      const save = page.getByRole('button', { name: 'Save the hours' });
      // The button at the foot of the window, where scrolling down stops.
      await save.evaluate(node => node.scrollIntoView({ block: 'end' }));
      await save.tap();
      const words = 'Saved. The site shows the new hours now.';
      // The region says it for a second, so this waits from the press on.
      const heard = page
        .locator('[role=status]', { hasText: words })
        .waitFor({ state: 'attached', timeout: 5000 })
        .then(
          () => true,
          () => false
        );
      await inView(
        page,
        page.getByRole('group').getByText(words),
        `the page says the hours are saved${at}`,
        expect
      );
      expect(`and a screen reader hears it${at}`, await heard);
      await context.close();
    }
  },

  async hours({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await signIn(page, app, STAFF);
    await open(page, app, '/desk/hours');
    await page.getByRole('checkbox', { name: 'Saturday' }).press('Space');
    await page.getByRole('button', { name: 'Save the hours' }).click();
    await page.locator('.toast', { hasText: 'Saved.' }).waitFor();
    await open(page, app, '/book/time');
    expect(
      'a day the desk closes is closed to book',
      await page.getByRole('radio', { name: /^Saturday.*Closed/ }).isDisabled()
    );
    await open(page, app, '/desk');
    // One day at a time, each drawn before the next press.
    const heading = page.locator('#desk-day');
    while (!(await heading.innerText()).startsWith('Saturday')) {
      const was = await heading.innerText();
      await page.getByRole('button', { name: /^On to / }).click();
      await page.waitForFunction(
        was => document.getElementById('desk-day').textContent !== was,
        was
      );
    }
    await page.getByRole('heading', { name: /^Closed / }).waitFor();
    await page.getByRole('heading', { name: /^Outside the hours/ }).waitFor();
    await page
      .getByRole('button', { name: /^Open: / })
      .first()
      .click();
    await page.waitForFunction(
      () => document.activeElement?.id === 'desk-details'
    );
    expect(
      'a visit on it can still be moved or canceled',
      (await page
        .getByRole('button', { name: 'Move', exact: true })
        .isVisible()) &&
        (await page
          .getByRole('button', { name: 'Cancel', exact: true })
          .isVisible())
    );
    await open(page, app, '/team');
    expect(
      'nobody is said to work it',
      (await page.getByText(/Tue to Sat/).count()) === 0
    );
    await open(page, app, '/desk/hours');
    const saturday = page.getByRole('checkbox', { name: 'Saturday' });
    expect('the hours are as saved', !(await saturday.isChecked()));
    await page.getByRole('button', { name: 'Navigation' }).click();
    await page.getByRole('button', { name: 'Reset the book' }).click();
    await page.waitForFunction(
      () => document.querySelectorAll('main input[type=checkbox]').length > 0
    );
    expect('a reset starts the form over', await saturday.isChecked());
    await page.close();
  },

  async 'gift-cards'({ browser, app, expect }) {
    const page = await browser.newPage();
    await open(page, app, '/gift-cards');
    await page.getByRole('radio', { name: 'Other' }).click();
    await page.getByLabel('How much?').fill('12');
    await page.getByRole('button', { name: 'Make the card' }).click();
    expect(
      'too little is refused',
      await page.getByText('Enter whole dollars, from 25 to 500.').isVisible()
    );
    await page.getByLabel('How much?').fill('60');
    await page.getByLabel('For', { exact: true }).fill('Amara');
    await page.getByLabel('From', { exact: true }).fill('Linnea');
    await page.getByLabel('Their email').fill('amara@mailbox.example');
    await page.getByLabel('Message').fill('Take the afternoon off');
    expect(
      'the message shows on the card',
      await page.getByText('"Take the afternoon off"').isVisible()
    );
    await page.getByRole('button', { name: 'Make the $60 card' }).click();
    await page
      .getByRole('heading', { name: "Amara's card is ready" })
      .waitFor();
    await page.waitForFunction(
      () => document.activeElement?.id === 'card-ready'
    );
    const code = await page.getByText(/^RF-\d{4}-\d{4}$/).innerText();
    await page.getByLabel('Card number').fill(code.toLowerCase());
    await page.getByRole('button', { name: 'Check balance' }).click();
    await page.getByText('$60.00 is left on it.').waitFor();
    expect('a card is made, and its balance found', true);
    await page.getByRole('button', { name: 'Make another' }).click();
    await page.waitForFunction(() =>
      document.activeElement?.id.endsWith('-to')
    );
    expect('another card starts with the focus in its form', true);
    await page.close();
  },
};
export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`salon: ${name}`);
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
        await SCENARIOS[name]({ playwright, browser, app, expect });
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
