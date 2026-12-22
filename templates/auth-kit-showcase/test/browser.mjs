/**
 * The auth kit showcase at a phone's width, in a real browser, against a
 * build of the project a visitor gets, by docs/scripts/part-browser-test.mjs
 * (`browser-test auth-kit-showcase`). Each scenario is one of #2836's items,
 * measured from the page:
 *
 * - The demo account cards fit the screen, their buttons inside them.
 * - Both of the code panel's tabs show, with no strip to scroll.
 * - The team table fits its card, each address whole and each role shown.
 * - The authenticator button and its label fit its card.
 * - A card's action on the Security page, "Add a passkey" or "Sign out
 *   everywhere else", sits beside its title or under it, lined up with it,
 *   inside the card, and the card's icon stays beside the title.
 *
 * Neither the home page nor the Team page scrolls sideways.
 *
 * The account pages are signed in as the kit's first demo account, through
 * the endpoints its mock API serves for the demo, as the gallery's captures
 * are. Each check asserts what it measures is on the page, so none passes
 * with nothing to compare. The runner hands in Playwright and the build, so
 * this file imports nothing.
 */
/* global document, getComputedStyle, window */

const PHONES = [320, 360, 375, 390, 768];

/** Whether the page scrolls sideways, as a phone pans it. */
const pans = page =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );

/** Within a pixel, for edges that sub-pixel layout can round apart. */
const level = (a, b) => Math.abs(a - b) <= 1;

/**
 * A page at `width`, laid out, with the page viewer kept out of the way,
 * signed in first when `signedIn`, that many times when it is a number, so
 * the account has a session in each.
 */
async function open(browser, url, path, width, { signedIn } = {}) {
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
  if (signedIn) {
    // The mock API answers once the app has started, which starts it.
    await page.goto(url);
    await page.locator('h1').first().waitFor();
    for (let i = 0; i < Number(signedIn); i++) {
      const problem = await page.evaluate(async () => {
        const listed = await fetch('/api/demo/accounts');
        const [first] = listed.ok ? ((await listed.json()).accounts ?? []) : [];
        if (!first) return 'the demo lists no account';
        const signed = await fetch('/api/demo/sign-in-as', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: first.email }),
        });
        return signed.ok ? null : `signing in answered ${signed.status}`;
      });
      if (problem) throw new Error(problem);
    }
  }
  await page.goto(new URL(path, url).href);
  await page.locator('h1').first().waitFor();
  return { page, close: () => context.close() };
}

