// When each thing goes on, so that everything on an order comes up together.
// Times are minutes since midnight. Nothing here knows about a screen, or
// where orders are kept.
import { itemOf, STATIONS, type Line, type StationId } from './menu';

/** One thing to make for an order, however many of it. */
export interface Job {
  item: string;
  count: number;
  /** Which of its station's spots it's made in. */
  spot: number;
  from: number;
  to: number;
  isOn: boolean;
  isDone: boolean;
}

export interface Order {
  no: number;
  /** Whose bill it's on, and what the kitchen calls them. */
  tab: string;
  name: string;
  sentAt: number;
  /** When the till first said it would be ready. */
  told: number;
  /** When it will be, which is later if the kitchen falls behind. */
  due: number;
  servedAt?: number;
  lines: readonly Line[];
  jobs: readonly Job[];
}

interface Slot {
  spot: number;
  from: number;
  to: number;
}
interface Taken extends Slot {
  station: StationId;
}

const spotsOf = (station: StationId) =>
  STATIONS.find(({ id }) => id === station)!.spots;

/**
 * Where each item would go for all of them to be ready at `due`, or nothing if
 * there isn't room. Two that need the same spot go one after the other, the
 * longer one last, so neither waits more than it has to.
 */
function place(
  items: readonly string[],
  due: number,
  now: number,
  taken: readonly Taken[]
): Map<string, Slot> | undefined {
  const mine: Taken[] = [];
  const slots = new Map<string, Slot>();
  const longestFirst = [...items].sort(
    (one, other) => itemOf(other).minutes - itemOf(one).minutes
  );
  for (const item of longestFirst) {
    const { station, minutes } = itemOf(item);
    let best: Slot | undefined;
    for (let spot = 0; spot < spotsOf(station); spot += 1) {
      const isHere = (slot: Taken) =>
        slot.station === station && slot.spot === spot;
      const to = Math.min(due, ...mine.filter(isHere).map(({ from }) => from));
      const from = to - minutes;
      const isFree = !taken.some(
        slot => isHere(slot) && slot.from < to && from < slot.to
      );
      if (from >= now && isFree && (!best || to > best.to))
        best = { spot, from, to };
    }
    if (!best) return undefined;
    slots.set(item, best);
    mine.push({ station, ...best });
  }
  return slots;
}

/** The first minute they can all be ready, no sooner than `least`. */
function earliest(
  items: readonly string[],
  now: number,
  taken: readonly Taken[],
  least = 0
) {
  let due = Math.max(least, now);
  let slots = place(items, due, now, taken);
  while (!slots) {
    due += 1;
    slots = place(items, due, now, taken);
  }
  return { due, slots };
}

const isOpen = ({ servedAt }: Order) => servedAt === undefined;
const takenBy = (jobs: readonly Job[], now: number): Taken[] =>
  jobs
    .filter(({ isDone }) => !isDone)
    .map(({ item, spot, from, to, isOn }) => ({
      station: itemOf(item).station,
      spot,
      from,
      // What should be done and isn't has its spot for a minute yet.
      to: isOn ? Math.max(to, now + 1) : to,
    }));

/** An order's lines as things to make: two lines of fries go on together. */
const toMake = (lines: readonly Line[]) => {
  const counts = new Map<string, number>();
  for (const { item, count } of lines)
    counts.set(item, (counts.get(item) ?? 0) + count);
  return counts;
};

const jobsOf = (
  counts: ReadonlyMap<string, number>,
  slots: ReadonlyMap<string, Slot>,
  now: number
): Job[] =>
  [...counts].map(([item, count]) => {
    const slot = slots.get(item)!;
    return { item, count, ...slot, isOn: slot.from <= now, isDone: false };
  });

/** What the till says before an order is sent. */
export interface Offer {
  due: number;
  jobs: readonly Job[];
  /** Whether something has to wait its turn. */
  isHeld: boolean;
  /** The one station that holds it up, when it's only one. */
  heldBy?: StationId;
  /** What takes the longest. */
  longest: string;
}

export function offerFor(
  lines: readonly Line[],
  orders: readonly Order[],
  now: number
): Offer | undefined {
  const counts = toMake(lines);
  const items = [...counts.keys()];
  if (!items.length) return undefined;
  const taken = orders.filter(isOpen).flatMap(({ jobs }) => takenBy(jobs, now));
  const { due, slots } = earliest(items, now, taken);
  const longest = items.reduce((one, other) =>
    itemOf(other).minutes > itemOf(one).minutes ? other : one
  );
  const isHeld = due - now > itemOf(longest).minutes;
  const heldBy = isHeld
    ? STATIONS.find(({ id }) => {
        const here = items.filter(item => itemOf(item).station === id);
        return here.length > 0 && earliest(here, now, taken).due === due;
      })?.id
    : undefined;
  return { due, jobs: jobsOf(counts, slots, now), isHeld, heldBy, longest };
}

