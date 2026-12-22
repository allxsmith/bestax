// Everything the site says. Glasspier, its people, its venue and its town
// are invented. Swap this file for your own conference, or for your API.

export const EVENT = {
  name: 'Glasspier',
  year: '2027',
  line: 'Two days on the water for people who build the web',
  dates: 'June 17–18, 2027',
  town: 'Port Aldine',
  venue: 'Glasspier Hall',
  email: 'hello@glasspier.example',
  /** When the doors open on day one, Port Aldine time. */
  doors: new Date('2027-06-17T08:30:00+01:00'),
};

export const NAV = [
  { label: 'Schedule', to: '/schedule' },
  { label: 'Speakers', to: '/speakers' },
  { label: 'Tickets', to: '/tickets' },
  { label: 'Venue', to: '/venue' },
  { label: 'Speak', to: '/speak' },
];

export type Tone = 'primary' | 'link' | 'info' | 'success' | 'warning';
export type TrackId =
  'build' | 'design' | 'a11y' | 'perf' | 'keynote' | 'lightning';

export const TRACKS: Record<
  TrackId,
  { label: string; tone: Tone | 'dark'; icon: string }
> = {
  build: { label: 'Build', tone: 'link', icon: 'code' },
  design: { label: 'Design', tone: 'info', icon: 'pen-ruler' },
  a11y: { label: 'Accessibility', tone: 'success', icon: 'universal-access' },
  perf: { label: 'Performance', tone: 'warning', icon: 'gauge-high' },
  keynote: { label: 'Keynote', tone: 'dark', icon: 'star' },
  lightning: { label: 'Lightning talks', tone: 'primary', icon: 'bolt' },
};

/** The four tracks a talk is filed under, for the filters. */
export const FILTER_TRACKS: TrackId[] = ['build', 'design', 'a11y', 'perf'];

export const TRACK_BLURBS: Array<
  [track: TrackId, text: string, talks: number]
> = [
  [
    'build',
    'Frameworks, servers and the plumbing in between, from people who run them in production.',
    12,
  ],
  [
    'design',
    'Design systems, tokens, docs and the handoff that actually works.',
    11,
  ],
  [
    'a11y',
    'Making things everyone can use, and the testing that proves it.',
    9,
  ],
  [
    'perf',
    'Faster pages on real phones and real networks, measured in the field.',
    8,
  ],
];

export interface Speaker {
  id: string;
  name: string;
  role: string;
  company: string;
  track: TrackId;
  city: string;
  /** The talk they give, by its id. */
  talk: string;
  bio: string[];
  site?: string;
  past?: Array<[title: string, where: string]>;
}

