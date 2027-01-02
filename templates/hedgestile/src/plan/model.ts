// The arithmetic behind every page. Money is in today's dollars, so a return
// is what's left of it after prices rise. It's a demo, not financial advice.
//
// `run` plays a plan a thousand times, month by month. The luck in those runs
// comes from a fixed seed and is the same for every plan, so two plans differ
// only by what was changed, and a reload gives the same answer.
import {
  DEBTS,
  INCOME,
  LINES,
  OWNED,
  PERSON,
  RANGES,
  START_YEAR,
  STUDENT,
  TO_CASH,
  type Choices,
  type Givens,
} from './figures';

export const RUNS = 1_000;
/** The age at the start of the plan. */
export const AGE = START_YEAR - PERSON.born;
/** The month college starts, counted from the first one planned. */
export const COLLEGE_AT = (STUDENT.starts - START_YEAR) * 12 + 8;
/** A month no run gets to: what it waited for never came. */
export const NEVER = 99_999;

const total = (amounts: readonly number[]) =>
  amounts.reduce((sum, each) => sum + each, 0);

/** What a usual month and the day's balances come to, summed from the lists. */
const owned = total(OWNED.map(({ amount }) => amount));
const owed = total(DEBTS.map(debt => debt.owed));
const income = total(INCOME.map(({ amount }) => amount));
/** A usual month of each line: what last year's came to, over twelve. */
export const usualOf = (spent: readonly number[]) =>
  Math.round(total(spent) / spent.length);
const living = total(LINES.map(({ spent }) => usualOf(spent)));
const debts = total(DEBTS.map(({ pays }) => pays));
export const TOTALS = {
  owned,
  owed,
  worth: owned - owed,
  income,
  living,
  debts,
  /** What's left of a usual month once living and the debts are paid. */
  left: income - living - debts,
};

/** What a plan puts away each month, and what it pays on the debts on top. */
export const putAway = (plan: Choices, givens: Pick<Givens, 'extra'>) =>
  plan.save + plan.house + plan.college + givens.extra + TO_CASH;

/** What a month of 2026 came to. */
export const spentIn = (month: number) =>
  total(LINES.map(({ spent }) => spent[month]!));

// ---- The debts ----

export interface Payoff {
  /** What's owed on each at the start of each month, until it's all gone. */
  rows: number[][];
  /** How many months until each is gone. */
  gone: number[];
  /** How many until the last is. */
  clear: number;
  interest: number;
}

for (const { name, owed, rate, pays } of DEBTS)
  if (pays <= (owed * rate) / 12)
    throw new Error(
      `${name} in figures.ts is never paid off: its payment doesn’t cover its interest.`
    );

/**
 * Pays the debts down. On their own, each keeps its payment until it's gone.
 * The dearest first, whatever a paid-off one leaves goes to the next, and so
 * does what's put in on top.
 */
export function payOff(
  way: Pick<Givens, 'extra' | 'dearestFirst'> = {
    extra: 0,
    dearestFirst: false,
  }
): Payoff {
  const left = DEBTS.map(debt => debt.owed);
  const gone = DEBTS.map(() => 0);
  const rows: number[][] = [];
  let interest = 0;
  for (let month = 0; ; month += 1) {
    rows.push([...left]);
    if (left.every(each => each <= 0)) break;
    let spare = way.extra;
    DEBTS.forEach((debt, at) => {
      if (left[at]! <= 0) {
        if (way.dearestFirst) spare += debt.pays;
        return;
      }
      const due = (left[at]! * debt.rate) / 12;
      interest += due;
      left[at]! += due - debt.pays;
      if (left[at]! <= 0) {
        if (way.dearestFirst) spare -= left[at]!;
        left[at] = 0;
        gone[at] = month + 1;
      }
    });
    DEBTS.forEach((_, at) => {
      const paid = Math.min(spare, left[at]!);
      if (paid <= 0) return;
      spare -= paid;
      left[at]! -= paid;
      if (left[at]! <= 0) gone[at] = month + 1;
    });
  }
  return { rows, gone, clear: Math.max(...gone), interest };
}

