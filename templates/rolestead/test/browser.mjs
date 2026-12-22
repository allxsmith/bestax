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
    await open(page, app, '/saved');
    await page.getByRole('link', { name: 'Remote work' }).click();
    await page.waitForURL(/\/jobs\?/);
    expect(
      'a saved search opens with its filters',
      (await count.textContent()) === remote,
      { remote, now: await count.textContent() }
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
    expect(
      'a missing phone number is listed over the fields',
      await page.locator('main form [role="alert"]').first().isVisible()
    );
    await page.locator('#phone').fill('(555) 014-0000');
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
    expect('a sent application reaches its own page', true);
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
        said.includes('Pick a closing date'),
      { said }
    );
    await page.locator('#title').fill('Glaze technician');
    const closing = new Date(Date.now() + 40 * 24 * 60 * 60 * 1000);
    await page.locator('#closing').fill(closing.toISOString().slice(0, 10));
    await send.click();
    await page.waitForURL(/\/post\/done$/);
    expect(
      'the page that confirms it names the job',
      await page.getByText('Glaze technician').first().isVisible()
    );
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
