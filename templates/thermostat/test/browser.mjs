/**
 * Thawmark's pages, against a build of the project, by
 * docs/scripts/part-browser-test.mjs (`browser-test thermostat`): a target is
 * held and let go, the roll is read and written on, the schedule changes by its
 * form and by a drag, the units reach every page, and no page runs past the
 * window. Chromium runs them all, and Safari's engine the ones a finger or the
 * focus can change.
 *
 * The README shows the whole of one card's file, so that's held to the file.
 *
 * The runner hands in Playwright and the build.
 */
/* global document */
import { readFileSync } from 'node:fs';

const PAGES = ['/', '/roll', '/energy', '/schedule', '/settings', '/nowhere'];

/** Whether `test` comes true within some seconds. */
async function comes(test, seconds = 6) {
  for (let tries = 0; tries < seconds * 10; tries += 1) {
    if (await test()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

async function open(browser, address, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  const page = await context.newPage();
  page.faults = [];
  page.on('pageerror', error => page.faults.push(error.message));
  await page.goto(address);
  await page.locator('#main').waitFor();
  return page;
}

const button = (page, name, options) =>
  page.getByRole('button', { name, exact: true, ...options });
const radio = (page, name) => page.getByRole('radio', { name, exact: true });
const words = page => page.locator('main').innerText();
const has = (page, text) =>
  comes(async () => (await words(page)).includes(text));
const hasNot = (page, text) =>
  comes(async () => !(await words(page)).includes(text));
const go = (page, name) =>
  page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name })
    .click();
const room = (page, name) => page.locator('.room').filter({ hasText: name });
/** A day's blocks, as a screen reader hears them. */
const blocks = (page, day) =>
  page.locator('.week-block').evaluateAll(
    (all, name) =>
      all
        .map(one => one.getAttribute('aria-label'))
        .filter(label => label.startsWith(name))
        .map(label => label.slice(name.length + 2)),
    day
  );

const SCENARIOS = {
  /** A press holds the target until the schedule's next change, and a press lets it go. */
  async target({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const target = page.getByRole('group', { name: 'Target', exact: true });
    const living = room(page, 'Living room');
    await button(target, 'One degree higher').click();
    await button(target, 'One degree higher').click();
    expect(
      'two presses raise it two degrees, and the heat comes on',
      (await comes(async () => (await target.innerText()).includes('70°'))) &&
        (await has(page, 'Heat on'))
    );
    expect(
      'the room says how long it’s held for',
      (await living.innerText()).includes('Held until 10 PM')
    );
    await radio(page, 'Hold').click();
    expect(
      'a hold with no end says so',
      await comes(async () =>
        (await living.innerText()).includes('Held until you end it')
      )
    );
    await page.reload();
    expect(
      'and is still there after a reload',
      await comes(async () => (await target.innerText()).includes('70°'))
    );
    await button(page, 'End hold').click();
    expect(
      'letting go puts the schedule’s target back',
      (await comes(async () => (await target.innerText()).includes('68°'))) &&
        (await living.innerText()).includes('Schedule, until 10 PM')
    );
    await button(target, 'One degree higher').click();
    await button(target, 'One degree lower').click();
    expect(
      'and so does setting what the schedule asks for anyway',
      await comes(async () =>
        (await living.innerText()).includes('Schedule, until 10 PM')
      )
    );
  },

  /** What the system does in each of its settings. */
  async system({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await radio(page, 'Auto').click();
    expect(
      'Auto says where it heats and where it cools',
      await has(page, 'Heats to 68°, cools over 72°.')
    );
    await radio(page, 'Off').click();
    expect(
      'Off says what it still does',
      await has(page, 'It still heats a room that falls to 55°.')
    );
    await radio(page, 'Cool').click();
    expect(
      'Cool cools a room over its target',
      (await has(page, 'Cooling on')) && (await has(page, 'With cooling'))
    );
  },

  /** The roll by the keyboard, by its spans, and written on. */
  async roll({ browser, app, expect }) {
    const page = await open(browser, `${app}/roll`);
    const reader = page.getByRole('slider').first();
    await reader.focus();
    await page.keyboard.press('Home');
    expect(
      'the first moment reads in words',
      await comes(async () =>
        /^Wed, Jan 13, 12:00 AM\. Inside \d+°, outside \d+°, target \d+°/.test(
          await reader.getAttribute('aria-valuetext')
        )
      ),
      { says: await reader.getAttribute('aria-valuetext') }
    );
    await page.keyboard.press('ArrowRight');
    expect(
      'and the next one is ten minutes on',
      await comes(async () =>
        (await reader.getAttribute('aria-valuetext')).includes('12:10 AM')
      )
    );
    await button(page, 'Write on it').click();
    const form = page.getByRole('dialog', { name: 'Write on the roll' });
    await button(form, 'Write it').click();
    expect(
      'nothing written is refused, with why',
      await comes(async () =>
        (await form.innerText()).includes('Write a word or two')
      )
    );
    await form.getByLabel('What happened').fill('Sister came to stay');
    await button(form, 'Write it').click();
    const mark = page.locator('.roll-words text', {
      hasText: 'Sister came to stay',
    });
    expect(
      'a note goes on the paper and in the list',
      (await comes(async () => (await mark.count()) === 1)) &&
        (await button(page, 'Rub out: Sister came to stay').count()) === 1
    );
    await button(page, 'Rub out: Sister came to stay').click();
    expect('and rubs out', await comes(async () => (await mark.count()) === 0));
    await button(page, 'The week before').click();
    expect(
      'the week before has its own days and notes',
      (await has(page, 'Jan 6 to Jan 12')) &&
        (await has(page, 'Back door open'))
    );
    await radio(page, 'Month').click();
    expect('and so has the month', await has(page, 'The house’s January'));
    const names = await page
      .locator('.roll tbody th')
      .evaluateAll(all => all.map(one => one.textContent));
    expect(
      'whose table names every day',
      names.includes('Jan 7') && new Set(names).size === names.length,
      { names }
    );
  },

  /** The words at a pen's dot hide none of its own line, at any width. */
  async pens({ browser, app, expect }) {
    for (const width of [390, 820, 1440]) {
      const page = await open(browser, `${app}/roll`, {
        viewport: { width, height: 1000 },
      });
      // A phone's strips of days end with no dot to name.
      for (const span of width < 500 ? ['Day'] : ['Day', 'Week', 'Month']) {
        await radio(page, span).click();
        await has(
          page,
          `The house’s ${span === 'Month' ? 'January' : span.toLowerCase()}`
        );
        await comes(
          async () => (await page.locator('.roll-pen-words').count()) === 2
        );
        const hidden = await page.evaluate(() =>
          ['inside', 'outside'].map(side => {
            const words = document
              .querySelector(`.roll-pen-words.is-${side}`)
              .getBBox();
            const line = document.querySelector(`path.roll-${side}`);
            let many = 0;
            for (let at = 0; at < line.getTotalLength(); at += 1) {
              const { x, y } = line.getPointAtLength(at);
              if (
                x > words.x &&
                x < words.x + words.width &&
                y > words.y + 2 &&
                y < words.y + words.height - 2
              )
                many += 1;
            }
            return many;
          })
        );
        expect(
          `at ${width}, the ${span.toLowerCase()}’s two pens have words clear of their lines`,
          hidden.every(many => many === 0),
          { hidden }
        );
        const ends = await page
          .locator('.roll-names')
          .first()
          .evaluate(names =>
            [...names.querySelectorAll('text[text-anchor]')].map(one => {
              const { x, width } = one.getBBox();
              return [x, x + width];
            })
          );
        expect(
          `at ${width}, no two words under the ${span.toLowerCase()} run together`,
          ends.length > 2 &&
            ends.every(([from], at) => !at || from > ends[at - 1][1]),
          { ends }
        );
      }
    }
  },

  /** A button that goes when it's pressed hands the focus on. */
  async focus({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const press = async what => {
      await what.focus();
      await page.keyboard.press('Enter');
    };
    const isOn = what =>
      comes(() => what.evaluate(one => one === document.activeElement));
    const target = page.getByRole('group', { name: 'Target', exact: true });
    await button(target, 'One degree higher').click();
    await press(button(page, 'End hold'));
    expect('ending the hold leaves it on the target', await isOn(target));
    const kitchen = page.getByRole('group', { name: 'Kitchen’s target' });
    await button(kitchen, 'One degree higher').click();
    await button(page, 'End hold: Kitchen').click();
    expect('a click on a room’s leaves it on the room’s', await isOn(kitchen));
    const lower = button(target, 'One degree lower');
    await lower.focus();
    for (let presses = 0; presses < 45; presses += 1)
      await page.keyboard.press('Enter');
    expect(
      'at the lowest it can be set, the button keeps it',
      (await lower.getAttribute('aria-disabled')) === 'true' &&
        (await isOn(lower))
    );

    await go(page, 'Schedule');
    const editor = page.locator('.editor');
    await button(editor, 'One degree lower').click();
    await press(button(editor, 'Save'));
    expect('saving a block leaves it on the editor', await isOn(editor));
    await press(button(editor, 'Remove'));
    expect('and so does removing one', await isOn(editor));
    const away = page.locator('.away');
    await press(button(away, 'Call it off'));
    expect('calling a trip off leaves it on the card', await isOn(away));

    await page.goto(`${app}/roll`);
    await button(page, 'The week before').click();
    await press(button(page, 'The week after'));
    expect(
      'coming back to this week leaves it on the week’s buttons',
      await isOn(page.getByRole('group', { name: 'Another week' }))
    );
    await button(page, 'Write on it').click();
    await page.getByLabel('What happened').fill('Sister came to stay');
    await button(page, 'Write it').click();
    await press(button(page, 'Rub out: Sister came to stay'));
    expect(
      'and rubbing out something written, on what’s left of it',
      await isOn(page.locator('.written'))
    );
  },

  /** A press on paper that runs past now reads the hour it's on, and none that's still to come. */
  async press({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    const box = await page.locator('.roll').first().boundingBox();
    const at = share => [box.x + box.width * share, box.y + box.height / 2];
    await page.mouse.click(...at(0.25));
    expect(
      'a quarter along the day is six in the morning',
      await comes(async () =>
        (await page.locator('.roll-reading').innerText()).includes('6:00 AM')
      )
    );
    await page.mouse.click(...at(0.95));
    expect(
      'and the night still to come has nothing to read',
      await comes(
        async () => (await page.locator('.roll-reading').count()) === 0
      )
    );
  },

  /** The month's sums agree with each other, and the one before has its own. */
  async energy({ browser, app, expect }) {
    const page = await open(browser, `${app}/energy`);
    const first = await page.locator('h1').innerText();
    const [, , more] = first.match(/\$(\d+) so far, \$(\d+) more/) ?? [];
    expect(
      'the heading and the reasons come to the same',
      Boolean(more) && (await has(page, `Where the extra $${more} came from`)),
      { first }
    );
    const choice = page.getByLabel('Month', { exact: true });
    const months = await choice
      .locator('option')
      .evaluateAll(all => all.map(one => one.value));
    expect('there are months to pick from', months.length > 1, { months });
    const names = [];
    for (const value of months) {
      await choice.selectOption(value);
      const card = page
        .locator('.box')
        .filter({ has: page.getByText(/^Where the .*\$|^What moved/) });
      const figures = async () =>
        (await card.locator('.bar-label').allTextContents()).map(one =>
          Number(one.replace('−', '-').replace(/[+$,]/g, ''))
        );
      const name = (await page.locator('h1').innerText()).split(' ')[0];
      names.push(name);
      const heading = await page.locator('h1').innerText();
      const [cost = 0, more = 0] = [...heading.matchAll(/\$([\d,]+)/g)].map(
        ([, one]) => Number(one.replaceAll(',', ''))
      );
      const way = heading.includes(' less than ') ? -1 : 1;
      const addsUp = all => {
        const last = all.at(-1);
        const sum = all.slice(0, -1).reduce((one, two) => one + two, 0);
        return (
          all.length > 2 &&
          sum === last &&
          last === cost &&
          last - all[0] === way * more &&
          !all.slice(1, -1).includes(0)
        );
      };
      expect(
        `${name}’s steps add up to its last bar, and to its heading`,
        await comes(async () => addsUp(await figures())),
        { heading, figures: await figures() }
      );
    }
    expect(
      'and each pick was another month',
      new Set(names).size === months.length,
      { names }
    );
    await choice.selectOption(months[0]);
    await button(page, 'The month before').click();
    expect(
      'December is beside November',
      await comes(async () =>
        /^December cost \$\d+, \$\d+ more than November$/.test(
          await page.locator('h1').innerText()
        )
      ),
      { heading: await page.locator('h1').innerText() }
    );
    await page.getByLabel('Month', { exact: true }).selectOption('2026-10');
    expect('November can be picked', await has(page, 'Every hour of November'));
    expect(
      'and there’s nothing before the first readings',
      await button(page, 'The month before').isDisabled()
    );
  },

  /** A block changes on every day that has it, and Undo takes it back. */
  async schedule({ browser, app, expect }) {
    const page = await open(browser, `${app}/schedule`);
    const editor = page.locator('.editor');
    expect(
      'the block now is in is the one picked',
      (await editor.innerText()).startsWith('Evening')
    );
    await button(editor, 'One degree lower').click();
    await editor.getByLabel('Starts').fill('5:15 PM');
    await editor.getByLabel('Starts').press('Tab');
    await button(editor, 'Save').click();
    const evening = 'Evening, 67°, 5:15 PM to 10:00 PM';
    expect(
      'it changes on the five days that have it, and no others',
      (await comes(async () =>
        (await blocks(page, 'Friday')).includes(evening)
      )) &&
        (await blocks(page, 'Monday')).includes(evening) &&
        (await blocks(page, 'Saturday')).length === 3,
      { friday: await blocks(page, 'Friday') }
    );
    expect(
      'and the block before it runs on to meet it',
      (await blocks(page, 'Tuesday')).includes('Day, 65°, 8:30 AM to 5:15 PM')
    );
    await button(editor, 'One degree lower').click();
    await button(editor, 'Save').click();
    await comes(async () =>
      (await blocks(page, 'Friday')).some(one => one.includes('66°'))
    );
    expect(
      'a second change leaves one Undo, its own',
      (await button(page, 'Undo').count()) === 1
    );
    await button(page, 'Undo').click();
    expect(
      'which takes back that one alone',
      await comes(async () => (await blocks(page, 'Friday')).includes(evening))
    );
    await button(editor, 'One degree higher').click();
    await editor.getByLabel('Starts').fill('4:30 PM');
    await editor.getByLabel('Starts').press('Tab');
    await button(editor, 'Save').click();
    expect(
      'and it can be set as it was',
      await comes(async () =>
        (await blocks(page, 'Friday')).includes(
          'Evening, 68°, 4:30 PM to 10:00 PM'
        )
      )
    );
    await editor.getByLabel('Ends').fill('3:00 PM');
    await editor.getByLabel('Ends').press('Tab');
    await button(editor, 'Save').click();
    expect(
      'a block that ends before it starts is refused, with why',
      await comes(async () =>
        (await editor.innerText()).includes(
          'This has to be later than when it starts'
        )
      )
    );
    await page.getByRole('button', { name: /^Monday, Morning/ }).click();
    await button(editor, 'Remove').click();
    expect(
      'one that’s removed gives its hours to the one before it',
      await comes(async () =>
        (await blocks(page, 'Monday')).includes(
          'Night, 62°, 12:00 AM to 8:30 AM'
        )
      ),
      { monday: await blocks(page, 'Monday') }
    );
  },

  /** An edge drags by the quarter hour, on its own day alone. */
  async drag({ browser, app, expect }) {
    const page = await open(browser, `${app}/schedule`);
    const row = page.locator('.week-row').nth(2);
    const edge = row.locator('.week-edge').last();
    const from = await edge.boundingBox();
    const { width } = await row.boundingBox();
    const y = from.y + from.height / 2;
    const x = from.x + from.width / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - (width / 24) * 2, y, { steps: 8 });
    expect(
      'it says the time it’s at as it goes',
      await comes(
        async () => (await page.locator('.week-time').innerText()) === '8:00 PM'
      )
    );
    await page.mouse.up();
    expect(
      'and that day’s evening ends there',
      (await comes(async () =>
        (await blocks(page, 'Wednesday')).includes(
          'Evening, 68°, 4:30 PM to 8:00 PM'
        )
      )) &&
        (await blocks(page, 'Thursday')).includes(
          'Evening, 68°, 4:30 PM to 10:00 PM'
        ),
      { wednesday: await blocks(page, 'Wednesday') }
    );
  },

  /** A day copied, a block laid over it, and a trip called off. */
  async days({ browser, app, expect }) {
    const page = await open(browser, `${app}/schedule`);
    await button(page, 'Copy a day').click();
    const copy = page.getByRole('dialog', { name: 'Copy a day' });
    await button(copy, 'Copy it').click();
    expect(
      'a copy to nowhere is refused',
      await comes(async () =>
        (await copy.innerText()).includes('Pick a day to copy it to')
      )
    );
    await button(copy, 'Sunday').click();
    await button(copy, 'Copy it').click();
    expect(
      'Tuesday goes onto Sunday',
      await comes(async () => (await blocks(page, 'Sunday')).length === 5)
    );
    await button(page, 'Add a block').click();
    const add = page.getByRole('dialog', { name: 'Add a block' });
    await button(add, 'One degree higher').click();
    await button(add, 'Sunday').click();
    await button(add, 'Add it').click();
    expect(
      'and a block goes over its middle',
      await comes(async () =>
        (await blocks(page, 'Sunday')).includes('Day, 69°, 12:00 PM to 1:00 PM')
      ),
      { sunday: await blocks(page, 'Sunday') }
    );
    await button(page, 'Call it off').click();
    await go(page, 'Now');
    expect('a trip called off isn’t coming up', await hasNot(page, 'Away'));
  },

  /** The units, the clock, the price and a name reach the rest of the app. */
  async settings({ browser, app, expect }) {
    const page = await open(browser, `${app}/settings`);
    await radio(page, '°C').click();
    await radio(page, '24 hour').click();
    await button(page, 'I changed it').click();
    expect(
      'a new filter is counted from today',
      await has(page, 'Due April 19')
    );
    await button(page, 'Undo').click();
    expect('and Undo has the old date', await has(page, 'Due February 18'));
    await button(page, 'Change: Workroom').click();
    const form = page.getByRole('dialog', { name: 'Workroom' });
    await form.getByLabel('Name').fill('Studio');
    await button(form, 'Save').click();
    await go(page, 'Now');
    await page.locator('.reading').waitFor();
    const shown = await words(page);
    expect(
      'the thermostat speaks °C on a 24 hour clock',
      shown.includes('20°') &&
        shown.includes('22:00') &&
        !shown.includes('68°'),
      { shown: shown.slice(0, 300) }
    );
    expect('and knows the room’s new name', shown.includes('Studio'));
    const target = page.getByRole('group', { name: 'Target', exact: true });
    await button(target, 'One degree higher').click();
    expect(
      'a press is a whole degree of it',
      await comes(async () => (await target.innerText()).includes('21°'))
    );
    const studio = page.getByRole('group', { name: 'Studio’s target' });
    await button(studio, 'One degree higher').click();
    await button(studio, 'One degree lower').click();
    expect(
      'and up and back down leaves no hold',
      await comes(
        async () => !(await room(page, 'Studio').innerText()).includes('Held')
      )
    );
  },

  /** A room under the schedule says by how much, and its two temperatures agree in either unit. */
  async under({ browser, app, expect }) {
    const page = await open(browser, `${app}/schedule`);
    const editor = page.locator('.editor');
    for (let press = 0; press < 6; press += 1)
      await button(editor, 'One degree lower').click();
    await button(editor, 'Save').click();
    await comes(async () =>
      (await blocks(page, 'Tuesday')).some(one =>
        one.startsWith('Evening, 62°')
      )
    );
    await go(page, 'Settings');
    await button(page, 'Change: Workroom').click();
    const form = page.getByRole('dialog', { name: 'Workroom' });
    await form.getByLabel('Kept at').selectOption('-4');
    await button(form, 'Save').click();
    const agree = async () => {
      const of = async name =>
        Number.parseInt(
          await page
            .getByRole('group', { name: `${name}’s target` })
            .innerText(),
          10
        );
      const said = (await room(page, 'Workroom').innerText()).match(
        /(\d+)° under the schedule/
      );
      return {
        said: Number(said?.[1]),
        kitchen: await of('Kitchen'),
        workroom: await of('Workroom'),
      };
    };
    for (const unit of ['°F', '°C']) {
      await go(page, 'Settings');
      await radio(page, unit).click();
      await go(page, 'Now');
      await page.locator('.reading').waitFor();
      const found = await agree();
      expect(
        `in ${unit}, the schedule’s target less the room’s is what it says`,
        found.said > 0 && found.kitchen - found.workroom === found.said,
        found
      );
    }
  },

  /** A card goes on the board from the picker, and stays. */
  async board({ browser, app, expect }) {
    const page = await open(browser, `${app}/`);
    await button(page, 'Arrange').click();
    await button(page, 'Add Coldest hour').click();
    await button(page, 'Done').click();
    const card = page.getByRole('heading', { name: 'Coldest hour' });
    expect(
      'a card from the picker is on the board',
      await comes(async () => (await card.count()) === 1)
    );
    await page.reload();
    expect(
      'and there again after a reload',
      await comes(async () => (await card.count()) === 1)
    );
  },

  /** The thermostat under a thumb. */
  async phone({ browser, app, expect }) {
    const page = await open(browser, `${app}/`, {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const target = page.getByRole('group', { name: 'Target', exact: true });
    await button(target, 'One degree lower').tap();
    expect(
      'a tap lowers the target',
      await comes(async () => (await target.innerText()).includes('67°'))
    );
    await page
      .getByRole('navigation', { name: 'Pages' })
      .getByRole('link', { name: 'Schedule' })
      .tap();
    await page.getByRole('button', { name: /^Saturday, Day/ }).tap();
    const editor = page.locator('.editor');
    expect(
      'a block’s editor is brought up under it',
      await comes(async () => {
        const box = await editor.boundingBox();
        return box.y < 700 && (await editor.innerText()).includes('Saturday');
      }),
      await editor.boundingBox()
    );
  },

  /** No page runs past the window or throws, at any width. */
  async widths({ browser, app, expect }) {
    for (const width of [320, 390, 820, 1440]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      for (const address of PAGES) {
        const page = await context.newPage();
        const faults = [];
        page.on('pageerror', error => faults.push(error.message));
        await page.goto(`${app}${address}`);
        await page.locator('h1').first().waitFor();
        const over = await page.evaluate(
          () =>
            document.scrollingElement.scrollWidth -
            document.scrollingElement.clientWidth
        );
        expect(
          `${address} fits ${width}px and throws nothing`,
          over <= 0 && !faults.length,
          { over, faults }
        );
        await page.close();
      }
      await context.close();
    }
  },

  /** The README's card is the file itself. */
  async readme({ expect }) {
    const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
    expect(
      'the card the README walks through is the one the app runs',
      read('../README.md').includes(
        `\`\`\`tsx\n${read('../src/widgets/coldestHour.tsx')}\`\`\``
      )
    );
  },
};

/** What a finger, the focus or a drawing can change between engines. */
const IN_WEBKIT = [
  'target',
  'roll',
  'pens',
  'focus',
  'press',
  'schedule',
  'drag',
  'phone',
];

export async function run({
  playwright,
  url,
  scenarios = [],
  log = console.log,
}) {
  const results = [];
  const app = url.replace(/\/$/, '');
  const asked = Object.keys(SCENARIOS).filter(
    name => !scenarios.length || scenarios.includes(name)
  );
  for (const engine of ['chromium', 'webkit']) {
    const names = asked.filter(
      name => engine === 'chromium' || IN_WEBKIT.includes(name)
    );
    if (!names.length) continue;
    const browser = await playwright[engine].launch();
    try {
      for (const name of names) {
        const scenario = `${name}, ${engine}`;
        const expect = (step, ok, seen) => {
          const detail = ok || !seen ? '' : JSON.stringify(seen);
          results.push({ scenario, step, ok, detail });
          log(
            `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
          );
        };
        try {
          await SCENARIOS[name]({ browser, app, expect });
        } catch (error) {
          expect('a step threw', false, { error: String(error) });
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
