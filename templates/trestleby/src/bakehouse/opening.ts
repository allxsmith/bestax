// The morning the demo opens on. Everybody in it is made up.
import { addDays, TODAY } from './days';
import type {
  Applicant,
  Former,
  Job,
  Office,
  Person,
  Says,
  Source,
  Stage,
  TeamId,
} from './types';

export const COMPANY = 'Pannier Lane Bakehouse';
/** Who's signed in. */
export const ME = 'casey-miller';
/** The days everybody who applies is promised an answer in. */
export const PROMISE = 5;
/** The days off everybody has in a year. */
export const DAYS_OFF = 20;
/** An offer needs this many people's notes on the trial shift. */
export const NOTES_FOR_OFFER = 2;

/** What everybody writes about after a talk, whatever the job is. */
export const TALK_QUESTIONS = [
  'Knows the work',
  'Can do the hours',
  'Asked good questions',
] as const;

export const TEAMS: Record<
  TeamId,
  { name: string; many: string; place: string; leastOnSaturday?: number }
> = {
  bake: {
    name: 'Bakery',
    many: 'bakers',
    place: 'In the bakery',
    leastOnSaturday: 5,
  },
  shop: { name: 'Shops', many: 'people in the shops', place: 'In the shops' },
  van: { name: 'Drivers', many: 'drivers', place: 'On the road' },
  off: { name: 'Office', many: 'people in the office', place: 'In the office' },
};
export const TEAM_IDS = Object.keys(TEAMS) as TeamId[];

export const idOf = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const LEADS: Record<TeamId, string> = {
  bake: 'dagmar-vesey',
  shop: 'gethin-marlow',
  van: 'gethin-marlow',
  off: 'ludlow-pryce',
};

export const person = (
  name: string,
  says: Says,
  team: TeamId,
  job: string,
  joined: string,
  rest: Partial<Person> = {}
): Person => {
  const id = idOf(name);
  return {
    id,
    name,
    says,
    team,
    job,
    joined,
    lead: LEADS[team] === id ? 'ludlow-pryce' : LEADS[team],
    off: [],
    used: 0,
    goals: [],
    past: [],
    ...rest,
  };
};

const PEOPLE: readonly Person[] = [
  person('Dagmar Vesey', 'she', 'bake', 'Head baker', '2016-04-04', {
    used: 2,
  }),
  person('Fionn Tarbuck', 'he', 'bake', 'Baker', '2019-09-02', {
    off: [{ from: '2027-02-19', to: '2027-02-22' }],
    used: 3,
  }),
  person('Priscilla Onwudi', 'she', 'bake', 'Baker', '2021-01-11', { used: 1 }),
  person('Rasmus Holt', 'he', 'bake', 'Pastry', '2022-05-16', {
    off: [{ from: '2027-02-24', to: '2027-02-25' }],
    used: 2,
  }),
  person('Bronwen Ketley', 'she', 'bake', 'Pastry', '2023-08-07', { used: 8 }),
  person('Yusuf Demirel', 'he', 'bake', 'Baker', '2026-10-05', {
    off: [{ from: '2027-02-08', to: '2027-02-11' }],
    used: 4,
  }),
  person('Cormac Fell', 'he', 'bake', 'Night baker', '2026-12-07'),
  person('Leonie Astor', 'she', 'bake', 'Apprentice', '2026-04-06', {
    off: [{ from: '2027-02-20', to: '2027-02-23' }],
    used: 3,
  }),
  person('Gethin Marlow', 'he', 'shop', 'Runs the shops', '2018-03-05', {
    used: 1,
  }),
  person('Zainab Rafiq', 'she', 'shop', 'Shop lead', '2020-02-10', { used: 2 }),
  person('Mateo Quill', 'he', 'shop', 'Counter', '2022-06-20'),
  person('Solveig Brandt', 'she', 'shop', 'Counter', '2023-11-13', { used: 5 }),
  person('Percy Hallam', 'he', 'shop', 'Counter', '2024-03-18'),
  person('Roisin Tandy', 'she', 'shop', 'Counter', '2025-07-14', { used: 1 }),
  person('Viggo Lind', 'he', 'shop', 'Counter', '2026-09-14'),
  person('Tamar Beckett', 'she', 'shop', 'Counter', '2026-11-09', {
    off: [{ from: '2027-02-10', to: '2027-02-10' }],
    used: 1,
  }),
  person('Marguerite Oyelaran', 'she', 'shop', 'Cakes to order', '2021-10-04', {
    used: 2,
  }),
  person('Anton Kestrel', 'he', 'van', 'Driver', '2019-05-13', { used: 3 }),
  person('Wendeline Park', 'she', 'van', 'Driver', '2023-03-06', {
    used: 4,
    goals: [
      {
        name: 'Teach two drivers the long round',
        text: 'One done, one in March',
        done: 1,
        of: 2,
      },
      {
        name: 'Get the van booked in on time',
        text: 'Three of four',
        done: 3,
        of: 4,
      },
      {
        name: 'Learn the order desk',
        text: 'Starts in April',
        done: 0,
        of: 1,
      },
    ],
    checkIn: {
      on: '2027-01-13',
      said: 'the early round is fine, the last stop isn’t. Nowhere to park.',
      answered: 'he’ll ask the school for a bay. Training has gone well.',
      next: '2027-04-14',
    },
    past: [
      { on: '2027-01-13', what: 'Check-in with Gethin' },
      { on: '2026-10-12', what: 'Started training new drivers' },
      { on: '2026-03-02', what: 'Pay went from $18.25 to $19.00' },
      { on: '2025-06-09', what: 'Two weeks off' },
    ],
  }),
  person('Linus Abbott', 'he', 'van', 'Driver', '2024-08-19', {
    off: [{ from: '2027-02-08', to: '2027-02-14' }],
    used: 5,
  }),
  person('Ingrid Soto', 'she', 'van', 'Driver', '2026-10-12'),
  person('Ludlow Pryce', 'he', 'off', 'Owner', '2012-06-04', {
    lead: undefined,
  }),
  person('Casey Miller', 'they', 'off', 'People', '2020-08-17', { used: 1 }),
  person('Joss Ibarra', 'they', 'off', 'Accounts', '2027-02-15'),
];