/** What the debts no longer take each month, by the month it starts. */
function freedBy(givens: Givens): { from: number; amount: number }[] {
  const { gone, clear } = payOff(givens);
  return givens.dearestFirst
    ? [{ from: clear, amount: TOTALS.debts + givens.extra }]
    : [
        ...DEBTS.map(({ pays }, at) => ({ from: gone[at]!, amount: pays })),
        { from: clear, amount: givens.extra },
      ];
}

// ---- The luck ----

/** The months a run first has, and the most one can, to the latest age. */
const FIRST_MONTHS = 56 * 12;
const MOST_MONTHS = (RANGES.lastTo.max - AGE) * 12;
let luck: Float32Array | undefined;

/**
 * A thousand runs of months, each a draw from a bell curve. The seeded numbers
 * under it are mulberry32, by Tommy Ettinger, which is public domain.
 */
function drawLuck() {
  let seed = 20_270_104;
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
  const draws = new Float32Array(RUNS * MOST_MONTHS);
  const draw = (run: number, month: number) => {
    draws[run * MOST_MONTHS + month] =
      Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  };
  for (let run = 0; run < RUNS; run += 1)
    for (let month = 0; month < FIRST_MONTHS; month += 1) draw(run, month);
  // The years past 95 are drawn after the rest, so a plan that runs longer
  // leaves the luck of the years before them as it was.
  for (let run = 0; run < RUNS; run += 1)
    for (let month = FIRST_MONTHS; month < MOST_MONTHS; month += 1)
      draw(run, month);
  return draws;
}

// ---- The runs ----

/** What the runs have in a year: one in ten has less than `nine`, and so on. */
export interface Year {
  year: number;
  age: number;
  /** Nine runs in ten have at least this, then three in four, half, one in four. */
  nine: number;
  three: number;
  half: number;
  one: number;
}

export type Walk = 'rough' | 'middling' | 'good';

/** One run of the thousand, followed the whole way. */
export interface Walked {
  /** What it has at the start of each year. */
  pots: number[];
  /** The age it runs out at, or null when it lasts. */
  outAt: number | null;
  /** The month the deposit is there. */
  houseAt: number;
}

export interface Result {
  years: Year[];
  /** Runs of 100 whose money lasts, and the same as runs of the thousand. */
  lasts: number;
  lasted: number;
  /** The ages the rest run out at, the youngest first. */
  outAt: number[];
  /** The month each run has the deposit, the soonest first. */
  houseAt: number[];
  /** How many years of college the fund pays for in each run, the least first. */
  collegeYears: number[];
  /** Runs of 100 that pay for all of it. */
  collegePaid: number;
  /** The year work stops. */
  stop: Year;
  walk: (kind: Walk) => Walked;
}

/** The value this far through a sorted list: 0.5 is the middle one. */
export const at = (sorted: ArrayLike<number>, share: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]!;
/** Runs of the thousand, said as runs of a hundred. */
export const ofHundred = (count: number) => Math.round((count / RUNS) * 100);

const startOf = (id: (typeof OWNED)[number]['id']): number =>
  OWNED.find(each => each.id === id)!.amount;

const RIDGES = {
  rough: 'nine',
  middling: 'half',
  good: 'one',
} as const satisfies Record<Walk, keyof Year>;

