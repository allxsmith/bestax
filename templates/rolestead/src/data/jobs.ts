// Everything the board lists: invented companies in the invented towns of
// Sablewater, Brackenport and Fennick Hollow, and their jobs. Swap this file
// for your jobs API.

export const SITE = {
  name: 'Rolestead',
  email: 'hello@rolestead.example',
  phone: '(555) 014-3380',
  address: '12 Pier Street, Sablewater',
  blurb:
    'Jobs in Sablewater, Brackenport and Fennick Hollow, every one with its pay.',
};

export type Tone =
  'primary' | 'success' | 'warning' | 'danger' | 'info' | 'link';

export interface Company {
  id: string;
  name: string;
  icon: string;
  tone: Tone;
  industry: string;
  line: string;
  about: string;
  people: number;
  size: string;
  founded: number;
  promoted: string;
  town: string;
  office: string;
  street: string;
  /** How many people worked there at the end of each year, oldest first. */
  headcount: { year: string; people: number }[];
  benefits: [icon: string, title: string, text: string][];
}

const growth = (from: number, start: number, to: number) => {
  const years = 2026 - Math.max(from, 2017);
  return Array.from({ length: years + 1 }, (_, k) => ({
    year: String(2026 - years + k),
    people: Math.round(start + ((to - start) * k ** 1.3) / years ** 1.3),
  }));
};

const BENEFITS: Company['benefits'] = [
  [
    'heart-pulse',
    'Health, dental and vision',
    'Paid in full for you, and half for family',
  ],
  ['umbrella-beach', '28 days off', 'Plus the week between the holidays'],
  ['piggy-bank', 'Retirement match', 'Up to 5% of your pay'],
  [
    'mug-hot',
    'Workshop lunches',
    'Fridays, cooked by our neighbors at Saltgrove',
  ],
];

const company = (
  id: string,
  name: string,
  icon: string,
  tone: Tone,
  industry: string,
  line: string,
  about: string,
  people: number,
  size: string,
  founded: number,
  town: string,
  office: string,
  street: string,
  promoted = '32%'
): Company => ({
  id,
  name,
  icon,
  tone,
  industry,
  line,
  about,
  people,
  size,
  founded,
  promoted,
  town,
  office,
  street,
  headcount: growth(founded, Math.max(4, Math.round(people * 0.3)), people),
  benefits: BENEFITS,
});

