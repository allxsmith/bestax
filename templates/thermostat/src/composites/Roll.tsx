/**
 * A strip of recorder paper: a pen for inside, a pen for outside, the target
 * ruled across it, when the system ran along the foot, and what people wrote at
 * the top. Point at it, or move along it with the arrow keys, to read a moment.
 */
import { useMemo, useState, type PointerEvent } from 'react';
import { Table, Tbody, Td, Th, Thead, Tr } from '@allxsmith/bestax-bulma';
import { shortDay, shortWeekday, useWords } from '../data/words';
import type { Doing, Reading } from '../stat';
import { HOUR, isSameDay, MINUTE } from '../stat/time';
import { useWidth } from './hooks';

const TEN = 10 * MINUTE;
const FOOT = 30;
const NAMES = 24;

export interface RollMark {
  at: Date;
  text: string;
}

interface RollProps {
  /** What it shows, for a screen reader: "Today, inside and outside". */
  label: string;
  readings: readonly Reading[];
  from: Date;
  to: Date;
  height: number;
  /** Where the paper is ruled heavily, and the words under each line. */
  ticks: readonly {
    at: Date;
    label: string;
    /** In the table, for a line with no room for its words. */
    name?: string;
  }[];
  marks?: readonly RollMark[];
  /** The target from the last reading on, for a strip that runs past now. */
  ahead?: (at: Date) => number;
  /** Draws the pens where the last reading is, which is now. */
  hasPens?: boolean;
  /** Each day's hours as one bar, where ten minutes are too thin to see. */
  isByDay?: boolean;
}

interface Run {
  from: number;
  to: number;
  doing: Doing;
}

/** Each stretch the system ran without a rest. */
function runsIn(readings: readonly Reading[]): Run[] {
  const runs: Run[] = [];
  for (const { at, doing } of readings) {
    if (!doing) continue;
    const time = at.getTime();
    const last = runs.at(-1);
    if (last && last.to === time && last.doing === doing) last.to = time + TEN;
    else runs.push({ from: time, to: time + TEN, doing });
  }
  return runs;
}

/** Hours it ran on each day, as a share of the day that ran most. */
function daysIn(readings: readonly Reading[]) {
  const days: { from: number; hours: number }[] = [];
  for (const { at, doing } of readings) {
    const last = days.at(-1);
    if (!last || !isSameDay(new Date(last.from), at))
      days.push({ from: at.getTime(), hours: 0 });
    if (doing) days[days.length - 1].hours += 1 / 6;
  }
  const most = Math.max(1, ...days.map(({ hours }) => hours));
  return days.map(day => ({ ...day, share: day.hours / most }));
}

/** Two rows of words at the top, so that close ones don't run together. */
function placed(
  marks: readonly RollMark[],
  x: (at: number) => number,
  width: number
) {
  const ends = [-Infinity, -Infinity];
  return marks
    .toSorted((a, b) => a.at.getTime() - b.at.getTime())
    .map(mark => {
      const at = x(mark.at.getTime());
      const long = mark.text.length * 7.6 + 12;
      const isEnd = at + long > width;
      const start = isEnd ? at - long : at;
      const row = ends.findIndex(end => start > end);
      if (row >= 0) ends[row] = start + long;
      return { ...mark, x: at, isEnd, row };
    });
}

type Point = readonly [x: number, y: number];

/** From a dot to the baseline of its words: just over it or under it, and then further. */
const OFFSETS = [-11, 20, -18, 27, -25, 34, -32, 41, -39, 48, -46, 55];

/**
 * How far from its dot a pen's words hide the least of the lines, its own
 * before any other, and as near as they can be where two are as clear.
 */
function clearest(
  dot: Point,
  long: number,
  own: readonly Point[],
  others: readonly Point[][],
  [top, foot]: readonly [number, number]
) {
  const [right, middle] = dot;
  const hidden = (line: readonly Point[], baseline: number) =>
    line.reduce((sum, [x, y], index) => {
      const before = line[index - 1];
      if (!before || x < right - 14 - long || before[0] > right - 10)
        return sum;
      const isOver =
        Math.max(y, before[1]) > baseline - 14 &&
        Math.min(y, before[1]) < baseline + 6;
      return isOver ? sum + Math.max(1, x - before[0]) : sum;
    }, 0);
  let best = { offset: OFFSETS[0], cost: Infinity };
  for (const offset of OFFSETS) {
    const baseline = middle + offset;
    if (baseline - 14 < top || baseline + 6 > foot) continue;
    const cost =
      hidden(own, baseline) * 100 +
      others.reduce((sum, line) => sum + hidden(line, baseline), 0);
    if (cost < best.cost) best = { offset, cost };
  }
  return best.offset;
}

