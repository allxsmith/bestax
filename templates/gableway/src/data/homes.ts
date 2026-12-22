// Every home on the site, its neighborhoods and what the pages work out from
// them. All of it is invented. Swap this file for your listings API.
import type { HomeFrontKind } from '../scenes/home-front';

export const SITE = {
  name: 'Gableway',
  line: 'Realty · Sablewater',
  blurb:
    'A small brokerage in Sablewater, selling and renting homes here since 2009.',
  email: 'hello@gableway.example',
  phone: '(555) 014-2271',
  phoneHref: 'tel:+15550142271',
  address: '40 Market Square, Sablewater',
};

export type Deal = 'buy' | 'rent';
export type HomeType = 'House' | 'Condo' | 'Townhouse';

export const TYPE_ICON: Record<HomeType, string> = {
  House: 'house',
  Condo: 'building',
  Townhouse: 'house-chimney-window',
};

export const EXTRAS = [
  'Garage or parking',
  'Garden',
  'Fireplace',
  'Water view',
  'Step-free entry',
] as const;
export type Extra = (typeof EXTRAS)[number];

export interface Home {
  /** Its page's address. */
  id: string;
  deal: Deal;
  /** Dollars: the asking price, or the rent for a month. */
  price: number;
  street: string;
  hood: string;
  beds: number;
  baths: number;
  /** Square feet. */
  size: number;
  type: HomeType;
  /** Which picture of the `home-front` scene stands in for its photos. */
  look: HomeFrontKind;
  seed: number;
  /** Days since it was listed. */
  listed: number;
  /** Acres, for a home with land of its own. */
  lot?: number;
  built: number;
  parking: string;
  /** What the owners' association asks a month, in dollars. */
  hoa?: number;
  extras: Extra[];
  /** The day of the week of its open house, 0 for Sunday. */
  openDay?: 0 | 6;
  /** How much the price has come down, in dollars. */
  cut?: number;
  /** Where it is on the map, in percent across and down. */
  x: number;
  y: number;
  /** The agent's id. */
  agent: string;
}

export interface Hood {
  name: string;
  line: string;
  /** The middle price a home sold for each year from 2019, in thousands. */
  medians: number[];
  x: number;
  y: number;
  seed: number;
}

export const FIRST_YEAR = 2019;

export const HOODS: Hood[] = [
  {
    name: 'Old Harbor',
    line: 'Fishing lanes, the ferry and the Saturday market',
    medians: [452, 468, 511, 548, 556, 571, 594, 612],
    x: 26,
    y: 84,
    seed: 4,
  },
  {
    name: 'Millrace',
    line: 'Mill lofts and townhouses around Millrace Park',
    medians: [398, 409, 447, 489, 497, 512, 530, 548],
    x: 45,
    y: 28,
    seed: 7,
  },
  {
    name: 'Orchard Hill',
    line: 'Bigger gardens and views over the bay',
    medians: [588, 602, 661, 716, 724, 741, 768, 790],
    x: 14,
    y: 9,
    seed: 11,
  },
  {
    name: 'Lantern Quay',
    line: 'Condos by the river, five minutes to everything',
    medians: [301, 309, 334, 362, 371, 380, 394, 405],
    x: 80,
    y: 84,
    seed: 16,
  },
  {
    name: 'Ridgeview',
    line: 'Quiet closes, a short walk from the school',
    medians: [402, 418, 455, 496, 508, 521, 540, 557],
    x: 86,
    y: 14,
    seed: 21,
  },
];

export const hoodNamed = (name: string) =>
  HOODS.find(hood => hood.name === name);

type Row = Omit<Home, 'id' | 'baths' | 'parking' | 'extras'> &
  Partial<Pick<Home, 'baths' | 'parking' | 'extras'>>;

