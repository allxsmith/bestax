/**
 * What only a browser can show of Fobwick: the pieces falling and moving, the
 * steps and where the focus goes after each, the search, and every width.
 *
 *   pnpm --filter @allxsmith/bestax-docs browser-test fobwick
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

const heading = page => page.locator('main h1').innerText();
const reads = (page, words) =>
  settles(async () => (await heading(page)) === words);
const look = (page, name) => page.getByRole('radio', { name }).click();
const drawing = page => page.locator('.mobile:visible').first();
const says = (page, words) =>
  settles(async () =>
    (await drawing(page).getAttribute('aria-label')).includes(words)
  );
/** How far down the drawing a piece is, from 0 to 1. */
const depthOf = async (page, number) => {
  const all = await drawing(page).boundingBox();
  const piece = await drawing(page)
    .locator('.piece', { hasText: new RegExp(`^${number}$`) })
    .boundingBox();
  return (piece.y + piece.height / 2 - all.y) / all.height;
};
const focused = page =>
  page.evaluate(() => document.activeElement?.textContent.trim() ?? '');
const done = page => page.getByRole('button', { name: /^Done with/ });
/** Makes the made-up key store fail, or answer again. */
const turn = (page, mood = '') =>
  page.evaluate(now => localStorage.setItem('fobwick-store', now), mood);
/** What stays under the notice when it gets the focus there. */
const covered = notice =>
  notice.evaluate(async one => {
    const found = [];
    for (const each of document.querySelectorAll('main :is(a, button)')) {
      if (!each.checkVisibility()) continue;
      document.activeElement?.blur();
      window.scrollBy(0, each.getBoundingClientRect().top);
      each.focus();
      await new Promise(resolve => window.requestAnimationFrame(resolve));
      if (each.getBoundingClientRect().top < one.getBoundingClientRect().bottom)
        found.push(each.textContent);
    }
    return found;
  });

