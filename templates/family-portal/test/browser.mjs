/**
 * The family portal in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test family-portal`), signed
 * in as the demo's first account: each page fits the window and cuts no
 * table, the switch shows the other child, an absence is reported, a message
 * is read and answered, homework is handed in, and the slip is signed.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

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

const SCENARIOS = {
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
    await open(page, app, '/app/homework');
    expect(
      'a family can’t move homework',
      (await page.getByRole('button', { name: /^Actions for/ }).count()) === 0
    );
    await page.context().close();
  },

  async absence({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app');
    await page.getByRole('button', { name: 'Report an absence' }).click();
    const form = page.getByRole('dialog');
    await form.getByRole('button', { name: 'Send to the office' }).click();
    expect('an absence asks who', await shows(form.getByRole('alert')));
    await form.getByRole('checkbox', { name: /Mila/ }).press('Space');
    const day = form.getByLabel('Day', { exact: true });
    await day.click();
    await page
      .getByRole('dialog', { name: 'Choose date' })
      .getByRole('gridcell', { name: '18', exact: true })
      .click();
    expect(
      'its day is picked from a calendar',
      (await day.inputValue()) === '12/18/2026',
      await day.inputValue()
    );
    await form.getByRole('button', { name: 'Send to the office' }).click();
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
    expect(
      'a reported absence shows on her card',
      await shows(
        page
          .getByRole('region', { name: 'Mila' })
          .getByText(/Away (Dec 18|Fri).*The office knows/)
      )
    );
    await page.getByRole('button', { name: 'Message a teacher' }).click();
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
        await SCENARIOS[name]({ browser, app, expect });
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
