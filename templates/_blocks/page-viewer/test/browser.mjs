/**
 * The page viewer on its own, in real browsers, against a build of its
 * preview: a stand-in site routed on the address's hash, as a ported
 * template is, with no mock API. Run by docs/scripts/part-browser-test.mjs
 * (`browser-test block:page-viewer`). The viewer over the auth kit, with its
 * accounts and inbox, is the kit's own `page-viewer` scenario.
 *
 * - `desktop`: the button and its name, the panel and its pages in order,
 *   the page open marked, opening a page, the search and its empty state,
 *   Escape clearing a search and then closing the panel, its X closing it,
 *   the page's source, the scheme switch, and that it asks no demo path of a
 *   site with no mock.
 * - `phone`: the panel covers the page, picking a page closes it, and its X
 *   closes it.
 * - Both: the button is a tab on the edge of the screen, clear of the page's
 *   corners and in its margin, with room for a finger, a focus ring that
 *   shows whole, and on the right in right-to-left text too.
 * - `hover`: under the pointer and with the focus it slides out to 24px, and
 *   doesn't slide for a visitor who wants less motion. A pointer presses what
 *   shows and no more.
 * - `touch`: a finger has 24px to press, except beside a control of the page's
 *   that ends there, which keeps all of itself.
 * - `scrollbars`: where a scrollbar takes room, the tab stands beside it, the page's own or that of a pane that fills the edge,
 *   which still takes a press, and the tab goes back once the pane is gone.
 * - `live-demo`: on one of the gallery's demo hosts, "Built with bestax"
 *   under the button, at both widths: where it goes, that it covers no more
 *   than the page's margin, has room for a finger, shows its focus ring, and
 *   that neither prints, nor the open panel.
 * - `hidden`: a browser that keeps the viewer's hidden flag shows no button.
 * - `firefox` and `webkit`: `desktop` again, when their browsers are
 *   installed.
 *
 * The runner hands in Playwright and the build, so this file imports only
 * Node's own modules.
 */
/* global window, document, location, getComputedStyle */
import { existsSync } from 'node:fs';

const BUTTON = 'Pages and demo tools';
const PAGES = ['Home', 'Our work', 'The studio', 'Contact'];
// The viewer's hidden flag (HIDE_KEY in src/index.ts).
const HIDE_KEY = 'bestax-page-viewer';

// A live demo's address, as the gallery serves one. The test answers for it
// from the build, so it never reaches the network.
const LIVE_DEMO = 'https://page-viewer.templates.bestax.io';
const CREDIT = 'Built with bestax';
const GALLERY = 'https://bestax.io/templates/blocks';
const REPOSITORY = 'https://github.com/allxsmith/bestax';

export const SCENARIOS = [
  'desktop',
  'phone',
  'hover',
  'touch',
  'scrollbars',
  'live-demo',
  'hidden',
  'firefox',
  'webkit',
];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    throw new Error(
      `No scenario ${unknown.join(', ')}; the scenarios are ${SCENARIOS.join(', ')}`
    );
  }
  const results = [];
  const record = (scenario, step, ok, detail = '') => {
    results.push({ scenario, step, ok, detail });
    const mark = ok === true ? 'PASS' : ok === false ? 'FAIL' : 'INFO';
    const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
    log(`${mark} [${scenario}] ${step}${text ? ` :: ${text}` : ''}`);
  };
  const app = url.replace(/\/$/, '');
  const chromiumRuns = scenarios.filter(s => Object.hasOwn(SCENES, s));
  if (chromiumRuns.length) {
    const browser = await playwright.chromium.launch();
    try {
      for (const scenario of chromiumRuns) {
        await guarded(record, scenario, () =>
          SCENES[scenario]({ playwright, browser, app, record, scenario })
        );
      }
    } finally {
      await browser.close();
    }
  }
  for (const name of ['firefox', 'webkit']) {
    if (!scenarios.includes(name)) continue;
    const type = playwright[name];
    if (!existsSync(type.executablePath())) {
      record(name, 'browser installed', null, 'not installed, skipped');
      continue;
    }
    const browser = await type.launch();
    try {
      await guarded(record, name, () =>
        desktop({ browser, app, record, scenario: name })
      );
    } finally {
      await browser.close();
    }
  }
  return results;
}

async function guarded(record, scenario, run) {
  try {
    await run();
  } catch (error) {
    record(scenario, 'ran to the end', false, String(error?.stack ?? error));
  }
}

