/**
 * Drives Tapewright's pages in a browser: joining the line, the countdown and
 * the page once it reaches zero, confirming an email, checking a spot, the
 * invite and joining by one, leaving, a server that fails, links to a section and Back from them, the menu, and every
 * page's width on a phone. `pnpm --filter @allxsmith/bestax-docs browser-test
 * waitlist` runs it against a build of the template's project.
 */
/* global document, getComputedStyle, requestAnimationFrame, window */

const SCENARIOS = [
  'join',
  'countdown',
  'confirm',
  'spot',
  'invite',
  'leave',
  'failures',
  'sections',
  'menu',
  'widths',
];

const PAGES = [
  '',
  'joined',
  'confirm',
  'spot',
  'spot/k7x2-9qmd-41vt',
  'w/7f3a9c2e',
  'build-log',
  'why',
  'leave',
  'no/such/page',
];

/** The moment the countdown's page opens at. The next wave is twelve days on. */
const NOON = new Date('2027-02-19T12:00:00Z');

/** A day whose next wave opens on September 30, as long as a date gets. */
const LONG = new Date('2027-09-18T12:00:00Z');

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
  const open = async (path, width = 1280, { clock, moves } = {}) => {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: moves ? 'no-preference' : 'reduce',
      timezoneId: 'America/New_York',
    });
    if (clock) await page.clock.install({ time: clock });
    await page.goto(base + path);
    await page.locator('main h1').first().waitFor();
    return page;
  };
  // Whether an element comes to show, rather than whether it does already.
  const shows = locator =>
    locator
      .first()
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );
  const settled = (page, test, given) =>
    page.waitForFunction(test, given, { timeout: 5000 }).then(
      () => true,
      () => false
    );
  const titled = (page, name) =>
    shows(page.getByRole('heading', { level: 1, name }));
  // Focus reaches a page's title a frame after the title is there.
  const titleHasFocus = page =>
    settled(page, () => document.activeElement?.tagName === 'H1');
  const join = async (page, email) => {
    await page.getByLabel('Your email').first().fill(email);
    await page
      .getByRole('button', { name: 'Join the waitlist' })
      .first()
      .click();
  };

  const leaveLine = async (page, email) => {
    await page
      .getByRole('link', { name: 'Leave the waitlist' })
      .first()
      .click();
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByRole('button', { name: 'Remove me from the list' }).click();
    await titled(page, 'You’re off the list');
  };
  // The page before may have a field of the same name, so this waits for the
  // title.
  const askForSpot = async page => {
    await page.getByRole('link', { name: 'Check your spot' }).first().click();
    await titled(page, 'Check your spot');
    await page.getByLabel('Your email').fill('ana@example.com');
    await page.getByRole('button', { name: 'Email me my spot' }).click();
  };
  const openSpot = async page => {
    await askForSpot(page);
    await page
      .getByRole('link', { name: 'Open a spot as its link would' })
      .click();
  };

  try {
    if (scenarios.includes('join')) {
      const record = recorder('join');
      const page = await open('');
      await join(page, 'ines@');
      record(
        'a half address is refused',
        await shows(page.getByText('That isn’t a whole email address'))
      );
      await join(page, 'ana@example.com');
      record(
        'one already in line is told so',
        await shows(page.getByText('We sent a link to your spot to ana@'))
      );
      await join(page, 'ines@example.com');
      record('a new one is in line', await titled(page, 'You’re in line'));
      record(
        'at the end of it',
        (await shows(page.getByText('#413', { exact: true }))) &&
          (await shows(page.getByText('413 developers in line')))
      );
      await page.reload();
      await titled(page, 'You’re in line');
      const kept = await page.locator('main').innerText();
      record(
        'and still their own when the page is loaded again',
        kept.includes('We saved a spot for ines@example.com') &&
          kept.includes('#413')
      );
      await page.getByRole('link', { name: 'tapewright' }).first().click();
      record(
        'the home page counts them',
        await shows(page.getByText('413 developers'))
      );
      await page.close();
    }

    if (scenarios.includes('countdown')) {
      const record = recorder('countdown');
      const page = await open('', 1280, { clock: NOON, moves: true });
      const timer = page.getByRole('timer');
      const read = () => timer.getAttribute('aria-label');
      record(
        'its name says the time left in words',
        /^12 days,? .*5 hours.* until wave 3 opens$/.test(await read()),
        await read()
      );
      record(
        'nothing around it is read out as it changes',
        await timer.evaluate(
          el => !el.closest('[aria-live], [role="status"], [role="alert"]')
        )
      );
      // Most of a minute, a second at a time: the tiles move each second, and
      // the name moves once at most.
      const names = new Set();
      const tiles = new Set();
      for (let second = 0; second < 50; second += 1) {
        await page.clock.runFor(1000);
        names.add(await read());
        tiles.add(await timer.innerText());
      }
      record(
        'the seconds tick for the eye',
        tiles.size > 40,
        `${tiles.size} readings`
      );
      record(
        'and its name keeps to the minute',
        names.size <= 2,
        `${names.size} names`
      );
      const wave = page.locator('.tape-wave');
      record(
        'the date beside it is the one it counts to',
        (await wave.innerText()).includes('Mar 3, 5:00 PM UTC')
      );

      await page.clock.fastForward(293 * 3_600_000);
      record(
        'at zero the card says the wave is open',
        (await shows(wave.getByText('Wave 3 is open'))) &&
          (await shows(wave.getByText('Invites are going out now')))
      );
      record('the tiles are gone', (await timer.count()) === 0);
      record(
        'and the page asks for the next wave',
        await shows(page.getByRole('heading', { name: 'Get in before wave 4' }))
      );
      // The other pages, reached without loading the site again.
      const press = name => page.getByRole('link', { name }).first().click();
      await press('Why');
      record(
        'and the other pages say it is open too',
        await shows(page.getByText('is open. Join now for wave 4'))
      );
      await askForSpot(page);
      await page.clock.runFor(1000);
      await press('Open a spot as its link would');
      const main = page.locator('main');
      record(
        'a spot in that wave says so once',
        (await shows(main.getByText('Your invite is on its way'))) &&
          !(await main.innerText()).includes('opens')
      );
      record(
        'and offers no places in a wave that has gone',
        (await main.innerText()).includes('as far as friends go')
      );
      await leaveLine(page, 'ana@example.com');
      await page.clock.runFor(1000);
      await press('Back to Tapewright');
      await titled(page, 'Replay real traffic');
      // Her place had its invite, so nobody moves up, but the count falls.
      const home = await main.innerText();
      record(
        'someone invited leaves the count, and frees no place',
        home.includes('411 developers') && home.includes('you’re #413')
      );
      await join(page, 'ines@example.com');
      await page.clock.runFor(1000);
      record(
        'whoever joins now is offered the next one at best',
        (await titled(page, 'You’re in line')) &&
          (await main.innerText()).includes('up 162 places')
      );
      await page.close();
      const still = await open('', 1280, { clock: NOON });
      record(
        'with less motion asked for, no seconds tick',
        !/sec/i.test(await still.getByRole('timer').innerText())
      );
      await still.close();
    }

    if (scenarios.includes('confirm')) {
      const record = recorder('confirm');
      const page = await open('');
      await join(page, 'ines@example.com');
      await page.getByRole('link', { name: 'Enter the code' }).click();
      await titled(page, 'Check your inbox');
      const code = page.locator('#code');
      const button = page.getByRole('button', { name: 'Confirm my email' });
      const problem = page.getByRole('alert');
      const hasFocus = () =>
        settled(page, () => document.activeElement?.id === 'code');
      await code.fill('481');
      await button.click();
      record(
        'half a code is refused, and focus goes to it',
        (await shows(problem.getByText('Enter all six digits'))) &&
          (await hasFocus())
      );
      await code.fill('481902');
      await button.click();
      record(
        'so is the wrong one',
        (await shows(problem.getByText('That code doesn’t match'))) &&
          (await hasFocus())
      );
      const resend = page.getByRole('button', { name: 'Send a new code' });
      await resend.click();
      record(
        'a new code can be sent, once in a while',
        (await resend.getAttribute('aria-disabled')) === 'true' &&
          (await page.getByText('Sent. You can send another in').count()) === 1
      );
      await code.fill('246810');
      await button.click();
      record(
        'the right one confirms, and focus goes to the title',
        (await titled(page, 'Email confirmed')) && (await titleHasFocus(page))
      );
      await page.getByRole('link', { name: 'See your spot' }).click();
      record(
        'and leads to the spot',
        (await titled(page, 'Your spot')) &&
          (await shows(page.getByText('The spot for ines@example.com')))
      );
      await page.goto(`${base}joined`);
      record(
        'which is still confirmed when a page is loaded again',
        await shows(page.getByText('We’ll write to ines@example.com'))
      );
      await page.close();

      const phone = await open('confirm', 320);
      const card = await phone.locator('main .box').boundingBox();
      const boxes = await phone.locator('.pin-input-box').evaluateAll(all =>
        all.map(box => {
          const { left, right } = box.getBoundingClientRect();
          return { left, right };
        })
      );
      record(
        'the boxes for the code keep inside the card at 320 px',
        boxes.length === 6 &&
          boxes[0].left > card.x &&
          boxes[5].right < card.x + card.width,
        `${boxes[0]?.left} to ${boxes[5]?.right} in ${card.x} to ${card.x + card.width}`
      );
      await phone.close();
    }

    if (scenarios.includes('spot')) {
      const record = recorder('spot');
      const page = await open('spot');
      const field = page.getByLabel('Your email');
      const button = page.getByRole('button', { name: 'Email me my spot' });
      await field.fill('nobody');
      await button.click();
      record(
        'a half address is refused',
        await shows(page.getByRole('alert').getByText('whole email address'))
      );
      await field.fill('nobody@example.com');
      await button.click();
      // Typed while the email is on its way, which the answer doesn't repeat.
      await field.fill('somebody@example.com');
      record(
        'the answer doesn’t say who is in line',
        await shows(page.getByText('If nobody@example.com is in line'))
      );
      await page
        .getByRole('link', { name: 'Open a spot as its link would' })
        .click();
      record(
        'the link opens a spot',
        (await titled(page, 'Your spot')) &&
          (await shows(page.getByText('#112', { exact: true })))
      );
      await page.goto(`${base}spot/long-gone`);
      record(
        'a link that has run out asks for a new one',
        (await titled(page, 'Check your spot')) &&
          (await shows(page.getByText('That link has run out')))
      );
      await page.close();
    }

    if (scenarios.includes('invite')) {
      const record = recorder('invite');
      const page = await open('joined');
      await page
        .context()
        .grantPermissions(['clipboard-read', 'clipboard-write'], {
          origin: new URL(url).origin,
        });
      const copied = () => page.evaluate(() => navigator.clipboard.readText());
      const link = await page.getByLabel('Your invite link').inputValue();
      await page.getByRole('button', { name: 'Copy', exact: true }).click();
      await page.waitForTimeout(200);
      record(
        'the link copies as shown',
        (await copied()) === link,
        await copied()
      );
      await page.getByRole('button', { name: 'Copy an invite' }).click();
      await page.waitForTimeout(200);
      const words = await copied();
      record(
        'an invite copies in words, with the link',
        words !== link && words.endsWith(link)
      );
      const card = page.locator('main');
      record(
        'nobody is offered the wave they are already in',
        !(await card.innerText()).includes('friends put you in wave')
      );
      record(
        'the steps say how many friends have joined',
        (await page.getByLabel('2 of 3 friends have joined').count()) === 1
      );
      await page.goto(`${base}spot/${link.split('/').pop()}`);
      record(
        'the link shared doesn’t open the spot',
        await titled(page, 'Check your spot')
      );

      // A friend joins by it, then leaves, so the demo shows Ana's spot again.
      await page.goto(base + new URL(link).pathname.slice(1));
      await titled(page, 'A friend saved you a link');
      await join(page, 'ines@example.com');
      record(
        'a friend can join by the link',
        await titled(page, 'You’re in line')
      );
      record(
        'and is offered a sooner wave',
        (await card.innerText()).includes('3 friends put you in wave 3')
      );
      await leaveLine(page, 'ines@example.com');
      await openSpot(page);
      record(
        'which moves up whoever shared it',
        (await shows(page.getByText('The spot for ana@'))) &&
          (await shows(page.getByText('#52', { exact: true })))
      );
      // Three friends are as many as count, so the link promises no more.
      record(
        'and stops offering places after the third',
        await shows(page.getByText('as far as friends go'))
      );
      await page.goto(`${base}w/no-such-code`);
      record(
        'an invite nobody has says so',
        await titled(page, 'We don’t know that invite link')
      );
      await join(page, 'noor@example.com');
      record('and still lets you join', await titled(page, 'You’re in line'));
      await page.close();
    }

    if (scenarios.includes('leave')) {
      const record = recorder('leave');
      const page = await open('leave');
      const field = page.getByLabel('Email', { exact: true });
      const button = page.getByRole('button', {
        name: 'Remove me from the list',
      });
      await button.click();
      record(
        'it needs the address, and focus goes to it',
        (await shows(page.getByText('Enter the whole email address'))) &&
          (await field.evaluate(el => el === document.activeElement))
      );
      // Enter leaves the focus where it was, so only a status can say it.
      await field.press('Enter');
      record(
        'sent with Enter, it is said aloud',
        await shows(
          page
            .getByRole('status')
            .filter({ hasText: 'Enter the whole email address' })
        )
      );
      await field.fill('ana@example.com');
      await page.getByText('The wait is too long').click();
      await button.click();
      // Typed while it's being removed, which the answer doesn't repeat.
      await field.fill('somebody@example.com');
      record(
        'then it says who was removed, and focus goes to the title',
        (await titled(page, 'You’re off the list')) &&
          (await shows(page.getByText('If ana@example.com was in line'))) &&
          (await titleHasFocus(page))
      );
      await page.getByRole('link', { name: 'Back to Tapewright' }).click();
      record(
        'the line is one shorter',
        await shows(page.getByText('411 developers'))
      );
      await join(page, 'ines@example.com');
      record(
        'the next to join takes the place at the end',
        (await shows(page.getByText('#412', { exact: true }))) &&
          (await shows(page.getByText('412 developers in line')))
      );
      await leaveLine(page, 'ines@example.com');
      await askForSpot(page);
      await shows(page.getByText('This demo sends no email'));
      record(
        'with nobody left to show, no spot is offered',
        (await page.getByText('Open a spot as its link would').count()) === 0
      );
      await page.getByRole('link', { name: 'tapewright' }).first().click();
      await titled(page, 'Replay real traffic');
      await join(page, 'ana@example.com');
      record(
        'and the address can join again',
        await titled(page, 'You’re in line')
      );
      await page.close();
    }

    if (scenarios.includes('failures')) {
      const record = recorder('failures');
      // The line answers after half a second, so a wait that throws stands in
      // for a request that fails.
      const failing = async path => {
        const page = await open(path);
        await page.evaluate(() => {
          const wait = window.setTimeout;
          window.setTimeout = (run, ms, ...rest) => {
            if (ms === 500) throw new Error('offline');
            return wait(run, ms, ...rest);
          };
        });
        return page;
      };
      for (const [path, label, value, name, words] of [
        [
          '',
          'Your email',
          'ines@example.com',
          'Join the waitlist',
          'go through',
        ],
        [
          'spot',
          'Your email',
          'ana@example.com',
          'Email me my spot',
          'go through',
        ],
        [
          'leave',
          'Email',
          'ana@example.com',
          'Remove me from the list',
          'go through',
        ],
        [
          'confirm',
          'Confirmation code',
          '246810',
          'Confirm my email',
          'check that code',
        ],
      ]) {
        const page = await failing(path);
        await page.getByLabel(label, { exact: true }).first().fill(value);
        const button = page.getByRole('button', { name }).first();
        await button.click();
        record(
          `/${path} says a request failed, and can try again`,
          (await shows(page.getByText(words))) &&
            !(await button.evaluate(el => el.classList.contains('is-loading')))
        );
        await page.close();
      }
    }

    if (scenarios.includes('sections')) {
      const record = recorder('sections');
      const near = (page, id) =>
        settled(
          page,
          part => {
            const top = document
              .getElementById(part)
              ?.getBoundingClientRect().top;
            return top > -5 && top < 200;
          },
          id
        );
      // Two frames, so a scroll the page makes once it's drawn has happened.
      const place = page =>
        page.evaluate(
          () =>
            new Promise(done =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => done(Math.round(window.scrollY)))
              )
            )
        );
      const scrollTo = async (page, y) => {
        await page.waitForTimeout(200);
        await page.evaluate(to => window.scrollTo(0, to), y);
        await page.waitForTimeout(200);
      };
      // Clicked in the page, since the mouse would scroll to the link first.
      const go = async (page, path, part) => {
        await page
          .locator(`a[href="${path}"]`)
          .first()
          .evaluate(link => link.click());
        await page.locator(part).waitFor();
      };

      const page = await open('build-log#release-week-7');
      // The last release sits where the end of the page lets it.
      record(
        'a release opens by its link',
        await settled(page, () => {
          const box = document
            .getElementById('release-week-7')
            ?.getBoundingClientRect();
          return (
            window.scrollY > 0 && box.top > 0 && box.bottom < window.innerHeight
          );
        })
      );
      await scrollTo(page, 150);
      await go(page, '/why', '.tape-why');
      await page.goBack();
      await page.locator('#release-week-7').waitFor();
      const back = await place(page);
      record('Back returns to where the page was', back === 150, `${back}`);

      // The page a tab opened at and one a plain link reached keep their own
      // places, so Back to the first finds it at its top.
      await page.addInitScript(() => window.sessionStorage.clear());
      await page.goto('about:blank');
      await page.goto(`${base}why`);
      await go(page, '/build-log', '#release-week-7');
      await pressLink(page, '#release-week-7');
      await page.waitForTimeout(200);
      await scrollTo(page, 150);
      await go(page, '/why', '.tape-why');
      await page.goBack();
      await page.locator('#release-week-7').waitFor();
      const then = await place(page);
      record('and after a plain link to it', then === 150, `${then}`);
      await page.goBack();
      await page.goBack();
      await page.locator('.tape-why').waitFor();
      const top = await place(page);
      record(
        'the page the tab opened at keeps its own place',
        top === 0,
        `${top}`
      );

      // Between two sections of one page, Back moves to the first.
      await page.goto('about:blank');
      await page.setViewportSize({ width: 1280, height: 500 });
      await page.goto(`${base}build-log#release-week-9`);
      await near(page, 'release-week-9');
      await pressLink(page, '#release-week-7');
      const moved = await settled(
        page,
        () =>
          document.getElementById('release-week-9').getBoundingClientRect()
            .top < -5
      );
      await page.goBack();
      record(
        'Back between two sections moves to the first',
        moved && (await near(page, 'release-week-9'))
      );
      await page.close();
    }

    if (scenarios.includes('menu')) {
      const record = recorder('menu');
      const page = await open('why', 390);
      const nav = page.locator('.tape-nav');
      const why = nav.getByRole('link', { name: 'Why' });
      const spot = nav.getByRole('link', { name: 'Check your spot' });
      const burger = nav.getByRole('button', { name: /menu/i });
      record('it starts closed', !(await why.isVisible()));
      await burger.click();
      record(
        'it marks the page you are on',
        (await shows(why)) &&
          (await why.getAttribute('aria-current')) === 'page' &&
          (await spot.getAttribute('aria-current')) === null
      );
      await spot.click();
      record(
        'a link closes it',
        (await titled(page, 'Check your spot')) && !(await why.isVisible())
      );
      await burger.click();
      record(
        'and the button to a spot is marked on its page',
        (await shows(spot)) &&
          (await spot.getAttribute('aria-current')) === 'page'
      );
      await page.close();
    }

    if (scenarios.includes('widths')) {
      const record = recorder('widths');
      for (const width of [390, 320])
        for (const path of PAGES) {
          const page = await open(path, width, { clock: LONG });
          // Nothing pans, and nothing reaches past the page's edge, but the
          // drawing and the terminal's lines, which scroll in their own box.
          const over = await page.evaluate(() => {
            const wide = document.documentElement.clientWidth;
            const cut = [...document.querySelectorAll('main *, footer *')]
              .filter(element => {
                if (
                  element.closest('svg, pre') ||
                  getComputedStyle(element).visibility === 'hidden'
                )
                  return false;
                const box = element.getBoundingClientRect();
                return (
                  box.width > 1 &&
                  box.height > 1 &&
                  (box.right > wide + 1 || box.left < -1)
                );
              })
              .map(
                element =>
                  element.textContent.trim().slice(0, 40) || element.className
              );
            return {
              pans: document.documentElement.scrollWidth > wide,
              cut,
            };
          });
          record(
            `/${path} fits ${width} px`,
            !over.pans && over.cut.length === 0,
            over.cut.slice(0, 3).join(' | ')
          );
          // The viewer is loaded after the page.
          await page
            .getByRole('button', { name: 'Pages and demo tools' })
            .waitFor();
          const under = await page.evaluate(() => {
            const isFixed = element => {
              for (let at = element; at; at = at.parentElement)
                if (getComputedStyle(at).position === 'fixed') return true;
              return false;
            };
            const button = [...document.querySelectorAll('button')].find(
              one => one.getClientRects().length > 0 && isFixed(one)
            );
            if (!button) return ['no button'];
            const edge = button.getBoundingClientRect();
            return [...document.querySelectorAll('main :is(h1, h2, p, dt, dd)')]
              .filter(element => {
                const words = document.createRange();
                words.selectNodeContents(element);
                return [...words.getClientRects()].some(
                  line =>
                    line.right > edge.left &&
                    line.left < edge.right &&
                    line.bottom > edge.top &&
                    line.top < edge.bottom
                );
              })
              .map(element => element.textContent.trim().slice(0, 40));
          });
          record(
            `/${path} at ${width} px opens with no words under the viewer's button`,
            under.length === 0,
            under.join(' | ')
          );
          await page.close();
        }
    }
  } finally {
    await browser.close();
  }
  return results;
}
