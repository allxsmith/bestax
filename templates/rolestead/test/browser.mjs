/**
 * Rolestead, in Chromium against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test rolestead`):
 *
 *   fits     every page is no wider than the window, on phones and a laptop
 *   search   a filter narrows the jobs, a saved search opens again with its
 *            filters, and the way back from another search brings its jobs
 *   apply    each step checks its own fields and takes focus to its heading,
 *            and a sent application is on the visitor's list
 *   post     a job with nothing in it lists what to fix, and a good one
 *            reaches the page that confirms it
 *   days     the closing date is typed or picked, today or later, and the
 *            application's start date is held to the same
 *   storage  lists another version of the site left behind open as pages do
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const JOB = 'senior-product-designer';
const PUBLIC = [
  '/',
  '/jobs',
  `/jobs/${JOB}`,
  '/companies',
  '/companies/brightkiln',
  '/saved',
  '/post',
];
const SIGNED_IN = [`/jobs/${JOB}/apply`, '/applications'];

/** Whether no status region in `where` says `text` in the time it takes to. */
async function staysQuiet(where, text) {
  await new Promise(done => setTimeout(done, 400));
  return !(await where.getByRole('status').filter({ hasText: text }).count());
}

/** Leaves `field` with `bad` in it, and fills it with `good` before a word is said, as a browser fills a form. */
const leaveThenFill = async (field, bad, good) => {
  // Lets the last line go, so it can't pass for a new one.
  await field.page().waitForTimeout(1200);
  await field.evaluate(
    (input, texts) => {
      const put = text => {
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(input),
          'value'
        ).set.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      input.focus();
      put(texts[0]);
      input.blur();
      put(texts[1]);
    },
    [bad, good]
  );
};

