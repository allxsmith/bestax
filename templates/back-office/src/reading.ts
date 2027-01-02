import type {
  Bill,
  Claim,
  Day,
  Invoice,
  InvoiceLine,
  Office,
  Thing,
} from './office';
import {
  capital,
  count,
  daysBetween,
  daysOn,
  mondayOf,
  money,
  monthDay,
  workdays,
  workdaysOn,
} from './write';

/** Works out everything the pages say, so that they agree with each other. */

export const sum = (values: number[]) =>
  // Cents, so that a long column doesn't drift.
  Math.round(values.reduce((total, value) => total + value * 100, 0)) / 100;

const byId = <T extends { id: string }>(items: T[], id: string) =>
  items.find(item => item.id === id)!;
export const personOf = (office: Office, id: string) => byId(office.people, id);
export const customerOf = (office: Office, id: string) =>
  byId(office.customers, id);
export const thingOf = (office: Office, id: string) =>
  office.stock.find(thing => thing.id === id);

/* Invoices. */

export const totalOf = (lines: InvoiceLine[]) =>
  sum(lines.map(({ count: many, each }) => many * each));
export const dueOf = ({ sent, terms }: Invoice) =>
  sent === null ? null : daysOn(sent, terms);

export type InvoiceState = 'late' | 'seen' | 'sent' | 'paid' | 'draft';
export function stateOf(office: Office, invoice: Invoice): InvoiceState {
  if (invoice.sent === null) return 'draft';
  if (invoice.paid) return 'paid';
  if (dueOf(invoice)! < office.now.date) return 'late';
  return invoice.seen ? 'seen' : 'sent';
}
export const daysLate = (office: Office, invoice: Invoice) =>
  daysBetween(dueOf(invoice)!, office.now.date);

/** The late ones first, the longest late at the top, then by the day they're due. */
const RANK: Record<InvoiceState, number> = {
  late: 0,
  seen: 1,
  sent: 1,
  draft: 2,
  paid: 3,
};
export const sorted = (office: Office) =>
  [...office.invoices].sort((a, b) => {
    const rank = RANK[stateOf(office, a)] - RANK[stateOf(office, b)];
    if (rank) return rank;
    return a.paid && b.paid
      ? b.paid.localeCompare(a.paid) || b.n - a.n
      : (dueOf(a) ?? '').localeCompare(dueOf(b) ?? '') || a.n - b.n;
  });
export const lateOnes = (office: Office) =>
  sorted(office).filter(invoice => stateOf(office, invoice) === 'late');
export const waitingOnes = (office: Office) =>
  sorted(office).filter(invoice =>
    ['seen', 'sent'].includes(stateOf(office, invoice))
  );
export const amountOf = (invoices: Invoice[]) =>
  sum(invoices.map(({ lines }) => totalOf(lines)));

/** The Friday of next week, which is when a reminder asks to be paid. */
export const askedBy = (office: Office) =>
  daysOn(mondayOf(office.now.date), 11);

/** How they usually pay, in a sentence. */
export function habitOf(office: Office, invoice: Invoice) {
  const { paidLate } = customerOf(office, invoice.customer);
  const most = Math.max(0, ...paidLate);
  if (!paidLate.length) return 'It’s their first invoice.';
  if (!most) return 'They’ve always paid on time before.';
  const weeks = Math.ceil(most / 7);
  return `They’ve paid late before, and always within ${weeks === 1 ? 'a week' : `${count(weeks)} weeks`}.`;
}

/** 14 days as "two weeks", 6 as "six days". */
export function spell(days: number) {
  if (days > 0 && days % 7 === 0)
    return days === 7 ? 'a week' : `${count(days / 7)} weeks`;
  return days === 1 ? 'a day' : `${count(days)} days`;
}

/* The line: the bank, day by day. */

/** What might happen that hasn't: an invoice paid on a day, or a bill moved. */
export interface What {
  paid?: { n: number; day: Day };
  move?: { bill: string; day: Day };
  /** Anything else to pay. */
  extra?: { amount: number; day: Day };
}