export const SPEAKERS: Speaker[] = [
  {
    id: 'amara-okafor',
    name: 'Amara Okafor',
    role: 'Principal engineer',
    company: 'Larchway',
    track: 'keynote',
    city: 'Port Aldine',
    talk: 'the-web-we-keep',
    site: 'amaraokafor.example',
    bio: [
      'Amara leads the web platform team at Larchway, where she spends her days making sure a site built today still works for the person who opens it in ten years. Before that she built public services that had to run on any phone, on any network, for anyone.',
      'She writes about durable front ends, maintains two small libraries for date handling, and gardens badly.',
    ],
    past: [
      ['Layout is a promise', 'Glasspier 2025'],
      ['The boring stack, revisited', 'A meetup in Port Aldine, 2024'],
    ],
  },
  {
    id: 'oskar-lund',
    name: 'Oskar Lund',
    role: 'Browser engineer',
    company: 'Independent',
    track: 'keynote',
    city: 'Tromsø',
    talk: 'what-the-web-forgot',
    site: 'oskarlund.example',
    bio: [
      'Oskar spent twelve years inside two browser engines, most of them on layout and text. He now works for himself, fixing the bugs nobody else has time for.',
      'He keeps a list of web features that shipped, were forgotten and still work, and reads from it on request.',
    ],
    past: [['Text is hard, a tour', 'Glasspier 2026']],
  },
  {
    id: 'tomas-reyes',
    name: 'Tomás Reyes',
    role: 'Design systems lead',
    company: 'Mapleturn',
    track: 'design',
    city: 'Valencia',
    talk: 'tokens-all-the-way-down',
    bio: [
      'Tomás has spent ten years on design systems, the last four keeping Mapleturn’s forty products looking like one company.',
      'He teaches a workshop on tokens every spring and still names his layers.',
    ],
  },
  {
    id: 'priya-natarajan',
    name: 'Priya Natarajan',
    role: 'Accessibility lead',
    company: 'Plumvale Transit',
    track: 'a11y',
    city: 'Chennai',
    talk: 'screen-readers-on-the-742',
    bio: [
      'Priya runs accessibility at Plumvale Transit, where every release is tested on a moving bus by the people who ride it.',
      'She started as a tester and still files the best bug reports on her team.',
    ],
  },
  {
    id: 'jonah-feldt',
    name: 'Jonah Feldt',
    role: 'Performance engineer',
    company: 'Cobaltwing',
    track: 'perf',
    city: 'Hamburg',
    talk: 'ship-less-javascript',
    bio: [
      'Jonah makes Cobaltwing’s booking pages fast on the phones its customers actually own. He measures first and deletes second.',
      'He once removed a carousel and nobody noticed for a year.',
    ],
  },
  {
    id: 'mei-lin-zhou',
    name: 'Mei-Lin Zhou',
    role: 'Engineering manager',
    company: 'Fennel Studio',
    track: 'build',
    city: 'Taipei',
    talk: 'forms-that-forgive',
    bio: [
      'Mei-Lin leads the forms team at Fennel Studio, which is a real team and has more opinions than you would think.',
      'She believes an error message is a small apology and writes them that way.',
    ],
  },
  {
    id: 'kwame-asante',
    name: 'Kwame Asante',
    role: 'Frontend architect',
    company: 'Saltfern Health',
    track: 'build',
    city: 'Accra',
    talk: 'server-components-on-a-tuesday',
    bio: [
      'Kwame looks after the front end of Saltfern Health’s patient portal, where a slow page is a missed appointment.',
      'He moved it to server components one ordinary route at a time.',
    ],
  },
  {
    id: 'sofia-marchetti',
    name: 'Sofia Marchetti',
    role: 'Product designer',
    company: 'Ottermere',
    track: 'design',
    city: 'Turin',
    talk: 'dark-mode-is-a-design-system',
    bio: [
      'Sofia designs Ottermere’s editor, in the dark, on purpose. She has shipped three dark modes and regrets the first two.',
      'She draws every icon at 16 pixels before anything else.',
    ],
  },
  {
    id: 'elif-demir',
    name: 'Elif Demir',
    role: 'Motion designer',
    company: 'Independent',
    track: 'a11y',
    city: 'Izmir',
    talk: 'motion-with-meaning',
    bio: [
      'Elif designs motion for products that have to stay calm: banking, health and one very polite alarm clock.',
      'Her favorite animation is the one you turned off and never missed.',
    ],
  },
  {
    id: 'rafael-costa',
    name: 'Rafael Costa',
    role: 'Web performance consultant',
    company: 'Quietbyte',
    track: 'perf',
    city: 'Porto',
    talk: 'field-data-not-lab-data',
    bio: [
      'Rafael helps teams find out how fast their site is for the people using it, which is rarely how fast it is on the office wifi.',
      'He carries four old phones and will hand you one.',
    ],
  },
  {
    id: 'ines-varga',
    name: 'Ines Varga',
    role: 'Docs lead',
    company: 'Lumenfold',
    track: 'design',
    city: 'Budapest',
    talk: 'docs-your-team-will-read',
    bio: [
      'Ines writes and runs the docs at Lumenfold, and counts the questions that stopped arriving as her favorite number.',
      'She edits with a red pen and a kind voice.',
    ],
  },
  {
    id: 'daniel-mbeki',
    name: 'Daniel Mbeki',
    role: 'Staff engineer',
    company: 'Orchardline',
    track: 'build',
    city: 'Durban',
    talk: 'edge-caching-without-the-tears',
    bio: [
      'Daniel keeps Orchardline’s storefronts quick in forty countries, mostly by caching the right thing in the right place.',
      'He has purged the wrong cache exactly once and tells the story well.',
    ],
  },
];

export const speaker = (id: string) => SPEAKERS.find(s => s.id === id);
export const speakerByName = (name: string) =>
  SPEAKERS.find(s => s.name === name);

export type DayId = 'wed' | 'thu' | 'fri';

export const DAYS: Array<{
  id: DayId;
  label: string;
  short: string;
  date: string;
  icon: string;
}> = [
  {
    id: 'wed',
    label: 'Wed, June 16 · Workshops',
    short: 'Wed 16',
    date: 'Wednesday, June 16',
    icon: 'screwdriver-wrench',
  },
  {
    id: 'thu',
    label: 'Thu, June 17 · Day 1',
    short: 'Thu 17',
    date: 'Thursday, June 17',
    icon: 'sun',
  },
  {
    id: 'fri',
    label: 'Fri, June 18 · Day 2',
    short: 'Fri 18',
    date: 'Friday, June 18',
    icon: 'moon',
  },
];