/** Whether a status region in `where` comes to say `text`, and is then cleared. */
async function saidAloud(where, text) {
  const line = where.getByRole('status').filter({ hasText: text });
  try {
    await line.first().waitFor({ state: 'attached', timeout: 3000 });
    await line.first().waitFor({ state: 'detached', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

async function signIn(page, app) {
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
}

/** A day so many days from today. */
const fromToday = days => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
};

/** A day as the date fields show it, `MM/DD/YYYY`. */
const shown = day =>
  [
    String(day.getMonth() + 1).padStart(2, '0'),
    String(day.getDate()).padStart(2, '0'),
    day.getFullYear(),
  ].join('/');

/** What a field reads, once it does or a second has gone: a DateInput writes a day out a moment after taking it. */
async function settled(field, want) {
  for (let i = 0; i < 20 && (await field.inputValue()) !== want; i += 1) {
    await field.page().waitForTimeout(50);
  }
  return field.inputValue();
}

const open = async (page, app, path) => {
  await page.goto(`${app}${path}`);
  await page.locator('main h1, h1').first().waitFor();
};

const SCENARIOS = {
  async fits({ browser, app, expect }) {
    for (const width of [320, 390, 768, 1024]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await signIn(page, app);
      for (const path of [...PUBLIC, ...SIGNED_IN]) {
        await open(page, app, path);
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(
          `${path} is no wider than the window, ${width}`,
          scroll <= client,
          {
            scroll,
            client,
          }
        );
      }
      await page.close();
    }
  },

  async search({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/jobs');
    const count = page.locator('main [role="status"]').first();
    const all = await count.textContent();
    // Bulma's own box hides the input, so the click goes on its label.
    await page.locator('aside label', { hasText: 'Remote' }).first().click();
    await page.waitForFunction(
      before =>
        document.querySelector('main [role="status"]')?.textContent !== before,
      all
    );
    const remote = await count.textContent();
    expect('a filter narrows the jobs', remote !== all, { all, remote });

    await page.getByRole('button', { name: /alert/i }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox').first().fill('Remote work');
    await dialog.getByRole('button', { name: /save/i }).click();
    await dialog.waitFor({ state: 'hidden' });
    // The same boxes ticked in another order are the same search.
    const tick = text =>
      page.locator('aside label', { hasText: text }).first().click();
    await tick('Hybrid');
    await tick('Full time');
    await page.getByRole('button', { name: /alert/i }).first().click();
    await dialog.getByRole('textbox').first().fill('Both ways');
    await dialog.getByRole('button', { name: /save/i }).click();
    await dialog.waitFor({ state: 'hidden' });
    await tick('Full time');
    await tick('Remote');
    await tick('Remote');
    await tick('Full time');
    await page.getByRole('button', { name: /alert/i }).first().click();
    await dialog.getByRole('textbox').first().fill('Both ways, reordered');
    await dialog.getByRole('button', { name: /save/i }).click();
    await page
      .getByText(/Updated .*Both ways, reordered/)
      .first()
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    expect(
      'the same filters set in another order are the same search',
      await page
        .getByText(/Updated .*Both ways, reordered/)
        .first()
        .isVisible()
    );
    await tick('Hybrid');
    await tick('Full time');
    await page.getByRole('button', { name: /alert/i }).first().click();
    await dialog.getByRole('textbox').first().fill('Remote work, again');
    await dialog.getByRole('button', { name: /save/i }).click();
    await dialog.waitFor({ state: 'hidden' });
    await open(page, app, '/saved');
    const again = page.getByRole('link', { name: 'Remote work' });
    await again.first().waitFor();
    expect(
      'a search saved twice is kept once, under its new name',
      (await again.allTextContents()).join().trim() === 'Remote work, again',
      await again.allTextContents()
    );
    await again.click();
    await page.waitForURL(/\/jobs\?/);
    expect(
      'a saved search opens with its filters',
      (await count.textContent()) === remote,
      { remote, now: await count.textContent() }
    );

    // The way back from a job finds the filters, the sort and the page.
    await open(page, app, '/jobs');
    await page.locator('aside label', { hasText: 'Full time' }).first().click();
    await page
      .locator('main select')
      .filter({ hasText: 'Highest pay' })
      .first()
      .selectOption({ label: 'Highest pay' });
    await page.waitForURL(url => /filters=/.test(url) && /sort=pay/.test(url));
    await page.getByRole('button', { name: /page 2/i }).click();
    await page.waitForURL(/page=2/);
    const jobs = page.locator('main h2 a[href^="/jobs/"]');
    const listed = async () => ({
      count: await count.textContent(),
      jobs: (await jobs.allTextContents()).join(' | '),
    });
    const left = await listed();
    await jobs.first().click();
    await page.waitForURL(/\/jobs\/[^/?]+$/);
    await page.goBack();
    await count.waitFor();
    const found = await listed();
    expect(
      'the way back from a job finds the filters, the sort and the page',
      left.count !== all &&
        left.jobs !== '' &&
        found.count === left.count &&
        found.jobs === left.jobs,
      { left, found }
    );

    await open(page, app, '/jobs?what=designer');
    const designers = await count.textContent();
    await page.locator('[role="search"] input').first().fill('baker');
    await page
      .locator('[role="search"] [type="submit"]:visible')
      .first()
      .click();
    await page.waitForURL(/what=baker/);
    const clear = page.getByRole('button', {
      name: 'Clear search and filters',
    });
    await page.locator('[role="search"] input').first().fill('zzz');
    await page
      .locator('[role="search"] [type="submit"]:visible')
      .first()
      .click();
    await clear.click();
    await page.getByText(all, { exact: true }).waitFor();
    expect(
      'clearing an empty search empties its box',
      (await page.locator('[role="search"] input').first().inputValue()) === ''
    );
    expect(
      'and moves focus to the heading',
      await page.evaluate(() => document.activeElement?.id === 'jobs')
    );
    // Back past the cleared search, the empty one and the baker's.
    for (let step = 0; step < 3; step += 1) await page.goBack();

    await page.waitForURL(/what=designer/);
    const back = await page
      .getByText(designers, { exact: true })
      .waitFor({ timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    expect('the way back brings the earlier search and its jobs', back, {
      designers,
      now: await count.textContent(),
    });
    await page.close();
  },

  async apply({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await signIn(page, app);
    await open(page, app, `/jobs/${JOB}/apply`);
    const next = page.locator('main form button[type="submit"]');
    const heading = page.locator('#apply-step');
    const focused = () => page.evaluate(() => document.activeElement?.id);
    await next.click();
    const alert = page.locator('main form [role="alert"]').first();
    await alert.waitFor({ timeout: 5000 }).catch(() => {});
    expect(
      'a missing phone number is listed over the fields',
      await alert.isVisible()
    );
    await page.locator('#phone').fill('(555) 014-0000');
    await page.locator('#email').fill('another@example.com');
    await next.click();
    await heading.getByText('Step 2').waitFor();
    expect(
      'step two takes focus to its heading',
      (await focused()) === 'apply-step'
    );
    await page.locator('main form input[type="file"]').setInputFiles({
      name: 'resume.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4'),
    });
    await next.click();
    await heading.getByText('Step 3').waitFor();
    await page.locator('#why').fill('The work is close to what I do now.');
    await next.click();
    await heading.getByText('Step 4').waitFor();
    await next.click();
    await page.waitForURL(/\/applied$/);
    expect(
      'a sent application names the address its copy went to',
      await page.getByText('another@example.com').first().isVisible()
    );
    await open(page, app, `/jobs/${JOB}/apply`);
    expect(
      'a second application for the job is turned away',
      await page.getByText('You already applied').first().isVisible()
    );
    await open(page, app, '/applications');
    expect(
      'the application is on the list',
      await page.getByText('Senior product designer').first().isVisible()
    );
    await page
      .getByRole('button', { name: /^Withdraw your application/ })
      .first()
      .press('Enter');
    await page
      .waitForFunction(() => document.activeElement?.id === 'page', null, {
        timeout: 5000,
      })
      .catch(() => {});
    expect(
      'withdrawing one moves focus to the heading',
      (await focused()) === 'page',
      await focused()
    );
    await page.close();
  },

  async post({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/post');
    const send = page.locator('main form button[type="submit"]');
    await page.locator('#title').fill('');
    await page.locator('#closing').fill('');
    await send.click();
    const alert = page.locator('main form [role="alert"]').first();
    await alert.waitFor();
    const said = await alert.textContent();
    expect(
      'the summary lists the title and the closing date',
      said.includes('Give the job a title') &&
        said.includes('Enter a date, such as'),
      { said }
    );
    await page.locator('#title').fill('Glaze technician');
    const closing = fromToday(40);
    await page.locator('#closing').fill(shown(closing));
    await send.click();
    await page.waitForURL(/\/post\/done$/);
    expect(
      'the page that confirms it names the job',
      await page.getByText('Glaze technician').first().isVisible()
    );
    await page.close();
  },

  async days({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await open(page, app, '/post');
    const field = page.locator('#closing');
    const send = page.locator('main form button[type="submit"]');
    const button = page.getByRole('button', { name: 'Choose date' });
    const calendar = page.getByRole('dialog', { name: 'Choose date' });
    const said = () =>
      field.evaluate(
        input =>
          document.getElementById(input.getAttribute('aria-describedby'))
            ?.textContent ?? ''
      );
    // Types a day and leaves by the calendar's button, then past it.
    const type = async (text, want = text) => {
      await field.fill('');
      await page.keyboard.type(text);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      return settled(field, want);
    };
    const start = await field.inputValue();
    expect('it starts on a day to come', start === shown(fromToday(30)), start);

    const past = shown(fromToday(-1));
    const kept = await type(past);
    expect(
      'a typed day before today is kept and named',
      kept === past && (await said()) === 'Pick today or a later day',
      { kept, said: await said() }
    );
    // Straight from the field: its message mustn't move the button away.
    await field.focus();
    await field.fill('');
    await page.keyboard.type(past);
    await send.click();
    await page.locator('main form [role="alert"]').first().waitFor();
    expect("and the job isn't posted", /\/post$/.test(page.url()), page.url());
    // Lets the last line go, so it can't pass for this one.
    await page.waitForTimeout(1200);
    await field.focus();
    await field.fill('');
    await page.keyboard.type(past);
    await send.click();
    expect(
      'a second send of the same day leaves the reason to the summary',
      await staysQuiet(page, 'Pick today or a later day')
    );

    await type('0130', '');
    expect(
      'half a date is said aloud and marked',
      (await saidAloud(page, 'Enter a date, such as 01/30/2027')) &&
        (await field.getAttribute('aria-invalid')) === 'true'
    );
    expect(
      'half a date is named',
      (await said()) === 'Enter a date, such as 01/30/2027',
      await said()
    );

    const today = shown(fromToday(0));
    await field.fill(today.replaceAll('/', ''));
    await page.locator('#email').focus();
    const read = await settled(field, today);
    expect('digits alone are read', read === today, read);
    await leaveThenFill(
      field,
      '0130',
      fromToday(3).toLocaleDateString('en-CA')
    );
    expect(
      'a day filled in at once leaves nothing to say',
      await staysQuiet(page, 'Enter a date, such as 01/30/2027')
    );
    await type(today, today);
    expect(
      'and a day that is read clears the mark',
      (await field.getAttribute('aria-invalid')) === null
    );
    await button.click();
    await calendar.waitFor();
    const off = await calendar.evaluate(
      (panel, date) =>
        [...panel.querySelectorAll('[role="grid"] button')]
          .filter(day => !day.className.includes('outside'))
          .map(day => ({
            date: Number(day.textContent.trim()),
            off: day.disabled || day.getAttribute('aria-disabled') === 'true',
          }))
          .filter(day => day.date === date || day.date === date - 1),
      fromToday(0).getDate()
    );
    expect(
      'today is on in the calendar',
      off.some(day => day.date === fromToday(0).getDate() && !day.off),
      off
    );
    expect(
      'and the day before it is off',
      fromToday(0).getDate() === 1 ||
        off.some(day => day.date === fromToday(0).getDate() - 1 && day.off),
      off
    );
    await page.keyboard.press('Escape');

    const typed = fromToday(45);
    await type(shown(typed));
    await send.click();
    await page.waitForURL(/\/post\/done$/);
    const named = typed.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
    });
    expect(
      'the typed day is the one the job closes on',
      await page.getByText(`It closes on ${named}`).first().isVisible(),
      named
    );
    await page.close();

    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const small = await phone.newPage();
    await open(small, app, '/post');
    const native = small.locator('input#closing[type="date"]');
    await native.waitFor();
    await native.focus();
    const held = await native.evaluate(input => {
      const now = new Date();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const date = String(now.getDate()).padStart(2, '0');
      return {
        min: input.min,
        today: `${now.getFullYear()}-${month}-${date}`,
      };
    });
    expect(
      "a phone's own date field starts at today, in use too",
      held.min === held.today,
      held
    );
    await phone.close();

    const applying = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await signIn(applying, app);
    await open(applying, app, `/jobs/${JOB}/apply`);
    const next = applying.locator('main form button[type="submit"]');
    await applying.locator('#phone').fill('(555) 014-0000');
    await next.click();
    await applying.locator('#start').fill(past);
    await next.click();
    expect(
      "a start date before today doesn't go on to the next step",
      (await applying
        .locator('main form [role="alert"]')
        .first()
        .textContent()
        .then(text => text.includes('Pick today or a later day'))) &&
        (await applying.locator('#apply-step').textContent()).includes('Step 2')
    );
    await applying.close();
  },

  // A heading's count is a number to the eye, and says what it counts aloud.
  async counts({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await signIn(page, app);
    await open(page, app, '/saved');
    for (const name of [/^Saved jobs \d+ in all$/, /^Alerts \d+ in all$/]) {
      const heading = page.getByRole('heading', { name });
      expect(`a heading reads ${name}`, (await heading.count()) === 1);
      expect(
        `and its count carries no label of its own, ${name}`,
        (await heading.locator('[aria-label]').count()) === 0
      );
    }
    await page.close();
  },

  async storage({ browser, app, expect }) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await signIn(page, app);
    await page.evaluate(() => {
      localStorage.setItem('rolestead-alerts', '[null, 3, {"id": 1}]');
      localStorage.setItem('rolestead-applications', '[{"job": "x"}, "old"]');
      localStorage.setItem('rolestead-posted', '{"title": "x"}');
    });
    for (const path of ['/saved', '/applications', '/post/done']) {
      await open(page, app, path);
      expect(
        `${path} opens over lists it can't read`,
        errors.length === 0,
        errors
      );
    }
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
      log?.(`rolestead: ${name}`);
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
        log?.(
          `  failed: runs (${String(error).split('\n').slice(0, 3).join(' ')})`
        );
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
