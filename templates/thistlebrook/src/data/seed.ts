// Everything Thistlebrook's demo starts from: one invented customer's
// accounts, card, payments and statements. The dates are fixed around the
// demo's own "today", December 16, 2026, so every load shows the same bank.
import type { CardDesign } from '../scenes/card-art';

export const TODAY = '2026-12-16';

/** A stream of numbers from 0 up to 1, the same for the same seed. */
export function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export type ControlId =
  'online' | 'abroad' | 'contactless' | 'atm' | 'advances';

export const CONTROLS: {
  id: ControlId;
  icon: string;
  title: string;
  text: string;
}[] = [
  {
    id: 'online',
    icon: 'globe',
    title: 'Online purchases',
    text: 'Shops on the web and in apps',
  },
  {
    id: 'abroad',
    icon: 'earth-europe',
    title: 'Purchases abroad',
    text: 'Charges in other countries',
  },
  {
    id: 'contactless',
    icon: 'wifi',
    title: 'Contactless',
    text: 'Tap to pay in shops',
  },
  {
    id: 'atm',
    icon: 'money-bill-1',
    title: 'Cash at ATMs',
    text: 'Withdrawals with your PIN',
  },
  {
    id: 'advances',
    icon: 'hand-holding-dollar',
    title: 'Cash advances',
    text: "Cash on the card's credit",
  },
];

