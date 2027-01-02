import type {
  Agent,
  Day,
  Lever,
  LogEntry,
  Question,
  Reach,
  Run,
  Setup,
  Step,
  Weekday,
} from '../agents';
import { at, clockAm, money } from '../write';

/**
 * Marlpit Seeds, an invented shop that sells seeds by mail, and its ten
 * agents on the morning of Tuesday, March 9, 2027.
 */

export const TODAY = '2027-03-09';
export const NOW = at(10, 24);

const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const lever =
  (kind: Lever['kind']) =>
  (
    id: string,
    name: string,
    reach: Reach,
    tool?: string,
    more: Pick<Lever, 'alone' | 'lastWeek'> = {}
  ): Lever => ({ id, name, reach, kind, ...(tool ? { tool } : {}), ...more });
const words = lever('words');
const pays = lever('money');
const other = lever('other');

const LIMITS = { asksAfterThree: true, handsOver: true };

const step = (
  from: number,
  to: number,
  what: string,
  tool: string,
  note: string,
  cost: number,
  title: string,
  lines: string[]
): Step => ({
  from,
  to,
  what,
  tool,
  note,
  cost,
  output: { title, lines: lines.map(text => ({ text })) },
});

/** What the shop's tests print when the checkout total is off. */
const tests = (minutes: number): Step['output'] => ({
  title: 'What the tests said',
  isCode: true,
  lines: [
    { text: `Ran 64 tests in ${minutes} min` },
    { text: '' },
    { text: 'pass  63', tone: 'good' },
    { text: 'fail   1  checkout total', tone: 'bad' },
    { text: '' },
    { text: '  expected  $41.00', tone: 'bad' },
    { text: '  got       $40.99', tone: 'bad' },
    { text: '' },
    { text: '  3 packets at $12.33, plus $4.01 post', tone: 'bad' },
  ],
});

const testRun = (
  from: number,
  to: number,
  what: string,
  note: string
): Step => ({
  from,
  to,
  what,
  tool: 'Tests',
  note,
  cost: 6,
  failed: true,
  output: tests(to - from),
});

const TRAYS = { count: 12, each: 720 };
const REFUND = TRAYS.count * TRAYS.each;

const PRICES: [string, number, number][] = [
  ['Onion sets, 250 g', 420, 460],
  ['Garlic bulbs, pack of 3', 540, 575],
  ['Shallot sets, 250 g', 395, 425],
  ['Seed potatoes, tray', 720, 750],
  ['Broad bean, 60 seeds', 310, 330],
  ['Runner bean, 45 seeds', 325, 345],
  ['Early pea, 300 seeds', 295, 315],
  ['Sweetcorn, 40 seeds', 280, 295],
  ['Courgette, 15 seeds', 265, 280],
  ['Winter squash, 12 seeds', 275, 290],
  ['Leek, 350 seeds', 210, 220],
  ['Beetroot, 250 seeds', 205, 215],
  ['Chard, 120 seeds', 205, 215],
  ['Spinach, 400 seeds', 200, 210],
];

const BILLS: [string, number][] = [
  ['Thornley Sacks, 4,000 paper sacks', 120400],
  ['Ostler Farm Seed, beetroot and kale', 69840],
  ['Pell & Rudd Labels, 9,000 labels', 41600],
];
const BILLS_TOTAL = BILLS.reduce((total, [, cents]) => total + cents, 0);

const PEAS = { packets: 600, each: 42 };

