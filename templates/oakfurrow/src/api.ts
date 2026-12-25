// Oakfurrow's API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does.
import { get, post } from './blocks/auth-kit';
import type { CardNumber, TravelNotice } from './blocks/card-dialogs';
import type { PlanId } from './data/plans';
import type { TaxYear } from './data/tax';
import type {
  BrokerState,
  CardState,
  Holding,
  Reward,
  Side,
  Trade,
  Transfer,
  WaitingOrder,
  Watchlist,
} from './data/seed';

export type {
  BrokerState,
  Holding,
  Reward,
  Side,
  Trade,
  WaitingOrder,
  Watchlist,
};

export interface CardData {
  state: BrokerState;
  /** The share of a purchase given back, in percent. */
  rate: number;
  spent: number;
  rewards: Reward[];
}

export interface OrderRequest {
  symbol: string;
  side: Side;
  shares: number;
  /** The price as the page shows it: the clock runs in the page. */
  price: number;
}

export interface WaitRequest extends OrderRequest {
  /** The price it waits for. */
  limit: number;
}

export const brokerApi = {
  account: () => get<BrokerState>('/api/broker/account'),
  card: () => get<CardData>('/api/broker/card'),
  trade: (order: OrderRequest) =>
    post<{ trade: Trade }>('/api/broker/trades', order),
  wait: (order: WaitRequest) =>
    post<{ order: WaitingOrder }>('/api/broker/waiting', order),
  cancelOrder: (id: string) =>
    post<{ ok: true }>('/api/broker/waiting/cancel', { id }),
  /** Fills a waiting order, once the page's clock has got to its price. */
  fill: (id: string, price: number) =>
    post<{ trade: Trade }>('/api/broker/waiting/fill', { id, price }),
  watch: (list: string, symbol: string, on: boolean) =>
    post<{ ok: true }>('/api/broker/lists/watch', { list, symbol, on }),
  addList: (name: string) =>
    post<{ list: Watchlist }>('/api/broker/lists', { name }),
  renameList: (id: string, name: string) =>
    post<{ ok: true }>('/api/broker/lists/rename', { id, name }),
  deleteList: (id: string) =>
    post<{ ok: true }>('/api/broker/lists/delete', { id }),
  move: (transfer: Pick<Transfer, 'way' | 'amount'>) =>
    post<{ ok: true }>('/api/broker/transfers', transfer),
  /** Sets the transfer that moves in each month, in place of any there is. */
  moveMonthly: (monthly: { amount: number; day: number }) =>
    post<{ ok: true }>('/api/broker/transfers/monthly', monthly),
  stopMonthly: () => post<{ ok: true }>('/api/broker/transfers/stop'),
  tax: () => get<{ years: TaxYear[] }>('/api/broker/tax'),
  /** Opens a new account, which takes the place of the one the demo has. */
  open: (account: { plan: PlanId; deposit: number; rewardsBuy: string }) =>
    post<{ ok: true }>('/api/broker/open', account),
  setPlan: (plan: PlanId) => post<{ ok: true }>('/api/broker/plan', { plan }),
  freeze: (frozen: boolean) =>
    post<{ ok: true }>('/api/broker/card/freeze', { frozen }),
  setLimits: (limits: CardState['limits']) =>
    post<{ ok: true }>('/api/broker/card/limits', limits),
  /** Orders a new card. A lost or stolen one's number stops at once. */
  replaceCard: (order: { reason: 'lost' | 'stolen' | 'damaged' }) =>
    post<{ ok: true }>('/api/broker/card/replace', order),
  /** The virtual card's number, for a visitor who has just said who they are. */
  reveal: () => post<CardNumber>('/api/broker/card/number'),
  travel: (notice: TravelNotice) =>
    post<{ ok: true }>('/api/broker/card/travel', notice),
  stayHome: () => post<{ ok: true }>('/api/broker/card/travel/remove'),
  rewardsBuy: (symbol: string) =>
    post<{ ok: true }>('/api/broker/card/rewards', { symbol }),
  reset: () => post<{ ok: true }>('/api/demo-data/reset'),
};