// The page's own address, the panel and the requests it made, fresh.
async function open(browser, app, viewport, options) {
  const context = await browser.newContext({ viewport, ...options });
  const page = await context.newPage();
  const asked = [];
  page.on('request', request => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/api/')) asked.push(pathname);
  });
  // The preview opens the panel at once, for the gallery, unless asked not to.
  await page.goto(`${app}/?closed`);
  const button = page.getByRole('button', { name: BUTTON });
  await button.waitFor();
  return { context, page, button, asked };
}

// The panel, found by the attribute the viewer gives it. Its role and name
// are checked once; scoping each later query by them crashes Firefox's
// content process under Playwright.
const panelOf = page => page.locator('[data-page-viewer]');
// Open or shut, by its role: a shut panel stays in the page, hidden from
// assistive technology.
const dialogOf = page => page.getByRole('dialog', { name: 'Page viewer' });

// Waits until the panel has stopped sliding in, and returns where it stands.
async function rested(page, panel) {
  let last = null;
  for (let tries = 0; tries < 40; tries++) {
    const box = await panel.boundingBox();
    if (box && last && box.x === last.x) return box;
    last = box;
    await page.waitForTimeout(100);
  }
  return last;
}

// Each listed page's title: the first part of its link's row.
const titles = links =>
  links.evaluateAll(all =>
    all.map(link => link.querySelector('span')?.textContent ?? '')
  );

const listed = panel =>
  titles(panel.getByRole('navigation', { name: 'Pages' }).getByRole('link'));

const current = panel => titles(panel.locator('[aria-current="page"]'));

// The panel's own X closes it.
async function closesByItsX({ page, panel, button, record, scenario }) {
  await button.click();
  await rested(page, panel);
  await panel.getByRole('button', { name: 'Close', exact: true }).click();
  const closed = await dialogOf(page)
    .waitFor({ state: 'hidden', timeout: 5000 })
    .then(
      () => true,
      () => false
    );
  record(scenario, 'its X closes the panel', closed);
}

// The button floats on the right edge, above the middle: an app keeps its
// own buttons in the corners, such as a chat's Send, where a visitor can't
// scroll them out from under it.
async function clearOfCorners({ page, button, record, scenario }) {
  const box = await button.boundingBox();
  const { width, height } = page.viewportSize();
  record(
    scenario,
    "the button is on the right edge, clear of the page's corners",
    Math.round(box.x + box.width) === width &&
      box.y > height * 0.15 &&
      box.y + box.height < height * 0.5,
    box
  );
}

