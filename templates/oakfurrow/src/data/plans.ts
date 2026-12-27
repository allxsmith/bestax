// What Oakfurrow's three plans hold. The mock keeps an account to them, so the
// pricing page promises nothing the app doesn't do.
import type { CompareGroup, Plan } from '../blocks/pricing';

export type PlanId = 'sapling' | 'grove' | 'orchard';

export interface BrokerPlan extends Plan {
  id: PlanId;
  /** The most watchlists it keeps, and orders it lets wait. */
  lists: number;
  orders: number;
}

const ANY = Infinity;

export const PLANS: BrokerPlan[] = [
  {
    id: 'sapling',
    name: 'Sapling',
    icon: 'seedling',
    price: 0,
    blurb: 'Everything you need to start.',
    lists: 1,
    orders: 1,
    features: [
      'Stocks and funds, no fee',
      'The card, 1.5% back in shares',
      'One watchlist',
      'One order waiting for its price',
    ],
  },
  {
    id: 'grove',
    name: 'Grove',
    icon: 'tree',
    price: 5,
    blurb: 'For watching more, more closely.',
    popular: true,
    lists: 5,
    orders: 10,
    features: [
      'All of Sapling',
      'Five watchlists',
      'Ten orders waiting at once',
    ],
  },
  {
    id: 'orchard',
    name: 'Orchard',
    icon: 'apple-whole',
    price: 12,
    blurb: 'For the ones who practice daily.',
    lists: ANY,
    orders: ANY,
    features: [
      'All of Grove',
      'As many watchlists as you like',
      'As many waiting orders as you like',
    ],
  },
];

export const planOf = (id: string | undefined) =>
  PLANS.find(plan => plan.id === id);

/** "one watchlist", "5 watchlists", or "any number of watchlists". */
export const writeRoom = (most: number, thing: string) =>
  most === ANY
    ? `any number of ${thing}s`
    : most === 1
      ? `one ${thing}`
      : `${most} ${thing}s`;

const cell = (most: number) => (most === ANY ? 'Any number' : String(most));

export const COMPARE: CompareGroup[] = [
  {
    icon: 'chart-line',
    title: 'Trading',
    rows: [
      { label: 'Fee on a trade', values: PLANS.map(() => '$0') },
      { label: 'Parts of a share', values: PLANS.map(() => true) },
      {
        label: 'Orders waiting for a price',
        values: PLANS.map(({ orders }) => cell(orders)),
      },
    ],
  },
  {
    icon: 'star',
    title: 'Watching',
    rows: [
      {
        label: 'Watchlists',
        values: PLANS.map(({ lists }) => cell(lists)),
      },
      { label: 'Stocks in a list', values: PLANS.map(() => 'Any number') },
    ],
  },
  {
    icon: 'credit-card',
    title: 'The card',
    rows: [
      { label: 'Back in shares', values: PLANS.map(() => '1.5%') },
      { label: 'Yearly fee', values: PLANS.map(() => '$0') },
    ],
  },
];
