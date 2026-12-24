/**
 * The SaaS launch at a phone's width, in a real browser, against a build of
 * the project a visitor gets, by docs/scripts/part-browser-test.mjs
 * (`browser-test saas-launch`). Each scenario is one of #2832's items,
 * measured from the page:
 *
 * - The hero's announcement keeps its arrow beside its last word.
 * - The dashboard preview's three periods share a row, inside the card.
 * - The closing email field shows a whole address, on every page that
 *   closes with it, and keeps its button beside it on a wide screen.
 * - The live list keeps each path on a line, and its source tags start in
 *   one place.
 * - Each step of the trial funnel fits its label, count and share with a
 *   gap between them, and the counts line up.
 *
 * One more checks the trial's form: it takes an email with one @ only.
 *
 * Each check asserts what it measures is on the page, so none passes with
 * nothing to compare. The faq block's box still widens the home and pricing
 * pages on a small phone (#2822), so no check here reads the page's width.
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle, Node, NodeFilter, window */

const PHONES = [320, 360, 375, 390, 768];

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/** The least room between two pieces of a row. */
const GAP = 8;

/** A page at `width`, laid out, with the page viewer kept out of the way. */
async function open(browser, url, path, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem('bestax-page-viewer', 'hidden');
    } catch {
      // A page that can't store it still shows.
    }
  });
  const page = await context.newPage();
  await page.goto(new URL(path, url).href);
  await page.locator('h1').first().waitFor();
  return { page, close: () => context.close() };
}

