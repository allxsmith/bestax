import { useState } from 'react';
import { ReferenceDot, ReferenceLine } from 'recharts';
import { Flex, Icon, IconButton, Select } from '@allxsmith/bestax-bulma';
import {
  BarChart,
  Heatmap,
  LineChart,
  ScatterChart,
} from '@allxsmith/bestax-charts';
import { AXIS, BLUE, GRID, INK, MUTE, RED } from '../composites/chart';
import { useIsPhone } from '../composites/hooks';
import { Key, Keys } from '../composites/Key';
import { Page, Sheet } from '../composites/Page';
import {
  asked,
  billOf,
  byMonth,
  isOdd,
  meanOf,
  monthOf,
  monthsSince,
  ruleOf,
  sumOf,
  usedOn,
  wholeDays,
  type Month,
  type Rule,
} from '../data/energy';
import { useHouse, useReadings } from '../data/house';
import { useNotes } from '../data/notes';
import {
  dollars,
  kwh,
  longDay,
  monthName,
  shortDay,
  shortMonth,
  useWords,
} from '../data/words';
import { DegreeCost } from '../features/DegreeCost';
import { WhereItCameFrom, WhySentence } from '../features/WhereItCameFrom';
import { isSameDay, justBefore, midnightOf } from '../stat/time';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/** What the month has come to by each day, beside the one before it. */
function AgainstLast({ month }: { month: Month }) {
  const { price } = useWords();
  const isPhone = useIsPhone();
  const { days, whole, first, isNow } = month;
  const running = (list: Month['days']) =>
    list.map((_, at) => sumOf(list.slice(0, at + 1), usedOn) * price);
  const now = running(days);
  const before = running(whole);
  const length = Math.max(
    new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(),
    whole.length
  );
  const name = monthName(first);
  const beforeName = whole[0] ? monthName(whole[0].date) : 'The month before';
  const last = now[now.length - 1] ?? 0;
  return (
    <Sheet
      title={
        isNow ? 'This month against last' : `${name} against ${beforeName}`
      }
      lead="What it has come to by each day"
      aside={
        <Keys>
          <Key color={RED}>{name}</Key>
          <Key color={MUTE} shape="dashes">
            {beforeName}
          </Key>
        </Keys>
      }
    >
      <LineChart
        label={`What ${name} and ${beforeName} had come to by each day`}
        data={Array.from({ length }, (_, at) => ({
          day: at + 1,
          now: now[at],
          before: before[at],
        }))}
        dataKey="day"
        series={[
          {
            name: 'before',
            label: beforeName,
            color: MUTE,
            strokeDasharray: '5 5',
          },
          { name: 'now', label: name, color: RED },
        ]}
        hasDots={false}
        curveType="linear"
        strokeWidth={2.5}
        valueFormatter={value => dollars(value)}
        grid="both"
        gridProps={GRID}
        height={300}
        xAxisProps={{
          ...AXIS,
          ticks: isPhone ? [1, 10, 20, length] : [1, 5, 10, 15, 20, 25, length],
          interval: 0,
        }}
        yAxisProps={{ ...AXIS, width: 44, tickMargin: 4 }}
        chartProps={{ margin: { top: 10, right: 16, bottom: 0, left: 0 } }}
      >
        {isNow && <ReferenceLine x={days.length} stroke={INK} />}
        {days.length > 0 && (
          <ReferenceDot
            x={days.length}
            y={last}
            r={5}
            fill={RED}
            stroke="var(--bulma-scheme-main)"
            strokeWidth={2}
            label={{
              value: dollars(last),
              position: 'left',
              offset: 10,
              className: 'bar-label',
              fill: INK,
            }}
          />
        )}
      </LineChart>
    </Sheet>
  );
}