const SCENARIOS = {
  // Each demo account card inside the screen, and its buttons inside it.
  async 'account-cards-fit'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(browser, url, '/', width);
      await page.locator('[data-testid="account"]').first().waitFor();
      const cards = await page.evaluate(() => {
        const box = el => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right };
        };
        return [...document.querySelectorAll('[data-testid="account"]')].map(
          card => ({
            card: box(card),
            buttons: [...card.querySelectorAll('button')].map(box),
            screen: window.innerWidth,
          })
        );
      });
      expect(`the home page has its accounts, ${width}`, cards.length, cards);
      expect(`the home page doesn't pan, ${width}`, !(await pans(page)));
      for (const [i, each] of cards.entries()) {
        expect(
          `account ${i + 1} fits the screen, ${width}`,
          each.card.right <= each.screen,
          each
        );
        expect(
          `its buttons sit inside it, ${width}`,
          each.buttons.length > 0 &&
            each.buttons.every(
              b => b.left >= each.card.left && b.right <= each.card.right
            ),
          each
        );
      }
      await close();
    }
  },

  // Both files' tabs inside the panel, so neither is cut or scrolled away.
  async 'code-tabs-show'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(browser, url, '/', width);
      const strip = await page.evaluate(() => {
        const tabs = [...document.querySelectorAll('.tabs')].find(t =>
          /App\.tsx/.test(t.textContent)
        );
        if (!tabs) return null;
        const r = tabs.getBoundingClientRect();
        return {
          right: r.right,
          scrolls: tabs.scrollWidth > tabs.clientWidth,
          tabs: [...tabs.querySelectorAll('li')].map(
            li => li.getBoundingClientRect().right
          ),
        };
      });
      expect(
        `the code panel has two tabs, ${width}`,
        strip?.tabs.length === 2,
        strip
      );
      expect(
        `both show, with no strip to scroll, ${width}`,
        strip &&
          !strip.scrolls &&
          strip.tabs.every(right => right <= strip.right + 1),
        strip
      );
      await close();
    }
  },

  // The table fits its card: no sideways scroll, each address whole, and
  // each person's role shown.
  async 'team-addresses-and-roles'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(browser, url, '/app/team', width, {
        signedIn: true,
      });
      await page.locator('table tbody tr').first().waitFor();
      const table = await page.evaluate(() => {
        const t = document.querySelector('table');
        const wrap = t.parentElement;
        const right = wrap.getBoundingClientRect().right;
        return {
          scrolls: wrap.scrollWidth > wrap.clientWidth,
          rows: [...t.querySelectorAll('tbody tr')].map(tr => {
            const text = tr.querySelector('.media-content');
            const tag = [...tr.querySelectorAll('.tag')].find(
              each => each.getClientRects().length
            );
            return {
              address: text.scrollWidth <= text.clientWidth,
              role: tag
                ? tag.getBoundingClientRect().right <= right &&
                  tag.getBoundingClientRect().width > 0
                : false,
            };
          }),
        };
      });
      expect(`the team table has people, ${width}`, table.rows.length, table);
      expect(`it doesn't scroll sideways, ${width}`, !table.scrolls, table);
      expect(`the Team page doesn't pan, ${width}`, !(await pans(page)));
      for (const [i, row] of table.rows.entries())
        expect(
          `row ${i + 1} shows its whole address and its role, ${width}`,
          row.address && row.role,
          row
        );
      await close();
    }
  },

  // The authenticator button inside its card's padding, and its label
  // inside the button.
  async 'authenticator-button-fits'({ browser, url, expect }) {
    for (const width of PHONES) {
      const { page, close } = await open(
        browser,
        url,
        '/app/account/two-factor',
        width,
        { signedIn: true }
      );
      const fit = await page.evaluate(() => {
        const button = [...document.querySelectorAll('button')].find(b =>
          /Add an authenticator/.test(b.textContent)
        );
        if (!button) return null;
        // The card's content, inside its padding.
        const content = button.closest('.card').querySelector('.card-content');
        const box = content.getBoundingClientRect();
        const style = getComputedStyle(content);
        const r = button.getBoundingClientRect();
        return {
          inner: {
            left: box.left + parseFloat(style.paddingLeft),
            right: box.right - parseFloat(style.paddingRight),
          },
          left: r.left,
          right: r.right,
          spills: button.scrollWidth > button.clientWidth,
        };
      });
      expect(`the page has the button, ${width}`, fit, fit);
      expect(`its label fits inside it, ${width}`, fit && !fit.spills, fit);
      expect(
        `it fits its card, ${width}`,
        fit &&
          fit.left >= fit.inner.left - 1 &&
          fit.right <= fit.inner.right + 1,
        fit
      );
      await close();
    }
  },

  // A card's action beside its title or under it, lined up with it, inside
  // the card, and the icon on the title's line: "Add a passkey", and "Sign
  // out everywhere else", which shows with a second session.
  async 'card-actions-line-up'({ browser, url, expect }) {
    for (const width of [...PHONES, 1280]) {
      const { page, close } = await open(
        browser,
        url,
        '/app/account/security',
        width,
        { signedIn: 2 }
      );
      const heads = await page.evaluate(() => {
        const box = el => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        };
        return [...document.querySelectorAll('button')]
          .filter(b =>
            /^(Add a passkey|Sign out everywhere else)$/.test(
              b.textContent.trim()
            )
          )
          .map(button => {
            const header = button.closest('.card-header');
            const style = getComputedStyle(header.firstElementChild);
            return {
              action: button.textContent.trim(),
              button: box(button),
              title: box(header.querySelector('h2')),
              icon: box(header.querySelector('.icon')),
              inner:
                header.getBoundingClientRect().right -
                parseFloat(style.paddingRight),
            };
          });
      });
      expect(
        `the Passkeys and sessions cards have their actions, ${width}`,
        heads.length === 2,
        heads.map(head => head.action)
      );
      const middle = b => (b.top + b.bottom) / 2;
      for (const head of heads) {
        expect(
          `${head.action}: the icon sits beside the title, ${width}`,
          head.icon.right < head.title.left &&
            Math.abs(middle(head.icon) - middle(head.title)) <= 2,
          head
        );
        const beside = head.button.top < head.title.bottom;
        expect(
          `${head.action}: beside the title, or under it lined up, ${width}`,
          beside
            ? head.button.left > head.title.right
            : head.button.top >= head.title.bottom &&
                level(head.button.left, head.title.left),
          head
        );
        expect(
          `${head.action}: inside the card, ${width}`,
          head.button.right <= head.inner + 1,
          head
        );
      }
      await close();
    }
  },
};

export async function run({ playwright, url, scenarios = [], log }) {
  const results = [];
  const browser = await playwright.chromium.launch();
  try {
    for (const name of Object.keys(SCENARIOS)) {
      if (scenarios.length && !scenarios.includes(name)) continue;
      log?.(`auth-kit-showcase: ${name}`);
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
