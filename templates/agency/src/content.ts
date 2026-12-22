// Everything the site says. Owlpine Studio is an invented design studio at
// an invented address in the invented city of Bellhaven: its people,
// clients, projects and every figure are made up for this template.
import type { CoverTone } from './blocks/work-grid';

export const STUDIO = {
  name: 'Owlpine Studio',
  email: 'hello@owlpine.example',
  phone: '(555) 013-4410',
  phoneHref: 'tel:+15550134410',
  street: 'Studio 4, 14 Foundry Lane',
  city: 'Bellhaven',
  hours: 'Monday to Friday, 9:00 AM to 6:00 PM',
};

export const NAV = [
  { label: 'Work', to: '/work' },
  { label: 'Services', to: '/services' },
  { label: 'Studio', to: '/studio' },
  { label: 'Contact', to: '/contact' },
];

export type Kind = 'Brand' | 'Product' | 'Web' | 'Motion';

/** A kind of work as the filter and a project's tags name it. */
export const KIND_LABEL: Record<Kind, string> = {
  Brand: 'Brand',
  Product: 'Product',
  Web: 'Websites',
  Motion: 'Motion',
};

export interface Project {
  slug: string;
  client: string;
  icon: string;
  tone: CoverTone;
  title: string;
  /** The line on the cover, in the client's voice. */
  line: string;
  year: number;
  kinds: Kind[];
  /** The case study's opening paragraph. */
  summary: string;
  services: string;
  team: string;
  /** Three or four figures the project moved, each with what it counts. */
  results: [string, string][];
}

