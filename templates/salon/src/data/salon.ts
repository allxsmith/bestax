// Ribbonfern, invented: the salon, its team and its menu.

export const SALON = {
  name: 'Ribbonfern',
  town: 'Tansy Quay',
  street: '17 Lantern Row',
  phone: '(555) 014-3382',
  tel: '+15550143382',
  email: 'hello@ribbonfern.example',
};

export type Kind = 'hair' | 'spa';

export interface Person {
  id: string;
  name: string;
  /** What the pages call them in a sentence. */
  first: string;
  role: string;
  kind: Kind;
  /** The color of their avatar, on every page. */
  color: 'primary' | 'danger' | 'info' | 'success' | 'warning';
  hello: string;
  known: string[];
  said: { text: string; who: string }[];
}

export const PEOPLE: Person[] = [
  {
    id: 'maren',
    name: 'Maren Tillery',
    first: 'Maren',
    role: 'Owner, cuts and styling',
    kind: 'hair',
    color: 'primary',
    hello:
      "I opened Ribbonfern because I wanted a salon where you can hear yourself think. I like a cut that still looks right six weeks later, so we'll talk about how you do your hair at home before I pick up the scissors.",
    known: ['Short hair', 'Bobs', 'Bangs', 'Gray hair'],
    said: [
      {
        text: "The first haircut I've had that grows out well.",
        who: 'Ottilie M.',
      },
      { text: 'She asked what I do on a Monday morning.', who: 'Theo B.' },
    ],
  },
  {
    id: 'bastian',
    name: 'Bastian Roe',
    first: 'Bastian',
    role: 'Color specialist',
    kind: 'hair',
    color: 'danger',
    hello:
      "Color takes as long as it takes, and I'd rather tell you that first. I mix everything by hand and write down what I used, so the next visit starts where this one ended.",
    known: ['Full color', 'Coppers and reds', 'Gray blending', 'Glosses'],
    said: [
      { text: 'My copper lasted the whole summer.', who: 'Saskia H.' },
      { text: 'He told me not to bleach it. He was right.', who: 'Kit A.' },
    ],
  },
  {
    id: 'odalys',
    name: 'Odalys Finch',
    first: 'Odalys',
    role: 'Curls and long hair',
    kind: 'hair',
    color: 'info',
    hello:
      "I cut curls dry, one at a time, because that's how you wear them. Bring a photo or bring nothing. We'll look at how your hair falls and start there.",
    known: [
      'Curls and coils',
      'Long layers',
      'First big chop',
      'Quiet chair on request',
    ],
    said: [
      { text: 'She had my curls sorted by five.', who: 'Beatrix L.' },
      { text: "The first cut I didn't have to fix at home.", who: 'Greta S.' },
    ],
  },
  {
    id: 'junia',
    name: 'Junia Ashgrove',
    first: 'Junia',
    role: 'Facials and brows',
    kind: 'spa',
    color: 'success',
    hello:
      'I keep the lights low and the products few. Tell me what your skin has been doing lately and we will go from there. Nothing here has a scent unless you ask for one.',
    known: ['Calm skin', 'Fern facials', 'Natural brows', 'Unscented products'],
    said: [
      {
        text: 'I fell asleep and woke up with better eyebrows.',
        who: 'Priya D.',
      },
      { text: 'An hour where nobody needed me.', who: 'Nell F.' },
    ],
  },
  {
    id: 'cosmo',
    name: 'Cosmo Whitlow',
    first: 'Cosmo',
    role: 'Massage therapist',
    kind: 'spa',
    color: 'warning',
    hello:
      'Tell me where it hurts and how firm you like it, and after that you can stop talking. The stones are basalt, warm and not hot, and the table is heated.',
    known: ['Warm stones', 'Desk shoulders', 'Runners', 'Any pressure'],
    said: [
      { text: 'I walked in crooked and walked out straight.', who: 'Edwin C.' },
      { text: 'The stones are worth it on a wet day.', who: 'Isla M.' },
    ],
  },
];

export interface Service {
  id: string;
  name: string;
  kind: Kind;
  /** How many half hours it takes. */
  slots: number;
  price: number;
  text: string;
  /** Who does it. */
  by: string[];
}

const HAIR = ['maren', 'bastian', 'odalys'];

export const SERVICES: Service[] = [
  {
    id: 'cut-and-finish',
    name: 'Cut and finish',
    kind: 'hair',
    slots: 2,
    price: 68,
    text: 'A wash, a cut and a blow-dry.',
    by: HAIR,
  },
  {
    id: 'short-cut',
    name: 'Short cut',
    kind: 'hair',
    slots: 1,
    price: 42,
    text: 'Clippers or scissors, and a tidy neck.',
    by: HAIR,
  },
  {
    id: 'full-color',
    name: 'Full color',
    kind: 'hair',
    slots: 4,
    price: 145,
    text: 'Root to tip, with a gloss at the end.',
    by: ['bastian'],
  },
  {
    id: 'gloss',
    name: 'Gloss',
    kind: 'hair',
    slots: 1,
    price: 55,
    text: 'Shine and tone between colors.',
    by: ['bastian'],
  },
  {
    id: 'blowout',
    name: 'Blowout',
    kind: 'hair',
    slots: 1,
    price: 45,
    text: 'Washed and styled, no cut.',
    by: HAIR,
  },
  {
    id: 'warm-stone-massage',
    name: 'Warm stone massage',
    kind: 'spa',
    slots: 2,
    price: 110,
    text: 'Slow, warm and quiet.',
    by: ['cosmo'],
  },
  {
    id: 'long-massage',
    name: 'Long massage',
    kind: 'spa',
    slots: 3,
    price: 150,
    text: 'An hour and a half, any pressure.',
    by: ['cosmo'],
  },
  {
    id: 'fern-facial',
    name: 'Fern facial',
    kind: 'spa',
    slots: 2,
    price: 95,
    text: 'Cleanse, mask and a cool towel.',
    by: ['junia'],
  },
  {
    id: 'brow-shape',
    name: 'Brow shape',
    kind: 'spa',
    slots: 1,
    price: 28,
    text: 'Shaped, and tinted if you like.',
    by: ['junia'],
  },
  {
    id: 'warm-towel-shoulders',
    name: 'Warm towel shoulders',
    kind: 'spa',
    slots: 1,
    price: 60,
    text: 'Neck and shoulders, and a warm towel.',
    by: ['cosmo'],
  },
];

export const personOf = (id: string) =>
  PEOPLE.find(person => person.id === id) ?? PEOPLE[0];
export const serviceOf = (id: string | null | undefined) =>
  SERVICES.find(service => service.id === id);
/** Who does a service. */
export const doers = (service: Service) =>
  PEOPLE.filter(person => service.by.includes(person.id));

/** When a day opens and closes, in half hours from midnight. */
export interface Opening {
  open: boolean;
  from: number;
  to: number;
}

/** The week's hours, Sunday first, until the desk changes them. */
export const HOURS: Opening[] = [
  { open: false, from: 18, to: 36 },
  { open: false, from: 18, to: 36 },
  { open: true, from: 18, to: 36 },
  { open: true, from: 18, to: 36 },
  { open: true, from: 18, to: 40 },
  { open: true, from: 18, to: 36 },
  { open: true, from: 18, to: 32 },
];

/** The weekdays each person works, Sunday being 0. */
export const WORKS: Record<string, number[]> = {
  maren: [2, 3, 4, 5, 6],
  bastian: [2, 3, 4, 5],
  odalys: [2, 3, 4, 5, 6],
  junia: [2, 3, 4, 5, 6],
  cosmo: [2, 3, 4, 5, 6],
};