/** What each agent asks, or expects to. */
const QUESTIONS: Record<string, Question> = {
  website: {
    at: at(10, 5),
    ask: 'The same test failed three times',
    short: 'Test failed 3 times',
    why: 'It tried three times and the checkout total test still fails, with or without its own change.',
    lead: 'It was adding frost dates to the seed pages. The change works, and a test it has nothing to do with is in the way.',
    left: [
      {
        kind: 'letter',
        title: 'What it was asked for',
        text: 'Could every seed page show the last frost date for where the customer lives? People keep writing in to ask whether it’s too early to sow.',
        note: 'Sol Brightwater, Monday, March 8, 3:40 PM',
      },
    ],
    right: [
      {
        kind: 'checks',
        title: 'What it checked',
        items: [
          'The frost date shows on all 212 seed pages',
          'The other 63 tests pass',
          'The test fails without its change too',
          'The live site hasn’t been touched',
        ],
      },
    ],
    yes: { full: 'Skip that test', short: 'Skip that test' },
    no: { full: 'Stop the run', short: 'Stop the run' },
    ways: [
      {
        say: 'yes',
        title: 'Skip that test and finish',
        about: 'About 10 more minutes. The test stays on your list.',
        button: 'Skip the test and carry on',
      },
      {
        say: 'fix',
        title: 'Fix the rounding first',
        about: 'A new job, before this one carries on.',
        button: 'Fix the rounding first',
      },
      {
        say: 'tell',
        title: 'Tell it something',
        about: 'It reads your note, then tries again from step 5.',
        button: 'Send it your note',
      },
      {
        say: 'no',
        title: 'Stop and throw the change away',
        about: 'The live site was never touched.',
        button: 'Stop and throw it away',
      },
    ],
  },
  refunds: {
    at: at(10, 12),
    ask: `Refund ${money(REFUND)} to Orla Finnerty?`,
    short: `Refund ${money(REFUND)}?`,
    why: `${TRAYS.count} trays of seed potatoes arrived frosted. Over $50 is yours to decide.`,
    lead: 'Anything over $50 is yours to decide. Seven more requests are waiting behind this one.',
    left: [
      {
        kind: 'letter',
        title: 'What she wrote',
        text: 'The seed potatoes came this morning and every tray is soft and black inside. I think they froze on the way. I’d rather have the money back than more potatoes, it’s too late to chit them now.',
        note: 'Monday, March 8, 4:12 PM, with 2 pictures',
      },
      {
        kind: 'checks',
        title: 'What it checked',
        items: [
          'The order is hers, and it was paid in full',
          'It was delivered March 8 after two nights at 19°F',
          'Two other orders on that van froze too',
          'She hasn’t asked for a refund before',
        ],
      },
    ],
    right: [
      {
        kind: 'sum',
        title: 'The money',
        rows: [
          {
            label: `Seed potatoes, ${TRAYS.count} trays at ${money(TRAYS.each)}`,
            cents: REFUND,
          },
          { label: 'Delivery, which was free', cents: 0 },
        ],
        total: 'Goes back to her card',
      },
      {
        kind: 'draft',
        title: 'What it will send',
        text: 'Hello Orla, I’m sorry your potatoes froze on the way. I’ve sent {amount} back to your card, and it should be there in a few days. No need to return anything.',
      },
    ],
    yes: { full: 'Yes, refund {amount}', short: 'Yes, refund' },
    no: { full: 'No refund', short: 'No' },
    amount: REFUND,
  },
  prices: {
    at: at(10, 19),
    ask: `Raise ${PRICES.length} prices from Monday?`,
    short: `Raise ${PRICES.length} prices?`,
    why: 'Supplier costs went up about 6%. The biggest change is onion sets, $4.20 to $4.60.',
    lead: 'It always asks before a price changes. The shop would show the new ones from Monday, March 15.',
    left: [
      {
        kind: 'list',
        title: 'What would change',
        rows: PRICES.map(([label, before, after]) => ({
          label,
          value: `${money(before)} to ${money(after)}`,
        })),
      },
    ],
    right: [
      {
        kind: 'checks',
        title: 'What it checked',
        items: [
          'Two suppliers raised their prices on March 1',
          'The other 198 products cost what they did',
          'No price goes up by more than 40 cents',
          'Orders already placed keep the old price',
        ],
      },
    ],
    yes: { full: 'Yes, from Monday', short: 'Yes, Monday' },
    no: { full: 'No, leave them', short: 'No' },
  },
  bills: {
    at: at(10, 52),
    ask: `Pay three bills, ${money(BILLS_TOTAL)}?`,
    ahead: `Pay three bills, ${money(BILLS_TOTAL)}`,
    short: 'Pay 3 bills',
    why: 'They match what arrived, and all three are due this week.',
    lead: 'Matching is its job and paying is yours. It expects to get to these when it has matched the last four.',
    left: [
      {
        kind: 'sum',
        title: 'The money',
        rows: BILLS.map(([label, cents]) => ({ label, cents })),
        total: 'Leaves the shop’s account',
      },
    ],
    right: [
      {
        kind: 'checks',
        title: 'What it checked',
        items: [
          'Everything on them was signed for at the door',
          'The prices are the ones you agreed',
          'None of the three has been paid before',
          'The bank details haven’t changed',
        ],
      },
    ],
    yes: { full: 'Yes, pay all three', short: 'Yes, pay' },
    no: { full: 'Don’t pay them', short: 'No' },
  },
  newsletter: {
    at: at(11, 20),
    ask: 'Send the letter to 4,812 people?',
    ahead: 'Send the letter to 4,812 people',
    short: 'Send to 4,812 people',
    why: 'It goes out on Wednesday morning once you’ve read it.',
    lead: 'It writes and you send. This is the second draft as it stands, and it may still change a word or two.',
    left: [
      {
        kind: 'draft',
        title: 'What it will send',
        text: 'It’s nearly pea time. If your soil is no longer cold to sit on, it’s warm enough to sow. This week: early peas, how deep to plant onion sets, and what to do with potatoes that have started to sprout.',
      },
    ],
    right: [
      {
        kind: 'checks',
        title: 'What it checked',
        items: [
          'Everyone on the list asked to be on it',
          'All three links open the right page',
          'Early peas are in stock',
          'The dates match the planting calendar',
        ],
      },
    ],
    yes: { full: 'Yes, send it', short: 'Yes, send' },
    no: { full: 'Don’t send it', short: 'No' },
  },
  stock: {
    at: at(11, 45),
    ask: `Order ${PEAS.packets} packets of early peas?`,
    ahead: `Order ${PEAS.packets} packets of early peas`,
    short: `Order ${PEAS.packets} packets`,
    why: 'Forty are left, and about ninety go out a week in March.',
    lead: 'Orders over $200 are yours to decide. It will have counted every shelf by the time it asks.',
    left: [
      {
        kind: 'sum',
        title: 'The money',
        rows: [
          {
            label: `Early peas, ${PEAS.packets} packets at ${money(PEAS.each)}`,
            cents: PEAS.packets * PEAS.each,
          },
          { label: 'Delivery', cents: 0 },
        ],
        total: 'Goes on the Ostler Farm Seed account',
      },
    ],
    right: [
      {
        kind: 'checks',
        title: 'What it checked',
        items: [
          'Forty packets are left on shelf 12',
          'Last March 380 were sold in four weeks',
          'Ostler can deliver on Thursday',
          'This seed keeps for three years',
        ],
      },
    ],
    yes: { full: 'Yes, order them', short: 'Yes, order' },
    no: { full: 'Don’t order', short: 'No' },
  },
};

