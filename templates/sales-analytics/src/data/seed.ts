// Tidewell's sales team and its year: an invented company that sells payment
// and invoicing software to small businesses. Every person, business,
// territory and number here is made up, and drawn from a seed, so the app
// opens on the same figures each time until a visitor changes them.
import { seeded } from '../blocks/live-data';

/** The day the demo stands on. */
export const TODAY = '2026-12-16';

export type Period = 'month' | 'quarter' | 'year';

export type Stage =
  'Qualified' | 'Demo' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';

export const OPEN_STAGES: Stage[] = [
  'Qualified',
  'Demo',
  'Proposal',
  'Negotiation',
];

/** How likely a deal at each open stage is to close, in percent. */
export const STAGE_ODDS: Record<Stage, number> = {
  Qualified: 15,
  Demo: 30,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

export type Source = 'Inbound' | 'Outbound' | 'Partners' | 'Expansion';
export const SOURCES: Source[] = [
  'Inbound',
  'Outbound',
  'Partners',
  'Expansion',
];

export type Industry =
  'Retail' | 'Hospitality' | 'Health' | 'Trades' | 'Services';
export const INDUSTRIES: Industry[] = [
  'Retail',
  'Hospitality',
  'Health',
  'Trades',
  'Services',
];

export interface Territory {
  id: string;
  name: string;
  /** Businesses on the books there. */
  accounts: number;
  /** Bookings against the same quarter last year, as a fraction. */
  growth: number;
}

export const TERRITORIES: Territory[] = [
  { id: 'north-coast', name: 'North Coast', accounts: 412, growth: 0.241 },
  { id: 'lakeshore', name: 'Lakeshore', accounts: 289, growth: -0.027 },
  { id: 'highlands', name: 'Highlands', accounts: 301, growth: 0.263 },
  { id: 'midvale', name: 'Midvale', accounts: 366, growth: 0.114 },
  { id: 'eastbridge', name: 'Eastbridge', accounts: 318, growth: 0.049 },
  { id: 'bay-country', name: 'Bay Country', accounts: 538, growth: 0.098 },
  { id: 'southreach', name: 'Southreach', accounts: 344, growth: 0.063 },
  { id: 'pinefold', name: 'Pinefold', accounts: 257, growth: -0.061 },
];

export interface Rep {
  id: string;
  name: string;
  email: string;
  title: string;
  territory: string;
  /** The month and year they joined. */
  since: string;
  /** The quarter's quota. */
  quota: number;
  /** What the quarter books, which the seed spreads over their won deals. */
  booked: number;
  /** Deals they win, of every deal they close. */
  winRate: number;
  /** Their forecast call for the quarter: what they're sure of, and what could land. */
  commit: number;
  best: number;
  /** Win rates by stage against the team's, for their scorecard. */
  skills: number[];
}

export const REPS: Rep[] = [
  {
    id: 'maya-lindqvist',
    name: 'Maya Lindqvist',
    email: 'maya.lindqvist@example.com',
    title: 'Senior account executive',
    territory: 'north-coast',
    since: 'March 2023',
    quota: 700_000,
    booked: 812_000,
    winRate: 0.384,
    commit: 868_000,
    best: 930_000,
    skills: [72, 81, 77, 64, 70, 58],
  },
  {
    id: 'daniel-osei',
    name: 'Daniel Osei',
    email: 'daniel.osei@example.com',
    title: 'Senior account executive',
    territory: 'bay-country',
    since: 'June 2022',
    quota: 720_000,
    booked: 744_000,
    winRate: 0.341,
    commit: 812_000,
    best: 884_000,
    skills: [68, 74, 70, 61, 66, 55],
  },
  {
    id: 'ines-carvalho',
    name: 'Ines Carvalho',
    email: 'ines.carvalho@example.com',
    title: 'Account executive',
    territory: 'highlands',
    since: 'January 2024',
    quota: 700_000,
    booked: 690_000,
    winRate: 0.33,
    commit: 742_000,
    best: 806_000,
    skills: [66, 72, 74, 60, 59, 52],
  },
  {
    id: 'jonah-weiss',
    name: 'Jonah Weiss',
    email: 'jonah.weiss@example.com',
    title: 'Account executive',
    territory: 'midvale',
    since: 'September 2023',
    quota: 680_000,
    booked: 598_000,
    winRate: 0.306,
    commit: 676_000,
    best: 742_000,
    skills: [63, 69, 70, 57, 54, 49],
  },
  {
    id: 'sofia-marchetti',
    name: 'Sofia Marchetti',
    email: 'sofia.marchetti@example.com',
    title: 'Account executive',
    territory: 'southreach',
    since: 'April 2024',
    quota: 650_000,
    booked: 541_000,
    winRate: 0.292,
    commit: 618_000,
    best: 690_000,
    skills: [61, 66, 68, 55, 52, 47],
  },
  {
    id: 'kenji-arakawa',
    name: 'Kenji Arakawa',
    email: 'kenji.arakawa@example.com',
    title: 'Account executive',
    territory: 'lakeshore',
    since: 'November 2023',
    quota: 650_000,
    booked: 503_000,
    winRate: 0.285,
    commit: 588_000,
    best: 662_000,
    skills: [60, 64, 66, 54, 50, 51],
  },
  {
    id: 'amara-nwosu',
    name: 'Amara Nwosu',
    email: 'amara.nwosu@example.com',
    title: 'Account executive',
    territory: 'eastbridge',
    since: 'February 2025',
    quota: 640_000,
    booked: 472_000,
    winRate: 0.279,
    commit: 556_000,
    best: 628_000,
    skills: [62, 63, 61, 53, 49, 44],
  },
  {
    id: 'luca-brandt',
    name: 'Luca Brandt',
    email: 'luca.brandt@example.com',
    title: 'Account executive',
    territory: 'pinefold',
    since: 'July 2024',
    quota: 620_000,
    booked: 389_000,
    winRate: 0.248,
    commit: 516_000,
    best: 604_000,
    skills: [58, 60, 59, 50, 45, 41],
  },
  {
    id: 'ruth-abernathy',
    name: 'Ruth Abernathy',
    email: 'ruth.abernathy@example.com',
    title: 'Account executive, ramping',
    territory: 'bay-country',
    since: 'October 2026',
    quota: 300_000,
    booked: 112_000,
    winRate: 0.214,
    commit: 244_000,
    best: 294_000,
    skills: [55, 58, 57, 46, 42, 38],
  },
];

/** The stages a scorecard's radar compares a rep with the team on. */
export const SKILLS = [
  'Prospecting',
  'Discovery',
  'Demo',
  'Proposal',
  'Negotiation',
  'Expansion',
];

/**
 * What each territory booked in the year's first three quarters, against its
 * target then, in thousands, for the Year view. The fourth comes from the
 * deals.
 */
export const EARLIER_QUARTERS: {
  quarter: string;
  booked: number;
  target: number;
}[] = [
  { quarter: 'Q1', booked: 4_290_000, target: 4_600_000 },
  { quarter: 'Q2', booked: 4_710_000, target: 4_900_000 },
  { quarter: 'Q3', booked: 5_020_000, target: 5_200_000 },
];

/** Booked by quarter before this one, for the outlook. */
export const HISTORY: { quarter: string; booked: number }[] = [
  { quarter: 'Q1 25', booked: 3_620_000 },
  { quarter: 'Q2 25', booked: 3_950_000 },
  { quarter: 'Q3 25', booked: 4_110_000 },
  { quarter: 'Q4 25', booked: 4_380_000 },
  { quarter: 'Q1 26', booked: 4_290_000 },
  { quarter: 'Q2 26', booked: 4_710_000 },
  { quarter: 'Q3 26', booked: 5_020_000 },
];

// The stream every made-up number draws from: the live-data block's, so the
// app and its clock take their numbers the same way.
export { seeded };

const pick = <T>(next: () => number, list: readonly T[]) =>
  list[Math.floor(next() * list.length)];

const NAMES = [
  'Quillon',
  'Marrow Street',
  'Meridian',
  'Copperline',
  'Lumen',
  'Harbor & Finch',
  'Brightwater',
  'Kettle & Crane',
  'Tallgrass',
  'Fernbrook',
  'Juniper Row',
  'Saltbox',
  'Ostrander',
  'Wrenfield',
  'Alder & Pike',
  'Cinder',
  'Pebble Lane',
  'Northgate',
  'Saltmeadow',
  'Thistle & Bramble',
  'Larchmont',
  'Marigold',
  'Basalt',
  'Driftwood',
  'Foxglove',
  'Hollow Oak',
  'Ironbark',
  'Lanternfield',
  'Mossy Bank',
  'Orchard Row',
  'Pell & Mercer',
  'Quarry Hill',
  'Redfern',
  'Sable & Rye',
  'Tamarack',
  'Umber',
  'Velvet Fig',
  'Willowmere',
  'Yarrow',
  'Bramblecote',
  'Clover & Kin',
  'Dunmore',
];

const KINDS: [string, Industry][] = [
  ['Bakeries', 'Retail'],
  ['Florists', 'Retail'],
  ['Outfitters', 'Retail'],
  ['Hardware', 'Retail'],
  ['Grocers', 'Retail'],
  ['Pet Supply', 'Retail'],
  ['Cafés', 'Hospitality'],
  ['Hotels', 'Hospitality'],
  ['Inns', 'Hospitality'],
  ['Coffee Roasters', 'Hospitality'],
  ['Kitchens', 'Hospitality'],
  ['Clinics', 'Health'],
  ['Veterinary', 'Health'],
  ['Yoga', 'Health'],
  ['Fitness', 'Health'],
  ['Physio', 'Health'],
  ['Plumbing', 'Trades'],
  ['Builders', 'Trades'],
  ['Electric', 'Trades'],
  ['Freight', 'Trades'],
  ['Logistics', 'Trades'],
  ['Law', 'Services'],
  ['Schools', 'Services'],
  ['Accounting', 'Services'],
  ['Design Studio', 'Services'],
];

const PRODUCTS: [string, number][] = [
  ['Growth plan', 1],
  ['Scale plan', 1.6],
  ['Enterprise plan', 2.6],
  ['Invoicing', 0.8],
  ['Terminals', 1.2],
  ['Payroll add-on', 0.9],
];

const NEXT_STEPS: Record<string, string[]> = {
  Qualified: [
    'Discovery call booked',
    'Waiting on a reply',
    'Sent the pricing sheet',
  ],
  Demo: [
    'Demo booked for next week',
    'No reply since the demo',
    'Asked for a second demo',
  ],
  Proposal: [
    'Legal review of the terminal lease',
    'Board vote, moved to January',
    'Proposal with the owner',
  ],
  Negotiation: [
    'Asked for a second discount',
    'Contract out for signature',
    'Agreeing the start date',
  ],
};

export interface Deal {
  id: string;
  company: string;
  industry: Industry;
  product: string;
  owner: string;
  territory: string;
  stage: Stage;
  /** The furthest stage it reached, which a lost deal keeps. */
  reached: Stage;
  amount: number;
  source: Source;
  created: string;
  /** The day it closed, or the day it's expected to. */
  close: string;
  /** Days at its current stage, for an open deal. */
  daysInStage: number;
  next: string;
}

/** A YYYY-MM-DD day, `days` after another. */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from one YYYY-MM-DD day to another. */
export function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) /
      86_400_000
  );
}