const ROWS: Row[] = [
  {
    deal: 'buy',
    price: 649000,
    street: '14 Tidemark Lane',
    hood: 'Old Harbor',
    beds: 3,
    baths: 2,
    size: 1840,
    type: 'House',
    look: 'house',
    seed: 2,
    listed: 6,
    lot: 0.18,
    built: 1928,
    parking: '1-car garage, driveway',
    extras: ['Garage or parking', 'Garden', 'Fireplace'],
    openDay: 6,
    x: 33,
    y: 55,
    agent: 'maren-okafor',
  },
  {
    deal: 'buy',
    price: 489000,
    street: '7 Kilnworks Row',
    hood: 'Millrace',
    beds: 2,
    baths: 2,
    size: 1210,
    type: 'Townhouse',
    look: 'townhouse',
    seed: 4,
    listed: 1,
    built: 2018,
    parking: 'Street, with a permit',
    hoa: 185,
    extras: ['Step-free entry'],
    openDay: 0,
    x: 44,
    y: 44,
    agent: 'theo-lindqvist',
  },
  {
    deal: 'buy',
    price: 825000,
    street: '31 Orchard Hill Road',
    hood: 'Orchard Hill',
    beds: 4,
    baths: 3,
    size: 2460,
    type: 'House',
    look: 'modern',
    seed: 5,
    listed: 31,
    lot: 0.42,
    built: 2015,
    parking: '2-car garage',
    cut: 25000,
    extras: ['Garage or parking', 'Garden', 'Water view'],
    x: 13,
    y: 20,
    agent: 'clara-beaumont',
  },
  {
    deal: 'buy',
    price: 412000,
    street: '210 Quay Street, Unit 5C',
    hood: 'Lantern Quay',
    beds: 2,
    baths: 1,
    size: 980,
    type: 'Condo',
    look: 'condo',
    seed: 6,
    listed: 12,
    built: 2008,
    parking: 'One space under the building',
    hoa: 310,
    extras: ['Garage or parking', 'Water view', 'Step-free entry'],
    x: 78,
    y: 70,
    agent: 'maren-okafor',
  },
  {
    deal: 'buy',
    price: 559000,
    street: '3 Bramble Close',
    hood: 'Ridgeview',
    beds: 3,
    baths: 2,
    size: 1620,
    type: 'House',
    look: 'cottage',
    seed: 7,
    listed: 2,
    lot: 0.31,
    built: 1964,
    parking: 'Driveway',
    extras: ['Garage or parking', 'Garden', 'Fireplace'],
    x: 84,
    y: 32,
    agent: 'luz-herrera',
  },
  {
    deal: 'buy',
    price: 735000,
    street: '88 Harbor Street',
    hood: 'Old Harbor',
    beds: 4,
    baths: 2.5,
    size: 2100,
    type: 'House',
    look: 'house',
    seed: 9,
    listed: 18,
    lot: 0.22,
    built: 1911,
    parking: 'Driveway',
    extras: ['Garage or parking', 'Garden', 'Fireplace', 'Water view'],
    x: 22,
    y: 70,
    agent: 'maren-okafor',
  },
  {
    deal: 'buy',
    price: 398000,
    street: '12 Lantern Walk, Unit 2',
    hood: 'Lantern Quay',
    beds: 2,
    baths: 1,
    size: 890,
    type: 'Condo',
    look: 'condo',
    seed: 11,
    listed: 24,
    built: 1999,
    parking: 'None',
    hoa: 265,
    extras: ['Step-free entry'],
    x: 70,
    y: 82,
    agent: 'luz-herrera',
  },
  {
    deal: 'buy',
    price: 612000,
    street: '19 Millrace Lane',
    hood: 'Millrace',
    beds: 3,
    baths: 2.5,
    size: 1720,
    type: 'Townhouse',
    look: 'townhouse',
    seed: 13,
    listed: 9,
    built: 2016,
    parking: '1-car garage',
    hoa: 140,
    extras: ['Garage or parking', 'Garden'],
    openDay: 6,
    x: 53,
    y: 38,
    agent: 'theo-lindqvist',
  },
  {
    deal: 'buy',
    price: 574000,
    street: '9 Netmaker Lane',
    hood: 'Old Harbor',
    beds: 3,
    baths: 1.5,
    size: 1480,
    type: 'House',
    look: 'cottage',
    seed: 15,
    listed: 14,
    lot: 0.12,
    built: 1903,
    parking: 'Street, with a permit',
    extras: ['Garden', 'Fireplace'],
    x: 38,
    y: 72,
    agent: 'maren-okafor',
  },
  {
    deal: 'buy',
    price: 455000,
    street: '2 Weir Court, Unit 8',
    hood: 'Millrace',
    beds: 2,
    baths: 1.5,
    size: 1090,
    type: 'Condo',
    look: 'condo',
    seed: 18,
    listed: 5,
    built: 2012,
    parking: 'One space behind the building',
    hoa: 290,
    extras: ['Garage or parking', 'Step-free entry'],
    x: 36,
    y: 34,
    agent: 'luz-herrera',
  },
  {
    deal: 'buy',
    price: 540000,
    street: '24 Ridgeview Road',
    hood: 'Ridgeview',
    beds: 3,
    baths: 2,
    size: 1560,
    type: 'House',
    look: 'house',
    seed: 20,
    listed: 40,
    lot: 0.2,
    built: 1978,
    parking: '1-car garage',
    cut: 15000,
    extras: ['Garage or parking', 'Garden'],
    x: 92,
    y: 26,
    agent: 'theo-lindqvist',
  },
  {
    deal: 'buy',
    price: 798000,
    street: '5 Plumtree Rise',
    hood: 'Orchard Hill',
    beds: 4,
    baths: 3,
    size: 2380,
    type: 'House',
    look: 'house',
    seed: 23,
    listed: 3,
    lot: 0.51,
    built: 1996,
    parking: '2-car garage',
    extras: ['Garage or parking', 'Garden', 'Fireplace'],
    openDay: 0,
    x: 22,
    y: 30,
    agent: 'clara-beaumont',
  },
  {
    deal: 'buy',
    price: 365000,
    street: '210 Quay Street, Unit 2A',
    hood: 'Lantern Quay',
    beds: 1,
    baths: 1,
    size: 690,
    type: 'Condo',
    look: 'condo',
    seed: 25,
    listed: 0,
    built: 2008,
    parking: 'None',
    hoa: 240,
    extras: ['Water view', 'Step-free entry'],
    x: 88,
    y: 76,
    agent: 'luz-herrera',
  },
  {
    deal: 'buy',
    price: 689000,
    street: '11 Windfall Way',
    hood: 'Orchard Hill',
    beds: 3,
    baths: 2.5,
    size: 1990,
    type: 'House',
    look: 'modern',
    seed: 27,
    listed: 21,
    lot: 0.35,
    built: 2019,
    parking: '2-car garage',
    extras: ['Garage or parking', 'Garden', 'Step-free entry'],
    x: 8,
    y: 34,
    agent: 'owen-marsh',
  },
  {
    deal: 'buy',
    price: 518000,
    street: '6 Millwright Mews',
    hood: 'Millrace',
    beds: 2,
    baths: 2,
    size: 1340,
    type: 'Townhouse',
    look: 'townhouse',
    seed: 30,
    listed: 35,
    built: 2021,
    parking: '1-car garage',
    hoa: 160,
    extras: ['Garage or parking'],
    x: 56,
    y: 50,
    agent: 'owen-marsh',
  },
  {
    deal: 'buy',
    price: 585000,
    street: '17 Larkfield Close',
    hood: 'Ridgeview',
    beds: 4,
    baths: 2,
    size: 1880,
    type: 'House',
    look: 'cottage',
    seed: 32,
    listed: 8,
    lot: 0.28,
    built: 1971,
    parking: 'Driveway',
    extras: ['Garage or parking', 'Garden'],
    x: 76,
    y: 22,
    agent: 'theo-lindqvist',
  },
  {
    deal: 'rent',
    price: 2150,
    street: '210 Quay Street, Unit 4B',
    hood: 'Lantern Quay',
    beds: 2,
    baths: 1,
    size: 960,
    type: 'Condo',
    look: 'condo',
    seed: 34,
    listed: 2,
    built: 2008,
    parking: 'One space under the building',
    extras: ['Garage or parking', 'Water view', 'Step-free entry'],
    x: 80,
    y: 68,
    agent: 'kofi-mensah',
  },
  {
    deal: 'rent',
    price: 2900,
    street: '33 Millrace Lane',
    hood: 'Millrace',
    beds: 3,
    baths: 2,
    size: 1650,
    type: 'Townhouse',
    look: 'townhouse',
    seed: 36,
    listed: 7,
    built: 2016,
    parking: '1-car garage',
    extras: ['Garage or parking', 'Garden'],
    x: 50,
    y: 42,
    agent: 'kofi-mensah',
  },
  {
    deal: 'rent',
    price: 1650,
    street: '4 Lantern Walk, Unit 6',
    hood: 'Lantern Quay',
    beds: 1,
    baths: 1,
    size: 640,
    type: 'Condo',
    look: 'condo',
    seed: 38,
    listed: 0,
    built: 1999,
    parking: 'None',
    extras: ['Step-free entry'],
    x: 68,
    y: 80,
    agent: 'kofi-mensah',
  },
  {
    deal: 'rent',
    price: 3200,
    street: '52 Harbor Street',
    hood: 'Old Harbor',
    beds: 3,
    baths: 2,
    size: 1710,
    type: 'House',
    look: 'house',
    seed: 40,
    listed: 11,
    lot: 0.15,
    built: 1922,
    parking: 'Driveway',
    extras: ['Garage or parking', 'Garden', 'Fireplace'],
    x: 27,
    y: 62,
    agent: 'kofi-mensah',
  },
  {
    deal: 'rent',
    price: 2600,
    street: '8 Larkfield Close',
    hood: 'Ridgeview',
    beds: 3,
    baths: 1.5,
    size: 1430,
    type: 'House',
    look: 'cottage',
    seed: 42,
    listed: 16,
    lot: 0.24,
    built: 1970,
    parking: 'Driveway',
    extras: ['Garage or parking', 'Garden'],
    x: 82,
    y: 28,
    agent: 'kofi-mensah',
  },
];

