// Orders, on their way from the till to the kitchen. Everything else reads and
// changes them through `Kitchen`, so a real one takes the place of the one
// below and nothing else knows.
import { z } from 'zod';
import { isItem, type Line } from './menu';
import { FIRST_LEFT, FIRST_ORDERS, OPENS_AT } from './opening';
import { canUndo, orderOf, replan, type Order } from './schedule';
import { keptStore } from './store';

export interface Lunch {
  /** Minutes since midnight. */
  now: number;
  orders: readonly Order[];
  /** How many are left of each item that's running out. */
  left: Readonly<Record<string, number>>;
}

export interface Kitchen {
  read: () => Lunch;
  /** Calls back on every change, from this screen or another. */
  subscribe: (listener: () => void) => () => void;
  /** Sends an order, and gives back when it will be ready. */
  send: (order: {
    tab: string;
    name: string;
    lines: readonly Line[];
  }) => Order | undefined;
  /** Something is made. */
  done: (no: number, item: string) => void;
  /** Puts it back on, if nothing has taken its place. */
  undo: (no: number, item: string) => boolean;
  /** How many are left of something, or nothing when there's plenty. */
  runOut: (item: string, left: number | undefined) => void;
  /** Only a demo's: its clock moves when it's told to. */
  passMinute: () => void;
  startOver: () => void;
}

const line = z.object({
  id: z.string(),
  item: z.string().refine(isItem),
  count: z.number().int().min(1),
  bread: z.string().optional(),
  adds: z.array(z.string()),
  without: z.array(z.string()),
  note: z.string(),
});
export const linesSchema = z.array(line);
const count = z.number().int().min(0);
const schema = z.object({
  now: count,
  orders: z.array(
    z.object({
      no: count,
      tab: z.string(),
      name: z.string(),
      sentAt: count,
      told: count,
      due: count,
      servedAt: count.optional(),
      lines: linesSchema,
      jobs: z.array(
        z.object({
          item: z.string().refine(isItem),
          count: count.min(1),
          spot: count,
          from: count,
          to: count,
          isOn: z.boolean(),
          isDone: z.boolean(),
        })
      ),
    })
  ),
  left: z.record(z.string(), count),
});

const FIRST: Lunch = { now: OPENS_AT, orders: FIRST_ORDERS, left: FIRST_LEFT };

/** Kept in this browser, and the same in each tab of it. */
function demoKitchen(): Kitchen {
  const store = keptStore<Lunch>('passbell-kitchen', schema, FIRST);
  const change = (next: Partial<Lunch>) => {
    const lunch = { ...store.read(), ...next };
    store.write({ ...lunch, orders: replan(lunch.orders, lunch.now) });
  };
  const mark = (no: number, item: string, isDone: boolean) => {
    const { orders, now } = store.read();
    change({
      orders: orders.map(order => {
        if (order.no !== no) return order;
        const jobs = order.jobs.map(job =>
          job.item === item ? { ...job, isDone } : job
        );
        const { servedAt: _, ...open } = order;
        return jobs.every(job => job.isDone)
          ? { ...open, jobs, servedAt: now }
          : { ...open, jobs };
      }),
    });
  };
  return {
    read: store.read,
    subscribe: store.subscribe,
    send: ({ tab, name, lines }) => {
      const { orders, now, left } = store.read();
      const wanted = new Map<string, number>();
      for (const { item, count: more } of lines)
        wanted.set(item, (wanted.get(item) ?? 0) + more);
      // Another till may have sold the last of it a moment ago.
      const isShort = [...wanted].some(
        ([item, many]) => many > (left[item] ?? Infinity)
      );
      if (isShort || !lines.length) return undefined;
      const no = Math.max(0, ...orders.map(order => order.no)) + 1;
      const order = orderOf({ no, tab, name, lines }, orders, now);
      change({
        orders: [...orders, order],
        left: Object.fromEntries(
          Object.entries(left).map(([item, many]) => [
            item,
            many - (wanted.get(item) ?? 0),
          ])
        ),
      });
      return order;
    },
    done: (no, item) => mark(no, item, true),
    undo: (no, item) => {
      const { orders } = store.read();
      const order = orders.find(each => each.no === no);
      if (!order || !canUndo(order, item, orders)) return false;
      mark(no, item, false);
      return true;
    },
    runOut: (item, many) => {
      const { [item]: _, ...rest } = store.read().left;
      change({ left: many === undefined ? rest : { ...rest, [item]: many } });
    },
    passMinute: () => change({ now: store.read().now + 1 }),
    startOver: () => store.write(FIRST),
  };
}

/** The one line to change for a real kitchen. */
export const kitchen: Kitchen = demoKitchen();
