/**
 * The dashboard shell, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:dashboard-shell`):
 * the bar's range, picked and typed, refresh and variables, rows that fold
 * and stay folded, a layout that's edited, saved and cancelled, and a panel's
 * menu.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document, getComputedStyle, window */

/** Whether no status region in `where` says `text` in the time it takes to. */
async function staysQuiet(where, text) {
  await new Promise(done => setTimeout(done, 400));
  return !(await where.getByRole('status').filter({ hasText: text }).count());
}

/** Types over each of `ends` in turn, then does `last`, before a word is said. */
async function typeAtOnce(ends, last) {
  // Lets the last line go, so it can't pass for a new one.
  await last.page().waitForTimeout(1200);
  const button = await last.elementHandle();
  for (const [field, text] of ends) {
    await field.focus();
    await field.evaluate((input, typed) => {
      Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(input),
        'value'
      ).set.call(input, typed);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, text);
  }
  await button.evaluate(async node => {
    node.focus();
    await new Promise(done => setTimeout(done));
    node.click();
  });
}

/** Whether a status region in `where` comes to say `text`, and is then cleared. */
async function saidAloud(where, text) {
  const line = where.getByRole('status').filter({ hasText: text });
  try {
    await line.first().waitFor({ state: 'attached', timeout: 3000 });
    await line.first().waitFor({ state: 'detached', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

export const SCENARIOS = [
  'bar',
  'typed',
  'rows',
  'layout',
  'panel',
  'phone',
  'longTitle',
  'colors',
];

/** The words of the panels' titles that are broken across two lines. */
const brokenWords = page =>
  page.locator('.dashboard-panel h3').evaluateAll(titles =>
    titles.flatMap(title => {
      const text = title.firstChild;
      return [...text.data.matchAll(/\S+/g)]
        .filter(({ 0: word, index }) => {
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + word.length);
          return range.getClientRects().length > 1;
        })
        .map(([word]) => word);
    })
  );

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  const open = async (size = { width: 1280, height: 900 }, hash = '') => {
    const context = await browser.newContext({
      viewport: size,
      reducedMotion: 'reduce',
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();
    await page.goto(`${app}/${hash}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  const recorder =
    scenario =>
    (step, ok, detail = '') => {
      results.push({ scenario, step, ok, detail });
      log(
        `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
      );
    };
  const titles = page => page.locator('.dashboard-panel h3').allInnerTexts();
  const ticks = async page =>
    Number(await page.locator('[data-ticks]').innerText());

  /** Each pale tag and notice on the page: how its text reads, and how light it is. */
  const paleOnes = page =>
    page.evaluate(() => {
      const light = color => {
        const [r, g, b] = color
          .match(/[\d.]+/g)
          .map(value => value / 255)
          .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [
        ...document.querySelectorAll(':is(.tag, .notification).is-light'),
      ].map(node => {
        const { color, backgroundColor } = getComputedStyle(node);
        const [low, high] = [light(color), light(backgroundColor)].sort(
          (a, b) => a - b
        );
        return {
          text: node.textContent.trim().slice(0, 20),
          contrast: (high + 0.05) / (low + 0.05),
          ground: light(backgroundColor),
        };
      });
    });
  /** Whether they are all dark on a dark page and read there. */
  const darkOnDark = async (page, record, what) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    const found = await paleOnes(page);
    record(
      `${what} are dark on a dark page and read there`,
      found.length > 0 &&
        found.every(one => one.contrast >= 4.5 && one.ground < 0.12),
      JSON.stringify(found)
    );
  };

  const all = {
    async colors() {
      const record = recorder('colors');
      const page = await open();
      await darkOnDark(page, record, "a row's and a panel's tags");
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      await page.getByText('Paused at').waitFor();
      await page.getByRole('button', { name: 'Edit layout' }).click();
      await page.getByText('Editing the layout').waitFor();
      await darkOnDark(page, record, 'with both notices, all');
      await page.context().close();
    },

    async bar() {
      const record = recorder('bar');
      const page = await open();
      const live = page.getByRole('button', { name: /Live|Paused/ });
      record(
        'the clock starts live',
        (await live.getAttribute('aria-pressed')) === 'true'
      );

      await page.getByRole('button', { name: 'Last 6 hours' }).click();
      const dialog = page.getByRole('dialog', { name: 'Time range' });
      await dialog.getByRole('button', { name: 'Last hour' }).click();
      record(
        'a quick range names the range and closes the picker',
        (await page.getByRole('button', { name: 'Last hour' }).count()) === 1 &&
          (await dialog.count()) === 0
      );

      const forward = page.getByRole('button', { name: 'Step on one range' });
      record(
        'a live range has nothing to step on to',
        await forward.isDisabled()
      );
      await page.getByRole('button', { name: 'Step back one range' }).click();
      record(
        'stepping back stops the clock and says so',
        (await live.getAttribute('aria-pressed')) === 'false' &&
          (await page.getByText('Looking back at a range').count()) === 1
      );
      const held = await ticks(page);
      await page.getByRole('button', { name: 'Refresh now' }).click();
      record(
        'Refresh now ticks the clock once while it is stopped',
        (await ticks(page)) === held + 1,
        `${held} -> ${await ticks(page)}`
      );
      const past = async () => {
        await page.getByRole('button', { name: 'CPU busy menu' }).click();
        await page.getByRole('menuitem', { name: 'Inspect the data' }).click();
        const rows = page.getByRole('dialog', { name: 'CPU busy' });
        const text = (await rows.getByRole('row').allInnerTexts()).join(' / ');
        await page.keyboard.press('Escape');
        return text;
      };
      const back = page.getByRole('button', { name: 'Step back one range' });
      const once = await past();
      await back.click();
      const twice = await past();
      await forward.click();
      record(
        'the past stays the same: a step back and on shows the same figures',
        (await past()) === once && twice !== once,
        once
      );
      await forward.click();
      record(
        'stepping on to now starts it again',
        (await live.getAttribute('aria-pressed')) === 'true' &&
          (await forward.isDisabled())
      );

      await page.getByRole('button', { name: /Every 5s/ }).click();
      await page.getByRole('menuitem', { name: 'Off, paused' }).click();
      record(
        'turning refresh off pauses, with the time it stopped',
        (await page.getByText(/Paused at \d\d:\d\d UTC/).count()) === 1
      );
      await page.getByRole('button', { name: 'Resume live' }).click();
      record(
        'Resume brings it back',
        (await live.getAttribute('aria-pressed')) === 'true'
      );

      await page.getByRole('button', { name: /Host: web-03/ }).click();
      await page.getByRole('menuitem', { name: /web-01/ }).click();
      record(
        'a variable changes the page',
        (await page.getByRole('heading', { level: 1 }).innerText()).includes(
          'web-01'
        )
      );

      await page.getByRole('button', { name: /Last hour/ }).click();
      const applyRange = dialog.getByRole('button', {
        name: 'Apply the range',
      });
      const to = dialog.getByLabel('To', { exact: true });
      const written = await to.inputValue();
      const writeEnd = async time => {
        await to.click();
        await to.press('ControlOrMeta+a');
        await to.pressSequentially(time);
        // Leaving the field closes its wheels.
        await applyRange.focus();
      };
      await writeEnd('23:59');
      await applyRange.press('Enter');
      const alert = dialog.getByRole('alert');
      const problem = await alert.innerText();
      // A screen reader says an alert that's added or changed. The same one
      // left standing says nothing.
      await alert.evaluate(node => {
        window.changed = 0;
        new window.MutationObserver(found => {
          window.changed += found.length;
        }).observe(node.parentElement, {
          childList: true,
          characterData: true,
          subtree: true,
        });
      });
      await applyRange.press('Enter');
      await page.waitForTimeout(100);
      record(
        'a range that is still wrong is said again',
        (await page.evaluate(() => window.changed)) > 0 &&
          (await alert.innerText()) === problem,
        problem
      );
      await writeEnd(written);
      await applyRange.press('Enter');
      record(
        'a range of your own that ends now applies',
        (await dialog.count()) === 0 &&
          (await page.getByText('A range of your own').count()) >= 1
      );
      await page.context().close();

      // What the live-data block's own switch was left at, by another app that
      // was at this address: this one has no such switch to undo it with.
      const stale = await open();
      await stale.evaluate(() =>
        window.localStorage.setItem('live-switch', 'paused')
      );
      await stale.reload();
      const pause = stale.getByRole('button', { name: 'Live', exact: true });
      await pause.waitFor();
      record(
        "a pause another app's switch left behind doesn't pause it",
        (await pause.getAttribute('aria-pressed')) === 'true'
      );
      await stale.context().close();

      const off = await open(undefined, '?refresh=0');
      await off.waitForTimeout(500);
      const opened = await off.locator('[data-ticks]').innerText();
      const toggle = off.getByRole('button', { name: 'Live', exact: true });
      record(
        'a refresh of 0 opens it paused',
        opened === '0' &&
          (await toggle.getAttribute('aria-pressed')) === 'false',
        `${opened} ticks`
      );
      await toggle.click();
      record(
        'and starting it takes up an interval',
        await off.getByRole('button', { name: /Every 10s/ }).isVisible()
      );
      await off.context().close();
    },

    // A range of your own, typed: the days as the field writes them, with
    // slashes or year first, the calendar staying shut, and a day it can't
    // take said rather than swapped for the last one without a word.
    async typed() {
      const record = recorder('typed');
      const page = await open();
      const dialog = page.getByRole('dialog', { name: 'Time range' });
      await page.getByRole('button', { name: 'Last 6 hours' }).click();
      const start = dialog.getByLabel('Start date');
      const end = dialog.getByLabel('End date');
      const apply = dialog.getByRole('button', { name: 'Apply the range' });
      // Written in the page, whose calendar the field goes by.
      const dayAt = (back, locale, options) =>
        page.evaluate(
          ([ago, tag, how]) => {
            const day = new Date();
            day.setDate(day.getDate() - ago);
            return day.toLocaleDateString(tag, how);
          },
          [back, locale, options]
        );
      const words = { month: 'short', day: 'numeric', year: 'numeric' };
      const want = await dayAt(9, 'en-US', words);
      const ways = [
        want,
        await dayAt(9, 'en-US', { ...words, month: 'long' }),
        await dayAt(9, 'en-US'),
        await dayAt(9, 'en-CA'),
      ];
      await start.click();
      record(
        'the field keeps the focus, with the calendar shut',
        (await start.evaluate(node => node === document.activeElement)) &&
          (await page.getByRole('grid').count()) === 0
      );
      // The field writes a day its own way a moment after it's left.
      const reads = async day => {
        await end.focus();
        await page.waitForTimeout(200);
        const shown = await start.inputValue();
        return { ok: shown === day, shown };
      };
      const other = await dayAt(5, 'en-US', words);
      for (const way of ways) {
        await start.fill(other);
        const before = await reads(other);
        await start.click();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.type(way);
        const after = await reads(want);
        record(
          `${way} is read as typed`,
          before.ok && after.ok,
          `${before.shown} -> ${after.shown}`
        );
      }

      await start.fill('31/12/2026');
      await end.fill(await dayAt(1, 'en-US', words));
      await apply.focus();
      record(
        'typing the other day keeps the line about this one',
        await dialog.locator('.help').filter({ hasText: '31/12' }).isVisible()
      );

      for (const [text, says] of [
        ['31/12/2026', /31\/12\/2026.*isn't a day/],
        ['Feb 30, 2026', /Feb 30, 2026.*isn't a day/],
        [await dayAt(-40, 'en-US', words), /hasn't come yet/],
      ]) {
        await start.fill(text);
        await apply.click();
        const alert = (await dialog.count())
          ? await dialog.getByRole('alert').innerText()
          : 'the range applied';
        record(`${text} stops Apply, which says why`, says.test(alert), alert);
        if (await dialog.count()) await apply.click();
        record(
          'and stops it again when nothing has changed',
          (await dialog.count()) === 1 &&
            says.test(await dialog.getByRole('alert').innerText())
        );
        await start.fill(text);
        await end.focus();
        record(
          `the line under the days says so of ${text}`,
          await dialog.locator('.help').filter({ hasText: says }).isVisible()
        );
        record(
          'and it is said aloud, with the days marked wrong',
          (await saidAloud(dialog, says)) &&
            (await start.getAttribute('aria-invalid')) === 'true'
        );
        await start.fill(want);
        await end.focus();
        record(
          'and goes back to the example once a day is read',
          (await dialog.getByText('Like Dec 5, 2026').isVisible()) &&
            (await start.getAttribute('aria-invalid')) === null
        );
      }
      await start.fill('31/12/2026');
      await end.fill('30/12/2026');
      await apply.focus();
      await end.fill(await dayAt(1, 'en-US', words));
      await apply.focus();
      record(
        'putting the end right leaves the start marked',
        await dialog.locator('.help').filter({ hasText: '31/12' }).isVisible()
      );
      const held = await dayAt(1, 'en-US', words);
      const heldDate = await dayAt(1, 'en-US', { day: 'numeric' });

      // The day each end holds is one the calendar can pick again.
      await start.fill(held);
      await end.fill(held);
      await apply.focus();
      await typeAtOnce(
        [
          [start, '31/12/2026'],
          [end, '30/12/2026'],
        ],
        apply
      );
      record(
        'an alert that gives one reason leaves the other to be said',
        (await saidAloud(dialog, '30/12/2026')) &&
          (await dialog.getByRole('alert').innerText()).includes('31/12/2026')
      );
      await typeAtOnce(
        [
          [start, '31/12/2026'],
          [end, '31/12/2026'],
        ],
        apply
      );
      record(
        'even when both were typed the same',
        await saidAloud(dialog, '31/12/2026')
      );
      const calendar = page.getByRole('grid');
      const openCalendar = async () => {
        await dialog.getByRole('button', { name: /^Choose date/ }).click();
        await calendar.waitFor();
      };
      const pick = date =>
        calendar
          .locator('button:not([class*="outside"])')
          .filter({ hasText: new RegExp(`^${date}$`) })
          .click();
      await openCalendar();
      await page.keyboard.press('Escape');
      await calendar.waitFor({ state: 'detached' });
      record(
        'closing the calendar with nothing picked clears nothing',
        await dialog
          .locator('.help')
          .filter({ hasText: '“31/12/2026”' })
          .isVisible()
      );
      await openCalendar();
      await pick(heldDate);
      await pick(heldDate);
      await calendar.waitFor({ state: 'detached' });
      record(
        'picking the days it already had clears both',
        (await start.getAttribute('aria-invalid')) === null &&
          !(await dialog
            .locator('.help')
            .filter({ hasText: "isn't a day" })
            .isVisible())
      );
      await start.fill('31/12/2026');
      await end.focus();
      await start.focus();
      await apply.focus();
      record(
        'and so does leaving the day the field put back',
        (await start.getAttribute('aria-invalid')) === null
      );
      await typeAtOnce(
        [
          [start, '31/12/2026'],
          [end, held],
          [start, held],
        ],
        end
      );
      record(
        'a day put right at once leaves nothing to say',
        await staysQuiet(dialog, '31/12/2026')
      );
      await start.fill(want);
      const early = await dayAt(12, 'en-US', words);
      const before = /comes before the start/;
      await end.fill(early);
      await start.focus();
      record(
        'an end before the start says so under the days',
        await dialog.locator('.help').filter({ hasText: before }).isVisible()
      );
      // Moving the start back doesn't bring that end with it.
      await start.fill(await dayAt(14, 'en-US', words));
      await apply.click();
      const stopped = (await dialog.count())
        ? await dialog.getByRole('alert').innerText()
        : 'the range applied';
      record('and stops Apply', before.test(stopped), stopped);
      await end.fill(await dayAt(2, 'en-US', words));
      await apply.click();
      record('the typed days apply', (await dialog.count()) === 0);
      await page.context().close();

      const context = await browser.newContext({
        viewport: { width: 320, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: 'reduce',
      });
      const phone = await context.newPage();
      await phone.goto(`${app}/`);
      await phone.getByRole('button', { name: 'Last 6 hours' }).tap();
      const modal = phone.getByRole('dialog', { name: 'Time range' });
      await modal.getByLabel('Start date').fill(want);
      await modal.getByLabel('End date').tap();
      const { kinds, rights, edge } = await modal.evaluate(box => {
        const inputs = [...box.querySelectorAll('input:not([type="hidden"])')];
        const right = node => Math.round(node.getBoundingClientRect().right);
        return {
          kinds: inputs.map(input => input.type),
          rights: inputs.map(right),
          edge: right(
            [...box.querySelectorAll('button')].find(button =>
              button.innerText.includes('Apply')
            )
          ),
        };
      });
      record(
        'a phone gets the same fields, and reads the same day',
        kinds.length === 4 &&
          kinds.every(kind => kind === 'text') &&
          (await modal.getByLabel('Start date').inputValue()) === want,
        kinds.join()
      );
      record(
        'at 320px no field sticks out past the button',
        Math.max(...rights) <= edge,
        `${rights.join()} in ${edge}`
      );
      await context.close();
    },

    async rows() {
      const record = recorder('rows');
      const page = await open();
      const traffic = page.locator('#traffic');
      record(
        'a row that starts folded shows its summary and no panels',
        (await traffic.locator('.dashboard-panel').count()) === 0 &&
          (await traffic.getByText(/Requests \d+\/s/).count()) === 1
      );
      await traffic.getByRole('button', { name: /Traffic/ }).click();
      record(
        'its heading opens it',
        (await traffic.locator('.dashboard-panel').count()) === 2
      );
      await page
        .locator('#overview')
        .getByRole('button', { name: /Overview/ })
        .click();
      await page.reload();
      await page.getByRole('heading', { level: 1 }).waitFor();
      record(
        'folded and opened rows stay so after a reload',
        (await page.locator('#overview .dashboard-panel').count()) === 0 &&
          (await page.locator('#traffic .dashboard-panel').count()) === 2
      );
      await page.evaluate(() => {
        window.location.hash = '#overview';
      });
      await page.locator('#overview .dashboard-panel').first().waitFor();
      record('a link to a folded row opens it', true);
      const overview = page
        .locator('#overview')
        .getByRole('button', { name: /Overview/ });
      await overview.click();
      record(
        'a row a link opened still folds, and the address lets go of it',
        (await page.locator('#overview .dashboard-panel').count()) === 0 &&
          (await page.evaluate(() => window.location.hash)) === ''
      );
      await page
        .locator('#traffic')
        .getByRole('button', { name: /Traffic/ })
        .click();
      await page.setViewportSize({ width: 1280, height: 260 });
      await page.evaluate(() => {
        window.location.hash = '#traffic/errors';
      });
      await page.locator('#errors').waitFor();
      const top = await page
        .locator('#errors')
        .evaluate(panel => panel.getBoundingClientRect().top);
      record(
        'a link to a panel opens its row and brings the panel into view',
        top >= 0 && top < 260,
        `top ${top}`
      );
      await page.context().close();
    },

    async layout() {
      const record = recorder('layout');
      const page = await open();
      const before = await titles(page);
      await page.getByRole('button', { name: 'Edit layout' }).click();
      record(
        'editing says how',
        (await page.getByText('Editing the layout').count()) === 1
      );
      await page.getByRole('button', { name: 'Move CPU busy later' }).click();
      const bars = page.locator('.splitter [role="separator"]');
      record(
        'each bar is named after the panel it resizes',
        (await bars.first().getAttribute('aria-label'))?.includes(
          'Memory used'
        ) === true,
        String(await bars.first().getAttribute('aria-label'))
      );
      record(
        "the panels' menus wait until the editor closes",
        (await page
          .getByRole('button', { name: 'Memory used menu' })
          .count()) === 0
      );
      const edges = await page.evaluate(() => {
        const right = selector =>
          document.querySelector(selector).getBoundingClientRect().right;
        return [right('#overview .splitter'), right('#overview')];
      });
      record(
        "an edited line is as wide as its row, beside the row's own buttons",
        Math.abs(edges[0] - edges[1]) <= 1,
        edges.join(' in ')
      );
      const movedTitles = await titles(page);
      record(
        'a panel moves along its line',
        movedTitles[0] === before[1] && movedTitles[1] === before[0],
        movedTitles.join(', ')
      );
      await page.getByRole('button', { name: 'Cancel' }).click();
      record(
        'Cancel puts the layout back',
        (await titles(page)).join() === before.join()
      );

      await page.getByRole('button', { name: 'Edit layout' }).click();
      await page.getByRole('button', { name: 'Move CPU busy later' }).click();
      await page.getByRole('button', { name: 'Move Overview down' }).click();
      // The rows' rules are separators too, so take the line's own.
      const separator = page.locator('.splitter [role="separator"]').first();
      await separator.focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await page.getByRole('button', { name: 'Save the layout' }).click();
      await page.reload();
      await page.getByRole('heading', { level: 1 }).waitFor();
      const saved = await titles(page);
      const firstRow = await page
        .locator('section[id]')
        .first()
        .getAttribute('id');
      record(
        'a saved layout is there after a reload',
        saved[0] === before[1] && firstRow === 'traffic',
        `${saved.join(', ')} / ${firstRow}`
      );
      const columns = await page
        .locator('.dashboard-line')
        .first()
        .evaluate(line => getComputedStyle(line).gridTemplateColumns);
      const widths = columns.split(' ').map(parseFloat);
      record(
        'the panels keep the widths they were given',
        widths.length === 3 && widths[0] > widths[2],
        columns
      );

      await page.getByRole('button', { name: 'Edit layout' }).click();
      await page.getByRole('button', { name: 'Reset to the default' }).click();
      await page.getByRole('button', { name: 'Save the layout' }).click();
      record(
        "Reset goes back to the page's own layout",
        (await titles(page)).join() === before.join()
      );

      await page.evaluate(() => {
        const key = Object.keys(localStorage).find(name =>
          name.endsWith(':layout')
        );
        localStorage.setItem(
          key,
          '{"lines":{"overview-figures":{"order":["cpu","memory","disk"]}}}'
        );
      });
      await page.reload();
      await page.getByRole('heading', { level: 1 }).waitFor();
      record(
        'a saved layout of another shape is passed over',
        (await titles(page)).join() === before.join()
      );
      await page.context().close();
    },

    async panel() {
      const record = recorder('panel');
      const page = await open();
      await page.getByRole('button', { name: 'CPU busy menu' }).click();
      await page.getByRole('menuitem', { name: 'Inspect the data' }).click();
      const dialog = page.getByRole('dialog', { name: 'CPU busy' });
      record(
        'Inspect opens the panel on its data, as a table',
        (await dialog.getByRole('columnheader', { name: 'Value' }).count()) ===
          1 && (await dialog.getByRole('row').count()) === 7
      );
      await dialog.getByRole('tab', { name: 'Chart' }).click();
      record(
        'its Chart tab draws the content full screen',
        (await dialog.getByText('Shown full screen').count()) === 1
      );
      await page.keyboard.press('Escape');
      record('Escape closes it', (await dialog.count()) === 0);

      await page.getByRole('button', { name: 'CPU busy menu' }).click();
      await page.getByRole('menuitem', { name: 'Hide the legend' }).click();
      record(
        'the menu hides the legend',
        (await page.locator('#cpu [data-legend]').count()) === 0
      );

      // The region has to be there before its text, or it may not be read out.
      const region = await page
        .locator('#cpu [role="status"]')
        .elementHandle({ timeout: 2000 })
        .catch(() => null);
      const before = await region?.textContent();
      await page.getByRole('button', { name: 'CPU busy menu' }).click();
      await page
        .getByRole('menuitem', { name: 'Copy a link to this panel' })
        .click();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      record(
        'the menu copies a link to the panel, and says so',
        copied.endsWith('#overview/cpu') &&
          (await page.locator('#cpu').getByText('Link copied').count()) === 1,
        copied
      );
      record(
        'in a status region that was there before',
        before === '' &&
          (await region.textContent()) === 'Link to CPU busy copied'
      );

      await page.getByRole('button', { name: 'CPU busy menu' }).click();
      const download = page.waitForEvent('download');
      await page.getByRole('menuitem', { name: 'Download as CSV' }).click();
      const file = await download;
      record(
        'the menu saves the data as CSV',
        file.suggestedFilename() === 'cpu.csv',
        file.suggestedFilename()
      );

      await page.getByRole('button', { name: /^Traffic/ }).click();
      await page.getByRole('button', { name: 'Errors menu' }).click();
      const second = page.waitForEvent('download');
      await page.getByRole('menuitem', { name: 'Download as CSV' }).click();
      let csv = '';
      for await (const part of await (await second).createReadStream())
        csv += part;
      record(
        'text that reads as a formula is saved as text, and a number as it is',
        csv.split('\n')[1] === "'@api/orders,-3",
        csv.split('\n')[1]
      );

      await page.getByRole('button', { name: 'Last 6 hours' }).click();
      await page.getByRole('button', { name: 'Last 24 hours' }).click();
      await page.getByRole('button', { name: 'CPU busy menu' }).click();
      await page.getByRole('menuitem', { name: 'Inspect the data' }).click();
      const moments = await dialog
        .getByRole('row')
        .getByRole('cell')
        .filter({ hasText: ':' })
        .allInnerTexts();
      record(
        'the two ends of a day read apart',
        moments.length === 6 && new Set(moments).size === 6,
        `${moments[0]} / ${moments[5]}`
      );
      await page.keyboard.press('Escape');

      await page
        .getByRole('button', { name: 'View Memory used full screen' })
        .click();
      record(
        'the full screen button opens the panel',
        (await page.getByRole('dialog', { name: 'Memory used' }).count()) === 1
      );
      await page.context().close();
    },

    async longTitle() {
      const record = recorder('longTitle');
      const page = await open({ width: 390, height: 844 });
      await page
        .getByRole('button', { name: 'View Memory used full screen' })
        .click();
      const card = page.locator('.dashboard-fullscreen.is-active .modal-card');
      await card.waitFor();
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const box = await card.evaluate(node => {
          const title = node.querySelector('.modal-card-title');
          title.textContent = 'Memory used, and the seconds between blocks';
          const words = document.createRange();
          words.selectNodeContents(title);
          const { left, right } = node.getBoundingClientRect();
          return { left, right, words: words.getBoundingClientRect().right };
        });
        record(
          `a panel with a long title fits a ${width} px phone full screen`,
          box.left >= 0 && box.right <= width && box.words <= box.right,
          JSON.stringify(box)
        );
      }
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open({ width: 390, height: 844 });
      record(
        'the page is no wider than the phone',
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        )
      );
      await page.getByRole('button', { name: /Variables/ }).click();
      const dialog = page.getByRole('dialog', { name: 'Variables' });
      await dialog.getByLabel('Host').selectOption('web-02');
      await dialog.getByRole('button', { name: 'Show the panels' }).click();
      record(
        'the variables open in a modal, and change the page',
        (await page.getByRole('heading', { level: 1 }).innerText()).includes(
          'web-02'
        )
      );
      await page.getByRole('button', { name: 'Last 6 hours' }).click();
      const range = page.getByRole('dialog', { name: 'Time range' });
      await range.getByRole('button', { name: 'Last 24 hours' }).click();
      record(
        'the range picker is a modal on a phone',
        (await page.getByRole('button', { name: 'Last 24 hours' }).count()) ===
          1
      );
      await page.getByRole('button', { name: 'Step back one range' }).click();
      const picker = page.getByRole('group', { name: 'Time range' });
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const { left, right, edges, cut } = await picker.evaluate(group => {
          const title = document.querySelector('h1').parentElement;
          const box = group.getBoundingClientRect();
          const label = group.querySelector(
            '[aria-haspopup] > span:not(.icon)'
          );
          return {
            left: box.left,
            right: Math.max(
              ...[...group.querySelectorAll('.control')].map(
                control => control.getBoundingClientRect().right
              )
            ),
            edges: [
              title.getBoundingClientRect().left,
              title.getBoundingClientRect().right,
            ],
            cut: label.scrollWidth > label.clientWidth,
          };
        });
        record(
          `at ${width}px a range of your own stays inside the page, uncut`,
          left >= edges[0] - 1 && right <= edges[1] + 1 && !cut,
          `${left} to ${right} in ${edges.join(' to ')}${cut ? ', cut' : ''}`
        );
      }
      record(
        'and its button is named after the whole of it',
        await picker
          .getByRole('button', {
            name: /^\w+ \d+, \d\d:\d\d – \w+ \d+, \d\d:\d\d$/,
          })
          .isVisible()
      );
      await page.setViewportSize({ width: 390, height: 844 });
      record(
        'the layout is not edited on a phone',
        !(await page.getByRole('button', { name: 'Edit layout' }).isVisible())
      );
      const boxes = await page
        .locator('#overview .dashboard-panel')
        .evaluateAll(panels =>
          panels.map(panel => panel.getBoundingClientRect().left)
        );
      record(
        'panels stack',
        boxes.every(left => left === boxes[0])
      );
      await page
        .locator('#traffic')
        .getByRole('button', { name: /Traffic/ })
        .click();
      const tiles = await page
        .locator('#traffic .dashboard-panel')
        .evaluateAll(panels =>
          panels.map(panel => panel.getBoundingClientRect().top)
        );
      record(
        'small tiles sit two across',
        tiles.length === 2 && tiles[0] === tiles[1]
      );
      const split = [];
      for (const width of [360, 320]) {
        await page.setViewportSize({ width, height: 844 });
        split.push(...(await brokenWords(page)));
      }
      record(
        "no panel's title breaks inside a word on the narrowest phones",
        split.length === 0,
        split.join(', ')
      );
      record(
        'where small tiles stack, inside the page',
        await page
          .locator('#traffic .dashboard-panel')
          .evaluateAll(
            panels =>
              panels[0].getBoundingClientRect().bottom <=
                panels[1].getBoundingClientRect().top &&
              document.documentElement.scrollWidth <=
                document.documentElement.clientWidth
          )
      );
      await page.context().close();
    },
  };

  try {
    for (const scenario of scenarios) {
      try {
        await all[scenario]();
      } catch (error) {
        recorder(scenario)(
          'ran to its end',
          false,
          String(error).slice(0, 400)
        );
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
