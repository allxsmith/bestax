// Thistlebrook's banking API, as the pages call it: plain fetches through
// the auth kit's client, which the mock answers in the browser (src/mocks/)
// until a real backend does.
import { get, post } from './blocks/auth-kit';
import type { CardDesign } from './scenes/card-art';
import type {
  AutopayState,
  BankState,
  CategoryId,
  ControlId,
  Limits,
  Payment,
  Replacement,
  TravelNotice,
} from './data/seed';
import type { NextPayment } from './data/autopay';

export type {
  AutopayState,
  BankState,
  CategoryId,
  ControlId,
  Limits,
  Payment,
  Replacement,
  TravelNotice,
};

/** The card as a page shows it: what's kept, and the figures beside it. */
export interface Card extends BankState {
  name: string;
  balance: number;
  limit: number;
  available: number;
  minimum: number;
  due: string;
  /** Spent this month, against the monthly limit. */
  spent: number;
  /** What autopay pays next, if anything. */
  next: NextPayment | null;
}

export interface Account {
  id: string;
  name: string;
  last4: string;
  balance: number;
  change: number;
  note: string;
  icon: string;
  trend: number[];
}

export interface Overview {
  accounts: Account[];
  card: Card;
  cardTrend: number[];
  creditTrend: number[];
  balances: { day: string; checking: number; savings: number }[];
  spend: {
    rows: { week: string; day: string; spent: number }[];
    days: string[];
    weeks: string[];
  };
  budgets: {
    id: CategoryId;
    name: string;
    icon: string;
    spent: number;
    limit: number;
  }[];
  activity: Payment[];
  upcoming: { date: string; title: string; amount: number; tag: string }[];
}

export interface CardsData {
  card: Card;
  purchases: Payment[];
  /** This month's card spending by category, in dollars. */
  spending: { category: string; amount: number }[];
  rewards: { points: number; worth: number };
}

export interface RewardsData {
  points: number;
  worth: number;
  nextAt: number;
  earnedYear: number;
  change: number;
  months: { month: string; points: number }[];
  sources: { category: string; earned: number }[];
  trend: number[];
  redeemed: { how: string; points: number }[];
  balance: number;
}

export interface Statement {
  id: string;
  month: string;
  period: string;
  balance: number;
  paidOn: string | null;
}

export interface StatementsData {
  current: Statement & {
    minimum: number;
    due: string;
    previous: number;
    payments: number;
    purchases: number;
  };
  spend: { category: string; amount: number }[];
  statements: Statement[];
  /** What autopay pays next, if anything. */
  next: NextPayment | null;
  /** Whether autopay is on, with or without anything left to pay. */
  autopay: boolean;
}

export interface AutopayData {
  autopay: AutopayState;
  /** The card's credit limit, the most a set amount can be. */
  limit: number;
  balance: number;
  minimum: number;
  due: string;
  checking: { last4: string; balance: number };
  past: { date: string; amount: number }[];
}

export interface Layout {
  cards: number;
  frozen: boolean;
  payees: { id: string; title: string }[];
  notices: {
    id: string;
    icon: string;
    color: 'primary' | 'info' | 'success' | 'warning' | 'danger';
    text: string;
    when: string;
    unread?: boolean;
  }[];
}

export type Decision = 'approved' | 'review' | 'declined';

export interface Application {
  decision: Decision;
  /** The credit limit an approval comes with. */
  limit?: number;
  /** Why not, for a decline. */
  reasons?: string[];
  reference: string;
}

export const bankApi = {
  layout: () => get<Layout>('/api/bank/layout'),
  overview: () => get<Overview>('/api/bank/overview'),
  cards: () => get<CardsData>('/api/bank/card'),
  freeze: (frozen: boolean) =>
    post<{ card: Card }>('/api/bank/card/freeze', { frozen }),
  setControl: (id: ControlId, on: boolean) =>
    post<{ card: Card }>('/api/bank/card/controls', { id, on }),
  setLimits: (limits: Limits) =>
    post<{ card: Card }>('/api/bank/card/limits', limits),
  addTravel: (notice: Omit<TravelNotice, 'id'>) =>
    post<{ card: Card }>('/api/bank/card/travel', notice),
  replace: (order: Omit<Replacement, 'last4'>) =>
    post<{ card: Card }>('/api/bank/card/replace', order),
  /** The virtual card's number, which asks for a fresh check first. */
  reveal: () =>
    post<{ number: string; expiry: string; code: string }>(
      '/api/bank/card/number'
    ),
  rewards: () => get<RewardsData>('/api/bank/rewards'),
  redeem: (how: string) =>
    post<{ redeemed: number; worth: number }>('/api/bank/rewards/redeem', {
      how,
    }),
  statements: () => get<StatementsData>('/api/bank/statements'),
  pay: () => post<{ paid: number }>('/api/bank/statements/pay'),
  autopay: () => get<AutopayData>('/api/bank/autopay'),
  saveAutopay: (autopay: Omit<AutopayState, 'debit'>) =>
    post<{ autopay: AutopayState }>('/api/bank/autopay', autopay),
  addDebit: (card: { number: string; expiry: string; code: string }) =>
    post<{ autopay: AutopayState }>('/api/bank/autopay/debit-card', card),
  /** The application's mock decision, from the income it gives. */
  decide: (application: { name: string; income: number }) =>
    post<Application>('/api/bank/applications', application),
  /** The design and the name an approved application picked for the card. */
  issue: (card: { design: CardDesign; holder: string }) =>
    post<{ ok: true }>('/api/bank/applications/card', card),
  resetData: () => post<{ ok: true }>('/api/demo-data/reset'),
};