const RUNS: Run[] = [
  {
    agentId: 'website',
    title: 'Stuck on a test it didn’t break',
    lead: 'It was adding frost dates to the seed pages. The checkout total test fails with its change and without it, so it stopped after three tries.',
    thinks:
      'the total is rounded before delivery is added. That was there before this run, so fixing it is a separate job.',
    steps: [
      step(
        at(9, 2),
        at(9, 6),
        'Read the request',
        'Requests',
        'Show the frost date on every seed page',
        4,
        'What it read',
        [
          'From Sol Brightwater: could every seed page show the last frost date for where the customer lives?',
        ]
      ),
      step(
        at(9, 6),
        at(9, 15),
        'Found the seed page in the shop’s code',
        'Code',
        '3 files read',
        11,
        'What it read',
        ['seed-page', 'planting-calendar', 'delivery-address']
      ),
      step(
        at(9, 15),
        at(9, 31),
        'Added the frost date',
        'Code',
        '2 files changed, on a copy',
        48,
        'What it changed',
        [
          'The seed page shows the last frost date under the sowing months.',
          'The planting calendar gives a date for each postcode.',
        ]
      ),
      testRun(
        at(9, 31),
        at(9, 38),
        'Ran the shop’s tests',
        '1 of 64 failed: checkout total'
      ),
      step(
        at(9, 38),
        at(9, 47),
        'Changed how the date is worked out',
        'Code',
        '1 file changed',
        31,
        'What it changed',
        ['The date comes from the delivery address, not from the last order.']
      ),
      testRun(
        at(9, 47),
        at(9, 54),
        'Ran the tests again',
        'The same one failed'
      ),
      step(
        at(9, 54),
        at(9, 59),
        'Put its own change back to rule it out',
        'Code',
        '1 file changed',
        22,
        'What it changed',
        ['The copy of the site, back to how it was at 9:15.']
      ),
      testRun(
        at(9, 59),
        at(10, 5),
        'Ran the tests a third time',
        'Still fails, so it isn’t this change'
      ),
    ],
  },
  {
    agentId: 'refunds',
    title: 'Waiting on a refund over $50',
    lead: 'It has answered 30 of this morning’s 38 requests by itself. Number 31 is more than it may pay without you.',
    steps: [
      step(
        at(9),
        at(9, 6),
        'Opened the morning’s requests',
        'Mail',
        '38 requests',
        12,
        'What it read',
        ['38 letters since Monday at 5 PM. Twelve came with pictures.']
      ),
      step(
        at(9, 6),
        at(9, 31),
        'Looked up the orders',
        'Shop orders',
        '38 orders found',
        74,
        'What it found',
        ['37 orders were paid in full.', 'One came from a closed account.']
      ),
      step(
        at(9, 31),
        at(10, 9),
        'Answered 30 requests',
        'Mail',
        '$62.00 was the most, with your yes',
        116,
        'What it did',
        [
          '24 refunds under $50, paid alone.',
          'One of $62.00, which you allowed.',
          'One of $240.00, which you turned down.',
          'Four that needed a new packet, not money.',
        ]
      ),
      step(
        at(10, 9),
        at(10, 12),
        'Checked Orla Finnerty’s order',
        'Shop orders',
        '12 trays, delivered frosted',
        12,
        'What it found',
        [
          'Twelve trays of seed potatoes, $86.40, delivered on March 8.',
          'The van sat out two nights at 19°F.',
        ]
      ),
    ],
  },
  {
    agentId: 'prices',
    title: 'Waiting to change 14 prices',
    lead: 'Two suppliers raised what they charge on March 1. It has worked out which shelf prices should follow.',
    steps: [
      step(
        at(9, 30),
        at(9, 41),
        'Read the supplier sheets',
        'Supplier sheets',
        '5 sheets, 2 of them new',
        31,
        'What it read',
        [
          'Ostler Farm Seed: bulbs and peas up about 6%.',
          'Thornley Sacks: up 2%.',
        ]
      ),
      step(
        at(9, 41),
        at(10, 10),
        'Checked every price against its cost',
        'Price list',
        '212 prices checked',
        47,
        'What it found',
        ['198 prices still cover their cost.', '14 don’t.']
      ),
      step(
        at(10, 10),
        at(10, 19),
        'Worked out the new ones',
        'Price list',
        '14 prices, none up over 40 cents',
        14,
        'What it wrote',
        PRICES.slice(0, 4).map(
          ([label, before, after]) =>
            `${label}: ${money(before)} to ${money(after)}`
        )
      ),
    ],
  },
  {
    agentId: 'bills',
    title: 'Matching this week’s bills',
    lead: 'It checks each supplier’s bill against what came through the door. Eight of twelve match so far.',
    steps: [
      step(
        at(9, 15),
        at(9, 24),
        'Read the bills',
        'Bills',
        '12 bills',
        38,
        'What it read',
        ['12 bills from 7 suppliers, $5,904.15 in all.']
      ),
      step(
        at(9, 24),
        at(9, 50),
        'Matched the first four',
        'Stockroom',
        'All four agree',
        41,
        'What it found',
        ['Every box on them was signed for.']
      ),
      step(
        at(9, 50),
        at(9, 54),
        'Asked Thornley Sacks for a page',
        'Bills',
        'The second page was missing',
        12,
        'What it sent',
        [
          'Good morning, page 2 of bill 4471 didn’t come through. Could you send it again?',
        ]
      ),
      step(
        at(9, 54),
        NOW,
        'Matched four more',
        'Stockroom',
        'All four agree',
        45,
        'What it found',
        ['Every box on them was signed for. The missing page came at 10:02.']
      ),
    ],
  },
  {
    agentId: 'newsletter',
    title: 'Writing Wednesday’s letter',
    lead: 'The second draft is about early peas, onion sets and sprouting potatoes.',
    steps: [
      step(
        at(9, 45),
        at(9, 52),
        'Read the planting calendar',
        'Planting calendar',
        'What to sow in mid March',
        22,
        'What it read',
        ['Early peas, onion sets, broad beans and the first potatoes.']
      ),
      step(
        at(9, 52),
        at(10, 11),
        'Wrote a first draft',
        'Mail list',
        '310 words',
        96,
        'What it wrote',
        [
          'It’s nearly pea time. If your soil is no longer cold to sit on, it’s warm enough to sow.',
        ]
      ),
      step(
        at(10, 11),
        NOW,
        'Cut it by a third',
        'Mail list',
        '204 words',
        60,
        'What it changed',
        ['One idea a paragraph, and the bean section moved to next week.']
      ),
    ],
  },
  {
    agentId: 'stock',
    title: 'Counting the stockroom',
    lead: 'It has counted 21 of 40 shelves and ordered what was running out.',
    steps: [
      step(
        at(9),
        at(9, 8),
        'Read Monday’s sales',
        'Stockroom',
        '164 orders',
        14,
        'What it read',
        ['Peas, onion sets and seed potatoes sold the most.']
      ),
      step(
        at(9, 8),
        at(9, 20),
        'Counted shelves 1 to 6',
        'Stockroom',
        'Chard is low',
        22,
        'What it found',
        ['11 packets of chard left.']
      ),
      step(
        at(9, 20),
        at(9, 22),
        'Ordered chard',
        'Supplier mail',
        '80 packets, $112.00',
        25,
        'What it sent',
        ['80 packets of chard from Ostler Farm Seed, for Thursday.']
      ),
      step(
        at(9, 22),
        at(9, 55),
        'Counted shelves 7 to 14',
        'Stockroom',
        'Early peas are low',
        20,
        'What it found',
        ['40 packets of early peas left. About ninety go out a week in March.']
      ),
      step(
        at(9, 55),
        NOW,
        'Counted shelves 15 to 21',
        'Stockroom',
        'Nothing low',
        24,
        'What it found',
        ['Every shelf has a month or more on it.']
      ),
    ],
  },
  {
    agentId: 'mail',
    title: 'Answering the morning’s letters',
    lead: 'Sowing dates, late parcels and lost passwords. Anything about money goes to Refunds.',
    steps: [
      step(
        at(9),
        at(9, 5),
        'Sorted the letters',
        'Mail',
        '61 letters',
        18,
        'What it did',
        ['61 letters to answer. 38 more were about refunds, and went there.']
      ),
      step(
        at(9, 5),
        at(9, 26),
        'Answered questions about sowing',
        'Planting calendar',
        '17 letters',
        92,
        'What it did',
        ['Most asked whether it’s too early for peas. It isn’t.']
      ),
      step(
        at(9, 26),
        at(9, 47),
        'Answered questions about parcels',
        'Shop orders',
        '14 letters',
        84,
        'What it did',
        [
          'Eleven parcels are on time. Three are late, and Parcels is chasing them.',
        ]
      ),
      step(
        at(9, 47),
        at(10, 6),
        'Helped with accounts',
        'Mail',
        '9 letters',
        71,
        'What it did',
        ['Nine people couldn’t sign in. It sent each a link.']
      ),
      step(
        at(10, 6),
        NOW,
        'Answered the rest so far',
        'Mail',
        '6 letters',
        57,
        'What it did',
        ['Two thank-yous, and four questions about soil.']
      ),
    ],
  },
  {
    agentId: 'catalog',
    title: 'Tidying the seed pages',
    lead: 'Plain words, one sowing date a page, and no promises about the weather.',
    steps: [
      step(
        at(10),
        at(10, 9),
        'Read today’s pages',
        'Seed pages',
        '18 pages',
        20,
        'What it read',
        ['18 pages with more than 200 words on them.']
      ),
      step(
        at(10, 9),
        NOW,
        'Rewrote the first six',
        'Seed pages',
        '6 pages',
        41,
        'What it wrote',
        [
          'Sow indoors from mid March. Plant out when the nights stay above 41°F.',
        ]
      ),
    ],
  },
  {
    agentId: 'parcels',
    title: 'Every parcel is booked',
    lead: 'The courier comes at 3 PM. Three late ones from last week have been chased.',
    steps: [
      step(
        at(9, 10),
        at(9, 18),
        'Read the orders to send',
        'Shop orders',
        '118 orders',
        12,
        'What it read',
        ['118 orders paid for by 9 AM.']
      ),
      step(
        at(9, 18),
        at(9, 46),
        'Booked the courier',
        'Courier',
        '118 parcels, $641.80',
        40,
        'What it did',
        ['118 parcels at $5.44 on average, collected at 3 PM.']
      ),
      step(
        at(9, 46),
        at(10, 7),
        'Chased the late ones',
        'Courier',
        '3 parcels',
        22,
        'What it found',
        ['Two are out today. One went to the wrong depot and comes tomorrow.']
      ),
      step(
        at(10, 7),
        at(10, 16),
        'Told the three customers',
        'Shop orders',
        '3 messages',
        10,
        'What it sent',
        [
          'Your parcel is late, and that’s on us. It should be with you tomorrow.',
        ]
      ),
    ],
  },
];

