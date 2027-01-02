// Every sentence that has a figure in it, worked out from the lunch, so none
// can say something a screen doesn't.
import { billOf, type Share } from './bills';
import { countOf, drawerOf, waitsOf } from './day';
import { itemOf, MENU, stationOf, type Line, type StationId } from './menu';
import { changeOf, money } from './money';
import { TABLES, type Tab } from './opening';
import { isLate, waiting, type Job, type Offer, type Order } from './schedule';
import type { Room } from './till';

const WORDS = 'no one two three four five six seven eight nine ten'.split(' ');
export const word = (count: number) => WORDS[count] ?? String(count);
export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
export const Word = (count: number) => capital(word(count));
/** "one minute", "two minutes". */
export const several = (count: number, thing: string, things = `${thing}s`) =>
  `${word(count)} ${count === 1 ? thing : things}`;
export const listed = (names: readonly string[]) =>
  names.length < 2
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

const parts = (minutes: number) => {
  const hour = Math.floor(minutes / 60) % 24;
  return {
    hour: hour % 12 || 12,
    minute: String(minutes % 60).padStart(2, '0'),
    half: hour < 12 ? 'AM' : 'PM',
  };
};
/** "12:46", since nobody at lunch needs telling which half of the day. */
export const clock = (minutes: number) => {
  const { hour, minute } = parts(minutes);
  return `${hour}:${minute}`;
};
export const fullClock = (minutes: number) =>
  `${clock(minutes)} ${parts(minutes).half}`;

/** "2 Fries", and "Fries" for one of them. */
export const countName = ({ item, count }: { item: string; count: number }) =>
  count === 1 ? itemOf(item).name : `${count} ${itemOf(item).many}`;
const inSentence = (job: { item: string; count: number }) =>
  countName(job).toLowerCase();

/** How a line differs from the usual, in the bill's words or the kitchen's. */
export function wayOf(
  { item, bread, adds, without, note }: Line,
  isBill = false
) {
  const extras = itemOf(item).adds ?? [];
  return [
    bread && (bread === 'No gluten' ? 'No-gluten bread' : `${bread} bread`),
    ...adds.map(name => {
      const cents = extras.find(extra => extra.name === name)?.cents ?? 0;
      return `Add ${name.toLowerCase()}${isBill ? `, ${money(cents)}` : ''}`;
    }),
    ...without.map(name => `No ${name.toLowerCase()}`),
    note.replace(/\.$/, ''),
  ]
    .filter(Boolean)
    .join('. ');
}

/** What the cook has to know about a job: "One with no pickles". */
export function jobNote({ lines }: Order, { item, count }: Job) {
  const mine = lines.filter(line => line.item === item);
  return mine
    .flatMap(line => {
      const way = wayOf(line);
      if (!way) return [];
      if (line.count === count) return [way];
      const only = /^No [^.]*$/.test(way)
        ? `with ${way.charAt(0).toLowerCase()}${way.slice(1)}`
        : `: ${way.charAt(0).toLowerCase()}${way.slice(1)}`;
      return [`${Word(line.count)} ${only}`.replace(' :', ':')];
    })
    .join('. ');
}

/** "Bea", where the whole of "To go, Bea" won't fit. */
export const shortName = (name: string) => name.replace(/^To go, /, '');

/** Why an order takes as long as it does. */
export function offerText(
  { due, heldBy, isHeld, longest }: Offer,
  now: number
) {
  const wait = due - now;
  const minutes = `${wait} ${wait === 1 ? 'minute' : 'minutes'}.`;
  if (!isHeld)
    return `${minutes} That’s as long as ${itemOf(longest).name.toLowerCase()} takes.`;
  return `${minutes} ${heldBy ? STATION_WORDS[heldBy] : 'The kitchen'} can’t take it all sooner.`;
}
const STATION_WORDS: Record<StationId, string> = {
  grill: 'The grill',
  fryer: 'The fryer',
  cold: 'The cold counter',
  drinks: 'The drinks counter',
};
export const onThe = (station: StationId) =>
  ({
    grill: 'on the grill',
    fryer: 'in the fryer',
    cold: 'at the cold counter',
    drinks: 'at the drinks counter',
  })[station];

const leftOf = ({ jobs }: Order) => jobs.filter(({ isDone }) => !isDone);
const openOrders = (orders: readonly Order[]) =>
  orders.filter(({ servedAt }) => servedAt === undefined);

