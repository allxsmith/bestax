/**
 * Humbrook's mark in a real browser, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:humbrook-mark`):
 * the drawings this folder records are the ones the code draws, shape for
 * shape and color for color, on a light page and a dark one, and the mark has
 * a name only where it is given one.
 */
/* global document, getComputedStyle */
import { readFileSync } from 'node:fs';

/** A drawing's box and its shapes, in order, as they are painted. */
const shapes = svg => [
  svg.getAttribute('viewBox'),
  ...[...svg.querySelectorAll('rect, path')].map(shape => {
    const { fill, stroke, strokeWidth, strokeLinecap } =
      getComputedStyle(shape);
    return [
      shape.tagName,
      ...['d', 'x', 'y', 'width', 'height', 'rx'].map(name =>
        shape.getAttribute(name)
      ),
      fill,
      stroke,
      strokeWidth,
      strokeLinecap,
      shape.parentElement.getAttribute('transform'),
    ].join(' ');
  }),
];

const recorded = name =>
  readFileSync(new URL(`${name}.svg`, import.meta.url), 'utf8');

const SCENARIOS = {
  async 'draws-what-it-records'({ page, expect }) {
    for (const [name, selector] of [
      ['humbrook-mark', '[data-theme=light] .humbrook-mark:not(.is-tile)'],
      ['humbrook-mark-dark', '[data-theme=dark] .humbrook-mark:not(.is-tile)'],
      ['humbrook-mark-tile', '[data-theme=light] .humbrook-mark.is-tile'],
      ['humbrook-mark-tile', '[data-theme=dark] .humbrook-mark.is-tile'],
    ]) {
      const [drawn, file] = await page.evaluate(
        ([source, markup, at]) => {
          const read = new Function(`return ${source}`)();
          const box = document.createElement('div');
          box.innerHTML = markup;
          document.body.append(box);
          const both = [
            read(document.querySelector(at)),
            read(box.querySelector('svg')),
          ];
          box.remove();
          return both;
        },
        [shapes.toString(), recorded(name), selector]
      );
      expect(
        `${name} is what ${selector} draws`,
        drawn.length > 2 && drawn.join('\n') === file.join('\n'),
        { drawn, file }
      );
    }
  },

  // With no scheme set on the page, the mark takes the system's.
  async 'follows-the-system'({ page, expect }) {
    for (const [colorScheme, color] of [
      ['light', 'rgb(15, 106, 101)'],
      ['dark', 'rgb(111, 207, 195)'],
    ]) {
      await page.emulateMedia({ colorScheme });
      const stroke = await page.evaluate(() => {
        document
          .querySelectorAll('[data-theme]')
          .forEach(el => el.removeAttribute('data-theme'));
        return getComputedStyle(document.querySelector('.humbrook-mark-stem'))
          .stroke;
      });
      expect(`the stem on a ${colorScheme} system`, stroke === color, stroke);
    }
  },

  // A light box on a dark page, and the other way round, by the attribute
  // and by the class, since Bulma sets a scheme by either.
  async 'follows-the-nearest-scheme'({ page, expect }) {
    for (const [inner, outer, color] of [
      ['light', 'dark', 'rgb(15, 106, 101)'],
      ['dark', 'light', 'rgb(111, 207, 195)'],
    ])
      for (const by of ['attribute', 'class']) {
        // Afresh, since each case moves a part of the page.
        await page.reload();
        await page.locator('.humbrook-mark').first().waitFor();
        const stroke = await page.evaluate(
          ([near, far, how]) => {
            const mark = document.querySelector(
              `[data-theme=${near}] .humbrook-mark-stem`
            );
            const box = document.createElement('div');
            box.dataset.theme = far;
            const part = mark.closest('[data-theme]');
            part.replaceWith(box);
            box.append(part);
            if (how === 'class') {
              delete part.dataset.theme;
              part.classList.add(`theme-${near}`);
            }
            return getComputedStyle(mark).stroke;
          },
          [inner, outer, by]
        );
        expect(`${inner} inside ${outer}, by ${by}`, stroke === color, stroke);
      }
  },

  async 'is-named-only-when-told'({ page, expect }) {
    const named = await page.getByRole('img', { name: /^Humbrook/ }).count();
    const marks = await page.locator('.humbrook-mark').count();
    const hidden = await page
      .locator('.humbrook-mark[aria-hidden=true]')
      .count();
    expect('the large marks have names', named === 4, named);
    expect('every other one is hidden', hidden === marks - named, {
      hidden,
      marks,
    });
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const [name, scenario] of Object.entries(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`humbrook-mark: ${name}`);
      const page = await browser.newPage();
      await page.goto(url);
      await page.locator('.humbrook-mark').first().waitFor();
      await scenario({
        page,
        expect: (step, ok, detail) => {
          results.push({ scenario: name, step, ok, detail });
          if (!ok) log?.(`  FAIL ${step} ${JSON.stringify(detail)}`);
        },
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
