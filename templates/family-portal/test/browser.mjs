/**
 * The family portal in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test family-portal`), signed
 * in as the demo's first account: each page fits the window and cuts no
 * table, the child picked holds from page to page, a reset says so, an absence
 * of several days is reported, a message is read and answered, homework is handed in, and the
 * slip is signed.
 *
 * Back, Forward, a reload and the page's own filters are tried in Firefox and
 * WebKit too.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, MutationObserver, window */

const PAGES = [
  '/app',
  '/app/timetable',
  '/app/homework',
  '/app/homework?view=list',
  '/app/homework/diorama',
  '/app/progress',
  '/app/messages',
  '/app/messages/concert',
  '/app/calendar',
  '/app/forms',
  '/app/forms/science-center',
];

/** The moment the seed is written for. */
const SEED_NOW = new Date('2026-12-16T10:40:00');

/** What a field's description says at the moment it takes focus. */
const readAtFocus = field =>
  field.evaluate(node => {
    node.blur();
    node.addEventListener(
      'focus',
      () => {
        const ids = node.getAttribute('aria-describedby') ?? '';
        node.dataset.read = ids
          .split(' ')
          .map(id => document.getElementById(id)?.textContent)
          .join(' ');
      },
      { once: true }
    );
  });

/** What a download holds, as text. */
async function textOf(file) {
  let text = '';
  for await (const part of await file.createReadStream()) text += part;
  return text;
}

