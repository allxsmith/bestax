/**
 * The file-save block in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:file-save`).
 *
 * Each scenario starts from a fresh browser context, with the page's clock
 * held, and checks what the block promises: the visitor gets the file the
 * page made, under its name; the link is in the page while it's clicked and
 * gone after; and the file's address outlives the click by a minute, so a
 * browser that reads the file late still finds it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

/** What the page has done with links and addresses so far. */
const state = page =>
  page.evaluate(() => ({
    ...window.__fileSave,
    linksLeft: document.querySelectorAll('a[download]').length,
    status: document.querySelector('[role="status"]')?.textContent ?? '',
  }));

/** Saves one file from its button, and reads what the browser saved. */
async function save(page, button) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: button }).click(),
  ]);
  let text = '';
  for await (const chunk of await download.createReadStream()) text += chunk;
  return { name: download.suggestedFilename(), text };
}

const SCENARIOS = {
  // Each button saves the file it names, with what the page made in it.
  async 'saves-each-file'({ open, expect }) {
    const page = await open();
    const csv = await save(page, 'Save a CSV');
    expect('CSV named', csv.name === 'orders.csv', csv.name);
    expect(
      'CSV whole',
      csv.text === 'Order,Total\r\nA-1001,42.00\r\nA-1002,17.50\r\n',
      csv.text
    );
    const notes = await save(page, 'Save a text file');
    expect('text named', notes.name === 'notes.txt', notes.name);
    expect(
      'text whole',
      notes.text.startsWith('Each line is a note.\n'),
      notes.text
    );
    const visit = await save(page, 'Save a calendar file');
    expect('calendar named', visit.name === 'visit.ics', visit.name);
    expect(
      'calendar whole',
      visit.text.startsWith('BEGIN:VCALENDAR\r\n') &&
        visit.text.endsWith('END:VCALENDAR\r\n'),
      visit.text
    );
    const s = await state(page);
    expect('says so', s.status === 'Saved visit.ics.', s.status);
  },

  // The link is in the page when it's clicked and gone after, and the
  // address is let go only once a minute has passed.
  async 'link-in-the-page-address-kept-a-minute'({ open, expect }) {
    const page = await open();
    await save(page, 'Save a CSV');
    let s = await state(page);
    expect('one address made', s.made.length === 1, s);
    expect(
      'clicked in the page',
      s.clicks.length === 1 && s.clicks[0].inPage,
      s.clicks
    );
    expect('no link left', s.linksLeft === 0, s.linksLeft);
    expect('kept through the click', s.revoked.length === 0, s.revoked);
    await page.clock.runFor(59_000);
    s = await state(page);
    expect('kept for most of a minute', s.revoked.length === 0, s.revoked);
    await page.clock.runFor(1_000);
    s = await state(page);
    expect(
      'let go after a minute',
      s.revoked.length === 1 && s.revoked[0] === s.made[0],
      s
    );
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`file-save: ${name}`);
      const context = await browser.newContext({ acceptDownloads: true });
      // Records each address made and let go, and each download link's
      // click, with whether the link was in the page then.
      await context.addInitScript(() => {
        const saves = { made: [], revoked: [], clicks: [] };
        window.__fileSave = saves;
        const make = URL.createObjectURL.bind(URL);
        const revoke = URL.revokeObjectURL.bind(URL);
        URL.createObjectURL = blob => {
          const address = make(blob);
          saves.made.push(address);
          return address;
        };
        URL.revokeObjectURL = address => {
          saves.revoked.push(address);
          revoke(address);
        };
        document.addEventListener(
          'click',
          event => {
            const link = event.target.closest?.('a[download]');
            if (link) saves.clicks.push({ inPage: link.isConnected });
          },
          true
        );
      });
      const open = async () => {
        const page = await context.newPage();
        await page.clock.install();
        await page.goto(url);
        await page.getByRole('status').waitFor();
        // Held from here, so only runFor moves the page's time.
        const now = await page.evaluate(() => Date.now());
        await page.clock.pauseAt(now + 1_000);
        return page;
      };
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await SCENARIOS[name]({ open, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error?.stack ?? error),
        });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