/** The five who left in the last twelve months. */
export const FORMER: readonly Former[] = [
  { joined: '2024-02-05', left: '2026-05-22' },
  { joined: '2026-06-08', left: '2026-08-21' },
  // Otto Ferrant, Carys Dunmore and Hal Winstead.
  { joined: '2009-01-05', left: '2026-12-31' },
  { joined: '2020-10-12', left: '2027-01-14' },
  { joined: '2026-08-03', left: '2027-02-04' },
];

/** The last six chairs that were filled: when each came free, and by whom. */
export const FILLED: readonly { job: string; free: string; who: string }[] = [
  { job: 'Counter', free: '2026-08-21', who: 'viggo-lind' },
  { job: 'Baker', free: '2026-09-02', who: 'yusuf-demirel' },
  { job: 'Driver', free: '2026-09-23', who: 'ingrid-soto' },
  { job: 'Counter', free: '2026-10-12', who: 'tamar-beckett' },
  { job: 'Night baker', free: '2026-10-23', who: 'cormac-fell' },
  { job: 'Accounts', free: '2027-01-15', who: 'joss-ibarra' },
];

const JOBS: readonly Job[] = [
  {
    id: 'night-baker',
    title: 'Night baker',
    team: 'bake',
    emptySince: '2026-12-31',
    why: 'Otto Ferrant retired',
    where: 'The bakery, 10 PM to 6 AM',
    advert:
      'We bake through the night so that both shops open to warm bread. You’ll work beside Cormac, five nights a week, on everything from the sourdough to the breakfast rolls. You don’t need a certificate. You do need steady hands, and to like being awake when nobody else is.',
    questions: [
      'Shapes the dough well',
      'Stays calm when it’s busy',
      'Leaves the bench clean',
    ],
    asks: ['Has baked for', 'Why nights', 'Can start'],
    pay: 21.5,
  },
  {
    id: 'shop-lead',
    title: 'Shop lead',
    team: 'shop',
    emptySince: '2027-01-14',
    why: 'Carys Dunmore moved away',
    where: 'Quay Street, days',
    advert:
      'Quay Street is our smaller shop and the busier one before nine. You’ll open up, look after three people at the counter, order what tomorrow needs and close the till. Days only, and every other Saturday.',
    questions: [
      'Puts people at ease',
      'Stays calm when it’s busy',
      'Leaves the counter clean',
    ],
    asks: ['Has worked in shops for', 'Why this one', 'Can start'],
    pay: 20,
  },
  {
    id: 'driver',
    title: 'Driver',
    team: 'van',
    emptySince: '2027-02-04',
    why: 'Hal Winstead changed trade',
    where: 'The van, 5 AM to 1 PM',
    advert:
      'Forty stops before lunch: our two shops, nine cafés, four schools and a lot of front steps. You’ll learn the rounds with Wendeline. You need a clean driving record and to be happy carrying trays.',
    questions: [
      'Drives gently',
      'Stays calm when it’s late',
      'Leaves the van clean',
    ],
    asks: ['Has driven for', 'Why early mornings', 'Can start'],
    pay: 18.5,
  },
];