/** A signed-in page, with the mock API's worker in charge. */
async function signedIn(browser, app, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(`${app}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller);
  // The mock API answers a little after its worker has the page.
  const answers = () =>
    page.evaluate(async () => {
      const { headers } = await fetch('/api/demo/accounts');
      return headers.get('content-type')?.includes('json');
    });
  for (let i = 0; i < 100 && !(await answers()); i++)
    await page.waitForTimeout(50);
  const problem = await page.evaluate(async () => {
    const listed = await fetch('/api/demo/accounts');
    const [first] = listed.ok ? (await listed.json()).accounts : [];
    if (!first) return 'the demo lists no account';
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: first.email }),
    });
    return signed.ok ? null : `signing in answered ${signed.status}`;
  });
  if (problem) throw new Error(problem);
  return page;
}

async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('main h1').first().waitFor();
}

/** Whether `locator` shows up within a few seconds. */
const shows = locator =>
  locator
    .first()
    .waitFor({ timeout: 5000 })
    .then(
      () => true,
      () => false
    );

/**
 * Watches for the page to say `words`. The answer is whether `shows`, a test
 * run in the page with `given`, held at that moment.
 */
async function whenSaid(page, words, shows, given) {
  const watch = (words, shows, given) => {
    window.wasShown = undefined;
    new MutationObserver((_, watching) => {
      if (!document.body.textContent.includes(words)) return;
      watching.disconnect();
      window.wasShown = Boolean(shows(given));
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  };
  const args = `${JSON.stringify(words)}, ${shows}, ${JSON.stringify(given)}`;
  await page.evaluate(`(${watch})(${args})`);
  return async () => {
    await page.waitForFunction(() => window.wasShown !== undefined);
    return page.evaluate(() => window.wasShown);
  };
}

const SCENARIOS = {
  // What a page says it did is on the page by the time it says so.
  async 'words-wait-for-the-page'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/homework/diorama');
    const steps = page.getByRole('list', { name: 'To check off at home' });
    const ticked = () => steps.locator('input:checked').count();
    const before = await ticked();
    await steps.locator('input:not(:checked)').first().press('Space');
    for (let i = 0; i < 40 && (await ticked()) === before; i++)
      await page.waitForTimeout(50);
    let isShown = await whenSaid(
      page,
      'The data is back as it started.',
      count =>
        document.querySelectorAll('main ul input:checked').length === count,
      before
    );
    await page.getByRole('button', { name: 'Reset the data' }).click();
    expect('the steps are back once the page says so', await isShown());

    // An empty calendar opens on the clock's month.
    await page.clock.setFixedTime(SEED_NOW);
    await open(page, app, '/app');
    // A server that takes its time.
    await page.evaluate(() => {
      const { fetch } = window;
      window.fetch = async (...args) => {
        const answer = await fetch(...args);
        const { method } =
          args[0] instanceof Request ? args[0] : (args[1] ?? {});
        if (!method || method === 'GET')
          await new Promise(done => setTimeout(done, 500));
        return answer;
      };
    });
    isShown = await whenSaid(page, 'Absence sent.', () =>
      document
        .querySelector('main [role=region][aria-label=Mila]')
        .textContent.includes('The office knows.')
    );
    await page.getByRole('button', { name: 'Report an absence' }).click();
    const form = page.getByRole('dialog');
    await form.getByRole('checkbox', { name: /Mila/ }).press('Space');
    await form.getByLabel('Days', { exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Choose dates' })
      .getByRole('gridcell', { name: '17', exact: true })
      .first()
      .click();
    await page.keyboard.press('Escape');
    await form.getByRole('button', { name: 'Send to the office' }).click();
    expect('the day away is there once the page says so', await isShown());
    await page.context().close();
  },

  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of [320, 390, 768, 1280]) {
      const page = await signedIn(browser, app, width);
      for (const path of PAGES) {
        await open(page, app, path);
        const { over, cut } = await page.evaluate(() => {
          const root = document.documentElement;
          return {
            over: root.scrollWidth - root.clientWidth,
            // A table wider than the box it scrolls in has columns off its edge.
            cut: [...document.querySelectorAll('main table')]
              // A chart's own table is there for screen readers, out of sight.
              .filter(t => !t.closest('.is-sr-only'))
              .map(t => t.scrollWidth - t.parentElement.clientWidth)
              .filter(by => by > 1),
          };
        });
        expect(
          `${path} is no wider than the window, ${width}`,
          over <= 0,
          `${over}`
        );
        if (width <= 390)
          expect(`${path} cuts no table, ${width}`, !cut.length, `${cut}`);
      }
      await page.context().close();
    }
  },

  async children({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/timetable');
    await page.getByRole('radio', { name: 'Mila' }).click();
    expect(
      'the switch shows the other child’s week',
      await shows(page.getByRole('table', { name: /^Mila/ }))
    );
    expect(
      'and says so in the address',
      /child=mila/.test(page.url()),
      page.url()
    );
    const goTo = async name => {
      await page
        .getByRole('link', { name: new RegExp(`^${name}`) })
        .first()
        .click();
      await page.getByRole('heading', { level: 1, name }).waitFor();
    };
    const picked = name =>
      shows(
        page
          .getByRole('radiogroup', { name: 'Show', exact: true })
          .getByRole('radio', { name, checked: true })
      );
    await goTo('Progress');
    expect('the child picked holds on the next page', await picked('Mila'));
    await goTo('Homework');
    expect('and on the one after', await picked('Mila'));
    await page.reload();
    expect('and through a reload', await picked('Mila'));
    await page.getByRole('radio', { name: 'Ollie' }).click();
    await goTo('Timetable');
    expect('and so does picking the first again', await picked('Ollie'));
    await open(page, app, '/app/timetable?child=mila');
    expect('an address that names a child wins', await picked('Mila'));
    await open(page, app, '/app/homework/diorama');
    await page
      .getByRole('main')
      .getByRole('link', { name: 'Homework', exact: true })
      .click();
    expect(
      'homework leads back to the list of its own child',
      await picked('Ollie')
    );
    await open(page, app, '/app/homework');
    expect(
      'a family can’t move homework',
      (await page.getByRole('button', { name: /^Actions for/ }).count()) === 0
    );
    await page.context().close();
  },

  async reset({ browser, app, expect }) {
    for (const width of [390, 1280]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app');
      if (width < 1024)
        await page.getByRole('button', { name: /navigation|menu/i }).click();
      await page.getByRole('button', { name: 'Reset the data' }).click();
      const said = page
        .getByRole('alert')
        .filter({ hasText: 'The data is back as it started.' });
      expect(`a reset says it’s done, ${width}`, await shows(said));
      await page.context().close();
    }
  },

  async absence({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    // An empty calendar opens on the clock's month.
    await page.clock.setFixedTime(SEED_NOW);
    await open(page, app, '/app');
    await page.getByRole('button', { name: 'Report an absence' }).click();
    const form = page.getByRole('dialog');
    await form.getByRole('button', { name: 'Send to the office' }).click();
    expect('an absence asks who', await shows(form.getByRole('alert')));
    expect(
      'and says so beside the names',
      await shows(form.getByText('Pick who’s away.'))
    );
    await form.getByRole('checkbox', { name: /Mila/ }).press('Space');
    expect(
      'and beside the days, with why some can’t be picked',
      (await shows(form.getByText('Pick a day.'))) &&
        (await shows(form.getByText('Weekends and days off can’t be picked.')))
    );
    const days = form.getByLabel('Days', { exact: true });
    await days.click();
    const calendar = page.getByRole('dialog', { name: 'Choose dates' });
    const day = (number, month) =>
      calendar
        .getByRole('gridcell', { name: number, exact: true })
        .nth(month === 'next' ? -1 : 0);
    const off = async number =>
      (await day(number).getAttribute('aria-disabled')) === 'true' ||
      (await day(number).isDisabled());
    expect(
      'a weekend and the winter break can’t be picked',
      (await off('19')) && (await off('21')) && !(await off('18'))
    );
    await day('17').click();
    await day('18').click();
    expect(
      'several days are picked in one go',
      (await days.inputValue()) === 'Dec 17, Dec 18',
      await days.inputValue()
    );
    await page.keyboard.press('Escape');
    const send = async () => {
      await form.getByRole('button', { name: 'Send to the office' }).click();
      await form.waitFor({ state: 'hidden' });
    };
    await send();
    expect(
      'a sent absence is said to a screen reader',
      await page
        .getByRole('status')
        .filter({ hasText: 'Absence sent.' })
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(
          () => true,
          () => false
        )
    );
    const away = page
      .getByRole('region', { name: 'Mila' })
      .getByText('The office knows');
    const saysAway = async text => {
      const line = async () =>
        (await away.allInnerTexts()).map(one =>
          one.replace(/\s+/g, ' ').trim()
        );
      for (let i = 0; i < 40 && (await line()).join('|') !== text; i++)
        await page.waitForTimeout(50);
      return [(await line()).join('|') === text, await line()];
    };
    expect(
      'the days she is away show on her card in one line',
      ...(await saysAway(
        'Away Dec 17 and Dec 18, the whole day. The office knows.'
      ))
    );
    await page.getByRole('button', { name: 'Report an absence' }).click();
    await form.getByRole('checkbox', { name: /Mila/ }).press('Space');
    expect(
      'the form says a day reported again is replaced',
      await shows(form.getByText('this report replaces it'))
    );
    await days.click();
    await day('18').click();
    await page.keyboard.press('Escape');
    await form.getByLabel('For').selectOption('The morning');
    await send();
    expect(
      'and it is, with the other day kept',
      ...(await saysAway(
        'Away Dec 17, the whole day. The office knows.|Away Dec 18, the morning. The office knows.'
      ))
    );
    await page.context().close();

    const phone = await signedIn(browser, app, 320);
    await phone.clock.setFixedTime(SEED_NOW);
    await open(phone, app, '/app');
    await phone.getByRole('button', { name: 'Report an absence' }).click();
    const small = phone.getByRole('dialog', { name: 'Report an absence' });
    await small.getByRole('checkbox', { name: /Mila/ }).press('Space');
    const field = small.getByLabel('Days', { exact: true });
    await field.click();
    const sheet = phone.getByRole('dialog', { name: 'Choose dates' });
    const next = sheet.getByRole('button', { name: /next month/i });
    await next.click();
    for (const number of '4 5 6 7 8 11 12 13 14 15'.split(' '))
      await sheet
        .getByRole('gridcell', { name: number, exact: true })
        .first()
        .click();
    await phone.keyboard.press('Escape');
    expect(
      'ten days stay inside the field at 320px, and are counted',
      (await shows(small.getByText('10 days picked.'))) &&
        (await field.evaluate(input => {
          const at = input.getBoundingClientRect();
          return (
            at.right <= window.innerWidth &&
            document.documentElement.scrollWidth <=
              document.documentElement.clientWidth
          );
        }))
    );
    await small.getByRole('button', { name: 'Send to the office' }).click();
    expect(
      'and fold into one stretch on the card',
      await shows(
        phone
          .getByRole('region', { name: 'Mila' })
          .getByText(/Away Jan.4 to Jan.15, the whole day/)
      )
    );
    await phone.context().close();
  },

  async 'message-from-today'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app');
    const form = page.getByRole('dialog');
    await page.getByRole('button', { name: 'Message a teacher' }).click();
    // A stop by the browser's own check never reaches the form.
    await form.getByRole('button', { name: 'Send', exact: true }).click();
    expect(
      'an empty message says what it needs beside each field',
      (await shows(form.getByText('Say in a few words what it’s about.'))) &&
        (await shows(form.getByText('Write a few words first.')))
    );
    expect(
      'and marks each for a screen reader',
      (await form.locator('[aria-invalid="true"]').count()) === 2
    );
    expect(
      'and takes focus to the count of them',
      (await shows(form.getByRole('alert'))) &&
        (await form
          .getByRole('alert')
          .evaluate(node => node === document.activeElement))
    );
    await form.getByLabel('Subject').fill('Concert shoes');
    await form.getByLabel('Message').fill('Are sneakers all right?');
    await form.getByRole('button', { name: 'Send', exact: true }).click();
    expect(
      'a message sent from Today opens as a conversation',
      await shows(page.getByRole('region', { name: 'Concert shoes' }))
    );
    expect(
      'and that it went is said to a screen reader',
      await page
        .getByRole('status')
        .filter({ hasText: 'Message sent.' })
        .waitFor({ state: 'attached', timeout: 3000 })
        .then(
          () => true,
          () => false
        )
    );
    await page.reload();
    await page.getByRole('region', { name: 'Concert shoes' }).waitFor();
    await page.waitForTimeout(1000);
    expect(
      'and a reload does not say it again',
      (await page
        .getByRole('status')
        .filter({ hasText: 'Message sent.' })
        .count()) === 0
    );
    await page.context().close();
  },

  async calendar({ browser, app, expect }) {
    const phone = await signedIn(browser, app, 320);
    await open(phone, app, '/app/calendar');
    const out = await phone
      .getByRole('list', { name: 'December 2026' })
      .getByRole('listitem')
      .evaluateAll(all =>
        all
          .filter(one => {
            const card = one.firstElementChild.getBoundingClientRect();
            return [...one.querySelectorAll('.tag')].some(
              tag => tag.getBoundingClientRect().right > card.right
            );
          })
          .map(one => one.textContent)
      );
    expect('each event’s tag stays in its card, 320', !out.length, out);
    await phone.context().close();
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/calendar');
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save the calendar' }).click(),
    ]);
    const text = await textOf(file);
    const bare = text
      .split('\r\n')
      .filter(line => /^SUMMARY:/.test(line) && /(?<!\\)[,;]/.test(line));
    expect(
      'the calendar file escapes the commas in its titles',
      /^SUMMARY:.*\\,/m.test(text) && !bare.length,
      bare
    );
    await page.context().close();
  },

  async messages({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/messages/shoebox');
    const reply = 'We have one that boots came in.';
    const box = page.getByLabel('Reply to Ms. Achterberg');
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    expect(
      'an empty reply puts focus in its box',
      await box.evaluate(node => node === document.activeElement)
    );
    await box.fill(reply);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    const list = page.getByRole('list', { name: 'Messages' });
    expect(
      'a reply joins the conversation',
      await shows(list.getByText(reply))
    );
    expect('and its box is empty again', (await box.inputValue()) === '');
    await page.reload();
    expect(
      'and it’s still there after a reload',
      await shows(list.getByText(reply))
    );
    await page.context().close();
  },

  async homework({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/homework/diorama');
    const button = page.getByRole('button', { name: 'Hand in the notes' });
    await readAtFocus(page.locator('input[type=file]'));
    await button.click();
    expect(
      'handing in nothing asks for a file',
      await shows(page.getByText('Add a file before you hand it in.'))
    );
    expect(
      'and puts focus on the picker',
      await page
        .locator('input[type=file]')
        .evaluate(node => node === document.activeElement)
    );
    const read = await page
      .locator('input[type=file]')
      .getAttribute('data-read');
    expect('which says so as it takes it', /Add a file/.test(read), read);
    await page.locator('input[type=file]').setInputFiles({
      name: 'arctic-fox-notes.pdf',
      mimeType: 'application/pdf',
      buffer: globalThis.Buffer.from('%PDF-1.4'),
    });
    await button.click();
    expect(
      'the notes are handed in',
      await shows(page.getByText(/Handed in today/))
    );
    expect(
      'and focus moves to where it says so',
      await page
        .waitForFunction(
          () => /^Handed in today/.test(document.activeElement.textContent),
          null,
          { timeout: 3000 }
        )
        .then(
          () => true,
          () => false
        )
    );
    const step = page
      .getByRole('list', { name: 'To check off at home' })
      .getByRole('checkbox')
      .last();
    await step.focus();
    await page.keyboard.press('Space');
    await step.and(page.locator(':checked')).waitFor({ state: 'attached' });
    await page.waitForTimeout(300);
    expect(
      'and stays on a step ticked off after that',
      await step.evaluate(node => node === document.activeElement)
    );
    await page.getByRole('button', { name: /^Ask Ms/ }).click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Subject').fill('A shoebox');
    await form.getByLabel('Message').fill('Is a boot box too big?');
    await form.getByRole('button', { name: 'Send', exact: true }).click();
    expect(
      'a question about homework opens as a conversation',
      await shows(page.getByRole('region', { name: 'A shoebox' }))
    );
    await page.context().close();
  },

  async slip({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390);
    await open(page, app, '/app/forms/science-center');
    const sign = page.getByRole('button', { name: 'Sign the slip' });
    await page.getByLabel('A phone number for the day').fill('555 014');
    await sign.click();
    const alert = page.locator('main').getByRole('alert');
    expect(
      'an unfinished slip says how many answers need a look',
      /^3 answers/.test(await alert.innerText())
    );
    expect(
      'and takes focus there',
      await alert.evaluate(node => node === document.activeElement)
    );
    expect(
      'and marks the two fields to type in for a screen reader',
      (await page.locator('main input[aria-invalid="true"]').count()) === 2
    );
    const gap = await alert.evaluate(
      node =>
        node.nextElementSibling.getBoundingClientRect().top -
        node.getBoundingClientRect().bottom
    );
    expect('with a gap under it', gap >= 12, gap);
    const said = await page.getByText(/^Type your name as it is/).innerText();
    await page.getByRole('radio', { name: 'Yes, he may go' }).press('Space');
    await page.getByLabel('A phone number for the day').fill('(555) 014-2290');
    await page
      .getByLabel('Type your full name to sign')
      .fill(said.replace(/^.*account: |\.$/g, ''));
    await sign.click();
    expect(
      'a finished one is signed',
      await shows(
        page.getByRole('heading', { level: 1, name: /^Signed\. Ollie/ })
      )
    );
    await page.context().close();
  },

  // Each browser restores a page's place in its own way, so each is tried.
  async 'back-returns-to-the-place'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await signedIn(browser, app, 1280);
        await page.setViewportSize({ width: 1280, height: 400 });
        /** Checks the window comes to `y` and is still there a moment later. */
        const isAt = async (step, y) => {
          const at = () => page.evaluate(() => window.scrollY);
          const near = async () => Math.abs((await at()) - y) <= 2;
          for (let i = 0; i < 100 && !(await near()); i++)
            await page.waitForTimeout(50);
          await page.waitForTimeout(300);
          expect(`${step} in ${type}`, await near(), { at: await at(), y });
        };
        const leaveAt = async (step, y) => {
          await page.evaluate(top => window.scrollTo(0, top), y);
          await isAt(step, y);
        };
        // Pressed where it is, since a mouse would scroll to it first.
        const press = async (selector, address) => {
          const found = page.locator(selector).first();
          await found.waitFor({ state: 'attached' });
          await found.evaluate(node => node.click());
          await page.waitForURL(url => url.href.includes(address));
        };

        const [from, to] = ['/app', '/app/progress'];
        await open(page, app, from);
        await leaveAt('the first page scrolls', 150);
        await press(`a[href="${to}"]`, to);
        await isAt('a link opens a page at its top', 0);
        await leaveAt('the second page scrolls', 90);
        await page.goBack();
        await isAt('Back returns to the place', 150);
        await page.goForward();
        await isAt('and so does Forward', 90);
        await page.reload();
        await isAt('and a reload', 90);

        for (const [path, name, selector, address] of [
          [
            '/app/homework',
            'the list',
            'main [role="radio"]:text-is("List")',
            'view=list',
          ],
          [
            '/app/messages',
            'a filter',
            'main a[href$="?show=Teachers"]',
            'show=Teachers',
          ],
          [
            '/app/messages',
            'a message beside the list',
            'main a[href="/app/messages/concert"]',
            '/app/messages/concert',
          ],
        ]) {
          await open(page, app, path);
          await leaveAt(`${path} scrolls`, 60);
          await press(selector, address);
          await isAt(`${name} keeps ${path} where it is`, 60);
        }
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`family-portal: ${name}`);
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
