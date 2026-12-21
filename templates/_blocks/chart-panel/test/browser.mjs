/**
 * The chart panel in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:chart-panel`): a
 * panel's figure keeps whole, on one line inside its row, at every width from
 * a phone to a laptop, with its label on one line beside it or under it.
 *
 * The preview's API traffic panel sits in the narrow third of a row from a
 * tablet up, where its figure and label don't fit side by side.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document */

export const SCENARIOS = ['figure'];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const record = (step, ok, detail = '') => {
    results.push({ scenario: 'figure', step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [figure] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    record(`the scenarios asked for exist: ${unknown.join(', ')}`, false);
    return results;
  }
  const browser = await playwright.chromium.launch();
  try {
    for (const width of [320, 390, 769, 900, 1024, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(url);
      await page.locator('p.title').first().waitFor();
      const figures = await page.evaluate(() => {
        const lines = element => {
          const text = document.createRange();
          text.selectNodeContents(element);
          return {
            count: new Set(
              [...text.getClientRects()].map(rect => Math.round(rect.top))
            ).size,
            box: text.getBoundingClientRect(),
          };
        };
        return [...document.querySelectorAll('.box p.title')].map(figure => {
          const row = figure.parentElement.getBoundingClientRect();
          const number = lines(figure);
          const label = lines(figure.nextElementSibling);
          return {
            figure: figure.textContent,
            lines: number.count,
            end: number.box.right,
            labelLines: label.count,
            labelEnd: label.box.right,
            row: row.right,
          };
        });
      });
      record(
        `the preview has a figure to check, ${width}`,
        figures.length > 0,
        JSON.stringify(figures)
      );
      // The figure is one line inside its row, and so is its label, beside
      // it or under it.
      for (const found of figures)
        record(
          `${found.figure} and its label are each one line inside the row, ${width}`,
          found.lines === 1 &&
            found.end <= found.row + 0.5 &&
            found.labelLines === 1 &&
            found.labelEnd <= found.row + 0.5,
          JSON.stringify(found)
        );
      await page.close();
    }
  } catch (error) {
    record('a step threw', false, String(error?.message ?? error));
  } finally {
    await browser.close();
  }
  return results;
}
