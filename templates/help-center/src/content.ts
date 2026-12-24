/**
 * Everything Skyfern Air's help center says. The airline, its cities, its
 * flights, its fares and its rules are invented for this template.
 */
import type { SearchEntry } from './blocks/site-search';

export const SITE = {
  name: 'Skyfern',
  line: 'Answers about bags, bookings, refunds and flying with us.',
  about: 'Short hops and long hauls from Harrowgate and Northvale, since 2009.',
  phone: '+1 555 0142 7700',
};

export const ALERT = {
  title: 'Winter storms in Northvale.',
  text: 'Change flights to or from Northvale until December 20 at no cost.',
  to: '/articles/change-a-flight',
};

/** Something an article says, in order. */
export type Piece =
  | { kind: 'text'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'steps'; items: string[] }
  | { kind: 'note'; text: string }
  | { kind: 'table'; label: string; columns: string[]; rows: string[][] };

export interface ArticlePart {
  id: string;
  title: string;
  pieces: Piece[];
}

export interface Article {
  slug: string;
  topic: string;
  /** The box it sits in on its topic's page. */
  shelf: string;
  title: string;
  /** The answer in a line or two, which the article opens with. */
  short: string[];
  updated: string;
  minutes: number;
  keywords?: string[];
  parts: ArticlePart[];
}

export interface Topic {
  id: string;
  icon: string;
  title: string;
  text: string;
  questions: { question: string; answer: string }[];
}

export const TOPICS: Topic[] = [
  {
    id: 'bookings',
    icon: 'calendar-days',
    title: 'Bookings and changes',
    text: 'Change a date, a name or a seat, or cancel.',
    questions: [
      {
        question: 'Can I hold a fare while I decide?',
        answer:
          'Yes, for 24 hours. Choose Hold on the last step, and pay before the time on your email.',
      },
      {
        question: 'Do I pay again if the new flight costs less?',
        answer:
          'No. On Standard and Flex you get the difference back as a travel credit.',
      },
      {
        question: 'Can someone else change my booking?',
        answer:
          'Anyone with the booking code and your last name can, so keep the code to yourself.',
      },
    ],
  },
  {
    id: 'baggage',
    icon: 'suitcase-rolling',
    title: 'Baggage',
    text: 'What to bring on board, what to check in, and what to do when a bag goes astray.',
    questions: [
      {
        question: 'Can I bring a coat as well as my cabin bag?',
        answer:
          'Yes. A coat, a small bag of food from the airport and a book don’t count toward your allowance.',
      },
      {
        question: 'Do you weigh cabin bags?',
        answer: 'Sometimes, at busy gates. Keep it under 10 kg to be safe.',
      },
      {
        question: 'Can I pay for a bag at the airport?',
        answer:
          'Yes, but it costs less to add it online up to 3 hours before your flight.',
      },
    ],
  },
  {
    id: 'check-in',
    icon: 'ticket',
    title: 'Check-in and boarding',
    text: 'Online check-in, passes and gate times.',
    questions: [
      {
        question: 'Do I need to print my boarding pass?',
        answer: 'No. The one on your phone works at every gate we fly from.',
      },
      {
        question: 'Can I sit with the people I booked with?',
        answer:
          'We seat a booking together when we can. Choose seats in advance to be sure.',
      },
    ],
  },
  {
    id: 'refunds',
    icon: 'credit-card',
    title: 'Refunds and credits',
    text: 'Money back, travel credits and receipts.',
    questions: [
      {
        question: 'Is a credit worth more than a refund?',
        answer:
          'If we canceled the flight, yes: a credit is worth 10% more than you paid.',
      },
      {
        question: 'Can I give my credit to someone else?',
        answer: 'You can book for anyone with it, but it stays in your name.',
      },
    ],
  },
  {
    id: 'assistance',
    icon: 'wheelchair',
    title: 'Special assistance',
    text: 'Wheelchairs, medical needs, pets and traveling with a baby.',
    questions: [
      {
        question: 'Does assistance cost anything?',
        answer: 'No. Ask for it when you book, or up to 48 hours before.',
      },
      {
        question: 'Can I fly while pregnant?',
        answer:
          'Yes, until the end of week 36. From week 28, bring a note from your doctor.',
      },
    ],
  },
  {
    id: 'rewards',
    icon: 'star',
    title: 'Skyfern Rewards',
    text: 'Earning points, spending them and status.',
    questions: [
      {
        question: 'Is it free to join?',
        answer: 'Yes, and points count from your next flight.',
      },
      {
        question: 'Can my family pool points?',
        answer: 'Up to six people at one address can share an account.',
      },
    ],
  },
];

