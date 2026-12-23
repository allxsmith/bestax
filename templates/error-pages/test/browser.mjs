/**
 * Drives Driftwire's pages in a browser: the subscribe dialog the address
 * opens, the history's filter, Back to a page read partway, the error pages' own help, and every page's
 * width on a phone. `pnpm --filter @allxsmith/bestax-docs browser-test
 * error-pages` runs it against a build of the template's project.
 */
import { readFile } from 'node:fs/promises';

/* global document, requestAnimationFrame, window */
const SCENARIOS = [
  'subscribe',
  'calendar',
  'history',
  'back',
  'errors',
  'phone',
  'back-after-a-section-link',
];

const PAGES = [
  '',
  'all-clear',
  '?subscribe=webhook',
  'incidents/7Q2K',
  'history',
  'errors/404',
  'errors/403',
  'errors/500',
  'errors/maintenance',
  'errors/offline',
];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const base = url.endsWith('/') ? url : `${url}/`;
  const browser = await playwright.chromium.launch();
  const open = async (path, { width = 1280, clock = false } = {}) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    if (clock) await page.clock.install();
    await page.goto(base + path);
    await page.locator('main').first().waitFor();
    return page;
  };
  // Whether an element comes to match, rather than whether it does already.
  const shows = locator =>
    locator
      .first()
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );

  try {
    if (scenarios.includes('subscribe')) {
      const record = recorder('subscribe');
      const page = await open('');
      await page
        .getByRole('navigation', { name: 'Status' })
        .getByRole('link', { name: 'Subscribe' })
        .click();
      const dialog = page.getByRole('dialog');
      record('the link opens the dialog', await shows(dialog));
      const send = dialog.getByRole('button', { name: 'Subscribe' });
      await send.click();
      record(
        'an empty address is refused in words',
        await shows(dialog.getByText('Enter an email address'))
      );
      // The same refusal is a new line, or a screen reader says it once only.
      await dialog.getByText('Enter an email address').evaluate(el => {
        el.dataset.said = 'yes';
      });
      await send.click();
      record(
        'refused again, it is said again',
        (await shows(dialog.getByText('Enter an email address'))) &&
          (await dialog
            .getByText('Enter an email address')
            .getAttribute('data-said')) === null
      );
      await dialog.getByLabel('Email').fill('sam@pinecove.example');
      await dialog.getByText('Only the ones I pick').click();
      for (const system of ['Dashboard', 'REST API', 'Webhook delivery'])
        await dialog.getByText(system, { exact: true }).click();
      await send.click();
      record(
        'so is picking no system at all',
        await shows(dialog.getByText('Pick at least one system'))
      );
      await dialog.getByText('Docs', { exact: true }).click();
      await send.click();
      record(
        'a good answer is confirmed',
        await shows(dialog.getByText('sent a link to sam@pinecove.example'))
      );
      await page.goBack();
      await dialog.waitFor({ state: 'hidden' });
      record('Back closes it', !page.url().includes('subscribe'), page.url());
      await page
        .getByRole('navigation', { name: 'Status' })
        .getByRole('link', { name: 'Subscribe' })
        .click();
      record('and it opens on the form again', await shows(send));
      await dialog.getByRole('tab', { name: 'Webhook' }).click();
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await dialog.waitFor({ state: 'hidden' });
      await page.goto(`${base}history`);
      await page
        .getByRole('navigation', { name: 'Status' })
        .getByRole('link', { name: 'Subscribe' })
        .click();
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await dialog.waitFor({ state: 'hidden' });
      await page.goBack();
      record(
        'Back after Cancel leaves the page, rather than showing it again',
        !page.url().includes('history'),
        page.url()
      );
      await page.goto(`${base}?subscribe=rss`);
      record(
        'the address opens the tab it names',
        await shows(dialog.getByRole('button', { name: 'Copy feed address' }))
      );
      await dialog.getByRole('button', { name: 'Close' }).last().click();
      await dialog.waitFor({ state: 'hidden' });
      record(
        'and closing it stays on the page',
        page.url() === base,
        page.url()
      );
      await page.close();
    }

    if (scenarios.includes('calendar')) {
      const record = recorder('calendar');
      const page = await open('');
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /calendar/i }).click(),
      ]);
      const text = await readFile(await file.path(), 'utf8');
      const words = text.match(/^DESCRIPTION:(.*)$/m)?.[1] ?? '';
      record(
        'the planned work saves as a file, its commas escaped',
        words.includes('\\,') && !/(^|[^\\]),/.test(words),
        words
      );
      await page.close();
    }

    if (scenarios.includes('history')) {
      const record = recorder('history');
      const page = await open('history');
      const slow = page.getByText('Slow sign-in through SSO for some teams');
      record('every month is listed', await shows(slow));
      await page.getByRole('combobox', { name: 'System' }).selectOption('api');
      await slow.waitFor({ state: 'detached' });
      record(
        'the filter keeps the picked system alone',
        await shows(page.getByText('Errors on some REST API requests'))
      );
      record(
        'and says so in a month with nothing for it',
        await shows(page.getByText('Nothing for this system this month.'))
      );
      await page.close();
    }

    if (scenarios.includes('back')) {
      const record = recorder('back');
      const page = await open('history');
      const go = async (path, title) => {
        // Clicked in the page, since the mouse would scroll to the link first.
        await page
          .locator(`a[href="${path}"]`)
          .first()
          .evaluate(link => link.click());
        await page.getByRole('heading', { level: 1, name: title }).waitFor();
      };
      const history = await page.getByRole('heading', { level: 1 }).innerText();
      await page.locator('a[href="/incidents/7Q2K"]').first().waitFor();
      await go('/incidents/7Q2K', /\S/);
      await page.waitForURL('**/incidents/7Q2K');
      const incident = await page
        .getByRole('heading', { level: 1 })
        .innerText();
      // The trail's own link to the page it's on, a plain `#main`.
      await page
        .locator('a[href="#main"]')
        .first()
        .evaluate(link => link.click());
      await page.waitForURL('**#main');
      // The page goes to the section a moment after its address does.
      await page.waitForTimeout(200);
      const down = await page.evaluate(() => {
        window.scrollTo(0, 150);
        return window.scrollY;
      });
      await page.waitForTimeout(200);
      await go('/history', history);
      await page.goBack();
      await page.getByRole('heading', { level: 1, name: incident }).waitFor();
      const drawn = () =>
        page.evaluate(
          () =>
            new Promise(done =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => done(window.scrollY))
              )
            )
        );
      const back = await drawn();
      record(
        'Back returns to where the page was',
        down === 150 && Math.abs(back - down) <= 1,
        `${back}`
      );
      // The page the tab opened at keeps its own place, which is its top.
      await page.goBack();
      await page.goBack();
      await page.getByRole('heading', { level: 1, name: history }).waitFor();
      const top = await drawn();
      record('and the page the tab opened at to its own', top === 0, `${top}`);
      // The trail's link again, on a page it reached before and left at 150.
      const trail = page.locator('a[href="#main"]').first();
      const follow = async () => {
        await trail.evaluate(link => link.click());
        await page.waitForURL('**#main');
        await page.waitForTimeout(200);
        return drawn();
      };
      const first = await follow();
      await page.evaluate(() => window.scrollTo(0, 150));
      await page.waitForTimeout(200);
      await page.goBack();
      await page.waitForURL('**/history');
      const again = await follow();
      record(
        'a link to a section goes there each time',
        first !== 150 && again === first,
        `${first}, ${again}`
      );
      await page.close();
    }

    if (scenarios.includes('errors')) {
      const record = recorder('errors');
      let page = await open('no/such/page');
      record(
        'an address no route knows gets the 404 page',
        await shows(
          page.getByRole('heading', { name: 'This page drifted out of range' })
        )
      );
      record(
        'with no way back offered to a tab that opened on it',
        (await page.getByRole('button', { name: 'Go back' }).count()) === 0
      );
      await page.getByLabel('Search these pages').fill('history');
      const lost = await open('incidents/none');
      record(
        'so does an incident there is no record of',
        await shows(
          lost.getByRole('heading', { name: 'This page drifted out of range' })
        )
      );
      await lost.close();
      await page
        .getByRole('link', { name: 'Planned maintenance' })
        .waitFor({ state: 'detached' });
      record(
        'its search narrows the places',
        await shows(page.getByRole('link', { name: 'Incident history' }))
      );
      await page.close();

      page = await open('errors/403');
      await page.getByRole('button', { name: 'Request access' }).click();
      record(
        'a request for access is confirmed',
        await shows(page.getByText('Nadia and Theo have your request'))
      );
      record(
        'and its button keeps the focus',
        await page.evaluate(() =>
          document.activeElement?.textContent.includes('Request sent')
        )
      );
      await page.close();

      page = await open('errors/500');
      await page.getByRole('button', { name: 'Try again' }).click();
      record(
        'a retry says it failed again',
        await shows(page.getByText('Still failing after one more try'))
      );
      await page.close();

      page = await open('errors/maintenance', { clock: true });
      const timer = page.getByRole('timer');
      const before = await timer.innerText();
      await page.clock.runFor(2000);
      record(
        'the countdown ticks',
        (await timer.innerText()) !== before,
        before.replace(/\s+/g, ' ')
      );
      await page.clock.fastForward('40:00');
      record(
        'and gives way to words once its time is up',
        await shows(page.getByText('Any moment now'))
      );
      await page.close();

      page = await open('errors/offline', { clock: true });
      for (let second = 0; second < 12; second++) await page.clock.runFor(1000);
      record(
        'the offline page tries on its own when its wait is up',
        await shows(page.getByRole('status').getByText('Trying now'))
      );
      await page.clock.runFor(1500);
      record(
        'then waits again',
        await shows(page.getByText('Still offline. Trying again'))
      );
      await page.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      for (const path of PAGES) {
        const page = await open(path, { width: 390 });
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        record(
          `/${path} does not pan sideways`,
          scroll <= client,
          `${scroll} / ${client}`
        );
        await page.close();
      }
    }

    // Each browser restores a page's place in its own way, so each is tried.
    if (scenarios.includes('back-after-a-section-link')) {
      const record = recorder('back-after-a-section-link');
      for (const type of ['chromium', 'firefox', 'webkit']) {
        const other = await playwright[type].launch();
        try {
          const page = await other.newPage({
            viewport: { width: 1000, height: 400 },
            reducedMotion: 'reduce',
          });
          /** Checks the window comes to `y` and is still there a moment later. */
          const isAt = async (step, y) => {
            const at = () => page.evaluate(() => window.scrollY);
            const near = async () => Math.abs((await at()) - y) <= 2;
            for (let i = 0; i < 100 && !(await near()); i++)
              await page.waitForTimeout(50);
            await page.waitForTimeout(300);
            record(`${step} in ${type}`, await near(), `${await at()} / ${y}`);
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
            await page.waitForURL(url => url.href.endsWith(address));
            // Some browsers go to the section a moment after the address changes.
            await page.waitForTimeout(300);
          };
          await page.goto(new URL('history', base).href);
          await page.locator('a[href="#main"]').first().waitFor();
          await leaveAt('the page scrolls', 150);
          await press('a[href="#main"]', '#main');
          await leaveAt('and so does its section', 500);
          await page.goBack();
          await isAt('Back returns to where the link was followed', 150);
          await page.goForward();
          await isAt('and Forward to where the section was left', 500);
          await page.close();
        } finally {
          await other.close();
        }
      }
    }
  } catch (error) {
    results.push({
      scenario: 'run',
      step: 'a step threw',
      ok: false,
      detail: String(error?.message ?? error),
    });
    log(`FAIL a step threw :: ${error?.message ?? error}`);
  } finally {
    await browser.close();
  }
  return results;
}
