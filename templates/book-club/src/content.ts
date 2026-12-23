// Halfleaf's content: the club, its books, its members and what they said.
// Every club, person, book, author and venue here is invented, and the
// blurbs were written for this template.
import type { BookCoverKind } from './scenes/book-cover';

export const CLUB = {
  name: 'Halfleaf',
  full: 'Halfleaf Book Club',
  line: 'Reading together since 2019',
  about:
    'A neighborhood book club. One book a month, a good long talk on the third Thursday, and always room for one more chair.',
  venue: 'Main Street Library',
  room: 'Reading Room B',
  floor: 'second floor',
  address: '212 Main Street',
  email: 'hello@example.com',
  members: 24,
  booksRead: 84,
};

/**
 * The day the demo is set on, a Wednesday: the meeting is tomorrow and the
 * vote closes on Sunday. A real club reads its dates from its calendar.
 */
export const TODAY = '2026-12-16';

export interface Book {
  slug: string;
  title: string;
  /** The title split into the lines its cover sets. */
  lines: string[];
  author: string;
  genre: string;
  pages: number;
  year: number;
  kind: BookCoverKind;
  /** Cover palette: background top, background bottom, ink, accent. */
  colors: [string, string, string, string];
  blurb: string;
  read?: string;
  rating?: number;
  notes?: number;
  nominatedBy?: string;
}