/** "Table 6 is waiting on its fries." */
export function kitchenTitle(orders: readonly Order[], now: number) {
  const open = openOrders(orders);
  if (!open.length) return 'Every order is out.';
  const late = open.filter(order => isLate(order, now));
  const start = `${Word(open.length)} ${open.length === 1 ? 'order' : 'orders'} to finish.`;
  if (!late.length) return start;
  const [first] = late;
  const waits =
    late.length === 1
      ? `${first!.name} is waiting on its ${listed(leftOf(first!).map(({ item }) => itemOf(item).name.toLowerCase()))}.`
      : `${Word(late.length)} are late.`;
  return `${start} ${waits}`;
}

/** What goes on next, the grill first since it's the slowest to fill. */
export function nextUp(orders: readonly Order[]) {
  const all = waiting(orders);
  const next =
    all.find(({ job }) => itemOf(job.item).station === 'grill') ?? all[0];
  if (!next) return undefined;
  const { order, job } = next;
  const others = order.jobs.filter(
    each => !each.isOn && !each.isDone && each.item !== job.item
  );
  const note = jobNote(order, job);
  return {
    key: `${order.no} ${job.item}`,
    lead: `Goes on next, ${onThe(itemOf(job.item).station)}`,
    title: `${capital(inSentence(job))} at ${clock(job.from)}`,
    text: `For ${shortName(order.name)}${
      others.length
        ? `, with ${listed(others.map(other => `${inSentence(other)} at ${clock(other.from)}`))}`
        : ''
    }.${note ? ` ${note}.` : ''}`,
  };
}

/** The dial in words, for who can't see it. */
export function dialText(orders: readonly Order[], now: number) {
  const open = openOrders(orders);
  const each = open.map(order =>
    isLate(order, now)
      ? `${order.name} is ${several(now - order.told, 'minute')} late`
      : `${order.name} at ${clock(order.due)}`
  );
  return each.length
    ? `The lunch dial at ${clock(now)}. Ready next: ${listed(each)}.`
    : `The lunch dial at ${clock(now)}, with nothing on it.`;
}

/** What a tap on "done" did. */
export const doneText = (order: Order, item: string) => {
  const rest = leftOf(order).filter(job => job.item !== item);
  return rest.length
    ? `${itemOf(item).name} done for ${shortName(order.name)}.`
    : `${itemOf(item).name} done. ${capital(shortName(order.name))} has everything.`;
};

export type TabState =
  'free' | 'ordering' | 'coming' | 'late' | 'eating' | 'paying' | 'paid';
/** Where a table has got to, in a word or two. */
export function stateOf(
  tab: Tab,
  { orders, taken, now }: Pick<Room, 'orders' | 'taken' | 'now'>
): { state: TabState; text: string } {
  if (!tab.id) return { state: 'free', text: 'Free' };
  const bill = billOf(tab, orders, taken);
  const open = openOrders(orders).filter(order => order.tab === tab.id);
  const late = open.find(order => isLate(order, now));
  if (late) {
    const [job] = leftOf(late);
    return {
      state: 'late',
      text: `Waiting on ${itemOf(job!.item).name.toLowerCase()}`,
    };
  }
  if (open.length) {
    const due = Math.max(...open.map(order => order.due));
    const isPaid = bill.paid > 0 && bill.owed === 0;
    return {
      state: isPaid ? 'paid' : 'coming',
      text: `${isPaid ? 'Paid, food' : 'Food'} at ${clock(due)}`,
    };
  }
  if (tab.draft.length) return { state: 'ordering', text: 'Not sent yet' };
  if (!bill.lines.length) return { state: 'free', text: 'Free' };
  return tab.wantsToPay
    ? { state: 'paying', text: 'Wants to pay' }
    : { state: 'eating', text: 'Eating' };
}

export const TABLE_PLACES = Array.from(
  { length: TABLES },
  (_, at) => `table-${at + 1}`
);