async function desktop({ browser, app, record, scenario }) {
  const { context, page, button, asked } = await open(browser, app, {
    width: 1280,
    height: 800,
  });
  try {
    record(scenario, 'the button has its name', true);
    await clearOfCorners({ page, button, record, scenario });
    await tabOnTheEdge({ page, button, record, scenario });
    // From the keyboard, since Safari doesn't focus a button it clicks, and
    // focus goes back to the button the panel was opened from.
    await button.focus();
    await page.keyboard.press('Enter');
    const panel = panelOf(page);
    await panel.waitFor();
    // Waited for, since the panel is drawn a moment before it opens.
    const opened = await dialogOf(page)
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false
      );
    await rested(page, panel);
    record(scenario, 'opens a dialog named after the template', opened);
    record(
      scenario,
      'the panel is no modal on a wide screen',
      (await panel.getAttribute('aria-modal')) !== 'true',
      String(await panel.getAttribute('aria-modal'))
    );
    const names = await listed(panel);
    record(
      scenario,
      'lists the pages in order',
      JSON.stringify(names) === JSON.stringify(PAGES),
      names
    );
    record(
      scenario,
      'marks the page open',
      JSON.stringify(await current(panel)) === '["Home"]',
      await current(panel)
    );
    const source = await panel.getByTestId('source').textContent();
    record(
      scenario,
      "names the page's source, the file a router-less site draws in",
      source?.trim() === 'src/App.tsx',
      source
    );

    await panel.getByRole('link', { name: /Our work/ }).click();
    await page.waitForFunction(() => location.hash === '#/work');
    record(scenario, 'opens a page', true);
    record(
      scenario,
      'marks the page it opened',
      JSON.stringify(await current(panel)) === '["Our work"]',
      await current(panel)
    );
    record(
      scenario,
      'stays open beside the page on a wide screen',
      await dialogOf(page).isVisible()
    );

    const search = panel.getByRole('combobox');
    await search.fill('stu');
    const options = await panel.getByRole('option').allTextContents();
    record(
      scenario,
      'searches titles and paths',
      options.length === 1 && options[0].includes('The studio'),
      options
    );
    await search.press('Enter');
    await page.waitForFunction(() => location.hash === '#/studio');
    record(scenario, 'Enter opens the top match', true);

    await search.fill('invoice');
    const empty = panel.getByText(/No page matches/);
    record(scenario, 'says when nothing matches', await empty.isVisible());
    await panel.getByRole('button', { name: 'Clear the search' }).click();
    record(
      scenario,
      'clears the search, and focus goes back to it',
      (await search.inputValue()) === '' &&
        (await search.evaluate(field => field === document.activeElement))
    );

    await search.fill('con');
    await search.press('Escape');
    record(
      scenario,
      'Escape clears a search first',
      (await search.inputValue()) === '' && (await dialogOf(page).isVisible())
    );
    await search.press('Escape');
    await dialogOf(page).waitFor({ state: 'hidden' });
    record(scenario, 'and then closes the panel', true);
    record(
      scenario,
      'gives focus back to the button',
      await button.evaluate(node => node === document.activeElement)
    );

    await button.click();
    await rested(page, panel);
    await page.keyboard.press('/');
    record(
      scenario,
      '/ moves to the search, as its hint says',
      await search.evaluate(field => field === document.activeElement)
    );
    const links = await panel
      .getByTestId('credit')
      .getByRole('link')
      .evaluateAll(all => all.map(link => link.href));
    record(
      scenario,
      "links to the template's page on bestax.io and to the repository",
      JSON.stringify(links) === JSON.stringify([GALLERY, REPOSITORY]),
      links
    );
    record(
      scenario,
      'keeps "Built with bestax" to the panel off the live demos',
      (await page.getByRole('link', { name: CREDIT }).count()) === 0
    );
    await panel.getByRole('radio', { name: /Dark/ }).click();
    const dark = await page.evaluate(
      () => document.documentElement.dataset.theme
    );
    await panel.getByRole('radio', { name: /System/ }).click();
    const auto = await page.evaluate(
      () => document.documentElement.dataset.theme
    );
    record(
      scenario,
      'switches the scheme, and System hands it back to the system',
      dark === 'dark' && auto === undefined,
      { dark, auto }
    );
    await page.keyboard.press('Escape');
    await dialogOf(page).waitFor({ state: 'hidden' });
    await closesByItsX({ page, panel, button, record, scenario });

    record(
      scenario,
      'asks no demo path of a site with no mock',
      asked.length === 0,
      asked
    );
    record(
      scenario,
      'shows no accounts or inbox there',
      (await panel.getByRole('tab').count()) === 0
    );
  } finally {
    await context.close();
  }
}

// The margin the templates keep on a phone.
const MARGIN = 16;

// How far in from the edge of the screen a press lands on `target`, along the
// middle of it.
const pressedAcross = target =>
  target.evaluate(node => {
    const { top, height } = node.getBoundingClientRect();
    const at = x =>
      node.contains(document.elementFromPoint(x, top + height / 2));
    let reach = 0;
    while (at(window.innerWidth - reach - 1)) reach += 1;
    return reach;
  });

const touched = page =>
  page.evaluate(() => window.matchMedia('(pointer: coarse)').matches);

// The button is a tab against the edge of the screen, at every width.
async function tabOnTheEdge({ page, button, record, scenario }) {
  const { width } = page.viewportSize();
  const inMargin = box =>
    box.x >= width - MARGIN && Math.round(box.x + box.width) === width;
  const box = await button.boundingBox();
  record(scenario, "the button fits in the page's margin", inMargin(box), box);
  // It looks for room a moment after the page shows.
  await page.waitForTimeout(300);
  const taken = await pressedAcross(button);
  const wanted = (await touched(page)) ? 24 : 16;
  record(
    scenario,
    `it takes a press ${wanted}px across`,
    taken === wanted,
    taken
  );

  await page.keyboard.press('Tab');
  await button.focus();
  const ring = await button.evaluate(node => {
    for (const animation of node.getAnimations()) animation.finish();
    const { outlineStyle, outlineWidth, outlineOffset, boxShadow } =
      getComputedStyle(node);
    return {
      drawn: outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2,
      // The band between the tab and the outline, in the other shade.
      band: boxShadow.endsWith(`0px 0px 0px ${outlineOffset}`),
      reach: parseFloat(outlineWidth) + parseFloat(outlineOffset),
      room: window.innerWidth - node.getBoundingClientRect().right,
    };
  });
  record(
    scenario,
    'its focus ring shows whole, in two shades',
    ring.drawn && ring.band && ring.room >= ring.reach,
    ring
  );
  await button.evaluate(node => node.blur());
  await widthOf(button);

  await page.evaluate(() =>
    document.documentElement.setAttribute('dir', 'rtl')
  );
  const rtl = await button.boundingBox();
  record(
    scenario,
    'it stays on the right in right-to-left text',
    inMargin(rtl),
    rtl
  );
  await page.evaluate(() => document.documentElement.removeAttribute('dir'));
}

