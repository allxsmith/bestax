import type { TeamFaceKind } from '../scenes/team-face';

/** Who is signed in. */
export const ME = 'casey-miller';

export type Team = 'Studio' | 'Works' | 'Dispatch' | 'Sales' | 'Office';

/** How many work in each team, which the demo's named few stand for. */
export const TEAMS: { name: Team; count: number }[] = [
  { name: 'Works', count: 70 },
  { name: 'Dispatch', count: 15 },
  { name: 'Studio', count: 38 },
  { name: 'Sales', count: 21 },
  { name: 'Office', count: 20 },
];
export const EVERYONE = TEAMS.reduce((sum, { count }) => sum + count, 0);
export const IN_TODAY = 112;

export interface Person {
  id: string;
  name: string;
  job: string;
  team: Team;
  /** A drawn face. Those without one show their initials. */
  face?: TeamFaceKind;
  /** How they look on the floor: skin, hair and top. */
  look: [skin: string, hair: string, top: string];
  /** Their usual desk, such as `studio/B1`. */
  desk?: string;
  /** Where they are if it isn't a desk, as a room's id: `works/kilns`. */
  room?: string;
  /** Why they aren't in today. */
  away?: string;
  askAbout: string;
  boss?: string;
  hours: string;
  since: string;
  /** They'd rather not say which desk is theirs. */
  hidesDesk?: boolean;
}