export const PROJECTS: Project[] = [
  {
    slug: 'fernway',
    client: 'Fernway',
    icon: 'train',
    tone: 'link',
    title: 'A rail app riders actually like',
    line: 'Trains, minus the queue.',
    year: 2026,
    kinds: ['Product', 'Brand'],
    summary:
      'Fernway runs trains across four counties. We rebuilt its booking app from the first sketch to the day 1.2 million riders updated, and refreshed the brand on the way.',
    services: 'Product design, brand refresh',
    team: '6 people over 9 months',
    results: [
      ['+38%', 'tickets booked in the app in its first quarter'],
      ['2 taps', 'to a ticket for a saved trip, down from 7'],
      ['4.8', 'average rating from riders, up from 2.9'],
      ['−61%', 'bookings fixed by hand at the station'],
    ],
  },
  {
    slug: 'juniper',
    client: 'Juniper Commons',
    icon: 'seedling',
    tone: 'success',
    title: 'A coworking brand that grows with its members',
    line: 'Room to grow, by the desk.',
    year: 2025,
    kinds: ['Brand', 'Web'],
    summary:
      'Juniper Commons opened its third building with a name nobody could spell and a site nobody could book from. We gave it one voice, one mark and a site that sells a desk in a minute.',
    services: 'Brand identity, website',
    team: '4 people over 5 months',
    results: [
      ['3×', 'tours booked from the site'],
      ['92%', 'of members renewed in the first year'],
      ['1 min', 'to book a desk, down from a phone call'],
    ],
  },
  {
    slug: 'kilnhouse',
    client: 'Kilnhouse',
    icon: 'jar',
    tone: 'warning',
    title: 'An online shop for a ceramics studio',
    line: 'Made by hand. Shipped with care.',
    year: 2025,
    kinds: ['Web', 'Brand'],
    summary:
      'Kilnhouse sold out every market day and almost nothing online. We built a shop that shows each piece the way it looks on the shelf, and a brand that fits on a stamp.',
    services: 'Website, brand identity',
    team: '3 people over 4 months',
    results: [
      ['+210%', 'online orders in the first six months'],
      ['41%', 'of buyers came back for a second piece'],
      ['0.9 s', 'for the shop to load on a phone'],
    ],
  },
  {
    slug: 'sunday-atlas',
    client: 'Sunday Atlas',
    icon: 'map',
    tone: 'danger',
    title: 'A travel magazine, redesigned for slow weekends',
    line: 'Go slow. Go far.',
    year: 2024,
    kinds: ['Brand'],
    summary:
      'Sunday Atlas had grown from a newsletter into a quarterly in print. We drew it a masthead, a grid and a voice that carry from the cover to the last small ad.',
    services: 'Brand identity',
    team: '3 people over 3 months',
    results: [
      ['+27%', 'subscribers in the year after the redesign'],
      ['4', 'issues laid out by their own team since'],
      ['1', 'type family, cut for the magazine'],
    ],
  },
  {
    slug: 'orchardline',
    client: 'Orchardline Fund',
    icon: 'apple-whole',
    tone: 'deep',
    title: 'Every grant a community fund makes, in plain sight',
    line: 'Every grant, out in the open.',
    year: 2024,
    kinds: ['Brand', 'Web'],
    summary:
      'Orchardline gives small grants to neighborhood projects. We made a site where anyone can see every grant, who got it and what it did, and an identity that reads as open as the books.',
    services: 'Brand identity, website',
    team: '4 people over 6 months',
    results: [
      ['1,240', 'grants published, back to the first'],
      ['+64%', 'applications from first-time groups'],
      ['AA', 'contrast and keyboard access, checked on every page'],
    ],
  },
  {
    slug: 'parcelwise',
    client: 'Parcelwise',
    icon: 'box',
    tone: 'dark',
    title: 'A delivery dashboard for depots that never sleep',
    line: 'Where is it? Right here.',
    year: 2023,
    kinds: ['Product'],
    summary:
      'Parcelwise depots ran on four screens and a whiteboard. We sat through the night shift, then drew one dashboard a supervisor can read from across the floor.',
    services: 'Product design',
    team: '5 people over 7 months',
    results: [
      ['−34%', 'time to find a late parcel'],
      ['1', 'screen where there were four'],
      ['18', 'depots running it within a year'],
    ],
  },
  {
    slug: 'hollowtone',
    client: 'Hollowtone',
    icon: 'headphones',
    tone: 'info',
    title: 'The launch of a headphone maker’s first model',
    line: 'Sound you can almost see.',
    year: 2023,
    kinds: ['Motion', 'Web'],
    summary:
      'Hollowtone had one product and one chance to launch it. We made the film, the animated mark and the page that took the first orders.',
    services: 'Motion, website',
    team: '4 people over 3 months',
    results: [
      ['6 days', 'to sell out the first run'],
      ['1.1M', 'views of the launch film'],
      ['38 s', 'of film, cut nine ways'],
    ],
  },
  {
    slug: 'spokewise',
    client: 'Spokewise',
    icon: 'bicycle',
    tone: 'primary',
    title: 'A bike-share brand that moves',
    line: 'The city, one ride at a time.',
    year: 2022,
    kinds: ['Motion', 'Brand'],
    summary:
      'Spokewise put two thousand bikes on Bellhaven’s streets. We gave them a mark that spins, a color you can spot from a bus, and a kit the city’s own team animates.',
    services: 'Brand identity, motion',
    team: '3 people over 4 months',
    results: [
      ['2,000', 'bikes carrying the mark'],
      ['+45%', 'rides in the second summer'],
      ['12', 'animations in the kit'],
    ],
  },
];

export const SERVICES = [
  {
    n: '01',
    icon: 'pen-nib',
    title: 'Brand identity',
    text: 'Names, logos, voice and the systems that hold them together, from the first workshop to the guidelines your team uses every day.',
    deliverables: [
      'Strategy and naming',
      'Logo and visual identity',
      'Voice and messaging',
      'Brand guidelines',
    ],
    length: '8 to 12 weeks',
  },
  {
    n: '02',
    icon: 'mobile-screen',
    title: 'Product design',
    text: 'Apps and tools people reach for, designed with your engineers in the room and tested with real users before a line ships.',
    deliverables: [
      'Research and journeys',
      'Prototypes and testing',
      'Interface design',
      'Design systems',
    ],
    length: '10 to 16 weeks',
  },
  {
    n: '03',
    icon: 'window-maximize',
    title: 'Websites',
    text: 'Sites that load fast, read well and are easy for your team to keep up to date, built by us or handed to yours.',
    deliverables: [
      'Content and structure',
      'Design and prototypes',
      'Front-end build',
      'Launch and handover',
    ],
    length: '6 to 10 weeks',
  },
  {
    n: '04',
    icon: 'wand-magic-sparkles',
    title: 'Motion and content',
    text: 'Launch films, animated identities and the small moments of motion that make a product feel alive.',
    deliverables: [
      'Launch films',
      'Animated identities',
      'Product motion',
      'Social content kits',
    ],
    length: '4 to 8 weeks',
  },
];