export const BOOKS: Record<string, Book> = {
  cartographer: {
    slug: 'the-cartographer-of-small-rains',
    title: 'The Cartographer of Small Rains',
    lines: ['The', 'Cartographer', 'of Small Rains'],
    author: 'Ottilie Marsh',
    genre: 'Literary fiction',
    pages: 312,
    year: 2025,
    kind: 'contours',
    colors: ['#16324a', '#0c1c2c', '#f4efe3', '#8fd3e8'],
    blurb:
      'When a flood takes the last paper map of her valley, a retired surveyor sets out to redraw it from memory, one walk and one neighbor’s story at a time. A gentle, funny novel about what a place remembers for us.',
    nominatedBy: 'Tomás Ibarra',
    notes: 9,
  },
  keys: {
    slug: 'thirteen-keys-to-marrow-house',
    title: 'Thirteen Keys to Marrow House',
    lines: ['Thirteen Keys', 'to Marrow', 'House'],
    author: 'Halvard Nye',
    genre: 'Mystery',
    pages: 368,
    year: 2024,
    kind: 'house',
    colors: ['#3a1d2e', '#1a0d16', '#fbe9d0', '#f2b441'],
    blurb:
      'An estate lawyer inherits a ring of keys and a dare: open every door of a shuttered seaside hotel before the town sells it. Each room hides a clue, and one of them is still lived in.',
    nominatedBy: 'Maren Sato',
  },
  engines: {
    slug: 'the-quiet-engines-of-harrowby',
    title: 'The Quiet Engines of Harrowby',
    lines: ['The Quiet', 'Engines of', 'Harrowby'],
    author: 'Linnea Calder',
    genre: 'Science fiction',
    pages: 402,
    year: 2025,
    kind: 'gears',
    colors: ['#1c2f2b', '#0d1816', '#e8f3ec', '#7cf2b4'],
    blurb:
      'A mill town runs on engines nobody remembers building. When they stop, a night-shift mechanic and a schoolteacher have one winter to learn how they work.',
    nominatedBy: 'Felix Adeyemi',
  },
  bread: {
    slug: 'a-year-of-slow-bread',
    title: 'A Year of Slow Bread',
    lines: ['A Year of', 'Slow Bread'],
    author: 'Tobiah Fenn',
    genre: 'Memoir',
    pages: 256,
    year: 2023,
    kind: 'loaf',
    colors: ['#f6e7cf', '#ecd2ac', '#3b2414', '#c0602a'],
    blurb:
      'A burned-out chef bakes one loaf a day for a year, with flour from one small mill, and writes down what patience does to a person.',
    nominatedBy: 'June Castellanos',
  },
  river: {
    slug: 'everything-the-river-borrowed',
    title: 'Everything the River Borrowed',
    lines: ['Everything', 'the River', 'Borrowed'],
    author: 'Odessa Kwan',
    genre: 'Literary fiction',
    pages: 344,
    year: 2024,
    kind: 'river',
    colors: ['#1f2a4d', '#0e1430', '#f2f5ff', '#ffb3a0'],
    blurb:
      'Three generations of a river family, told through the things the water took from them and, decades later, gave back.',
    nominatedBy: 'Hana Moreau',
  },
  bees: {
    slug: 'when-the-bees-went-north',
    title: 'When the Bees Went North',
    lines: ['When the', 'Bees Went', 'North'],
    author: 'Mirela Strand',
    genre: 'Nature writing',
    pages: 288,
    year: 2025,
    kind: 'hexes',
    colors: ['#fff3d6', '#fbe0a0', '#2b1d08', '#d98a12'],
    blurb:
      'A beekeeper follows her hives on a slow truck journey north, and finds the whole country changing along the way.',
    nominatedBy: 'Oren Blackwood',
  },
  ferry: {
    slug: 'cabin-nine-unboarded',
    title: 'Cabin Nine, Unboarded',
    lines: ['Cabin Nine,', 'Unboarded'],
    author: 'Caspian Ruel',
    genre: 'Mystery',
    pages: 296,
    year: 2024,
    kind: 'boat',
    colors: ['#0b1739', '#060a1d', '#f2f5ff', '#ffcf6e'],
    blurb:
      'Eleven passengers, one crossing, and a cabin that was booked but never boarded.',
    read: 'January 2026',
    rating: 4.1,
    notes: 14,
  },
  winter: {
    slug: 'winter-inventory',
    title: 'Winter Inventory',
    lines: ['Winter', 'Inventory'],
    author: 'Hester Lindqvist',
    genre: 'Literary fiction',
    pages: 224,
    year: 2023,
    kind: 'snow',
    colors: ['#e9f0f7', '#cfdbe8', '#1b2a3d', '#4a78b0'],
    blurb:
      'A widower counts everything in his house over one snowed-in winter, and finds a life in the list.',
    read: 'February 2026',
    rating: 3.8,
    notes: 11,
  },
  astronomer: {
    slug: 'the-paper-astronomer',
    title: 'The Paper Astronomer',
    lines: ['The Paper', 'Astronomer'],
    author: 'Beatrix Lowen',
    genre: 'Historical fiction',
    pages: 384,
    year: 2022,
    kind: 'stars',
    colors: ['#241a3f', '#120c24', '#fff4e6', '#ffd38a'],
    blurb:
      'A printer’s daughter charts the sky by candlelight and sells her star maps under her brother’s name.',
    read: 'March 2026',
    rating: 4.7,
    notes: 23,
  },
  kite: {
    slug: 'how-to-mend-a-kite',
    title: 'How to Mend a Kite',
    lines: ['How to', 'Mend a Kite'],
    author: 'Cyprian Oduya',
    genre: 'Poetry',
    pages: 96,
    year: 2025,
    kind: 'kite',
    colors: ['#dff1f2', '#bfe3e6', '#123437', '#e0824a'],
    blurb:
      'Short poems about fathers, weather, and the things we fix so we can lose them again.',
    read: 'April 2026',
    rating: 4.0,
    notes: 8,
  },
  ledger: {
    slug: 'under-a-ledger-moon',
    title: 'Under a Ledger Moon',
    lines: ['Under a', 'Ledger Moon'],
    author: 'Soren Atwell',
    genre: 'Fantasy',
    pages: 512,
    year: 2024,
    kind: 'moon',
    colors: ['#2a1f12', '#140e07', '#fff0e0', '#ffcf73'],
    blurb:
      'In a city where every debt is written on the moon, a clerk finds a page that was torn out.',
    read: 'May 2026',
    rating: 3.6,
    notes: 17,
  },
  garden: {
    slug: 'notes-from-a-borrowed-garden',
    title: 'Notes from a Borrowed Garden',
    lines: ['Notes from', 'a Borrowed', 'Garden'],
    author: 'Ines Mardell',
    genre: 'Essays',
    pages: 208,
    year: 2023,
    kind: 'leaves',
    colors: ['#e8f1e2', '#cfe2c3', '#1f3319', '#5c9440'],
    blurb:
      'Twelve essays written over one season in a neighbor’s garden, about tending what isn’t yours.',
    read: 'June 2026',
    rating: 4.2,
    notes: 10,
  },
  letters: {
    slug: 'postmarks-from-the-brine-road',
    title: 'Postmarks from the Brine Road',
    lines: ['Postmarks', 'from the', 'Brine Road'],
    author: 'Delphine Arkwright',
    genre: 'Historical fiction',
    pages: 336,
    year: 2022,
    kind: 'envelope',
    colors: ['#f4ece0', '#e6d6bf', '#3a2a1a', '#a6552c'],
    blurb:
      'Forty years of letters between two sisters at either end of a salt trader’s road.',
    read: 'July 2026',
    rating: 4.4,
    notes: 19,
  },
  halcyon: {
    slug: 'small-hours-at-the-halcyon',
    title: 'Small Hours at the Halcyon',
    lines: ['Small Hours', 'at the', 'Halcyon'],
    author: 'Ezra Pellingham',
    genre: 'Mystery',
    pages: 320,
    year: 2025,
    kind: 'clock',
    colors: ['#13203a', '#0a1222', '#e9eefc', '#6ee7d8'],
    blurb:
      'A night porter has until the clocks strike four to work out which guest never checked in.',
    read: 'August 2026',
    rating: 3.9,
    notes: 12,
  },
  heron: {
    slug: 'the-clockwork-heron',
    title: 'The Clockwork Heron',
    lines: ['The', 'Clockwork', 'Heron'],
    author: 'Amara Quist',
    genre: 'Fantasy',
    pages: 448,
    year: 2024,
    kind: 'bird',
    colors: ['#0f2b33', '#071a1f', '#e6fbff', '#ffa14a'],
    blurb:
      'A tinker builds a heron to carry a letter across the marsh, and it comes back with an answer.',
    read: 'September 2026',
    rating: 4.3,
    notes: 15,
  },
  bell: {
    slug: 'the-hollow-bell-of-aster-fen',
    title: 'The Hollow Bell of Aster Fen',
    lines: ['The Hollow', 'Bell of', 'Aster Fen'],
    author: 'Rosamund Ilves',
    genre: 'Gothic',
    pages: 304,
    year: 2023,
    kind: 'bell',
    colors: ['#1d2624', '#0c1110', '#eef3ea', '#b8d7a8'],
    blurb:
      'Every winter the drowned church’s bell rings once. This year, it rings twice.',
    read: 'October 2026',
    rating: 4.0,
    notes: 16,
  },
  comet: {
    slug: 'comet-season',
    title: 'Comet Season',
    lines: ['Comet', 'Season'],
    author: 'Nadia Corvel',
    genre: 'Science fiction',
    pages: 360,
    year: 2025,
    kind: 'comet',
    colors: ['#1a1030', '#0b0618', '#fff4ee', '#ffb3a0'],
    blurb:
      'Two teenagers on a research station have one summer to decide who goes home when the comet passes.',
    read: 'November 2026',
    rating: 4.5,
    notes: 21,
  },
  rooms: {
    slug: 'a-map-of-unlit-rooms',
    title: 'A Map of Unlit Rooms',
    lines: ['A Map of', 'Unlit Rooms'],
    author: 'Augustin Pell',
    genre: 'Literary fiction',
    pages: 276,
    year: 2022,
    kind: 'rooms',
    colors: ['#202326', '#0f1113', '#f2efe8', '#f2b441'],
    blurb:
      'A house-sitter keeps a floor plan of the rooms she is told not to open.',
    read: 'December 2025',
    rating: 4.1,
    notes: 13,
  },
  orchestra: {
    slug: 'encore-at-pellow-green',
    title: 'Encore at Pellow Green',
    lines: ['Encore at', 'Pellow', 'Green'],
    author: 'Saoirse Venn',
    genre: 'Literary fiction',
    pages: 352,
    year: 2021,
    kind: 'notes',
    colors: ['#3b1f2b', '#1d0f15', '#fff0f3', '#ff9bb0'],
    blurb:
      'A touring band of retired musicians plays one last season of village halls.',
    read: 'November 2025',
    rating: 4.6,
    notes: 18,
  },
  fieldnotes: {
    slug: 'fieldnotes-on-leaving-home',
    title: 'Fieldnotes on Leaving Home',
    lines: ['Fieldnotes', 'on Leaving', 'Home'],
    author: 'Marguerite Oyelaran',
    genre: 'Memoir',
    pages: 240,
    year: 2024,
    kind: 'fields',
    colors: ['#f3efdc', '#e3dab4', '#2e2a14', '#8a7a2a'],
    blurb:
      'A field biologist turns her notebook on her own move across an ocean.',
    read: 'October 2025',
    rating: 3.9,
    notes: 9,
  },
  gannet: {
    slug: 'the-long-quiet-at-gannet-point',
    title: 'The Long Quiet at Gannet Point',
    lines: ['The Long', 'Quiet at', 'Gannet Point'],
    author: 'Idris Halloway',
    genre: 'Literary fiction',
    pages: 290,
    year: 2023,
    kind: 'cliff',
    colors: ['#d9e7f0', '#b3cddd', '#14283a', '#2f6f96'],
    blurb:
      'A lighthouse keeper’s last year, told by the birds that nest under the lamp.',
    read: 'September 2025',
    rating: 4.2,
    notes: 11,
  },
};

