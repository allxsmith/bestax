/**
 * The server metrics dashboard, in Chromium against a build of it
 * (`browser-test server-metrics`): the rows hold the panels the column
 * counts, the variables change what's shown and stay in the address, the
 * past holds still as the range steps, a quiet host says so, the log
 * filters, and a phone's page fits it.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

/* global document */

export const SCENARIOS = ['page', 'hosts', 'range', 'log', 'phone'];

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
  const errors = [];
  const open = async (path = '/', size = { width: 1280, height: 900 }) => {
    const context = await browser.newContext({
      viewport: size,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${app}${path}`);
    await page.locator('#cpu-busy').getByRole('meter').waitFor();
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
  /** Whether a panel comes to have this title, a moment after a choice. */
  const titled = (page, name) =>
    page
      .getByRole('heading', { name, exact: true })
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );
  /** A panel's figures, from its Data tab. */
  const figures = async (page, title) => {
    await page.getByRole('button', { name: `${title} menu` }).click();
    await page.getByRole('menuitem', { name: 'Inspect the data' }).click();
    const rows = page.getByRole('dialog', { name: title }).getByRole('row');
    const text = await rows.allInnerTexts();
    await page.keyboard.press('Escape');
    return text.slice(1);
  };

  const all = {
    async page() {
      const record = recorder('page');
      const page = await open();
      await page
        .locator('#network')
        .getByRole('button', { name: /Network/ })
        .click();
      const rows = await page.locator('section[id]').evaluateAll(sections =>
        sections.map(section => ({
          id: section.id,
          count: section.textContent.match(/(\d+) panels?/)?.[1],
          panels: section.querySelectorAll('.dashboard-panel').length,
        }))
      );
      record(
        'each row holds as many panels as it says',
        rows.length === 6 &&
          rows.every(row => Number(row.count) === row.panels),
        rows.map(row => `${row.id} ${row.count}/${row.panels}`).join(', ')
      );
      const linked = await page
        .getByRole('navigation', { name: 'Rows' })
        .locator('a[href^="#"]')
        .evaluateAll(links =>
          links.map(
            link =>
              document.getElementById(link.getAttribute('href').slice(1)) !==
              null
          )
        );
      record(
        'the column links to every row',
        linked.length === 6 && linked.every(Boolean)
      );
      record(
        'the disk that is almost full fires in its row and in the bell',
        (await page.locator('#disk').getByText('1 firing').count()) === 1 &&
          (await page
            .getByRole('button', { name: /Notifications, [1-9]/ })
            .count()) === 1
      );
      record(
        'the table of processes has a name',
        (await page
          .getByRole('table', { name: 'Busiest processes' })
          .count()) === 1
      );
      const cpu = page.locator('#busiest').getByRole('button', { name: 'CPU' });
      const first = () => page.locator('#busiest tbody tr').first().innerText();
      const busiest = await first();
      await cpu.click();
      record(
        'the processes sort by a column',
        busiest.includes('api-server') && (await first()).includes('cron'),
        (await first()).replace(/\s+/g, ' ')
      );
      await page.context().close();
    },

    async hosts() {
      const record = recorder('hosts');
      const page = await open();
      await page.getByRole('button', { name: /Host: web-03/ }).click();
      await page.getByRole('menuitem', { name: /web-04/ }).click();
      record(
        'picking a host shows it and puts it in the address',
        page.url().includes('host=web-04') &&
          (await titled(page, 'Alerts on web-04')),
        page.url()
      );
      await page.getByRole('button', { name: /Disk: \// }).click();
      await page.getByRole('menuitem', { name: /\/var/ }).click();
      record(
        'the disk panels follow the disk picked',
        await titled(page, 'Until /var is full')
      );
      const rates = {};
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      for (const disk of ['/data', '/home']) {
        await page.getByRole('button', { name: /Disk: \// }).click();
        await page.getByRole('menuitem', { name: disk }).click();
        await titled(page, `Until ${disk} is full`);
        rates[disk] = (await figures(page, 'Disk reads and writes')).join();
      }
      record(
        'each disk has figures of its own',
        rates['/data'] !== rates['/home']
      );
      await page.getByRole('button', { name: /Environment:/ }).click();
      await page.getByRole('menuitem', { name: 'production' }).click();
      record(
        'picking the environment already shown keeps the host',
        (await titled(page, 'Alerts on web-04')) &&
          page.url().includes('host=web-04')
      );
      await page.getByRole('button', { name: /Environment:/ }).click();
      await page.getByRole('menuitem', { name: 'staging' }).click();
      record(
        'an environment opens on a host of its own',
        await titled(page, 'Alerts on staging-web-01')
      );
      await page.getByRole('button', { name: /Host: staging-web-01/ }).click();
      record(
        'and lists only its hosts',
        (await page.getByRole('menuitem').count()) === 2
      );
      await page.goto(`${app}/?host=worker-02`);
      await page.getByText('worker-02 last reported').first().waitFor();
      record(
        'a quiet host shows no figures, and an alert that says so',
        (await page.getByRole('meter').count()) === 0 &&
          (await page
            .locator('#alerts')
            .getByText('worker-02 stopped reporting')
            .count()) === 1
      );
      await page.getByRole('button', { name: 'Step back one range' }).click();
      await page.locator('#cpu-busy').getByRole('meter').waitFor();
      record(
        'and it was reporting six hours before',
        (await page.getByText('stopped reporting').count()) === 0
      );
      await page.goto(`${app}/?host=nothing&disk=nowhere`);
      await page.locator('#cpu-busy').getByRole('meter').waitFor();
      record(
        'an address naming no host opens on the first',
        await titled(page, 'Alerts on web-03')
      );
      await page.context().close();
    },

    async range() {
      const record = recorder('range');
      const page = await open();
      // Paused, so the range's ends hold still while they're compared.
      await page.getByRole('button', { name: 'Live', exact: true }).click();
      const now = await figures(page, 'CPU by mode');
      await page.getByRole('button', { name: 'Step back one range' }).click();
      const back = await figures(page, 'CPU by mode');
      // The first moment of one range is the last of the one before it.
      record(
        'the range before ends where this one starts',
        back[back.length - 1] === now[0] && back[0] !== now[0],
        `${back[back.length - 1]} / ${now[0]}`.replace(/\s+/g, ' ')
      );
      const disk = async () => ({
        full: await page
          .locator('#root-disk')
          .getByRole('meter')
          .getAttribute('aria-valuenow'),
        up: await page.locator('#uptime').innerText(),
      });
      // What the Host variable says of the host whose disk is filling.
      const listed = async () => {
        const button = page.getByRole('button', { name: /^Host: web-03/ });
        await button.click();
        const text = await page
          .getByRole('menuitem', { name: /web-03/ })
          .innerText();
        await page.keyboard.press('Escape');
        return text.replace(/\s+/g, ' ');
      };
      const today = await disk();
      const listedToday = await listed();
      await page.getByRole('button', { name: / – \w+ \d+, / }).click();
      await page.getByRole('button', { name: 'Last 7 days' }).click();
      await page.getByRole('button', { name: 'Step back one range' }).click();
      const weekAgo = await disk();
      const listedThen = await listed();
      record(
        'a week ago the disk was emptier and the host had been up less long',
        Number(weekAgo.full) < 85 &&
          Number(today.full) > 90 &&
          weekAgo.up !== today.up &&
          weekAgo.up.split('Up since')[1] === today.up.split('Up since')[1],
        `${weekAgo.full}% ${weekAgo.up} / ${today.full}%`.replace(/\s+/g, ' ')
      );
      record(
        'and the list of hosts says so too',
        listedToday.includes('almost full') &&
          !listedThen.includes('almost full'),
        `${listedThen} / ${listedToday}`
      );
      await page.context().close();
    },

    async log() {
      const record = recorder('log');
      const page = await open();
      const panel = page.locator('#log');
      await panel.getByRole('button', { name: 'Warnings and errors' }).click();
      const levels = await panel
        .locator('tbody tr td:nth-child(3)')
        .allInnerTexts();
      record(
        'the log narrows to warnings and errors',
        levels.length === 8 &&
          levels.every(level => ['Warn', 'Error'].includes(level.trim())),
        levels.join(', ')
      );
      await page.context().close();
    },

    async phone() {
      const record = recorder('phone');
      // Over 24 hours each deploy and backup is marked, close together on a
      // phone, and where they fall depends on the time of day.
      const crossed = [];
      let written = 0;
      for (const hour of ['03:30', '09:00', '15:30', '20:00']) {
        const context = await browser.newContext({
          viewport: { width: 390, height: 844 },
          reducedMotion: 'reduce',
        });
        const day = await context.newPage();
        await day.clock.install({ time: new Date(`2026-12-22T${hour}:00Z`) });
        await day.goto(`${app}/`);
        await day.getByRole('button', { name: /^Last 6 hours/ }).click();
        await day.getByText('Last 24 hours', { exact: true }).last().click();
        const labels = day.locator('#cpu-memory .recharts-label');
        await labels.nth(1).waitFor();
        await day.clock.runFor(1000);
        const { edge, boxes } = await day
          .locator('#cpu-memory')
          .evaluate(node => ({
            edge: node
              .querySelector('svg.recharts-surface')
              .getBoundingClientRect().right,
            boxes: [...node.querySelectorAll('.recharts-label')].map(text => {
              const { left, right, top, bottom } = text.getBoundingClientRect();
              return { name: text.textContent, left, right, top, bottom };
            }),
          }));
        written += boxes.length;
        boxes.forEach((box, k) => {
          if (box.right > edge) crossed.push(`${hour} ${box.name} is cut`);
          for (const other of boxes.slice(k + 1))
            if (
              box.left < other.right &&
              other.left < box.right &&
              box.top < other.bottom &&
              other.top < box.bottom
            )
              crossed.push(`${hour} ${box.name} over ${other.name}`);
        });
        await context.close();
      }
      record(
        "no label on a chart's lines runs over another, or past its edge",
        crossed.length === 0 && written >= 12,
        `${crossed.join(', ')} (${written} labels)`
      );
      const page = await open('/', { width: 390, height: 844 });
      await page.locator('#cpu-memory svg.recharts-surface').first().waitFor();
      for (const width of [390, 360, 320]) {
        await page.setViewportSize({ width, height: 844 });
        // The charts redraw for the new width.
        await page.waitForTimeout(300);
        const widths = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        record(
          `the page is no wider than a ${width} px phone`,
          widths[0] <= widths[1],
          widths.join(' in ')
        );
        const broken = await brokenWords(page);
        const alerts = await page
          .locator('.dashboard-line.is-tiles .dashboard-panel.is-firing')
          .count();
        record(
          `and no panel's title breaks inside a word there, beside an alert`,
          broken.length === 0 && alerts > 0,
          `${broken.join(', ')} (${alerts} firing)`
        );
      }
      // The heading's own buttons, in the order the focus takes them.
      const tops = await page.locator('#log .has-extra').evaluate(heading =>
        [...heading.querySelectorAll('button')]
          .filter(button => !button.closest('.dropdown-menu'))
          .map(button => {
            const { top, height } = button.getBoundingClientRect();
            return Math.round(top + height / 2);
          })
      );
      record(
        "the log's filter sits under its menu there, and takes the focus after it",
        tops.length === 3 && tops[0] === tops[1] && tops[2] > tops[1],
        tops.join(', ')
      );
      record('no page threw an error', errors.length === 0, errors.join('; '));
      record(
        'the color switch is in the title bar',
        await page
          .getByRole('button', { name: /dark|light|color/i })
          .first()
          .isVisible()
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