export const runs = () => structuredClone(RUNS);

const SETUPS: Record<string, Setup> = {
  refunds: {
    name: 'Refunds',
    job: 'Reads refund requests and pays the fair ones',
    brief:
      'Read each refund request. Find the order and check what went wrong. If it’s our fault or the courier’s, give the money back and say sorry once. If you aren’t sure, ask me.',
    tools: ['Shop orders', 'Mail', 'Payments'],
    levers: [
      words('read', 'Read refund mail', 'alone', 'Mail', { lastWeek: 187 }),
      words('look', 'Look up an order', 'alone', 'Shop orders', {
        lastWeek: 187,
      }),
      words('write', 'Write back to a customer', 'alone', 'Mail', {
        lastWeek: 181,
      }),
      pays('refund-50', 'Refund up to $50', 'alone', 'Payments', {
        alone: 'Up to $50',
        lastWeek: 122,
      }),
      pays('refund-80', 'Refund $50 to $80', 'ask', 'Payments', {
        alone: 'Up to $80',
      }),
      pays('refund-more', 'Refund over $80', 'ask', 'Payments', {
        alone: 'Any refund',
      }),
      pays('credit', 'Give store credit', 'ask', 'Payments'),
      other('close', 'Close an account', 'never', 'Shop orders'),
      other('price', 'Change a price', 'never'),
    ],
    days: WEEKDAYS,
    starts: at(9),
    stops: at(12),
    limit: 600,
    spend: { label: 'Most it can refund a day', cents: 30000 },
    ...LIMITS,
  },
  prices: {
    name: 'Prices',
    job: 'Keeps shelf prices in step with what stock costs',
    brief:
      'Every Tuesday, read what our suppliers charge now. Work out which shelf prices no longer cover it, and ask me before you change any.',
    tools: ['Price list', 'Supplier sheets'],
    levers: [
      words('sheets', 'Read supplier sheets', 'alone', 'Supplier sheets', {
        lastWeek: 5,
      }),
      words('work', 'Work out new prices', 'alone', 'Price list', {
        alone: 'Working out, not changing',
        lastWeek: 9,
      }),
      pays('change', 'Change a price', 'ask', 'Price list', {
        alone: 'Any price',
      }),
      other('remove', 'Take something off sale', 'never', 'Price list'),
    ],
    days: ['Tue'],
    starts: at(9, 30),
    stops: null,
    limit: 300,
    ...LIMITS,
  },
  website: {
    name: 'Website',
    job: 'Makes small fixes to the shop’s site',
    brief:
      'Take the oldest request first. Work on a copy of the site, run the tests, and stop if the same one fails three times.',
    tools: ['Code', 'Tests', 'Requests'],
    levers: [
      words('requests', 'Read requests', 'alone', 'Requests', { lastWeek: 11 }),
      words('copy', 'Change a copy of the site', 'alone', 'Code', {
        alone: 'A copy of the site',
        lastWeek: 26,
      }),
      words('tests', 'Run the tests', 'alone', 'Tests', { lastWeek: 31 }),
      other('live', 'Put it on the live site', 'ask', 'Code', {
        alone: 'The live site',
      }),
      other('checkout', 'Change the checkout', 'never', 'Code'),
    ],
    days: WEEKDAYS,
    starts: null,
    stops: null,
    limit: 500,
    ...LIMITS,
  },
  bills: {
    name: 'Bills',
    job: 'Checks supplier bills against what arrived',
    brief:
      'Match every bill to what we signed for. Ask the supplier about anything missing. Never pay one that doesn’t match.',
    tools: ['Bills', 'Stockroom', 'Payments'],
    levers: [
      words('read', 'Read bills', 'alone', 'Bills', { lastWeek: 48 }),
      words('match', 'Match a bill', 'alone', 'Stockroom', {
        alone: 'Matching, not paying',
        lastWeek: 48,
      }),
      words('chase', 'Write to a supplier', 'alone', 'Bills', { lastWeek: 6 }),
      pays('pay', 'Pay a bill', 'ask', 'Payments', {
        alone: 'Matching and paying',
      }),
      other('bank', 'Change a supplier’s bank details', 'never', 'Payments'),
    ],
    days: WEEKDAYS,
    starts: at(9, 15),
    stops: null,
    limit: 400,
    spend: { label: 'Most it can pay a day', cents: 500000 },
    ...LIMITS,
  },
  newsletter: {
    name: 'Newsletter',
    job: 'Writes the Wednesday letter to customers',
    brief:
      'Three short pieces about what to do in the garden this week. Plain words. Only mention what’s in stock.',
    tools: ['Mail list', 'Planting calendar'],
    levers: [
      words('calendar', 'Read the calendar', 'alone', 'Planting calendar', {
        lastWeek: 1,
      }),
      words('draft', 'Write a draft', 'alone', 'Mail list', {
        alone: 'Drafts only',
        lastWeek: 2,
      }),
      words('send', 'Send it to everyone', 'ask', 'Mail list', {
        alone: 'Writing and sending',
      }),
      other('drop', 'Take people off the list', 'never', 'Mail list'),
    ],
    days: ['Tue'],
    starts: at(9, 45),
    stops: null,
    limit: 400,
    ...LIMITS,
  },
  stock: {
    name: 'Stock',
    job: 'Counts what’s left and says what to order',
    brief:
      'Go round every shelf each morning. Order what won’t last the month. Big orders are mine.',
    tools: ['Stockroom', 'Supplier mail'],
    levers: [
      words('count', 'Count a shelf', 'alone', 'Stockroom', { lastWeek: 200 }),
      pays('order', 'Order up to $200', 'alone', 'Supplier mail', {
        alone: 'Orders up to $200',
        lastWeek: 9,
      }),
      pays('order-more', 'Order over $200', 'ask', 'Supplier mail', {
        alone: 'Any order',
      }),
      other('supplier', 'Try a new supplier', 'ask', 'Supplier mail'),
      other('throw', 'Write stock off', 'never', 'Stockroom'),
    ],
    days: WEEKDAYS,
    starts: at(9),
    stops: null,
    limit: 300,
    spend: { label: 'Most it can order a day', cents: 60000 },
    ...LIMITS,
  },
  mail: {
    name: 'Mail',
    job: 'Answers everyday questions from customers',
    brief:
      'Answer within the day, in two or three sentences. Look the order up before you talk about it. Anything about money goes to Refunds.',
    tools: ['Mail', 'Shop orders', 'Planting calendar'],
    levers: [
      words('read', 'Read letters', 'alone', 'Mail', { lastWeek: 302 }),
      words('look', 'Look up an order', 'alone', 'Shop orders', {
        lastWeek: 96,
      }),
      words('answer', 'Answer a question', 'alone', 'Mail', {
        alone: 'Any answer without money',
        lastWeek: 288,
      }),
      pays('offer', 'Offer money off', 'ask', 'Shop orders', {
        alone: 'Any answer, and money off',
      }),
      other('delete', 'Delete a letter', 'never', 'Mail'),
    ],
    days: WEEKDAYS,
    starts: at(9),
    stops: at(17),
    limit: 900,
    ...LIMITS,
  },
  catalog: {
    name: 'Catalog',
    job: 'Writes and tidies the words on seed pages',
    brief:
      'Say when to sow, how deep and how far apart. Cut the rest. Never promise that something will grow.',
    tools: ['Seed pages'],
    levers: [
      words('read', 'Read a page', 'alone', 'Seed pages', { lastWeek: 90 }),
      words('write', 'Rewrite a page', 'alone', 'Seed pages', {
        alone: 'Words, not prices',
        lastWeek: 74,
      }),
      other('price', 'Change a price', 'never'),
      other('delete', 'Delete a page', 'never', 'Seed pages'),
    ],
    days: WEEKDAYS,
    starts: at(10),
    stops: null,
    limit: 200,
    ...LIMITS,
  },
  parcels: {
    name: 'Parcels',
    job: 'Books the courier and chases late parcels',
    brief:
      'Book everything that’s paid for by 9. Chase whatever is two days late, and tell the customer before they ask.',
    tools: ['Courier', 'Shop orders'],
    levers: [
      words('chase', 'Chase a late parcel', 'alone', 'Courier', {
        lastWeek: 12,
      }),
      pays('book', 'Book up to $900 a day', 'alone', 'Courier', {
        alone: 'Booking, up to $900 a day',
        lastWeek: 5,
      }),
      pays('book-more', 'Book over $900 a day', 'ask', 'Courier', {
        alone: 'Any booking',
      }),
      pays('claim', 'Claim for a lost parcel', 'ask', 'Courier'),
      other('address', 'Change an address', 'never', 'Shop orders'),
    ],
    days: WEEKDAYS,
    starts: at(9, 10),
    stops: null,
    limit: 200,
    spend: { label: 'Most it can book a day', cents: 90000 },
    ...LIMITS,
  },
  reviews: {
    name: 'Reviews',
    job: 'Sums up what customers said this week',
    brief:
      'Read the week’s reviews and tell me the three things people said most, good or bad.',
    tools: ['Reviews'],
    levers: [
      words('read', 'Read reviews', 'alone', 'Reviews', { lastWeek: 64 }),
      words('sum', 'Sum them up', 'alone', 'Reviews', {
        alone: 'Reading and summing up',
        lastWeek: 1,
      }),
      words('reply', 'Reply to a review', 'ask', 'Reviews', {
        alone: 'Reading and replying',
      }),
      other('remove', 'Take a review down', 'never', 'Reviews'),
    ],
    days: ['Tue'],
    starts: at(11, 30),
    stops: null,
    limit: 200,
    ...LIMITS,
  },
};