/** Each day by how cold it was and what it took, and the line this house keeps to. */
function Weather({ month, rule }: { month: Month; rule: Rule }) {
  const { now, days: all } = useHouse();
  const { degrees, unit } = useWords();
  const { notes } = useNotes();
  const isPhone = useIsPhone();
  const { days, first } = month;
  const since = new Date(first.getFullYear(), first.getMonth() - 2, 1);
  const shown = wholeDays(days, now);
  const recent = all.filter(({ date }) => date >= since && date < first);
  // On the first of a month there's only what came before it.
  const target = meanOf(shown.length ? shown : recent, day => day.target);
  // A trip's days keep to a line of their own, lower down.
  const isHome = (day: Month['days'][number]) =>
    Math.abs(day.target - target) < 4;
  const old = recent.filter(isHome);
  const point = (day: Month['days'][number]) => ({
    name: shortDay(day.date),
    outside: day.outside,
    used: usedOn(day),
  });
  const points = [...old, ...shown].map(({ outside }) => outside);
  if (!points.length)
    return (
      <Sheet title="What the weather did to it">
        <p className="quiet">There’s no whole day to show yet.</p>
      </Sheet>
    );
  const low = Math.floor((Math.min(...points) - 2) / 10) * 10;
  const high = Math.ceil(Math.max(...points) / 10) * 10;
  const top =
    Math.ceil(Math.max(...[...old, ...shown].map(usedOn), 10) / 10) * 10;
  const odd = shown.filter(day => isOdd(rule, day));
  const ends = [low + 2, high].map(x => ({ x, y: asked(rule, target, x) }));
  const before = [...new Set(old.map(({ date }) => monthName(date)))].join(
    ', '
  );
  return (
    <Sheet
      title="What the weather did to it"
      lead="Each dot is a day. Further left is colder, higher took more. A dot well above the line is a day worth asking about."
    >
      <Keys>
        <Key color={RED} shape="dot">
          {monthName(first)}
        </Key>
        <Key color={MUTE} shape="ring">
          {before}
        </Key>
      </Keys>
      <p className="axis-name">kWh a day</p>
      <ScatterChart
        label={`What each day took, by how cold it was: ${monthName(first)}, with ${before}`}
        series={[
          { name: 'old', label: before, data: old.map(point), color: MUTE },
          {
            name: 'month',
            label: monthName(first),
            data: shown.map(point),
            color: RED,
          },
        ]}
        dataKey={{ x: 'outside', y: 'used' }}
        nameKey="name"
        xAxisLabel="The day’s average outside"
        yAxisLabel="kWh"
        xValueFormatter={value => degrees(value)}
        valueFormatter={kwh}
        grid="both"
        gridProps={GRID}
        height={350}
        xAxisProps={{
          ...AXIS,
          domain: [low, high],
          ticks: Array.from(
            { length: (high - low) / 10 + 1 },
            (_, at) => low + at * 10
          ),
          ...(unit === 'c' && { interval: 0 }),
        }}
        yAxisProps={{
          ...AXIS,
          width: 36,
          tickMargin: 4,
          domain: [0, top],
          ticks: Array.from({ length: top / 10 + 1 }, (_, at) => at * 10),
          interval: 0,
          tickFormatter: String,
          label: undefined,
        }}
        scatterProps={{
          shape: ({
            cx,
            cy,
            name,
          }: {
            cx?: number;
            cy?: number;
            name?: string;
          }) => {
            const isMonth = shown.some(({ date }) => shortDay(date) === name);
            return (
              <circle
                cx={cx}
                cy={cy}
                r={isMonth ? 6 : 4.5}
                className={isMonth ? 'day-dot' : 'day-dot is-old'}
              />
            );
          },
        }}
        chartProps={{ margin: { top: 10, right: 12, bottom: 8, left: 0 } }}
      >
        <ReferenceLine
          segment={[ends[0], ends[1]]}
          stroke={INK}
          strokeWidth={1.5}
          strokeDasharray="5 5"
        />
        {odd.map(day => {
          const wrote = notes.find(({ at }) => isSameDay(at, day.date));
          return (
            <ReferenceDot
              key={day.date.getTime()}
              x={day.outside}
              y={usedOn(day)}
              r={11}
              fill="none"
              stroke={INK}
              strokeWidth={1.75}
              label={{
                value:
                  wrote && !isPhone
                    ? `${shortDay(day.date)}: ${wrote.text}`
                    : shortDay(day.date),
                position: 'top',
                offset: 10,
                className: 'dot-label',
                fill: INK,
              }}
            />
          );
        })}
      </ScatterChart>
    </Sheet>
  );
}

