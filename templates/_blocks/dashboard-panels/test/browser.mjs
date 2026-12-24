/**
 * The dashboard panels, in Chromium against a build of the block's preview,
 * by docs/scripts/part-browser-test.mjs (`browser-test
 * block:dashboard-panels`): a time series with its legend table, which the
 * panel's menu hides and full screen keeps, a log line that opens, and a
 * page no wider than a phone.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document, getComputedStyle */

export const SCENARIOS = ['panels', 'phone', 'colors'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  const open = async size => {
    const page = await browser.newPage({ viewport: size });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${app}/`);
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

  /** Whether each time axis's labels stand apart, and its last one is whole. */
  const axes = async (page, record) => {
    const cut = [];
    const close = [];
    for (const panel of ['#cpu', '#flows', '#cores']) {
      const { boxes, edge } = await page.locator(panel).evaluate(node => ({
        boxes: [
          ...node.querySelectorAll(
            '.recharts-xAxis-tick-labels text, .recharts-xAxis text'
          ),
        ]
          .map(text => text.getBoundingClientRect())
          .map(({ left, right }) => ({ left, right }))
          .sort((a, b) => a.left - b.left),
        edge: node.querySelector('svg.recharts-surface').getBoundingClientRect()
          .right,
      }));
      // Clear of the edge, since a browser's own font can run a little wider.
      if (boxes.length < 2 || boxes[boxes.length - 1].right > edge - 3)
        cut.push(panel);
      if (boxes.some((box, k) => k > 0 && box.left - boxes[k - 1].right < 20))
        close.push(panel);
    }
    record(
      'the last time on the axis is whole',
      cut.length === 0,
      cut.join(' ')
    );
    record(
      'the times on the axis stand apart',
      close.length === 0,
      close.join(' ')
    );
  };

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
      await darkOnDark(page, record, "the logs' and alerts' tags");
      await page.context().close();
    },

    async panels() {
      const record = recorder('panels');
      const page = await open({ width: 1280, height: 900 });
      const cpu = page.locator('#cpu');
      await cpu.locator('svg.recharts-surface').first().waitFor();
      record(
        'a time series draws, named for a screen reader',
        (await cpu.getByRole('figure', { name: 'CPU by mode' }).count()) === 1
      );
      const mark = await cpu.evaluate(node => {
        const [text] = [...node.querySelectorAll('svg text')].filter(
          ({ textContent }) => textContent === 'Release 2.31 of the API'
        );
        return {
          text: text.getBoundingClientRect().right,
          edge: node
            .querySelector('svg.recharts-surface')
            .getBoundingClientRect().right,
        };
      });
      record(
        "a late mark's label is inside the chart",
        mark.text < mark.edge,
        JSON.stringify(mark)
      );
      record(
        "and the alert line's label is at its other end",
        await cpu.evaluate(node => {
          const [text] = [...node.querySelectorAll('svg text')].filter(
            ({ textContent }) => textContent === 'Alert at 80%'
          );
          const box = node
            .querySelector('svg.recharts-surface')
            .getBoundingClientRect();
          return text.getBoundingClientRect().right < box.left + box.width / 2;
        })
      );
      // 9% is over 15% of either series, and under it of the two stacked.
      const low = await page.locator('#low').evaluate(async node => {
        const texts = [...node.querySelectorAll('svg text')];
        const label = texts.find(
          ({ textContent }) => textContent === 'Idle under 9%'
        );
        const line = node.querySelector('.recharts-reference-line line');
        return {
          label: label.getBoundingClientRect().bottom,
          line: line.getBoundingClientRect().top,
        };
      });
      record(
        'a line low on a stack has its label above it',
        low.label <= low.line + 1,
        JSON.stringify(low)
      );
      const legend = cpu.getByRole('columnheader', { name: 'Mean' });
      record(
        'its legend table gives each series a row',
        (await legend.count()) === 1 &&
          (await cpu.getByRole('cell', { name: 'System' }).count()) === 1
      );
      // The preview draws the same figures twice: stacked in CPU by mode, and
      // as what's written, below the line, in Reads and writes.
      const numbers = async (panel, name) =>
        (
          await page
            .locator(panel)
            .getByRole('row', { name })
            .last()
            .getByRole('cell')
            .allInnerTexts()
        )
          .slice(1)
          .map(parseFloat)
          .join();
      const flows = page.locator('#flows');
      await flows.locator('svg.recharts-surface').first().waitFor();
      record(
        'a series below the line keeps its own mean, highest and latest value',
        (await numbers('#flows', /^Written/)) ===
          (await numbers('#cpu', /^System/)),
        await numbers('#flows', /^Written/)
      );
      const ticks = await flows
        .locator('.recharts-yAxis-tick-labels text, .recharts-yAxis text')
        .allInnerTexts();
      record(
        'its axis counts up both ways from the line',
        ticks.length > 2 && ticks.every(tick => !/[-\u2212]/.test(tick)),
        ticks.join(' ')
      );
      await axes(page, record);
      const tall = () =>
        flows
          .locator('svg.recharts-surface')
          .first()
          .evaluate(svg => svg.getBoundingClientRect().height);
      const before = await tall();
      const set = async height => {
        await flows.evaluate((node, value) => {
          node.style.minHeight = value;
        }, height);
        await page.waitForTimeout(400);
      };
      await set('700px');
      const after = await tall();
      await set('');
      record(
        "a chart takes a taller panel's room, and gives it back",
        after > before + 100 && (await tall()) === before,
        `${before}, ${after}, ${await tall()}`
      );
      const small = await cpu
        .locator('svg.recharts-surface')
        .first()
        .evaluate(svg => svg.getBoundingClientRect().height);
      await page.getByRole('button', { name: 'CPU by mode menu' }).click();
      await page.getByRole('menuitem', { name: 'Hide the legend' }).click();
      record('the menu hides the legend table', (await legend.count()) === 0);

      await page
        .getByRole('button', { name: 'View CPU by mode full screen' })
        .click();
      const dialog = page.getByRole('dialog', { name: 'CPU by mode' });
      await dialog.locator('svg.recharts-surface').first().waitFor();
      const big = await dialog
        .locator('svg.recharts-surface')
        .first()
        .evaluate(svg => svg.getBoundingClientRect().height);
      record(
        'full screen draws the chart taller',
        big > small,
        `${small} -> ${big}`
      );
      await dialog.getByRole('tab', { name: 'Data' }).click();
      record(
        'its Data tab has a row for each moment',
        (await dialog.getByRole('row').count()) === 25
      );
      await page.keyboard.press('Escape');

      const line = page.getByRole('button', {
        name: 'Fields of the line at 14:02:11',
      });
      await line.click();
      record(
        'a log line opens to its fields',
        (await line.getAttribute('aria-expanded')) === 'true' &&
          (await page.locator('#log').getByText('4410').count()) === 1
      );
      record(
        'and what to do with it',
        (await page
          .locator('#log')
          .getByRole('button', { name: 'Copy' })
          .count()) === 1
      );
      const rules = await page.locator('#alerts li').allInnerTexts();
      record(
        'alerts list the firing rule first and the healthy one last',
        rules[0].includes('Firing') && rules[rules.length - 1].includes('OK')
      );
      record(
        'each alert says how long it has been in its state',
        ['firing for', 'pending for', 'OK for'].every(words =>
          rules.some(rule => new RegExp(`${words} \\w`).test(rule))
        ),
        rules.map(rule => rule.replace(/\s+/g, ' ')).join(' | ')
      );
      const held = name =>
        rules.find(rule => rule.includes(name)).replace(/\s+/g, ' ');
      record(
        'a rule fires once it has held for its whole time, and not a minute sooner',
        held('Disk queue long').includes('pending for 4 min') &&
          held('Memory nearly full').includes('firing for 5 min'),
        `${held('Disk queue long')} | ${held('Memory nearly full')}`
      );
      record(
        'a gauge is a meter with its value',
        (await page.locator('#busy').getByRole('meter').count()) === 1
      );
      const nearly = page
        .locator('#mounts')
        .getByRole('progressbar', { name: '/var' });
      record(
        'a bar takes its color from its value, not the rounded one it shows',
        (await nearly.getAttribute('class')).includes('is-warning') &&
          (await nearly.getAttribute('aria-valuetext')) === '90%'
      );
      const said = await page
        .locator('#mounts')
        .getByRole('progressbar')
        .evaluateAll(bars =>
          bars.map(bar => [
            bar.getAttribute('aria-valuetext'),
            bar.parentElement.querySelector('strong').textContent,
          ])
        );
      record(
        'a screen reader hears each bar as it is written',
        said.length === 3 &&
          said.every(([heard, written]) => heard === written),
        said.map(pair => pair.join(' for ')).join(', ')
      );
      const past = await Promise.all(
        [
          page
            .locator('#requests')
            .getByRole('progressbar', { name: 'ledger' }),
          page.locator('#request').getByRole('progressbar'),
        ].map(bar => bar.getAttribute('aria-valuetext'))
      );
      record(
        'and hears the real value of one past its maximum',
        past.join() === '118%,104.5%',
        past.join()
      );
      await page.close();
    },

    async phone() {
      const record = recorder('phone');
      const page = await open({ width: 390, height: 844 });
      await page.locator('#cpu svg.recharts-surface').first().waitFor();
      record(
        'the page is no wider than the phone',
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        )
      );
      await axes(page, record);
      // The tiles share a line at 1024 px, where each is narrower than on a phone.
      // The layout can also be edited to a narrower one, as the last is.
      for (const [width, tile] of [[1024], [390], [390, 130]]) {
        await page.setViewportSize({ width, height: 844 });
        const [figure, room] = await page
          .locator('#sent')
          .evaluate((node, px) => {
            if (px) node.style.width = `${px}px`;
            const line = [...node.querySelectorAll('p')].find(
              ({ textContent }) => textContent.startsWith('21,204,881')
            );
            const words = document.createRange();
            words.selectNodeContents(line);
            return [
              words.getBoundingClientRect().right,
              line.getBoundingClientRect().right,
            ];
          }, tile);
        record(
          `a long figure and its unit fit ${tile ? `a ${tile} px tile` : `their tile at ${width} px`}`,
          figure <= room + 1,
          `${figure} in ${room}`
        );
      }
      await page.close();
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
