import type {
  Claim,
  Customer,
  Entry,
  Invoice,
  InvoiceLine,
  Office,
  ReadReceipt,
  Thing,
} from '../office';
import { daysOn } from '../write';

/** Hazelmoor Brush Works on Monday, October 4, 2027. Everyone in it is made up. */

const TODAY = '2027-10-04';
const SIGNED_IN = 'casey';

const customers: Customer[] = [
  {
    id: 'copperwick',
    name: 'Copperwick Hardware',
    short: 'Copperwick',
    address: '2 Saddler’s Bridge',
    contact: { name: 'Ruth Ashdown', phone: '555-0142' },
    paidLate: [0, 12, 19, 16],
  },
  {
    id: 'fenby',
    name: 'Fenby Schools',
    short: 'Fenby',
    address: '9 Almond Walk',
    contact: { name: 'Marcus Teel', phone: '555-0117' },
    paidLate: [0, 3, 5],
  },
  {
    id: 'quarry',
    name: 'Quarry Lane Stores',
    short: 'Quarry Ln',
    address: '40 Quarry Lane',
    contact: { name: 'Imogen Starke', phone: '555-0163' },
    paidLate: [0, 0],
  },
  {
    id: 'tansley',
    name: 'Tansley Bakeries',
    short: 'Tansley',
    address: '3 Mill Steps',
    contact: { name: 'Owen Harrod', phone: '555-0128' },
    paidLate: [0, 2, 0],
  },
  {
    id: 'northey',
    name: 'Northey Boatyard',
    short: 'Northey',
    address: 'The Slip, Northey',
    contact: { name: 'Elin Marsh', phone: '555-0155' },
    paidLate: [],
  },
  {
    id: 'osmund',
    name: 'Osmund Hotels',
    short: 'Osmund',
    address: '18 Crescent Road',
    contact: { name: 'Priya Dunmore', phone: '555-0134' },
    paidLate: [0, 0, 0],
  },
  {
    id: 'pell',
    name: 'Pell and Daughters',
    short: 'Pell',
    address: '6 Lower Market',
    contact: { name: 'Josie Pell', phone: '555-0171' },
    paidLate: [0, 4],
  },
  {
    id: 'gilder',
    name: 'Gilder Street Market',
    short: 'Gilder St',
    address: '1 Gilder Street',
    contact: { name: 'Anton Reyes', phone: '555-0109' },
    paidLate: [0],
  },
];

type Shelved = Omit<Thing, 'levels' | 'story' | 'box' | 'batch'> & {
  batch?: number;
  box?: number;
};