/**
 * The same orders a moment on. What's cooking stays where it is. What isn't on
 * yet keeps its time if there's still room, and moves back if there isn't, all
 * of its order with it. An order never moves forward: nobody is told a time and
 * then asked to hurry.
 */
export function replan(orders: readonly Order[], now: number): Order[] {
  const taken = orders.filter(isOpen).flatMap(({ jobs }) =>
    takenBy(
      jobs.filter(({ isOn }) => isOn),
      now
    )
  );
  const planned = new Map<number, Order>();
  const inTurn = orders
    .filter(isOpen)
    .sort((one, other) => one.due - other.due || one.no - other.no);
  for (const order of inTurn) {
    const left = order.jobs.filter(({ isDone }) => !isDone);
    const waiting = left.filter(({ isOn }) => !isOn);
    const least = Math.max(
      order.due,
      ...left.filter(({ isOn }) => isOn).map(({ to }) => Math.max(to, now + 1))
    );
    const isKept =
      least === order.due &&
      waiting.every(
        ({ item, spot, from, to }) =>
          from >= now &&
          !taken.some(
            slot =>
              slot.station === itemOf(item).station &&
              slot.spot === spot &&
              slot.from < to &&
              from < slot.to
          )
      );
    const found = isKept
      ? undefined
      : earliest(
          waiting.map(({ item }) => item),
          now,
          taken,
          least
        );
    const jobs = order.jobs.map(job => {
      if (job.isOn || job.isDone) return job;
      const moved = { ...job, ...found?.slots.get(job.item) };
      return { ...moved, isOn: moved.from <= now };
    });
    taken.push(
      ...takenBy(
        jobs.filter((_, at) => !order.jobs[at]!.isOn),
        now
      )
    );
    planned.set(order.no, { ...order, due: found?.due ?? order.due, jobs });
  }
  return orders.map(order => planned.get(order.no) ?? order);
}

/** An order as it's sent, in the first room the kitchen has. */
export function orderOf(
  order: Pick<Order, 'no' | 'tab' | 'name' | 'lines'>,
  orders: readonly Order[],
  now: number
): Order {
  const { due, jobs } = offerFor(order.lines, orders, now)!;
  return { ...order, sentAt: now, told: due, due, jobs };
}

/** An order that was promised for `due` earlier, for the lunch a demo opens on. */
export function orderDue(
  order: Pick<Order, 'no' | 'tab' | 'name' | 'lines' | 'sentAt'>,
  due: number,
  orders: readonly Order[],
  now: number
): Order {
  const counts = toMake(order.lines);
  const taken = orders.flatMap(({ jobs }) =>
    jobs
      .filter(({ isDone }) => !isDone)
      .map(({ item, spot, from, to }) => ({
        station: itemOf(item).station,
        spot,
        from,
        to,
      }))
  );
  const slots = place([...counts.keys()], due, order.sentAt, taken);
  if (!slots) throw new Error(`There’s no room for order ${order.no}`);
  return { ...order, told: due, due, jobs: jobsOf(counts, slots, now) };
}

export const isLate = ({ told }: Order, now: number) => now > told;
/** What's cooking, the soonest done first. */
export const cooking = (orders: readonly Order[]) =>
  orders
    .filter(isOpen)
    .flatMap(order =>
      order.jobs
        .filter(({ isOn, isDone }) => isOn && !isDone)
        .map(job => ({ order, job }))
    )
    .sort(
      (one, other) => one.job.to - other.job.to || one.order.no - other.order.no
    );
/** What goes on next, the soonest first. */
export const waiting = (orders: readonly Order[]) =>
  orders
    .filter(isOpen)
    .flatMap(order =>
      order.jobs
        .filter(({ isOn, isDone }) => !isOn && !isDone)
        .map(job => ({ order, job }))
    )
    .sort(
      (one, other) =>
        one.job.from - other.job.from || one.order.no - other.order.no
    );

/** Whether something that's done could go back on, in the spot it had. */
export function canUndo(
  { jobs }: Order,
  item: string,
  orders: readonly Order[]
) {
  const job = jobs.find(each => each.item === item);
  if (!job?.isDone) return false;
  const { station } = itemOf(item);
  return !cooking(orders).some(
    ({ job: other }) =>
      itemOf(other.item).station === station && other.spot === job.spot
  );
}
