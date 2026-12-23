/**
 * The waitlist, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:waitlist`):
 *
 *   join     a half address is refused in words and takes focus, one in line
 *            is told so in a status, a failure says so, and a new one joins
 *   invite   the link copies as shown, and the steps count the friends
 *   widths   the form stacks on a phone and shares a row from a tablet up,
 *            and nothing widens the page
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['join', 'invite', 'widths'];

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
  const open = async (width = 1280) => {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
    });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
      origin: new URL(url).origin,
    });
    const page = await context.newPage();
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  const join = async (page, email) => {
    await page.getByLabel('Your email').fill(email);
    await page.getByRole('button', { name: 'Join the waitlist' }).click();
  };
  const pans = page =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );

  try {
    if (scenarios.includes('join')) {
      const record = recorder('join');
      const page = await open();
      const input = page.getByLabel('Your email');
      const problem = page.getByRole('alert');

      await join(page, 'ana@reyes@example.com');
      record(
        'an address with two @ signs is refused',
        (await problem.innerText()).includes('whole email address')
      );
      await join(page, 'ana@example');
      record(
        'a half address is refused in words',
        (await problem.innerText()).includes('whole email address')
      );
      record(
        'the field is marked, described by them, and has focus',
        await input.evaluate(
          el =>
            el.getAttribute('aria-invalid') === 'true' &&
            document
              .getElementById(el.getAttribute('aria-describedby'))
              ?.textContent.includes('whole email address') &&
            document.activeElement === el
        )
      );
      // The same refusal is a new line, or a screen reader says it once only.
      await problem.evaluate(el => {
        el.dataset.said = 'yes';
      });
      await input.press('Enter');
      record(
        'refused again, it is said again',
        (await problem.isVisible()) &&
          (await problem.getAttribute('data-said')) === null
      );
      await input.press('End');
      await input.pressSequentially('.com');
      record('typing takes them away', (await problem.count()) === 0);

      await page.getByRole('button', { name: 'Join the waitlist' }).click();
      const status = page.getByRole('status');
      await status.getByText('You’re already in line').waitFor();
      record(
        'an address in line is told so, by name',
        (await status.innerText()).includes('ana@example.com')
      );

      await join(page, 'error@example.com');
      await problem.waitFor();
      record(
        'a failure says so and keeps the address',
        (await problem.innerText()).includes('didn’t go through') &&
          (await input.inputValue()) === 'error@example.com'
      );

      await join(page, '  ines@example.com ');
      await page.getByText('You’re in line as ines@example.com.').waitFor();
      record('a new address joins, without the spaces round it', true);
      await page.context().close();
    }

    if (scenarios.includes('invite')) {
      const record = recorder('invite');
      const page = await open();
      await join(page, 'ines@example.com');
      const link = page.getByLabel('Your invite link');
      await link.waitFor();
      await page.getByRole('button', { name: 'Copy' }).click();
      await page
        .getByRole('status')
        .filter({ hasText: 'Copied to the clipboard' })
        .waitFor({ state: 'attached' });
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      record(
        'the button copies the link as shown',
        copied === (await link.inputValue()),
        copied
      );
      record(
        'the steps say how many friends have joined',
        (await page.getByLabel('1 of 3 friends have joined').count()) === 1
      );
      await page.context().close();
    }

    if (scenarios.includes('widths')) {
      const record = recorder('widths');
      for (const width of [320, 390, 1280]) {
        const page = await open(width);
        const [input, button] = await Promise.all([
          page.getByLabel('Your email').boundingBox(),
          page.getByRole('button', { name: 'Join the waitlist' }).boundingBox(),
        ]);
        record(
          width > 768
            ? `the form shares a row at ${width}`
            : `the form stacks at ${width}`,
          width > 768
            ? input.x + input.width <= button.x
            : input.y + input.height <= button.y
        );
        await join(page, `${'a-very-long-name-'.repeat(4)}@example.com`);
        await page.getByLabel('Your invite link').waitFor();
        const over = await pans(page);
        record(`the page doesn't pan at ${width}`, over <= 0, `${over}`);
        await page.context().close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
