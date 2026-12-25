/**
 * The admin dashboard's pages at a phone's width, and at a laptop's, in
 * Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test admin-dashboard`),
 * signed in as the demo's first account. Each page is no wider than the
 * window, and each part that crowded a phone fits: the team page's tables
 * and role tiles, the dashboard's newest workspaces, plan mix, revenue range,
 * health tiles and rings, a customer's invoices and details, and the
 * settings form's buttons and alerts (#2834). The team page shows the demo's
 * accounts and its pending invitation, and changes them (#2808). An invoice's button saves the
 * invoice (#2814).
 *
 * The header across the top is the app shell block's, whose own test holds
 * it to the window, so each page is measured with it hidden.
 *
 * Back, Forward, a reload and the page's own filters are tried in Firefox and
 * WebKit too.
 *
 * The runner hands in Playwright and the build.
 */
/* global document, NodeFilter, window */
import { mockAnswers } from '../../_blocks/auth-kit/test/mock.mjs';

const PHONES = [320, 360, 390, 768];
const PAGES = [
  '/app',
  '/app/customers',
  '/app/customers/cedar-analytics',
  '/app/settings',
  '/app/settings/team',
];

/** Within a pixel, for edges sub-pixel layout can round apart. */
const near = (a, b) => Math.abs(a - b) <= 1;

/**
 * A signed-in page at `width`, with the mock API answering, and
 * `window.linesOf(element)`: how many lines an element's text takes,
 * counted from its text alone.
 */
async function signedIn(browser, app, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.addInitScript(() => {
    window.linesOf = element => {
      const tops = new Set();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects())
          tops.add(Math.round(rect.top));
      }
      return tops.size;
    };
  });
  await page.goto(`${app}/`);
  await mockAnswers(page);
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

