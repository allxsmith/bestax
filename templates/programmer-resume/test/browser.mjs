/**
 * What only a browser can show of the resume: the command and the buttons
 * agreeing, the keys, the find, the four views, and what comes out on paper.
 *
 *   pnpm --filter @allxsmith/bestax-docs browser-test programmer-resume
 */
/* global document, getComputedStyle, window */

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1440, height: 900 };

async function open(
  { browser, url },
  path,
  { viewport = DESK, ...options } = {}
) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: 'reduce',
    ...options,
  });
  await context.addInitScript(() =>
    localStorage.setItem('bestax-page-viewer', 'hidden')
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const go = async to => {
    await page.goto(new URL(to.slice(1), url).href);
    await page.locator('main h1').waitFor({ state: 'attached' });
  };
  await go(path);
  return { page, go, errors };
}

/** Waits for `read` to give a true value, and gives back the last it gave. */
async function settles(read, wait = 4000) {
  const end = Date.now() + wait;
  let value = await read();
  while (!value && Date.now() < end) {
    await new Promise(resolve => setTimeout(resolve, 60));
    value = await read();
  }
  return value;
}

const here = page => page.locator('[data-here]').getAttribute('data-entry');
const command = page => page.getByRole('textbox', { name: 'Command' });
/** Types a word to find, once the field has the focus. */
async function findWord(page, word) {
  const field = page.getByLabel('Find a word');
  await settles(() => field.evaluate(el => el === document.activeElement));
  await page.keyboard.type(word);
}

