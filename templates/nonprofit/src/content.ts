/**
 * Everything the site says, as data: swap it for your own organization's, or
 * for your API. Rootward, its people, its partners and its figures are
 * invented.
 */
import type { GiftAmount, Often } from './blocks/donation-form';
import type {
  Program,
  ProgramKey,
  VolunteerDay,
  Year,
  YearReport,
} from './types';

export const ORG = {
  name: 'Rootward',
  line: 'Trees and creek, by neighbors',
  address: '12 Mill Lane',
  place: 'Linnet Creek Commons',
  phone: '(555) 019-2604',
  phoneHref: 'tel:+15550192604',
  email: 'hi@rootward.example',
  ein: '00-0000000',
};

export const NAV = [
  { label: 'Our work', to: '/work' },
  { label: 'Impact', to: '/impact' },
  { label: 'Volunteer', to: '/volunteer' },
  { label: 'About', to: '/about' },
];

export const CAMPAIGN = {
  title: 'Spring planting',
  /** Its last day, every year. Months count from 0, as in a Date. */
  ends: { month: 3, day: 30 },
  goal: 200000,
  raised: 148200,
  facts: [
    { icon: 'users', value: '1,214', label: 'donors' },
    { icon: 'tree', value: '2,500', label: 'trees' },
  ],
};

/** The home page's band of figures. */
export const FIGURES = [
  { icon: 'tree', value: '18,640', label: 'trees planted since 2014' },
  { icon: 'water', value: '6.2 miles', label: 'of creek bank restored' },
  {
    icon: 'people-group',
    value: '3,900',
    label: 'neighbors volunteered in 2026',
  },
  { icon: 'seedling', value: '92%', label: 'of trees thriving at three years' },
];

export const PROGRAM_KEYS: ProgramKey[] = [
  'street',
  'creek',
  'school',
  'keepers',
];

export const PROGRAMS: Record<ProgramKey, Program> = {
  street: {
    icon: 'tree',
    tone: 'success',
    name: 'Street trees',
    day: 'Street planting',
    line: 'A free tree for any household that asks. We plant it, stake it and water it for three summers.',
    stats: [
      { value: '2,140', label: 'planted in 2026' },
      { value: '31', label: 'native species' },
      { value: '$0', label: 'to the household' },
    ],
    how: [
      'Ask for a tree online or at a Saturday stall',
      'A Tree Keeper visits to pick the spot and the species',
      'Volunteers plant it on a fall or spring Saturday',
      'We water it every week for its first three summers',
    ],
    action: { label: 'Ask for a free tree', to: '/about?about=tree#message' },
    quote: {
      words:
        'We asked for one tree for the curb. Three summers later it shades the whole porch.',
      who: 'Marisol Vega, Millbank',
    },
  },
  creek: {
    icon: 'water',
    tone: 'primary',
    name: 'Creek Days',
    day: 'Creek Day',
    line: 'Two Saturdays a month on Linnet Creek: litter out, invasive ivy out, native willows and sedges in.',
    stats: [
      { value: '6.2 mi', label: 'of bank restored' },
      { value: '11 tons', label: 'of litter out in 2026' },
      { value: '24', label: 'Creek Days a year' },
    ],
    how: [
      'Meet the crew lead at the trailhead at 9 AM',
      'Gloves, tools, boots and lunch are ours',
      'Three hours on one stretch of bank',
      'Come back next spring and see it grown in',
    ],
    action: { label: 'Join a Creek Day', to: '/volunteer?kind=creek' },
    quote: {
      words:
        'I came to one Creek Day for my volunteer hours. That was four years ago. I lead a crew now.',
      who: 'Theo Brandt, crew lead',
    },
  },
  school: {
    icon: 'school',
    tone: 'warning',
    name: 'Schoolyard groves',
    day: 'Schoolyard',
    line: 'Shade trees and an outdoor classroom at every school in the valley, planted by its own students.',
    stats: [
      { value: '14', label: 'schools so far' },
      { value: '5,200', label: 'students planting' },
      { value: '3', label: 'more by spring' },
    ],
    how: [
      'A teacher or parent asks for a grove',
      'Students choose the trees and draw the plan',
      'Each class plants its own tree',
      'The grove becomes a classroom by the next spring',
    ],
    action: {
      label: 'Bring a grove to your school',
      to: '/about?about=school#message',
    },
    quote: {
      words:
        'Our students planted the grove themselves. Now they read outside, under trees they can name.',
      who: 'Renata Kowal, teacher at Old Quarry Elementary',
    },
  },
  keepers: {
    icon: 'hand-holding-droplet',
    tone: 'info',
    name: 'Tree Keepers',
    day: 'Tree Keepers',
    line: 'A free six-week course for neighbors who want to look after the trees on their own block.',
    stats: [
      { value: '380', label: 'keepers trained' },
      { value: '6', label: 'Tuesday evenings' },
      { value: '1', label: 'block each' },
    ],
    how: [
      'Six Tuesday evenings at the Commons',
      'Planting, watering, pruning and spotting trouble',
      'A kit: a hose key, pruners and a watering bag',
      'Then your block is yours to look after',
    ],
    action: {
      label: 'Ask about the next course',
      to: '/about?about=keepers#message',
    },
    quote: {
      words: 'I know every tree on my street by name now, and so do my kids.',
      who: 'Omar Haddad, Tree Keeper on Sorrel Hill',
    },
  },
};

