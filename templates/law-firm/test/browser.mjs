/**
 * The law firm template in a real browser, against a build of its project,
 * by docs/scripts/part-browser-test.mjs (`browser-test law-firm`): no page
 * pans sideways at a phone's width, in either scheme; the attorneys narrow
 * by name, area and office and say when none match; an attorney's contact
 * card saves as a vCard; the insights keep their area in the address; and
 * the consultation request checks each step, keeps a half-filled one, and
 * hands a good one to the page after it.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const PHONE = 390;
const DESKTOP = 1280;

const PAGES = [
  '/',
  '/practice-areas',
  '/practice-areas/estate-planning',
  '/practice-areas/business',
  '/attorneys',
  '/attorneys/daniel-whitcombe',
  '/attorneys/rosa-delgado-hart',
  '/insights',
  '/insights/before-you-meet-about-a-will',
  '/contact',
  '/contact/received',
  '/nowhere',
];

/** A page of the site at this width, laid out. */
async function open(browser, url, path, width, colorScheme = 'light') {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    colorScheme,
  });
  await page.goto(new URL(path, url).href);
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** Waits until this many of something are on the page, and says whether they were. */
const shows = (page, selector, count) =>
  page
    .waitForFunction(
      ([find, want]) => document.querySelectorAll(find).length === want,
      [selector, count],
      { timeout: 5000 }
    )
    .then(
      () => true,
      () => false
    );

const PEOPLE = 'main a[href^="/attorneys/"]';
const ARTICLES = 'main a[href^="/insights/"]';

