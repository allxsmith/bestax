import type { TeamFaceKind } from '../scenes/team-face';

/** The demo's day. Every date on the site is counted from it. */
export const TODAY = '2027-05-06';
export const TODAY_WORDS = 'Thursday, May 6, 2027';
export const PAPER = 'The Wrenmouth Bell';

export interface Writer {
  id: string;
  name: string;
  face: TeamFaceKind;
  job: string;
  bio: string;
  /** What they write about, each a search. */
  beat: string[];
}

export const WRITERS: Writer[] = [
  {
    id: 'nerys-ablewhite',
    name: 'Nerys Ablewhite',
    face: 'bob',
    job: 'Harbor reporter',
    bio: 'Covers the harbor: boats, tides, and the people who know both. She grew up over the chandlery on Ferry Row and has missed three high tides since 2014.',
    beat: ['Swing bridge', 'Ferry', 'Lifeboat', 'Fish market', 'Tide'],
  },
  {
    id: 'tobin-marchwood',
    name: 'Tobin Marchwood',
    face: 'beanie',
    job: 'Outdoors reporter',
    bio: 'Covers paths, creeks, weather and anything with wings. He files from a flask of soup, and his boots have their own shelf in the newsroom.',
    beat: ['Creek', 'Cliff path', 'Ferry', 'Alders'],
  },
  {
    id: 'farah-lindqvist',
    name: 'Farah Lindqvist',
    face: 'curls',
    job: 'Town reporter',
    bio: 'Covers the council, housing and the clinic. She has sat through every budget meeting since 2019 and keeps the agendas, in case anyone asks.',
    beat: ['Council', 'Library', 'Clinic', 'Homes', 'Bus'],
  },
  {
    id: 'clementine-osgood',
    name: 'Clementine Osgood',
    face: 'buns',
    job: 'Schools and business reporter',
    bio: 'Covers classrooms, shops and the spring fair. She once judged the jam, and has not been asked back.',
    beat: ['School', 'Café', 'Fair', 'Inn'],
  },
  {
    id: 'jonah-pettibone',
    name: 'Jonah Pettibone',
    face: 'cap',
    job: 'Data and sport',
    bio: 'Covers scores, sums and the town’s accounts. He draws the charts, rows on Sundays, and is happy to explain the axis.',
    beat: ['Charts', 'Rowers', 'Kite', 'Spoon'],
  },
  {
    id: 'petra-sandoval',
    name: 'Petra Sandoval',
    face: 'headscarf',
    job: 'Columnist',
    bio: 'Writes on Thursdays about the way the town talks to itself. She has lived on both sides of the water, and says so.',
    beat: ['Ferry', 'Weathervane', 'Bell Hill'],
  },
];

export const writerOf = (name: string) =>
  WRITERS.find(writer => writer.name === name);

export interface Section {
  id: string;
  name: string;
  line: string;
}

/** The sections, in the order the bar across the top has them. */
export const SECTIONS: Section[] = [
  {
    id: 'town',
    name: 'Town',
    line: 'The council, the clinic, the buses, and who is digging up which road.',
  },
  {
    id: 'harbor',
    name: 'Harbor',
    line: 'Boats, tides, the quay and everyone who works on it.',
  },
  {
    id: 'schools',
    name: 'Schools',
    line: 'Classrooms, concerts, and what is growing in Room 6.',
  },
  {
    id: 'business',
    name: 'Business',
    line: 'Shops, workshops, and the people who open them in the dark.',
  },
  {
    id: 'sport',
    name: 'Sport',
    line: 'Rowing, bowls and the league table, rain or shine.',
  },
  {
    id: 'culture',
    name: 'Culture',
    line: 'The fair, the hall, and what is on after dinner.',
  },
  {
    id: 'outdoors',
    name: 'Outdoors',
    line: 'Paths, creeks, birds and the state of the cliff.',
  },
];

export const OPINION: Section = {
  id: 'opinion',
  name: 'Opinion',
  line: 'Columns, letters, and a show of hands.',
};

export const sectionOf = (id: string): Section =>
  [...SECTIONS, OPINION].find(section => section.id === id) ?? OPINION;

/** Where a section's page is. Opinion has one of its own. */
export const sectionPath = (id: string) =>
  id === OPINION.id ? '/opinion' : `/sections/${id}`;

/** The harbor as it is now, over the Harbor page. */
export const HARBOR_NOW = [
  { label: 'High tide', value: '6:52 pm, 11.8 ft', icon: 'water' },
  { label: 'Bridge', value: 'Closed to boats until 7 pm', icon: 'anchor' },
  { label: 'Wind', value: 'Southwest, 9 mph and dropping', icon: 'wind' },
];

/** `17:22` as `5:22 pm`. */
export function clock(time: string): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const twelve = hours % 12 || 12;
  return `${twelve}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
}

const DAY = 24 * 60 * 60 * 1000;
const midnight = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** How many days before today a story ran. */
export const daysAgo = (posted: string) =>
  Math.round((midnight(TODAY) - midnight(posted.slice(0, 10))) / DAY);

/** `Today, 5:22 pm`, `Yesterday`, `Tuesday, May 4` or `April 29`. */
export function when(posted: string): string {
  const days = daysAgo(posted);
  if (days === 0) return `Today, ${clock(posted.slice(11))}`;
  if (days === 1) return 'Yesterday';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: days < 7 ? 'long' : undefined,
    month: 'long',
    day: 'numeric',
  }).format(midnight(posted.slice(0, 10)));
}

/** A section's name and when a story ran, such as `Harbor, yesterday`. */
export const ranIn = (section: string, posted: string) =>
  `${section}, ${when(posted).replace(/^(Today|Yesterday)/, day => day.toLowerCase())}`;
