// How figures are written, and the sentences that hold them. Every one is
// worked out from the plan, so none can disagree with a card or a chart.
import {
  DEBTS,
  LINES,
  PERSON,
  SPENT_YEAR,
  STUDENT,
  START_YEAR,
  type Choices,
  type Givens,
} from './figures';
import {
  at,
  NEVER,
  ofHundred,
  payOff,
  putAway,
  resultOf,
  spentIn,
  TOTALS,
  usualOf,
  type Result,
  type Walked,
} from './model';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
export const monthName = (month: number) => MONTHS[month % 12]!;
export const shortMonth = (month: number) => monthName(month).slice(0, 3);

/** "$1,234", with a real minus sign. */
export const money = (amount: number) =>
  `${Math.round(amount) < 0 ? '−' : ''}$${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
/** "$50K" and "$3M", for an axis. */
export const shortMoney = (amount: number) =>
  amount >= 1e6
    ? `$${Number((amount / 1e6).toFixed(1))}M`
    : amount
      ? `$${Math.round(amount / 1_000)}K`
      : '$0';
/** "$1.39 million" and "$841,000", for a sentence. */
export const roundMoney = (amount: number) =>
  amount >= 995_000
    ? `$${(amount / 1e6).toFixed(2)} million`
    : money(Math.round(amount / 1_000) * 1_000);
export const percent = (amount: number) =>
  `${amount < 0 ? '−' : ''}${Number(Math.abs(amount).toFixed(1))}%`;
/** "Sep 2030", for a count of months: the first month planned is 1. */
export const when = (count: number) =>
  `${shortMonth(count - 1)} ${START_YEAR + Math.floor((count - 1) / 12)}`;
export const yearOf = (count: number) =>
  START_YEAR + Math.floor((count - 1) / 12);

const WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
];
export const inWords = (count: number) => WORDS[count] ?? String(count);
export const upFirst = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
export const several = (count: number, one: string) =>
  `${count.toLocaleString('en-US')} ${one}${count === 1 ? '' : 's'}`;
/** "a", "a and b", "a, b and c". */
export const listOf = (names: readonly string[]) =>
  names.length < 2
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

// ---- The plan ----

export const headline = ({ lasts }: Result) =>
  `The plan holds in ${lasts} runs of 100.`;

export function summary(plan: Choices, givens: Givens, result: Result) {
  const start = `Stop work at ${plan.stopAt}, spend ${money(plan.spend)} a month, and the money`;
  const { lasts, outAt } = result;
  if (outAt.length === 0)
    return `${start} lasts to ${givens.lastTo} in every one.`;
  const middle = Math.ceil(at(outAt, 0.5));
  if (lasts === 0)
    return `${start} runs out in nearly every one, half of them before ${middle}.`;
  if (lasts === 100)
    return `${start} lasts to ${givens.lastTo} in nearly every one.`;
  const rest = 100 - lasts;
  return `${start} lasts to ${givens.lastTo} in ${lasts} of them. In the other ${rest === 1 ? 'one it runs out, at about' : `${rest} it runs out, half of those before`} ${middle}.`;
}

/** What becomes of the run being walked, for the chart's key. */
export const walkEnd = ({ outAt, pots }: Walked, givens: Givens) =>
  outAt === null
    ? `${roundMoney(pots.at(-1)!)} left at ${givens.lastTo}`
    : `out of money at ${outAt}`;

export interface Goal {
  id: 'house' | 'college' | 'stop-work';
  name: string;
  /** On its stile, over the hills. */
  short: string;
  icon: string;
  /** The year its stile stands in, or none for one no run gets to. */
  year: number | null;
  when: string;
  /** Runs of 100 that make it, and what they make. */
  count: number;
  made: string;
  text: string;
  tip: string;
  /** Most runs fall short of it. */
  isShort: boolean;
}

/** How much sooner or later the middle run has the deposit. */
export function houseMoves(plan: Choices, givens: Givens, by: number) {
  const before = at(resultOf(plan, givens).houseAt, 0.5);
  const after = at(
    resultOf({ ...plan, house: Math.max(0, plan.house + by) }, givens).houseAt,
    0.5
  );
  const moved =
    after === NEVER || before === NEVER
      ? after === before
        ? 'Still not reached'
        : after === NEVER
          ? 'Not reached any more'
          : 'Reached, at last'
      : after === before
        ? 'The same month'
        : `${several(Math.abs(before - after), 'month')} ${after < before ? 'sooner' : 'later'}`;
  return { before, after, moved };
}

function houseGoal(plan: Choices, givens: Givens, result: Result): Goal {
  const [low, middle, high] = [0.1, 0.5, 0.9].map(share =>
    at(result.houseAt, share)
  ) as [number, number, number];
  const { after, moved } = houseMoves(plan, givens, 100);
  const shared = {
    id: 'house',
    name: 'A house',
    short: 'House',
    icon: 'house',
  } as const;
  const deposit = money(givens.deposit);
  const tip =
    after === NEVER
      ? 'Put $100 more a month in and it’s still out of reach.'
      : moved.endsWith('sooner')
        ? `Put $100 more a month in and it’s ${moved}.`
        : `Put $100 more a month in and it’s ${when(after)}.`;
  if (middle === NEVER)
    return {
      ...shared,
      year: null,
      when: 'Not before work stops',
      count: ofHundred(result.houseAt.filter(month => month < NEVER).length),
      made: 'get there at all',
      text: `Most runs don’t get to the ${deposit} deposit before ${plan.stopAt}.`,
      tip,
      isShort: true,
    };
  const year = yearOf(middle);
  const byThen = result.houseAt.filter(month => yearOf(month) <= year).length;
  return {
    ...shared,
    year,
    when: `${when(middle)}, give or take`,
    count: ofHundred(byThen),
    made: `by the end of ${year}`,
    text:
      high === NEVER
        ? `The ${deposit} deposit is there by ${when(middle)} in half the runs, and never in some.`
        : low === high
          ? `The ${deposit} deposit is there in ${when(low)} in 8 runs of 10.`
          : `The ${deposit} deposit is there between ${when(low)} and ${when(high)} in 8 runs of 10.`,
    tip,
    isShort: false,
  };
}

/** "about three", for a count of years that's near one. */
export const aboutYears = (years: number) => {
  const half = Math.round(years * 2) / 2;
  if (half < 0.5) return 'hardly any';
  if (half === 0.5) return 'about half a year';
  return `about ${inWords(Math.floor(half))}${half % 1 ? ' and a half' : ''}`;
};

function collegeGoal(plan: Choices, givens: Givens, result: Result): Goal {
  const all = inWords(STUDENT.years);
  const middle = at(result.collegeYears, 0.5);
  const fee = `at ${money(givens.tuition)} a year`;
  const isShort = result.collegePaid < 50;
  const isSure = result.collegePaid === 100;
  const other = resultOf(
    { ...plan, college: Math.max(0, plan.college + (isSure ? -100 : 100)) },
    givens
  );
  return {
    id: 'college',
    name: `${STUDENT.name}’s college`,
    short: 'College',
    icon: 'graduation-cap',
    year: STUDENT.starts,
    when: `September ${STUDENT.starts}`,
    count: result.collegePaid,
    made: `all ${all} years paid`,
    text:
      middle >= STUDENT.years - 0.0004
        ? `The fund pays for all ${all} years, ${fee}, in the middle run.`
        : `The fund pays for ${aboutYears(middle)} of the ${all} years, ${fee}.`,
    tip: !isSure
      ? `$100 more a month pays all ${all} in ${other.collegePaid} of 100.`
      : plan.college >= 100
        ? `$100 less a month pays all ${all} in ${other.collegePaid} of 100.`
        : 'The fund has enough as it is.',
    isShort,
  };
}

function stopGoal(plan: Choices, givens: Givens, result: Result): Goal {
  const { stop, lasts } = result;
  const isSure = lasts === 100;
  const other = resultOf(
    { ...plan, stopAt: plan.stopAt + (isSure ? -2 : 2) },
    givens
  );
  return {
    id: 'stop-work',
    name: 'Stop work',
    short: 'Stop work',
    icon: 'mountain-sun',
    year: PERSON.born + plan.stopAt,
    when: `${PERSON.born + plan.stopAt}, at ${plan.stopAt}`,
    count: lasts,
    made: `last to ${givens.lastTo}`,
    text: `The middle run has ${roundMoney(stop.half)} by then. One in ten has under ${roundMoney(stop.nine)}.`,
    tip: isSure
      ? `Two years less at work makes it ${other.lasts}.`
      : `Two more years at work makes it ${other.lasts}.`,
    isShort: lasts < 50,
  };
}

/**
 * How high the picture over the hills goes, and how far apart its lines are. The
 * top is a round figure with some sky over it, and the lines are as few as read
 * well.
 */
export function skyOf(most: number) {
  const top = Math.ceil(most / 5e5) * 5e5 + 2e5;
  for (let tens = 1e5; ; tens *= 10)
    for (const step of [5 * tens, 10 * tens, 20 * tens])
      if (top / step < 6) return { top, step };
}

/** Where the goals' stiles stand, without working out what would move them. */
export const stilesOf = (
  plan: Choices,
  result: Result
): Pick<Goal, 'year' | 'short'>[] => {
  const house = at(result.houseAt, 0.5);
  return [
    { short: 'House', year: house === NEVER ? null : yearOf(house) },
    { short: 'College', year: STUDENT.starts },
    { short: 'Stop work', year: PERSON.born + plan.stopAt },
  ];
};

/** The three goals, in the order they're drawn in. */
export function goalsOf(plan: Choices, givens: Givens): Goal[] {
  const result = resultOf(plan, givens);
  return [
    houseGoal(plan, givens, result),
    collegeGoal(plan, givens, result),
    stopGoal(plan, givens, result),
  ];
}

export interface Move {
  name: string;
  worse: { lasts: number; text: string };
  better: { lasts: number; text: string };
}

/** What moves the plan most, each change on its own, the widest first. */
export function movesOf(plan: Choices, givens: Givens) {
  const lasts = (change: Partial<Choices>) =>
    resultOf({ ...plan, ...change }, givens).lasts;
  const move = (
    name: string,
    one: Partial<Choices>,
    other: Partial<Choices>,
    say: (choices: Choices) => string
  ): Move => {
    // Which is better is up to the runs. Two more years at work can buy the
    // house, and leave less for later life.
    const [worse, better] = [one, other]
      .map(change => ({
        lasts: lasts(change),
        text: `at ${say({ ...plan, ...change })}`,
      }))
      .sort((a, b) => a.lasts - b.lasts);
    return { name, worse: worse!, better: better! };
  };
  const { returns, stopAt, spend, save } = plan;
  const moves = [
    move(
      'Return, a point either way',
      { returns: returns - 1 },
      { returns: returns + 1 },
      each => percent(each.returns)
    ),
    move(
      'Stop work two years either way',
      { stopAt: stopAt - 2 },
      { stopAt: stopAt + 2 },
      each => String(each.stopAt)
    ),
    move(
      'Spend $300 a month either way',
      { spend: spend + 300 },
      { spend: spend - 300 },
      each => money(each.spend)
    ),
    move(
      `Save $${Math.min(200, save || 200)} a month either way`,
      { save: Math.max(0, save - 200) },
      { save: save + Math.min(200, save || 200) },
      each => money(each.save)
    ),
  ].sort(
    (a, b) => b.better.lasts - b.worse.lasts - (a.better.lasts - a.worse.lasts)
  );
  const least = Math.min(...moves.map(({ worse }) => worse.lasts));
  /** Where the bars' scale starts: a round figure, with some room. */
  const from = Math.max(0, Math.floor((least - 10) / 10) * 10);
  return { moves, from };
}

// ---- What if ----

export const CHOICE_NAMES: Record<keyof Choices, string> = {
  save: 'Save for later life',
  stopAt: 'Stop work at',
  spend: 'Spend after that',
  house: 'Save for the house',
  college: 'Save for college',
  returns: 'Return after prices rise',
};
/** A choice as its slider writes it. */
export const sayChoice = (name: keyof Choices, amount: number) =>
  name === 'stopAt'
    ? String(amount)
    : name === 'returns'
      ? `${percent(amount)} a year`
      : `${money(amount)} a month`;
/** The same without the "a month", for what it was. */
export const sayShort = (name: keyof Choices, amount: number) =>
  name === 'stopAt'
    ? String(amount)
    : name === 'returns'
      ? percent(amount)
      : money(amount);

export const changesOf = (from: Choices, to: Choices) =>
  (Object.keys(CHOICE_NAMES) as (keyof Choices)[]).filter(
    name => from[name] !== to[name]
  );

export function whatIfHeadline(plan: Result, other: Result, changes: number) {
  const now = `${other.lasts} of 100`;
  if (changes === 0) return `${now}, as planned.`;
  if (other.lasts === plan.lasts) return `${now}, the same as planned.`;
  return `${now}, ${other.lasts > plan.lasts ? 'up' : 'down'} from ${plan.lasts}.`;
}
export const whatIfSummary = (changes: number) =>
  changes === 0
    ? 'Move a slider and see what it does. Nothing changes in the plan until you say so.'
    : `${upFirst(inWords(changes))} ${changes === 1 ? 'change' : 'changes'} from the plan. Both use the same thousand runs of luck, so the change is yours.`;

/** What a plan asks for over what a usual month leaves. */
export const over = (plan: Choices, givens: Pick<Givens, 'extra'>) =>
  putAway(plan, givens) - TOTALS.left;

const SHORT_SAID: Record<keyof Choices, (amount: number) => string> = {
  save: amount => `save ${money(amount)}`,
  stopAt: amount => `stop at ${amount}`,
  spend: amount => `spend ${money(amount)}`,
  house: amount => `${money(amount)} for the house`,
  college: amount => `${money(amount)} for college`,
  returns: amount => `a return of ${percent(amount)}`,
};
/** "Stop at 60, save $1,600": when work stops, and what else sets it apart,
    two things at most. */
export function versionLine(version: Choices, plan: Choices) {
  const apart = changesOf(plan, version)
    .filter(name => name !== 'stopAt')
    .slice(0, 2);
  const said = (apart.length ? apart : (['save'] as const)).map(name =>
    SHORT_SAID[name](version[name])
  );
  return [`Stop at ${version.stopAt}`, ...said].join(', ');
}

// ---- The budget ----

export type Limits = Record<string, number>;
export const limitTotal = (limits: Limits) =>
  LINES.reduce((sum, { id }) => sum + limits[id]!, 0);

export function monthOf(month: number, limits: Limits) {
  const rows = LINES.map(({ id, name, spent }) => ({
    id,
    name,
    spent: spent[month]!,
    limit: limits[id]!,
    over: spent[month]! - limits[id]!,
  })).sort((a, b) => b.over - a.over || b.spent - a.spent);
  const spent = spentIn(month);
  const limit = limitTotal(limits);
  const by = spent - limit;
  const worst = rows.filter(row => row.over > 0);
  // The lines that carry it: the fewest whose overs come to what it ran over
  // by, two at most.
  const blamed = worst.slice(0, (worst[0]?.over ?? 0) >= by ? 1 : 2);
  const names = upFirst(
    listOf(
      blamed.map(({ name }, index) =>
        index > 0 && !/^[A-Z][a-z]+’s/.test(name) ? name.toLowerCase() : name
      )
    )
  );
  const start = `${money(spent)} spent against a limit of ${money(limit)}.`;
  return {
    rows,
    spent,
    limit,
    by,
    headline:
      by > 0
        ? `${monthName(month)} ran ${money(by)} over.`
        : by < 0
          ? `${monthName(month)} came in ${money(-by)} under.`
          : `${monthName(month)} landed on its limit.`,
    summary:
      by > 0
        ? `${start} ${names} did it.`
        : worst.length
          ? `${start} ${names} went over all the same.`
          : `${start} Nothing went over.`,
  };
}

export function yearSummary(limits: Limits) {
  const limit = limitTotal(limits);
  const months = Array.from({ length: 12 }, (_, month) => month);
  const went = months.filter(month => spentIn(month) > limit);
  const average =
    months.reduce((sum, month) => sum + spentIn(month), 0) / months.length;
  return `Averaged ${money(average)} against a limit of ${money(limit)}. ${
    went.length === 0
      ? 'No month went over.'
      : went.length === 12
        ? 'Every month went over.'
        : `${listOf(went.map(monthName))} went over.`
  }`;
}

/** What a usual month of a line comes to, by its id. */
export const usual = (id: string) =>
  usualOf(LINES.find(line => line.id === id)!.spent);

export const SPENT_MONTHS = Array.from(
  { length: 12 },
  (_, month) => `${monthName(month)} ${SPENT_YEAR}`
);

/** What $100 more a month does for each thing it could go to. */
export function buysOf(plan: Choices, givens: Givens) {
  const now = resultOf(plan, givens);
  const since = (after: number, before: number) =>
    after === before ? 'No more than now' : `Up from ${before}`;
  const house = houseMoves(plan, givens, 100);
  const college = resultOf(
    { ...plan, college: plan.college + 100 },
    givens
  ).collegePaid;
  const later = resultOf({ ...plan, save: plan.save + 100 }, givens).lasts;
  const dearest = DEBTS[0]!;
  const sooner =
    payOff(givens).gone[0]! -
    payOff({ ...givens, extra: givens.extra + 100 }).gone[0]!;
  return [
    {
      icon: 'house',
      name: 'The house',
      gain: house.moved,
      text:
        house.after === NEVER
          ? 'Not before work stops'
          : house.before === NEVER
            ? when(house.after)
            : house.after === house.before
              ? when(house.after)
              : `${when(house.after)}, not ${when(house.before)}`,
    },
    {
      icon: 'graduation-cap',
      name: `${STUDENT.name}’s college`,
      gain: `All ${inWords(STUDENT.years)} years, in ${college} of 100`,
      text: since(college, now.collegePaid),
    },
    {
      icon: 'mountain-sun',
      name: 'Later life',
      gain: `${later} runs of 100 last`,
      text: since(later, now.lasts),
    },
    {
      icon: 'credit-card',
      name: 'The dearest debt',
      gain: sooner ? `${several(sooner, 'month')} sooner gone` : 'Gone as soon',
      text: `The ${dearest.name.toLowerCase()}, at ${percent(dearest.rate * 100)}`,
    },
  ];
}