export interface Coming {
  id: string;
  short: string;
  full: string;
  amount: number;
  /** The invoice it pays. */
  n: number;
}
export interface LineDay {
  day: Day;
  ins: Coming[];
  outs: Bill[];
  /** After what comes in, and then after what goes out. */
  high: number;
  left: number;
}

export const claimsBill = (office: Office): Bill[] => {
  const days = new Map<Day, Claim[]>();
  for (const claim of office.claims)
    if (claim.state === 'approved' && claim.payOn! >= office.now.date)
      days.set(claim.payOn!, [...(days.get(claim.payOn!) ?? []), claim]);
  return [...days].map(([day, claims]) => ({
    id: `claims-${day}`,
    short: 'Claims',
    full: claims.length === 1 ? claims[0]!.what : 'Expense claims',
    amount: sum(claims.map(({ amount }) => amount)),
    day,
    latest: day,
  }));
};

/** Four weeks of the bank, a working day at a time. */
export function lineOf(office: Office, what: What = {}): LineDay[] {
  const today = office.now.date;
  const days = workdays(today, daysOn(mondayOf(today), 25));
  /** A bill or a payment on a weekend goes through on the Monday. */
  const goesOn = (day: Day) => days.find(each => each >= day);
  const ins = office.invoices.flatMap(invoice => {
    const state = stateOf(office, invoice);
    const day =
      what.paid?.n === invoice.n
        ? what.paid.day
        : state === 'seen' || state === 'sent'
          ? dueOf(invoice)!
          : null;
    if (day === null) return [];
    const { name, short } = customerOf(office, invoice.customer);
    return [
      {
        id: `in-${invoice.n}`,
        short,
        full: name,
        amount: totalOf(invoice.lines),
        n: invoice.n,
        on: goesOn(day),
      },
    ];
  });
  const outs = [
    ...office.bills,
    ...claimsBill(office),
    ...(what.extra
      ? [
          {
            id: 'extra',
            short: '',
            full: '',
            ...what.extra,
            latest: what.extra.day,
          },
        ]
      : []),
  ].map(bill =>
    bill.id === what.move?.bill ? { ...bill, day: what.move.day } : bill
  );
  let bank = office.bank;
  return days.map(day => {
    const here = ins.filter(({ on }) => on === day);
    const out = outs.filter(bill => goesOn(bill.day) === day);
    const high = sum([bank, ...here.map(({ amount }) => amount)]);
    bank = sum([high, ...out.map(({ amount }) => -amount)]);
    return { day, ins: here, outs: out, high, left: bank };
  });
}

/** The first day there isn't enough, which needn't be the lowest. */
export const firstShortOf = (line: LineDay[]) =>
  line.find(({ left }) => left < 0);

export const lowestOf = (line: LineDay[]) =>
  line.reduce((low, each) => (each.left < low.left ? each : low));
export const leftOn = (line: LineDay[], day: Day) =>
  (line.find(each => each.day >= day) ?? line.at(-1)!).left;

/** What would keep the line off the ground, the best of it first. */
export function waysToLift(office: Office) {
  const low = lowestOf(lineOf(office));
  if (low.left >= 0) return [];
  const asked = askedBy(office);
  // Only the one that owes the most: it's one reminder to write.
  const chase = lateOnes(office)
    .sort((a, b) => totalOf(b.lines) - totalOf(a.lines))
    .slice(0, 1)
    .map(invoice => ({
      kind: 'chase' as const,
      invoice,
      by: asked,
      low: lowestOf(lineOf(office, { paid: { n: invoice.n, day: asked } })),
    }));
  const last = lineOf(office).at(-1)!.day;
  const wait = office.bills.flatMap(bill => {
    // The last day it can go out that's still on the line.
    const to = workdays(bill.day, bill.latest < last ? bill.latest : last).at(
      -1
    );
    return to && to > bill.day
      ? [
          {
            kind: 'wait' as const,
            bill,
            to,
            low: lowestOf(lineOf(office, { move: { bill: bill.id, day: to } })),
          },
        ]
      : [];
  });
  return [...chase, ...wait]
    .filter(way => way.low.left >= 0)
    .sort((a, b) => b.low.left - a.low.left);
}

