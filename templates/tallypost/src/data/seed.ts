// Tallypost's invented mail, as the mock API starts with it: the shared inbox
// of Loonwater Paddle Co., a canoe outfitter that doesn't exist. Every person,
// address and trip is made up, and every address is on a domain reserved for
// examples, so nothing here could reach anyone. The demo's day is Monday,
// March 16, 2026.

import type { TimeAway } from '../away';

export const TODAY = '2026-03-16';
/** The minute the demo starts at. */
export const START = `${TODAY}T09:51`;
/** The one address the whole team answers. */
export const TEAM_ADDRESS = 'hello@loonwater.example';

/** Who's on the team. `me` is whoever is signed in. */
export type PersonId = 'me' | 'osric' | 'marisol' | 'dev';
export type Tone = 'primary' | 'info' | 'success' | 'warning';

export const TEAM: Record<
  PersonId,
  { name: string; email: string; role: string; color: Tone }
> = {
  me: {
    name: 'You',
    email: 'casey@loonwater.example',
    role: 'Runs the outfitter',
    color: 'primary',
  },
  osric: {
    name: 'Osric Wendover',
    email: 'osric@loonwater.example',
    role: 'Landings and lost things',
    color: 'info',
  },
  marisol: {
    name: 'Marisol Pike',
    email: 'marisol@loonwater.example',
    role: 'Boats and gear',
    color: 'warning',
  },
  dev: {
    name: 'Dev Rowanhall',
    email: 'dev@loonwater.example',
    role: 'School groups',
    color: 'success',
  },
};
export const PEOPLE = Object.keys(TEAM) as PersonId[];

export interface Label {
  id: string;
  name: string;
  /** Any CSS color. The name is always beside it. */
  color: string;
}

export const STATUSES = ['open', 'waiting', 'done'] as const;
export type Status = (typeof STATUSES)[number];

export interface Attachment {
  name: string;
  /** In kilobytes. */
  size: number;
}

export interface Message {
  id: string;
  /** A teammate, or 'them' for the person who wrote in. */
  from: PersonId | 'them';
  to: string[];
  cc?: string[];
  /** To the minute, `2026-03-16T09:42`. */
  at: string;
  text: string[];
  files?: Attachment[];
}

/** What the team says among themselves. The customer never sees one. */
export interface Note {
  id: string;
  by: PersonId;
  at: string;
  text: string;
}

export interface Happening {
  id: string;
  at: string;
  text: string;
}

export interface Conversation {
  id: string;
  person: { name: string; email: string; facts: [string, string][] };
  subject: string;
  labels: string[];
  status: Status;
  who?: PersonId;
  unread: boolean;
  /** When a snoozed one comes back. */
  until?: string;
  /** A teammate who has it open too. */
  reading?: PersonId;
  messages: Message[];
  notes: Note[];
  happened: Happening[];
  deleted?: boolean;
}

export interface Draft {
  id: string;
  /** The conversation it answers, or none for a new message. */
  conversation?: string;
  to: string[];
  cc: string[];
  subject: string;
  text: string;
  files: Attachment[];
  savedAt: string;
  /** Why it didn't go, when it was sent and failed. */
  failed?: string;
}

export type Where = 'from' | 'subject' | 'message';
export type Test = 'has' | 'ends';
export interface Condition {
  id: string;
  where: Where;
  test: Test;
  text: string;
}
export interface Rule {
  id: string;
  name: string;
  on: boolean;
  /** The rule fits mail that any of these is true of. */
  any: Condition[];
  label?: string;
  who?: PersonId;
  done?: boolean;
}

export interface SavedReply {
  id: string;
  name: string;
  text: string;
}
export interface SavedSearch {
  id: string;
  name: string;
  /** The search's part of the address. */
  query: string;
}

export interface Mail {
  /** When the demo was opened, by the visitor's clock, so its own can run. */
  started: number;
  conversations: Conversation[];
  /** New mail that hasn't come in yet. */
  coming: Conversation[];
  drafts: Draft[];
  labels: Label[];
  rules: Rule[];
  replies: SavedReply[];
  searches: SavedSearch[];
  /** Who's away, or will be. */
  away?: Partial<Record<PersonId, TimeAway>>;
}

const day = (d: number, time: string) =>
  `2026-03-${String(d).padStart(2, '0')}T${time}`;