export const CLIENTS = [
  { icon: 'train', name: 'Fernway' },
  { icon: 'seedling', name: 'Juniper Commons' },
  { icon: 'jar', name: 'Kilnhouse' },
  { icon: 'map', name: 'Sunday Atlas' },
  { icon: 'apple-whole', name: 'Orchardline' },
  { icon: 'box', name: 'Parcelwise' },
];

export const HOW_WE_WORK = [
  {
    icon: 'magnifying-glass',
    title: 'Discover',
    text: 'Interviews, audits and a ride-along with the people who use what you make.',
  },
  {
    icon: 'compass-drafting',
    title: 'Define',
    text: 'One clear problem, one plan, and a fixed estimate you can hold us to.',
  },
  {
    icon: 'pen-ruler',
    title: 'Design',
    text: 'Weekly reviews with real prototypes, never a big reveal at the end.',
  },
  {
    icon: 'rocket',
    title: 'Deliver',
    text: 'Built, tested and handed over with guidelines your team will use.',
  },
];

export const PLANS = [
  {
    name: 'Sprint',
    icon: 'bolt',
    popular: false,
    price: 18000,
    unit: 'fixed fee',
    blurb: 'Two weeks on the one problem that matters most.',
    features: [
      'A kickoff workshop',
      'Two rounds of prototypes',
      'Tested with five users',
      'A plan for what comes next',
    ],
  },
  {
    name: 'Project',
    icon: 'layer-group',
    price: 45000,
    unit: 'and up, per project',
    blurb: 'A brand, a product or a site, from the brief to the launch.',
    features: [
      'A team of three to six',
      'Weekly reviews',
      'A fixed estimate up front',
      'Guidelines and handover',
    ],
    popular: true,
  },
  {
    name: 'Partner',
    icon: 'handshake',
    popular: false,
    price: 12000,
    unit: 'per month',
    blurb: 'A standing design team for companies that ship every week.',
    features: [
      'Two designers, part-time',
      'A monthly roadmap call',
      'Design system upkeep',
      'Pause or stop any month',
    ],
  },
];

export const FAQ = [
  {
    question: 'What does a project usually cost?',
    answer:
      'Most brand identities land between $45,000 and $90,000, and most product work between $60,000 and $150,000. A two-week sprint is a fixed $18,000. We send a written estimate before anything starts.',
  },
  {
    question: 'Do you work with early-stage startups?',
    answer:
      'Yes. A sprint is often the right start: two weeks on the one problem that matters most, with something real to show at the end.',
  },
  {
    question: 'Can you work alongside our own designers?',
    answer:
      'Often. We can lead, pair with your team, or set up a design system and hand it over with training.',
  },
  {
    question: 'Where are you, and do you work remotely?',
    answer:
      'Our studio is in Bellhaven, and about half our clients are elsewhere. We meet in person for kick-offs when we can.',
  },
  {
    question: 'What do you need from us to start?',
    answer:
      'A short brief, a person who can make decisions, and an hour a week for reviews. We bring the rest.',
  },
];

export const TEAM = [
  {
    name: 'Mira Okafor',
    role: 'Founder and creative director',
    color: 'primary',
  },
  { name: 'Dev Raman', role: 'Design director', color: 'info' },
  { name: 'Hanne Solberg', role: 'Brand lead', color: 'warning' },
  { name: 'Julian Achterberg', role: 'Product design lead', color: 'success' },
  { name: 'Ana Ferreira', role: 'Engineering lead', color: 'danger' },
  { name: 'Kenji Morrow', role: 'Motion designer', color: 'primary' },
  { name: 'Priya Castellanos', role: 'Strategist', color: 'info' },
  { name: 'Oskar Nyberg', role: 'Producer', color: 'success' },
] as const;