const beech = (bristle: number) => [
  { id: 'beech', each: 1 },
  { id: 'coco', each: bristle },
];
const shelved: Shelved[] = [
  {
    id: 'hand',
    name: 'Hand brush',
    many: 'hand brushes',
    at: 'B2',
    near: 'at the end by the door',
    on: 36,
    weekly: 45,
    lead: 5,
    cost: 2.9,
    price: 6.75,
    needs: beech(0.02),
  },
  {
    id: 'boot',
    name: 'Boot brush',
    many: 'boot brushes',
    at: 'C1',
    near: 'at the bottom',
    on: 18,
    weekly: 15,
    lead: 10,
    cost: 3.2,
    price: 8.5,
    supplier: 'tollgate',
    batch: 60,
    box: 10,
  },
  {
    id: 'dish',
    name: 'Dish brush',
    many: 'dish brushes',
    at: 'B4',
    near: 'next to the scrubbing brushes',
    on: 150,
    weekly: 125,
    lead: 5,
    cost: 1.1,
    price: 2.75,
    needs: beech(0.01),
    box: 24,
  },
  {
    id: 'coco',
    name: 'Coco bristle',
    many: 'coco bristle',
    at: 'Yard',
    near: 'under the lean-to',
    on: 84,
    unit: 'kg',
    weekly: 60,
    lead: 8,
    cost: 21.3,
    supplier: 'ridgeway',
    batch: 200,
    box: 20,
    coming: { count: 200, day: '2027-10-14' },
  },
  {
    id: 'yard',
    name: 'Yard broom',
    many: 'yard brooms',
    at: 'A1',
    near: 'behind the door',
    on: 64,
    weekly: 40,
    lead: 5,
    cost: 6.4,
    price: 14.5,
    needs: beech(0.12),
    box: 8,
  },
  {
    id: 'dustpan',
    name: 'Dustpan',
    many: 'dustpans',
    at: 'C3',
    near: 'over the boot brushes',
    on: 130,
    weekly: 50,
    lead: 6,
    cost: 2.1,
    price: 5,
    supplier: 'tollgate',
    box: 20,
  },
  {
    id: 'nail',
    name: 'Nail brush',
    many: 'nail brushes',
    at: 'B5',
    near: 'at the top',
    on: 540,
    weekly: 180,
    lead: 5,
    cost: 1.4,
    price: 3.5,
    needs: beech(0.01),
    box: 48,
  },
  {
    id: 'scrub',
    name: 'Scrubbing brush',
    many: 'scrubbing brushes',
    at: 'B3',
    near: 'under the hand brushes',
    on: 388,
    weekly: 120,
    lead: 5,
    cost: 1.5,
    price: 3.6,
    needs: beech(0.02),
    box: 24,
  },
  {
    id: 'bottle',
    name: 'Bottle brush',
    many: 'bottle brushes',
    at: 'C2',
    near: 'in the blue crate',
    on: 95,
    weekly: 25,
    lead: 5,
    cost: 1.9,
    price: 4.5,
    needs: [{ id: 'coco', each: 0.01 }],
    box: 12,
  },
  {
    id: 'beech',
    name: 'Beech blanks',
    many: 'beech blanks',
    at: 'Yard',
    near: 'in the dry store',
    on: 1900,
    weekly: 500,
    lead: 7,
    cost: 0.8,
    supplier: 'alder',
    box: 100,
  },
  {
    id: 'house',
    name: 'House broom',
    many: 'house brooms',
    at: 'A2',
    near: 'next to the yard brooms',
    on: 210,
    weekly: 50,
    lead: 5,
    cost: 5.2,
    price: 12,
    needs: beech(0.08),
    box: 10,
  },
  {
    id: 'chimney',
    name: 'Chimney brush',
    many: 'chimney brushes',
    at: 'A4',
    near: 'hung on the wall',
    on: 22,
    weekly: 4,
    lead: 12,
    cost: 9.5,
    price: 24,
    supplier: 'tollgate',
    box: 4,
  },
];

/** What was there on nine Mondays: so many out a week, and a lot in when it ran down. */
function levelsOf({ on, weekly }: Shelved, batch: number) {
  const levels = [{ day: TODAY, on }];
  while (levels.length < 9) {
    const { day, on: then } = levels[0]!;
    const before = then + weekly;
    levels.unshift({
      day: daysOn(day, -7),
      on: before > on + batch ? before - batch : before,
    });
  }
  return levels;
}

/** Last week's sales in three, and each lot that came in since the summer. */
function storyOf(thing: Shelved, batch: number, index: number): Entry[] {
  const levels = levelsOf(thing, batch);
  const unit = thing.unit ? ` ${thing.unit}` : '';
  const small = Math.round(thing.weekly * 0.2);
  const big = Math.round(thing.weekly * 0.44);
  const parts = [small, big, thing.weekly - small - big].filter(Boolean);
  const buyers = ['quarry', 'pell', 'tansley', 'osmund', 'gilder', 'northey'];
  const sold = ['2027-10-01', '2027-09-29', '2027-09-28']
    .slice(0, parts.length)
    .map((date, at) => {
      const buyer = buyers[(index + at) % buyers.length]!;
      return thing.price
        ? {
            date,
            what: `${parts[at]} sent to ${customers.find(({ id }) => id === buyer)!.name}`,
            who: 'grant',
          }
        : {
            date,
            what: `${parts[at]}${unit} used in the workshop`,
            who: 'perrin',
          };
    });
  const came = levels.flatMap(({ day, on }, at) =>
    at && on > levels[at - 1]!.on
      ? [
          {
            date: daysOn(day, -3),
            what: `${batch}${unit} in from ${thing.supplier ? suppliers.find(({ id }) => id === thing.supplier)!.name : 'the workshop'}`,
            who: thing.supplier ? 'grant' : 'perrin',
          },
        ]
      : []
  );
  return [
    ...sold,
    ...came.reverse(),
    {
      date: '2027-08-02',
      what: `Counted: ${levels[0]!.on + thing.weekly}${unit}, as expected`,
      who: 'grant',
    },
    ...(thing.id === 'hand'
      ? [
          {
            date: '2027-07-30',
            what: 'Price went from $6.50 to $6.75',
            who: SIGNED_IN,
          },
        ]
      : []),
  ];
}