export function tablesText(states: readonly TabState[], room: Room) {
  const count = (state: TabState) =>
    states.filter(each => each === state).length;
  const paying = count('paying');
  const free = count('free');
  const late = openOrders(room.orders).filter(order => isLate(order, room.now));
  const lateText = late.length
    ? late.length === 1
      ? ` ${late[0]!.name} is ${several(room.now - late[0]!.told, 'minute')} late.`
      : ` ${Word(late.length)} orders are late.`
    : '';
  return {
    title: paying
      ? `${Word(paying)} ${paying === 1 ? 'table wants' : 'tables want'} to pay`
      : 'Nobody is waiting to pay',
    text: `${free ? `${Word(free)} ${free === 1 ? 'is' : 'are'} free.` : 'Every table is taken.'}${lateText}`,
  };
}

/** What has run out, and what's about to. */
export function menuText(left: Readonly<Record<string, number>>) {
  const kept = MENU.filter(({ id }) => left[id] !== undefined);
  const out = kept.filter(({ id }) => left[id] === 0);
  const few = kept.filter(({ id }) => left[id]! > 0);
  const fewText = few
    .map(
      ({ id, name, many }) =>
        `${Word(left[id]!)} ${(left[id] === 1 ? name : many).toLowerCase()} ${left[id] === 1 ? 'is' : 'are'} left.`
    )
    .join(' ');
  return {
    title: !out.length
      ? 'Nothing has run out'
      : out.length === 1
        ? `${out[0]!.name} has run out`
        : `${Word(out.length)} things have run out`,
    text: [
      out.length
        ? `The till won’t sell ${out.length === 1 ? 'it' : 'them'} until you say there’s more.`
        : 'Press one when it does, and the till stops selling it.',
      fewText,
    ]
      .filter(Boolean)
      .join(' '),
  };
}

/** "One $1, one quarter, one dime and one nickel." */
export const changeText = (cents: number) => {
  const pieces = changeOf(cents);
  if (!pieces.length) return 'Nothing to give back.';
  return `${capital(
    listed(
      pieces.map(({ coin, count }) =>
        coin.cents >= 100
          ? `${word(count)} ${coin.one}${count > 1 ? 's' : ''}`
          : several(count, coin.one, coin.name.toLowerCase())
      )
    )
  )}.`;
};

const ORDINALS = 'First Second Third Fourth Fifth Sixth Seventh Eighth'.split(
  ' '
);
export const personName = (person: number) => ORDINALS[person]!;

export function splitText(
  shares: readonly Share[],
  isEven: boolean,
  already = 0
) {
  const people = `${Word(shares.length)} ${shares.length === 1 ? 'person' : 'people'}`;
  const unpaid = shares.filter(({ how, cents }) => !how && cents);
  const amounts = (unpaid.length ? unpaid : shares).map(({ cents }) => cents);
  const least = Math.min(...amounts);
  const odd = amounts.filter(cents => cents > least).length;
  const paid = shares.filter(({ how }) => how).length;
  const progress = !paid
    ? already
      ? `${money(already)} is paid already.`
      : 'Nobody has paid yet.'
    : unpaid.length
      ? `${Word(paid)} ${paid === 1 ? 'has' : 'have'} paid. ${Word(unpaid.length)} to go.`
      : 'Everybody has paid.';
  const oddText =
    isEven && odd
      ? ` It doesn’t divide, so the ${odd === 1 ? 'first pays' : `first ${word(odd)} pay`} a cent more.`
      : '';
  return {
    title: isEven
      ? `${people}, ${money(least)} each`
      : `${people}, by what they had`,
    text: `${progress}${oddText}`,
  };
}

/** Whether lunch is keeping up. */
export function waitsText(orders: readonly Order[]) {
  const waits = waitsOf(orders);
  const first = waits[0]!;
  const last = waits.at(-1)!;
  const change = last.minutes - first.minutes;
  const start =
    change > 1
      ? 'Lunch is getting slower.'
      : change < -1
        ? 'Lunch is getting faster.'
        : 'Lunch is keeping up.';
  return `${start} Food took ${last.minutes} minutes at ${clock(last.quarter)}, and ${first.minutes} at ${clock(first.quarter)}.`;
}

export function drawerTitle(
  till: Pick<Room, 'taken' | 'givenBack'>,
  coins: Readonly<Record<string, number>>
) {
  const over = countOf(coins) - drawerOf(till).expect;
  return over === 0
    ? 'The drawer is right'
    : `The drawer is ${money(Math.abs(over))} ${over < 0 ? 'short' : 'over'}`;
}
export const stationLine = (station: StationId) =>
  stationOf(station).name.toLowerCase();
