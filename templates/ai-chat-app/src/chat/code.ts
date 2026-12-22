// The code in the demo's chats: the versions of each file a reply changed,
// for the side panel and the code blocks. All of it is made up for the demo.

export const GROUP_BEFORE = `import { formatDay } from './formatDay';
import type { DaySummary, Order } from './types';

export function groupOrdersByDay(orders: Order[]): DaySummary[] {
  const days: DaySummary[] = [];
  for (const order of orders) {
    const day = formatDay(order.placedAt, order.timeZone);
    let summary = days.find(d => d.day === day);
    if (!summary) {
      summary = { day, count: 0, totalCents: 0 };
      days.push(summary);
    }
    summary.count += 1;
    summary.totalCents += order.totalCents;
  }
  return days.sort((a, b) => a.day.localeCompare(b.day));
}
`;

export const GROUP_AFTER = `import { formatDay } from './formatDay';
import type { DaySummary, Order } from './types';

export function groupOrdersByDay(orders: Order[]): DaySummary[] {
  const byDay = new Map<string, DaySummary>();
  for (const order of orders) {
    const day = formatDay(order.placedAt, order.timeZone);
    const summary = byDay.get(day) ?? { day, count: 0, totalCents: 0 };
    summary.count += 1;
    summary.totalCents += order.totalCents;
    byDay.set(day, summary);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}
`;

export const TABLE_FIX = `export function OrdersTable() {
  const { data, error, isLoading } = useOrders();
  if (isLoading) return <TableSkeleton rows={8} />;
  if (error) return <ErrorPanel error={error} />;
  return (
    <Table>
      {data.orders.map(order => (
        <OrderRow key={order.id} order={order} />
      ))}
    </Table>
  );
}
`;

export const METER = `import { Box, Button, Icon, Progress, Tag } from '@allxsmith/bestax-bulma';

export interface UsageMeterProps {
  plan: string;
  billing: string;
  used: number;
  seats: number;
  onAddSeats?: () => void;
}

/** A plan's seats: how many are used, amber past 90%, with a way to add more. */
export function UsageMeter({ plan, billing, used, seats, onAddSeats }: UsageMeterProps) {
  const share = Math.round((used / seats) * 100);
  const tight = share >= 90;
  return (
    <Box>
      <Tag>{billing}</Tag>
      <strong>{plan}</strong>
      <p>
        {used} of {seats} seats used
      </p>
      <Progress value={share} max={100} color={tight ? 'warning' : 'primary'} />
      {tight ? (
        <Button size="small" color="primary" onClick={onAddSeats}>
          <Icon name="plus" />
          <span>Add seats</span>
        </Button>
      ) : (
        <span>{seats - used} seats left</span>
      )}
    </Box>
  );
}
`;

export const METER_TEST = `import { renderToStaticMarkup } from 'react-dom/server';
import { UsageMeter } from './UsageMeter';

it('turns amber and offers seats past 90%', () => {
  const html = renderToStaticMarkup(
    <UsageMeter plan="Team" billing="Yearly" used={18} seats={20} />
  );
  expect(html).toContain('is-warning');
  expect(html).toContain('Add seats');
});

it('counts the seats left under 90%', () => {
  const html = renderToStaticMarkup(
    <UsageMeter plan="Starter" billing="Monthly" used={4} seats={10} />
  );
  expect(html).toContain('6 seats left');
});
`;

export const SEND_BEFORE = `import type { Webhook } from './types';

export async function sendWebhook(hook: Webhook, body: string) {
  const response = await fetch(hook.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });
  return response.ok;
}
`;

export const SEND_AFTER = `import { backoff, shouldRetry } from './backoff';
import type { Webhook } from './types';

export async function sendWebhook(hook: Webhook, body: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(hook.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    if (response.ok) return true;
    if (!shouldRetry(response.status)) return false;
    await backoff(attempt);
  }
  return false;
}
`;

export const BACKOFF = `/** Waits 1, 2, 4, 8 and 16 seconds, plus up to 250 ms of jitter. */
export function backoff(attempt: number) {
  const wait = 1000 * 2 ** attempt + Math.random() * 250;
  return new Promise(resolve => setTimeout(resolve, wait));
}

/** A 4xx won't change on a retry, except 429, which asks for one. */
export function shouldRetry(status: number) {
  return status === 429 || status >= 500;
}
`;

export const TOTALS_BEFORE = `export function sumOrderTotals(orders: Order[]) {
  let total = 0;
  let count = 0;
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].status !== 'cancelled') {
      total = total + orders[i].totalCents;
      count = count + 1;
    }
  }
  return { total: total, count: count };
}
`;

export const TOTALS_AFTER = `export function sumOrderTotals(orders: Order[]) {
  const counted = orders.filter(order => order.status !== 'cancelled');
  return {
    total: counted.reduce((sum, order) => sum + order.totalCents, 0),
    count: counted.length,
  };
}
`;

export const BADGE = `import { Icon, Tag } from '@allxsmith/bestax-bulma';

const LOOK = {
  placed: { color: 'info', icon: 'receipt', label: 'Placed' },
  packed: { color: 'warning', icon: 'box', label: 'Packed' },
  shipped: { color: 'primary', icon: 'truck', label: 'Shipped' },
  delivered: { color: 'success', icon: 'circle-check', label: 'Delivered' },
} as const;

/** An order's status as a soft, rounded Tag with its icon. */
export function StatusBadge({ status }: { status: keyof typeof LOOK }) {
  const look = LOOK[status];
  return (
    <Tag color={look.color} isLight isRounded>
      <Icon name={look.icon} />
      <span>{look.label}</span>
    </Tag>
  );
}
`;

export const CSV_TEST = `import { parseCsv } from './parseCsv';

it('splits rows and cells', () => {
  expect(parseCsv('a,b\\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
});

it('keeps a comma inside quotes', () => {
  expect(parseCsv('"Oslo, NO",3')).toEqual([['Oslo, NO', '3']]);
});

it('reads a doubled quote as one', () => {
  expect(parseCsv('"say ""hi"""')).toEqual([['say "hi"']]);
});
`;
