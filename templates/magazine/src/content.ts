/**
 * Everything Inkhollow says: its sections, its writers and its stories.
 * The magazine, its people, its places and every story are invented. Swap
 * this file for your CMS's API.
 */

export const SITE = {
  name: 'Inkhollow',
  line: 'Essays, fiction and ideas',
  about:
    'Essays, fiction and ideas from writers we love, published every Thursday since 2019.',
  issue: 'Issue 214',
  issueDate: 'Thursday, December 17',
  email: 'letters@inkhollow.example',
};

export type SectionId =
  'essays' | 'fiction' | 'culture' | 'ideas' | 'places' | 'audio';

export interface SectionInfo {
  id: SectionId;
  label: string;
  /** What the stories are called in a count: "6 essays". */
  noun: string;
  intro: string;
}

export const SECTIONS: SectionInfo[] = [
  {
    id: 'essays',
    label: 'Essays',
    noun: 'essays',
    intro:
      'Long, personal pieces about memory, work and the places we come from. A new one every Thursday.',
  },
  {
    id: 'fiction',
    label: 'Fiction',
    noun: 'stories and poems',
    intro:
      'Short stories and poems, one a week, from writers you know and writers you will.',
  },
  {
    id: 'culture',
    label: 'Culture',
    noun: 'pieces',
    intro:
      'How people cook, work, travel and pass the time, reported from close up.',
  },
  {
    id: 'ideas',
    label: 'Ideas',
    noun: 'pieces',
    intro:
      'Science, machines and the questions underneath them, for readers who like to wonder.',
  },
  {
    id: 'places',
    label: 'Places',
    noun: 'pieces',
    intro:
      'One town, one street or one room at a time, by writers who stayed long enough to know it.',
  },
  {
    id: 'audio',
    label: 'Audio',
    noun: 'audio editions',
    intro:
      'Our long reads, read aloud by the people who wrote them. Subscribers get every one.',
  },
];

export const sectionOf = (id: string) =>
  SECTIONS.find(section => section.id === id);

export interface Writer {
  id: string;
  name: string;
  role: string;
  /** A possessive for buttons and headings: "her", "his", "their". */
  their: string;
  home: string;
  since: number;
  bio: string;
  short: string;
}

export const WRITERS: Writer[] = [
  {
    id: 'maren-oakes',
    name: 'Maren Oakes',
    role: 'Contributing writer',
    their: 'her',
    home: 'Gullhaven',
    since: 2023,
    bio: 'Maren writes about the coast and the people who work on it. She lives in Gullhaven, where the ferry runs twice a day in winter and never on time.',
    short:
      'Maren writes about the coast and the people who work on it. Her last essay for us was about the women who mend fishing nets by hand.',
  },
  {
    id: 'idris-calloway',
    name: 'Idris Calloway',
    role: 'Staff writer',
    their: 'his',
    home: 'Marrow Street',
    since: 2020,
    bio: 'Idris reports on cities after dark: the buses, the bakeries and the people who would rather work while everyone else sleeps.',
    short:
      'Idris reports on cities after dark, and has not seen a sunrise on purpose since 2020.',
  },
  {
    id: 'priya-hallam',
    name: 'Priya Hallam',
    role: 'Contributing writer',
    their: 'her',
    home: 'Ashgrove',
    since: 2021,
    bio: 'Priya writes about neighborhoods and the rooms that hold them together. She is at work on a book about corner shops.',
    short:
      'Priya writes about neighborhoods and the rooms that hold them together.',
  },
  {
    id: 'ezra-lindqvist',
    name: 'Ezra Lindqvist',
    role: 'Ideas editor',
    their: 'his',
    home: 'Tarn Hill',
    since: 2019,
    bio: 'Ezra edits our Ideas section and writes about the night sky, old instruments and the amateurs who keep both in use.',
    short:
      'Ezra edits our Ideas section and writes about the night sky and the amateurs who watch it.',
  },
  {
    id: 'bea-marlowe',
    name: 'Bea Marlowe',
    role: 'Contributing writer',
    their: 'her',
    home: 'Port Ellery',
    since: 2022,
    bio: 'Bea cooked on the line for eleven years before she wrote a word about it. She writes about kitchens, heat and patience.',
    short: 'Bea cooked for eleven years before she wrote a word about it.',
  },
  {
    id: 'noor-haddad',
    name: 'Noor Haddad',
    role: 'Staff writer',
    their: 'her',
    home: 'Kestrel Bay',
    since: 2021,
    bio: 'Noor writes about infrastructure: the bridges, buoys and buses that talk to each other while nobody listens.',
    short: 'Noor writes about the machines a city runs on.',
  },
  {
    id: 'callum-reyes',
    name: 'Callum Reyes',
    role: 'Fiction',
    their: 'his',
    home: 'Dunmere',
    since: 2022,
    bio: 'Callum writes short stories about families and the land they can’t quite leave. His first collection is out next spring.',
    short: 'Callum writes short stories about families and their land.',
  },
  {
    id: 'ada-penhallow',
    name: 'Ada Penhallow',
    role: 'Fiction',
    their: 'her',
    home: 'Saltreach',
    since: 2024,
    bio: 'Ada writes stories set on boats, in waiting rooms and anywhere else strangers are made to share a bench.',
    short: 'Ada writes stories about strangers who share a bench.',
  },
  {
    id: 'sol-varga',
    name: 'Sol Varga',
    role: 'Poetry',
    their: 'their',
    home: 'Fennick',
    since: 2023,
    bio: 'Sol writes short poems about household objects and long ones about the weather.',
    short: 'Sol writes short poems about household objects.',
  },
];

