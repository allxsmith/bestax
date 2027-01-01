/**
 * The inquiry form's parts, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:inquiry-form`):
 *
 *   summary  a failed send shows the summary, which takes focus, is an alert
 *            and counts what is wrong, and each line moves focus to its field
 *   fixed    fixing one problem and sending again leaves the other, and the
 *            summary takes focus again
 *   sent     a good send swaps the form for the sent card, which takes focus,
 *            is named by its heading and lists what happens next
 *   fits     nothing pans sideways, with the summary showing, on a phone
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, requestAnimationFrame */

export const SCENARIOS = ['summary', 'fixed', 'sent', 'fits'];

// The summary takes focus a frame after it shows.
const takesFocus = alert =>
  alert.evaluate(
    node =>
      new Promise(done =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => done(node === document.activeElement))
        )
      )
  );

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
  const browser = await playwright.chromium.launch();
  const open = async (width, colorScheme = 'light') => {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      colorScheme,
    });
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  try {
    const send = page => page.getByRole('button', { name: 'Send request' });
    if (scenarios.includes('summary')) {
      const record = recorder('summary');
      const page = await open(1280);
      record(
        'no summary before a send',
        (await page.getByRole('alert').count()) === 0
      );
      await send(page).click();
      const alert = page.getByRole('alert');
      await alert.waitFor();
      record('the summary takes focus', await takesFocus(alert));
      const text = await alert.innerText();
      record('it counts what is wrong', /Two things need a look/.test(text));
      await alert
        .getByRole('link', { name: 'Enter your email address' })
        .click();
      record(
        'a line moves focus to its field',
        await page.evaluate(() => document.activeElement?.id === 'email')
      );
      await page.getByLabel('Your name').fill('Jordan Ellis');
      for (const email of ['jordan@ellis@mail.example', 'jordan@']) {
        await page.getByLabel('Email').fill(email);
        await send(page).click();
        record(
          `${email} is no email address`,
          (await alert.count()) === 1 &&
            /Enter your email address/.test(await alert.innerText())
        );
      }
      await page.close();
    }
    if (scenarios.includes('fixed')) {
      const record = recorder('fixed');
      const page = await open(1280);
      await send(page).click();
      await page.getByLabel('Your name').fill('Jordan Ellis');
      await send(page).click();
      const text = await page.getByRole('alert').innerText();
      record(
        'one problem is left, and said as one',
        /One thing needs a look/.test(text) &&
          (await page.getByRole('alert').getByRole('link').count()) === 1,
        text.replace(/\s+/g, ' ')
      );
      await page.getByLabel('Your name').focus();
      await send(page).click();
      record(
        'a send that fails again takes focus back to the summary',
        await takesFocus(page.getByRole('alert'))
      );
      await page.close();
    }
    if (scenarios.includes('sent')) {
      const record = recorder('sent');
      const page = await open(1280);
      await page.getByLabel('Your name').fill('Jordan Ellis');
      await page.getByLabel('Email').fill('jordan@mail.example');
      await send(page).click();
      const card = page.getByRole('group', { name: 'Request sent' });
      await card.waitFor();
      record(
        'the sent card takes focus',
        await card.evaluate(node => node === document.activeElement)
      );
      record(
        "its heading is the page's first",
        (await page.getByRole('heading', { level: 1 }).innerText()) ===
          'Request sent'
      );
      const steps = await card.getByRole('listitem').count();
      record('it lists what happens next', steps === 3, `${steps}`);
      record('the form is gone', (await send(page).count()) === 0);
      await card.getByRole('button', { name: 'Send another' }).click();
      record(
        'Send another brings the form back, with focus in its first field',
        await page
          .getByLabel('Your name')
          .evaluate(node => node === document.activeElement)
      );
      await page.close();
      const own = await browser.newPage();
      await own.goto(`${url}#sent`);
      await own.getByRole('group', { name: 'Request sent' }).waitFor();
      record(
        'opened as a page of its own, it leaves focus alone',
        await own.evaluate(() => document.activeElement === document.body)
      );
      await own.getByRole('button', { name: 'Send another' }).click();
      await own.getByLabel('Your name').fill('Jordan Ellis');
      await own.getByLabel('Email').fill('jordan@mail.example');
      await send(own).click();
      const next = own.getByRole('group', { name: 'Request sent' });
      await next.waitFor();
      record(
        'and takes it once the form is sent from there',
        await next.evaluate(node => node === document.activeElement)
      );
      await own.close();
    }
    if (scenarios.includes('fits')) {
      const record = recorder('fits');
      for (const width of [320, 390]) {
        const page = await open(width);
        await send(page).click();
        await page.getByRole('alert').waitFor();
        const over = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        record(`nothing pans sideways at ${width}`, over <= 0, `${over}px`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
