/**
 * Hedgestile in Chromium and WebKit, against a build of its project
 * (`browser-test hedgestile`): a slider moves the runs and the address and
 * never the plan, a version is kept, used and removed, a goal, a limit and an
 * assumption change every page that reads them, what the browser kept is
 * checked before it's used, the keyboard gets everywhere, and no page scrolls
 * sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window, getComputedStyle */

const WIDTHS = [320, 390, 820, 1440];
const PAGES = [
  '/',
  '/what-if',
  '/what-if?save=1300&stopAt=65&college=300',
  '/goals/house',
  '/goals/college',
  '/goals/stop-work',
  '/today',
  '/budget',
  '/debts',
  '/assumptions',
  '/nowhere',
];
const KEY = 'hedgestile-plan';
const LIMITS = {
  rent: 2050,
  groceries: 900,
  school: 640,
  around: 450,
  trips: 400,
  eating: 350,
  bills: 380,
  else: 300,
  health: 250,
};

async function open(browser, url, path = '/', { stored, ...options } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...options,
  });
  const page = await context.newPage();
  if (stored !== undefined)
    await page.addInitScript(
      ([key, text]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, text);
      },
      [KEY, stored]
    );
  await page.goto(`${url.replace(/\/$/, '')}${path}`);
  await page.locator('h1').first().waitFor();
  return page;
}

/** Whether it holds within a few seconds: the page follows a change a moment later. */
async function until(check) {
  for (let tries = 0; tries < 80; tries += 1) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}
const shows = locator =>
  locator
    .first()
    .waitFor({ timeout: 8000 })
    .then(
      () => true,
      () => false
    );
const focused = locator =>
  until(() => locator.evaluate(node => node === document.activeElement));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const menu = (page, name) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });
const titled = (page, name) =>
  shows(page.getByRole('heading', { level: 1, name, exact: true }));
const search = page => page.evaluate(() => window.location.search);
const slider = (page, name) => page.getByRole('slider', { name, exact: true });
const row = (page, name) =>
  page.getByRole('row').filter({ has: page.getByRole('rowheader', { name }) });
const kept = page => page.evaluate(key => localStorage.getItem(key), KEY);
const said = (page, text) => shows(page.getByText(text, { exact: true }));