export const writerOf = (id: string) =>
  WRITERS.find(writer => writer.id === id);

/** The scenes a story's art is drawn from, by their folder in src/scenes. */
export type SceneName =
  | 'lighthouse'
  | 'city-skyline'
  | 'cafe-counter'
  | 'stargazer'
  | 'hearth-dining'
  | 'ops-sky';

/** The colors a typographic cover takes. */
export type Tone = 'primary' | 'warning' | 'success' | 'info';

/** A piece of a story's words. */
export type Part =
  | { p: string }
  | { h: string }
  | { quote: string; cite?: string }
  | { chart: ChartName };

/** The charts a story can hold, drawn by composites/StoryChart. */
export type ChartName = 'ships' | 'stars';

export interface Story {
  slug: string;
  section: Exclude<SectionId, 'audio'>;
  topics: string[];
  title: string;
  dek: string;
  writer: string;
  /** ISO, for sorting. */
  date: string;
  /** As the byline says it. */
  dateLabel: string;
  /** Minutes to read, or the form, for fiction: "Short story · 22 min". */
  length: string;
  longRead?: boolean;
  /** Whether it has an audio edition. */
  audio?: boolean;
  /** How many times it was read this week, for Most read. */
  reads: number;
  /** A scene, or for fiction a line from the story on a tint. */
  art: { scene: SceneName; seed?: number } | { quote: string; tone: Tone };
  caption?: string;
  body: Part[];
}

const minutes = (n: number) => `${n} min read`;