export const VALUES = [
  {
    icon: 'hammer',
    title: 'Craft over volume',
    text: 'We take on a handful of projects at once, so the people you meet are the people who do the work.',
  },
  {
    icon: 'comment',
    title: 'Say it plainly',
    text: 'No jargon in our decks or yours. If a sentence needs a glossary, we rewrite the sentence.',
  },
  {
    icon: 'leaf',
    title: 'Leave it better',
    text: 'Every project ends with guidelines and training, so your team can carry on without us.',
  },
];

export const STUDIO_FIGURES: [string, string][] = [
  ['24', 'people in the studio'],
  ['11', 'years in Bellhaven'],
  ['140+', 'launches shipped'],
  ['9', 'countries we’ve worked in'],
];

export const ROLES = [
  {
    role: 'Senior product designer',
    team: 'Product',
    place: 'Remote, Bellhaven hours',
  },
  { role: 'Brand designer', team: 'Brand', place: 'Bellhaven, hybrid' },
  { role: 'Front-end engineer', team: 'Web', place: 'Remote' },
];

/**
 * Invented figures for the studio page's chart: the share of the studio's
 * hours each kind of work took in 2026.
 */
export const HOURS_BY_KIND = [
  { name: 'Brand identity', value: 34, color: 'primary' },
  { name: 'Product design', value: 31, color: 'info' },
  { name: 'Websites', value: 22, color: 'success' },
  { name: 'Motion and content', value: 13, color: 'warning' },
];

/** Invented: launches the studio shipped each year. They add up to 142. */
export const LAUNCHES_BY_YEAR = [
  { year: '2016', launches: 4 },
  { year: '2017', launches: 7 },
  { year: '2018', launches: 9 },
  { year: '2019', launches: 11 },
  { year: '2020', launches: 10 },
  { year: '2021', launches: 14 },
  { year: '2022', launches: 16 },
  { year: '2023', launches: 17 },
  { year: '2024', launches: 18 },
  { year: '2025', launches: 19 },
  { year: '2026', launches: 17 },
];

/**
 * Invented figures for the Fernway case study's charts: the share of
 * tickets booked in the app each month, and the bookings station staff
 * fixed by hand each week. The new app launched in March 2026.
 */
export const FERNWAY_APP_SHARE = [
  { month: 'Oct', share: 31 },
  { month: 'Nov', share: 32 },
  { month: 'Dec', share: 30 },
  { month: 'Jan', share: 33 },
  { month: 'Feb', share: 32 },
  { month: 'Mar', share: 38 },
  { month: 'Apr', share: 41 },
  { month: 'May', share: 43 },
  { month: 'Jun', share: 44 },
];

export const FERNWAY_FIXES = [
  { month: 'Oct', fixes: 412 },
  { month: 'Nov', fixes: 398 },
  { month: 'Dec', fixes: 431 },
  { month: 'Jan', fixes: 405 },
  { month: 'Feb', fixes: 419 },
  { month: 'Mar', fixes: 268 },
  { month: 'Apr', fixes: 196 },
  { month: 'May', fixes: 171 },
  { month: 'Jun', fixes: 162 },
];

export const BUDGETS = [
  { value: '25', label: 'Under $25k' },
  { value: '50', label: '$25k to $75k' },
  { value: '75', label: '$75k to $150k' },
  { value: '150', label: '$150k+' },
];

export const STARTS = [
  'As soon as we can',
  'In the next three months',
  'Later this year',
  'Not sure yet',
];

/** The brief the contact form sends, and the page after it shows. */
export interface Brief {
  name: string;
  email: string;
  company: string;
  website: string;
  needs: string[];
  budget: string;
  start: string;
  /** In the visitor's own words, or empty. */
  launch: string;
  about: string;
  /** The names of the files attached. */
  files: string[];
  /** Whether to send the studio's quarterly letter. */
  letter: boolean;
}

/** The brief the sent page shows to a visitor who opens it directly. */
export const SAMPLE_BRIEF: Brief = {
  name: 'Ada Brennan',
  email: 'ada@tallyho.example',
  company: 'Tallyho Kitchens',
  website: '',
  needs: ['Brand identity', 'Product design'],
  budget: '$25k to $75k',
  start: 'In the next three months',
  launch: '',
  about: 'Six restaurants and a meal-kit service that need to look like one.',
  files: [],
  letter: false,
};
