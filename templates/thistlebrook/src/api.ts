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
import type { AccountId, Bill, Coming, Entry, Move, Payee } from './data/moves';
import type { AlertId, AlertRules, Notice, Way } from './data/alerts';
import type { Budget } from './data/plans';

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
export type { AccountId, Bill };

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

/** A category's budget this month, and how it stands. */
export interface BudgetLine extends Budget {
  name: string;
  icon: string;
  spent: number;
  /** What a full month came to lately, on average. */
  usual: number;
  status: 'fine' | 'near' | 'over';
}

export interface BudgetsData {
  /** The month's name, the days left, and the share of it that's gone. */
  month: string;
  daysLeft: number;
  gone: number;
  budgets: BudgetLine[];
  /** The categories without a budget. */
  free: Pick<BudgetLine, 'id' | 'name' | 'icon' | 'usual'>[];
  /** What the budgets' categories came to each month, this one last. */
  months: { month: string; spent: number }[];
  /** The alert for one that's nearly gone: its percent, and if it's on. */
  alert: { at: number; on: boolean };
}

export interface AlertsData {
  rules: AlertRules;
  notices: Notice[];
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
  budgets: BudgetLine[];
  activity: Payment[];
  upcoming: {
    id: string;
    date: string;
    title: string;
    amount: number;
    tag: string;
  }[];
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
  notices: Notice[];
}

/** One of the bank's two accounts, as a form offers it. */
export interface AccountChoice {
  id: AccountId;
  name: string;
  last4: string;
  balance: number;
}

export interface AccountData extends AccountChoice {
  /** What it pays a year, for savings. */
  apy: number | null;
  /** In and out since the month began. */
  cameIn: number;
  wentOut: number;
  /** What leaves before the next payday, if anything does. */
  leaving: { amount: number; by: string } | null;
  days: { day: string; balance: number }[];
  /** Newest first, each with the balance it left. */
  entries: (Entry & { balance: number })[];
}

export type NewMove = Omit<Move, 'id'> & { kind: 'account' | 'payee' };

export interface MoveData {
  accounts: AccountChoice[];
  payees: Payee[];
  coming: (Coming & { every: Move['every'] })[];
  sent: {
    id: string;
    date: string;
    title: string;
    icon: string;
    amount: number;
    note: string;
  }[];
}

/** A payment to a biller, on its day. */
export interface BillPayment {
  id: string;
  date: string;
  title: string;
  amount: number;
}

export interface BillsData {
  /** The demo's today, YYYY-MM-DD. */
  today: string;
  accounts: AccountChoice[];
  bills: Bill[];
  paid: BillPayment[];
  scheduled: (BillPayment & { biller: string })[];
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
  account: (id: AccountId) => get<AccountData>(`/api/bank/accounts/${id}`),
  moves: () => get<MoveData>('/api/bank/moves'),
  move: (move: NewMove) => post<{ move: Move }>('/api/bank/moves', move),
  cancelMove: (id: string) =>
    post<{ ok: true }>('/api/bank/moves/cancel', { id }),
  /** Someone new to pay, which asks for a fresh check first. */
  addPayee: (payee: { name: string; number: string }) =>
    post<{ payee: Payee }>('/api/bank/payees', payee),
  bills: () => get<BillsData>('/api/bank/bills'),
  payBill: (payment: {
    id: string;
    from: AccountId;
    amount: number;
    date: string;
    /** Whether the biller is on autopay after this. */
    autopay: boolean;
  }) => post<{ move: Move }>('/api/bank/bills/pay', payment),
  setBillAutopay: (id: string, on: boolean) =>
    post<{ ok: true }>('/api/bank/bills/autopay', { id, on }),
  addBiller: (biller: {
    name: string;
    number: string;
    amount: number;
    due: string;
  }) => post<{ biller: string }>('/api/bank/billers', biller),
  budgets: () => get<BudgetsData>('/api/bank/budgets'),
  setBudget: (budget: Budget) =>
    post<{ ok: true }>('/api/bank/budgets', budget),
  removeBudget: (id: CategoryId) =>
    post<{ ok: true }>('/api/bank/budgets/remove', { id }),
  alerts: () => get<AlertsData>('/api/bank/alerts'),
  setAlertWay: (change: { id: AlertId; way: Way; on: boolean }) =>
    post<{ ok: true }>('/api/bank/alerts/way', change),
  setAlertFigure: (change: { id: AlertId; at: number }) =>
    post<{ ok: true }>('/api/bank/alerts/figure', change),
  markRead: () => post<{ ok: true }>('/api/bank/alerts/read'),
  /** The application's mock decision, from the income it gives. */
  decide: (application: { name: string; income: number }) =>
    post<Application>('/api/bank/applications', application),
  /** The design and the name an approved application picked for the card. */
  issue: (card: { design: CardDesign; holder: string }) =>
    post<{ ok: true }>('/api/bank/applications/card', card),
  resetData: () => post<{ ok: true }>('/api/demo-data/reset'),
};