/** The words under the lines, less those that would run into the one before. */
function named(
  ticks: RollProps['ticks'],
  x: (at: number) => number,
  width: number
) {
  let end = -Infinity;
  return ticks.flatMap(({ at, label }, index) => {
    const left = x(at.getTime());
    const long = label.length * 7.7;
    const isFirst = left < 20;
    const isLast = index === ticks.length - 1 && left > width - 24;
    const from = isFirst ? 6 : isLast ? left - long : left - long / 2;
    if (!label || from < end + 4) return [];
    end = from + long;
    const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle';
    return { at, label, x: isFirst ? 6 : left, anchor } as const;
  });
}

function Drawing({
  readings,
  from,
  to,
  height,
  ticks,
  marks = [],
  ahead,
  hasPens,
  isByDay,
  width,
  read,
}: Omit<RollProps, 'label'> & { width: number; read: Reading | undefined }) {
  const { degrees } = useWords();
  const start = from.getTime();
  const span = to.getTime() - start;
  const x = (at: number) => ((at - start) / span) * width;
  const notes = placed(marks, x, width);
  const rows = Math.max(0, ...notes.map(({ row }) => row + 1));
  const top = rows ? 14 + rows * 20 : 12;
  const base = height - NAMES - FOOT;
  const all = readings.flatMap(({ inside, outside }) => [inside, outside]);
  const low = Math.min(5, ...all.map(one => one - 4));
  const high = Math.max(76, ...all.map(one => one + 4));
  const y = (degree: number) =>
    top + (1 - (degree - low) / (high - low)) * (base - top);
  // No more points than the paper has places for.
  const every = Math.max(1, Math.floor(readings.length / Math.max(1, width)));
  const drawn = readings.filter(
    (_, index) => index % every === 0 || index === readings.length - 1
  );
  const pen = (of: (one: Reading) => number) =>
    drawn
      .map(
        (one, index) =>
          `${index ? 'L' : 'M'}${x(one.at.getTime()).toFixed(1)} ${y(of(one)).toFixed(1)}`
      )
      .join('');
  const ruled = (list: readonly { at: Date; target: number }[]) =>
    list
      .map(({ at, target }, index) => {
        const left = x(at.getTime()).toFixed(1);
        if (!index) return `M${left} ${y(target).toFixed(1)}`;
        return target === list[index - 1].target && index < list.length - 1
          ? ''
          : `H${left}V${y(target).toFixed(1)}`;
      })
      .join('');
  const last = readings.at(-1);
  const future: { at: Date; target: number }[] = [];
  if (ahead && last)
    for (let at = last.at.getTime(); at <= to.getTime(); at += TEN)
      future.push({ at: new Date(at), target: ahead(new Date(at)) });
  const lines: number[] = [];
  for (let degree = Math.ceil(low / 10) * 10; degree < high; degree += 10)
    lines.push(degree);
  const ran = readings.some(({ doing }) => doing === 'cool') ? 'On' : 'Heat on';
  // Too near the paper's end to name a pen after it.
  const isCramped = last !== undefined && x(last.at.getTime()) > width - 80;
  const pointsOf = (of: (one: Reading) => number) =>
    drawn.map(one => [x(one.at.getTime()), y(of(one))] as const);
  const wordsOf = (side: 'inside' | 'outside', one: Reading) =>
    `${side === 'inside' ? 'Inside' : width < 500 ? 'Out' : 'Outside'} ${degrees(one[side])}`;
  /** Before the dot there are lines to keep clear of, and after it only what's ahead. */
  const offsetOf = (side: 'inside' | 'outside', one: Reading) => {
    if (!isCramped) return side === 'inside' ? -11 : 5;
    const other = side === 'inside' ? 'outside' : 'inside';
    return clearest(
      [x(one.at.getTime()), y(one[side])],
      wordsOf(side, one).length * 7.4,
      pointsOf(reading => reading[side]),
      [
        pointsOf(reading => reading[other]),
        pointsOf(reading => reading.target),
      ],
      [top, base]
    );
  };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
    >
      <g className="roll-rules">
        {ticks.map(({ at }, index) => {
          const left = x(at.getTime());
          const next = ticks[index + 1];
          const middle = next ? (left + x(next.at.getTime())) / 2 : undefined;
          return (
            <g key={at.getTime()}>
              <path d={`M${left} ${top}V${base + FOOT}`} className="is-heavy" />
              {middle !== undefined && (
                <path d={`M${middle} ${top}V${base + FOOT}`} />
              )}
            </g>
          );
        })}
        {lines.map(degree => (
          <path
            key={degree}
            d={`M0 ${y(degree)}H${width}`}
            className={degree % 20 ? 'is-heavy' : undefined}
          />
        ))}
      </g>
      <rect y={base} width={width} height={FOOT} className="roll-foot" />
      {isByDay
        ? daysIn(readings).map(({ from: day, share }) => (
            <rect
              key={day}
              x={x(day) + 2}
              width={Math.max(2, x(day + 24 * HOUR) - x(day) - 4)}
              y={base + FOOT - 4 - share * (FOOT - 8)}
              height={share * (FOOT - 8)}
              className="roll-heat"
            />
          ))
        : runsIn(readings).map(run => (
            <rect
              key={run.from}
              x={x(run.from)}
              width={Math.max(1.5, x(run.to) - x(run.from))}
              y={base + 8}
              height={FOOT - 14}
              className={`roll-${run.doing}`}
            />
          ))}
      <g className="roll-names">
        {lines
          .filter(degree => degree % 20 && degree > low + 6)
          .map(degree => (
            <text key={degree} x="6" y={y(degree) - 5} className="figure">
              {degrees(degree)}
            </text>
          ))}
        <text x="6" y={base - 6}>
          {isByDay ? 'Hours a day it was on' : ran}
        </text>
        {named(ticks, x, width).map(({ at, label, x: left, anchor }) => (
          <text
            key={at.getTime()}
            x={left}
            y={height - 7}
            textAnchor={anchor}
            className="figure"
          >
            {label}
          </text>
        ))}
      </g>
      <path d={ruled(readings)} className="roll-target" />
      <path d={ruled(future)} className="roll-target is-ahead" />
      <path d={pen(one => one.outside)} className="roll-outside" />
      <path d={pen(one => one.inside)} className="roll-inside" />
      <g className="roll-words">
        {notes.map(({ at, text, x: left, isEnd, row }) => (
          <g key={`${at.getTime()} ${text}`}>
            <path
              d={`M${left} ${row < 0 ? top : 10 + row * 20}V${base}`}
              className="roll-mark"
            />
            {row >= 0 && (
              <text
                x={left + (isEnd ? -6 : 6)}
                y={22 + row * 20}
                textAnchor={isEnd ? 'end' : 'start'}
              >
                {text}
              </text>
            )}
          </g>
        ))}
        {hasPens && last && !read && (
          <>
            <path
              d={`M${x(last.at.getTime())} ${top}V${base + FOOT}`}
              className="roll-now"
            />
            {(['inside', 'outside'] as const).map(side => (
              <g key={side}>
                <circle
                  cx={x(last.at.getTime())}
                  cy={y(last[side])}
                  r="6"
                  className={`roll-dot is-${side}`}
                />
                <text
                  x={x(last.at.getTime()) + (isCramped ? -12 : 12)}
                  y={y(last[side]) + offsetOf(side, last)}
                  textAnchor={isCramped ? 'end' : 'start'}
                  className={`roll-pen-words is-${side}`}
                >
                  {wordsOf(side, last)}
                </text>
              </g>
            ))}
          </>
        )}
        {read && (
          <>
            <path
              d={`M${x(read.at.getTime())} ${top}V${base + FOOT}`}
              className="roll-now"
            />
            {(['inside', 'outside'] as const).map(side => (
              <circle
                key={side}
                cx={x(read.at.getTime())}
                cy={y(read[side])}
                r="5"
                className={`roll-dot is-${side}`}
              />
            ))}
          </>
        )}
      </g>
    </svg>
  );
}