async function phone({ browser, app, record, scenario }) {
  const { context, page, button } = await open(
    browser,
    app,
    { width: 390, height: 844 },
    { hasTouch: true }
  );
  try {
    await clearOfCorners({ page, button, record, scenario });
    await tabOnTheEdge({ page, button, record, scenario });
    await button.click();
    const panel = panelOf(page);
    await panel.waitFor();
    // It slides in, so it covers the page once it has stopped.
    const box = await rested(page, panel);
    record(
      scenario,
      'covers the page',
      box !== null && Math.round(box.x) === 0 && Math.round(box.width) === 390,
      box
    );
    await panel.getByRole('link', { name: /Contact/ }).click();
    await page.waitForFunction(() => location.hash === '#/contact');
    await dialogOf(page).waitFor({ state: 'hidden' });
    record(scenario, 'closes once a page is picked', true);
    await closesByItsX({ page, panel, button, record, scenario });
  } finally {
    await context.close();
  }
}

// The button's width once it has slid as far as it will.
const widthOf = async button => {
  await button.page().waitForTimeout(300);
  return Math.round((await button.boundingBox()).width);
};

async function hover({ browser, app, record, scenario }) {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion,
    });
    const page = await context.newPage();
    try {
      await page.goto(`${app}/?closed`);
      const button = page.getByRole('button', { name: BUTTON });
      await button.waitFor();
      const slides = await button.evaluate(node =>
        getComputedStyle(node).transitionProperty.includes('width')
      );
      record(
        scenario,
        `with motion ${reducedMotion}, its width slides only where motion is welcome`,
        slides === (reducedMotion === 'no-preference'),
        slides
      );
      const widths = [await widthOf(button)];
      const box = await button.boundingBox();
      // Just short of it, over the page, and then on its edge.
      await page.mouse.move(box.x - 2, box.y + 20);
      widths.push(await widthOf(button));
      await page.mouse.move(box.x + 1, box.y + 20);
      widths.push(await widthOf(button));
      await page.mouse.move(600, 600);
      widths.push(await widthOf(button));
      await page.keyboard.press('Tab');
      await button.focus();
      widths.push(await widthOf(button));
      record(
        scenario,
        `with motion ${reducedMotion}, 16px at rest and 24px under the pointer and the focus`,
        JSON.stringify(widths) === '[16,16,24,16,24]',
        widths
      );
    } finally {
      await context.close();
    }
  }
}