const suppliers = [
  { id: 'tollgate', name: 'Tollgate Brushware', terms: 30, shipping: 18 },
  { id: 'ridgeway', name: 'Ridgeway Fibers', terms: 14, shipping: 0 },
  { id: 'alder', name: 'Alder Yard Timber', terms: 14, shipping: 45 },
];

const line = (thing: string, count: number): InvoiceLine => ({
  thing,
  count,
  each: shelved.find(({ id }) => id === thing)!.price!,
});

type Sent = Pick<Invoice, 'n' | 'customer' | 'lines' | 'seen' | 'paid'> & {
  sent: string;
  reminded?: string[];
};
const sent: Sent[] = [
  {
    n: 1042,
    customer: 'copperwick',
    sent: '2027-08-21',
    seen: '2027-08-23',
    reminded: ['2027-09-27'],
    lines: [
      line('yard', 120),
      line('scrub', 200),
      line('hand', 160),
      line('nail', 240),
    ],
  },
  {
    n: 1044,
    customer: 'osmund',
    sent: '2027-08-24',
    seen: '2027-08-24',
    paid: '2027-09-23',
    lines: [
      line('house', 250),
      line('nail', 500),
      line('dish', 360),
      line('dustpan', 100),
    ],
  },
  {
    n: 1046,
    customer: 'quarry',
    sent: '2027-08-28',
    seen: '2027-08-30',
    paid: '2027-09-24',
    lines: [
      line('yard', 100),
      line('scrub', 250),
      line('house', 30),
      line('bottle', 90),
    ],
  },
  {
    n: 1047,
    customer: 'fenby',
    sent: '2027-08-29',
    seen: '2027-09-02',
    lines: [line('house', 60), line('dustpan', 65), line('dish', 80)],
  },
  {
    n: 1049,
    customer: 'quarry',
    sent: '2027-09-06',
    seen: '2027-09-07',
    lines: [
      line('yard', 80),
      line('scrub', 250),
      line('dustpan', 100),
      line('house', 25),
    ],
  },
  {
    n: 1051,
    customer: 'tansley',
    sent: '2027-09-11',
    seen: '2027-09-13',
    lines: [line('dish', 800), line('bottle', 400), line('house', 95)],
  },
  {
    n: 1052,
    customer: 'northey',
    sent: '2027-09-13',
    seen: '2027-09-13',
    lines: [line('yard', 50), line('scrub', 250), line('dustpan', 70)],
  },
  {
    n: 1055,
    customer: 'osmund',
    sent: '2027-09-20',
    seen: '2027-09-21',
    lines: [
      line('house', 310),
      line('nail', 600),
      line('dish', 400),
      line('dustpan', 80),
    ],
  },
  {
    n: 1056,
    customer: 'pell',
    sent: '2027-09-21',
    lines: [line('yard', 120), line('scrub', 300), line('house', 55)],
  },
  {
    n: 1058,
    customer: 'gilder',
    sent: '2027-09-27',
    lines: [
      line('yard', 190),
      line('scrub', 500),
      line('nail', 300),
      line('dustpan', 100),
      line('dish', 160),
      line('house', 30),
    ],
  },
];

