/**
 * The timetable, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:timetable`):
 *
 *   table    from a tablet up it is a table named by its label, with a
 *            column header for each column and a row header for each time;
 *            a span is one cell across every column; items that share a
 *            slot stack in one cell; a longer item's cell spans its rows
 *            and the cells under it are left out
 *   layout   the columns are equal in width, a row's cards end level, a
 *            filling item covers its cell, today's column is shaded from
 *            its header down and tagged, the headers stick where
 *            `stickyTop` says, and the page doesn't pan
 *   list     on a phone it is a list by time: a heading for each time that
 *            has something, a span as an entry of its own, each item under
 *            its column's label, or one column's items alone with
 *            `phoneColumn`; an item that spans rows is listed once
 *   empty    with no items, `empty` shows under the column headers, and
 *            alone on a phone
 *   resize   narrowing the window folds the table into the list
 *   dark     on a dark page, today's tag is dark and reads
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

/**
 * Each pale tag and notice on the page once it is dark: its words, how light
 * its background is, and how its text reads on it.
 */
const paleOnDark = async page => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  return page.evaluate(() => {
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
        text: node.textContent.trim().slice(0, 30),
        ground: light(backgroundColor),
        contrast: (high + 0.05) / (low + 0.05),
      };
    });
  });
};
/** Whether they include `words`, and are all dark and read there. */
const allDark = (found, words) =>
  found.some(({ text }) => text.includes(words)) &&
  found.every(({ ground, contrast }) => ground < 0.12 && contrast >= 4.5);

