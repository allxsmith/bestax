/**
 * The media gallery in a real browser, against a build of its preview (an
 * invented potter's jug), by docs/scripts/part-browser-test.mjs
 * (`browser-test block:media-gallery`): a thumbnail turns the Carousel to its
 * picture, the viewer opens on the picture on show and draws a picture with
 * no address as a file that loads, in the color picked, a phone trades the
 * side column for the Carousel's dots, one picture has the whole width, the
 * viewer gives the focus back, no button submits a form, and the page never scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, getComputedStyle */

const WIDTHS = [320, 390, 768, 1280];

/** The preview at this width, laid out. */
async function open(browser, url, width, query = '') {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(new URL(query, url).href);
  await page.getByRole('heading', { name: 'The Harrow jug' }).waitFor();
  return page;
}

/** The first gallery: its thumbnails under the picture. */
const below = page => page.locator('.media-gallery.is-below');

/** The label of the slide a gallery's Carousel shows. */
const shown = gallery =>
  gallery
    .locator('.carousel-item:not([aria-hidden="true"]) svg')
    .getAttribute('aria-label');

/** The label of the slide shown, once it's `wanted` or two seconds have gone: the count changes a moment before the slide. */
async function comesTo(gallery, wanted) {
  for (let i = 0; i < 40 && (await shown(gallery)) !== wanted; i++)
    await gallery.page().waitForTimeout(50);
  return shown(gallery);
}

/** The viewer's image once it has loaded: where it's from and its width. */
async function viewerImage(page) {
  const image = page.getByRole('dialog').locator('img').first();
  await image.waitFor();
  await page.waitForFunction(() => {
    const img = document.querySelector('[role="dialog"] img');
    return img && img.complete && img.naturalWidth > 0;
  });
  return image.evaluate(async img => ({
    scheme: img.src.split(':')[0],
    width: img.naturalWidth,
    file: await (await fetch(img.src)).text(),
    alt: img.alt,
  }));
}

