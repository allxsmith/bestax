/**
 * The league kit, in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:league-kit`):
 *
 *   marks  a mark is hidden from a screen reader, a patch is stitched from
 *          the normal size up and a disc wears a ring, and each keeps its
 *          shape at every size
 *   names  a team's name is plain words with no league round it and a link
 *          inside one whose `renderTeam` makes it so; a clipped one keeps to
 *          one line
 *   chips  the chips read as one line, in words, and each is a square
 *   phone  every mark and chip stays inside a phone's window
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = ['marks', 'names', 'chips', 'phone'];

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
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    await page.goto(url);
    await page.locator('.league-mark').first().waitFor();

    if (scenarios.includes('phone')) {
      const record = recorder('phone');
      const phone = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await phone.goto(url);
      await phone.locator('.league-mark').first().waitFor();
      const { wide, client } = await phone.evaluate(() => ({
        wide: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      record(
        'the page is no wider than a phone',
        wide <= client,
        `${wide} in ${client}`
      );
      await phone.close();
    }

    if (scenarios.includes('marks')) {
      const record = recorder('marks');
      const marks = await page.locator('.league-mark').evaluateAll(all =>
        all.map(mark => {
          const box = mark.getBoundingClientRect();
          return {
            hidden: mark.getAttribute('aria-hidden') === 'true',
            patch: mark.classList.contains('is-patch'),
            width: Math.round(box.width),
            height: Math.round(box.height),
            stitch: getComputedStyle(mark, '::after').borderTopStyle,
            ring: getComputedStyle(mark).boxShadow,
            radius: getComputedStyle(mark).borderTopLeftRadius,
          };
        })
      );
      record(
        'every mark is hidden from a screen reader',
        marks.length > 0 && marks.every(mark => mark.hidden),
        `${marks.length} marks`
      );
      record(
        'every mark is as tall as it is wide',
        marks.every(mark => mark.width === mark.height),
        [...new Set(marks.map(mark => `${mark.width}x${mark.height}`))].join(
          ', '
        )
      );
      const patches = marks.filter(mark => mark.patch);
      record(
        'a patch is stitched from the normal size up, and not below it',
        patches.every(mark => (mark.stitch === 'dashed') === mark.width > 28),
        patches.map(mark => `${mark.width}:${mark.stitch}`).join(' ')
      );
      const discs = marks.filter(mark => !mark.patch);
      record(
        'a disc is a circle with a ring and no stitching',
        discs.length > 0 &&
          discs.every(
            mark =>
              mark.ring !== 'none' &&
              mark.stitch !== 'dashed' &&
              parseFloat(mark.radius) >= mark.width / 2
          ),
        `${discs.length} discs`
      );
    }

    if (scenarios.includes('names')) {
      const record = recorder('names');
      record(
        'a name with no league round it is plain words',
        (await page.getByRole('link', { name: 'Bag Dads' }).count()) === 0 &&
          (await page.getByText('Bag Dads').count()) === 4
      );
      const clipped = await page
        .locator('.league-name.is-clipped .league-name-words > *')
        .evaluateAll(lines =>
          lines.map(line => [
            line.scrollWidth > line.clientWidth,
            Math.round(line.getBoundingClientRect().height),
          ])
        );
      record(
        'a clipped name cuts its line short and stays on one line',
        clipped.length === 2 &&
          clipped[1][0] &&
          clipped.every(([, h]) => h < 30),
        JSON.stringify(clipped)
      );
      const link = page.getByRole('link', { name: 'Kettle Bend Herons' });
      record(
        "a league's renderTeam makes the name a link",
        (await link.getAttribute('href')) === '#herons',
        String(await link.getAttribute('href'))
      );
    }

    if (scenarios.includes('chips')) {
      const record = recorder('chips');
      record(
        'the chips read as one line, in words',
        (await page
          .getByRole('img', { name: 'Last 5: won, lost, won, won, won' })
          .count()) === 1
      );
      record(
        'a label of its own opens the line',
        (await page
          .getByRole('img', { name: 'Last three: lost, tied, won' })
          .count()) === 1
      );
      record(
        'no results draw nothing',
        (await page
          .getByRole('img', { name: 'Before the first game' })
          .count()) === 0
      );
      const chips = await page.locator('.league-chip').evaluateAll(all =>
        all.map(chip => {
          const box = chip.getBoundingClientRect();
          return [Math.round(box.width), Math.round(box.height)];
        })
      );
      record(
        'each chip is a square',
        chips.length === 8 && chips.every(([w, h]) => w === h),
        chips.map(([w, h]) => `${w}x${h}`).join(' ')
      );
    }
    await page.close();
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
