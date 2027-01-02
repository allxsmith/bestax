/**
 * Pegline in Chromium and WebKit, against a build of its project
 * (`browser-test back-office`): the line's figures are right and agree with the
 * other pages, a bill moves, a reminder goes, an order, an invoice, a count and
 * a claim go through to the line and the histories, only the paper prints, and
 * no page scrolls sideways.
 *
 * The runner hands in Playwright and the build, so this file imports nothing.
 */
/* global document, window */

const WIDTHS = [320, 390, 820, 1100, 1280, 1440];
const PAGES = [
  '/',
  '/stock',
  '/stock/hand',
  '/stock/coco',
  '/count',
  '/order',
  '/order/hand',
  '/order/coco',
  '/invoices',
  '/invoices?show=late',
  '/invoices/1042',
  '/invoices/1059',
  '/invoices/1059/edit',
  '/invoices/new',
  '/expenses',
  '/expenses?claim=92',
  '/claim',
  '/stock/nothing',
  '/nowhere',
];

async function open(browser, url, path = '/', options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    ...options,
  });
  const page = await context.newPage();
  await page.goto(`${url.replace(/\/$/, '')}${path}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}

/** Whether it holds within a few seconds. */
async function until(check) {
  for (let tries = 0; tries < 50; tries += 1) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}
const focused = locator =>
  until(() => locator.evaluate(node => node === document.activeElement));
const shows = locator =>
  locator.waitFor({ timeout: 5000 }).then(
    () => true,
    () => false
  );
const button = (within, name) =>
  within.getByRole('button', { name, exact: true });
const link = (within, name) => within.getByRole('link', { name, exact: true });
const main = page => page.getByRole('main');
const nav = page => page.getByRole('navigation', { name: 'Main' });
/** Moves between pages with the bar, so the morning isn't started over. */
const go = async (page, name) => {
  await nav(page)
    .getByRole('link', { name, exact: typeof name === 'string' })
    .click();
};
const title = async page =>
  (await page.getByRole('heading', { level: 1 }).innerText()).replace(
    /\s+/g,
    ' '
  );
/** What the pages said to screen readers last. */
const said = (page, text) =>
  until(async () =>
    (await page.getByRole('status').allInnerTexts()).some(each =>
      each.includes(text)
    )
  );

const label = (within, name) => within.getByLabel(name, { exact: true });
/** A line's paper or pole, by how its name starts. */
const onLine = (page, name) =>
  main(page)
    .getByRole('list', { name: 'What’s coming in and going out' })
    .getByRole(/ in on /.test(name.source) ? 'link' : 'button', { name });
/** Types over what a field has, the way a person does. */
async function retype(page, field, text) {
  await field.click();
  await page.keyboard.press('ControlOrMeta+a');
  await field.pressSequentially(text);
}

const SCENARIOS = {
  async 'every-page-keeps-its-width'({ browser, url, expect }) {
    for (const width of WIDTHS)
      for (const path of PAGES) {
        const page = await open(browser, url, path, {
          viewport: { width, height: 900 },
        });
        await page.waitForTimeout(200);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        const heads = await page.getByRole('heading', { level: 1 }).count();
        expect(
          `${path} fits ${width}, with one main heading`,
          over <= 0 && heads === 1,
          `over by ${over}, ${heads} headings`
        );
        await page.context().close();
      }
  },

  async 'the-line-adds-up'({ browser, url, expect }) {
    for (const width of [1440, 390]) {
      const page = await open(browser, url, '/', {
        viewport: { width, height: 900 },
      });
      expect(
        `${width}: the title says the day it runs short`,
        (await title(page)) === 'The line touches the ground on Monday the 18th'
      );
      expect(
        `${width}: and the words by how much`,
        await shows(
          main(page).getByText(
            'You’d be $517 short that day, if everyone pays when they should. $5,645 is already late.'
          )
        )
      );
      expect(
        `${width}: the paper that does it says so`,
        await shows(
          onLine(
            page,
            /^Corner Carton, boxes, \$540 out on Monday, October 18, \$517 short$/
          )
        )
      );
      expect(
        `${width}: money coming in links to its invoice`,
        (await onLine(page, /^Osmund Hotels, \$7,320 in on /).getAttribute(
          'href'
        )) === '/invoices/1055'
      );
      const order = await main(page)
        .getByRole('list', { name: 'What’s coming in and going out' })
        .getByRole('listitem')
        .evaluateAll(items =>
          items.map(item =>
            Number(
              item
                .querySelector('a, button')
                .getAttribute('aria-label')
                .match(/October (\d+)/)[1]
            )
          )
        );
      expect(
        `${width}: they’re in order of their days`,
        order.length === 15 &&
          order.every((day, at) => !at || day >= order[at - 1]),
        order.join()
      );
      await page.context().close();
    }
  },

  async 'papers-and-poles-stay-apart'({ browser, url, expect }) {
    for (const width of [1280, 1440]) {
      const page = await open(browser, url, '/', {
        viewport: { width, height: 900 },
      });
      // Two claims approved for a day money comes in put a paper by a pole.
      await go(page, 'Expenses');
      await button(main(page), 'Approve the three for the 20th').click();
      await go(page, 'The line');
      await onLine(page, /^Expense claims, \$210 out on /).waitFor();
      const hits = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.paper, .pole-words')].map(
          each => ({
            name: each.getAttribute('aria-label'),
            ...each.getBoundingClientRect().toJSON(),
          })
        );
        return boxes.flatMap((a, at) =>
          boxes
            .slice(at + 1)
            .filter(
              b =>
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3
            )
            .map(b => `${a.name} / ${b.name}`)
        );
      });
      expect(
        `${width}: nothing on the line covers anything else`,
        hits.length === 0,
        hits.join('; ')
      );
      await page.context().close();
    }
  },

  async 'a-bill-moves'({ browser, url, expect }) {
    const page = await open(browser, url);
    await button(main(page), 'Move it to the 21st').click();
    expect(
      'moving the bristle lifts the line',
      await until(
        async () =>
          (await title(page)) === 'The line stays off the ground all month'
      )
    );
    expect(
      'and it’s said with what that leaves',
      await said(page, 'Ridgeway Fibers is paid on Thursday the 21st')
    );
    expect(
      'the focus goes to the card, whose button has gone',
      await focused(
        main(page).getByRole('heading', { name: 'Nothing to lift' })
      )
    );
    expect(
      'the lowest day is the next one down',
      await shows(
        main(page).getByText(
          /^The lowest day is Monday the 25th, with \$233 left, if/
        )
      )
    );
    const paper = onLine(page, /^Ridgeway Fibers, \$4,260 out on /);
    await paper.focus();
    await page.keyboard.press('Enter');
    const day = label(page, 'Pay it on');
    expect('the paper opens by key', await shows(day));
    await day.selectOption('2027-10-14');
    await button(page, 'Move it').click();
    expect(
      'and goes back to its day',
      await until(async () => /^The line touches/.test(await title(page)))
    );
    expect('with the focus', await focused(paper));
    await onLine(page, /^Rent, /).click();
    expect(
      'a bill that can’t wait says so',
      await shows(page.getByText('It can’t wait any longer than that.'))
    );
    await page.context().close();
  },

  async 'two-bills-share-a-paper'({ browser, url, expect }) {
    const page = await open(browser, url);
    await onLine(page, /^Ridgeway Fibers, /).click();
    await label(page, 'Pay it on').selectOption('2027-10-15');
    await button(page, 'Move it').click();
    const both = onLine(
      page,
      /^Two bills: Ridgeway Fibers, Expense claims, \$4,872 out on Friday, October 15/
    );
    expect('two bills on one day are one paper', await shows(both));
    await both.click();
    expect(
      'which opens as both',
      (await shows(page.getByText('$4,260.00'))) &&
        (await shows(page.getByText('$612.40')))
    );
    await page.context().close();
  },

  async 'a-late-payer-is-reminded'({ browser, url, expect }) {
    const page = await open(browser, url);
    await link(main(page), 'Write the reminder').click();
    expect(
      'the invoice says what’s owed',
      await until(
        async () =>
          (await title(page)) === 'Copperwick Hardware owes you $4,380'
      )
    );
    const letter = label(page, 'The reminder to Ruth Ashdown');
    expect(
      'the letter is written',
      (await letter.inputValue()).includes(
        'Invoice 1042 for $4,380 was due on September 20. Could you pay it by Friday the 15th?'
      )
    );
    await letter.fill('');
    await button(main(page), 'Send it').click();
    expect(
      'an empty one doesn’t go',
      (await shows(page.getByText('Write something first'))) &&
        (await focused(letter))
    );
    await letter.fill('Hello Ruth, please pay 1042.');
    await button(main(page), 'Send it').click();
    expect(
      'a written one does, and is said',
      await said(page, 'The reminder went to Ruth Ashdown')
    );
    expect(
      'the card says so, with the focus',
      await focused(main(page).getByRole('heading', { name: 'Reminded today' }))
    );
    expect(
      'and it’s in the history',
      await shows(main(page).getByText('Reminder sent, Casey').first())
    );

    await button(main(page), 'It’s been paid').click();
    expect(
      'paying it changes the title',
      await until(
        async () =>
          (await title(page)) === 'Copperwick Hardware paid you $4,380'
      )
    );
    await go(page, 'The line');
    expect(
      'and the line has the money',
      (await shows(main(page).getByText('$15,020').first())) &&
        /^The line stays/.test(await title(page))
    );
    await go(page, 'Invoices');
    expect(
      'so less is owed',
      await until(async () => (await title(page)) === '$28,945 is owed to you')
    );
    await page.context().close();
  },

  async 'calling-is-written-down'({ browser, url, expect }) {
    const page = await open(browser, url, '/invoices/1047');
    await button(main(page), 'Call instead').click();
    expect(
      'the number is there, with the focus',
      await focused(link(main(page), '555-0117'))
    );
    await button(main(page), 'I called them').click();
    expect(
      'and the call is in the history',
      await shows(main(page).getByText('Called Marcus Teel, Casey'))
    );
    await page.context().close();
  },

  async 'only-the-paper-prints'({ browser, url, expect }) {
    const page = await open(browser, url, '/invoices/1042');
    await page.emulateMedia({ media: 'print' });
    const seen = await page.evaluate(() =>
      ['.site-head', '.sky', '.invoice-side', '.site-foot', '.sheet'].map(
        each => document.querySelector(each).getClientRects().length > 0
      )
    );
    expect(
      'the paper prints and the rest doesn’t',
      seen.join() === 'false,false,false,false,true',
      seen.join()
    );
    await page.context().close();
  },

  async 'an-invoice-is-written'({ browser, url, expect }) {
    const page = await open(browser, url, '/invoices/new');
    await button(main(page), 'Send it').click();
    expect(
      'an empty one says what it needs',
      (await shows(page.getByText('Pick who it’s for'))) &&
        (await shows(page.getByText('Pick what it is'))) &&
        (await focused(label(page, 'Who it’s for')))
    );
    await label(page, 'Who it’s for').selectOption('northey');
    await label(page, 'What, line one').selectOption('yard');
    expect(
      'picking a brush fills in its price',
      (await label(page, 'Each, $, line one').inputValue()) === '14.50'
    );
    await label(page, 'How many, line one').fill('10');
    const paper = main(page).getByRole('article', { name: 'What they’ll get' });
    expect(
      'the paper keeps up',
      await shows(paper.getByText('$145.00').last())
    );
    await button(main(page), 'Another line').click();
    expect(
      'a new line has the focus',
      await focused(label(page, 'What, line two'))
    );
    await label(page, 'What, line two').selectOption('hand');
    await label(page, 'How many, line two').fill('4');
    await label(page, 'Each, $, line two').fill('6.5');
    await button(main(page), 'Keep as a draft').click();
    expect(
      'it’s kept as a draft',
      await until(
        async () => (await title(page)) === 'Northey Boatyard, not sent yet'
      )
    );
    await link(main(page), 'Finish it').click();
    await label(page, 'How many, line two').waitFor();
    await button(main(page), 'Take out line two').click();
    expect(
      'a line comes out',
      await until(
        async () => (await label(page, 'What, line two').count()) === 0
      )
    );
    await button(main(page), 'Send it').click();
    expect(
      'and it’s sent',
      await until(
        async () => (await title(page)) === 'Northey Boatyard owes you $145'
      )
    );
    await go(page, 'Invoices');
    expect(
      'the list has it',
      await shows(
        main(page)
          .getByRole('row', { name: /^1060/ })
          .getByText('Not opened yet')
      )
    );
    await page.context().close();
  },

  async 'the-invoices-filter-and-sort'({ browser, url, expect }) {
    const page = await open(browser, url, '/invoices');
    const rows = main(page).getByRole('row');
    await button(main(page), 'Late 2').click();
    expect(
      'only the late ones are left',
      await until(async () => (await rows.count()) === 3)
    );
    expect('and the address has it', page.url().endsWith('?show=late'));
    await button(main(page), 'All 11').click();
    await main(page)
      .getByRole('button', { name: /^Amount/ })
      .click();
    expect(
      'a heading sorts them',
      await until(async () =>
        /\$(1,265|7,320)/.test(await rows.nth(1).innerText())
      )
    );
    await page.context().close();
  },

  async 'more-is-ordered'({ browser, url, expect }) {
    const page = await open(browser, url, '/stock');
    await link(main(page), 'Order boot brushes').click();
    expect(
      'the order says what it costs',
      await shows(main(page).getByText('$210.00'))
    );
    const day = name => main(page).getByRole('radio', { name });
    expect(
      'and what each day leaves',
      (await day(/October 18 ?\$727 short/).count()) === 1 &&
        (await day(/October 25 ?\$23 left/).count()) === 1 &&
        (await day(/October 27 ?\$6,928 left/).isChecked())
    );
    await label(page, 'Tax, or anything else they add').fill('lots');
    await button(main(page), 'Send the order').click();
    expect(
      'words aren’t an amount',
      await shows(page.getByText('Type an amount, or leave it empty'))
    );
    await label(page, 'Tax, or anything else they add').fill('12.50');
    expect(
      'what’s added is in the total',
      await shows(main(page).getByText('$222.50'))
    );
    await button(main(page), 'Send the order').click();
    expect(
      'the thing’s page has it on its way',
      (await until(async () => (await title(page)) === 'Boot brush')) &&
        (await shows(
          main(page).getByText('60 ordered from Tollgate Brushware, Casey')
        ))
    );
    await go(page, 'The line');
    expect(
      'and the line has the bill',
      await shows(
        onLine(
          page,
          /^Tollgate Brushware, boot brushes, \$223 out on Wednesday, October 27/
        )
      )
    );
    await go(page, 'Stock');
    await link(main(page), 'Make more of hand brushes').click();
    expect(
      'the workshop needs no paying',
      await shows(button(main(page), 'Ask the workshop'))
    );
    await page.context().close();
  },

  async 'the-first-short-day-is-named'({ browser, url, expect }) {
    const page = await open(browser, url, '/order/boot');
    await label(page, 'How many boot brushes').fill('300');
    await main(page)
      .getByText(/October 25/)
      .click();
    await button(main(page), 'Send the order').click();
    await until(async () => (await title(page)) === 'Boot brush');
    await go(page, 'The line');
    expect(
      'a later day that’s lower doesn’t take the headline',
      (await shows(
        main(page).getByText(
          /^You’d be \$517 short that day and \$[\d,]+ short on Monday the 25th, if/
        )
      )) &&
        (await title(page)) === 'The line touches the ground on Monday the 18th'
    );
    const flags = async () =>
      (await main(page).locator('.line-short').allInnerTexts()).join(', ');
    expect(
      'the line flags both days',
      await until(async () =>
        /^\$517 short, \$[\d,]+ short$/.test(await flags())
      )
    );
    // A day later there's only room for one.
    await onLine(page, / out on Monday, October 25, /).click();
    await label(page, 'Pay it on').selectOption('2027-10-19');
    await button(page, 'Move it').click();
    expect(
      'and close together, the flag is on the day the title names',
      (await shows(
        main(page).getByText(
          /^You’d be \$517 short that day and \$[\d,]+ short on Tuesday the 19th, if/
        )
      )) && (await flags()) === '$517 short'
    );
    await page.context().close();
  },

  async 'the-shelves-are-counted'({ browser, url, expect }) {
    const page = await open(browser, url, '/count', {
      viewport: { width: 390, height: 844 },
    });
    await button(main(page), 'That’s it, next shelf').click();
    expect(
      'nothing typed isn’t a count',
      await shows(
        page.getByText('Type how many are there, 0 if there are none')
      )
    );
    const many = label(page, 'How many dish brushes');
    await many.fill('100');
    await button(main(page), '+24, a box').click();
    await button(main(page), '+24, a box').click();
    await button(main(page), 'One more').click();
    await button(main(page), 'One fewer').click();
    expect('the buttons add up', (await many.inputValue()) === '148');
    await button(main(page), 'That’s it, next shelf').click();
    expect(
      'the next shelf has the focus',
      await focused(
        main(page).getByRole('heading', { name: 'Nail brush', exact: true })
      )
    );
    expect(
      'and the gaps are counted',
      await shows(
        main(page).getByText(/^Eleven missing so far, \$32\.90 at cost/)
      )
    );
    await label(page, 'How many nail brushes').fill('541');
    await button(main(page), 'That’s it, the last one').click();
    await main(page)
      .getByRole('heading', { name: 'Every shelf is counted' })
      .waitFor();
    await button(main(page), 'Finish the count').last().click();
    const dialog = page.getByRole('dialog', { name: 'Put the stock right' });
    await button(dialog, 'Put it right').click();
    const first = label(dialog, '2 house brooms missing');
    expect(
      'each gap needs a why',
      (await dialog.getByText('Say why, as best you know').count()) === 4 &&
        (await focused(first))
    );
    for (const [name, why] of [
      ['2 house brooms missing', 'Lent to the school'],
      ['7 hand brushes missing', 'Counted wrong in August'],
      ['2 dish brushes missing', 'Broken'],
      ['1 more nail brush', 'Found behind the crate'],
    ])
      await label(dialog, name).fill(why);
    await button(dialog, 'Put it right').click();
    await page.waitForURL(/\/stock$/);
    await link(main(page), 'Hand brush').click();
    expect(
      'the stock is put right, and its history says why',
      (await shows(main(page).getByText(/^29 left at B2/))) &&
        (await shows(
          main(page).getByText(
            'Counted: 29, 7 missing. Counted wrong in August, Casey'
          )
        ))
    );
    await page.context().close();
  },

  async 'claims-are-decided'({ browser, url, expect }) {
    const page = await open(browser, url, '/expenses');
    expect(
      'it opens on the first one that breaks a rule',
      await shows(
        main(page).getByText(
          'The limit is $140 a night, and this was $159. That’s $38 over for two nights.'
        )
      )
    );
    expect(
      'it says what paying it does',
      await shows(
        main(page).getByText(/you’d be \$295 short that day, so you can pay it/)
      )
    );
    await button(main(page), 'Split').click();
    expect(
      'splitting takes the focus',
      await focused(
        main(page).getByRole('heading', { name: 'Split it in two' })
      )
    );
    expect(
      'the rest is worked out',
      await shows(main(page).getByText('$38.00'))
    );
    const part = label(page, 'How much of it, up to the limit');
    await part.fill('400');
    const approve = main(page).getByRole('button', { name: /^Approve both/ });
    expect(
      'more than the claim can’t be split off',
      (await approve.getAttribute('aria-disabled')) === 'true' &&
        (await shows(main(page).getByText(/^Type an amount under \$318\.00/)))
    );
    await part.fill('280');
    await approve.click();
    expect(
      'the next claim takes the focus',
      await focused(main(page).getByRole('heading', { name: 'Van fuel' }))
    );

    await main(page)
      .getByRole('button', { name: /^Parking at the bank/ })
      .click();
    await button(main(page), 'Send back').click();
    const dialog = page.getByRole('dialog', { name: 'Send it back to Hugh' });
    await button(dialog, 'Send it back').click();
    expect(
      'sending it back needs a why',
      await focused(label(dialog, 'What should change?'))
    );
    await label(dialog, 'What should change?').fill('Ask the bank for a copy');
    await button(dialog, 'Send it back').click();
    expect('it’s said', await said(page, 'went back to Hugh'));
    await main(page)
      .getByRole('button', { name: /^Approve the three/ })
      .click();
    expect(
      'and the rest go together',
      await until(async () => (await title(page)) === 'No claims to approve')
    );
    await page.context().close();
  },

  async 'a-claim-is-made'({ browser, url, expect }) {
    const page = await open(browser, url, '/claim', {
      viewport: { width: 390, height: 844 },
    });
    await label(page, 'Who paid').selectOption('grant');
    await button(main(page), 'Send it to Casey').click();
    expect(
      'an empty one says what it needs',
      (await shows(page.getByText('Say what it was for'))) &&
        (await shows(page.getByText('Type an amount, like 18.50')))
    );
    await main(page)
      .locator('input[type="file"]')
      .setInputFiles({
        name: 'receipt.png',
        mimeType: 'image/png',
        buffer: Buffer.from('not read by the demo'),
      });
    expect(
      'a picture fills it in',
      (await until(
        async () =>
          (await label(page, 'What for').inputValue()) === 'Hotel, two nights'
      )) && (await label(page, 'How much, $').inputValue()) === '318.00'
    );
    expect('it’s said', await said(page, 'The receipt is read'));
    expect(
      'and the rule it breaks is named',
      await shows(main(page).getByText('$19 a night over the $140 limit'))
    );
    const when = label(page, 'When');
    for (const [day, why] of [
      ['10052027', 'That day hasn’t come yet'],
      ['09312027', 'Type the day on the receipt, like 10/04/2027'],
      ['09/30/0099', 'Type the day on the receipt, like 10/04/2027'],
    ]) {
      await retype(page, when, day);
      await page.keyboard.press('Tab');
      expect(
        `${day} is refused, and it’s said`,
        (await shows(main(page).getByText(why))) &&
          (await when.getAttribute('aria-invalid')) === 'true' &&
          (await said(page, why))
      );
      await button(main(page), 'Send it to Casey').click();
      expect('and the claim doesn’t go', await focused(when));
    }
    await button(main(page), 'Choose date').click();
    await page
      .getByRole('gridcell', { name: '27', exact: true })
      .first()
      .click();
    expect(
      'a day picked from the calendar clears that',
      await until(async () => !(await when.getAttribute('aria-invalid')))
    );
    await retype(page, when, '09302027');
    await page.keyboard.press('Tab');
    await button(main(page), 'Send it to Casey').click();
    await page.waitForURL(/\/expenses$/);
    expect(
      'the office has it to decide',
      await until(async () => /^Six claims/.test(await title(page)))
    );
    await main(page)
      .getByRole('button', { name: /^Hotel, two nights/ })
      .click();
    expect(
      'with the day that was typed',
      await shows(main(page).getByText('Grant Tibbs, travel, Sep 30'))
    );
    await page.context().close();
  },

  async 'your-own-claim-is-not-yours-to-approve'({ browser, url, expect }) {
    const page = await open(browser, url, '/claim');
    await label(page, 'What for').fill('Envelopes');
    await label(page, 'How much, $').fill('12');
    await label(page, 'Goes under').selectOption('Office');
    await button(main(page), 'Send it to Hugh').click();
    await main(page)
      .getByRole('button', { name: /^Envelopes/ })
      .click();
    expect(
      'it’s Hugh’s to decide',
      (await shows(main(page).getByText('It’s yours, so Hugh decides.'))) &&
        (await main(page)
          .getByRole('button', { name: /^Approve for/ })
          .count()) === 0
    );
    expect(
      'and the three others are still the only ones approved together',
      await shows(
        main(page).getByRole('button', { name: /^Approve the three/ })
      )
    );
    await page.context().close();
  },

  async 'a-large-claim-is-the-owners'({ browser, url, expect }) {
    const page = await open(browser, url, '/claim');
    await label(page, 'Who paid').selectOption('grant');
    await label(page, 'What for').fill('A lathe chuck');
    await label(page, 'How much, $').fill('$1,800');
    await label(page, 'Goes under').selectOption('Workshop');
    await button(main(page), 'Send it to Hugh').click();
    await main(page)
      .getByRole('button', { name: /^A lathe chuck/ })
      .click();
    expect(
      'Casey can’t approve it',
      (await shows(main(page).getByText('It’s over $500, so Hugh decides.'))) &&
        (await main(page)
          .getByRole('button', { name: /^Approve for/ })
          .count()) === 0
    );
    await page.context().close();
  },

  async 'a-very-large-order-stays-on-the-picture'({ browser, url, expect }) {
    const page = await open(browser, url, '/order/coco');
    await retype(
      page,
      main(page)
        .getByRole('spinbutton')
        .or(main(page).locator('input[inputmode]'))
        .first(),
      '1000'
    );
    await label(page, 'Tax, or anything else they add').fill('$1,200');
    expect(
      'a typed comma counts in the total',
      await shows(main(page).getByText('$1,200.00'))
    );
    await button(main(page), 'Send the order').click();
    await main(page)
      .getByText(/^1,?000 kg ordered/)
      .waitFor();
    await go(page, 'The line');
    await main(page).locator('.line').waitFor();
    const below = await page.evaluate(() => {
      const line = document.querySelector('.line').getBoundingClientRect();
      return [...document.querySelectorAll('.paper')].filter(
        paper => paper.getBoundingClientRect().bottom > line.bottom
      ).length;
    });
    expect('no paper hangs under it', below === 0, `${below} do`);
    await page.context().close();
  },

  async 'anything-can-be-found'({ browser, url, expect }) {
    const page = await open(browser, url);
    await page.keyboard.press('ControlOrMeta+k');
    await page.keyboard.type('osmund');
    await page.getByRole('option', { name: /^1055, Osmund Hotels/ }).waitFor();
    await page.getByRole('option', { name: /^1055, Osmund Hotels/ }).click();
    expect(
      'a name finds an invoice',
      await until(async () => /^Osmund Hotels owes/.test(await title(page)))
    );
    await page.context().close();
  },

  async 'a-slow-server'({ browser, url, expect }) {
    const page = await open(browser, url, '/invoices/1042');
    // Holds back every answer, until they're all let go.
    await page.evaluate(() => {
      window.held = [];
      window.holdService = () =>
        new Promise(resolve => window.held.push(resolve));
    });
    const call = button(main(page), 'Send it');
    await call.click();
    await call.click();
    await page.waitForTimeout(300);
    expect(
      'a reminder pressed twice goes once',
      (await page.evaluate(() => window.held.length)) === 1
    );
    await page.evaluate(() => {
      window.holdService = undefined;
      for (const go of window.held) go();
    });
    expect(
      'and is there once it lands',
      await shows(main(page).getByText('Reminded today'))
    );
    await page.context().close();
  },

  async 'no-network-is-said'({ browser, url, expect }) {
    // The stand-in service answers after a moment, and not without a network.
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.isOffline = true;
      const real = Object.getOwnPropertyDescriptor(
        Navigator.prototype,
        'onLine'
      );
      Object.defineProperty(Navigator.prototype, 'onLine', {
        get() {
          return window.isOffline ? false : real.get.call(this);
        },
      });
      const wait = window.setTimeout;
      window.held = [];
      window.setTimeout = (run, after, ...rest) =>
        after === 120 && window.held
          ? window.held.push(run)
          : wait(run, after, ...rest);
    });
    const letGo = () =>
      page.evaluate(() => {
        const held = window.held;
        window.held = null;
        for (const run of held) run();
      });
    const offline = isOffline =>
      page.evaluate(is => {
        window.isOffline = is;
      }, isOffline);

    await page.goto(url);
    expect(
      'while the office is on its way, something says so',
      await shows(main(page).getByLabel('Getting the office'))
    );
    await letGo();
    expect(
      'an office that can’t be reached says so',
      await until(
        async () =>
          (await page.getByRole('heading', { level: 1 }).count()) === 1 &&
          (await title(page)) === 'The office can’t be reached'
      )
    );
    await offline(false);
    await button(page, 'Try again').click();
    expect(
      'trying again brings it',
      await until(async () => /^The line touches/.test(await title(page)))
    );
    await offline(true);
    await button(main(page), 'Move it to the 21st').click();
    expect(
      'a change that fails says nothing has changed',
      await shows(page.getByText('That didn’t go through.'))
    );
    expect(
      'and the line is as it was',
      /^The line touches/.test(await title(page))
    );
    await go(page, 'Expenses');
    await link(main(page), 'Claim something back').click();
    await main(page)
      .locator('input[type="file"]')
      .setInputFiles({
        name: 'receipt.png',
        mimeType: 'image/png',
        buffer: Buffer.from('not read by the demo'),
      });
    expect(
      'a receipt that can’t be read leaves the form to fill in',
      (await shows(page.getByText(/^It couldn’t be read just now/))) &&
        (await label(page, 'What for').isVisible())
    );
    await page.context().close();
  },

  async 'the-phone-menu-goes-everywhere'({ browser, url, expect }) {
    const page = await open(browser, url, '/', {
      viewport: { width: 390, height: 844 },
    });
    await button(page, 'Menu').click();
    await link(
      page.getByRole('navigation', { name: 'Pages' }),
      'Stock'
    ).click();
    expect(
      'the menu goes to a page and closes',
      (await until(async () => /^Three things/.test(await title(page)))) &&
        (await until(
          async () =>
            !(await page.getByRole('navigation', { name: 'Pages' }).isVisible())
        ))
    );
    await page.context().close();
  },
};

export async function run({ playwright, url, scenarios, log }) {
  const results = [];
  const names = scenarios ?? Object.keys(SCENARIOS);
  for (const name of names)
    if (!SCENARIOS[name]) throw new Error(`There's no scenario "${name}"`);
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch();
    try {
      for (const name of names) {
        const expect = (step, ok, detail = '') => {
          results.push({
            scenario: name,
            step: `${engine}: ${step}`,
            ok,
            detail,
          });
          log(
            `${ok ? 'ok  ' : 'FAIL'} ${engine} ${name}: ${step}${ok || !detail ? '' : ` (${detail})`}`
          );
        };
        try {
          await SCENARIOS[name]({ browser, url, expect });
        } catch (error) {
          expect('runs to its end', false, error.message.split('\n')[0]);
        }
      }
    } finally {
      await browser.close();
    }
  }
  return results;
}
