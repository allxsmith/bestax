// Comettrail's API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does.
import { get, post } from './blocks/auth-kit';
import type { CardNumber, TravelNotice } from './blocks/card-dialogs';
import type {
  CardLimits,
  Cashback,
  ExchangeState,
  Order,
  Place,
  Side,
} from './data/seed';

export type { Cashback, ExchangeState, Order, Side };

export interface CardData {
  state: ExchangeState;
  /** The share of a purchase paid back, in percent. */
  rate: number;
  spent: number;
  cashback: Cashback[];
}

export interface DepositRequest {
  /** A coin's symbol, or DDLR. */
  symbol: string;
  /** Demo dollars to bring. A coin brings its own set amount. */
  amount?: number;
  /** The coin's price as the page shows it. */
  price?: number;
}

export interface WithdrawRequest {
  symbol: string;
  amount: number;
  to: string;
  /** The coin's price as the page shows it. */
  price: number;
}

export interface OrderRequest {
  symbol: string;
  side: Side;
  type: Order['type'];
  amount: number;
  /** The limit asked for, or the market's price for a market order. */
  price: number;
  /** The market's price as the page shows it: the clock runs in the page. */
  market: number;
}

export const exchangeApi = {
  account: () => get<ExchangeState>('/api/exchange/account'),
  card: () => get<CardData>('/api/exchange/card'),
  place: (order: OrderRequest) =>
    post<{ order: Order }>('/api/exchange/orders', order),
  cancel: (id: string) => post<{ ok: true }>('/api/exchange/cancel', { id }),
  fill: (id: string) => post<{ ok: true }>('/api/exchange/fill', { id }),
  watch: (symbol: string, on: boolean) =>
    post<{ ok: true }>('/api/exchange/watch', { symbol, on }),
  freeze: (frozen: boolean) =>
    post<{ ok: true }>('/api/exchange/card/freeze', { frozen }),
  limits: (limits: CardLimits) =>
    post<{ ok: true }>('/api/exchange/card/limits', limits),
  works: (place: Place, on: boolean) =>
    post<{ ok: true }>('/api/exchange/card/works', { place, on }),
  replace: (order: { reason: string; speed: string }) =>
    post<{ ok: true }>('/api/exchange/card/replace', order),
  /** The virtual card's number, which asks for a fresh check first. */
  reveal: () => post<CardNumber>('/api/exchange/card/number', {}),
  travel: (notice: TravelNotice) =>
    post<{ ok: true }>('/api/exchange/card/travel', notice),
  stayHome: () => post<{ ok: true }>('/api/exchange/card/travel/remove', {}),
  cashbackIn: (symbol: string) =>
    post<{ ok: true }>('/api/exchange/card/cashback', { symbol }),
  deposit: (move: DepositRequest) =>
    post<{ ok: true }>('/api/exchange/deposit', move),
  /** Sends it, and gives back the account as it then stands. */
  withdraw: (move: WithdrawRequest) =>
    post<ExchangeState>('/api/exchange/withdraw', move),
  apply: (application: {
    card: string;
    coin: string;
    name: string;
    agreed: boolean;
  }) => post<{ reference: string }>('/api/exchange/apply', application),
  reset: () => post<{ ok: true }>('/api/demo-data/reset'),
};