async function touch({ browser, app, record, scenario }) {
  const { context, page, button } = await open(
    browser,
    app,
    { width: 820, height: 1180 },
    { hasTouch: true }
  );
  try {
    record(scenario, 'the screen is one for fingers', await touched(page));
    const across = async () => {
      await page.waitForTimeout(300);
      return pressedAcross(button);
    };
    // A page's main takes the focus from a skip link, which makes it no control.
    await page.evaluate(() => {
      const root = document.getElementById('root');
      root.setAttribute('role', 'region');
      root.tabIndex = -1;
    });
    const alone = await across();
    record(scenario, 'it takes a press 24px across', alone === 24, alone);
    // A control ending 2px into that, scrolled up to the tab.
    await page.evaluate(() => {
      const pane = document.createElement('div');
      pane.id = 'pane';
      pane.style.cssText =
        'position:fixed;inset:0;overflow-y:auto;scrollbar-width:none;';
      pane.innerHTML =
        '<div style="height:4000px;padding-top:1500px"><button id="remove" style="display:block;margin:0 22px 0 auto;width:30px;height:30px">x</button></div>';
      document.getElementById('root').append(pane);
    });
    const { y } = await button.boundingBox();
    const scrollTo = top =>
      page.evaluate(
        to => document.getElementById('pane').scrollTo({ top: to }),
        top
      );
    await scrollTo(1500 - y - 10);
    const beside = await across();
    record(
      scenario,
      "a control of the page's that ends there keeps all of itself",
      beside === 16,
      beside
    );
    await scrollTo(0);
    const after = await across();
    record(scenario, 'and 24px again once it has gone by', after === 24, after);
    // With nothing scrolled or touched, as when an answer comes late.
    await page.evaluate(
      top =>
        document
          .getElementById('pane')
          .insertAdjacentHTML(
            'beforeend',
            `<button style="position:fixed;top:${top}px;right:18px;width:40px;height:30px">y</button>`
          ),
      y + 5
    );
    const late = await across();
    record(
      scenario,
      'so does one the page adds while nobody moves',
      late === 16,
      late
    );
  } finally {
    await context.close();
  }
}

// A system that always shows its scrollbars. Playwright hides them, so the
// scenario launches a browser of its own.
const SCROLLBAR = 15;
const SHOWN_SCROLLBARS = `
  ::-webkit-scrollbar { width: ${SCROLLBAR}px; background: silver; }
  ::-webkit-scrollbar-thumb { background: gray; }`;

async function scrollbars({ playwright, app, record, scenario }) {
  const browser = await playwright.chromium.launch({
    ignoreDefaultArgs: ['--hide-scrollbars'],
  });
  const { page, button } = await open(browser, app, {
    width: 1280,
    height: 800,
  });
  // How far the button stands off the edge of the window, once it rests.
  const off = async () => {
    await page.mouse.move(200, 300);
    await page.mouse.move(300, 300);
    await page.waitForTimeout(500);
    const { x, width } = await button.boundingBox();
    return Math.round(1280 - x - width);
  };
  try {
    await page.addStyleTag({
      content: `${SHOWN_SCROLLBARS} html { overflow-y: scroll !important; }`,
    });
    const wide = await off();
    record(
      scenario,
      "it stands beside the page's own scrollbar",
      wide === SCROLLBAR,
      wide
    );
    await page.addStyleTag({
      content: 'html { overflow-y: hidden !important; }',
    });
    await page.evaluate(() => {
      const pane = document.createElement('div');
      pane.id = 'pane';
      pane.style.cssText = 'position:fixed;inset:0;overflow-y:auto;';
      pane.innerHTML = '<div style="height:4000px"></div>';
      document.getElementById('root').append(pane);
    });
    const pane = await off();
    record(
      scenario,
      "it stands beside a pane's scrollbar",
      pane === SCROLLBAR,
      pane
    );
    const { y, height } = await button.boundingBox();
    const hit = await page.evaluate(
      ([y, bar]) => {
        const at = x => document.elementFromPoint(window.innerWidth - x, y);
        return [at(1).id, at(bar).id, at(bar + 1).id];
      },
      [y + height / 2, SCROLLBAR]
    );
    record(
      scenario,
      'the scrollbar takes its own presses beside it',
      hit[0] === 'pane' && hit[1] === 'pane' && hit[2] !== 'pane',
      hit
    );
    // A frame with a gap round it, as a chat's window may have.
    await page.evaluate(() => {
      document.getElementById('pane').style.inset = '12px';
    });
    const inset = await off();
    record(
      scenario,
      "it stands beside a pane's scrollbar a little in from the edge",
      inset === SCROLLBAR + 12,
      inset
    );
    await page.evaluate(() => document.getElementById('pane').remove());
    const gone = await off();
    record(scenario, 'it goes back once the pane is gone', gone === 0, gone);
    // The viewer's own panel scrolls on the edge too, over the tab.
    await page.addStyleTag({
      content: '[data-page-viewer] * { overflow-y: scroll !important; }',
    });
    await button.click();
    await rested(page, panelOf(page));
    await page.mouse.move(1200, 300);
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape');
    await dialogOf(page).waitFor({ state: 'hidden' });
    await page.waitForTimeout(600);
    const { x, width } = await button.boundingBox();
    const back = Math.round(1280 - x - width);
    record(
      scenario,
      "its own panel's scrollbar leaves it on the edge",
      back === 0 || back === 4,
      back
    );
  } finally {
    await browser.close();
  }
}