type Today = Pick<Agent, 'color' | 'state' | 'start' | 'end' | 'at' | 'on'> &
  Partial<Pick<Agent, 'progress'>>;

const MORNING: Record<string, Today> = {
  refunds: {
    color: '#2f6fb0',
    state: 'waiting',
    start: at(9),
    end: at(12),
    at: at(10, 12),
    on: 'Request 31 of 38',
    progress: { done: 30, of: 38 },
  },
  prices: {
    color: '#8a5a2b',
    state: 'waiting',
    start: at(9, 30),
    end: at(10, 45),
    at: at(10, 19),
    on: 'New price list',
  },
  website: {
    color: '#6b4fa0',
    state: 'stuck',
    start: at(9, 2),
    end: at(11),
    at: at(10, 5),
    on: 'Frost dates on seed pages',
  },
  bills: {
    color: '#35785a',
    state: 'working',
    start: at(9, 15),
    end: at(11, 30),
    at: NOW,
    on: 'Bill 9 of 12',
    progress: { done: 8, of: 12 },
  },
  newsletter: {
    color: '#b0547a',
    state: 'working',
    start: at(9, 45),
    end: at(11, 40),
    at: NOW,
    on: 'Second draft',
  },
  stock: {
    color: '#4c6a8a',
    state: 'working',
    start: at(9),
    end: at(12, 15),
    at: NOW,
    on: 'Shelf 22 of 40',
    progress: { done: 21, of: 40 },
  },
  mail: {
    color: '#a34a2a',
    state: 'working',
    start: at(9),
    end: at(17),
    at: NOW,
    on: 'Letter 47 of 61',
    progress: { done: 46, of: 61 },
  },
  catalog: {
    color: '#5d7a22',
    state: 'working',
    start: at(10),
    end: at(11, 5),
    at: NOW,
    on: 'Page 7 of 18',
    progress: { done: 6, of: 18 },
  },
  parcels: {
    color: '#2a7f86',
    state: 'done',
    start: at(9, 10),
    end: at(10, 16),
    at: at(10, 16),
    on: '118 parcels booked',
  },
  reviews: {
    color: '#7a6a2a',
    state: 'later',
    start: at(11, 30),
    end: at(12, 10),
    at: at(11, 30),
    on: 'Starts at 11:30',
  },
};

