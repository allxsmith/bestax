/**
 * The newsletter sign-up, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:newsletter`):
 *
 *   join     a half address is refused in words, said aloud each time, and the
 *            field takes focus; a failure keeps the address; a whole one is
 *            thanked, and the thank-you takes the focus
 *   widths   nothing widens the page, refused or thanked
 *
 * Each runs on both layouts. The runner hands in
 * Playwright and the build, so this file imports nothing.
 */
/* global document, MutationObserver */

export const SCENARIOS = ['join', 'widths'];
const LOOKS = ['card', 'row'];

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
    const page = await context.newPage();
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  /** One look's form: its field, its button and what a screen reader is told. */
  const parts = (page, look) => {
    const form = page.getByTestId(look);
    return {
      form,
      field: form.getByRole('textbox'),
      button: form.getByRole('button'),
      wrong: form.locator('form p:visible', { hasText: 'Add an address' }),
    };
  };
  /** What the page adds to a live region once `act` has run. */
  const spoken = async (form, act) => {
    await form.evaluate(node => {
      node.heard = [];
      node.watcher?.disconnect();
      node.watcher = new MutationObserver(changes => {
        for (const { addedNodes } of changes)
          for (const added of addedNodes)
            if (added.parentElement?.closest('[role="status"], [aria-live]'))
              node.heard.push(added.textContent);
      });
      node.watcher.observe(node, { childList: true, subtree: true });
    });
    await act();
    // The region writes a moment after the refusal, so wait for the words. If
    // none come, nothing was said, and the step that asked fails.
    await form
      .page()
      .waitForFunction(
        node => node.heard.length > 0,
        await form.elementHandle(),
        {
          timeout: 5000,
        }
      )
      .catch(() => {});
    return form.evaluate(node => node.heard);
  };

  try {
    if (scenarios.includes('join')) {
      const record = recorder('join');
      const page = await open();
      for (const look of LOOKS) {
        const { form, field, button, wrong } = parts(page, look);
        await field.fill('ana@reyes@example.com');
        const first = await spoken(form, () => button.click());
        await wrong.waitFor();
        record(
          `${look}: a half address is refused aloud`,
          first.some(words => words.includes('Add an address')),
          first.join(' | ')
        );
        record(
          `${look}: the field is marked, described by the words, and has focus`,
          await field.evaluate(
            el =>
              el.getAttribute('aria-invalid') === 'true' &&
              (el.getAttribute('aria-describedby') ?? '')
                .split(' ')
                .some(id =>
                  document
                    .getElementById(id)
                    ?.textContent.includes('Add an address')
                ) &&
              document.activeElement === el
          )
        );
        const again = await spoken(form, () => field.press('Enter'));
        record(
          `${look}: refused again, it is said again`,
          again.some(words => words.includes('Add an address')),
          again.join(' | ')
        );
        await field.fill('error@example.com');
        record(`${look}: typing takes the words away`, !(await wrong.count()));

        await button.click();
        await form.locator('p:visible', { hasText: 'didn’t go' }).waitFor();
        record(
          `${look}: a failure keeps the address`,
          (await field.inputValue()) === 'error@example.com'
        );

        await field.fill('  ana@example.com ');
        await field.press('Enter');
        const thanks = form.getByRole('status').filter({ hasText: 'You’re' });
        await thanks.waitFor();
        record(
          `${look}: the thank-you takes the form's place and the focus`,
          (await form.locator('form').count()) === 0 &&
            (await thanks.evaluate(el => el.contains(document.activeElement)))
        );
      }
      record(
        'the address is thanked without the spaces round it',
        (await page.getByText('goes to ana@example.com.').count()) === 1
      );
      await page.context().close();
    }

    if (scenarios.includes('widths')) {
      const record = recorder('widths');
      for (const width of [320, 390, 1280]) {
        const page = await open(width);
        const pan = () =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth
          );
        for (const look of LOOKS) {
          const { field } = parts(page, look);
          await field.press('Enter');
        }
        const refused = await pan();
        record(`refused, nothing pans at ${width}`, refused <= 0, `${refused}`);
        for (const look of LOOKS) {
          const { form, field } = parts(page, look);
          await field.fill(`${'a-very-long-name-'.repeat(4)}@example.com`);
          await field.press('Enter');
          await form
            .getByRole('status')
            .filter({ hasText: 'You’re' })
            .waitFor();
        }
        const thanked = await pan();
        record(`thanked, nothing pans at ${width}`, thanked <= 0, `${thanked}`);
        await page.context().close();
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
