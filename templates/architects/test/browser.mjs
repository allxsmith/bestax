/**
 * Eavesholt in Chromium and WebKit, against a build of it
 * (`browser-test architects`): walking the street by keyboard, button and
 * drag, the buildings' pages, a visitor's own building and its form, and pages
 * that fit at each width.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */

/* global document, window */

export const SCENARIOS = ['street', 'building', 'yours', 'widths'];

const PAGES = [
  '/',
  '/buildings/reedmace-house',
  '/buildings/tern-street',
  '/buildings/saltmarsh-library',
  '/buildings/heron-tower',
  '/buildings/oxbow-school',
  '/buildings/larkmoor-clinic',
  '/yours',
  '/how',
  '/who',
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
    const open = async (path = '/', options = {}) => {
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
      await page.goto(`${root}${path}`);
      await page.locator('main h1').waitFor();
      return page;
    };
    const focused = page =>
      page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    const main = page => page.locator('main');

    const all = {
      async street() {
        const record = recorder('street');
        const page = await open();
        const view = page.getByRole('region', { name: 'The street' });
        const slider = page.getByRole('slider', {
          name: 'Walk along the street',
        });
        const gone = () => view.evaluate(street => street.scrollLeft);
        const seen = () => slider.getAttribute('aria-valuetext');
        record(
          'every building is on the street, as a link',
          (await view.getByRole('link').count()) === 8 &&
            (await seen()).startsWith('Reedmace House to'),
          await seen()
        );

        await slider.focus();
        for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowRight');
        await page.waitForFunction(
          () => document.querySelector('.scroll-area-viewport').scrollLeft > 380
        );
        record('the arrow keys walk along it', (await gone()) === 400);
        const isLeft = await slider.evaluate(each =>
          each.dispatchEvent(
            new window.KeyboardEvent('keydown', {
              key: 'ArrowLeft',
              altKey: true,
              bubbles: true,
              cancelable: true,
            })
          )
        );
        record('Alt and an arrow is left to the browser', isLeft);
        await page.keyboard.press('End');
        await page.waitForFunction(() =>
          document
            .querySelector('.small-street input')
            .getAttribute('aria-valuetext')
            .endsWith('Larkmoor Clinic')
        );
        record('and End goes to the far end', true, await seen());

        const right = page.getByRole('button', { name: 'Walk right' });
        const left = page.getByRole('button', { name: 'Walk left' });
        const end = await gone();
        record(
          'the far end has nowhere further right to go',
          (await right.getAttribute('aria-disabled')) === 'true' &&
            (await left.getAttribute('aria-disabled')) === 'false'
        );
        await left.click();
        await page.waitForFunction(
          was =>
            document.querySelector('.scroll-area-viewport').scrollLeft < was,
          end
        );
        record('and the button walks back', true);

        await page.keyboard.press('Home');
        await view.evaluate(street => street.scrollTo({ left: 0 }));
        await page.waitForFunction(
          () => document.querySelector('.small-street input').value === '0'
        );
        const box = await slider.boundingBox();
        const middle = box.y + box.height / 2;
        await page.mouse.move(box.x + 60, middle);
        await page.mouse.down();
        await page.mouse.move(box.x + 160, middle, { steps: 5 });
        await page.mouse.move(box.x + 260, middle, { steps: 5 });
        await page.mouse.up();
        // 200 of the small street's pixels, in the street's own.
        const feet =
          (200 / box.width) *
          (await view.evaluate(street => street.scrollWidth));
        const moved = await gone();
        record(
          'the box drags the street along at its own scale',
          Math.abs(moved - feet) < 30,
          `${moved} of ${Math.round(feet)}`
        );

        const library = view.getByRole('link', { name: /Saltmarsh Library/ });
        record(
          'a building says its size',
          /80 feet wide and 36 high/.test(await library.textContent())
        );
        const at = await gone();
        await library.focus();
        await page.keyboard.press('Enter');
        await page
          .getByRole('heading', { name: 'Saltmarsh Library' })
          .waitFor();
        await main(page).getByRole('link', { name: 'The street' }).click();
        await view.waitFor();
        const back = await gone();
        record(
          'the street opens where you left it',
          Math.abs(back - at) < 500 && back > 0,
          `${at}, then ${back}`
        );
        await page.context().close();

        const phone = await open('/', {
          viewport: { width: 390, height: 844 },
        });
        const pieces = phone.getByRole('list', { name: 'The street' });
        const scales = await pieces
          .locator('svg')
          .evaluateAll(drawn =>
            drawn.map(
              svg =>
                svg.getBoundingClientRect().width / svg.viewBox.baseVal.width
            )
          );
        record(
          'on a phone each has a piece of street, all at one scale',
          scales.length === 8 &&
            scales.every(scale => Math.abs(scale - scales[0]) < 0.001)
        );
        await phone.context().close();
      },

      async building() {
        const record = recorder('building');
        const page = await open('/buildings/saltmarsh-library');
        record(
          'the rooms and the slice are in words too',
          (await page
            .getByRole('img', { name: /Reading room, 50 by 28/ })
            .count()) === 1 &&
            (await page
              .getByRole('img', { name: /cut down the middle/ })
              .count()) === 1
        );
        // Every building once, and round to the first.
        const names = [];
        for (let i = 0; i < 8; i += 1) {
          names.push(await page.locator('main h1').textContent());
          const next = main(page).getByRole('link', {
            name: /^(Next door|Back at the start)/,
          });
          const name = await next.locator('strong').textContent();
          await next.click();
          await page.getByRole('heading', { name, level: 1 }).waitFor();
        }
        record(
          'next door goes all the way round the street',
          new Set(names).size === 8 &&
            (await page.locator('main h1').textContent()) === names[0],
          names.join(', ')
        );
        record(
          'and the page’s heading takes the focus',
          (await focused(page)) === names[0],
          await focused(page)
        );

        await page.goto(`${root}/buildings/larkmoor-clinic`);
        await page.locator('main h1').waitFor();
        const words = await main(page).textContent();
        record(
          'one that is still being built says so',
          words.includes('Will cost') && words.includes('OpensSeptember')
        );
        await page.goto(`${root}/buildings/nothing`);
        await page.getByRole('heading', { name: /Nobody has built/ }).waitFor();
        record('an address with no building says so', true);
        await page.context().close();
      },

      async yours() {
        const record = recorder('yours');
        const page = await open('/yours');
        const guess = page.locator('.guess');
        record(
          'starts with a house, and what it might cost',
          (await guess.textContent()).includes('$450,000 to $600,000')
        );
        await page.getByLabel('Wide, in feet').fill('40');
        await page.getByRole('button', { name: 'More, floors' }).focus();
        await page.keyboard.press('Enter');
        const said = await page
          .getByRole('status')
          .filter({ hasText: 'About' })
          .textContent();
        record(
          'a bigger one costs more, and it is said',
          (await guess.textContent()).includes('3,600 square feet') &&
            said.includes('About $760,000 to $1,010,000'),
          said
        );
        const drawing = page.getByRole('img', { name: /^Yours, 40 feet wide/ });
        const wide = await drawing.evaluate(each => {
          const mine = each.querySelector('.yours rect');
          const top = each.querySelector('svg').viewBox.baseVal;
          return [
            Number(mine.getAttribute('width')),
            Number(mine.getAttribute('height')),
            -top.y,
          ];
        });
        record(
          'and stands that wide and that high, under the top of the drawing',
          wide[0] === 40 && wide[1] === 33 && wide[2] > 33,
          wide.join(' ')
        );

        const send = page.getByRole('button', { name: 'Send it' });
        await send.click();
        await page.getByText('Tell us where it is').waitFor();
        record(
          'an empty form says what is missing, and goes to the first field',
          await page
            .getByLabel('Where is it?')
            .evaluate(field => field === document.activeElement)
        );
        await page.getByLabel('Where is it?').fill('The lane behind the mill');
        await page.getByLabel('What isn’t working now?').fill('Too dark');
        await page.getByLabel('Your name').fill('Barnaby Stroud');
        await page.getByLabel('Email or phone').fill('call me');
        await send.click();
        await page.getByText('Give us an email address').waitFor();
        record('and a way to answer has to be one', true);

        await page.getByRole('link', { name: 'How it goes' }).click();
        await page.getByRole('heading', { name: /in five steps/ }).waitFor();
        await page.goBack();
        await page.getByLabel('Your name').waitFor();
        record(
          'a look at another page keeps the size and what was typed',
          (await page.getByLabel('Your name').inputValue()) ===
            'Barnaby Stroud' &&
            (await page.getByLabel('Wide, in feet').inputValue()) === '40'
        );

        await page.getByLabel('Email or phone').fill('fail@example.com');
        await send.click();
        await page.getByText(/That didn’t send/).waitFor();
        record(
          'one that didn’t send says so where the focus is, and keeps the words',
          /didn’t send/.test(await focused(page)) &&
            (await page.getByLabel('Your name').inputValue()) ===
              'Barnaby Stroud',
          await focused(page)
        );

        await page.getByLabel('Email or phone').fill('555-0107');
        await page.keyboard.press('Enter');
        await page
          .getByRole('heading', { name: 'Ines has it, Barnaby' })
          .waitFor();
        record(
          'one that did says what went, and the focus is there',
          /40 by 30 feet, on three floors\.\s*Where: The lane behind the mill/.test(
            await focused(page)
          ) && (await focused(page)).includes('555-0107'),
          await focused(page)
        );
        await page
          .getByRole('button', { name: 'Tell us about another' })
          .click();
        await page.waitForFunction(
          () =>
            document.activeElement?.labels?.[0]?.textContent === 'Where is it?'
        );
        record(
          'and another starts empty, on its first field',
          (await page.getByLabel('Your name').inputValue()) === ''
        );

        // A message goes on without the page it was typed on.
        await page.getByLabel('Where is it?').fill('The old kiln');
        await page.getByLabel('Your name').fill('Idony Marsh');
        await page.getByLabel('Email or phone').fill('555-0107');
        await send.click();
        await page.getByRole('link', { name: 'How it goes' }).click();
        await page.getByRole('heading', { name: /in five steps/ }).waitFor();
        await page.goBack();
        await page
          .getByRole('heading', { name: 'Ines has it, Idony' })
          .waitFor();
        record('one sent on the way to another page is still said to be', true);

        // Typed past the most, it comes back to it.
        await page.getByLabel('Wide, in feet').fill('900');
        await page.keyboard.press(TAB);
        record(
          'a size past the most comes back to it',
          (await page.getByLabel('Wide, in feet').inputValue()) === '80'
        );
        await page.context().close();
      },

      async widths() {
        const record = recorder('widths');
        for (const width of [2560, 1440, 1024, 820, 390, 320]) {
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
          await page.context().close();
        }
        // The biggest there is, and the name beside it, on the smallest phones.
        for (const width of [390, 320]) {
          const page = await open('/yours', {
            viewport: { width, height: 844 },
          });
          for (const [label, most] of [
            ['Wide, in feet', '80'],
            ['Floors', '4'],
          ]) {
            await page.getByLabel(label, { exact: true }).fill(most);
            await page.keyboard.press(TAB);
          }
          const right = await page
            .locator('.beside-names strong')
            .last()
            .evaluate(name => name.getBoundingClientRect().right);
          record(
            `beside the biggest, the name stays in the margin at ${width}`,
            right <= width - 16,
            `${right}`
          );
          await page.context().close();
        }
        const huge = await open('/', {
          viewport: { width: 3600, height: 900 },
        });
        record(
          'with the whole street in sight, there is nothing to walk with',
          !(await huge.getByRole('slider').isVisible()) &&
            (await huge
              .getByRole('link', { name: /Larkmoor Clinic/ })
              .isVisible())
        );
        const moving = await huge.evaluate(
          () =>
            document
              .getAnimations()
              .filter(animation => animation.playState === 'running').length
        );
        record('nothing moves under reduced motion', moving === 0, `${moving}`);
        await huge.context().close();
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
