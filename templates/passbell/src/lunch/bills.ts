// What somebody owes, and how they share it.
import { eachCents, itemOf, sumOf, type Line } from './menu';
import { shareOut } from './money';
import { DISCOUNTS, type Split, type Tab } from './opening';
import type { Order } from './schedule';
import type { Taken } from './till';

export const discountOf = (id: string) =>
  DISCOUNTS.find(each => each.id === id) ?? DISCOUNTS[0]!;

export interface Bill {
  lines: readonly Line[];
  sum: number;
  off: number;
  total: number;
  paid: number;
  owed: number;
  /** Not everything has come out yet, or some of it isn't sent. */
  isComing: boolean;
  /** Paid, with nothing still to come. */
  isClosed: boolean;
}

export function billOf(
  tab: Tab,
  orders: readonly Order[],
  taken: readonly Taken[]
): Bill {
  const mine = orders.filter(order => order.tab === tab.id);
  const lines = [...mine.flatMap(order => order.lines), ...tab.draft];
  const sum = sumOf(lines);
  const off = Math.round((sum * discountOf(tab.discount).percent) / 100);
  const total = sum - off;
  const payments = taken.filter(each => each.tab === tab.id);
  const paid = payments.reduce((all, { cents }) => all + cents, 0);
  const isComing =
    tab.draft.length > 0 || mine.some(({ servedAt }) => servedAt === undefined);
  return {
    lines,
    sum,
    off,
    total,
    paid,
    owed: Math.max(0, total - paid),
    isComing,
    isClosed: payments.length > 0 && paid >= total && !isComing,
  };
}

/** Each thing on a bill on its own, so each can be somebody's. */
export const piecesOf = (lines: readonly Line[]) =>
  lines.flatMap(line =>
    Array.from({ length: line.count }, (_, at) => ({
      key: `${line.id}:${at}`,
      name: itemOf(line.item).name,
      line,
      cents: eachCents(line),
    }))
  );

export interface Share {
  person: number;
  cents: number;
  how?: Taken['how'];
}

export const EVENLY: Split = { isEven: true, whose: {} };

/**
 * What each person pays. Somebody who has paid is done with, and the rest is
 * shared among the others, so the parts always come to the bill.
 */
export function sharesOf(
  tab: Tab,
  bill: Bill,
  taken: readonly Taken[]
): Share[] {
  const { isEven, whose } = tab.split ?? EVENLY;
  const people = Array.from({ length: tab.people }, (_, at) => at);
  // More can be ordered once it's all paid, and then they all share that,
  // whoever had nothing to pay before too.
  let since: Taken[] = [];
  let isMore = false;
  const payments = taken.filter(each => each.tab === tab.id);
  payments.forEach((payment, at) => {
    since.push(payment);
    const isPaid =
      payment.isLast ||
      people.every(one => since.some(({ person }) => person === one));
    if (isPaid && (bill.owed || at < payments.length - 1)) {
      since = [];
      isMore = true;
    }
  });
  const paidBy = (one: number) => since.find(({ person }) => person === one);
  const unpaid = people.filter(person => !paidBy(person));
  const parts = new Map<number, number>();
  if (isEven || isMore || !unpaid.length) {
    shareOut(bill.owed, Math.max(1, unpaid.length)).forEach((cents, at) =>
      parts.set(unpaid[at]!, cents)
    );
  } else {
    // What each had, and an even part of what was everybody's, with the same
    // part of the discount.
    const had = people.map(() => 0);
    let shared = 0;
    for (const { key, cents } of piecesOf(bill.lines)) {
      const person = whose[key];
      if (person !== undefined && person < tab.people) had[person]! += cents;
      else shared += cents;
    }
    shareOut(shared, tab.people).forEach((part, at) => (had[at]! += part));
    let left = bill.owed;
    for (const person of unpaid) {
      const part = bill.sum
        ? Math.floor((had[person]! * bill.total) / bill.sum)
        : 0;
      const cents = Math.min(left, part);
      parts.set(person, cents);
      left -= cents;
    }
    // The cents that don't divide, and anything ordered since.
    parts.set(unpaid[0]!, parts.get(unpaid[0]!)! + left);
  }
  return people.map(person => {
    const paid = paidBy(person);
    return paid
      ? { person, cents: paid.cents, how: paid.how }
      : { person, cents: parts.get(person)! };
  });
}