export const QUARTER_START = '2026-10-01';
export const QUARTER_END = '2026-12-31';
export const MONTH_START = '2026-12-01';
export const YEAR_START = '2026-01-01';

/**
 * Every deal of the quarter: each rep's wins, which add up to what they
 * booked, their losses, and their open deals at every stage, expected to
 * close from the next few days to the new year.
 */
export function makeDeals(): Deal[] {
  const next = seeded(2026);
  const deals: Deal[] = [];
  let n = 0;
  // Each deal is with a company of its own, so a name finds one deal.
  const taken = new Set<string>();
  const company = () => {
    for (;;) {
      const [kind, industry] = pick(next, KINDS);
      const name = `${pick(next, NAMES)} ${kind}`;
      if (taken.has(name)) continue;
      taken.add(name);
      return { company: name, industry };
    }
  };
  const product = () => pick(next, PRODUCTS);
  const sourceOf = (): Source => {
    const r = next();
    return r < 0.44
      ? 'Inbound'
      : r < 0.72
        ? 'Outbound'
        : r < 0.86
          ? 'Partners'
          : 'Expansion';
  };
  for (const rep of REPS) {
    const wins = Math.max(2, Math.round(rep.booked / 90_000));
    const weights = Array.from({ length: wins }, () => 0.5 + next());
    const total = weights.reduce((a, b) => a + b, 0);
    weights.forEach((w, k) => {
      const { company: name, industry } = company();
      const [plan] = product();
      const close = addDays(
        QUARTER_START,
        Math.floor(next() * daysBetween(QUARTER_START, TODAY))
      );
      deals.push({
        id: `d${++n}`,
        company: name,
        industry,
        product: plan,
        owner: rep.id,
        territory: rep.territory,
        stage: 'Won',
        reached: 'Won',
        // The last win takes what's left, so the rep's wins add up exactly.
        amount:
          k === wins - 1
            ? rep.booked -
              deals
                .filter(d => d.owner === rep.id && d.stage === 'Won')
                .reduce((s, d) => s + d.amount, 0)
            : Math.round((rep.booked * w) / total / 500) * 500,
        source: sourceOf(),
        created: addDays(close, -(25 + Math.floor(next() * 30))),
        close,
        daysInStage: 0,
        next: '',
      });
    });
    const losses = Math.round((wins * (1 - rep.winRate)) / rep.winRate);
    for (let k = 0; k < losses; k++) {
      const { company: name, industry } = company();
      const [plan, size] = product();
      const close = addDays(
        QUARTER_START,
        Math.floor(next() * daysBetween(QUARTER_START, TODAY))
      );
      const reached = pick(next, OPEN_STAGES);
      deals.push({
        id: `d${++n}`,
        company: name,
        industry,
        product: plan,
        owner: rep.id,
        territory: rep.territory,
        stage: 'Lost',
        reached,
        amount: Math.round(((12_000 + next() * 40_000) * size) / 500) * 500,
        source: sourceOf(),
        created: addDays(close, -(20 + Math.floor(next() * 40))),
        close,
        daysInStage: 0,
        next: '',
      });
    }
    const open = Math.round(rep.booked / 23_000);
    for (let k = 0; k < open; k++) {
      const { company: name, industry } = company();
      const [plan, size] = product();
      const r = next();
      const stage: Stage =
        r < 0.34
          ? 'Qualified'
          : r < 0.6
            ? 'Demo'
            : r < 0.82
              ? 'Proposal'
              : 'Negotiation';
      const daysInStage = Math.floor(next() * next() * 70);
      deals.push({
        id: `d${++n}`,
        company: name,
        industry,
        product: plan,
        owner: rep.id,
        territory: rep.territory,
        stage,
        reached: stage,
        amount: Math.round(((12_000 + next() * 40_000) * size) / 500) * 500,
        source: sourceOf(),
        created: addDays(TODAY, -(daysInStage + 3 + Math.floor(next() * 90))),
        close: addDays(TODAY, 2 + Math.floor(next() * 50)),
        daysInStage,
        next: pick(next, NEXT_STEPS[stage]),
      });
    }
  }
  return deals;
}

/**
 * A person's initials, as Avatar writes them from a name: the first and the
 * last name's, so "Mary Ann Smith" is MS.
 */
export function personInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/** A company's initials, for its avatar: "Harbor & Finch" is HF. */
export function initials(name: string) {
  return name
    .replace(/&/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0])
    .join('');
}