export const COMPANIES: Company[] = [
  {
    ...company(
      'brightkiln',
      'Brightkiln',
      'fire-flame-curved',
      'warning',
      'Kitchenware design',
      'Kitchenware designed and fired on the Sablewater waterfront.',
      'Brightkiln started in 2011 with one kiln in a boat shed on Pier 4. Today 96 people design, throw, glaze and fire plates, bowls and mugs in the same building, now three times the size, and pack every order by hand.',
      96,
      '80 to 120 people',
      2011,
      'Sablewater',
      'Pier 4 Workshops',
      'Harbor Street, Sablewater',
      '41%'
    ),
    headcount: [
      { year: '2017', people: 31 },
      { year: '2018', people: 38 },
      { year: '2019', people: 47 },
      { year: '2020', people: 44 },
      { year: '2021', people: 52 },
      { year: '2022', people: 63 },
      { year: '2023', people: 71 },
      { year: '2024', people: 80 },
      { year: '2025', people: 89 },
      { year: '2026', people: 96 },
    ],
  },
  company(
    'otterline',
    'Otterline Freight',
    'truck-fast',
    'info',
    'Logistics',
    'Next-day freight between the three towns and the coast.',
    'Otterline moves pallets, parcels and the odd piano between Brackenport, Sablewater and Fennick Hollow from a depot by the ferry.',
    240,
    '200 to 300 people',
    2004,
    'Brackenport',
    'Ferry Road Depot',
    'Ferry Road, Brackenport'
  ),
  company(
    'wrenmoor',
    'Wrenmoor Health',
    'heart-pulse',
    'danger',
    'Healthcare',
    'The hospital and four clinics that look after Sablewater.',
    'Wrenmoor runs the hospital on Orchard Hill and four neighborhood clinics, with 1,150 nurses, doctors, porters and cooks.',
    1150,
    '1,000 to 1,500 people',
    1978,
    'Sablewater',
    'Orchard Hill Hospital',
    'Orchard Hill, Sablewater',
    '28%'
  ),
  company(
    'glimmerstack',
    'Glimmerstack',
    'layer-group',
    'link',
    'Software',
    'Scheduling software for workshops and small factories.',
    'Glimmerstack makes the planning tool a few thousand workshops run their week on. The team of 64 works from home across US time zones.',
    64,
    '50 to 80 people',
    2018,
    'Remote',
    'Remote',
    'US time zones'
  ),
  company(
    'fenlight',
    'Fenlight Solar',
    'solar-panel',
    'success',
    'Energy',
    'Rooftop solar for homes and farms around Fennick Hollow.',
    'Fenlight designs and fits rooftop solar, and looks after it for twenty years. Its crews have fitted 3,400 roofs since 2015.',
    130,
    '100 to 150 people',
    2015,
    'Fennick Hollow',
    'Millrace Yard',
    'Millrace Lane, Fennick Hollow'
  ),
  company(
    'kettlebay',
    'Kettlebay Learning',
    'graduation-cap',
    'primary',
    'Education',
    'Evening classes and apprenticeships in Brackenport.',
    'Kettlebay teaches trades, languages and bookkeeping to 2,000 adults a year, most of them after work.',
    85,
    '80 to 120 people',
    1996,
    'Brackenport',
    'The Old Customs House',
    'Quay Street, Brackenport'
  ),
  company(
    'tallyrook',
    'Tallyrook',
    'calculator',
    'primary',
    'Accounting software',
    'Bookkeeping software for shops with one till.',
    'Tallyrook keeps the books for 9,000 small shops. Everyone works from the office above the market, by choice.',
    72,
    '50 to 80 people',
    2016,
    'Sablewater',
    'Market Hall, top floor',
    'Market Square, Sablewater'
  ),
  company(
    'gannet-vale',
    'Gannet & Vale',
    'compass-drafting',
    'info',
    'Architecture',
    'Architects of homes, schools and a ferry terminal.',
    'Gannet & Vale has drawn buildings for the three towns since 1989, from a studio in a converted sail loft.',
    38,
    '30 to 50 people',
    1989,
    'Sablewater',
    'The Sail Loft',
    'Chandlers Row, Sablewater'
  ),
  company(
    'saltgrove',
    'Saltgrove Kitchens',
    'utensils',
    'warning',
    'Restaurants',
    'Three restaurants that cook what the boats bring in.',
    'Saltgrove runs three kitchens on the waterfront and a bakery that opens at five.',
    110,
    '100 to 150 people',
    2009,
    'Sablewater',
    'Saltgrove on the Quay',
    'Pier Street, Sablewater'
  ),
  company(
    'brackenport-ferries',
    'Brackenport Ferries',
    'ferry',
    'info',
    'Transport',
    'The ferry between Brackenport and Sablewater, every half hour.',
    'Brackenport Ferries has crossed the sound since 1952, with four boats and 180 crew and shore staff.',
    180,
    '150 to 200 people',
    1952,
    'Brackenport',
    'Ferry Terminal',
    'Ferry Road, Brackenport'
  ),
];

export const companyById = (id: string) => COMPANIES.find(c => c.id === id);

export const PLACES = ['Remote', 'Hybrid', 'On site'] as const;
export type Place = (typeof PLACES)[number];
export const PLACE_ICON: Record<Place, string> = {
  Remote: 'house-laptop',
  Hybrid: 'shuffle',
  'On site': 'building',
};
export const TYPES = [
  'Full time',
  'Part time',
  'Contract',
  'Internship',
] as const;
export const LEVELS = ['Entry level', 'Mid level', 'Senior', 'Lead'] as const;
export type Level = (typeof LEVELS)[number];

export const CATEGORIES: [icon: string, name: string][] = [
  ['code', 'Engineering and IT'],
  ['heart-pulse', 'Healthcare'],
  ['pen-ruler', 'Design and creative'],
  ['bullhorn', 'Sales and marketing'],
  ['truck-ramp-box', 'Operations and logistics'],
  ['chalkboard-user', 'Education'],
  ['screwdriver-wrench', 'Skilled trades'],
  ['utensils', 'Food and hospitality'],
];

export interface Job {
  id: string;
  title: string;
  company: string;
  where: string;
  place: Place;
  type: (typeof TYPES)[number];
  level?: Level;
  category: string;
  /** Pay from and to, in dollars a year, or an hour where `hourly`. */
  pay: [number, number];
  hourly?: boolean;
  /** Days since it was posted. */
  posted: number;
  /** Days until it closes, where that is soon. */
  closes?: number;
  featured?: boolean;
  applied: number;
}