const SCENARIOS = {
  async command(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/');
    expect(
      'takes no focus',
      await page.evaluate(() => document.activeElement === document.body)
    );
    expect(
      'opens for a platform team',
      (await command(page).inputValue()) === 'resume --for platform --pages 1'
    );
    expect(
      'with room on the page',
      await settles(() => page.getByText(/\d+ lines? to spare/).isVisible())
    );
    expect(
      'and says what it leaves out',
      await page.getByText('4 lines left out.').isVisible()
    );
    await page.getByRole('radio', { name: 'tools' }).click();
    expect(
      'a button writes the command',
      await settles(
        async () =>
          (await command(page).inputValue()) === 'resume --for tools --pages 1'
      )
    );
    expect('and the address', page.url().endsWith('/?for=tools'), page.url());
    expect(
      'another reader gets other lines',
      (await page
        .locator('main')
        .getByText(/^Mentored five/)
        .isVisible()) &&
        !(await page
          .locator('main')
          .getByText(/^Cut night pages/)
          .count())
    );
    await command(page).fill('resume --pages=2 --for everyone --as log');
    await command(page).press('Enter');
    expect(
      'the command moves the buttons, in any order',
      await settles(
        async () =>
          (await page
            .getByRole('radio', { name: 'everyone' })
            .getAttribute('aria-checked')) === 'true' &&
          (await page
            .getByRole('radio', { name: 'log' })
            .getAttribute('aria-checked')) === 'true'
      )
    );
    expect(
      'and the address',
      page.url().endsWith('/log?for=everyone&pages=2'),
      page.url()
    );
    await command(page).fill('resume --for sales');
    await command(page).press('Enter');
    expect(
      'a wrong word is explained',
      await settles(() =>
        page
          .getByText('--for takes everyone, platform, or tools')
          .first()
          .isVisible()
      )
    );
    await command(page).press('Escape');
    expect(
      'Escape puts the command back',
      (await command(page).inputValue()).endsWith('--as log')
    );
    await command(page).fill('help');
    await command(page).press('Enter');
    expect(
      'help lists the keys',
      await settles(() => page.getByRole('dialog').isVisible())
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async keys(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/');
    await page.keyboard.press('j');
    expect('j goes to an entry', (await here(page)) === 'Ferrowby Freight');
    await page.keyboard.press('j');
    expect(
      'and the next, and says so',
      (await page.getByText('Ostrel Weather, 2 of 3').isVisible()) &&
        (await here(page)) === 'Ostrel Weather'
    );
    await page.keyboard.press('k');
    expect('k goes back', (await here(page)) === 'Ferrowby Freight');
    await page.getByRole('button', { name: 'Next entry' }).click();
    expect('so does a button', (await here(page)) === 'Ostrel Weather');
    await page.keyboard.press('v');
    expect(
      'v turns it into a manual page',
      await settles(() => page.url().endsWith('/man'))
    );
    await page.keyboard.press('f');
    await settles(() => page.url().endsWith('/man?for=tools'));
    await page.keyboard.press('2');
    expect(
      'f and 2 change the rest',
      await settles(
        async () =>
          page.url().endsWith('/man?for=tools&pages=2') &&
          (await command(page).inputValue()) ===
            'resume --for tools --pages 2 --as man'
      ),
      page.url()
    );
    await page.evaluate(() => {
      window.print = () => {
        window.hasPrinted = true;
      };
    });
    await page.keyboard.press('p');
    expect('p prints', await page.evaluate(() => window.hasPrinted));
    await page.keyboard.press(':');
    expect(
      'a colon goes to the command',
      await command(page).evaluate(node => node === document.activeElement)
    );
    await page.keyboard.type('j');
    expect(
      'where letters are letters',
      (await command(page).inputValue()) === 'j',
      await command(page).inputValue()
    );
    await page.keyboard.press('Escape');

    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await dialog.getByRole('switch').or(dialog.getByRole('checkbox')).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    const before = page.url();
    await page.keyboard.press('v');
    await page.waitForTimeout(200);
    expect('the keys can be turned off', page.url() === before);
    await page.reload();
    await page.keyboard.press('v');
    await page.waitForTimeout(200);
    expect('and stay off', page.url() === before);
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async find(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/');
    await page.keyboard.press('/');
    await findWord(page, 'rust');
    expect(
      'marks a word as it is typed',
      await settles(async () => (await page.locator('main mark').count()) === 3)
    );
    await page.keyboard.press('Enter');
    expect(
      'and counts it',
      await settles(() => page.getByText('“rust”, 1 of 3').isVisible())
    );
    await page.keyboard.press('n');
    expect(
      'n goes to the next',
      await settles(() => page.getByText('“rust”, 2 of 3').isVisible())
    );
    expect(
      'the printed copy has no marks',
      (await page.locator('.print-copy mark').count()) === 0
    );
    await page.keyboard.press('Escape');
    expect(
      'Escape clears it',
      await settles(async () => !(await page.locator('main mark').count()))
    );
    await go("/json?find=people's");
    expect(
      'finds what the file has folded away',
      await settles(async () => (await page.locator('main mark').count()) === 2)
    );
    for (const [word, count] of [
      ['castellow', 3],
      ['tarn hollow', 1],
      ['2018', 2],
      ['ask nicely', 1],
      ['rust ', 3],
    ]) {
      await go(`/?find=${word}`);
      expect(
        `finds “${word}”`,
        await settles(
          async () => (await page.locator('main mark').count()) === count
        ),
        await page.locator('main mark').count()
      );
    }
    await go('/?find=zebra');
    expect(
      'or says it is not there',
      await settles(() => page.getByText('“zebra”, not here').isVisible())
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async views(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/');
    await page.locator('main').getByRole('link', { name: 'mothlight' }).click();
    expect(
      'a project goes to its place in the log',
      await settles(
        async () => (await here(page).catch(() => '')) === 'mothlight'
      )
    );
    await go('/json');
    expect(
      'says what a part prints as',
      await page.getByText(/with two of its three lines/).isVisible()
    );
    await page.keyboard.press('j');
    expect('j goes along what folds', (await here(page)) === 'about');
    await page.keyboard.press('j');
    expect(
      'and calls a list by its name',
      (await here(page)) === 'work' &&
        (await page.getByText('work, 2 of 9').isVisible()),
      await here(page)
    );
    const projects = page.getByRole('button', { name: /"projects"/ });
    await projects.click();
    expect(
      'a part opens',
      (await projects.getAttribute('aria-expanded')) === 'true'
    );
    expect(
      'and is the one it speaks of',
      await page.getByText(/hedgediff and mothlight, two of three/).isVisible()
    );
    expect(
      'and only lists and jobs fold',
      (await page.locator('main button[aria-expanded]').count()) === 9,
      await page.locator('main button[aria-expanded]').count()
    );
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download' }).click();
    expect(
      'the file downloads',
      (await download).suggestedFilename() === 'resume.json'
    );
    await go('/nowhere');
    await page.getByRole('link', { name: 'Back to the resume' }).click();
    expect(
      'a wrong address leads back',
      await settles(() => page.getByText('4 lines left out.').isVisible())
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async print(tools) {
    const { browser, expect } = tools;
    const { page, go, errors } = await open(tools, '/man', {
      colorScheme: 'dark',
    });
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    expect(
      'prints the resume from any view',
      (await page.locator('.print-copy h1').isVisible()) &&
        !(await page.locator('.screen').isVisible()) &&
        !(await page.locator('[data-page-viewer-root]').isVisible())
    );
    expect(
      'in black on white',
      await page.evaluate(
        () =>
          getComputedStyle(document.body).backgroundColor ===
            'rgb(255, 255, 255)' &&
          getComputedStyle(document.querySelector('.print-copy h1')).color ===
            'rgb(17, 17, 17)'
      )
    );
    await page.setViewportSize({ width: 690, height: 900 });
    expect(
      'laid out for paper, however narrow',
      await page.locator('.print-copy .projects-in').first().isVisible()
    );
    await page.setViewportSize(DESK);
    // Only Chromium makes PDFs.
    if (browser.browserType().name() === 'chromium')
      for (const [path, pages] of [
        ['/', 1],
        ['/?for=tools', 1],
        ['/?for=everyone', 1],
        ['/?for=everyone&pages=2', 2],
      ])
        for (const format of ['Letter', 'A4']) {
          await go(path);
          const pdf = await page.pdf({ format, preferCSSPageSize: false });
          const count = pdf
            .toString('latin1')
            .match(/\/Type\s*\/Page\b/g).length;
          expect(`${path} is ${pages} on ${format}`, count === pages, count);
        }
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async widths(tools) {
    const { expect } = tools;
    for (const width of [320, 390, 768, 769, 820, 920, 1080, 1081, 1440]) {
      const { page, go, errors } = await open(tools, '/', {
        viewport: { width, height: 900 },
      });
      for (const path of [
        '/',
        '/?for=everyone&pages=2',
        '/?find=rust',
        '/man',
        '/log?for=everyone',
        '/json',
        '/nowhere',
      ]) {
        await go(path);
        // The body clips what sticks out, so each element is asked.
        const over = await page.evaluate(() => {
          const isHeld = node => {
            for (let up = node.parentElement; up; up = up.parentElement) {
              if (up === document.body) return false;
              if (getComputedStyle(up).overflowX !== 'visible') return true;
            }
            return true;
          };
          return [...document.querySelectorAll('.screen *')]
            .filter(node => {
              const { right, width, height } = node.getBoundingClientRect();
              return (
                width > 1 &&
                height > 1 &&
                right > document.documentElement.clientWidth + 1 &&
                !isHeld(node)
              );
            })
            .slice(0, 3)
            .map(node => node.className || node.tagName);
        });
        expect(`${path} fits ${width}`, over.length === 0, over);
      }
      expect(`no errors at ${width}`, errors.length === 0, errors);
      await page.context().close();
    }
  },

  async looks(tools) {
    const { expect } = tools;
    const { page, go } = await open(tools, '/', { viewport: PHONE });
    const lightness = () =>
      page.locator('.paper').evaluate(node => {
        const [r, g, b] = getComputedStyle(node)
          .backgroundColor.match(/[\d.]+/g)
          .map(Number);
        return (r + g + b) / 3;
      });
    expect('a light page', (await lightness()) > 200);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    expect('turns dark', await settles(async () => (await lightness()) < 60));
    await page.reload();
    expect('and stays dark', (await lightness()) < 60);
    await command(page).fill('copy');
    await command(page).press('Enter');
    expect(
      'a phone shows what a copy came to',
      await settles(() =>
        page.locator('.key-said', { hasText: 'imre@' }).isVisible()
      )
    );
    await page.getByRole('button', { name: 'Find' }).click();
    await findWord(page, 'go');
    await page.getByRole('button', { name: 'Done' }).click();
    expect(
      'a phone can find a word too',
      await settles(() =>
        page.getByRole('button', { name: 'Next match' }).isVisible()
      )
    );
    await go('/?pages=2');
    expect(
      'and sees where page two starts',
      await page.getByText('Page 2', { exact: true }).isVisible()
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const name of Object.keys(SCENARIOS)) {
        if (scenarios.length && !scenarios.includes(name)) continue;
        log?.(`programmer-resume: ${name} in ${engine}`);
        const expect = (step, ok, detail) => {
          if (!ok)
            log?.(
              `  failed: ${step}${detail ? ` (${JSON.stringify(detail)})` : ''}`
            );
          results.push({
            scenario: `${engine} ${name}`,
            step,
            ok: Boolean(ok),
            detail: ok ? undefined : JSON.stringify(detail),
          });
        };
        try {
          await SCENARIOS[name]({ browser, url, expect });
        } catch (error) {
          log?.(`  failed: runs (${String(error).split('\n')[0]})`);
          results.push({
            scenario: `${engine} ${name}`,
            step: 'runs',
            ok: false,
            detail: String(error),
          });
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