/** A time so many days before the demo's day, or after it. */
const beforeToday = (days: number, time: string) =>
  `${new Date(Date.parse(TODAY) - days * 86_400_000).toISOString().slice(0, 10)}T${time}`;

let made = 0;
const id = (kind: string) => `${kind}-${(made += 1)}`;

const them = (at: string, text: string[], files?: Attachment[]): Message => ({
  id: id('m'),
  from: 'them',
  to: [TEAM_ADDRESS],
  at,
  text,
  files,
});
const reply = (
  from: PersonId,
  to: string,
  at: string,
  text: string[],
  files?: Attachment[]
): Message => ({ id: id('m'), from, to: [to], at, text, files });
const note = (by: PersonId, at: string, text: string): Note => ({
  id: id('n'),
  by,
  at,
  text,
});
const event = (at: string, text: string): Happening => ({
  id: id('h'),
  at,
  text,
});

type Seeded = Partial<Conversation> &
  Pick<Conversation, 'id' | 'person' | 'subject' | 'labels' | 'messages'>;
const mail = (one: Seeded): Conversation => ({
  status: 'open',
  unread: false,
  notes: [],
  happened: [event(one.messages[0]!.at, 'Came in by email')],
  ...one,
});

const conversations = (): Conversation[] => [
  mail({
    id: 'saturday-to-sunday',
    person: {
      name: 'Rosalind Teague',
      email: 'rosalind@teague.example',
      facts: [
        ['Trips with us', '3, since 2024'],
        ['Next trip', 'Sat, Mar 21, 10:00 AM'],
      ],
    },
    subject: 'Can we move Saturday to Sunday?',
    labels: ['bookings'],
    who: 'me',
    unread: true,
    reading: 'osric',
    messages: [
      them(day(12, '10:18'), [
        'Six of us would like three tandem canoes for Saturday the 21st, from around 10:00 AM. Is the south landing the easier one with coolers?',
        'Rosalind',
      ]),
      reply('me', 'rosalind@teague.example', day(12, '11:05'), [
        'You’re booked: three tandems, 10:00 AM to 2:00 PM, from the south landing. If the wind is over 15 mph, we’ll call you by 8:00 AM.',
      ]),
      them(day(12, '11:32'), [
        'Perfect, thank you. We’ll bring our own life jackets for the two smaller ones.',
      ]),
      them(day(16, '09:42'), [
        'Good morning. The forecast has turned, and two of our group are nervous about wind on the big water.',
        'Could we move from Saturday to Sunday, same time? If the canoes are gone, we could take kayaks. There are still six of us.',
        'Rosalind',
      ]),
    ],
    notes: [
      note(
        'osric',
        day(16, '09:44'),
        'Wind is 18 mph on Saturday and 6 on Sunday. I’d move them.'
      ),
      note(
        'marisol',
        day(16, '09:47'),
        '@you three tandems are free Sunday from 10:00 AM. I’m holding them until noon.'
      ),
    ],
    happened: [
      event(day(12, '10:18'), 'Came in by email'),
      event(day(12, '10:18'), 'A rule added Bookings'),
      event(day(16, '09:42'), 'Reopened by a new reply'),
      event(day(16, '09:43'), 'You took this'),
    ],
  }),
  mail({
    id: 'eighth-graders',
    person: {
      name: 'Coach Bertrand Osei',
      email: 'b.osei@brookhollow-school.example',
      facts: [
        ['Trips with us', '2, since 2025'],
        ['Next trip', 'Thu, May 21, 10:00 AM'],
      ],
    },
    subject: '34 eighth graders, May 21',
    labels: ['schools'],
    unread: true,
    messages: [
      them(
        day(16, '09:15'),
        [
          'We have the bus until 2:30 PM. Would two groups of 17 work, one paddling while the other has lunch?',
          'I’ve attached the list with swimming levels and the two students who need a seat with a back.',
        ],
        [{ name: 'field-day-roster.pdf', size: 148 }]
      ),
    ],
  }),
  mail({
    id: 'green-dry-bag',
    person: {
      name: 'Hattie Vance',
      email: 'hattie.vance@example.com',
      facts: [['Trips with us', '1, on Sunday']],
    },
    subject: 'Left a green dry bag in canoe 12',
    labels: ['lost'],
    who: 'osric',
    unread: true,
    messages: [
      them(day(16, '08:58'), [
        'It has my car key in it, so I am hoping somebody has seen it by the racks. It was clipped under the front seat of canoe 12.',
        'I can drive over any time today.',
      ]),
    ],
    notes: [
      note('osric', day(16, '09:20'), 'It’s behind the desk, key and all.'),
    ],
  }),
  mail({
    id: 'rained-out',
    person: {
      name: 'Ambrose Kell',
      email: 'ambrose@kell.example',
      facts: [
        ['Trips with us', '5, since 2022'],
        ['Deposit', '$60, paid Mar 2'],
      ],
    },
    subject: 'Refund for the rained-out trip',
    labels: ['refunds'],
    who: 'me',
    messages: [
      them(day(14, '07:40'), [
        'Is the 9:00 AM trip still on? It is coming down sideways here.',
      ]),
      reply('me', 'ambrose@kell.example', day(14, '07:55'), [
        'We’re calling it off. There’s lightning on the lake until noon. Would you like another day, or the deposit back?',
      ]),
      them(day(16, '08:20'), [
        'Thanks for calling it early. Could the deposit go back to the same card? We’ll book again when it’s warmer.',
      ]),
    ],
  }),
  mail({
    id: 'kid-size-paddles',
    person: {
      name: 'Willa Santangelo',
      email: 'willa@santangelo.example',
      facts: [['Trips with us', 'None yet']],
    },
    subject: 'Do you rent kid-size paddles?',
    labels: ['gear'],
    who: 'marisol',
    messages: [
      them(day(15, '16:22'), [
        'Our youngest is six and about 45 inches tall. We would love a short one so she can help.',
      ]),
      them(day(15, '16:25'), [
        'And a small life jacket too, if you have one. She is 48 pounds.',
      ]),
    ],
  }),
  mail({
    id: 'henley-invoice',
    person: {
      name: 'Granger Whitlock',
      email: 'granger@whitlock.example',
      facts: [
        ['Trips with us', '1, on Mar 6'],
        ['Balance', 'Paid by check'],
      ],
    },
    subject: 'Invoice for the Henley party',
    labels: ['bookings'],
    messages: [
      them(
        day(15, '14:08'),
        [
          'Attached is the signed copy. We paid by check on Tuesday, so please let me know when it clears.',
        ],
        [{ name: 'henley-invoice-signed.pdf', size: 92 }]
      ),
    ],
  }),
  mail({
    id: 'north-landing',
    person: {
      name: 'Odalys Brennan',
      email: 'odalys.brennan@example.com',
      facts: [['Trips with us', '2, since 2025']],
    },
    subject: 'Is the north landing open yet?',
    labels: ['bookings'],
    who: 'dev',
    messages: [
      them(day(13, '18:30'), [
        'The sign on the road said April, but I wanted to ask before we drive up with a trailer.',
      ]),
      them(day(14, '09:12'), [
        'We could use the south one, if it takes an 18-foot boat.',
      ]),
    ],
  }),
  mail({
    id: 'sunrise-photos',
    person: {
      name: 'Lionel Ashgrove',
      email: 'lionel@ashgrove.example',
      facts: [['Trips with us', '4, since 2023']],
    },
    subject: 'Sunrise trip for a photo club',
    labels: ['bookings'],
    messages: [
      them(day(14, '20:47'), [
        'There are nine of us, all with tripods. Could we be on the water by 6:15 AM one Saturday in April?',
      ]),
    ],
  }),
  mail({
    id: 'dog-aboard',
    person: {
      name: 'Tamsin Orchard',
      email: 'tamsin.orchard@example.com',
      facts: [['Trips with us', 'None yet']],
    },
    subject: 'Can our dog come along?',
    labels: [],
    messages: [
      them(day(14, '13:03'), [
        'She is a calm 40-pound retriever mix who has been in a canoe before. We have her own life jacket.',
      ]),
    ],
  }),
  mail({
    id: 'sunglasses',
    person: {
      name: 'Percival Dunn',
      email: 'percival@dunn.example',
      facts: [['Trips with us', '1, on Mar 7']],
    },
    subject: 'Sunglasses in kayak 4, maybe',
    labels: ['lost'],
    who: 'me',
    messages: [
      them(day(13, '11:16'), [
        'Brown frames in a soft case. They might be in the back hatch of kayak 4, or at the bottom of the lake.',
      ]),
    ],
  }),
  mail({
    id: 'scout-overnight',
    person: {
      name: 'Maribel Quist',
      email: 'maribel@quist.example',
      facts: [
        ['Trips with us', '6, since 2021'],
        ['Next trip', 'Not set'],
      ],
    },
    subject: 'Overnight on Heron Island for 12 scouts',
    labels: ['schools', 'bookings'],
    messages: [
      them(day(12, '15:35'), [
        'We would need six canoes and a guide from Friday evening to Sunday noon. Any weekend in June works for us.',
        'Do you still lend the big water jugs?',
      ]),
    ],
  }),
  mail({
    id: 'gift-card',
    person: {
      name: 'Emmett Sorley',
      email: 'emmett@sorley.example',
      facts: [['Trips with us', '2, since 2025']],
    },
    subject: 'A gift card that can’t be used online',
    labels: ['refunds'],
    who: 'me',
    messages: [
      them(day(11, '12:09'), [
        'It says the code has been used, but we have not opened the envelope until today. The number on the back ends in 0000.',
      ]),
    ],
  }),
  // Waiting on someone else.
  mail({
    id: 'dock-permit',
    person: {
      name: 'Idris Fennimore',
      email: 'idris@lakeoffice.example',
      facts: [['Works at', 'The lake office']],
    },
    subject: 'Permit for the longer dock',
    labels: [],
    status: 'waiting',
    who: 'me',
    messages: [
      reply('me', 'idris@lakeoffice.example', day(10, '10:00'), [
        'Here are the drawings for the longer dock at the south landing. What else do you need from us?',
      ]),
      them(day(11, '09:30'), [
        'These look complete. The board meets on the 24th, and I’ll write the day after.',
      ]),
    ],
  }),
  mail({
    id: 'paddle-order',
    person: {
      name: 'Cordelia Mapes',
      email: 'orders@mapespaddles.example',
      facts: [['Works at', 'Mapes Paddles']],
    },
    subject: 'Your order of 14 ash paddles',
    labels: ['gear'],
    status: 'waiting',
    who: 'marisol',
    messages: [
      them(day(10, '14:45'), [
        'Twelve of the fourteen are ready. The last two need another coat of varnish, so the box ships on Friday.',
      ]),
    ],
  }),
  mail({
    id: 'lake-cleanup',
    person: {
      name: 'Beatrix Holloway',
      email: 'beatrix.holloway@example.org',
      facts: [['Trips with us', 'Every spring cleanup']],
    },
    subject: 'Spring cleanup: how many boats?',
    labels: [],
    status: 'waiting',
    who: 'osric',
    messages: [
      reply('osric', 'beatrix.holloway@example.org', day(9, '16:20'), [
        'We can lend ten canoes and the flat barge. Do you have a count of volunteers yet?',
      ]),
    ],
  }),
  mail({
    id: 'fourth-grade',
    person: {
      name: 'Joaquin Merrifield',
      email: 'j.merrifield@pinegate-school.example',
      facts: [['Trips with us', '1, in 2025']],
    },
    subject: 'Fourth graders and the short loop',
    labels: ['schools'],
    status: 'waiting',
    who: 'dev',
    messages: [
      them(day(9, '08:12'), ['How long is the short loop with 22 students?']),
      reply('dev', 'j.merrifield@pinegate-school.example', day(9, '09:40'), [
        'About 50 minutes with stops. Which morning suits you?',
      ]),
    ],
  }),
  mail({
    id: 'deposit-check',
    person: {
      name: 'Nadia Pellworth',
      email: 'nadia@pellworth.example',
      facts: [['Trips with us', '3, since 2024']],
    },
    subject: 'Deposit for the June wedding party',
    labels: ['bookings'],
    status: 'waiting',
    who: 'me',
    messages: [
      reply('me', 'nadia@pellworth.example', day(8, '13:15'), [
        'I’ve held eight tandems for June 13. The deposit is $200, and the balance is due the week before.',
      ]),
    ],
  }),
  mail({
    id: 'roof-rack',
    person: {
      name: 'Silas Varley',
      email: 'silas.varley@example.net',
      facts: [['Trips with us', '1, in 2025']],
    },
    subject: 'Straps for a roof rack',
    labels: ['gear'],
    status: 'waiting',
    messages: [
      reply('marisol', 'silas.varley@example.net', day(5, '10:32'), [
        'We lend them with a rental. What car do you drive?',
      ]),
    ],
  }),
  mail({
    id: 'newspaper',
    person: {
      name: 'Greta Oakhurst',
      email: 'greta@lakeledger.example',
      facts: [['Works at', 'The Lake Ledger']],
    },
    subject: 'A story about the lake in spring',
    labels: [],
    status: 'waiting',
    who: 'me',
    messages: [
      them(day(4, '11:00'), [
        'I would like to come along on a sunrise trip and take a few notes.',
      ]),
      reply('me', 'greta@lakeledger.example', day(4, '11:48'), [
        'We’d love that. Which Saturday in April suits you?',
      ]),
    ],
  }),
  // Done.
  mail({
    id: 'canoe-7-leak',
    person: {
      name: 'Orrin Castellane',
      email: 'orrin@castellane.example',
      facts: [['Trips with us', '7, since 2020']],
    },
    subject: 'Canoe 7 has a slow leak',
    labels: ['gear'],
    status: 'done',
    who: 'marisol',
    messages: [
      them(day(10, '17:20'), [
        'We had about an inch of water in it after two hours. The rest of the day was lovely.',
      ]),
      reply('marisol', 'orrin@castellane.example', day(11, '08:35'), [
        'Thank you for telling us. It’s patched, and your next hour is on us.',
      ]),
    ],
    notes: [
      note(
        'marisol',
        day(11, '08:36'),
        'Please keep canoe 7 off the list until Friday so the resin can cure.'
      ),
    ],
  }),
  mail({
    id: 'seventieth',
    person: {
      name: 'Pilar Dunmore',
      email: 'pilar@dunmore.example',
      facts: [
        ['Trips with us', 'None yet'],
        ['Next trip', 'Sat, Mar 28, 11:00 AM'],
      ],
    },
    subject: 'Two canoes for a birthday',
    labels: ['bookings'],
    status: 'done',
    who: 'me',
    messages: [
      them(day(5, '19:14'), [
        'She turns 70 on the 28th and has wanted to do this since we moved to the lake. Are two canoes free that morning?',
      ]),
      reply('me', 'pilar@dunmore.example', day(6, '08:50'), [
        'They are, and we’ll tie a balloon to hers. You’re booked for 11:00 AM.',
      ]),
    ],
  }),
  mail({
    id: 'red-hat',
    person: {
      name: 'Ferdie Lomax',
      email: 'ferdie.lomax@example.com',
      facts: [['Trips with us', '2, since 2025']],
    },
    subject: 'Found my red hat, thank you',
    labels: ['lost'],
    status: 'done',
    who: 'osric',
    messages: [
      them(day(3, '12:41'), [
        'It was on the hook by the door, right where you said. Thank you!',
      ]),
    ],
  }),
  mail({
    id: 'opening-hours',
    person: {
      name: 'Winifred Tarrant',
      email: 'winifred@tarrant.example',
      facts: [['Trips with us', 'None yet']],
    },
    subject: 'What time do you open on weekdays?',
    labels: [],
    status: 'done',
    who: 'dev',
    messages: [
      them(day(2, '09:05'), ['And is there somewhere to leave a car all day?']),
      reply('dev', 'winifred@tarrant.example', day(2, '09:22'), [
        'We open at 8:00 AM from April to October. Parking by the south landing is free.',
      ]),
    ],
  }),
];