const ago = (many: number) => addDays(TODAY, -many);

const applicant = (
  name: string,
  says: Says,
  job: string,
  stage: Stage,
  applied: string,
  from: Source,
  told: Applicant['told'],
  rest: Partial<Applicant> = {}
): Applicant => ({
  id: idOf(name),
  name,
  says,
  job,
  stage,
  applied,
  from,
  told,
  isRead: stage !== 'New',
  waitingSince: stage === 'New' ? applied : undefined,
  meets: [],
  notes: [],
  reminded: [],
  past: [],
  ...rest,
});

const APPLICANTS: readonly Applicant[] = [
  applicant(
    'Hester Quaye',
    'she',
    'night-baker',
    'Trial shift',
    '2027-01-25',
    'site',
    [
      'Six years, the last two at night',
      '“I like having it done before anyone’s up.”',
      'Three weeks after we say yes',
    ],
    {
      waitingSince: '2027-02-06',
      past: [{ on: '2027-01-27', what: 'Casey asked her in' }],
      meets: [
        {
          kind: 'talk',
          on: '2027-01-29',
          at: '14:00',
          with: [ME, 'cormac-fell'],
        },
        {
          kind: 'trial',
          on: '2027-02-06',
          at: '22:00',
          with: ['dagmar-vesey', 'fionn-tarbuck', 'cormac-fell'],
        },
      ],
      notes: [
        {
          by: 'dagmar-vesey',
          kind: 'trial',
          answers: [
            {
              said: 'Yes',
              saw: 'Quick hands. Rolls were even by the second tray.',
            },
            {
              said: 'Yes',
              saw: 'The oven alarm went off twice and she just dealt with it.',
            },
            { said: 'Mostly', saw: 'Good, once shown where things go.' },
          ],
        },
        {
          by: 'fionn-tarbuck',
          kind: 'trial',
          answers: [
            {
              said: 'Mostly',
              saw: 'Baguettes want practice, the rest is there.',
            },
            { said: 'Yes', saw: 'Talked me through what she’d do first.' },
            { said: 'Yes', saw: 'Cleaner than mine.' },
          ],
        },
      ],
    }
  ),
  applicant(
    'Ivo Tremlett',
    'he',
    'night-baker',
    'Trial shift',
    '2027-01-27',
    'site',
    [
      'Two years in a hotel kitchen',
      '“My days belong to my daughter.”',
      'The first of March',
    ],
    {
      past: [{ on: '2027-01-29', what: 'Casey asked him in' }],
      meets: [
        { kind: 'talk', on: '2027-02-03', at: '15:00', with: ['cormac-fell'] },
        { kind: 'trial', on: TODAY, at: '22:00', with: ['cormac-fell'] },
      ],
      notes: [
        {
          by: 'cormac-fell',
          kind: 'talk',
          answers: [
            { said: 'Mostly', saw: 'Knows pastry better than bread.' },
            { said: 'Yes', saw: 'Has worked nights before, and slept.' },
            { said: 'Yes', saw: 'Asked who he’d be working with.' },
          ],
        },
      ],
    }
  ),
  applicant(
    'Freya Nolan',
    'she',
    'night-baker',
    'Talk',
    '2027-01-31',
    'known',
    [
      'One year, and ten at home',
      '“Cormac says it’s the best hour of the day.”',
      'Two weeks after we say yes',
    ],
    {
      knownBy: 'cormac-fell',
      meets: [{ kind: 'talk', on: '2027-02-11', at: '14:00', with: [ME] }],
    }
  ),
  applicant(
    'Gideon Marsh',
    'he',
    'night-baker',
    'Talk',
    '2027-02-01',
    'site',
    [
      'Four years, in two bakeries',
      '“I sleep better in the daytime. Always have.”',
      'Right away',
    ],
    {
      meets: [
        {
          kind: 'talk',
          on: '2027-02-12',
          at: '11:00',
          with: [ME, 'dagmar-vesey'],
        },
      ],
    }
  ),
  applicant('Amos Drury', 'he', 'night-baker', 'New', ago(8), 'window', [
    'Never for a living',
    '“I’ve driven nights for years. I’d like to make something.”',
    'A month after we say yes',
  ]),
  applicant('Beatriz Lowell', 'she', 'night-baker', 'New', ago(6), 'site', [
    'Three years, the last one at night',
    '“It’s quiet, and the bread is on time or it isn’t.”',
    'The first of March',
  ]),
  applicant('Callum Yates', 'he', 'night-baker', 'New', ago(2), 'site', [
    'Six months',
    '“I study in the afternoons.”',
    'Right away',
  ]),
  applicant('Delphine Moss', 'she', 'night-baker', 'New', ago(1), 'college', [
    'One year at college',
    '“Our teacher said nights are where you learn.”',
    'When term ends, on March 26',
  ]),
  applicant('Ezra Pike', 'they', 'night-baker', 'New', TODAY, 'site', [
    'Eight years',
    '“The bakery I was at has closed.”',
    'Right away',
  ]),
  applicant(
    'Patience Merrow',
    'she',
    'shop-lead',
    'Offer',
    '2027-01-16',
    'known',
    [
      'Nine years, four of them as a lead',
      '“I buy my bread there already.”',
      'The first of March',
    ],
    {
      knownBy: 'zainab-rafiq',
      past: [
        { on: '2027-01-18', what: 'Casey asked her in' },
        { on: '2027-02-05', what: 'Casey sent her an offer' },
      ],
      meets: [
        {
          kind: 'talk',
          on: '2027-01-21',
          at: '10:00',
          with: [ME, 'gethin-marlow'],
        },
        {
          kind: 'trial',
          on: '2027-01-30',
          at: '08:00',
          with: ['gethin-marlow', 'zainab-rafiq'],
        },
      ],
      notes: [
        {
          by: 'gethin-marlow',
          kind: 'trial',
          answers: [
            { said: 'Yes', saw: 'Knew two regulars by name before nine.' },
            {
              said: 'Yes',
              saw: 'The card machine died. She found the cash box.',
            },
            { said: 'Yes', saw: 'Wiped down between every rush.' },
          ],
        },
        {
          by: 'zainab-rafiq',
          kind: 'trial',
          answers: [
            { said: 'Yes', saw: 'I know her, so weigh this less.' },
            { said: 'Mostly', saw: 'Went quiet at eight, then fine.' },
            { said: 'Yes', saw: 'Nothing left for me to do.' },
          ],
        },
      ],
      offer: { pay: 20, start: '2027-03-01', by: '2027-02-11' },
    }
  ),
  applicant(
    'Odessa Vane',
    'she',
    'shop-lead',
    'Trial shift',
    '2027-01-22',
    'site',
    [
      'Five years, in a bookshop',
      '“I’d like to sell something people finish.”',
      'Two weeks after we say yes',
    ],
    {
      past: [{ on: '2027-01-25', what: 'Casey asked her in' }],
      meets: [
        {
          kind: 'talk',
          on: '2027-02-02',
          at: '16:00',
          with: ['zainab-rafiq'],
        },
        {
          kind: 'trial',
          on: '2027-02-13',
          at: '08:00',
          with: ['gethin-marlow', 'zainab-rafiq'],
        },
      ],
      notes: [
        {
          by: 'zainab-rafiq',
          kind: 'talk',
          answers: [
            { said: 'Mostly', saw: 'Has run a till, not a counter.' },
            { said: 'Yes', saw: 'Saturdays are fine.' },
            { said: 'Yes', saw: 'Wanted to know what we throw away.' },
          ],
        },
      ],
    }
  ),
  applicant(
    'Mabel Fenwick',
    'she',
    'shop-lead',
    'Talk',
    '2027-01-28',
    'window',
    [
      'Two years, at a market stall',
      '“I walk past every day.”',
      'A month after we say yes',
    ],
    {
      waitingSince: '2027-02-07',
      past: [{ on: '2027-02-01', what: 'Casey asked her in' }],
      meets: [
        {
          kind: 'talk',
          on: '2027-02-07',
          at: '15:00',
          with: [ME, 'gethin-marlow'],
        },
      ],
      notes: [
        {
          by: 'gethin-marlow',
          kind: 'talk',
          answers: [
            { said: 'Yes', saw: 'Has opened up alone in the snow.' },
            { said: 'Mostly', saw: 'Saturdays need a word with her brother.' },
            { said: 'Yes', saw: 'Asked what went wrong last Christmas.' },
          ],
        },
      ],
    }
  ),
  applicant(
    'Niall Croft',
    'he',
    'shop-lead',
    'Talk',
    '2027-02-02',
    'site',
    [
      'Seven years, in a hardware store',
      '“I know what good opening hours look like.”',
      'Right away',
    ],
    {
      meets: [
        {
          kind: 'talk',
          on: '2027-02-11',
          at: '16:00',
          with: ['gethin-marlow'],
        },
      ],
    }
  ),
  applicant('Junia Sparrow', 'she', 'shop-lead', 'New', ago(3), 'site', [
    'Four years, in a café',
    '“I miss having a counter.”',
    'The fifteenth of March',
  ]),
  applicant('Kit Ormond', 'they', 'shop-lead', 'New', ago(1), 'site', [
    'Three years, in a garden center',
    '“It’s ten minutes from home.”',
    'Two weeks after we say yes',
  ]),
  applicant('Lorcan Dace', 'he', 'shop-lead', 'New', ago(1), 'window', [
    'One summer',
    '“I’m good with people before they’ve had coffee.”',
    'Right away',
  ]),
  applicant('Quentin Rusk', 'he', 'driver', 'New', ago(5), 'site', [
    'Twelve years, parcels mostly',
    '“I’m home when school’s out.”',
    'Two weeks after we say yes',
  ]),
  applicant(
    'Rhoda Simms',
    'she',
    'driver',
    'New',
    ago(2),
    'known',
    [
      'Three years, for a florist',
      '“Flowers don’t wait either.”',
      'The first of March',
    ],
    { knownBy: 'anton-kestrel' }
  ),
  applicant('Silas Boon', 'he', 'driver', 'New', ago(2), 'site', [
    'Two years',
    '“I like the roads empty.”',
    'Right away',
  ]),
  applicant('Tilda Wren', 'she', 'driver', 'New', TODAY, 'site', [
    'Five years, a mobile library',
    '“I’m used to people waiting for the van.”',
    'A month after we say yes',
  ]),
];