export const CURRENT = BOOKS.cartographer;
export const NEXT = BOOKS.keys;
export const CANDIDATES = [BOOKS.engines, BOOKS.bread, BOOKS.river, BOOKS.bees];
export const PAST = [
  BOOKS.comet,
  BOOKS.bell,
  BOOKS.heron,
  BOOKS.halcyon,
  BOOKS.letters,
  BOOKS.garden,
  BOOKS.ledger,
  BOOKS.kite,
  BOOKS.astronomer,
  BOOKS.winter,
  BOOKS.ferry,
  BOOKS.rooms,
  BOOKS.orchestra,
  BOOKS.fieldnotes,
  BOOKS.gannet,
];

export interface Member {
  name: string;
  since: number;
  role?: string;
  genres: string[];
  nominated: number;
  picked: number;
  read: number;
  reading?: number;
  /** The seat the signed-in member takes: the pages show their own name here. */
  you?: boolean;
  tone: 'primary' | 'success' | 'warning' | 'info' | 'link' | 'danger';
}

export const MEMBERS: Member[] = [
  {
    name: 'Delia Fairweather',
    since: 2019,
    role: 'Organizer',
    genres: ['Literary fiction', 'Essays'],
    nominated: 9,
    picked: 4,
    read: 84,
    reading: 100,
    tone: 'primary',
  },
  {
    name: 'Tomás Ibarra',
    since: 2019,
    role: 'Host coordinator',
    genres: ['Mystery', 'History'],
    nominated: 8,
    picked: 3,
    read: 79,
    reading: 100,
    tone: 'success',
  },
  {
    name: 'Maren Sato',
    since: 2020,
    role: 'Keeper of the shelf',
    genres: ['Science fiction', 'Poetry'],
    nominated: 6,
    picked: 2,
    read: 71,
    reading: 82,
    tone: 'warning',
  },
  {
    name: 'Hana Moreau',
    you: true,
    since: 2023,
    genres: ['Literary fiction', 'Memoir'],
    nominated: 3,
    picked: 1,
    read: 38,
    reading: 54,
    tone: 'info',
  },
  {
    name: 'Felix Adeyemi',
    since: 2021,
    genres: ['Science fiction', 'Fantasy'],
    nominated: 5,
    picked: 2,
    read: 60,
    reading: 31,
    tone: 'link',
  },
  {
    name: 'June Castellanos',
    since: 2022,
    genres: ['Memoir', 'Essays'],
    nominated: 4,
    picked: 1,
    read: 47,
    reading: 100,
    tone: 'danger',
  },
  {
    name: 'Oren Blackwood',
    since: 2020,
    genres: ['Nature writing', 'History'],
    nominated: 5,
    picked: 1,
    read: 66,
    reading: 72,
    tone: 'primary',
  },
  {
    name: 'Ilona Petrak',
    since: 2024,
    genres: ['Gothic', 'Mystery'],
    nominated: 2,
    picked: 1,
    read: 26,
    reading: 100,
    tone: 'success',
  },
  {
    name: 'Sam Whitlock',
    since: 2019,
    genres: ['Historical fiction'],
    nominated: 7,
    picked: 2,
    read: 81,
    reading: 100,
    tone: 'warning',
  },
  {
    name: 'Gemma Ruiz-Hart',
    since: 2025,
    genres: ['Fantasy', 'Poetry'],
    nominated: 1,
    picked: 0,
    read: 14,
    reading: 12,
    tone: 'info',
  },
  {
    name: 'Theo Lindgren',
    since: 2022,
    genres: ['Science fiction'],
    nominated: 4,
    picked: 1,
    read: 45,
    reading: 100,
    tone: 'link',
  },
  {
    name: 'Ama Mensah-Cole',
    since: 2021,
    genres: ['Literary fiction', 'Poetry'],
    nominated: 5,
    picked: 2,
    read: 58,
    reading: 90,
    tone: 'danger',
  },
  {
    name: 'Nell Brannigan',
    since: 2026,
    genres: ['Mystery'],
    nominated: 0,
    picked: 0,
    read: 4,
    reading: 20,
    tone: 'primary',
  },
  {
    name: 'Rafael Osei',
    since: 2023,
    genres: ['History', 'Essays'],
    nominated: 2,
    picked: 0,
    read: 37,
    reading: 100,
    tone: 'success',
  },
  {
    name: 'Priya Natarajan',
    since: 2020,
    genres: ['Literary fiction'],
    nominated: 6,
    picked: 2,
    read: 69,
    reading: 100,
    tone: 'warning',
  },
  {
    name: 'Walt Kimura',
    since: 2019,
    genres: ['Mystery', 'Science fiction'],
    nominated: 6,
    picked: 1,
    read: 77,
    reading: 64,
    tone: 'info',
  },
  {
    name: 'Bea Thornton',
    since: 2024,
    genres: ['Romance', 'Memoir'],
    nominated: 2,
    picked: 0,
    read: 25,
    reading: 100,
    tone: 'link',
  },
  {
    name: 'Lucas Ferreira',
    since: 2025,
    genres: ['Fantasy'],
    nominated: 1,
    picked: 0,
    read: 13,
    reading: 45,
    tone: 'danger',
  },
  {
    name: 'Ingrid Solberg',
    since: 2021,
    genres: ['Nature writing'],
    nominated: 3,
    picked: 1,
    read: 55,
    reading: 100,
    tone: 'primary',
  },
  {
    name: 'Kofi Baptiste',
    since: 2022,
    genres: ['Historical fiction', 'Gothic'],
    nominated: 3,
    picked: 0,
    read: 44,
    reading: 18,
    tone: 'success',
  },
  {
    name: 'Rosa Delgado',
    since: 2026,
    genres: ['Literary fiction'],
    nominated: 0,
    picked: 0,
    read: 6,
    reading: 100,
    tone: 'warning',
  },
  {
    name: 'Mina Park',
    since: 2024,
    genres: ['Science fiction', 'Essays'],
    nominated: 2,
    picked: 1,
    read: 27,
    reading: 76,
    tone: 'info',
  },
  {
    name: 'Arthur Pemberton',
    since: 2019,
    genres: ['History'],
    nominated: 8,
    picked: 2,
    read: 82,
    reading: 100,
    tone: 'link',
  },
  {
    name: 'Yuki Tanabe',
    since: 2023,
    genres: ['Poetry', 'Fantasy'],
    nominated: 2,
    picked: 0,
    read: 36,
    reading: 100,
    tone: 'danger',
  },
];

