/**
 * The AI assistant at a phone's width, in a real browser, against a build of
 * the project a visitor gets, by docs/scripts/part-browser-test.mjs
 * (`browser-test ai-assistant`). Its scenario is #2833's item in the
 * template's own code, measured from the page:
 *
 * - The hero's stack of reviewers keeps each one's initials at least
 *   CLEAR pixels from the next face, ring included, so a wider system font
 *   than the test's still leaves them clear.
 *
 * The check asserts the stack is on the page, so it never passes with
 * nothing to compare. The runner hands in Playwright and the build, so this
 * file imports nothing.
 */
/* global document, getComputedStyle, window */

const WIDTHS = [320, 360, 375, 390, 768, 1280];

/** The room each face's initials keep before the next face's ring. */
const CLEAR = 2;

/** A page at `width`, laid out, with the page viewer kept out of the way. */
async function open(browser, url, width, scheme) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: scheme,
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem('bestax-page-viewer', 'hidden');
    } catch {
      // A page that can't store it still shows.
    }
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.locator('h1').first().waitFor();
  return { page, close: () => context.close() };
}

const SCENARIOS = {
  // Each face's initials end before the next face's ring begins, the next
  // face being drawn over it.
  async 'avatar-initials-clear'({ browser, url, expect }) {
    for (const scheme of ['light', 'dark'])
      for (const width of WIDTHS) {
        const { page, close } = await open(browser, url, width, scheme);
        const faces = await page.evaluate(() => {
          const stack = document.querySelector('.avatars');
          if (!stack) return null;
          return [...stack.children].map(face => {
            const range = document.createRange();
            range.selectNodeContents(face);
            // The ring is a box-shadow's spread, its fourth length, drawn
            // outside the face; one that can't be read fails the check.
            const lengths =
              getComputedStyle(face).boxShadow.match(/-?\d+(?:\.\d+)?px/g);
            const ring = lengths?.length >= 4 ? parseFloat(lengths[3]) : NaN;
            return {
              initials: face.textContent.trim(),
              textRight: range.getBoundingClientRect().right,
              ringLeft: face.getBoundingClientRect().left - ring,
            };
          });
        });
        expect(
          `the hero has its stack of faces, ${scheme} ${width}`,
          faces?.length > 1,
          faces
        );
        for (const [i, face] of (faces ?? []).slice(0, -1).entries())
          expect(
            `${face.initials} stays clear of the next face, ${scheme} ${width}`,
            face.textRight + CLEAR <= faces[i + 1].ringLeft,
            { face, next: faces[i + 1] }
          );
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
      log?.(`ai-assistant: ${name}`);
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