export const STORIES: Story[] = [
  {
    slug: 'the-last-lighthouse-keepers',
    section: 'essays',
    topics: ['Memory', 'Places', 'The coast', 'Work'],
    title: 'What the last lighthouse keepers wrote down',
    dek: 'For a century, the keepers of Gullhaven Point logged the weather, the ships and their own small days. Their notebooks read like letters to no one.',
    writer: 'maren-oakes',
    date: '2026-12-10',
    dateLabel: 'December 10, 2026',
    length: minutes(18),
    longRead: true,
    audio: true,
    reads: 9800,
    art: { scene: 'lighthouse' },
    caption:
      'Gullhaven Point, where the light was kept by hand until 1987. Illustration for Inkhollow.',
    body: [
      {
        p: 'The notebooks are kept in a cardboard box in the harbor office, under a calendar from a ferry company that closed years ago. There are forty-one of them. Each one covers about two years, and each one is written in the same upright hand, or in one of the four hands that followed it.',
      },
      {
        p: 'I went to Gullhaven to read about storms. I stayed because of everything else: the price of lamp oil, a cat that arrived on a supply boat and refused to leave, the morning a keeper wrote only “fog, fog, fog” and then, underneath, “a good day for thinking.”',
      },
      { h: 'The keepers’ books' },
      {
        p: 'Nobody asked the keepers to write any of it down. The log the lighthouse board wanted was a single line a day. The rest they wrote for themselves, on the facing page, in pencil, as if it might need to be taken back.',
      },
      { h: 'The weather book' },
      {
        p: 'Every entry starts the same way. Wind, then sea, then sky, then the light itself, which the keepers checked every four hours through the night. You learn to read the gaps. A missing four o’clock means someone fell asleep, or was ill, or was out on the rocks with a lantern looking for something the sea had brought in.',
      },
      {
        quote:
          '“Nothing passed today. I polished the lens twice anyway, in case something was watching.”',
        cite: 'Keeper’s log, March 1961',
      },
      { h: 'Ships seen' },
      {
        p: 'For sixty years the keepers counted every hull that passed, by name where they could read it and by shape where they couldn’t. The counts fall through the pages like a tide going out: forty a day, then twenty, then a week with one trawler and a note that it was “probably lost.”',
      },
      { chart: 'ships' },
      { h: 'The small days' },
      {
        p: 'Most days nothing happened, and the books are at their best then. A keeper paints the gallery rail and records the color. Another teaches himself the clarinet from a pamphlet and notes, a month later, that the seals have stopped coming to listen.',
      },
      { h: 'The last entry' },
      {
        p: 'The later books get shorter. Radio did some of the work, then radar did more, and by the end the keepers were writing mostly to each other. The last one signs off with a list of where the spare bulbs are kept, and a note to whoever comes next: the third stair creaks, step over it.',
      },
    ],
  },
  {
    slug: 'the-city-after-midnight',
    section: 'culture',
    topics: ['Work', 'Cities'],
    title: 'The city after midnight',
    dek: 'A year on the night buses, with the people who keep a city running while it sleeps.',
    writer: 'idris-calloway',
    date: '2026-12-03',
    dateLabel: 'December 3, 2026',
    length: minutes(12),
    audio: true,
    reads: 7400,
    art: { scene: 'city-skyline' },
    caption: 'The river and the towers at two in the morning.',
    body: [
      {
        p: 'The 41 leaves the depot at ten past midnight with nobody on it. By the hospital it is half full, and everyone aboard knows everyone else, by sight if not by name.',
      },
      { h: 'The regulars' },
      {
        p: 'There is a baker who gets off at Marrow Street and a cleaner who gets on there. They have nodded to each other four nights a week for six years. Neither could tell you the other’s name.',
      },
      {
        quote:
          '“You get a different city at night. Same streets. Better manners.”',
        cite: 'A driver on the 41',
      },
      {
        p: 'By five the first day shift is waiting at the stops, and the night people fold themselves away. The city changes hands without a word.',
      },
    ],
  },
  {
    slug: 'the-counter-at-the-corner',
    section: 'places',
    topics: ['Places', 'Neighbors'],
    title: 'The counter at the corner of everything',
    dek: 'Every neighborhood has one café where the news travels faster than any feed.',
    writer: 'priya-hallam',
    date: '2026-12-08',
    dateLabel: 'December 8, 2026',
    length: minutes(9),
    reads: 5200,
    art: { scene: 'cafe-counter' },
    caption: 'The counter at Ashgrove, a little before the morning rush.',
    body: [
      {
        p: 'You can learn who is moving out, who is expecting and whose dog has gone missing without leaving the queue. The counter at the corner of Ashgrove and Tiller Lane is the street’s notice board, and its editor is whoever happens to be making the coffee.',
      },
      { h: 'How news moves' },
      {
        p: 'It moves sideways. One customer tells the counter, the counter tells the next three, and by lunch the street knows. Nothing is written down and nothing is ever quite wrong.',
      },
      {
        p: 'When the café closed for a week to fix the floor, two birthdays were forgotten and a lost cat stayed lost for days.',
      },
    ],
  },
  {
    slug: 'learning-the-sky-again',
    section: 'ideas',
    topics: ['Nature', 'Science'],
    title: 'Learning the sky again, one star at a time',
    dek: 'Streetlights took the stars from most of us. A few hundred amateurs are mapping them back.',
    writer: 'ezra-lindqvist',
    date: '2026-11-26',
    dateLabel: 'November 26, 2026',
    length: minutes(14),
    audio: true,
    reads: 6100,
    art: { scene: 'stargazer' },
    caption: 'A telescope on Tarn Hill, on the first clear night in a month.',
    body: [
      {
        p: 'On Tarn Hill, forty minutes from the nearest streetlight, a retired bus mechanic is counting the stars in a patch of sky the size of a coin held at arm’s length. He has counted the same patch every clear night for nine years.',
      },
      { h: 'What the counts show' },
      {
        p: 'His numbers, and those of a few hundred people like him, are the best record there is of how fast the night is brightening. The answer is faster than anyone guessed.',
      },
      { chart: 'stars' },
      {
        quote: '“You can’t miss what you’ve never seen. So I show people.”',
      },
      {
        p: 'He keeps a second chair by the telescope. It is rarely empty.',
      },
    ],
  },
  {
    slug: 'what-fire-teaches',
    section: 'culture',
    topics: ['Food', 'Family'],
    title: 'What cooking over fire teaches about patience',
    dek: 'A chef who gave up her gas range explains why slow heat changed how she runs a kitchen.',
    writer: 'bea-marlowe',
    date: '2026-11-19',
    dateLabel: 'November 19, 2026',
    length: minutes(7),
    reads: 4300,
    art: { scene: 'hearth-dining' },
    caption: 'The hearth, an hour before the first table.',
    body: [
      {
        p: 'A gas flame does what it is told. A fire has to be asked, an hour ahead, and it answers in its own time. The first month I burned everything, and the second I served it late.',
      },
      { h: 'The hour before' },
      {
        p: 'Now the whole kitchen keeps the fire’s clock. We light it at three, and nobody raises their voice until the coals are ready, because there is nothing a raised voice can do about coals.',
      },
      {
        p: 'I used to think patience was something a cook had or didn’t. It turns out a room can have it.',
      },
    ],
  },
  {
    slug: 'the-quiet-signals',
    section: 'ideas',
    topics: ['Work', 'Machines'],
    title: 'The quiet signals between machines',
    dek: 'Bridges, buoys and buses talk to each other all day. What would we hear if we listened?',
    writer: 'noor-haddad',
    date: '2026-11-12',
    dateLabel: 'November 12, 2026',
    length: minutes(11),
    reads: 3900,
    art: { scene: 'ops-sky' },
    caption: 'Signal lines over Kestrel Bay.',
    body: [
      {
        p: 'The bridge at Kestrel Bay reports its own temperature every ninety seconds. Nobody reads the reports. They go to a machine that decides when to salt the road, and it has never once been thanked.',
      },
      { h: 'A day of chatter' },
      {
        p: 'I spent a day with an engineer who can read the traffic. Not the cars: the messages. Out past the headland the old lighthouse radio beacon still answers, forty years after anyone last asked it anything.',
      },
      {
        p: 'Most of what machines say to each other is a kind of reassurance. Still here. Still here. Still here.',
      },
    ],
  },
  {
    slug: 'the-net-menders-of-saltreach',
    section: 'essays',
    topics: ['Work', 'The coast'],
    title: 'The net menders of Saltreach',
    dek: 'Four women, one shed and the slow work of keeping a fleet at sea.',
    writer: 'maren-oakes',
    date: '2026-10-22',
    dateLabel: 'October 22, 2026',
    length: minutes(15),
    reads: 2800,
    art: { scene: 'lighthouse', seed: 7 },
    body: [
      {
        p: 'The shed has no sign. You find it by the sound of a radio and the smell of tar, and by the nets, which hang from the rafters like weather.',
      },
      { h: 'The work' },
      {
        p: 'A torn net costs a boat a day at sea. A mended one costs an afternoon and a flask of tea. The four women who do the mending have between them a hundred and sixty years at it, and no apprentice.',
      },
      {
        quote: '“A machine can make a net. It takes a person to forgive one.”',
      },
    ],
  },
  {
    slug: 'a-winter-on-the-last-ferry',
    section: 'essays',
    topics: ['Places', 'The coast'],
    title: 'A winter on the last ferry',
    dek: 'Crossing the strait every night for a season, and what the crew talks about at 2 a.m.',
    writer: 'maren-oakes',
    date: '2026-09-17',
    dateLabel: 'September 17, 2026',
    length: minutes(10),
    reads: 2500,
    art: { scene: 'city-skyline', seed: 4 },
    body: [
      {
        p: 'The last ferry carries six cars, a bread van and whoever missed the one before. In winter the crew outnumbers the passengers, and the talk turns to engines, daughters and whether the far harbor will ice.',
      },
      {
        p: 'I rode it every night from November to February. By the end they had stopped charging me and started handing me a mop.',
      },
    ],
  },
  {
    slug: 'my-fathers-shorthand',
    section: 'essays',
    topics: ['Memory', 'Family'],
    title: 'My father’s shorthand',
    dek: 'He kept forty years of diaries in a script only he could read. Then I found the key.',
    writer: 'priya-hallam',
    date: '2026-08-27',
    dateLabel: 'August 27, 2026',
    length: minutes(13),
    reads: 3100,
    art: {
      quote: 'He wrote small, as if the page were listening.',
      tone: 'info',
    },
    body: [
      {
        p: 'The diaries filled two shelves, and not one of us could read a line. My father had learned shorthand as a court clerk and then bent it, year by year, into something private.',
      },
      {
        p: 'The key was in a seed catalogue: one page of ordinary words beside their marks, in his hand, labelled “in case.”',
      },
    ],
  },
  {
    slug: 'the-desk-by-the-window',
    section: 'essays',
    topics: ['Work', 'Memory'],
    title: 'The desk by the window',
    dek: 'Twenty years in one office, told by what you could see from it.',
    writer: 'idris-calloway',
    date: '2026-07-30',
    dateLabel: 'July 30, 2026',
    length: minutes(8),
    reads: 1900,
    art: { scene: 'ops-sky', seed: 3 },
    body: [
      {
        p: 'When I started, the window looked onto a car park. Then a crane, for two years. Then a tower, floor by floor, until the afternoon it took the sun.',
      },
      {
        p: 'I never learned what the tower was for. I knew its cleaners by their shifts, and they, I suppose, knew mine.',
      },
    ],
  },
  {
    slug: 'field-notes-from-a-small-garden',
    section: 'essays',
    topics: ['Nature', 'Family'],
    title: 'Field notes from a small garden',
    dek: 'Nine square meters, one year, and everything that moved through it.',
    writer: 'ezra-lindqvist',
    date: '2026-06-18',
    dateLabel: 'June 18, 2026',
    length: minutes(9),
    reads: 2200,
    art: { scene: 'stargazer', seed: 9 },
    body: [
      {
        p: 'I counted fourteen kinds of bee before I ran out of names for them. The garden is the size of a parking space, and it is the busiest place I know.',
      },
      {
        p: 'In January there was nothing to count, so I counted that too.',
      },
    ],
  },
  {
    slug: 'the-orchard-in-winter',
    section: 'fiction',
    topics: ['Family'],
    title: 'The Orchard in Winter',
    dek: 'A daughter comes home to sell the family orchard and finds the gate still open.',
    writer: 'callum-reyes',
    date: '2026-12-01',
    dateLabel: 'December 1, 2026',
    length: 'Short story · 22 min',
    reads: 6600,
    art: {
      quote:
        'She left the gate open for the deer, the way her mother always had.',
      tone: 'warning',
    },
    body: [
      {
        p: 'The agent had said to come before the frost, so of course she came after it. The trees stood in their rows like people waiting to be told the news.',
      },
      {
        p: 'She left the gate open for the deer, the way her mother always had, and walked up to the house to see what was left to sell.',
      },
    ],
  },
  {
    slug: 'ferry-weather',
    section: 'fiction',
    topics: ['The coast'],
    title: 'Ferry Weather',
    dek: 'Two strangers, one crossing, and a storm that won’t make up its mind.',
    writer: 'ada-penhallow',
    date: '2026-11-24',
    dateLabel: 'November 24, 2026',
    length: 'Short story · 16 min',
    reads: 4700,
    art: {
      quote:
        'Nobody crosses the strait in February unless they have to, or want to land as someone else.',
      tone: 'primary',
    },
    body: [
      {
        p: 'Nobody crosses the strait in February unless they have to, or want to land as someone else. He had a suitcase with a broken wheel. She had no luggage at all.',
      },
      {
        p: 'Halfway over, the lighthouse on the far shore blinked twice, which her father said meant nothing at all, and which she had always taken as a yes.',
      },
    ],
  },
  {
    slug: 'small-hours',
    section: 'fiction',
    topics: ['Poems'],
    title: 'Small Hours',
    dek: 'Three poems about the radiator, the neighbor’s dog and four in the morning.',
    writer: 'sol-varga',
    date: '2026-11-10',
    dateLabel: 'November 10, 2026',
    length: 'Three poems',
    reads: 2600,
    art: {
      quote:
        'The radiator ticks like a clock that has lost all interest in time.',
      tone: 'success',
    },
    body: [
      {
        p: 'The radiator ticks like a clock that has lost all interest in time. I have stopped asking it.',
      },
      {
        p: 'Next door the dog dreams out loud. Somebody should. At four the street is a held breath, and the first bus lets it go.',
      },
    ],
  },
];