export const ROOMS = [
  { id: 'hall', label: 'Main Hall', note: '900 seats · ground floor' },
  { id: 'loft', label: 'The Loft', note: '300 seats · level 2, elevator' },
  { id: 'boat', label: 'Boathouse', note: '80 seats · ground floor' },
];

export const roomLabel = (id: string) =>
  ROOMS.find(room => room.id === id)?.label ?? id;

export interface Talk {
  id: string;
  title: string;
  day: DayId;
  /** When it starts, `10:30` on a 24-hour clock, which is also its row in the timetable. */
  time: string;
  ends: string;
  room: string;
  track: TrackId;
  /** The speaker's name. Lightning talks have none. */
  who?: string;
  mins: number;
  kind: string;
  level: string;
  /** A line on the card, such as "Bring a laptop". */
  note?: string;
  about: string[];
  takeaways?: string[];
}

const talk = (
  id: string,
  title: string,
  day: DayId,
  time: string,
  ends: string,
  room: string,
  track: TrackId,
  who: string | undefined,
  about: string[],
  more: Partial<Talk> = {}
): Talk => ({
  id,
  title,
  day,
  time,
  ends,
  room,
  track,
  who,
  mins: 40,
  kind: 'Talk',
  level: 'Intermediate',
  about,
  ...more,
});