/** The engines' colors, for the agents you add. */
export const COLORS = ['#3d6f9e', '#9a5340', '#5b6b2f', '#7b4f86', '#2f7a70'];

const LOG: Omit<LogEntry, 'id'>[] = [
  {
    at: at(10, 19),
    agentId: 'prices',
    what: `Stopped to ask: raise ${PRICES.length} prices from Monday`,
    by: 'Waiting for you',
    kind: 'asked',
  },
  {
    at: at(10, 16),
    agentId: 'parcels',
    what: 'Finished. 118 parcels booked for $641.80',
    by: 'Alone, under $900 a day',
    kind: 'alone',
  },
  {
    at: at(10, 12),
    agentId: 'refunds',
    what: `Stopped to ask: refund ${money(REFUND)} to Orla Finnerty`,
    by: 'Waiting for you',
    kind: 'asked',
  },
  {
    at: at(10, 5),
    agentId: 'website',
    what: 'Stopped. The same test failed three times',
    by: 'Its rule: three tries',
    kind: 'stuck',
  },
  {
    at: at(9, 58),
    agentId: 'refunds',
    what: 'Refunded $62.00 to Bevan Lisk',
    by: 'Casey Miller said yes after 6 min',
    kind: 'yes',
  },
  {
    at: at(9, 41),
    agentId: 'refunds',
    what: 'Refunded $18.50 to Marta Helmsley',
    by: 'Alone, under $50',
    kind: 'alone',
  },
  {
    at: at(9, 36),
    agentId: 'refunds',
    what: 'Turned down $240.00 to a closed account',
    by: 'Casey Miller said no after 9 min',
    kind: 'no',
  },
  {
    at: at(9, 22),
    agentId: 'stock',
    what: 'Ordered 80 packets of chard, $112.00',
    by: 'Alone, under $200',
    kind: 'alone',
  },
  {
    at: at(9, 15),
    agentId: 'bills',
    what: 'Started its weekday run',
    by: 'Its schedule',
    kind: 'alone',
  },
  {
    at: at(9, 4),
    agentId: 'mail',
    what: 'Spending limit raised from $8 to $9 a day',
    by: 'Casey Miller changed it',
    kind: 'rule',
  },
];