export const QUESTIONS: {
  part: string;
  range: string;
  /** The page the part starts on, for hiding what's past a reader's page. */
  from: number;
  spoiler?: boolean;
  items: string[];
}[] = [
  {
    part: 'Part one: The flood year',
    range: 'Chapters 1 to 8',
    from: 1,
    items: [
      'Agnes says a map is “a list of promises the land never made.” What did you make of that line, and did it change how you read the rest?',
      'The council offers Agnes satellite photos. Why do you think she insists on walking the valley instead?',
      'Which neighbor’s story from the first part stayed with you, and why that one?',
    ],
  },
  {
    part: 'Part two: The walking months',
    range: 'Chapters 9 to 17',
    from: 104,
    items: [
      'The chapters swap between Agnes’s notebook and the town’s gossip. How did the two voices change the way you saw her?',
      'The rain in the title only ever falls on paper. What do you think the “small rains” stand for?',
      'Agnes leaves one field blank on her new map. Did you guess why before she tells us?',
      'Does the book treat memory as a record, or as something we make up as we go?',
    ],
  },
  {
    part: 'Part three and the ending',
    range: 'Chapters 18 to 24',
    from: 236,
    spoiler: true,
    items: [
      'Were you surprised by who kept the old map all along, and by why they kept it?',
      'Did the last chapter feel earned? Would you have finished the map the way Agnes does?',
      'If you drew your own street from memory, what would you leave off?',
    ],
  },
];

