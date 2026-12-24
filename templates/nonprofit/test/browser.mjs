/**
 * Drives Rootward's pages in a browser: a gift from the home page's box to its
 * receipt, what each kind of gift is told comes next, the campaign's days left,
 * the figures on Our work, a volunteer day signed up for, a full day's waitlist, the filter, a
 * year's figures and its file, the names and colors of its spending, a
 * message to the office, the newsletter, Back to a page and between its
 * sections, and every page's width on a phone. The clock stands at a Wednesday
 * morning, so the days are the same on every run.
 * `pnpm --filter @allxsmith/bestax-docs browser-test nonprofit` runs it
 * against a build of the template's project.
 */
/* global document, getComputedStyle, requestAnimationFrame, window */
import { readFile } from 'node:fs/promises';

const SCENARIOS = [
  'giving',
  'next',
  'campaign',
  'figures',
  'mistakes',
  'volunteer',
  'waitlist',
  'impact',
  'spending',
  'message',
  'letter',
  'menu',
  'back',
  'lost',
  'widths',
  'back-after-a-section-link',
];

/** Wednesday, December 16, 2026, 11:40 AM. */
const NOW = new Date(2026, 11, 16, 11, 40);

const PAGES = [
  '',
  'work',
  'impact',
  'volunteer',
  'about',
  'donate',
  'donate/thanks',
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
  const open = async (path, width = 1280, height = 900, now = NOW) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.clock.setFixedTime(now);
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
  const focused = locator =>
    locator.evaluate(field => field === document.activeElement);
  const days = page => page.getByRole('button', { name: /^(Sign up|Join)/ });

  try {
    if (scenarios.includes('giving')) {
      const record = recorder('giving');
      const page = await open('');
      await page.getByText('$150', { exact: true }).first().click();
      await page.getByRole('link', { name: 'Give $150' }).first().click();
      const give = page.getByRole('button', { name: /^Give \$/ });
      record(
        'the box opens the form on its amount',
        (await shows(give.filter({ hasText: 'Give $150' }))) &&
          page.url().includes('often=once&dollars=150'),
        page.url()
      );
      await page.getByLabel('First name').fill('Jordan');
      await page.getByLabel('Last name').fill('Ellis');
      await page
        .getByLabel('Email', { exact: true })
        .fill('jordan.ellis@example.com');
      await give.click();
      record(
        'the thank-you page has the name, the gift and the receipt',
        (await shows(
          page.getByRole('heading', { name: 'Thank you, Jordan.' })
        )) &&
          (await page.locator('main').innerText()).includes('$150') &&
          (await page.locator('main').innerText()).includes(
            'Spring planting'
          ) &&
          (await shows(page.getByText('EIN 00-0000000')))
      );
      record(
        'and says no payment was taken',
        await shows(page.getByText('no payment was taken'))
      );
      await page.close();
    }

    if (scenarios.includes('next')) {
      const record = recorder('next');
      const give = async (query, letter) => {
        const page = await open(`donate?${query}`);
        await page.getByLabel('First name').fill('Jordan');
        await page.getByLabel('Last name').fill('Ellis');
        await page
          .getByLabel('Email', { exact: true })
          .fill('jordan.ellis@example.com');
        const box = page.getByRole('checkbox', { name: /Root Letter/ });
        if ((await box.isChecked()) !== letter) {
          await page.getByText('Send me the Root Letter').click();
        }
        await page.getByRole('button', { name: /^Give \$/ }).click();
        const card = page.getByRole('heading', { name: 'What happens next' });
        await shows(card);
        const words = await card.locator('xpath=..').innerText();
        await page.close();
        return words;
      };
      const once = await give(
        'often=once&dollars=150&toward=Linnet+Creek',
        false
      );
      record(
        'a gift given once is told of no monthly gift, and of no tree',
        once.includes('Your receipt') && !/monthly|tree/i.test(once),
        once.replace(/\s+/g, ' ')
      );
      record(
        'it hears what the gift goes toward',
        once.includes('creek') && once.includes('On our impact page')
      );
      const month = await give(
        'often=month&dollars=20&toward=Schoolyard+groves',
        true
      );
      record(
        'a monthly gift can be changed or stopped, and the letter follows it',
        month.includes('change or stop your monthly gift') &&
          month.includes('grove') &&
          month.includes('In the Root Letter'),
        month.replace(/\s+/g, ' ')
      );
    }

    if (scenarios.includes('campaign')) {
      const record = recorder('campaign');
      for (const [now, left] of [
        [NOW, /135\s+days left/],
        [new Date(2027, 3, 29, 23, 30), /\b1\s+day left/],
        [new Date(2027, 3, 30, 9), /\b0\s+days left/],
        [new Date(2027, 4, 1, 9), /365\s+days left/],
      ]) {
        const page = await open('', 1280, 900, now);
        const words = await page.locator('main').innerText();
        record(
          `on ${now.toDateString()} the campaign counts to April 30`,
          words.includes('by April 30') && left.test(words),
          words.match(/\d+\s+days? left/)?.[0].replace(/\s+/g, ' ')
        );
        await page.close();
      }
    }

    if (scenarios.includes('figures')) {
      const record = recorder('figures');
      for (const width of [1280, 800, 390, 320]) {
        const page = await open('work', width);
        // The most empty height between one line of a panel and the next.
        const gap = await page.locator('main figure').evaluateAll(quotes =>
          Math.max(
            ...quotes.map(quote => {
              const panel = quote.closest('.box');
              const lines = [...panel.querySelectorAll('p, figure')]
                .map(line => line.getBoundingClientRect())
                .sort((a, b) => a.top - b.top);
              return Math.max(
                ...lines
                  .slice(1)
                  .map(
                    (line, index) =>
                      line.top -
                      Math.max(
                        ...lines.slice(0, index + 1).map(({ bottom }) => bottom)
                      )
                  )
              );
            })
          )
        );
        record(
          `the figures leave no hole over the quote at ${width}px`,
          gap <= 48,
          `${Math.round(gap)}px`
        );
        const broken = await page
          .locator('main .box p.title')
          .evaluateAll(values =>
            values
              .filter(value => {
                const words = document.createRange();
                words.selectNodeContents(value);
                const lines = [...words.getClientRects()];
                return (
                  new Set(lines.map(({ top }) => Math.round(top))).size > 1
                );
              })
              .map(value => value.textContent)
          );
        record(
          `and no figure breaks onto two lines at ${width}px`,
          broken.length === 0,
          broken.join(', ')
        );
        await page.close();
      }
    }

    if (scenarios.includes('mistakes')) {
      const record = recorder('mistakes');
      const page = await open('donate?often=month&dollars=20');
      record(
        'the address starts a monthly gift',
        await page.getByRole('radio', { name: 'Monthly' }).isChecked()
      );
      await page.getByRole('button', { name: /^Give \$/ }).click();
      const box = page.locator('[id$="-problems"]');
      await shows(box.getByRole('link'));
      const gap = await box.evaluate(
        list =>
          list.nextElementSibling.getBoundingClientRect().top -
          list.getBoundingClientRect().bottom
      );
      record('the list stands clear of the card below it', gap >= 16, `${gap}`);
      await box.getByRole('link').first().click();
      record(
        'a line goes to its field',
        await focused(page.getByLabel('First name'))
      );
      await page.close();
    }

    if (scenarios.includes('volunteer')) {
      const record = recorder('volunteer');
      const page = await open('volunteer');
      const all = await days(page).count();
      await page
        .getByRole('button', { name: 'Creek Day', exact: true })
        .click();
      await gone(page.getByRole('heading', { name: 'Winter pruning walk' }));
      const creek = await days(page).count();
      record(
        'a kind leaves only its days',
        creek > 0 && creek < all && page.url().includes('kind=creek'),
        `${creek} of ${all}`
      );
      await days(page).first().click();
      const dialog = page.getByRole('dialog');
      const send = dialog.getByRole('button', { name: 'Sign me up' });
      await send.click();
      const name = dialog.getByLabel('Name');
      record(
        'an empty form marks its fields',
        (await shows(dialog.getByText('Enter your name'))) &&
          (await name.getAttribute('aria-invalid')) === 'true'
      );
      const gap = await dialog.evaluate(card => {
        const box = card.querySelector('[role="alert"]');
        const fields = card.querySelector('form label');
        return (
          fields.getBoundingClientRect().top -
          box.getBoundingClientRect().bottom
        );
      });
      record('the box stands clear of the fields', gap >= 8, `${gap}`);
      await name.fill('Jordan Ellis');
      await dialog.getByLabel('Email').fill('jordan.ellis@example.com');
      await dialog.getByLabel(/^Cell phone/).fill('(555) 010-4471');
      await dialog.getByLabel('How many of you?').selectOption('3');
      await send.click();
      record(
        'the day is theirs, with where the call comes',
        (await shows(dialog.getByText('You’re on the list'))) &&
          (await shows(dialog.getByText('we text (555) 010-4471')))
      );
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        dialog.getByRole('button', { name: 'Add to calendar' }).click(),
      ]);
      const saved = await readFile(await file.path(), 'utf8');
      record(
        'and saves a calendar file for the day',
        file.suggestedFilename() === 'rootward-volunteer-day.ics' &&
          /DTSTART[^\n]*20270109T/.test(saved),
        file.suggestedFilename()
      );
      await dialog.getByRole('button', { name: 'Done' }).click();
      await dialog.waitFor({ state: 'hidden' });
      record(
        'closing it leaves the focus on the days',
        await shows(page.locator('main [tabindex="-1"]:focus'))
      );
      const text = await page.locator('main').innerText();
      record(
        'the list counts all three of them',
        text.includes('21 of 30'),
        text.match(/\d+ of 30/g)?.join()
      );
      await page.close();
    }

    if (scenarios.includes('waitlist')) {
      const record = recorder('waitlist');
      const page = await open('volunteer?kind=keepers');
      await page.getByRole('button', { name: /^Join the waitlist/ }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByLabel('Name').fill('Jordan Ellis');
      await dialog.getByLabel('Email').fill('jordan.ellis@example.com');
      await dialog.getByLabel(/^Cell phone/).fill('(555) 010-4471');
      await dialog.getByRole('button', { name: 'Join the waitlist' }).click();
      record(
        'a full day takes a waitlist',
        await shows(dialog.getByText('You’re on the waitlist'))
      );
      await page.close();
    }

    if (scenarios.includes('impact')) {
      const record = recorder('impact');
      const page = await open('impact');
      record(
        'the page opens on the newest year',
        await shows(page.getByRole('heading', { name: 'Our impact in 2026' }))
      );
      await page.getByRole('combobox', { name: 'Year' }).selectOption('2025');
      record(
        'another year changes the page and its address',
        (await shows(
          page.getByRole('heading', { name: 'Our impact in 2025' })
        )) && page.url().endsWith('?year=2025')
      );
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /^Save 2025/ }).click(),
      ]);
      const saved = await readFile(await file.path(), 'utf8');
      record(
        'the file holds that year and none after it',
        file.suggestedFilename() === 'rootward-2025.csv' &&
          saved.includes('"Trees planted in 2025"') &&
          !saved.includes('2026'),
        file.suggestedFilename()
      );
      await page.close();
    }

    if (scenarios.includes('spending')) {
      const record = recorder('spending');
      const parts = [
        ['Programs', 'Trees', 47],
        ['Programs', 'Creek', 24],
        ['Programs', 'Schools', 13],
        ['Raising the next dollar', 'Letters and events', 6],
        ['Raising the next dollar', 'Grant writing', 3],
        ['Running the office', 'Rent and insurance', 4],
        ['Running the office', 'Books and audit', 3],
      ];
      for (const scheme of ['light', 'dark']) {
        const page = await open('impact');
        await page.emulateMedia({ colorScheme: scheme });
        const chart = page.getByRole('figure', {
          name: 'Where each dollar went in 2026',
        });
        const drawing = chart.getByRole('img').first();
        await shows(drawing.locator('path'));
        await drawing.scrollIntoViewIfNeeded();
        const list = chart.locator('xpath=following-sibling::ul[1]');
        const fills = await drawing
          .locator('path')
          .evaluateAll(paths => [
            ...new Set(paths.map(path => getComputedStyle(path).fill)),
          ]);
        const swatches = await list
          .locator('[aria-hidden="true"]')
          .evaluateAll(marks =>
            marks.map(mark => getComputedStyle(mark).backgroundColor)
          );
        record(
          `each swatch is its sectors' color in ${scheme} mode`,
          swatches.length === 3 && swatches.join() === fills.join(),
          `${swatches.join(' ')} | ${fills.join(' ')}`
        );
        const box = await drawing.locator('svg').first().boundingBox();
        const middle = [box.x + box.width / 2, box.y + box.height / 2];
        // Near the outer ring's edge, from twelve o'clock around.
        const reach = Math.min(box.width, box.height) / 2 - 12;
        let before = 0;
        for (const [group, name, share] of parts) {
          const angle = ((before + share / 2) / 100) * 2 * Math.PI;
          before += share;
          await page.mouse.move(
            middle[0] + reach * Math.sin(angle),
            middle[1] - reach * Math.cos(angle)
          );
          const tip = drawing.getByText(name).filter({ hasText: group });
          record(
            `${name} is named under the pointer in ${scheme} mode`,
            await shows(tip)
          );
        }
        await page.close();
      }
      const page = await open('impact');
      const chart = page.getByRole('figure', {
        name: 'Where each dollar went in 2026',
      });
      const table = await chart.getByRole('table').innerText();
      const list = await chart
        .locator('xpath=following-sibling::ul[1]')
        .innerText();
      for (const [group, name, share] of parts) {
        // The ring takes no focus, so the list is where a keyboard's user
        // reads every name, and the table where a screen reader does.
        record(
          `${name} is in the list and the table`,
          list.includes(`${name} ${share}%`) &&
            table
              .split('\n')
              .some(
                row =>
                  row.includes(group) &&
                  row.includes(name) &&
                  row.includes(`${share}%`)
              )
        );
      }
      await page.close();
    }

    if (scenarios.includes('message')) {
      const record = recorder('message');
      const page = await open('volunteer');
      await page.getByRole('link', { name: 'Plan a group day' }).click();
      record(
        'the group link starts the message on its topic',
        (await page.locator('#message select').inputValue()) === 'group'
      );
      const form = page.locator('#message');
      await form.getByLabel(/name/i).first().fill('Jordan Ellis');
      await form.getByLabel(/^Email/).fill('jordan.ellis@example.com');
      await form.getByLabel(/^Message/).fill('Twenty of us, in the spring.');
      await form.getByRole('button', { name: /^Send/ }).click();
      record(
        'and it sends',
        await shows(page.getByRole('heading', { name: 'Message sent' }))
      );
      await page.close();
    }

    if (scenarios.includes('letter')) {
      const record = recorder('letter');
      const page = await open('');
      const email = page.getByLabel('Your email');
      const send = page.getByRole('button', { name: 'Subscribe' });
      await email.fill('jordan');
      await send.click();
      record(
        'a wrong address is named and takes the focus',
        (await shows(page.getByText('Enter an email address'))) &&
          (await focused(email))
      );
      // The same refusal is a new line, or a screen reader says it once only.
      await page.locator('#letter-note').evaluate(el => {
        el.dataset.said = 'yes';
      });
      await email.press('Enter');
      record(
        'refused again, it is said again',
        (await shows(page.locator('#letter-note'))) &&
          (await page.locator('#letter-note').getAttribute('data-said')) ===
            null
      );
      await email.fill('jordan.ellis@example.com');
      await send.click();
      record(
        'a right one joins the list',
        await shows(
          page.getByText(
            'The next Root Letter goes to jordan.ellis@example.com'
          )
        )
      );
      record(
        'and its thanks take the focus',
        await focused(
          page.locator('[role="status"]').filter({ hasText: 'Root Letter' })
        )
      );
      await page.close();
    }

    if (scenarios.includes('menu')) {
      const record = recorder('menu');
      for (const [path, label] of [
        ['work', 'Our work'],
        ['impact', 'Impact'],
        ['volunteer', 'Volunteer'],
        ['about', 'About'],
      ]) {
        const page = await open(path);
        const marked = await page
          .locator('nav.navbar a.navbar-item[aria-current="page"]')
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

    if (scenarios.includes('back')) {
      const record = recorder('back');
      const page = await open('');
      const settled = test =>
        page.waitForFunction(test, null, { timeout: 5000 }).then(
          () => true,
          () => false
        );
      // A page whose section a plain link reached, then left and come back to.
      await page.addInitScript(() => window.sessionStorage.clear());
      await page.goto(`${base}about`);
      await page.locator('#message').waitFor();
      await pressLink(page, '#message');
      await settled(() => window.scrollY > 0);
      await page.evaluate(() => window.scrollTo(0, 150));
      await settled(() => window.scrollY === 150);
      await page
        .locator('a[href="/work"]')
        .first()
        .evaluate(link => link.click());
      await page.waitForURL('**/work');
      await settled(() => window.scrollY === 0);
      await page.goBack();
      await page.locator('#message').waitFor();
      await page.evaluate(
        () =>
          new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
      await settled(() => Math.abs(window.scrollY - 150) <= 1);
      const then = await page.evaluate(() => window.scrollY);
      record(
        'Back returns to where the page was',
        Math.abs(then - 150) <= 1,
        `${then}`
      );

      // Back from one section of a page to another moves the page with it.
      await page.goto('about:blank');
      await page.goto(`${base}about#message`);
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
              document.getElementById('message').getBoundingClientRect().top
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
      await page.goto(`${base}work`);
      await goTo('/about');
      await page.locator('#message').waitFor();
      await pressLink(page, '#message');
      await page.waitForFunction(() => window.scrollY > 0);
      await page.evaluate(() => window.scrollTo(0, 150));
      await page.waitForFunction(() => window.scrollY === 150);
      await goTo('/work');
      await page.goBack();
      await page.goBack();
      await page.goBack();
      await page.waitForURL('**/work');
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
            // A chart's own table, for screen readers, sits in a box of one
            // pixel, so nothing of it shows.
            const hiddenTable = element =>
              element.closest('table')?.parentElement.clientWidth <= 1;
            const cut = [...document.querySelectorAll('main *, footer *')]
              .filter(
                element =>
                  !element.closest('svg') &&
                  !hiddenTable(element) &&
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
      const page = await open('volunteer', 320, 844);
      await days(page).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const wide = await dialog
        .locator('.modal-card-body')
        .evaluate(body => body.scrollWidth - body.clientWidth);
      record('the sign-up dialog fits 320 px', wide <= 0, `${wide}`);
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
          await page.goto(new URL('about', base).href);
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
