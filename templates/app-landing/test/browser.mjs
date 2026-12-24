/**
 * Drives Rainpip's pages in a browser: the tour's four tools, a store that
 * says it's invented, the code a phone scans, the help center's search and
 * topics, a message and an emailed link, the yearly prices, links to a
 * section and Back from them, the menu, and every page's width on a phone.
 * `pnpm --filter @allxsmith/bestax-docs browser-test app-landing` runs it
 * against a build of the template's project.
 */
/* global document, getComputedStyle, requestAnimationFrame, window */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SCENARIOS = [
  'tour',
  'stores',
  'code',
  'search',
  'message',
  'link',
  'pricing',
  'sections',
  'menu',
  'hero',
  'widths',
  'back-after-a-section-link',
];

const PAGES = [
  '',
  'features',
  'pricing',
  'whats-new',
  'help',
  'help?q=light',
  'help?q=zebra',
  'download',
  'privacy',
  'no/such/page',
];

/**
 * What a code on the page opens: the modules its SVG draws, made into pixels
 * and read by the qr package's own decoder, from the build's packages.
 */
async function scan(code, dist) {
  const size = Number((await code.getAttribute('viewBox')).split(' ')[2]);
  const drawn = await code.locator('path').getAttribute('d');
  const scale = 4;
  const width = size * scale;
  const data = new Uint8Array(width * width * 4).fill(255);
  for (const [, x, y] of drawn.matchAll(/M(\d+) (\d+)/g))
    for (let at = 0; at < scale * scale; at += 1) {
      const row = Number(y) * scale + Math.floor(at / scale);
      const pixel = (row * width + Number(x) * scale + (at % scale)) * 4;
      data.fill(0, pixel, pixel + 3);
    }
  const { default: decode } = await import(
    pathToFileURL(join(dist, '..', 'node_modules', 'qr', 'decode.js')).href
  );
  return decode({ width, height: width, data });
}

/** Presses a plain link to a section, as a visitor does. */
const pressLink = (page, hash) =>
  page.evaluate(to => {
    const link = document.createElement('a');
    link.href = to;
    document.querySelector('main').append(link);
    link.click();
    link.remove();
  }, hash);