const SCENARIOS = {
  async plan({ browser, url, check }) {
    const page = await open(browser, url);
    await check.now('it opens on what the runs say', () =>
      titled(page, 'The plan holds in 80 runs of 100.')
    );
    await check.now('another run is walked when it’s picked', async () => {
      const before = await shows(page.getByText(/^A rough run, out of money/));
      await page.getByRole('radio', { name: 'A good one' }).press('Space');
      return before && shows(page.getByText(/^A good run, /));
    });
    await check.now('a goal opens from its card', async () => {
      await page.getByRole('link', { name: 'Nora’s college' }).click();
      return titled(page, 'Nora’s college, about three of four years.');
    });
    await check.now('and its change is tried beside the plan', async () => {
      await page
        .getByRole('link', { name: /^Try it on the whole plan/ })
        .click();
      return (
        (await shows(page.getByText(/^Was \$200/))) &&
        /^\?college=/.test(await search(page))
      );
    });
    await check.now('no page is without the words on advice', async () => {
      for (const path of PAGES) {
        const other = await open(browser, url, path);
        const has = await shows(
          other.getByText(/This is a demo, not financial advice\./)
        );
        await other.context().close();
        if (!has) return false;
      }
      return true;
    });
    await page.context().close();
  },

  async trying({ browser, url, check }) {
    const page = await open(browser, url, '/what-if');
    await check.now('nothing is changed at first', async () =>
      (await row(page, 'Runs that last to 95').innerText()).includes(
        '80 of 100'
      )
    );
    await check.now('a slider moves by the keyboard', async () => {
      await slider(page, 'Stop work at').press('ArrowRight');
      await slider(page, 'Stop work at').press('ArrowRight');
      return titled(page, '90 of 100, up from 80.');
    });
    await check.now('the address holds it once it rests', () =>
      until(async () => (await search(page)) === '?stopAt=65')
    );
    await check.now('the plan is as it was', async () => {
      const other = await page.context().newPage();
      await other.goto(url);
      const same = await titled(other, 'The plan holds in 80 runs of 100.');
      await other.close();
      return same && (await kept(page)) === null;
    });
    await check.now('a reload opens the same try', async () => {
      await page.reload();
      return titled(page, '90 of 100, up from 80.');
    });
    await check.now('going to another page and back keeps it', async () => {
      await menu(page, 'Budget').click();
      await titled(page, 'December ran $277 over.');
      await page.goBack();
      return titled(page, '90 of 100, up from 80.');
    });
    await check.now('the menu’s own link opens it with none', async () => {
      await menu(page, 'What if').click();
      return (
        (await until(async () => (await search(page)) === '')) &&
        shows(page.getByText('As planned', { exact: true }))
      );
    });
    await check.now('Put it back takes the changes off', async () => {
      await slider(page, 'Save for college').press('ArrowRight');
      await shows(page.getByText('Was $200', { exact: true }));
      await button(page, 'Put it back').click();
      return (
        (await until(
          async () =>
            (await page.getByText('Was $200', { exact: true }).count()) === 0
        )) && until(async () => (await search(page)) === '')
      );
    });
    await check.now('an address that couldn’t be is left out', async () => {
      await page.goto(
        `${url.replace(/\/$/, '')}/what-if?save=-5&stopAt=12.5&spend=x&returns=`
      );
      return (await page.getByText('As planned', { exact: true }).count()) > 4;
    });
    await page.context().close();
  },

  async versions({ browser, url, check }) {
    const page = await open(browser, url, '/what-if?stopAt=65');
    const dialog = page.getByRole('dialog');
    await check.now('one without a name isn’t kept', async () => {
      await button(page, 'Keep as a version').click();
      await dialog.getByRole('button', { name: 'Keep it' }).click();
      return (
        (await said(dialog, 'Give it a name')) &&
        focused(dialog.getByLabel('What to call it'))
      );
    });
    await check.now('nor one with a name that’s taken', async () => {
      await dialog.getByLabel('What to call it').fill(' out EARLY ');
      await page.keyboard.press('Enter');
      return said(dialog, 'There’s one by that name already');
    });
    await check.now('a named one joins the list', async () => {
      await dialog.getByLabel('What to call it').fill('Two more years');
      await page.keyboard.press('Enter');
      return shows(
        page.getByRole('heading', { level: 3, name: 'Two more years' })
      );
    });
    await check.now('and the plan is still the plan', async () => {
      const used = page.locator('.versions .is-used');
      return (await used.innerText()).startsWith('The plan');
    });
    await check.now('using it makes it the plan everywhere', async () => {
      await button(page, 'Use it: Two more years').click();
      const at = await until(async () => (await search(page)) === '');
      await menu(page, 'The plan').click();
      return at && titled(page, 'The plan holds in 90 runs of 100.');
    });
    await check.now('a reload keeps it', async () => {
      await page.reload();
      return titled(page, 'The plan holds in 90 runs of 100.');
    });
    await check.now('no two cards read alike', async () => {
      await menu(page, 'What if').click();
      await button(page, 'Use it: Out early').click();
      await until(async () =>
        (await page.locator('.versions .is-used').innerText()).startsWith(
          'Out early'
        )
      );
      const lines = await page
        .locator('.versions li > p:first-of-type')
        .allInnerTexts();
      return lines.length === 4 && new Set(lines).size === 4;
    });
    await check.now('Keep it leaves it in the list', async () => {
      await button(page, 'Remove Two more years').press('Enter');
      await dialog.getByRole('button', { name: 'Keep it' }).click();
      return (
        (await focused(button(page, 'Remove Two more years'))) &&
        (await page.locator('.versions li').count()) === 4
      );
    });
    await check.now('removing takes it out, with the focus kept', async () => {
      await button(page, 'Remove Two more years').click();
      await dialog.getByRole('button', { name: 'Remove it' }).click();
      return (
        (await until(
          async () => (await page.locator('.versions li').count()) === 3
        )) && focused(page.locator('.versions [tabindex="-1"]').first())
      );
    });
    await page.context().close();
  },

  async goal({ browser, url, check }) {
    const page = await open(browser, url, '/goals/house');
    const dialog = page.getByRole('dialog');
    // Pressed by the keyboard, since Safari gives a clicked button no focus to
    // give back.
    await button(page, 'Edit the goal').press('Enter');
    await check.now('a figure out of range is refused, with why', async () => {
      await dialog.getByLabel('Put in each month').fill('lots');
      await dialog.getByRole('button', { name: 'Save' }).click();
      return (
        (await shows(dialog.getByText(/^Enter a figure from \$/))) &&
        (await focused(dialog.getByLabel('Put in each month'))) &&
        (await kept(page)) === null
      );
    });
    await check.now('Cancel changes nothing', async () => {
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      return (
        (await focused(button(page, 'Edit the goal'))) &&
        titled(page, 'A house, around Sep 2030.')
      );
    });
    await check.now('a saved one moves the date', async () => {
      await button(page, 'Edit the goal').click();
      await dialog.getByLabel('Put in each month').fill('$700');
      await page.keyboard.press('Enter');
      return titled(page, 'A house, around Mar 2030.');
    });
    await check.now('and the plan’s card follows', async () => {
      await page
        .getByRole('main')
        .getByRole('link', { name: 'The plan' })
        .click();
      return said(page, 'Mar 2030, give or take');
    });
    await page.context().close();
  },

  async budget({ browser, url, check }) {
    const page = await open(browser, url, '/budget');
    const dialog = page.getByRole('dialog');
    await check.now('another month is in the address', async () => {
      await page.getByRole('combobox', { name: 'Month' }).selectOption('7');
      return (
        (await shows(page.getByRole('heading', { level: 1, name: /^July/ }))) &&
        (await search(page)) === '?month=7'
      );
    });
    await check.now('a higher limit changes the month', async () => {
      const before = await page.locator('h1').innerText();
      await button(page, 'Change limits').click();
      await dialog.getByLabel('Trips and fun').fill('2,000');
      await dialog.getByRole('button', { name: 'Save' }).click();
      return until(
        async () => (await page.locator('h1').innerText()) !== before
      );
    });
    await check.now('and it’s there after a reload', async () => {
      await page.reload();
      return shows(page.getByText('Limit $7,320', { exact: true }));
    });
    await page.context().close();
  },

  async debts({ browser, url, check }) {
    const page = await open(browser, url, '/debts');
    await check.now('the other way is only a look at first', () =>
      titled(page, 'Clear by Sep 2032.')
    );
    await check.now(
      'using it changes the date, with the focus kept',
      async () => {
        await button(page, 'Use this way').click();
        return (
          (await titled(page, 'Clear by Sep 2029.')) &&
          until(() =>
            page.evaluate(() => document.activeElement !== document.body)
          )
        );
      }
    );
    await check.now('a moved slider can be used too', async () => {
      await slider(page, 'And put in extra').press('ArrowRight');
      return shows(button(page, 'Use this way'));
    });
    await check.now('and it goes back to how it was', async () => {
      await button(page, 'Go back to how it was').click();
      return titled(page, 'Clear by Sep 2032.');
    });
    await page.context().close();
  },

  async assuming({ browser, url, check }) {
    const page = await open(browser, url, '/assumptions');
    const dialog = page.getByRole('dialog');
    await check.now('a changed one moves the plan', async () => {
      await button(page, 'Change them').click();
      await dialog.getByLabel('Average return a year').fill('5%');
      await dialog.getByRole('button', { name: 'Save' }).click();
      await said(page, 'Saved, and every page follows.');
      await menu(page, 'The plan').click();
      return titled(page, 'The plan holds in 92 runs of 100.');
    });
    await check.now('another open page follows it', async () => {
      const other = await page.context().newPage();
      await other.goto(url);
      await titled(other, 'The plan holds in 92 runs of 100.');
      await page.getByRole('link', { name: 'What we assume' }).click();
      await button(page, 'Start the demo over').click();
      const follows = await titled(other, 'The plan holds in 80 runs of 100.');
      await other.close();
      return follows && (await kept(page)) === null;
    });
    await page.context().close();
  },

  async tabs({ browser, url, check }) {
    const one = await open(browser, url, '/what-if');
    const other = await one.context().newPage();
    await other.goto(`${url.replace(/\/$/, '')}/what-if`);
    await check.now(
      'a version used elsewhere can’t be removed here',
      async () => {
        await button(one, 'Remove Out early').click();
        const dialog = one.getByRole('dialog');
        const asked = await shows(dialog);
        await button(other, 'Use it: Out early').click();
        return (
          asked &&
          until(
            async () =>
              (await dialog.count()) === 0 || !(await dialog.isVisible())
          )
        );
      }
    );
    await check.now(
      'a removed version’s question isn’t asked of the next one',
      async () => {
        const named = async (page, name) => {
          await button(page, 'Keep as a version').click();
          await page.getByLabel('What to call it').fill(name);
          await page.keyboard.press('Enter');
          return shows(page.getByRole('heading', { level: 3, name }));
        };
        await named(one, 'First');
        await button(one, 'Remove First').click();
        const dialog = one.getByRole('dialog');
        const asked = await shows(dialog);
        await button(other, 'Remove First').click();
        await other.getByRole('button', { name: 'Remove it' }).click();
        await until(async () => !(await dialog.isVisible()));
        await named(other, 'Second');
        await shows(one.getByRole('heading', { level: 3, name: 'Second' }));
        let isAskedAgain = await dialog.isVisible();
        await button(other, 'Remove Second').click();
        await other.getByRole('button', { name: 'Remove it' }).click();
        // Starting over brings back a version with the id it had.
        await button(one, 'Remove A leaner life').click();
        await shows(dialog);
        await button(other, 'Remove A leaner life').click();
        await other.getByRole('button', { name: 'Remove it' }).click();
        await until(async () => !(await dialog.isVisible()));
        await other.getByRole('link', { name: 'What we assume' }).click();
        await button(other, 'Start the demo over').click();
        await shows(button(one, 'Remove A leaner life'));
        isAskedAgain ||= await dialog.isVisible();
        await menu(other, 'What if').click();
        await button(other, 'Use it: Out early').click();
        return asked && !isAskedAgain;
      }
    );
    await check.now(
      'a page without the plan still hears of a change',
      async () => {
        await menu(one, 'Today').click();
        await titled(one, '$227,600');
        await button(other, 'Use it: A leaner life').click();
        await menu(one, 'The plan').click();
        return titled(one, 'The plan holds in 90 runs of 100.');
      }
    );
    await one.context().close();
  },

  async stored({ browser, url, check }) {
    const whole = (choices, givens) =>
      JSON.stringify({
        versions: [
          {
            id: 'plan',
            name: 'The plan',
            choices: {
              save: 1100,
              stopAt: 65,
              spend: 5600,
              house: 600,
              college: 200,
              returns: 4,
              ...choices,
            },
          },
        ],
        inUse: 'plan',
        givens: {
          deposit: 70000,
          tuition: 12000,
          extra: 0,
          dearestFirst: false,
          swing: 12,
          calmReturns: 1,
          calmSwing: 3,
          pension: 2300,
          pensionAt: 67,
          lastTo: 95,
          ...givens,
        },
        limits: LIMITS,
      });
    const good = await open(browser, url, '/', { stored: whole() });
    await check.now('a whole plan that was kept opens again', () =>
      titled(good, 'The plan holds in 90 runs of 100.')
    );
    await good.context().close();
    for (const [side, choices, givens] of [
      [
        'under',
        { save: 200, spend: 4000, house: 300, returns: 0 },
        { deposit: 200000, calmReturns: 2, calmSwing: 0 },
      ],
      [
        'over',
        {
          save: 0,
          stopAt: 57,
          spend: 3000,
          house: 750,
          college: 0,
          returns: 0,
        },
        {
          deposit: 200000,
          swing: 0,
          calmReturns: 0,
          calmSwing: 0,
          pension: 2400,
          pensionAt: 60,
        },
      ],
    ]) {
      const uneven = await open(browser, url, '/', {
        stored: whole(choices, givens),
      });
      await check.now(`both ends of a mover can be ${side} the plan`, () =>
        uneven.evaluate(side => {
          const row = [...document.querySelectorAll('.moves li')].find(each =>
            each.textContent.includes('Stop work two years')
          );
          const plan = Number(
            document.querySelector('h1').textContent.match(/\d+/)[0]
          );
          const isOn = (from, to) => (side === 'under' ? from < to : from > to);
          // The bars meet the plan's line at their inner edge.
          const edge = side === 'under' ? 'right' : 'left';
          const line = row
            .querySelector('.move-bar span')
            .getBoundingClientRect()[edge];
          const within = row.getBoundingClientRect();
          const color = side === 'under' ? '.is-worse' : '.is-better';
          return (
            [...row.querySelectorAll('strong')].every(each =>
              isOn(Number(each.textContent), plan)
            ) &&
            [...row.querySelectorAll('.move-ends > span')].every(each => {
              const words = each.getBoundingClientRect();
              return (
                Math.abs(words[edge] - line) < 1 ||
                (isOn(words[edge], line) &&
                  words.left >= within.left - 1 &&
                  words.right <= within.right + 1)
              );
            }) &&
            [...row.querySelectorAll('.move-bar span')].every(
              bar => bar.offsetWidth > 2 && bar.matches(color)
            )
          );
        }, side)
      );
      await uneven.context().close();
    }
    for (const [name, text] of [
      ['words that aren’t JSON', 'the plan'],
      ['another shape', '{"versions":[]}'],
      ['a figure no slider could give', whole({ save: 1e12 })],
    ]) {
      const page = await open(browser, url, '/', { stored: text });
      await check.now(`${name}: the plan opens as it first was`, () =>
        titled(page, 'The plan holds in 80 runs of 100.')
      );
      await page.context().close();
    }
  },

  async keyboard({ browser, url, check, engine }) {
    const page = await open(browser, url);
    // Safari's Tab stops at links only with Option held down.
    const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
    await check.now('the first stop skips to the page', async () => {
      await page.keyboard.press(tab);
      const skip = page.getByRole('link', { name: 'Skip to the page' });
      const first = await focused(skip);
      await page.keyboard.press('Enter');
      return first && focused(page.locator('#main'));
    });
    await check.now('a dialog opens, closes and gives it back', async () => {
      await page.goto(`${url.replace(/\/$/, '')}/budget`);
      await button(page, 'Change limits').focus();
      await page.keyboard.press('Enter');
      const opened = await shows(page.getByRole('dialog'));
      await page.keyboard.press('Escape');
      return opened && focused(button(page, 'Change limits'));
    });
    await check.now('a slider says its figure in words', async () => {
      await page.goto(`${url.replace(/\/$/, '')}/what-if`);
      const save = slider(page, 'Save for later life');
      await save.press('ArrowRight');
      return /^\$1,\d{3} a month$/.test(
        (await save.getAttribute('aria-valuetext')) ?? ''
      );
    });
    await page.context().close();
  },

  async layout({ browser, url, check }) {
    for (const width of WIDTHS)
      for (const colorScheme of ['light', 'dark']) {
        const wide = [];
        const problems = [];
        for (const path of PAGES) {
          const page = await open(browser, url, path, {
            viewport: { width, height: 800 },
            colorScheme,
          });
          page.on('pageerror', error => problems.push(error.message));
          await page.evaluate(() => document.fonts.ready);
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          );
          if (over > 0) wide.push(`${path} by ${over}`);
          problems.push(
            ...(await page.evaluate(() =>
              [...document.querySelectorAll('button, a')]
                .filter(
                  each =>
                    !each.textContent.trim() && !each.getAttribute('aria-label')
                )
                .map(each => each.outerHTML.slice(0, 80))
            ))
          );
          if ((await page.locator('h1').count()) !== 1)
            problems.push(`${path} has no one h1`);
          await page.context().close();
        }
        check.result(
          `${width} ${colorScheme}: nothing scrolls sideways`,
          wide.length === 0,
          wide.join(', ')
        );
        check.result(
          `${width} ${colorScheme}: one h1 each, every control named`,
          problems.length === 0,
          problems.join(', ')
        );
      }
    // The signs over the hills, at each width their rows are worked out for.
    for (const width of [320, 390, 769, 1000, 1199, 1200, 1440])
      for (const path of ['/', '/what-if', '/what-if?stopAt=56']) {
        const page = await open(browser, url, path, {
          viewport: { width, height: 800 },
        });
        await page.locator('.stile-sign').nth(2).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const faults = await page.evaluate(() => {
          const boxes = query =>
            [...document.querySelectorAll(query)].map(each =>
              each.getBoundingClientRect()
            );
          const meets = (a, b) =>
            a.left < b.right &&
            b.left < a.right &&
            a.top < b.bottom &&
            b.top < a.bottom;
          const pairs = all =>
            all.flatMap((one, index) =>
              all.slice(index + 1).filter(other => meets(one, other))
            ).length;
          const signs = boxes('.stile-sign');
          const words = boxes('.stile-text');
          const chart = boxes('.hills svg')[0];
          const ticks = boxes('.hills .recharts-xAxis-tick-labels text');
          return [
            pairs(signs) && 'two signs meet',
            pairs(ticks) && 'two years meet',
            words.some((each, index) => each.width > signs[index].width - 8) &&
              'a sign is too narrow for its words',
            [...signs, ...ticks].some(
              each => each.left < chart.left || each.right > chart.right
            ) && 'one is past the edge',
          ].filter(Boolean);
        });
        check.result(
          `${width} ${path}: the signs and the years keep apart`,
          faults.length === 0,
          faults.join(', ')
        );
        await page.context().close();
      }
    // The page viewer's round button floats over the right edge from 769px, and
    // the header is at its tightest there.
    for (const width of [769, 820, 1024]) {
      const faults = [];
      for (const path of ['/what-if', '/budget', '/debts']) {
        const page = await open(browser, url, path, {
          viewport: { width, height: 800 },
        });
        await page.locator('.float-button').waitFor();
        await page.evaluate(() => document.fonts.ready);
        faults.push(
          ...(await page.evaluate(() => {
            const at = query => [...document.querySelectorAll(query)];
            const edge = each => each.getBoundingClientRect();
            const viewer = edge(at('.float-button')[0]).left;
            const end = edge(at('.site-row')[0]).right;
            return [
              ...at('main *').filter(
                each =>
                  // The table a chart keeps for a screen reader is unseen.
                  !each.closest('table.chart-table') &&
                  edge(each).width > 1 &&
                  edge(each).right > viewer
              ),
              ...at('.site-row *').filter(each => edge(each).right > end + 0.5),
              ...at('.versions li *, .limits li *').filter(
                each => edge(each).right > edge(each.closest('li')).right + 0.5
              ),
            ].map(each => each.outerHTML.slice(0, 80));
          }))
        );
        await page.context().close();
      }
      check.result(
        `${width}: the header fits, and nothing is under the page viewer`,
        faults.length === 0,
        faults.join(', ')
      );
    }
    const page = await open(browser, url);
    await check.now('nothing moves for who asks for less motion', () =>
      page.evaluate(() =>
        getComputedStyle(document.querySelector('.button'))
          .transitionDuration.split(',')
          .every(each => parseFloat(each) === 0)
      )
    );
    await page.context().close();
  },
};
export async function run({ playwright, url, scenarios, log }) {
  const results = [];
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const [name, scenario] of Object.entries(SCENARIOS)) {
        if (scenarios && !scenarios.includes(name)) continue;
        const result = (step, ok, detail = '') => {
          results.push({ scenario: `${engine} ${name}`, step, ok, detail });
          log?.(`${ok ? 'ok  ' : 'FAIL'} ${engine} ${name}: ${step} ${detail}`);
        };
        const now = async (step, test) => {
          try {
            result(step, Boolean(await test()));
          } catch (error) {
            result(step, false, error.message.split('\n')[0]);
          }
        };
        try {
          await scenario({ browser, url, engine, check: { now, result } });
        } catch (error) {
          result('runs to its end', false, error.message.split('\n')[0]);
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
