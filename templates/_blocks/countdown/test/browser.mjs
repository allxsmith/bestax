/**
 * The countdown, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:countdown`), on a
 * clock the test holds and moves:
 *
 *   tiles    the time left is split over the tiles asked for, two digits
 *            each, the largest holding what the others don't, under the
 *            words given for them
 *   ticking  a second later the seconds tile has changed and a tile without
 *            seconds hasn't; a minute later it has
 *   timer    the row is a timer named by a sentence of the time left, with
 *            the words `until` gives, and the name holds still through a
 *            minute's seconds
 *   reached  a late tick, as after a tab slept, catches the tiles up; when
 *            the time runs out they give way to `reached`, and `onReached`
 *            has run once
 *   held     a countdown on a fixed clock never moves, and one to no date
 *            reads zero
 *   still    a visitor who asked for reduced motion gets no seconds tile,
 *            and a countdown of seconds alone falls back to minutes
 *   phone    four large tiles fit a 300px card on a 390px phone, equal in
 *            width, with each figure inside its tile
 *   words    on phones down to 320px, each word in capitals under those four
 *            tiles is one line inside its tile
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle, window */

export const SCENARIOS = [
  'tiles',
  'ticking',
  'timer',
  'reached',
  'held',
  'still',
  'phone',
  'words',
];

