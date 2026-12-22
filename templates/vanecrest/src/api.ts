// Vanecrest's API, as the pages call it: plain fetches through the auth kit's
// client, which the mock answers in the browser (src/mocks/) until a real
// backend does. Everything in it is play money.
import { del, get, post } from './blocks/auth-kit';
import type { Account, Entry, OpenOrder } from './data/account.ts';
import type { OrderRequest } from './data/orders.ts';

/** What placing an order did: it filled, or it waits for its price. */
export interface Placed {
  entry?: Entry;
  order?: OpenOrder;
}

export const marketApi = {
  /** The signed-in person's account, or null for a visitor. */
  account: () => get<{ account: Account | null }>('/api/markets/account'),
  place: (order: OrderRequest) => post<Placed>('/api/markets/orders', order),
  /** Fills an open order whose price has come. */
  fill: (id: string, tick: number) =>
    post<{ ok: true }>(`/api/markets/orders/${id}/fill`, { tick }),
  cancel: (id: string) => del<{ ok: true }>(`/api/markets/orders/${id}`),
  /** Claims what one resolved market paid, or what all of them did. */
  claim: (market?: string) =>
    post<{ cents: number }>('/api/markets/claims', { market }),
  watch: (market: string, on: boolean) =>
    post<{ ok: true }>('/api/markets/watched', { market, on }),
  comment: (market: string, text: string) =>
    post<{ ok: true }>('/api/markets/comments', { market, text }),
  /** Puts the demo back as it was, or starts over with nothing but cash. */
  reset: (empty = false) => post<{ ok: true }>('/api/markets/reset', { empty }),
};