/** A POST or GET to the mock API from the page. */
const api = (page, path, body) =>
  page.evaluate(
    async ({ path, body }) => {
      const response = await fetch(
        path,
        body && {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
      return response.json();
    },
    { path, body }
  );

/** Opens `path` and waits for its page header, with the app's header hidden. */
async function open(page, app, path) {
  await page.goto(`${app}${path}`);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => {
    for (const header of document.querySelectorAll('header'))
      header.style.display = 'none';
  });
}

const SCENARIOS = {
  // Every page is no wider than the window, at a phone's widths and at a
  // laptop's, where the sidebar takes its share.
  async 'pages-fit-the-window'({ browser, app, expect }) {
    for (const width of [...PHONES, 1024]) {
      const page = await signedIn(browser, app, width);
      for (const path of PAGES) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(
          `${path} is no wider than the window, ${width}`,
          scroll <= client,
          { scroll, client }
        );
      }
      await page.close();
    }
  },

  // The team's role tiles stay inside their card.
  async 'role-tiles-fit-their-card'({ browser, app, expect }) {
    for (const width of PHONES) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/settings/team');
      const { tiles, card } = await page.evaluate(() => {
        const tiles = [...document.querySelectorAll('.cell > .box')];
        const card = tiles[0].parentElement.closest('.box');
        return {
          tiles: tiles.map(tile => tile.getBoundingClientRect().right),
          card: card.getBoundingClientRect().right,
        };
      });
      expect(
        `the role tiles end inside their card, ${width}`,
        tiles.length > 0 && tiles.every(right => right <= card),
        { tiles, card }
      );
      await page.close();
    }
  },

  // The team page is the auth kit's team: the demo's accounts and an
  // invitation from the start, and what an owner and an admin may change.
  async 'the-team-is-the-accounts'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    await open(page, app, '/app/settings/team');
    const members = page.getByTestId('members');
    const invitations = page.getByTestId('invitations');
    const rows = members.locator('tbody tr');
    const felix = 'felix.hartmann@example.com';
    const listed = await rows.allInnerTexts();
    expect(
      'three accounts and a pending invitation show from the start',
      listed.length === 3 &&
        ['Casey Miller', 'Rosa Lindqvist', 'Mateo Ferreira'].every(name =>
          listed.some(row => row.includes(name))
        ) &&
        (await invitations.innerText()).includes(felix),
      listed
    );
    const told = async () =>
      (await api(page, '/api/overview')).notices.some(each =>
        each.text.includes(felix)
      );
    const before = await told();
    await api(page, '/api/demo/sign-in-as', {
      email: 'rosa.lindqvist@example.com',
    });
    const toMember = await told();
    await api(page, '/api/demo/sign-in-as', { email: 'demo@example.com' });
    await page
      .getByRole('button', { name: `Revoke the invitation for ${felix}` })
      .click();
    await invitations.waitFor({ state: 'detached' });
    expect(
      'the bell speaks of a pending invitation, and to no member',
      before && !toMember && !(await told())
    );

    await page
      .getByRole('combobox', { name: "Rosa Lindqvist's role" })
      .selectOption('admin');
    await page
      .getByRole('button', { name: "Save Rosa Lindqvist's role" })
      .click();
    await page
      .getByTestId('notice')
      .filter({ hasText: 'Rosa Lindqvist is now an admin.' })
      .waitFor();
    await page.getByRole('button', { name: 'Remove Mateo Ferreira' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Remove from the team' })
      .click();
    await page
      .getByTestId('notice')
      .filter({ hasText: 'Mateo Ferreira is off the team.' })
      .waitFor();
    const { accounts } = await api(page, '/api/demo/accounts');
    const { members: left } = await api(page, '/api/team');
    expect(
      'a role changes on Save, and a removed account is gone',
      left.length === 2 &&
        left.find(each => each.name === 'Rosa Lindqvist')?.role === 'admin' &&
        !accounts.some(each => each.name === 'Mateo Ferreira'),
      left.map(each => `${each.name} ${each.role}`)
    );

    await api(page, '/api/demo/sign-in-as', {
      email: 'rosa.lindqvist@example.com',
    });
    await open(page, app, '/app/settings/team');
    expect(
      'an admin sees the team and may invite, not change roles or remove',
      (await rows.count()) === 2 &&
        (await members.getByRole('button').count()) === 0 &&
        (await members.getByRole('combobox').count()) === 0 &&
        (await page
          .getByRole('button', { name: 'Invite someone' })
          .first()
          .isVisible())
    );

    // The only owner is sent here from the security center.
    await api(page, '/api/demo/sign-in-as', { email: 'demo@example.com' });
    await open(page, app, '/app/account/security');
    const link = page.locator('main a[href$="/app/settings/team"]');
    await link.first().waitFor();
    expect(
      "the security center links the team's only owner to the team page",
      (await link.count()) > 0
    );
    await page.close();
  },

  // Safari gives a button no focus when it's clicked, so where the focus goes
  // once the button has gone is tried in each engine.
  async 'a-click-hands-the-focus-on'({ playwright, app, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await signedIn(browser, app, 1280);
        await open(page, app, '/app/settings/team');
        const remove = page.getByRole('button', {
          name: 'Remove Mateo Ferreira',
        });
        const dialog = page.getByRole('alertdialog');
        const focus = () =>
          page.evaluate(() => document.activeElement.textContent.trim());
        await remove.click();
        await dialog.getByRole('button', { name: 'Cancel' }).click();
        await dialog.waitFor({ state: 'detached' });
        await page.waitForTimeout(200);
        expect(
          `canceled, not on the list's heading in ${type}`,
          (await focus()) !== 'Members'
        );
        await remove.click();
        await dialog
          .getByRole('button', { name: 'Remove from the team' })
          .click();
        await page
          .getByTestId('notice')
          .filter({ hasText: 'Mateo Ferreira is off the team.' })
          .waitFor();
        const focused = await page
          .waitForFunction(
            () => document.activeElement.textContent.trim() === 'Members',
            null,
            { timeout: 5000 }
          )
          .then(
            () => true,
            () => false
          );
        expect(`a member removed, on the list in ${type}`, focused);
      } finally {
        await browser.close();
      }
    }
  },

  // The dashboard's panels fit their cards: the newest workspaces with each
  // name on a line, the plan mix's table, the revenue range on one row, and
  // the health tiles one height with their figures level where they sit
  // side by side.
  async 'dashboard-panels-fit'({ browser, app, expect }) {
    for (const width of [...PHONES, 1024]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app');
      const found = await page.evaluate(() => {
        const fits = label => {
          const table = document.querySelector(`table[aria-label="${label}"]`);
          const card = table.closest('.box');
          return [
            table.getBoundingClientRect().right,
            card.getBoundingClientRect().right,
          ];
        };
        const newest = document.querySelector(
          'table[aria-label="Newest workspaces"]'
        );
        const range = [
          ...document.querySelectorAll(
            '[aria-label="Months shown"] [role=radio]'
          ),
        ].map(choice => Math.round(choice.getBoundingClientRect().top));
        const tiles = [...document.querySelectorAll('.box .box')]
          .filter(tile => /p95 latency|Errors/.test(tile.textContent))
          .map(tile => ({
            top: Math.round(tile.getBoundingClientRect().top),
            height: tile.getBoundingClientRect().height,
            figure: tile.querySelector('strong').getBoundingClientRect().top,
          }));
        return {
          newest: fits('Newest workspaces'),
          names: [...newest.querySelectorAll('tbody strong')].map(
            window.linesOf
          ),
          plans: fits('Workspaces by plan'),
          range,
          tiles,
        };
      });
      // On a phone the plan steps aside, so each name keeps to a line; with
      // every column beside the sidebar, a two-word name may take two.
      expect(
        `the newest workspaces fit their card, ${width}`,
        found.newest[0] <= found.newest[1] + 0.5 &&
          (width > 768 || found.names.every(lines => lines === 1)),
        found
      );
      expect(
        `the plan mix's table fits its card, ${width}`,
        found.plans[0] <= found.plans[1] + 0.5,
        found.plans
      );
      expect(
        `the revenue range is one row, ${width}`,
        found.range.length === 3 && new Set(found.range).size === 1,
        found.range
      );
      const [a, b] = found.tiles;
      expect(
        `the p95 and Errors tiles are one height, figures level side by side, ${width}`,
        a &&
          b &&
          near(a.height, b.height) &&
          (a.top !== b.top || near(a.figure, b.figure)),
        found.tiles
      );
      await page.close();
    }
  },

  // A customer's invoice numbers and dates keep whole, as do the details'
  // values, which sit under their labels on a phone.
  async 'a-customer-keeps-its-values-whole'({ browser, app, expect }) {
    for (const width of PHONES) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/customers/cedar-analytics');
      const found = await page.evaluate(() => {
        const invoices = document.querySelector('table[aria-label="Invoices"]');
        const details = [...document.querySelectorAll('dl')].find(list =>
          /Workspace ID/.test(list.textContent)
        );
        return {
          cells: [...invoices.querySelectorAll('tbody tr')].flatMap(row =>
            [...row.children].slice(0, 2).map(window.linesOf)
          ),
          values: [...details.querySelectorAll('dd')].map(window.linesOf),
        };
      });
      expect(
        `every invoice number and date is one line, ${width}`,
        found.cells.length > 0 && found.cells.every(lines => lines === 1),
        found.cells
      );
      expect(
        `every detail's value is one line, ${width}`,
        found.values.length > 0 && found.values.every(lines => lines === 1),
        found.values
      );
      await page.close();
    }
  },

  // Each invoice's button saves that invoice, from the overview's short list
  // and from the Invoices tab's whole one, on a phone too.
  async 'an-invoice-downloads'({ browser, app, expect }) {
    for (const width of [320, 1280]) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/customers/cedar-analytics');
      for (const tab of ['Overview', 'Invoices']) {
        await page.getByRole('tab', { name: tab }).click();
        const rows = page
          .getByRole('table', { name: 'Invoices' })
          .locator('tbody tr:visible');
        await rows.first().waitFor();
        for (const row of [rows.first(), rows.last()]) {
          const [id, date, , amount] = await row
            .getByRole('cell')
            .allInnerTexts();
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            row.getByRole('button', { name: `Download ${id}` }).click(),
          ]);
          const chunks = [];
          for await (const chunk of await download.createReadStream())
            chunks.push(chunk);
          const text = chunks.map(chunk => chunk.toString('utf8')).join('');
          expect(
            `${id} saves from ${tab} as a file of its own, ${width}`,
            download.suggestedFilename() === `${id}.txt` &&
              [id, date, amount, 'Cedar Analytics'].every(part =>
                text.includes(part)
              ),
            { file: download.suggestedFilename(), text }
          );
        }
      }
      await page.close();
    }
  },

  // The browser's own check stops most of these in the form, so they go
  // straight to the mock API, which a real server would stand in for.
  async 'a-customer-needs-a-real-email'({ browser, app, expect }) {
    const page = await signedIn(browser, app, 1280);
    const add = email =>
      page.evaluate(async email => {
        const sent = await fetch('/api/customers', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            name: 'Quillmoor Pottery',
            owner: 'Ada',
            email,
          }),
        });
        return sent.status;
      }, email);
    for (const email of ['ada@quillmoor@example.com', 'ada@', 'ada']) {
      const status = await add(email);
      expect(`${email} is refused`, status === 400, status);
    }
    const status = await add('ada@quillmoor.example');
    expect('a real one is taken', status >= 200 && status < 300, status);
    await page.close();
  },

  // The settings form's Cancel starts no further left than the fields, and
  // an alert's title takes two lines at most.
  async 'settings-line-up'({ browser, app, expect }) {
    for (const width of PHONES) {
      const page = await signedIn(browser, app, width);
      await open(page, app, '/app/settings');
      const found = await page.evaluate(() => {
        const cancel = [...document.querySelectorAll('button')].find(
          button => button.textContent.trim() === 'Cancel'
        );
        const field = document.querySelector('input[name=name]');
        // Each alert is a row of its icon, its title and text, and its
        // switch.
        const alerts = [...document.querySelectorAll('label.switch')].map(
          toggle => window.linesOf(toggle.parentElement.querySelector('strong'))
        );
        return {
          cancel: cancel.getBoundingClientRect().left,
          field: field.getBoundingClientRect().left,
          alerts,
        };
      });
      expect(
        `Cancel lines up with the fields or inside them, ${width}`,
        found.cancel >= found.field - 0.5,
        found
      );
      expect(
        `each alert's title is two lines at most, ${width}`,
        found.alerts.length > 0 && found.alerts.every(lines => lines <= 2),
        found.alerts
      );
      await page.close();
    }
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

        const [from, to] = ['/app/customers', '/app/settings'];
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
            '/app/customers',
            'a view',
            'main a[href="/app/customers?status=trial"]',
            'status=trial',
          ],
        ]) {
          await open(page, app, path);
          await leaveAt(`${path} scrolls`, 60);
          await press(selector, address);
          await isAt(`${name} keeps ${path} where it is`, 60);
        }

        // The header's search opens the page's own form without moving it.
        await open(page, app, '/app/customers');
        await leaveAt('/app/customers scrolls again', 60);
        await page.keyboard.press('Control+k');
        await page.keyboard.type('Add a customer');
        await page.getByRole('option', { name: 'Add a customer' }).waitFor();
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
      log?.(`admin-dashboard: ${name}`);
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