const SCENARIOS = {
  async falling(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/');
    expect(
      'takes no focus',
      await page.evaluate(() => document.activeElement === document.body)
    );
    expect(
      'says what stops',
      (await heading(page)) === 'Turn off the refund key and five things stop'
    );
    expect(
      'and how it got out',
      await page
        .getByText('The refund key was left in an old script.')
        .isVisible()
    );
    expect('everything hangs', (await depthOf(page, 1)) < 0.6);
    await look(page, 'Off now');
    expect('off now', await reads(page, 'Five things are on the floor'));
    expect('a piece is on the floor', (await depthOf(page, 2)) > 0.8);
    expect('the drawing says so', await says(page, 'Refund page: fallen'));
    expect(
      'and the list does',
      (await page.getByText('Stops', { exact: true }).count()) === 2
    );
    expect(
      'it is in the address',
      await settles(() => page.url().endsWith('?show=off'))
    );
    await page.reload();
    expect(
      'a reload keeps it',
      await reads(page, 'Five things are on the floor')
    );
    await look(page, 'After the swap');
    expect('after', await reads(page, 'The old key is off, and nothing fell'));
    expect('hangs again', (await depthOf(page, 2)) < 0.85);
    expect('from the new key', await says(page, 'Refund page: on the new key'));
    await look(page, 'As it is');
    await page.getByRole('link', { name: 'what falls' }).click();
    expect(
      'the line shows what falls',
      await reads(page, 'Five things are on the floor')
    );
    expect(
      'from the top',
      await settles(() =>
        page.evaluate(() => document.defaultView.scrollY === 0)
      )
    );
    await page.getByRole('link', { name: 'Timetable key' }).click();
    expect(
      'another key starts as it is',
      await reads(page, 'Turn off the timetable key and three things stop')
    );
    await look(page, 'Off now');
    expect(
      'a script nobody runs stops unnoticed',
      await settles(() => page.getByText('Stops, unnoticed').isVisible())
    );
    await go('/keys/backup?show=off');
    expect(
      'an unknown one stops, we think',
      await page.getByText('Stops, we think').isVisible()
    );
    expect(
      'and asks the nine',
      await page.getByText('Ask the nine').isVisible()
    );
    await go('/?show=sideways');
    expect(
      'a view that is not one is as it is',
      (await heading(page)).startsWith('Turn off')
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async swap(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/');
    await page.getByRole('link', { name: 'Replace it safely' }).click();
    expect('the steps', await reads(page, 'Replace the refund key'));
    expect('one step can be done', (await done(page).count()) === 1);
    expect(
      'five would fall',
      await page.getByText('five things would fall').first().isVisible()
    );
    await done(page).focus();
    await page.keyboard.press('Enter');
    expect(
      'the focus goes to the next',
      await settles(async () =>
        (await focused(page)).includes('Move the refund page')
      ),
      await focused(page)
    );
    await page.keyboard.press('Enter');
    expect('its piece moves', await says(page, 'Refund page: on the new key'));
    expect(
      'the other does not',
      await says(page, 'Canceled-sailing run: hanging')
    );
    expect(
      'two would still fall',
      await settles(() =>
        page.getByText('two things would still fall').first().isVisible()
      )
    );
    expect(
      'it is said',
      await settles(async () =>
        (await page.locator('main [role=status]').allInnerTexts()).some(words =>
          words.includes('two things would still fall')
        )
      )
    );
    await page.getByRole('link', { name: 'One key' }).click();
    expect(
      'the key says so',
      await reads(page, 'Turn off the refund key and two things stop')
    );
    await look(page, 'Off now');
    expect(
      'and the list is for both',
      await settles(() =>
        page.getByRole('heading', { name: 'What happened to each' }).isVisible()
      )
    );
    expect(
      'only what is left falls',
      await says(page, 'Refund page: on the new key')
    );
    await page.getByRole('link', { name: 'All keys' }).click();
    expect(
      'and the wall does',
      await settles(() =>
        page.getByText('Two things would still stop.').isVisible()
      )
    );
    await page.reload();
    expect(
      'a reload keeps it',
      await settles(() =>
        page.getByText('Two things would still stop.').isVisible()
      )
    );
    await go('/replace/refund');
    for (const step of [
      'canceled-sailing',
      'Wait a day',
      'Turn the old one off',
    ]) {
      await settles(async () => (await done(page).innerText()).includes(step));
      await done(page).click();
    }
    expect('the old key is off', await says(page, 'Refund key, turned off'));
    await done(page).click();
    expect(
      'and finished',
      await settles(() =>
        page.getByText('The new key is in place').first().isVisible()
      )
    );
    expect('with nothing left to press', (await done(page).count()) === 0);
    await go('/');
    expect(
      'a replaced key says it held',
      await reads(page, 'The refund key is off, and nothing fell')
    );
    expect('with no views', (await page.getByRole('radio').count()) === 0);
    await go('/replace/times');
    for (const step of ['Make a new one', 'timetable upload']) {
      await settles(async () => (await done(page).innerText()).includes(step));
      await done(page).click();
    }
    await settles(async () =>
      (await done(page).innerText()).includes('winter timetable script')
    );
    await go('/keys/times?show=off');
    expect(
      'an idle script falls and nobody would miss it',
      (await heading(page)) === 'Nothing anyone would miss fell'
    );
    await go('/keys');
    expect('four are left', await reads(page, 'Four keys out in the open'));
    await go('/replace/refund');
    await page
      .getByRole('button', { name: /^Undo “Move the refund page”/ })
      .click();
    expect(
      'undoing one undoes those after it',
      await settles(
        async () =>
          (await page.getByRole('button', { name: /^Undo “/ }).count()) === 1
      )
    );
    expect(
      'and its button has the focus',
      await settles(async () =>
        (await focused(page)).includes('Move the refund page')
      )
    );
    await page.getByRole('button', { name: 'Undo every step' }).click();
    expect(
      'every step can go at once',
      await settles(
        async () =>
          (await page.getByRole('button', { name: /^Undo/ }).count()) === 0
      )
    );
    expect(
      'and the focus stays on the page',
      await settles(() =>
        page.evaluate(() => document.activeElement?.id === 'main')
      )
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  /** A key store that fails keeps what it said before, and says so. */
  async failing(tools) {
    const { expect } = tools;
    const { page, errors } = await open(tools, '/replace/refund');
    const notice = page.getByRole('alert');
    await turn(page, 'down');
    await done(page).press('Enter');
    expect(
      'a step it did not take is told',
      await settles(async () =>
        (await notice.allInnerTexts())
          .join()
          .startsWith('The key store didn’t take all of that.')
      )
    );
    expect(
      'and the steps stay as they were',
      (await page.getByRole('button', { name: /^Undo “/ }).count()) === 0
    );
    await notice.evaluate(one => one.setAttribute('data-told', ''));
    await done(page).press('Enter');
    expect(
      'a second one is told again',
      await settles(
        async () =>
          (await notice.count()) === 1 &&
          (await notice.getAttribute('data-told')) === null
      )
    );
    await page.setViewportSize({ width: 1440, height: 640 });
    await page.evaluate(() => {
      const { top } = document.querySelector('.swap').getBoundingClientRect();
      window.scrollBy(0, top + 60);
    });
    expect(
      'on a wide screen it is clear of the drawing',
      await settles(() =>
        notice.evaluate(one => {
          const frame = document.querySelector('.swap .frame');
          const { top, bottom } = frame.getBoundingClientRect();
          return (
            window.scrollY > 0 &&
            top >= one.getBoundingClientRect().bottom &&
            bottom <= window.innerHeight
          );
        })
      )
    );
    await page.setViewportSize({ width: 390, height: 640 });
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight)
    );
    expect(
      'on a phone it is in view from the foot of the page',
      await settles(() =>
        notice.evaluate(one => {
          const { top, bottom } = one.getBoundingClientRect();
          return window.scrollY > 0 && top >= 0 && bottom <= window.innerHeight;
        })
      )
    );
    const under = await covered(notice);
    expect('and covers nothing that gets the focus', under.length === 0, under);
    await turn(page);
    await done(page).press('Enter');
    expect(
      'once it is back the step goes through and the notice leaves',
      await settles(
        async () =>
          (await notice.count()) === 0 &&
          (await page.getByRole('button', { name: /^Undo “/ }).count()) === 1
      )
    );
    await turn(page, 'down');
    await done(page).press('Enter');
    await settles(async () => (await notice.count()) === 1);
    await turn(page);
    await page.getByRole('link', { name: 'All keys' }).press('Enter');
    await reads(page, 'Five keys out in the open');
    expect(
      'the next page leaves the notice behind',
      await settles(async () => (await notice.count()) === 0)
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async finding(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/keys');
    expect('five keys', (await heading(page)) === 'Five keys out in the open');
    expect(
      'and where it does not look',
      await page.getByText('nobody has found').isVisible()
    );
    const card = await page.locator('.wall-card').nth(1).boundingBox();
    await page.mouse.click(card.x + 30, card.y + 30);
    expect(
      'a card opens its own key',
      await reads(page, 'Turn off the backup key and four things stop')
    );
    await page.getByRole('link', { name: 'Replace it', exact: true }).click();
    expect(
      'the pages stay with it',
      await reads(page, 'Replace the backup key')
    );
    await page.keyboard.press('ControlOrMeta+k');
    const search = page.getByRole('combobox');
    await settles(() => search.evaluate(el => el === document.activeElement));
    await search.fill('rota');
    await page.keyboard.press('Enter');
    expect(
      'the search finds what uses a key',
      await reads(page, 'Turn off the message key and six things stop')
    );
    expect(
      'and goes to it',
      await settles(() =>
        page.locator('#rota').evaluate(row => {
          const { top, bottom } = row.getBoundingClientRect();
          return top >= 0 && bottom <= document.documentElement.clientHeight;
        })
      )
    );
    expect(
      'which has the focus',
      await settles(() =>
        page.evaluate(() => document.activeElement?.id === 'rota')
      )
    );
    await go('/keys/spare');
    expect('no such key', (await heading(page)) === 'Nothing hangs here');
    await page.getByRole('link', { name: 'See all the keys' }).click();
    expect('and a way back', await reads(page, 'Five keys out in the open'));
    await go('/replace/spare');
    expect('nor its steps', (await heading(page)) === 'Nothing hangs here');
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async looks(tools) {
    const { expect } = tools;
    const { page, go } = await open(tools, '/', {
      viewport: PHONE,
      colorScheme: 'light',
    });
    const lightness = () =>
      page.evaluate(() => {
        const [r, g, b] = getComputedStyle(document.body)
          .backgroundColor.match(/[\d.]+/g)
          .map(Number);
        return (r + g + b) / 3;
      });
    expect('a light page', (await lightness()) > 200);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    expect('turns dark', await settles(async () => (await lightness()) < 60));
    await page.reload();
    expect(
      'and stays dark',
      await settles(async () => (await lightness()) < 60)
    );
    await go('/keys/texts');
    expect(
      'the key on show is in view',
      await settles(() =>
        page.locator('.key-picker [aria-current]').evaluate(pill => {
          const { left, right } = pill.getBoundingClientRect();
          return left >= 0 && right <= document.documentElement.clientWidth;
        })
      )
    );
    await page.context().close();

    const moving = await open(tools, '/', { reducedMotion: 'no-preference' });
    await look(moving.page, 'Off now');
    expect(
      'a piece falls',
      await settles(async () => (await depthOf(moving.page, 2)) > 0.8)
    );
    const held = await open(tools, '/');
    expect(
      'and only moves for those who take motion',
      await held.page
        .locator('.mobile:visible .piece')
        .first()
        .evaluate(piece => getComputedStyle(piece).transitionDuration === '0s')
    );
    await moving.page.context().close();
    await held.page.context().close();
  },

  async widths(tools) {
    const { expect } = tools;
    for (const width of [320, 390, 640, 768, 820, 1024, 1280, 1440]) {
      const { page, go } = await open(tools, '/', {
        viewport: { width, height: 900 },
      });
      for (const path of [
        '/',
        '/?show=off',
        '/keys/backup',
        '/keys/texts?show=after',
        '/keys',
        '/replace/times',
      ]) {
        await go(path);
        const wide = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(`${path} fits at ${width}`, wide <= 0, wide);
        const cut = await page
          .locator('.mobile.is-wide:visible .names text')
          .evaluateAll(all =>
            all
              .filter(text => {
                const { left, right } = text.getBoundingClientRect();
                return left < 0 || right > document.documentElement.clientWidth;
              })
              .map(text => text.textContent)
          );
        expect(`no name is cut off, ${path} at ${width}`, !cut.length, cut);
      }
      await page.context().close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const name of Object.keys(SCENARIOS)) {
        if (scenarios.length && !scenarios.includes(name)) continue;
        log?.(`fobwick: ${name} in ${engine}`);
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