/** The levers a tool brings, for an agent that hasn't any for it. */
const TOOLS: Day['tools'] = [
  {
    name: 'Shop orders',
    levers: [
      words('orders-look', 'Look up an order', 'ask'),
      other('orders-change', 'Change an order', 'ask', undefined, {
        alone: 'Changing orders',
      }),
    ],
  },
  {
    name: 'Mail',
    levers: [
      words('mail-read', 'Read letters', 'ask'),
      words('mail-write', 'Write to a customer', 'ask', undefined, {
        alone: 'Writing to customers',
      }),
    ],
  },
  {
    name: 'Payments',
    levers: [
      pays('pay-50', 'Move up to $50', 'ask', undefined, {
        alone: 'Up to $50',
      }),
      pays('pay-more', 'Move over $50', 'ask', undefined, {
        alone: 'Any amount',
      }),
    ],
  },
  {
    name: 'Courier',
    levers: [
      words('courier-chase', 'Chase a parcel', 'ask'),
      pays('courier-book', 'Book a parcel', 'ask', undefined, {
        alone: 'Booking parcels',
      }),
    ],
  },
  {
    name: 'Stockroom',
    levers: [words('stock-count', 'Count a shelf', 'ask')],
  },
  {
    name: 'Seed pages',
    levers: [
      words('pages-read', 'Read a page', 'ask'),
      words('pages-write', 'Rewrite a page', 'ask', undefined, {
        alone: 'Rewriting pages',
      }),
    ],
  },
].map(({ name, levers }) => ({
  name,
  levers: levers.map(each => ({ ...each, tool: name })),
}));

