/**
 * Tricklewell in Chromium and WebKit, against a build of it
 * (`browser-test eth-faucet`): a claim by keyboard from the sign-in to the
 * bucket, every state the demo's panel can show, the list of claims and its
 * address, and pages that fit at each width.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

/* global document, window, getComputedStyle */

export const SCENARIOS = ['claim', 'states', 'again', 'claims', 'widths'];

const PAGES = ['/', '/claims', '/claims/T-18203', '/rules', '/privacy', '/no'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const root = url.replace(/\/$/, '');

  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    // Safari's Tab stops at fields alone, unless Option is down with it.
    const TAB = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    const errors = [];
    const recorder =
      scenario =>
      (step, ok, detail = '') => {
        const name = `${engine}: ${step}`;
        results.push({ scenario, step: name, ok, detail });
        log(
          `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${name}${detail ? ` :: ${detail}` : ''}`
        );
      };
    const open = async (path = '/', options = {}, ready) => {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: 'reduce',
        ...options,
      });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(`${path}: ${error.message}`));
      page.on('console', message => {
        // The server answers a deep address with the page and a 404, as a host
        // with no rewrites does.
        if (message.type() === 'error' && !/404/.test(message.text()))
          errors.push(`${path}: ${message.text()}`);
      });
      await ready?.(page);
      await page.goto(`${root}${path}`);
      await page.locator('main h1').waitFor();
      return page;
    };
    const focused = page =>
      page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    const openValves = page =>
      page.locator('.step .tag', { hasText: 'Open' }).count();
    /** Presses Tab until the control of this name has the focus. */
    const tabTo = async (page, name) => {
      for (let i = 0; i < 40; i += 1) {
        await page.keyboard.press(TAB);
        const at = await page.evaluate(() => {
          const control = document.activeElement;
          return (
            control?.getAttribute('aria-label') ||
            control?.labels?.[0]?.textContent ||
            control?.textContent ||
            ''
          ).trim();
        });
        if (at === name) return true;
      }
      return false;
    };
    /** Sets one part's behavior in the demo's panel, and shuts it. */
    const pick = async (page, part, name) => {
      await page.getByRole('button', { name: 'Try every state' }).click();
      await page
        .getByRole('radiogroup', { name: part })
        .getByRole('radio', { name, exact: true })
        .check();
      await page.keyboard.press('Escape');
      await page
        .getByRole('dialog', { name: 'Try every state' })
        .waitFor({ state: 'hidden' });
    };
    const signIn = async page => {
      await page.getByRole('button', { name: 'Use the demo account' }).click();
      await page.getByText('Casey Miller').waitFor();
    };
    const answer = async (page, sum = '12') => {
      await page.getByRole('button', { name: 'Answer a sum instead' }).click();
      await page.getByLabel('What is 7 plus 5?').fill(sum);
      await page.getByRole('button', { name: 'Check', exact: true }).click();
    };
    const notice = page => page.locator('.well-notice h2');

    const all = {
      async claim() {
        const record = recorder('claim');
        const page = await open();
        record('starts with every valve shut', (await openValves(page)) === 0);

        await tabTo(page, 'Use the demo account');
        await page.keyboard.press('Enter');
        await page.getByText('Casey Miller').waitFor();
        await page.waitForFunction(() =>
          document.activeElement?.textContent?.includes('Human check')
        );
        record(
          'signing in opens the first valve, and the focus goes to the check',
          (await openValves(page)) === 1,
          await focused(page)
        );

        await tabTo(page, 'Turn the wheel');
        for (let i = 0; i < 30; i += 1) await page.keyboard.press('ArrowRight');
        const turned = await page
          .getByRole('slider')
          .getAttribute('aria-valuetext');
        record(
          'the arrows turn the wheel to the top, and it says so',
          turned === 'The mark is 0 degrees from the top',
          turned
        );
        await tabTo(page, 'It’s at the top');
        await page.keyboard.press('Enter');
        await page.getByLabel('Where should it go?').waitFor();
        await page.waitForFunction(() =>
          document.activeElement?.textContent?.includes('Your address')
        );
        record('the check opens the second', (await openValves(page)) === 2);

        const field = page.getByLabel('Where should it go?');
        const own = await field.inputValue();
        await field.fill('0x12');
        await field.press('Enter');
        record(
          'a bad address is refused on the page, and nothing is sent',
          (await field.getAttribute('aria-invalid')) === 'true' &&
            (await openValves(page)) === 2 &&
            (await field.evaluate(input => input === document.activeElement)),
          await page.locator('.step .help').innerText()
        );
        // Longer than the mock takes to answer a claim.
        await page.waitForTimeout(1000);
        record(
          'and no claim was made of it',
          (await openValves(page)) === 2 && (await field.isVisible())
        );

        await field.fill(own);
        await field.press('Enter');
        await page.locator('#bucket', { hasText: 'On its way' }).waitFor();
        const pours = await page.locator('.waterline rect.pour').count();
        await page
          .locator('#bucket', { hasText: 'It’s there' })
          .waitFor({ timeout: 15_000 });
        record(
          'sending pours into the bucket until it has arrived',
          pours === 1 &&
            (await page.locator('.waterline rect.pour').count()) === 0
        );
        const left = page
          .locator('.well-hero .stat', { hasText: 'left today' })
          .locator('.stat-value');
        await page.waitForFunction(() =>
          document
            .querySelector('.well-hero .stat-value')
            ?.textContent?.startsWith('36')
        );
        record(
          'the claim comes out of the tank, and heads the list',
          (await left.innerText()) === '36' &&
            (await page
              .locator('.claims tbody tr')
              .first()
              .innerText()
              .then(row => row.includes('T-18205'))),
          await left.innerText()
        );

        await page.getByRole('link', { name: 'See your claim' }).click();
        await page
          .getByRole('heading', { level: 1, name: '0.5 test ETH arrived' })
          .waitFor();
        const told = await page.locator('main').innerText();
        record(
          'its page has each step’s time and when the next may be',
          told.includes('14:20:28 UTC') &&
            told.includes('It took 24 seconds') &&
            told.includes('From 14:20 tomorrow') &&
            told.includes(own.slice(-4))
        );
        await page
          .getByRole('link', { name: 'Claim', exact: true })
          .first()
          .click();
        await page.locator('.step').first().waitFor();
        record(
          'and the steps are as they were left',
          (await openValves(page)) === 3
        );
        await page.context().close();
      },

      async states() {
        const record = recorder('states');
        const page = await open();
        const shows = async (name, title, valves) => {
          await notice(page).filter({ hasText: title }).waitFor();
          const open = await openValves(page);
          record(
            name,
            open === valves && (await notice(page).count()) === 1,
            `${await notice(page).innerText()}, ${open} open`
          );
        };

        for (const [name, title] of [
          ['Too new an account', 'That account is too new'],
          ['Turned away', 'We can’t sign that account in'],
          ['Not answering', 'Sign-in isn’t answering'],
        ]) {
          await pick(page, 'Sign-in', name);
          await page
            .getByRole('button', { name: 'Use the demo account' })
            .click();
          await shows(`sign-in: ${name}`, title, 0);
        }
        await pick(page, 'Sign-in', 'Works');
        await signIn(page);

        await answer(page, '13');
        await shows('human check: a wrong sum', 'That check didn’t pass', 1);
        const told = page.getByText('That check didn’t pass. Nothing');
        const once = await told.count();
        await page
          .getByRole('button', { name: 'Answer a sum instead' })
          .click();
        await page.getByLabel('What is 7 plus 5?').fill('14');
        await page.keyboard.press('Enter');
        record(
          'a second refusal is said again, and the focus goes to the step',
          await page
            .waitForFunction(() => document.activeElement?.id === 'step-2')
            .then(() => true),
          await focused(page)
        );
        await told.nth(once).waitFor({ state: 'attached' });
        await page.getByRole('button', { name: 'Try again' }).click();
        record(
          'trying again puts the notice away and goes back to the step',
          (await notice(page).count()) === 0 &&
            (await page
              .waitForFunction(() => document.activeElement?.id === 'step-2')
              .then(() => true)),
          await focused(page)
        );
        for (const [name, title] of [
          ['Fails', 'That check didn’t pass'],
          ['Not answering', 'The human check isn’t answering'],
        ]) {
          await pick(page, 'Human check', name);
          await answer(page);
          await shows(`human check: ${name}`, title, 1);
        }
        await pick(page, 'Human check', 'Works');

        for (const [name, title, valves] of [
          ['Already claimed', 'You claimed today, at 09:12', 1],
          ['Day’s limit reached', 'Today’s tank is empty', 0],
          ['Reservoir dry', 'The reservoir is dry', 0],
          ['Paused', 'The faucet is paused', 0],
        ]) {
          await pick(page, 'Payout', name);
          await shows(`payout: ${name}`, title, valves);
        }

        await pick(page, 'Payout', 'Address refused');
        await answer(page);
        await page.getByRole('button', { name: /^Send me/ }).click();
        await shows('payout: Address refused', 'That address has been paid', 2);

        // A payout still going when another is started leaves the new one be.
        await pick(page, 'Payout', 'Works');
        await answer(page);
        await page.getByRole('button', { name: /^Send me/ }).click();
        await page.locator('#bucket', { hasText: 'On its way' }).waitFor();
        await pick(page, 'Payout', 'Slow');
        await answer(page);
        await page.getByRole('button', { name: /^Send me/ }).click();
        await shows('payout: Slow', 'Taking longer than usual', 3);

        await page.getByRole('button', { name: 'Try every state' }).click();
        await page.getByRole('button', { name: 'All back to working' }).click();
        await page.keyboard.press('Escape');
        await page
          .getByRole('button', { name: 'Use the demo account' })
          .waitFor();
        record(
          'all back to working starts again with no notice',
          (await notice(page).count()) === 0 && (await openValves(page)) === 0
        );
        await page.context().close();
      },

      async again() {
        const record = recorder('again');
        // The demo's clock never gets to the next day, so the day is made
        // shorter in the built code than a claim takes to arrive.
        const day = /(nextClaimAt:([\w$]+)&&new Date\(\2\.getTime\(\)\+)[\w$]+/;
        let isShort = false;
        const page = await open('/', {}, each =>
          each.route('**/*.js', async route => {
            const response = await route.fetch();
            const body = await response.text();
            if (day.test(body)) isShort = true;
            await route.fulfill({
              response,
              body: body.replace(day, (_, start) => `${start}2e4`),
            });
          })
        );
        if (!isShort) throw new Error('The wait isn’t in the build');
        await signIn(page);
        await answer(page);
        await page.getByRole('button', { name: /^Send me/ }).click();
        const last = page.getByRole('link', { name: 'See your last claim' });
        await last.waitFor();
        record(
          'once the wait is over the steps open again, with the last claim’s link',
          (await openValves(page)) === 1 &&
            (await page.locator('#bucket').innerText()) === '0.5 test ETH',
          await page.locator('#bucket').innerText()
        );
        await answer(page, '13');
        await notice(page)
          .filter({ hasText: 'That check didn’t pass' })
          .waitFor();
        record('a check that fails then is told', true);
        await answer(page);
        await page.getByRole('button', { name: /^Send me/ }).waitFor();
        record('the link stays past the check', await last.isVisible());
        // The demo's payout gives one claim, and refuses the second.
        await page.getByRole('button', { name: /^Send me/ }).click();
        await notice(page).filter({ hasText: 'claim' }).waitFor();
        record(
          'and so is a payout that says no',
          (await openValves(page)) === 2,
          await notice(page).innerText()
        );
        await page.context().close();
      },

      async claims() {
        const record = recorder('claims');
        const page = await open('/claims');
        const count = page.locator('.filters-count');
        const said = text => count.filter({ hasText: text }).waitFor();
        await said('1 to 12 of 127');
        await page.getByRole('radio', { name: '4 weeks' }).click();
        await said('of 3,685');
        await page.getByRole('button', { name: 'Next' }).click();
        await said('13 to 24');
        record(
          'pages through four weeks, and the address keeps the place',
          page.url().includes('days=4w') && page.url().includes('page=2'),
          new URL(page.url()).search
        );
        await page.reload();
        await said('13 to 24 of 3,685');
        await page.goBack();
        await said('1 to 12 of 3,685');
        record('a reload and the back button keep it', true);

        const search = page.getByRole('searchbox');
        await search.fill('t-1203');
        await search.evaluate(box => box.setSelectionRange(3, 3));
        await page.keyboard.type('82');
        record(
          'typing inside the search keeps the caret there',
          (await search.inputValue()) === 't-182203',
          await search.inputValue()
        );
        await search.fill('t-18203');
        await said('1 to 1 of 1');
        await search.fill('nothing like it');
        await said('No claims');
        await page.getByRole('button', { name: 'Show all four weeks' }).click();
        await said('1 to 12 of 3,685');
        record(
          'finds a claim by its number, and a search with no match has a way out',
          (await search.inputValue()) === ''
        );
        await page.context().close();

        // A claim followed on its own page, from before it arrives.
        const own = await open();
        await signIn(own);
        await answer(own);
        await own.getByRole('button', { name: /^Send me/ }).click();
        await own.locator('#bucket', { hasText: 'On its way' }).waitFor();
        await own.evaluate(() => {
          window.history.pushState(null, '', '/claims/T-18205');
          window.dispatchEvent(new window.PopStateEvent('popstate'));
        });
        await own
          .getByRole('heading', { level: 1, name: 'is on its way' })
          .waitFor();
        await own.getByRole('heading', { level: 1, name: 'arrived' }).waitFor();
        record(
          'a claim’s page says each step as it comes',
          (await own
            .getByText('0.5 test ETH arrived', { exact: true })
            .count()) === 2
        );
        await own.context().close();
      },

      async widths() {
        const record = recorder('widths');
        for (const width of [1440, 1024, 820, 390, 320]) {
          const page = await open('/', { viewport: { width, height: 844 } });
          const wide = [];
          for (const path of PAGES) {
            await page.goto(`${root}${path}`);
            await page.locator('main h1').waitFor();
            await page.waitForTimeout(300);
            const over = await page.evaluate(
              () => document.documentElement.scrollWidth - window.innerWidth
            );
            if (over > 0) wide.push(`${path} by ${over}`);
          }
          record(`every page fits ${width}`, !wide.length, wide.join(', '));
          await page.goto(`${root}/`);
          await page.locator('.tower .bxs').waitFor();
          // The tank's outlet, over the middle of the pipe it runs into.
          const apart = await page.evaluate(() => {
            const middle = (selector, share) => {
              const box = document
                .querySelector(selector)
                .getBoundingClientRect();
              return box.left + box.width * share;
            };
            const isLine =
              getComputedStyle(document.querySelector('.waterline')).display !==
              'none';
            return Math.abs(
              middle('.tower .bxs', 110 / 420) -
                (isLine
                  ? middle('.waterline > svg', 30 / 1200)
                  : middle('.riser-pipe', 0.5))
            );
          });
          record(
            `the tank meets its pipe at ${width}`,
            apart < 1.5,
            `${apart.toFixed(1)}px apart`
          );
          await page.context().close();
        }
        const still = await open();
        const moving = await still.evaluate(
          () =>
            document
              .getAnimations()
              .filter(animation => animation.playState === 'running').length
        );
        record('nothing moves under reduced motion', moving === 0, `${moving}`);
        await still.context().close();
      },
    };

    for (const scenario of scenarios) {
      try {
        await all[scenario]();
      } catch (error) {
        recorder(scenario)('ran to its end', false, error.message);
      }
    }
    recorder('errors')('no errors', errors.length === 0, errors.join(' | '));
    await browser.close();
  }
  return results;
}
