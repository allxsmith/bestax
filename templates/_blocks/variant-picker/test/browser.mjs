/**
 * The variant picker in a real browser, against a build of its preview (an
 * invented outfitter's rain shell), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:variant-picker`): a swatch picks its color, adding
 * with no size asks for one and moves to the sizes, picking one clears
 * that, a sold-out size can't be picked, the arrow keys move through a
 * group as through any radios, an option card changes the price, the size
 * guide opens, and the page never scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const WIDTHS = [320, 390, 768, 1280];

/** The preview at this width, in a context of its own. */
async function open(browser, url, width = 1280) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

async function keepsItsWidth({ browser, url, expect }, prepare) {
  for (const width of WIDTHS) {
    const page = await open(browser, url, width);
    await prepare?.(page);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(
      `the page is no wider than the window at ${width}`,
      scrollWidth <= clientWidth,
      { scrollWidth, clientWidth }
    );
    await page.context().close();
  }
}

const sizes = page => page.getByRole('radiogroup', { name: /^Size/ });
const addToBag = page => page.getByRole('button', { name: 'Add to bag' });

const SCENARIOS = {
  'the-page-keeps-its-width': given =>
    keepsItsWidth(given, page => addToBag(page).click()),

  async 'a-swatch-picks-its-color'({ browser, url, expect }) {
    const page = await open(browser, url);
    const colors = page.getByRole('radiogroup', { name: /^Color/ });
    expect(
      'the group says what is picked',
      (await colors.getAttribute('aria-labelledby')) !== null &&
        (await page.getByText('Color: Kelp').count()) === 1
    );
    const ember = colors.getByRole('radio', { name: 'Ember' });
    await colors.locator('.variant-swatch').nth(1).click();
    expect('the radio is checked', await ember.isChecked());
    expect(
      'the line and the picture follow',
      (await page.getByText('Color: Ember').count()) === 1 &&
        (await page
          .getByRole('img', { name: 'The Tarn rain shell in Ember' })
          .count()) === 1
    );
    // The pick shows two ways: a ring round the swatch and a check on it.
    const marks = await colors.locator('.variant-swatch').evaluateAll(all =>
      all.map(each => ({
        ring: getComputedStyle(each.querySelector('.color-swatch'))
          .outlineStyle,
        check: getComputedStyle(each.querySelector('.icon')).opacity,
      }))
    );
    expect(
      'only the picked swatch is ringed and checked',
      marks.filter(each => each.ring === 'solid').length === 1 &&
        marks.filter(each => each.check === '1').length === 1 &&
        marks[1].ring === 'solid' &&
        marks[1].check === '1',
      marks
    );
    await page.context().close();
  },

  async 'no-size-is-an-error-until-one-is-picked'({ browser, url, expect }) {
    const page = await open(browser, url);
    expect(
      'nothing is wrong before the buyer tries',
      (await page.getByRole('alert').count()) === 0 &&
        (await sizes(page).getAttribute('aria-invalid')) === null
    );
    await addToBag(page).click();
    const alert = page.getByRole('alert');
    await alert.waitFor();
    expect(
      'the error says what to do',
      (await alert.textContent()).trim() ===
        'Pick a size to add this to your bag.',
      await alert.textContent()
    );
    expect(
      'the group is marked invalid and described by the error',
      (await sizes(page).getAttribute('aria-invalid')) === 'true' &&
        (await sizes(page).getAttribute('aria-describedby')) ===
          (await alert.getAttribute('id')),
      await sizes(page).getAttribute('aria-describedby')
    );
    expect(
      'focus moves to the first size',
      await sizes(page)
        .getByRole('radio', { name: 'XS' })
        .evaluate(input => input === document.activeElement)
    );
    expect(
      'nothing was added',
      (await page.getByText(/^Added:/).count()) === 0
    );
    await sizes(page).getByText('M', { exact: true }).click();
    expect(
      'picking a size clears the error',
      (await page.getByRole('alert').count()) === 0 &&
        (await sizes(page).getAttribute('aria-invalid')) === null &&
        (await page.getByText('Size: M').count()) === 1
    );
    await addToBag(page).click();
    expect(
      'and then it adds',
      (await page.getByRole('status').textContent()) === 'Added: Kelp, M',
      await page.getByRole('status').textContent()
    );
    await page.context().close();
  },

  async 'a-sold-out-size-cannot-be-picked'({ browser, url, expect }) {
    const page = await open(browser, url);
    const gone = sizes(page).getByRole('radio', { name: 'XXL (sold out)' });
    expect('it is disabled, and named as sold out', await gone.isDisabled());
    await sizes(page).getByText('XXL').click({ force: true });
    expect('a click picks nothing', !(await gone.isChecked()));
    const struck = await sizes(page)
      .getByText('XXL')
      .evaluate(label => getComputedStyle(label).textDecorationLine);
    expect('it is struck through', struck === 'line-through', struck);
    expect(
      'the line under the sizes says what is low and what is gone',
      (await page.getByText('XS: 2 left').count()) === 1 &&
        (await page.getByText(/XXL sold out/).count()) === 1
    );
    await page.context().close();
  },

  async 'the-arrow-keys-move-through-the-sizes'({ browser, url, expect }) {
    const page = await open(browser, url);
    await sizes(page).getByText('L', { exact: true }).click();
    await page.keyboard.press('ArrowRight');
    expect(
      'right goes to the next size',
      await sizes(page)
        .getByRole('radio', { name: 'XL', exact: true })
        .isChecked()
    );
    await page.keyboard.press('ArrowRight');
    expect(
      'and past the sold-out one, round to the first',
      await sizes(page).getByRole('radio', { name: 'XS' }).isChecked()
    );
    await page.context().close();
  },

  async 'an-option-card-changes-the-price'({ browser, url, expect }) {
    const page = await open(browser, url);
    const lining = page.getByRole('radiogroup', { name: 'Lining' });
    await lining.getByText('Fleece lined').click();
    expect(
      'the card is picked',
      await lining.getByRole('radio', { name: /Fleece lined/ }).isChecked()
    );
    await page
      .getByRole('radiogroup', { name: /^Cuff snaps/ })
      .getByText('Brass', { exact: true })
      .click();
    expect(
      'the price is the lining and what the snaps add',
      (await page.getByText('$186', { exact: true }).count()) === 1 &&
        (await page.getByText('Cuff snaps: Brass').count()) === 1
    );
    expect(
      'a card that is sold out is disabled',
      await lining.getByRole('radio', { name: /Wool lined/ }).isDisabled()
    );
    await page.context().close();
  },

  async 'the-size-guide-opens'({ browser, url, expect }) {
    const page = await open(browser, url);
    await page.getByRole('button', { name: 'Size guide' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    expect(
      'the page shows its guide',
      (await dialog
        .getByRole('columnheader', { name: 'Chest, cm' })
        .count()) === 1
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`variant-picker: ${name}`);
      const expect = (step, ok, detail) => {
        if (!ok)
          log?.(
            `  failed: ${step}${detail ? ` (${JSON.stringify(detail)})` : ''}`
          );
        results.push({
          scenario: name,
          step,
          ok: Boolean(ok),
          detail: ok ? undefined : JSON.stringify(detail),
        });
      };
      try {
        await SCENARIOS[name]({ browser, url, expect });
      } catch (error) {
        log?.(`  failed: runs (${String(error).split('\n')[0]})`);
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