const LIST: Omit<Person, 'id'>[] = [
  {
    name: 'Priya Lanyon',
    job: 'Pattern designer',
    team: 'Studio',
    face: 'bob',
    look: ['#c98e66', '#3a2a22', '#d9573f'],
    desk: 'studio/A1',
    askAbout: 'Repeats, screen colors, the Celadon range',
    boss: 'ramona-ejiofor',
    hours: '9 to 5',
    since: 'September 2022',
  },
  {
    name: 'Ottoline Grieve',
    job: 'Glaze chemist',
    team: 'Studio',
    face: 'goggles',
    look: ['#f0c8a8', '#a9a6a2', '#5867a8'],
    desk: 'studio/B1',
    askAbout: 'Crackle, lead-free reds, the test kiln',
    boss: 'ramona-ejiofor',
    hours: '8 to 4. Not Fridays',
    since: 'March 2011',
  },
  {
    name: 'Ramona Ejiofor',
    job: 'Head of studio',
    team: 'Studio',
    face: 'headscarf',
    look: ['#6b4430', '#22222a', '#e9b23a'],
    desk: 'studio/A4',
    askAbout: 'What we make next, and why',
    boss: 'halina-crowther',
    hours: '9 to 5:30',
    since: 'January 2015',
  },
  {
    name: 'Esme Quarrie',
    job: 'Pattern designer',
    team: 'Studio',
    face: 'buns',
    look: ['#8a5a3c', '#22222a', '#3c7f86'],
    desk: 'studio/A2',
    askAbout: 'Linocuts, lettering, good lunch spots',
    boss: 'ramona-ejiofor',
    hours: '9 to 5',
    since: 'June 2027',
  },
  {
    name: 'Casey Miller',
    job: 'Studio planner',
    team: 'Studio',
    look: ['#e3b18b', '#5a3422', '#6b2a5b'],
    desk: 'studio/B2',
    askAbout: 'Dates, samples, who is doing what',
    boss: 'ramona-ejiofor',
    hours: '9 to 5',
    since: 'August 2022',
  },
  {
    name: 'Noor Hadley',
    job: 'Sales lead',
    team: 'Sales',
    look: ['#c98e66', '#22222a', '#7c9c5a'],
    desk: 'studio/B4',
    askAbout: 'Big orders, and what a customer really meant',
    boss: 'halina-crowther',
    hours: '8:30 to 5',
    since: 'May 2018',
  },
  {
    name: 'Sinead Kilbourn',
    job: 'People team',
    team: 'Office',
    look: ['#f3d2b6', '#8b3f2a', '#4b8f74'],
    desk: 'studio/A5',
    askAbout: 'Letters, leave, anything awkward',
    boss: 'halina-crowther',
    hours: '9 to 5. At home Wednesdays',
    since: 'February 2019',
  },
  {
    name: 'Teun Bakkerby',
    job: 'IT help',
    team: 'Office',
    face: 'headphones',
    look: ['#f0c8a8', '#22222a', '#d98b3f'],
    desk: 'studio/C4',
    askAbout: 'Badges, laptops, the printer with opinions',
    boss: 'sinead-kilbourn',
    hours: '8 to 4',
    since: 'May 2027',
  },
  {
    name: 'Kofi Larbey',
    job: 'Payroll',
    team: 'Office',
    face: 'curls',
    look: ['#8a5a3c', '#22222a', '#39506b'],
    desk: 'studio/C1',
    askAbout: 'Pay slips, pensions, spreadsheets',
    boss: 'sinead-kilbourn',
    hours: '9 to 3',
    since: 'October 2020',
    hidesDesk: true,
  },
  {
    name: 'Dashiell Pook',
    job: 'Head of works',
    team: 'Works',
    face: 'beanie',
    look: ['#8a5a3c', '#c9a263', '#c77b9b'],
    desk: 'studio/C3',
    askAbout: 'The new kiln hall, and whose boots those are',
    boss: 'halina-crowther',
    hours: '7 to 4',
    since: 'November 2009',
  },
  {
    name: 'Halina Crowther',
    job: 'Managing director',
    team: 'Office',
    look: ['#e3b18b', '#a9a6a2', '#a8465f'],
    room: 'studio/quiet',
    askAbout: 'Anything. Her door is a sofa',
    hours: 'Until about 6',
    since: 'April 2004',
  },
  {
    name: 'Gus Appleyard',
    job: 'Kiln lead',
    team: 'Works',
    look: ['#f0c8a8', '#c9a263', '#39506b'],
    away: 'Back Thursday',
    askAbout: 'Firing times, kiln two’s moods',
    boss: 'dashiell-pook',
    hours: '6 to 2',
    since: 'July 2013',
  },
  {
    name: 'Wilf Tansley',
    job: 'Head of dispatch',
    team: 'Dispatch',
    look: ['#c98e66', '#a9a6a2', '#2f7f86'],
    away: 'At the clay pit',
    askAbout: 'Trucks, pallets, what fits in what',
    boss: 'halina-crowther',
    hours: '6 to 2:30',
    since: 'March 2007',
  },
  {
    name: 'Lotte Simmonds',
    job: 'Handbook editor',
    team: 'Office',
    look: ['#f0c8a8', '#c9a263', '#5867a8'],
    desk: 'office/D2',
    askAbout: 'How we do things, and where it’s written down',
    boss: 'sinead-kilbourn',
    hours: '9 to 2',
    since: 'January 2021',
  },
  {
    name: 'Marnie Stroud',
    job: 'Works planner',
    team: 'Works',
    look: ['#f3d2b6', '#8b3f2a', '#3c7f86'],
    desk: 'works/W1',
    askAbout: 'What is in which kiln, and until when',
    boss: 'dashiell-pook',
    hours: '7 to 3:30',
    since: 'June 2016',
  },
  {
    name: 'Bram Ollerton',
    job: 'Quality',
    team: 'Works',
    look: ['#c98e66', '#22222a', '#e9b23a'],
    desk: 'works/V1',
    askAbout: 'Chips, warps, and tiles that got away',
    boss: 'dashiell-pook',
    hours: '7 to 3:30',
    since: 'May 2017',
  },
  {
    name: 'Odette Farrow',
    job: 'Kiln operator',
    team: 'Works',
    look: ['#6b4430', '#22222a', '#d98b3f'],
    room: 'works/kilns',
    askAbout: 'Loading, unloading, oven gloves',
    boss: 'dashiell-pook',
    hours: '6 to 2',
    since: 'August 2019',
  },
  {
    name: 'Yusuf Kader',
    job: 'Glazer',
    team: 'Works',
    look: ['#c98e66', '#3a2a22', '#5867a8'],
    room: 'works/glaze',
    askAbout: 'Dipping, spraying, stubborn corners',
    boss: 'dashiell-pook',
    hours: '7 to 3',
    since: 'October 2018',
  },
  {
    name: 'Ines Corrigan',
    job: 'Packer',
    team: 'Dispatch',
    look: ['#f0c8a8', '#8b3f2a', '#4b8f74'],
    room: 'works/dispatch',
    askAbout: 'Samples, straw, same-day parcels',
    boss: 'wilf-tansley',
    hours: '7 to 3',
    since: 'April 2023',
  },
  {
    name: 'Pavel Hruska',
    job: 'Accounts',
    team: 'Office',
    look: ['#f0c8a8', '#a9a6a2', '#39506b'],
    desk: 'office/D1',
    askAbout: 'Invoices, expenses, card limits',
    boss: 'sinead-kilbourn',
    hours: '9 to 5',
    since: 'September 2014',
  },
  {
    name: 'Delphine Achter',
    job: 'Buyer',
    team: 'Office',
    look: ['#8a5a3c', '#22222a', '#c77b9b'],
    desk: 'office/E1',
    askAbout: 'Clay, cobalt, cardboard',
    boss: 'sinead-kilbourn',
    hours: '8 to 4',
    since: 'January 2018',
  },
  {
    name: 'Arlo Pinnock',
    job: 'Contracts',
    team: 'Office',
    look: ['#e3b18b', '#5a3422', '#7c9c5a'],
    desk: 'office/E3',
    askAbout: 'Small print',
    boss: 'sinead-kilbourn',
    hours: '9 to 5',
    since: 'March 2022',
  },
  {
    name: 'Nadia Ferris',
    job: 'Sales',
    team: 'Sales',
    look: ['#f3d2b6', '#3a2a22', '#d9573f'],
    desk: 'office/S1',
    askAbout: 'Architects, and how they say maybe',
    boss: 'noor-hadley',
    hours: '9 to 5',
    since: 'July 2021',
  },
  {
    name: 'Tomas Wray',
    job: 'Sales',
    team: 'Sales',
    look: ['#c98e66', '#c9a263', '#39506b'],
    desk: 'office/S3',
    askAbout: 'Shops, samples, the north',
    boss: 'noor-hadley',
    hours: '9 to 5',
    since: 'November 2024',
  },
  {
    name: 'Greta Holm',
    job: 'Showroom',
    team: 'Sales',
    look: ['#f0c8a8', '#a9a6a2', '#6b2a5b'],
    room: 'office/showroom',
    askAbout: 'Visits, and every tile we ever made',
    boss: 'noor-hadley',
    hours: '10 to 5',
    since: 'June 2012',
  },
  {
    name: 'Cyril Banfield',
    job: 'Front desk',
    team: 'Office',
    look: ['#6b4430', '#22222a', '#a8465f'],
    room: 'office/front',
    askAbout: 'Visitors, parcels, lost umbrellas',
    boss: 'sinead-kilbourn',
    hours: '8 to 4:30',
    since: 'February 2016',
  },
];

const idOf = (name: string) => name.toLowerCase().replaceAll(' ', '-');

export const PEOPLE: Person[] = LIST.map(person => ({
  id: idOf(person.name),
  ...person,
}));

const BY_ID = new Map(PEOPLE.map(person => [person.id, person]));
export const personOf = (id?: string | null) => BY_ID.get(id ?? '');
export const me = BY_ID.get(ME)!;

export const firstName = (person: Person) => person.name.split(' ')[0]!;
export const initialsOf = (person: Person) =>
  person.name
    .split(' ')
    .map(word => word[0])
    .join('');
export const emailOf = (person: Person) =>
  `${firstName(person).toLowerCase()}@glazewick.example`;

/** Who someone leads, in the order they're listed. */
export const teamOf = (id: string) =>
  PEOPLE.filter(person => person.boss === id);

/** How many people work under each of the five heads, and under Halina. */
export const UNDER: Record<string, number> = {
  'halina-crowther': EVERYONE,
  'dashiell-pook': 70,
  'ramona-ejiofor': 38,
  'noor-hadley': 21,
  'sinead-kilbourn': 19,
  'wilf-tansley': 15,
};
