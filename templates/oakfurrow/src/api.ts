// Oakfurrow's API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does.
import { get, post } from './blocks/auth-kit';
import type { BrokerState, Holding, Reward, Side, Trade } from './data/seed';

export type { BrokerState, Holding, Reward, Side, Trade };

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

export const brokerApi = {
  account: () => get<BrokerState>('/api/broker/account'),
  card: () => get<CardData>('/api/broker/card'),
  trade: (order: OrderRequest) =>
    post<{ trade: Trade }>('/api/broker/trades', order),
  watch: (symbol: string, on: boolean) =>
    post<{ ok: true }>('/api/broker/watch', { symbol, on }),
  freeze: (frozen: boolean) =>
    post<{ ok: true }>('/api/broker/card/freeze', { frozen }),
  rewardsBuy: (symbol: string) =>
    post<{ ok: true }>('/api/broker/card/rewards', { symbol }),
  reset: () => post<{ ok: true }>('/api/demo-data/reset'),
};