export function Roll(props: RollProps) {
  const { label, readings, from, to, height, ticks } = props;
  const [ref, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const { clock, degrees } = useWords();
  const start = from.getTime();
  const span = to.getTime() - start;
  const read = at === null ? undefined : readings[at];
  const say = (one: Reading) =>
    `${shortWeekday(one.at)}, ${shortDay(one.at)}, ${clock(one.at)}. Inside ${degrees(one.inside)}, outside ${degrees(one.outside)}, target ${degrees(one.target)}, ${
      one.doing ? `${one.doing} on` : 'resting'
    }.`;
  const point = ({ clientX, currentTarget }: PointerEvent<HTMLElement>) => {
    const box = currentTarget.getBoundingClientRect();
    const time = start + ((clientX - box.left) / box.width) * span;
    const first = readings[0]?.at.getTime() ?? 0;
    const index = Math.round((time - first) / TEN);
    setAt(readings[index] ? index : null);
  };
  /** A row to each heavy line, for whoever can't see the pens. */
  const table = useMemo(
    () =>
      ticks.flatMap(({ at: tick, label: words, name = words }, index) => {
        const until = ticks[index + 1]?.at ?? to;
        const part = readings.filter(one => one.at >= tick && one.at < until);
        if (!part.length) return [];
        const insides = part.map(one => one.inside);
        const outsides = part.map(one => one.outside);
        return [
          {
            key: tick.getTime(),
            name,
            inside: [Math.min(...insides), Math.max(...insides)],
            outside: [Math.min(...outsides), Math.max(...outsides)],
            hours: part.filter(one => one.doing).length / 6,
          },
        ];
      }),
    [readings, ticks, to]
  );
  return (
    <div
      className="roll"
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={() => setAt(null)}
    >
      <div ref={ref} className="roll-paper" style={{ minHeight: height }}>
        {width > 0 && readings.length > 0 && (
          <Drawing {...props} width={width} read={read} />
        )}
        {readings.length === 0 && (
          <p className="quiet">Nothing was written down for these hours.</p>
        )}
      </div>
      {readings.length > 0 && (
        <input
          type="range"
          className="roll-reader"
          aria-label={`Read a moment: ${label}`}
          aria-valuetext={say(read ?? readings[readings.length - 1])}
          min={0}
          max={readings.length - 1}
          value={at ?? readings.length - 1}
          onChange={event => setAt(Number(event.target.value))}
          onFocus={() => setAt(was => was ?? readings.length - 1)}
          onBlur={() => setAt(null)}
        />
      )}
      {read && (
        <div
          className="roll-reading"
          style={
            read.at.getTime() - start > span / 2
              ? {
                  right: `calc(${100 - ((read.at.getTime() - start) / span) * 100}% + 1rem)`,
                }
              : {
                  left: `calc(${((read.at.getTime() - start) / span) * 100}% + 1rem)`,
                }
          }
          aria-hidden="true"
        >
          <strong>
            {shortWeekday(read.at)}, {clock(read.at)}
          </strong>
          <dl>
            <dt>Inside</dt>
            <dd className="figure">{degrees(read.inside)}</dd>
            <dt>Outside</dt>
            <dd className="figure">{degrees(read.outside)}</dd>
            <dt>Target</dt>
            <dd className="figure">{degrees(read.target)}</dd>
          </dl>
          <span>
            {read.doing === 'heat'
              ? 'Heat on'
              : read.doing === 'cool'
                ? 'Cooling on'
                : 'Resting'}
            {read.by === 'hold' && ', held'}
            {read.by === 'away' && ', away'}
          </span>
        </div>
      )}
      <div className="is-sr-only">
        <Table>
          <caption>{label}</caption>
          <Thead>
            <Tr>
              <Th scope="col">From</Th>
              <Th scope="col">Inside</Th>
              <Th scope="col">Outside</Th>
              <Th scope="col">Hours it was on</Th>
            </Tr>
          </Thead>
          <Tbody>
            {table.map(({ key, name, inside, outside, hours }) => (
              <Tr key={key}>
                <Th scope="row">{name}</Th>
                <Td>{inside.map(degrees).join(' to ')}</Td>
                <Td>{outside.map(degrees).join(' to ')}</Td>
                <Td>{hours.toFixed(1)}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </div>
    </div>
  );
}