// The page at a live demo's address, answered from the build.
async function openLive(browser, app, viewport, hasTouch) {
  const context = await browser.newContext({ viewport, hasTouch });
  await context.route(`${LIVE_DEMO}/**`, async route => {
    const { pathname, search } = new URL(route.request().url());
    const response = await context.request.get(`${app}${pathname}${search}`);
    await route.fulfill({ response });
  });
  const page = await context.newPage();
  await page.goto(`${LIVE_DEMO}/?closed`);
  const button = page.getByRole('button', { name: BUTTON });
  await button.waitFor();
  return { context, page, button };
}

async function liveDemo({ browser, app, record, scenario }) {
  for (const [at, viewport, hasTouch] of [
    ['on a wide screen', { width: 1280, height: 800 }, false],
    ['on a phone', { width: 390, height: 844 }, true],
  ]) {
    const { context, page, button } = await openLive(
      browser,
      app,
      viewport,
      hasTouch
    );
    try {
      const credit = page.getByRole('link', { name: CREDIT, exact: true });
      const [box, above] = [
        await credit.boundingBox(),
        await button.boundingBox(),
      ];
      record(
        scenario,
        `${at}, it sits under the button, in the page's margin`,
        box.y >= above.y + above.height &&
          viewport.width - box.x <= MARGIN &&
          box.y + box.height < viewport.height * 0.6,
        box
      );
      const words = await credit.evaluate(
        node => node.scrollHeight <= node.clientHeight + 1
      );
      record(scenario, `${at}, its words fit in it`, words);
      await page.waitForTimeout(300);
      const taken = await pressedAcross(credit);
      const wanted = hasTouch ? 24 : 16;
      record(
        scenario,
        `${at}, it takes a press ${wanted}px across`,
        taken === wanted,
        taken
      );
      record(
        scenario,
        `${at}, it opens the template's page and keeps the referrer`,
        (await credit.getAttribute('href')) === GALLERY &&
          (await credit.getAttribute('rel')) === 'noopener'
      );
      await page.keyboard.press('Tab');
      await credit.focus();
      const ring = await credit.evaluate(node => {
        for (const animation of node.getAnimations()) animation.finish();
        const { outlineStyle, outlineWidth, outlineOffset } =
          getComputedStyle(node);
        return {
          drawn: outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2,
          reach: parseFloat(outlineWidth) + parseFloat(outlineOffset),
          room: window.innerWidth - node.getBoundingClientRect().right,
        };
      });
      record(
        scenario,
        `${at}, its focus ring shows whole`,
        ring.drawn && ring.room >= ring.reach,
        ring
      );
      await page.emulateMedia({ media: 'print' });
      record(
        scenario,
        `${at}, neither is on the page's printout`,
        !(await button.isVisible()) && !(await credit.isVisible())
      );
      // Open, the panel has a backdrop on a phone, which would print over the
      // page.
      await page.emulateMedia({ media: 'screen' });
      await button.click();
      await rested(page, panelOf(page));
      const backdrop = page.locator('.sidebar-background');
      const onScreen = {
        panel: await panelOf(page).isVisible(),
        backdrop: await backdrop.isVisible(),
      };
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(500);
      const printed = {
        panel: await panelOf(page).isVisible(),
        backdrop: await backdrop.isVisible(),
      };
      record(
        scenario,
        `${at}, nor is the open panel or its backdrop`,
        onScreen.panel &&
          onScreen.backdrop === hasTouch &&
          !printed.panel &&
          !printed.backdrop,
        { onScreen, printed }
      );
    } finally {
      await context.close();
    }
  }
}

async function hidden({ browser, app, record, scenario }) {
  const context = await browser.newContext();
  await context.addInitScript(key => {
    localStorage.setItem(key, 'hidden');
  }, HIDE_KEY);
  const page = await context.newPage();
  try {
    await page.goto(`${app}/`);
    await page.getByRole('heading', { name: 'Home' }).waitFor();
    await page.waitForTimeout(1000);
    record(
      scenario,
      'shows no button where the browser keeps the hidden flag',
      (await page.getByRole('button', { name: BUTTON }).count()) === 0
    );
  } finally {
    await context.close();
  }
}

const SCENES = {
  desktop,
  phone,
  hover,
  touch,
  scrollbars,
  'live-demo': liveDemo,
  hidden,
};