export interface Note {
  id: string;
  who: string;
  page?: number;
  when: string;
  text: string;
  agrees: number;
  replies?: number;
  spoiler?: string;
  you?: boolean;
}

export const NOTES: Note[] = [
  {
    id: 'n-maren',
    who: 'Maren Sato',
    page: 14,
    when: '2 days ago',
    text: 'The “promises the land never made” line made me put the book down for a minute. I’ve underlined it twice and I’m bringing it on Thursday.',
    agrees: 6,
    replies: 2,
  },
  {
    id: 'n-felix',
    who: 'Felix Adeyemi',
    page: 88,
    when: '3 days ago',
    text: 'Is anyone else keeping a list of the neighbors? I lost track of who owns the orchard by chapter six. Happy to share mine at the meeting.',
    agrees: 4,
    replies: 3,
  },
  {
    id: 'n-tomas',
    who: 'Tomás Ibarra',
    page: 251,
    when: '4 days ago',
    text: 'The scene at the old mill is the best thing we’ve read this year, and I will not be taking questions until Thursday.',
    agrees: 3,
    spoiler: 'Part three',
  },
  {
    id: 'n-june',
    who: 'June Castellanos',
    page: 131,
    when: 'Last week',
    text: 'The gossip chapters are my favorite part. Mrs. Ober is the funniest character I’ve met in a book in a long time.',
    agrees: 8,
    replies: 1,
  },
  {
    id: 'n-hana',
    who: 'Hana Moreau',
    page: 164,
    when: 'Last week',
    text: 'Slower than last month’s pick, in a good way. This is a read-with-tea book, not a read-on-the-bus book.',
    agrees: 5,
    you: true,
  },
];

