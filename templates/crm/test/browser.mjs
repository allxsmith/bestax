/**
 * Cairnway in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test crm`), signed in as the
 * demo's first account: each page fits the window and cuts no table, a deal
 * moves and is signed, one is added, contacts filter and clear, a call is
 * logged and undone, and a task is checked off.
 *
 * Back, Forward, a reload and the page's own filters are tried in Firefox and
 * WebKit too.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PAGES = [
  '/app',
  '/app/pipeline',
  '/app/pipeline?view=list',
  '/app/pipeline/warehouse-network',
  '/app/contacts',
  '/app/contacts/dominic-ashe',
  '/app/companies',
  '/app/tasks',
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
async function signedIn(browser, app, width, isPhone = false) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    isMobile: isPhone,
    hasTouch: isPhone,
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

  // A phone's own date field can be emptied, which the form then points out.
  async 'a-deal-needs-its-day'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390, true);
    await open(page, app, '/app/pipeline');
    await page.getByRole('button', { name: 'Add a deal' }).click();
    const form = page.getByRole('dialog');
    const close = form.getByLabel('Expected close');
    const marked = async () =>
      (await close.getAttribute('aria-invalid')) === 'true';
    const send = form.getByRole('button', { name: 'Add the deal' });
    await send.click();
    await form.getByRole('alert').waitFor();
    expect('a day there is has no mark', !(await marked()));
    await close.fill('');
    await send.click();
    expect(
      'a day left out is named and marked',
      (await shows(form.getByText('Pick the day you expect to sign it.'))) &&
        (await marked())
    );
    await close.fill('2027-02-19');
    await send.click();
    await form
      .getByText('Pick the day you expect to sign it.')
      .waitFor({ state: 'detached' });
    expect('and a day given clears both', !(await marked()));
    await page.context().close();
  },

  async pipeline({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/pipeline');
    const column = name => page.getByRole('region', { name, exact: true });
    const link = name => page.getByRole('link', { name, exact: true });
    await page
      .getByRole('button', { name: 'Actions for Warehouse network review' })
      .click();
    await page.getByRole('menuitem', { name: 'Move to Signed' }).click();
    expect(
      'a deal moves to Signed from its menu',
      await shows(
        column('Signed').getByRole('link', { name: 'Warehouse network review' })
      )
    );
    await page.reload();
    expect(
      'and is still there after a reload',
      await shows(
        column('Signed').getByRole('link', { name: 'Warehouse network review' })
      )
    );
    await page.getByRole('button', { name: 'Add a deal' }).click();
    const form = page.getByRole('dialog');
    await form.getByRole('button', { name: 'Add the deal' }).click();
    const alert = form.getByRole('alert');
    expect('an empty deal says what is missing', await shows(alert));
    expect(
      'and takes focus there',
      await alert.evaluate(node => node === document.activeElement)
    );
    await form.getByLabel('Company').fill('Ravel Optics');
    await form.getByLabel('Deal name').fill('Lens line review');
    await form.getByLabel('Value, in dollars').fill('$48,000');
    // The calendar opens over the card, and Escape closes it alone.
    const close = form.getByLabel('Expected close');
    const calendar = page.getByRole('dialog', { name: 'Choose date' });
    await close.click();
    expect('the closing day opens a calendar', await shows(calendar));
    await page.keyboard.press('Escape');
    await calendar.waitFor({ state: 'hidden' });
    expect('which Escape closes, not the form', await shows(form));
    await close.press('Alt+ArrowDown');
    await calendar.getByRole('gridcell', { name: '19', exact: true }).click();
    expect(
      'and picks a day',
      (await close.inputValue()) === '02/19/2027',
      await close.inputValue()
    );
    await form.getByRole('button', { name: 'Add the deal' }).click();
    expect(
      'a new deal lands in Discovery',
      await shows(
        column('Discovery').getByRole('link', { name: 'Lens line review' })
      )
    );
    await link('Lens line review').click();
    expect(
      'and opens its page',
      await shows(
        page.getByRole('heading', { level: 1, name: 'Lens line review' })
      )
    );
    expect(
      'with the day picked for it',
      await shows(page.getByText('Feb 19, 2027').first())
    );
    expect(
      'with Pipeline marked in the menu',
      await shows(page.locator('a[href="/app/pipeline"][aria-current]'))
    );
    await page.context().close();
  },

  async contacts({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/contacts');
    const search = page.getByRole('searchbox', { name: 'Search contacts' });
    await search.fill('zephyrine');
    expect(
      'a search nobody matches says so',
      await shows(page.getByRole('heading', { name: 'No contacts match' }))
    );
    await page.getByRole('button', { name: 'Clear filters' }).last().click();
    expect(
      'clearing it brings the rows back',
      await shows(page.getByRole('link', { name: 'Dominic Ashe' }))
    );
    expect(
      'and puts focus in the search box',
      await search.evaluate(node => node === document.activeElement)
    );
    await page.getByRole('link', { name: 'Dominic Ashe' }).click();
    await readAtFocus(page.getByLabel('What you talked about'));
    await page.getByRole('button', { name: 'Log the call' }).click();
    expect(
      'a call with no words asks for them',
      await shows(page.getByText('Write a line, so the team'))
    );
    const read = await page
      .getByLabel('What you talked about')
      .getAttribute('data-read');
    expect('as the box takes focus', /^Write a line/.test(read), read);
    const said = 'Section 4 reads fine to them.';
    await page.getByLabel('What you talked about').fill(said);
    await page.getByRole('button', { name: 'Log the call' }).click();
    const timeline = page.locator('main').getByText(said);
    expect('a logged call joins the timeline', await shows(timeline));
    await page.getByRole('button', { name: 'Undo' }).click();
    expect(
      'and Undo takes it off',
      await timeline.waitFor({ state: 'detached', timeout: 5000 }).then(
        () => true,
        () => false
      )
    );
    await page.context().close();
  },

  async export({ browser, app, expect }) {
    const page = await signedIn(browser, app, 390);
    await open(page, app, '/app/contacts');
    // Only the next step says this, in a column a phone has no room for.
    await page
      .getByRole('searchbox', { name: 'Search contacts' })
      .fill('Call,');
    const links = page.locator('#contacts tbody th a[href^="/app/contacts/"]');
    expect(
      'a phone’s search reads the columns it has no room for',
      await shows(links.first())
    );
    const names = await links.allInnerTexts();
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    const [head, ...rows] = (await textOf(file)).trim().split('\r\n');
    expect(
      'the export has every column',
      /Phone.*Owner.*Last contact/.test(head),
      head
    );
    expect(
      'and the rows the search let through, in their order',
      rows.length >= names.length &&
        names.every((name, k) => rows[k].startsWith(name)),
      { names, rows: rows.length }
    );
    await page.context().close();
  },

  async companies({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/companies');
    const search = page.getByRole('searchbox', { name: 'Search companies' });
    await search.fill('zzz');
    await page.getByRole('button', { name: 'Clear filters' }).click();
    expect(
      'clearing the search puts focus back in it',
      await search.evaluate(node => node === document.activeElement)
    );
    const cards = page.getByRole('main').getByRole('heading', { level: 2 });
    const before = await cards.count();
    await page.getByRole('button', { name: 'Show the rest' }).press('Enter');
    expect(
      'showing the rest puts focus on the first company it adds',
      (await cards.count()) > before &&
        (await cards
          .nth(before)
          .getByRole('link')
          .evaluate(node => node === document.activeElement))
    );
    await page.context().close();
  },

  async tasks({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app');
    const task = page.getByRole('checkbox', {
      name: 'Chase proposal v2 with Margot',
    });
    // The box is drawn over the input, so it's checked as a keyboard does.
    await task.press('Space');
    await page.waitForTimeout(500);
    await page.reload();
    await task.waitFor({ state: 'attached' });
    expect('a checked task stays checked', await task.isChecked());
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

        const [from, to] = ['/app', '/app/contacts'];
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
            '/app/contacts',
            'a view',
            'main a[href$="?view=quiet"]',
            'view=quiet',
          ],
          [
            '/app/pipeline',
            'the list',
            'main [role="radio"]:text-is("List")',
            'view=list',
          ],
          [
            '/app/tasks',
            'the team',
            'main [role="radio"]:text-is("Team")',
            'who=team',
          ],
        ]) {
          await open(page, app, path);
          await leaveAt(`${path} scrolls`, 60);
          await press(selector, address);
          await isAt(`${name} keeps ${path} where it is`, 60);
        }

        // The header's search opens the page's own form without moving it.
        await open(page, app, '/app/pipeline');
        await leaveAt('/app/pipeline scrolls again', 60);
        await page.keyboard.press('Control+k');
        await page.keyboard.type('Add a deal');
        await page.getByRole('option', { name: 'Add a deal' }).waitFor();
        await page.keyboard.press('Enter');
        await page.waitForURL(url => url.search === '?add=1');
        await isAt('adding from the search keeps the page where it is', 60);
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
      log?.(`crm: ${name}`);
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