const slug = (street: string) =>
  street
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const HOMES: Home[] = ROWS.map(row => ({
  baths: 1,
  parking: 'None',
  extras: [],
  ...row,
  id: slug(row.street),
}));

export const homeById = (id?: string) => HOMES.find(home => home.id === id);

export const FOR_SALE = HOMES.filter(home => home.deal === 'buy');
export const FOR_RENT = HOMES.filter(home => home.deal === 'rent');

/** How many pictures each listing shows. */
export const PHOTOS = 6;

export const dollars = (value: number) =>
  `$${Math.round(value).toLocaleString('en-US')}`;

export const priceText = (home: Home) =>
  home.deal === 'rent' ? `${dollars(home.price)} a month` : dollars(home.price);

/** What its pin says: "$649k", or "$2,150" for a rent. */
export const pinText = (home: Home) =>
  home.deal === 'rent'
    ? dollars(home.price)
    : `$${String(Math.round(home.price / 1000))}k`;

/** "3 bd · 2 ba · 1,840 sq ft". */
export const sizeText = (home: Home) =>
  `${String(home.beds)} bd · ${String(home.baths)} ba · ${home.size.toLocaleString('en-US')} sq ft`;

const dayFrom = (offset: number) => {
  const day = new Date();
  day.setHours(12, 0, 0, 0);
  day.setDate(day.getDate() + offset);
  return day;
};