export async function run({
  playwright,
  url,
  dist,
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
  const base = url.endsWith('/') ? url : `${url}/`;
  const browser = await playwright.chromium.launch();
  const open = async (path, width = 1280, height = 900) => {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: 'reduce',
    });
    await page.goto(base + path);
    await page.locator('main h1').first().waitFor();
    return page;
  };
  // Whether an element comes to show, rather than whether it does already.
  const shows = locator =>
    locator
      .first()
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );
  const focused = page =>
    page.evaluate(() => document.activeElement.textContent.trim());
  // How far below the navbar an element starts.
  const below = (page, selector) =>
    page.evaluate(
      part =>
        (document.querySelector(part)?.getBoundingClientRect().top ?? NaN) -
        document.querySelector('.rain-nav').getBoundingClientRect().bottom,
      selector
    );
  const settles = async (page, test) => {
    for (let tries = 0; tries < 20; tries += 1) {
      if (await test()) return true;
      await page.waitForTimeout(100);
    }
    return false;
  };

  try {
    if (scenarios.includes('tour')) {
      const record = recorder('tour');
      const page = await open('');
      const tools = page.getByRole('radiogroup', { name: 'Tools' });
      for (const name of ['Care log', 'Light meter', 'Calendar', 'Reminders']) {
        await tools.getByText(name, { exact: true }).first().click();
        await page.waitForTimeout(100);
        const said = await page
          .locator('section[aria-labelledby="tour"]')
          .getByRole('img')
          .first()
          .getAttribute('aria-label');
        record(`${name} shows its screen, described`, said.length > 20, said);
      }
      await page.close();
    }

    if (scenarios.includes('stores')) {
      const record = recorder('stores');
      const page = await open('');
      await page
        .getByRole('button', { name: 'For iPhone App Store' })
        .first()
        .click();
      record(
        'a store says the app is invented',
        await shows(page.getByText('no page in the App Store'))
      );
      await page.close();
    }

    if (scenarios.includes('code')) {
      const record = recorder('code');
      for (const path of ['', 'download']) {
        const page = await open(path);
        const opens = await scan(
          page.getByRole('img', { name: /QR code/ }),
          dist
        );
        record(
          `/${path}: the code opens this site's own download page`,
          opens === `${base}download`,
          opens
        );
        await page.goto(opens);
        record(
          `/${path}: which is there`,
          await shows(page.getByRole('heading', { name: 'Get Rainpip' }))
        );
        await page.close();
      }
    }

    if (scenarios.includes('search')) {
      const record = recorder('search');
      const page = await open('help', 390, 844);
      const field = page.getByLabel('Search the help center');
      const answers = page.locator('#answers');
      const inSight = async () => {
        const box = await answers.boundingBox();
        return box.y >= 0 && box.y < 300;
      };
      await field.fill('light');
      await field.press('Enter');
      record(
        'a search shows its answers at once on a phone',
        (await shows(page.getByText('1 answer for “light”'))) &&
          (await settles(page, inSight)),
        page.url()
      );
      record(
        'and focus goes to how many there are',
        (await focused(page)) === '1 answer for “light”',
        await focused(page)
      );
      await page.goBack();
      record(
        'Back brings the popular questions and the topics first',
        (await shows(page.getByText('Popular questions'))) &&
          (await page
            .getByRole('link', { name: 'Reminders' })
            .evaluate(
              topic =>
                topic.compareDocumentPosition(
                  document.getElementById('answers')
                ) & 4
            )) > 0
      );
      await page.getByRole('link', { name: 'Reminders' }).click();
      const topic = answers.getByRole('heading', { name: 'Reminders' });
      record(
        'a topic shows its answers at once too',
        (await shows(topic)) && (await settles(page, inSight))
      );
      record('with focus on its name', (await focused(page)) === 'Reminders');
      await page.goto(`${base}help?q=zebra`);
      record(
        'a search with no answers says so',
        await shows(page.getByText('No answers for “zebra”'))
      );
      await page.close();
    }

    if (scenarios.includes('message')) {
      const record = recorder('message');
      const page = await open('help');
      const form = page.locator('#contact');
      const send = form.getByRole('button', { name: 'Send message' });
      await send.click();
      const box = form.getByText('Three things need a look');
      record('an empty form says what it needs', await shows(box));
      const gap = await form.evaluate(card => {
        const label = card.querySelector('form label');
        const alert = [...card.querySelectorAll('.box, .message, [role]')]
          .filter(one => /need a look/.test(one.textContent))
          .filter(one => !one.contains(label))
          .pop();
        return (
          label.getBoundingClientRect().top -
          alert.getBoundingClientRect().bottom
        );
      });
      record('the box stands clear of the fields', gap >= 8, `${gap}`);
      await form.getByLabel('Your name').fill('June Lowry');
      await form.getByLabel('Email').fill('june@example.com');
      await form.getByLabel('Message').fill('Marlo is still thirsty.');
      await send.click();
      record(
        'a whole one is sent, with a reference',
        await shows(form.getByText('RP-48213'))
      );
      await page.close();
    }

    if (scenarios.includes('link')) {
      const record = recorder('link');
      const page = await open('download');
      const field = page.getByLabel('Your email');
      await field.fill('june@');
      await field.press('Enter');
      record(
        'half an address is refused',
        await shows(page.getByText('Enter a whole email address'))
      );
      await field.fill('june@example.com');
      await field.press('Enter');
      record(
        'a whole one gets the link',
        await shows(page.getByText('Link sent to june@example.com'))
      );
      await page.close();
    }

    if (scenarios.includes('pricing')) {
      const record = recorder('pricing');
      const page = await open('pricing');
      const main = page.locator('main');
      record(
        'monthly prices keep their cents',
        (await main.innerText()).includes('$3.99')
      );
      await page.getByText('Yearly', { exact: true }).click();
      record(
        'yearly shows the month it works out to and the bill',
        (await shows(main.getByText('$29.99 billed once a year'))) &&
          (await main.innerText()).includes('$2.50')
      );
      await page.close();
    }

    if (scenarios.includes('sections')) {
      const record = recorder('sections');
      const near = (page, selector) =>
        settles(page, async () => {
          const top = await below(page, selector);
          return top >= -1 && top < 60;
        });
      for (const [path, selector] of [
        ['help#contact', '#contact'],
        ['whats-new#release-3-1', '#release-3-1'],
        ['privacy#photos', '#photos'],
      ]) {
        const page = await open(path, 390, 844);
        record(`/${path} opens at its section`, await near(page, selector));
        await page.close();
      }
      const page = await open('');
      const from = await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
        return window.scrollY;
      });
      await page.waitForTimeout(200);
      await page.getByRole('link', { name: 'Contact us' }).click();
      record(
        'the footer goes to the form',
        await near(page, '#contact'),
        page.url()
      );
      await page.goBack();
      record(
        'Back returns to where the link was',
        await settles(
          page,
          async () =>
            Math.abs((await page.evaluate(() => window.scrollY)) - from) < 5
        )
      );
      // The same where a plain link in the page reached the section.
      await page.goto(`${base}privacy`);
      const contents = page.getByRole('navigation', { name: 'On this page' });
      await contents.getByRole('link', { name: 'Photos' }).click();
      await near(page, '#photos');
      const read = await page.evaluate(() => {
        window.scrollTo(0, 300);
        return window.scrollY;
      });
      await page.waitForTimeout(200);
      // Clicked in the page, since the mouse would scroll to the link first.
      await page
        .getByRole('link', { name: 'Contact us' })
        .evaluate(link => link.click());
      await near(page, '#contact');
      await page.goBack();
      await page.getByRole('heading', { name: 'Privacy policy' }).waitFor();
      record(
        'and so it does after a plain link to a section',
        await settles(
          page,
          async () =>
            Math.abs((await page.evaluate(() => window.scrollY)) - read) < 5
        )
      );
      // Between two sections of one page, Back moves to the first.
      await page.goto('about:blank');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${base}privacy#not`);
      await near(page, '#not');
      await contents
        .getByRole('link', { name: 'Your choices' })
        .evaluate(link => link.click());
      await near(page, '#choices');
      await page.goBack();
      record(
        'Back between two sections moves to the first',
        await near(page, '#not')
      );

      // The page a tab opened at and one a plain link reached keep their own
      // places, so Back to the first finds it at its top.
      const goTo = async path => {
        await page
          .locator(`a[href="${path}"]`)
          .first()
          .evaluate(link => link.click());
        await page.waitForURL(`**${path}`);
      };
      await page.goto('about:blank');
      await page.goto(`${base}pricing`);
      await goTo('/');
      await page.locator('#reviews').waitFor();
      await pressLink(page, '#reviews');
      await page.waitForFunction(() => window.scrollY > 0);
      await page.evaluate(() => window.scrollTo(0, 150));
      await page.waitForFunction(() => window.scrollY === 150);
      await goTo('/pricing');
      await page.goBack();
      await page.goBack();
      await page.goBack();
      await page.waitForURL('**/pricing');
      // Two frames, so a scroll the page makes once it's drawn has happened.
      await page.evaluate(
        () =>
          new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(done))
          )
      );
      const top = await page.evaluate(() => window.scrollY);
      record(
        'the page the tab opened at keeps its own place',
        top === 0,
        `${top}`
      );
      await page.close();
    }

    if (scenarios.includes('menu')) {
      const record = recorder('menu');
      const page = await open('pricing', 390, 844);
      const nav = page.locator('.rain-nav');
      const pricing = nav.getByRole('link', { name: 'Pricing' });
      record('the menu starts closed', !(await pricing.isVisible()));
      await nav.getByRole('button', { name: /menu/i }).click();
      record(
        'and marks the page you are on',
        (await shows(pricing)) &&
          (await pricing.getAttribute('aria-current')) === 'page'
      );
      await nav.getByRole('link', { name: 'Features' }).click();
      record(
        'a link closes it',
        (await shows(page.getByRole('heading', { name: /^Made for plant/ }))) &&
          !(await pricing.isVisible())
      );
      await page.close();
    }

    if (scenarios.includes('hero')) {
      const record = recorder('hero');
      for (const width of [390, 320]) {
        const page = await open('', width, 844);
        const room = await page.evaluate(() => {
          const plants = [
            ...document.querySelectorAll('.rain-hero-front .rain-pill'),
          ];
          return (
            document.querySelector('.rain-push').getBoundingClientRect().top -
            Math.max(
              ...plants.map(plant => plant.getBoundingClientRect().bottom)
            )
          );
        });
        record(
          `the reminder leaves the plants in sight, ${width}`,
          room >= 0,
          `${room}`
        );
        await page.close();
      }
    }

    if (scenarios.includes('widths')) {
      const record = recorder('widths');
      for (const width of [390, 320])
        for (const path of PAGES) {
          const page = await open(path, width, 844);
          // Nothing pans, and nothing reaches past the page's edge, where a
          // panel or a box would cut it off, but the drawings and the app's
          // own screens, which run off their panels.
          const over = await page.evaluate(() => {
            const wide = document.documentElement.clientWidth;
            const hidden = element =>
              element.closest('svg, [inert]') ||
              element.closest('table')?.parentElement.clientWidth <= 1 ||
              getComputedStyle(element).visibility === 'hidden';
            const cut = [...document.querySelectorAll('main *, footer *')]
              .filter(element => !hidden(element))
              .filter(element => {
                const box = element.getBoundingClientRect();
                return (
                  box.width > 1 &&
                  box.height > 1 &&
                  (box.right > wide + 1 || box.left < -1)
                );
              })
              .map(element => element.textContent.trim().slice(0, 40));
            const tables = [...document.querySelectorAll('table')]
              .filter(
                table =>
                  table.parentElement.clientWidth > 1 &&
                  table.offsetWidth > table.parentElement.clientWidth + 1
              )
              .map(() => 'a table');
            return {
              pans: document.documentElement.scrollWidth > wide,
              cut: [...cut, ...tables],
            };
          });
          record(
            `/${path} fits ${width} px`,
            !over.pans && over.cut.length === 0,
            over.cut.slice(0, 3).join(' | ')
          );
          await page.close();
        }
    }

    // Each browser restores a page's place in its own way, so each is tried.
    if (scenarios.includes('back-after-a-section-link')) {
      const record = recorder('back-after-a-section-link');
      for (const type of ['chromium', 'firefox', 'webkit']) {
        const other = await playwright[type].launch();
        try {
          const page = await other.newPage({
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
            record(`${step} in ${type}`, await near(), `${await at()} / ${y}`);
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
          await page.goto(new URL('', base).href);
          await page.locator('a[href="#reviews"]').first().waitFor();
          await leaveAt('the page scrolls', 150);
          await press('a[href="#reviews"]', '#reviews');
          await leaveAt('and so does its section', 500);
          await page.goBack();
          await isAt('Back returns to where the link was followed', 150);
          await page.goForward();
          await isAt('and Forward to where the section was left', 500);
          await page.close();
        } finally {
          await other.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
