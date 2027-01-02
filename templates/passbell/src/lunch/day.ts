// The day so far: what came in before the demo opened, with what has happened
// since.
import { itemOf } from './menu';
import { COINS } from './money';
import {
  EARLIER_CASH,
  EARLIER_HOURS,
  EARLIER_SOLD,
  EARLIER_WAITS,
  FIRST_ORDERS,
  FLOAT,
} from './opening';
import type { Order } from './schedule';
import type { Count, Till } from './till';

type Taken = Till['taken'];
const sum = (amounts: readonly number[]) =>
  amounts.reduce((all, each) => all + each, 0);

/** Money in, by the hour, the one it is now last. */
export function hoursOf(taken: Taken, now: number) {
  const hours = new Map(EARLIER_HOURS.map(({ hour, cents }) => [hour, cents]));
  const last = Math.floor(now / 60);
  for (let hour = EARLIER_HOURS[0]!.hour; hour <= last; hour += 1)
    hours.set(hour, hours.get(hour) ?? 0);
  for (const { at, cents } of taken) {
    const hour = Math.floor(at / 60);
    hours.set(hour, hours.get(hour)! + cents);
  }
  return [...hours].map(([hour, cents]) => ({ hour, cents }));
}
export const dayTotal = (taken: Taken) =>
  sum(EARLIER_HOURS.map(({ cents }) => cents)) +
  sum(taken.map(({ cents }) => cents));

const WERE_HERE = new Set(FIRST_ORDERS.map(({ no }) => no));

/** What sells, the most first. What was ordered already is in the count. */
export function soldOf(orders: readonly Order[], most = 5) {
  const counts = new Map(Object.entries(EARLIER_SOLD));
  for (const { no, lines } of orders)
    if (!WERE_HERE.has(no))
      for (const { item, count } of lines)
        counts.set(item, (counts.get(item) ?? 0) + count);
  return [...counts]
    .map(([item, count]) => ({ id: item, name: itemOf(item).name, count }))
    .sort((one, other) => other.count - one.count)
    .slice(0, most);
}

/** Minutes from the till to the table, by the quarter hour food came out in. */
export function waitsOf(orders: readonly Order[]) {
  const quarters = new Map(
    EARLIER_WAITS.map(({ quarter, ...rest }) => [quarter, rest])
  );
  for (const { sentAt, servedAt, no } of orders) {
    if (servedAt === undefined) continue;
    // Both that were served before the demo opened are in those already.
    if (
      WERE_HERE.has(no) &&
      FIRST_ORDERS.find(each => each.no === no)?.servedAt
    )
      continue;
    const quarter = Math.floor(servedAt / 15) * 15;
    const held = quarters.get(quarter) ?? { orders: 0, minutes: 0 };
    quarters.set(quarter, {
      orders: held.orders + 1,
      minutes: held.minutes + servedAt - sentAt,
    });
  }
  return [...quarters]
    .sort(([one], [other]) => one - other)
    .map(([quarter, held]) => ({
      quarter,
      minutes: Math.round(held.minutes / held.orders),
    }));
}

/** What the drawer should hold. */
export function drawerOf({
  taken,
  givenBack,
}: Pick<Till, 'taken' | 'givenBack'>) {
  const cashIn =
    EARLIER_CASH +
    sum(taken.filter(({ how }) => how === 'cash').map(({ cents }) => cents));
  const cashBack = sum(
    givenBack.filter(({ how }) => how === 'cash').map(({ cents }) => cents)
  );
  return { float: FLOAT, cashIn, cashBack, expect: FLOAT + cashIn - cashBack };
}
export const countOf = (coins: Count['coins']) =>
  sum(COINS.map(({ id, cents }) => (coins[id] ?? 0) * cents));