export const TALKS: Talk[] = [
  talk(
    'the-web-we-keep',
    'The web we keep: building for the next ten years',
    'thu',
    '09:30',
    '10:15',
    'hall',
    'keynote',
    'Amara Okafor',
    [
      'The pages we build outlive the frameworks we build them with. A look at what has lasted on the web, what hasn’t, and how to choose for the long run.',
      'Amara walks through three sites that are still up after fifteen years, and what the people who made them did without knowing it mattered.',
    ],
    {
      mins: 45,
      kind: 'Keynote',
      level: 'Everyone',
      takeaways: [
        'Three questions to ask before you add a dependency',
        'What a page needs to still open in ten years',
        'How to argue for boring choices and win',
      ],
    }
  ),
  talk(
    'forms-that-forgive',
    'Forms that forgive: validation people don’t hate',
    'thu',
    '10:30',
    '11:10',
    'hall',
    'build',
    'Mei-Lin Zhou',
    [
      'Most forms shout at people for things they haven’t finished typing. This talk is about the other kind: forms that wait, explain and keep what you wrote.',
      'With real numbers from a checkout that stopped losing a fifth of its customers at the address field.',
    ],
    {
      takeaways: [
        'When to validate, and when to wait',
        'Error messages that say what to do next',
        'A summary of problems a screen reader can follow',
      ],
    }
  ),
  talk(
    'tokens-all-the-way-down',
    'Tokens all the way down: theming forty products from one source',
    'thu',
    '10:30',
    '11:10',
    'loft',
    'design',
    'Tomás Reyes',
    [
      'Mapleturn runs forty products, from a booking app to the screens in its own offices, and two years ago each one had its own colors, its own spacing and its own idea of what “primary” meant.',
      'This is the story of moving all of them onto one set of design tokens without a freeze, a rewrite or a single big-bang release: how the tokens are named, how a product overrides them, how dark mode falls out of them for free, and the three migrations that went wrong first.',
    ],
    {
      takeaways: [
        'A naming scheme for tokens that survives a rebrand',
        'A way to migrate one product at a time, behind a flag',
        'The checks that keep forty themes readable in light and dark',
      ],
    }
  ),
  talk(
    'a-screen-reader-in-ten-minutes',
    'Lab: a screen reader in ten minutes',
    'thu',
    '10:30',
    '11:10',
    'boat',
    'a11y',
    'Priya Natarajan',
    [
      'A hands-on lab. In ten minutes you will have a screen reader running, and in forty you will have used it to find three problems on a page you thought was fine.',
    ],
    { kind: 'Lab', level: 'Beginner', note: 'Bring a laptop' }
  ),
  talk(
    'ship-less-javascript',
    'Ship less JavaScript, keep the magic',
    'thu',
    '11:40',
    '12:20',
    'hall',
    'perf',
    'Jonah Feldt',
    [
      'A booking page went from four seconds to one on a mid-range phone, and kept every feature a customer could name. This is what was deleted, what was moved to the server, and what was left alone.',
    ],
    {
      takeaways: [
        'How to find the JavaScript nobody uses',
        'Which features are cheaper as HTML',
        'A budget your team will keep',
      ],
    }
  ),
  talk(
    'dark-mode-is-a-design-system',
    'Dark mode is a design system, not a filter',
    'thu',
    '11:40',
    '12:20',
    'loft',
    'design',
    'Sofia Marchetti',
    [
      'Inverting the colors is where dark mode starts and where most of them stop. Sofia shows what changes when dark is designed: elevation, borders, color at night, and pictures.',
    ]
  ),
  talk(
    'server-components-on-a-tuesday',
    'Server components on an ordinary Tuesday',
    'thu',
    '11:40',
    '12:20',
    'boat',
    'build',
    'Kwame Asante',
    [
      'No launch, no rewrite: one route of a patient portal moved to server components each week for a year. What got faster, what got harder to reason about, and what the team would do differently.',
    ]
  ),
  talk(
    'screen-readers-on-the-742',
    'Screen readers on the 7:42: testing a transit app with its riders',
    'thu',
    '13:30',
    '14:10',
    'hall',
    'a11y',
    'Priya Natarajan',
    [
      'Plumvale Transit tests every release on a moving bus with riders who use a screen reader every day. What they found that no audit did, and how the team changed how it builds.',
    ],
    {
      takeaways: [
        'How to run a test session people want to come back to',
        'What an audit misses and a commute finds',
        'Paying testers fairly',
      ],
    }
  ),
  talk(
    'field-data-not-lab-data',
    'Field data, not lab data: what real phones tell you',
    'thu',
    '13:30',
    '14:10',
    'loft',
    'perf',
    'Rafael Costa',
    [
      'Your lab score is green and your customers are waiting. Rafael shows how to collect what real phones on real networks see, and how to read it without fooling yourself.',
    ]
  ),
  talk(
    'docs-your-team-will-read',
    'Docs your team will actually read',
    'thu',
    '13:30',
    '14:10',
    'boat',
    'design',
    'Ines Varga',
    [
      'Good docs answer the question someone has, where they are, in the words they would use. Ines shares the four page types her team writes and the one they stopped writing.',
    ],
    { level: 'Beginner' }
  ),
  talk(
    'motion-with-meaning',
    'Motion with meaning, and calm without it',
    'thu',
    '14:20',
    '15:00',
    'hall',
    'a11y',
    'Elif Demir',
    [
      'Motion can say where something came from and where it went. It can also make someone sick. How to design movement that helps, and a still version that loses nothing.',
    ]
  ),
  talk(
    'edge-caching-without-the-tears',
    'Edge caching without the tears',
    'thu',
    '14:20',
    '15:00',
    'loft',
    'build',
    'Daniel Mbeki',
    [
      'What to cache, where, for how long, and how to take it back. A practical tour of cache keys, stale content and the purge button, from someone who has pressed it at the wrong time.',
    ],
    { level: 'Advanced' }
  ),
  talk(
    'lightning-talks',
    'Lightning talks: six ideas in thirty minutes',
    'thu',
    '15:30',
    '16:00',
    'hall',
    'lightning',
    undefined,
    [
      'Six people, five minutes each, one idea apiece. The list goes up at lunch, and there is one open slot for someone brave.',
    ],
    { mins: 30, kind: 'Lightning talks', level: 'Everyone' }
  ),
  talk(
    'the-state-of-the-platform',
    'The state of the platform: what shipped while you were busy',
    'fri',
    '09:30',
    '10:10',
    'hall',
    'build',
    'Kwame Asante',
    [
      'A year of new things in browsers, sorted into use it now, use it soon and wait. With demos that run in the browser you already have.',
    ],
    { level: 'Everyone' }
  ),
  talk(
    'color-that-holds-up',
    'Color that holds up: contrast across forty themes',
    'fri',
    '09:30',
    '10:10',
    'loft',
    'design',
    'Sofia Marchetti',
    [
      'How to pick a palette whose text stays readable in every theme, in light and dark, without checking each pair by hand.',
    ]
  ),
  talk(
    'keyboard-first',
    'Keyboard first: the test that takes two minutes',
    'fri',
    '10:30',
    '11:10',
    'hall',
    'a11y',
    'Elif Demir',
    [
      'Put the mouse in a drawer and use your own product. What breaks first, why, and the small fixes that cover most of it.',
    ],
    { level: 'Beginner' }
  ),
  talk(
    'images-are-the-page',
    'Images are the page: the weight nobody measures',
    'fri',
    '10:30',
    '11:10',
    'loft',
    'perf',
    'Jonah Feldt',
    [
      'On most pages the pictures weigh more than everything else together. Formats, sizes and loading, in the order that pays off.',
    ]
  ),
  talk(
    'what-the-web-forgot',
    'What the web forgot, and how to get it back',
    'fri',
    '16:40',
    '17:25',
    'hall',
    'keynote',
    'Oskar Lund',
    [
      'Links that last, pages that print, forms that work without a script. A closing keynote about the features we stopped using and the ones worth another look.',
    ],
    { mins: 45, kind: 'Keynote', level: 'Everyone' }
  ),
  talk(
    'accessible-components-from-scratch',
    'Workshop: accessible components from scratch',
    'wed',
    '09:30',
    '12:30',
    'boat',
    'a11y',
    'Priya Natarajan',
    [
      'Three components everyone needs (a disclosure, a tab list and a dialog) with nothing but HTML first, then the least JavaScript that makes them work for a keyboard and a screen reader.',
    ],
    { mins: 180, kind: 'Workshop', level: 'Beginner', note: 'Bring a laptop' }
  ),
  talk(
    'design-tokens-in-a-real-codebase',
    'Workshop: design tokens in a real codebase',
    'wed',
    '09:30',
    '12:30',
    'loft',
    'design',
    'Tomás Reyes',
    [
      'Bring a project. You will leave with its colors, spacing and type as tokens, a dark theme, and a way to keep them in step with design.',
    ],
    { mins: 180, kind: 'Workshop', note: 'Bring a laptop' }
  ),
  talk(
    'profiling-on-a-slow-phone',
    'Workshop: profiling on a slow phone',
    'wed',
    '13:30',
    '16:30',
    'boat',
    'perf',
    'Rafael Costa',
    [
      'Rafael hands out four-year-old phones. You profile your own site on one, find the slowest thing, and fix it before the coffee break.',
    ],
    { mins: 180, kind: 'Workshop', note: 'Phones provided' }
  ),
  talk(
    'forms-with-no-javascript-first',
    'Workshop: forms with no JavaScript first',
    'wed',
    '13:30',
    '16:30',
    'loft',
    'build',
    'Mei-Lin Zhou',
    [
      'Build a checkout that works with scripts off, then add the validation, the saved draft and the address lookup on top.',
    ],
    { mins: 180, kind: 'Workshop', level: 'Beginner', note: 'Bring a laptop' }
  ),
];

