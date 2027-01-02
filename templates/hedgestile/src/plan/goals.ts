// What each goal's own page says and draws: when it's reached, what would move
// it, and what happens after.
import { OWNED, RANGES, STUDENT, type Choices, type Givens } from './figures';
import { at, NEVER, ofHundred, RUNS, resultOf, type Result } from './model';
import {
  aboutYears,
  houseMoves,
  inWords,
  money,
  shortMonth,
  usual,
  when,
  yearOf,
  type Goal,
} from './write';

export interface Bar {
  /** The bar's name in full, for the table and the tooltip. */
  name: string;
  /** The same on the axis, short, with a year under it where one starts. */
  short: string;
  tiny: string;
  under: string;
  count: number;
}
export interface Change {
  name: string;
  note: string;
  value: string;
  /** What it does to the plan, to try on all of it. */
  tries: Partial<Choices>;
}
export interface GoalPage {
  title: string;
  lead: string;
  chart: { title: string; text: string; bars: Bar[]; none: string };
  changes: { title: string; text: string; list: Change[] };
  /** The change to try on the whole plan, unless there's no room for one. */
  toTry: Change | undefined;
  after: { title: string; text: string };
}

const there = (id: (typeof OWNED)[number]['id']) =>
  money(OWNED.find(each => each.id === id)!.amount);

/** Whether a slider goes that far, since nothing past its end can be tried. */
const fits = ({ tries }: { tries: Partial<Choices> }) =>
  Object.entries(tries).every(([name, amount]) => {
    const { min, max } = RANGES[name as keyof Choices];
    return amount >= min && amount <= max;
  });

/** "10 more runs last to 95", for a change in the count of them. */
const moreRuns = (more: number, many: string, one: string) =>
  more === 0
    ? 'The same as now'
    : `${Math.abs(more)} ${more > 0 ? 'more' : 'fewer'} ${Math.abs(more) === 1 ? `run ${one}` : `runs ${many}`}`;

/** How long each bar of months is, and how the page says so. */
const SPANS = [
  { months: 1, said: 'the month' },
  { months: 2, said: 'the two months' },
  { months: 3, said: 'the quarter' },
  { months: 6, said: 'the half-year' },
  { months: 12, said: 'the year' },
  { months: 24, said: 'the two years' },
  { months: 60, said: 'the five years' },
  { months: 120, said: 'the ten years' },
];
const MOST_BARS = 10;

/** The months the deposit is reached in, as ten bars at most. */
function houseBars(result: Result) {
  const months = result.houseAt.filter(month => month < NEVER);
  const never = ofHundred(RUNS - months.length);
  const tail = never
    ? ` The other ${never} don’t get there before work stops.`
    : '';
  if (months.length === 0)
    return { bars: [], text: 'Runs of 100, by when it’s reached.' };
  // One run in a hundred at each end is left off, or the far ones would
  // squeeze the rest.
  const first = at(months, 0.01) - 1;
  const last = at(months, 0.99) - 1;
  const span =
    SPANS.find(
      each =>
        Math.floor(last / each.months) - Math.floor(first / each.months) <
        MOST_BARS
    ) ?? SPANS.at(-1)!;
  const bars: Bar[] = [];
  const from = Math.floor(first / span.months);
  for (let index = from; index * span.months <= last; index += 1) {
    const start = index * span.months;
    const end = start + span.months - 1;
    const count = months.filter(
      month => month - 1 >= start && month - 1 <= end
    ).length;
    const isYears = span.months >= 12;
    const year = String(yearOf(start + 1));
    const ends = String(yearOf(end + 1));
    bars.push({
      name: isYears
        ? year === ends
          ? year
          : `${year} to ${ends}`
        : span.months === 1
          ? when(start + 1)
          : `${shortMonth(start)} to ${when(end + 1)}`,
      short: isYears
        ? year
        : span.months === 1
          ? shortMonth(start)
          : `${shortMonth(start)}–${shortMonth(end)}`,
      tiny: isYears ? year.slice(2) : shortMonth(start),
      under: !isYears && (index === from || start % 12 === 0) ? year : '',
      count: ofHundred(count),
    });
  }
  return {
    bars,
    text: `Runs of 100, by ${span.said} it’s reached in.${tail}`,
  };
}

function housePage(plan: Choices, givens: Givens, result: Result): GoalPage {
  const middle = at(result.houseAt, 0.5);
  const isMissed = result.houseAt.at(-1) === NEVER;
  const change = (by: number, name: string): Change => {
    const { after, moved } = houseMoves(plan, givens, by);
    return {
      name,
      tries: { house: plan.house + by },
      note: moved,
      value: after === NEVER ? 'Never' : when(after),
    };
  };
  const list = [
    change(100, 'Put in $100 more a month'),
    change(200, 'Put in $200 more'),
    ...(plan.house > 0
      ? [
          change(
            -Math.min(100, plan.house),
            `Put in ${money(Math.min(100, plan.house))} less`
          ),
        ]
      : []),
  ].filter(fits);
  return {
    title:
      middle === NEVER
        ? 'A house, but not before work stops.'
        : `A house, around ${when(middle)}.`,
    lead: `${money(givens.deposit)} for the deposit. ${there('house')} is there, and ${money(plan.house)} a month is going in.`,
    chart: {
      title: 'When the deposit is there',
      ...houseBars(result),
      none: 'No run gets to the deposit before work stops. Put more in each month, or aim for less.',
    },
    changes: {
      title: 'What changes the date',
      text: 'Each on its own, from the plan.',
      list,
    },
    toTry: list[0],
    after: {
      title: 'After that',
      text: `${plan.house && middle !== NEVER ? `The ${money(plan.house)} a month moves to later life. ` : ''}${isMissed ? 'Where work stops first, what’s in the fund goes to later life. ' : ''}We count the mortgage as ${money(usual('rent'))} a month, what the rent was, and leave the house itself out of the hills, since you can’t spend it.`,
    },
  };
}

