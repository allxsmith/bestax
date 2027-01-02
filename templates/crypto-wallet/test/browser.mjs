/**
 * Purslet in Chromium and WebKit, against a build of it
 * (`browser-test crypto-wallet`): a payment by keyboard and the slip it's
 * read from, a near copy of an address, a site's limits and its request, the
 * rest of the pages, the extension's window, and pages that fit at each width.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

/* global document, window, location */

export const SCENARIOS = [
  'send',
  'copy',
  'sites',
  'plugged',
  'pages',
  'window',
  'widths',
];

const JUNO = 'lw-p3ra-7ngs-2kdw-v9xe-m4th';
const COPY = 'lw-p3ra-7ngs-8zqc-v9xe-m4th';
const PAGES = [
  '/',
  '/?show=reach',
  '/send',
  '/send/juno/120/OATM',
  `/send/${COPY}/120/OATM`,
  '/receive',
  '/ask',
  '/activity',
  '/addresses',
  '/networks',
  '/recovery',
  '/extension',
  '/unlock',
  '/no',
];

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
    const open = async (path = '/', options = {}, prepare = null) => {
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
      await prepare?.(page);
      await page.goto(`${root}${path}`);
      await page.locator('h1').first().waitFor();
      return page;
    };
    const button = (page, name) =>
      page.getByRole('button', { name, exact: true });
    /** A site's Change or Cut off, whose name ends with the coin it's for. */
    const siteButton = (page, name) =>
      page.getByRole('button', { name: new RegExp(`^${name}`) });
    const heading = (page, name) =>
      page.getByRole('heading', { level: 1, name }).waitFor();
    const total = page => page.locator('.purse-total').first().innerText();
    const focused = page =>
      page.evaluate(() => {
        const at = document.activeElement;
        return (
          at?.getAttribute('aria-label') ||
          at?.labels?.[0]?.textContent ||
          at?.textContent ||
          ''
        ).trim();
      });
    /** Presses Tab until the control of this name has the focus. */
    const tabTo = async (page, name) => {
      for (let i = 0; i < 40; i += 1) {
        await page.keyboard.press(TAB);
        if ((await focused(page)) === name) return;
      }
      throw new Error(`Tab never reached ${name}`);
    };
    const slip = page => page.locator('.slip');
    /**
     * A page whose wallet answers as the demo's never does: each pattern is
     * replaced in the built code, and one that isn't there fails the test.
     */
    const openWith = async (path, edits, options) => {
      const missing = new Set(edits.map(([pattern]) => pattern));
      // Before the first load, since a browser may keep the code it has.
      const rewrite = page =>
        page.route('**/*.js', async route => {
          const response = await route.fetch();
          let body = await response.text();
          for (const [pattern, to] of edits)
            if (pattern.test(body)) {
              body = body.replace(pattern, to);
              missing.delete(pattern);
            }
          await route.fulfill({ response, body });
        });
      const page = await open(path, options, rewrite);
      if (missing.size)
        throw new Error(`Not in the build: ${[...missing].join(', ')}`);
      return page;
    };

    const all = {
      async send() {
        const record = recorder('send');
        const page = await open('/send');
        await tabTo(page, 'Juno Tillery');
        await page.keyboard.press('Enter');
        record(
          'picking somebody fills in their address',
          (await page.getByLabel('Who to').inputValue()) === JUNO
        );
        await tabTo(page, 'How much');
        await page.keyboard.type('9,000');
        await page.keyboard.press(TAB);
        await page.getByText('is the most you can send').waitFor();
        record(
          'more than there is can’t be sent, and there is no slip for it',
          (await button(page, 'Send it').count()) === 0
        );
        await page.getByLabel('How much').fill('120');
        await slip(page).getByText('1,719.96 OATM').waitFor();
        const told = await slip(page).innerText();
        record(
          'the slip says what goes, to whom, the fee and what is left',
          ['120 OATM', 'Juno Tillery', '0.04 OATM', '1,719.96 OATM'].every(
            words => told.includes(words)
          )
        );
        const before = await total(page);
        await page.getByLabel('How much').focus();
        await tabTo(page, 'Send it');
        await page.keyboard.press('Enter');
        await heading(page, 'It’s on its way');
        record(
          'sending says so, with the focus on it',
          (await focused(page)).includes('120 OATM to Juno Tillery'),
          await focused(page)
        );
        await heading(page, 'It’s there');
        record(
          'it arrives, and the purse has less in it',
          before.includes('3,999.80') &&
            (await total(page)).includes('3,879.76'),
          await total(page)
        );
        await page.getByText('See it in Activity').click();
        const first = page.locator('main .move').first();
        await first.getByText('Juno Tillery').waitFor();
        record(
          'and it heads the activity',
          (await first.innerText()).includes('120 OATM')
        );

        await page.goto(`${root}/send/juno/13/OATM`);
        await button(page, 'Send it').click();
        const problem = page.locator('.slip-problem');
        await problem.waitFor();
        record(
          'a payment that fails says so on the slip, and nothing leaves',
          (await problem.innerText()).includes('Nothing was sent') &&
            (await total(page)).includes('3,999.80'),
          await problem.innerText()
        );
        await page.getByLabel('How much').fill('20');
        await slip(page).getByText('1,819.96 OATM').waitFor();
        record(
          'and isn’t said of the next one',
          (await problem.count()) === 0 &&
            (await button(page, 'Send it').isVisible())
        );
        await button(page, 'Savings, my own').click();
        await button(page, 'Send it').waitFor();
        record(
          'an address on another network brings its coin, and nothing is wrong',
          (await page.getByLabel('Coin', { exact: true }).inputValue()) ===
            'marlstone/PBLT' &&
            (await page.locator('.send-fields [aria-invalid=true]').count()) ===
              0
        );
        await button(page, 'Send it').click();
        await heading(page, 'It’s there');
        await page.locator('.purse-actions a', { hasText: 'Send' }).click();
        await page.getByLabel('Who to').waitFor();
        record('the purse’s Send starts another', true);
        await page.context().close();
      },

      async copy() {
        const record = recorder('copy');
        const page = await open(`/send/${COPY}/120/OATM`);
        const marks = page.locator('.look mark');
        await marks.first().waitFor();
        record(
          'a near copy is caught, with the part that differs marked',
          (await marks.allInnerTexts()).join() === '8zqc,2kdw',
          (await marks.allInnerTexts()).join()
        );
        await button(page, 'Send it anyway').waitFor();
        record(
          'the slip’s first button goes back, not on',
          (await page.locator('.slip-actions .button').first().innerText()) ===
            'Go back'
        );
        await button(page, 'Use Juno’s address').click();
        await button(page, 'Send it').waitFor();
        record(
          'the real address takes its place',
          (await page.getByLabel('Who to').inputValue()) === JUNO &&
            (await marks.count()) === 0
        );
        await page.getByLabel('Who to').fill('lw-p3ra');
        await page.getByLabel('Who to').press('Enter');
        await page.getByText('That isn’t a whole address').waitFor();
        record(
          'an address cut short is refused on the page',
          (await page.getByLabel('Who to').getAttribute('aria-invalid')) ===
            'true' && (await button(page, 'Send it').count()) === 0
        );

        await page.goto(`${root}/addresses`);
        await button(page, 'Add an address').click();
        await page.getByLabel('Who it is').fill('Juno again');
        await page.getByLabel('Their address').fill(COPY);
        await button(page, 'Save it').click();
        await page.getByText('near copy of Juno Tillery').waitFor();
        record('and a near copy can’t be saved as a new address', true);
        await page.context().close();
      },

      async sites() {
        const record = recorder('sites');
        const page = await open('/');
        await heading(page, '$929.80 could leave without asking you');
        await siteButton(page, 'Change what Gullmarket can take').click();
        const field = page.getByLabel(/^No more than/);
        await field.fill('900');
        await button(page, 'Set the limit').click();
        await page.getByText('this can only be less').waitFor();
        record('a limit can’t be raised from here', true);
        await field.fill('100');
        await field.press('Enter');
        await heading(page, '$529.80 could leave without asking you');
        record('lowering one brings the amount in reach down', true);

        await siteButton(page, 'Cut off Old Quay Auctions').focus();
        await page.keyboard.press('Enter');
        await button(page, 'Leave it').click();
        record(
          'backing out of cutting a site off leaves it, and the focus returns',
          await page
            .waitForFunction(() =>
              document.activeElement
                ?.getAttribute('aria-label')
                ?.startsWith('Cut off Old Quay')
            )
            .then(() => true)
        );
        for (const site of [
          'Old Quay Auctions',
          'Gullmarket',
          'Tidepool Games',
          'Lanternfish Letters',
        ]) {
          await siteButton(page, `Cut off ${site}`).click();
          await button(page, 'Cut it off').click();
          await siteButton(page, `Cut off ${site}`).waitFor({
            state: 'detached',
          });
        }
        await heading(page, 'Nothing leaves without asking you');
        record('with every site cut off, nothing is in reach', true);

        await page.getByRole('link', { name: 'Look' }).click();
        await heading(page, 'Gullmarket is asking');
        await page.getByRole('radio', { name: 'No limit' }).click();
        record(
          'with no limit, the first button sets one instead',
          (await page.locator('.slip-actions .button').first().innerText()) ===
            'Set a limit instead'
        );
        await button(page, 'Set a limit instead').click();
        await button(page, 'Allow this').click();
        await heading(page, 'Gullmarket can take up to 1 TNSY');
        await page.getByText('See what’s in reach').click();
        await heading(page, '$412.50 could leave without asking you');
        record('allowing up to a limit puts that much in reach', true);

        await page.goto(`${root}/ask`);
        await button(page, 'Refuse').click();
        await heading(page, 'You refused Gullmarket');
        record(
          'refusing leaves what is in reach as it was',
          (await page.locator('.purse').innerText()).includes('$929.80')
        );

        await page.goto(`${root}/send/juno/3.2/TNSY`);
        await button(page, 'Send it').click();
        await page.locator('.sent').waitFor();
        await page.getByRole('link', { name: 'Look' }).click();
        await heading(page, 'Gullmarket is asking');
        record(
          'a request for a coin that has run out can’t be allowed',
          await button(page, 'Allow this').isDisabled()
        );
        await page.context().close();
      },

      async plugged() {
        const record = recorder('plugged');

        const small = await openWith('/ask', [
          [/limit:.none.(\},why:)/, 'limit:"0.5"$1'],
        ]);
        await slip(small).getByText('0.5 TNSY', { exact: true }).waitFor();
        record(
          'a site that asked for a limit can’t be given more than it asked for',
          (await small.getByRole('radio', { name: 'No limit' }).count()) === 0,
          (await small.getByRole('radio').allInnerTexts()).join(', ')
        );
        await small.context().close();

        const unpriced = await openWith('/', [[/price:2\.15,/, '']]);
        const title = await unpriced.locator('main h1').innerText();
        record(
          'a coin with no price still counts as in reach',
          title === '$800.80 and your MSWK could leave without asking you' &&
            (await unpriced.locator('.leather').innerText()).includes(
              '$800.80 and your MSWK'
            ),
          title
        );
        await unpriced.context().close();

        // A payment's arrival has the purse read again, and by then another
        // site's request is the first.
        const popup = await openWith(
          '/popup.html',
          [
            [
              /asks:async\(\)=>([\w$]+)\.filter/,
              'asks:async()=>(globalThis.withAnother?[{...$1[0],id:"other",grant:{...$1[0].grant,site:"Somebody Else"}},...$1]:$1).filter',
            ],
          ],
          { viewport: { width: 360, height: 600 } }
        );
        await button(popup, 'Unlock the demo').click();
        await button(popup, 'Send').click();
        await button(popup, 'Juno Tillery').click();
        await popup.getByLabel('How much').fill('120');
        await popup.getByLabel('How much').press('Enter');
        await button(popup, 'Send it').click();
        await heading(popup, 'It’s on its way');
        await button(popup, 'Back to the purse').click();
        await button(popup, 'Look').click();
        await popup.getByRole('radio', { name: 'No limit' }).click();
        await popup.evaluate(() => {
          globalThis.withAnother = true;
        });
        // Longer than the demo's payment takes to arrive and be read.
        await popup.waitForTimeout(5500);
        const asking = await popup.locator('h1').innerText();
        await button(popup, 'Back').click();
        await popup.getByText('Somebody Else is asking').waitFor();
        record(
          'another site’s request doesn’t take the place of the one being read',
          asking === 'Gullmarket is asking',
          asking
        );
        await popup.context().close();
      },

      async pages() {
        const record = recorder('pages');
        const page = await open('/activity');
        const rows = page.locator('main .move');
        await rows.first().waitFor();
        await page.getByRole('radio', { name: 'Sites' }).click();
        await page.getByText('Took 75 OATM').waitFor();
        await rows
          .filter({ hasText: 'Marrow Lane' })
          .first()
          .waitFor({ state: 'detached' });
        record('Activity shows what sites took alone', true);
        await page.getByRole('searchbox').fill('nothing like it');
        await rows.first().waitFor({ state: 'detached' });
        record(
          'and says when nothing matches',
          (await page.locator('main').innerText()).includes('Nothing')
        );

        await page.goto(`${root}/networks`);
        await page
          .locator('main .row', { hasText: 'Marlstone' })
          .locator('.switch')
          .click();
        await page
          .locator('.coins')
          .getByText('Pebblet')
          .waitFor({ state: 'detached' });
        record('switching a network off puts its coins away', true);

        // By its tab: a load of the page would start the demo afresh.
        await page.getByRole('link', { name: 'Recovery' }).click();
        await siteButton(page, 'Check again').first().click();
        await page.getByText('Checked today').first().waitFor();
        record('a way back can be checked', true);
        record(
          'no page has a field for a phrase',
          (await page.locator('main :is(input, textarea)').count()) === 0
        );

        await button(page, 'Lock').click();
        await heading(page, 'Your purse is shut');
        await page.goBack();
        await heading(page, 'Your purse is shut');
        record('locking shuts it, and the back button doesn’t open it', true);
        await button(page, 'Unlock the demo').click();
        await page.locator('.purse').waitFor();
        record('unlocking goes back to where you were', true, page.url());
        await page.context().close();
      },

      async window() {
        const record = recorder('window');
        const page = await open('/popup.html', {
          viewport: { width: 360, height: 600 },
        });
        await button(page, 'Unlock the demo').click();
        await button(page, 'Send').click();
        await button(page, 'Juno Tillery').click();
        await page.getByLabel('How much').fill('120');
        await page.getByLabel('How much').press('Enter');
        await button(page, 'Send it').click();
        await heading(page, 'It’s there');
        await button(page, 'Back to the purse').click();
        record(
          'the extension’s window sends',
          (await total(page)).includes('3,879.76')
        );
        await button(page, 'Look').click();
        await button(page, 'Back').click();
        await button(page, 'Look').click();
        await button(page, 'Allow this').click();
        await heading(page, 'Gullmarket can take up to 1 TNSY');
        await button(page, 'Back to the purse').click();
        record(
          'and answers a site’s request',
          (await button(page, 'Look').count()) === 0
        );
        await page.reload();
        await heading(page, 'Your purse is shut');
        record(
          'it opens shut each time, at its own address',
          await page.evaluate(() => location.pathname.endsWith('popup.html'))
        );
        await page.context().close();
      },

      async widths() {
        const record = recorder('widths');
        for (const width of [1440, 1024, 820, 390, 320]) {
          const page = await open('/', { viewport: { width, height: 844 } });
          const wide = [];
          for (const path of PAGES) {
            await page.goto(`${root}${path}`);
            await page.locator('h1').first().waitFor();
            await page.waitForTimeout(300);
            const over = await page.evaluate(
              () => document.documentElement.scrollWidth - window.innerWidth
            );
            if (over > 0) wide.push(`${path} by ${over}`);
          }
          record(`every page fits ${width}`, !wide.length, wide.join(', '));
          await page.context().close();
        }
        const still = await open('/unlock');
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
