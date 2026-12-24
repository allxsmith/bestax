import type { EventColor, EventGroup, EventItem } from './blocks/event-list';

// The PTA's content in one place. The school, its people and every figure
// are invented, and "today" is Wednesday, December 16, 2026.

export const PTA = {
  name: 'Thimbleberry PTA',
  line: 'Parents and teachers of Thimbleberry Elementary',
  about:
    'Every family at Thimbleberry is welcome. We meet on the second Tuesday of the month, in the library and online.',
  email: 'hello@thimbleberrypta.example',
};

export const NAV = [
  { label: 'Events', to: '/events' },
  { label: 'Volunteer', to: '/volunteer' },
  { label: 'Fundraisers', to: '/fundraisers' },
  { label: 'Meetings', to: '/meetings' },
  { label: 'About us', to: '/about' },
];

/** What every form that asks for money says. */
export const DEMO_PAY =
  'No payment is taken, and no card details are asked for. A real site hands this step to its payment provider.';

/* Events */

export const KINDS: Record<string, EventColor> = {
  'Family fun': 'warning',
  Fundraiser: 'danger',
  Meeting: 'info',
};

const event = (
  kind: string,
  item: Omit<EventItem, 'tag'>,
  /** For an event with shifts to sign up for, in SHIFTS below. */
  needsHelp = false
): EventItem => ({
  ...item,
  tag: { label: kind, color: KINDS[kind] },
  note: needsHelp
    ? { label: 'Volunteers needed', color: 'success', icon: 'hand' }
    : undefined,
});

export const EVENTS: EventItem[] = [
  event(
    'Fundraiser',
    {
      id: 'book-fair',
      title: 'Winter book fair',
      date: '2026-12-14',
      end: '2026-12-18',
      time: '8 AM to 3:30 PM',
      place: 'Library',
      text: 'Books for every reader, and one for a classroom shelf with every sale.',
    },
    true
  ),
  event(
    'Family fun',
    {
      id: 'cocoa',
      title: 'Cocoa at the winter concert',
      date: '2026-12-17',
      time: '5:30 to 7 PM',
      place: 'Front lobby',
      text: 'Cocoa and cookies before the show, for the spring field trips.',
    },
    true
  ),
  event('Fundraiser', {
    id: 'read-a-thon',
    title: 'Read-a-thon',
    date: '2027-01-11',
    end: '2027-01-29',
    place: 'At home and at school',
    text: 'Readers log their minutes, and friends and family pledge.',
  }),
  event('Meeting', {
    id: 'meeting',
    title: 'General meeting',
    date: '2027-01-12',
    time: '6:30 to 7:45 PM',
    place: 'Library and online',
    text: 'The budget, the Read-a-thon and planning the Kite Run.',
  }),
  event(
    'Family fun',
    {
      id: 'movie-night',
      title: 'Family movie night',
      date: '2027-01-22',
      time: '6 to 8 PM',
      place: 'Gym',
      text: 'Bring a blanket. Popcorn is on us.',
    },
    true
  ),
  event('Fundraiser', {
    id: 'kite-run',
    title: 'The Kite Run',
    date: '2027-04-17',
    time: '9 AM to noon',
    place: 'The field',
    text: 'Our spring fun run, with kites, music and a pancake breakfast.',
  }),
];

export const NEXT_MEETING = EVENTS.find(({ id }) => id === 'meeting')!;

/* Shifts */

