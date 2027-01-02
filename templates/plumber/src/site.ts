export const NAME = 'Spannerwick';
export const PHONE = '555-0142';
export const PHONE_LINK = 'tel:5550142';
export const DEMO_LINE =
  'A demo. The firm, its people and its prices are made up.';

export const LINKS = [
  { label: 'Prices', to: '/' },
  { label: 'Book a visit', to: '/book', within: '/visit/*' },
  { label: 'What people said', to: '/said' },
  { label: 'Who we are', to: '/who' },
];

export interface Plumber {
  id: string;
  name: string;
  /** What a sentence about them says: "she’ll ask you first". */
  they: string;
  their: string;
  years: number;
  about: string;
}

export const PLUMBERS: Plumber[] = [
  {
    id: 'odile',
    name: 'Odile Prentice',
    they: 'she',
    their: 'her',
    years: 19,
    about: 'Nineteen years. Boilers, and anything behind a wall.',
  },
  {
    id: 'kit',
    name: 'Kit Barrowman',
    they: 'she',
    their: 'her',
    years: 8,
    about: 'Eight years. Bathrooms, faucets, and the phone at night.',
  },
];
/** Who answers the phone tonight. */
export const ON_CALL = 'kit';

export const plumberOf = (id: string) =>
  PLUMBERS.find(each => each.id === id) ?? PLUMBERS[0];
export const firstName = ({ name }: { name: string }) => name.split(' ')[0];

const FRIDAY = 5;
const TUESDAY = 2;

export interface Town {
  name: string;
  when: string;
  /** The days of the week we go there, Sunday being 0. */
  days: number[];
}

/** Where we go, and when. A town with no days is for emergencies alone. */
export const TOWNS: Town[] = [
  { name: 'Harrowmede', when: 'Most days', days: [1, 2, 3, 4, 5] },
  { name: 'Nether Cope', when: 'Most days', days: [1, 2, 3, 4, 5] },
  { name: 'Quillstow', when: 'Tuesdays and Fridays', days: [TUESDAY, FRIDAY] },
  {
    name: 'Sallow Ford',
    when: 'Tuesdays and Fridays',
    days: [TUESDAY, FRIDAY],
  },
  { name: 'Upper Brindle', when: 'Emergencies only', days: [] },
];

/** Why a visit can't be in a town on a day, or nothing when it can. */
export function townProblem(name: string, day?: Date) {
  const town = TOWNS.find(each => each.name === name);
  if (!town) return 'Pick the nearest one';
  if (!town.days.length)
    return `We only go to ${name} for emergencies. Call ${PHONE}`;
  if (day && !town.days.includes(day.getDay()))
    return `We’re in ${name} on ${town.when}. Pick another day`;
}

export interface Review {
  who: string;
  when: string;
  job: string;
  words: string;
  /**
   * What we said it would cost that day, and what it did. Both are written
   * down, so a new price list doesn't change an old quote.
   */
  said: number;
  paid: number;
}

export const REVIEWS: Review[] = [
  {
    who: 'Maud, Harrowmede',
    when: 'March',
    job: 'A toilet that won’t stop',
    words:
      'Kit showed me how to shut it off myself next time. I didn’t need her, but now I know.',
    said: 111,
    paid: 111,
  },
  {
    who: 'Idris, Nether Cope',
    when: 'February',
    job: 'No hot water',
    words:
      'It was only the reset switch. They took the price down on the doorstep.',
    said: 187,
    paid: 85,
  },
  {
    who: 'Carys, Harrowmede',
    when: 'February',
    job: 'A faucet outside',
    words:
      'The wall was thicker than it looked. Odile called before she used a longer pipe.',
    said: 213,
    paid: 229,
  },
];

export const PROMISES = [
  {
    title: 'If it goes wrong again',
    text: 'We come back free for a year. Parts too.',
  },
  {
    title: 'We say the price first',
    text: 'In writing, before anyone picks up a tool.',
  },
  {
    title: 'We leave it clean',
    text: 'Dust sheets down, old parts taken away.',
  },
];

export const WHILE_YOU_WAIT = [
  {
    title: 'Open the cold faucets',
    text: 'That empties what’s left in the pipes.',
  },
  {
    title: 'Is water near a light or a socket?',
    text: 'Stay away from it. Switch the power off at the main panel, if you can do that without touching water.',
  },
  {
    title: 'Turn off the water heater',
    text: 'It shouldn’t heat an empty tank.',
  },
  { title: 'Put a bucket under it', text: 'And a towel round the bucket.' },
];
