// The people of the brokerage, all invented, drawn as their initials.
export type AgentTone = 'primary' | 'success' | 'link' | 'warning' | 'info';

export interface Agent {
  id: string;
  name: string;
  role: string;
  areas: string[];
  rating: number;
  reviews: number;
  languages: string[];
  tone: AgentTone;
  years: number;
  /** Homes sold, or let, this year. */
  sold: number;
  /** The middle number of days a home of theirs took. */
  days: number;
  about: string;
  knows: string[];
}

export const AGENTS: Agent[] = [
  {
    id: 'maren-okafor',
    name: 'Maren Okafor',
    role: 'Listing agent',
    areas: ['Old Harbor', 'Lantern Quay'],
    rating: 4.9,
    reviews: 62,
    languages: ['English', 'Yoruba'],
    tone: 'primary',
    years: 11,
    sold: 48,
    days: 18,
    about:
      "Maren grew up above her parents' net shop on Harbor Street and has sold homes in Old Harbor for eleven years. She prices with her feet: before she suggests a number she walks the street, talks to the neighbors and reads every sale within half a mile.",
    knows: ['Old houses', 'First-time sellers', 'Downsizing'],
  },
  {
    id: 'theo-lindqvist',
    name: 'Theo Lindqvist',
    role: "Buyers' agent",
    areas: ['Millrace', 'Ridgeview'],
    rating: 4.8,
    reviews: 41,
    languages: ['English', 'Swedish'],
    tone: 'success',
    years: 7,
    sold: 36,
    days: 24,
    about:
      'Theo looks for homes on behalf of people who have not moved here yet. He films every visit, says what the pictures leave out, and has talked more buyers out of a house than into one.',
    knows: ['Moving from away', 'Townhouses', 'Video tours'],
  },
  {
    id: 'luz-herrera',
    name: 'Luz Herrera',
    role: 'Condos and first homes',
    areas: ['Lantern Quay', 'Ridgeview'],
    rating: 5,
    reviews: 28,
    languages: ['English', 'Spanish'],
    tone: 'link',
    years: 5,
    sold: 27,
    days: 21,
    about:
      'Luz bought her own first home at twenty-six and remembers every form. She reads the condo papers before you do and marks the three pages that matter.',
    knows: ['First homes', 'Condo rules', 'Small budgets'],
  },
  {
    id: 'kofi-mensah',
    name: 'Kofi Mensah',
    role: 'Rentals',
    areas: ['Every neighborhood'],
    rating: 4.9,
    reviews: 55,
    languages: ['English', 'Twi'],
    tone: 'warning',
    years: 9,
    sold: 71,
    days: 9,
    about:
      'Kofi looks after every home Gableway rents out. He answers the phone himself, and the keys are cut before moving day.',
    knows: ['Rentals', 'Landlords', 'Quick moves'],
  },
  {
    id: 'hana-mori',
    name: 'Hana Mori',
    role: 'Relocation',
    areas: ['Every neighborhood'],
    rating: 4.8,
    reviews: 19,
    languages: ['English', 'Japanese'],
    tone: 'info',
    years: 4,
    sold: 15,
    days: 26,
    about:
      'Hana helps families arrive: the home, then the school places, the doctor and which ferry to take.',
    knows: ['Families', 'Schools', 'Moving from abroad'],
  },
  {
    id: 'owen-marsh',
    name: 'Owen Marsh',
    role: 'New builds',
    areas: ['Orchard Hill', 'Millrace'],
    rating: 4.7,
    reviews: 23,
    languages: ['English'],
    tone: 'primary',
    years: 6,
    sold: 22,
    days: 30,
    about:
      'Owen was a site carpenter for ten years. He walks a new build with a torch and a spirit level, and buyers get the list he makes.',
    knows: ['New builds', 'Snagging lists', 'Energy use'],
  },
  {
    id: 'clara-beaumont',
    name: 'Clara Beaumont',
    role: 'Larger homes',
    areas: ['Orchard Hill'],
    rating: 5,
    reviews: 31,
    languages: ['English', 'French'],
    tone: 'success',
    years: 14,
    sold: 19,
    days: 34,
    about:
      'Clara has sold homes on Orchard Hill since before the new streets went in, and knows which gardens get the evening sun.',
    knows: ['Large gardens', 'Period homes', 'Private sales'],
  },
  {
    id: 'ravi-menon',
    name: 'Ravi Menon',
    role: 'Investors',
    areas: ['Millrace', 'Old Harbor'],
    rating: 4.9,
    reviews: 37,
    languages: ['English', 'Malayalam'],
    tone: 'link',
    years: 8,
    sold: 33,
    days: 22,
    about:
      'Ravi works with people who buy to rent out. He brings the numbers for the roof and the boiler as well as the rent.',
    knows: ['Buying to rent', 'Two-family homes', 'Repairs'],
  },
];

export const agentById = (id?: string) => AGENTS.find(agent => agent.id === id);

export const firstName = (name: string) => name.split(' ')[0];

export const LANGUAGES = [
  ...new Set(AGENTS.flatMap(agent => agent.languages)),
].sort();

export const QUOTES = [
  {
    quote:
      'Maren priced our house in a single visit, and it sold to the second family who saw it. We never felt rushed.',
    name: 'Dana Ashworth',
    role: 'Sold in Old Harbor',
  },
  {
    quote:
      'We were moving from three states away. Theo walked us through eleven homes on video calls before we flew in for one weekend.',
    name: 'Priya Natarajan',
    role: 'Bought in Millrace',
  },
  {
    quote:
      'First home, first offer, and Luz explained every line of the paperwork without once making us feel silly.',
    name: 'Marcus Feld',
    role: 'Bought in Lantern Quay',
  },
];

/** Homes sold lately, for an agent's page and the sellers' page. */
export const SOLD = [
  {
    street: '5 Netmaker Lane',
    month: 'November',
    price: 571000,
    side: 'Seller',
    look: 'house',
    seed: 44,
  },
  {
    street: '210 Quay Street, Unit 3A',
    month: 'October',
    price: 389000,
    side: 'Buyer',
    look: 'condo',
    seed: 45,
  },
  {
    street: '41 Harbor Street',
    month: 'October',
    price: 702000,
    side: 'Seller',
    look: 'house',
    seed: 46,
  },
  {
    street: '9 Saltmarsh Court',
    month: 'September',
    price: 515000,
    side: 'Seller',
    look: 'cottage',
    seed: 47,
  },
] as const;