/** The first day from one on that can pay so much and leave every later day above the ground. */
export function firstDayFor(office: Office, amount: number, from: Day) {
  const line = lineOf(office).filter(({ day }) => day >= from);
  return line.find((_, at) =>
    line.slice(at).every(({ left }) => left - amount >= 0)
  )?.day;
}

/** Up to three days to pay on, some low and some high, in order. */
export function payDays(office: Office, by: Day) {
  const line = lineOf(office).filter(
    ({ day }) => day > office.now.date && day <= by
  );
  if (!line.length) return [];
  const highest = (days: LineDay[]) =>
    days.reduce((most, each) => (each.left > most.left ? each : most));
  const low = lowestOf(line);
  const after = line.filter(
    ({ day, left }) => day > low.day && left !== low.left
  );
  const picks = new Set([low]);
  if (after.length) {
    const next = lowestOf(after);
    picks.add(next);
    picks.add(highest(after.filter(({ day }) => day >= next.day)));
  }
  for (const each of [highest(line), line.at(-1)!, line[0]!])
    if (picks.size < 3) picks.add(each);
  return [...picks].sort((a, b) => a.day.localeCompare(b.day));
}

/* Stock. */

/** Whole working days until it's gone. */
export const daysLeft = ({ on, weekly }: Thing) =>
  Math.floor(on / (weekly / 5));
/** How long until more can be here: what's coming, or a new lot. */
export const waitFor = (office: Office, { coming, lead }: Thing) =>
  coming && coming.day >= office.now.date
    ? workdays(office.now.date, coming.day).length - 1
    : lead;
/** What was on its way should have been here by now. */
export const isOverdue = (office: Office, { coming }: Thing) =>
  coming !== undefined && coming.day < office.now.date;
export const isLow = (office: Office, thing: Thing) =>
  daysLeft(thing) < waitFor(office, thing);
export const runningOut = (office: Office) =>
  byDaysLeft(office).filter(thing => isLow(office, thing));
export const byDaysLeft = (office: Office) =>
  [...office.stock].sort((a, b) => daysLeft(a) - daysLeft(b));
export const valueOf = (office: Office) =>
  sum(office.stock.map(({ on, cost }) => on * cost));
/** A week's worth, which is when to ask for more. */
export const askAt = ({ weekly, lead }: Thing) =>
  Math.round((weekly / 5) * lead);
export const arrives = (office: Office, { lead }: Thing) =>
  workdaysOn(office.now.date, lead);

/* Claims. */

export const KINDS: Claim['kind'][] = [
  'Travel',
  'Meals',
  'Van',
  'Workshop',
  'Stores',
  'Sales',
  'Trade fair',
  'Office',
];

/** The rule a claim breaks, short for a list and in full beside its receipt. */
export function ruleBroken(
  office: Office,
  claim: Pick<
    Claim,
    'who' | 'amount' | 'date' | 'nights' | 'heads' | 'receipt'
  > & { n?: number }
) {
  const { rules } = office;
  const { amount, nights, heads } = claim;
  const same = office.claims.find(
    each =>
      each.n !== claim.n &&
      (claim.n === undefined || each.n < claim.n) &&
      each.state !== 'back' &&
      each.who === claim.who &&
      each.date === claim.date &&
      each.amount === amount
  );
  if (same)
    return {
      short: 'Handed in before',
      title: 'Handed in before',
      why: `Number ${same.n}, “${same.what}”, has the same day and the same amount.`,
    };
  if (nights && amount / nights > rules.hotel) {
    const over = sum([amount, -nights * rules.hotel]);
    return {
      short: `${money(over / nights)} a night over the ${money(rules.hotel)} limit`,
      title: 'Over the hotel limit',
      why: `The limit is ${money(rules.hotel)} a night, and this was ${money(amount / nights)}. That’s ${money(over)} over for ${count(nights)} ${nights === 1 ? 'night' : 'nights'}.`,
      allowed: nights * rules.hotel,
    };
  }
  if (heads && amount / heads > rules.meal) {
    const over = sum([amount, -heads * rules.meal]);
    return {
      short: `${money(over)} over for ${count(heads)}`,
      title: 'Over the meal limit',
      why: `The limit is ${money(rules.meal)} a head, and ${count(heads)} ate. That’s ${money(over)} over.`,
      allowed: heads * rules.meal,
    };
  }
  if (amount > rules.owner)
    return {
      short: `Over ${money(rules.owner)}`,
      title: `Over ${money(rules.owner)}`,
      why: `${personOf(office, office.owner).name.split(' ')[0]} says yes to anything over ${money(rules.owner)} first.`,
    };
  if (!claim.receipt && amount > rules.receipt)
    return {
      short: 'No receipt',
      title: 'No receipt',
      why: `Anything over ${money(rules.receipt)} needs one, and this is ${money(amount, 2)}.`,
    };
  return null;
}