export const GENRES = [
  'Literary fiction',
  'Mystery',
  'Science fiction',
  'Fantasy',
  'Historical fiction',
  'Memoir',
  'Essays',
  'Poetry',
  'Nature writing',
  'Gothic',
];

/** What each nominator said for their book on February's ballot. */
export const PITCHES: Record<string, string> = {
  'the-quiet-engines-of-harrowby':
    'I read it in two nights. It’s science fiction for people who say they don’t like science fiction.',
  'a-year-of-slow-bread':
    'Short, warm and very funny. After Marrow House we’ll want something gentle.',
  'everything-the-river-borrowed':
    'The best family story I’ve read in years, and it’s set somewhere a lot like here.',
  'when-the-bees-went-north':
    'Half travel book, half nature book. It made me look at my own garden differently.',
};

/** The other members' votes so far, by book: 17 of the 24, before yours. */
export const VOTES: Record<string, number> = {
  'the-quiet-engines-of-harrowby': 5,
  'a-year-of-slow-bread': 3,
  'everything-the-river-borrowed': 6,
  'when-the-bees-went-north': 3,
};

export interface Meeting {
  id: string;
  /** The day, as `2026-12-17`. */
  date: string;
  /** When it starts and ends, as `19:00`. */
  start: string;
  end: string;
  /** Where in the library, when it isn't the club's usual room. */
  place?: string;
  host?: string;
  /** How many other members said they're coming. */
  going?: number;
  maybe?: number;
}

/** The season ahead. The pages say what each meeting is for. */
export const MEETINGS = {
  december: {
    id: 'december',
    date: '2026-12-17',
    start: '19:00',
    end: '20:30',
    host: 'Delia Fairweather',
    going: 16,
    maybe: 3,
  },
  january: {
    id: 'january',
    date: '2027-01-21',
    start: '19:00',
    end: '20:30',
    host: 'Tomás Ibarra',
    going: 9,
    maybe: 4,
  },
  february: {
    id: 'february',
    date: '2027-02-18',
    start: '19:00',
    end: '20:30',
    host: 'Ama Mensah-Cole',
  },
  march: {
    id: 'march',
    date: '2027-03-18',
    start: '19:00',
    end: '20:30',
    host: 'Walt Kimura',
  },
  april: { id: 'april', date: '2027-04-22', start: '19:00', end: '20:30' },
  may: {
    id: 'may',
    date: '2027-05-20',
    start: '18:00',
    end: '20:00',
    place: 'the garden',
  },
} satisfies Record<string, Meeting>;

/** How many came to each of the last fifteen meetings, newest first, as PAST lists them. */
export const ATTENDANCE = [
  21, 18, 20, 16, 17, 19, 22, 15, 23, 17, 18, 20, 21, 19, 19,
];

/** How many come to a meeting, on average. */
export const USUAL_CROWD = Math.round(
  ATTENDANCE.reduce((sum, came) => sum + came, 0) / ATTENDANCE.length
);

/** The early ratings of December's read, by stars, from the nine who finished. */
export const EARLY_RATINGS: Record<number, number> = {
  5: 5,
  4: 3,
  3: 1,
  2: 0,
  1: 0,
};

/** The answers the join form offers to "How did you hear about us?". */
export const HEARD = [
  'A poster at the library',
  'A friend or neighbor',
  'The library newsletter',
  'I walked past a meeting',
  'Somewhere else',
];