/** The day of its next open house: the coming Saturday or Sunday, never today. */
export function openHouse(home: Home) {
  if (home.openDay === undefined) return undefined;
  const today = new Date().getDay();
  return dayFrom((home.openDay - today + 7) % 7 || 7);
}

/** An open house's hours. */
export const openHours = (home: Home) =>
  home.openDay === 0 ? '11 AM to 1 PM' : '1 to 3 PM';

export const shortDay = (day: Date) =>
  day.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

const fullDate = (day: Date) =>
  day.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

export type Tone = 'primary' | 'info' | 'success' | 'warning';

/** The one thing its card says first: an open house, a cut or that it is new. */
export function statusOf(
  home: Home
): { label: string; tone: Tone; icon: string } | undefined {
  const day = openHouse(home);
  if (day) {
    return {
      label: `Open house ${day.toLocaleDateString('en-US', { weekday: 'short' })}`,
      tone: 'info',
      icon: 'calendar-day',
    };
  }
  if (home.cut) {
    return {
      label: `Price cut $${String(home.cut / 1000)}k`,
      tone: 'warning',
      icon: 'arrow-trend-down',
    };
  }
  if (home.listed <= 3) return { label: 'New', tone: 'success', icon: 'bolt' };
  return undefined;
}

export interface Words {
  about: string;
  features: string[];
}