/** Who says yes to a claim: you, or the owner for yours and the large ones. */
export const deciderOf = (
  office: Office,
  { who, amount }: Pick<Claim, 'who' | 'amount'>
) =>
  personOf(
    office,
    who === office.you || amount > office.rules.owner
      ? office.owner
      : office.you
  );

export const waitingClaims = (office: Office) =>
  office.claims.filter(({ state }) => state === 'waiting');
export const approvedClaims = (office: Office) =>
  office.claims.filter(
    ({ state, payOn }) => state === 'approved' && payOn! >= office.now.date
  );
export const claimTotal = (claims: Claim[]) =>
  sum(claims.map(({ amount }) => amount));

/** When claims of so much can be paid: the usual day, or the first that can. */
export function claimDay(office: Office, amount: number) {
  const usual = office.claimsDay;
  return {
    usual,
    left: sum([leftOn(lineOf(office), usual), -amount]),
    day: firstDayFor(office, amount, usual) ?? usual,
  };
}

/* The count. */

export const gapsOf = (office: Office) =>
  (office.count?.shelves ?? []).flatMap(({ thing, expected, got }) =>
    got === null || got === expected
      ? []
      : [{ thing: thingOf(office, thing)!, gap: got - expected }]
  );

/** The whole count in a sentence, missing and spare. */
export function gapSentence(office: Office) {
  const gaps = gapsOf(office);
  if (!gaps.length) return 'Everything counted so far is there.';
  const missing = -sum(gaps.map(({ gap }) => Math.min(0, gap)));
  const spare = sum(gaps.map(({ gap }) => Math.max(0, gap)));
  const cost = sum(gaps.map(({ gap, thing }) => gap * thing.cost));
  const parts = [
    missing ? `${count(missing)} missing` : '',
    spare ? `${count(spare)} more than expected` : '',
  ].filter(Boolean);
  return `${capital(parts.join(' and '))} so far, ${money(Math.abs(cost), 2)} at cost.`;
}

/** The bill a claim or a payment would leave, as "$23 left" or "$727 short". */
export const leftWords = (left: number) =>
  left < 0 ? `${money(-left)} short` : `${money(left)} left`;

export const dueWords = (office: Office, invoice: Invoice) => {
  const state = stateOf(office, invoice);
  if (state === 'late') return `${spell(daysLate(office, invoice))} late`;
  if (state === 'paid') return `Paid ${monthDay(invoice.paid!)}`;
  if (state === 'draft')
    return `Started by ${personOf(office, invoice.startedBy).name.split(' ')[0]}`;
  return `Due ${monthDay(dueOf(invoice)!)}`;
};
/** The last thing that happened to it, short for the list. */
export function lastWords(office: Office, invoice: Invoice) {
  const state = stateOf(office, invoice);
  if (state === 'paid' || state === 'draft') return dueWords(office, invoice);
  const reminded = invoice.reminded.at(-1);
  if (reminded) return `Reminded ${monthDay(reminded)}`;
  return invoice.seen ? `Seen ${monthDay(invoice.seen)}` : 'Not opened yet';
}