export const talkById = (id: string) => TALKS.find(t => t.id === id);

/** The breaks and meals that run across every room, by day. */
export const BREAKS: Record<
  DayId,
  Array<{ row: string; label: string; icon: string }>
> = {
  wed: [
    {
      row: '09:00',
      label: 'Doors open: coffee by the Boathouse',
      icon: 'mug-hot',
    },
    { row: '12:30', label: 'Lunch on the deck', icon: 'utensils' },
  ],
  thu: [
    {
      row: '08:30',
      label: 'Doors open: badges, coffee and pastries on the deck',
      icon: 'mug-hot',
    },
    { row: '11:10', label: 'Coffee break', icon: 'mug-hot' },
    {
      row: '12:20',
      label: 'Lunch on the deck, with vegan, halal and gluten-free tables',
      icon: 'utensils',
    },
    { row: '15:00', label: 'Afternoon break', icon: 'ice-cream' },
    {
      row: '18:00',
      label: 'Harbor social on the deck, until late',
      icon: 'champagne-glasses',
    },
  ],
  fri: [
    { row: '08:30', label: 'Doors open: coffee on the deck', icon: 'mug-hot' },
    { row: '11:10', label: 'Coffee break', icon: 'mug-hot' },
    { row: '12:20', label: 'Lunch on the deck', icon: 'utensils' },
    {
      row: '17:30',
      label: 'Goodbyes, and the last ferry at 6:10 PM',
      icon: 'ship',
    },
  ],
};

/** A talk shown on a screen in another room. */
export const STREAMS: Array<{
  day: DayId;
  row: string;
  room: string;
  label: string;
}> = [
  {
    day: 'thu',
    row: '09:30',
    room: 'loft',
    label: 'Streamed live from the Main Hall',
  },
  {
    day: 'fri',
    row: '16:40',
    room: 'loft',
    label: 'Streamed live from the Main Hall',
  },
];