export function run(plan: Choices, givens: Givens): Result {
  luck ??= drawLuck();
  const draws = luck;
  const lastYear = givens.lastTo - AGE;
  const months = lastYear * 12;
  const swing = givens.swing / 100 / Math.sqrt(12);
  const middle = plan.returns / 1_200 - (swing * swing) / 2;
  const calmSwing = givens.calmSwing / 100 / Math.sqrt(12);
  const calmMiddle = givens.calmReturns / 1_200;
  const collegeEnds = COLLEGE_AT + STUDENT.years * 12;
  const freed = freedBy(givens);

  const pots = Array.from(
    { length: lastYear + 1 },
    () => new Float64Array(RUNS)
  );
  const outAt = new Int32Array(RUNS).fill(-1);
  const houseAt = new Int32Array(RUNS).fill(NEVER);
  const collegeYears = new Float64Array(RUNS);

  for (let one = 0; one < RUNS; one += 1) {
    let pot = startOf('retirement');
    let house = startOf('house');
    let college = startOf('college');
    let paid = 0;
    let isBought = false;
    for (let month = 0; month < months; month += 1) {
      if (month % 12 === 0) pots[month / 12]![one] = pot;
      const drawn = draws[one * MOST_MONTHS + month]!;
      const age = AGE + month / 12;
      const calm = 1 + calmMiddle + calmSwing * drawn;
      if (!isBought && age < plan.stopAt) {
        house = house * calm + plan.house;
        if (house >= givens.deposit) {
          isBought = true;
          houseAt[one] = month + 1;
          // What this month's money had over goes to later life.
          pot += house - givens.deposit;
        }
      }
      if (month < collegeEnds) {
        college = college * calm + (month < COLLEGE_AT ? plan.college : 0);
        if (month >= COLLEGE_AT && (month - COLLEGE_AT) % 12 === 0) {
          const pays = Math.min(college, givens.tuition);
          paid += pays;
          college -= pays;
        }
      }
      const pension = age >= givens.pensionAt ? givens.pension : 0;
      // A fund that never got to the house goes to later life when work stops.
      if (!isBought && age >= plan.stopAt) {
        pot += house;
        house = 0;
      }
      const grown = pot * Math.exp(middle + swing * drawn);
      if (age < plan.stopAt) {
        let added = plan.save + pension;
        // A goal that's reached and a debt that's gone stop asking for money,
        // and from the next month it goes to later life.
        if (month >= houseAt[one]!) added += plan.house;
        if (month >= COLLEGE_AT) added += plan.college;
        for (const { from, amount } of freed)
          if (month >= from) added += amount;
        pot = grown + added;
      } else if (outAt[one]! < 0) {
        pot = grown - (plan.spend - pension);
        if (pot <= 0) {
          pot = 0;
          outAt[one] = month;
        }
      }
    }
    pots[lastYear]![one] = pot;
    collegeYears[one] = paid / givens.tuition;
  }

  const years = pots.map((year, index): Year => {
    const sorted = Float64Array.from(year).sort();
    return {
      year: START_YEAR + index,
      age: AGE + index,
      nine: at(sorted, 0.1),
      three: at(sorted, 0.25),
      half: at(sorted, 0.5),
      one: at(sorted, 0.75),
    };
  });
  const lasted = outAt.filter(month => month < 0).length;
  const paidFor = collegeYears.filter(paid => paid >= STUDENT.years - 0.0004);

  /** The run that stays nearest its ridge all the way, inside the picture. */
  const walk = (kind: Walk): Walked => {
    const ridge = RIDGES[kind];
    const top = Math.max(...years.map(({ one }) => one)) * 1.04;
    let nearest = 0;
    let least = Infinity;
    for (let one = 0; one < RUNS; one += 1) {
      let away = 0;
      for (let year = 0; year <= lastYear; year += 1) {
        const pot = pots[year]![one]!;
        const to = years[year]![ridge];
        away += pot > top ? 1e9 : Math.abs(pot - to) / (to + 1e5);
      }
      if (away < least) {
        least = away;
        nearest = one;
      }
    }
    return {
      pots: pots.map(year => year[nearest]!),
      outAt:
        outAt[nearest]! < 0 ? null : Math.floor(AGE + outAt[nearest]! / 12),
      houseAt: houseAt[nearest]!,
    };
  };

  return {
    years,
    lasted,
    lasts: ofHundred(lasted),
    outAt: [...outAt]
      .filter(month => month >= 0)
      .sort((a, b) => a - b)
      .map(month => AGE + month / 12),
    houseAt: [...houseAt].sort((a, b) => a - b),
    collegeYears: [...collegeYears].sort((a, b) => a - b),
    collegePaid: ofHundred(paidFor.length),
    stop: years[Math.min(lastYear, plan.stopAt - AGE)]!,
    walk,
  };
}

// A page asks for the same few plans again and again, and a slider for each
// it passes, so the latest are kept.
const KEPT = 60;
const results = new Map<string, Result>();

/** `run`, kept. */
export function resultOf(plan: Choices, givens: Givens): Result {
  const key = JSON.stringify([plan, givens]);
  const known = results.get(key);
  if (known) return known;
  const result = run(plan, givens);
  results.set(key, result);
  if (results.size > KEPT) results.delete(results.keys().next().value!);
  return result;
}