export const storyOf = (slug: string) =>
  STORIES.find(story => story.slug === slug);

const newestFirst = (a: Story, b: Story) => b.date.localeCompare(a.date);

/** A section's stories, newest first. Audio is every story read aloud. */
export const storiesIn = (id: SectionId) =>
  STORIES.filter(story =>
    id === 'audio' ? story.audio : story.section === id
  ).sort(newestFirst);

export const storiesBy = (writer: string) =>
  STORIES.filter(story => story.writer === writer).sort(newestFirst);

export const latest = () => [...STORIES].sort(newestFirst);

export const mostRead = (count: number) =>
  [...STORIES].sort((a, b) => b.reads - a.reads).slice(0, count);

/** Every word of a story, for the search. */
export const textOf = (story: Story) =>
  story.body
    .map(part =>
      'p' in part
        ? part.p
        : 'h' in part
          ? part.h
          : 'quote' in part
            ? part.quote
            : ''
    )
    .join(' ');

/** A heading's id in the page, from its words. */
export const headingId = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const PLANS = [
  {
    id: 'letter',
    name: 'The letter',
    icon: 'envelope-open-text',
    price: 0,
    unit: 'forever',
    blurb: 'The Sunday letter and three stories a month.',
    features: [
      'The Sunday letter',
      'Three stories a month',
      'Comment on stories',
    ],
  },
  {
    id: 'reader',
    name: 'Reader',
    icon: 'book-open',
    price: 6,
    blurb: 'Every story, as soon as it’s out.',
    features: [
      'Every story and poem',
      'The whole archive, since 2019',
      'Audio editions of long reads',
      'The Sunday letter',
    ],
    popular: true,
  },
  {
    id: 'patron',
    name: 'Patron',
    icon: 'feather-pointed',
    price: 14,
    blurb: 'Everything, plus the printed annual.',
    features: [
      'Everything in Reader',
      'The printed annual, mailed',
      'Two gift subscriptions a year',
      'Readings with our writers',
    ],
  },
];