export const ARTICLES: Article[] = [
  {
    slug: 'carry-on-size',
    topic: 'baggage',
    shelf: 'Carry-on',
    title: 'How much can I bring on board?',
    short: [
      'One cabin bag up to 10 kg and 56 × 36 × 23 cm, on every fare but Lite.',
      'One personal item that fits under the seat in front, 40 × 30 × 15 cm.',
    ],
    updated: 'November 30, 2026',
    minutes: 3,
    keywords: ['carry-on', 'cabin bag', 'hand luggage', 'size'],
    parts: [
      {
        id: 'by-fare',
        title: 'Allowance by fare',
        pieces: [
          {
            kind: 'table',
            label: 'Cabin allowance by fare',
            columns: ['Fare', 'Cabin bag', 'Personal item'],
            rows: [
              ['Lite', 'None', '1'],
              ['Standard', '1 × 10 kg', '1'],
              ['Flex', '1 × 10 kg', '1'],
              ['Business', '2 × 10 kg', '1'],
            ],
          },
          {
            kind: 'note',
            text: 'When the cabin is full, gate staff may check your cabin bag into the hold. It’s free, and it comes back on the belt.',
          },
        ],
      },
      {
        id: 'add-a-bag',
        title: 'Add a bag to your booking',
        pieces: [
          {
            kind: 'steps',
            items: [
              'Find your booking on the help center’s front page.',
              'Choose Bags, then the flight.',
              'Pick the bag and pay.',
              'Your boarding pass shows it from then on.',
            ],
          },
        ],
      },
      {
        id: 'liquids',
        title: 'Liquids',
        pieces: [
          {
            kind: 'text',
            text: 'Liquids in your cabin bag go in containers of 100 ml or less, in one clear bag. Medicine and baby food can be more: show them at security.',
          },
        ],
      },
    ],
  },
  {
    slug: 'liquids',
    topic: 'baggage',
    shelf: 'Carry-on',
    title: 'Liquids, gels and sprays',
    short: [
      'Containers of 100 ml or less, all in one clear bag of up to a liter.',
    ],
    updated: 'October 12, 2026',
    minutes: 2,
    keywords: ['toiletries', 'perfume', 'water'],
    parts: [
      {
        id: 'what-counts',
        title: 'What counts as a liquid',
        pieces: [
          {
            kind: 'list',
            items: [
              'Anything you can pour, spread or spray: toothpaste, honey and hair gel too.',
              'An empty bottle doesn’t count, so bring one and fill it after security.',
            ],
          },
        ],
      },
      {
        id: 'more-than-100',
        title: 'When you can bring more',
        pieces: [
          {
            kind: 'text',
            text: 'Medicine, baby milk and food for a medical diet can go over the limit. Take them out of your bag and tell the officer before you’re screened.',
          },
        ],
      },
    ],
  },
  {
    slug: 'instruments',
    topic: 'baggage',
    shelf: 'Carry-on',
    title: 'Musical instruments in the cabin',
    short: [
      'A violin or a small guitar can take the place of your cabin bag.',
      'Anything bigger needs a seat of its own, at the lowest fare on the flight.',
    ],
    updated: 'August 4, 2026',
    minutes: 2,
    keywords: ['guitar', 'violin', 'cello'],
    parts: [
      {
        id: 'book-a-seat',
        title: 'Book a seat for it',
        pieces: [
          {
            kind: 'text',
            text: 'Call us with your booking code. We’ll add a window seat beside yours, with no taxes to pay on it.',
          },
        ],
      },
    ],
  },
  {
    slug: 'checked-bags',
    topic: 'baggage',
    shelf: 'Checked bags',
    title: 'Checked bag allowance by fare',
    short: [
      'Flex has one bag of 23 kg and Business two of 32 kg. Lite and Standard have none.',
    ],
    updated: 'November 30, 2026',
    minutes: 2,
    keywords: ['hold', 'luggage', 'suitcase', 'extra bag'],
    parts: [
      {
        id: 'allowance',
        title: 'What each fare includes',
        pieces: [
          {
            kind: 'table',
            label: 'Checked bags by fare',
            columns: ['Fare', 'Included', 'Each extra bag'],
            rows: [
              ['Lite', 'None', '$39'],
              ['Standard', 'None', '$35'],
              ['Flex', '1 × 23 kg', '$35'],
              ['Business', '2 × 32 kg', '$30'],
            ],
          },
          {
            kind: 'text',
            text: 'Prices are for a bag added online. At the airport each costs $15 more.',
          },
        ],
      },
      {
        id: 'heavy',
        title: 'Heavy bags',
        pieces: [
          {
            kind: 'text',
            text: 'A bag between 23 and 32 kg costs $25 on top. We can’t take one over 32 kg, so split it in two.',
          },
        ],
      },
    ],
  },
  {
    slug: 'sports-gear',
    topic: 'baggage',
    shelf: 'Sports and special items',
    title: 'Bikes, skis and surfboards',
    short: [
      'Each travels as an extra bag, up to 32 kg and 2.5 m long. Tell us 24 hours ahead.',
    ],
    updated: 'October 12, 2026',
    minutes: 3,
    keywords: ['bicycle', 'golf', 'ski'],
    parts: [
      {
        id: 'pack-it',
        title: 'Pack it',
        pieces: [
          {
            kind: 'steps',
            items: [
              'Use a hard case or a padded bag.',
              'On a bike, turn the handlebars, take the pedals off and let some air out.',
              'Hand it in at the big-bag desk, not on the belt.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'delayed-bag',
    topic: 'baggage',
    shelf: 'Delayed, damaged or lost',
    title: 'What if my bag is delayed or damaged?',
    short: [
      'Tell the Skyfern desk before you leave the airport, and keep your bag tag.',
      'We’ll bring a delayed bag to you, and refund what you need in the meantime.',
    ],
    updated: 'December 1, 2026',
    minutes: 4,
    keywords: ['late', 'lost', 'missing', 'broken', 'claim'],
    parts: [
      {
        id: 'delayed',
        title: 'Your bag didn’t arrive',
        pieces: [
          {
            kind: 'steps',
            items: [
              'Show your bag tag at the desk and get a report number.',
              'Give us the address you’re staying at.',
              'We text you when the bag lands, and again when it’s on the van.',
            ],
          },
          {
            kind: 'text',
            text: 'Most bags turn up within a day. Buy what you need until then, keep the receipts, and claim up to $100 a day for five days.',
          },
        ],
      },
      {
        id: 'damaged',
        title: 'Your bag arrived damaged',
        pieces: [
          {
            kind: 'text',
            text: 'Report it within 7 days, with a photo. We repair or replace it, or refund the bag fee and what the bag was worth.',
          },
        ],
      },
    ],
  },
  {
    slug: 'change-a-flight',
    topic: 'bookings',
    shelf: 'Changes',
    title: 'Can I change my flight?',
    short: [
      'Yes, up to 2 hours before departure. Flex and Business pay only the difference in fare.',
    ],
    updated: 'December 14, 2026',
    minutes: 3,
    keywords: ['reschedule', 'date', 'storm', 'weather'],
    parts: [
      {
        id: 'what-it-costs',
        title: 'What it costs',
        pieces: [
          {
            kind: 'table',
            label: 'Change fees by fare',
            columns: ['Fare', 'Fee', 'Difference in fare'],
            rows: [
              ['Lite', '$60', 'You pay it'],
              ['Standard', '$30', 'You pay it'],
              ['Flex', 'None', 'You pay it'],
              ['Business', 'None', 'You pay it'],
            ],
          },
        ],
      },
      {
        id: 'storms',
        title: 'Storms in Northvale',
        pieces: [
          {
            kind: 'note',
            text: 'Flying to or from Northvale by December 20? Change to any flight before the end of January, with no fee and no difference to pay, on every fare.',
          },
        ],
      },
    ],
  },
  {
    slug: 'change-a-name',
    topic: 'bookings',
    shelf: 'Changes',
    title: 'Can I change the name on my ticket?',
    short: [
      'We fix a spelling mistake for free. A ticket can’t move to another person.',
    ],
    updated: 'September 2, 2026',
    minutes: 2,
    keywords: ['typo', 'spelling', 'passport'],
    parts: [
      {
        id: 'fix-a-typo',
        title: 'Fix a mistake',
        pieces: [
          {
            kind: 'text',
            text: 'Send us the booking code and the name as it is on your passport. Up to three letters, or a new last name after a wedding, takes a few minutes.',
          },
        ],
      },
    ],
  },
  {
    slug: 'cancel-a-booking',
    topic: 'bookings',
    shelf: 'Cancel',
    title: 'Cancel a booking',
    short: [
      'Cancel any fare within 24 hours of booking for a full refund. After that it depends on the fare.',
    ],
    updated: 'November 30, 2026',
    minutes: 2,
    keywords: ['refund', 'ticket'],
    parts: [
      {
        id: 'after-a-day',
        title: 'After the first day',
        pieces: [
          {
            kind: 'list',
            items: [
              'Flex and Business fares can be canceled for a refund up to 24 hours before departure.',
              'Standard fares turn into a travel credit.',
              'Lite fares get their taxes back.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'check-in-times',
    topic: 'check-in',
    shelf: 'Before you fly',
    title: 'When does check-in open and close?',
    short: [
      'Online, from 48 hours to 1 hour before departure. At the airport, the desk closes 45 minutes before.',
    ],
    updated: 'October 12, 2026',
    minutes: 2,
    keywords: ['boarding pass', 'gate', 'desk'],
    parts: [
      {
        id: 'the-day',
        title: 'On the day',
        pieces: [
          {
            kind: 'table',
            label: 'Times before departure',
            columns: ['Before departure', 'What happens'],
            rows: [
              ['3 hours', 'The bag drop opens.'],
              ['45 minutes', 'The desk and the bag drop close.'],
              ['30 minutes', 'Boarding starts.'],
              ['15 minutes', 'The gate closes.'],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'refund-canceled-flight',
    topic: 'refunds',
    shelf: 'Refunds',
    title: 'How do I get a refund for a canceled flight?',
    short: [
      'If we cancel, choose a full refund to your card or a travel credit worth 10% more.',
    ],
    updated: 'December 14, 2026',
    minutes: 3,
    keywords: ['money back', 'canceled', 'cancelled', 'cancellation', 'ticket'],
    parts: [
      {
        id: 'ask',
        title: 'Ask for it',
        pieces: [
          {
            kind: 'steps',
            items: [
              'Open the link in the email that says your flight is canceled.',
              'Choose a refund, a credit or another flight.',
              'We confirm it by email, usually within the hour.',
            ],
          },
        ],
      },
      {
        id: 'when',
        title: 'When it arrives',
        pieces: [
          {
            kind: 'text',
            text: 'Card refunds take 5 to 10 working days from when we confirm them. A credit is ready at once.',
          },
        ],
      },
    ],
  },
  {
    slug: 'travel-credits',
    topic: 'refunds',
    shelf: 'Credits',
    title: 'How long do travel credits last?',
    short: [
      'Twelve months from the day you get one. Book by then, and fly any time.',
    ],
    updated: 'August 4, 2026',
    minutes: 1,
    keywords: ['voucher', 'expire'],
    parts: [
      {
        id: 'use-it',
        title: 'Use one',
        pieces: [
          {
            kind: 'text',
            text: 'Type its code on the payment step. What you don’t spend stays on it, and a refund for a trip paid by credit goes back to the credit.',
          },
        ],
      },
    ],
  },
  {
    slug: 'wheelchair',
    topic: 'assistance',
    shelf: 'Getting around',
    title: 'How do I book a wheelchair at the airport?',
    short: [
      'Add it to your booking up to 48 hours before you fly. It’s free, from the curb to your seat.',
    ],
    updated: 'November 30, 2026',
    minutes: 2,
    keywords: ['mobility', 'disabled', 'access'],
    parts: [
      {
        id: 'your-own',
        title: 'Bring your own',
        pieces: [
          {
            kind: 'text',
            text: 'Wheelchairs and walkers fly free and don’t count as bags. Keep yours to the gate, and it’ll be waiting at the door when you land.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pets',
    topic: 'assistance',
    shelf: 'Animals',
    title: 'Can I travel with my dog or cat?',
    short: [
      'Yes. Up to 8 kg with its carrier, it rides under the seat in front. Bigger pets go in the hold.',
    ],
    updated: 'October 12, 2026',
    minutes: 3,
    keywords: ['pet', 'animal', 'carrier'],
    parts: [
      {
        id: 'in-the-cabin',
        title: 'In the cabin',
        pieces: [
          {
            kind: 'list',
            items: [
              'A soft carrier of up to 45 × 28 × 24 cm.',
              '$55 each way, and four pets at most on a flight, so ask early.',
              'A vaccination record from your vet.',
            ],
          },
        ],
      },
      {
        id: 'service-dogs',
        title: 'Service dogs',
        pieces: [
          {
            kind: 'text',
            text: 'They fly free at your feet, on every route. Tell us 48 hours ahead so we can seat you with room.',
          },
        ],
      },
    ],
  },
  {
    slug: 'earn-points',
    topic: 'rewards',
    shelf: 'Points',
    title: 'How do I earn points?',
    short: [
      'Five points for each dollar you spend on fares, and one for each on bags and seats.',
    ],
    updated: 'September 2, 2026',
    minutes: 2,
    keywords: ['miles', 'loyalty', 'status'],
    parts: [
      {
        id: 'status',
        title: 'What status adds',
        pieces: [
          {
            kind: 'table',
            label: 'Status levels',
            columns: ['Level', 'Flights a year', 'What you get'],
            rows: [
              ['Fern', '0', 'Points on every flight'],
              ['Silver Fern', '12', 'Seats for free and a quarter more points'],
              [
                'Gold Fern',
                '30',
                'The lounge, a free bag and half as many points again',
              ],
            ],
          },
        ],
      },
    ],
  },
];

export const topicOf = (id: string | undefined): Topic | undefined =>
  TOPICS.find(topic => topic.id === id);

export const articleOf = (slug: string | undefined): Article | undefined =>
  ARTICLES.find(article => article.slug === slug);

export const articlesIn = (topic: string): Article[] =>
  ARTICLES.filter(article => article.topic === topic);

/** The answers most people come for, on the front page. */
export const POPULAR = [
  'carry-on-size',
  'refund-canceled-flight',
  'change-a-name',
  'check-in-times',
  'delayed-bag',
  'wheelchair',
  'pets',
  'travel-credits',
].flatMap(slug => articleOf(slug) ?? []);

const wordsOf = (piece: Piece): string =>
  piece.kind === 'table'
    ? piece.rows.flat().join(' ')
    : 'items' in piece
      ? piece.items.join(' ')
      : piece.text;

/** A quick answer's place on its topic's page, from its question's words. */
export const answerId = (question: string): string =>
  question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** What the search looks through: every article and quick answer. */
export const ENTRIES: SearchEntry[] = [
  ...ARTICLES.map(article => ({
    to: `/articles/${article.slug}`,
    title: article.title,
    group: topicOf(article.topic)?.title ?? '',
    text: article.short.join(' '),
    body: article.parts
      .flatMap(part => [part.title, ...part.pieces.map(wordsOf)])
      .join(' '),
    keywords: article.keywords,
  })),
  ...TOPICS.flatMap(topic =>
    topic.questions.map(({ question, answer }) => ({
      to: `/topics/${topic.id}#${answerId(question)}`,
      title: question,
      group: topic.title,
      text: answer,
    }))
  ),
];

/** The searches the front page and an empty page of results offer. */
export const TRIES = ['refund', 'carry-on', 'change', 'pet'];

export interface Flight {
  number: string;
  from: string;
  to: string;
  departs: string;
  arrives: string;
  gate: string;
  status: 'On time' | 'Boarding' | 'Delayed' | 'Canceled' | 'Landed';
  note?: string;
}

/** Today's flights, on the invented day this site is set. */
export const FLIGHTS: Flight[] = [
  {
    number: 'SF 108',
    from: 'Harrowgate',
    to: 'Port Linnet',
    departs: '06:40',
    arrives: '08:05',
    gate: 'A3',
    status: 'Landed',
  },
  {
    number: 'SF 214',
    from: 'Harrowgate',
    to: 'Northvale',
    departs: '09:15',
    arrives: '11:50',
    gate: 'B7',
    status: 'Delayed',
    note: 'Now leaves at 10:40, because of snow in Northvale.',
  },
  {
    number: 'SF 231',
    from: 'Northvale',
    to: 'Harrowgate',
    departs: '10:05',
    arrives: '12:35',
    gate: 'C2',
    status: 'Canceled',
    note: 'Choose a refund or another flight from your email.',
  },
  {
    number: 'SF 340',
    from: 'Harrowgate',
    to: 'Isla Verano',
    departs: '11:20',
    arrives: '16:45',
    gate: 'B2',
    status: 'Boarding',
  },
  {
    number: 'SF 412',
    from: 'Port Linnet',
    to: 'Harrowgate',
    departs: '13:30',
    arrives: '14:55',
    gate: 'D4',
    status: 'On time',
  },
  {
    number: 'SF 518',
    from: 'Harrowgate',
    to: 'Saltmere',
    departs: '15:10',
    arrives: '17:00',
    gate: 'A6',
    status: 'On time',
  },
  {
    number: 'SF 626',
    from: 'Northvale',
    to: 'Isla Verano',
    departs: '18:25',
    arrives: '22:10',
    gate: 'C5',
    status: 'On time',
  },
];

/** Flights that left within 15 minutes of their time, by week, in percent. */
export const ON_TIME = [
  { week: 'Nov 2', share: 91 },
  { week: 'Nov 9', share: 93 },
  { week: 'Nov 16', share: 90 },
  { week: 'Nov 23', share: 86 },
  { week: 'Nov 30', share: 89 },
  { week: 'Dec 7', share: 78 },
];

/** The one booking the front page's form knows. */
export const BOOKING = {
  code: 'K7Q2LM',
  lastName: 'Reyes',
  trip: 'Harrowgate to Northvale',
  flight: 'SF 214',
  day: 'December 12',
  fare: 'Flex',
  bags: 'One cabin bag, one checked bag',
};

export const CONTACT = [
  {
    icon: 'phone',
    title: 'Call us',
    text: `${SITE.phone}, any time, every day.`,
    action: 'Call now',
    href: 'tel:+155501427700',
  },
  {
    icon: 'envelope',
    title: 'Send a message',
    text: 'We reply by email within one working day.',
    action: 'Write to us',
    to: '/contact',
  },
];