export const HIGHLIGHTS = [
  'the-web-we-keep',
  'tokens-all-the-way-down',
  'ship-less-javascript',
  'screen-readers-on-the-742',
  'edge-caching-without-the-tears',
];

export const FEATURED = [
  'amara-okafor',
  'tomas-reyes',
  'priya-natarajan',
  'jonah-feldt',
  'mei-lin-zhou',
  'kwame-asante',
  'sofia-marchetti',
  'oskar-lund',
];

export interface Tier {
  id: string;
  name: string;
  icon: string;
  price: number;
  unit: string;
  note: string;
  blurb: string;
  features: string[];
  popular?: boolean;
  /** Not on sale yet. */
  soon?: boolean;
  /** How many are left, of how many. */
  left?: [left: number, of: number];
  cta: string;
}

const TICKET = [
  'Both days, every talk',
  'Lunch and coffee both days',
  'The harbor social',
  'Recordings a week later',
];

export const TIERS: Tier[] = [
  {
    id: 'early',
    name: 'Early bird',
    icon: 'dove',
    price: 390,
    unit: 'per ticket',
    note: 'Until January 31, or until they’re gone',
    blurb: 'The same ticket, $170 less, for people who plan ahead.',
    features: [...TICKET, '15% off workshops'],
    popular: true,
    left: [48, 300],
    cta: 'Get early bird',
  },
  {
    id: 'standard',
    name: 'Standard',
    icon: 'ticket',
    price: 560,
    unit: 'per ticket',
    note: 'On sale from February 1',
    blurb: 'Every talk, both days, with lunch and the social.',
    features: [...TICKET, '15% off workshops'],
    soon: true,
    cta: 'Remind me',
  },
  {
    id: 'team',
    name: 'Team of five',
    icon: 'people-group',
    price: 2200,
    unit: 'for five tickets',
    note: '$440 each, on one invoice',
    blurb: 'Bring the team, and sit together at lunch.',
    features: [
      'Everything in a ticket, five times',
      'Swap names any time',
      'One invoice with your PO number',
      'A reserved table at lunch',
      '20% off workshops',
    ],
    cta: 'Get team tickets',
  },
];

export interface Workshop {
  id: string;
  title: string;
  who: string;
  track: TrackId;
  time: string;
  starts: string;
  /** When it runs, in UTC, for the calendar file. */
  utc: [start: string, end: string];
  left: number;
  level: string;
}

export const WORKSHOP_PRICE = 180;
export const WORKSHOP_SEATS = 30;
/** What a ticket takes off a workshop. */
export const WORKSHOP_DISCOUNT = 0.15;
/** What a team ticket takes off a workshop, as its features say. */
export const TEAM_WORKSHOP_DISCOUNT = 0.2;
/** How many people one of a tier's tickets seats: a team ticket seats five. */
export const TIER_SEATS: Record<string, number> = { team: 5 };

export const WORKSHOPS: Workshop[] = [
  {
    id: 'accessible-components-from-scratch',
    title: 'Accessible components from scratch',
    who: 'Priya Natarajan',
    track: 'a11y',
    time: '9:30 AM–12:30 PM',
    starts: 'Wed 9:30 AM',
    utc: ['20270616T083000Z', '20270616T113000Z'],
    left: 9,
    level: 'Beginner',
  },
  {
    id: 'design-tokens-in-a-real-codebase',
    title: 'Design tokens in a real codebase',
    who: 'Tomás Reyes',
    track: 'design',
    time: '9:30 AM–12:30 PM',
    starts: 'Wed 9:30 AM',
    utc: ['20270616T083000Z', '20270616T113000Z'],
    left: 3,
    level: 'Intermediate',
  },
  {
    id: 'profiling-on-a-slow-phone',
    title: 'Profiling on a slow phone',
    who: 'Rafael Costa',
    track: 'perf',
    time: '1:30–4:30 PM',
    starts: 'Wed 1:30 PM',
    utc: ['20270616T123000Z', '20270616T153000Z'],
    left: 17,
    level: 'Intermediate',
  },
  {
    id: 'forms-with-no-javascript-first',
    title: 'Forms with no JavaScript first',
    who: 'Mei-Lin Zhou',
    track: 'build',
    time: '1:30–4:30 PM',
    starts: 'Wed 1:30 PM',
    utc: ['20270616T123000Z', '20270616T153000Z'],
    left: 0,
    level: 'Beginner',
  },
];