const job = (
  id: string,
  title: string,
  company: string,
  where: string,
  place: Place,
  type: Job['type'],
  level: Level | undefined,
  category: string,
  pay: [number, number],
  posted: number,
  extra: Partial<Job> = {}
): Job => ({
  id,
  title,
  company,
  where,
  place,
  type,
  level,
  category,
  pay,
  posted,
  applied: 6 + ((id.length * 7 + posted * 5) % 40),
  ...extra,
});

const DESIGN = 'Design and creative';
const ENG = 'Engineering and IT';
const OPS = 'Operations and logistics';
const TRADES = 'Skilled trades';

export const JOBS: Job[] = [
  job(
    'senior-product-designer',
    'Senior product designer',
    'brightkiln',
    'Sablewater',
    'Hybrid',
    'Full time',
    'Senior',
    DESIGN,
    [112000, 134000],
    2,
    { applied: 38 }
  ),
  job(
    'product-designer',
    'Product designer',
    'gannet-vale',
    'Sablewater',
    'Hybrid',
    'Full time',
    'Mid level',
    DESIGN,
    [88000, 104000],
    0
  ),
  job(
    'ux-researcher',
    'UX researcher',
    'glimmerstack',
    'US time zones',
    'Remote',
    'Full time',
    'Mid level',
    DESIGN,
    [104000, 122000],
    3
  ),
  job(
    'brand-designer',
    'Brand designer',
    'fenlight',
    'Sablewater',
    'Hybrid',
    'Full time',
    'Mid level',
    DESIGN,
    [86000, 98000],
    5,
    { closes: 2 }
  ),
  job(
    'design-systems-lead',
    'Design systems lead',
    'tallyrook',
    'Sablewater',
    'On site',
    'Full time',
    'Lead',
    DESIGN,
    [140000, 162000],
    7
  ),
  job(
    'interior-designer',
    'Interior designer',
    'gannet-vale',
    'Brackenport',
    'On site',
    'Full time',
    'Senior',
    DESIGN,
    [94000, 110000],
    7
  ),
  job(
    'design-intern',
    'Design intern, summer',
    'brightkiln',
    'Sablewater',
    'On site',
    'Internship',
    undefined,
    DESIGN,
    [24, 24],
    4,
    { hourly: true }
  ),
  job(
    'content-designer',
    'Content designer',
    'tallyrook',
    'Sablewater',
    'On site',
    'Contract',
    'Mid level',
    DESIGN,
    [78000, 90000],
    9
  ),
  job(
    'junior-graphic-designer',
    'Junior graphic designer',
    'kettlebay',
    'Brackenport',
    'Hybrid',
    'Part time',
    'Entry level',
    DESIGN,
    [46000, 52000],
    6
  ),
  job(
    'motion-designer',
    'Motion designer',
    'glimmerstack',
    'US time zones',
    'Remote',
    'Contract',
    'Senior',
    DESIGN,
    [96000, 118000],
    12
  ),
  job(
    'frontend-engineer',
    'Frontend engineer, React',
    'glimmerstack',
    'US time zones',
    'Remote',
    'Full time',
    'Senior',
    ENG,
    [128000, 152000],
    0
  ),
  job(
    'platform-engineer',
    'Platform engineer',
    'tallyrook',
    'Sablewater',
    'On site',
    'Full time',
    'Senior',
    ENG,
    [136000, 158000],
    10
  ),
  job(
    'support-engineer',
    'Support engineer',
    'glimmerstack',
    'US time zones',
    'Remote',
    'Full time',
    'Entry level',
    ENG,
    [62000, 74000],
    4
  ),
  job(
    'it-technician',
    'IT technician',
    'wrenmoor',
    'Sablewater',
    'On site',
    'Full time',
    'Mid level',
    ENG,
    [58000, 68000],
    8
  ),
  job(
    'registered-nurse-nights',
    'Registered nurse, nights',
    'wrenmoor',
    'Sablewater',
    'On site',
    'Full time',
    'Mid level',
    'Healthcare',
    [41, 52],
    1,
    { hourly: true }
  ),
  job(
    'clinic-receptionist',
    'Clinic receptionist',
    'wrenmoor',
    'Fennick Hollow',
    'On site',
    'Part time',
    'Entry level',
    'Healthcare',
    [19, 23],
    3,
    { hourly: true }
  ),
  job(
    'physiotherapist',
    'Physiotherapist',
    'wrenmoor',
    'Sablewater',
    'Hybrid',
    'Full time',
    'Senior',
    'Healthcare',
    [84000, 99000],
    11
  ),
  job(
    'warehouse-team-lead',
    'Warehouse team lead',
    'otterline',
    'Brackenport',
    'On site',
    'Full time',
    'Lead',
    OPS,
    [24, 29],
    0,
    { hourly: true }
  ),
  job(
    'route-planner',
    'Route planner',
    'otterline',
    'Brackenport',
    'Hybrid',
    'Full time',
    'Mid level',
    OPS,
    [56000, 64000],
    5
  ),
  job(
    'operations-coordinator',
    'Operations coordinator',
    'brightkiln',
    'Sablewater',
    'Hybrid',
    'Full time',
    'Entry level',
    OPS,
    [52000, 58000],
    14
  ),
  job(
    'deckhand',
    'Deckhand',
    'brackenport-ferries',
    'Brackenport',
    'On site',
    'Full time',
    'Entry level',
    OPS,
    [21, 25],
    2,
    { hourly: true }
  ),
  job(
    'solar-install-technician',
    'Solar install technician',
    'fenlight',
    'Fennick Hollow',
    'On site',
    'Full time',
    'Entry level',
    TRADES,
    [26, 32],
    2,
    { hourly: true }
  ),
  job(
    'glaze-technician',
    'Glaze technician',
    'brightkiln',
    'Sablewater',
    'On site',
    'Full time',
    'Mid level',
    TRADES,
    [58000, 66000],
    7
  ),
  job(
    'marine-electrician',
    'Marine electrician',
    'brackenport-ferries',
    'Brackenport',
    'On site',
    'Full time',
    'Senior',
    TRADES,
    [38, 46],
    6,
    { hourly: true }
  ),
  job(
    'solar-sales-adviser',
    'Solar sales adviser',
    'fenlight',
    'Fennick Hollow',
    'Hybrid',
    'Full time',
    'Mid level',
    'Sales and marketing',
    [54000, 78000],
    4
  ),
  job(
    'marketing-manager',
    'Marketing manager',
    'saltgrove',
    'Sablewater',
    'Hybrid',
    'Full time',
    'Senior',
    'Sales and marketing',
    [82000, 96000],
    9
  ),
  job(
    'bookkeeping-tutor',
    'Bookkeeping tutor, evenings',
    'kettlebay',
    'Brackenport',
    'On site',
    'Part time',
    'Mid level',
    'Education',
    [34, 40],
    3,
    { hourly: true }
  ),
  job(
    'line-cook',
    'Line cook',
    'saltgrove',
    'Sablewater',
    'On site',
    'Full time',
    'Entry level',
    'Food and hospitality',
    [20, 24],
    1,
    { hourly: true }
  ),
  job(
    'head-baker',
    'Head baker',
    'saltgrove',
    'Sablewater',
    'On site',
    'Full time',
    'Lead',
    'Food and hospitality',
    [62000, 72000],
    13
  ),
];