/** What its page says about it, written from what the site knows. */
export function describe(home: Home): Words {
  if (home.id === '14-tidemark-lane') {
    return {
      about:
        "A 1928 fisherman's house two streets from the harbor, opened up in 2021 without losing its wood floors or its fireplace. The kitchen runs the width of the back of the house and opens onto a fenced garden with raised beds and a fig tree. Upstairs, three bedrooms and a bath with a window over the bay.",
      features: [
        'Original wood floors',
        'Wood-burning fireplace',
        'Kitchen island with seating',
        'Main bedroom with walk-in closet',
        'Fenced garden, raised beds',
        'Covered front porch',
        'Heat pump, new in 2021',
        'Bike storage in the garage',
      ],
    };
  }
  const has = (extra: Extra) => home.extras.includes(extra);
  const where = hoodNamed(home.hood)?.line.toLowerCase() ?? '';
  const place =
    home.type === 'Condo'
      ? 'A bright condo'
      : home.type === 'Townhouse'
        ? 'A three-floor townhouse'
        : `A ${String(home.built)} house`;
  return {
    about: `${place} in ${home.hood}: ${where}. It has ${String(home.beds)} ${home.beds === 1 ? 'bedroom' : 'bedrooms'}, ${home.size.toLocaleString('en-US')} square feet and an open kitchen and living room${has('Garden') ? ' that leads out to the garden' : ' with light from two sides'}.`,
    features: [
      'Open kitchen and living room',
      has('Fireplace') ? 'Working fireplace' : 'Double glazing throughout',
      has('Garden') ? 'Private garden' : 'Built-in storage',
      has('Water view') ? 'A view of the water' : 'Quiet street',
      has('Step-free entry') ? 'Step-free from the street' : 'Covered porch',
      home.built > 2005 ? 'Heat pump' : 'New wiring and plumbing',
    ],
  };
}

export interface PriceEvent {
  date: string;
  event: string;
  price: number;
}

/** When it was listed, cut and last sold, newest first. */
export function priceHistory(home: Home): PriceEvent[] {
  if (home.deal === 'rent') return [];
  const events: PriceEvent[] = [];
  if (home.cut) {
    events.push({
      date: fullDate(dayFrom(-Math.ceil(home.listed / 3))),
      event: 'Price cut',
      price: home.price,
    });
  }
  events.push({
    date: fullDate(dayFrom(-home.listed)),
    event: 'Listed for sale',
    price: home.price + (home.cut ?? 0),
  });
  const medians = hoodNamed(home.hood)?.medians ?? [];
  if (medians.length > 0 && home.built <= FIRST_YEAR) {
    const then = (home.price * medians[0]) / medians[medians.length - 1];
    events.push({
      date: `Jun 3, ${String(FIRST_YEAR)}`,
      event: 'Sold',
      price: Math.round((then * 1.03) / 1000) * 1000,
    });
  }
  return events;
}

export interface Loan {
  price: number;
  /** The share paid up front, in percent. */
  down: number;
  /** The yearly rate, in percent. */
  rate: number;
  years: number;
}

/** What a home costs a month: the loan, the property tax and the insurance. */
export function monthly({ price, down, rate, years }: Loan) {
  const owed = price * (1 - down / 100);
  const share = rate / 1200;
  const count = years * 12;
  const loan =
    share === 0 ? owed / count : (owed * share) / (1 - (1 + share) ** -count);
  const tax = (price * 0.01) / 12;
  const insurance = (price * 0.0022) / 12;
  return { loan, tax, insurance, total: loan + tax + insurance };
}

export const USUAL_LOAN = { down: 20, rate: 6.1, years: 30 };
