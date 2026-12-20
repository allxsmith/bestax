// Tidewell's sales API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does. Every figure follows a scope: the period and the
// territory the page's heading picks, in its address.
import { get, post } from './blocks/auth-kit';
import { TERRITORIES } from './data/seed';
import type { Deal, Industry, Period, Source, Stage } from './data/seed';

export type { Deal, Industry, Period, Source, Stage };

export type Tone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface Scope {
  period: Period;
  /** A territory's id, or `all`. */
  territory: string;
}

/** The dates a scope covers, said for its heading. */
export interface Range {
  label: string;
  tag: string;
}

export interface Totals {
  target: number;
  /** Booked so far. */
  closed: number;
  /** Where the reps' calls say the period lands, and what could land on top. */
  commit: number;
  best: number;
  /** Booked by the same point last year. */
  lastYear: number;
  /** Where booking at an even pace to the target would stand today. */
  pace: number;
}

/** A point of the cumulative bookings line: booked to date, last year's, and the forecast's range after today. */
export interface Bucket {
  label: string;
  booked: number | null;
  lastYear: number;
  forecast: number | null;
  low: number | null;
  high: number | null;
}

export interface Win {
  id: string;
  company: string;
  product: string;
  owner: string;
  amount: number;
  when: string;
}

export interface RepStat {
  id: string;
  name: string;
  title: string;
  territory: string;
  booked: number;
  quota: number;
  /** Booked against quota, in percent. */
  attainment: number;
  /** Null where nothing closed in the period, and the same for the two after it with no wins. */
  winRate: number | null;
  won: number;
  avgDeal: number | null;
  cycle: number | null;
  pipeline: number;
  /** Booked week by week, the last twelve weeks, for a sparkline. */
  trend: number[];
}

export interface Overview {
  range: Range;
  totals: Totals;
  buckets: Bucket[];
  kpis: {
    winRate: number | null;
    winRateChange: number;
    avgDeal: number | null;
    avgDealChange: number;
    cycle: number | null;
    cycleChange: number;
    /** Open pipeline over what's left to book, or null once the target is met. */
    coverage: number | null;
    coverageChange: number;
  };
  funnel: { stage: string; count: number }[];
  territories: { id: string; name: string; attainment: number }[];
  leaders: RepStat[];
  wins: Win[];
  /** Deals at negotiation, which the live clock closes one by one in the demo. */
  upcoming: Win[];
}

export interface Pipeline {
  range: Range;
  kpis: {
    open: number;
    openCount: number;
    weighted: number;
    created: number;
    createdCount: number;
    avgAge: number;
  };
  flow: {
    nodes: { name: string }[];
    links: { source: number; target: number; value: number }[];
  };
  sources: ({ label: string } & Record<Source, number>)[];
  aging: { stage: string; bucket: string; count: number }[];
  ages: string[];
  late: { count: number; amount: number };
  stalled: Deal[];
}

export interface RepsData {
  range: Range;
  team: { booked: number; quota: number; atQuota: number; ramping: number };
  reps: RepStat[];
}

export interface Activity {
  id: string;
  icon: string;
  color: Tone;
  text: string;
  detail: string;
  when: string;
}

export interface RepDetail {
  range: Range;
  rep: RepStat & { email: string; since: string; ramping: boolean };
  team: { winRate: number; avgDeal: number; cycle: number };
  skills: { skill: string; rep: number; team: number }[];
  monthly: { month: string; booked: number; quota: number }[];
  deals: Deal[];
  activity: Activity[];
}

export interface TerritoryStat {
  id: string;
  name: string;
  accounts: number;
  growth: number;
  booked: number;
  target: number;
  attainment: number;
  reps: { id: string; name: string }[];
}

export interface TerritoriesData {
  range: Range;
  territories: TerritoryStat[];
  industries: {
    name: Industry;
    value: number;
    children: { name: string; value: number }[];
  }[];
}

export interface CallRow {
  id: string;
  name: string;
  quota: number;
  closed: number;
  commit: number;
  best: number;
  sent: string | null;
}

export interface ForecastData {
  range: Range;
  totals: Totals;
  history: { week: string; commit: number; best: number }[];
  outlook: {
    quarter: string;
    booked?: number;
    forecast?: number;
    low50?: number;
    high50?: number;
    low90?: number;
    high90?: number;
  }[];
  calls: CallRow[];
  submitted: string | null;
  /**
   * The reps across the whole team whose call isn't in yet, whatever
   * territory the page shows, since the team's call goes up as one.
   */
  waiting: string[];
}

export interface Notice {
  id: string;
  icon: string;
  color: Tone;
  text: string;
  minutes: number;
  unread?: boolean;
}

export interface Layout {
  counts: { open: number; reps: number; territories: number };
  territories: { id: string; name: string }[];
  reps: { id: string; name: string }[];
  deals: { id: string; company: string; stage: Stage }[];
  notices: Notice[];
}

const query = (scope: Scope) =>
  `?period=${scope.period}&territory=${encodeURIComponent(scope.territory)}`;

export const salesApi = {
  layout: () => get<Layout>('/api/sales/layout'),
  overview: (scope: Scope) =>
    get<Overview>(`/api/sales/overview${query(scope)}`),
  pipeline: (scope: Scope) =>
    get<Pipeline>(`/api/sales/pipeline${query(scope)}`),
  deals: () => get<{ deals: Deal[] }>('/api/sales/deals'),
  addDeal: (deal: {
    company: string;
    product: string;
    owner: string;
    stage: Stage;
    amount: number;
    close: string;
  }) => post<{ deal: Deal }>('/api/sales/deals', deal),
  reps: (scope: Scope) => get<RepsData>(`/api/sales/reps${query(scope)}`),
  rep: (id: string, scope: Scope) =>
    get<RepDetail>(`/api/sales/reps/${encodeURIComponent(id)}${query(scope)}`),
  territories: (scope: Scope) =>
    get<TerritoriesData>(`/api/sales/territories${query(scope)}`),
  forecast: (scope: Scope) =>
    get<ForecastData>(`/api/sales/forecast${query(scope)}`),
  saveCall: (rep: string, call: { commit: number; best: number }) =>
    post<{ ok: true }>('/api/sales/forecast/calls', { rep, ...call }),
  submit: () => post<{ submitted: string }>('/api/sales/forecast/submit'),
  resetData: () => post<{ ok: true }>('/api/demo-data/reset'),
};

/** The period and territory in an address, with the defaults when it names none. */
export function scopeOf(url: string | URL): Scope {
  const query = String(url).split('?')[1]?.split('#')[0] ?? '';
  const params = new URLSearchParams(query);
  const period = params.get('period');
  return {
    period:
      period === 'month' || period === 'year' ? period : ('quarter' as Period),
    // A territory the address names that isn't one, from a stale link, say,
    // shows them all.
    territory: TERRITORIES.some(t => t.id === params.get('territory'))
      ? params.get('territory')!
      : 'all',
  };
}

/** Dollars as a person reads them on a dashboard: $4.86M, $812K. */
export const money = (amount: number, digits = 2) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: digits,
  }).format(amount);

/** Dollars to the dollar: $148,000. */
export const dollars = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);

/** A YYYY-MM-DD day as "Dec 19". */
export const shortDay = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** Minutes ago, as a person says it. */
export function ago(minutes: number) {
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  if (minutes < 60 * 48) return 'Yesterday';
  return `${Math.round(minutes / 60 / 24)} days ago`;
}
