/**
 * The event list in Chromium against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:event-list`): the
 * lists, their dates in words, the spots, the sign-up from an empty form to
 * the thanks, and a phone.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = ['lists', 'colors', 'spots', 'signup', 'phone'];

export async function run({
  playwright,
  url,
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
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    recorder('runner')(
      `the scenarios asked for exist: ${unknown.join(', ')}`,
      false
    );
    return results;
  }
  const browser = await playwright.chromium.launch();
  const list = (page, name) => page.getByRole('list', { name, exact: true });
  // How strongly the text at `node` stands out from what's painted behind it,
  // as WCAG counts it.
  const contrast = locator =>
    locator.evaluate(node => {
      const paint = document.createElement('canvas').getContext('2d', {
        willReadFrequently: true,
      });
      const rgb = color => {
        paint.clearRect(0, 0, 1, 1);
        paint.fillStyle = color;
        paint.fillRect(0, 0, 1, 1);
        return [...paint.getImageData(0, 0, 1, 1).data];
      };
      let behind = node;
      while (rgb(getComputedStyle(behind).backgroundColor)[3] === 0)
        behind = behind.parentElement;
      const light = color => {
        const [r, g, b] = rgb(color).map(part => {
          const c = part / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [high, low] = [
        light(getComputedStyle(node).color),
        light(getComputedStyle(behind).backgroundColor),
      ].sort((a, b) => b - a);
      return (high + 0.05) / (low + 0.05);
    });
  const steps = {
    async lists(page, record) {
      for (const [name, count] of [
        ['Coming up', 3],
        ['As cards', 3],
        ['In short', 3],
        ['Winter quilt show, Thursday', 2],
      ])
        record(
          `${name} is a list of ${count}`,
          (await list(page, name).getByRole('listitem').count()) === count
        );
      const first = list(page, 'Coming up').getByRole('listitem').first();
      const words = await first.textContent();
      record(
        'a longer event says both its days',
        /Monday, December 14 to Friday, December 18/.test(words) &&
          /Through Fri, Dec 18, 10 AM to 4 PM/.test(words)
      );
      record(
        'an event with a page links to it',
        (await first
          .getByRole('link', { name: 'Winter quilt show' })
          .getAttribute('href')) === '/shows/winter'
      );
      const tops = await page.evaluate(() =>
        [...document.querySelectorAll('.event-list-card')].map(
          card => card.getBoundingClientRect().height
        )
      );
      record(
        'the cards of a row are one height',
        Math.max(...tops) - Math.min(...tops) < 1,
        tops.join(', ')
      );
    },
    async colors(page, record) {
      await page.getByRole('button', { name: /^Sign up: Door/ }).click();
      const dialog = page.getByRole('dialog', { name: 'Sign up' });
      await dialog.getByRole('button', { name: 'Sign me up' }).click();
      const wrong = dialog.getByRole('alert').locator('.box');
      await wrong.waitFor();
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        for (const [what, texts] of [
          ['a tag', page.locator('.tag > span:last-child')],
          ['a date tile', page.locator('.event-list-tile span')],
          ['what’s wrong with a form', wrong.locator('strong, p')],
        ]) {
          const all = [];
          for (const one of await texts.all())
            if ((await one.textContent()).trim()) all.push(await contrast(one));
          record(
            `the words on ${what} stand out from its fill on a ${colorScheme} page`,
            all.length > 0 && Math.min(...all) >= 4.5,
            `${all.length} of them, ${Math.min(...all).toFixed(2)} at the least`
          );
        }
      }
    },
    async spots(page, record) {
      const rows = list(page, 'Coming up').getByRole('listitem');
      record(
        'an open event says what is left',
        /12 spots left/.test(await rows.nth(1).innerText())
      );
      record(
        'a full one offers the waitlist',
        (await rows
          .nth(2)
          .getByRole('button', {
            name: 'Join the waitlist: Dye pots and wool, Saturday, January 16, 1 to 4 PM',
          })
          .count()) === 1
      );
      const shifts = list(page, 'Winter quilt show, Thursday').getByRole(
        'listitem'
      );
      record(
        'one spot is a spot',
        /1 spot left/.test(await shifts.first().innerText())
      );
      const full = await shifts.last().innerText();
      record(
        'a full shift with no waitlist says so, and has no button',
        /All filled/.test(full) &&
          /Full/.test(full) &&
          (await shifts.last().getByRole('button').count()) === 0
      );
      const card = list(page, 'As cards').getByRole('listitem').last();
      const bar = card.getByRole('progressbar');
      record(
        'a full event says Full on a list with no sign-up, in red',
        /^Full$/m.test(await card.innerText()) &&
          (await bar.evaluate(node => node.classList.contains('is-danger')))
      );
      const line = list(page, 'In short').getByRole('listitem').first();
      const edges = await line.evaluate(node => {
        const shown =
          node.closest('.event-list-line') ??
          node.querySelector('.event-list-line');
        shown.classList.add('is-selected');
        const edge = dir => {
          document.documentElement.dir = dir;
          const bar = document.defaultView.getComputedStyle(shown, '::before');
          return `${bar.left} ${bar.right}`;
        };
        return { ltr: edge('ltr'), rtl: edge('rtl') };
      });
      record(
        'the selected line is marked where the line starts, either way it reads',
        /^0px /.test(edges.ltr) && / 0px$/.test(edges.rtl),
        `${edges.ltr} / ${edges.rtl}`
      );
    },
    async signup(page, record) {
      record(
        "a sign-up button leaves a form that's round the list alone",
        await page
          .locator('.event-list-end button')
          .evaluateAll(all => all.every(one => one.type === 'button'))
      );
      await page
        .getByRole('button', {
          name: 'Sign up: Door, Thursday, December 17, 9:30 to 11:30 AM',
        })
        .click();
      const dialog = page.getByRole('dialog', { name: 'Sign up' });
      record(
        'the dialog names the event',
        /Door[\s\S]*Thursday, December 17[\s\S]*9:30 to 11:30 AM/.test(
          await dialog.innerText()
        )
      );
      const send = dialog.getByRole('button', { name: 'Sign me up' });
      for (const time of ['first', 'second']) {
        await send.click();
        const alert = dialog.getByRole('alert');
        await alert.waitFor();
        await page.waitForTimeout(100);
        record(
          `the ${time} empty send takes focus to what's wrong`,
          await alert.evaluate(node => node === document.activeElement)
        );
      }
      const box = await dialog.getByRole('alert').locator('.box').boundingBox();
      const label = await dialog
        .getByText('Your name', { exact: true })
        .boundingBox();
      record(
        'what’s wrong keeps clear of the first field',
        label.y - (box.y + box.height) >= 8,
        `${label.y - (box.y + box.height)}px`
      );
      const name = dialog.getByRole('textbox', { name: 'Your name' });
      await name.fill('Offline');
      await send.click();
      await dialog.getByText('That didn’t go through').waitFor();
      record(
        'a send that fails says so, and can be sent again',
        await send.isEnabled()
      );
      await name.fill('Wren');
      await page.keyboard.press('Enter');
      const thanks = page.getByRole('dialog', { name: /on the list/ });
      await thanks.waitFor();
      await page.waitForTimeout(100);
      record(
        'a good send, by Enter, thanks them, with focus on the thanks',
        /See you there, Wren/.test(
          await page.evaluate(() => document.activeElement.innerText)
        )
      );
      await thanks.getByRole('button', { name: 'Done' }).click();
      record(
        'and Done closes it',
        (await page.getByRole('dialog').count()) === 0
      );
    },
    async phone(page, record) {
      const row = list(page, 'Coming up').getByRole('listitem').nth(1);
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 900 });
        const wide = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        record(`nothing pans sideways at ${width}px`, wide <= 0, `${wide}px`);
        const tile = await row.locator('.event-list-tile').boundingBox();
        const beside = await row.locator('.event-list-words').boundingBox();
        record(
          `the title stays beside its date at ${width}px`,
          beside.x >= tile.x + tile.width
        );
      }
      const words = await row.locator('.event-list-words').boundingBox();
      const spots = await row.locator('.event-list-end').boundingBox();
      record(
        'the spots drop under the words',
        spots.y >= words.y + words.height
      );
    },
  };
  try {
    for (const name of scenarios) {
      const record = recorder(name);
      const page = await browser.newPage({
        viewport: { width: name === 'phone' ? 390 : 1280, height: 900 },
        locale: 'en-US',
        reducedMotion: 'reduce',
      });
      try {
        await page.goto(url);
        await list(page, 'Coming up').waitFor();
        await steps[name](page, record);
      } catch (error) {
        record('a step threw', false, String(error?.message ?? error));
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
