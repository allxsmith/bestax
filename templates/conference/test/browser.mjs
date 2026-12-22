/**
 * Drives Glasspier's pages in a browser: the checkout from its mistakes to
 * the ticket, the saved schedule, the call for proposals, and every page's
 * width on a phone. `pnpm --filter @allxsmith/bestax-docs browser-test
 * conference` runs it against a build of the template's project.
 */
const SCENARIOS = ['checkout', 'schedule', 'proposal', 'phone'];

const PAGES = [
  '',
  'schedule',
  'schedule/tokens-all-the-way-down',
  'speakers',
  'speakers/amara-okafor',
  'tickets',
  'tickets/checkout',
  'tickets/confirmed',
  'venue',
  'speak',
  'conduct',
  'no/such/page',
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
  const open = async (path, width = 1280) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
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
    if (scenarios.includes('checkout')) {
      const record = recorder('checkout');
      const page = await open('tickets/checkout');
      const pay = page.getByRole('button', { name: /^Pay/ });
      await pay.click();
      record(
        'an empty form lists what to fix, and the list takes the focus',
        await shows(page.locator('[role="alert"]:focus'))
      );
      await page.getByLabel('Full name').fill('Maya Lindgren');
      await page
        .getByLabel('Email', { exact: true })
        .fill('maya@larchway.example');
      await page.getByLabel('Card number').fill('0000 0000 0000 0002');
      await page.getByLabel('Expires').fill('12/30');
      await page.getByLabel('Security code').fill('123');
      await page.getByRole('checkbox', { name: /code of conduct/ }).check();
      const full = await pay.innerText();
      await page.getByLabel('Discount code').fill('glass10');
      await page.getByRole('button', { name: 'Apply' }).click();
      const less = await pay.innerText();
      record('a discount code lowers the total', less !== full, less);
      await pay.click();
      record(
        'the declined test card says so',
        await shows(page.getByText('The card was declined'))
      );
      await page.getByLabel('Card number').fill('0000 0000 0000 0010');
      await pay.click();
      record(
        'the card that needs a check asks for one',
        await shows(page.getByText('wants to check'))
      );
      await page.getByLabel('Card number').fill('0000 0000 0000 0000');
      await pay.click();
      record(
        'the approved card reaches the ticket, in the name given',
        (await shows(page.getByText('coming to Glasspier'))) &&
          (await shows(page.getByText('Maya Lindgren')))
      );
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Add to calendar' }).click(),
      ]);
      record(
        'and saves a calendar file',
        file.suggestedFilename() === 'glasspier-2027.ics',
        file.suggestedFilename()
      );
      await page.close();
    }

    if (scenarios.includes('schedule')) {
      const record = recorder('schedule');
      const page = await open('schedule');
      const save = page.getByRole('button', { name: /^Save “/ }).first();
      const name = await save.getAttribute('aria-label');
      await save.click();
      const saved = page.getByRole('button', { name, pressed: true });
      record('a talk can be saved', await shows(saved), name);
      await page.reload();
      record('and stays saved after a reload', await shows(saved));
      await page.getByLabel('Search talks or speakers').fill('zzzz');
      record(
        'a search with no match leaves no talks',
        (await page.getByRole('button', { name: /^Save “/ }).count()) === 0
      );
      await page.close();
    }

    if (scenarios.includes('proposal')) {
      const record = recorder('proposal');
      const page = await open('speak');
      const send = page.getByRole('button', { name: 'Send proposal' });
      await send.click();
      const sent = page.getByText('Your proposal is');
      record('an empty proposal is not sent', (await sent.count()) === 0);
      await page.getByLabel('Name', { exact: true }).fill('Leilani Kahale');
      await page
        .getByLabel('Email', { exact: true })
        .fill('leilani@ottermere.example');
      await page.locator('#cfp-title').fill('What the tab key taught me');
      await page
        .locator('#cfp-abstract')
        .fill(
          'A year of fixing focus order in a product nobody had tabbed through. '.repeat(
            6
          )
        );
      await page.getByRole('checkbox', { name: /may publish/ }).check();
      await send.click();
      record('a full one is', await shows(sent));
      await page.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      for (const path of PAGES) {
        const page = await open(path, 390);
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