/** Mail on its way in, for the button that looks for more. Rules sort it. */
const coming = (): Conversation[] => [
  mail({
    id: 'sixth-graders',
    person: {
      name: 'Leocadia Frame',
      email: 'l.frame@alderbank-school.example',
      facts: [['Trips with us', 'None yet']],
    },
    subject: 'A morning on the lake for our science class',
    labels: [],
    unread: true,
    messages: [
      them(day(16, '09:52'), [
        'We have 26 students studying water plants. Could a guide show them the lily beds?',
      ]),
    ],
  }),
  mail({
    id: 'water-bottle',
    person: {
      name: 'Barnaby Holt',
      email: 'barnaby.holt@example.com',
      facts: [['Trips with us', '1, on Sunday']],
    },
    subject: 'Did a steel bottle turn up?',
    labels: [],
    unread: true,
    messages: [
      them(day(16, '09:53'), [
        'I think I left it on the bench at the north landing. It has a heron on it.',
      ]),
    ],
  }),
  mail({
    id: 'gear-news',
    person: {
      name: 'Trailhead Gear Monthly',
      email: 'news@trailhead-gear.example',
      facts: [['Trips with us', 'A newsletter']],
    },
    subject: 'Spring paddles, tested',
    labels: [],
    unread: true,
    messages: [
      them(day(16, '09:54'), [
        'Nine paddles, one lake and a very patient dog.',
        'Not for you? Unsubscribe any time.',
      ]),
    ],
  }),
];