/** A picked workshop that runs when this one does, so one person can't do both. */
export const clashOf = (id: string, picked: string[]) => {
  const start = WORKSHOPS.find(w => w.id === id)?.utc[0];
  return WORKSHOPS.find(
    w => w.id !== id && w.utc[0] === start && picked.includes(w.id)
  );
};

/** The code that takes a tenth off, for people who came last year. */
export const DISCOUNT = {
  code: 'GLASS10',
  rate: 0.1,
  label: '10% off for 2026 attendees',
};

export const FIGURES = [
  { icon: 'microphone-lines', value: '40', label: 'talks on three stages' },
  { icon: 'screwdriver-wrench', value: '8', label: 'hands-on workshops' },
  { icon: 'people-group', value: '1,400', label: 'people who build' },
  { icon: 'earth-europe', value: '14', label: 'countries on stage' },
];

/** Who came in 2026, by what they do, as a share of 1,310 attendees. */
export const AUDIENCE = [
  { role: 'Front-end engineers', share: 38 },
  { role: 'Designers', share: 21 },
  { role: 'Full-stack engineers', share: 17 },
  { role: 'Accessibility and QA', share: 11 },
  { role: 'Managers and leads', share: 8 },
  { role: 'Students', share: 5 },
];

/**
 * Early bird tickets sold by the end of each week since sales opened, counted
 * in weeks rather than dates, so no point is ever still to come.
 */
export const EARLY_SALES = [
  { week: 'Week 1', sold: 96 },
  { week: 'Week 2', sold: 148 },
  { week: 'Week 3', sold: 187 },
  { week: 'Week 4', sold: 204 },
  { week: 'Week 5', sold: 215 },
  { week: 'Week 6', sold: 238 },
  { week: 'Week 7', sold: 252 },
];

export const PARTNERS = [
  { icon: 'layer-group', name: 'Lumenfold' },
  { icon: 'seedling', name: 'Orchardline' },
  { icon: 'cubes', name: 'Pebbleworks' },
  { icon: 'tower-broadcast', name: 'Signalcraft' },
  { icon: 'chart-simple', name: 'Tallgrass Data' },
  { icon: 'microchip', name: 'Quietbyte' },
];

export const QUOTES = [
  {
    quote:
      'The hallway track alone was worth the ticket. I came home with three ideas we shipped in the first month.',
    name: 'Nadia Rahman',
    role: 'Frontend lead, Tallgrass Data',
  },
  {
    quote:
      'Captions on every stage, a quiet room that was actually quiet, and talks that showed real code. More of this, please.',
    name: 'Theo Lambert',
    role: 'Accessibility engineer',
  },
  {
    quote:
      'My first conference talk. The speaker coaching made the difference, and the crowd was kind.',
    name: 'Ruth Abebe',
    role: 'Developer, Pebbleworks',
  },
];

export const QUESTIONS = [
  {
    question: 'Can I transfer my ticket?',
    answer:
      'Yes, as often as you like until June 10. Change the name on your ticket from the link in your confirmation email.',
  },
  {
    question: 'Will the talks be recorded?',
    answer:
      'Every talk on every stage is recorded and captioned. Ticket holders get the recordings a week after the event, and they go public a month later.',
  },
  {
    question: 'Is the venue accessible?',
    answer:
      'Yes. The hall is step-free, there’s a hearing loop in the Main Hall and a quiet room on every floor.',
  },
  {
    question: 'Do you offer financial aid?',
    answer:
      'We fund 60 free tickets with travel and a hotel for people who couldn’t come otherwise. Applications close on March 31.',
  },
  {
    question: 'Is there a code of conduct?',
    answer:
      'Yes, and we enforce it. Read it before you come, and find anyone in an orange lanyard if you need help.',
  },
];

export const VENUE_POINTS: Array<[icon: string, text: string]> = [
  ['train', 'Ten minutes on foot from Port Aldine Central'],
  ['bicycle', 'Guarded parking for 200 bikes at the gate'],
  [
    'universal-access',
    'Step-free throughout, with a quiet room on every floor',
  ],
  ['bed', 'Partner hotels from $89 a night until May 15'],
];

export const TRAVEL: Array<[icon: string, title: string, text: string]> = [
  [
    'train',
    'By train',
    'Port Aldine Central, then ten minutes along the quay. The step-free route is signed in blue.',
  ],
  [
    'train-tram',
    'By streetcar',
    'Line 4 to Pier Gate, two minutes from the doors. Streetcars run every six minutes.',
  ],
  [
    'bicycle',
    'By bike',
    'Guarded parking for 200 bikes at the gate, with chargers for twenty.',
  ],
  [
    'square-parking',
    'By car',
    'No parking on the pier. Quayside Garage is eight minutes away, with accessible spaces.',
  ],
];

