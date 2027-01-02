/**
 * Where the extra came from: what the weather, the target and any odd day each
 * added to this month's cost, or took off it. It looks back, and changes
 * nothing. This file is all of it. To do without, delete it and the lines that
 * import it.
 */
import { BarChart } from '@allxsmith/bestax-charts';
import { barLabel } from '../composites/barLabel';
import { AXIS, BLUE, GRID, INK, MUTE, RED } from '../composites/chart';
import { useIsPhone } from '../composites/hooks';
import { Sheet } from '../composites/Page';
import {
  isOdd,
  overRule,
  sumOf,
  usedOn,
  wholeDays,
  type Month,
  type Rule,
} from '../data/energy';
import { useNotes } from '../data/notes';
import {
  count,
  dollars,
  longDay,
  monthName,
  shortDay,
  useWords,
} from '../data/words';
import { isSameDay } from '../stat/time';

interface Why {
  /** How many more days it has. */
  more: number;
  /** How many degrees colder a day was, on average. */
  colder: number;
  /** And how many lower the house was kept. */
  lower: number;
  length: number;
  weather: number;
  target: number;
  odd: number;
  rest: number;
}

/** Splits the difference, in kWh, by the house's own rule. */
function whyOf({ days, before, part, partBefore }: Month, rule: Rule): Why {
  // The last day counts for as much of it as has gone by, in both months.
  const over = (
    list: Month['days'],
    of: (day: Month['days'][number]) => number
  ) => {
    const last = list === days ? part : partBefore;
    return list.reduce(
      (sum, day, at) => sum + of(day) * (at === list.length - 1 ? last : 1),
      0
    );
  };
  const many = (list: Month['days']) =>
    Math.max(
      1,
      over(list, () => 1)
    );
  const more = days.length && before.length ? many(days) - many(before) : 0;
  const length = (more * sumOf(before, usedOn)) / many(before);
  const perDay = {
    colder:
      over(before, day => day.outside) / many(before) -
      over(days, day => day.outside) / many(days),
    lower:
      over(before, day => day.target) / many(before) -
      over(days, day => day.target) / many(days),
  };
  const weather = rule.perDegree * perDay.colder * many(days);
  const target = -rule.perDegree * perDay.lower * many(days);
  const oddIn = (list: Month['days']) =>
    sumOf(
      list.filter(day => isOdd(rule, day)),
      day => overRule(rule, day)
    );
  const odd = oddIn(days) - oddIn(before);
  const extra = sumOf(days, usedOn) - sumOf(before, usedOn);
  return {
    ...perDay,
    more,
    length,
    weather,
    target,
    odd,
    rest: extra - length - weather - target - odd,
  };
}

/** The same in a sentence, for under the page's heading. */
export function WhySentence({ month, rule }: { month: Month; rule: Rule }) {
  const { apart } = useWords();
  const { colder, lower, weather, target } = whyOf(month, rule);
  const sky =
    Math.abs(colder) < 1
      ? 'It was about as cold outside'
      : `It averaged ${apart(Math.abs(colder))} ${colder > 0 ? 'colder' : 'warmer'} outside`;
  const isAgainst = Math.sign(weather) !== Math.sign(target);
  const house =
    Math.abs(lower) < 0.5
      ? ''
      : `, and keeping the house ${apart(Math.abs(lower)) === '1°' ? 'a degree' : apart(Math.abs(lower))} ${lower > 0 ? 'lower' : 'warmer'} ${
          lower > 0
            ? isAgainst
              ? 'won a little of it back'
              : 'saved a little more'
            : isAgainst
              ? 'took a little of it back'
              : 'added a little to it'
        }`;
  return `${sky}${house}.`;
}

export function WhereItCameFrom({ month, rule }: { month: Month; rule: Rule }) {
  const { apart, price } = useWords();
  const { notes } = useNotes();
  const isPhone = useIsPhone();
  const { days, before, whole, first, isNow } = month;
  const why = whyOf(month, rule);
  const cost = sumOf(days, usedOn) * price;
  const was = sumOf(before, usedOn) * price;
  const extra = cost - was;
  const names = {
    was: whole[0] ? monthName(whole[0].date) : 'Before',
    now: monthName(first),
  };
  const short = (name: string) => (isPhone ? name.slice(0, 3) : name);
  const oddDays = wholeDays(days, new Date(0)).filter(day => isOdd(rule, day));
  const wrote =
    oddDays.length === 1 &&
    notes.find(({ at }) => isSameDay(at, oddDays[0].date));
  const step = (name: string, kwh: number) => ({
    step: name,
    dollars: kwh * price,
    color: kwh > 0 ? RED : BLUE,
  });
  // Under half a dollar is a line too thin to see, so it goes in with the rest.
  const shown = [
    step(
      count(
        Math.round(Math.abs(why.more)),
        why.more > 0 ? 'more day' : 'fewer day'
      ),
      why.length
    ),
    step(why.colder > 0 ? 'Colder days' : 'Warmer days', why.weather),
    step(
      `${apart(Math.abs(why.lower))} ${why.lower > 0 ? 'lower' : 'warmer'}`,
      why.target
    ),
    step(
      wrote
        ? wrote.text
        : oddDays.length === 1
          ? shortDay(oddDays[0].date)
          : 'Odd days',
      why.odd
    ),
  ];
  const seen = shown.filter(one => Math.abs(one.dollars) >= 0.5);
  const rest = extra - sumOf(seen, one => one.dollars);
  const rows = [
    { step: short(names.was), dollars: was, standalone: true, color: MUTE },
    ...seen,
    ...(Math.abs(rest) >= 0.5 ? [step('The rest', rest / price)] : []),
    { step: short(names.now), dollars: cost, standalone: true, color: INK },
  ];
  const signed = (value: number) =>
    `${value < 0 ? '−' : '+'}${dollars(Math.abs(value))}`;
  return (
    <Sheet
      title={
        Math.round(extra) === 0
          ? 'What moved, and came out even'
          : extra > 0
            ? `Where the extra ${dollars(extra)} came from`
            : `Where the ${dollars(-extra)} went`
      }
      lead={`From ${names.was}’s ${dollars(was)} to ${names.now}’s ${dollars(cost)}${isNow && days.length ? `, by ${longDay(days[days.length - 1].date)}` : ''}`}
    >
      <BarChart
        label={`What took ${names.was}’s cost to ${names.now}’s`}
        description={`${count(seen.length, 'reason')}, from ${dollars(was)} to ${dollars(cost)}.`}
        className="has-names"
        type="waterfall"
        data={rows}
        dataKey="step"
        series={[{ name: 'dollars', label: 'Dollars', color: RED }]}
        valueFormatter={value => dollars(value)}
        gridProps={GRID}
        height={300}
        xAxisProps={{
          ...AXIS,
          interval: 0,
          height: isPhone ? 58 : 46,
          tick: { width: isPhone ? 38 : 72, fill: MUTE },
        }}
        yAxisProps={{ ...AXIS, width: 44, tickMargin: 4 }}
        barProps={{
          radius: 2,
          maxBarSize: 52,
          label: barLabel(rows, row =>
            'standalone' in row ? dollars(row.dollars) : signed(row.dollars)
          ),
        }}
        chartProps={{ margin: { top: 24, right: 0, bottom: 0, left: 0 } }}
      />
    </Sheet>
  );
}
