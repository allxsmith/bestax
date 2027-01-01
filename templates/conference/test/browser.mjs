/**
 * Drives Glasspier's pages in a browser: the checkout from its mistakes to
 * the ticket, a workshop bought alone, the saved schedule, the speakers'
 * search, the call for proposals, every page's width on a phone, and Back
 * after a link to a section, in three browsers.
 * `pnpm --filter @allxsmith/bestax-docs browser-test conference` runs it
 * against a build of the template's project.
 */
/* global document, window */
import { readFile } from 'node:fs/promises';

const SCENARIOS = [
  'checkout',
  'workshop',
  'schedule',
  'speakers',
  'proposal',
  'venue',
  'phone',
  'section-link',
];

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
  // The box itself is hidden under the drawn one, so click its label, at the
  // start, clear of any link in its words.
  const tick = (page, name) =>
    page
      .locator('label')
      .filter({ has: page.getByRole('checkbox', { name }) })
      .click({ position: { x: 8, y: 10 } });
  // Whether an element comes to match, rather than whether it does already.
  const shows = locator =>
    locator
      .first()
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );

  // Whether `field`, emptied once the list of what to fix has gone, is marked
  // wrong with no list coming back.
  const quiet = async (page, field) => {
    const list = page.getByRole('alert');
    await list.waitFor({ state: 'detached', timeout: 5000 });
    await field.fill('');
    await page.locator('input:focus[aria-invalid="true"]').waitFor();
    return (await list.count()) === 0;
  };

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
      const gap = await page.evaluate(() => {
        const list = document.querySelector('[role="alert"]');
        const message = list?.querySelector('.message');
        const next = list?.nextElementSibling;
        return message && next
          ? next.getBoundingClientRect().top -
              message.getBoundingClientRect().bottom
          : 0;
      });
      record('the list stands clear of the card below it', gap >= 16, `${gap}`);
      await page.getByLabel('Full name').fill('Maya Lindgren');
      await page
        .getByLabel('Email', { exact: true })
        .fill('maya@larchway.example');
      await page.getByLabel('Card number').fill('0000 0000 0000 0002');
      await page.getByLabel('Expires').fill('12/30');
      await page.getByLabel('Security code').fill('123');
      await tick(page, /code of conduct/);
      record(
        'a field emptied after the try says so without the list',
        await quiet(page, page.getByLabel('Full name'))
      );
      await page.getByLabel('Full name').fill('Maya Lindgren');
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
      const place =
        (await readFile(await file.path(), 'utf8')).match(
          /^LOCATION:(.*)$/m
        )?.[1] ?? '';
      record(
        'with the commas in the address escaped',
        place.includes('\\,') && !/(^|[^\\]),/.test(place),
        place
      );
      await page.close();
    }

    if (scenarios.includes('workshop')) {
      const record = recorder('workshop');
      const page = await open(
        'tickets/checkout?workshop=profiling-on-a-slow-phone'
      );
      const current = page.locator('[aria-current="step"]');
      record(
        'a workshop alone gets the order past its tickets',
        (await current.innerText()).includes('Attendees'),
        await current.innerText()
      );
      const card = name => page.getByRole('checkbox', { name });
      await tick(page, /Accessible components/);
      record(
        'one person can’t add another at the same time',
        await card(/Design tokens/).isDisabled()
      );
      await page.getByLabel('Early bird').fill('2');
      record('and two people can', await card(/Design tokens/).isEnabled());
      await tick(page, /Design tokens/);
      await page.getByLabel('Early bird').fill('0');
      await page.getByRole('button', { name: /^Pay/ }).click();
      record(
        'fewer tickets with both picked is a thing to fix',
        await shows(page.getByText('run at the same time').first())
      );
      await tick(page, /Design tokens/);
      await tick(page, /Accessible components/);
      await page.getByLabel('Full name').fill('Maya Lindgren');
      await page
        .getByLabel('Email', { exact: true })
        .fill('maya@larchway.example');
      await page.getByLabel('Card number').fill('0000 0000 0000 0000');
      await page.getByLabel('Expires').fill('12/30');
      await page.getByLabel('Security code').fill('123');
      await tick(page, /code of conduct/);
      await page.getByRole('button', { name: /^Pay/ }).click();
      record(
        'a workshop bought alone names the workshop',
        await shows(page.getByText('Profiling on a slow phone'))
      );
      record(
        'and not the days it does not cover',
        (await page.getByText('8:30 AM both days').count()) === 0
      );
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Add to calendar' }).click(),
      ]);
      const text = await readFile(await file.path(), 'utf8');
      record(
        'its calendar file holds the workshop alone',
        text.includes('DTSTART:20270616T123000Z') && !text.includes('20270617')
      );
      await page.close();
    }

    if (scenarios.includes('schedule')) {
      const record = recorder('schedule');
      const page = await open('schedule');
      // A time that outgrows its column runs under the talk beside it.
      const room = await page.locator('.timetable-time').evaluateAll(cells =>
        cells.map(cell => {
          const words = document.createRange();
          words.selectNodeContents(cell);
          return (
            cell.getBoundingClientRect().right -
            words.getBoundingClientRect().right
          );
        })
      );
      record(
        'the times fit their column',
        room.length > 5 && Math.min(...room) >= 6,
        `${Math.min(...room)}px to spare`
      );
      // Some talks start out saved, so pick one that isn't.
      const save = page
        .getByRole('button', { name: /^Save “/, pressed: false })
        .first();
      const name = await save.getAttribute('aria-label');
      await save.click();
      const saved = page.getByRole('button', { name, pressed: true });
      record('a talk can be saved', await shows(saved), name);
      await page.reload();
      record('and stays saved after a reload', await shows(saved));
      // A little way down, with the filters still in view.
      const track = page.getByRole('button', { name: 'Design', exact: true });
      await page.setViewportSize({ width: 1280, height: 600 });
      await track.evaluate(button =>
        window.scrollBy(0, button.getBoundingClientRect().top - 200)
      );
      const before = await page.evaluate(() => window.scrollY);
      await track.click();
      await page.waitForURL(/track=design/);
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => window.scrollY);
      record(
        'a track narrows the talks and leaves the page where it was',
        before > 0 && after === before,
        `${before} / ${after}`
      );
      await page.getByLabel('Search talks or speakers').fill('zzzz');
      record(
        'a search with no match leaves no talks',
        (await page.getByRole('button', { name: /^Save “/ }).count()) === 0
      );
      await page.close();
    }

    if (scenarios.includes('speakers')) {
      const record = recorder('speakers');
      const page = await open('speakers');
      await page.getByLabel(/^Search by name/).fill('Amara');
      record(
        'a search finds a keynote speaker too',
        (await shows(page.getByText('Showing 1 of'))) &&
          (await page.getByText('No speakers match').count()) === 0
      );
      await page.close();
    }

    if (scenarios.includes('proposal')) {
      const record = recorder('proposal');
      const page = await open('speak');
      const send = page.getByRole('button', { name: 'Send proposal' });
      await send.click();
      const sent = page.getByText('Thanks, Leilani');
      record(
        'an empty proposal is not sent, and the page says so',
        await shows(page.getByText('sent yet'))
      );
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
      await tick(page, /may publish/);
      record(
        'a field emptied after the send says so without the list',
        await quiet(page, page.getByLabel('Name', { exact: true }))
      );
      await page.getByLabel('Name', { exact: true }).fill('Leilani Kahale');
      await send.click();
      record('a full one is', await shows(sent));
      await page.close();
    }

    if (scenarios.includes('venue')) {
      const record = recorder('venue');
      const page = await open('venue');
      // Someone who speaks to the page says the words they see.
      const seen = await page.locator('main').getByText('Copy code').count();
      const named = await page
        .getByRole('button', { name: /^Copy code for \w/ })
        .count();
      record(
        'each hotel button is named by the words it shows',
        seen > 0 && named === seen,
        `${named} of ${seen}`
      );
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
      // The choices drawn as cards run the width of the form.
      for (const [path, card] of [
        ['speak', '.radio-card'],
        ['tickets/checkout', '.checkbox-card'],
      ]) {
        const page = await open(path, 390);
        const widths = await page.locator(card).evaluateAll(cards =>
          cards.map(el => {
            const field = el.closest('.field');
            return [
              Math.round(el.getBoundingClientRect().width),
              Math.round(field.getBoundingClientRect().width),
            ];
          })
        );
        record(
          `/${path} draws its choices as wide as the form`,
          widths.length > 1 && widths.every(([w, f]) => f - w <= 1),
          JSON.stringify(widths)
        );
        await page.close();
      }
      const page = await open('tickets', 390);
      record(
        'the team ticket has a comma in its price',
        await shows(page.getByText('$2,200'))
      );
      await page.close();
    }
    if (scenarios.includes('section-link')) {
      const record = recorder('section-link');
      // On the page a tab opened at, a link to a section once took the page's
      // own place. Each browser restores a place in its own way, so each is
      // tried.
      for (const type of ['chromium', 'firefox', 'webkit']) {
        const own = await playwright[type].launch();
        try {
          const page = await own.newPage({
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
            record(
              `${step} in ${type}`,
              await near(),
              `${await at()}, for ${y}`
            );
          };
          const leaveAt = async (step, y) => {
            await page.evaluate(top => window.scrollTo(0, top), y);
            await isAt(step, y);
          };
          await page.goto(`${base}speakers`);
          const link = page.locator('a[href="#main"]').first();
          await link.waitFor();
          await leaveAt('the page scrolls', 150);
          // Pressed where it is, since a mouse would scroll to it first.
          await link.evaluate(node => node.click());
          await page.waitForURL(url => url.hash === '#main');
          // Some browsers go to the section a moment after the address changes.
          await page.waitForTimeout(300);
          await leaveAt('and so does its section', 500);
          await page.goBack();
          await isAt('Back returns to where the link was followed', 150);
          await page.goForward();
          await isAt('and Forward to where the section was left', 500);
          await page.close();
        } finally {
          await own.close();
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