/** The day as it stands at 10:24. */
export const morning = (): Day =>
  structuredClone({
    date: TODAY,
    now: NOW,
    you: { name: 'Casey Miller', initials: 'CM' },
    agents: Object.entries(MORNING).map(([id, today]): Agent => {
      const steps = RUNS.find(({ agentId }) => agentId === id)?.steps ?? [];
      const question = QUESTIONS[id];
      return {
        id,
        ...today,
        setup: SETUPS[id]!,
        steps: steps.length,
        cost: steps.reduce((total, { cost }) => total + cost, 0),
        ...(question ? { question } : {}),
      };
    }),
    isHeld: false,
    log: LOG.map((entry, index) => ({
      ...entry,
      id: `log-${LOG.length - index}`,
    })),
    rules: {
      limit: 4000,
      twoForBig: true,
      tenMinutes: true,
      newAgentsAsk: true,
    },
    standby: [
      { name: 'Jo Hartnell', initials: 'JH', takes: 'Money and orders' },
      { name: 'Sol Brightwater', initials: 'SB', takes: 'Everything else' },
    ],
    tools: TOOLS,
  });

/** What an agent does once it has your answer, in the words the page shows. */
export const OUTCOMES: Record<
  string,
  Partial<Record<'yes' | 'no' | 'fix' | 'tell', (amount: string) => string>>
> = {
  website: {
    yes: () => 'It skips that test and finishes. The test stays on your list.',
    no: () => 'It stopped and threw the change away.',
    fix: () => 'It fixes the rounding first, as a job of its own.',
    tell: () => 'It read your note and is trying again from step 5.',
  },
  refunds: {
    yes: amount =>
      `${amount} goes back to Orla’s card, and the letter goes out with it.`,
    no: () => 'No refund. It writes to Orla to say so, and why.',
  },
  prices: {
    yes: () => `${PRICES.length} prices change on Monday, March 15.`,
    no: () => 'The prices stay as they are. It looks again next Tuesday.',
  },
  bills: {
    yes: () =>
      `It pays the three bills, ${money(BILLS_TOTAL)}, once it has matched the rest.`,
    no: () => 'It leaves the three bills unpaid and matches the rest.',
  },
  newsletter: {
    yes: () => 'The letter goes to 4,812 people on Wednesday morning.',
    no: () => 'It finishes the draft and doesn’t send it.',
  },
  stock: {
    yes: () => `It orders ${PEAS.packets} packets of early peas for Thursday.`,
    no: () => 'It doesn’t order the peas, and goes on counting.',
  },
};

/** What the log says you allowed or didn't. */
export const LOGGED: Record<string, { yes: string; no: string }> = {
  website: {
    yes: 'Skips the checkout total test and carries on',
    no: 'Stopped, and threw its change away',
  },
  refunds: {
    yes: 'Refunds {amount} to Orla Finnerty',
    no: 'Turns down {amount} to Orla Finnerty',
  },
  prices: {
    yes: `Raises ${PRICES.length} prices from Monday`,
    no: `Leaves ${PRICES.length} prices as they are`,
  },
  bills: {
    yes: `Pays three bills, ${money(BILLS_TOTAL)}`,
    no: `Leaves three bills unpaid, ${money(BILLS_TOTAL)}`,
  },
  newsletter: {
    yes: 'Sends the letter to 4,812 people',
    no: 'Keeps the letter back',
  },
  stock: {
    yes: `Orders ${PEAS.packets} packets of early peas`,
    no: `Doesn’t order ${PEAS.packets} packets of early peas`,
  },
};

export const nextAt = (time: number) => `Starts at ${clockAm(time)}`;