const SCENARIOS = {
  async 'the-page-keeps-its-width'({ browser, url, expect }) {
    for (const width of WIDTHS) {
      const page = await open(browser, url, width);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        `the page is no wider than the window at ${width}`,
        scrollWidth <= clientWidth,
        { scrollWidth, clientWidth }
      );
      await page.close();
    }
  },

  // A thumbnail is a button named for its picture; pressing it shows that
  // picture, marks the thumbnail as the one on show, and moves the count.
  async 'a-thumbnail-picks-its-picture'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const gallery = below(page);
    const thumb = gallery.getByRole('button', {
      name: 'The two cups beside the jug',
    });
    expect(
      "the glazes' buttons are a group with a name",
      (await page.getByRole('group', { name: 'Glaze' }).count()) === 1
    );
    expect(
      'the gallery opens on its first picture',
      (await shown(gallery)) === 'A glazed jug on a shelf, with two cups',
      await shown(gallery)
    );
    await thumb.click();
    await page.waitForFunction(
      () =>
        document
          .querySelector('.media-gallery.is-below .media-gallery-count')
          ?.textContent.trim() === '3 / 4'
    );
    const now = await comesTo(gallery, 'The two cups beside the jug');
    expect(
      'the Carousel shows the picture the thumbnail names',
      now === 'The two cups beside the jug',
      now
    );
    expect(
      'that thumbnail is the current one, and the only one',
      (await thumb.getAttribute('aria-current')) === 'true' &&
        (await gallery.locator('[aria-current="true"]').count()) === 1
    );
    await page.close();
  },

  // The viewer opens on the picture on show. The preview's pictures have no
  // address, so each is drawn to a file in memory, which has to load as an
  // image and hold the glaze picked on the page.
  async 'the-viewer-shows-a-drawn-picture'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const gallery = below(page);
    await page.getByRole('button', { name: 'Clay' }).click();
    await gallery
      .getByRole('button', { name: "The jug's handle, close up" })
      .click();
    await gallery.getByRole('button', { name: 'Open full screen' }).click();
    const image = await viewerImage(page);
    expect(
      'the viewer shows a file kept in memory',
      image.scheme === 'blob',
      image.scheme
    );
    expect(
      'the file loads as an image with pixels to zoom into',
      image.width >= 1600,
      image.width
    );
    expect(
      'the viewer opens on the picture on show',
      image.alt === "The jug's handle, close up",
      image.alt
    );
    expect(
      'the file is drawn in the glaze picked',
      image.file.includes('#b8623f') && !image.file.includes('#5f7a52')
    );
    expect(
      'the file stands alone as an SVG',
      image.file.startsWith('<svg') &&
        image.file.includes('xmlns="http://www.w3.org/2000/svg"')
    );
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    expect(
      'the gallery stays on the picture the viewer moved to',
      (await shown(gallery)) === 'The two cups beside the jug',
      await shown(gallery)
    );
    await page.close();
  },

  // Beside the picture from a tablet up, the thumbnails are a column and
  // the Carousel draws no dots; on a phone the column goes and the dots
  // show.
  async 'a-phone-trades-the-column-for-dots'({ browser, url, expect }) {
    for (const width of [390, 1280]) {
      const page = await open(browser, url, width);
      const seen = await page.evaluate(() => {
        const side = document.querySelector('.media-gallery.is-side');
        const visible = el =>
          Boolean(el) && getComputedStyle(el).display !== 'none';
        const thumbs = side.querySelector('.media-gallery-thumbs');
        const stage = side.querySelector('.media-gallery-stage');
        return {
          thumbs: visible(thumbs),
          dots: visible(side.querySelector('.carousel-indicator')),
          beside:
            thumbs.getBoundingClientRect().right <=
            stage.getBoundingClientRect().left,
        };
      });
      expect(
        width < 769
          ? 'a phone shows the dots and no column'
          : 'a desktop shows the column, beside the picture, and no dots',
        width < 769
          ? seen.dots && !seen.thumbs
          : seen.thumbs && seen.beside && !seen.dots,
        seen
      );
      await page.close();
    }
  },

  // `useDrawnViewer` with buttons of the page's own.
  async 'a-wall-opens-the-picture-pressed'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const wall = name => page.getByRole('button', { name }).last();
    const names = ["The jug's handle, close up", 'The two cups beside the jug'];
    const files = [];
    for (const name of names) {
      await wall(name).click();
      const image = await viewerImage(page);
      files.push(
        await page
          .getByRole('dialog')
          .locator('img')
          .first()
          .getAttribute('src')
      );
      expect(`it opens on ${name}`, image.alt === name, image.alt);
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'detached' });
    }
    expect(
      'the first opening’s files are let go by the second',
      await page.evaluate(
        file =>
          fetch(file).then(
            () => false,
            () => true
          ),
        files[0]
      )
    );
    await page.close();
  },

  async 'one-picture-has-the-whole-width'({ browser, url, expect }) {
    const page = await open(browser, url, 1280, '?one');
    const seen = await page.evaluate(() => {
      const [, alone] = document.querySelectorAll('.media-gallery');
      return {
        gallery: alone.getBoundingClientRect().width,
        stage: alone
          .querySelector('.media-gallery-stage')
          .getBoundingClientRect().width,
        thumbs: alone.querySelectorAll('.media-gallery-thumb').length,
      };
    });
    expect(
      'a gallery with its thumbnails beside it keeps no column for none',
      seen.stage === seen.gallery && seen.thumbs === 0,
      seen
    );
    await page.close();
  },

  async 'a-thumbnail-submits-no-form'({ browser, url, expect }) {
    const page = await open(browser, url, 1280);
    const types = await page
      .locator('.media-gallery button')
      .evaluateAll(all => all.map(each => each.type));
    expect(
      'every button in a gallery is a plain one',
      types.length > 0 && types.every(type => type === 'button'),
      types
    );
    await page.close();
  },

  // Safari's engine, which gives a clicked button no focus.
  async 'the-viewer-gives-the-focus-back'({ playwright, url, expect }) {
    const webkit = await playwright.webkit.launch();
    try {
      const page = await open(webkit, url, 1280);
      const zoom = below(page).getByRole('button', {
        name: 'Open full screen',
      });
      await zoom.click();
      await viewerImage(page);
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      expect(
        'the button that opened it has the focus',
        await zoom.evaluate(node => node === document.activeElement)
      );
    } finally {
      await webkit.close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`media-gallery: ${name}`);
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
        await SCENARIOS[name]({ playwright, browser, url, expect });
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