function EveryHour({ month }: { month: Month }) {
  const { now } = useHouse();
  const { hour } = useWords();
  const isPhone = useIsPhone();
  const { days, first } = month;
  const names = HOURS.map(at => hour(at * 60));
  const soFar = ({ date }: Month['days'][number], at: number) =>
    !isSameDay(date, now) || at <= now.getHours();
  return (
    <Sheet
      title={`Every hour of ${monthName(first)}`}
      lead="A stronger red took more. Across, it’s the schedule warming the house back up. Down, it’s the weather."
    >
      <Heatmap
        label={`kWh in each hour of ${monthName(first)}`}
        data={days.flatMap(day =>
          HOURS.filter(at => soFar(day, at)).map(at => ({
            day: shortDay(day.date),
            hour: names[at],
            kwh: day.heat[at] + day.cool[at],
          }))
        )}
        dataKey={{ x: 'hour', y: 'day', value: 'kwh' }}
        xCategories={names}
        yCategories={days.map(({ date }) => shortDay(date))}
        valueLabel="Used"
        labels={{ empty: 'Still to come' }}
        highColor={RED}
        lowColor={`color-mix(in oklab, ${RED} 8%, var(--bulma-scheme-main))`}
        domain={[
          0,
          Math.max(...days.flatMap(({ heat, cool }) => [...heat, ...cool])),
        ]}
        valueFormatter={value => value.toFixed(1)}
        unit=" kWh"
        legendPosition="top"
        height={days.length * 19.5 + 34}
        xAxisProps={{
          ...AXIS,
          ticks: names.filter((_, at) => at % (isPhone ? 6 : 3) === 0),
          interval: 0,
        }}
        yAxisProps={{
          ...AXIS,
          tickMargin: 6,
          interval: 0,
          width: isPhone ? 30 : 62,
          tickFormatter: (day: string) =>
            isPhone ? day.replace(/\D+/, '') : day,
        }}
        chartProps={{ margin: { top: 0, right: 0, bottom: 0, left: 0 } }}
      />
    </Sheet>
  );
}

/** One day's hours over the weather of the same hours: today, or the month's average day. */
function ByTheHour({ month }: { month: Month }) {
  const { house, now } = useHouse();
  const { clock, cost, degrees, hour } = useWords();
  const { days, first, isNow } = month;
  const midnight = midnightOf(now);
  const end = new Date(first.getFullYear(), first.getMonth() + 1, 1);
  const from = isNow ? midnight : first;
  const readings = useReadings(
    house.rooms[0].id,
    from,
    isNow ? now : justBefore(end)
  );
  const today = days.at(-1);
  const rows = HOURS.map(at => {
    const during = readings?.filter(one => one.at.getHours() === at) ?? [];
    const of = (day: Month['days'][number]) => day.heat[at] + day.cool[at];
    return {
      hour: hour(at * 60),
      used: isNow
        ? today && at <= now.getHours()
          ? of(today)
          : undefined
        : meanOf(days, of),
      outside: during.length ? meanOf(during, one => one.outside) : undefined,
    };
  });
  // Each hour as its bar says it, so the hours add up to the total.
  const total = sumOf(rows, row => Number((row.used ?? 0).toFixed(2)));
  const outsides = rows.flatMap(({ outside }) => outside ?? []);
  const edge = (of: (...all: number[]) => number, step: typeof Math.floor) =>
    outsides.length ? step(of(...outsides) / 10) * 10 : 0;
  const scale = [edge(Math.min, Math.floor), edge(Math.max, Math.ceil)];
  const ticks = rows.filter((_, at) => at % 6 === 0).map(row => row.hour);
  const margin = { top: 6, right: 0, bottom: 0, left: 0 };
  return (
    <Sheet
      title={isNow ? 'Today by the hour' : 'An average day by the hour'}
      lead={`${total.toFixed(2)} kWh, ${cost(total, true)}${isNow ? `, until ${clock(now)}` : ''}`}
    >
      <BarChart
        label={
          isNow
            ? 'kWh in each hour today'
            : 'kWh in each hour of an average day'
        }
        data={rows}
        dataKey="hour"
        series={[{ name: 'used', label: 'Used', color: RED }]}
        valueFormatter={value => value.toFixed(2)}
        unit=" kWh"
        gridProps={GRID}
        height={200}
        hasXAxis={false}
        yAxisProps={{
          ...AXIS,
          width: 40,
          tickMargin: 4,
          tickFormatter: String,
        }}
        barProps={{ radius: [3, 3, 0, 0], maxBarSize: 24 }}
        chartProps={{ margin }}
      />
      <p className="axis-name">Outside, over the same hours</p>
      <LineChart
        label="Outside in each of the same hours"
        data={rows}
        dataKey="hour"
        series={[{ name: 'outside', label: 'Outside', color: BLUE }]}
        hasDots={false}
        strokeWidth={2.5}
        valueFormatter={degrees}
        gridProps={GRID}
        height={110}
        xAxisProps={{
          ...AXIS,
          ticks,
          interval: 0,
          padding: { left: 10, right: 10 },
        }}
        yAxisProps={{
          ...AXIS,
          width: 40,
          tickMargin: 4,
          domain: scale,
          ticks: scale,
        }}
        chartProps={{ margin }}
      />
    </Sheet>
  );
}