export const VENUE_ROOMS: Array<[room: string, floor: string, seats: string]> =
  [
    ['Main Hall', 'Ground', '900'],
    ['The Loft', 'Level 2, elevator', '300'],
    ['Boathouse', 'Ground', '80'],
    ['Quiet room', 'Level 1', '20'],
    ['Family room', 'Level 1', '12'],
  ];

export const ACCESS: Array<[icon: string, text: string]> = [
  ['universal-access', 'Step-free everywhere'],
  ['closed-captioning', 'Live captions on every stage'],
  ['ear-listen', 'Hearing loop in the Main Hall'],
  ['spa', 'A quiet room on each floor'],
  ['restroom', 'All-gender restrooms on each floor'],
  ['dog', 'Service dogs welcome, with water'],
];

export const HOTELS: Array<
  [name: string, distance: string, price: string, code: string]
> = [
  ['The Quayside', '4 min walk', 'from $189', 'GLASS27Q'],
  ['Saltworks Inn', '12 min walk', 'from $129', 'GLASS27S'],
  ['Ferryman’s Lodge', '6 min by streetcar', 'from $89', 'GLASS27F'],
];

export const SPEAKER_PERKS: Array<[icon: string, text: string]> = [
  ['plane', 'Travel and three nights’ hotel'],
  ['ticket', 'A ticket for you and a guest'],
  ['microphone-lines', 'A rehearsal with our coaches'],
  ['hand-holding-heart', 'A mentor for first-time speakers'],
  ['closed-captioning', 'Captions, and a recording you own'],
];

export const CFP_STEPS: Array<{
  icon: string;
  color?: 'success' | 'warning';
  title: string;
  time: string;
  text?: string;
}> = [
  { icon: 'check', color: 'success', title: 'Proposals open', time: 'Dec 1' },
  {
    icon: 'hourglass-half',
    color: 'warning',
    title: 'Proposals close',
    time: 'Feb 28',
    text: 'At midnight, Port Aldine time',
  },
  {
    icon: 'scale-balanced',
    title: 'Every proposal read twice',
    time: 'March',
    text: 'Names hidden from the panel',
  },
  { icon: 'envelope', title: 'Answers by email', time: 'Mar 31' },
  { icon: 'microphone-lines', title: 'On stage', time: 'Jun 17' },
];

export const CONDUCT: Array<{
  id: string;
  title: string;
  text?: string;
  points?: string[];
}> = [
  {
    id: 'our-promise',
    title: 'Our promise',
    text: 'Everyone at Glasspier, on stage, in the hall, online or at the social, deserves to feel safe and welcome, whoever they are and however long they’ve been building for the web.',
  },
  {
    id: 'what-we-expect',
    title: 'What we expect',
    points: [
      'Be kind, and assume the people around you are trying their best.',
      'Make room in a conversation, and leave room in the line for questions.',
      'Ask before you take someone’s photo, and respect a red lanyard that says no.',
      'Follow the venue’s rules and our staff’s requests.',
    ],
  },
  {
    id: 'what-isnt-welcome',
    title: 'What isn’t welcome',
    text: 'Harassment in any form: unwelcome comments, attention or contact, intimidation, stalking, slurs, or disrupting a talk. Sponsors, speakers and staff are held to this too.',
  },
  {
    id: 'getting-help',
    title: 'Getting help',
    text: 'Find anyone in an orange lanyard, call or text the number beside this page, or write to us. You don’t need to be sure it was serious, and you can stay anonymous.',
  },
  {
    id: 'what-happens-next',
    title: 'What happens next',
    text: 'Two people from the conduct team read every report within the hour during the event. We may warn someone, remove them without a refund, or bar them from future events, and we’ll tell you what we did.',
  },
];

/** A time off the 24-hour clock, as people read it: `13:30` is `1:30 PM`. */
export const clock = (time: string) => {
  const [hour, minute] = time.split(':');
  return `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? 'AM' : 'PM'}`;
};

/** From one time to another, with AM or PM once where they share it. */
export const clockRange = (from: string, to: string) => {
  const [start, end] = [clock(from), clock(to)];
  return start.slice(-2) === end.slice(-2)
    ? `${start.slice(0, -3)}–${end}`
    : `${start}–${end}`;
};

export const money = (amount: number) =>
  amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
