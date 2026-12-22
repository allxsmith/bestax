/**
 * The audio-player block in a real browser, against a build of its preview
 * (two episodes of an invented podcast, with no audio files, so the block's
 * clock stands in), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:audio-player`): play starts the clock and shows the
 * bar, pause stops it, the skips and a chapter move the position, the speed
 * button steps, the chapters' times and titles line up, a second track takes over from the first, closing the bar
 * stops everything, and the page never scrolls sideways on a phone.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document */

const PHONES = [320, 360, 390, 414];

const open = async (browser, url, width = 1280) => {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url);
  return page;
};

/** The seconds the full player says have gone. */
const gone = page =>
  page.evaluate(() => {
    const slider = document.querySelector('input[type="range"]');
    return Number(slider.value);
  });

const SCENARIOS = {
  async 'play-starts-the-clock-and-shows-the-bar'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'no bar before anything plays',
      (await page.locator('.audio-mini-player').count()) === 0
    );
    await page
      .getByRole('button', { name: 'Play The bridge that took a year' })
      .first()
      .click();
    await page.waitForTimeout(1300);
    const after = await gone(page);
    expect('the position moved', after >= 1, { after });
    expect(
      'the bar is shown',
      await page.locator('.audio-mini-player').isVisible()
    );
    await page
      .getByRole('button', { name: 'Pause The bridge that took a year' })
      .first()
      .click();
    const paused = await gone(page);
    await page.waitForTimeout(800);
    expect('pause holds the position', (await gone(page)) === paused, {
      paused,
    });
    await page.close();
  },

  async 'skips-chapters-and-speed'({ browser, url, expect }) {
    const page = await open(browser, url);
    const back = page.getByRole('button', { name: 'Back 15 seconds' }).first();
    expect('skip is off until the track is current', await back.isDisabled());
    await page
      .getByRole('button', { name: /The bridge that wouldn’t come/ })
      .click();
    // A chapter plays from its start, so the clock is stopped before the
    // position is read.
    await page
      .getByRole('button', { name: 'Pause The bridge that took a year' })
      .first()
      .click();
    const start = await gone(page);
    expect('a chapter moves to its start', start >= 1085 && start < 1090, {
      start,
    });
    expect(
      'the chapter is marked current',
      (await page.locator('[aria-current="true"]').innerText()).includes(
        'The bridge that wouldn’t come'
      )
    );
    await page
      .getByRole('button', { name: 'Forward 30 seconds' })
      .first()
      .click();
    expect('forward adds 30', (await gone(page)) === start + 30);
    await back.click();
    expect('back takes 15', (await gone(page)) === start + 15);
    await page.getByRole('button', { name: 'Speed, 1×' }).click();
    expect(
      'the speed steps',
      (await page.getByRole('button', { name: 'Speed, 1.25×' }).count()) === 1
    );
    await page.close();
  },

  // Every time starts at one edge and every title at another, one that wraps
  // and the playing chapter with its icon included.
  async 'chapters-line-up'({ browser, url, expect }) {
    for (const width of [320, 360, 390, 1280]) {
      const page = await open(browser, url, width);
      await page.getByRole('button', { name: /A borrowed cello/ }).click();
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll('ul[aria-label="Chapters"] button')].map(
          button => {
            const [time, title] = [...button.children].map(node =>
              node.getBoundingClientRect()
            );
            const row = button.getBoundingClientRect();
            return {
              time: time.left,
              title: title.left,
              height: title.height,
              inside:
                time.left >= row.left &&
                button.scrollWidth <= button.clientWidth &&
                title.top >= row.top &&
                title.bottom <= row.bottom,
            };
          }
        )
      );
      const oneEdge = key =>
        rows.length > 1 &&
        rows.every(row => Math.abs(row[key] - rows[0][key]) < 0.5);
      expect(`the times share an edge at ${width}`, oneEdge('time'), rows);
      expect(`the titles share an edge at ${width}`, oneEdge('title'), rows);
      expect(
        `each chapter stays in its row at ${width}`,
        rows.every(row => row.inside),
        rows
      );
      if (width === 320)
        expect(
          'a long title wraps',
          Math.max(...rows.map(row => row.height)) >
            1.5 * Math.min(...rows.map(row => row.height)),
          rows
        );
      await page.close();
    }
  },

  async 'a-second-track-takes-over-and-close-stops'({ browser, url, expect }) {
    const page = await open(browser, url);
    await page
      .getByRole('button', { name: 'Play The bridge that took a year' })
      .first()
      .click();
    await page
      .getByRole('button', { name: 'Play A drum machine from a yard sale' })
      .click();
    const bar = page.locator('.audio-mini-player');
    expect(
      'the bar names the second track',
      (await bar.innerText()).includes('A drum machine from a yard sale')
    );
    expect(
      'the first track is at rest',
      (await page
        .getByRole('button', { name: 'Play The bridge that took a year' })
        .count()) >= 1
    );
    await page.getByRole('button', { name: 'Close the player' }).click();
    expect('the bar is gone', (await bar.count()) === 0);
    expect(
      'nothing plays',
      (await page.getByRole('button', { name: /^Pause/ }).count()) === 0
    );
    await page.close();
  },

  async 'no-sideways-scroll-on-a-phone'({ browser, url, expect }) {
    for (const width of PHONES) {
      const page = await open(browser, url, width);
      await page
        .getByRole('button', { name: 'Play The bridge that took a year' })
        .first()
        .click();
      const at = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(`no sideways scroll at ${width}`, at.scroll <= at.client, at);
      await page.close();
    }
  },
};
export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`audio-player: ${name}`);
      const expect = (step, ok, detail) =>
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      try {
        await SCENARIOS[name]({ browser, url, expect });
      } catch (error) {
        results.push({
          scenario: name,
          step: 'runs',
          ok: false,
          detail: String(error),
        });
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