export const CATEGORIES = [
  { id: 'groceries', name: 'Groceries', icon: 'basket-shopping' },
  { id: 'dining', name: 'Dining out', icon: 'utensils' },
  { id: 'transport', name: 'Getting around', icon: 'bus' },
  { id: 'fun', name: 'Fun', icon: 'film' },
  { id: 'bills', name: 'Bills', icon: 'bolt' },
  { id: 'shopping', name: 'Shopping', icon: 'bag-shopping' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export interface Limits {
  monthly: number;
  perPurchase: number;
  /** Cash a day at ATMs, in dollars. */
  cashDay: number;
  /** Categories the card turns down. */
  blocked: CategoryId[];
}

export interface TravelNotice {
  id: string;
  countries: string[];
  from: string;
  to: string;
}

export interface Replacement {
  reason: 'lost' | 'stolen' | 'damaged';
  speed: 'standard' | 'express';
  /** The new card's last four digits. */
  last4: string;
}

export interface AutopayState {
  on: boolean;
  amount: 'statement' | 'minimum' | 'fixed';
  fixed: number;
  /** The checking account, or a debit card added on the page. */
  from: 'checking' | 'debit';
  when: 'due' | 'early';
  /** The last four digits of an added debit card, a test number's. */
  debit: string | null;
}

/** What the mock keeps and a visitor can change. */
export interface BankState {
  frozen: boolean;
  design: CardDesign;
  /** The name on the card, when an application set one. */
  holder: string | null;
  last4: string;
  controls: Record<ControlId, boolean>;
  limits: Limits;
  /** The daily cash limit to go back to when cash at ATMs comes back on. */
  cashWhenOn: number;
  travel: TravelNotice[];
  replacement: Replacement | null;
  autopay: AutopayState;
  /** Points left to spend, and what's been redeemed. */
  points: number;
  redeemed: { how: string; points: number }[];
  /** What was paid on December's statement by hand, or null before that. */
  paid: number | null;
  /** The credit limit, and the one an approved application has on offer. */
  limit: number;
  offer: number | null;
}

export const seedState = (): BankState => ({
  frozen: false,
  design: 'night',
  holder: null,
  last4: '0001',
  controls: {
    online: true,
    abroad: true,
    contactless: true,
    atm: false,
    advances: false,
  },
  limits: { monthly: 3000, perPurchase: 1000, cashDay: 0, blocked: [] },
  cashWhenOn: 200,
  travel: [],
  replacement: null,
  autopay: {
    on: true,
    amount: 'statement',
    fixed: 200,
    from: 'checking',
    when: 'due',
    debit: null,
  },
  points: 4860,
  redeemed: [],
  paid: null,
  limit: 7000,
  offer: null,
});

export const CARD = {
  name: 'Everyday card',
  balance: 1286.4,
  minimum: 35,
  due: '2027-01-08',
  /** The virtual card: one of the demo's own test numbers. */
  virtual: { number: '0000 0000 0000 0002', expiry: '08/30', code: '000' },
};

export const ACCOUNTS = [
  {
    id: 'checking',
    name: 'Checking',
    last4: '0003',
    balance: 3482.16,
    change: 2650,
    note: 'payday yesterday',
    icon: 'building-columns',
  },
  {
    id: 'savings',
    name: 'Savings',
    last4: '0004',
    balance: 12904.55,
    change: 41.2,
    note: 'interest this month',
    icon: 'piggy-bank',
  },
] as const;

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Ninety days of both balances, with paydays and a transfer a month, ending
 * on what the accounts hold on the demo's today.
 */
export const BALANCES = (() => {
  const next = seeded(41);
  let checking = 4200;
  let savings = 11800;
  const days: { day: string; checking: number; savings: number }[] = [];
  for (let k = 0; k < 90; k++) {
    const date = new Date(Date.UTC(2026, 8, 18 + k));
    const dayOfMonth = date.getUTCDate();
    if (dayOfMonth === 1 || dayOfMonth === 15) checking += 2650;
    checking -= 104 + next() * 120;
    if (dayOfMonth === 12) {
      checking -= 400;
      savings += 400;
    }
    savings += savings * 0.000105;
    days.push({
      day: `${MONTHS[date.getUTCMonth()]} ${dayOfMonth}`,
      checking,
      savings,
    });
  }
  // The walk keeps its shape and moves to end on the accounts' balances.
  const last = days[days.length - 1];
  const moved = {
    checking: ACCOUNTS[0].balance - last.checking,
    savings: ACCOUNTS[1].balance - last.savings,
  };
  return days.map(({ day, checking, savings }) => ({
    day,
    checking: Math.round(checking + moved.checking),
    savings: Math.round(savings + moved.savings),
  }));
})();

/** Card spending by day of the week, the last twelve weeks. */
export const SPEND_GRID = (() => {
  const next = seeded(77);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weeks = Array.from({ length: 12 }, (_, week) => `W${39 + week}`);
  const rows = weeks.flatMap(week =>
    days.map((day, d) => ({
      week,
      day,
      spent: Math.round(
        (10 + next() * 70) * (d >= 4 ? 1.8 : 1) + (next() > 0.92 ? 180 : 0)
      ),
    }))
  );
  return { rows, days, weeks };
})();

export const BUDGETS: { id: CategoryId; spent: number; limit: number }[] = [
  { id: 'groceries', spent: 412, limit: 600 },
  { id: 'dining', spent: 238, limit: 250 },
  { id: 'transport', spent: 96, limit: 180 },
  { id: 'fun', spent: 164, limit: 150 },
  { id: 'bills', spent: 318, limit: 400 },
];

export interface Payment {
  id: string;
  title: string;
  category: string;
  icon: string;
  when: string;
  /** Where it landed: "Everyday ••0001", "Checking ••0003". */
  account: string;
  amount: number;
  /** A purchase on the card, as against a move between accounts. */
  card?: boolean;
}

export const ACTIVITY: Payment[] = [
  {
    id: 'p1',
    title: 'Marrow & Vine Market',
    category: 'Groceries',
    icon: 'basket-shopping',
    when: 'Today, 9:41',
    account: 'Everyday ••0001',
    amount: -64.18,
    card: true,
  },
  {
    id: 'p2',
    title: 'Tinplate Coffee',
    category: 'Dining',
    icon: 'mug-saucer',
    when: 'Today, 8:05',
    account: 'Everyday ••0001',
    amount: -5.4,
    card: true,
  },
  {
    id: 'p3',
    title: 'Payroll, Calder Street Design',
    category: 'Income',
    icon: 'building',
    when: 'Yesterday',
    account: 'Checking ••0003',
    amount: 2650,
  },
  {
    id: 'p4',
    title: 'Northwick Power & Light',
    category: 'Bills',
    icon: 'bolt',
    when: 'Dec 14',
    account: 'Autopay',
    amount: -92.6,
  },
  {
    id: 'p5',
    title: 'Cobble Lane Books',
    category: 'Shopping',
    icon: 'book-open',
    when: 'Dec 13',
    account: 'Everyday ••0001',
    amount: -31,
    card: true,
  },
  {
    id: 'p6',
    title: 'To Savings ••0004',
    category: 'Transfer',
    icon: 'piggy-bank',
    when: 'Dec 12',
    account: 'Checking ••0003',
    amount: -400,
  },
];

export const UPCOMING = [
  {
    date: '2026-12-18',
    title: 'Rent to Brannock Row Homes',
    amount: -1450,
    tag: 'Scheduled',
  },
  {
    date: '2026-12-22',
    title: 'Quarter Mile Gym',
    amount: -39,
    tag: 'Autopay',
  },
  {
    date: '2027-01-01',
    title: 'Payday, Calder Street Design',
    amount: 2650,
    tag: 'Expected',
  },
] as const;

/** December's statement by category, which adds up to its purchases. */
export const STATEMENT_SPEND = [
  { category: 'Groceries', amount: 412.3 },
  { category: 'Bills', amount: 318.1 },
  { category: 'Dining out', amount: 238.4 },
  { category: 'Fun', amount: 164 },
  { category: 'Shopping', amount: 95.6 },
  { category: 'Getting around', amount: 58 },
];

export const STATEMENTS = [
  {
    id: '2026-12',
    month: 'December 2026',
    period: 'Nov 9 to Dec 8',
    balance: 1286.4,
    paidOn: null,
  },
  {
    id: '2026-11',
    month: 'November 2026',
    period: 'Oct 9 to Nov 8',
    balance: 1104.22,
    paidOn: 'Dec 8',
  },
  {
    id: '2026-10',
    month: 'October 2026',
    period: 'Sep 9 to Oct 8',
    balance: 968.75,
    paidOn: 'Nov 8',
  },
  {
    id: '2026-09',
    month: 'September 2026',
    period: 'Aug 9 to Sep 8',
    balance: 1212.09,
    paidOn: 'Oct 8',
  },
  {
    id: '2026-08',
    month: 'August 2026',
    period: 'Jul 9 to Aug 8',
    balance: 877.3,
    paidOn: 'Sep 8',
  },
  {
    id: '2026-07',
    month: 'July 2026',
    period: 'Jun 9 to Jul 8',
    balance: 1041.6,
    paidOn: 'Aug 8',
  },
] as const;

export const REWARDS = {
  /** A dollar for every hundred points. */
  perDollar: 100,
  nextAt: 6000,
  earnedYear: 312.4,
  change: 18,
  months: [
    { month: 'Jul', points: 520 },
    { month: 'Aug', points: 610 },
    { month: 'Sep', points: 480 },
    { month: 'Oct', points: 700 },
    { month: 'Nov', points: 820 },
    { month: 'Dec', points: 560 },
  ],
  /** This year's rewards by where they were earned, in dollars. */
  sources: [
    { category: 'Groceries', earned: 142 },
    { category: 'Dining out', earned: 61.2 },
    { category: 'Bills', earned: 48.8 },
    { category: 'Shopping', earned: 36.4 },
    { category: 'Everything else', earned: 24 },
  ],
  /** Rewards earned so far, month by month this year, in dollars. */
  trend: [18, 39, 61, 88, 109, 131, 157, 188, 212, 247, 288, 312.4],
};

/** The cards Thistlebrook offers, on its public pages. */
export const LINEUP: {
  id: string;
  name: string;
  design: CardDesign;
  pitch: string;
  points: string[];
  fee: number;
  rewards: string;
  foreign: string;
  best: string;
  apr: string;
  popular?: boolean;
}[] = [
  {
    id: 'everyday',
    name: 'Everyday card',
    design: 'night',
    pitch: '2% back on everything, 3% on groceries.',
    points: [
      'No annual fee',
      'Cash back as a statement credit or into savings',
      "A virtual card the moment you're approved",
    ],
    fee: 0,
    rewards: '2% back, 3% on groceries',
    foreign: '3%',
    best: 'Everyday spending',
    apr: '21.49%',
    popular: true,
  },
  {
    id: 'travel',
    name: 'Travel card',
    design: 'dawn',
    pitch: '3 points a dollar on trips and dining.',
    points: [
      'No foreign transaction fees',
      'Travel notices in two taps',
      'Points worth more on trips',
    ],
    fee: 95,
    rewards: '3 points on trips and dining',
    foreign: 'None',
    best: 'Travel',
    apr: '23.24%',
  },
  {
    id: 'starter',
    name: 'Starter card',
    design: 'fern',
    pitch: 'Build credit with a limit you set.',
    points: [
      'Your deposit sets the limit',
      'Graduate to Everyday in 8 months',
      'Spending limits by category',
    ],
    fee: 0,
    rewards: '1% back',
    foreign: '3%',
    best: 'Building credit',
    apr: '26.99%',
  },
];

/** The demo's terms, invented, on the card page and in the application. */
export const TERMS: [string, string][] = [
  ['Purchase APR', '21.49%, variable'],
  ['Cash advance APR', '28.99%, variable'],
  ['Annual fee', '$0'],
  ['Foreign transaction fee', '3% of each purchase'],
  ['Late payment fee', 'Up to $35'],
  ['Grace period', '25 days after the statement'],
];