/** What a gift does, once and every month, on the home page and the form. */
export const AMOUNTS: Record<Often, GiftAmount[]> = {
  once: [
    {
      dollars: 25,
      icon: 'droplet',
      does: 'Waters a young tree for a whole summer',
    },
    {
      dollars: 60,
      icon: 'tree',
      does: 'Plants a street tree with its stake and guard',
      popular: true,
    },
    {
      dollars: 150,
      icon: 'helmet-safety',
      does: 'Gloves, tools and lunch for a Creek Day crew',
    },
    {
      dollars: 500,
      icon: 'school',
      does: 'A schoolyard grove of eight trees',
    },
  ],
  month: [
    {
      dollars: 10,
      icon: 'droplet',
      does: 'Keeps a Tree Keeper in tools and watering bags',
    },
    {
      dollars: 20,
      icon: 'tree',
      does: 'Plants a street tree every three months',
      popular: true,
    },
    {
      dollars: 35,
      icon: 'water',
      does: 'Restores a yard of creek bank every month',
    },
    {
      dollars: 60,
      icon: 'seedling',
      does: 'Plants a street tree every single month',
    },
  ],
};

/** What a gift can go toward, and what the thank-you page says it does there. */
export const GIFT_WORK: Record<string, string> = {
  'Where it’s needed most':
    'Your gift goes to work wherever the valley needs it: a street, the creek or a school',
  'Spring planting': 'Your gift helps get the spring planting in the ground',
  'Street trees': 'Your gift helps plant and water free street trees',
  'Linnet Creek': 'Your gift helps clear and replant the creek’s banks',
  'Schoolyard groves': 'Your gift helps a school plant its own grove',
};

export const TOWARD = Object.keys(GIFT_WORK);

/** How a gift becomes a tree. */
export const PATH = [
  {
    icon: 'heart',
    title: 'You give',
    text: 'Once or monthly, toward the campaign or wherever it’s needed most.',
  },
  {
    icon: 'seedling',
    title: 'We buy native saplings',
    text: 'From Linnet Valley Nursery, ten minutes from the creek.',
  },
  {
    icon: 'person-digging',
    title: 'Neighbors plant',
    text: 'On a Saturday, with a crew lead, a spade and a thermos.',
  },
  {
    icon: 'droplet',
    title: 'Keepers water',
    text: 'Every week for three summers, until the roots can manage.',
  },
];

export const STORIES = [
  {
    quote:
      'We asked for one tree for the curb. Three summers later it shades the whole porch, and the Tree Keepers still stop by to check on it.',
    name: 'Marisol Vega',
    role: 'Neighbor in Millbank',
  },
  {
    quote:
      'I came to one Creek Day to get my volunteer hours. That was four years ago. I lead a crew of twenty now, and I still get muddy.',
    name: 'Theo Brandt',
    role: 'Creek Day crew lead',
  },
  {
    quote:
      'Our students planted the grove themselves. Now they take their reading outside, under trees they can name.',
    name: 'Renata Kowal',
    role: 'Teacher, Old Quarry Elementary',
  },
];