/** What Cormac had written on his phone when he was called away. */
export const DRAFT: Record<
  string,
  readonly { said: '' | 'Yes' | 'Mostly' | 'Not yet'; saw: string }[]
> = {
  'hester-quaye/cormac-fell': [
    {
      said: 'Yes',
      saw: 'Good and quick. She weighed every piece without being asked.',
    },
    { said: 'Mostly', saw: '' },
    { said: '', saw: '' },
  ],
};

export const FIRST: Office = {
  people: PEOPLE,
  jobs: JOBS,
  applicants: APPLICANTS,
  requests: [
    {
      id: 'bronwen-feb-20',
      who: 'bronwen-ketley',
      from: '2027-02-20',
      to: '2027-02-20',
      note: 'It’s my sister’s move. I can swap with Rasmus if that helps.',
      swap: 'rasmus-holt',
      by: TODAY,
      at: '17:00',
      state: 'asked',
    },
  ],
  changes: [
    {
      id: 'wendeline-pay',
      who: 'wendeline-park',
      what: 'Pay',
      now: '$19.00 an hour',
      next: '$20.50 an hour',
      from: '2027-03-01',
      by: 'gethin-marlow',
      why: 'She’s been training the new drivers since October.',
      needs: [ME, 'ludlow-pryce'],
      yeses: 0,
    },
  ],
  ticked: ['joss-ibarra/papers', 'joss-ibarra/key', 'joss-ibarra/kit'],
  nudged: [],
};
