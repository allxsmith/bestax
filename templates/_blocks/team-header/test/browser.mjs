/**
 * The team header, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:team-header`):
 *
 *   box     the team's name is the heading, with its tags, its words and
 *           its next match beside it, and a bare team is its mark and name
 *   band    a band takes the team's color and gives the heading its text
 *           color, the mark stands off it, a title and a line over it
 *           replace the name, facts, actions and links show, and an aside
 *           takes the panel's place
 *   phone   a phone stacks the mark over the heading, and the page doesn't
 *           pan sideways
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = ['box', 'band', 'phone'];

// What a header's heading sits in: the box, or the band.
const frame = heading =>
  heading.locator(
    'xpath=ancestor::*[self::section or contains(@class,"box")][1]'
  );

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
  try {
    const desktop = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await desktop.goto(url);
    const heading = name =>
      desktop.getByRole('heading', { level: 1, name, exact: true });
    await heading('Bag Dads').waitFor();

    if (scenarios.includes('box')) {
      const record = recorder('box');
      const box = frame(heading('Bag Dads'));
      const text = (await box.innerText()).replace(/\s+/g, ' ');
      record(
        "the team's name heads its tags and its words",
        text.startsWith(
          'BD Bag Dads Millwheel Division Division winner Seed M1 Dana and Marcus'
        ),
        text.slice(0, 80)
      );
      record(
        'the next match says who, when and where',
        text
          .toUpperCase()
          .endsWith(
            'NEXT UP SEMIFINAL VS WC WOODCHUCKS THURSDAY, 7:00 PM · HOLLIS FERRY TAPROOM, BOARDS 1 & 2'
          ),
        text.slice(-90)
      );
      const spread = await box.evaluate(element => {
        const [mark, , panel] = element.querySelectorAll('.column');
        return (
          panel.getBoundingClientRect().left - mark.getBoundingClientRect().left
        );
      });
      record('the panel sits at the right', spread > 600, `${spread}px apart`);
      const bare = frame(heading('The Lucky Kernels'));
      record(
        'a bare team is its mark and its name',
        (await bare.locator('.column').count()) === 2 &&
          (await bare.innerText()).replace(/\s+/g, ' ') ===
            'LK The Lucky Kernels'
      );
    }

    if (scenarios.includes('band')) {
      const record = recorder('band');
      const band = frame(heading('Herons'));
      const colors = await band.evaluate(element => ({
        band: getComputedStyle(element).backgroundColor,
        text: getComputedStyle(element).color,
        heading: getComputedStyle(element.querySelector('h1')).color,
        mark: getComputedStyle(element.querySelector('.league-mark'))
          .backgroundColor,
        page: getComputedStyle(document.body).backgroundColor,
        width: element.getBoundingClientRect().width,
      }));
      record(
        "a band runs the window's width in a color of its own",
        colors.width === 1280 &&
          colors.band !== colors.page &&
          colors.band !== 'rgba(0, 0, 0, 0)',
        `${colors.band}, ${colors.width}px`
      );
      record(
        "the heading takes the band's text color",
        colors.heading === colors.text,
        `${colors.heading} against ${colors.text}`
      );
      record(
        'the mark takes the color it is given',
        colors.mark !== colors.band,
        colors.mark
      );
      record(
        'a title replaces the name, under its line',
        (await band.innerText()).includes('Kettle Bend · U12') &&
          (await heading('Kettle Bend Herons').count()) === 0
      );
      const facts = await band.locator('.icon-text').allInnerTexts();
      record(
        'each fact has its icon',
        facts.map(fact => fact.trim()).join(', ') ===
          '15 players, Kettle Bend Community Rink, Coach Renata Holm' &&
          (await band.locator('.icon-text .icon').count()) === 3,
        facts.join(', ')
      );
      record(
        'the actions show',
        await band
          .getByRole('button', { name: 'Add games to calendar' })
          .isVisible()
      );
      record(
        'the opponent and the venue link',
        (await band
          .getByRole('link', { name: 'Rimeford Owls' })
          .getAttribute('href')) === '#owls' &&
          (await band
            .getByRole('link', { name: 'Silverpine Ice Center, Sheet A' })
            .getAttribute('href')) === '#silverpine'
      );
      record(
        'the crumbs sit inside the band',
        await band.getByRole('link', { name: 'Teams' }).isVisible()
      );
      const soft = frame(heading('Saddleford Comets'));
      const softColors = await soft.evaluate(element => ({
        band: getComputedStyle(element).backgroundColor,
        mark: getComputedStyle(element.querySelector('.league-mark'))
          .backgroundColor,
        heading: getComputedStyle(element.querySelector('h1')).color,
      }));
      // The boxed header's title has the page's own title color.
      const pageTitle = await heading('Bag Dads').evaluate(
        element => getComputedStyle(element).color
      );
      record(
        'a soft band keeps the page text, and its mark stands off it',
        softColors.band !== softColors.mark &&
          softColors.band !== 'rgba(0, 0, 0, 0)' &&
          softColors.heading === pageTitle,
        `${JSON.stringify(softColors)} ${pageTitle}`
      );
      record(
        "an aside takes the panel's place",
        (await soft.getByText('Season over').isVisible()) &&
          (await soft.getByText('Next game').count()) === 0
      );
    }
    await desktop.close();

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const phone = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await phone.goto(url);
      const title = phone.getByRole('heading', { level: 1, name: 'Herons' });
      await title.waitFor();
      const band = frame(title);
      const mark = await band.locator('.league-mark').first().boundingBox();
      const words = await title.boundingBox();
      const panel = await band.getByText('Next game').boundingBox();
      record(
        'a phone stacks the mark, the heading and the panel',
        mark.y + mark.height <= words.y && words.y + words.height <= panel.y,
        `${Math.round(mark.y)}, ${Math.round(words.y)}, ${Math.round(panel.y)}`
      );
      const pans = await phone.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      record('the page does not pan sideways', pans <= 0, `${pans}px over`);
      // Beside the panel, a word of the name has to fit on a line.
      await phone.setViewportSize({ width: 769, height: 1024 });
      const boxed = phone.getByRole('heading', { level: 1, name: 'Bag Dads' });
      const lines = await boxed.evaluate(element => {
        element.textContent = 'Woodchucks';
        const height = element.getBoundingClientRect().height;
        return height / parseFloat(getComputedStyle(element).lineHeight);
      });
      record(
        'a tablet keeps a long word of the name whole',
        Math.round(lines) === 1,
        `${lines} lines`
      );
      await phone.close();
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
