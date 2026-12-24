/**
 * Drives Switchyard's pages in a browser: a class booked and given up, a full
 * class's waitlist, the timetable's filters and weeks, links to classes that
 * can't be booked and pages gone back to, a membership joined from its
 * mistakes to the welcome, a message to the desk, the week's classes in the
 * dark scheme, and every page's width on a phone. The clock stands at a Wednesday morning, so the week is the same on
 * every run.
 * `pnpm --filter @allxsmith/bestax-docs browser-test gym` runs it against a
 * build of the template's project.
 */
/* global document, getComputedStyle, requestAnimationFrame, window */
import { readFile } from 'node:fs/promises';

const SCENARIOS = [
  'booking',
  'waitlist',
  'filters',
  'edges',
  'phone-days',
  'join',
  'visit',
  'menu',
  'dark',
  'spoken',
  'clock',
  'lost',
  'widths',
  'back-after-a-section-link',
];

/** Wednesday, December 16, 2026, 11:40 AM. */
const NOW = new Date(2026, 11, 16, 11, 40);

const PAGES = [
  '',
  'timetable',
  'classes',
  'memberships',
  'coaches',
  'join',
  'join/welcome',
  'visit',
  'no/such/page',
];

/** Presses a plain link to a section, as a visitor does. */
const pressLink = (page, hash) =>
  page.evaluate(to => {
    const link = document.createElement('a');
    link.href = to;
    document.querySelector('main').append(link);
    link.click();
    link.remove();
  }, hash);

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
  const open = async (path, width = 1280, height = 900) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.clock.setFixedTime(NOW);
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
  const gone = locator =>
    locator
      .first()
      .waitFor({ state: 'detached', timeout: 5000 })
      .then(
        () => true,
        () => false
      );
  // The box itself is hidden under the drawn one, so click its label.
  const check = (page, name) =>
    page
      .locator('label')
      .filter({ has: page.getByRole('checkbox', { name }) })
      .click({ position: { x: 8, y: 10 } });
  const tiles = page => page.locator('table').getByRole('button');

  try {
    if (scenarios.includes('booking')) {
      const record = recorder('booking');
      const page = await open('');
      record(
        'the home page lists what is left of today',
        await shows(page.getByText('Today, Wednesday, December 16'))
      );
      await page
        .getByRole('link', { name: 'Book Boxing Basics, 5:30 PM' })
        .click();
      const dialog = page.getByRole('dialog');
      record(
        'its button opens the class on the timetable',
        (await shows(dialog.getByText('8 of 12 spots taken'))) &&
          page.url().includes('/timetable?class=')
      );
      await dialog.getByRole('button', { name: 'Book my spot' }).click();
      record(
        'an empty form marks its fields and takes the focus to the first',
        (await dialog.getByLabel('Name').getAttribute('aria-invalid')) ===
          'true' &&
          (await dialog
            .getByLabel('Name')
            .evaluate(field => field === document.activeElement))
      );
      // Enter leaves the focus where it was, so only a status can say it.
      await dialog.getByLabel('Name').press('Enter');
      record(
        'sent with Enter, it says what is wrong',
        await shows(
          dialog.getByRole('status').filter({ hasText: 'Enter your name' })
        )
      );
      await dialog.getByLabel('Name').fill('Sam Rivera');
      await dialog.getByLabel('Email').fill('sam.rivera@example.com');
      await check(page, /first class/);
      await dialog.getByRole('button', { name: 'Book my spot' }).click();
      record(
        'the class is booked, with when to arrive',
        (await shows(dialog.getByText('You’re booked'))) &&
          (await shows(dialog.getByText('Arrive by 5:20 PM')))
      );
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        dialog.getByRole('button', { name: 'Add to calendar' }).click(),
      ]);
      const saved = await readFile(await file.path(), 'utf8');
      record(
        'and saves a calendar file',
        file.suggestedFilename() === 'switchyard-class.ics' &&
          saved.includes('SUMMARY:Boxing Basics at Switchyard'),
        file.suggestedFilename()
      );
      await dialog.getByRole('button', { name: 'Done' }).click();
      const tile = tiles(page).filter({ hasText: 'Boxing Basics' });
      await dialog.waitFor({ state: 'hidden' });
      record(
        'the timetable shows the spot',
        (await tile.innerText()).includes('You’re in'),
        (await tile.innerText()).replace(/\s+/g, ' ')
      );
      await tile.click();
      await dialog.getByRole('button', { name: 'Give up my spot' }).click();
      await shows(tile.filter({ hasText: 'open' }));
      record(
        'giving it up opens the spot again',
        (await tile.innerText()).includes('4 open'),
        (await tile.innerText()).replace(/\s+/g, ' ')
      );
      await page.close();
    }

    if (scenarios.includes('waitlist')) {
      const record = recorder('waitlist');
      const page = await open('timetable');
      await tiles(page).filter({ hasText: 'Full, 3 waiting' }).click();
      const dialog = page.getByRole('dialog');
      record(
        'a full class offers its waitlist',
        await shows(dialog.getByText('you’ll be 4th'))
      );
      const other = dialog.getByRole('button', { name: /5 left$/ }).first();
      record('and its other times', await shows(other));
      await dialog.getByLabel('Name').fill('Sam Rivera');
      await dialog.getByLabel('Email').fill('sam.rivera@example.com');
      await dialog.getByRole('button', { name: 'Join the waitlist' }).click();
      record(
        'joining it says the place',
        await shows(dialog.getByText('You’re 4th on the waitlist'))
      );
      await page.close();

      const newcomer = await open(
        'timetable?class=2026-12-16-1830-strong-45&first=1'
      );
      const box = newcomer.getByText('This is my first class');
      await newcomer.getByLabel('Name').fill('Sam Rivera');
      await newcomer.getByLabel('Email').fill('sam.rivera@example.com');
      const offered = await box.count();
      await newcomer.getByRole('button', { name: 'Join the waitlist' }).click();
      await shows(newcomer.getByText('You’re 4th on the waitlist'));
      await newcomer.keyboard.press('Escape');
      await gone(newcomer.getByRole('dialog'));
      await tiles(newcomer).filter({ hasText: '5 open' }).first().click();
      record(
        'a waitlist leaves the free first class for one that is booked',
        offered === 0 && (await shows(box)),
        `${offered} boxes on the waitlist form`
      );
      await newcomer.close();
    }

    if (scenarios.includes('filters')) {
      const record = recorder('filters');
      const page = await open('timetable');
      const all = await tiles(page).count();
      await page.getByRole('button', { name: 'Boxing' }).first().click();
      await gone(tiles(page).filter({ hasText: 'Strong 45' }));
      const boxing = await tiles(page).count();
      record(
        'a type leaves only its classes',
        boxing > 0 && boxing < all && page.url().includes('type=boxing'),
        `${boxing} of ${all}`
      );
      await page.getByRole('combobox', { name: 'Coach' }).selectOption('sofie');
      record(
        'a coach with none of them empties the week, and says so',
        await shows(
          page
            .locator('table')
            .getByText('Sofie Lindgren has no boxing classes that week.')
        )
      );
      await page
        .locator('table')
        .getByRole('button', { name: 'Clear the filters' })
        .click();
      await shows(tiles(page).filter({ hasText: 'Strong 45' }));
      record('clearing brings them back', (await tiles(page).count()) === all);
      await page
        .locator('label')
        .filter({ hasText: 'Hide full classes' })
        .click();
      record(
        'full classes hide',
        await gone(tiles(page).filter({ hasText: 'Full' }))
      );
      await page.getByRole('button', { name: 'Next week' }).click();
      record(
        'the next week opens no further than seven days ahead',
        (await shows(page.getByText('Dec 21 to 27'))) &&
          (await shows(page.locator('table').getByText('Opens Thu, Dec 17')))
      );
      record(
        'and has no classes on a holiday',
        (await page.locator('table').getByText('Opens Fri, Dec 18').count()) ===
          0
      );
      await page.close();
    }

    if (scenarios.includes('edges')) {
      const record = recorder('edges');
      let page = await open('timetable?class=2026-12-14-0600-strong-45');
      let dialog = page.getByRole('dialog');
      record(
        'a class that is over takes no booking',
        (await shows(dialog.getByText('This class has already started'))) &&
          (await dialog.getByRole('button', { name: /Book|Join/ }).count()) ===
            0
      );
      await page.close();

      page = await open('timetable');
      dialog = page.getByRole('dialog');
      await page
        .getByRole('navigation')
        .getByRole('link', { name: 'Free first class' })
        .click();
      await tiles(page).filter({ hasText: 'Boxing Basics' }).click();
      const first = dialog.getByRole('checkbox', { name: /first class/ });
      await dialog.waitFor();
      record('the free class link checks its box', await first.isChecked());
      await dialog.getByLabel('Name').fill('Sam Rivera');
      await dialog.getByLabel('Email').fill('sam.rivera@example.com');
      await dialog.getByRole('button', { name: 'Book my spot' }).click();
      await shows(dialog.getByText('Your first class is free'));
      await dialog.getByRole('button', { name: 'Done' }).click();
      await dialog.waitFor({ state: 'hidden' });
      await tiles(page).filter({ hasText: 'Full, 3 waiting' }).click();
      await dialog
        .getByRole('button', { name: /^Mon, Dec 21/ })
        .first()
        .click();
      record(
        'another time takes the focus to its class',
        await shows(
          page.locator('[role="group"][aria-label*="Mon, Dec 21"]:focus')
        )
      );
      record('only one class is the free one', (await first.count()) === 0);
      await dialog.getByRole('button', { name: 'Book my spot' }).click();
      record(
        'and the second says nothing of it',
        (await shows(dialog.getByText('You’re booked'))) &&
          (await dialog.getByText('Your first class is free').count()) === 0
      );
      await dialog.getByRole('button', { name: 'Done' }).click();
      await dialog.waitFor({ state: 'hidden' });
      record(
        'the timetable goes to the week it is in',
        (await shows(page.getByText('Dec 21 to 27'))) &&
          (await shows(tiles(page).filter({ hasText: 'You’re in' })))
      );
      await page.close();

      page = await open('timetable?type=strength&coach=rafa', 390);
      await page.getByRole('button', { name: 'Monday, December 14' }).click();
      await page
        .locator('label')
        .filter({ hasText: 'Hide full classes' })
        .click();
      record(
        'a day whose classes are all full says so',
        await shows(page.getByText('Every class that day is full.'))
      );
      await page.close();

      page = await open('memberships');
      await page.getByText('Yearly', { exact: true }).click();
      await page.getByRole('link', { name: 'Join on Unlimited' }).click();
      record(
        'a yearly plan is joined yearly',
        await shows(page.getByText('$690.00'))
      );
      await page.close();

      page = await open('');
      await page
        .getByRole('link', { name: 'See class packs and day passes' })
        .click();
      await shows(page.locator('#passes'));
      await page.evaluate(() => window.scrollTo(0, 1600));
      // Clicked in the page, since the mouse would scroll up to it first.
      await page
        .getByRole('navigation')
        .getByRole('link', { name: 'Timetable' })
        .evaluate(link => link.click());
      await shows(page.locator('table'));
      await page.goBack();
      await shows(page.locator('#passes'));
      const at = await page
        .waitForFunction(() => Math.abs(window.scrollY - 1600) < 5, null, {
          timeout: 5000,
        })
        .then(
          () => 1600,
          () => page.evaluate(() => window.scrollY)
        );
      record('Back returns to where the page was', at === 1600, `${at}`);
      const settled = test =>
        page.waitForFunction(test, null, { timeout: 5000 }).then(
          () => true,
          () => false
        );

      // The same where a plain link on the page reached the section.
      await page.addInitScript(() => window.sessionStorage.clear());
      await page.goto(`${base}memberships`);
      await page.locator('#passes').waitFor();
      await pressLink(page, '#passes');
      await settled(() => window.scrollY > 0);
      await page.evaluate(() => window.scrollTo(0, 150));
      await settled(() => window.scrollY === 150);
      await page
        .locator('a[href="/timetable"]')
        .first()
        .evaluate(link => link.click());
      await page.waitForURL('**/timetable');
      await settled(() => window.scrollY === 0);
      await page.goBack();
      await page.locator('#passes').waitFor();
      await page.evaluate(
        () =>
          new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
      await settled(() => Math.abs(window.scrollY - 150) <= 1);
      const then = await page.evaluate(() => window.scrollY);
      record(
        'Back returns to it after a plain link too',
        Math.abs(then - 150) <= 1,
        `${then}`
      );

      // Back from one section of a page to another moves the page with it.
      await page.goto('about:blank');
      await page.goto(`${base}memberships#passes`);
      await settled(() => window.scrollY > 0);
      await pressLink(page, '#main');
      await settled(
        () => document.getElementById('main').getBoundingClientRect().top > -5
      );
      await page.goBack();
      record(
        'Back between two sections moves to the first',
        await settled(
          () =>
            window.scrollY > 0 &&
            Math.abs(
              document.getElementById('passes').getBoundingClientRect().top
            ) < 200
        )
      );

      // The page a tab opened at and one a plain link reached keep their own
      // places, so Back to the first finds it at its top.
      const goTo = async path => {
        await page
          .locator(`a[href="${path}"]`)
          .first()
          .evaluate(link => link.click());
        await page.waitForURL(`**${path}`);
      };
      await page.goto('about:blank');
      await page.goto(`${base}timetable`);
      await goTo('/memberships');
      await page.locator('#passes').waitFor();
      await pressLink(page, '#passes');
      await page.waitForFunction(() => window.scrollY > 0);
      await page.evaluate(() => window.scrollTo(0, 150));
      await page.waitForFunction(() => window.scrollY === 150);
      await goTo('/timetable');
      await page.goBack();
      await page.goBack();
      await page.goBack();
      await page.waitForURL('**/timetable');
      // Two frames, so a scroll the page makes once it's drawn has happened.
      await page.evaluate(
        () =>
          new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
      const top = await page.evaluate(() => window.scrollY);
      record(
        'the page the tab opened at keeps its own place',
        top === 0,
        `${top}`
      );
      await page.close();
    }

    if (scenarios.includes('phone-days')) {
      const kept = await open('timetable?day=2026-12-19&type=yoga', 390);
      const sunday = kept.locator(
        'button[aria-label="Sunday, December 20"][aria-pressed="true"]'
      );
      await kept.getByRole('button', { name: 'Sunday, December 20' }).click();
      await shows(sunday);
      await kept.reload();
      recorder('phone-days')(
        'a day picked after a link to another is kept, with the filters',
        (await shows(sunday)) && kept.url().includes('type=yoga'),
        kept.url()
      );
      await kept.close();
      const record = recorder('phone-days');
      const page = await open('timetable', 390);
      record(
        'a phone lists today',
        await shows(page.getByRole('heading', { name: 'Boxing Basics' }))
      );
      await page.getByRole('button', { name: 'Saturday, December 19' }).click();
      record(
        'and another day once it is picked',
        (await shows(page.getByRole('heading', { name: 'Track Club' }))) &&
          (await gone(page.getByRole('heading', { name: 'Boxing Basics' })))
      );
      await page.close();
    }

    if (scenarios.includes('join')) {
      const record = recorder('join');
      const page = await open('join?plan=coached');
      const send = page.getByRole('button', { name: 'Join Switchyard' });
      record(
        'the plan asked for is picked',
        await page.getByRole('radio', { name: /^Coached/ }).isChecked()
      );
      await send.click();
      const box = page.locator('[role="alert"]');
      record(
        'an empty form lists what to fix, and the list takes the focus',
        (await shows(page.locator('[role="alert"]:focus'))) &&
          (await box.getByRole('link').count()) === 9,
        `${await box.getByRole('link').count()}`
      );
      const gap = await box.evaluate(list => {
        const message = list.querySelector('.message');
        const next = list.nextElementSibling;
        return (
          next.getBoundingClientRect().top -
          message.getBoundingClientRect().bottom
        );
      });
      record('the list stands clear of the card below it', gap >= 16, `${gap}`);
      await box.getByRole('link', { name: 'Enter your last name' }).click();
      record(
        'a line goes to its field',
        await page
          .getByLabel('Last name')
          .evaluate(field => field === document.activeElement)
      );
      await page.getByRole('gridcell', { name: /December 21, 2026/ }).click();
      await page.getByRole('button', { name: '6:00 PM', exact: true }).click();
      await page.getByLabel('First name').fill('Sam');
      await page.getByLabel('Last name').fill('Rivera');
      await page
        .getByLabel('Email', { exact: true })
        .fill('sam.rivera@example.com');
      await page.getByLabel('Phone', { exact: true }).fill('(555) 010-2277');
      await page.getByLabel('Emergency contact').fill('Alex Rivera');
      await page.getByLabel('Their phone').fill('(555) 010-9134');
      await check(page, /no injury/);
      await check(page, /membership terms/);
      record('each mistake leaves the list', await gone(box));
      await page.getByText('Yearly, 2 months free').click();
      record(
        'paying yearly charges ten months',
        await shows(page.getByText('$1490.00'))
      );
      await send.click();
      record(
        'the welcome page has the name, the plan and the intro',
        (await shows(
          page.getByRole('heading', { name: 'Welcome to Switchyard, Sam' })
        )) &&
          (await shows(page.getByText('Coached, $1490 a year'))) &&
          (await shows(page.getByText('Monday, December 21 at 6:00 PM')))
      );
      await page.close();
    }

    if (scenarios.includes('visit')) {
      const record = recorder('visit');
      const page = await open('coaches');
      await page
        .getByRole('link', { name: 'Ask for a one-to-one with Tariq' })
        .click();
      record(
        'a coach’s link starts the message',
        (await page.getByLabel('Message').inputValue()).includes(
          'one-to-one with Tariq Nassar'
        )
      );
      record('the doors are open', await shows(page.getByText('Open now')));
      await page.getByLabel('Your name').fill('Sam Rivera');
      await page
        .getByLabel('Email', { exact: true })
        .fill('sam.rivera@example.com');
      await page.getByRole('button', { name: 'Send message' }).click();
      record(
        'and it sends',
        await shows(page.getByRole('heading', { name: 'Message sent' }))
      );
      await page.close();
    }

    if (scenarios.includes('menu')) {
      const record = recorder('menu');
      for (const [path, label] of [
        ['timetable', 'Timetable'],
        ['classes', 'Classes'],
        ['memberships', 'Memberships'],
        ['coaches', 'Coaches'],
        ['visit', 'Visit'],
      ]) {
        const page = await open(path);
        const marked = await page
          .locator('nav.navbar [aria-current="page"]')
          .evaluateAll(links =>
            links.map(link => [
              link.textContent,
              getComputedStyle(link).boxShadow !== 'none',
            ])
          );
        record(
          `the menu marks ${label}`,
          marked.length === 1 && marked[0][0] === label && marked[0][1],
          JSON.stringify(marked)
        );
        await page.close();
      }
    }

    if (scenarios.includes('dark')) {
      const record = recorder('dark');
      const page = await open('timetable');
      for (const scheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: scheme });
        await page.waitForTimeout(600);
        // Each tile's own fill, and the contrast of each piece of text in it.
        const tiles = await page.locator('.yard-tile').evaluateAll(all => {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 1;
          const paint = canvas.getContext('2d', { willReadFrequently: true });
          const luminance = color => {
            paint.clearRect(0, 0, 1, 1);
            paint.fillStyle = color;
            paint.fillRect(0, 0, 1, 1);
            const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map(
              v => {
                const part = v / 255;
                return part <= 0.03928
                  ? part / 12.92
                  : ((part + 0.055) / 1.055) ** 2.4;
              }
            );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          return all.map(tile => {
            const fill = luminance(getComputedStyle(tile).backgroundColor);
            const ratios = [...tile.querySelectorAll('*')]
              .filter(el =>
                [...el.childNodes].some(
                  node => node.nodeType === 3 && node.textContent.trim()
                )
              )
              .map(el => {
                const tag = el.closest('.tag');
                const ground = tag
                  ? luminance(getComputedStyle(tag).backgroundColor)
                  : fill;
                const text = luminance(getComputedStyle(el).color);
                return (
                  (Math.max(text, ground) + 0.05) /
                  (Math.min(text, ground) + 0.05)
                );
              });
            return { fill, least: Math.min(...ratios) };
          });
        });
        const least = Math.min(...tiles.map(tile => tile.least));
        const fills = tiles.map(tile => tile.fill);
        record(
          `the open classes sit on ${scheme} tiles in the ${scheme} scheme`,
          tiles.length > 0 &&
            (scheme === 'dark'
              ? Math.max(...fills) < 0.2
              : Math.min(...fills) > 0.5),
          `${tiles.length} tiles`
        );
        record(
          `their words read at 4.5:1 in the ${scheme} scheme`,
          least >= 4.5,
          least.toFixed(2)
        );
      }
      await page.close();
    }

    if (scenarios.includes('spoken')) {
      const record = recorder('spoken');
      const page = await open('timetable');
      const dialog = page.getByRole('dialog');
      const refusal = dialog
        .getByRole('status')
        .filter({ hasText: 'Enter your name' });
      await tiles(page).filter({ hasText: 'Boxing Basics' }).click();
      await dialog.getByLabel('Name').press('Enter');
      record('a refused booking is said aloud', await shows(refusal));
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await dialog.waitFor({ state: 'hidden' });
      // The page keeps the dialog, so words left in it would be read again a
      // moment after the next class opens.
      await tiles(page).filter({ hasText: 'Full, 3 waiting' }).click();
      await dialog.getByLabel('Name').waitFor();
      record(
        'the next class to open says nothing of it',
        await refusal.waitFor({ state: 'attached', timeout: 1500 }).then(
          () => false,
          () => true
        )
      );
      await page.close();
    }

    if (scenarios.includes('clock')) {
      const record = recorder('clock');
      // A page left open, looked at again when it is `time`.
      const later = async (page, time) => {
        await page.clock.setFixedTime(time);
        await page.evaluate(() =>
          document.dispatchEvent(new window.Event('visibilitychange'))
        );
      };
      let page = await open('');
      await shows(page.getByRole('link', { name: /Boxing Basics, 5:30 PM/ }));
      await later(page, new Date(2026, 11, 16, 17, 31));
      record(
        'a class that has begun leaves the home page',
        await gone(page.getByRole('link', { name: /Boxing Basics, 5:30 PM/ }))
      );
      await page.close();

      page = await open('visit');
      const wasOpen = await shows(page.getByText('Open now'));
      await later(page, new Date(2026, 11, 16, 22, 1));
      record(
        'the opening hours say when the doors close',
        wasOpen && (await shows(page.getByText('Closed now')))
      );
      await page.close();

      page = await open('timetable');
      let dialog = page.getByRole('dialog');
      const book = async (tile, email) => {
        await tile.click();
        await dialog.getByLabel('Name').fill('Sam Rivera');
        await dialog.getByLabel('Email').fill(email);
        await dialog.getByRole('button', { name: /Book my|Join the/ }).click();
        await dialog.getByRole('button', { name: 'Done' }).click();
        await dialog.waitFor({ state: 'hidden' });
      };
      const boxing = tiles(page).filter({ hasText: 'Boxing Basics' });
      await book(boxing, 'one@example.com');
      await book(
        tiles(page).filter({ hasText: 'Full, 3 waiting' }),
        'two@example.com'
      );
      await boxing.click();
      record(
        'each class keeps the address it was booked with',
        await shows(dialog.getByText('on their way to one@example.com'))
      );
      await dialog.getByRole('button', { name: 'Done' }).click();
      await dialog.waitFor({ state: 'hidden' });
      await later(page, new Date(2026, 11, 16, 15, 31));
      await boxing.click();
      record(
        'a spot cannot be given up in the last two hours',
        (await shows(dialog.getByText('It’s too close to the class'))) &&
          (await dialog
            .getByRole('button', { name: 'Give up my spot' })
            .count()) === 0
      );
      await page.close();

      page = await open('timetable', 390);
      await page.getByRole('button', { name: 'Tuesday, December 15' }).click();
      await later(page, new Date(2026, 11, 21, 9, 0));
      record(
        'a day last week gives way to today',
        await shows(
          page.locator(
            'button[aria-label="Monday, December 21"][aria-pressed="true"]'
          )
        )
      );
      await page.close();

      // Back within a page, from the plain link in its breadcrumb.
      page = await open('');
      await page
        .getByRole('link', { name: 'See class packs and day passes' })
        .click();
      await page.locator('#passes').waitFor();
      await page.waitForFunction(() => window.scrollY > 0);
      const away = await page.evaluate(() => {
        const passes = document.getElementById('passes');
        const place = Math.round(
          window.scrollY + passes.getBoundingClientRect().top - 300
        );
        window.scrollTo(0, place);
        return place;
      });
      await page.waitForFunction(to => window.scrollY === to, away);
      await pressLink(page, '#main');
      await page.waitForFunction(to => window.scrollY < to, away);
      await page.goBack();
      record(
        'Back within a page returns to where the visitor was',
        await page
          .waitForFunction(to => Math.abs(window.scrollY - to) <= 1, away, {
            timeout: 5000,
          })
          .then(
            () => true,
            () => false
          ),
        `${away}`
      );
      await page.close();
    }

    if (scenarios.includes('lost')) {
      const record = recorder('lost');
      const page = await open('no-such-page');
      // Someone who speaks to the page says the words they see.
      const seen = await page.locator('main').getByText('Go there').count();
      const named = await page
        .getByRole('link', { name: /^Go there: \w/ })
        .count();
      record(
        'each way on is named by the words it shows',
        seen > 0 && named === seen,
        `${named} of ${seen}`
      );
      await page.close();
    }

    if (scenarios.includes('widths')) {
      const record = recorder('widths');
      for (const width of [390, 320]) {
        for (const path of PAGES) {
          const page = await open(path, width, 844);
          // Nothing reaches past the window, whether the page would pan to it
          // or a box would cut it off, but the drawings.
          const over = await page.evaluate(() => {
            const wide = document.documentElement.clientWidth;
            const cut = [...document.querySelectorAll('main *, footer *')]
              .filter(
                element =>
                  !element.closest('svg') &&
                  getComputedStyle(element).visibility !== 'hidden'
              )
              .filter(element => {
                const box = element.getBoundingClientRect();
                return (
                  box.width > 1 &&
                  box.height > 1 &&
                  (box.right > wide + 1 || box.left < -1)
                );
              })
              .map(element => element.textContent.trim().slice(0, 40));
            // A table wider than the box round it is cut there. The chart's own
            // table, for screen readers, sits in a box of one pixel.
            const tables = [...document.querySelectorAll('table')]
              .filter(
                table =>
                  table.parentElement.clientWidth > 1 &&
                  table.offsetWidth > table.parentElement.clientWidth + 1
              )
              .map(() => 'a table');
            return {
              pans: document.documentElement.scrollWidth > wide,
              cut: [...cut, ...tables],
            };
          });
          record(
            `/${path} fits ${width} px`,
            !over.pans && over.cut.length === 0,
            over.cut.slice(0, 3).join(' | ')
          );
          await page.close();
        }
      }
      const page = await open(
        'timetable?class=2026-12-16-1830-strong-45',
        320,
        844
      );
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const wide = await dialog
        .locator('.modal-card-body')
        .evaluate(body => body.scrollWidth - body.clientWidth);
      record('the class dialog fits 320 px', wide <= 0, `${wide}`);
      await page.close();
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
          await page.goto(new URL('memberships', base).href);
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
  } finally {
    await browser.close();
  }
  return results;
}