export const jobById = (id: string) => JOBS.find(j => j.id === id);
export const jobsAt = (companyId: string) =>
  JOBS.filter(j => j.company === companyId);

/** A job's lower pay as dollars a year, for comparing an hourly job with a salaried one. */
export const yearly = (j: Job) => (j.hourly ? j.pay[0] * 2080 : j.pay[0]);

const k = (dollars: number) => `$${Math.round(dollars / 1000)}k`;

/** "$112k to $134k a year", or "$24 an hour". */
export function payText(j: Job, short = false) {
  const [from, to] = j.pay;
  const range = j.hourly
    ? from === to
      ? `$${from}`
      : `$${from} to $${to}`
    : `${k(from)} to ${k(to)}`;
  return short ? range : `${range} ${j.hourly ? 'an hour' : 'a year'}`;
}

/** "Today", "2 days ago", "1 week ago". */
export function postedText(days: number) {
  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
}

/**
 * The middle of the pay of the board's salaried jobs at each level, for the
 * chart on a job's page.
 */
export function payByLevel() {
  return LEVELS.map(level => {
    const pays = JOBS.filter(j => j.level === level && !j.hourly)
      .map(j => (j.pay[0] + j.pay[1]) / 2)
      .sort((a, b) => a - b);
    const mid = Math.floor(pays.length / 2);
    const median =
      pays.length % 2 ? pays[mid] : (pays[mid - 1] + pays[mid]) / 2;
    return { level, pay: Math.round(median / 1000) };
  });
}