const shifts = (
  heading: string,
  date: string,
  place: string,
  rows: [string, string, number, number][]
): EventGroup => ({
  heading,
  icon: 'calendar-day',
  items: rows.map(([title, time, taken, cap]) => ({
    id: `${date}-${title}-${time}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    title,
    date,
    time,
    place,
    spots: { taken, cap },
    color: 'danger',
  })),
});

export const SHIFTS: EventGroup[] = [
  shifts('Winter book fair, Thursday, Dec 17', '2026-12-17', 'Library', [
    ['Cashier', '7:45 to 8:20 AM', 2, 2],
    ['Shelf helper', '11 AM to 1 PM', 1, 3],
    ['Cashier', '2:45 to 3:30 PM', 1, 2],
  ]),
  shifts(
    'Cocoa at the concert, Thursday, Dec 17',
    '2026-12-17',
    'Front lobby',
    [
      ['Set up the tables', '5:15 to 5:45 PM', 2, 3],
      ['Pour cocoa', '5:30 to 6:30 PM', 3, 4],
      ['Clean up', '7 to 7:30 PM', 0, 3],
    ]
  ),
  shifts('Family movie night, Friday, Jan 22', '2027-01-22', 'Gym', [
    ['Popcorn', '5:30 to 6:15 PM', 0, 3],
    ['Door greeter', '5:45 to 6:30 PM', 1, 2],
    ['Stack the chairs', '8 to 8:30 PM', 0, 4],
  ]),
];

/* Membership */

export const PLANS = [
  {
    value: 'educator',
    name: 'Educator',
    dues: 5,
    text: 'For teachers and staff at Thimbleberry.',
    perks: ['A vote at every meeting', 'The family newsletter'],
  },
  {
    value: 'family',
    name: 'Family',
    dues: 10,
    text: 'For one household, however many grown-ups.',
    perks: [
      'Votes for two adults',
      'The family newsletter',
      'A PTA magnet for the fridge',
    ],
    tag: 'Most families',
  },
  {
    value: 'booster',
    name: 'Booster',
    dues: 25,
    text: 'A family membership, plus a gift to the library.',
    perks: [
      'Everything in Family',
      'A book for the library, with your family named inside',
    ],
  },
];

export const TEACHERS = [
  'Kindergarten, Ms. Castellano',
  'Kindergarten, Mr. Amari',
  'Grade 1, Ms. Moreau',
  'Grade 2, Mr. Lindgren',
  'Grade 3, Ms. Haddad',
  'Grade 4, Ms. Achterberg',
  'Grade 5, Mr. Ferreira',
];

/* Money */

export const READ_A_THON = {
  title: 'Winter Read-a-thon',
  text: 'Pledges open now, reading Jan 11 to 29',
  icon: 'book-open-reader',
  verb: 'pledged',
  amount: 5240,
  goal: 8000,
  facts: [{ value: '142', label: 'readers signed up' }],
};

export const BUDGET = [
  { label: 'Classroom grants', amount: 5200 },
  { label: 'Library books', amount: 3600 },
  { label: 'Family nights', amount: 2400 },
  { label: 'Field trips', amount: 2000 },
  { label: 'Teacher thank-yous', amount: 1200 },
];

export const dollars = (amount: number) =>
  amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });

/* Meetings */

export const AGENDA = [
  'Welcome, and December’s minutes',
  'Treasurer’s report',
  'The Read-a-thon so far',
  'Planning the Kite Run',
  'The principal’s update',
  'Questions from families',
];

export const MINUTES = [
  {
    date: 'Dec 8, 2026',
    name: 'General meeting',
    draft: true,
    lines: [
      'November’s minutes were approved.',
      'The treasurer went over what the year has raised so far.',
      'Members set the Read-a-thon for Jan 11 to 29, with a goal of $8,000.',
      'Shifts for the winter book fair and the cocoa table are still open.',
    ],
  },
  {
    date: 'Nov 10, 2026',
    name: 'General meeting',
    lines: [
      'October’s minutes were approved.',
      'Luis Abernathy thanked everyone who worked Fall Kite Day.',
      'Hana Sorensen has the winter book fair booked for the library.',
    ],
  },
  {
    date: 'Oct 13, 2026',
    name: 'General meeting',
    lines: [
      'September’s minutes were approved.',
      'The first classroom grants went out.',
      'Priyanka Dube asked for ideas for January’s family night.',
    ],
  },
  {
    date: 'Sep 15, 2026',
    name: 'General meeting and budget vote',
    lines: [
      'Members met the board and the committee chairs.',
      'Members approved the budget for 2026 to 2027.',
      'Fall Kite Day still needs help with the tables.',
    ],
  },
  {
    date: 'Aug 25, 2026',
    name: 'Board planning',
    lines: [
      'The board drafted a budget for members to vote on.',
      'The year’s dates were set and sent to the school.',
      'The Garden crew still needs a chair.',
    ],
  },
];

/* People */

export const BOARD = [
  { name: 'Dana Kowalczyk', role: 'President' },
  { name: 'Marisol Jett', role: 'Vice president' },
  { name: 'Graham Osei', role: 'Treasurer' },
  { name: 'Bea Lindqvist', role: 'Secretary' },
  { name: 'Tomas Reyes-Hart', role: 'Volunteer coordinator' },
  { name: 'Mr. Teodor Lindgren', role: 'Teacher representative' },
];

export const CHAIRS = [
  { what: 'Book fairs', who: 'Hana Sorensen', icon: 'book' },
  { what: 'The Kite Run', who: 'Luis Abernathy', icon: 'wind' },
  { what: 'Family nights', who: 'Priyanka Dube', icon: 'people-roof' },
  { what: 'Teacher thank-yous', who: 'Rena Okonkwo', icon: 'apple-whole' },
  { what: 'Newsletter', who: 'Ivo Marchetti', icon: 'newspaper' },
  { what: 'Garden crew', who: 'Open: could it be you?', icon: 'seedling' },
];