export const SCENARIOS = ['table', 'layout', 'list', 'empty', 'resize', 'dark'];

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
  const open = async width => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    return page;
  };
  const texts = locator =>
    locator.evaluateAll(all => all.map(el => el.textContent.trim()));

  try {
    if (scenarios.includes('table')) {
      const record = recorder('table');
      const page = await open(1280);
      const rooms = page.getByRole('table', { name: "Thursday's talks" });
      record('it is a table named by its label', (await rooms.count()) === 1);
      const heads = await texts(rooms.locator('thead th[scope="col"]'));
      record(
        'a column header for the times and for each column, with its note',
        heads.length === 4 &&
          heads[0] === 'Time' &&
          heads[1] === 'Main Hall900 seats · ground floor',
        heads.join(' | ')
      );
      const times = await texts(rooms.locator('tbody th[scope="row"]'));
      record(
        'a row header for each time',
        times.join() === '8:30 AM,9:30 AM,10:30 AM,11:10 AM,11:40 AM',
        times.join()
      );
      const spare = await page.locator('.timetable-time').evaluateAll(cells =>
        cells.map(cell => {
          const words = document.createRange();
          words.selectNodeContents(cell);
          return (
            cell.getBoundingClientRect().right -
            words.getBoundingClientRect().right
          );
        })
      );
      record(
        'the longest time, open or ruled, stays clear of the first column',
        Math.min(...spare) >= 6,
        `${Math.min(...spare)}px`
      );
      const cell = rooms.getByRole('cell', { name: 'Coffee break' });
      record(
        'a span is one cell across every column',
        (await cell.getAttribute('colspan')) === '3' &&
          (await rooms.locator('tbody tr').nth(3).locator('td').count()) === 1
      );
      const shared = await rooms
        .locator('tbody tr')
        .nth(4)
        .locator('td')
        .nth(1)
        .locator('[data-item]')
        .evaluateAll(all =>
          all.map(el => el.dataset.item + ':' + el.dataset.fold)
        );
      record(
        'two items in one slot stack in its cell, drawn for the grid',
        shared.join() === 'dark:grid,clinic:grid',
        shared.join()
      );
      const week = page.getByRole('table', { name: "This week's lessons" });
      const double = week.locator('td', {
        has: page.locator('[data-item="t2"]'),
      });
      record(
        'a longer item spans its rows',
        (await double.getAttribute('rowspan')) === '2'
      );
      const counts = await week
        .locator('tbody tr')
        .evaluateAll(rows =>
          rows.map(row => row.querySelectorAll('td').length)
        );
      record(
        'and the cells under it are left out',
        counts.join() === '5,5,4,5,4,5',
        counts.join()
      );
      await page.close();
    }

    if (scenarios.includes('layout')) {
      const record = recorder('layout');
      const page = await open(1280);
      const rooms = page.getByRole('table', { name: "Thursday's talks" });
      const widths = await rooms
        .locator('thead th')
        .evaluateAll(all => all.map(th => th.getBoundingClientRect().width));
      record(
        'the columns are equal in width, after a narrow one for the times',
        widths[0] < 100 &&
          Math.max(...widths.slice(1)) - Math.min(...widths.slice(1)) <= 1,
        widths.map(width => width.toFixed(0)).join(', ')
      );
      const bottoms = await rooms
        .locator('tbody tr')
        .nth(2)
        .locator('[data-item]')
        .evaluateAll(all => all.map(el => el.getBoundingClientRect().bottom));
      record(
        "a row's cards end level, whatever each holds",
        bottoms.length === 3 &&
          Math.max(...bottoms) - Math.min(...bottoms) <= 1,
        bottoms.map(bottom => bottom.toFixed(0)).join(', ')
      );
      const week = page.getByRole('table', { name: "This week's lessons" });
      const fill = await week.locator('[data-item="w3"]').evaluate(item => {
        const cell = item.closest('td').getBoundingClientRect();
        const rect = item.getBoundingClientRect();
        return {
          rowSpan: item.closest('td').rowSpan,
          gaps: [
            rect.left - cell.left,
            rect.top - cell.top,
            cell.right - rect.right,
            cell.bottom - rect.bottom,
          ],
        };
      });
      record(
        'a filling item covers its cell, over the rows it spans',
        fill.rowSpan === 2 && fill.gaps.every(gap => Math.abs(gap) <= 1.5),
        fill.gaps.map(gap => gap.toFixed(1)).join(', ')
      );
      const shade = await week.evaluate(table => {
        const fillOf = el => getComputedStyle(el).backgroundColor;
        const head = table.querySelector('thead th.is-current');
        const cells = [...table.querySelectorAll('td.is-current')];
        const plain = table.querySelector('tbody td:not(.is-current)');
        return {
          head: fillOf(head),
          cells: cells.map(fillOf),
          plain: fillOf(plain),
          tag: head.textContent,
        };
      });
      record(
        "today's column is shaded from its header down",
        shade.cells.length === 5 &&
          shade.cells.every(fill => fill === shade.head) &&
          shade.head !== shade.plain,
        `${shade.head} against ${shade.plain}`
      );
      record(
        'and tagged, over its own note',
        shade.tag === 'Wed 16TodayEarly release',
        shade.tag
      );
      const stick = await week
        .locator('thead th')
        .first()
        .evaluate(th => {
          const style = getComputedStyle(th);
          return `${style.position} ${style.top}`;
        });
      record(
        'the headers stick where stickyTop says',
        stick === 'sticky 8px',
        stick
      );
      const tablet = await open(800);
      const pans = await tablet.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      );
      record(
        'on a tablet it is still a table, and the page does not pan',
        (await tablet.getByRole('table').count()) === 3 && !pans
      );
      const lone = await tablet.locator('[data-item="h2"]').evaluate(item => {
        const cell = item.closest('td').getBoundingClientRect();
        return {
          words: item.scrollHeight,
          item: item.clientHeight,
          cell: cell.height,
        };
      });
      record(
        'a filling item alone in its row holds its words, and still covers it',
        lone.words <= lone.item && Math.abs(lone.cell - lone.item) <= 1.5,
        JSON.stringify(lone)
      );
      const sides = await tablet.evaluate(() => {
        document.documentElement.dir = 'rtl';
        const style = getComputedStyle(
          document.querySelector('.timetable.is-open .timetable-time')
        );
        return [style.paddingRight, style.paddingLeft];
      });
      record(
        'right to left, the times keep their gap on the side of the columns',
        sides[0] === '0px' && sides[1] !== '0px',
        sides.join(' / ')
      );
      await tablet.close();
      await page.close();
    }

    if (scenarios.includes('list')) {
      const record = recorder('list');
      const page = await open(390);
      record(
        'there is no table',
        (await page.getByRole('table').count()) === 0
      );
      const rooms = page.getByRole('group', { name: "Thursday's talks" });
      const times = await texts(rooms.getByRole('heading', { level: 3 }));
      record(
        'a heading for each time, in order',
        times.join() === '8:30 AM,9:30 AM,10:30 AM,11:10 AM,11:40 AM',
        times.join()
      );
      const coffee = await rooms
        .locator('section')
        .nth(3)
        .evaluate(section => section.textContent);
      record(
        'a span is an entry of its own',
        coffee === '11:10 AMCoffee break',
        coffee
      );
      const slot = await texts(rooms.locator('section').nth(4).locator('li'));
      record(
        "each item is under its column's label, in the columns' order",
        slot.length === 3 &&
          slot[0].startsWith('Main HallShip less') &&
          slot[1].startsWith('The LoftDark mode') &&
          slot[2].startsWith('The LoftClinic'),
        slot.join(' | ')
      );
      const folds = await rooms
        .locator('[data-item]')
        .evaluateAll(all => [...new Set(all.map(el => el.dataset.fold))]);
      record(
        'items are drawn for the list',
        folds.join() === 'list',
        folds.join()
      );
      const week = page.getByRole('group', { name: "This week's lessons" });
      const days = await texts(week.getByRole('heading', { level: 3 }));
      record(
        'with phoneColumn, only the times that column has something at',
        days.join() === '9:00 AM,10:00 AM,12:00 PM',
        days.join()
      );
      const lessons = await week
        .locator('li')
        .evaluateAll(all => all.map(li => li.textContent));
      record(
        "its items alone, without the column's label, a spanning one once",
        lessons.join() === 'Math,Music,Early release',
        lessons.join()
      );
      const pans = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      );
      record('the page does not pan sideways', !pans);
      await page.close();
    }

    if (scenarios.includes('empty')) {
      const record = recorder('empty');
      const page = await open(1280);
      const table = page.getByRole('table', { name: "Saturday's classes" });
      const body = await table
        .locator('tbody td')
        .evaluateAll(all => all.map(td => `${td.colSpan}:${td.textContent}`));
      record(
        'with no items, empty shows under the column headers',
        (await table.locator('thead th').count()) === 4 &&
          body.length === 1 &&
          body[0].startsWith('4:No classes match'),
        body.join()
      );
      await page.close();
      const phone = await open(390);
      const sample = phone.locator('[data-sample="empty"]');
      record(
        'and alone on a phone',
        (await sample.innerText()).startsWith('No classes match') &&
          (await sample.getByRole('heading').count()) === 0
      );
      await phone.close();
    }

    if (scenarios.includes('resize')) {
      const record = recorder('resize');
      const page = await open(1280);
      await page.setViewportSize({ width: 390, height: 900 });
      await page.getByRole('group', { name: "Thursday's talks" }).waitFor();
      record(
        'narrowing the window folds the table into the list',
        (await page.getByRole('table').count()) === 0
      );
      await page.setViewportSize({ width: 769, height: 900 });
      await page.getByRole('table', { name: "Thursday's talks" }).waitFor();
      record("and at a tablet's width it is a table again", true);
      await page.close();
    }

    if (scenarios.includes('dark')) {
      const record = recorder('dark');
      const page = await open(1280);
      const found = await paleOnDark(page);
      record(
        "today's tag is dark on a dark page, and reads",
        allDark(found, 'Today'),
        JSON.stringify(found)
      );
      // How far the tag's background is from its column's, on the channel
      // that differs most: the tag's own tint would be the column's shade.
      const apart = await page
        .locator('th.is-current .tag')
        .first()
        .evaluate(node => {
          const [tag, head] = [node, node.closest('th')].map(el =>
            getComputedStyle(el)
              .backgroundColor.match(/[\d.]+/g)
              .map(Number)
          );
          return Math.max(...[0, 1, 2].map(at => Math.abs(tag[at] - head[at])));
        });
      record('and stands off its column', apart > 24, `${apart} apart`);
      await page.close();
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