export const QUESTIONS = [
  {
    question: 'Where does the money go?',
    answer:
      'Most of it to the writers and illustrators. We pay for every piece we publish, and subscribers are how we do it.',
  },
  {
    question: 'Can I cancel?',
    answer:
      'Any time, from the link in any letter. You keep reading until the end of the month you paid for.',
  },
  {
    question: 'Do you offer student prices?',
    answer:
      'Yes. Write to us from a school address and we’ll send a code for half off.',
  },
  {
    question: 'Can I give a subscription?',
    answer:
      'Yes, for three, six or twelve months. The gift arrives as a letter on the day you pick.',
  },
];

/**
 * The figures two stories draw, both invented. Ships a day past Gullhaven
 * Point, by decade, as the keepers counted them, and the stars a counter on
 * Tarn Hill could see in one patch of sky each autumn.
 */
export const SHIPS_SEEN = [
  { decade: '1920s', ships: 41 },
  { decade: '1930s', ships: 38 },
  { decade: '1940s', ships: 33 },
  { decade: '1950s', ships: 27 },
  { decade: '1960s', ships: 19 },
  { decade: '1970s', ships: 11 },
  { decade: '1980s', ships: 4 },
];

export const STARS_COUNTED = [
  { year: '2017', stars: 112 },
  { year: '2018', stars: 108 },
  { year: '2019', stars: 101 },
  { year: '2020', stars: 97 },
  { year: '2021', stars: 88 },
  { year: '2022', stars: 81 },
  { year: '2023', stars: 72 },
  { year: '2024', stars: 66 },
  { year: '2025', stars: 58 },
  { year: '2026', stars: 51 },
];