const condition = (where: Where, test: Test, text: string): Condition => ({
  id: id('c'),
  where,
  test,
  text,
});

export function makeMail(): Mail {
  made = 0;
  return {
    started: Date.now(),
    conversations: conversations(),
    coming: coming(),
    // Back tomorrow, whatever the hour: the demo's clock stays inside its day.
    away: {
      dev: { from: beforeToday(3, '15:00'), to: beforeToday(-1, '09:00') },
    },
    drafts: [
      {
        id: 'field-day',
        to: ['b.osei@brookhollow-school.example'],
        cc: [],
        subject: 'Field day on May 21',
        text: 'Good morning, Coach.\n\nTwo groups of 17 is just right. The first can be on the water at 10:00 AM and the second at 12:15 PM, which has you back on the bus by 2:15 PM.\n\nLoonwater Paddle Co.',
        files: [],
        savedAt: day(16, '09:48'),
        failed: 'You were offline.',
      },
      {
        id: 'summer-help',
        to: ['osric@loonwater.example'],
        cc: [],
        subject: 'Summer help',
        text: 'Hi Osric,\n\nI’d like to have two people at the south landing by Memorial Day. Here’s who wrote to us in',
        files: [],
        savedAt: day(15, '17:10'),
      },
      {
        id: 'reply-rained-out',
        conversation: 'rained-out',
        to: ['ambrose@kell.example'],
        cc: [],
        subject: 'Re: Refund for the rained-out trip',
        text: 'Of course. $60 goes back to the same card today, and it takes a few days to',
        files: [],
        savedAt: day(16, '08:31'),
      },
    ],
    labels: [
      { id: 'bookings', name: 'Bookings', color: '#0f766e' },
      { id: 'schools', name: 'School groups', color: '#4258ff' },
      { id: 'lost', name: 'Lost and found', color: '#d98a00' },
      { id: 'refunds', name: 'Refunds', color: '#d6405f' },
      { id: 'gear', name: 'Gear', color: '#7a5cc7' },
    ],
    rules: [
      {
        id: 'trip-dates',
        name: 'Trip dates',
        on: true,
        any: [
          condition('subject', 'has', 'book'),
          condition('subject', 'has', 'reserve'),
          condition('subject', 'has', 'move'),
        ],
        label: 'bookings',
      },
      {
        id: 'schools',
        name: 'Schools',
        on: true,
        any: [
          condition('from', 'ends', '-school.example'),
          condition('message', 'has', 'students'),
        ],
        label: 'schools',
        who: 'dev',
      },
      {
        id: 'lost-things',
        name: 'Lost things',
        on: true,
        any: [
          condition('message', 'has', 'left'),
          condition('message', 'has', 'lost'),
        ],
        label: 'lost',
        who: 'osric',
      },
      {
        id: 'newsletters',
        name: 'Newsletters',
        on: false,
        any: [condition('message', 'has', 'unsubscribe')],
        done: true,
      },
    ],
    replies: [
      {
        id: 'directions',
        name: 'Directions',
        text: 'We’re at the south landing, a mile past the lake office. Parking is free, and the racks are behind the green shed.',
      },
      {
        id: 'what-to-bring',
        name: 'What to bring',
        text: 'Bring water, a hat and shoes that can get wet. We have life jackets for everyone from 30 pounds up.',
      },
      {
        id: 'wind',
        name: 'Called off for wind',
        text: 'The wind is over 15 mph today, so we’re keeping the boats in. You can pick another day or have your deposit back.',
      },
    ],
    searches: [],
  };
}