function written({ reminded = [], ...invoice }: Sent): Invoice {
  const due = daysOn(invoice.sent, 30);
  const { contact } = customers.find(({ id }) => id === invoice.customer)!;
  const story: Entry[] = [
    ...(invoice.paid ? [{ date: invoice.paid, what: 'Paid' }] : []),
    ...reminded.map(date => ({ date, what: 'Reminder sent', who: SIGNED_IN })),
    ...(!invoice.paid && due < TODAY
      ? [{ date: due, what: 'Went past its date' }]
      : []),
    ...(invoice.seen
      ? [{ date: invoice.seen, what: `Opened by ${contact.name}` }]
      : []),
    { date: invoice.sent, what: 'Sent', who: SIGNED_IN },
    {
      date: daysOn(invoice.sent, -1),
      what: 'Order left on the van',
      who: 'grant',
    },
  ];
  return { ...invoice, reminded, terms: 30, startedBy: SIGNED_IN, story };
}

const draft: Invoice = {
  n: 1059,
  customer: 'tansley',
  lines: [line('dish', 420), line('bottle', 150)],
  sent: null,
  terms: 30,
  reminded: [],
  startedBy: 'lila',
  story: [{ date: '2027-10-01', what: 'Started', who: 'lila' }],
};

const hotel = {
  from: 'The Grey Heron',
  place: 'Skerrow',
  lines: [
    { what: 'Mon Sep 27', amount: 159 },
    { what: 'Tue Sep 28', amount: 159 },
  ],
};

type HandedIn = Omit<Claim, 'state' | 'story'>;
const handed = (claim: HandedIn): Claim => ({
  ...claim,
  state: claim.payOn ? 'approved' : 'waiting',
  story: [
    ...(claim.payOn
      ? [{ date: '2027-10-01', what: 'Approved', who: SIGNED_IN }]
      : []),
    ...(claim.receipt
      ? [
          {
            date: daysOn(claim.date, claim.date === '2027-10-01' ? 0 : 1),
            what: 'Receipt matched to the claim',
          },
        ]
      : []),
    {
      date: claim.date,
      what: claim.receipt ? 'Sent from a phone' : 'Sent without a receipt',
      who: claim.who,
    },
  ],
});

const claims = [
  handed({
    n: 88,
    who: 'lila',
    what: 'Hotel in Skerrow, two nights',
    amount: 318,
    date: '2027-09-29',
    kind: 'Travel',
    nights: 2,
    receipt: hotel,
    note: 'The trade fair filled the cheaper places.',
  }),
  handed({
    n: 89,
    who: 'grant',
    what: 'Van fuel',
    amount: 71.4,
    date: '2027-09-30',
    kind: 'Van',
    receipt: {
      from: 'Marl Road Garage',
      place: 'Hazelmoor',
      lines: [{ what: '21 gallons at 3.40', amount: 71.4 }],
    },
  }),
  handed({
    n: 90,
    who: 'perrin',
    what: 'Drill bits',
    amount: 46.85,
    date: '2027-10-01',
    kind: 'Workshop',
    receipt: {
      from: 'Pike and Awl',
      place: 'Lower Market',
      lines: [
        { what: 'Wood bits, set', amount: 28.9 },
        { what: 'Long bits, 3', amount: 17.95 },
      ],
    },
  }),
  handed({
    n: 91,
    who: 'lila',
    what: 'Lunch for three, Osmund Hotels',
    amount: 92.2,
    date: '2027-10-01',
    kind: 'Meals',
    heads: 3,
    receipt: {
      from: 'The Copper Kettle',
      place: 'Crescent Road',
      lines: [
        { what: '3 lunches', amount: 66 },
        { what: '3 lemonades', amount: 11.25 },
        { what: 'Tip', amount: 14.95 },
      ],
    },
    note: 'With Priya and her buyer, about the new rooms.',
  }),
  handed({
    n: 92,
    who: 'hugh',
    what: 'Parking at the bank',
    amount: 24,
    date: '2027-10-01',
    kind: 'Travel',
    receipt: null,
    note: 'The machine was out of paper.',
  }),
  ...(
    [
      [84, 'lila', 'Trade fair stand', 380, '2027-09-22', 'Sales'],
      [85, 'grant', 'Pallet wrap', 64.9, '2027-09-23', 'Stores'],
      [86, 'perrin', 'Saw blades', 128, '2027-09-24', 'Workshop'],
      [87, SIGNED_IN, 'Stamps', 39.5, '2027-09-27', 'Office'],
    ] as const
  ).map(([n, who, what, amount, date, kind]) =>
    handed({
      n,
      who,
      what,
      amount,
      date,
      kind,
      receipt: { from: 'Receipt', place: '', lines: [{ what, amount }] },
      payOn: '2027-10-15',
    })
  ),
];