/** The next volunteer days, counted from this week so they're always ahead. */
export const DAYS: VolunteerDay[] = [
  {
    id: 'mill-bend',
    program: 'creek',
    title: 'Willow planting at Mill Bend',
    week: 3,
    weekday: 6,
    time: '9:00 AM to 12:00 PM',
    start: '09:00',
    minutes: 180,
    place: 'Mill Bend trailhead',
    note: 'Ages 12 and up with an adult.',
    taken: 18,
    cap: 30,
  },
  {
    id: 'sorrel-hill',
    program: 'street',
    title: 'Forty trees for Sorrel Hill',
    week: 5,
    weekday: 0,
    time: '10:00 AM to 1:00 PM',
    start: '10:00',
    minutes: 180,
    place: 'Sorrel Hill Bakery',
    note: 'All ages, kids welcome.',
    taken: 24,
    cap: 40,
  },
  {
    id: 'footbridge',
    program: 'creek',
    title: 'Litter sweep below the footbridge',
    week: 5,
    weekday: 6,
    time: '9:00 AM to 12:00 PM',
    start: '09:00',
    minutes: 180,
    place: 'Old Quarry footbridge',
    note: 'Ages 12 and up with an adult.',
    taken: 12,
    cap: 30,
  },
  {
    id: 'millbank-grove',
    program: 'school',
    title: 'Millbank Elementary’s grove, with the fourth grade',
    week: 6,
    weekday: 3,
    time: '3:30 PM to 5:00 PM',
    start: '15:30',
    minutes: 90,
    place: 'Millbank Elementary, back field',
    note: 'A background check comes first, and we send you the form.',
    taken: 8,
    cap: 12,
  },
  {
    id: 'pruning-walk',
    program: 'keepers',
    title: 'Winter pruning walk',
    week: 7,
    weekday: 6,
    time: '10:00 AM to 12:00 PM',
    start: '10:00',
    minutes: 120,
    place: 'Linnet Creek Commons',
    note: 'For trained Tree Keepers.',
    taken: 15,
    cap: 15,
  },
];

/** What a volunteer day is like. */
export const EXPECT = [
  ['helmet-safety', 'Tools, gloves and boots in every size'],
  ['utensils', 'Lunch from Sorrel Hill Bakery'],
  ['cloud-rain', 'Rain or shine. Lightning calls it off, and we text you'],
  ['wheelchair', 'Seated jobs at every day, just ask'],
];

export const PARTNERS = [
  { icon: 'screwdriver-wrench', name: 'Millbank Hardware' },
  { icon: 'bread-slice', name: 'Sorrel Hill Bakery' },
  { icon: 'seedling', name: 'Linnet Valley Nursery' },
  { icon: 'bicycle', name: 'Quarry Lane Cycles' },
  { icon: 'book-open', name: 'Two Bridges Press' },
  { icon: 'wheat-awn', name: 'Bright Acre Farm' },
];

export const PROMISES = [
  {
    icon: 'house-chimney',
    title: 'Neighbors first',
    text: 'Every tree goes where the people who live there want it, and they choose the species.',
  },
  {
    icon: 'leaf',
    title: 'Native, and cared for',
    text: 'Only native trees, from a local nursery, watered for three summers. A tree that dies is replaced.',
  },
  {
    icon: 'scale-balanced',
    title: 'Every dollar shown',
    text: 'Where the money comes from and where it goes is on our impact page, year by year.',
  },
];

export const STAFF = [
  {
    name: 'Hollis Grant',
    role: 'Executive director',
    bio: 'Planted the first forty trees on Mill Lane with eleven neighbors in 2014.',
  },
  {
    name: 'Amara Osei',
    role: 'Programs director',
    bio: 'Runs the street tree and schoolyard programs, and the nursery orders.',
  },
  {
    name: 'Mei Torres',
    role: 'Creek restoration lead',
    bio: 'A stream ecologist who knows every bend of Linnet Creek by its plants.',
  },
  {
    name: 'Pedro Alvarez',
    role: 'Volunteer coordinator',
    bio: 'Will find you a job on any Creek Day, whatever your knees say.',
  },
];

export const BOARD = [
  { name: 'Ruth Abernathy', role: 'Chair' },
  { name: 'Daniel Kim', role: 'Treasurer' },
  { name: 'Lena Fischer', role: 'Secretary' },
  { name: 'Omar Haddad', role: 'Tree Keepers rep' },
];

export const MILESTONES = [
  {
    year: '2014',
    title: 'Twelve neighbors plant the first forty trees',
    text: 'On Mill Lane, with borrowed spades and a rented truck.',
  },
  {
    year: '2016',
    title: 'The first Creek Day',
    text: 'Two tons of litter out of Linnet Creek in one morning.',
  },
  {
    year: '2019',
    title: 'Schoolyard groves begin',
    text: 'Old Quarry Elementary plants the first, with its fourth grade.',
  },
  {
    year: '2022',
    title: 'The five thousandth tree',
    text: 'A red maple on Sorrel Hill, planted by its youngest neighbor.',
  },
  {
    year: '2026',
    title: 'Kingfishers nest at Mill Bend',
    text: 'For the first time anyone at the Commons can remember.',
  },
];

export const TREES_BY_YEAR = [
  { year: '2019', trees: 1420 },
  { year: '2020', trees: 1180 },
  { year: '2021', trees: 1860 },
  { year: '2022', trees: 2310 },
  { year: '2023', trees: 2560 },
  { year: '2024', trees: 2780 },
  { year: '2025', trees: 3040 },
  { year: '2026', trees: 3310 },
];