function TwelveMonths() {
  const { days, now } = useHouse();
  const isPhone = useIsPhone();
  return (
    <Sheet
      title="Twelve months"
      lead={`kWh. ${monthName(now)} isn’t finished.`}
      aside={
        <Keys>
          <Key color={RED} shape="square">
            Heat
          </Key>
          <Key color={BLUE} shape="square">
            Cool
          </Key>
        </Keys>
      }
    >
      <BarChart
        className="has-names"
        label="kWh in each of the last twelve months, to heat and to cool"
        type="stacked"
        data={byMonth(days, now).map(({ first, heat, cool }) => ({
          month: shortMonth(first),
          heat,
          cool,
        }))}
        dataKey="month"
        series={[
          { name: 'heat', label: 'Heat', color: RED },
          { name: 'cool', label: 'Cool', color: BLUE },
        ]}
        valueFormatter={value => Math.round(value).toLocaleString('en-US')}
        unit=" kWh"
        gridProps={GRID}
        height={338}
        xAxisProps={{ ...AXIS, interval: isPhone ? 1 : 0 }}
        yAxisProps={{
          ...AXIS,
          width: 46,
          tickMargin: 4,
          tickFormatter: String,
        }}
        barProps={{
          radius: 2,
          maxBarSize: 30,
          stroke: 'var(--bulma-scheme-main)',
          strokeWidth: 1,
        }}
        chartProps={{ margin: { top: 6, right: 0, bottom: 0, left: 0 } }}
      />
    </Sheet>
  );
}

const keyOf = (first: Date) => `${first.getFullYear()}-${first.getMonth()}`;

export function Energy() {
  const { days, house, now } = useHouse();
  const { price } = useWords();
  const months = monthsSince(house.since, now);
  const [picked, setPicked] = useState(0);
  const first = months[picked];
  const month = monthOf(days, first, now);
  // Two months more than the one it's for, so that the line has enough to go by.
  const since = new Date(first.getFullYear(), first.getMonth() - 2, 1);
  const end = new Date(first.getFullYear(), first.getMonth() + 1, 1);
  const rule = ruleOf(
    wholeDays(days, now).filter(({ date }) => date >= since && date < end)
  );
  const { cost, more } = billOf(month, price);
  const before = month.whole[0] ? monthName(month.whole[0].date) : '';
  const name = monthName(first);
  const by = month.isNow ? ' by now' : '';
  const last = month.days.at(-1);
  return (
    <Page
      title="Energy"
      heading={`${name} ${month.isNow ? 'has cost' : 'cost'} ${dollars(cost)}${month.isNow ? ' so far' : ''}, ${
        more === 0
          ? `the same as ${before}${by}`
          : `${dollars(Math.abs(more))} ${more > 0 ? 'more' : 'less'} than ${before}${by}`
      }`}
      lead={
        <>
          {month.isNow && last
            ? month.days.length > month.whole.length
              ? `${month.days.length} days beside all ${month.whole.length} of ${before}, at the same price.`
              : `The same ${month.days.length} days at the same price, to ${longDay(last.date)}.`
            : 'Each month whole, at the same price.'}{' '}
          <WhySentence month={month} rule={rule} />
        </>
      }
      action={
        <Flex gap="2">
          <IconButton
            icon={<Icon name="chevron-left" />}
            aria-label="The month before"
            disabled={picked === months.length - 1}
            onClick={() => setPicked(picked + 1)}
          />
          {picked > 0 && (
            <IconButton
              icon={<Icon name="chevron-right" />}
              aria-label="The month after"
              onClick={() => setPicked(picked - 1)}
            />
          )}
          <Select
            aria-label="Month"
            fieldClassName="is-plain"
            value={keyOf(first)}
            onChange={event =>
              setPicked(
                months.findIndex(one => keyOf(one) === event.target.value)
              )
            }
          >
            {months.map(one => (
              <option key={keyOf(one)} value={keyOf(one)}>
                {monthName(one)} {one.getFullYear()}
              </option>
            ))}
          </Select>
        </Flex>
      }
    >
      <div className="sheets is-first">
        <AgainstLast month={month} />
        <WhereItCameFrom month={month} rule={rule} />
      </div>
      <div className="sheets">
        <Weather month={month} rule={rule} />
        <DegreeCost month={month} rule={rule} />
      </div>
      <EveryHour month={month} />
      <div className="sheets">
        <ByTheHour month={month} />
        <TwelveMonths />
      </div>
    </Page>
  );
}