const SCENARIOS = {
  // The arrow after "Funnels and goals are here" sits on the line its last
  // word does, right after it.
  async 'arrow-stays-with-last-word'({ browser, url, expect }) {
    for (const width of [...PHONES, 1280]) {
      const { page, close } = await open(browser, url, '/', width);
      const found = await page.evaluate(() => {
        const link = [...document.querySelectorAll('a')].find(a =>
          /Funnels and goals are/.test(a.textContent)
        );
        const glyph = link?.querySelector('[class*="arrow-right"]');
        if (!glyph) return null;
        const walk = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
        let node = walk.nextNode();
        while (node && !node.data.includes('here')) node = walk.nextNode();
        if (!node) return null;
        const range = document.createRange();
        const at = node.data.lastIndexOf('here');
        range.setStart(node, at);
        range.setEnd(node, at + 4);
        const word = range.getBoundingClientRect();
        const arrow = glyph.closest('.icon').getBoundingClientRect();
        return {
          word: { right: word.right, middle: (word.top + word.bottom) / 2 },
          arrow: {
            left: arrow.left,
            top: arrow.top,
            bottom: arrow.bottom,
          },
        };
      });
      expect(`the announcement has its arrow, ${width}`, found, found);
      if (found)
        expect(
          `the arrow sits right after "here", ${width}`,
          found.arrow.top < found.word.middle &&
            found.arrow.bottom > found.word.middle &&
            found.arrow.left >= found.word.right - 1 &&
            found.arrow.left - found.word.right < 12,
          found
        );
      await close();
    }
  },

  // Today, 7 days and 30 days on one row, inside the card with the export
  // button.
  async 'periods-share-a-row'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(browser, url, '/', width);
      const row = await page.evaluate(() => {
        const group = document.querySelector('[aria-label="Period"]');
        if (!group) return null;
        // Those drawn, so a hidden control doesn't measure as lined up.
        const buttons = [...group.querySelectorAll('button')].filter(
          button => button.getClientRects().length
        );
        const content = group.closest('.box, .card-content, .card');
        const inner =
          content.getBoundingClientRect().right -
          parseFloat(getComputedStyle(content).paddingRight);
        return {
          tops: buttons.map(button =>
            Math.round(button.getBoundingClientRect().top)
          ),
          inner,
          periods: Math.max(
            ...buttons.map(button => button.getBoundingClientRect().right)
          ),
          export: document
            .querySelector('button[aria-label="Export as CSV"]')
            ?.getBoundingClientRect().right,
        };
      });
      expect(
        `the three periods share a row, ${width}`,
        row?.tops.length === 3 && row.tops.every(top => top === row.tops[0]),
        row
      );
      expect(
        `the three periods stay inside the preview, ${width}`,
        row !== null && row.periods <= row.inner + 1,
        row
      );
      expect(
        `the export button stays inside the preview, ${width}`,
        row?.export !== undefined && row.export <= row.inner + 1,
        row
      );
      await close();
    }
  },

  // The field shows its whole example address, on each page that closes
  // with it, and its button sits under it on a phone and beside it on a
  // wide screen.
  async 'email-shows-an-address'({ browser, url, expect }) {
    for (const path of ['/', '/features', '/pricing'])
      for (const width of [...PHONES, 1280]) {
        const { page, close } = await open(browser, url, path, width);
        const form = await page.evaluate(() => {
          const shown = el => el.getClientRects().length > 0;
          const inputs = [
            ...document.querySelectorAll('input[aria-label="Work email"]'),
          ].filter(shown);
          if (inputs.length !== 1) return { inputs: inputs.length };
          const [input] = inputs;
          const style = getComputedStyle(input);
          const pen = document.createElement('canvas').getContext('2d');
          pen.font = style.font;
          const box = input.getBoundingClientRect();
          const buttons = [
            ...input.closest('form').querySelectorAll('button[type="submit"]'),
          ].filter(shown);
          const button = buttons[0]?.getBoundingClientRect();
          return {
            inputs: 1,
            buttons: buttons.length,
            room:
              box.width -
              parseFloat(style.borderLeftWidth) -
              parseFloat(style.borderRightWidth) -
              parseFloat(style.paddingLeft) -
              parseFloat(style.paddingRight),
            needs: pen.measureText(input.placeholder).width,
            field: {
              top: box.top,
              left: box.left,
              right: box.right,
              bottom: box.bottom,
            },
            button: button && {
              top: button.top,
              left: button.left,
              right: button.right,
            },
          };
        });
        expect(
          `one email field and one button show, ${path} ${width}`,
          form.inputs === 1 && form.buttons === 1,
          form
        );
        if (form.inputs !== 1 || form.buttons !== 1) {
          await close();
          continue;
        }
        expect(
          `the field shows a whole address, ${path} ${width}`,
          form.needs <= form.room,
          form
        );
        if (width >= 769)
          expect(
            `the button sits beside the field, ${path} ${width}`,
            level(form.button.top, form.field.top) &&
              form.button.left >= form.field.right - 1,
            form
          );
        else
          expect(
            `the button sits under the field, as wide, ${path} ${width}`,
            form.button.top >= form.field.bottom - 1 &&
              level(form.button.left, form.field.left) &&
              level(form.button.right, form.field.right),
            form
          );
        await close();
      }
  },

  // Each page's path on a line of its own, and one source tag to a row, all
  // starting in one place.
  async 'live-list-lines-up'({ browser, url, expect }) {
    for (const width of [...PHONES, 1280]) {
      const { page, close } = await open(browser, url, '/features', width);
      const list = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.card')].find(c =>
          /On the site now/.test(c.textContent)
        );
        if (!card) return null;
        return [...card.querySelectorAll('tr')].map(tr => {
          const walk = document.createTreeWalker(tr, NodeFilter.SHOW_TEXT);
          let node = walk.nextNode();
          while (node && !node.data.startsWith('/')) node = walk.nextNode();
          const range = document.createRange();
          range.selectNodeContents(node);
          const tags = [...tr.querySelectorAll('.tag')].filter(
            t => t.getClientRects().length
          );
          return {
            path: node.data,
            lines: new Set(
              [...range.getClientRects()]
                .filter(rect => rect.width > 0)
                .map(rect => Math.round(rect.top))
            ).size,
            tags: tags.length,
            tag: tags[0]?.getBoundingClientRect().left,
          };
        });
      });
      expect(`the live list has rows, ${width}`, list?.length >= 2, list);
      for (const row of list ?? []) {
        expect(`${row.path} takes one line, ${width}`, row.lines === 1, row);
        expect(`${row.path} shows one source, ${width}`, row.tags === 1, row);
      }
      const lefts = (list ?? []).map(row => row.tag);
      expect(
        `the source tags start in one place, ${width}`,
        lefts.length >= 2 &&
          lefts.every(left => left !== undefined && level(left, lefts[0])),
        lefts
      );
      await close();
    }
  },

  // An address with two @ signs is named as the problem, and one that reads
  // as an address goes through.
  async 'a-trial-needs-one-at'({ browser, url, expect }) {
    const { page, close } = await open(browser, url, '/', 1280);
    await page
      .locator('main')
      .getByRole('button', { name: /trial/i })
      .first()
      .click();
    const trial = page.getByRole('dialog');
    const email = trial.getByLabel('Work email');
    await email.fill('ana@reyes@company.example');
    await trial.getByRole('button', { name: 'Send my link' }).click();
    expect(
      'an email with two @ signs is refused',
      (await email.count()) === 1 &&
        (await email.getAttribute('aria-invalid')) === 'true'
    );
    if (await email.count()) {
      await email.fill('ana.reyes+trial@mail.company.example');
      await trial.getByRole('button', { name: 'Send my link' }).click();
      expect(
        'an address goes through',
        (await page.getByText('Your link is on its way').count()) === 1
      );
    }
    await close();
  },

  // Each step's label, count and share apart, on the card, the counts and
  // shares each lined up on their right edge.
  async 'funnel-rows-fit'({ browser, url, expect }) {
    for (const width of [...PHONES, 1280]) {
      const { page, close } = await open(browser, url, '/features', width);
      const funnel = await page.evaluate(() => {
        const card = [...document.querySelectorAll('.card')].find(c =>
          /Trial funnel/.test(c.textContent)
        );
        if (!card) return null;
        const content = card.querySelector('.card-content');
        const inner =
          content.getBoundingClientRect().right -
          parseFloat(getComputedStyle(content).paddingRight);
        const texts = [];
        const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
        for (let node = walk.nextNode(); node; node = walk.nextNode())
          texts.push(node);
        const span = (node, start = 0, end = node.data.length) => {
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, end);
          const rects = [...range.getClientRects()].filter(r => r.width > 0);
          return {
            left: Math.min(...rects.map(r => r.left)),
            right: Math.max(...rects.map(r => r.right)),
            lines: new Set(rects.map(r => Math.round(r.top))).size,
          };
        };
        return {
          inner,
          steps: [
            'Visited pricing',
            'Started a trial',
            'Added the script',
            'Became a customer',
          ].map(label => {
            const node = texts.find(n => n.data === label);
            if (!node) return { label };
            // The row: the nearest box around the label that holds a count.
            let row = node.parentElement;
            while (row && !row.querySelector('strong')) row = row.parentElement;
            const count = row.querySelector('strong');
            // The share, such as "38%", which markup may split across
            // text nodes ("38" and "%"): found in the row's text after the
            // count, and measured over the nodes it spans.
            const nodes = texts.filter(
              n =>
                row.contains(n) &&
                !count.contains(n) &&
                count.compareDocumentPosition(n) &
                  Node.DOCUMENT_POSITION_FOLLOWING
            );
            const whole = nodes.map(n => n.data).join('');
            const match = /\d+%/.exec(whole);
            let share;
            if (match) {
              const at = (offset, end) => {
                let left = offset;
                for (const n of nodes) {
                  if (left < n.data.length || (end && left === n.data.length))
                    return [n, left];
                  left -= n.data.length;
                }
                return null;
              };
              const [startNode, start] = at(match.index);
              const [endNode, end] = at(match.index + match[0].length, true);
              const range = document.createRange();
              range.setStart(startNode, start);
              range.setEnd(endNode, end);
              const rects = [...range.getClientRects()].filter(
                r => r.width > 0
              );
              share = {
                left: Math.min(...rects.map(r => r.left)),
                right: Math.max(...rects.map(r => r.right)),
                lines: new Set(rects.map(r => Math.round(r.top))).size,
              };
            }
            return {
              label,
              text: span(node),
              count: span(count.firstChild),
              share,
            };
          }),
        };
      });
      expect(
        `the funnel has its steps, ${width}`,
        funnel?.steps.every(step => step.text?.lines && step.share),
        funnel
      );
      if (!funnel?.steps.every(step => step.text?.lines && step.share)) {
        await close();
        continue;
      }
      for (const { label, text, count, share } of funnel.steps) {
        expect(
          `${label}'s count and share each take one line, ${width}`,
          count.lines === 1 && share.lines === 1,
          { count, share }
        );
        expect(
          `${label}, its count and its share sit apart, ${width}`,
          count.left - text.right >= GAP && share.left - count.right >= GAP,
          { text, count, share }
        );
        expect(
          `${label}'s share stays on the card, ${width}`,
          share.right <= funnel.inner + 1,
          { share, inner: funnel.inner }
        );
      }
      for (const column of ['count', 'share']) {
        const rights = funnel.steps.map(step => step[column].right);
        expect(
          `the ${column === 'count' ? 'counts' : 'shares'} line up, ${width}`,
          rights.every(right => level(right, rights[0])),
          rights
        );
      }
      await close();
    }
  },

  // Each browser restores a page's place in its own way, so each is tried.
  async 'back-to-a-section'({ playwright, url, expect }) {
    for (const type of ['chromium', 'firefox', 'webkit']) {
      const browser = await playwright[type].launch();
      try {
        const page = await browser.newPage({
          viewport: { width: 1000, height: 400 },
          reducedMotion: 'reduce',
        });
        /** Checks the window comes to `y` and is still there a moment later. */
        const isAt = async (step, y) => {
          const at = () => page.evaluate(() => window.scrollY);
          const near = async () => Math.abs((await at()) - y) <= 2;
          for (let i = 0; i < 100 && !(await near()); i++)
            await page.waitForTimeout(50);
          await page.waitForTimeout(300);
          expect(`${step} in ${type}`, await near(), { at: await at(), y });
        };
        const leaveAt = async (step, y) => {
          await page.evaluate(top => window.scrollTo(0, top), y);
          await isAt(step, y);
        };
        // Pressed where it is, since a mouse would scroll to it first.
        const press = async (selector, address) => {
          const found = page.locator(selector).first();
          await found.waitFor({ state: 'attached' });
          await found.evaluate(node => node.click());
          await page.waitForURL(url => url.href.endsWith(address));
          // Some browsers go to the section a moment after the address changes.
          await page.waitForTimeout(300);
        };
        await page.goto(new URL('/', url).href);
        await press('a[href$="/#faq"]', '/#faq');
        await page.waitForFunction(() => window.scrollY > 0);
        await page.waitForTimeout(300);
        const section = await page.evaluate(() => window.scrollY);
        expect(`the link goes to its section in ${type}`, section > 0, section);
        await leaveAt('the page is read on from there', section + 120);
        await press('a[href$="/pricing"]', '/pricing');
        await isAt('another page opens at its top', 0);
        await page.goBack();
        await isAt('Back returns to where the page was left', section + 120);
        await page.close();
      } finally {
        await browser.close();
      }
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`saas-launch: ${name}`);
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