const bill = (
  id: string,
  short: string,
  full: string,
  amount: number,
  day: string
) => ({ id, short, full, amount, day, latest: day });

export const hazelmoor = (): Office => ({
  revision: 1,
  company: { name: 'Hazelmoor Brush Works', address: '14 Kiln Row, Hazelmoor' },
  now: { date: TODAY, time: 8 * 60 + 50 },
  you: SIGNED_IN,
  owner: 'hugh',
  people: [
    { id: SIGNED_IN, name: 'Casey Miller', job: 'Office', color: '#1f4fbf' },
    { id: 'grant', name: 'Grant Tibbs', job: 'Stores', color: '#8a4b12' },
    { id: 'lila', name: 'Lila Soames', job: 'Sales', color: '#7a2f78' },
    { id: 'perrin', name: 'Perrin Doyle', job: 'Workshop', color: '#35591e' },
    { id: 'hugh', name: 'Hugh Ballantine', job: 'Owner', color: '#3f4a5c' },
  ],
  customers,
  suppliers,
  stock: shelved.map((thing, index) => {
    const batch = thing.batch ?? thing.weekly * 5;
    return {
      box: 25,
      ...thing,
      batch,
      levels: levelsOf(thing, batch),
      story: storyOf(thing, batch, index),
    };
  }),
  invoices: [...sent.map(written), draft],
  claims,
  bank: 10640,
  bills: [
    bill('timber', 'Timber', 'Alder Yard Timber, beech', 3180, '2027-10-05'),
    bill('wages-1', 'Wages', 'Wages, two weeks', 9640, '2027-10-08'),
    bill('rent', 'Rent', 'Rent', 2900, '2027-10-12'),
    {
      ...bill('bristle', 'Bristle', 'Ridgeway Fibers', 4260, '2027-10-14'),
      latest: '2027-10-21',
      brings: { what: 'bristle', day: '2027-10-14' },
    },
    bill('boxes', 'Boxes', 'Corner Carton, boxes', 540, '2027-10-18'),
    bill('wages-2', 'Wages', 'Wages, two weeks', 9640, '2027-10-22'),
    bill('van', 'Van', 'Van lease', 410, '2027-10-25'),
    bill('power', 'Power', 'Electricity', 386, '2027-10-28'),
  ],
  claimsDay: '2027-10-15',
  months: [
    { name: 'Apr', in: 31200, out: 30100 },
    { name: 'May', in: 34800, out: 32400 },
    { name: 'Jun', in: 29900, out: 33700 },
    { name: 'Jul', in: 36400, out: 31800 },
    { name: 'Aug', in: 33100, out: 34900 },
    { name: 'Sep', in: 35600, out: 33200 },
  ],
  rules: { hotel: 140, meal: 35, receipt: 15, owner: 500 },
  count: {
    started: '2027-10-01',
    shelves: [
      { thing: 'yard', expected: 64, got: 64 },
      { thing: 'house', expected: 210, got: 208 },
      { thing: 'hand', expected: 36, got: 29 },
      { thing: 'scrub', expected: 388, got: 388 },
      { thing: 'dish', expected: 150, got: null },
      { thing: 'nail', expected: 540, got: null },
    ],
  },
});

/** What the demo reads off any picture it's given. */
export const demoReceipt: ReadReceipt = {
  what: 'Hotel, two nights',
  amount: 318,
  date: '2027-09-29',
  kind: 'Travel',
  nights: 2,
  receipt: hotel,
};
