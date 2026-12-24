// The dashboard's rows and the panels in each, by the ids their DashRow and
// DashPanel take: what the column links to, counts and searches.
import type { FrameRow } from './blocks/dashboard-frame';

export const ROWS = [
  {
    id: 'today',
    title: 'Today',
    icon: 'sun',
    panels: [
      { id: 'orders', title: 'Orders' },
      { id: 'revenue', title: 'Revenue' },
      { id: 'conversion', title: 'Conversion' },
      { id: 'average', title: 'Average order' },
      { id: 'payments', title: 'Cards' },
      { id: 'shoppers', title: 'Shoppers' },
      { id: 'orders-hour', title: 'Orders an hour, and a day before' },
      { id: 'channels', title: 'Revenue by channel' },
    ],
  },
  {
    id: 'checkout',
    title: 'Checkout',
    icon: 'credit-card',
    panels: [
      { id: 'steps', title: 'Where checkouts stop' },
      { id: 'alerts', title: 'Alerts' },
    ],
  },
  {
    id: 'products',
    title: 'Products',
    icon: 'box',
    panels: [
      { id: 'selling', title: 'Best sellers' },
      { id: 'stock', title: 'Left in stock' },
    ],
  },
] as const satisfies readonly FrameRow[];

export type RowId = (typeof ROWS)[number]['id'];

/** What a DashRow takes from its entry here. */
export function rowProps(id: RowId) {
  const row = ROWS.find(other => other.id === id) as (typeof ROWS)[number];
  return { id, title: row.title, count: row.panels.length };
}
