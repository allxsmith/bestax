/**
 * What only a browser can show of the paper: the day line under a keyboard, a
 * pointer and a back button, an old front page that stays marked down its
 * length, the live page's held updates, and the forms.
 *
 *   pnpm --filter @allxsmith/bestax-docs browser-test newspaper
 */
/* global document, getComputedStyle, window */

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1440, height: 900 };
const BRIDGE = '/stories/swing-bridge-reopens';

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
    await page.locator('h1').first().waitFor();
  };
  await go(path);
  return { page, go, errors };
}

const heading = page => page.locator('main h1').innerText();
const focused = page =>
  page.evaluate(() => {
    const at = document.activeElement;
    return at?.getAttribute('aria-label') || at?.id || at?.className || '';
  });
/**
 * Whether the list of what to fix has the focus, with so many in it. It asks
 * for the list itself, since Safari's engine gives the focus to the page's
 * main when a button is clicked, and the list is inside that.
 */
const onProblems = (page, count) =>
  settles(() =>
    page.evaluate(
      wanted =>
        document.activeElement?.matches('[role="alert"]') &&
        document.activeElement.querySelectorAll('li').length === wanted,
      count
    )
  );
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

const SCENARIOS = {
  async day(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/');
    const line = page.getByRole('radiogroup', { name: 'The front page at' });
    const now = line.getByRole('radio', { name: /5:40 pm/ });
    const sticky = () =>
      page
        .locator('.day-head')
        .evaluate(node => getComputedStyle(node).position);

    expect('opens on now', await now.isChecked());
    expect(
      'and takes no focus',
      await page.evaluate(() => document.activeElement === document.body)
    );
    const newest = await heading(page);
    await now.focus();
    await page.keyboard.press('ArrowLeft');
    expect(
      'an arrow goes back an hour',
      await settles(() =>
        line.getByRole('radio', { name: /2:45 pm/ }).isChecked()
      )
    );
    expect('and the lead with it', (await heading(page)) !== newest);
    expect('and the address', page.url().endsWith('?at=1445'), page.url());
    expect(
      'says so',
      await settles(async () =>
        (
          await page
            .locator('[role=status]')
            .allInnerTexts()
            .catch(() => [])
        ).some(text => text.includes('as it stood at 2:45 pm'))
      )
    );
    expect(
      'an old page is named',
      await page
        .getByRole('heading', { name: 'The front page at 2:45 pm' })
        .isVisible()
    );
    expect('has no Live on it', !(await page.locator('.live-tag').count()));
    await page.evaluate(() => window.scrollTo(0, 1400));
    await page.waitForTimeout(150);
    const top = await page
      .locator('.day-head')
      .evaluate(node => node.getBoundingClientRect().top);
    expect('and stays marked down the page', Math.abs(top) < 1, top);
    await page.getByRole('button', { name: 'Back to now' }).click();
    expect(
      'goes back to now',
      await settles(async () => (await heading(page)) === newest)
    );
    expect('with the bar let go', (await sticky()) !== 'sticky');
    expect(
      'and the keyboard on the line',
      await settles(() =>
        now.evaluate(node => node === document.activeElement)
      ),
      await focused(page)
    );

    await page.locator('.day-line').scrollIntoViewIfNeeded();
    const box = await page.locator('.day-line').boundingBox();
    await page.mouse.move(box.x + box.width - 2, box.y + 11);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + 11, { steps: 6 });
    await page.mouse.move(box.x + box.width * 0.02, box.y + 11, { steps: 6 });
    await page.mouse.up();
    expect(
      'slides to the first hour',
      await settles(() =>
        line.getByRole('radio', { name: /6:00 am/ }).isChecked()
      )
    );
    await page.reload();
    expect(
      'and a reload keeps it',
      await settles(() =>
        line.getByRole('radio', { name: /6:00 am/ }).isChecked()
      )
    );
    await page.locator('main h1 a').click();
    expect(
      'whose lead opens that version',
      await settles(() => page.url().includes('version=1')),
      page.url()
    );
    await go('/?at=1220');
    await page
      .getByRole('link', { name: /See what changed/ })
      .first()
      .click();
    const under = await settles(() =>
      page.evaluate(() => {
        const title = document.querySelector('#changes');
        const bar = document.querySelector('.day-head.is-past');
        if (!title || !bar || window.scrollY < 200) return '';
        const gap =
          title.getBoundingClientRect().top -
          bar.getBoundingClientRect().bottom;
        return gap >= 0 ? 'clear' : '';
      })
    );
    expect('what changed is clear of the bar', under === 'clear');
    await page.setViewportSize({ width: 800, height: 900 });
    await go('/');
    await page.locator('.day-line').scrollIntoViewIfNeeded();
    const short = await page.locator('.day-line').boundingBox();
    await page.mouse.move(short.x + short.width - 12, short.y + 11);
    await page.mouse.down();
    await page.mouse.move(short.x + short.width - 130, short.y + 11, {
      steps: 8,
    });
    await page.mouse.up();
    await page.waitForTimeout(200);
    expect(
      'a short slide stays put',
      page.url().includes('at=1445'),
      page.url()
    );
    await go('/?at=0300');
    expect('an hour it has not got is now', (await heading(page)) === newest);
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async story(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, BRIDGE);
    const marks = page.locator('.story-words mark');
    expect('marks what is new', (await marks.count()) >= 3);
    await page.getByText('Mark what’s new', { exact: true }).click();
    expect(
      'until asked not to',
      await settles(async () => !(await marks.count()))
    );
    await page
      .getByRole('link', { name: /Read this version/ })
      .last()
      .click();
    expect(
      'opens the first version',
      await settles(() =>
        page
          .getByText(/as it stood at 6:00 am/)
          .first()
          .isVisible()
      )
    );
    expect('with no Live on it', !(await page.locator('.live-tag').count()));
    await page.getByRole('link', { name: 'Read the latest' }).click();
    expect(
      'and comes back',
      await settles(() => !page.url().includes('version'))
    );
    await go('/stories/nothing-of-the-sort');
    expect(
      'a story it has not got says so',
      /no page/.test(await heading(page))
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async live(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/live/bridge-day');
    const items = page.locator('.live-update');
    const before = await items.count();
    await page.getByRole('button', { name: 'Show 2 new updates' }).click();
    expect(
      'lets the new ones in',
      await settles(async () => (await items.count()) === before + 2)
    );
    expect(
      'with the keyboard on the newest',
      (await focused(page)) === (await items.first().getAttribute('id')),
      await focused(page)
    );
    await page.evaluate(() => {
      window.location.hash = 'main';
    });
    await page.waitForTimeout(150);
    expect(
      'and a link past the menu keeps them',
      (await items.count()) === before + 2
    );
    await page.getByRole('button', { name: 'Show earlier updates' }).click();
    expect(
      'adds earlier ones',
      await settles(async () => (await items.count()) > before + 2)
    );
    await page.getByText('Key moments', { exact: true }).click();
    const key = await settles(async () => {
      const count = await items.count();
      return count < before + 2 && count;
    });
    expect('key moments are fewer', key > 0, key);
    await go('/live/bridge-day#at-0930');
    expect(
      'a link to an early one shows it',
      await settles(() => page.locator('#at-0930').isVisible())
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async forms(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/opinion/letters', {
      viewport: PHONE,
    });
    const send = page.getByRole('button', { name: 'Send the letter' });
    await send.click();
    expect('lists what to fix, and goes there', await onProblems(page, 5));
    await page.getByRole('link', { name: 'Write your letter' }).click();
    expect(
      'each a link to its field',
      (await focused(page)) === 'letter-letter'
    );
    await page.locator('#letter-letter').fill('One.');
    await page.locator('#letter-letter').fill('');
    expect(
      'a problem that comes back stays out of the list',
      !(await page.getByRole('link', { name: 'Write your letter' }).count())
    );
    await page.locator('#letter-letter').fill('word '.repeat(201));
    await page.locator('#letter-name').fill('Ida Fontaine');
    await page.locator('#letter-street').fill('Ferry Row');
    await page.locator('#letter-email').fill('ida@wrenmouth.example ');
    await page.getByText('You can print this').click();
    await send.click();
    expect(
      'keeps it to 200 words',
      await settles(() =>
        page.getByRole('link', { name: /200 words/ }).isVisible()
      )
    );
    // The list takes the focus a frame after it shows, and the letter would
    // lose what is typed in that frame.
    expect('and goes to the list again', await onProblems(page, 1));
    await page.locator('#letter-letter').fill('Bring back the boat.');
    await send.click();
    expect(
      'thanks the writer',
      await settles(async () => (await heading(page)).includes('Ida Fontaine'))
    );

    await go('/subscribe');
    await page.getByText('Yearly, two months free').click();
    expect(
      'yearly is ten months',
      await settles(() => page.getByText('$60').isVisible())
    );
    await page.getByRole('link', { name: 'Become a supporter' }).click();
    expect(
      'and joining keeps it',
      await settles(() => page.getByText('$60 a year').isVisible())
    );
    expect(
      'and so does changing the plan',
      (
        await page
          .getByRole('link', { name: 'Change plan' })
          .getAttribute('href')
      ).includes('bill=yearly')
    );
    await page.locator('#join-name').fill('Casey');
    await page.locator('#join-email').fill('casey@wrenmouth.example');
    await page.getByRole('button', { name: 'Join', exact: true }).click();
    expect(
      'joins',
      await settles(async () => (await heading(page)).includes('Casey'))
    );

    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await go('/');
    await menu.click();
    await page.locator('#menu').getByRole('link', { name: 'Harbor' }).click();
    await settles(() => page.url().endsWith('/sections/harbor'));
    await page.goBack();
    await settles(() => !page.url().endsWith('/sections/harbor'));
    expect(
      'the menu is shut on the way back',
      !(await page.locator('#menu').count())
    );
    await go('/sections/harbor');
    await page.getByRole('button', { name: 'Older stories' }).click();
    expect(
      'older stories take the keyboard',
      await settles(() =>
        page.evaluate(
          () => document.activeElement?.closest('.story-list') !== null
        )
      )
    );

    await go('/opinion');
    await page.getByRole('button', { name: /Answer and/ }).click();
    expect(
      'a poll wants an answer',
      await page.getByText('Pick one first.').isVisible()
    );
    await page.getByText('Keep it for weekends').click();
    await page.getByRole('button', { name: /Answer and/ }).click();
    expect(
      'and counts it',
      await settles(() => page.getByText(/1,208 readers/).isVisible())
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async finding(tools) {
    const { expect } = tools;
    const { page, go, errors } = await open(tools, '/search');
    const field = page.getByRole('searchbox', { name: 'Search the Bell' });
    await field.pressSequentially('ferry');
    expect('keeps what is typed', (await field.inputValue()) === 'ferry');
    expect('in the address', page.url().includes('q=ferry'), page.url());
    const many = await page.locator('.results article').count();
    await page
      .getByRole('combobox', { name: 'Section' })
      .selectOption('opinion');
    expect(
      'a section narrows it',
      await settles(async () => {
        const count = await page.locator('.results article').count();
        return count > 0 && count < many;
      })
    );
    await field.fill('a(b');
    expect(
      'odd signs are only words',
      await page.getByText('Nothing about “a(b”').isVisible()
    );

    await go('/saved');
    const takes = page.getByRole('button', { name: /^Take off/ });
    for (let left = (await takes.count()) - 1; left >= 0; left -= 1) {
      await takes.first().click();
      await settles(async () => (await takes.count()) === left);
      const at = await focused(page);
      expect(
        `${left} left, and the keyboard has a place`,
        left ? at.startsWith('Take off') : at === 'saved-title',
        at
      );
    }
    await page.reload();
    expect(
      'and stay off',
      await settles(() => page.getByText('Nothing saved yet').isVisible())
    );
    expect('no errors', errors.length === 0, errors);
    await page.context().close();
  },

  async widths(tools) {
    const { expect } = tools;
    for (const width of [320, 390, 768, 820, 1023, 1024, 1440]) {
      const { page, go, errors } = await open(tools, '/', {
        viewport: { width, height: 900 },
      });
      for (const path of [
        '/',
        '/?at=1220',
        BRIDGE,
        '/live/bridge-day',
        '/charts/two-years-without-a-bridge',
        '/sections/harbor',
        '/opinion',
        '/writers/nerys-ablewhite',
        '/search?q=ferry',
        '/subscribe',
        '/saved',
      ]) {
        await go(path);
        const over = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(`${path} fits ${width}`, over <= 0, over);
      }
      await go('/');
      const laps = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.day-stop .control-label')]
          .filter(node => node.getBoundingClientRect().height > 2)
          .map(node => node.getBoundingClientRect());
        return boxes
          .slice(1)
          .filter((box, at) => box.width > 1 && box.left < boxes[at].right)
          .length;
      });
      expect(`the hours keep apart at ${width}`, laps === 0, laps);
      expect(`no errors at ${width}`, errors.length === 0, errors);
      await page.context().close();
    }
  },

  async scheme(tools) {
    const { expect } = tools;
    const { page } = await open(tools, '/');
    const lightness = place =>
      page
        .locator(place)
        .first()
        .evaluate(node => {
          const [r, g, b] = getComputedStyle(node)
            .backgroundColor.match(/[\d.]+/g)
            .map(Number);
          return (r + g + b) / 3;
        });
    expect('a light page', (await lightness('.day-head')) > 200);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    expect(
      'turns dark',
      await settles(async () => (await lightness('.day-head')) < 60)
    );
    const ink = () =>
      page
        .locator('.brass-box h2')
        .evaluate(node => getComputedStyle(node).color);
    expect(
      'with ink on the brass still',
      /^rgb\(2\d, 2\d, 2\d\)/.test(await ink()),
      await ink()
    );
    await page.reload();
    expect('and stays dark', (await lightness('.day-head')) < 60);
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
        log?.(`newspaper: ${name} in ${engine}`);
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