/** When every page's clock starts: the preview sets its targets from it. */
const START = new Date('2027-01-04T09:00:00Z');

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
  const browser = await playwright.chromium.launch();
  const open = async (width = 1280, options = {}) => {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      ...options,
    });
    const page = await context.newPage();
    await page.clock.install({ time: START });
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  // A sample's tiles, as "183 days" for each.
  const tiles = (page, sample) =>
    page
      .locator(`[data-sample="${sample}"] .countdown-tile`)
      .evaluateAll(all =>
        all.map(tile =>
          [...tile.children].map(child => child.textContent).join(' ')
        )
      );
  const name = (page, sample) =>
    page
      .locator(`[data-sample="${sample}"] [role="timer"]`)
      .getAttribute('aria-label');

  try {
    if (scenarios.includes('tiles')) {
      const record = recorder('tiles');
      const page = await open();
      const doors = await tiles(page, 'doors');
      record(
        'days, hours and minutes by default, two digits each',
        doors.join() === '183 days,09 hours,42 minutes',
        doors.join(', ')
      );
      const wave = await tiles(page, 'wave');
      record(
        'seconds when asked, under the words given',
        wave.join() === '112 days,04 hours,37 min,00 sec',
        wave.join(', ')
      );
      const back = await tiles(page, 'back');
      record(
        'the largest tile shown holds the rest',
        back.join() === '00 hours,38 minutes,00 seconds',
        back.join(', ')
      );
      const caps = await page
        .locator('[data-sample] .countdown-unit')
        .evaluateAll(units =>
          units.map(unit => getComputedStyle(unit).textTransform)
        );
      record(
        'the words are in capitals unless caps is off',
        caps.slice(0, 3).every(value => value === 'none') &&
          caps.slice(3).every(value => value === 'uppercase'),
        caps.join(', ')
      );
      await page.close();
    }

    if (scenarios.includes('ticking')) {
      const record = recorder('ticking');
      const page = await open();
      await page.clock.runFor(1000);
      const wave = await tiles(page, 'wave');
      record(
        'a second later the seconds tile has turned over',
        wave.join() === '112 days,04 hours,36 min,59 sec',
        wave.join(', ')
      );
      const doors = await tiles(page, 'doors');
      record(
        'a tile of minutes rounds up, so it has not',
        doors[2] === '42 minutes',
        doors.join(', ')
      );
      await page.clock.fastForward(59_000);
      const later = await tiles(page, 'doors');
      record('a minute later it has', later[2] === '41 minutes', later.join());
      await page.close();
    }

    if (scenarios.includes('timer')) {
      const record = recorder('timer');
      const page = await open();
      const wave = await name(page, 'wave');
      record(
        'the row is a timer named by the time left and what it leads to',
        wave === '112 days, 4 hours and 37 minutes until the next wave opens',
        wave
      );
      const doors = await name(page, 'doors');
      record(
        'the sentence ends "left" by default',
        doors === '183 days, 9 hours and 42 minutes left',
        doors
      );
      await page.clock.runFor(30_000);
      const mid = await name(page, 'wave');
      record('half a minute on, the name is the same', mid === wave, mid);
      const hidden = await page
        .locator('[data-sample="wave"] .countdown-tile')
        .evaluateAll(all =>
          all.every(tile => tile.getAttribute('aria-hidden') === 'true')
        );
      record('the tiles are left to the name', hidden);
      const live = await page
        .locator('[role="timer"][aria-live]:not([aria-live="off"])')
        .count();
      record('no timer is a live region', live === 0, String(live));
      await page.close();
    }

    if (scenarios.includes('reached')) {
      const record = recorder('reached');
      const page = await open();
      const before = await tiles(page, 'soon');
      record(
        'a minute and a half reads 01 30',
        before.join() === '01 minutes,30 seconds',
        before.join(', ')
      );
      // A jump, as a tab that slept makes: its one late tick catches up.
      await page.clock.fastForward(89_000);
      const last = await tiles(page, 'soon');
      record(
        'after a jump to a second from the end, one tick catches the tiles up',
        last.join() === '00 minutes,01 seconds',
        last.join(', ')
      );
      await page.clock.runFor(1_000);
      const sample = page.locator('[data-sample="soon"]');
      await sample.getByText('Tickets are open.').waitFor();
      record(
        'at zero the tiles give way to reached',
        (await sample.locator('.countdown-tile').count()) === 0
      );
      await page.clock.fastForward(120_000);
      const opened = await sample
        .locator('[data-opened]')
        .getAttribute('data-opened');
      record('onReached has run once', opened === '1', opened);
      await page.close();
    }

    if (scenarios.includes('held')) {
      const record = recorder('held');
      const page = await open();
      await page.clock.fastForward(3 * 3_600_000);
      const held = await tiles(page, 'held');
      record(
        'hours on, a countdown on a fixed clock reads the same',
        held.join() === '02 days,05 hours,01 minutes',
        held.join(', ')
      );
      // Its first render reads the clock too, so count from here.
      const reads = () => page.evaluate(() => window.heldReads);
      const before = await reads();
      // In small steps, so React can set the next timeout between them.
      for (let step = 0; step < 100; step++) await page.clock.runFor(10);
      const read = (await reads()) - before;
      record(
        'and reads that clock about once a second, not over and over',
        read >= 1 && read <= 2,
        `${read} reads in a second`
      );
      const never = await tiles(page, 'never');
      record(
        'a `to` that is no date reads zero, as one long past',
        never.join() === '00 days,00 hours,00 minutes',
        never.join(', ')
      );
      await page.close();
    }

    if (scenarios.includes('still')) {
      const record = recorder('still');
      const page = await open(1280, { reducedMotion: 'reduce' });
      // The preference is read in an effect, so wait for the tile to go.
      await page
        .locator('[data-sample="wave"] .countdown-tile')
        .nth(3)
        .waitFor({ state: 'detached' });
      const wave = await tiles(page, 'wave');
      record(
        'reduced motion drops the seconds tile',
        wave.join() === '112 days,04 hours,37 min',
        wave.join(', ')
      );
      const soon = await tiles(page, 'soon');
      record(
        'and the rest round up to the minute',
        soon.join() === '02 minutes',
        soon.join(', ')
      );
      await page.clock.runFor(30_000);
      const mid = await tiles(page, 'soon');
      record('changing once a minute', mid.join() === '01 minutes', mid.join());
      await page.close();
    }

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const page = await open(390);
      const card = page.locator('[data-sample="wave"]');
      const fit = await card.evaluate(box => {
        const edge = box.getBoundingClientRect();
        const all = [...box.querySelectorAll('.countdown-tile')].map(tile => {
          const rect = tile.getBoundingClientRect();
          const figure = tile.firstElementChild;
          // The figure's own ink, which a block as wide as its tile hides.
          const range = document.createRange();
          range.selectNodeContents(figure);
          const ink = range.getBoundingClientRect();
          return {
            width: rect.width,
            inCard: rect.left >= edge.left && rect.right <= edge.right,
            inTile: ink.left >= rect.left && ink.right <= rect.right,
            scrolls: tile.scrollWidth > tile.clientWidth,
          };
        });
        return {
          card: edge.width,
          all,
          pans:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        };
      });
      record(
        'the card is 300px wide',
        Math.round(fit.card) === 300,
        String(fit.card)
      );
      record('it holds four tiles', fit.all.length === 4);
      record(
        'each inside the card',
        fit.all.every(tile => tile.inCard)
      );
      const widths = fit.all.map(tile => tile.width);
      record(
        'equal in width',
        Math.max(...widths) - Math.min(...widths) <= 1,
        widths.map(width => width.toFixed(1)).join(', ')
      );
      record(
        'each figure inside its tile, three digits included',
        fit.all.every(tile => tile.inTile && !tile.scrolls)
      );
      record('the page does not pan sideways', !fit.pans);
      await page.close();
    }

    if (scenarios.includes('words')) {
      const record = recorder('words');
      // The widths a waitlist's card has on phones of 320, 360 and 390px.
      for (const [width, card] of [
        [320, 252],
        [360, 292],
        [390, 324],
      ]) {
        const page = await open(width);
        const words = await page
          .locator('[data-sample="wave"]')
          .evaluate((box, size) => {
            box.style.maxWidth = `${size}px`;
            return [...box.querySelectorAll('.countdown-unit')].map(unit => {
              const tile = unit.parentElement.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(unit);
              const ink = range.getBoundingClientRect();
              return {
                word: unit.textContent,
                lines: range.getClientRects().length,
                inTile: ink.left > tile.left && ink.right < tile.right,
                size: parseFloat(getComputedStyle(unit).fontSize),
              };
            });
          }, card);
        record(
          `each word is one line inside its tile, ${width}`,
          words.length === 4 &&
            words.every(word => word.lines === 1 && word.inTile),
          JSON.stringify(words)
        );
        record(
          `at 11px or more, ${width}`,
          words.every(word => word.size >= 11)
        );
        await page.close();
      }
    }
  } catch (error) {
    results.push({
      scenario: 'run',
      step: 'a step threw',
      ok: false,
      detail: String(error?.message ?? error),
    });
    log(`FAIL a step threw :: ${error?.message ?? error}`);
  } finally {
    await browser.close();
  }
  return results;
}