const ORDER = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];

function collegePage(plan: Choices, givens: Givens, result: Result): GoalPage {
  const middle = at(result.collegeYears, 0.5);
  const all = inWords(STUDENT.years);
  const change = (by: number, name: string): Change => {
    const tries = { college: plan.college + by };
    const paid = resultOf({ ...plan, ...tries }, givens).collegePaid;
    const more = paid - result.collegePaid;
    return {
      name,
      tries,
      note: moreRuns(more, 'pay for it all', 'pays for it all'),
      value: `${paid} of 100`,
    };
  };
  const list = [
    change(50, 'Put in $50 more a month'),
    change(100, 'Put in $100 more'),
    change(150, 'Put in $150 more'),
  ].filter(fits);
  return {
    title:
      middle >= STUDENT.years - 0.0004
        ? `${STUDENT.name}’s college, all ${all} years.`
        : `${STUDENT.name}’s college, ${aboutYears(middle)} of ${all} years.`,
    lead: `${money(givens.tuition)} a year from September ${STUDENT.starts}. ${there('college')} is there, and ${money(plan.college)} a month is going in.`,
    chart: {
      title: 'How far the fund goes',
      text: 'Runs of 100 where it pays for the whole of each year.',
      bars: Array.from({ length: STUDENT.years }, (_, year) => ({
        name: `${ORDER[year]} year`,
        short: `${ORDER[year]} year`,
        tiny: ORDER[year]!,
        under: '',
        count: ofHundred(
          result.collegeYears.filter(paid => paid >= year + 1 - 0.0004).length
        ),
      })),
      none: '',
    },
    changes: {
      title: 'What pays for more',
      text: 'Each on its own, from the plan.',
      list,
    },
    toTry: list[1] ?? list[0],
    after: {
      title: 'After that',
      text: `${plan.college ? `Once college starts, the ${money(plan.college)} a month moves to later life. ` : ''}What the fund can’t pay, and what’s left in it after ${all} years, both stay out of the hills.`,
    },
  };
}

/** The ages the money runs out at, five years to a bar. */
function outBars(result: Result, givens: Givens): Bar[] {
  const { outAt } = result;
  if (outAt.length === 0) return [];
  const bars: Bar[] = [];
  for (
    let from = Math.floor(outAt[0]! / 5) * 5;
    from < givens.lastTo;
    from += 5
  ) {
    const to = Math.min(from + 5, givens.lastTo) - 1;
    const ages = from === to ? String(from) : `${from}–${to}`;
    bars.push({
      name: from === to ? `At ${from}` : `${from} to ${to}`,
      short: ages,
      tiny: ages,
      under: '',
      count: ofHundred(outAt.filter(age => age >= from && age < to + 1).length),
    });
  }
  return bars;
}

function stopPage(plan: Choices, givens: Givens, result: Result): GoalPage {
  const change = (tries: Partial<Choices>, name: string): Change => {
    const { lasts } = resultOf({ ...plan, ...tries }, givens);
    const more = lasts - result.lasts;
    return {
      name,
      tries,
      note: moreRuns(
        more,
        `last to ${givens.lastTo}`,
        `lasts to ${givens.lastTo}`
      ),
      value: `${lasts} of 100`,
    };
  };
  const years = Math.min(2, RANGES.stopAt.max - plan.stopAt) || 2;
  const waits = givens.pensionAt - plan.stopAt;
  const list = [
    change(
      { stopAt: plan.stopAt + years },
      years === 1 ? 'Work one more year' : 'Work two more years'
    ),
    change({ spend: plan.spend - 300 }, 'Spend $300 less a month'),
    change({ save: plan.save + 200 }, 'Put away $200 more a month'),
  ].filter(fits);
  return {
    title: `Stop work at ${plan.stopAt}, in ${result.stop.year}.`,
    lead: `${money(plan.spend)} a month to live on after that. ${there('retirement')} is there, and ${money(plan.save)} a month is going in.`,
    chart: {
      title: 'When the money runs out',
      text: `Runs of 100, by how old you are. The other ${result.lasts} last to ${givens.lastTo}.`,
      bars: outBars(result, givens),
      none: `It doesn’t. Every run lasts to ${givens.lastTo}.`,
    },
    changes: {
      title: 'What makes it last',
      text: 'Each on its own, from the plan.',
      list,
    },
    toTry: list[0],
    after: {
      title: 'After that',
      text:
        givens.pension === 0
          ? `All ${money(plan.spend)} a month comes out of savings, for ${givens.lastTo - plan.stopAt} years.`
          : waits > 0
            ? `For the first ${waits === 1 ? 'year' : `${inWords(waits)} years`} all ${money(plan.spend)} a month comes out of savings. From ${givens.pensionAt} a pension of ${money(givens.pension)} takes some of the weight.`
            : `A pension of ${money(givens.pension)} has started by then, so ${money(Math.max(0, plan.spend - givens.pension))} a month comes out of savings.`,
    },
  };
}

export const isGoal = (id: string | undefined): id is Goal['id'] =>
  id === 'house' || id === 'college' || id === 'stop-work';

export function goalPage(
  id: Goal['id'],
  plan: Choices,
  givens: Givens
): GoalPage {
  const result = resultOf(plan, givens);
  return { house: housePage, college: collegePage, 'stop-work': stopPage }[id](
    plan,
    givens,
    result
  );
}