const SCENARIOS = {
  async 'no-page-pans-on-a-phone'({ browser, url, expect }) {
    for (const scheme of ['light', 'dark']) {
      for (const path of PAGES) {
        const page = await open(browser, url, path, PHONE, scheme);
        const widths = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect(
          `${path} doesn't pan, ${scheme}`,
          widths.scroll <= widths.client,
          widths
        );
        await page.close();
      }
    }
  },

  async 'the-attorneys-narrow'({ browser, url, expect }) {
    const page = await open(browser, url, '/attorneys', DESKTOP);
    expect('everyone shows first', await shows(page, PEOPLE, 12));
    const search = page.getByRole('searchbox', {
      name: 'Search attorneys by name',
    });
    await search.fill('whit');
    expect('a name leaves one', await shows(page, PEOPLE, 1));
    await search.fill('whitley');
    await page.getByRole('heading', { name: 'No attorneys match' }).waitFor();
    expect('and a wrong one none', await shows(page, PEOPLE, 0));
    await page.getByRole('button', { name: 'Clear filters' }).click();
    expect('clearing brings them back', await shows(page, PEOPLE, 12));
    expect(
      'and puts focus in the search box',
      await search.evaluate(node => node === document.activeElement)
    );
    await page.close();
  },

  async 'an-attorney-has-a-contact-card'({ browser, url, expect }) {
    const page = await open(browser, url, '/attorneys', DESKTOP);
    await page.getByRole('link', { name: 'Daniel Whitcombe' }).click();
    await page.waitForURL(/\/attorneys\/daniel-whitcombe$/);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save contact card' }).click(),
    ]);
    expect(
      'the card is a vCard named for them',
      download.suggestedFilename() === 'daniel-whitcombe.vcf',
      download.suggestedFilename()
    );
    const chunks = [];
    for await (const chunk of await download.createReadStream())
      chunks.push(chunk);
    const card = Buffer.concat(chunks).toString('utf8');
    expect(
      'it holds the name, the line and the escaped address',
      card.includes('\r\nFN:Daniel Whitcombe\r\n') &&
        card.includes('(555) 014-7731') &&
        card.includes('200 Harbor Street\\, Suite 900'),
      card
    );
    await page.close();
  },

  async 'the-timing-chart-is-named-for-its-area'({ browser, url, expect }) {
    const page = await open(
      browser,
      url,
      '/practice-areas/estate-planning',
      DESKTOP
    );
    const html = await page.locator('main').innerHTML();
    expect(
      'its label names the area',
      html.includes('each stage of estate planning work')
    );
    expect(
      'its description gives the figures drawn',
      html.includes('First draft: 1 week, Your changes: 2 weeks')
    );
    await page.close();
  },

  async 'the-insights-narrow-by-area'({ browser, url, expect }) {
    const page = await open(browser, url, '/insights', DESKTOP);
    expect('every article shows first', await shows(page, ARTICLES, 7));
    await page.getByRole('radio', { name: /Estate planning/ }).click();
    await page.waitForURL(/area=estate-planning/);
    expect('an area leaves its two', await shows(page, ARTICLES, 2));
    await page.goBack();
    expect('back undoes the pick', await shows(page, ARTICLES, 7));
    await page.close();
  },

  async 'the-request-checks-each-step-and-sends'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact', DESKTOP);
    const next = page.getByRole('button', { name: 'Next: about you' });
    await next.click();
    const alert = page.getByRole('alert');
    await alert.waitFor();
    expect(
      'an empty first step names both problems',
      (await alert.getByRole('link').count()) === 2,
      await alert.innerText()
    );
    await alert.getByRole('link', { name: /Pick what it is about/ }).click();
    expect(
      'the first link sends focus to the cards',
      await page.evaluate(
        () => document.activeElement?.getAttribute('type') === 'radio'
      )
    );
    await page.getByText('Estate planning', { exact: true }).first().click();
    expect(
      'a click on a card picks it',
      await page.getByRole('radio', { name: 'Estate planning' }).isChecked()
    );
    await page
      .getByLabel('Tell us briefly what’s happening')
      .fill('Updating my mother’s will.');
    await next.click();

    await page.getByLabel('Your name').fill('Jordan Ellery');
    const email = page.getByLabel('Email', { exact: true }).first();
    await email.fill('j@ellery@mail.example');
    await page.getByLabel('Phone', { exact: true }).first().fill('014-2290');
    await page.getByRole('button', { name: 'Next: review' }).click();
    await alert.waitFor();
    expect(
      'the second step asks for the area code and who else is involved',
      /area code/.test(await alert.innerText()) &&
        /no one/.test(await alert.innerText()),
      await alert.innerText()
    );
    expect(
      'and refuses an email with two @ signs',
      /Enter an email address/.test(await alert.innerText()),
      await alert.innerText()
    );
    await page.reload();
    await page.getByLabel('Your name').waitFor();
    expect(
      'a reload keeps the half-filled request',
      (await page.getByLabel('Your name').inputValue()) === 'Jordan Ellery'
    );
    await page
      .getByLabel('Phone', { exact: true })
      .first()
      .fill('(555) 014-2290');
    await email.fill('j@mail.example');
    await page.getByLabel('Who else is involved?').fill('Ruth Ellery');
    await page.getByRole('button', { name: 'Next: review' }).click();

    const send = page.getByRole('button', { name: 'Send request' });
    await send.click();
    await alert.waitFor();
    expect(
      'it asks for the box to be ticked',
      /Tick the box/.test(await alert.innerText()),
      await alert.innerText()
    );
    await page.getByText('I understand that sending this').click();
    await send.click();
    await page.waitForURL(/\/contact\/received$/);
    await page.locator('main h1', { hasText: 'Thank you, Jordan' }).waitFor();
    const text = await page.locator('main').innerText();
    expect(
      'the next page says who calls, and on what number',
      text.includes('our estate planning team') &&
        text.includes('(555) 014-2290'),
      text
    );
    expect(
      'and by when, month first',
      /by \w+day, \w+ \d{1,2}\./.test(text),
      text
    );
    expect(
      'and the draft is gone',
      await page.evaluate(
        () => window.sessionStorage.getItem('consultation-request') === null
      )
    );
    await page.close();
  },

  async 'the-article-lists-its-parts'({ browser, url, expect }) {
    const path = '/insights/before-you-meet-about-a-will';
    const page = await open(browser, url, path, DESKTOP);
    const nav = page.getByRole('navigation', { name: 'On this page' });
    const links = await nav.getByRole('link').count();
    const parts = await page.locator('article h2[id]').count();
    expect('a link for each part', links === parts && parts === 4, {
      links,
      parts,
    });
    // Near the end of the text the list is still on the screen.
    await page.locator('article h2[id]').last().scrollIntoViewIfNeeded();
    await page.evaluate(() =>
      [...document.querySelectorAll('article h2[id]')].at(-1).scrollIntoView()
    );
    const box = await nav.boundingBox();
    expect(
      'the list stays beside the text',
      box && box.y >= 0 && box.y < 400,
      box
    );
    await page.close();
  },

  async 'the-first-step-fits-a-phone'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact', PHONE);
    const edges = await page.evaluate(() => {
      const right = el => el.getBoundingClientRect().right;
      return {
        field: right(document.querySelector('main textarea')),
        cards: [...document.querySelectorAll('main .radio-card')].map(right),
      };
    });
    expect(
      'each area card ends where the fields do',
      edges.cards.length === 7 &&
        edges.cards.every(card => Math.abs(card - edges.field) <= 1),
      edges
    );
    const soon = page.getByRole('combobox', {
      name: 'How soon do you need help?',
    });
    await soon.selectOption('No rush');
    expect(
      'how soon is a Select there, not segments',
      (await soon.inputValue()) === 'No rush' &&
        (await page.getByRole('radio', { name: 'No rush' }).count()) === 0
    );
    await page.close();
  },

  async 'an-area-in-the-address-beats-a-draft'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact', DESKTOP);
    const picked = name => page.getByRole('radio', { name }).isChecked();
    await page.getByText('Disputes', { exact: true }).first().click();
    await page
      .getByLabel('Tell us briefly what’s happening')
      .fill('A question.');
    await page.goto(new URL('/contact?area=family', url).href);
    await page.getByLabel('Tell us briefly what’s happening').waitFor();
    expect('the address picks its area', await picked(/^Family/));
    expect(
      'and the other answers stay',
      (await page
        .getByLabel('Tell us briefly what’s happening')
        .inputValue()) === 'A question.'
    );
    await page.getByText('Disputes', { exact: true }).first().click();
    await page.reload();
    await page.getByLabel('Tell us briefly what’s happening').waitFor();
    expect('a reload keeps a later pick', !(await picked(/^Family/)));
    await page.goto(new URL('/contact?area=business', url).href);
    await page.getByLabel('Tell us briefly what’s happening').waitFor();
    expect('a second address picks its own', await picked(/^Business/));
    await page.getByText('Employment', { exact: true }).first().click();
    await page.goBack();
    await page.getByLabel('Tell us briefly what’s happening').waitFor();
    expect(
      'and Back to the first keeps the later pick',
      await picked(/^Employment/)
    );
    await page.close();
  },

  async 'a-long-address-stays-in-its-box'({ browser, url, expect }) {
    const page = await open(browser, url, '/contact/received', PHONE);
    await page.evaluate(() => {
      const { state } = window.history;
      window.history.replaceState(
        {
          ...state,
          usr: {
            request: {
              area: 'family',
              name: 'Jordan Ellery',
              reach: 'Email',
              email: 'jordan.ellery-whitcombe-the-second@mail-service.example',
            },
          },
        },
        ''
      );
    });
    await page.reload();
    await page.getByText('mail-service.example').waitFor();
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      text: document.querySelector('main p strong').getBoundingClientRect()
        .right,
      box: document.querySelector('main .box').getBoundingClientRect().right,
    }));
    expect(
      'nothing runs out',
      widths.scroll <= widths.client && widths.text <= widths.box,
      widths
    );
    await page.close();
  },

  async 'the-tab-names-the-page'({ browser, url, expect }) {
    for (const [path, title] of [
      ['/', 'Home'],
      ['/attorneys/daniel-whitcombe', 'Daniel Whitcombe'],
      ['/Attorneys/daniel-whitcombe', 'Daniel Whitcombe'],
      ['/attorneys/nobody', 'Page not found'],
    ]) {
      const page = await open(browser, url, path, DESKTOP);
      const now = await page.title();
      expect(`${path} is ${title}`, now.startsWith(`${title} - `), now);
      await page.close();
    }
  },

  // On the page a tab opened at, a link to a section once took the page's own
  // place. Each browser restores a place in its own way, so each is tried.
  async 'back-after-a-section-link'({ playwright, url, expect }) {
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
        await page.goto(new URL('/practice-areas/estate-planning', url).href);
        const link = page.locator('a[href="#main"]').first();
        await link.waitFor();
        await leaveAt('the page scrolls', 150);
        // Pressed where it is, since a mouse would scroll to it first.
        await link.evaluate(node => node.click());
        await page.waitForURL(url => url.hash === '#main');
        // Some browsers go to the section a moment after the address changes.
        await page.waitForTimeout(300);
        await leaveAt('and so does its section', 500);
        await page.goBack();
        await isAt('Back returns to where the link was followed', 150);
        await page.goForward();
        await isAt('and Forward to where the section was left', 500);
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
      log?.(`law-firm: ${name}`);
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