export const YEARS: Year[] = ['2026', '2025'];

export const REPORTS: Record<Year, YearReport> = {
  '2026': {
    figures: [
      {
        icon: 'tree',
        value: '18,640',
        label: 'trees planted since 2014',
        change: '3,310 this year',
      },
      {
        icon: 'water',
        value: '6.2 miles',
        label: 'of creek bank restored',
        change: '0.8 miles this year',
      },
      {
        icon: 'people-group',
        value: '3,900',
        label: 'neighbors volunteered',
        change: '14% more than 2025',
      },
      {
        icon: 'seedling',
        value: '92%',
        label: 'of trees thriving at three years',
        change: 'Checked every fall',
      },
    ],
    spent: '1.4',
    spending: [
      {
        label: 'Programs',
        color: 'success',
        parts: [
          { label: 'Trees', share: 47 },
          { label: 'Creek', share: 24 },
          { label: 'Schools', share: 13 },
        ],
      },
      {
        label: 'Raising the next dollar',
        color: 'primary',
        parts: [
          { label: 'Letters and events', share: 6 },
          { label: 'Grant writing', share: 3 },
        ],
      },
      {
        label: 'Running the office',
        color: 'warning',
        parts: [
          { label: 'Rent and insurance', share: 4 },
          { label: 'Books and audit', share: 3 },
        ],
      },
    ],
    income: [
      { label: 'Gifts from neighbors', share: 58 },
      { label: 'Grants from foundations', share: 24 },
      { label: 'Local business partners', share: 11 },
      { label: 'Events and plant sales', share: 7 },
    ],
  },
  '2025': {
    figures: [
      {
        icon: 'tree',
        value: '15,330',
        label: 'trees planted since 2014',
        change: '3,040 that year',
      },
      {
        icon: 'water',
        value: '5.4 miles',
        label: 'of creek bank restored',
        change: '0.7 miles that year',
      },
      {
        icon: 'people-group',
        value: '3,420',
        label: 'neighbors volunteered',
        change: '9% more than 2024',
      },
      {
        icon: 'seedling',
        value: '91%',
        label: 'of trees thriving at three years',
        change: 'Checked every fall',
      },
    ],
    spent: '1.2',
    spending: [
      {
        label: 'Programs',
        color: 'success',
        parts: [
          { label: 'Trees', share: 49 },
          { label: 'Creek', share: 22 },
          { label: 'Schools', share: 12 },
        ],
      },
      {
        label: 'Raising the next dollar',
        color: 'primary',
        parts: [
          { label: 'Letters and events', share: 7 },
          { label: 'Grant writing', share: 3 },
        ],
      },
      {
        label: 'Running the office',
        color: 'warning',
        parts: [
          { label: 'Rent and insurance', share: 4 },
          { label: 'Books and audit', share: 3 },
        ],
      },
    ],
    income: [
      { label: 'Gifts from neighbors', share: 55 },
      { label: 'Grants from foundations', share: 27 },
      { label: 'Local business partners', share: 10 },
      { label: 'Events and plant sales', share: 8 },
    ],
  },
};

export const GIVING_QUESTIONS = [
  {
    question: 'Is my gift tax-deductible?',
    answer:
      'Yes. Rootward is a registered 501(c)(3) nonprofit, and your receipt has everything you need for your return.',
  },
  {
    question: 'Can I change or stop a monthly gift?',
    answer:
      'Any time, from the link in your receipt email or by calling the office. No questions asked.',
  },
  {
    question: 'Can I give in someone’s honor?',
    answer:
      'Yes. Check the box under your gift, and we’ll send them a card with the tree your gift plants.',
  },
  {
    question: 'Where does my money go?',
    answer:
      'Eighty-four cents of every dollar goes straight to trees, the creek and schools. Our impact page shows the rest.',
  },
];

/** The other ways to give, beside the form. */
export const OTHER_WAYS = [
  ['envelope', 'By check', 'To Rootward, 12 Mill Lane'],
  ['briefcase', 'Through your employer', 'Many match gifts. Ask your HR team.'],
  ['seedling', 'At the plant sale', 'Every May at the Commons'],
];

/** What a message can be about. A link sets one with `/about?about=tree`. */
export const TOPICS = [
  { value: 'tree', title: 'A free street tree', icon: 'tree' },
  { value: 'school', title: 'A grove for a school', icon: 'school' },
  {
    value: 'keepers',
    title: 'The Tree Keepers course',
    icon: 'hand-holding-droplet',
  },
  { value: 'group', title: 'A group volunteer day', icon: 'people-group' },
  { value: 'other', title: 'Something else', icon: 'comment' },
];
